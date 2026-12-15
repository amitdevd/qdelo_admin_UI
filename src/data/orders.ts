/* Orders & live ops demo data (M8). Wireframe pages 236–282 and 339. Replace with the orders API. */
import { CUSTOMERS } from './customers';
import { DRIVERS, type Driver } from './drivers';
import { VENDORS, type Vendor } from './vendors';

export type Service = 'restaurant' | 'grocery' | 'pharmacy';
export type OrderTab = Service | 'parcel';
export type Stage = 'new' | 'ongoing' | 'completed';
export type PayMethod = 'Card' | 'Cash' | 'UPI' | 'Net-banking' | 'Wallet';
export const PAY_METHODS: PayMethod[] = ['Card', 'Cash', 'UPI', 'Net-banking', 'Wallet'];
export const PLACED_BY = ['User', 'Vendor', 'Admin'] as const;
export type PlacedBy = (typeof PLACED_BY)[number];

/** Store order life-cycle, in order (page 242). */
export const STORE_FLOW = ['Pending', 'Accepted', 'Preparing', 'Handover', 'Out for Delivery', 'Delivered'] as const;
export type StoreStatus = (typeof STORE_FLOW)[number] | 'Cancelled' | 'Rejected';
export const PARCEL_FLOW = ['Pending', 'Accepted', 'Arrived', 'Picked', 'Delivered'] as const;
export type ParcelStatus = (typeof PARCEL_FLOW)[number] | 'Cancelled';

/** Labels on the tracking timeline (page 242) for each status. */
export const STEP_LABEL: Record<string, string> = {
  Pending: 'Placed Order', Accepted: 'Accepted Order', Preparing: 'Processing', Handover: 'Handover', 'Out for Delivery': 'Out for Delivery', Delivered: 'Delivered',
  Arrived: 'Driver arrived at pickup', Picked: 'Parcel picked up',
};

export const REJECT_REASONS = ['Item not available', 'Store is closing soon', 'Too many orders right now', 'Delivery address out of range'];
export const SCHEDULE_CANCEL_REASONS = ['Not required anymore', 'Moving to another address', 'Found a better price', 'Quality issues'];
export const SCHEDULE_TYPES = ['One Time', 'Daily', 'Weekly', 'Monthly'] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];

export interface Line {
  name: string;
  qty: number;
  price: number; // per unit, incl. size
  pack?: string; // "10 Tablets", "Half"
  extras?: { name: string; price: number }[];
  rx?: boolean; // needs prescription
}
export interface Bill {
  itemTotal: number;
  container: number;
  km: number;
  deliveryFee: number;
  gst: number;
  rainSurge: number;
  tip: number;
  discount: number;
}
export interface Step {
  status: string;
  at: string;
}
export interface Refund {
  amount: number;
  to: 'Source account' | 'Wallet';
  reason: string;
  on: string;
}

export interface StoreOrder {
  id: string; // order id
  txn: string;
  service: Service;
  stage: Stage;
  status: StoreStatus;
  orderType: 'Home delivery' | 'Take away';
  when: 'Deliver now' | 'Schedule order';
  time?: string; // for schedule orders
  placedOn: string; // dd/mm/yyyy at hh:mmAM
  placedBy: PlacedBy;
  vendorId: string;
  store: string;
  storeAddress: string;
  customer: string;
  customerPhone: string;
  customerAddress: string;
  lines: Line[];
  bill: Bill;
  commission: number;
  method: PayMethod;
  driverId?: string;
  driverName?: string;
  prepTime?: number;
  eta: number; // mins
  timeline: Step[];
  reason?: string;
  refund?: Refund;
  prescription?: string[];
  instruction?: string;
}

export interface ParcelOrder {
  id: string;
  txn: string;
  stage: Stage;
  status: ParcelStatus;
  placedOn: string;
  placedBy: string; // customer
  customerPhone: string;
  pickup: string;
  pickupAt: string;
  drop: string;
  goodType: string;
  vehicle: string;
  bill: Bill;
  method: PayMethod;
  driverId?: string;
  driverName?: string;
  eta: number;
  timeline: Step[];
  reason?: string;
  refund?: Refund;
}

export interface PastOrder {
  id: string;
  txn: string;
  at: string;
  lines: Line[];
  bill: Bill;
  commission: number;
  driverName: string;
  status: 'Delivered' | 'Cancelled' | 'Rejected';
  reason?: string;
  refund?: Refund;
}

export interface ScheduleOrder {
  id: string;
  txn: string;
  service: 'grocery' | 'pharmacy';
  stage: Stage;
  status: StoreStatus;
  placedOn: string;
  placedBy: 'User' | 'Admin';
  vendorId: string;
  store: string;
  storeAddress: string;
  customer: string;
  customerAddress: string;
  scheduleType: ScheduleType;
  day?: string; // Weekly: weekday · Monthly: date · One Time: dd/mm/yyyy
  time: string; // 08:00 AM
  lines: Line[];
  bill: Bill;
  commission: number;
  method: PayMethod;
  driverName?: string;
  prepTime?: number;
  eta: number;
  timeline: Step[];
  past: PastOrder[];
  cancelledOn?: string;
  cancelReason?: string;
  prescription?: string[];
}

export interface OrderSettings {
  acceptMins: number;
  autoReject: boolean;
}
export const DEFAULT_SETTINGS: Record<OrderTab, OrderSettings> = {
  restaurant: { acceptMins: 5, autoReject: true },
  grocery: { acceptMins: 10, autoReject: true },
  pharmacy: { acceptMins: 10, autoReject: false },
  parcel: { acceptMins: 3, autoReject: true },
};

/* ------------------------------- helpers -------------------------------- */

const pad = (n: number) => String(n).padStart(2, '0');
export const payable = (b: Bill) => b.itemTotal + b.container + b.deliveryFee + b.gst + b.rainSurge + b.tip - b.discount;
export const lineTotal = (l: Line) => (l.price + (l.extras ?? []).reduce((t, e) => t + e.price, 0)) * l.qty;
export const itemsLabel = (lines: Line[]) => `${lines.reduce((n, l) => n + l.qty, 0)} items`;
export const SERVICE_LABEL: Record<OrderTab, string> = { restaurant: 'Restaurant', grocery: 'Grocery', pharmacy: 'Pharmacy', parcel: 'Parcel' };

/** "21/02/2025 at 07:00PM" style stamps (same as the rest of the panel). */
export const stamp = (day: number, month: number, mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${pad(day)}/${pad(month)}/2025 at ${pad(((h + 11) % 12) + 1)}:${pad(m)}${h >= 12 ? 'PM' : 'AM'}`;
};
export const nowStampFull = () => {
  const d = new Date();
  const h = d.getHours();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} at ${pad(((h + 11) % 12) + 1)}:${pad(d.getMinutes())}${h >= 12 ? 'PM' : 'AM'}`;
};
export const clock = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  return `${pad(((h + 11) % 12) + 1)}:${pad(mins % 60)} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const scheduleLabel = (o: Pick<ScheduleOrder, 'scheduleType' | 'day'>) => `${o.scheduleType}${o.day ? ` · ${o.day}` : ''}`;

export const storeAddress = (v: Vendor) => `${v.store.address1}, ${v.store.address2}`;

export function makeBill(service: OrderTab, itemTotal: number, delivery: boolean, seed: number): Bill {
  const km = delivery ? 2 + (seed % 5) : 0;
  return {
    itemTotal,
    container: service === 'restaurant' ? 20 : 0,
    km,
    deliveryFee: delivery ? 15 + km * 5 : 0,
    gst: Math.round(itemTotal * (service === 'restaurant' ? 0.05 : service === 'grocery' ? 0.1 : 0.12)),
    rainSurge: seed % 4 === 1 ? 12 : 0,
    tip: delivery && seed % 3 === 0 ? 20 : 0,
    discount: seed % 2 === 0 ? Math.min(125, Math.round(itemTotal * 0.1)) : 0,
  };
}

/** Timeline stamps up to (and including) the given status. */
export function timelineTo(flow: readonly string[], status: string, start: number, day: number, month: number): Step[] {
  const upto = flow.indexOf(status);
  return flow.slice(0, Math.max(upto, 0) + 1).map((s, i) => ({ status: s, at: stamp(day, month, start + i * 7) }));
}

function linesFor(v: Vendor, seed: number): Line[] {
  if (v.kind === 'restaurant') {
    const items = v.items.filter((x) => !x.outOfStock);
    return [0, 1, 2].slice(0, 1 + (seed % 3)).map((k) => {
      const it = items[(seed + k * 2) % items.length];
      const size = it.sizes[(seed + k) % 2 === 0 ? 1 : 0];
      return {
        name: it.name,
        qty: 1 + ((seed + k) % 2),
        price: size.price,
        pack: size.name,
        extras: k === 0 && seed % 2 === 0 ? [{ name: 'Extra Dip', price: 29 }] : undefined,
      };
    });
  }
  const prods = v.products.filter((p) => !p.outOfStock);
  return [0, 1, 2].slice(0, 1 + ((seed + 1) % 3)).map((k) => {
    const p = prods[(seed + k) % prods.length];
    return { name: p.name, qty: 1 + ((seed + k) % 3), price: p.discounted, pack: `${p.quantity} ${p.unit}`, rx: !!p.prescription };
  });
}

const sumLines = (lines: Line[]) => lines.reduce((t, l) => t + lineTotal(l), 0);
const commissionFor = (service: Service, itemTotal: number) => Math.round(itemTotal * (service === 'restaurant' ? 0.15 : service === 'grocery' ? 0.1 : 0.08));

const fleetDrivers = (parcel: boolean): Driver[] => DRIVERS.filter((d) => d.status === 'approved' && d.active && (parcel ? d.service === 'Parcel' : d.service !== 'Parcel'));
export const driverName = (d: Driver) => `${d.first} ${d.last}`;

/* -------------------------------- seeds --------------------------------- */

const ONGOING: StoreStatus[] = ['Accepted', 'Preparing', 'Handover', 'Out for Delivery', 'Preparing', 'Accepted'];
const DONE: StoreStatus[] = ['Delivered', 'Delivered', 'Cancelled', 'Delivered', 'Rejected', 'Delivered'];
const DONE_REASON: Record<string, string> = { Cancelled: 'Placed by mistake', Rejected: 'Item not available' };

function storeOrders(service: Service, base: number): StoreOrder[] {
  const vendors = VENDORS.filter((v) => v.kind === service && v.status === 'approved');
  const drivers = fleetDrivers(false);
  const stages: [Stage, StoreStatus][] = [
    ...['Pending', 'Pending', 'Pending', 'Pending'].map((s) => ['new', s] as [Stage, StoreStatus]),
    ...ONGOING.map((s) => ['ongoing', s] as [Stage, StoreStatus]),
    ...DONE.map((s) => ['completed', s] as [Stage, StoreStatus]),
  ];
  return stages.map(([stage, status], i) => {
    const seed = base + i;
    const v = vendors[i % vendors.length];
    const c = CUSTOMERS[(i * 3 + base) % CUSTOMERS.length];
    const lines = linesFor(v, seed);
    const takeAway = service === 'restaurant' && i % 4 === 1;
    const itemTotal = sumLines(lines);
    const day = 1 + ((i * 2 + base) % 27);
    const month = 2 + (i % 3);
    const start = 9 * 60 + ((i * 47) % 660);
    const driver = takeAway || status === 'Pending' || status === 'Rejected' || status === 'Accepted' && i % 2 === 0 ? undefined : drivers[(i + base) % drivers.length];
    const flowTo = status === 'Cancelled' || status === 'Rejected' ? 'Accepted' : status;
    const timeline = status === 'Rejected' ? timelineTo(STORE_FLOW, 'Pending', start, day, month) : timelineTo(STORE_FLOW, flowTo, start, day, month);
    if (status === 'Cancelled' || status === 'Rejected') timeline.push({ status, at: stamp(day, month, start + 15) });
    return {
      id: `#${78900 + base * 10 + i}`,
      txn: `#T${23800 + base * 10 + i}`,
      service,
      stage,
      status,
      orderType: takeAway ? 'Take away' : 'Home delivery',
      when: i % 5 === 2 ? 'Schedule order' : 'Deliver now',
      time: i % 5 === 2 ? '08:00 PM' : undefined,
      placedOn: stamp(day, month, start),
      placedBy: PLACED_BY[i % 7 === 3 ? 2 : i % 6 === 5 ? 1 : 0],
      vendorId: v.id,
      store: v.store.name,
      storeAddress: storeAddress(v),
      customer: c.name,
      customerPhone: c.phone,
      customerAddress: `${c.addresses[0]?.address ?? 'B-302, 1st floor'}, ${c.addresses[0]?.city ?? 'Noida'}`,
      lines,
      bill: makeBill(service, itemTotal, !takeAway, seed),
      commission: commissionFor(service, itemTotal),
      method: PAY_METHODS[(i + base) % PAY_METHODS.length],
      driverId: driver?.id,
      driverName: driver ? driverName(driver) : undefined,
      prepTime: status === 'Pending' ? undefined : 15 + (i % 3) * 5,
      eta: 25 + (i % 4) * 5,
      timeline,
      reason: DONE_REASON[status],
      prescription: service === 'pharmacy' && lines.some((l) => l.rx) ? ['Prescription page 1.jpg', 'Prescription page 2.jpg'] : undefined,
    };
  });
}

const PICKUPS = ['B-302, 1st floor, Sector 63, Noida', 'A-14, Sector 18, Noida', 'Tower 4, DLF Phase 3, Gurugram', 'Shop 21, Lajpat Nagar II, Delhi'];
const DROPS = ['C-102, 1st floor, Sector 69, Noida', 'H-55, Sector 62, Noida', 'Cyber Hub, DLF Phase 2, Gurugram', 'N-Block, Connaught Place, Delhi'];
const GOODS = ['Documents', 'Keys', 'Electronics', 'Medicines', 'Documents', 'Furniture'];
const P_ONGOING: ParcelStatus[] = ['Accepted', 'Arrived', 'Picked', 'Accepted', 'Picked'];
const P_DONE: ParcelStatus[] = ['Delivered', 'Cancelled', 'Delivered', 'Delivered', 'Delivered'];

function parcels(): ParcelOrder[] {
  const drivers = fleetDrivers(true);
  const stages: [Stage, ParcelStatus][] = [
    ...['Pending', 'Pending', 'Pending', 'Pending'].map((s) => ['new', s] as [Stage, ParcelStatus]),
    ...P_ONGOING.map((s) => ['ongoing', s] as [Stage, ParcelStatus]),
    ...P_DONE.map((s) => ['completed', s] as [Stage, ParcelStatus]),
  ];
  return stages.map(([stage, status], i) => {
    const c = CUSTOMERS[(i * 5 + 2) % CUSTOMERS.length];
    const d = drivers[i % drivers.length];
    const goods = GOODS[i % GOODS.length];
    const day = 2 + ((i * 3) % 26);
    const month = 2 + (i % 3);
    const start = 8 * 60 + ((i * 53) % 700);
    const amount = 80 + (i % 5) * 22;
    const timeline = timelineTo(PARCEL_FLOW, status === 'Cancelled' ? 'Accepted' : status, start, day, month);
    if (status === 'Cancelled') timeline.push({ status, at: stamp(day, month, start + 12) });
    return {
      id: `#P${5360 + i}`,
      txn: `#T${25260 + i}`,
      stage,
      status,
      placedOn: stamp(day, month, start),
      placedBy: c.name,
      customerPhone: c.phone,
      pickup: PICKUPS[i % PICKUPS.length],
      pickupAt: stamp(day, month, start + 60),
      drop: DROPS[(i + 1) % DROPS.length],
      goodType: goods,
      vehicle: goods === 'Furniture' ? 'Mini Truck' : goods === 'Electronics' ? 'Three wheeler' : 'Bike',
      bill: { itemTotal: amount, container: 0, km: 3 + (i % 6), deliveryFee: 0, gst: Math.round(amount * 0.05), rainSurge: i % 4 === 2 ? 15 : 0, tip: 0, discount: i % 3 === 0 ? 10 : 0 },
      method: PAY_METHODS[i % PAY_METHODS.length],
      driverId: status === 'Pending' ? undefined : d.id,
      driverName: status === 'Pending' ? undefined : driverName(d),
      eta: 30 + (i % 3) * 10,
      timeline,
      reason: status === 'Cancelled' ? 'Placed by mistake' : undefined,
    };
  });
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function schedules(service: 'grocery' | 'pharmacy', base: number): ScheduleOrder[] {
  const vendors = VENDORS.filter((v) => v.kind === service && v.status === 'approved');
  const drivers = fleetDrivers(false);
  const stages: [Stage, StoreStatus][] = [
    ...['Pending', 'Pending', 'Pending'].map((s) => ['new', s] as [Stage, StoreStatus]),
    ...(['Accepted', 'Preparing', 'Handover', 'Out for Delivery', 'Accepted'] as StoreStatus[]).map((s) => ['ongoing', s] as [Stage, StoreStatus]),
    ...(['Cancelled', 'Cancelled', 'Cancelled', 'Cancelled'] as StoreStatus[]).map((s) => ['completed', s] as [Stage, StoreStatus]),
  ];
  return stages.map(([stage, status], i) => {
    const seed = base + i;
    const v = vendors[(i + 2) % vendors.length];
    const c = CUSTOMERS[(i * 7 + base) % CUSTOMERS.length];
    const lines = linesFor(v, seed);
    const itemTotal = sumLines(lines);
    const day = 1 + ((i * 3 + base) % 27);
    const month = 1 + (i % 3);
    const start = 7 * 60 + ((i * 31) % 300);
    const type = SCHEDULE_TYPES[(i % 3) + 1 === 3 && i % 2 ? 0 : (i % 3) + 1];
    const d = drivers[(i + base) % drivers.length];
    const bill = makeBill(service, itemTotal, true, seed);
    const pastCount = stage === 'new' ? 0 : 3 + (i % 4);
    const past: PastOrder[] = Array.from({ length: pastCount }, (_, k) => {
      const st: PastOrder['status'] = k % 5 === 3 ? 'Cancelled' : k % 7 === 5 ? 'Rejected' : 'Delivered';
      return {
        id: `#${88100 + seed * 10 + k}`,
        txn: `#T${33100 + seed * 10 + k}`,
        at: stamp(Math.min(28, day + k), month, start + 60),
        lines,
        bill,
        commission: commissionFor(service, itemTotal),
        driverName: driverName(drivers[(k + i) % drivers.length]),
        status: st,
        reason: st === 'Cancelled' ? 'Customer was not at home' : st === 'Rejected' ? 'Item not available' : undefined,
      };
    });
    const timeline = timelineTo(STORE_FLOW, status === 'Cancelled' ? 'Delivered' : status, start, day, month);
    return {
      id: `#S${78920 + base * 10 + i}`,
      txn: `#T${43820 + base * 10 + i}`,
      service,
      stage,
      status,
      placedOn: stamp(day, month, start - 600),
      placedBy: i % 4 === 3 ? 'Admin' : 'User',
      vendorId: v.id,
      store: v.store.name,
      storeAddress: storeAddress(v),
      customer: c.name,
      customerAddress: `${c.addresses[0]?.address ?? 'B-302, 1st floor'}, ${c.addresses[0]?.city ?? 'Noida'}`,
      scheduleType: type,
      day: type === 'Weekly' ? WEEKDAYS[i % 7] : type === 'Monthly' ? `${5 + (i % 20)}th of month` : type === 'One Time' ? `${pad(day)}/${pad(month + 1)}/2025` : undefined,
      time: clock(start + 60),
      lines,
      bill,
      commission: commissionFor(service, itemTotal),
      method: PAY_METHODS[(i + base) % PAY_METHODS.length],
      driverName: status === 'Pending' || status === 'Accepted' ? undefined : driverName(d),
      prepTime: status === 'Pending' ? undefined : 20,
      eta: 30,
      timeline,
      past,
      cancelledOn: status === 'Cancelled' ? stamp(Math.min(28, day + 6), month, start) : undefined,
      cancelReason: status === 'Cancelled' ? SCHEDULE_CANCEL_REASONS[i % SCHEDULE_CANCEL_REASONS.length] : undefined,
      prescription: service === 'pharmacy' && lines.some((l) => l.rx) ? ['Prescription page 1.jpg'] : undefined,
    };
  });
}

export const STORE_ORDERS: StoreOrder[] = [...storeOrders('restaurant', 1), ...storeOrders('grocery', 3), ...storeOrders('pharmacy', 5)];
export const PARCELS: ParcelOrder[] = parcels();
export const SCHEDULES: ScheduleOrder[] = [...schedules('grocery', 2), ...schedules('pharmacy', 4)];
