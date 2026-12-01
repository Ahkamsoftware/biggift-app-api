// components/admin/EditCategoryModal.tsx
import React from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { productApi, Category } from '@/api/productApi';
import { useToast } from '@/hooks/use-toast';
import { ImageUpload } from './ImageUpload';

interface EditCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (categoryId: string, newCategoryName: string, newSubCategoryName: string) => void;
}

export const EditCategoryModal: React.FC<EditCategoryModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [selectedCategory, setSelectedCategory] = React.useState('');
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = React.useState<string | null>(null);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  // Fetch categories when modal opens
  React.useEffect(() => {
    if (!open) return;
    productApi.getAllCategories()
      .then(setCategories)
      .catch((err) => console.error('Failed to fetch categories:', err));
  }, [open]);

  // Prefill details when category is selected
  React.useEffect(() => {
    if (!selectedCategory) {
      setNewCategoryName('');
      setDescription('');
      setImageFile(null);
      setCurrentImageUrl(null);
      return;
    }
    setIsLoading(true);
    productApi.getCategoryById(Number(selectedCategory))
      .then((data) => {
        setNewCategoryName(data.name);
        setDescription(data.description || '');
        setCurrentImageUrl(data.image_url || null);
        setImageFile(null);
      })
      .catch((err) => console.error('Failed to fetch category:', err))
      .finally(() => setIsLoading(false));
  }, [selectedCategory]);

  const validateImage = (file: File): boolean => {
    const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: 'Invalid File Format',
        description: 'Please upload only PNG, JPG, JPEG, or WebP images.',
        variant: 'destructive',
      });
      return false;
    }
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      toast({
        title: 'File Too Large',
        description: 'Image size should not exceed 2MB.',
        variant: 'destructive',
      });
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!selectedCategory || !newCategoryName.trim()) return;

    setIsLoading(true);
    try {
      await productApi.updateCategory(Number(selectedCategory), {
        name: newCategoryName.trim(),
        description: description.trim(),
        is_active: true,
      });

      if (imageFile) {
        try {
          await productApi.uploadCategoryImage(Number(selectedCategory), imageFile);
        } catch (uploadErr) {
          console.error("Image upload failed:", uploadErr);
          toast({
            title: 'Image Upload Failed',
            description: 'Category details were updated, but the image failed to upload.',
          });
        }
      }

      toast({
        title: 'Category Updated',
        description: `"${newCategoryName}" has been updated successfully.`,
      });

      onSave(selectedCategory, newCategoryName, '');
      handleClose();

    } catch (err: any) {
      toast({
        title: 'Failed to Update Category',
        description: err?.response?.data?.detail || err.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedCategory('');
    setNewCategoryName('');
    setDescription('');
    setImageFile(null);
    setCurrentImageUrl(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl p-0 max-h-[80vh] overflow-y-auto">
        {/* Header */}
        <div className="px-8 py-6 border-b">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Edit Category</h2>
              <p className="text-sm text-gray-500 mt-1">Edit Category for the products</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-6 space-y-6">

          {/* Choose Category */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Choose Category<span className="text-red-600">*</span>
            </label>
            <Select
              value={selectedCategory}
              onValueChange={(value) => {
                setSelectedCategory(value);
              }}
            >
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

          {/* Edit Category Name */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Edit Category Name<span className="text-red-600">*</span>
            </label>
            <Input
              placeholder="Enter Edit Category Name"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              disabled={!selectedCategory || isLoading}
              className="bg-[#ECF2F9] border-gray-200 h-12 text-base"
              style={{ backgroundColor: '#ECF2F9' }}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-base font-semibold text-gray-900">
              Description
            </label>
            <Textarea
              placeholder="Enter Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!selectedCategory || isLoading}
              className="bg-[#ECF2F9] border-gray-200 min-h-[100px] text-base"
            />
          </div>

          {/* Category Image */}
          {selectedCategory && (
            <ImageUpload
              title="Category Image"
              dimension="Square (1:1)"
              recommendedSize="500x500 px"
              value={imageFile || currentImageUrl}
              onChange={(file) => {
                if (file) {
                  if (validateImage(file)) {
                    setImageFile(file);
                  }
                } else {
                  setImageFile(null);
                }
              }}
            />
          )}

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={!selectedCategory || !newCategoryName.trim() || isLoading}
            className="w-full bg-red-600 hover:bg-red-700 text-white h-14 text-base font-semibold"
          >
            {isLoading ? 'Saving...' : 'Save'}
          </Button>

        </div>
      </DialogContent>
    </Dialog>
  );
};