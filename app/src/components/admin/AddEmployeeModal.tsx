// components/admin/AddEmployeeModal.tsx
import React, { useState } from 'react';
import { X, Info, Download, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/lib/notify';
import userAdminApi from '@/api/userAdminApi';

interface AddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  companyName: string;
  /** Resolve false to keep the modal open (e.g. the API rejected it). */
  onSave: (employeeData: EmployeeFormData) => void | boolean | Promise<void | boolean>;
  /** Upload a CSV of employees; resolve true on success to close the modal. */
  onBulkUpload?: (file: File) => Promise<boolean>;
}

export interface EmployeeFormData {
  fullName: string;
  email: string;
  mobileNumber: string;
  department: string;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  open,
  onClose,
  companyName,
  onSave,
  onBulkUpload,
}) => {
  const [activeTab, setActiveTab] = useState('single');
  const [csvFile, setCSVFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<EmployeeFormData>({
    fullName: '',
    email: '',
    mobileNumber: '',
    department: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof EmployeeFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const validate = () => {
    const e: Partial<Record<keyof EmployeeFormData, string>> = {};
    if (!formData.fullName.trim()) e.fullName = "Enter the employee's full name.";
    if (!formData.email.trim()) e.email = "Enter the company email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) e.email = "Enter a valid email address.";
    const digits = formData.mobileNumber.replace(/\D/g, "");
    if (!digits) e.mobileNumber = "Enter a mobile number.";
    else if (digits.length < 10 || digits.length > 13) e.mobileNumber = "Enter a valid mobile number (10 digits).";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const fieldError = (k: keyof EmployeeFormData) =>
    errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCSVFile(e.target.files[0]);
    }
  };

  // The backend's own template, so the columns always match what the importer expects.
  const handleDownloadSample = async () => {
    try {
      const blob = await userAdminApi.downloadImportTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'employee_import_template.csv';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      notify.error('Couldn\'t download the template. Please try again.');
    }
  };

  const handleSave = async () => {
    if (activeTab === 'single') {
      if (!validate()) return;
      setSaving(true);
      try {
        const ok = await onSave({ ...formData, fullName: formData.fullName.trim(), email: formData.email.trim() });
        if (ok !== false) handleClose();
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!csvFile) {
      notify.error('Choose a CSV file to upload.');
      return;
    }
    if (!onBulkUpload) {
      notify.error('Bulk upload is not available here.');
      return;
    }
    setUploading(true);
    try {
      if (await onBulkUpload(csvFile)) handleClose();
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      fullName: '',
      email: '',
      mobileNumber: '',
      department: '',
    });
    setCSVFile(null);
    setErrors({});
    setActiveTab('single');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent layout="sections" className="max-w-[1100px] p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900">
                Add New Employee For {companyName}
              </DialogTitle>
              <DialogDescription className="text-base text-gray-600 mt-1">
                Add new Employee for {companyName} with complete details.
              </DialogDescription>
            </div>
          
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="px-8 py-6">
          {/* Updated Tabs - Fixed Border Radius */}
          <div className="bg-brand-100 rounded-[16px] p-1 mb-6">
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => setActiveTab('single')}
                className={`py-3 px-6 rounded-[12px] font-semibold text-base transition-all ${
                  activeTab === 'single'
                    ? 'bg-brand-600 text-white'
                    : 'bg-transparent text-gray-700 hover:text-gray-900'
                }`}
              >
                Add Single Employee
              </button>
              <button
                onClick={() => setActiveTab('bulk')}
                className={`py-3 px-6 rounded-[12px] font-semibold text-base transition-all ${
                  activeTab === 'bulk'
                    ? 'bg-brand-600 text-white'
                    : 'bg-transparent text-gray-700 hover:text-gray-900'
                }`}
              >
                Bulk Upload
              </button>
            </div>
          </div>

          {/* Single Employee Form */}
          {activeTab === 'single' && (
            <>
              <div className="grid grid-cols-2 gap-6 mb-6">
                {/* Full Name */}
                <div className="space-y-2">
                  <label className="text-base font-semibold text-gray-900">
                    Full Name*
                  </label>
                  <Input
                    aria-invalid={!!errors.fullName}
                    placeholder="Enter Full Name"
                    className="bg-surface border-gray-200 h-12"
                    value={formData.fullName}
                    onChange={(e) =>
                      (setFormData({ ...formData, fullName: e.target.value }), setErrors((er) => ({ ...er, fullName: undefined })))
                    }
                  />
                  {fieldError("fullName")}
                </div>

                {/* Company Email ID */}
                <div className="space-y-2">
                  <label className="text-base font-semibold text-gray-900">
                    Company Email ID*
                  </label>
                  <Input
                    aria-invalid={!!errors.email}
                    type="email"
                    placeholder="Enter email id"
                    className="bg-surface border-gray-200 h-12"
                    value={formData.email}
                    onChange={(e) =>
                      (setFormData({ ...formData, email: e.target.value }), setErrors((er) => ({ ...er, email: undefined })))
                    }
                  />
                  {fieldError("email")}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6">
                {/* Mobile Number */}
                <div className="space-y-2">
                  <label className="text-base font-semibold text-gray-900">
                    Mobile Number*
                  </label>
                  <Input
                    aria-invalid={!!errors.mobileNumber}
                    placeholder="Enter Mobile Number"
                    className="bg-surface border-gray-200 h-12"
                    value={formData.mobileNumber}
                    onChange={(e) =>
                      (setFormData({ ...formData, mobileNumber: e.target.value }), setErrors((er) => ({ ...er, mobileNumber: undefined })))
                    }
                  />
                  {fieldError("mobileNumber")}
                </div>

                {/* Department */}
                <div className="space-y-2">
                  <label className="text-base font-semibold text-gray-900">
                    Department*
                  </label>
                  <Input
                    placeholder="Enter Department"
                    className="bg-surface border-gray-200 h-12"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Info Message */}
              <div className="border border-gray-300 rounded-xl p-4 mb-6">
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-5 h-5 rounded-full border-2 border-gray-700 flex items-center justify-center">
                      <span className="text-gray-700 font-bold text-sm">!</span>
                    </div>
                  </div>
                  <p className="text-base text-gray-700 leading-relaxed">
                    The Employee will receive an email with login credentials and
                    instructions to access the brand store.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Bulk Upload */}
          {activeTab === 'bulk' && (
            <>
              {/* Download Sample CSV */}
              <div className="flex items-center gap-4 mb-6">
                <Button
                  variant="outline"
                  onClick={handleDownloadSample}
                  className="gap-2 h-12 px-6"
                >
                  <Download className="w-4 h-4" />
                  Download Sample CSV
                </Button>
                <p className="text-base text-gray-600">
                  Download the sample file to see the required format
                </p>
              </div>

              {/* Upload CSV File */}
              <div className="mb-6">
                <label className="text-base font-semibold text-gray-900 block mb-3">
                  Upload CSV File
                </label>
                <div className="flex items-center gap-4">
                  <label className="cursor-pointer">
                    <div className="flex items-center gap-2 px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                      <Upload className="w-4 h-4 text-gray-600" />
                      <span className="text-base font-medium text-gray-700">
                        Choose File
                      </span>
                    </div>
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  <span className="text-base text-gray-500">
                    {csvFile ? csvFile.name : 'No File Chosen'}
                  </span>
                </div>
              </div>

              {/* Supported Format */}
              <p className="text-sm text-gray-600 mb-6">
                Supported format: CSV with columns - Name, Email, Phone, Department
              </p>

              {/* Info Message */}
              <div className="border border-gray-300 rounded-xl p-4">
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-5 h-5 rounded-full border-2 border-gray-700 flex items-center justify-center">
                      <span className="text-gray-700 font-bold text-sm">!</span>
                    </div>
                  </div>
                  <p className="text-base text-gray-700 leading-relaxed">
                    The Employees will receive an email with login credentials and
                    instructions to access the brand store.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Action Buttons */}
          
        </div>
      </div>
<div className="grid grid-cols-2 gap-4 shrink-0 gap-3 px-8 py-4 border-t bg-gray-50/70">
            <Button
              onClick={handleClose}
              variant="outline"
              className="w-full h-14 text-base font-semibold text-brand-600 border-2 border-brand-600 hover:bg-brand-50"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={uploading || saving || (activeTab === 'bulk' && !csvFile)}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {activeTab === 'single' ? (saving ? 'Adding…' : 'Add Employee') : 'Add Employees'}
            </Button>
          </div></DialogContent>
    </Dialog>
  );
};
