// components/admin/AddCatalogueModal.tsx
import React, { useEffect } from 'react';
import { X, FileText, ChevronDown } from 'lucide-react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageUpload } from './ImageUpload';

interface AddCatalogueModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: CatalogueFormData) => void;
  isEdit?: boolean;
  initialData?: CatalogueFormData | null;
  themesList: Array<{ id: number; title: string }>;
  categories?: any[];
  onCategoryAdded?: (category: any) => void;
}

export interface CatalogueFormData {
  id?: number;
  title: string;
  category: string;
  description: string;
  themeIds: number[];
  productCount: number;
  priceRange: string;
  pages: number;
  publishDate: string;
  status: string;
  featuredCatalogue: boolean;
  metaDescription: string;
  catalogueFile: File | null;
  thumbnail: File | null;
}

// File Upload Component for PDF
interface FileUploadProps {
  title: string;
  accept: string;
  value?: File | null;
  onChange: (file: File | null) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ title, accept, value, onChange }) => {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onChange(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onChange(file);
  };

  return (
    <div className="mb-6">
      <h3 className="text-base font-semibold text-gray-900 mb-3">{title}</h3>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-brand-600 transition-colors cursor-pointer"
      >
        <input
          type="file"
          accept={accept}
          onChange={handleChange}
          className="hidden"
          id={`upload-${title}`}
        />
        <label htmlFor={`upload-${title}`} className="cursor-pointer">
          {value ? (
            <div className="flex items-center justify-center gap-2">
              <FileText className="w-10 h-10 text-brand-600" />
              <span className="text-sm text-gray-700">{value.name}</span>
            </div>
          ) : (
            <>
              <FileText className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="text-sm">
                <span className="text-brand-600 font-medium">Click to upload</span>
                <span className="text-gray-500"> or drag and drop</span>
              </p>
              <p className="text-xs text-gray-500 mt-1">Recommended: PDF</p>
            </>
          )}
        </label>
      </div>
    </div>
  );
};

export const AddCatalogueModal: React.FC<AddCatalogueModalProps> = ({ open, onClose, onSave, isEdit = false, initialData = null, themesList = [], categories = [], onCategoryAdded }) => {
  const [formData, setFormData] = React.useState<CatalogueFormData>({
    title: '',
    category: '',
    description: '',
    themeIds: [],
    productCount: 0,
    priceRange: '',
    pages: 0,
    publishDate: '',
    status: 'draft',
    featuredCatalogue: false,
    metaDescription: '',
    catalogueFile: null,
    thumbnail: null,
  });

  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [isAddingCategory, setIsAddingCategory] = React.useState(false);

  useEffect(() => {
    if (open) {
      if (isEdit && initialData) {
        setFormData(initialData);
      } else {
        setFormData({
          title: '',
          category: '',
          description: '',
          themeIds: [],
          productCount: 0,
          priceRange: '',
          pages: 0,
          publishDate: '',
          status: 'draft',
          featuredCatalogue: false,
          metaDescription: '',
          catalogueFile: null,
          thumbnail: null,
        });
      }
    }
  }, [open, isEdit, initialData]);

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  const handleMarkAsDraft = () => {
    console.log('Marked as draft:', formData);
    onClose();
  };

  const handleAddNewCategory = async () => {
    if (!newCategoryName.trim()) return;
    setIsAddingCategory(true);
    try {
      // Create it via API
      import('@/api/cmsAdminApi').then(async (module) => {
        const newCat = await module.default.createCatalogueCategory(newCategoryName);
        if (onCategoryAdded) onCategoryAdded(newCat);
        setFormData({ ...formData, category: newCat.id.toString() });
        setIsAddCategoryModalOpen(false);
        setNewCategoryName('');
      }).catch(err => {
        console.error('Failed to import cmsAdminApi', err);
      });
    } catch (error) {
      console.error('Failed to add category', error);
    } finally {
      setIsAddingCategory(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-3xl p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10 shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">{isEdit ? 'Edit Catalogue' : 'Add New Catalogue'}</DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                {isEdit ? 'Update catalogue details and save changes' : 'Create a new Catalogue with complete details and it will reflect in Catalogue page.'}
              </p>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        <div className="px-6 py-6 space-y-5">
          {/* Row 1: Catalogue Title & Select Category */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Catalogue Title*
              </label>
              <Input
                placeholder="Enter Catalogue Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Select Category*
              </label>
              <Select
                value={formData.category}
                onValueChange={(value) => {
                  if (value === 'ADD_NEW') {
                    setIsAddCategoryModalOpen(true);
                  } else {
                    setFormData({ ...formData, category: value });
                  }
                }}
              >
                <SelectTrigger className="bg-gray-50">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat: any) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                  ))}
                  {categories.length === 0 && <SelectItem value="none" disabled>No categories available</SelectItem>}
                  <SelectItem value="ADD_NEW" className="text-brand-600 font-medium bg-brand-50 mt-2 cursor-pointer border-t hover:bg-brand-100">
                    + Add New Category
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Description
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.description} 
                onChange={(val) => setFormData({ ...formData, description: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Row 2: Select Themes & Product Count */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Select Themes*
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between bg-gray-50 border-gray-300 font-normal">
                    {formData.themeIds.length > 0 
                      ? `${formData.themeIds.length} selected`
                      : "Select Themes..."}
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] max-h-60 overflow-y-auto">
                  {themesList.map((theme) => (
                    <DropdownMenuCheckboxItem
                      key={theme.id}
                      checked={formData.themeIds.includes(theme.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setFormData({ ...formData, themeIds: [...formData.themeIds, theme.id] });
                        } else {
                          setFormData({ ...formData, themeIds: formData.themeIds.filter(id => id !== theme.id) });
                        }
                      }}
                    >
                      {theme.title}
                    </DropdownMenuCheckboxItem>
                  ))}
                  {themesList.length === 0 && <div className="p-2 text-sm text-gray-500 text-center">No themes available</div>}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Product Count*
              </label>
              <Input
                type="number"
                placeholder="0"
                value={formData.productCount || ''}
                onChange={(e) => setFormData({ ...formData, productCount: parseInt(e.target.value) || 0 })}
                className="bg-gray-50"
              />
            </div>
          </div>

          {/* Row 3: Price range & No. of Pages */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Price range*
              </label>
              <Input
                placeholder="Eg $50 - $500"
                value={formData.priceRange}
                onChange={(e) => setFormData({ ...formData, priceRange: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                No. of Pages*
              </label>
              <Input
                type="number"
                placeholder="Eg: 200"
                value={formData.pages || ''}
                onChange={(e) => setFormData({ ...formData, pages: parseInt(e.target.value) || 0 })}
                className="bg-gray-50"
              />
            </div>
          </div>

          {/* Row 4: Publish Date & Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Publish Date & Time*
              </label>
              <Input
                type="date"
                value={formData.publishDate}
                onChange={(e) => setFormData({ ...formData, publishDate: e.target.value })}
                className="bg-gray-50"
                placeholder="Enter Client Industry"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Status*
              </label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger className="bg-gray-50">
                  <SelectValue placeholder="draft" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Featured Catalogue Toggle */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-gray-900">
                Featured Catalogue
              </label>
              <button
                onClick={() => setFormData({ ...formData, featuredCatalogue: !formData.featuredCatalogue })}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  formData.featuredCatalogue ? 'bg-brand-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    formData.featuredCatalogue ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Meta Description */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Meta Description*
            </label>
            <Textarea
              placeholder="Enter Meta Description for SEO"
              value={formData.metaDescription}
              onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
              rows={5}
              className="resize-none bg-gray-50"
            />
          </div>

          {/* Upload Catalogue PDF */}
          <FileUpload
            title="Upload Catalogue"
            accept=".pdf"
            value={formData.catalogueFile}
            onChange={(file) => setFormData({ ...formData, catalogueFile: file })}
          />

          {/* Thumbnail Image */}
          <ImageUpload
            title="Thumbnail (400 X 260 Px)"
            dimension="400X260px"
            recommendedSize="800×600px, JPG/PNG up to 2MB"
            value={formData.thumbnail}
            onChange={(file) => setFormData({ ...formData, thumbnail: file })}
          />
        </div>

        </div>
<div className="flex gap-3 shrink-0 flex-wrap items-center justify-end px-6 py-4 border-t bg-gray-50/70">
          <Button
            variant="outline"
            className="flex-1 border-brand-600 text-brand-600 hover:bg-brand-50"
            onClick={handleMarkAsDraft}
          >
            Mark As Draft
          </Button>
          <Button
            className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
            onClick={handleSave}
          >
            Save
          </Button>
        </div>
      </DialogContent>

      {/* Add New Category Modal */}
      <Dialog open={isAddCategoryModalOpen} onOpenChange={setIsAddCategoryModalOpen}>
        <DialogContent layout="sections" className="sm:max-w-[400px]">
          <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
            <DialogTitle>Add New Category</DialogTitle>
          </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
          <div className="py-4">
            <label className="text-sm font-medium text-gray-900 mb-2 block">Category Name*</label>
            <Input 
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Premium Gifts"
              autoFocus
            />
          </div>
          </div>
<div className="flex justify-end gap-3 shrink-0 flex-wrap items-center px-6 py-4 border-t bg-gray-50/70">
            <Button variant="outline" onClick={() => setIsAddCategoryModalOpen(false)}>Cancel</Button>
            <Button 
              className="bg-brand-600 hover:bg-brand-700 text-white" 
              onClick={handleAddNewCategory}
              disabled={isAddingCategory || !newCategoryName.trim()}
            >
              {isAddingCategory ? 'Adding...' : 'Save Category'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
