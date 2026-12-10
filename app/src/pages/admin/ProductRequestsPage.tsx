// pages/admin/ProductRequestsPage.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useMemo } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { StatCard } from '@/components/admin/StatCard';
import { ProductRequestCard } from '@/components/admin/ProductRequestCard';
import SearchFilterBar from '@/components/admin/SearchFilterBar';
import { ProductRequestDetailsModal } from '@/components/admin/ProductRequestDetailsModal';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchProductRequests,
  updateProductRequestStatus,
  clearRequestsError,
  clearRequestsSuccess,
} from '@/lib/features/productRequestsAdminSlice';
import { ProductRequestRead, ProductRequestStatus } from '@/api/productRequestsAdminApi';

const ProductRequestsPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    requests = [], 
    loading = false, 
    error = null, 
    successMessage = null 
  } = useSelector(
    (state: RootState) => state.productRequestsAdmin || ({} as any)
  );

  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [urgencyFilter, setUrgencyFilter] = React.useState('all');
  const [selectedRequest, setSelectedRequest] = React.useState<ProductRequestRead | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = React.useState(false);

  useEffect(() => {
    dispatch(fetchProductRequests(undefined));
  }, [dispatch]);

  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => dispatch(clearRequestsSuccess()), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage, dispatch]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => dispatch(clearRequestsError()), 5000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  const safeRequests = Array.isArray(requests) ? requests : [];

  const stats = useMemo(() => [
    { title: 'Total Requests', count: safeRequests.length, icon: 'message' as const, iconBgColor: 'bg-blue-50', iconColor: 'text-blue-600' },
    { title: 'Pending Review', count: safeRequests.filter((r) => r.status === 'PENDING').length, icon: 'clock' as const, iconBgColor: 'bg-warning-50', iconColor: 'text-warning-600' },
    { title: 'Under Review', count: safeRequests.filter((r) => r.status === 'UNDER_REVIEW').length, icon: 'eye' as const, iconBgColor: 'bg-info-50', iconColor: 'text-info-600' },
    { title: 'Approved', count: safeRequests.filter((r) => r.status === 'APPROVED').length, icon: 'check' as const, iconBgColor: 'bg-success-50', iconColor: 'text-success-600' },
  ], [safeRequests]);

  const statusOptions = [
    { label: 'All Status', value: 'all' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Under Review', value: 'UNDER_REVIEW' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
    { label: 'Completed', value: 'COMPLETED' },
  ];

  const urgencyOptions = [
    { label: 'All Urgency', value: 'all' },
    { label: 'High', value: 'high' },
    { label: 'Normal', value: 'normal' },
    { label: 'Low', value: 'low' },
  ];

  const mapToCardRequest = (r: ProductRequestRead) => ({
    id: String(r.id),
    name: r.product_name || 'N/A',
    category: r.category ?? 'N/A',
    client: `Vendor #${r.vendor_id ?? 'N/A'}`,
    contactPerson: `User #${r.requested_by || 'N/A'}`,
    email: '',
    quantity: r.quantity ?? 0,
    targetPrice: r.target_price ?? 'N/A',
    status: r.status ? r.status.charAt(0) + r.status.slice(1).toLowerCase().replace(/_/g, ' ') : 'Unknown',
    urgency: r.urgency ?? 'Normal',
    date: r.created_at ? r.created_at.split('T')[0] : 'N/A',
    lastUpdated: r.updated_at ? r.updated_at.split('T')[0] : 'N/A',
    estimatedDelivery: '',
    description: r.description ?? '',
    referenceImages: r.reference_images ?? [],
  });

  const handleViewDetails = (id: string) => {
    const request = safeRequests.find((r) => String(r.id) === id);
    if (request) { setSelectedRequest(request); setIsDetailsModalOpen(true); }
  };

  const handleApprove = (id: string) => {
    dispatch(updateProductRequestStatus({ requestId: parseInt(id, 10), data: { status: 'APPROVED' } }));
  };

  const handleReject = (id: string) => {
    dispatch(updateProductRequestStatus({ requestId: parseInt(id, 10), data: { status: 'REJECTED' } }));
  };

  const handleStatusChange = (id: string, status: string) => {
    dispatch(updateProductRequestStatus({ requestId: parseInt(id, 10), data: { status: status as ProductRequestStatus } }));
  };

  const filteredRequests = useMemo(() => safeRequests.filter((r) => {
    const matchesSearch = r.product_name.toLowerCase().includes(searchQuery.toLowerCase()) || String(r.vendor_id ?? '').includes(searchQuery);
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesUrgency = urgencyFilter === 'all' || (r.urgency ?? '').toLowerCase() === urgencyFilter;
    return matchesSearch && matchesStatus && matchesUrgency;
  }), [safeRequests, searchQuery, statusFilter, urgencyFilter]);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {successMessage && (
          <div className="flex items-center justify-between bg-success-50 border border-success-200 text-success-800 px-4 py-3 rounded-lg text-sm font-medium">
            <span>✅ {successMessage}</span>
            <button onClick={() => dispatch(clearRequestsSuccess())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-between bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm font-medium">
            <span>❌ {error}</span>
            <button onClick={() => dispatch(clearRequestsError())} className="ml-4 opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Requests</h1>
          <p className="text-sm text-gray-500 mt-1">Manage custom product requests from client admins</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <StatCard key={index} title={stat.title} count={stat.count} icon={stat.icon} iconBgColor={stat.iconBgColor} iconColor={stat.iconColor} />
          ))}
        </div>

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search requests..."
          filters={[
            { value: statusFilter, onChange: setStatusFilter, options: statusOptions, placeholder: 'All Status' },
            { value: urgencyFilter, onChange: setUrgencyFilter, options: urgencyOptions, placeholder: 'All Urgency' },
          ]}
        />

        <div>
          {loading && safeRequests.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
              <div className="w-8 h-8 border-2 border-gray-200 border-t-brand-600 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Loading requests…</p>
            </div>
          ) : filteredRequests.length > 0 ? (
            filteredRequests.map((request) => (
              <ProductRequestCard
                key={request.id}
                request={mapToCardRequest(request)}
                onViewDetails={handleViewDetails}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <EmptyState
                mood={statusFilter !== 'all' ? 'thinking' : 'idle'}
                title="No product requests found"
                description={statusFilter !== 'all'
                  ? 'Nothing matches this filter. Try another status.'
                  : 'When clients ask for new products, their requests will appear here for review.'}
              />
            </div>
          )}
        </div>
      </div>

      {selectedRequest && (
        <ProductRequestDetailsModal
          open={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          request={mapToCardRequest(selectedRequest)}
          onApprove={handleApprove}
          onReject={handleReject}
          onStatusChange={handleStatusChange}
        />
      )}
    </AdminLayout>
  );
};

export default ProductRequestsPage;
