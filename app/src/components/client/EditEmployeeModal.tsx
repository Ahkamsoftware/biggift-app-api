// components/client/EditEmployeeModal.tsx
import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface EditableEmployee {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  status: 'Active' | 'Inactive';
  voucherBalance: number;
  voucherTotal: number;
  usedPoints: number;
  joinedDate: string;
}

interface EditEmployeeModalProps {
  employee: EditableEmployee | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (employee: EditableEmployee) => void | Promise<void>;
}

const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  employee,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<EditableEmployee | null>(null);

  useEffect(() => {
    if (employee) {
      setFormData(employee);
    }
  }, [employee]);

  if (!formData) return null;

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-3xl p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                Edit Employee
              </h2>
              <p className="text-gray-600">
                Update employee information and settings
              </p>
            </div>
           
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="px-8 py-6">
          <div className="space-y-6">
            {/* Form Grid */}
            <div className="grid grid-cols-2 gap-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Full Name *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-surface border-gray-200 h-12"
                  placeholder="Enter full name"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Email Address *
                </label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="bg-surface border-gray-200 h-12"
                  placeholder="Enter email address"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Phone Number *
                </label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="bg-surface border-gray-200 h-12"
                  placeholder="Enter phone number"
                />
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Department *
                </label>
                <Select
                  value={formData.department}
                  onValueChange={(value) => setFormData({ ...formData, department: value })}
                >
                  <SelectTrigger className="bg-surface border-gray-200 h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Engineering">Engineering</SelectItem>
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Sales">Sales</SelectItem>
                    <SelectItem value="HR">HR</SelectItem>
                    <SelectItem value="Finance">Finance</SelectItem>
                    <SelectItem value="Operations">Operations</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Status *
                </label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as 'Active' | 'Inactive' })}
                >
                  <SelectTrigger className="bg-surface border-gray-200 h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Voucher Balance */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Voucher Balance
                </label>
                <Input
                  type="number"
                  value={formData.voucherBalance}
                  onChange={(e) => setFormData({ ...formData, voucherBalance: parseInt(e.target.value) })}
                  className="bg-surface border-gray-200 h-12"
                  placeholder="Enter voucher balance"
                />
              </div>
            </div>

            {/* Action Buttons */}
            
          </div>
        </div>
      </div>
<div className="flex justify-end gap-3 shrink-0 flex-wrap items-center px-8 py-4 border-t bg-gray-50/70">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-12 px-8 font-semibold border-2"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="bg-brand-600 hover:bg-brand-700 h-12 px-8 font-semibold"
              >
                Save Changes
              </Button>
            </div></DialogContent>
    </Dialog>
  );
};

export default EditEmployeeModal;
