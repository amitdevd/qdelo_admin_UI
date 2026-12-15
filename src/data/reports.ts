/* Report series (M10, pages 345–352). Demo numbers generated per day; swap for the reports API. */

export const REPORTS = [
  { key: 'customers', name: 'Customers', icon: 'people-outline', desc: 'New customer registrations per day' },
  { key: 'orders', name: 'Orders', icon: 'receipt-outline', desc: 'Orders placed, cancelled and delivered by service' },
  { key: 'vendors', name: 'Vendors', icon: 'storefront-outline', desc: 'New restaurant, grocery and pharmacy registrations' },
  { key: 'drivers', name: 'Driver', icon: 'bicycle-outline', desc: 'New driver registrations per day' },
  { key: 'sales', name: 'Sales', icon: 'trending-up-outline', desc: 'Sales from each service and in total' },
  { key: 'withdrawals', name: 'Withdrawals', icon: 'arrow-up-circle-outline', desc: 'Withdrawal amounts requested, approved and rejected' },
  { key: 'retention', name: 'Customer retention', icon: 'repeat-outline', desc: 'Customers who ordered again within 30 days' },
] as const;
export type ReportKey = (typeof REPORTS)[number]['key'];
export const ORDER_SERVICES = ['Restaurant', 'Grocery', 'Pharmacy', 'Parcel Delivery'] as const;

export interface Series { key: string; label: string; color: string; money?: boolean }
export const SERIES: Record<ReportKey, Series[]> = {
  customers: [{ key: 'a', label: 'Total registration', color: '#0F9B74' }],
  drivers: [{ key: 'a', label: 'Total registration', color: '#0F9B74' }],
  retention: [{ key: 'a', label: 'Total Retention', color: '#0F9B74' }],
  vendors: [{ key: 'a', label: 'Total Restaurant registration', color: '#0F9B74' }, { key: 'b', label: 'Total Grocery stores Registration', color: '#F59E0B' }, { key: 'c', label: 'Total Pharmacy stores Registration', color: '#6366F1' }],
  orders: [{ key: 'a', label: 'Total Orders placed', color: '#0F9B74' }, { key: 'b', label: 'Total Orders Cancelled', color: '#DC2626' }, { key: 'c', label: 'Total Orders Delivered', color: '#6366F1' }],
  sales: [{ key: 'a', label: 'Total Sales from Restaurant', color: '#0F9B74', money: true }, { key: 'b', label: 'Total Sales from Grocery', color: '#F59E0B', money: true }, { key: 'c', label: 'Total Sales from Pharmacy', color: '#6366F1', money: true }, { key: 't', label: 'Total sales', color: '#111827', money: true }],
  withdrawals: [{ key: 'a', label: 'Total withdrawals requested', color: '#0F9B74', money: true }, { key: 'b', label: 'Total withdrawals approved', color: '#6366F1', money: true }, { key: 'c', label: 'Total withdrawals Rejected', color: '#DC2626', money: true }],
};

export interface Point { id: string; date: string; ymd: number; [k: string]: number | string }

/** Stable pseudo-random 0..1 from a seed. */
const rnd = (n: number) => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };
const pad = (n: number) => String(n).padStart(2, '0');

/** One point per day for the last `days` days ending today. */
export function reportSeries(key: ReportKey, days = 90, service = 0): Point[] {
  const out: Point[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const seed = dt.getFullYear() * 400 + dt.getMonth() * 32 + dt.getDate() + key.length * 1000 + service * 77;
    const wk = dt.getDay() === 0 || dt.getDay() === 6 ? 1.25 : 1; // weekends busier
    const r = (k: number) => rnd(seed + k);
    const date = `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`;
    const p: Point = { id: date, date, ymd: Number(`${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}`) };
    switch (key) {
      case 'customers': p.a = Math.round((140 + r(1) * 120) * wk); break;
      case 'drivers': p.a = Math.round(8 + r(1) * 22); break;
      case 'retention': p.a = Math.round((90 + r(1) * 80) * wk); break;
      case 'vendors': p.a = Math.round(3 + r(1) * 9); p.b = Math.round(1 + r(2) * 6); p.c = Math.round(r(3) * 4); break;
      case 'orders': { const base = [420, 260, 140, 90][service] ?? 200; const placed = Math.round((base + r(1) * base * 0.5) * wk); const cancelled = Math.round(placed * (0.04 + r(2) * 0.05)); p.a = placed; p.b = cancelled; p.c = placed - cancelled - Math.round(r(3) * 8); break; }
      case 'sales': p.a = Math.round((150000 + r(1) * 90000) * wk); p.b = Math.round((70000 + r(2) * 50000) * wk); p.c = Math.round((40000 + r(3) * 40000) * wk); p.t = (p.a as number) + (p.b as number) + (p.c as number); break;
      case 'withdrawals': p.a = Math.round(18000 + r(1) * 14000); p.b = Math.round((p.a as number) * (0.7 + r(2) * 0.2)); p.c = (p.a as number) - (p.b as number) - Math.round(r(3) * 1500); break;
    }
    out.push(p);
  }
  return out;
}
