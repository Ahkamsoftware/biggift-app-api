import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { RootState, AppDispatch } from '../../lib/store';
import { cancelOrder, fetchOrders, reorderItems } from '../../lib/features/ordersSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import OrderCard from '../molecules/OrderCard';
import { toast } from '@/hooks/use-toast';
import { Order } from '@/types/Profile';
import { ordersApi } from '@/api/ordersApi';
import { checkoutApi, checkoutErrorMessage, completePayment } from '@/api/checkoutApi';

interface OrdersSectionProps {
  /** Where "Browse products" goes when there are no orders. */
  browsePath?: string;
}

const OrdersSection: React.FC<OrdersSectionProps> = ({ browsePath = '/products' }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { orders, loading, error } = useSelector((state: RootState) => state.orders);
  const normalUser = useSelector((state: RootState) => state.authentication.normalUser);

  const [toCancel, setToCancel] = useState<Order | null>(null);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleReorder = async (order: Order) => {
    const { added, total } = await dispatch(reorderItems(order)).unwrap();
    if (added === 0) {
      toast({ title: "Couldn't add these items", description: 'They may no longer be available.', variant: 'destructive' });
    } else {
      toast({
        title: 'Added to cart',
        description: added === total ? `${added} item(s) from order ${order.orderNumber}.` : `${added} of ${total} items; the rest are unavailable.`,
      });
    }
  };

  const handlePay = async (order: Order) => {
    try {
      const init = await checkoutApi.retry(Number(order.id));
      const result = await completePayment(init, {
        name: normalUser?.full_name,
        email: normalUser?.email_address,
      });
      if (result.status === 'paid') {
        toast({ title: 'Payment received', description: `Order ${result.orderNumber} is confirmed.` });
      } else {
        toast({ title: result.status === 'pending' ? 'Payment not completed' : 'Payment failed', description: result.message, variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: "Couldn't start payment", description: checkoutErrorMessage(e), variant: 'destructive' });
    } finally {
      dispatch(fetchOrders());
    }
  };

  const handleInvoice = async (order: Order) => {
    try {
      await ordersApi.downloadInvoice(order);
    } catch (e) {
      toast({ title: "Couldn't download the invoice", description: checkoutErrorMessage(e), variant: 'destructive' });
    }
  };

  const confirmCancel = async () => {
    if (!toCancel) return;
    setCancelling(true);
    try {
      await dispatch(cancelOrder({ orderId: toCancel.id, reason: reason.trim() || 'Cancelled by customer' })).unwrap();
      toast({ title: 'Order cancelled', description: `Order ${toCancel.orderNumber} has been cancelled.` });
      setToCancel(null);
      setReason('');
    } catch (e) {
      toast({ title: "Couldn't cancel the order", description: checkoutErrorMessage(e, 'It may already be in processing.'), variant: 'destructive' });
    } finally {
      setCancelling(false);
    }
  };

  let body: React.ReactNode;
  if (loading && orders.length === 0) {
    body = (
      <div className="text-center py-8" role="status">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        <p className="mt-4 text-muted-foreground">Loading orders…</p>
      </div>
    );
  } else if (error && orders.length === 0) {
    body = (
      <div className="text-center py-8" role="alert">
        <p className="text-gray-800 font-medium">We couldn't load your orders.</p>
        <Button variant="outline" className="mt-4" onClick={() => dispatch(fetchOrders())}>Try again</Button>
      </div>
    );
  } else if (orders.length === 0) {
    body = (
      <div className="text-center py-8">
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" aria-hidden="true" />
        <p className="text-muted-foreground">No orders yet</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to={browsePath}>Browse products</Link>
        </Button>
      </div>
    );
  } else {
    body = (
      <div className="space-y-4">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onReorder={handleReorder}
            onPay={handlePay}
            onCancel={(o) => { setReason(''); setToCancel(o); }}
            onDownloadInvoice={handleInvoice}
          />
        ))}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-600">My Orders</CardTitle>
      </CardHeader>
      <CardContent>{body}</CardContent>

      <AlertDialog open={!!toCancel} onOpenChange={(open) => !open && !cancelling && setToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel order {toCancel?.orderNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This can't be undone. If you've paid, the refund goes back to your original payment method.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Reason (optional)</Label>
            <Textarea
              id="cancel-reason"
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tell us why you're cancelling"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep order</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={(e) => { e.preventDefault(); void confirmCancel(); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default OrdersSection;
