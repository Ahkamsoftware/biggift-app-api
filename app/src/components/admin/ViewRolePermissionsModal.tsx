import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { CheckCircle2 } from 'lucide-react';

interface Permission {
  id: string;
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
export type RolePermission = {
  id: string;
  name: string;
  description: string;
  permissions: number;
  users: number;
  created: string;
  lastModified: string;
  totalPermissions: number;
  permissionGroups: {
    name: string;
    permissions: {
      id: number;
      name: string;
      granted: boolean;
    }[];
  }[];
};

interface ViewRolePermissionsModalProps {
  open: boolean;
  onClose: () => void;
  role: RolePermission;
}

const ViewRolePermissionsModal: React.FC<ViewRolePermissionsModalProps> = ({
  open,
  onClose,
  role,
}) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-md">
        <DialogHeader className="flex flex-row items-center justify-between border-b pb-4 shrink-0 pr-12 px-6 pt-6">
          <div>
            <DialogTitle className="text-lg font-semibold">
              Role Permissions: {role.name}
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
            <span className="text-sm">{role.totalPermissions}</span>
          </div>

          {role.permissionGroups.map((group, index) => (
            <div key={index} className="mb-6">
              <h3 className="font-semibold text-sm mb-3">{group.name}</h3>
              <div className="space-y-2">
                {group.permissions.map((permission) => (
                  <div
                    key={permission.name}
                    className="flex items-center gap-2 text-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 text-success-600" />
                    <span className="text-gray-700">{permission.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div></DialogContent>
    </Dialog>
  );
};

export default ViewRolePermissionsModal;
