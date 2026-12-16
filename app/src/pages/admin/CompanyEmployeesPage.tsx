// pages/admin/CompanyEmployeesPage.tsx
import { apiErrorMessage } from "@/lib/apiError";
import { notify } from "@/lib/notify";
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchEmployeesList, createVendorEmployee, deletePlatformUser, bulkUploadEmployeesList } from '@/lib/features/userAdminSlice';
import { fetchVendorsThunk } from '@/lib/features/vendorAdminSlice';
import AdminLayout from '@/components/admin/AdminLayout';
import { copyWithToast } from '@/utils/shareFeedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Eye, 
  Copy, 
  Edit, 
  Trash2, 
  ArrowLeft 
} from 'lucide-react';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { AddEmployeeModal, EmployeeFormData } from '@/components/admin/AddEmployeeModal';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  status: 'Active' | 'Inactive';
  voucherBalance: number;
  voucherTotal: number;
  used: number;
  total: number;
  date: string;
}

const CompanyEmployeesPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { companyId } = useParams(); // Get company ID from route params
  const { employees: rawEmployees, loading } = useSelector((state: RootState) => state.userAdmin);
  const { vendors } = useSelector((state: RootState) => state.vendorAdmin);

  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchEmployeesList({ vendor_id: Number(companyId) }));
    }
    dispatch(fetchVendorsThunk({ page_size: 100 }));
  }, [dispatch, companyId]);

  // Find company name from vendors list
  const companyName = useMemo(() => {
    if (!vendors || !companyId) return 'Company';
    const vendor = vendors.find(v => v.id === Number(companyId));
    return vendor ? vendor.company_name : 'Company';
  }, [vendors, companyId]);

  // Map backend employees to UI format
  const employees: Employee[] = useMemo(() => {
    if (!rawEmployees) return [];
    return rawEmployees.map((emp) => {
      const balance = Number(emp.employee_profile?.current_balance || 0);
      const spent = Number(emp.employee_profile?.total_spent || 0);
      const totalAllocated = balance + spent;
      return {
        id: String(emp.id),
        name: emp.employee_profile?.full_name || 'N/A',
        email: emp.email,
        department: emp.employee_profile?.department || 'N/A',
        status: emp.status === 'ACTIVE' ? 'Active' : 'Inactive',
        voucherBalance: balance,
        voucherTotal: totalAllocated,
        used: spent,
        total: totalAllocated,
        date: emp.employee_profile?.created_at
          ? new Date(emp.employee_profile.created_at).toISOString().split('T')[0]
          : 'N/A',
      };
    });
  }, [rawEmployees]);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch =
        employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDepartment =
        departmentFilter === 'all' ||
        employee.department.toLowerCase() === departmentFilter.toLowerCase();

      const matchesStatus =
        statusFilter === 'all' ||
        employee.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [employees, searchQuery, departmentFilter, statusFilter]);

  const handleBulkUpload = async (file: File): Promise<boolean> => {
    if (!companyId) return false;
    const result = await dispatch(bulkUploadEmployeesList({ file, vendorId: Number(companyId) }));
    if (bulkUploadEmployeesList.fulfilled.match(result)) {
      const { total_rows, successful, failed } = result.payload;
      notify.success(
        `${successful} of ${total_rows} employees added${failed ? `, ${failed} failed` : ''}. Invite emails have been sent.`,
        'Upload complete'
      );
      dispatch(fetchEmployeesList({ vendor_id: Number(companyId) }));
      return true;
    }
    notify.error(apiErrorMessage(result.payload, 'Failed to upload employees'));
    return false;
  };

  const handleSaveEmployee = async (employeeData: EmployeeFormData) => {
    if (!companyId) return false;
    try {
      const result = await dispatch(createVendorEmployee({
        data: {
          email: employeeData.email,
          full_name: employeeData.fullName,
          phone_number: employeeData.mobileNumber,
          department: employeeData.department,
          vendor_id: Number(companyId),
          // No password: the backend emails an invite so the employee sets their own.
        },
        vendorId: Number(companyId),
      }));

      if (createVendorEmployee.fulfilled.match(result)) {
        notify.success('An invite email has been sent so they can set their password.', 'Employee added');
        dispatch(fetchEmployeesList({ vendor_id: Number(companyId) }));
        return true;
      }
      notify.error((result.payload as string) || 'Failed to add employee');
      return false; // keep the form open so nothing typed is lost
    } catch (err) {
      notify.error('Error adding employee');
      return false;
    }
  };

  const handleDeleteEmployeeClick = (employeeId: string) => {
    setEmployeeToDelete(employeeId);
  };

  const confirmDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    try {
      const result = await dispatch(deletePlatformUser(Number(employeeToDelete)));
      if (deletePlatformUser.fulfilled.match(result)) {
        notify.success('Employee deleted successfully!');
        if (companyId) {
          dispatch(fetchEmployeesList({ vendor_id: Number(companyId) }));
        }
      } else {
        notify.error((result.payload as string) || 'Failed to delete employee');
      }
    } catch (err) {
      notify.error('Error deleting employee');
    } finally {
      setEmployeeToDelete(null);
    }
  };

  const handleBack = () => {
    navigate('/admin/brand-stores');
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <button aria-label="Back"
              onClick={handleBack}
              className="p-1.5 hover:bg-gray-100 rounded transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{companyName} Employees</h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage Employee list by company
              </p>
            </div>
          </div>
          <Button
           onClick={() => setIsAddEmployeeOpen(true)}
          className="bg-brand-600 hover:bg-brand-700 text-white">
            + Add New Employee
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="bg-brand-50 rounded-lg p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search employee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>

            {/* Department Filter */}
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="All Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Department</SelectItem>
                <SelectItem value="engineering">Engineering</SelectItem>
                <SelectItem value="marketing">Marketing</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="hr">HR</SelectItem>
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Employees Table */}
        <div className="bg-white rounded-lg border">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              Employees ({filteredEmployees.length})
            </h2>
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-7 gap-4 p-4 border-b bg-gray-50 text-sm font-semibold text-gray-700">
            <div>Employee</div>
            <div>Department</div>
            <div>Status</div>
            <div>Voucher Balance</div>
            <div>Usage</div>
            <div>Date</div>
            <div>Actions</div>
          </div>

          {/* Table Body */}
          <div className="divide-y">
            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((employee) => (
                <div
                  key={employee.id}
                  className="grid grid-cols-7 gap-4 p-4 items-center hover:bg-gray-50 transition-colors"
                >
                  {/* Employee */}
                  <div>
                    <div className="font-semibold text-gray-900">{employee.name}</div>
                    <div className="text-xs text-gray-500">{employee.email}</div>
                  </div>

                  {/* Department */}
                  <div>
                    <Badge variant="outline" className="font-normal">
                      {employee.department}
                    </Badge>
                  </div>

                  {/* Status */}
                  <div>
                    <Badge
                      className={`${
                        employee.status === 'Active'
                          ? 'bg-success-100 text-success-700 border-0'
                          : 'bg-gray-500 text-white border-0'
                      } hover:bg-opacity-100`}
                    >
                      {employee.status}
                    </Badge>
                  </div>

                  {/* Voucher Balance */}
                  <div>
                    <div className="font-semibold text-gray-900">
                      {employee.voucherBalance} Points
                    </div>
                    <div className="text-xs text-gray-500">
                      ₹{employee.voucherTotal}
                    </div>
                  </div>

                  {/* Usage */}
                  <div>
                    <div className="text-sm text-gray-700">
                      Used: {employee.used}
                    </div>
                    <div className="text-sm text-gray-700">
                      Total: {employee.total}
                    </div>
                  </div>

                  {/* Date */}
                  <div className="text-sm text-gray-700">{employee.date}</div>

                  {/* Actions */}
                  <div className="flex gap-1">
                    <button aria-label="View"
                      className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      title="View"
                    >
                      <Eye className="w-4 h-4 text-gray-600" />
                    </button>
                    <button aria-label="Copy"
                      className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      title="Copy"
                      onClick={() => {
                        void copyWithToast(employee.email, 'Email');
                      }}
                    >
                      <Copy className="w-4 h-4 text-gray-600" />
                    </button>
                    <button aria-label="Edit"
                      className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4 text-gray-600" />
                    </button>
                    <button aria-label="Delete"
                      className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                      title="Delete"
                      onClick={() => handleDeleteEmployeeClick(employee.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                No employees found matching your search criteria
              </div>
            )}
          </div>
        </div>
        <AddEmployeeModal
          open={isAddEmployeeOpen}
          onClose={() => setIsAddEmployeeOpen(false)}
          companyName={companyName}
          onSave={handleSaveEmployee}
          onBulkUpload={handleBulkUpload}
        />
        
        {/* Delete Confirmation Alert */}
        <ConfirmationDialog
          isOpen={!!employeeToDelete}
          onClose={() => setEmployeeToDelete(null)}
          onConfirm={confirmDeleteEmployee}
          title="Are you absolutely sure?"
          description="Are you sure you want to delete this employee? This action cannot be undone."
        />
      </div>
    </AdminLayout>
  );
};

export default CompanyEmployeesPage;
