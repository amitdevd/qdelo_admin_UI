export type Period = 'Today' | 'This week' | 'This month' | 'Custom';

export interface Split {
  active: number;
  inactive: number;
}
export interface OrderRow {
  label: string;
  ongoing: number;
  completed: number;
  cancelled: number;
}

export interface DashboardData {
  revenue: number;
  users: Split & { total: number };
  entities: { key: string; label: string; icon: string; href: string; total: number; split: Split }[];
  orders: { key: string; label: string; icon: string; href: string; rows: OrderRow[] }[];
}

/** Figures from the wireframe (page 6) used as the "This month" baseline. Replace with the dashboard API. */
const BASE: DashboardData = {
  revenue: 2000,
  users: { total: 1900, active: 500, inactive: 200 },
  entities: [
    { key: 'restaurants', label: 'Total Restaurants registered', icon: 'restaurant-outline', href: '/restaurants', total: 2000, split: { active: 500, inactive: 200 } },
    { key: 'pharmacy', label: 'Total Pharmacy Store registered', icon: 'medkit-outline', href: '/pharmacy-stores', total: 2000, split: { active: 500, inactive: 200 } },
    { key: 'grocery', label: 'Total Grocery store registered', icon: 'basket-outline', href: '/grocery-stores', total: 2000, split: { active: 500, inactive: 200 } },
    { key: 'drivers', label: 'Total Drivers registered', icon: 'bicycle-outline', href: '/delivery-boys', total: 2000, split: { active: 500, inactive: 200 } },
  ],
  orders: [
    {
      key: 'restaurant', label: 'Total Restaurant Orders', icon: 'fast-food-outline', href: '/orders',
      rows: [
        { label: 'Home Delivery', ongoing: 500, completed: 200, cancelled: 200 },
        { label: 'Take away', ongoing: 500, completed: 200, cancelled: 200 },
      ],
    },
    {
      key: 'grocery', label: 'Total Grocery Orders', icon: 'cart-outline', href: '/orders',
      rows: [
        { label: 'Daily Orders', ongoing: 500, completed: 200, cancelled: 200 },
        { label: 'Schedule Orders', ongoing: 500, completed: 200, cancelled: 200 },
      ],
    },
    {
      key: 'pharmacy', label: 'Total Pharmacy Orders', icon: 'bandage-outline', href: '/orders',
      rows: [
        { label: 'Daily Orders', ongoing: 500, completed: 200, cancelled: 200 },
        { label: 'Schedule Orders', ongoing: 500, completed: 200, cancelled: 200 },
      ],
    },
    {
      key: 'parcel', label: 'Total Parcel delivery', icon: 'cube-outline', href: '/orders',
      rows: [{ label: 'Parcel delivery', ongoing: 500, completed: 200, cancelled: 200 }],
    },
  ],
};

const FACTOR: Record<Period, number> = { Today: 0.04, 'This week': 0.26, 'This month': 1, Custom: 0.6 };

/** Demo: scales the baseline so the period filter visibly changes the numbers. */
export function getDashboard(period: Period): DashboardData {
  const f = FACTOR[period];
  const n = (v: number) => Math.max(0, Math.round(v * f));
  const split = (s: Split): Split => ({ active: n(s.active), inactive: n(s.inactive) });
  return {
    revenue: n(BASE.revenue),
    users: { total: n(BASE.users.total), ...split(BASE.users) },
    entities: BASE.entities.map((e) => ({ ...e, total: n(e.total), split: split(e.split) })),
    orders: BASE.orders.map((o) => ({ ...o, rows: o.rows.map((r) => ({ ...r, ongoing: n(r.ongoing), completed: n(r.completed), cancelled: n(r.cancelled) })) })),
  };
}

export const orderTotal = (rows: OrderRow[]) => rows.reduce((t, r) => t + r.ongoing + r.completed + r.cancelled, 0);
