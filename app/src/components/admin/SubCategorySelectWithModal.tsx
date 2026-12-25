// components/admin/SubCategorySelectWithModal.tsx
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
import { AddSubCategoryModal } from './AddSubCategoryModal';
import { productApi, Subcategory } from '@/api/productApi';

interface SubCategory {
  id: string;
  name: string;
  categoryId: string;
}

interface SubCategorySelectWithModalProps {
  value: string;
  onChange: (value: string) => void;
  categoryId: string;
}


export const SubCategorySelectWithModal: React.FC<SubCategorySelectWithModalProps> = ({
  value,
  onChange,
  categoryId,
}) => {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const [subCategories, setSubCategories] = React.useState<Subcategory[]>([]);
  // Refetch every time categoryId changes
  React.useEffect(() => {
    if (!categoryId) return;
    productApi.getAllSubcategories()
      .then(setSubCategories)
      .catch((err) => console.error('Failed to fetch subcategories:', err));
  }, [categoryId]);
const filteredSubCategories = subCategories
  .filter((sub) => String(sub.category_id) === String(categoryId))
  .filter((sub) => sub.is_active !== false && sub.name.trim().length > 0)
  .filter((sub) => sub.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleCreateSubCategory = () => {
    setIsDropdownOpen(false);
    setIsModalOpen(true);
  };
const handleSubCategoryCreated = async (categoryIdArg: string, subCategoryName: string) => {
  setIsModalOpen(false);
  // Refetch immediately after creation
  const data = await productApi.getAllSubcategories();
  setSubCategories(data);
  // select the sub-category that was just created (when it belongs to the chosen category)
  const created = data.find(
    (s: { name?: string; category_id?: number | string; categoryId?: number | string }) =>
      s.name?.trim().toLowerCase() === subCategoryName.trim().toLowerCase() &&
      String(s.category_id ?? s.categoryId ?? categoryId) === String(categoryId || categoryIdArg),
  );
  if (created && String(categoryIdArg) === String(categoryId)) onChange(String(created.id));
};
  return (
    <>
      <div className="space-y-1">
        <label className="text-sm text-gray-700 font-medium">Sub-Category</label>
        <Select
          value={value}
          onValueChange={onChange}
          disabled={!categoryId}
          open={isDropdownOpen}
          onOpenChange={setIsDropdownOpen}
        >
          <SelectTrigger className="bg-surface border-gray-200">
            <SelectValue placeholder="Select Sub-Category" />
          </SelectTrigger>
          <SelectContent className="p-0">
            {/* Search */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search sub-category"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white"
                />
              </div>
            </div>

            {/* Create New Button */}
            <button
              onClick={handleCreateSubCategory}
              className="w-full flex items-center gap-3 px-4 py-3 bg-brand-600 text-white hover:bg-brand-700 transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <span className="font-medium">Create new sub-category</span>
            </button>

            {/* Sub-Category List */}
             <div className="py-2">
              {filteredSubCategories.length > 0 ? (
                filteredSubCategories.map((subCategory) => (
                  <SelectItem
                    key={subCategory.id}
                    value={String(subCategory.id)}
                    className="px-4 py-3 text-base cursor-pointer hover:bg-gray-50"
                  >
                    {subCategory.name}
                  </SelectItem>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-gray-500">
                  {categoryId ? 'No sub-categories found' : 'Select a category first'}
                </div>
              )}
            </div>
          </SelectContent>
        </Select>
      </div>

      <AddSubCategoryModal
      setSubCategories={setSubCategories}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categoryId={categoryId}
        onSave={handleSubCategoryCreated} 
      />
    </>
  );
};
