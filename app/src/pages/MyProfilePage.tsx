import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../lib/store';
import { fetchProfile } from '../lib/features/profileSlice';
import { logout } from '../lib/features/authenticationSlice';
import { useNavigate } from 'react-router-dom';
import TabNavigation from '../components/layout/TabNavigation';
import ProfileCard from '../components/molecules/ProfileCard';
import FavoritesSection from '../components/organisms/FavoritesSection';
import OrdersSection from '../components/organisms/OrdersSection';
import SavedDesignsSection from '../components/organisms/SavedDesignsSection';
import { TabsContent } from '../components/ui/tabs';
import Breadcrumb from '@/components/Blog/Breadcrub';
import AddressSection from '@/components/organisms/AddressSection';
import ProfileForm from '@/components/organisms/ProfileForm';
import ContactUsFloating from '@/components/Floating/ContactUsFloating';
import ChatFloating from '@/components/Floating/ChatFloating';
import Footer from '@/components/screens/Home/Footer';

const ProfilePage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { profile, loading, error } = useSelector((state: RootState) => state.profile);
  const [activeTab, setActiveTab] = useState('profile');
  const navigate = useNavigate();

  // Same logout as the header menu
  const handleLogout = () => {
    dispatch(logout());
    localStorage.clear();
    navigate('/');
  };

  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  if (loading && !profile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading profile...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-destructive">
            <p>Error loading profile: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Breadcrumb 
          items={[
            { label: 'Home', path: '/' },
            { label: 'My Profile' }
          ]}
        />
        
        <div className="mt-6">
        
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Profile Card - Always visible */}
            <div className="lg:col-span-1">
              <ProfileCard profile={profile} onLogout={handleLogout} />
            </div>
            
            {/* Main Content Area */}
            <div className="lg:col-span-3">
              <TabNavigation 
                activeTab={activeTab} 
                onTabChange={setActiveTab} 
              />
              
              <div className="mt-6">
                {activeTab === 'profile' && (
                  <ProfileForm />
                )}
                
                {activeTab === 'orders' && (
                  <OrdersSection />
                )}
                
                {activeTab === 'favorites' && (
                  <FavoritesSection />
                )}
                
                {activeTab === 'designs' && (
                  <SavedDesignsSection />
                )}
                
                {activeTab === 'address' && (
                  <AddressSection />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Floating Buttons */}
      {/* <ContactUsFloating /> */}
      <ChatFloating />

      <Footer />
    </div>
  );
};

export default ProfilePage;