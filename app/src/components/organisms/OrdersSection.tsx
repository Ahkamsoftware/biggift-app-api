import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../lib/store';
import { fetchOrders, reorderItems } from '../../lib/features/ordersSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import OrderCard from '../molecules/OrderCard';
import { Package } from 'lucide-react';
import { toast } from 'sonner';

const OrdersSection: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { orders, loading } = useSelector((state: RootState) => state.orders);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleReorder = (orderId: string) => {
    dispatch(reorderItems(orderId));
    toast.success('Items added to cart for reordering!');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading orders...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {/* <Package className="h-5 w-5 text-primary" /> */}
          {/* Order History ({orders.length}) */}
          
          <div className="text-[#525252]">My Orders</div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        {orders.length === 0 ? (
          <div className="text-center py-8">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No orders yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Start shopping to see your orders here!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onReorder={handleReorder}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OrdersSection;