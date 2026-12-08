// components/admin/ProductRequestDetailsModal.tsx
import React from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProductRequestDetailsModalProps {
  open: boolean;
  onClose: () => void;
  request: {
    id: string;
    name: string;
    category: string;
    client: string;
    contactPerson: string;
    email: string;
    quantity: number;
    targetPrice: string;
    urgency: string;
    status: string;
    date: string;
    lastUpdated: string;
    estimatedDelivery: string;
    description: string;
    referenceImages?: string[];
  };
  onApprove: (id: string, response: string) => void;
  onReject: (id: string, response: string) => void;
  onStatusChange: (id: string, status: string) => void;
}

export const ProductRequestDetailsModal: React.FC<ProductRequestDetailsModalProps> = ({
  open,
  onClose,
  request,
  onApprove,
  onReject,
  onStatusChange,
}) => {
  const [adminResponse, setAdminResponse] = React.useState('');
  const [currentStatus, setCurrentStatus] = React.useState(request.status);

  const getUrgencyStyles = (urgency: string) => {
    switch (urgency) {
      case 'High':
        return 'bg-brand-100 text-brand-700';
      case 'Normal':
        return 'bg-info-100 text-info-700';
      case 'Low':
        return 'bg-success-100 text-success-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const handleApprove = () => {
    onApprove(request.id, adminResponse);
    onClose();
  };

  const handleReject = () => {
    onReject(request.id, adminResponse);
    onClose();
  };

  const handleStatusChange = (value: string) => {
    setCurrentStatus(value);
    onStatusChange(request.id, value);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-3xl p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10 shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">
                Product Request Details
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                Complete information about the custom product request.
              </p>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        <div className="px-6 py-6 space-y-6">
          {/* Request Information & Client Information */}
          <div className="grid grid-cols-2 gap-8">
            {/* Request Information */}
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-4">Request Information</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Request ID:</p>
                  <p className="text-sm text-gray-600">{request.id}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Product Name:</p>
                  <p className="text-sm text-gray-600">{request.name}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Category:</p>
                  <p className="text-sm text-gray-600">{request.category}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Quantity:</p>
                  <p className="text-sm text-gray-600">{request.quantity} units</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Target Price:</p>
                  <p className="text-sm text-gray-600">{request.targetPrice} per unit</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Urgency:</p>
                  <Badge className={`${getUrgencyStyles(request.urgency)} mt-1 border-0`}>
                    {request.urgency}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Client Information */}
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-4">Client Information</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Company:</p>
                  <p className="text-sm text-gray-600">{request.client}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Contact Person:</p>
                  <p className="text-sm text-gray-600">{request.contactPerson}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Email:</p>
                  <p className="text-sm text-gray-600">{request.email}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Request Date:</p>
                  <p className="text-sm text-gray-600">{request.date}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Last Updated:</p>
                  <p className="text-sm text-gray-600">{request.lastUpdated}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Est. Delivery:</p>
                  <p className="text-sm text-gray-600">{request.estimatedDelivery}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Product Description */}
          <div>
            <h3 className="text-base font-bold text-gray-900 mb-3">Product Description</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{request.description}</p>
          </div>

          {/* Reference Images */}
          {request.referenceImages && request.referenceImages.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-gray-900 mb-3">Reference Images</h3>
              <div className="grid grid-cols-2 gap-4">
                {request.referenceImages.map((image, index) => (
                  <div key={index} className="rounded-lg overflow-hidden border border-gray-200">
                    <img
                      src={image}
                      alt={`Reference ${index + 1}`}
                      className="w-full h-48 object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Update Status */}
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-2">Update Status</h3>
            <Select value={currentStatus} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-full bg-gray-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Under Review">Under Review</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Admin Response */}
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-2">Admin Response</h3>
            <Textarea
              placeholder="Add notes or response to the client..."
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              rows={4}
              className="resize-none bg-gray-50"
            />
          </div>
        </div>

        {/* Footer Actions */}
        </div>
<div className="flex gap-3 shrink-0 flex-wrap items-center justify-end px-6 py-4 border-t bg-gray-50/70">
          <Button
            className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
            onClick={handleApprove}
          >
            Approve
          </Button>
          <Button
            variant="outline"
            className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100"
            onClick={handleReject}
          >
            Reject
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
