import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { RolePermission } from './ViewRolePermissionsModal';

interface Permission {
  id: number;
  name: string;
  granted: boolean;
}

interface PermissionGroup {
  category: string;
  permissions: Permission[];
}

interface Role {
  id: string;
  name: string;
  totalPermissions: number;
  permissionGroups: PermissionGroup[];
}

interface EditRolePermissionsModalProps {
  open: boolean;
  onClose: () => void;
  role: RolePermission;
  onSave: (roleId: string, grantedPermissionIds: number[]) => void;
}

const EditRolePermissionsModal: React.FC<EditRolePermissionsModalProps> = ({
  open,
  onClose,
  role,
  onSave,
}) => {
  const [permissions, setPermissions] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (role) {
      const initialPermissions: Record<number, boolean> = {};
      role.permissionGroups.forEach((group) => {
        group.permissions.forEach((perm) => {
          initialPermissions[perm.id] = perm.granted;
        });
      });
      setPermissions(initialPermissions);
    }
  }, [role]);

  const handleTogglePermission = (permissionId: number) => {
    setPermissions((prev) => ({
      ...prev,
      [permissionId]: !prev[permissionId],
    }));
  };

  const handleSave = () => {
    const grantedIds = Object.entries(permissions)
      .filter(([_, granted]) => granted)
      .map(([id, _]) => Number(id));
    onSave(role.id, grantedIds);
    onClose();
  };

  const totalGranted = Object.values(permissions).filter(Boolean).length;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-md">
        <DialogHeader className="flex flex-row items-center justify-between border-b pb-4 shrink-0 pr-12 px-6 pt-6">
          <div>
            <DialogTitle className="text-lg font-semibold">
              Edit Role Permissions: {role.name}
            </DialogTitle>
            <p className="text-sm text-gray-500 mt-1">
              Complete list of permissions granted to this role.
            </p>
          </div>
         
        </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

        <div className="mt-4">
          <div className="flex justify-between items-center mb-4 pb-2 border-b">
            <span className="text-sm font-medium">Role Name</span>
            <span className="text-sm font-medium">Total Permissions</span>
          </div>
          <div className="flex justify-between items-center mb-6">
            <span className="text-sm">{role.name}</span>
            <span className="text-sm">{totalGranted}</span>
          </div>

          {role.permissionGroups.map((group, index) => (
            <div key={index} className="mb-6">
              <h3 className="font-semibold text-sm mb-3">{group.name}</h3>
              <div className="grid grid-cols-2 gap-3">
                {group.permissions.map((permission) => (
                  <div
                    key={permission.name}
                    className="flex items-center gap-2"
                  >
                    <Checkbox
                      id={permission.name}
                      checked={permissions[permission.id] || false}
                      onCheckedChange={() => handleTogglePermission(permission.id)}
                      className="data-[state=checked]:bg-brand-600"
                    />
                    <label
                      htmlFor={permission.name}
                      className="text-sm text-gray-700 cursor-pointer"
                    >
                      {permission.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          ))}

          
        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50/70"><button
            onClick={handleSave}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2.5 rounded-md font-medium mt-4"
          >
            Save Changes
          </button></div></DialogContent>
    </Dialog>
  );
};

export default EditRolePermissionsModal;
