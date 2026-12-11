// pages/client-admin/EmployeeList.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import { notify } from "@/lib/notify";
import React, { useState, useMemo, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchEmployeesList,
  updatePlatformUser,
  fetchEmployeeDetailed,
  resendInvite,
  deletePlatformUser
} from '@/lib/features/userAdminSlice';
import { fetchMyVendorInfoThunk } from '@/lib/features/vendorAdminSlice';
import { allocateVoucher } from '@/lib/features/walletAdminSlice';
import { userAdminApi } from '@/api/userAdminApi';
import { Search, Download, Eye, Edit, Trash2, Mail, Plus, Upload, RefreshCw } from 'lucide-react';
import VoucherImage from '@/assets/images/wallet.svg';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import EmployeeDetailsModal from '@/components/client/EmployeeDetailsModal';
import EditEmployeeModal, { type EditableEmployee } from '@/components/client/EditEmployeeModal';
import TopUpVouchersModal from '@/components/client/TopUpVouchersModal';
import AddEmployeeModal from '@/components/client/AddEmployeeModal';
import BulkUploadModal from '@/components/client/BulkUploadModal';

interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  status: string; // e.g. ACTIVE, INACTIVE, INVITE_SENT
  voucherBalance: number;
  voucherTotal: number;
  usedPoints: number;
  totalPoints: number;
  date: string;
  joinedDate: string;
}

export default function EmployeeList() {
  const dispatch = useDispatch<AppDispatch>();
  const { employees: rawEmployees, selectedEmployee, loading } = useSelector(
    (state: RootState) => state.userAdmin
  );
  const { myVendorInfo } = useSelector((state: RootState) => state.vendorAdmin);

  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Department');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const [selectedEmployeeLocal, setSelectedEmployeeLocal] = useState<Employee | null>(null);

  // Modals state
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<{ id: string, name: string } | null>(null);

  useEffect(() => {
    if (myVendorInfo?.id) {
      dispatch(fetchEmployeesList({ vendor_id: myVendorInfo.id }));
    } else {
      dispatch(fetchEmployeesList());
    }
    dispatch(fetchMyVendorInfoThunk());
  }, [dispatch, myVendorInfo?.id]);

  // Map backend employees to local UI interface
  const employees: Employee[] = useMemo(() => {
    if (!rawEmployees) return [];
    return rawEmployees.map((emp) => {
      const balance = Number(emp.employee_profile?.current_balance || 0);
      const spent = Number(emp.employee_profile?.total_spent || 0);
      const totalAllocated = balance + spent;

      return {
        id: String(emp.id),
        name: emp.employee_profile?.full_name || emp.email.split('@')[0] || 'N/A',
        email: emp.email,
        // The employee list API doesn't return phone numbers.
        phone: '',
        department: emp.employee_profile?.department || 'General',
        status: emp.status,
        voucherBalance: balance,
        voucherTotal: totalAllocated,
        usedPoints: spent,
        totalPoints: totalAllocated,
        date: emp.employee_profile?.created_at
          ? new Date(emp.employee_profile.created_at).toISOString().split('T')[0]
          : 'N/A',
        joinedDate: emp.employee_profile?.created_at
          ? new Date(emp.employee_profile.created_at).toISOString().split('T')[0]
          : 'N/A',
      };
    });
  }, [rawEmployees]);

  // Filter employees based on search and filters
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      // Search filter
      const matchesSearch =
        searchQuery === '' ||
        employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchQuery.toLowerCase());

      // Department filter
      const matchesDepartment =
        departmentFilter === 'All Department' ||
        employee.department === departmentFilter;

      // Status filter
      const matchesStatus =
        statusFilter === 'All Status' ||
        (statusFilter === 'Active' && employee.status === 'ACTIVE') ||
        (statusFilter === 'Inactive' && employee.status === 'INACTIVE') ||
        (statusFilter === 'Invite Sent' && employee.status === 'INVITE_SENT');

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [employees, searchQuery, departmentFilter, statusFilter]);

  // Export to CSV calling the server-side export API
  const handleExportData = async () => {
    try {
      const blob = await userAdminApi.exportEmployees(myVendorInfo?.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `employees_export_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      notify.error('Failed to export employee records');
    }
  };

  const handleTopUpVoucher = (employee: Employee) => {
    setSelectedEmployeeLocal(employee);
    setIsTopUpModalOpen(true);
  };

  // Add points to employee
  const handleAddPoints = async (employeeId: string, points: number) => {
    try {
      const result = await dispatch(allocateVoucher({
        employee_id: Number(employeeId),
        amount: points,
        description: 'Voucher top-up from admin panel'
      }));

      if (allocateVoucher.fulfilled.match(result)) {
        notify.success('Points allocated successfully!');
        dispatch(fetchEmployeesList({ vendor_id: myVendorInfo?.id })); // refresh list
      } else {
        notify.error((result.payload as string) || 'Failed to allocate points');
      }
    } catch (err) {
      notify.error('Error allocating points');
    }
  };

  // View employee details fetching from backend
  const handleViewDetails = async (employee: Employee) => {
    setIsDetailsModalOpen(true);
    await dispatch(fetchEmployeeDetailed({ employeeId: Number(employee.id) }));
  };

  // Edit employee
  const handleEdit = (employee: Employee) => {
    setSelectedEmployeeLocal(employee);
    setIsEditModalOpen(true);
  };

  // The edit modal works in 'Active' / 'Inactive'; the API uses ACTIVE, INACTIVE, INVITE_SENT...
  const toUiStatus = (status: string): 'Active' | 'Inactive' =>
    status?.toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive';

  const editableEmployee: EditableEmployee | null = useMemo(
    () => (selectedEmployeeLocal ? { ...selectedEmployeeLocal, status: toUiStatus(selectedEmployeeLocal.status) } : null),
    [selectedEmployeeLocal]
  );

  // Save edited employee
  const handleSaveEmployee = async (updatedEmployee: EditableEmployee) => {
    // Only send a status when the admin actually changed it; otherwise an
    // invited (INVITE_SENT) or active employee would be flipped by any edit.
    const original = selectedEmployeeLocal;
    const statusChanged = !original || toUiStatus(original.status) !== updatedEmployee.status;
    try {
      const result = await dispatch(updatePlatformUser({
        userId: Number(updatedEmployee.id),
        data: {
          email: updatedEmployee.email,
          full_name: updatedEmployee.name,
          ...(statusChanged ? { status: updatedEmployee.status === 'Active' ? 'ACTIVE' : 'INACTIVE' } : {}),
        }
      }));

      if (updatePlatformUser.fulfilled.match(result)) {
        notify.success('Employee updated successfully!');
        dispatch(fetchEmployeesList({ vendor_id: myVendorInfo?.id })); // refresh list
      } else {
        notify.error((result.payload as string) || 'Failed to update employee');
      }
    } catch (err) {
      notify.error('Error updating employee');
    }
  };

  // Resend password setup invite
  const handleResendInvite = async (employeeId: string) => {
    try {
      const result = await dispatch(resendInvite({ employeeId: Number(employeeId) }));
      if (resendInvite.fulfilled.match(result)) {
        notify.success('Invite email resent successfully!');
      } else {
        notify.error((result.payload as string) || 'Failed to resend invite');
      }
    } catch (err) {
      notify.error('Error resending invite');
    }
  };

  // Open delete confirmation
  const handleDeleteEmployeeClick = (userId: string, name: string) => {
    setEmployeeToDelete({ id: userId, name });
  };

  const confirmDeleteEmployee = async () => {
    if (employeeToDelete) {
      try {
        const result = await dispatch(deletePlatformUser(Number(employeeToDelete.id)));
        if (deletePlatformUser.fulfilled.match(result)) {
          notify.success('Employee deleted successfully!');
          dispatch(fetchEmployeesList({ vendor_id: myVendorInfo?.id }));
        } else {
          notify.error((result.payload as string) || 'Failed to delete employee');
        }
      } catch (err) {
        notify.error('Error deleting employee');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Employee List</h1>
          <p className="text-gray-600">Manage all employees, send invites, and allocate voucher budgets.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">


          <Button
            onClick={handleExportData}
            variant="outline"
            className="border-gray-200 text-gray-700 hover:bg-gray-50 h-11 px-5 font-semibold"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-brand-50 border border-brand-100 rounded-lg p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search employee by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-gray-200 h-11"
            />
          </div>

          {/* Department Filter */}
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-full sm:w-[200px] bg-white border-gray-200 h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Department">All Department</SelectItem>
              <SelectItem value="Engineering">Engineering</SelectItem>
              <SelectItem value="Marketing">Marketing</SelectItem>
              <SelectItem value="Sales">Sales</SelectItem>
              <SelectItem value="HR">HR</SelectItem>
              <SelectItem value="Finance">Finance</SelectItem>
              <SelectItem value="Operations">Operations</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px] bg-white border-gray-200 h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Status">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
              <SelectItem value="Invite Sent">Invite Sent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Employee Count & Sync Refresh */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Employees ({filteredEmployees.length})
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => dispatch(fetchEmployeesList({ vendor_id: myVendorInfo?.id }))}
          className="text-gray-500 hover:text-brand-600 h-8"
          disabled={loading}
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh List
        </Button>
      </div>

      {/* Employee Table - Desktop */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Employee</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Department</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Voucher Balance</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Usage</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Joined Date</th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-4">
                    <div>
                      <div className="font-semibold text-gray-900">{employee.name}</div>
                      <div className="text-sm text-gray-600">{employee.email}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">{employee.department}</Badge>
                  </td>
                  <td className="px-4 py-4">
                    <Badge
                      className={
                        employee.status === 'ACTIVE'
                          ? 'bg-success-100 text-success-700 border-success-200 border'
                          : employee.status === 'INVITE_SENT'
                            ? 'bg-info-100 text-info-700 border-info-200 border'
                            : 'bg-gray-100 text-gray-700 border-gray-200 border'
                      }
                    >
                      {employee.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-4">
                    <div>
                      <div className="font-semibold text-gray-900">{employee.voucherBalance} Points</div>
                      <div className="text-sm text-gray-600">₹{employee.voucherTotal}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div>
                      <div className="text-sm text-gray-700 mb-1">Used: {employee.usedPoints}</div>
                      <div className="text-sm text-gray-700">Total: {employee.totalPoints}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-sm text-gray-600">{employee.joinedDate}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5">
                      <button aria-label="View Details" className="p-2 hover:bg-gray-100 rounded-lg transition-colors" onClick={() => handleViewDetails(employee)} title="View Details">
                        <Eye className="w-4 h-4 text-gray-600" />
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors" onClick={() => handleTopUpVoucher(employee)} title="Top-up Vouchers">
                        <img src={VoucherImage} className="w-5 h-5 dark:invert" alt="Voucher" />
                      </button>
                      <button aria-label="Edit Employee" className="p-2 hover:bg-gray-100 rounded-lg transition-colors" onClick={() => handleEdit(employee)} title="Edit Employee">
                        <Edit className="w-4 h-4 text-gray-600" />
                      </button>
                      {employee.status !== 'ACTIVE' && (
                        <button aria-label="Resend Invite Email" className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-brand-600" onClick={() => handleResendInvite(employee.id)} title="Resend Invite Email">
                          <Mail className="w-4 h-4" />
                        </button>
                      )}
                      <button aria-label="Delete Employee" className="p-2 hover:bg-destructive/10 rounded-lg transition-colors text-destructive" onClick={() => handleDeleteEmployeeClick(employee.id, employee.name)} title="Delete Employee">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Cards - Mobile */}
      <div className="md:hidden space-y-3">
        {filteredEmployees.map((employee) => (
          <div key={employee.id} className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-semibold text-gray-900">{employee.name}</div>
                <div className="text-sm text-gray-600">{employee.email}</div>
              </div>
              <Badge
                className={
                  employee.status === 'ACTIVE'
                    ? 'bg-success-100 text-success-700 border-success-200 border'
                    : employee.status === 'INVITE_SENT'
                      ? 'bg-info-100 text-info-700 border-info-200 border'
                      : 'bg-gray-100 text-gray-700 border-gray-200 border'
                }
              >
                {employee.status}
              </Badge>
            </div>
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">{employee.department}</Badge>
              <span className="text-xs text-gray-500">{employee.joinedDate}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
              <div>
                <p className="text-gray-500">Balance</p>
                <p className="font-semibold text-gray-900">{employee.voucherBalance} Pts</p>
              </div>
              <div>
                <p className="text-gray-500">Used / Total</p>
                <p className="font-semibold text-gray-900">{employee.usedPoints} / {employee.totalPoints}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
              <button className="flex-1 min-w-[70px] flex items-center justify-center gap-1 py-2 hover:bg-gray-100 rounded-lg text-xs text-gray-700" onClick={() => handleViewDetails(employee)}>
                <Eye className="w-3.5 h-3.5" /> Details
              </button>
              <button className="flex-1 min-w-[70px] flex items-center justify-center gap-1 py-2 hover:bg-gray-100 rounded-lg text-xs text-gray-700" onClick={() => handleTopUpVoucher(employee)}>
                <img src={VoucherImage} className="w-4 h-4 dark:invert" alt="" aria-hidden="true" /> Top-up
              </button>
              <button className="flex-1 min-w-[70px] flex items-center justify-center gap-1 py-2 hover:bg-gray-100 rounded-lg text-xs text-gray-700" onClick={() => handleEdit(employee)}>
                <Edit className="w-3.5 h-3.5" /> Edit
              </button>
              {employee.status !== 'ACTIVE' && (
                <button className="flex-1 min-w-[70px] flex items-center justify-center gap-1 py-2 hover:bg-gray-100 rounded-lg text-xs text-brand-600" onClick={() => handleResendInvite(employee.id)}>
                  <Mail className="w-3.5 h-3.5" /> Invite
                </button>
              )}
              <button className="flex-1 min-w-[70px] flex items-center justify-center gap-1 py-2 hover:bg-destructive/10 rounded-lg text-xs text-destructive" onClick={() => handleDeleteEmployeeClick(employee.id, employee.name)}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredEmployees.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200">
          {searchQuery || departmentFilter !== 'All Department' || statusFilter !== 'All Status' ? (
            <EmptyState
              mood="thinking"
              title="No employees match your filters"
              description="Try a different search, department or status."
            />
          ) : (
            <EmptyState
              title="No employees yet"
              description="Add your team from Employee Management, then BIGGY can help you send them vouchers."
            />
          )}
        </div>
      )}

      {/* Employee Details Modal */}
      <EmployeeDetailsModal
        employee={selectedEmployee}
        isOpen={isDetailsModalOpen}
        loading={loading}
        onClose={() => {
          setIsDetailsModalOpen(false);
        }}
      />

      {/* Edit Employee Modal */}
      <EditEmployeeModal
        employee={editableEmployee}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEmployeeLocal(null);
        }}
        onSave={handleSaveEmployee}
      />

      {/* Top-Up Vouchers Modal */}
      <TopUpVouchersModal
        employee={selectedEmployeeLocal}
        isOpen={isTopUpModalOpen}
        onClose={() => {
          setIsTopUpModalOpen(false);
          setSelectedEmployeeLocal(null);
        }}
        onAddPoints={handleAddPoints}
      />

      {/* Add Employee Modal */}
      <AddEmployeeModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
      />

      {/* Delete Confirmation Alert */}
      <ConfirmationDialog
        isOpen={!!employeeToDelete}
        onClose={() => setEmployeeToDelete(null)}
        onConfirm={confirmDeleteEmployee}
        title="Are you absolutely sure?"
        description={`Are you sure you want to delete employee ${employeeToDelete?.name}? This action cannot be undone.`}
      />
    </div>
  );
}
