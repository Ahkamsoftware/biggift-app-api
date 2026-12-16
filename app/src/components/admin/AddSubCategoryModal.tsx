// components/admin/AddSubCategoryModal.tsx
import { apiErrorMessage } from "@/lib/apiError";
import React from 'react';
import { Edit } from 'lucide-react';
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
import { EditSubCategoryModal } from './EditSubCategoryModal';
import { productApi, Category } from '@/api/productApi';
import { useToast } from '@/hooks/use-toast';

interface AddSubCategoryModalProps {
  open: boolean;
  onClose: () => void;
  categoryId: string;
  setSubCategories:any
  onSave: (categoryId: string, subCategoryName: string) => void;
}

export const AddSubCategoryModal: React.FC<AddSubCategoryModalProps> = ({
  open,
  onClose,
  categoryId,
  onSave,
  setSubCategories
}) => {
  const [selectedCategory, setSelectedCategory] = React.useState(categoryId || '');
  const [subCategoryName, setSubCategoryName] = React.useState('');
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const { toast } = useToast();

  // Sync categoryId prop
  React.useEffect(() => {
    setSelectedCategory(categoryId || '');
  }, [categoryId]);

  const [categoriesStatus, setCategoriesStatus] = React.useState<'idle' | 'loading' | 'error'>('idle');

  // Fetch categories every time the modal opens so the list is never stale/empty
  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCategoriesStatus('loading');
    productApi.getAllCategories()
      .then((data) => {
        if (cancelled) return;
        setCategories(data);
        setCategoriesStatus('idle');
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to fetch categories:', err);
        setCategoriesStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleSave = async () => {
    if (!selectedCategory || !subCategoryName.trim()) return;

    setIsLoading(true);
    try {
      await productApi.createSubcategory({
        name: subCategoryName.trim(),
        category_id: Number(selectedCategory),
        description: '',
        display_order: 0,
        is_active: true,
      });

      toast({
        title: 'Sub-Category Created',
        description: `"${subCategoryName}" has been added successfully.`,
      });

      onSave(selectedCategory, subCategoryName);
      setSubCategoryName('');
    } catch (err) {
      toast({
        title: 'Failed to Create Sub-Category',
        description: apiErrorMessage(err, 'Something went wrong.'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent layout="sections" className="max-w-2xl p-0">
          {/* Header */}
          <div className="px-8 py-6 border-b shrink-0 pr-12">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Add New Sub-Category</h2>
                <p className="text-sm text-gray-500 mt-1">Add New Category for the products</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    onClose();
                    setIsEditModalOpen(true);
                  }}
                  className="flex items-center gap-2 text-brand-600 hover:text-brand-700 font-medium"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit Existing Category</span>
                </button>
              </div>
            </div>
          </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

          {/* Content */}
          <div className="px-8 py-6 space-y-6">
            {/* Category Select */}
            <div className="space-y-2">
              <label className="text-base font-semibold text-gray-900">
                Category Name<span className="text-brand-600">*</span>
              </label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-surface border-gray-200 h-12">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                  {categories.length === 0 && (
                    <div className="px-3 py-2 text-sm text-gray-500">
                      {categoriesStatus === 'loading'
                        ? 'Loading categories…'
                        : categoriesStatus === 'error'
                          ? 'Could not load categories. Close and reopen to retry.'
                          : 'No categories yet. Create a category first.'}
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Sub-Category Name */}
            <div className="space-y-2">
              <label className="text-base font-semibold text-gray-900">
                Sub-Category Name<span className="text-brand-600">*</span>
              </label>
              <Input
                placeholder="Enter Sub-Category Name"
                value={subCategoryName}
                onChange={(e) => setSubCategoryName(e.target.value)}
                className="bg-surface border-gray-200 h-12 text-base"
              />
            </div>

            {/* Save Button */}
            
          </div>
        </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70"><Button
              onClick={handleSave}
              disabled={!selectedCategory || !subCategoryName.trim() || isLoading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold"
            >
              {isLoading ? 'Saving...' : 'Save'}
            </Button></div></DialogContent>
      </Dialog>

      <EditSubCategoryModal
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={async (categoryId, subCategoryId, newSubCategoryName) => {
    setIsEditModalOpen(false);
    // Refetch after update
    const data = await productApi.getAllSubcategories();
    setSubCategories(data);
  }}
      />
    </>
  );
};