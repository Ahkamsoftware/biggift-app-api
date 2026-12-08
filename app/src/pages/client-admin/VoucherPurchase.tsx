// pages/client-admin/VoucherPurchase.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { bulkAllocateVouchers } from '@/lib/features/walletAdminSlice';
import { Trash2, Info, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  points: number;
}

export default function VoucherPurchase() {
  const dispatch = useDispatch<AppDispatch>();
  const { employees: rawEmployees, loading } = useSelector((state: RootState) => state.userAdmin);
  const { actionLoading } = useSelector((state: RootState) => state.walletAdmin);

  const [defaultVoucherValue, setDefaultVoucherValue] = useState<number>(1000);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [selectedEmployees, setSelectedEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    dispatch(fetchEmployeesList());
  }, [dispatch]);

  // Map backend employees to local interface
  const allEmployees: Employee[] = useMemo(() => {
    if (!rawEmployees) return [];
    return rawEmployees.map((emp) => ({
      id: String(emp.id),
      name: emp.employee_profile?.full_name || 'N/A',
      email: emp.email,
      department: emp.employee_profile?.department || 'N/A',
      points: defaultVoucherValue,
    }));
  }, [rawEmployees]);

  // Extract unique departments dynamically
  const departments = useMemo(() => {
    const depts = allEmployees.map(emp => emp.department).filter(Boolean);
    return Array.from(new Set(depts));
  }, [allEmployees]);

  // Update default voucher value and update all selected employees
  const handleDefaultVoucherChange = (value: number) => {
    setDefaultVoucherValue(value);
    // Update all selected employees with new default value
    setSelectedEmployees(prev =>
      prev.map(emp => ({ ...emp, points: value }))
    );
  };

  // Handle select all employees
  const handleSelectAll = () => {
    if (selectedDepartments.includes('all')) {
      // Deselect all
      setSelectedEmployees([]);
      setSelectedDepartments([]);
    } else {
      // Select all
      const employeesWithPoints = allEmployees.map(emp => ({
        ...emp,
        points: defaultVoucherValue
      }));
      setSelectedEmployees(employeesWithPoints);
      setSelectedDepartments(['all']);
    }
  };

  // Handle department selection
  const handleDepartmentSelect = (dept: string) => {
    const isSelected = selectedDepartments.includes(dept);
    let newDepartments: string[] = [];
    let newEmployees: Employee[] = [];

    if (isSelected) {
      // Remove department
      newDepartments = selectedDepartments.filter(d => d !== dept && d !== 'all');
      newEmployees = selectedEmployees.filter(emp => emp.department !== dept);
    } else {
      // Add department
      newDepartments = [...selectedDepartments.filter(d => d !== 'all'), dept];
      
      // Get existing employees not from this department
      const existingEmployees = selectedEmployees.filter(emp => emp.department !== dept);
      
      // Get new employees from this department
      const deptEmployees = allEmployees
        .filter(emp => emp.department === dept)
        .map(emp => ({ ...emp, points: defaultVoucherValue }));
      
      newEmployees = [...existingEmployees, ...deptEmployees];
    }

    setSelectedDepartments(newDepartments);
    setSelectedEmployees(newEmployees);
  };

  // Handle individual employee selection
  const handleIndividualSelect = (employeeId: string) => {
    if (!employeeId) return;
    
    const employee = allEmployees.find(emp => emp.id === employeeId);
    if (employee && !selectedEmployees.find(e => e.id === employeeId)) {
      setSelectedEmployees([...selectedEmployees, { ...employee, points: defaultVoucherValue }]);
    }
  };

  // Update employee points
  const handlePointsChange = (employeeId: string, points: number) => {
    setSelectedEmployees(prev =>
      prev.map(emp => emp.id === employeeId ? { ...emp, points } : emp)
    );
  };

  // Remove employee
  const handleRemoveEmployee = (employeeId: string) => {
    const updatedSelected = selectedEmployees.filter(emp => emp.id !== employeeId);
    setSelectedEmployees(updatedSelected);
    
    // Update department selection state
    const remainingDepts = Array.from(new Set(updatedSelected.map(e => e.department)));
    setSelectedDepartments(remainingDepts);
  };

  const handleProceedToPayment = async () => {
    if (selectedEmployees.length === 0) return;

    try {
      const allocations = selectedEmployees.map(emp => ({
        employee_id: Number(emp.id),
        amount: emp.points
      }));

      const result = await dispatch(bulkAllocateVouchers({
        allocations,
        description: 'Bulk voucher distribution'
      }));

      if (bulkAllocateVouchers.fulfilled.match(result)) {
        alert('Vouchers distributed successfully!');
        setSelectedEmployees([]);
        setSelectedDepartments([]);
      } else {
        alert((result.payload as string) || 'Failed to distribute vouchers');
      }
    } catch (err) {
      alert('Error distributing vouchers');
    }
  };

  // Calculate totals
  const totalEmployees = selectedEmployees.length;
  const totalPoints = selectedEmployees.reduce((sum, emp) => sum + emp.points, 0);
  const totalCost = totalPoints; // 1 Biggy Point = ₹1

  const isAllSelected = selectedDepartments.includes('all') || selectedEmployees.length === allEmployees.length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Bulk Voucher Purchase</h1>
        <p className="text-sm sm:text-base text-gray-600">Distribute vouchers to your employees</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Section - Employee Selection */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Select Employees</h2>

              {/* Default Voucher Value */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Default Voucher Value per Employee
                </label>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    value={defaultVoucherValue}
                    onChange={(e) => handleDefaultVoucherChange(parseInt(e.target.value) || 0)}
                    className="w-32 h-11 bg-gray-50 border-gray-300"
                  />
                  <span className="text-sm text-gray-600">
                    Biggy Points (₹{defaultVoucherValue.toLocaleString()})
                  </span>
                </div>
              </div>

              {/* Department Selection Buttons */}
              <div className="mb-6">
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleSelectAll}
                    className={
                      isAllSelected
                        ? 'bg-brand-600 hover:bg-brand-700 text-white h-11 px-6 rounded-lg'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-11 px-6 rounded-lg'
                    }
                  >
                    Select All Employees ({allEmployees.length})
                  </Button>

                  <Button
                    onClick={() => handleDepartmentSelect('Engineering')}
                    className={
                      selectedDepartments.includes('Engineering')
                        ? 'bg-brand-600 hover:bg-brand-700 text-white h-11 px-6 rounded-lg'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-11 px-6 rounded-lg'
                    }
                  >
                    Select Engineering
                  </Button>

                  <Button
                    onClick={() => handleDepartmentSelect('Marketing')}
                    className={
                      selectedDepartments.includes('Marketing')
                        ? 'bg-brand-600 hover:bg-brand-700 text-white h-11 px-6 rounded-lg'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-11 px-6 rounded-lg'
                    }
                  >
                    Select Marketing
                  </Button>

                  <Button
                    onClick={() => handleDepartmentSelect('Sales')}
                    className={
                      selectedDepartments.includes('Sales')
                        ? 'bg-brand-600 hover:bg-brand-700 text-white h-11 px-6 rounded-lg'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-11 px-6 rounded-lg'
                    }
                  >
                    Select Sales
                  </Button>

                  <Button
                    onClick={() => handleDepartmentSelect('HR')}
                    className={
                      selectedDepartments.includes('HR')
                        ? 'bg-brand-600 hover:bg-brand-700 text-white h-11 px-6 rounded-lg'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-11 px-6 rounded-lg'
                    }
                  >
                    Select HR
                  </Button>
                </div>
              </div>

              
<div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Or select individual employees:
                  </label>
                  <Select  onValueChange={handleIndividualSelect}>
                    <SelectTrigger className="bg-white border-gray-300 h-11 hover:bg-gray-50">
                      <SelectValue placeholder="Choose employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {allEmployees.map((emp) => (
                        <SelectItem 
                          key={emp.id} 
                          value={emp.id}
                          className="cursor-pointer hover:bg-gray-100"
                        >
                          {emp.name} - {emp.department}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              {/* Selected Employees List */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Selected Employees ({selectedEmployees.length})
                </h3>

                {selectedEmployees.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                    No employees selected
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedEmployees.map((employee) => (
                      <div
                        key={employee.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 truncate">{employee.name}</h4>
                          <p className="text-sm text-gray-600">
                            {employee.email} • {employee.department}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={employee.points}
                            onChange={(e) => handlePointsChange(employee.id, parseInt(e.target.value) || 0)}
                            className="w-28 h-10 bg-white border-gray-300"
                          />
                          <span className="text-sm text-gray-600 whitespace-nowrap">Points</span>
                        </div>

                        <button
                          onClick={() => handleRemoveEmployee(employee.id)}
                          className="p-2 hover:bg-brand-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-5 h-5 text-destructive" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Section - Payment Summary */}
        <div>
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Summary</h2>

              {/* Summary Details */}
              <div className="space-y-4 mb-6">
                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Total Employees:</span>
                  <span className="font-bold text-gray-900 text-lg">{totalEmployees}</span>
                </div>

                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Total Points:</span>
                  <span className="font-bold text-gray-900 text-lg">{totalPoints.toLocaleString()}</span>
                </div>

                <div className="flex justify-between py-3 border-b border-gray-200">
                  <span className="text-gray-700 font-medium">Total Cost:</span>
                  <span className="font-bold text-gray-900 text-lg">₹{totalCost.toLocaleString()}</span>
                </div>

                <p className="text-xs text-gray-600 pt-2">1 Biggy Point = ₹1</p>
              </div>

              {/* Proceed Button */}
              <Button
                onClick={handleProceedToPayment}
                disabled={selectedEmployees.length === 0 || actionLoading}
                className="w-full bg-brand-600 hover:bg-brand-700 h-12 font-semibold text-base mb-6 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {actionLoading ? 'Distributing...' : 'Proceed to Payment'}
              </Button>

             {/* Info Messages */}
<div className="space-y-3">
  <div className="flex gap-3 items-start">
    <div className="flex-shrink-0 mt-0.5">
        <Info className="w-5 h-5 text-info-600" strokeWidth={2.5} />
     </div>
    <p className="text-sm text-gray-700 leading-relaxed">
      Vouchers will be automatically distributed to employee accounts after payment.
    </p>
  </div>

  <div className="flex gap-3 items-start">
    <CheckCircle2 className="w-5 h-5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
    <p className="text-sm text-gray-700 leading-relaxed">
      Employees will receive email notifications with login instructions.
    </p>
  </div>
</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
