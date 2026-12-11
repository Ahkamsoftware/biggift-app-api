import { ThemeToggle } from '@/theme/ThemeToggle';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Mail, Building2, BadgeCheck, Wallet, Edit2, ChevronRight, LogOut, Save, X } from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';
import InstallAppCard from '@/components/InstallAppCard';
import Avatar from '@/components/atoms/Avatar';
import OrdersSection from '@/components/organisms/OrdersSection';
import FavoritesSection from '@/components/organisms/FavoritesSection';
import AddressSection from '@/components/organisms/AddressSection';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchProfile, setEditing, updateProfile } from '@/lib/features/profileSlice';
import { useLogout } from '@/hooks/useLogout';
import { toast } from '@/hooks/use-toast';
import { UserProfile } from '@/types/Profile';

// The tab lives in the URL (?tab=orders) so links and the back button land on the right section.
const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'orders', label: 'My Orders' },
  { key: 'favorites', label: 'Favorites' },
  { key: 'address', label: 'Address' },
] as const;

const formatPoints = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

const ReadOnlyField: React.FC<{ label: string; value?: string; wide?: boolean }> = ({ label, value, wide }) => (
  <div className={`space-y-2 ${wide ? 'md:col-span-2' : ''}`}>
    <label className="text-sm font-medium text-gray-700">{label}</label>
    <div className="bg-gray-100/50 rounded-lg px-4 py-3 text-gray-700 border border-gray-100 min-h-[48px] break-words">
      {value || <span className="text-gray-400">Not set</span>}
    </div>
  </div>
);

/** Profile tab. Employees can change their name; company details are managed by their company admin. */
const EmployeeProfileInfo: React.FC<{ profile: UserProfile }> = ({ profile }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { isEditing, loading } = useSelector((state: RootState) => state.profile);
  const [name, setName] = useState(profile.name);

  useEffect(() => setName(profile.name), [profile.name]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }
    try {
      await dispatch(updateProfile({ name: trimmed })).unwrap();
      toast({ title: 'Profile updated' });
    } catch {
      toast({ title: "Couldn't update your profile", description: 'Please try again.', variant: 'destructive' });
    }
  };

  const handleCancel = () => {
    setName(profile.name);
    dispatch(setEditing(false));
  };

  return (
    <Card className="p-6 sm:p-8 shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-8 gap-4">
        <h2 className="text-xl font-bold text-gray-900">Profile Information</h2>
        {isEditing ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCancel} disabled={loading}>
              <X className="w-4 h-4 mr-1" /> Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={loading} className="bg-brand-600 hover:bg-brand-700 text-white">
              <Save className="w-4 h-4 mr-1" /> {loading ? 'Saving…' : 'Save'}
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => dispatch(setEditing(true))} className="flex items-center gap-2 text-gray-900 border-gray-200">
            <Edit2 className="w-4 h-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isEditing ? (
          <div className="space-y-2">
            <label htmlFor="employee-full-name" className="text-sm font-medium text-gray-700">Full Name</label>
            <Input
              id="employee-full-name"
              value={name}
              maxLength={200}
              onChange={(e) => setName(e.target.value)}
              className="h-12"
            />
          </div>
        ) : (
          <ReadOnlyField label="Full Name" value={profile.name} />
        )}
        <ReadOnlyField label="Email Address" value={profile.email} />
        <ReadOnlyField label="Company Name" value={profile.company} />
        <ReadOnlyField label="Employee ID" value={profile.employeeId} />
        <ReadOnlyField label="Designation" value={profile.designation} />
        <ReadOnlyField label="Department" value={profile.department} />
        <ReadOnlyField label="Work Location" value={profile.workLocation} wide />
      </div>

      {isEditing && (
        <p className="mt-6 text-sm text-gray-500">
          Only your name can be changed here. For company, department or designation changes, contact your company admin.
        </p>
      )}
    </Card>
  );
};

const ClientEmployeeProfile = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { profile, loading, error } = useSelector((state: RootState) => state.profile);
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab') || 'profile';
  const activeTab = TABS.some((t) => t.key === requested) ? requested : 'profile';
  const setActiveTab = (tab: string) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'profile') next.delete('tab'); else next.set('tab', tab);
    setSearchParams(next);
  };

  const signOut = useLogout();

  useEffect(() => {
    dispatch(fetchProfile());
    // Leaving the page shouldn't leave the form stuck in edit mode.
    return () => { dispatch(setEditing(false)); };
  }, [dispatch]);

  const initial = (profile?.name || '?').trim().charAt(0).toUpperCase();

  let content: React.ReactNode;
  if (loading && !profile) {
    content = (
      <div className="flex items-center justify-center h-64" role="status">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mx-auto" />
          <p className="mt-4 text-gray-500">Loading profile…</p>
        </div>
      </div>
    );
  } else if (!profile) {
    content = (
      <div className="text-center py-16" role="alert">
        <p className="text-gray-800 font-medium">We couldn't load your profile.</p>
        {error && <p className="text-sm text-gray-500 mt-1">{error}</p>}
        <Button variant="outline" className="mt-4" onClick={() => dispatch(fetchProfile())}>Try again</Button>
      </div>
    );
  } else {
    content = (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Profile Card */}
        <div className="lg:col-span-4">
          <Card className="p-8 flex flex-col items-center text-center shadow-sm border border-gray-100">
            <Avatar src={profile.avatar} alt={profile.name} size="xl" className="mb-4 shadow-md ring-4 ring-brand-50" />

            <h2 className="text-2xl font-bold text-gray-900 mb-1 break-words">{profile.name}</h2>
            {profile.designation && <p className="text-gray-600 font-medium mb-1">{profile.designation}</p>}
            {profile.company && <p className="text-gray-500 text-sm">{profile.company}</p>}

            <div className="w-full space-y-4 border-t border-gray-100 pt-6 mt-6 text-left">
              {profile.email && (
                <div className="flex items-center gap-3 text-gray-600 min-w-0">
                  <Mail className="w-5 h-5 shrink-0" />
                  <span className="text-sm truncate" title={profile.email}>{profile.email}</span>
                </div>
              )}
              {profile.company && (
                <div className="flex items-center gap-3 text-gray-600">
                  <Building2 className="w-5 h-5 shrink-0" />
                  <span className="text-sm">{profile.company}</span>
                </div>
              )}
              {profile.employeeId && (
                <div className="flex items-center gap-3 text-gray-600">
                  <BadgeCheck className="w-5 h-5 shrink-0" />
                  <span className="text-sm">Employee ID: {profile.employeeId}</span>
                </div>
              )}
              {profile.walletBalance !== undefined && (
                <Link to="/client-employee/wallet" className="flex items-center gap-3 text-gray-600 hover:text-brand-600">
                  <Wallet className="w-5 h-5 shrink-0" />
                  <span className="text-sm">{formatPoints(profile.walletBalance)} Biggy Points</span>
                  <ChevronRight className="w-4 h-4 ml-auto" />
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => void signOut('/login/employee')}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-600/30 px-4 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-600 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </Card>
          <InstallAppCard kind="employee" className="mt-6" />
        </div>

        {/* Right Column */}
        <div className="lg:col-span-8">
          <div className="bg-brand-50 p-1 rounded-xl flex mb-6 overflow-x-auto" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 whitespace-nowrap px-3 py-2.5 text-sm font-medium rounded-lg transition-all ${activeTab === tab.key
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'profile' && <EmployeeProfileInfo profile={profile} />}
          {activeTab === 'orders' && <OrdersSection browsePath="/client-employee/dashboard" />}
          {activeTab === 'favorites' && <FavoritesSection />}
          {activeTab === 'address' && <AddressSection />}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <img src="/lovable-uploads/corp.png" alt={profile?.company || 'Company logo'} className="h-6 sm:h-8 object-contain" />
            <div className="h-8 w-px bg-gray-300 mx-2 hidden sm:block"></div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-800 hidden sm:block tracking-wide">
              BIGGY <span className="text-gray-500 font-normal">BRAND STORE</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="relative max-w-md w-full hidden md:block">
              <Input
                type="text"
                placeholder="Search Products" className="pl-10 pr-4 bg-gray-50 rounded-lg"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            </div>
            <ThemeToggle />
            {profile && (
              <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                <div className="w-10 h-10 bg-brand-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
                  {initial}
                </div>
                <div className="hidden lg:block text-sm">
                  <div className="font-semibold text-gray-900">{profile.name}</div>
                  {profile.company && <div className="text-xs text-gray-500">{profile.company}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-8">
          <Link to="/client-employee/dashboard" className="hover:text-gray-900">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="font-semibold text-gray-900">My Profile</span>
        </div>

        {content}
      </main>

      <Footer />
    </div>
  );
};

export default ClientEmployeeProfile;
