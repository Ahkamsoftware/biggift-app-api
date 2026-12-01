// components/admin/TabGroup.tsx
import React from 'react';

interface Tab {
  id: string;
  label: string;
  count?: number;
}

interface TabGroupProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

const TabGroup: React.FC<TabGroupProps> = ({
  tabs,
  activeTab,
  onTabChange,
  className = '',
}) => {
  return (
    <div className={`inline-flex bg-[#FFE9E9] rounded-lg p-1 ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`px-8 py-2 text-sm font-semibold transition-all rounded-md ${
            activeTab === tab.id
              ? "bg-[#DA251C] text-white"
              : "bg-transparent text-gray-700 hover:text-gray-900"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && ` (${tab.count})`}
        </button>
      ))}
    </div>
  );
};

export default TabGroup;
