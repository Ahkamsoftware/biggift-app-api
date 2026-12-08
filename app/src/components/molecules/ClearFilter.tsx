// ClearFilter.tsx
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Filter } from 'lucide-react';
import { RootState, AppDispatch } from '@/lib/store';
import { clearFilters } from '@/lib/features/productsSlice';
import Button from '@/components/atoms/Button';

const ClearFilter: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { filters } = useSelector((state: RootState) => state.products);

  return (
    <Button
      variant="outline"
      size="lg"
      onClick={() => dispatch(clearFilters())}
      className="w-full justify-center gap-2 rounded-2xl border-gray-200 shadow-sm whitespace-nowrap"
    >
      <Filter className="h-4 w-4" />
      Clear Filter
    </Button>
  );
};

export default ClearFilter;
