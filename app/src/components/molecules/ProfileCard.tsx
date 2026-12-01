import React from 'react';
import { Card, CardContent } from '../ui/card';
import Avatar from '../atoms/Avatar';
import { UserProfile } from '../../types/Profile';
import { Mail, Package, Heart } from 'lucide-react';

interface ProfileCardProps {
  profile: UserProfile;
}

const ProfileCard: React.FC<ProfileCardProps> = ({ profile }) => {
  return (
    <Card className="w-full max-w-sm mx-auto bg-white shadow-lg border border-gray-200 rounded-2xl">
      <CardContent className="p-8">
        {/* Avatar Section - Centered */}
        <div className="flex justify-center mb-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 overflow-hidden">
            <Avatar 
              src={profile.avatar} 
              alt={profile.name}
              className="w-full h-full object-cover"
            />
          </div>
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
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-gray-400" />
            <span className="text-gray-700 text-sm">{profile.email}</span>
          </div>
          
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
      </CardContent>
    </Card>
  );
};

export default ProfileCard;
