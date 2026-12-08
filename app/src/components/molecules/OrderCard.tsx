import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CreditCard, FileText, Loader2, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Order, OrderTone } from '@/types/Profile';
import { ordersApi } from '@/api/ordersApi';
import { formatINR } from '@/utils/currency';

interface OrderCardProps {
  order: Order;
  onReorder?: (order: Order) => void;
  onPay?: (order: Order) => Promise<void> | void;
  onCancel?: (order: Order) => void;
  onDownloadInvoice?: (order: Order) => Promise<void> | void;
}

const toneClasses: Record<OrderTone, string> = {
  success: 'bg-success-50 text-success-800 border-success-200',
  info: 'bg-info-50 text-info-800 border-info-200',
  warning: 'bg-warning-50 text-warning-800 border-warning-200',
  danger: 'bg-destructive/10 text-destructive border-destructive/30',
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
};

const REORDERABLE = new Set(['DELIVERED', 'COMPLETED', 'CANCELLED', 'REFUNDED']);

const OrderCard: React.FC<OrderCardProps> = ({ order, onReorder, onPay, onCancel, onDownloadInvoice }) => {
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [busy, setBusy] = useState<'pay' | 'invoice' | null>(null);

  const shown = detail ?? order;
  const firstItem = shown.items[0];
  const extraItems = Math.max(0, shown.items.length - 1);
  const detailsId = `order-${order.id}-details`;

  const toggleDetails = async () => {
    const next = !expanded;
    setExpanded(next);
    // The list response may omit items; fetch the full order the first time.
    if (next && !detail && order.items.length === 0) {
      setLoadingDetail(true);
      setDetailError(false);
      try {
        setDetail(await ordersApi.getOrder(order.id));
      } catch {
        setDetailError(true);
      } finally {
        setLoadingDetail(false);
      }
    }
  };

  const run = async (kind: 'pay' | 'invoice', fn?: (o: Order) => Promise<void> | void) => {
    if (!fn || busy) return;
    setBusy(kind);
    try {
      await fn(shown);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="border rounded-xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap justify-between items-start gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-base sm:text-lg break-all">Order #{order.orderNumber}</h3>
          <p className="text-sm text-gray-500">Placed on {order.date}</p>
        </div>
        <span className={`px-3 py-1 rounded-md border text-sm font-medium whitespace-nowrap ${toneClasses[order.tone]}`}>
          {order.status}
        </span>
      </div>

      {firstItem ? (
        <div className="flex items-center gap-3">
          <img
            src={firstItem.image}
            alt={firstItem.name}
            loading="lazy"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }}
            className="w-16 h-16 rounded-lg object-cover border shrink-0"
          />
          <div className="min-w-0">
            <p className="font-medium text-gray-800 truncate">{firstItem.name}</p>
            <p className="text-sm text-gray-500">Qty: {firstItem.qty}</p>
            {extraItems > 0 && <p className="text-xs text-gray-500 mt-1">+{extraItems} more item(s)</p>}
          </div>
        </div>
      ) : (
        !expanded && <p className="text-sm text-gray-500">Open details to see the items.</p>
      )}

      {expanded && (
        <div id={detailsId} className="rounded-lg bg-gray-50 p-3 sm:p-4 text-sm space-y-3">
          {loadingDetail && (
            <p className="flex items-center gap-2 text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading details…
            </p>
          )}
          {detailError && <p className="text-destructive">Couldn't load the items. Try again later.</p>}
          {shown.items.length > 0 && (
            <ul className="divide-y divide-gray-200">
              {shown.items.map((item, i) => (
                <li key={`${item.productId ?? item.name}-${i}`} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">{item.name} × {item.qty}</span>
                  <span className="font-medium shrink-0">{formatINR(item.price * item.qty)}</span>
                </li>
              ))}
            </ul>
          )}
          <div>
            <p className="text-gray-500">Delivery address</p>
            <p className="text-gray-800">{shown.deliveryAddress}</p>
          </div>
          {shown.paymentMethod && (
            <p className="text-gray-500">
              Paid with <span className="text-gray-800">{shown.paymentMethod === 'WALLET' ? 'Gift wallet' : 'Razorpay'}</span>
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <p className="font-semibold text-gray-900">Total: {formatINR(order.total)}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
            onClick={toggleDetails}
            aria-expanded={expanded}
            aria-controls={detailsId}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? 'Hide details' : 'View details'}
          </Button>
          {order.canPay && onPay && (
            <Button size="sm" className="flex items-center gap-2" disabled={!!busy} onClick={() => run('pay', onPay)}>
              {busy === 'pay' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Complete payment
            </Button>
          )}
          {order.canDownloadInvoice && onDownloadInvoice && (
            <Button variant="outline" size="sm" className="flex items-center gap-2" disabled={!!busy} onClick={() => run('invoice', onDownloadInvoice)}>
              {busy === 'invoice' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Invoice
            </Button>
          )}
          {REORDERABLE.has(order.statusCode) && onReorder && shown.items.length > 0 && (
            <Button variant="outline" size="sm" className="flex items-center gap-2" onClick={() => onReorder(shown)}>
              <RotateCcw className="h-4 w-4" /> Reorder
            </Button>
          )}
          {order.canCancel && onCancel && (
            <Button variant="ghost" size="sm" className="flex items-center gap-2 text-destructive hover:text-destructive" onClick={() => onCancel(order)}>
              <XCircle className="h-4 w-4" /> Cancel
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default OrderCard;
