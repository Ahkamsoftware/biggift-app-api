// components/TopProductsCard.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TopProductsModal } from '@/components/admin/TopProductsModal';

interface Product {
  name: string;
  orders: number;
  revenue: string;
}

interface TopProductsCardProps {
  products?: Product[];
}

const defaultProducts: Product[] = [
  { name: 'Corporate T-Shirts', orders: 245, revenue: '₹2k' },
  { name: 'Custom Notebooks', orders: 189, revenue: '₹892' },
  { name: 'Branded Mugs', orders: 167, revenue: '₹534' },
  { name: 'Laptop Bags', orders: 134, revenue: '₹8k' },
  { name: 'Eco-friendly Bottles', orders: 98, revenue: '₹44k' },
];

export const TopProductsCard: React.FC<TopProductsCardProps> = ({
  products = defaultProducts,
}) => {
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  return (
    <>
      <Card className="shadow-md border border-gray-200">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-semibold text-gray-900">
            Top Products
          </CardTitle>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <EmptyState
              size="sm"
              title="No top products yet"
              description="Best-sellers will appear here once orders start coming in."
            />
          ) : (
            <>
              <div className="space-y-4">
                {products.map((product, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-600 text-base leading-none mb-1">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-500">{product.orders} orders</p>
                    </div>
                    <div className="font-bold text-gray-900 text-base">
                      {product.revenue}
                    </div>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                className="w-full mt-6 border-gray-300 hover:bg-gray-50"
                onClick={() => setIsModalOpen(true)}
              >
                View All Products
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <TopProductsModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
