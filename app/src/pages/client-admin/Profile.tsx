// pages/client-admin/ProfileSettings.tsx
import { notify } from "@/lib/notify";
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchMyVendorInfoThunk, updateMyVendorInfoThunk } from '@/lib/features/vendorAdminSlice';
import { changeVendorPassword } from '@/lib/features/authenticationSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import ClientAdminLayout from '@/components/admin/ClientAdminLayout';
import TabGroup from '@/components/admin/TabGroup';

type TabType = 'personal' | 'security';

export default function ProfileSettings() {
  const dispatch = useDispatch<AppDispatch>();
  const { myVendorInfo, loading: profileLoading } = useSelector((state: RootState) => state.vendorAdmin);
  const { loading: authLoading } = useSelector((state: RootState) => state.authentication);

  const [activeTab, setActiveTab] = useState<TabType>('personal');

  // Personal Info State
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [employeeCount, setEmployeeCount] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');

  // Security State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    dispatch(fetchMyVendorInfoThunk());
  }, [dispatch]);

  useEffect(() => {
    if (myVendorInfo) {
      setCompanyName(myVendorInfo.company_name || '');
      setCompanyEmail(myVendorInfo.contact_email || '');
      setPhoneNumber(myVendorInfo.contact_phone || '');
      setWebsite(myVendorInfo.website || '');
      setIndustry(myVendorInfo.industry || '');
      setEmployeeCount(myVendorInfo.number_of_employees || '');
      setAddress(myVendorInfo.business_address || '');
      setDescription(myVendorInfo.company_description || '');
    }
  }, [myVendorInfo]);

  // Validation
  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return minLength && hasUpperLower && hasNumber && hasSpecial;
  };

  const handleSaveCompanySettings = async () => {
    try {
      const result = await dispatch(updateMyVendorInfoThunk({
        business_address: address,
        company_description: description,
        industry: industry,
        website: website,
        number_of_employees: employeeCount,
        contact_phone: phoneNumber,
      }));

      if (updateMyVendorInfoThunk.fulfilled.match(result)) {
        notify.success('Company settings saved successfully!');
      } else {
        notify.error((result.payload as string) || 'Failed to save company settings');
      }
    } catch (err) {
      notify.error('Error updating company settings');
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      notify.error('Please fill in all password fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      notify.error('New passwords do not match');
      return;
    }

    if (!validatePassword(newPassword)) {
      notify.error('Password does not meet requirements');
      return;
    }

    try {
      const result = await dispatch(changeVendorPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }));

      if (changeVendorPassword.fulfilled.match(result)) {
        notify.success('Password updated successfully!');
        // Clear fields
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        notify.error((result.payload as string) || 'Failed to update password');
      }
    } catch (err) {
      notify.error('Error updating password');
    }
  };
const tabs = [
    { id: 'personal', label: 'Personal Info' },
    { id: 'security', label: 'Security' },
  ];
  return (
    // <ClientAdminLayout>
      <div className="w-full space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile Settings</h1>
          <p className="text-gray-600">
            {activeTab === 'personal'
              ? 'Manage your company settings and preferences'
              : 'Manage your account information and preferences'}
          </p>
        </div>
 <TabGroup
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as TabType)}
        />
       
        {/* Tab Content */}
        {activeTab === 'personal' ? (
          <Card className="w-full">
            <CardContent className="p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Company Information</h2>

              <div className="space-y-5 w-full">
                {/* Company Name and Email */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Company Name
                    </label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Company Email
                    </label>
                    <Input
                      type="email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                </div>

                {/* Phone Number and Website */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Phone Number
                    </label>
                    <Input
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Website
                    </label>
                    <Input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                </div>

                {/* Industry and Employee Count */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Industry
                    </label>
                    <Input
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Employee Count
                    </label>
                    <Input
                      type="number"
                      value={employeeCount}
                      onChange={(e) => setEmployeeCount(e.target.value)}
                      className="bg-gray-50 border-gray-300 h-11 w-full"
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="w-full">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Address
                  </label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="bg-gray-50 border-gray-300 h-11 w-full"
                  />
                </div>

                {/* Company Description */}
                <div className="w-full">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Company Description
                  </label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-gray-50 border-gray-300 min-h-[80px] resize-none w-full"
                  />
                </div>

                {/* Save Button */}
                <div className="pt-2">
                  <Button
                    onClick={handleSaveCompanySettings}
                    className="bg-brand-600 hover:bg-brand-700 h-12 px-8 font-semibold"
                  >
                    Save Company Settings
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="w-full">
            <CardContent className="p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Change Password</h2>

              <div className="space-y-5 w-full">
                {/* Current Password - Full Width */}
                <div className="w-full">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Current Password
                  </label>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="bg-surface border-gray-200 h-12 w-full"
                  />
                </div>

                {/* New Password and Confirm Password - Side by Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      New Password
                    </label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="bg-surface border-gray-200 h-12 w-full"
                    />
                  </div>
                  <div className="w-full">
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Confirm New Password
                    </label>
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="bg-surface border-gray-200 h-12 w-full"
                    />
                  </div>
                </div>

                {/* Password Requirements - No Background Box */}
                <div className="pt-2">
                  <p className="font-semibold text-gray-900 mb-2">Password requirements:</p>
                  <ul className="space-y-1 text-sm text-gray-700">
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>At least 8 characters long</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Include uppercase and lowercase letters</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Include at least one number</span>
                    </li>
                    <li className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>Include at least one special character</span>
                    </li>
                  </ul>
                </div>

                {/* Update Button - Smaller Width */}
                <div className="pt-3">
                  <Button
                    onClick={handleUpdatePassword}
                    disabled={!currentPassword || !newPassword || !confirmPassword}
                    className="bg-brand-600 hover:bg-brand-700 h-12 px-8 font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Update Password
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    // </ClientAdminLayout>
  );
}
