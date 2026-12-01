// components/admin/AddSubCategoryModal.tsx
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

  // Fetch categories for dropdown
  React.useEffect(() => {
    productApi.getAllCategories()
      .then(setCategories)
      .catch((err) => console.error('Failed to fetch categories:', err));
  }, []);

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
    } catch (err: any) {
      toast({
        title: 'Failed to Create Sub-Category',
        description: err?.response?.data?.detail || err.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl p-0">
          {/* Header */}
          <div className="px-8 py-6 border-b">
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
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit Exist Category</span>
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-8 py-6 space-y-6">
            {/* Category Select */}
            <div className="space-y-2">
              <label className="text-base font-semibold text-gray-900">
                Category Name<span className="text-red-600">*</span>
              </label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="bg-[#ECF2F9] border-gray-200 h-12" style={{ backgroundColor: '#ECF2F9' }}>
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

            {/* Sub-Category Name */}
            <div className="space-y-2">
              <label className="text-base font-semibold text-gray-900">
                Sub-Category Name<span className="text-red-600">*</span>
              </label>
              <Input
                placeholder="Enter Sub-Category Name"
                value={subCategoryName}
                onChange={(e) => setSubCategoryName(e.target.value)}
                className="bg-[#ECF2F9] border-gray-200 h-12 text-base"
                style={{ backgroundColor: '#ECF2F9' }}
              />
            </div>

            {/* Save Button */}
            <Button
              onClick={handleSave}
              disabled={!selectedCategory || !subCategoryName.trim() || isLoading}
              className="w-full bg-red-600 hover:bg-red-700 text-white h-14 text-base font-semibold"
            >
              {isLoading ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <EditSubCategoryModal
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={async (categoryId, subCategoryId, newSubCategoryName) => {
    console.log('Edit sub-category:', { categoryId, subCategoryId, newSubCategoryName });
    setIsEditModalOpen(false);
    // Refetch after update
    const data = await productApi.getAllSubcategories();
    setSubCategories(data);
  }}
      />
    </>
  );
};