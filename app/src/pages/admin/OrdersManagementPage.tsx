// pages/admin/OrdersManagementPage.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Search, Download, MoreVertical, Phone, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import TabGroup from '@/components/admin/TabGroup';
import { ExtendDeliveryDateModal } from '@/components/admin/ExtendDeliveryDateModal';
import { UpdateDeliveryStatusModal } from '@/components/admin/UpdateDeliveryStatusModal';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchAdminOrders,
  cancelAdminOrder,
  markOrderShipped,
  markOrderDelivered,
  clearOrdersError,
  clearOrdersSuccess,
} from '@/lib/features/ordersAdminSlice';
import { OrderRead, OrderStatus } from '@/api/ordersAdminApi';

type UserType = 'normal' | 'brandstore';

function statusLabel(status: OrderStatus): string {
  const map: Partial<Record<OrderStatus, string>> = {
    PENDING_PAYMENT: 'Pending',
    PAYMENT_CONFIRMED: 'Confirmed',
    PROCESSING: 'Processing',
    IN_PRODUCTION: 'In Production',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    REFUNDED: 'Refunded',
  };
  return map[status] ?? status;
}

function statusColor(status: OrderStatus): string {
  if (['DELIVERED', 'COMPLETED'].includes(status))
    return 'bg-success-light text-success-dark border-0';
  if (['SHIPPED', 'IN_PRODUCTION'].includes(status))
    return 'bg-info-light text-info border-0';
  if (['PROCESSING', 'PAYMENT_CONFIRMED'].includes(status))
    return 'bg-warning-light text-warning-dark border-0';
  if (['CANCELLED', 'REFUNDED', 'PAYMENT_FAILED'].includes(status))
    return 'bg-brand-100 text-brand-700 border-0';
  return 'bg-gray-100 text-gray-500 border-0';
}

const STATUS_FILTER_OPTIONS = [
  { label: 'All Status', value: 'all' },
  { label: 'Pending Payment', value: 'PENDING_PAYMENT' },
  { label: 'Processing', value: 'PROCESSING' },
  { label: 'Shipped', value: 'SHIPPED' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const OrdersManagementPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { orders, pagination, loading, actionLoading, error, successMessage } = useSelector(
    (state: RootState) => state.ordersAdmin,
  );

  const [activeUserType, setActiveUserType] = React.useState<UserType>('brandstore');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [brandFilter, setBrandFilter] = React.useState('all');
  const [page, setPage] = React.useState(1);

  const [selectedOrder, setSelectedOrder] = React.useState<OrderRead | null>(null);
  const [isUpdateStatusModalOpen, setIsUpdateStatusModalOpen] = React.useState(false);
  const [isExtendDateModalOpen, setIsExtendDateModalOpen] = React.useState(false);

  useEffect(() => {
    dispatch(
      fetchAdminOrders({
        status_filter: statusFilter !== 'all' ? (statusFilter as OrderStatus) : undefined,
        page,
        page_size: 20,
      }),
    );
  }, [dispatch, statusFilter, page]);

  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => dispatch(clearOrdersSuccess()), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage, dispatch]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => dispatch(clearOrdersError()), 5000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return orders;
    const q = searchQuery.toLowerCase();
    return orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        String(o.user_id).includes(q),
    );
  }, [orders, searchQuery]);

  const stats = useMemo(() => ({
    total: pagination?.total ?? orders.length,
    pending: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
    processing: orders.filter((o) =>
      ['PROCESSING', 'IN_PRODUCTION'].includes(o.status),
    ).length,
    shipped: orders.filter((o) => o.status === 'SHIPPED').length,
    delivered: orders.filter((o) =>
      ['DELIVERED', 'COMPLETED'].includes(o.status),
    ).length,
  }), [orders, pagination]);

  const userTypeTabs = [
    { id: 'normal', label: 'Normal User' },
    { id: 'brandstore', label: 'Brand Store' },
  ];

  const handleUpdateStatus = (order: OrderRead) => {
    setSelectedOrder(order);
    setIsUpdateStatusModalOpen(true);
  };

  const handleExtendDate = (order: OrderRead) => {
    setSelectedOrder(order);
    setIsExtendDateModalOpen(true);
  };

  const handleStatusSubmit = (orderId: string, newStatus: string, _response: string) => {
    const id = parseInt(orderId, 10);
    if (newStatus === 'SHIPPED') {
      dispatch(markOrderShipped({ orderId: id, courierName: 'TBD', trackingNumber: 'TBD' }));
    } else if (newStatus === 'DELIVERED') {
      dispatch(markOrderDelivered({ orderId: id }));
    }
    setIsUpdateStatusModalOpen(false);
  };

  const handleDateSubmit = (_orderId: string, _newDate: string, _response: string) => {
    dispatch(fetchAdminOrders({ page, page_size: 20 }));
    setIsExtendDateModalOpen(false);
  };

  const handleCancelOrder = (orderId: number) => {
    dispatch(cancelAdminOrder({ orderId, reason: 'Admin cancelled' }));
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Toasts */}
        {successMessage && (
          <div className="flex items-center justify-between bg-success-50 border border-success-200 text-success-800 px-4 py-3 rounded-lg text-sm font-medium">
            <span>✅ {successMessage}</span>
            <button onClick={() => dispatch(clearOrdersSuccess())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-between bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm font-medium">
            <span>❌ {error}</span>
            <button onClick={() => dispatch(clearOrdersError())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
            <p className="text-sm text-gray-500 mt-1">
              Track and manage orders from all users and brand stores
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => dispatch(fetchAdminOrders({ page, page_size: 20 }))}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button className="bg-brand-600 hover:bg-brand-700 text-white gap-2">
              <Download className="w-4 h-4" />
              Export Orders
            </Button>
          </div>
        </div>

        {/* User Type Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabGroup
            tabs={userTypeTabs}
            activeTab={activeUserType}
            onTabChange={(tab) => setActiveUserType(tab as UserType)}
          />
          {activeUserType === 'brandstore' && (
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="w-full sm:w-[200px] bg-white border-gray-300">
                <SelectValue placeholder="All Brandstore" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Brandstore</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Orders', value: stats.total, color: 'text-gray-900' },
            { label: 'Pending', value: stats.pending, color: 'text-gray-900' },
            { label: 'Processing', value: stats.processing, color: 'text-warning-600' },
            { label: 'Shipped', value: stats.shipped, color: 'text-info-600' },
            { label: 'Delivered', value: stats.delivered, color: 'text-success-600' },
          ].map((s) => (
            <Card key={s.label} className="shadow-sm border border-gray-200">
              <CardContent className="p-6">
                <p className="text-sm text-gray-600 font-medium mb-2">{s.label}</p>
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="flex gap-4 bg-brand-50 p-4 rounded-lg items-center flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search by order number or user ID..."
              className="pl-9 bg-white border-gray-200"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              variant={statusFilter === opt.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setStatusFilter(opt.value); setPage(1); }}
              className={
                statusFilter === opt.value
                  ? 'bg-brand-600 hover:bg-brand-700 text-white'
                  : 'bg-white hover:bg-gray-50 border-gray-300'
              }
            >
              {opt.label}
            </Button>
          ))}
        </div>

        {/* Orders Table */}
        <Card>
          <CardContent className="p-0">
            <div className="bg-white border-b flex items-center justify-between px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Order History{' '}
                {pagination && (
                  <span className="text-sm font-normal text-gray-500">({pagination.total} total)</span>
                )}
              </h2>
              {loading && <RefreshCw className="w-4 h-4 animate-spin text-gray-400" />}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    {['Order Details', activeUserType === 'normal' ? 'User' : 'Client', 'Amount', 'Status', 'Date', 'Actions'].map((h) => (
                      <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-gray-700">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {loading && orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <RefreshCw className="w-6 h-6 animate-spin text-gray-300 mx-auto mb-2" />
                        <p className="text-gray-400 text-sm">Loading orders…</p>
                      </td>
                    </tr>
                  ) : filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-900">{order.order_number}</p>
                          <p className="text-sm text-gray-500">ID: {order.id}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-gray-500" />
                            <p className="text-sm text-gray-700">User #{order.user_id}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-gray-900">
                            ₹{Number(order.total_amount || 0).toLocaleString()}
                          </p>
                          <p className="text-sm text-gray-500">{order.payment_method}</p>
                        </td>
                        <td className="px-6 py-4">
                          <Badge className={`${statusColor(order.status)} font-normal px-3 py-1`}>
                            {statusLabel(order.status)}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <p className="text-gray-900">
                              Ordered: {new Date(order.created_at).toLocaleDateString()}
                            </p>
                            <p className="text-gray-500">
                              Updated: {new Date(order.updated_at).toLocaleDateString()}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button aria-label="More actions"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                disabled={actionLoading}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleUpdateStatus(order)}>
                                Update Status
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleExtendDate(order)}>
                                Extend Delivery Date
                              </DropdownMenuItem>
                              {!['CANCELLED', 'DELIVERED', 'COMPLETED', 'REFUNDED'].includes(
                                order.status,
                              ) && (
                                <DropdownMenuItem
                                  className="text-brand-600 focus:text-brand-600"
                                  onClick={() => handleCancelOrder(order.id)}
                                >
                                  Cancel Order
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6}>
                        {orders.length === 0 ? (
                          <EmptyState
                            title="No orders yet"
                            description="Customer orders will appear here as soon as they're placed."
                          />
                        ) : (
                          <EmptyState
                            mood="thinking"
                            title="No orders match your filters"
                            description="Try a different search or status."
                          />
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.total_pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
                <p className="text-sm text-gray-500">
                  Page {pagination.page} of {pagination.total_pages} ({pagination.total} orders)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1 || loading}
                  >
                    ← Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={pagination.page >= pagination.total_pages || loading}
                  >
                    Next →
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {selectedOrder && (
        <>
          <UpdateDeliveryStatusModal
            open={isUpdateStatusModalOpen}
            onClose={() => setIsUpdateStatusModalOpen(false)}
            order={selectedOrder as any}
            onSubmit={handleStatusSubmit}
          />
          <ExtendDeliveryDateModal
            open={isExtendDateModalOpen}
            onClose={() => setIsExtendDateModalOpen(false)}
            order={selectedOrder as any}
            onSubmit={handleDateSubmit}
          />
        </>
      )}
    </AdminLayout>
  );
};

export default OrdersManagementPage;
