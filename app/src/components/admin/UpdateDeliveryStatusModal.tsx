// components/admin/UpdateDeliveryStatusModal.tsx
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

interface UpdateDeliveryStatusModalProps {
  open: boolean;
  onClose: () => void;
  order: {
    id: string;
    items: number;
    userName: string;
    phone: string;
    amount: number;
    orderedDate: string;
    deliveryDate: string;
    status: string;
  };
  onSubmit: (orderId: string, newStatus: string, response: string) => void;
}

export const UpdateDeliveryStatusModal: React.FC<UpdateDeliveryStatusModalProps> = ({
  open,
  onClose,
  order,
  onSubmit,
}) => {
  const [selectedStatus, setSelectedStatus] = React.useState('Pending');
  const [adminResponse, setAdminResponse] = React.useState('');

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return 'bg-[#DBFCE5] text-[#15803D]';
      case 'shipped':
        return 'bg-[#DBE3FF] text-[#0B54B4]';
      case 'processing':
        return 'bg-[#FEF9C2] text-[#884B00]';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const handleSubmit = () => {
    onSubmit(order.id, selectedStatus, adminResponse);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-gray-900">
                Update Delivery Status
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                Update Delivery status of each delivery
              </p>
            </div>
         
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Order Information */}
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Order ID:</p>
              <p className="text-sm text-gray-600">{order.id}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">No.Of.Items:</p>
              <p className="text-sm text-gray-600">{order.items}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">User:</p>
              <p className="text-sm text-gray-600">{order.userName}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Contact:</p>
              <p className="text-sm text-gray-600">{order.phone}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Amount:</p>
              <p className="text-sm text-gray-600">₹{order.amount}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Ordered:</p>
              <p className="text-sm text-gray-600">{order.orderedDate}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Delivery:</p>
              <p className="text-sm text-gray-600">{order.deliveryDate}</p>
            </div>
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-gray-900">Current Status:</p>
              <Badge className={`${getStatusColor(order.status)} border-0 font-normal`}>
                {order.status}
              </Badge>
            </div>
          </div>

          {/* Update Status Dropdown */}
          <div>
            <label className="text-sm font-semibold text-gray-900 mb-2 block">
              Update Status
            </label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="bg-gray-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
                <SelectItem value="Shipped">Shipped</SelectItem>
                <SelectItem value="Delivered">Delivered</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Admin Response */}
          <div>
            <label className="text-sm font-semibold text-gray-900 mb-2 block">
              Admin Response
            </label>
            <Textarea
              placeholder="Add notes or response to the client..."
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              rows={3}
              className="resize-none bg-gray-50"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 pt-4 border-t">
          <Button
            variant="outline"
            className="flex-1 border-gray-300"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-red-600 hover:bg-red-700 text-white"
            onClick={handleSubmit}
          >
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
