// components/admin/AddCategoryModal.tsx
import { apiErrorMessage } from "@/lib/apiError";
import React from 'react';
import { Edit } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EditCategoryModal } from './EditCategoryModal';
import { productApi } from '@/api/productApi';
import { useToast } from '@/hooks/use-toast';
import { ImageUpload } from './ImageUpload';

interface AddCategoryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (categoryName: string) => void;
  onCategoryUpdated?: () => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  open,
  onClose,
  onSave,
  onCategoryUpdated
}) => {
  const [categoryName, setCategoryName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const handleReset = () => {
    setCategoryName('');
    setDescription('');
    setImageFile(null);
  };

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

  const handleCreateCategory = async () => {
    if (!categoryName.trim()) return;

    setIsLoading(true);
    try {
      const slug = categoryName.trim().toLowerCase().replace(/\s+/g, '-');
      const created = await productApi.createCategory({
        name: categoryName.trim(),
        slug,
        description: description.trim(),
        image_url: null,
        display_order: 0,
        is_active: true,
      });

      if (imageFile) {
        try {
          await productApi.uploadCategoryImage(created.id, imageFile);
        } catch (uploadErr) {
          console.error("Image upload failed:", uploadErr);
          toast({
            title: 'Image Upload Failed',
            description: 'Category was created, but the image failed to upload.',
          });
        }
      }

      toast({
        title: 'Category Created',
        description: `"${categoryName}" has been created successfully.`,
      });

      onSave(categoryName);
      handleReset();
      onClose();

    } catch (err) {
      toast({
        title: 'Failed to Create Category',
        description: apiErrorMessage(err, 'Something went wrong.'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={() => { onClose(); handleReset(); }}>
        <DialogContent layout="sections" className="max-w-2xl p-0">
          {/* Header */}
          <div className="px-8 py-6 border-b shrink-0 pr-12">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Add New Category</h2>
                <p className="text-sm text-gray-500 mt-1">Add New Category for the products</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { onClose(); setIsEditModalOpen(true); }}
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

            {/* Category Name */}
            <div className="space-y-2">
              <label className="text-base font-semibold text-gray-900">
                Category Name<span className="text-brand-600">*</span>
              </label>
              <Input
                placeholder="Enter Category Name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="bg-surface border-gray-200 h-12 text-base"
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
                className="bg-surface border-gray-200 min-h-[100px] text-base"
              />
            </div>

            {/* Category Image */}
            <ImageUpload
              title="Category Image"
              dimension="Square (1:1)"
              recommendedSize="500x500 px"
              value={imageFile}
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

            {/* Save Button */}
            

          </div>
        </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70"><Button
              onClick={handleCreateCategory}
              disabled={!categoryName.trim() || isLoading}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold"
            >
              {isLoading ? 'Saving...' : 'Save'}
            </Button></div></DialogContent>
      </Dialog>

      <EditCategoryModal
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={(categoryId, newCategoryName) => {
          setIsEditModalOpen(false);
          onCategoryUpdated?.();
        }}
      />
    </>
  );
};