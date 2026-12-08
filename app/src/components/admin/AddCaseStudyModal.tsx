// components/admin/AddCaseStudyModal.tsx
import React, { useEffect } from 'react';
import { X } from 'lucide-react';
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
import { ImageUpload } from './ImageUpload';

interface AddCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: CaseStudyFormData) => void;
  isEdit?: boolean;
  initialData?: CaseStudyFormData | null;
}

export interface CaseStudyFormData {
  id?: number;
  title: string;
  clientName: string;
  clientIndustry: string;
  employeeCount: string;
  duration: string;
  budget: string;
  publishDate: string;
  status: string;
  authorName: string;
  positionTitle: string;
  featuredCaseStudy: boolean;
  challenge: string;
  solution: string;
  result: string;
  implementationProcess: string;
  implementationDetails: string;
  outstandingResults: string;
  metaDescription: string;
  desktopBanner: File | null;
  mobileBanner: File | null;
  thumbnail: File | null;
}

export const AddCaseStudyModal: React.FC<AddCaseStudyModalProps> = ({ open, onClose, onSave, isEdit = false, initialData = null }) => {
  const [formData, setFormData] = React.useState<CaseStudyFormData>({
    title: '',
    clientName: '',
    clientIndustry: '',
    employeeCount: '',
    duration: '',
    budget: '',
    publishDate: '',
    status: 'draft',
    authorName: '',
    positionTitle: '',
    featuredCaseStudy: false,
    challenge: '',
    solution: '',
    result: '',
    implementationProcess: '',
    implementationDetails: '',
    outstandingResults: '',
    metaDescription: '',
    desktopBanner: null,
    mobileBanner: null,
    thumbnail: null,
  });

  useEffect(() => {
    if (open) {
      if (isEdit && initialData) {
        setFormData(initialData);
      } else {
        setFormData({
          title: '',
          clientName: '',
          clientIndustry: '',
          employeeCount: '',
          duration: '',
          budget: '',
          publishDate: '',
          status: 'draft',
          authorName: '',
          positionTitle: '',
          featuredCaseStudy: false,
          challenge: '',
          solution: '',
          result: '',
          implementationProcess: '',
          implementationDetails: '',
          outstandingResults: '',
          metaDescription: '',
          desktopBanner: null,
          mobileBanner: null,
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

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-3xl p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10 shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">{isEdit ? 'Edit Case Study' : 'Add New Case Studies'}</DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                {isEdit ? 'Update case study details and save changes' : 'Create a new Case Studies with complete details and it will reflect in case studies page'}
              </p>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        <div className="px-6 py-6 space-y-5">
          {/* Row 1: Case Studies Title & Client Name */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Case Studies Title*
              </label>
              <Input
                placeholder="Enter Case Studies Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Client Name*
              </label>
              <Input
                placeholder="Enter Client Name"
                value={formData.clientName}
                onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                className="bg-gray-50"
              />
            </div>
          </div>

          {/* Row 2: Client Industry & Employee Count */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Client Industry*
              </label>
              <Input
                placeholder="Enter Client Industry"
                value={formData.clientIndustry}
                onChange={(e) => setFormData({ ...formData, clientIndustry: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Employee Count*
              </label>
              <Input
                placeholder="Enter Budget in Rs."
                value={formData.employeeCount}
                onChange={(e) => setFormData({ ...formData, employeeCount: e.target.value })}
                className="bg-gray-50"
              />
            </div>
          </div>

          {/* Row 3: Duration & Budget */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Duration*
              </label>
              <Input
                placeholder="Enter Client Industry"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Budget*
              </label>
              <Input
                placeholder="Enter Budget in Rs."
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                className="bg-gray-50"
              />
            </div>
          </div>



          {/* Row: Publish Date & Time, Status */}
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
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row: Author Name & Position/Title */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Author Name*
              </label>
              <Input
                placeholder="Enter Case Studies Title"
                value={formData.authorName}
                onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-900 mb-2 block">
                Position/Title*
              </label>
              <Input
                placeholder="Enter Client Name"
                value={formData.positionTitle}
                onChange={(e) => setFormData({ ...formData, positionTitle: e.target.value })}
                className="bg-gray-50"
              />
            </div>
          </div>

          {/* Featured Case Studies Toggle */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-gray-900">
                Featured Case Studies
              </label>
              <button
                onClick={() => setFormData({ ...formData, featuredCaseStudy: !formData.featuredCaseStudy })}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  formData.featuredCaseStudy ? 'bg-brand-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    formData.featuredCaseStudy ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Challenge */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Challenge*
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.challenge} 
                onChange={(val) => setFormData({ ...formData, challenge: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Solution */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Solution*
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.solution} 
                onChange={(val) => setFormData({ ...formData, solution: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Result */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Result*
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.result} 
                onChange={(val) => setFormData({ ...formData, result: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Implementation Process */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Implementation Process
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.implementationProcess} 
                onChange={(val) => setFormData({ ...formData, implementationProcess: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Implementation Details */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Implementation Details
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.implementationDetails} 
                onChange={(val) => setFormData({ ...formData, implementationDetails: val })} 
                className="h-32 mb-12"
              />
            </div>
          </div>

          {/* Outstanding Results */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-2 block">
              Outstanding Results (Highlights)
            </label>
            <div className="bg-white">
              <ReactQuill 
                theme="snow" 
                value={formData.outstandingResults} 
                onChange={(val) => setFormData({ ...formData, outstandingResults: val })} 
                className="h-32 mb-12"
              />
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

          {/* Image Uploads */}
          <ImageUpload
            title="Desktop Banner (980 X 470 Px)"
            dimension="980X470px"
            recommendedSize="980×470px, JPG/PNG up to 2MB"
            value={formData.desktopBanner}
            onChange={(file) => setFormData({ ...formData, desktopBanner: file })}
          />

          <ImageUpload
            title="Mobile Banner (800 X 600 Px)"
            dimension="800X600px"
            recommendedSize="800×600px, JPG/PNG up to 2MB"
            value={formData.mobileBanner}
            onChange={(file) => setFormData({ ...formData, mobileBanner: file })}
          />

          <ImageUpload
            title="Thumbnail (400 X 260 Px)"
            dimension="400X260px"
            recommendedSize="400×260px, JPG/PNG up to 2MB"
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
    </Dialog>
  );
};
