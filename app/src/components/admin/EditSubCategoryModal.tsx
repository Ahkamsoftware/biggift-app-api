// components/admin/EditSubCategoryModal.tsx
import { apiErrorMessage } from "@/lib/apiError";
import React from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { productApi, Category, Subcategory } from '@/api/productApi';
import { useToast } from '@/hooks/use-toast';

interface EditSubCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (categoryId: string, subCategoryId: string, newSubCategoryName: string) => void;
}

export const EditSubCategoryModal: React.FC<EditSubCategoryModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [selectedCategory, setSelectedCategory] = React.useState('');
  const [selectedSubCategory, setSelectedSubCategory] = React.useState('');
  const [newSubCategoryName, setNewSubCategoryName] = React.useState('');
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [subCategories, setSubCategories] = React.useState<Subcategory[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  // Fetch categories on open
  React.useEffect(() => {
    if (!open) return;
    productApi.getAllCategories()
      .then(setCategories)
      .catch((err) => console.error('Failed to fetch categories:', err));
  }, [open]);

  // Fetch subcategories when category changes
  React.useEffect(() => {
    if (!selectedCategory) return;
    productApi.getAllSubcategories()
      .then(setSubCategories)
      .catch((err) => console.error('Failed to fetch subcategories:', err));
  }, [selectedCategory]);

  // Prefill name when subcategory is selected
  React.useEffect(() => {
    if (!selectedSubCategory) return;
    productApi.getSubcategoryById(Number(selectedSubCategory))
      .then((data) => setNewSubCategoryName(data.name))
      .catch((err) => console.error('Failed to fetch subcategory:', err));
  }, [selectedSubCategory]);

  const filteredSubCategories = subCategories.filter(
    (sub) => String(sub.category_id) === String(selectedCategory)
  );

  const handleSave = async () => {
    if (!selectedCategory || !selectedSubCategory || !newSubCategoryName.trim()) return;

    setIsLoading(true);
    try {
      await productApi.updateSubcategory(Number(selectedSubCategory), {
        name: newSubCategoryName.trim(),
        description: '',
        display_order: 0,
        is_active: true,
      });

      toast({
        title: 'Sub-Category Updated',
        description: `"${newSubCategoryName}" has been updated successfully.`,
      });

      onSave(selectedCategory, selectedSubCategory, newSubCategoryName);
      handleClose();

    } catch (err) {
      toast({
        title: 'Failed to Update Sub-Category',
        description: apiErrorMessage(err, 'Something went wrong.'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedCategory('');
    setSelectedSubCategory('');
    setNewSubCategoryName('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent layout="sections" className="max-w-2xl p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Edit Sub-Category</h2>
              <p className="text-sm text-gray-500 mt-1">Edit Sub-Category for the products</p>
            </div>
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="px-8 py-6 space-y-6">

          {/* Choose Category */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Choose Category<span className="text-brand-600">*</span>
            </label>
            <Select
              value={selectedCategory}
              onValueChange={(value) => {
                setSelectedCategory(value);
                setSelectedSubCategory('');
                setNewSubCategoryName('');
              }}
            >
              <SelectTrigger className="bg-surface border-gray-200 h-12">
                <SelectValue placeholder="Select Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Choose Sub-Category */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Choose Sub-Category<span className="text-brand-600">*</span>
            </label>
            <Select
              value={selectedSubCategory}
              onValueChange={setSelectedSubCategory}
              disabled={!selectedCategory}
            >
              <SelectTrigger className="bg-surface border-gray-200 h-12">
                <SelectValue placeholder="Select Sub-Category" />
              </SelectTrigger>
              <SelectContent>
                {filteredSubCategories.length > 0 ? (
                  filteredSubCategories.map((sub) => (
                    <SelectItem key={sub.id} value={String(sub.id)}>
                      {sub.name}
                    </SelectItem>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-gray-500">
                    No sub-categories available
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* New Sub-Category Name */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Edit Sub-Category Name<span className="text-brand-600">*</span>
            </label>
            <Input
              placeholder="Enter Edit Sub-Category Name"
              value={newSubCategoryName}
              onChange={(e) => setNewSubCategoryName(e.target.value)}
              disabled={!selectedSubCategory}
              className="bg-surface border-gray-200 h-12 text-base"
            />
          </div>

          {/* Save Button */}
          

        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70"><Button
            onClick={handleSave}
            disabled={!selectedCategory || !selectedSubCategory || !newSubCategoryName.trim() || isLoading}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold"
          >
            {isLoading ? 'Saving...' : 'Save'}
          </Button></div></DialogContent>
    </Dialog>
  );
};