// components/admin/AddBannerModal.tsx
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import bannerAdminApi, { BANNER_TARGET_PAGES } from '@/api/bannerAdminApi';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/apiError';

interface AddBannerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isEdit?: boolean;
  initialData?: Record<string, unknown> | null;
}

export interface BannerFormData {
  title: string;
  targetPage: string;
  description: string;
  metaDescription: string;
  triggerLink: string;
  desktopImage: File | null;
  mobileImage: File | null;
  desktopImageUrl?: string | null;
  mobileImageUrl?: string | null;
  status: string; // DRAFT, PUBLISHED
  isActive: boolean; // true/false
  alwaysActive: boolean;
  startDate: string;
  endDate: string;
}

export const AddBannerModal: React.FC<AddBannerModalProps> = ({ 
  open, 
  onClose, 
  onSuccess,
  isEdit = false,
  initialData = null 
}) => {
  const [activeTab, setActiveTab] = useState('content');
  const [currentBannerId, setCurrentBannerId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState<BannerFormData>({
    title: '',
    targetPage: '',
    description: '',
    metaDescription: '',
    triggerLink: '',
    desktopImage: null,
    mobileImage: null,
    desktopImageUrl: null,
    mobileImageUrl: null,
    status: 'DRAFT',
    isActive: true, // Default to true if published
    alwaysActive: false,
    startDate: '',
    endDate: '',
  });

  const tabs = [
    { id: 'content', label: 'Content & Targeting' },
    { id: 'media', label: 'Image & Media' },
    { id: 'schedule', label: 'Schedule & Settings' },
  ];

  useEffect(() => {
    if (open) {
      if (isEdit && initialData) {
        setFormData({
          title: (initialData.title as string) || '',
          targetPage: (initialData.targetPage as string) || 'home',
          description: (initialData.description as string) || '',
          metaDescription: (initialData.metaDescription as string) || '',
          triggerLink: (initialData.triggerLink as string) || '',
          desktopImage: null,
          mobileImage: null,
          desktopImageUrl: (initialData.desktopImageUrl as string) || null,
          mobileImageUrl: (initialData.mobileImageUrl as string) || null,
          status: (initialData.status as string) || 'DRAFT',
          isActive: initialData.isActive !== undefined ? (initialData.isActive as boolean) : true,
          alwaysActive: (initialData.alwaysActive as boolean) || false,
          startDate: (initialData.startDate as string) || '',
          endDate: (initialData.endDate as string) || '',
        });
        setCurrentBannerId(initialData.id as number);
      } else {
        setFormData({
          title: '',
          targetPage: '',
          description: '',
          metaDescription: '',
          triggerLink: '',
          desktopImage: null,
          mobileImage: null,
          desktopImageUrl: null,
          mobileImageUrl: null,
          status: 'DRAFT',
          isActive: true,
          alwaysActive: false,
          startDate: '',
          endDate: '',
        });
        setCurrentBannerId(null);
      }
      setActiveTab('content');
    }
  }, [open, isEdit, initialData]);

  const handleNextStep1 = async (moveToNext: boolean = true): Promise<boolean> => {
    if (!formData.title.trim() || !formData.targetPage) {
      toast({ title: 'Validation Error', description: 'Title and Target Page are required.', variant: 'destructive' });
      return false;
    }
    
    setIsSaving(true);
    try {
      const payload = {
        title: formData.title,
        target_page: formData.targetPage,
        description: formData.description || null,
        meta_description: formData.metaDescription || null,
        redirect_url: formData.triggerLink || null,
      };

      let id = currentBannerId;
      if (id) {
        await bannerAdminApi.updateBannerStep1(id, payload);
      } else {
        const res = await bannerAdminApi.createBannerStep1(payload);
        id = res.id;
        setCurrentBannerId(res.id);
      }
      
      if (moveToNext) setActiveTab('media');
      return true;
    } catch (error: unknown) {
      toast({ title: 'Error saving step 1', description: apiErrorMessage(error, 'Failed to save content.'), variant: 'destructive' });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const saveStep2 = async () => {
    if (!currentBannerId) return true;
    
    // If we have files, upload them
    if (formData.desktopImage || formData.mobileImage) {
      setIsSaving(true);
      try {
        await bannerAdminApi.updateBannerStep2(
          currentBannerId, 
          formData.desktopImage || undefined, 
          formData.mobileImage || undefined
        );
      } catch (error: unknown) {
        toast({ title: 'Error saving images', description: apiErrorMessage(error, 'Failed to upload images.'), variant: 'destructive' });
        setIsSaving(false);
        return false;
      }
    }
    
    setIsSaving(false);
    return true;
  };

  const handleNextStep2 = async () => {
    const success = await saveStep2();
    if (success) {
      setActiveTab('schedule');
    }
  };

  const handleFinishStep3 = async () => {
    if (!currentBannerId) return;

    setIsSaving(true);
    try {
      // "Always active" hides the dates, so don't send stale ones
      const useDates = !formData.alwaysActive;
      if (useDates && formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
        toast({ variant: "destructive", title: "Check the dates", description: "The end date must be on or after the start date." });
        return;
      }
      const startDateTime = useDates && formData.startDate ? new Date(formData.startDate).toISOString() : null;
      const endDateTime = useDates && formData.endDate ? new Date(formData.endDate).toISOString() : null;

      await bannerAdminApi.updateBannerStep3(currentBannerId, {
        is_active: formData.isActive,
        always_active: formData.alwaysActive,
        start_date: startDateTime,
        end_date: endDateTime,
      });

      toast({ title: 'Success', description: 'Banner saved successfully!' });
      if (onSuccess) onSuccess();
      onClose();
    } catch (error: unknown) {
      toast({ title: 'Error saving schedule', description: apiErrorMessage(error, 'Failed to save schedule settings.'), variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkAsDraft = async () => {
    // only report "saved" (and close) when the save actually worked
    let saved = true;
    if (activeTab === 'content') {
      saved = await handleNextStep1(false);
    } else if (activeTab === 'media') {
      saved = await saveStep2();
    }
    if (!saved) return;
    toast({ title: 'Draft Saved', description: 'Your progress has been saved as a draft.' });
    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-2xl p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold">
                {isEdit ? 'Edit Banner' : 'Add New Banner'}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                {isEdit ? 'Update banner details.' : 'Create a new banner step-by-step.'}
              </p>
            </div>
          </div>
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        <div className="px-6 py-4">
          <ContentTabs tabs={tabs} activeTab={activeTab} onTabChange={(t) => {
            // Prevent arbitrary jumping forward without saving
            if (!currentBannerId && t !== 'content') {
               toast({ description: 'Please complete Step 1 first.' });
               return;
            }
            setActiveTab(t);
          }} />

          {activeTab === 'content' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Banner Title*
                  </label>
                  <Input
                    placeholder="Enter Banner Title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Target Page*
                  </label>
                  <Select
                    value={formData.targetPage}
                    onValueChange={(value) => setFormData({ ...formData, targetPage: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Page" />
                    </SelectTrigger>
                    <SelectContent>
                      {BANNER_TARGET_PAGES.map((pg) => (
                        <SelectItem key={pg.value} value={pg.value}>
                          {pg.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Description
                </label>
                <Textarea
                  placeholder="Type your description here..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={5}
                  className="resize-none"
                />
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
                onChange={(file) => {
                  setFormData({ ...formData, desktopImage: file });
                }}
              />

              <ImageUpload
                title="Mobile Banner (800 X 600 Px)"
                dimension="800X600px"
                recommendedSize="JPG/PNG up to 2MB"
                value={formData.mobileImage || formData.mobileImageUrl}
                onChange={(file) => {
                  setFormData({ ...formData, mobileImage: file });
                }}
              />

              <div className="bg-info-50 border border-info-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Preview Tips</h4>
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                  <li>Use high-quality images with clear text and branding</li>
                  <li>Ensure text is readable on both desktop and mobile versions</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'schedule' && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Banner Active Status
                </label>
                <p className="text-sm text-gray-500 mb-3">Enable Or Disable Banner Visibility on Site</p>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <span className="text-sm font-medium">Enable Banner</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.isActive}
                    aria-label="Enable Banner"
                    onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      formData.isActive ? 'bg-brand-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.isActive ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Always Active
                </label>
                <p className="text-sm text-gray-500 mb-3">Banner Remains Active Without End Date</p>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <span className="text-sm font-medium">Keep Always Active</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.alwaysActive}
                    aria-label="Keep Always Active"
                    onClick={() =>
                      setFormData({ ...formData, alwaysActive: !formData.alwaysActive })
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      formData.alwaysActive ? 'bg-brand-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.alwaysActive ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {!formData.alwaysActive && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      Start Date*
                    </label>
                    <Input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      End Date*
                    </label>
                    <Input
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        </div>
<div className="flex gap-3 shrink-0 flex-wrap items-center justify-end px-6 py-4 border-t bg-gray-50/70">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleMarkAsDraft}
            disabled={!currentBannerId || isSaving}
          >
            Save as Draft & Close
          </Button>

          {activeTab === 'content' && (
            <Button
              className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
              onClick={() => handleNextStep1(true)}
              disabled={isSaving || !formData.title || !formData.targetPage}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save & Next
            </Button>
          )}

          {activeTab === 'media' && (
            <Button
              className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
              onClick={handleNextStep2}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save & Next
            </Button>
          )}

          {activeTab === 'schedule' && (
            <Button
              className="flex-1 bg-success-600 hover:bg-success-700 text-white"
              onClick={handleFinishStep3}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Finish & Publish
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
