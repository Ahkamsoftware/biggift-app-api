import { notify } from "@/lib/notify";
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { createVendorEmployee, fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddEmployeeModal({ isOpen, onClose }: AddEmployeeModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { loading } = useSelector((state: RootState) => state.userAdmin);
  const { myVendorInfo } = useSelector((state: RootState) => state.vendorAdmin);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [jobTitle, setJobTitle] = useState('');
  const [employeeId, setEmployeeId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !email.trim()) {
      notify.error('Name and Email are required.');
      return;
    }

    try {
      const vendorId = myVendorInfo?.id || 0;
      const result = await dispatch(createVendorEmployee({
        data: {
          full_name: fullName,
          email: email,
          phone_number: phone || null,
          department: department,
          job_title: jobTitle || null,
          employee_id: employeeId || null,
          vendor_id: vendorId
        },
        vendorId: vendorId
      }));

      if (createVendorEmployee.fulfilled.match(result)) {
        notify.success('Employee added and invite sent successfully!');
        dispatch(fetchEmployeesList({ vendor_id: vendorId })); // Refresh list
        handleClose();
      } else {
        notify.error((result.payload as string) || 'Failed to add employee');
      }
    } catch (err) {
      notify.error('Error adding employee');
    }
  };

  const handleClose = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setDepartment('Engineering');
    setJobTitle('');
    setEmployeeId('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent layout="sections" className="max-w-3xl p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div>
            <DialogTitle className="text-2xl font-bold text-gray-900 mb-1">
              Add New Employee
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Create an employee account and send them an invite email to set up their password.
            </DialogDescription>
          </div>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
<div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-8 py-6">
          <div className="space-y-6">
            {/* Form Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Full Name *
                </label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="e.g. John Doe"
                  className="bg-gray-50 border-gray-200 h-12 focus-visible:ring-brand-600 focus-visible:border-brand-600"
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Email Address *
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="e.g. john@company.com"
                  className="bg-gray-50 border-gray-200 h-12 focus-visible:ring-brand-600 focus-visible:border-brand-600"
                />
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Phone Number
                </label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 9999999999"
                  className="bg-gray-50 border-gray-200 h-12 focus-visible:ring-brand-600"
                />
              </div>

              {/* Department */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Department *
                </label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger className="bg-gray-50 border-gray-200 h-12">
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

              {/* Job Title */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Job Title
                </label>
                <Input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Software Engineer"
                  className="bg-gray-50 border-gray-200 h-12 focus-visible:ring-brand-600"
                />
              </div>

              {/* Employee ID */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-900">
                  Employee ID
                </label>
                <Input
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g. EMP-12345"
                  className="bg-gray-50 border-gray-200 h-12 focus-visible:ring-brand-600"
                />
              </div>
            </div>

            {/* Action Buttons */}
            
          </div>
        </div>
<div className="flex justify-end gap-3 shrink-0 flex-wrap items-center px-8 py-4 border-t bg-gray-50/70">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="h-12 px-8 font-semibold border-2"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-brand-600 hover:bg-brand-700 text-white h-12 px-8 font-semibold"
                disabled={loading}
              >
                {loading ? 'Adding...' : 'Add Employee'}
              </Button>
            </div></form>
      </DialogContent>
    </Dialog>
  );
}
