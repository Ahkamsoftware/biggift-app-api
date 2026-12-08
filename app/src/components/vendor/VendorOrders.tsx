// components/vendor/VendorOrders.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { 
  fetchVendorOrders, 
  fetchVendorOrderDetail, 
  clearSelectedOrder 
} from '@/lib/features/vendorOrdersSlice';
import { 
  Download, 
  Search, 
  Eye, 
  RefreshCw, 
  AlertCircle, 
  MapPin, 
  Phone, 
  CreditCard, 
  Truck, 
  User, 
  Calendar,
  X,
  Package2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface OrderUI {
  id: number;
  orderNumber: string;
  employeeName: string;
  employeeIdNumber: string;
  employeeDepartment: string;
  itemsCount: number;
  totalAmount: number;
  formattedTotal: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  orderedDate: string;
  deliveryDate: string;
}

export default function VendorOrders() {
  const dispatch = useDispatch<AppDispatch>();
  
  // Redux state
  const { 
    orders: rawOrders, 
    loading, 
    error: reduxError,
    selectedOrder
  } = useSelector((state: RootState) => state.vendorOrders);

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All Status');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Fetch orders on mount
  useEffect(() => {
    loadOrders();
  }, [dispatch]);

  const loadOrders = () => {
    dispatch(fetchVendorOrders({ page_size: 100 }));
  };

  // Map backend orders list to UI local interface
  const orders: OrderUI[] = useMemo(() => {
    if (!rawOrders) return [];
    return rawOrders.map((ord) => {
      let mappedStatus = 'Pending';
      if (ord.status === 'DELIVERED' || ord.status === 'COMPLETED') {
        mappedStatus = 'Delivered';
      } else if (ord.status === 'SHIPPED') {
        mappedStatus = 'Shipped';
      } else if (
        ord.status === 'PROCESSING' || 
        ord.status === 'IN_PRODUCTION' || 
        ord.status === 'QUALITY_CHECK'
      ) {
        mappedStatus = 'Processing';
      }

      return {
        id: ord.id,
        orderNumber: ord.order_number,
        employeeName: ord.employee_name || 'N/A',
        employeeIdNumber: ord.employee_id_number || 'N/A',
        employeeDepartment: ord.employee_department || 'N/A',
        itemsCount: ord.item_count || 0,
        totalAmount: Number(ord.total_amount || 0),
        formattedTotal: ord.formatted_total || `₹${Number(ord.total_amount || 0).toFixed(2)}`,
        status: mappedStatus,
        paymentStatus: ord.payment_status || 'PENDING',
        paymentMethod: ord.payment_method || 'VOUCHER',
        orderedDate: ord.created_at ? new Date(ord.created_at).toISOString().split('T')[0] : 'N/A',
        deliveryDate: ord.actual_delivery_date 
          ? new Date(ord.actual_delivery_date).toISOString().split('T')[0] 
          : (ord.expected_delivery_date ? new Date(ord.expected_delivery_date).toISOString().split('T')[0] : 'N/A'),
      };
    });
  }, [rawOrders]);

  // Calculate summary statistics based on loaded orders
  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter(o => o.status === 'Pending').length;
    const processing = orders.filter(o => o.status === 'Processing').length;
    const shipped = orders.filter(o => o.status === 'Shipped').length;
    const delivered = orders.filter(o => o.status === 'Delivered').length;
    return { total, pending, processing, shipped, delivered };
  }, [orders]);

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        searchQuery === '' ||
        order.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.employeeIdNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.employeeDepartment.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'All Status' || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  // Export to CSV
  const handleExport = () => {
    if (filteredOrders.length === 0) return;
    const csvContent = [
      ['Order ID', 'Employee', 'Employee ID', 'Items', 'Amount', 'Voucher', 'Status', 'Ordered', 'Delivery'],
      ...filteredOrders.map((order) => [
        order.orderNumber,
        order.employeeName,
        order.employeeIdNumber,
        order.itemsCount.toString(),
        `₹${order.totalAmount}`,
        `₹${order.totalAmount}`,
        order.status,
        order.orderedDate,
        order.deliveryDate,
      ]),
    ]
      .map((row) => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Get status badge configuration
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Delivered':
        return 'bg-success-100 text-success-700 border-success-200';
      case 'Shipped':
        return 'bg-info-100 text-info-700 border-info-200';
      case 'Processing':
        return 'bg-warning-100 text-warning-700 border-warning-200';
      case 'Pending':
      default:
        return 'bg-gray-100 text-gray-700 border-gray-205';
    }
  };

  // Open Details Modal and fetch latest order detail
  const handleOpenDetails = async (orderId: number) => {
    setIsDetailsOpen(true);
    setDetailLoading(true);
    try {
      await dispatch(fetchVendorOrderDetail(orderId));
    } catch (err) {
      console.error('Failed to load order details', err);
    } finally {
      setDetailLoading(false);
    }
  };

  // Close Details Modal
  const handleCloseDetails = () => {
    setIsDetailsOpen(false);
    dispatch(clearSelectedOrder());
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header and Export Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">Orders Management</h1>
          <p className="text-sm sm:text-base text-gray-600">Track and manage employee orders</p>
        </div>
        <Button
          onClick={handleExport}
          disabled={filteredOrders.length === 0}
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
            <h3 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">{stats.total}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Total Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-1 sm:mb-2">{stats.pending}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-warning-600 mb-1 sm:mb-2">{stats.processing}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Processing</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-info-600 mb-1 sm:mb-2">{stats.shipped}</h3>
            <p className="text-xs sm:text-sm text-gray-600">Shipped</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-6 text-center">
            <h3 className="text-2xl sm:text-4xl font-bold text-success-600 mb-1 sm:mb-2">{stats.delivered}</h3>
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
                    ? 'bg-brand-600 hover:bg-brand-700 text-white h-9 sm:h-11 px-3 sm:px-4 text-xs sm:text-sm font-semibold'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 h-9 sm:h-11 px-3 sm:px-4 text-xs sm:text-sm font-semibold'
                }
              >
                {status}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loading && orders.length === 0 ? (
        <Card className="border border-gray-150">
          <CardContent className="flex flex-col items-center justify-center py-20 space-y-3">
            <RefreshCw className="w-9 h-9 animate-spin text-brand-600" />
            <p className="text-sm font-medium text-gray-500">Retrieving order lists...</p>
          </CardContent>
        </Card>
      ) : reduxError ? (
        <Card className="border-rose-100 bg-rose-50/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
            <AlertCircle className="w-11 h-11 text-rose-500" />
            <div>
              <h3 className="font-semibold text-rose-950 text-lg">Failed to retrieve orders</h3>
              <p className="text-sm text-rose-600 mt-1 max-w-md">{reduxError}</p>
            </div>
            <Button 
              onClick={loadOrders}
              className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 h-11"
            >
              <RefreshCw className="w-4 h-4 mr-2" /> Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card className="border-dashed border-2 py-20 text-center bg-gray-50/20">
          <CardContent className="space-y-4">
            <Package2 className="w-14 h-14 mx-auto text-gray-300" />
            <div>
              <h3 className="font-medium text-gray-700 text-lg">No orders found</h3>
              <p className="text-sm text-gray-400 max-w-sm mx-auto mt-1">There are no orders that match your current filter choices.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Table display for desktop */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hidden md:block">
            <div className="p-4 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 sm:mb-6">Order History</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-sm">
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
                    {filteredOrders.map((order) => {
                      const colorClass = getStatusColor(order.status);
                      return (
                        <tr 
                          key={order.id} 
                          onClick={() => handleOpenDetails(order.id)}
                          className="hover:bg-gray-50 transition-colors cursor-pointer group"
                        >
                          <td className="px-4 py-4">
                            <div className="font-semibold text-gray-900 group-hover:text-brand-700 transition-colors">{order.orderNumber}</div>
                            <div className="text-sm text-gray-600 mt-0.5">{order.itemsCount} items</div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-semibold text-gray-900">{order.employeeName}</div>
                            <div className="text-sm text-gray-600 mt-0.5">{order.employeeDepartment} • ID: {order.employeeIdNumber}</div>
                          </td>
                          <td className="px-4 py-4 font-semibold text-gray-900">
                            <div>₹{order.totalAmount}</div>
                            <div className="text-xs text-gray-500 font-normal mt-0.5">Voucher: {order.formattedTotal}</div>
                          </td>
                          <td className="px-4 py-4">
                            <Badge className={colorClass}>{order.status}</Badge>
                          </td>
                          <td className="px-4 py-4 text-xs font-semibold text-gray-600">
                            <div>Ordered: {order.orderedDate}</div>
                            <div className="mt-1 text-gray-400">Delivery: {order.deliveryDate}</div>
                          </td>
                          <td className="px-4 py-4">
                            <Button 
                              variant="ghost" 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDetails(order.id);
                              }}
                              className="h-9 w-9 p-0 hover:bg-gray-100 rounded-lg shrink-0"
                            >
                              <Eye className="w-4 h-4 text-gray-500" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Cards display for mobile */}
          <div className="md:hidden space-y-3">
            <h2 className="text-lg font-bold text-gray-900">Order History</h2>
            {filteredOrders.map((order) => {
              const colorClass = getStatusColor(order.status);
              return (
                <div 
                  key={order.id} 
                  onClick={() => handleOpenDetails(order.id)}
                  className="bg-white rounded-lg border border-gray-200 p-4 cursor-pointer hover:shadow-sm"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-semibold text-gray-900">{order.orderNumber}</div>
                      <div className="text-sm text-gray-600">{order.itemsCount} items</div>
                    </div>
                    <Badge className={colorClass}>{order.status}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm mb-2 border-t pt-3">
                    <div>
                      <p className="text-gray-500">Employee</p>
                      <p className="font-semibold text-gray-900">{order.employeeName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Amount</p>
                      <p className="font-semibold text-gray-900">{order.formattedTotal}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Order Details View Modal */}
      <Dialog open={isDetailsOpen} onOpenChange={(open) => !open && handleCloseDetails()}>
        <DialogContent layout="sections" className="max-w-3xl">
          <DialogHeader className="border-b pb-4 shrink-0 pr-12 px-6 pt-6">
            <DialogTitle className="text-2xl font-bold text-gray-900 tracking-tight">Order Profile Details</DialogTitle>
            <DialogDescription>
              Review ordered items, shipping coordinates, and tracking numbers for fulfillment.
            </DialogDescription>
          </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

          {detailLoading ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin text-brand-600" />
              <p className="text-sm font-semibold text-gray-500">Retrieving full order package...</p>
            </div>
          ) : selectedOrder ? (
            <div className="space-y-6 mt-2 text-sm">
              
              {/* Order Base Info Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50 p-4 rounded-xl border">
                <div>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Order Reference</span>
                  <span className="text-lg font-bold text-gray-900 block mt-0.5">{selectedOrder.order_number}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-col items-start sm:items-end">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Fulfillment Status</span>
                    <Badge className="mt-0.5 bg-brand-50 text-brand-700 border-brand-100">
                      {selectedOrder.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <div className="flex flex-col items-start sm:items-end">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Delivery Status</span>
                    <Badge className="mt-0.5 bg-info-50 text-info-700 border-info-200">
                      {selectedOrder.delivery_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Grid: Employee details & Shipping info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Employee / Recipient Profile Card */}
                <div className="border border-gray-150 rounded-xl p-4.5 space-y-3 bg-white shadow-sm">
                  <div className="flex items-center gap-2 border-b pb-2">
                    <User className="w-4 h-4 text-brand-600" />
                    <h4 className="font-bold text-gray-900 text-sm">Employee Account</h4>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-400 font-semibold block">Full Name</span>
                      <span className="font-bold text-gray-800">{selectedOrder.employee_name || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-xs text-gray-400 font-semibold block">Employee ID</span>
                        <span className="font-bold text-gray-800">{selectedOrder.employee_id_number || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-400 font-semibold block">Department</span>
                        <span className="font-bold text-gray-800">{selectedOrder.employee_department || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Shipping Coordinates Card */}
                <div className="border border-gray-150 rounded-xl p-4.5 space-y-3 bg-white shadow-sm">
                  <div className="flex items-center gap-2 border-b pb-2">
                    <MapPin className="w-4 h-4 text-brand-600" />
                    <h4 className="font-bold text-gray-900 text-sm">Shipping Coordinates</h4>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-400 font-semibold block">Address</span>
                      <p className="font-semibold text-gray-800 mt-0.5 leading-relaxed">
                        {selectedOrder.shipping_address_line1}
                        {selectedOrder.shipping_address_line2 && `, ${selectedOrder.shipping_address_line2}`}
                        <br />
                        {selectedOrder.shipping_city}, {selectedOrder.shipping_state} - {selectedOrder.shipping_pincode}
                        <br />
                        {selectedOrder.shipping_country}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium pt-1">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      <span>{selectedOrder.shipping_phone}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Order Items Table */}
              <div className="border border-gray-150 rounded-xl overflow-hidden shadow-sm bg-white">
                <div className="p-4 bg-gray-50 border-b flex items-center gap-1.5">
                  <Package2 className="w-4 h-4 text-brand-600" />
                  <h4 className="font-bold text-gray-900 text-sm">Package Contents</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-gray-400 text-xs font-semibold uppercase tracking-wider bg-gray-50/40">
                        <th className="px-4 py-2.5 text-left">Item Name</th>
                        <th className="px-4 py-2.5 text-center">Quantity</th>
                        <th className="px-4 py-2.5 text-right">Unit Price</th>
                        <th className="px-4 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150">
                      {selectedOrder.items && selectedOrder.items.length > 0 ? (
                        selectedOrder.items.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50/50">
                            <td className="px-4 py-3 flex items-center gap-3">
                              <div className="w-10 h-10 rounded overflow-hidden border shrink-0 bg-gray-50">
                                <img 
                                  src={item.product_thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=60&fit=crop'} 
                                  alt={item.product_name} 
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <span className="font-semibold text-gray-850">{item.product_name}</span>
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-gray-800">{item.quantity}</td>
                            <td className="px-4 py-3 text-right font-medium text-gray-600">₹{parseFloat(item.unit_price).toFixed(2)}</td>
                            <td className="px-4 py-3 text-right font-bold text-gray-900">₹{parseFloat(item.total_price).toFixed(2)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-gray-400">No items registered in this package.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Grid: Courier tracking & Payment Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Dispatch / Tracking details */}
                <div className="border border-gray-150 rounded-xl p-4.5 space-y-3 bg-white shadow-sm">
                  <div className="flex items-center gap-2 border-b pb-2">
                    <Truck className="w-4 h-4 text-brand-600" />
                    <h4 className="font-bold text-gray-900 text-sm">Fulfillment & Courier</h4>
                  </div>
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-xs text-gray-400 font-semibold block">Courier Provider</span>
                        <span className="font-bold text-gray-800 mt-0.5 block">{selectedOrder.courier_name || 'Not dispatched'}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-400 font-semibold block">Tracking Number</span>
                        <span className="font-bold text-gray-800 mt-0.5 block">{selectedOrder.tracking_number || 'N/A'}</span>
                      </div>
                    </div>
                    {selectedOrder.tracking_url && (
                      <div className="pt-1">
                        <a 
                          href={selectedOrder.tracking_url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="inline-flex items-center text-xs font-bold text-brand-600 hover:text-brand-600 underline"
                        >
                          Track shipment online →
                        </a>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2.5">
                      <div>
                        <span className="text-gray-400 block">Est. Dispatch Date</span>
                        <span className="font-semibold text-gray-700 mt-0.5 block">
                          {selectedOrder.expected_delivery_date 
                            ? new Date(selectedOrder.expected_delivery_date).toLocaleDateString() 
                            : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Dispatch Date</span>
                        <span className="font-semibold text-gray-700 mt-0.5 block">
                          {selectedOrder.actual_delivery_date 
                            ? new Date(selectedOrder.actual_delivery_date).toLocaleDateString() 
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pricing / Voucher Billing summary */}
                <div className="border border-gray-150 rounded-xl p-4.5 space-y-3.5 bg-white shadow-sm">
                  <div className="flex items-center gap-2 border-b pb-2">
                    <CreditCard className="w-4 h-4 text-brand-600" />
                    <h4 className="font-bold text-gray-900 text-sm">Voucher Billing Details</h4>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-semibold">Subtotal</span>
                      <span className="font-bold text-gray-800">{selectedOrder.formatted_subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-semibold">Tax Amount</span>
                      <span className="font-bold text-gray-800">{selectedOrder.formatted_tax}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-semibold">Shipping Fees</span>
                      <span className="font-bold text-gray-800">{selectedOrder.formatted_shipping}</span>
                    </div>
                    {parseFloat(selectedOrder.discount_amount) > 0 && (
                      <div className="flex justify-between text-success-600">
                        <span className="font-semibold">Discount</span>
                        <span className="font-bold">-{selectedOrder.formatted_discount}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t pt-2.5 text-sm font-bold text-gray-900">
                      <span>Total Invoice</span>
                      <span className="text-brand-600 font-bold">{selectedOrder.formatted_total}</span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 pt-1 font-medium">
                      <span>Payment Method</span>
                      <span>{selectedOrder.payment_method} ({selectedOrder.payment_status})</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Close Button Footer */}
              <div className="flex justify-end pt-4 border-t gap-3">
                <Button 
                  onClick={handleCloseDetails}
                  className="bg-gray-900 text-white hover:bg-gray-800 px-6 font-semibold shadow"
                >
                  Close Detail
                </Button>
              </div>

            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <span>Could not display details. Please try again.</span>
            </div>
          )}
        </div></DialogContent>
      </Dialog>
    </div>
  );
}
