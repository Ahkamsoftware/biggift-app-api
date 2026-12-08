// pages/client-admin/VoucherTracker.tsx
import { notify } from "@/lib/notify";
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { fetchTrackerMetrics, allocateVoucher } from '@/lib/features/walletAdminSlice';
import { Wallet, TrendingUp, TrendingDown, BarChart3, Download, Search, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import VoucherHistoryModal from '@/components/client/VoucherHistoryModal';
import VoucherTopUpModal from '@/components/client/VoucherTopUpModal';
import { Eye, Plus } from 'lucide-react';

interface EmployeeVoucher {
  id: string;
  name: string;
  email: string;
  department: string;
  voucherBalance: number;
  totalReceived: number;
  usedPercentage: number;
  lastTransaction: string;
}

export default function VoucherTracker() {
  const dispatch = useDispatch<AppDispatch>();
  const { employees: rawEmployees } = useSelector((state: RootState) => state.userAdmin);
  const { metrics, loading } = useSelector((state: RootState) => state.walletAdmin);

  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchEmployeesList());
    dispatch(fetchTrackerMetrics());
  }, [dispatch]);

  // Map backend employees to EmployeeVoucher
  const employees: EmployeeVoucher[] = useMemo(() => {
    if (!rawEmployees) return [];
    return rawEmployees.map((emp) => {
      const balance = Number(emp.employee_profile?.current_balance || 0);
      const spent = Number(emp.employee_profile?.total_spent || 0);
      const totalAllocated = balance + spent;
      const usedPct = totalAllocated > 0 ? (spent / totalAllocated) * 100 : 0;

      return {
        id: String(emp.id),
        name: emp.employee_profile?.full_name || 'N/A',
        email: emp.email,
        department: emp.employee_profile?.department || 'N/A',
        voucherBalance: balance,
        totalReceived: totalAllocated,
        usedPercentage: usedPct,
        lastTransaction: emp.employee_profile?.updated_at
          ? new Date(emp.employee_profile.updated_at).toISOString().split('T')[0]
          : 'N/A',
      };
    });
  }, [rawEmployees]);

  // Calculate summary statistics using live metrics if available
  const totalInCirculation = useMemo(() => {
    return metrics?.remaining !== undefined ? Number(metrics.remaining) : employees.reduce((sum, emp) => sum + emp.voucherBalance, 0);
  }, [metrics, employees]);

  const totalDistributed = useMemo(() => {
    return metrics?.total_issued !== undefined ? Number(metrics.total_issued) : employees.reduce((sum, emp) => sum + emp.totalReceived, 0);
  }, [metrics, employees]);

  const totalUsed = useMemo(() => {
    return metrics?.total_redeemed !== undefined ? Number(metrics.total_redeemed) : (totalDistributed - totalInCirculation);
  }, [metrics, totalDistributed, totalInCirculation]);

  const utilizationRate = useMemo(() => {
    if (totalDistributed === 0) return "0.0";
    return ((totalUsed / totalDistributed) * 100).toFixed(1);
  }, [totalUsed, totalDistributed]);

  const avgBalance = useMemo(() => {
    const activeCount = metrics?.active_employees !== undefined ? Number(metrics.active_employees) : employees.length;
    if (activeCount === 0) return 0;
    return Math.round(totalInCirculation / activeCount);
  }, [metrics, employees, totalInCirculation]);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch =
        searchQuery === '' ||
        employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDepartment =
        departmentFilter === 'All Departments' ||
        employee.department === departmentFilter;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, searchQuery, departmentFilter]);

  // Export report
  const handleExportReport = () => {
    const csvContent = [
      ['Employee', 'Email', 'Department', 'Voucher Balance', 'Total Received', 'Used %', 'Last Transaction'],
      ...filteredEmployees.map((emp) => [
        emp.name,
        emp.email,
        emp.department,
        emp.voucherBalance.toString(),
        emp.totalReceived.toString(),
        emp.usedPercentage.toFixed(1) + '%',
        emp.lastTransaction,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voucher_tracker_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // View history
  const handleViewHistory = (employee: EmployeeVoucher) => {
    setSelectedEmployee({
      id: employee.id,
      name: employee.name,
      currentBalance: employee.voucherBalance,
      totalReceived: employee.totalReceived,
      totalUsed: employee.totalReceived - employee.voucherBalance,
    });
    setIsHistoryModalOpen(true);
  };

  // Top-up vouchers
  const handleTopUp = (employee: EmployeeVoucher) => {
    setSelectedEmployee({
      id: employee.id,
      name: employee.name,
      currentBalance: employee.voucherBalance,
    });
    setIsTopUpModalOpen(true);
  };

  // Add points to employee
  const handleAddPoints = async (employeeId: string, points: number, reason: string) => {
    try {
      const result = await dispatch(allocateVoucher({
        employee_id: Number(employeeId),
        amount: points,
        description: reason || 'Top-up from tracker'
      }));

      if (allocateVoucher.fulfilled.match(result)) {
        notify.success('Points allocated successfully!');
        dispatch(fetchEmployeesList());
        dispatch(fetchTrackerMetrics());
      } else {
        notify.error((result.payload as string) || 'Failed to allocate points');
      }
    } catch (err) {
      notify.error('Error allocating points');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Voucher Tracker</h1>
          <p className="text-sm sm:text-base text-gray-600">Monitor and manage employee voucher balances</p>
        </div>
        <Button
          onClick={handleExportReport}
          className="bg-brand-600 hover:bg-brand-700 h-10 sm:h-12 px-4 sm:px-6 font-semibold w-full sm:w-auto"
        >
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Summary Cards */}
<div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
  <Card className="shadow-sm">
    <CardContent className="p-3 sm:p-6">
      <div className="flex items-start gap-2 sm:gap-4">
        <div className="bg-blue-100 p-2 sm:p-3 rounded-full flex-shrink-0 mt-1">
          <Wallet className="w-4 h-4 sm:w-6 sm:h-6 text-blue-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm text-gray-600 mb-1">Total in Circulation</p>
          <h3 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1">{totalInCirculation.toLocaleString()}</h3>
          <p className="text-xs sm:text-sm text-gray-500">Points</p>
        </div>
      </div>
    </CardContent>
  </Card>

  <Card className="shadow-sm">
    <CardContent className="p-3 sm:p-6">
      <div className="flex items-start gap-2 sm:gap-4">
        <div className="bg-success-100 p-2 sm:p-3 rounded-full flex-shrink-0 mt-1">
          <TrendingUp className="w-4 h-4 sm:w-6 sm:h-6 text-success-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm text-gray-600 mb-1">Total Distributed</p>
          <h3 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1">{totalDistributed.toLocaleString()}</h3>
          <p className="text-xs sm:text-sm text-gray-500">₹{totalDistributed.toLocaleString()}</p>
        </div>
      </div>
    </CardContent>
  </Card>

  <Card className="shadow-sm">
    <CardContent className="p-3 sm:p-6">
      <div className="flex items-start gap-2 sm:gap-4">
        <div className="bg-orange-100 p-2 sm:p-3 rounded-full flex-shrink-0 mt-1">
          <TrendingDown className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm text-gray-600 mb-1">Total Used</p>
          <h3 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1">{totalUsed.toLocaleString()}</h3>
          <p className="text-xs sm:text-sm text-gray-500">{utilizationRate}% utilization</p>
        </div>
      </div>
    </CardContent>
  </Card>

  <Card className="shadow-sm">
    <CardContent className="p-3 sm:p-6">
      <div className="flex items-start gap-2 sm:gap-4">
        <div className="bg-purple-100 p-2 sm:p-3 rounded-full flex-shrink-0 mt-1">
          <BarChart3 className="w-4 h-4 sm:w-6 sm:h-6 text-purple-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm text-gray-600 mb-1">Avg. Balance</p>
          <h3 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1">{avgBalance.toLocaleString()}</h3>
          <p className="text-xs sm:text-sm text-gray-500">Per employee</p>
        </div>
      </div>
    </CardContent>
  </Card>
</div>


      {/* Filters */}
      <div className="bg-brand-50 border border-brand-100 rounded-lg p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search employees..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-gray-200 h-11"
            />
          </div>

          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-full sm:w-[200px] bg-white border-gray-200 h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Departments">All Departments</SelectItem>
              <SelectItem value="Engineering">Engineering</SelectItem>
              <SelectItem value="Marketing">Marketing</SelectItem>
              <SelectItem value="Sales">Sales</SelectItem>
              <SelectItem value="HR">HR</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Employee Count */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900">
          Employee Voucher Status ({filteredEmployees.length})
        </h3>
      </div>

      {/* Employee Table - Desktop */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Employee
              </th>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Department
              </th>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Voucher Balance
              </th>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Total Received
              </th>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Last Transaction
              </th>
              <th className="px-4 lg:px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredEmployees.map((employee) => (
              <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 lg:px-6 py-4">
                  <div>
                    <div className="font-semibold text-gray-900">{employee.name}</div>
                    <div className="text-sm text-gray-600">{employee.email}</div>
                  </div>
                </td>
                <td className="px-4 lg:px-6 py-4">
                  <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">
                    {employee.department}
                  </Badge>
                </td>
                <td className="px-4 lg:px-6 py-4">
                  <div>
                    <div className="font-semibold text-gray-900">{employee.voucherBalance} Points</div>
                    <div className="text-sm text-gray-600">₹{employee.voucherBalance.toLocaleString()}</div>
                  </div>
                </td>
                <td className="px-4 lg:px-6 py-4">
                  <div>
                    <div className="font-semibold text-gray-900">{employee.totalReceived} Points</div>
                    <div className="text-sm text-gray-600">{employee.usedPercentage.toFixed(1)}%</div>
                  </div>
                </td>
                <td className="px-4 lg:px-6 py-4">
                  <div className="text-sm text-gray-600">{employee.lastTransaction}</div>
                </td>
                <td className="px-4 lg:px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button aria-label="View History" onClick={() => handleViewHistory(employee)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="View History">
                      <Eye className="w-5 h-5 text-gray-600" />
                    </button>
                    <button aria-label="Top-up Vouchers" onClick={() => handleTopUp(employee)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Top-up Vouchers">
                      <Ticket className="w-5 h-5 text-gray-600" />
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
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-semibold text-gray-900">{employee.name}</div>
                <div className="text-sm text-gray-600">{employee.email}</div>
              </div>
              <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">
                {employee.department}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
              <div>
                <p className="text-gray-500">Balance</p>
                <p className="font-semibold text-gray-900">{employee.voucherBalance} Pts</p>
              </div>
              <div>
                <p className="text-gray-500">Total Received</p>
                <p className="font-semibold text-gray-900">{employee.totalReceived} Pts</p>
              </div>
              <div>
                <p className="text-gray-500">Used</p>
                <p className="font-semibold text-gray-900">{employee.usedPercentage.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-gray-500">Last Transaction</p>
                <p className="font-semibold text-gray-900">{employee.lastTransaction}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-gray-100 pt-3">
              <button onClick={() => handleViewHistory(employee)} className="flex-1 flex items-center justify-center gap-2 p-2 hover:bg-gray-100 rounded-lg text-sm text-gray-700">
                <Eye className="w-4 h-4" /> History
              </button>
              <button onClick={() => handleTopUp(employee)} className="flex-1 flex items-center justify-center gap-2 p-2 hover:bg-gray-100 rounded-lg text-sm text-gray-700">
                <Ticket className="w-4 h-4" /> Top-up
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Voucher History Modal */}
      <VoucherHistoryModal
        employee={selectedEmployee}
        isOpen={isHistoryModalOpen}
        onClose={() => {
          setIsHistoryModalOpen(false);
          setSelectedEmployee(null);
        }}
      />

      {/* Voucher Top-Up Modal */}
      <VoucherTopUpModal
        employee={selectedEmployee}
        isOpen={isTopUpModalOpen}
        onClose={() => {
          setIsTopUpModalOpen(false);
          setSelectedEmployee(null);
        }}
        onAddPoints={handleAddPoints}
      />
    </div>
  );
}
