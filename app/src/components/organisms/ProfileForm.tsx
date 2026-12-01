import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { RootState, AppDispatch } from '../../lib/store';
import { updateProfile, setEditing } from '../../lib/features/profileSlice';
import { UserProfile } from '../../types/Profile';
import { Edit, Save, X } from 'lucide-react';

const ProfileForm: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { profile, isEditing, loading } = useSelector((state: RootState) => state.profile);
  
  const [formData, setFormData] = useState<Partial<UserProfile>>({});

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        company: profile.company,
        designation: profile.designation,
      });
    }
  }, [profile]);

  const handleInputChange = (field: keyof UserProfile) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleEdit = () => {
    dispatch(setEditing(true));
  };

  const handleSave = () => {
    dispatch(updateProfile(formData));
  };

  const handleCancel = () => {
    if (profile) {
      setFormData({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        company: profile.company,
        designation: profile.designation,
      });
    }
    dispatch(setEditing(false));
  };

  if (!profile) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Profile Information</CardTitle>
          {!isEditing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
  
  <CardContent className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label
          htmlFor="name"
          className="text-sm font-medium text-gray-700"
        >
          Full Name
        </Label>
        <Input
          id="name"
          value={formData.name || ''}
          onChange={handleInputChange('name')}
          disabled={!isEditing}
          className="bg-gray-100"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="email"
          className="text-sm font-medium text-gray-700"
        >
          Email Address
        </Label>
        <Input
          id="email"
          type="email"
          value={formData.email || ''}
          onChange={handleInputChange('email')}
          disabled={!isEditing}
          className="bg-gray-100"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="phone"
          className="text-sm font-medium text-gray-700"
        >
          Phone Number
        </Label>
        <Input
          id="phone"
          value={formData.phone || ''}
          onChange={handleInputChange('phone')}
          disabled={!isEditing}
          className="bg-gray-100"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="company"
          className="text-sm font-medium text-gray-700"
        >
          Company Name
        </Label>
        <Input
          id="company"
          value={formData.company || ''}
          onChange={handleInputChange('company')}
          disabled={!isEditing}
          className="bg-gray-100"
        />
      </div>

      <div className="space-y-1.5 md:col-span-2">
        <Label
          htmlFor="designation"
          className="text-sm font-medium text-gray-700"
        >
          Designation
        </Label>
        <Input
          id="designation"
          value={formData.designation || ''}
          onChange={handleInputChange('designation')}
          disabled={!isEditing}
          className="bg-gray-100"
        />
      </div>
    </div>
  </CardContent>
    </Card>
  );
};

export default ProfileForm;