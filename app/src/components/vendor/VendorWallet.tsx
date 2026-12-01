import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { 
  fetchWalletTransactions, 
  fetchWalletBalance, 
  fetchTrackerMetrics, 
  generateVouchers, 
  allocateVoucher, 
  bulkAllocateVouchers,
  clearWalletError,
  clearWalletSuccess
} from '@/lib/features/walletAdminSlice';
import { fetchEmployeesList } from '@/lib/features/userAdminSlice';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Plus, 
  History, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  ArrowRightLeft,
  Trash2,
  Ticket,
  Search,
  Filter,
  DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface SelectedBulkEmployee {
  id: number;
  name: string;
  email: string;
  department: string;
  points: number;
}

export default function VendorWallet() {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();

  // Redux selectors
  const { 
    transactions, 
    balance, 
    metrics, 
    loading, 
    actionLoading, 
    error: walletError, 
    successMessage 
  } = useSelector((state: RootState) => state.walletAdmin);

  const { 
    employees, 
    loading: employeesLoading 
  } = useSelector((state: RootState) => state.userAdmin);

  // Component local states
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'distribute' | 'history'>('overview');
  
  // Top Up Form state
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpDescription, setTopUpDescription] = useState('');

  // Single Allocation Form state
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [singleAllocAmount, setSingleAllocAmount] = useState('');
  const [singleAllocDesc, setSingleAllocDesc] = useState('');

  // Bulk Allocation state
  const [bulkList, setBulkList] = useState<SelectedBulkEmployee[]>([]);
  const [bulkDefaultValue, setBulkDefaultValue] = useState('1000');
  const [bulkDesc, setBulkDesc] = useState('');

  // Transaction history local filters
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('all');

  // Load all initial data on mount
  useEffect(() => {
    dispatch(fetchWalletBalance());
    dispatch(fetchTrackerMetrics());
    dispatch(fetchWalletTransactions());
    dispatch(fetchEmployeesList({ page_size: 150 }));
  }, [dispatch]);

  // Toast handler for success/errors
  useEffect(() => {
    if (walletError) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: walletError,
      });
      dispatch(clearWalletError());
    }
    if (successMessage) {
      toast({
        title: 'Success',
        description: successMessage,
      });
      dispatch(clearWalletSuccess());
      // Refresh statistics after successful operations
      dispatch(fetchWalletBalance());
      dispatch(fetchTrackerMetrics());
      dispatch(fetchWalletTransactions());
      dispatch(fetchEmployeesList({ page_size: 150 }));
    }
  }, [walletError, successMessage, dispatch, toast]);

  // Handle self Top Up
  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        variant: 'destructive',
        title: 'Invalid Amount',
        description: 'Please enter a valid points amount to top up.',
      });
      return;
    }

    await dispatch(generateVouchers({
      amount_per_employee: amount,
      description: topUpDescription || 'Self top-up recharge'
    }));

    setTopUpAmount('');
    setTopUpDescription('');
  };

  // Handle Single Allocation
  const handleSingleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId) {
      toast({
        variant: 'destructive',
        title: 'Select Employee',
        description: 'Please select an employee to allocate points to.',
      });
      return;
    }

    const amount = parseFloat(singleAllocAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        variant: 'destructive',
        title: 'Invalid Amount',
        description: 'Please enter a valid points amount.',
      });
      return;
    }

    // Check if vendor has enough points
    const currentBalance = parseFloat(balance?.balance || '0');
    if (amount > currentBalance) {
      toast({
        variant: 'destructive',
        title: 'Insufficient Balance',
        description: `Your balance is ₹${currentBalance.toLocaleString()}. Cannot allocate ₹${amount.toLocaleString()}.`,
      });
      return;
    }

    await dispatch(allocateVoucher({
      employee_id: parseInt(selectedEmpId),
      amount: amount,
      description: singleAllocDesc || 'Points allocation'
    }));

    setSelectedEmpId('');
    setSingleAllocAmount('');
    setSingleAllocDesc('');
  };

  // Bulk allocation helpers
  const handleAddEmployeeToBulk = (empIdStr: string) => {
    if (!empIdStr) return;
    const empId = parseInt(empIdStr);
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;

    // Check if already in list
    if (bulkList.some(item => item.id === empId)) {
      toast({
        title: 'Already Selected',
        description: 'This employee is already in the bulk allocation list.',
      });
      return;
    }

    const newBulkItem: SelectedBulkEmployee = {
      id: emp.id,
      name: emp.employee_profile?.full_name || emp.username || 'Employee',
      email: emp.email,
      department: emp.employee_profile?.department || 'General',
      points: parseFloat(bulkDefaultValue) || 1000
    };

    setBulkList([...bulkList, newBulkItem]);
  };

  const handleSelectAllEmployees = () => {
    if (bulkList.length === employees.length) {
      // Clear all
      setBulkList([]);
    } else {
      // Map all employees to bulk list
      const allMapped = employees.map(emp => ({
        id: emp.id,
        name: emp.employee_profile?.full_name || emp.username || 'Employee',
        email: emp.email,
        department: emp.employee_profile?.department || 'General',
        points: parseFloat(bulkDefaultValue) || 1000
      }));
      setBulkList(allMapped);
    }
  };

  const handleBulkPointsChange = (id: number, val: string) => {
    const pointsNum = parseFloat(val) || 0;
    setBulkList(prev => prev.map(item => item.id === id ? { ...item, points: pointsNum } : item));
  };

  const handleRemoveFromBulk = (id: number) => {
    setBulkList(prev => prev.filter(item => item.id !== id));
  };

  const handleBulkSubmit = async () => {
    if (bulkList.length === 0) return;

    const totalAllocPoints = bulkList.reduce((sum, item) => sum + item.points, 0);
    const currentBalance = parseFloat(balance?.balance || '0');

    if (totalAllocPoints > currentBalance) {
      toast({
        variant: 'destructive',
        title: 'Insufficient Balance',
        description: `Total bulk allocation requires ₹${totalAllocPoints.toLocaleString()} points. Your current balance is ₹${currentBalance.toLocaleString()}.`,
      });
      return;
    }

    const allocations = bulkList.map(item => ({
      employee_id: item.id,
      amount: item.points
    }));

    await dispatch(bulkAllocateVouchers({
      allocations,
      description: bulkDesc || 'Bulk voucher distribution'
    }));

    setBulkList([]);
    setBulkDesc('');
  };

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    return transactions.filter(tx => {
      const matchesSearch = !txSearch.trim() || 
        (tx.transaction_ref && tx.transaction_ref.toLowerCase().includes(txSearch.toLowerCase())) ||
        (tx.description && tx.description.toLowerCase().includes(txSearch.toLowerCase())) ||
        (tx.transaction_type && tx.transaction_type.toLowerCase().includes(txSearch.toLowerCase()));

      const matchesType = txTypeFilter === 'all' || 
        tx.transaction_type.toLowerCase() === txTypeFilter.toLowerCase();

      return matchesSearch && matchesType;
    });
  }, [transactions, txSearch, txTypeFilter]);

  const totalBulkCost = bulkList.reduce((sum, emp) => sum + emp.points, 0);

  return (
    <div className="space-y-6">
      {/* Title Block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Wallet Management</h2>
          <p className="text-sm text-gray-500 mt-1">
            Top-up your wallet points, distribute vouchers to employees, and monitor transactional health.
          </p>
        </div>
        
        {/* Sub-tab selection */}
        <div className="flex items-center bg-gray-100 p-1 rounded-lg border">
          <button
            onClick={() => setActiveSubTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              activeSubTab === 'overview' 
                ? 'bg-white shadow text-red-700' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Wallet className="h-3.5 w-3.5 inline mr-1.5" />
            Wallet Overview
          </button>
          <button
            onClick={() => setActiveSubTab('distribute')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              activeSubTab === 'distribute' 
                ? 'bg-white shadow text-red-700' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Send className="h-3.5 w-3.5 inline mr-1.5" />
            Distribute Vouchers
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              activeSubTab === 'history' 
                ? 'bg-white shadow text-red-700' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <History className="h-3.5 w-3.5 inline mr-1.5" />
            Transactions History
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Balance Card */}
            <Card className="bg-gradient-to-br from-rose-500 via-red-600 to-red-700 border-none text-white shadow-lg overflow-hidden relative">
              <CardContent className="p-6 relative z-10 flex flex-col justify-between h-full min-h-[140px]">
                <div>
                  <p className="text-rose-100 text-xs font-medium uppercase tracking-wider">Wallet Balance</p>
                  <h3 className="text-3xl font-extrabold mt-1">
                    ₹ {balance ? parseFloat(balance.balance).toLocaleString() : '0.00'}
                  </h3>
                </div>
                <div className="flex items-center justify-between text-xs text-rose-100 pt-4 border-t border-rose-400/30">
                  <span>1 Biggy Point = ₹1</span>
                  <Badge className="bg-white/20 text-white border-none hover:bg-white/30">
                    Active Wallet
                  </Badge>
                </div>
              </CardContent>
              <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
                <Wallet className="h-36 w-36 text-white" />
              </div>
            </Card>

            {/* Issued Points */}
            <Card className="border-gray-200 shadow-sm">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="bg-blue-50 p-3 rounded-full text-blue-600">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-gray-500 text-xs font-medium uppercase">Total Distributed</p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {metrics ? Number(metrics.total_issued).toLocaleString() : '0'}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">Issued to Employees</p>
                </div>
              </CardContent>
            </Card>

            {/* Redeemed Points */}
            <Card className="border-gray-200 shadow-sm">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="bg-orange-50 p-3 rounded-full text-orange-600">
                  <TrendingDown className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-gray-500 text-xs font-medium uppercase">Total Redeemed</p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {metrics ? Number(metrics.total_redeemed).toLocaleString() : '0'}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">Spent by Employees</p>
                </div>
              </CardContent>
            </Card>

            {/* Active Employees */}
            <Card className="border-gray-200 shadow-sm">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="bg-purple-50 p-3 rounded-full text-purple-600">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-gray-500 text-xs font-medium uppercase">Active Employees</p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {metrics ? Number(metrics.active_employees) : '0'}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">Point Recipients</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top-up Balance Form */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 border-red-100 shadow-sm">
              <CardHeader className="border-b border-red-50/50 bg-red-50/30">
                <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-red-600" />
                  Top-up Wallet Balance
                </CardTitle>
                <CardDescription>
                  Generate new voucher points to add directly to your vendor account balance.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleTopUpSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Recharge Amount (Biggy Points)</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          type="number"
                          placeholder="e.g. 5000"
                          value={topUpAmount}
                          onChange={(e) => setTopUpAmount(e.target.value)}
                          required
                          min="1"
                          className="pl-9 border-gray-200 focus-visible:ring-red-500 focus-visible:border-red-500"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400">1 Point is valued at ₹1 INR.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Top-up Description (Optional)</label>
                      <Input
                        type="text"
                        placeholder="e.g. Month budget top-up"
                        value={topUpDescription}
                        onChange={(e) => setTopUpDescription(e.target.value)}
                        className="border-gray-200 focus-visible:ring-red-500"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button 
                      type="submit" 
                      className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 h-11"
                      disabled={actionLoading}
                    >
                      {actionLoading ? 'Processing Top-up...' : 'Generate and Recharge'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Wallet Info Rules */}
            <Card className="border-gray-200 shadow-sm flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-base font-bold text-gray-900">Wallet Rules & Help</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-gray-600">
                <div className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p>Wallet balance is used to allocate digital vouchers to your employee base.</p>
                </div>
                <div className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p>When employees redeem items from the store, points are automatically deducted from the allocated circulation pool.</p>
                </div>
                <div className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p>You can top-up points anytime, and they reflect instantly in your active balance.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeSubTab === 'distribute' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Distribution Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Single Allocation */}
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="border-b border-gray-100 bg-gray-50/50">
                <CardTitle className="text-lg font-bold text-gray-900">Single Employee Allocation</CardTitle>
                <CardDescription>Allocate points directly to a single employee's active wallet.</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSingleAllocate} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Choose Employee</label>
                      <select
                        value={selectedEmpId}
                        onChange={(e) => setSelectedEmpId(e.target.value)}
                        required
                        className="w-full h-10 px-3 py-2 bg-white border border-gray-200 rounded-md text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                      >
                        <option value="">Select Employee</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.employee_profile?.full_name || emp.username} ({emp.employee_profile?.department || 'No Dept'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Points Amount</label>
                      <Input
                        type="number"
                        placeholder="e.g. 1000"
                        value={singleAllocAmount}
                        onChange={(e) => setSingleAllocAmount(e.target.value)}
                        required
                        min="1"
                        className="border-gray-200 focus-visible:ring-red-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Reason / Description</label>
                      <Input
                        type="text"
                        placeholder="e.g. Performance reward"
                        value={singleAllocDesc}
                        onChange={(e) => setSingleAllocDesc(e.target.value)}
                        className="border-gray-200 focus-visible:ring-red-500"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <Button 
                      type="submit" 
                      className="bg-red-600 hover:bg-red-700 text-white font-medium"
                      disabled={actionLoading}
                    >
                      {actionLoading ? 'Allocating...' : 'Allocate Points'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Bulk Allocation */}
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="border-b border-gray-100 bg-gray-50/50">
                <CardTitle className="text-lg font-bold text-gray-900">Bulk Distribution List</CardTitle>
                <CardDescription>Select multiple employees and distribute vouchers to all of them at once.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Selection Helpers */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 border-b border-gray-100 pb-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Default Points per Employee</label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={bulkDefaultValue}
                        onChange={(e) => setBulkDefaultValue(e.target.value)}
                        className="w-28 border-gray-300 h-9"
                      />
                      <span className="text-xs text-gray-500">will apply to new selections</span>
                    </div>
                  </div>

                  <div className="flex items-end gap-2 flex-wrap sm:flex-nowrap pt-2 sm:pt-0">
                    <select
                      onChange={(e) => {
                        handleAddEmployeeToBulk(e.target.value);
                        e.target.value = ''; // Reset selection
                      }}
                      className="h-9 px-3 py-1 bg-white border border-gray-200 rounded-md text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 w-44"
                    >
                      <option value="">+ Add Individual</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.employee_profile?.full_name || emp.username}
                        </option>
                      ))}
                    </select>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAllEmployees}
                      className="border-gray-300 h-9 text-xs text-gray-700"
                    >
                      {bulkList.length === employees.length ? 'Clear Selection' : `Select All (${employees.length})`}
                    </Button>
                  </div>
                </div>

                {/* Selected Table list */}
                {bulkList.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                    No employees added to the distribution list yet. Add individual members or select all.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="border border-gray-200 rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 border-b">
                          <tr>
                            <th className="px-4 py-2 text-left font-semibold text-gray-700 text-xs">Employee</th>
                            <th className="px-4 py-2 text-left font-semibold text-gray-700 text-xs">Department</th>
                            <th className="px-4 py-2 text-left font-semibold text-gray-700 text-xs w-36">Points</th>
                            <th className="px-4 py-2 text-center font-semibold text-gray-700 text-xs w-16">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {bulkList.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50/50">
                              <td className="px-4 py-3">
                                <div className="font-medium text-gray-900">{item.name}</div>
                                <div className="text-xs text-gray-500">{item.email}</div>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-600">{item.department}</td>
                              <td className="px-4 py-3">
                                <Input
                                  type="number"
                                  value={item.points}
                                  onChange={(e) => handleBulkPointsChange(item.id, e.target.value)}
                                  className="h-8 border-gray-300"
                                />
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => handleRemoveFromBulk(item.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Bulk Description Input */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Distribution description (Optional)</label>
                      <Input
                        type="text"
                        placeholder="e.g. Corporate anniversary reward points"
                        value={bulkDesc}
                        onChange={(e) => setBulkDesc(e.target.value)}
                        className="border-gray-200 focus-visible:ring-red-500"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Allocation Cart / Payment Summary Card */}
          <div className="space-y-6">
            <Card className="border-red-100 shadow-md">
              <CardHeader className="bg-red-50/30 border-b border-red-50">
                <CardTitle className="text-lg font-bold text-gray-900">Distribution Summary</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Selected Members:</span>
                    <span className="font-bold text-gray-900">{bulkList.length}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Total Points to Distribute:</span>
                    <span className="font-bold text-gray-900">₹{totalBulkCost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-500">Available Wallet Balance:</span>
                    <span className="font-semibold text-gray-900">
                      ₹{balance ? parseFloat(balance.balance).toLocaleString() : '0'}
                    </span>
                  </div>
                </div>

                <Button
                  onClick={handleBulkSubmit}
                  disabled={bulkList.length === 0 || actionLoading}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold h-11 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'Allocating Points...' : `Proceed to Allocate (₹${totalBulkCost.toLocaleString()})`}
                </Button>

                <div className="space-y-3 bg-red-50/50 p-4 rounded-lg border border-red-50 text-xs text-gray-600">
                  <div className="flex gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                    <span>Allocated voucher points are immediately added to target employee wallets.</span>
                  </div>
                  <div className="flex gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span>Employees can instantly redeem gifts on the storefront with their new balances.</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeSubTab === 'history' && (
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">Transactions Ledger</CardTitle>
              <CardDescription>Audit logs of all voucher generation, deposits, and employee transfers.</CardDescription>
            </div>

            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search ledger..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  className="pl-9 h-9 text-xs border-gray-200 focus-visible:ring-red-500 w-full sm:w-48"
                />
              </div>

              <select
                value={txTypeFilter}
                onChange={(e) => setTxTypeFilter(e.target.value)}
                className="h-9 px-3 py-1 bg-white border border-gray-200 rounded-md text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="all">All Types</option>
                <option value="deposit">Deposits</option>
                <option value="allocate">Allocations</option>
                <option value="generate">Generations</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 text-center text-gray-500">
                <RefreshCw className="h-8 w-8 text-red-600 animate-spin mx-auto mb-3" />
                <span>Syncing transactions history...</span>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                <ArrowRightLeft className="h-16 w-16 text-gray-300 mx-auto mb-3" />
                <h3 className="font-semibold text-gray-700">No transactions recorded</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto mt-1">
                  We couldn't find any wallet transactions matching your search query.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Date</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Reference ID</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Type</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Amount</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Description</th>
                      <th className="px-6 py-3 text-left font-semibold text-gray-700 text-xs">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(tx.created_at).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-xs font-mono font-medium text-gray-700">
                          {tx.transaction_ref}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge 
                            variant="outline" 
                            className={`text-[10px] font-semibold border-none uppercase ${
                              tx.transaction_type.toLowerCase() === 'generate' || tx.transaction_type.toLowerCase() === 'deposit'
                                ? 'bg-green-50 text-green-700' 
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {tx.transaction_type}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 font-bold text-gray-900 whitespace-nowrap">
                          ₹{Number(tx.amount).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600 max-w-xs truncate">
                          {tx.description || 'Voucher allocation transaction'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge 
                            className={`text-[10px] border-none ${
                              tx.status.toUpperCase() === 'SUCCESS' || tx.status.toUpperCase() === 'COMPLETED'
                                ? 'bg-green-100 text-green-800' 
                                : tx.status.toUpperCase() === 'PENDING'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {tx.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
