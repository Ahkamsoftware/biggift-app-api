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
  }) => Promise<void> | void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Field = "userName" | "companyEmail" | "role" | "password";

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

  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (!formData.userName.trim()) e.userName = "Enter the user's name.";
    if (!formData.companyEmail.trim()) e.companyEmail = "Enter a company email.";
    else if (!EMAIL_RE.test(formData.companyEmail.trim())) e.companyEmail = "Enter a valid email address.";
    if (!formData.role) e.role = "Choose a role.";
    if (!formData.password) e.password = "Create a password.";
    else if (formData.password.length < 8) e.password = "Use at least 8 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const reset = () => {
    setFormData({ userName: '', companyEmail: '', role: '', status: 'Active', password: '' });
    setErrors({});
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({ ...formData, userName: formData.userName.trim(), companyEmail: formData.companyEmail.trim() });
      reset();
      onClose();
    } catch {
      // the page shows the reason; keep the form open so nothing typed is lost
    } finally {
      setSubmitting(false);
    }
  };

  const set = (field: keyof typeof formData, value: string) => {
    setFormData((f) => ({ ...f, [field]: value }));
    if (errors[field as Field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const err = (field: Field) =>
    errors[field] ? <p className="mt-1 text-xs text-destructive">{errors[field]}</p> : null;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !submitting) { reset(); onClose(); } }}>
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
                onChange={(e) => set("userName", e.target.value)}
                aria-invalid={!!errors.userName}
                className={errors.userName ? "w-full border-destructive" : "w-full"}
              />
              {err("userName")}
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
                onChange={(e) => set("companyEmail", e.target.value)}
                aria-invalid={!!errors.companyEmail}
                className={errors.companyEmail ? "w-full border-destructive" : "w-full"}
              />
              {err("companyEmail")}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="role" className="text-sm font-medium mb-1.5 block">
                Map Role*
              </Label>
              <Select value={formData.role} onValueChange={(value) => set("role", value)}>
                <SelectTrigger id="role" className={errors.role ? "w-full border-destructive" : "w-full"} aria-invalid={!!errors.role}>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.length > 0 ? (
                    roles.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-center text-sm text-muted-foreground">No roles yet. Create a role first.</div>
                  )}
                </SelectContent>
              </Select>
              {err("role")}
            </div>
            <div>
              <Label htmlFor="status" className="text-sm font-medium mb-1.5 block">
                Status*
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) => set("status", value)}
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
              Create Password*
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter Password"
              value={formData.password}
              onChange={(e) => set("password", e.target.value)}
              aria-invalid={!!errors.password}
              autoComplete="new-password"
              className={errors.password ? "w-full border-destructive" : "w-full"}
            />
            {err("password")}
            <p className="text-xs text-gray-500 mt-2">
              At least 8 characters. The user gets an email to sign in to the BIGGIFT Admin Portal with this password.
            </p>
          </div>

          
        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50/70"><button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white py-2.5 rounded-md font-medium"
          >
            {submitting ? "Adding user…" : "Add User"}
          </button></div></DialogContent>
    </Dialog>
  );
};

export default AddUserModal;
