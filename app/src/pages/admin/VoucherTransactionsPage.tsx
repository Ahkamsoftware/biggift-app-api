// pages/admin/VoucherTransactionsPage.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import TabGroup from '@/components/admin/TabGroup';
import SearchFilterBar from '@/components/admin/SearchFilterBar';
import { MetricCard } from '@/components/admin/MetricCard';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchWalletTransactions,
  fetchTrackerMetrics,
  clearWalletError,
  clearWalletSuccess,
} from '@/lib/features/walletAdminSlice';
import { WalletTransaction } from '@/api/walletAdminApi';
import { DollarSign, Download, Users, Eye, Gift, ShoppingCart, RefreshCw } from 'lucide-react';

interface ClientSummary {
  clientId: string;
  name: string;
  employeeCount: number;
  totalIssued: number;
  totalRedeemed: number;
  remaining: number;
  lastActivity: string;
  status: 'Active' | 'Inactive';
}

const VoucherTransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { transactions, metrics, loading, error, successMessage } = useSelector(
    (state: RootState) => state.walletAdmin,
  );

  const [activeView, setActiveView] = React.useState<'transactions' | 'summary'>('transactions');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [timeFilter, setTimeFilter] = React.useState('all');
  const [brandStoreFilter, setBrandStoreFilter] = React.useState('all');

  useEffect(() => {
    dispatch(fetchWalletTransactions());
    dispatch(fetchTrackerMetrics());
  }, [dispatch]);

  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => dispatch(clearWalletSuccess()), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage, dispatch]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => dispatch(clearWalletError()), 5000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  // Client summaries are derived from metrics (no separate endpoint for list)
  const allClientSummaries: ClientSummary[] = [];

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t: WalletTransaction) => {
      const matchesSearch =
        t.transaction_ref?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(t.employee_id ?? '').includes(searchQuery) ||
        (t.description ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (t.status ?? '').toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [transactions, searchQuery, statusFilter]);

  const totalVouchers = useMemo(
    () => transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions],
  );

  const metricCards = [
    {
      title: 'Total Voucher Value',
      value: `₹${totalVouchers.toLocaleString()}`,
      change: '',
      isPositive: true,
      icon: DollarSign,
      color: 'bg-info-light',
      iconColor: 'text-info',
    },
    {
      title: 'Total Issued',
      value: metrics ? String(metrics.total_issued ?? transactions.length) : String(transactions.length),
      change: '',
      isPositive: true,
      icon: Gift,
      color: 'bg-success-light',
      iconColor: 'text-success',
    },
    {
      title: 'Total Redeemed',
      value: metrics ? String(metrics.total_redeemed ?? 0) : '0',
      change: '',
      isPositive: false,
      icon: ShoppingCart,
      color: 'bg-purple-100',
      iconColor: 'text-purple-600',
    },
    {
      title: 'Active Employees',
      value: metrics ? String(metrics.active_employees ?? 0) : '0',
      change: '',
      isPositive: true,
      icon: Users,
      color: 'bg-orange-100',
      iconColor: 'text-orange-600',
    },
  ];

  function txStatusColor(status: string) {
    const s = (status ?? '').toLowerCase();
    if (s === 'completed' || s === 'success') return 'bg-success-100 text-success-700 hover:bg-success-100 border-0';
    if (s === 'pending') return 'bg-warning-100 text-warning-700 hover:bg-warning-100 border-0';
    return 'bg-brand-100 text-brand-700 hover:bg-brand-100 border-0';
  }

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
        <div className="flex flex-wrap justify-between items-start gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Voucher &amp; Transaction Management</h1>
            <p className="text-sm text-gray-500 mt-1">Track voucher issuance, redemptions, and balances across all clients</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="flex items-center gap-2" onClick={() => { dispatch(fetchWalletTransactions()); dispatch(fetchTrackerMetrics()); }} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export Report
            </Button>
            <Button className="bg-brand-600 hover:bg-brand-700 text-white" onClick={() => navigate('/admin/issue-voucher')}>
              + Issue Vouchers
            </Button>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {metricCards.map((metric, index) => (
            <MetricCard
              key={index}
              title={metric.title}
              value={metric.value}
              change={metric.change}
              isPositive={metric.isPositive}
              icon={metric.icon}
              color={metric.color}
              iconColor={metric.iconColor}
            />
          ))}
        </div>

        {/* Tabs */}
        <TabGroup
          tabs={[
            { id: 'transactions', label: 'Transaction History' },
            { id: 'summary', label: 'Client Summary' },
          ]}
          activeTab={activeView}
          onTabChange={(tab) => setActiveView(tab as 'transactions' | 'summary')}
        />

        {/* Search and Filters */}
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder={activeView === 'transactions' ? 'Search by ref, employee ID...' : 'Search clients...'}
          filters={
            activeView === 'transactions'
              ? [
                  {
                    value: brandStoreFilter,
                    onChange: setBrandStoreFilter,
                    placeholder: 'All BrandStore',
                    options: [
                      { value: 'all', label: 'All BrandStore' },
                    ],
                  },
                  {
                    value: statusFilter,
                    onChange: setStatusFilter,
                    placeholder: 'All Status',
                    options: [
                      { value: 'all', label: 'All Status' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'pending', label: 'Pending' },
                      { value: 'failed', label: 'Failed' },
                    ],
                  },
                  {
                    value: timeFilter,
                    onChange: setTimeFilter,
                    placeholder: 'All Time',
                    options: [
                      { value: 'all', label: 'All Time' },
                      { value: 'today', label: 'Today' },
                      { value: 'week', label: 'This Week' },
                      { value: 'month', label: 'This Month' },
                    ],
                  },
                ]
              : [
                  {
                    value: statusFilter,
                    onChange: setStatusFilter,
                    placeholder: 'All Status',
                    options: [
                      { value: 'all', label: 'All Status' },
                      { value: 'active', label: 'Active' },
                      { value: 'inactive', label: 'Inactive' },
                    ],
                  },
                ]
          }
        />

        {activeView === 'transactions' ? (
          <div className="bg-white rounded-lg border">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Transactions ({filteredTransactions.length})</h3>
              {loading && <RefreshCw className="w-4 h-4 animate-spin text-gray-400" />}
            </div>

            {loading && transactions.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <RefreshCw className="w-6 h-6 animate-spin text-gray-300 mx-auto mb-2" />
                <p className="text-sm">Loading transactions…</p>
              </div>
            ) : filteredTransactions.length > 0 ? (
              <>
                <div className="grid grid-cols-7 gap-4 p-4 border-b bg-gray-50 text-sm font-semibold text-gray-700">
                  <div>Transaction ID</div>
                  <div>Ref</div>
                  <div>Employee</div>
                  <div>Amount</div>
                  <div>Status</div>
                  <div>Date</div>
                  <div>Actions</div>
                </div>
                <div className="divide-y">
                  {filteredTransactions.map((transaction: WalletTransaction) => (
                    <div key={transaction.id} className="grid grid-cols-7 gap-4 p-4 items-center hover:bg-gray-50">
                      <div>
                        <div className="font-semibold text-gray-900">#{transaction.id}</div>
                        <div className="text-xs text-gray-500">{transaction.transaction_type}</div>
                      </div>
                      <div className="text-xs text-gray-600 font-mono">{transaction.transaction_ref}</div>
                      <div className="text-gray-700">#{transaction.employee_id ?? '—'}</div>
                      <div className="font-semibold text-gray-900">₹{Number(transaction.amount || 0).toLocaleString()}</div>
                      <div>
                        <Badge className={txStatusColor(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </div>
                      <div className="text-gray-600 text-sm">{new Date(transaction.created_at).toLocaleDateString()}</div>
                      <div>
                        <button aria-label="View" className="p-1.5 hover:bg-gray-100 rounded">
                          <Eye className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                mood="thinking"
                title="No transactions found"
                description="Try adjusting the search or filters. New voucher activity shows up here as it happens."
              />
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {allClientSummaries.length > 0 ? (
              allClientSummaries.map((client) => (
                <Card key={client.clientId} className="p-6 border-gray-200">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{client.name}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">Client ID: {client.clientId}</p>
                    </div>
                    <Badge variant="outline" className="font-normal">
                      {client.employeeCount} employees
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <div className="p-4 bg-info-light rounded-lg">
                      <p className="text-sm text-gray-700 text-center font-medium">Total Issued</p>
                      <p className="text-xl font-bold text-info text-center mt-1">₹{client.totalIssued.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-success-light rounded-lg">
                      <p className="text-sm text-gray-700 text-center font-medium">Total Redeemed</p>
                      <p className="text-xl font-bold text-success text-center mt-1">₹{client.totalRedeemed.toLocaleString()}</p>
                    </div>
                    <div className="p-4 bg-orange-100 rounded-lg">
                      <p className="text-sm text-gray-700 text-center font-medium">Remaining</p>
                      <p className="text-xl font-bold text-orange-600 text-center mt-1">₹{client.remaining.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t">
                    <p className="text-sm text-gray-600">Last Activity: {client.lastActivity}</p>
                    <Button variant="outline" size="sm" className="gap-2">
                      <Eye className="w-4 h-4" />
                      View Employees
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="p-12 text-center text-gray-500 border-gray-200">
                <p className="text-lg font-medium">Client summary data not available yet</p>
                <p className="text-sm mt-1">Client summary will appear as vouchers are issued</p>
              </Card>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default VoucherTransactionsPage;
