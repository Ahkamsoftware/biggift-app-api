import React from 'react';
import { Button } from '../ui/button';
import { Eye, ShoppingCart } from 'lucide-react';
import { Card } from '../ui/card';
import { Order } from '@/types/Profile';

interface OrderCardProps {
  order: Order;
  onReorder?: (orderId: string) => void;
}

const statusColors: Record<Order['status'], string> = {
  Delivered: 'bg-success-600',
  'Out for Delivery': 'bg-info-600',
  Processing: 'bg-warning-600',
};

const OrderCard: React.FC<OrderCardProps> = ({ order, onReorder }) => {
  const firstItem = order.items[0];
  const extraItems = order.items.length - 1;

  return (
    <Card className="border rounded-xl p-5 shadow-sm flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold text-lg">Order #{order.orderNumber}</h3>
          <p className="text-sm text-gray-500">Placed on {order.date}</p>
        </div>
        <span
          className={`px-3 py-1 rounded-[6px] text-white text-sm font-medium ${statusColors[order.status]}`}
        >
          {order.status}
        </span>
      </div>

      {/* Item preview */}
      <div className="flex items-center gap-3">
        <img
          src={firstItem.image}
          alt={firstItem.name}
          className="w-16 h-16 rounded-lg object-cover border"
        />
        <div>
          <p className="font-medium text-gray-800">{firstItem.name}</p>
          <p className="text-sm text-gray-500">Qty: {firstItem.qty}</p>
          {extraItems > 0 && (
            <p className="text-xs text-gray-400 mt-1">+{extraItems} more item(s)</p>
          )}
        </div>
      </div>

      {/* Total + Actions in one row */}
      <div className="flex justify-between items-center">
        <p className="font-semibold text-gray-900">Total: ₹{order.total}</p>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" /> View Details
          </Button>

          {order.status === 'Delivered' && onReorder && (
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
              onClick={() => onReorder(order.id)}
            >
              <ShoppingCart className="h-4 w-4" /> Reorder
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default OrderCard;
