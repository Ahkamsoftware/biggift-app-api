// pages/admin/RoleManagementPage.tsx
import React from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Search, Edit, Users, Shield, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import EditRolePermissionsModal from '@/components/admin/EditRolePermissionsModal';
import ViewRolePermissionsModal, { RolePermission } from '@/components/admin/ViewRolePermissionsModal';
import AddUserModal from '@/components/admin/AddUserModal';
import { rbacApi, PermissionMatrixResponse } from '@/api/rbacApi';
import { userAdminApi } from '@/api/userAdminApi';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/apiError';


// Updated Role interface to match modal requirements

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Inactive';
  lastLogin: string;
};

const RoleManagementPage: React.FC = () => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeRoleTab, setActiveRoleTab] = React.useState<string>('SUPER_ADMIN');

  // Modal states
  const [selectedRole, setSelectedRole] = React.useState<RolePermission | null>(null);
  const [isViewPermissionsOpen, setIsViewPermissionsOpen] = React.useState(false);
  const [isEditPermissionsOpen, setIsEditPermissionsOpen] = React.useState(false);
  const [isAddUserOpen, setIsAddUserOpen] = React.useState(false);

  // Dynamic state
  const [roles, setRoles] = React.useState<RolePermission[]>([]);
  const [adminUsers, setAdminUsers] = React.useState<AdminUser[]>([]);
  const [permissionMatrix, setPermissionMatrix] = React.useState<PermissionMatrixResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isUsersLoading, setIsUsersLoading] = React.useState(false);
  
  // Pagination State
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalUsersCount, setTotalUsersCount] = React.useState(0);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = React.useState(searchQuery);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 1. Initial Load: Roles and Matrix
  React.useEffect(() => {
    const fetchRBAC = async () => {
      setIsLoading(true);
      try {
        const [rolesRes, matrixRes] = await Promise.all([
          rbacApi.listRoles({ scope: 'ADMIN' }),
          rbacApi.getPermissionMatrix()
        ]);

        const detailedRoles = await Promise.all(
          rolesRes.map(role => rbacApi.getRole(role.id))
        );

        const totalSystemPermissions = matrixRes.modules.reduce((acc, mod) => acc + mod.permissions.length, 0);

        const mappedRoles: RolePermission[] = detailedRoles.map(role => {
          const groups = matrixRes.modules.map(mod => ({
            name: mod.module,
            permissions: mod.permissions.map(perm => ({
              id: perm.id,
              name: perm.module || perm.action,
              granted: role.permissions.some(rp => rp.id === perm.id)
            }))
          }));

          return {
            id: String(role.id),
            name: role.name,
            code: role.code,
            description: role.description || `Access level: ${role.name}`,
            permissions: role.permissions.length,
            users: 0, // We will calculate this based on API response if needed, or leave it for now
            created: role.created_at ? role.created_at.split('T')[0] : 'N/A',
            lastModified: role.updated_at ? role.updated_at.split('T')[0] : 'N/A',
            totalPermissions: totalSystemPermissions,
            permissionGroups: groups,
          };
        });

        if (mappedRoles.length > 0) {
          setActiveRoleTab(mappedRoles[0].name);
        }

        setRoles(mappedRoles);
        setPermissionMatrix(matrixRes);
      } catch (err) {
        console.error('Failed to load RBAC data', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRBAC();
  }, []);

  // 2. Fetch Users on Tab, Page, or Search change
  React.useEffect(() => {
    const fetchUsers = async () => {
      if (roles.length === 0) return;

      setIsUsersLoading(true);
      try {
        const activeRole = roles.find(r => r.name === activeRoleTab);
        const roleId = activeRole ? Number(activeRole.id) : undefined;

        const usersRes = await userAdminApi.listUsers({ 
          page, 
          page_size: 10,
          role_id: roleId,
          search: debouncedSearch || undefined
        });

        const usersData = Array.isArray(usersRes) ? usersRes : (usersRes as any).data || (usersRes as any).items || [];
        const meta = (usersRes as any).meta;

        if (meta) {
          setTotalPages(meta.total_pages);
          setTotalUsersCount(meta.total_count);
        }

        const admins = usersData
          .filter((u: any) => u.is_superuser || u.admin_profile)
          .map((u: any) => {
            const profile = u.admin_profile || u.employee_profile;
            return {
              id: u.id,
              name: profile?.display_name || profile?.full_name || u.email,
              email: u.email,
              role: activeRole ? activeRole.name : (profile?.role || 'Admin'),
              status: u.status === 'ACTIVE' || u.is_active ? 'Active' : 'Inactive',
              lastLogin: u.last_login_at ? u.last_login_at.split('T')[0] : 'Never'
            };
          });

        setAdminUsers(admins);
      } catch (err) {
        console.error('Failed to load users', err);
      } finally {
        setIsUsersLoading(false);
      }
    };

    fetchUsers();
  }, [activeRoleTab, page, debouncedSearch, roles]);

  const stats = [
    { title: 'Total Roles', count: roles.length, icon: Shield, bgColor: 'bg-blue-50', iconColor: 'text-blue-600' },
    { title: `Users in ${activeRoleTab}`, count: totalUsersCount, icon: Users, bgColor: 'bg-success-50', iconColor: 'text-success-600' },
    { title: 'Permissions', count: permissionMatrix ? permissionMatrix.modules.reduce((acc, mod) => acc + mod.permissions.length, 0) : 0, icon: Key, bgColor: 'bg-purple-50', iconColor: 'text-purple-600' },
  ];

  const handleViewPermissions = (role: RolePermission) => {
    setSelectedRole(role);
    setIsViewPermissionsOpen(true);
  };

  const handleEditPermissions = (role: RolePermission) => {
    setSelectedRole(role);
    setIsEditPermissionsOpen(true);
  };

  const handleAddUser = () => {
    setIsAddUserOpen(true);
  };

  const handleSavePermissions = async (roleId: string, grantedPermissionIds: number[]) => {
    try {
      await rbacApi.syncRolePermissions(Number(roleId), { permission_ids: grantedPermissionIds });

      // Update local state optimistic
      setRoles(prevRoles => prevRoles.map(r => {
        if (r.id === roleId) {
          const newGroups = r.permissionGroups.map(group => ({
            ...group,
            permissions: group.permissions.map(p => ({
              ...p,
              granted: grantedPermissionIds.includes(p.id)
            }))
          }));
          const newGrantedCount = newGroups.reduce((acc, g) => acc + g.permissions.filter(p => p.granted).length, 0);
          return { ...r, permissionGroups: newGroups, permissions: newGrantedCount };
        }
        return r;
      }));
    } catch (err) {
      console.error('Failed to save permissions', err);
    }
  };

  const handleCreateUser = async (userData: any) => {
    const selectedRoleObj = roles.find(r => String(r.id) === userData.role || r.name === userData.role);
    const requestData = {
      email: userData.companyEmail,
      full_name: userData.userName,
      password: userData.password,
      is_superuser: false,
      role_ids: selectedRoleObj ? [Number(selectedRoleObj.id)] : [],
    };
    try {
      const newUser = await userAdminApi.createSubAdminUser(requestData);
      if (newUser?.id && userData.status === 'Inactive') {
        await userAdminApi.updateUser(newUser.id, { status: 'INACTIVE' });
      }
      setAdminUsers(prev => [...prev, {
        id: newUser?.id || Date.now(),
        name: requestData.full_name,
        email: requestData.email,
        role: selectedRoleObj ? selectedRoleObj.name : userData.role,
        status: userData.status,
        lastLogin: 'Never'
      }]);
      toast({ title: 'User added', description: `${requestData.full_name} can now sign in to the admin portal.` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Could not add user', description: apiErrorMessage(err, 'Failed to create the user. Please try again.') });
      throw err;
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Role Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage admin roles and permissions for the BIGGIFT platform
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 font-medium mb-2">{stat.title}</p>
                      <p className="text-3xl font-bold text-gray-900">{stat.count}</p>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                      <Icon className={`w-6 h-6 ${stat.iconColor}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Role Cards */}
        {isLoading ? (
          <div className="py-10 text-center text-gray-500">Loading roles and permissions...</div>
        ) : (
          <div className="space-y-4">
            {roles.map((role) => (
              <Card key={role.id} className="shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div className="flex-1 min-w-[12rem]">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-lg font-bold text-gray-900">{role.name}</h3>
                        <Badge variant="outline" className="text-xs">
                          {role.users} Users
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{role.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {role.name !== 'Super Admin' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditPermissions(role)}
                          className="gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          Edit Permission
                        </Button>
                      )}
                      <Button
                        size="sm"
                        onClick={handleAddUser}
                        className="bg-brand-600 hover:bg-brand-700 text-white"
                      >
                        Add User
                      </Button>
                    </div>
                  </div>

                  {/* Role Details */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Role Name</p>
                      <p className="font-medium text-gray-900">{role.name}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Permissions</p>
                      <p className="font-medium text-gray-900">{role.permissions} granted</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Created</p>
                      <p className="font-medium text-gray-900">{role.created}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Last Modified</p>
                      <p className="font-medium text-gray-900">{role.lastModified}</p>
                    </div>
                  </div>

                  {/* Permissions Preview */}
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">Permissions Preview</p>
                    <div className="flex flex-wrap gap-2">
                      {role.permissionGroups.slice(0, 3).map((group, gIdx) =>
                        group.permissions.filter(p => p.granted).slice(0, 3).map((perm, pIdx) => (
                          <Button key={`${gIdx}-${pIdx}`} variant="outline" size="sm">{perm.name}</Button>
                        ))
                      )}
                      <Button variant="outline" size="sm" onClick={() => handleViewPermissions(role)}>View All</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Admin Users Section */}
        <Card className="shadow-sm border border-gray-200">
          <CardContent className="p-0">
            {/* Header with Tabs */}
            <div className="border-b">
              <div className="px-6 py-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Admin Users</h2>
                  <div className="relative w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                      placeholder="Search Users..."
                      className="pl-9 bg-white"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {roles.map((role) => (
                    <Button
                      key={role.id}
                      variant={activeRoleTab === role.name ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setActiveRoleTab(role.name);
                        setPage(1); // Reset page on tab change
                      }}
                      className={
                        activeRoleTab === role.name
                          ? 'bg-brand-600 hover:bg-brand-700 text-white flex-shrink-0'
                          : 'bg-white hover:bg-gray-50 flex-shrink-0'
                      }
                    >
                      {role.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>



            {/* Users Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isUsersLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      Loading users...
                    </TableCell>
                  </TableRow>
                ) : adminUsers.length > 0 ? (
                  adminUsers.map((user, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900">{user.name}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-success-100 text-success-700 border-0">
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{user.lastLogin}</TableCell>
                      <TableCell>
                        <Button aria-label="Edit" variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            {!isUsersLoading && totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-6 py-3">
                <div className="text-sm text-gray-500">
                  Showing page {page} of {totalPages}
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={page === 1}
                    onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      {selectedRole && (
        <>
          <ViewRolePermissionsModal
            open={isViewPermissionsOpen}
            onClose={() => {
              setIsViewPermissionsOpen(false);
              setSelectedRole(null);
            }}
            role={selectedRole}
          />
          <EditRolePermissionsModal
            open={isEditPermissionsOpen}
            onClose={() => {
              setIsEditPermissionsOpen(false);
              setSelectedRole(null);
            }}
            role={selectedRole}
            onSave={handleSavePermissions}
          />
        </>
      )}
      <AddUserModal
        open={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        roles={roles}
        onSubmit={handleCreateUser}
      />
    </AdminLayout>
  );
};

export default RoleManagementPage;
