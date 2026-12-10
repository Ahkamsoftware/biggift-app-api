// pages/client-admin/Orders.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchVendorOrders } from '@/lib/features/vendorOrdersSlice';
import { Download, Search, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

interface Order {
  id: string;
  orderId: string;
  employeeName: string;
  employeeId: string;
  items: number;
  amount: number;
  voucherAmount: number;
  status: 'Delivered' | 'Shipped' | 'Processing' | 'Pending';
  orderedDate: string;
  deliveryDate: string;
}

export default function Orders() {
  const dispatch = useDispatch<AppDispatch>();
  const { orders: rawOrders, loading } = useSelector((state: RootState) => state.vendorOrders);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All Status');

  useEffect(() => {
    dispatch(fetchVendorOrders());
  }, [dispatch]);

  // Map backend orders to UI local interface
  const orders: Order[] = useMemo(() => {
    if (!rawOrders) return [];
    return rawOrders.map((ord) => {
      let mappedStatus: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' = 'Pending';
      if (ord.status === 'DELIVERED' || ord.status === 'COMPLETED') {
        mappedStatus = 'Delivered';
      } else if (ord.status === 'SHIPPED') {
        mappedStatus = 'Shipped';
      } else if (ord.status === 'PROCESSING' || ord.status === 'IN_PRODUCTION' || ord.status === 'QUALITY_CHECK') {
        mappedStatus = 'Processing';
      }

      return {
        id: String(ord.id),
        orderId: ord.order_number,
        employeeName: ord.employee_name || 'N/A',
        employeeId: ord.employee_id_number || 'N/A',
        items: ord.items?.length || 0,
        amount: Number(ord.total_amount),
        voucherAmount: Number(ord.total_amount),
        status: mappedStatus,
        orderedDate: ord.created_at ? new Date(ord.created_at).toISOString().split('T')[0] : 'N/A',
        deliveryDate: ord.actual_delivery_date 
          ? new Date(ord.actual_delivery_date).toISOString().split('T')[0] 
          : (ord.expected_delivery_date ? new Date(ord.expected_delivery_date).toISOString().split('T')[0] : 'N/A'),
      };
    });
  }, [rawOrders]);

  // Calculate summary statistics
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(o => o.status === 'Pending').length;
  const processingOrders = orders.filter(o => o.status === 'Processing').length;
  const shippedOrders = orders.filter(o => o.status === 'Shipped').length;
  const deliveredOrders = orders.filter(o => o.status === 'Delivered').length;

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Search filter
      const matchesSearch =
        searchQuery === '' ||
        order.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.orderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.employeeId.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === 'All Status' || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  // Export to CSV
  const handleExport = () => {
    const csvContent = [
      ['Order ID', 'Employee', 'Employee ID', 'Items', 'Amount', 'Voucher', 'Status', 'Ordered', 'Delivery'],
      ...filteredOrders.map((order) => [
        order.orderId,
        order.employeeName,
        order.employeeId,
        order.items.toString(),
        `₹${order.amount}`,
        `₹${order.voucherAmount}`,
        order.status,
        order.orderedDate,
        order.deliveryDate,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Delivered':
        return 'bg-success-100 text-success-700 border-success-200';
      case 'Shipped':
        return 'bg-info-100 text-info-700 border-info-200';
      case 'Processing':
        return 'bg-warning-100 text-warning-700 border-warning-200';
      case 'Pending':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Orders Management</h1>
          <p className="text-sm sm:text-base text-gray-600">Track and manage employee orders</p>
        </div>
        <Button
          onClick={handleExport}
          className="bg-brand-600 hover:bg-brand-700 h-10 sm:h-11 px-4 sm:px-6 font-semibold w-full sm:w-auto"
        >
          <Download className="w-4 h-4 mr-2" />
          Export Orders
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
        <Card className="border-2 border-gray-300">
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">{totalOrders}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Total Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">{pendingOrders}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-warning-600 mb-1 sm:mb-2">{processingOrders}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Processing</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-info-600 mb-1 sm:mb-2">{shippedOrders}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Shipped</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-success-600 mb-1 sm:mb-2">{deliveredOrders}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Delivered</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="bg-brand-50 border border-brand-100 rounded-lg p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by name, order ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-gray-200 h-11"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {['All Status', 'Pending', 'Processing', 'Shipped', 'Delivered'].map((status) => (
              <Button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={
                  statusFilter === status
                    ? 'bg-brand-600 hover:bg-brand-700 text-white h-9 sm:h-11 px-3 sm:px-4 text-xs sm:text-sm'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-9 sm:h-11 px-3 sm:px-4 text-xs sm:text-sm'
                }
              >
                {status}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Order History Table - Desktop */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hidden md:block">
        <div className="p-4 sm:p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 sm:mb-6">Order History</h2>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Order Details</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Dates</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      mood={searchQuery || statusFilter !== 'All Status' ? 'thinking' : 'idle'}
                      title={searchQuery || statusFilter !== 'All Status' ? 'No orders match your filters' : 'No orders yet'}
                      description={searchQuery || statusFilter !== 'All Status'
                        ? 'Try a different search or status.'
                        : "Your team's gift orders will appear here once employees start redeeming."}
                    />
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="font-semibold text-gray-900">{order.orderId}</div>
                      <div className="text-sm text-gray-600">{order.items} items</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-gray-900">{order.employeeName}</div>
                      <div className="text-sm text-gray-600">{order.employeeId}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-gray-900">₹{order.amount}</div>
                      <div className="text-sm text-gray-600">Voucher: ₹{order.voucherAmount}</div>
                    </td>
                    <td className="px-4 py-4">
                      <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-700">Ordered: {order.orderedDate}</div>
                      <div className="text-sm text-gray-700">Delivery: {order.deliveryDate}</div>
                    </td>
                    <td className="px-4 py-4">
                      <button aria-label="More actions" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <MoreVertical className="w-5 h-5 text-gray-600" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      {/* Order Cards - Mobile */}
      <div className="md:hidden space-y-3">
        <h2 className="text-lg font-bold text-gray-900">Order History</h2>
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200">
            <EmptyState
              size="sm"
              mood={searchQuery || statusFilter !== 'All Status' ? 'thinking' : 'idle'}
              title={searchQuery || statusFilter !== 'All Status' ? 'No orders match your filters' : 'No orders yet'}
              description={searchQuery || statusFilter !== 'All Status'
                ? 'Try a different search or status.'
                : "Your team's gift orders will appear here once employees start redeeming."}
            />
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-semibold text-gray-900">{order.orderId}</div>
                  <div className="text-sm text-gray-600">{order.items} items</div>
                </div>
                <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm mb-2">
                <div>
                  <p className="text-gray-500">Employee</p>
                  <p className="font-semibold text-gray-900">{order.employeeName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Amount</p>
                  <p className="font-semibold text-gray-900">₹{order.amount}</p>
                </div>
                <div>
                  <p className="text-gray-500">Ordered</p>
                  <p className="text-gray-900">{order.orderedDate}</p>
                </div>
                <div>
                  <p className="text-gray-500">Delivery</p>
                  <p className="text-gray-900">{order.deliveryDate}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
