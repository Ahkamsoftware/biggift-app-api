import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  roles?: { id: string; name: string; code?: string }[];
  onSubmit: (userData: {
    userName: string;
    companyEmail: string;
    role: string;
    status: string;
    password: string;
  }) => void;
}

const AddUserModal: React.FC<AddUserModalProps> = ({
  open,
  onClose,
  roles = [],
  onSubmit,
}) => {
  const [formData, setFormData] = useState({
    userName: '',
    companyEmail: '',
    role: '',
    status: 'Active',
    password: '',
  });

  const handleSubmit = () => {
    if (!formData.userName || !formData.companyEmail || !formData.role || !formData.password) {
      return;
    }
    onSubmit(formData);
    setFormData({
      userName: '',
      companyEmail: '',
      role: '',
      status: 'Active',
      password: '',
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-lg">
        <DialogHeader className="flex flex-row items-center justify-between border-b pb-4 shrink-0 pr-12 px-6 pt-6">
          <div>
            <DialogTitle className="text-lg font-semibold">
              Add User
            </DialogTitle>
            <p className="text-sm text-gray-500 mt-1">
              Create a new User for BIGGIFT Admin Portal
            </p>
          </div>
          
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="userName" className="text-sm font-medium mb-1.5 block">
                User Name*
              </Label>
              <Input
                id="userName"
                placeholder="Enter User Name"
                value={formData.userName}
                onChange={(e) =>
                  setFormData({ ...formData, userName: e.target.value })
                }
                className="w-full"
              />
            </div>
            <div>
              <Label htmlFor="companyEmail" className="text-sm font-medium mb-1.5 block">
                Company Email ID*
              </Label>
              <Input
                id="companyEmail"
                type="email"
                placeholder="Enter Company email ID"
                value={formData.companyEmail}
                onChange={(e) =>
                  setFormData({ ...formData, companyEmail: e.target.value })
                }
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="role" className="text-sm font-medium mb-1.5 block">
                Map Role
              </Label>
              <Select
                value={formData.role}
                onValueChange={(value) =>
                  setFormData({ ...formData, role: value })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Client Management" />
                </SelectTrigger>
                <SelectContent>
                  {roles.length > 0 ? (
                    roles.map((r) => (
                      <SelectItem key={r.id} value={r.code || r.name}>{r.name}</SelectItem>
                    ))
                  ) : (
                    <>
                      <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                      <SelectItem value="CLIENT_MANAGEMENT">Client Management</SelectItem>
                      <SelectItem value="CONTENT_MANAGEMENT">Content Management</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status" className="text-sm font-medium mb-1.5 block">
                Status*
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="password" className="text-sm font-medium mb-1.5 block">
              Create Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter Password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="w-full"
            />
            <p className="text-xs text-gray-500 mt-2">
              Automatic mail will sent to user for onboarding to BIGGIFT Admin Portal with password
            </p>
          </div>

          
        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50/70"><button
            onClick={handleSubmit}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-md font-medium mt-4"
          >
            Add User
          </button></div></DialogContent>
    </Dialog>
  );
};

export default AddUserModal;
