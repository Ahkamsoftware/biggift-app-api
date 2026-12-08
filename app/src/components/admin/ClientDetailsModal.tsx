// components/admin/ClientDetailsModal.tsx
import React from 'react';
import { X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

interface Client {
  id: string;
  company: string;
  clientId: string;
  contact: string;
  email: string;
  phone: string;
  employeeCount: number;
  maxEmployees: number;
  voucherUsage: number;
  voucherTotal: number;
  orders: number;
  date: string;
  message: string;
  status: string;
}

interface ClientDetailsModalProps {
  open: boolean;
  onClose: () => void;
  client: Client | null;
}

export const ClientDetailsModal: React.FC<ClientDetailsModalProps> = ({
  open,
  onClose,
  client,
}) => {
  if (!client) return null;

  // Format currency
  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  // Calculate last activity (you can replace this with actual data)
  const getLastActivity = () => {
    const lastActivityDate = new Date();
    lastActivityDate.setDate(lastActivityDate.getDate() - Math.floor(Math.random() * 10));
    return lastActivityDate.toISOString().split('T')[0];
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-[950px] p-0">
        {/* Header */}
        <div className="px-8 py-6 border-b shrink-0 pr-12">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Client Details</h2>
              <p className="text-base text-gray-600 mt-1">
                Complete client information and brand store management options.
              </p>
            </div>
           
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="px-8 py-6">
          {/* Two Column Layout */}
          <div className="grid grid-cols-2 gap-x-16 gap-y-5 mb-8">
            {/* Company Information */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-5">
                Company Information
              </h3>

              <div className="space-y-4">
                <div>
                  <span className="text-base font-semibold text-gray-900">Company: </span>
                  <span className="text-base text-gray-700">{client.company}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Contact Person: </span>
                  <span className="text-base text-gray-700">{client.contact}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Email: </span>
                  <span className="text-base text-gray-700">{client.email}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Phone: </span>
                  <span className="text-base text-gray-700">{client.phone}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Brand Store ID: </span>
                  <span className="text-base text-gray-700">{client.clientId}</span>
                </div>
              </div>
            </div>

            {/* Account Statistics */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-5">
                Account Statistics
              </h3>

              <div className="space-y-4">
                <div>
                  <span className="text-base font-semibold text-gray-900">Join Date: </span>
                  <span className="text-base text-gray-700">{client.date}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Last Activity: </span>
                  <span className="text-base text-gray-700">{getLastActivity()}</span>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Status: </span>
                  <Badge
                    className={`${
                      client.status === 'Active'
                        ? 'bg-success-100 text-success-700'
                        : 'bg-gray-100 text-gray-700'
                    } border-0 font-medium px-3 py-1 ml-2`}
                  >
                    {client.status}
                  </Badge>
                </div>

                <div>
                  <span className="text-base font-semibold text-gray-900">Employees: </span>
                  <span className="text-base text-gray-700">
                    {client.employeeCount} / {client.maxEmployees}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Voucher & Order Analytics */}
          <div className="pt-6 border-t">
            <h3 className="text-xl font-bold text-gray-900 mb-6">
              Voucher & Order Analytics
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {/* Total Vouchers Card */}
              <div className="bg-blue-50 rounded-2xl p-6 text-center">
                <p className="text-base text-gray-600 font-medium mb-3">
                  Total Vouchers
                </p>
                <p className="text-4xl font-bold text-blue-600">
                  {formatCurrency(client.voucherTotal)}
                </p>
              </div>

              {/* Used Vouchers Card */}
              <div className="bg-success-50 rounded-2xl p-6 text-center">
                <p className="text-base text-gray-600 font-medium mb-3">
                  Used Vouchers
                </p>
                <p className="text-4xl font-bold text-success-600">
                  {formatCurrency(client.voucherUsage)}
                </p>
              </div>

              {/* Total Orders Card */}
              <div className="bg-orange-50 rounded-2xl p-6 text-center">
                <p className="text-base text-gray-600 font-medium mb-3">
                  Total Orders
                </p>
                <p className="text-4xl font-bold text-orange-600">
                  {client.orders}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div></DialogContent>
    </Dialog>
  );
};
