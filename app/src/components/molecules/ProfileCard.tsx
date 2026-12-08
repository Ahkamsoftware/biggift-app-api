import React from 'react';
import { Card, CardContent } from '../ui/card';
import Avatar from '../atoms/Avatar';
import { UserProfile } from '../../types/Profile';
import { Mail, Package, Heart, LogOut } from 'lucide-react';

interface ProfileCardProps {
  profile: UserProfile;
  /** Shows a "Log out" button at the bottom of the card. */
  onLogout?: () => void;
}

const ProfileCard: React.FC<ProfileCardProps> = ({ profile, onLogout }) => {
  return (
    <Card className="w-full max-w-sm mx-auto bg-white shadow-lg border border-gray-200 rounded-2xl">
      <CardContent className="p-8">
        {/* Avatar Section - Centered */}
        <div className="flex justify-center mb-6">
          <Avatar
            src={profile.avatar}
            alt={profile.name}
            size="xl"
            className="shadow-md ring-4 ring-brand-50"
          />
        </div>
        
        {/* Profile Info - All Centered */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{profile.name}</h1>
          {/* <p className="text-gray-600 text-base mb-1">{profile.designation}</p>
          <p className="text-gray-500 text-sm">{profile.company}</p> */}
        </div>
        
        {/* Contact and Stats - Left Aligned */}
        <div className="space-y-4">
          {/* Email */}
          {profile.email && (
            <div className="flex items-center gap-3 min-w-0">
              <Mail className="h-5 w-5 shrink-0 text-gray-400" />
              <span className="text-gray-700 text-sm truncate" title={profile.email}>{profile.email}</span>
            </div>
          )}
          
          {/* Orders */}
          <div className="flex items-center gap-3">
            <Package className="h-5 w-5 text-gray-400" />
            <span className="text-gray-700 text-sm">{profile.orders} Orders</span>
          </div>
          
          {/* Favorites */}
          <div className="flex items-center gap-3">
            <Heart className="h-5 w-5 text-gray-400" />
            <span className="text-gray-700 text-sm">{profile.favorites} Favorites</span>
          </div>
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-600/30 px-4 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-600 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        )}
      </CardContent>
    </Card>
  );
};

export default ProfileCard;
