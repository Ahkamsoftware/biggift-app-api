// components/admin/SearchFilterBar.tsx
import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FilterOption {
  value: string;
  label: string;
}

interface SearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    options: FilterOption[];
    width?: string;
  }[];
  className?: string;
}

const SearchFilterBar: React.FC<SearchFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  className = '',
}) => {
  return (
    <div className={`bg-brand-100 p-3 rounded-lg ${className}`}>
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            placeholder={searchPlaceholder}
            className="pl-10 bg-white border-gray-200"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        
        {filters.map((filter, index) => (
          <Select 
            key={index}
            value={filter.value} 
            onValueChange={filter.onChange}
          >
            <SelectTrigger className={`${filter.width || 'w-full sm:w-[180px]'} bg-white border-gray-200`}>
              <SelectValue placeholder={filter.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>
    </div>
  );
};

export default SearchFilterBar;
