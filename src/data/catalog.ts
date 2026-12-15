/* Catalogue & pricing demo data (wireframe pages 130–149, 164–182, 215). Replace with the catalogue / pricing APIs. */
import { VENDORS, type VendorKind } from './vendors';

export type StoreKind = VendorKind; // 'restaurant' | 'grocery' | 'pharmacy'
export const KIND_LABEL: Record<StoreKind, string> = { restaurant: 'Restaurant', grocery: 'Grocery', pharmacy: 'Pharmacy' };

export interface MasterCategory {
  id: string;
  kind: StoreKind;
  name: string;
  image?: string;
  items: number;
  orders: number;
}
export interface MasterSub {
  id: string;
  catId: string;
  name: string;
  image?: string;
  items: number;
  orders: number;
}
export interface Featured {
  id: string;
  kind: StoreKind;
  catId: string;
}

export interface VehicleType {
  id: string;
  name: string;
  service: 'Food, Grocery & Pharmacy' | 'Parcel';
  weight?: string;
  box?: string;
}
export const BOX_TYPES = ['Small', 'Medium', 'Large', 'Oversized'];
export interface GoodType {
  id: string;
  name: string;
  box: string;
  size: string;
  weight: string;
  handling: string;
  vehicleIds: string[];
}
export interface Restricted {
  id: string;
  name: string;
}

/** Time window like "10:00 PM" → "06:00 AM". */
export interface Window {
  perKm: number;
  from: string;
  to: string;
}
export interface Fare {
  id: string;
  kind: 'store' | 'parcel';
  areaId: string;
  vehicleId?: string;
  goodId?: string;
  baseFare: number;
  baseDuration: number; // km covered by the base fare
  perKm: number;
  rainPerKm: number;
  night: Window;
  cancelPerMin: number;
  cancelAfter: number; // mins
  waitingPerMin?: number;
  waitingAfter?: number;
  peak: Window;
  weights?: { upto: number; perKm: number }[];
  urgentPerKm?: number;
  driverPct: number;
}

export interface ProductDetail {
  name: string;
  qty?: string;
  price: number;
  discounted: number;
  sku: string;
  brand?: string;
  diet?: string;
  prepTime?: number;
  nutrition?: string;
  drugInfo?: string;
  description: string;
}
export interface ProductRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorKind: StoreKind;
  store: string;
  category: string;
  sub?: string;
  item: ProductDetail;
  addedOn: string;
  status: 'pending' | 'approved' | 'rejected';
  sales: number;
  available: boolean;
  rejectedOn?: string;
  reason?: string;
}
export interface DeleteRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorKind: StoreKind;
  store: string;
  category: string;
  sub?: string;
  item: ProductDetail;
  requestedOn: string;
  status: 'pending' | 'approved';
  approvedOn?: string;
}

export interface CommissionRule {
  type: 'Percentage' | 'Fixed';
  value: number;
  gst: number;
  containerCharge?: number;
  vat?: number;
  platformFee?: number;
}
export type CommissionSettings = Record<StoreKind, CommissionRule>;

/* ----------------------------------- Seeds ---------------------------------- */

const cat = (id: string, kind: StoreKind, name: string, items: number, orders: number): MasterCategory => ({ id, kind, name, items, orders });

export const MASTER_CATS: MasterCategory[] = [
  cat('mc1', 'restaurant', 'Chinese', 101, 210),
  cat('mc2', 'restaurant', 'Mexican', 86, 120),
  cat('mc3', 'restaurant', 'Biryani', 74, 180),
  cat('mc4', 'restaurant', 'Sandwiches', 52, 95),
  cat('mc5', 'restaurant', 'Noodles', 40, 20),
  cat('mc6', 'restaurant', 'Pizza', 120, 160),
  cat('mg1', 'grocery', 'Daily needs', 230, 540),
  cat('mg2', 'grocery', 'Milk Products', 80, 320),
  cat('mg3', 'grocery', 'Drinks', 64, 150),
  cat('mg4', 'grocery', 'Snacks', 95, 60),
  cat('mp1', 'pharmacy', 'Tablets', 310, 420),
  cat('mp2', 'pharmacy', 'Insulin', 25, 40),
  cat('mp3', 'pharmacy', 'Syrup', 70, 110),
  cat('mp4', 'pharmacy', 'Baby Products', 45, 95),
];

export const MASTER_SUBS: MasterSub[] = [
  { id: 'ms1', catId: 'mg1', name: 'Breads', items: 28, orders: 83 },
  { id: 'ms2', catId: 'mg1', name: 'Salt', items: 12, orders: 128 },
  { id: 'ms3', catId: 'mg1', name: 'Maggi', items: 18, orders: 64 },
  { id: 'ms4', catId: 'mg2', name: 'Milk', items: 20, orders: 210 },
  { id: 'ms5', catId: 'mg3', name: 'Coke', items: 14, orders: 90 },
  { id: 'ms6', catId: 'mp1', name: 'Fever', items: 40, orders: 190 },
  { id: 'ms7', catId: 'mp1', name: 'BP', items: 35, orders: 120 },
  { id: 'ms8', catId: 'mp3', name: 'Cough', items: 22, orders: 70 },
];

export const FEATURED: Featured[] = [
  { id: 'f1', kind: 'restaurant', catId: 'mc1' },
  { id: 'f2', kind: 'pharmacy', catId: 'mp1' },
  { id: 'f3', kind: 'restaurant', catId: 'mc3' },
  { id: 'f4', kind: 'grocery', catId: 'mg1' },
];

export const VEHICLE_TYPES: VehicleType[] = [
  { id: 'v1', name: 'Bike', service: 'Food, Grocery & Pharmacy' },
  { id: 'v2', name: 'Three wheeler', service: 'Parcel', weight: 'Upto 10kgs', box: '5x10' },
  { id: 'v3', name: 'Mini Truck', service: 'Parcel', weight: 'Upto 500kgs', box: '8x12' },
  { id: 'v4', name: 'Scooty', service: 'Food, Grocery & Pharmacy' },
];

export const GOODS: GoodType[] = [
  { id: 'g1', name: 'Keys', box: 'Small', size: '2x3', weight: 'Upto 1Kg', handling: 'Fragile', vehicleIds: ['v1', 'v4'] },
  { id: 'g2', name: 'Documents', box: 'Small', size: '2x3', weight: 'Upto 1Kg', handling: 'Keep dry', vehicleIds: ['v1', 'v4'] },
  { id: 'g3', name: 'Electronics', box: 'Medium', size: '4x6', weight: 'Upto 5Kg', handling: 'Fragile', vehicleIds: ['v2', 'v3'] },
  { id: 'g4', name: 'Medicines', box: 'Small', size: '2x3', weight: 'Upto 1Kg', handling: 'Keep cool', vehicleIds: ['v1'] },
  { id: 'g5', name: 'Furniture', box: 'Oversized', size: '10x20', weight: 'Upto 200Kg', handling: 'Two-person lift', vehicleIds: ['v3'] },
];

export const RESTRICTED: Restricted[] = ['Alcohol', 'Smoking substances', 'Drugs', 'Pets', 'Weapons'].map((name, i) => ({ id: `r${i + 1}`, name }));

const W = (perKm: number, from: string, to: string): Window => ({ perKm, from, to });
export const FARES: Fare[] = [
  { id: 'fa1', kind: 'store', areaId: 'a1', baseFare: 12, baseDuration: 2, perKm: 20, rainPerKm: 25, night: W(30, '10:00 PM', '06:00 AM'), cancelPerMin: 2, cancelAfter: 5, peak: W(28, '07:00 PM', '10:00 PM'), driverPct: 10 },
  { id: 'fa2', kind: 'store', areaId: 'a2', baseFare: 15, baseDuration: 2, perKm: 18, rainPerKm: 22, night: W(28, '11:00 PM', '06:00 AM'), cancelPerMin: 2, cancelAfter: 5, peak: W(25, '12:00 PM', '02:00 PM'), driverPct: 12 },
  { id: 'fa3', kind: 'store', areaId: 'a3', baseFare: 20, baseDuration: 3, perKm: 22, rainPerKm: 30, night: W(32, '10:00 PM', '06:00 AM'), cancelPerMin: 3, cancelAfter: 5, peak: W(30, '07:00 PM', '10:00 PM'), driverPct: 10 },
  {
    id: 'fa4', kind: 'parcel', areaId: 'a1', vehicleId: 'v1', goodId: 'g1', baseFare: 12, baseDuration: 2, perKm: 20, rainPerKm: 25, night: W(30, '10:00 PM', '06:00 AM'),
    cancelPerMin: 2, cancelAfter: 5, waitingPerMin: 1, waitingAfter: 10, peak: W(28, '07:00 PM', '10:00 PM'), weights: [{ upto: 10, perKm: 5 }, { upto: 20, perKm: 8 }], urgentPerKm: 15, driverPct: 10,
  },
  {
    id: 'fa5', kind: 'parcel', areaId: 'a2', vehicleId: 'v3', goodId: 'g5', baseFare: 150, baseDuration: 3, perKm: 40, rainPerKm: 50, night: W(55, '10:00 PM', '06:00 AM'),
    cancelPerMin: 5, cancelAfter: 10, waitingPerMin: 3, waitingAfter: 15, peak: W(50, '08:00 AM', '11:00 AM'), weights: [{ upto: 100, perKm: 10 }, { upto: 200, perKm: 18 }], urgentPerKm: 30, driverPct: 15,
  },
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Builds the product-approval queue from the demo vendors' own catalogue items. */
function seedProducts(): { products: ProductRequest[]; deletes: DeleteRequest[] } {
  const products: ProductRequest[] = [];
  const deletes: DeleteRequest[] = [];
  const approved = VENDORS.filter((v) => v.status === 'approved');
  let n = 0;
  const push = (v: (typeof VENDORS)[number], category: string, sub: string | undefined, item: ProductDetail) => {
    const k = n++;
    const status: ProductRequest['status'] = k % 5 === 0 ? 'rejected' : k % 2 === 0 ? 'approved' : 'pending';
    products.push({
      id: `pr${k}`, vendorId: v.id, vendorName: `${v.owner.first} ${v.owner.last}`, vendorKind: v.kind, store: v.store.name, category, sub, item,
      addedOn: `${pad(10 + (k % 18))}/02/25`, status, sales: 400 + ((k * 397) % 2400), available: k % 7 !== 3,
      rejectedOn: status === 'rejected' ? `${pad(12 + (k % 15))}/02/25` : undefined,
      reason: status === 'rejected' ? (k % 2 ? 'Product images are blurry. Upload clear photos on a plain background.' : 'MRP and SKU number do not match the brand listing.') : undefined,
    });
    if (k % 4 === 1) deletes.push({ id: `dr${k}`, vendorId: v.id, vendorName: `${v.owner.first} ${v.owner.last}`, vendorKind: v.kind, store: v.store.name, category, sub, item, requestedOn: `${pad(14 + (k % 12))}/02/25`, status: k % 8 === 1 ? 'approved' : 'pending', approvedOn: k % 8 === 1 ? `${pad(16 + (k % 10))}/02/25` : undefined });
  };
  approved.filter((v) => v.kind === 'restaurant').slice(0, 3).forEach((v) =>
    v.items.slice(0, 3).forEach((i) => push(v, v.categories.find((c) => c.id === i.catId)?.name ?? '—', undefined, { name: `${i.name} (${i.type})`, price: i.price, discounted: i.discounted, sku: i.sku, prepTime: i.prepTime, diet: i.type, description: i.description })),
  );
  approved.filter((v) => v.kind !== 'restaurant').slice(0, 6).forEach((v) =>
    v.products.slice(0, 3).forEach((p) => {
      const sub = v.subCategories.find((s) => s.id === p.subId);
      push(v, v.categories.find((c) => c.id === sub?.catId)?.name ?? '—', sub?.name, {
        name: p.name, qty: `${p.quantity} ${p.unit}`, price: p.price, discounted: p.discounted, sku: p.sku, brand: p.brand, diet: p.diet, nutrition: p.nutrition, drugInfo: p.drugInfo, description: p.description,
      });
    }),
  );
  return { products, deletes };
}

const seeded = seedProducts();
export const PRODUCT_REQUESTS = seeded.products;
export const DELETE_REQUESTS = seeded.deletes;

export const COMMISSION: CommissionSettings = {
  restaurant: { type: 'Percentage', value: 15, gst: 5, containerCharge: 20, vat: 0, platformFee: 10 },
  grocery: { type: 'Percentage', value: 10, gst: 10 },
  pharmacy: { type: 'Percentage', value: 8, gst: 12 },
};

/** Most / least popular tag by total orders within a vendor type (page 130). */
export const popularity = (c: { orders: number }, all: { orders: number }[]) => {
  if (all.length < 2) return null;
  const max = Math.max(...all.map((x) => x.orders));
  const min = Math.min(...all.map((x) => x.orders));
  if (c.orders === max) return 'Most Popular';
  if (c.orders === min) return 'Least Popular';
  return null;
};
