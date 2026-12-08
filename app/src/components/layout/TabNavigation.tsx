import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { User, MapPin, Heart, Package, Palette } from 'lucide-react';

interface TabNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TabNavigation: React.FC<TabNavigationProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'designs', label: 'Saved Designs', icon: Palette },
    { id: 'address', label: 'Address', icon: MapPin },
  ];

  return (
    <Tabs value={activeTab} onValueChange={onTabChange}>
      <TabsList className="grid w-full grid-cols-5 bg-brand-100">
        {tabs.map((tab) => {
          // const Icon = tab.icon;
          return (
            <TabsTrigger 
              key={tab.id} 
              value={tab.id}
              className="text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-black"
            >
              {/* <Icon className="h-4 w-4" /> */}
              <span className="hidden sm:inline">{tab.label}</span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};

export default TabNavigation;