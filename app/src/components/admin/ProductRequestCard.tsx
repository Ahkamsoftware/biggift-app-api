// components/admin/ProductRequestCard.tsx
import React from 'react';
import { Eye, Building2, User, Package, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface ProductRequest {
  id: string;
  name: string;
  category: string;
  client: string;
  contactPerson: string;
  email: string; // Added
  quantity: number;
  targetPrice: string; // Added
  status: string;
  urgency: string;
  date: string;
  lastUpdated: string; // Added
  estimatedDelivery: string; // Added
  description: string;
  referenceImages?: string[]; // Added
}

interface ProductRequestCardProps {
  request: ProductRequest;
  onViewDetails: (id: string) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export const ProductRequestCard: React.FC<ProductRequestCardProps> = ({
  request,
  onViewDetails,
  onApprove,
  onReject,
}) => {
  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-warning-light text-warning-dark';
      case 'Under Review':
        return 'bg-info-light text-info';
      case 'Approved':
        return 'bg-success-light text-success-dark';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const isApproved = request.status === 'Approved';
  const isPending = request.status === 'Pending';

  return (
    <div className="rounded-lg shadow-sm p-5 bg-white border border-gray-200 mb-4">
      {/* Header Row */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center flex-wrap">
          <h3 className="font-semibold text-base text-gray-900">{request.name}</h3>
          <Badge 
            className={`${getStatusStyles(request.status)} rounded-md text-xs font-medium px-3 py-1 border-0`}
          >
            {request.status}
          </Badge>
          <Badge variant="outline" className="text-xs font-normal border-gray-300 text-gray-700">
            {request.category}
          </Badge>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(request.id)}
            className="gap-2"
          >
            <Eye className="h-4 w-4" />
            <span className="text-sm font-medium">View Details</span>
          </Button>
          
          {/* Show Approve/Reject buttons for all statuses */}
          <>
            <Button
              size="sm"
              onClick={() => onApprove?.(request.id)}
              disabled={isApproved}
              className={`${
                isApproved 
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300' 
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReject?.(request.id)}
            //   disabled={isApproved}
              className={`${
                'text-brand-600 border-brand-600 hover:bg-brand-50'
              }`}
            >
              Reject
            </Button>
          </>
        </div>
      </div>

      {/* Meta Info Row */}
      <div className="flex gap-5 mb-3">
        <div className="flex gap-1.5 items-center">
          <Building2 size={14} className="text-gray-500" />
          <p className="text-xs text-gray-600">{request.client}</p>
        </div>
        <div className="flex gap-1.5 items-center">
          <User size={14} className="text-gray-500" />
          <p className="text-xs text-gray-600">{request.contactPerson}</p>
        </div>
        <div className="flex gap-1.5 items-center">
          <Package size={14} className="text-gray-500" />
          <p className="text-xs text-gray-600">{request.quantity} units</p>
        </div>
        <div className="flex gap-1.5 items-center">
          <Calendar size={14} className="text-gray-500" />
          <p className="text-xs text-gray-600">{request.date}</p>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 leading-relaxed">{request.description}</p>
    </div>
  );
};
