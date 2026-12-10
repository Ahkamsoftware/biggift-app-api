// pages/admin/IssueVoucherPage.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Trash2, Info, CheckCircle2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { bulkAllocateVouchers, clearWalletError, clearWalletSuccess } from '@/lib/features/walletAdminSlice';
import { fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { fetchVendorsThunk } from '@/lib/features/vendorAdminSlice';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  points: number;
}

const IssueVoucherPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { actionLoading, error, successMessage } = useSelector(
    (state: RootState) => state.walletAdmin,
  );
  const { vendors } = useSelector((state: RootState) => state.vendorAdmin);
  const { employees: rawEmployees } = useSelector((state: RootState) => state.userAdmin);
  
  const [selectedCompanyId, setSelectedCompanyId] = React.useState('');
  const [voucherValue, setVoucherValue] = React.useState(1000);
  const [selectedDepartment, setSelectedDepartment] = React.useState<string[]>([]);
  const [selectedEmployee, setSelectedEmployee] = React.useState('');
  const [selectedEmployees, setSelectedEmployees] = React.useState<Employee[]>([]);

  // Fetch vendors on mount
  React.useEffect(() => {
    dispatch(fetchVendorsThunk({ page_size: 100 }));
  }, [dispatch]);

  // Set default selected company ID once vendors are loaded
  React.useEffect(() => {
    if (vendors.length > 0 && !selectedCompanyId) {
      setSelectedCompanyId(String(vendors[0].id));
    }
  }, [vendors, selectedCompanyId]);

  // Fetch employees when selectedCompanyId changes
  React.useEffect(() => {
    if (selectedCompanyId) {
      dispatch(fetchEmployeesList({ vendor_id: Number(selectedCompanyId) }));
      setSelectedEmployees([]); // Reset selected employees when company changes
      setSelectedDepartment([]); // Reset department selection
    }
  }, [dispatch, selectedCompanyId]);
  
  // Auto-dismiss toasts
  React.useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => dispatch(clearWalletSuccess()), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage, dispatch]);

  React.useEffect(() => {
    if (error) {
      const t = setTimeout(() => dispatch(clearWalletError()), 5000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  // Map raw backend employees to Employee interface
  const allEmployees = React.useMemo<Employee[]>(() => {
    if (!rawEmployees) return [];
    return rawEmployees.map((emp) => ({
      id: String(emp.id),
      name: emp.employee_profile?.full_name || 'N/A',
      email: emp.email,
      department: emp.employee_profile?.department || 'N/A',
      points: voucherValue,
    }));
  }, [rawEmployees, voucherValue]);

  // Update all employee points when voucher value changes
  React.useEffect(() => {
    setSelectedEmployees(prev => 
      prev.map(emp => ({ ...emp, points: voucherValue }))
    );
  }, [voucherValue]);

  // Dynamic calculations
  const totalEmployees = selectedEmployees.length;
  const totalPoints = React.useMemo(() => 
    selectedEmployees.reduce((sum, emp) => sum + emp.points, 0),
    [selectedEmployees]
  );
  const totalCost = totalPoints; // 1 Biggy Point = ₹1

  // Get department counts
  const departmentCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    allEmployees.forEach(emp => {
      if (emp.department) {
        counts[emp.department] = (counts[emp.department] || 0) + 1;
      }
    });
    return counts;
  }, [allEmployees]);

  const handleSelectDepartment = (dept: string) => {
    if (dept === 'all') {
      if (selectedDepartment.includes('all')) {
        // Deselect all
        setSelectedEmployees([]);
        setSelectedDepartment([]);
      } else {
        // Select all
        setSelectedEmployees(allEmployees.map(emp => ({ ...emp, points: voucherValue })));
        setSelectedDepartment(['all']);
      }
    } else {
      // Filter by department
      const deptEmployees = allEmployees.filter(emp => 
        emp.department.toLowerCase() === dept.toLowerCase()
      );
      setSelectedEmployees(deptEmployees.map(emp => ({ ...emp, points: voucherValue })));
      setSelectedDepartment([dept]);
    }
  };

  const handleAddEmployee = (empId: string) => {
    const employee = allEmployees.find(emp => emp.id === empId);
    if (employee && !selectedEmployees.find(e => e.id === empId)) {
      setSelectedEmployees([...selectedEmployees, { ...employee, points: voucherValue }]);
    }
    setSelectedEmployee('');
  };

  const handleRemoveEmployee = (empId: string) => {
    setSelectedEmployees(selectedEmployees.filter(emp => emp.id !== empId));
  };

  const handleUpdatePoints = (empId: string, newPoints: number) => {
    setSelectedEmployees(prev =>
      prev.map(emp => emp.id === empId ? { ...emp, points: newPoints } : emp)
    );
  };

  const handleTransferVoucher = async () => {
    const allocations = selectedEmployees
      .filter((emp) => emp.id && !isNaN(parseInt(emp.id, 10)))
      .map((emp) => ({ employee_id: parseInt(emp.id, 10), amount: emp.points }));

    if (allocations.length === 0) return;

    const companyObj = vendors.find(v => String(v.id) === selectedCompanyId);
    const companyName = companyObj ? companyObj.company_name : selectedCompanyId;

    const result = await dispatch(
      bulkAllocateVouchers({
        allocations,
        description: `Voucher allocation for ${companyName}`,
      }),
    );

    if (bulkAllocateVouchers.fulfilled.match(result)) {
      navigate('/admin/voucher-transactions');
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {successMessage && (
          <div className="flex items-center justify-between bg-success-50 border border-success-200 text-success-800 px-4 py-3 rounded-lg text-sm font-medium">
            <span>✅ {successMessage}</span>
            <button onClick={() => dispatch(clearWalletSuccess())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-between bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm font-medium">
            <span>❌ {error}</span>
            <button onClick={() => dispatch(clearWalletError())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}
        {/* Header */}
        <div className="flex items-center gap-3">
          <button aria-label="Back" 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Issue Voucher</h1>
            <p className="text-sm text-gray-500 mt-1">
              Track voucher issuance, redemptions, and balances across all clients
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Section - Select Employees */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 border-gray-200">
              <h3 className="text-lg font-semibold mb-4">Select Employees</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Select Company
                  </label>
                  <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select company" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendors.map((vendor) => (
                        <SelectItem key={vendor.id} value={String(vendor.id)}>
                          {vendor.company_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Default Voucher Value per Employee
                  </label>
                  <div className="flex gap-2 items-center">
                    <Input
                      type="number"
                      value={voucherValue}
                      onChange={(e) => setVoucherValue(Number(e.target.value) || 0)}
                      className="flex-1"
                      min="0"
                    />
                    <span className="text-sm text-gray-500 whitespace-nowrap min-w-[140px]">
                      Biggy Points (₹{voucherValue.toLocaleString()})
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={selectedDepartment.includes('all') ? 'default' : 'outline'}
                    onClick={() => handleSelectDepartment('all')}
                    className={selectedDepartment.includes('all') ? 'bg-brand-600 hover:bg-brand-700 text-white' : ''}
                  >
                    Select All Employees ({allEmployees.length})
                  </Button>
                  {Object.keys(departmentCounts).map((dept) => {
                    const isSelected = selectedDepartment.includes(dept);
                    return (
                      <Button
                        key={dept}
                        size="sm"
                        variant={isSelected ? 'default' : 'outline'}
                        onClick={() => handleSelectDepartment(dept)}
                        className={isSelected ? 'bg-brand-600 hover:bg-brand-700 text-white' : ''}
                      >
                        Select {dept} ({departmentCounts[dept]})
                      </Button>
                    );
                  })}
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Or select individual employees:
                  </label>
                  <Select value={selectedEmployee} onValueChange={handleAddEmployee}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Choose employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {allEmployees
                        .filter(emp => !selectedEmployees.find(e => e.id === emp.id))
                        .map(emp => (
                          <SelectItem key={emp.id} value={emp.id}>
                            {emp.name} ({emp.department})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>

            {/* Selected Employees List */}
            <Card className="p-6 border-gray-200">
              <h3 className="text-base font-semibold mb-3">
                Selected Employees ({selectedEmployees.length})
              </h3>
              
              {selectedEmployees.length > 0 ? (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {selectedEmployees.map((employee) => (
                    <div
                      key={employee.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{employee.name}</p>
                        <p className="text-sm text-gray-500">
                          {employee.email} • {employee.department}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Input
                          type="number"
                          value={employee.points}
                          onChange={(e) => handleUpdatePoints(employee.id, Number(e.target.value) || 0)}
                          className="w-24 text-center"
                          min="0"
                        />
                        <span className="text-sm text-gray-600 min-w-[50px]">Points</span>
                        <button aria-label="Delete"
                          onClick={() => handleRemoveEmployee(employee.id)}
                          className="p-1.5 hover:bg-brand-50 rounded text-brand-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  size="sm"
                  title="No employees selected"
                  description="Pick a department or individual employees to add them here."
                />
              )}
            </Card>
          </div>

          {/* Right Section - Payment Summary */}
          <div className="space-y-4">
            <Card className="p-6 border-gray-200 sticky top-6">
              <h3 className="text-lg font-semibold mb-4">Payment Summary</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Employees:</span>
                  <span className="font-semibold text-gray-900">{totalEmployees}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Points:</span>
                  <span className="font-semibold text-gray-900">{totalPoints.toLocaleString()}</span>
                </div>
                
                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-base font-semibold text-gray-900">Total Cost:</span>
                    <span className="text-2xl font-bold text-gray-900">₹{totalCost.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-gray-500">1 Biggy Point = ₹1</p>
                </div>
              </div>

              <Button 
                className="w-full bg-brand-600 hover:bg-brand-700 text-white mt-6"
                onClick={handleTransferVoucher}
                disabled={selectedEmployees.length === 0 || actionLoading}
              >
                {actionLoading ? 'Allocating…' : 'Transfer Voucher'}
              </Button>

              <div className="space-y-3 mt-6 pt-6 border-t">
                <div className="flex gap-2 items-start">
                  <Info className="w-4 h-4 text-info-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-gray-600">
                    Vouchers will be automatically distributed to employee accounts after Transfer.
                  </p>
                </div>
                
                <div className="flex gap-2 items-start">
                  <CheckCircle2 className="w-4 h-4 text-success-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-gray-600">
                    Employees will receive email notifications with login instructions.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default IssueVoucherPage;
