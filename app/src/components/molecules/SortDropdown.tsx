import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronDown } from 'lucide-react';
import { RootState } from '@/lib/store';
import { setSortBy } from '@/lib/features/productsSlice';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SortDropdown: React.FC = () => {
  const dispatch = useDispatch();
  const { sortBy } = useSelector((state: RootState) => state.products);

  const sortOptions = [
    { value: 'default', label: 'Default' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' },
    { value: 'newest', label: 'Newest First' },
  ];

  const handleSortChange = (value: string) => {
    dispatch(setSortBy(value as any));
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-foreground">Sort By:</span>
      <Select value={sortBy} onValueChange={handleSortChange}>
        <SelectTrigger className="w-48 bg-background">
          <SelectValue placeholder="Select sorting" />
        </SelectTrigger>
        <SelectContent className="bg-background border border-border">
          {sortOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default SortDropdown;