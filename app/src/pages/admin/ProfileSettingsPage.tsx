import React, { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Upload, Edit2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import TabGroup from '@/components/admin/TabGroup';
import adminProfileApi, { AdminProfileResponse } from '@/api/adminProfileApi';
import { useToast } from '@/hooks/use-toast';

type TabType = 'personal' | 'security';

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio: string;
  location: string;
  timezone: string;
  avatar?: string;
}

interface PasswordData {
  currentPassword: ChangePasswordRequest['current_password'];
  newPassword: ChangePasswordRequest['new_password'];
  confirmPassword: ChangePasswordRequest['confirm_password'];
}

import { ChangePasswordRequest } from '@/api/adminProfileApi';

const ProfileSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState<TabType>('personal');
  const [isEditing, setIsEditing] = React.useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const [profileData, setProfileData] = React.useState<ProfileData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bio: '',
    location: '',
    timezone: 'UTC',
    avatar: '',
  });

  const [passwordData, setPasswordData] = React.useState<PasswordData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const tabs = [
    { id: 'personal', label: 'Personal Info' },
    { id: 'security', label: 'Security' },
  ];

  const locations = [
    { value: 'mumbai', label: 'Mumbai, India' },
    { value: 'delhi', label: 'Delhi, India' },
    { value: 'bangalore', label: 'Bangalore, India' },
    { value: 'chennai', label: 'Chennai, India' },
    { value: 'other', label: 'Other' },
  ];

  const timezones = [
    { value: 'Asia/Calcutta', label: 'Asia / Calcutta' },
    { value: 'Asia/Kolkata', label: 'Asia / Kolkata' },
    { value: 'UTC', label: 'UTC' },
  ];

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await adminProfileApi.getProfile();
      setProfileData({
        firstName: data.first_name || '',
        lastName: data.last_name || '',
        email: data.email || '',
        phone: data.phone || '',
        bio: data.bio || '',
        location: data.location?.city || 'mumbai',
        timezone: data.timezone || 'UTC',
        avatar: data.profile_image?.url || '',
      });
    } catch (error: any) {
      toast({
        title: 'Error loading profile',
        description: error.response?.data?.message || error.message || 'Something went wrong',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const updated = await adminProfileApi.uploadPhoto(file);
      setProfileData(prev => ({
        ...prev,
        avatar: updated.profile_image?.url || '',
      }));
      toast({
        title: 'Success',
        description: 'Profile photo uploaded successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.response?.data?.message || error.message || 'Failed to upload photo',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const updated = await adminProfileApi.updateProfile({
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        phone: profileData.phone,
        bio: profileData.bio,
        timezone: profileData.timezone,
        city: profileData.location,
        country: 'India',
      });
      setProfileData({
        firstName: updated.first_name || '',
        lastName: updated.last_name || '',
        email: updated.email || '',
        phone: updated.phone || '',
        bio: updated.bio || '',
        location: updated.location?.city || 'mumbai',
        timezone: updated.timezone || 'UTC',
        avatar: updated.profile_image?.url || '',
      });
      setIsEditing(false);
      toast({
        title: 'Success',
        description: 'Profile updated successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.response?.data?.message || error.message || 'Failed to update profile',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast({
        title: 'Validation Error',
        description: 'All fields are required',
        variant: 'destructive',
      });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: 'Validation Error',
        description: 'New password and confirm password do not match',
        variant: 'destructive',
      });
      return;
    }

    if (passwordData.newPassword.length < 8) {
      toast({
        title: 'Validation Error',
        description: 'Password must be at least 8 characters long',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      await adminProfileApi.changePassword({
        current_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
        confirm_password: passwordData.confirmPassword,
      });
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      toast({
        title: 'Success',
        description: 'Password changed successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || error.message || 'Failed to change password',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your account information and preferences
          </p>
        </div>

        {/* Tabs */}
        <TabGroup
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as TabType)}
        />

        {loading && !isEditing ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-red-600" />
          </div>
        ) : (
          <>
            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                {/* Header with Edit Button */}
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-gray-900">Personal Information</h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(!isEditing)}
                    className="gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    {isEditing ? 'Cancel' : 'Edit'}
                  </Button>
                </div>

                {/* Avatar Upload */}
                <div className="flex items-start gap-4 mb-6">
                  <Avatar className="w-20 h-20">
                    <AvatarImage src={profileData.avatar} />
                    <AvatarFallback className="bg-gray-200 text-gray-600">
                      {uploading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <svg
                          className="w-10 h-10"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <input
                      type="file"
                      id="avatar-upload"
                      accept="image/jpeg,image/png"
                      className="hidden"
                      onChange={handleAvatarUpload}
                      disabled={!isEditing || uploading}
                    />
                    <label htmlFor="avatar-upload">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        disabled={!isEditing || uploading}
                        asChild
                      >
                        <span>
                          <Upload className="w-4 h-4" />
                          {uploading ? 'Uploading...' : 'Upload Photo'}
                        </span>
                      </Button>
                    </label>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG up to 2MB</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="space-y-4">
                  {/* First Name & Last Name */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        First Name
                      </label>
                      <Input
                        value={profileData.firstName}
                        onChange={(e) =>
                          setProfileData({ ...profileData, firstName: e.target.value })
                        }
                        disabled={!isEditing}
                        className="bg-[#ECF2F9] border-gray-200"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Last Name
                      </label>
                      <Input
                        value={profileData.lastName}
                        onChange={(e) =>
                          setProfileData({ ...profileData, lastName: e.target.value })
                        }
                        disabled={!isEditing}
                        className="bg-[#ECF2F9] border-gray-200"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                  </div>

                  {/* Email & Phone */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Email Address
                      </label>
                      <Input
                        type="email"
                        value={profileData.email}
                        disabled={true}
                        className="bg-[#ECF2F9] border-gray-200 opacity-70"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Phone Number
                      </label>
                      <Input
                        value={profileData.phone}
                        onChange={(e) =>
                          setProfileData({ ...profileData, phone: e.target.value })
                        }
                        disabled={!isEditing}
                        className="bg-[#ECF2F9] border-gray-200"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                  </div>

                  {/* Bio */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">Bio</label>
                    <Textarea
                      value={profileData.bio}
                      onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                      disabled={!isEditing}
                      rows={3}
                      className="bg-[#ECF2F9] border-gray-200"
                      style={{ backgroundColor: '#ECF2F9' }}
                    />
                  </div>

                  {/* Location & Timezone */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Location
                      </label>
                      <Select
                        value={profileData.location}
                        onValueChange={(value) =>
                          setProfileData({ ...profileData, location: value })
                        }
                        disabled={!isEditing}
                      >
                        <SelectTrigger className="bg-[#ECF2F9] border-gray-200" style={{ backgroundColor: '#ECF2F9' }}>
                          <SelectValue placeholder="Select Location" />
                        </SelectTrigger>
                        <SelectContent>
                          {locations.map((loc) => (
                            <SelectItem key={loc.value} value={loc.value}>
                              {loc.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Timezone
                      </label>
                      <Select
                        value={profileData.timezone}
                        onValueChange={(value) =>
                          setProfileData({ ...profileData, timezone: value })
                        }
                        disabled={!isEditing}
                      >
                        <SelectTrigger className="bg-[#ECF2F9] border-gray-200" style={{ backgroundColor: '#ECF2F9' }}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {timezones.map((tz) => (
                            <SelectItem key={tz.value} value={tz.value}>
                              {tz.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Save Button */}
                  {isEditing && (
                    <Button
                      className="bg-red-600 hover:bg-red-700 text-white gap-2"
                      onClick={handleSaveProfile}
                      disabled={loading}
                    >
                      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                      Save Personal Information
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Change Password</h2>

                <div className="space-y-4 max-w-2xl">
                  {/* Current Password */}
                  <div>
                    <label className="text-sm font-medium text-gray-900 mb-2 block">
                      Current Password
                    </label>
                    <Input
                      type="password"
                      placeholder="Enter current password"
                      value={passwordData.currentPassword}
                      onChange={(e) =>
                        setPasswordData({ ...passwordData, currentPassword: e.target.value })
                      }
                      className="bg-[#ECF2F9] border-gray-200"
                      style={{ backgroundColor: '#ECF2F9' }}
                    />
                  </div>

                  {/* New Password & Confirm Password */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        New Password
                      </label>
                      <Input
                        type="password"
                        placeholder="Enter new password"
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, newPassword: e.target.value })
                        }
                        className="bg-[#ECF2F9] border-gray-200"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-900 mb-2 block">
                        Confirm New Password
                      </label>
                      <Input
                        type="password"
                        placeholder="Confirm new password"
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                        }
                        className="bg-[#ECF2F9] border-gray-200"
                        style={{ backgroundColor: '#ECF2F9' }}
                      />
                    </div>
                  </div>

                  {/* Password Requirements */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm font-semibold text-gray-900 mb-2">
                      Password requirements:
                    </p>
                    <ul className="space-y-1 text-sm text-gray-600">
                      <li>• At least 8 characters long</li>
                      <li>• Include uppercase and lowercase letters</li>
                      <li>• Include at least one number</li>
                      <li>• Include at least one special character</li>
                    </ul>
                  </div>

                  {/* Update Button */}
                  <Button
                    className="bg-red-600 hover:bg-red-700 text-white gap-2"
                    onClick={handleUpdatePassword}
                    disabled={loading}
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Update Password
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default ProfileSettingsPage;
