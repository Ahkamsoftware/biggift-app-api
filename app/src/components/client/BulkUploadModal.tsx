import { notify } from "@/lib/notify";
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { bulkUploadEmployeesList, fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { userAdminApi } from '@/api/userAdminApi';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Download, Upload, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BulkUploadModal({ isOpen, onClose }: BulkUploadModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { loading, bulkUploadResult, error: uploadError } = useSelector(
    (state: RootState) => state.userAdmin
  );
  const { myVendorInfo } = useSelector((state: RootState) => state.vendorAdmin);

  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await userAdminApi.downloadImportTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'employee_import_template.csv';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      notify.error('Failed to download import template');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      notify.error('Please select a CSV file first.');
      return;
    }

    try {
      const vendorId = myVendorInfo?.id || null;
      const result = await dispatch(bulkUploadEmployeesList({ file, vendorId }));
      if (bulkUploadEmployeesList.fulfilled.match(result)) {
        dispatch(fetchEmployeesList({ vendor_id: vendorId || undefined })); // Refresh lists
      }
    } catch (err) {
      notify.error('Error uploading file');
    }
  };

  const handleClose = () => {
    setFile(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0 flex flex-col">
        {/* Header */}
        <div className="px-8 py-6 border-b flex-shrink-0">
          <div>
            <DialogTitle className="text-2xl font-bold text-gray-900 mb-1">
              Bulk Upload Employees
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Upload a list of employees via a CSV template. New accounts will automatically receive invite emails.
            </DialogDescription>
          </div>
        </div>

        {/* Content - Scrollable if detailed errors exist */}
        <div className="px-8 py-6 space-y-6 overflow-y-auto flex-1">
          {/* Action Blocks: Download and Upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Step 1: Download Template */}
            <Card className="border-gray-200 shadow-none bg-gray-50/50">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[160px]">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm mb-1">1. Download Template</h3>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Download our structured CSV template with predefined headers for department, email, full_name, etc.
                  </p>
                </div>
                <Button
                  onClick={handleDownloadTemplate}
                  variant="outline"
                  className="w-full mt-4 border-brand-100 text-brand-700 hover:bg-brand-50"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Template
                </Button>
              </CardContent>
            </Card>

            {/* Step 2: Upload CSV */}
            <Card className="border-gray-200 shadow-none bg-gray-50/50">
              <CardContent className="p-5 flex flex-col justify-between h-full min-h-[160px]">
                <form onSubmit={handleSubmit} className="flex flex-col justify-between h-full w-full">
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">2. Upload populated CSV</h3>
                    <p className="text-xs text-gray-600 mb-4">
                      Select your completed CSV spreadsheet to process employee creation in batch.
                    </p>
                    <div className="relative border border-dashed border-gray-300 rounded-lg p-4 bg-white flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <Upload className="h-5 w-5 text-gray-400 mr-2" />
                      <span className="text-xs text-gray-700 font-medium truncate max-w-[200px]">
                        {file ? file.name : 'Choose CSV file...'}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={!file || loading}
                    className="w-full mt-4 bg-brand-600 hover:bg-brand-700 text-white font-semibold"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      'Upload and Process'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Results Summary Box */}
          {bulkUploadResult && (
            <Card className="border-success-100 bg-success-50/20">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2 text-success-800 font-bold">
                  <CheckCircle2 className="h-5 w-5 text-success-600" />
                  <span>Bulk Upload Completed</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="bg-white border rounded-lg p-3">
                    <p className="text-xs text-gray-500 uppercase font-semibold">Total Rows</p>
                    <p className="text-lg font-bold text-gray-900">{bulkUploadResult.total_rows}</p>
                  </div>
                  <div className="bg-white border rounded-lg p-3">
                    <p className="text-xs text-success-600 uppercase font-semibold">Successful</p>
                    <p className="text-lg font-bold text-success-700">{bulkUploadResult.successful}</p>
                  </div>
                  <div className="bg-white border rounded-lg p-3">
                    <p className="text-xs text-destructive uppercase font-semibold">Failed</p>
                    <p className="text-lg font-bold text-destructive">{bulkUploadResult.failed}</p>
                  </div>
                  <div className="bg-white border rounded-lg p-3">
                    <p className="text-xs text-gray-500 uppercase font-semibold">Skipped</p>
                    <p className="text-lg font-bold text-gray-700">{bulkUploadResult.skipped}</p>
                  </div>
                </div>

                {/* Display detailed errors if any failed */}
                {bulkUploadResult.failed_employees && bulkUploadResult.failed_employees.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center gap-1.5 text-xs text-brand-700 font-bold uppercase">
                      <AlertCircle className="h-4 w-4 text-brand-600" />
                      <span>Validation Errors Log ({bulkUploadResult.failed_employees.length})</span>
                    </div>
                    <div className="border border-brand-100 rounded-lg bg-white overflow-hidden max-h-[200px] overflow-y-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-brand-50 text-brand-700 border-b">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Row</th>
                            <th className="px-3 py-2 font-semibold">Email</th>
                            <th className="px-3 py-2 font-semibold">Field</th>
                            <th className="px-3 py-2 font-semibold">Message</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-gray-700">
                          {bulkUploadResult.failed_employees.map((err, idx) => (
                            <tr key={idx} className="hover:bg-destructive/5">
                              <td className="px-3 py-2 font-semibold">{err.row_number}</td>
                              <td className="px-3 py-2">{err.email || 'N/A'}</td>
                              <td className="px-3 py-2 font-mono text-xs text-brand-600 font-semibold">{err.field || 'General'}</td>
                              <td className="px-3 py-2 text-xs">{err.message}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {uploadError && (
            <Card className="border-destructive/30 bg-destructive/5 p-4 text-center">
              <CardContent className="p-0 flex items-center justify-center gap-2 text-destructive text-xs font-semibold">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <span>{uploadError}</span>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t flex justify-end flex-shrink-0">
          <Button
            onClick={handleClose}
            className="bg-gray-900 hover:bg-gray-800 text-white font-semibold"
          >
            Close Dialog
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
