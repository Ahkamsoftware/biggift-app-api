// components/admin/CategorySelectWithModal.tsx
import React from 'react';
import { Plus, Search } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AddCategoryModal } from './AddCategoryModal';
import { productApi, Category } from '@/api/productApi';


interface CategorySelectWithModalProps {
  value: string;
  onChange: (value: string) => void;
}



export const CategorySelectWithModal: React.FC<CategorySelectWithModalProps> = ({
  value,
  onChange,
}) => {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
const [categories, setCategories] = React.useState<Category[]>([]);
  const filteredCategories = categories.filter(
    (cat) =>
      cat.is_active !== false &&
      cat.name.trim().length > 0 &&
      cat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateCategory = () => {
    setIsDropdownOpen(false);
    setIsModalOpen(true);
  };
React.useEffect(() => {
  productApi.getAllCategories().then((data) => {
    setCategories(data);
  }).catch((err) => {
    console.error('Failed to fetch categories:', err);
  });
}, []);
  return (
    <>
      <div className="space-y-1">
        <label className="text-sm text-gray-700 font-medium">Category</label>
        <Select value={value} onValueChange={onChange} open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
          <SelectTrigger className="bg-surface border-gray-200">
            <SelectValue placeholder="Select Category" />
          </SelectTrigger>
          <SelectContent className="p-0">
            {/* Search */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search category"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white"
                />
              </div>
            </div>

            {/* Create New Button */}
            <button
              onClick={handleCreateCategory}
              className="w-full flex items-center gap-3 px-4 py-3 bg-brand-600 text-white hover:bg-brand-700 transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <span className="font-medium">Create new category</span>
            </button>

            {/* Category List */}
            <div className="py-2">
              {filteredCategories.length > 0 ? (
                filteredCategories.map((category) => (
                  <SelectItem
                 key={category.id} value={String(category.id)}
                    className="px-4 py-3 text-base cursor-pointer hover:bg-gray-50"
                  >
                    {category.name}
                  </SelectItem>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-gray-500">
                  No categories found
                </div>
              )}
            </div>
          </SelectContent>
        </Select>
      </div>

      <AddCategoryModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      onSave={async (categoryName) => {
    // Refresh the list, then select the category that was just created
    const data = await productApi.getAllCategories();
    setCategories(data);
    setIsModalOpen(false);
    const created = data.find((c) => c.name.trim().toLowerCase() === String(categoryName).trim().toLowerCase());
    if (created) onChange(String(created.id));
  }}
   onCategoryUpdated={async () => {  // ← add this
    const data = await productApi.getAllCategories();
    setCategories(data);
  }}
      />
    </>
  );
};
