// components/admin/AddBlogModal.tsx
import { apiErrorMessage } from "@/lib/apiError";
import React, { useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { X } from 'lucide-react';
import cmsAdminApi from '@/api/cmsAdminApi';
import { useToast } from '@/hooks/use-toast';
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
import { ContentTabs } from './ContentTabs';
import { ImageUpload } from './ImageUpload';

interface AddBlogModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  isEdit?: boolean;
  initialData?: BlogFormData | null;
}

export interface BlogFormData {
  id?: number;
  title: string;
  targetPage: string;
  description: string;
  content: string;
  metaDescription: string;
  triggerLink: string;
  desktopImage: File | null;
  mobileImage: File | null;
  thumbnail: File | null;
  /** current images when editing */
  desktopImageUrl?: string | null;
  mobileImageUrl?: string | null;
  thumbnailUrl?: string | null;
  status: boolean;
  alwaysActive: boolean;
  startDate: string;
  endDate: string;
}

export const AddBlogModal: React.FC<AddBlogModalProps> = ({ open, onClose, onSuccess, isEdit = false, initialData = null }) => {
  const [activeTab, setActiveTab] = React.useState('content');
  const [createdBlogId, setCreatedBlogId] = React.useState<number | null>(null);
  const { toast } = useToast();
  const [formData, setFormData] = React.useState<BlogFormData>({
    title: '',
    targetPage: 'landing',
    description: '',
    content: '',
    metaDescription: '',
    triggerLink: '',
    desktopImage: null,
    mobileImage: null,
    thumbnail: null,
    status: true,
    alwaysActive: false,
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    if (open) {
      if (isEdit && initialData) {
        setFormData(initialData);
      } else {
        setFormData({
          title: '',
          targetPage: 'landing',
          description: '',
          content: '',
          metaDescription: '',
          triggerLink: '',
          desktopImage: null,
          mobileImage: null,
          thumbnail: null,
          status: true,
          alwaysActive: false,
          startDate: '',
          endDate: '',
        });
      }
      setActiveTab('content');
      setCreatedBlogId(null);
    }
  }, [open, isEdit, initialData]);

  const tabs = [
    { id: 'content', label: 'Content & Targeting' },
    { id: 'media', label: 'Image & Media' },
    { id: 'schedule', label: 'Schedule & Settings' },
  ];

  const handleSaveStep1 = async (closeOnSuccess = false) => {
    if (!formData.title.trim()) {
      toast({ variant: "destructive", title: "Blog title is required", description: "Add a title before saving." });
      return;
    }
    if (!formData.content.replace(/<[^>]*>/g, "").trim()) {
      toast({ variant: "destructive", title: "Blog content is required", description: "Write the blog content before saving." });
      return;
    }
    try {
      let blogId = isEdit ? initialData?.id : createdBlogId;
      const contentBlocks = formData.content ? [{ type: 'paragraph', value: formData.content, order: 1 }] : [];

      if (blogId) {
        await cmsAdminApi.updateBlogStep1(blogId, {
          title: formData.title,
          target_page: formData.targetPage || 'landing',
          description: formData.description,
          meta_description: formData.metaDescription,
          redirect_url: formData.triggerLink,
          content_blocks: contentBlocks,
        });
      } else {
        const blog = await cmsAdminApi.createBlogStep1({
          title: formData.title,
          target_page: formData.targetPage || 'landing',
          description: formData.description,
          meta_description: formData.metaDescription,
          redirect_url: formData.triggerLink,
          content_blocks: contentBlocks,
        });
        blogId = blog.id;
        setCreatedBlogId(blogId);
      }

      toast({
        title: "Success",
        description: closeOnSuccess ? "Content saved as draft." : "Content saved. Moving to Media step.",
      });

      if (closeOnSuccess) {
        onSuccess();
        onClose();
      } else {
        setActiveTab("media");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: apiErrorMessage(error, "Failed to save content"),
      });
    }
  };

  const handleSaveStep2 = async (closeOnSuccess = false) => {
    try {
      const blogId = isEdit ? initialData?.id : createdBlogId;
      if (!blogId) {
        toast({ variant: "destructive", title: "Error", description: "Please save Content Details first." });
        return;
      }

      if (formData.desktopImage || formData.mobileImage || formData.thumbnail) {
        await cmsAdminApi.updateBlogStep2(blogId, formData.desktopImage, formData.mobileImage, formData.thumbnail);
      }

      toast({
        title: "Success",
        description: closeOnSuccess ? "Media saved as draft." : "Media saved. Moving to Schedule step.",
      });

      if (closeOnSuccess) {
        onSuccess();
        onClose();
      } else {
        setActiveTab("schedule");
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: apiErrorMessage(error, "Failed to save media"),
      });
    }
  };

  const handleSaveStep3 = async (closeOnSuccess = false) => {
    try {
      const blogId = isEdit ? initialData?.id : createdBlogId;
      if (!blogId) {
        toast({ variant: "destructive", title: "Error", description: "Please save Content Details first." });
        return;
      }

      // "Always active" hides the dates, so don't send stale ones
      const useDates = !formData.alwaysActive;
      if (useDates && formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
        toast({ variant: "destructive", title: "Check the dates", description: "The end date must be on or after the start date." });
        return;
      }
      const startDateTime = useDates && formData.startDate ? new Date(formData.startDate).toISOString() : null;
      const endDateTime = useDates && formData.endDate ? new Date(formData.endDate).toISOString() : null;

      await cmsAdminApi.updateBlogStep3(blogId, {
        is_active: formData.status,
        always_active: formData.alwaysActive,
        start_date: startDateTime,
        end_date: endDateTime,
      });

      toast({
        title: "Success",
        description: "Blog settings saved successfully!",
      });

      onSuccess();
      onClose();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: apiErrorMessage(error, "Failed to save schedule settings"),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-2xl p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold">{isEdit ? 'Edit Blog' : 'Add New Blog'}</DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                {isEdit ? 'Update blog details and save changes' : 'Create a new blog with complete details and it will reflect in Blog page'}
              </p>
            </div>
         
          </div>
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        <div className="px-6 py-4">
          <ContentTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

          {activeTab === 'content' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Blog Title*
                  </label>
                  <Input
                    placeholder="Enter Blog Title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Target Page
                  </label>
                  <Select
                    value={formData.targetPage}
                    onValueChange={(value) => setFormData({ ...formData, targetPage: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Page" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="landing">Landing Page</SelectItem>
                      <SelectItem value="home">Home Page</SelectItem>
                      <SelectItem value="category">Category Pages</SelectItem>
                      <SelectItem value="product">Product Pages</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Description (Short Excerpt)
                </label>
                <Textarea
                  placeholder="Type your description here..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="resize-none"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Blog Content*
                </label>
                <div className="bg-white">
                  <ReactQuill 
                    theme="snow" 
                    value={formData.content} 
                    onChange={(val) => setFormData({ ...formData, content: val })} 
                    className="h-48 mb-12"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Meta Description
                </label>
                <Textarea
                  placeholder="Enter Meta Description for SEO"
                  value={formData.metaDescription}
                  onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                  rows={4}
                  className="resize-none"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Trigger Link / Page URL
                </label>
                <Input
                  placeholder="Paste URL"
                  value={formData.triggerLink}
                  onChange={(e) => setFormData({ ...formData, triggerLink: e.target.value })}
                />
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-4">
              <ImageUpload
                title="Desktop Banner (1200 X 400 Px)"
                dimension="1200X400px"
                recommendedSize="JPG/PNG up to 2MB"
                value={formData.desktopImage || formData.desktopImageUrl}
                onChange={(file) => setFormData({ ...formData, desktopImage: file })}
              />

              <ImageUpload
                title="Mobile Banner (800 X 600 Px)"
                dimension="800X600px"
                recommendedSize="JPG/PNG up to 2MB"
                value={formData.mobileImage || formData.mobileImageUrl}
                onChange={(file) => setFormData({ ...formData, mobileImage: file })}
              />

              <ImageUpload
                title="Thumbnail (400 X 260 Px)"
                dimension="400X260px"
                recommendedSize="JPG/PNG up to 2MB"
                value={formData.thumbnail || formData.thumbnailUrl}
                onChange={(file) => setFormData({ ...formData, thumbnail: file })}
              />

              <div className="bg-info-50 border border-info-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Preview Tips</h4>
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                  <li>Use high-quality images with clear text and branding</li>
                  <li>Ensure text is readable on both desktop and mobile versions</li>
                  <li>Test banner visibility across different screen sizes</li>
                  <li>Include a clear call-to-action button or text</li>
                </ul>
              </div>
            </div>
          )}

   {activeTab === 'schedule' && (
  <div className="space-y-8">
    {/* Banner Status */}
    <div className="bg-gray-50 rounded-lg p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-base font-semibold text-gray-900 mb-1">Blog Status</h3>
          <p className="text-sm text-gray-500">Show or hide this blog on the site</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={formData.status}
          aria-label="Blog status"
          onClick={() => setFormData({ ...formData, status: !formData.status })}
          className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors ${
            formData.status ? 'bg-brand-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              formData.status ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>

    {/* Always Active */}
    <div className="bg-gray-50 rounded-lg p-5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-base font-semibold text-gray-900 mb-1">Always Active</h3>
          <p className="text-sm text-gray-500">Blog stays live with no end date</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={formData.alwaysActive}
          aria-label="Always active"
          onClick={() =>
            setFormData({ ...formData, alwaysActive: !formData.alwaysActive })
          }
          className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors ${
            formData.alwaysActive ? 'bg-brand-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              formData.alwaysActive ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>

    {/* Date Pickers - Show when Always Active is OFF */}
    {!formData.alwaysActive && (
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-gray-900 mb-2 block">
            Start Date*
          </label>
          <div className="relative">
            <Input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="bg-gray-50 pr-10"
              placeholder="dd/mm/yyyy"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-900 mb-2 block">
            End Date*
          </label>
          <div className="relative">
            <Input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="bg-gray-50 pr-10"
              placeholder="dd/mm/yyyy"
            />
          </div>
        </div>
      </div>
    )}
  </div>
)}


        </div>

        </div>
<div className="flex gap-3 shrink-0 flex-wrap items-center justify-end px-6 py-4 border-t bg-gray-50/70">
          {activeTab === 'content' && (
            <>
              <Button variant="outline" className="flex-1" onClick={() => handleSaveStep1(true)}>Mark As Draft</Button>
              <Button className="flex-1 bg-brand-600 hover:bg-brand-700 text-white" onClick={() => handleSaveStep1(false)}>Save & Next</Button>
            </>
          )}

          {activeTab === 'media' && (
            <>
              <Button variant="outline" onClick={() => setActiveTab('content')}>Back</Button>
              <Button variant="outline" className="flex-1" onClick={() => handleSaveStep2(true)}>Mark As Draft</Button>
              <Button className="flex-1 bg-brand-600 hover:bg-brand-700 text-white" onClick={() => handleSaveStep2(false)}>Save & Next</Button>
            </>
          )}

          {activeTab === 'schedule' && (
            <>
              <Button variant="outline" onClick={() => setActiveTab('media')}>Back</Button>
              <Button className="flex-1 bg-brand-600 hover:bg-brand-700 text-white" onClick={() => handleSaveStep3(false)}>Save & Finish</Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
