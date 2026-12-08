// components/admin/ContentTabs.tsx
import React from 'react';

interface Tab {
  id: string;
  label: string;
}

interface ContentTabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

export const ContentTabs: React.FC<ContentTabsProps> = ({ 
  tabs, 
  activeTab, 
  onTabChange,
  className = ''
}) => {
  return (
    <div className={`flex bg-gray-100 rounded-lg p-1 mb-6 ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 px-6 py-2.5 text-sm font-semibold transition-all rounded-md ${
            activeTab === tab.id
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-transparent text-gray-700 hover:text-gray-900'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
