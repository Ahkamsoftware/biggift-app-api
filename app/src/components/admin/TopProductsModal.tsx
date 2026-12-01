// components/admin/TopProductsModal.tsx
import React from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Product {
  name: string;
  orders: number;
  revenue: string;
}

interface TopProductsModalProps {
  open: boolean;
  onClose: () => void;
  products?: Product[];
}

const allProducts: Product[] = [
  { name: 'Corporate T-Shirts', orders: 245, revenue: '₹2k' },
  { name: 'Custom Notebooks', orders: 189, revenue: '₹892' },
  { name: 'Branded Mugs', orders: 167, revenue: '₹534' },
  { name: 'Laptop Bags', orders: 134, revenue: '₹8k' },
  { name: 'Eco-friendly Bottles', orders: 98, revenue: '₹44k' },
  { name: 'USB Flash Drives', orders: 87, revenue: '₹12k' },
  { name: 'Power Banks', orders: 76, revenue: '₹18k' },
  { name: 'Wireless Chargers', orders: 65, revenue: '₹22k' },
  { name: 'Desk Organizers', orders: 54, revenue: '₹8k' },
  { name: 'Branded Pens', orders: 43, revenue: '₹3k' },
];

export const TopProductsModal: React.FC<TopProductsModalProps> = ({
  open,
  onClose,
  products = allProducts,
}) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">
                Top Products
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">Top Products in BIGGIFT</p>
            </div>
           
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4">
          <div className="space-y-4">
            {products.map((product, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-3 px-4 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <div>
                  <p className="font-semibold text-gray-700 text-base mb-1">
                    {product.name}
                  </p>
                  <p className="text-sm text-gray-500">{product.orders} orders</p>
                </div>
                <div className="font-bold text-gray-900 text-lg">{product.revenue}</div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
