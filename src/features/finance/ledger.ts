/* Payment & refund ledgers derived from live orders (M10, pages 230–232). */
import { useMemo } from 'react';
import { useOrders } from '@/context/orders';
import { payable, type OrderTab, type PayMethod, type Refund } from '@/data/orders';

export type PayStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded';
export const ORDER_TYPE_LABEL: Record<OrderTab, string> = { restaurant: 'Restaurant order', grocery: 'Grocery Order', pharmacy: 'Pharmacy Order', parcel: 'Parcel delivery' };

export interface PaymentRow {
  id: string;
  txn: string;
  orderId: string;
  at: string;
  type: OrderTab;
  party: string; // vendor store or driver
  payer: string;
  phone: string;
  amount: number;
  method: PayMethod;
  commission: number;
  status: PayStatus;
}
export interface RefundRow {
  id: string;
  txn: string;
  orderId: string;
  at: string;
  type: OrderTab;
  payer: string;
  method: PayMethod;
  to: Refund['to'];
  amount: number;
  refunded: number;
  reason: string;
}

/** Parcel: the driver keeps 75% of the delivery charge; the rest is admin commission. */
export const DRIVER_SHARE = 0.75;

const statusOf = (s: string, method: PayMethod, refunded: boolean): PayStatus => {
  if (refunded) return 'Refunded';
  if (s === 'Cancelled' || s === 'Rejected') return method === 'Cash' ? 'Failed' : 'Refunded';
  if (method === 'Cash' && s !== 'Delivered') return 'Pending';
  return 'Paid';
};

export function useLedger() {
  const { orders, parcels, schedules } = useOrders();
  return useMemo(() => {
    const pay: PaymentRow[] = [];
    const ref: RefundRow[] = [];
    for (const o of orders.list) {
      const amt = payable(o.bill);
      pay.push({ id: o.id, txn: o.txn, orderId: o.id, at: o.placedOn, type: o.service, party: o.store, payer: o.customer, phone: o.customerPhone, amount: amt, method: o.method, commission: o.commission, status: statusOf(o.status, o.method, !!o.refund) });
      if (o.refund) ref.push({ id: `R${o.id}`, txn: o.txn, orderId: o.id, at: o.refund.on, type: o.service, payer: o.customer, method: o.method, to: o.refund.to, amount: amt, refunded: o.refund.amount, reason: o.refund.reason });
      else if ((o.status === 'Cancelled' || o.status === 'Rejected') && o.method !== 'Cash')
        ref.push({ id: `R${o.id}`, txn: o.txn, orderId: o.id, at: o.timeline[o.timeline.length - 1]?.at ?? o.placedOn, type: o.service, payer: o.customer, method: o.method, to: o.method === 'Wallet' ? 'Wallet' : 'Source account', amount: amt, refunded: amt, reason: `Auto refund · order ${o.status.toLowerCase()}${o.reason ? `: ${o.reason}` : ''}` });
    }
    for (const p of parcels.list) {
      const amt = payable(p.bill);
      pay.push({ id: p.id, txn: p.txn, orderId: p.id, at: p.placedOn, type: 'parcel', party: p.driverName ?? 'Not assigned', payer: p.placedBy, phone: p.customerPhone, amount: amt, method: p.method, commission: Math.round(p.bill.itemTotal * (1 - DRIVER_SHARE)), status: statusOf(p.status, p.method, !!p.refund) });
      if (p.refund) ref.push({ id: `R${p.id}`, txn: p.txn, orderId: p.id, at: p.refund.on, type: 'parcel', payer: p.placedBy, method: p.method, to: p.refund.to, amount: amt, refunded: p.refund.amount, reason: p.refund.reason });
    }
    for (const s of schedules.list)
      for (const r of s.past) {
        const amt = payable(r.bill);
        pay.push({ id: r.id, txn: r.txn, orderId: r.id, at: r.at, type: s.service, party: s.store, payer: s.customer, phone: '—', amount: amt, method: s.method, commission: r.commission, status: statusOf(r.status, s.method, !!r.refund) });
        if (r.refund) ref.push({ id: `R${r.id}`, txn: r.txn, orderId: r.id, at: r.refund.on, type: s.service, payer: s.customer, method: s.method, to: r.refund.to, amount: amt, refunded: r.refund.amount, reason: r.refund.reason });
      }
    return { payments: pay, refunds: ref };
  }, [orders.list, parcels.list, schedules.list]);
}
