import { EmptyState } from "@/components/feedback/EmptyState";
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { EmployeeDetailedResponse } from '@/api/userAdminApi';

interface EmployeeDetailsModalProps {
  employee: EmployeeDetailedResponse | null;
  isOpen: boolean;
  onClose: () => void;
  loading?: boolean;
}

const EmployeeDetailsModal: React.FC<EmployeeDetailsModalProps> = ({
  employee,
  isOpen,
  onClose,
  loading = false
}) => {
  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] p-0 flex flex-col border-brand-100">
        {/* Header - Fixed */}
        <div className="px-8 py-6 border-b flex-shrink-0 bg-gray-50/50">
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900 mb-1">
                Employee Details
              </DialogTitle>
              <DialogDescription className="text-gray-600">
                View detailed information about the employee including wallet status, total allocations, and recent orders.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="px-8 py-6 space-y-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="py-12 text-center text-gray-500 font-semibold">
              Loading employee details...
            </div>
          ) : !employee ? (
            <div className="py-12 text-center text-brand-600 font-semibold">
              No employee details found.
            </div>
          ) : (
            <>
              {/* Employee Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Full Name
                  </label>
                  <div className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{employee.full_name || 'N/A'}</p>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Email Address
                  </label>
                  <div className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{employee.email || 'N/A'}</p>
                  </div>
                </div>

                {/* Job Title / Employee ID */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Job Title / Employee ID
                  </label>
                  <div className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">
                      {employee.job_title || 'N/A'} {employee.employee_id ? `(${employee.employee_id})` : ''}
                    </p>
                  </div>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Department
                  </label>
                  <div className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{employee.department || 'General'}</p>
                  </div>
                </div>

                {/* Work Location */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Work Location
                  </label>
                  <div className="bg-gray-50 px-4 py-3 rounded-lg border border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{employee.work_location || 'N/A'}</p>
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                    Status
                  </label>
                  <div>
                    <Badge
                      className={
                        employee.status === 'ACTIVE'
                          ? 'bg-success-100 text-success-700 border-success-200 px-4 py-1.5 text-xs font-medium border'
                          : 'bg-gray-100 text-gray-700 border-gray-200 px-4 py-1.5 text-xs font-medium border'
                      }
                    >
                      {employee.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Voucher Summary */}
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4">Voucher Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Current Balance */}
                  <div className="bg-blue-50/50 rounded-xl p-6 text-center border border-blue-100">
                    <p className="text-xs text-gray-600 mb-2">Current Balance</p>
                    <p className="text-3xl font-bold text-blue-600">
                      ₹ {Number(employee.current_balance || 0).toLocaleString()}
                    </p>
                  </div>

                  {/* Total Received */}
                  <div className="bg-success-50/50 rounded-xl p-6 text-center border border-success-100">
                    <p className="text-xs text-gray-600 mb-2">Total Allocated</p>
                    <p className="text-3xl font-bold text-success-600">
                      ₹ {Number(employee.total_points_allocated || 0).toLocaleString()}
                    </p>
                  </div>

                  {/* Total Used */}
                  <div className="bg-orange-50/50 rounded-xl p-6 text-center border border-orange-100">
                    <p className="text-xs text-gray-600 mb-2">Total Spent</p>
                    <p className="text-3xl font-bold text-orange-600">
                      ₹ {Number(employee.total_spent || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 font-semibold">Recent Orders</h3>
                {!employee.recent_orders || employee.recent_orders.length === 0 ? (
                  <div className="bg-gray-50 border rounded-lg">
                    <EmptyState
                      size="sm"
                      title="No orders yet"
                      description="This employee hasn't redeemed a gift yet."
                    />
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[300px] overflow-y-auto">
                    {employee.recent_orders.map((order: any, idx: number) => {
                      const amount = order.total_amount || order.points || 0;
                      const oStatus = order.status || 'Pending';
                      return (
                        <div
                          key={order.id || idx}
                          className="bg-gray-50 rounded-xl p-5 flex items-center justify-between border border-gray-100 hover:shadow-sm transition-shadow"
                        >
                          <div className="flex-1 min-w-0 pr-4">
                            <h4 className="font-semibold text-gray-900 text-sm truncate">
                              {order.product_name || order.productName || 'Platform Gift Item'}
                            </h4>
                            <p className="text-xs text-gray-500 mt-1">
                              Order #{order.order_number || 'N/A'} • {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                          <div className="text-right flex flex-col items-end gap-2 flex-shrink-0">
                            <p className="font-bold text-gray-900 text-sm">
                              ₹ {Number(amount).toLocaleString()}
                            </p>
                            <Badge
                              className={
                                oStatus.toUpperCase() === 'DELIVERED' || oStatus.toUpperCase() === 'COMPLETED'
                                  ? 'bg-success-100 text-success-700 border-success-200 border'
                                  : oStatus.toUpperCase() === 'SHIPPED'
                                  ? 'bg-info-100 text-info-700 border-info-200 border'
                                  : 'bg-warning-100 text-warning-700 border-warning-200 border'
                              }
                            >
                              {oStatus}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmployeeDetailsModal;
