// components/admin/RequestDetailsModal.tsx
import React from 'react';
import { X, Upload } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface Client {
  id: string;
  company: string;
  clientId: string;
  contact: string;
  email: string;
  phone: string;
  employeeCount: number;
  maxEmployees: number;
  voucherUsage: number;
  voucherTotal: number;
  orders: number;
  date: string;
  message: string;
  status: string;
  industry?: string;
  address?: string;
}

interface RequestDetailsModalProps {
  open: boolean;
  onClose: () => void;
  request: Client | null;
  onApprove: (id: string, logo: File | null) => void;
  onReject: (id: string) => void;
}

export const RequestDetailsModal: React.FC<RequestDetailsModalProps> = ({
  open,
  onClose,
  request,
  onApprove,
  onReject,
}) => {
  const [logoFile, setLogoFile] = React.useState<File | null>(null);

  React.useEffect(() => {
    if (!open) {
      setLogoFile(null);
    }
  }, [open]);

  if (!request) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
    }
  };

  const handleApprove = () => {
    onApprove(request.id, logoFile);
    onClose();
  };

  const handleReject = () => {
    onReject(request.id);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[900px] p-0 max-h-[85vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-8 py-5 border-b">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Brand Store Request Details
              </h2>
              <p className="text-base text-gray-600 mt-1">
                Complete information about the brand store request.
              </p>
            </div>

          </div>
        </div>

        {/* Scrollable Content */}
        <div className="px-8 py-5 overflow-y-auto flex-1">
          {/* Company Information */}
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Company Information
            </h3>

            <div className="space-y-3">
              <div>
                <span className="text-base font-semibold text-gray-900">Company Name: </span>
                <span className="text-base text-gray-700">{request.company}</span>
              </div>

              <div>
                <span className="text-base font-semibold text-gray-900">Contact Person: </span>
                <span className="text-base text-gray-700">{request.contact}</span>
              </div>

              <div>
                <span className="text-base font-semibold text-gray-900">Company Email: </span>
                <span className="text-base text-gray-700">{request.email}</span>
              </div>

              <div>
                <span className="text-base font-semibold text-gray-900">Phone Number: </span>
                <span className="text-base text-gray-700">{request.phone}</span>
              </div>

              <div>
                <span className="text-base font-semibold text-gray-900">Employee Count: </span>
                <span className="text-base text-gray-700">{request.employeeCount}</span>
              </div>

              <div>
                <span className="text-base font-semibold text-gray-900">Industry: </span>
                <span className="text-base text-gray-700">{request.industry || 'IT'}</span>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Address</h3>
            <p className="text-base text-gray-700">
              {request.address || '143, gandhi street, RT Nagar, Bangalore.'}
            </p>
          </div>

          {/* Message */}
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Message</h3>
            <p className="text-base text-gray-700">{request.message}</p>
          </div>

          {/* Add Logo */}
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Add Logo</h3>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
              <div className="flex flex-col items-center justify-center text-center">
                <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                  <Upload className="w-7 h-7 text-gray-400" />
                </div>
                <p className="text-base text-gray-600 mb-1">
                  <label className="text-brand-600 font-medium cursor-pointer hover:text-brand-700">
                    Click to upload
                    <input
                      type="file"
                      className="hidden"
                      accept="image/png"
                      onChange={handleFileChange}
                    />
                  </label>
                  {' '}or drag and drop
                </p>
                <p className="text-sm text-gray-500 mb-0.5">
                  Only PNG less than 2MB
                </p>
                <p className="text-sm text-gray-400">
                  Upload size only : W:218px by H 28 px
                </p>
              </div>
            </div>
            {logoFile && (
              <div className="mt-3 flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-700">{logoFile.name}</span>
                <button aria-label="Close" onClick={() => setLogoFile(null)}>
                  <X className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-8 py-5 border-t bg-white">
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={handleApprove}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white h-12 text-base font-semibold"
            >
              Approve Request
            </Button>
            <Button
              onClick={handleReject}
              variant="outline"
              className="w-full h-12 text-base font-semibold text-brand-600 border-2 border-brand-600 hover:bg-brand-50"
            >
              Reject Request
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
