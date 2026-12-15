/* Marketing & engagement demo data (M9). Wireframe pages 183–224, 283, 297–300, 320–323, 333–338, 377–393. */
import { CUSTOMERS } from './customers';
import { VENDORS, vendorName, type Vendor, type VendorKind } from './vendors';

export type Kind = VendorKind;
export const KIND_NAME: Record<Kind, string> = { restaurant: 'Restaurant', grocery: 'Grocery', pharmacy: 'Pharmacy' };
export const KIND_BY_NAME: Record<string, Kind> = { Restaurant: 'restaurant', Grocery: 'grocery', Pharmacy: 'pharmacy', 'Pharmacy Stores': 'pharmacy', 'Grocery Stores': 'grocery' };

const pad = (n: number) => String(n).padStart(2, '0');
const d = (day: number, month: number, year = 2026) => `${pad(day)}/${pad(month)}/${year}`;

/** dd/mm/yyyy → yyyymmdd, NaN when incomplete. */
export const ymd = (s?: string) => {
  const m = s?.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? Number(m[3] + m[2] + m[1]) : NaN;
};
export const today = () => {
  const n = new Date();
  return `${pad(n.getDate())}/${pad(n.getMonth() + 1)}/${n.getFullYear()}`;
};
/** True once the end date has passed. */
export const isExpired = (to: string) => ymd(to) < ymd(today());
export const isValidDate = (s: string) => {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const dt = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return dt.getDate() === Number(m[1]) && dt.getMonth() === Number(m[2]) - 1;
};
export const PAYMENT_SCOPES = ['All', 'Cards only', 'Wallet Only', 'UPI Only'] as const;

/* --------------------------------- coupons --------------------------------- */

export interface Coupon {
  id: string;
  createdBy: 'Admin' | 'Vendor';
  kind: Kind;
  vendorIds: string[]; // vendor-made: one vendor; admin-made: the selected vendors
  areaIds: string[];
  name: string;
  code: string;
  type: 'Public' | 'Private';
  discountType: 'Percentage' | 'Fixed amount';
  value: number;
  bears: 'Admin' | 'Vendor';
  forAll: boolean;
  products: string[];
  minValue: number;
  usageLimit: number;
  maxDiscount: number;
  from: string;
  to: string;
  payment: (typeof PAYMENT_SCOPES)[number];
  description: string;
  terms: string;
  addedOn: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectedOn?: string;
  reason?: string;
  used: number;
  active: boolean;
}

const approved = (k: Kind) => VENDORS.filter((v) => v.kind === k && v.status === 'approved');
export const productNames = (v: Vendor) => (v.kind === 'restaurant' ? v.items.map((i) => i.name) : v.products.map((p) => p.name));

const COUPON_NAMES = [['Get 50% off', 'SAVE50', 50, 'Percentage'], ['Flat ₹100 off', 'FLAT100', 100, 'Fixed amount'], ['Weekend 20%', 'WKND20', 20, 'Percentage'], ['First bite 30%', 'FIRST30', 30, 'Percentage'], ['Flat ₹75 off', 'FLAT75', 75, 'Fixed amount']] as const;

function coupons(): Coupon[] {
  const out: Coupon[] = [];
  const kinds: Kind[] = ['restaurant', 'grocery', 'pharmacy'];
  let n = 0;
  const statuses: Coupon['status'][] = ['pending', 'pending', 'approved', 'approved', 'approved', 'rejected', 'approved'];
  for (const k of kinds)
    statuses.forEach((status, i) => {
      const vs = approved(k);
      const v = vs[(i + n) % vs.length];
      const [name, code, value, dt] = COUPON_NAMES[(i + n) % COUPON_NAMES.length];
      const admin = status === 'approved' && i % 3 === 0;
      const expired = i === 6;
      n++;
      out.push({
        id: `cp${n}`,
        createdBy: admin ? 'Admin' : 'Vendor',
        kind: k,
        vendorIds: admin ? vs.slice(0, 3).map((x) => x.id) : [v.id],
        areaIds: admin ? ['a1', 'a2'] : [v.areaId],
        name, code: `${code}${n}`, type: i % 2 ? 'Private' : 'Public', discountType: dt, value,
        bears: admin ? 'Admin' : 'Vendor',
        forAll: i % 4 !== 1,
        products: i % 4 === 1 ? productNames(v).slice(0, 2) : [],
        minValue: 199 + (i % 3) * 150, usageLimit: 1 + (i % 3), maxDiscount: dt === 'Percentage' ? 100 + (i % 3) * 50 : value,
        from: expired ? d(1, 10, 2026) : d(1, 12),
        to: expired ? d(30, 11, 2026) : d(10 + i * 3, 1, 2027),
        payment: admin ? 'Cards only' : 'All',
        description: `${name} on ${KIND_NAME[k].toLowerCase()} orders. Valid once per order and cannot be combined with other coupons.`,
        terms: 'Applicable on the order value before taxes and delivery fee. The platform may withdraw the coupon at any time.',
        addedOn: d(20 + (i % 8), 11),
        status,
        rejectedOn: status === 'rejected' ? d(28, 11) : undefined,
        reason: status === 'rejected' ? 'Discount is higher than the allowed 40% for vendor-funded coupons.' : undefined,
        used: status === 'approved' ? 40 + ((i * 37 + n) % 200) : 0,
        active: true,
      });
    });
  return out;
}

/* ------------------------------ offers & sales ------------------------------ */

export interface Enrollment {
  vendorId: string;
  addedOn: string;
  products: string[];
  revenue: number;
}
export interface Offer {
  id: string;
  areaIds: string[];
  name: string;
  description: string;
  discountType: 'Percentage' | 'Free Delivery' | 'Buy X Get Y';
  value: number;
  buyQty?: number;
  buyCat?: string;
  getQty?: number;
  getCat?: string;
  minOrder: number;
  criteria: 'First order' | 'Every Order';
  from: string;
  to: string;
  kind: Kind;
  vendorIds: string[];
  addedOn: string;
  enrolled: Enrollment[];
}
export const offerValue = (o: Offer) => (o.discountType === 'Percentage' ? `${o.value}%` : o.discountType === 'Free Delivery' ? 'Free delivery' : `Buy ${o.buyQty} Get ${o.getQty}`);

export interface FlashSale {
  id: string;
  areaIds: string[];
  kind: Kind;
  addBy: 'Admin' | 'Both';
  vendorIds: string[];
  discount: number;
  bears: 'Admin' | 'Vendor';
  minValue: number;
  from: string;
  to: string;
  timeFrom: string;
  timeTo: string;
  description: string;
  addedOn: string;
  enrolled: Enrollment[];
}

const enroll = (vs: Vendor[], n: number, seed: number): Enrollment[] =>
  vs.slice(0, n).map((v, i) => ({ vendorId: v.id, addedOn: d(1 + ((i + seed) % 20), 12), products: productNames(v).slice(0, 2 + ((i + seed) % 3)), revenue: 1200 + ((i * 731 + seed * 97) % 9000) }));

function offers(): Offer[] {
  const rows: [string, Offer['discountType'], number, Kind, Offer['criteria'], boolean][] = [
    ['Save20', 'Percentage', 20, 'restaurant', 'First order', false],
    ['Lunch Treat', 'Percentage', 15, 'restaurant', 'Every Order', false],
    ['Free Delivery Week', 'Free Delivery', 0, 'grocery', 'Every Order', false],
    ['Buy 2 Get 1', 'Buy X Get Y', 0, 'pharmacy', 'Every Order', false],
    ['Monsoon 25', 'Percentage', 25, 'grocery', 'First order', true],
    ['Diwali Dhamaka', 'Percentage', 30, 'restaurant', 'Every Order', true],
  ];
  return rows.map(([name, type, value, kind, criteria, expired], i) => {
    const vs = approved(kind);
    return {
      id: `of${i + 1}`, areaIds: i % 2 ? ['a1', 'a3'] : ['a1', 'a2'], name,
      description: `${name}: ${type === 'Percentage' ? `${value}% off` : type === 'Free Delivery' ? 'no delivery fee' : 'one item free'} on ${KIND_NAME[kind].toLowerCase()} orders above the minimum value.`,
      discountType: type, value, buyQty: type === 'Buy X Get Y' ? 2 : undefined, buyCat: type === 'Buy X Get Y' ? vs[0].categories[0]?.name : undefined,
      getQty: type === 'Buy X Get Y' ? 1 : undefined, getCat: type === 'Buy X Get Y' ? vs[0].categories[0]?.name : undefined,
      minOrder: 299 + (i % 3) * 100, criteria,
      from: expired ? d(1, 10) : d(1, 12), to: expired ? d(31, 10) : d(15 + i, 1, 2027),
      kind, vendorIds: vs.slice(0, 5).map((v) => v.id), addedOn: d(25, expired ? 9 : 11), enrolled: enroll(vs, 3 + (i % 3), i),
    };
  });
}

function flashSales(): FlashSale[] {
  const rows: [Kind, FlashSale['addBy'], 'Admin' | 'Vendor', number, boolean][] = [
    ['restaurant', 'Both', 'Admin', 20, false], ['grocery', 'Both', 'Vendor', 15, false], ['pharmacy', 'Admin', 'Admin', 10, false], ['restaurant', 'Admin', 'Vendor', 25, true], ['grocery', 'Both', 'Admin', 30, true],
  ];
  return rows.map(([kind, addBy, bears, discount, expired], i) => {
    const vs = approved(kind);
    return {
      id: `fs${i + 1}`, areaIds: ['a1', 'a2'], kind, addBy, vendorIds: vs.slice(0, 6).map((v) => v.id), discount, bears, minValue: 299 + i * 50,
      from: expired ? d(1, 11) : d(10, 12), to: expired ? d(20, 11) : d(10 + i, 1, 2027), timeFrom: i % 2 ? '06:00 PM' : '06:00 AM', timeTo: i % 2 ? '09:00 PM' : '10:00 AM',
      description: `${discount}% off on selected ${KIND_NAME[kind].toLowerCase()} items every day during the sale hours.`,
      addedOn: d(20 + i, expired ? 10 : 11), enrolled: enroll(vs, 3 + (i % 3), i + 3),
    };
  });
}

/* ------------------------------ vouchers & spin ----------------------------- */

export interface Voucher {
  id: string;
  addedOn: string;
  type: 'External' | 'Qdelo';
  link?: string;
  code: string;
  discount: number;
  maxDiscount: number;
  minAmount: number;
  from: string;
  to: string;
  orderMin: number;
  terms: string;
  redeemed: number;
  active: boolean;
}
export interface SpinCoupon {
  id: string;
  addedOn: string;
  type: 'External' | 'Qdelo';
  link?: string;
  code: string;
  discount: number;
  maxDiscount: number;
  minAmount: number;
  activeDays: number;
  total: number;
  redeemed: number;
  active: boolean;
}
const BRANDS = ['www.ajio.com', 'www.myntra.com', 'www.bookmyshow.com', 'www.nykaa.com'];
const vouchers = (): Voucher[] =>
  Array.from({ length: 8 }, (_, i) => {
    const ext = i % 2 === 0;
    const expired = i >= 6;
    return {
      id: `vc${i + 1}`, addedOn: d(1 + i * 2, expired ? 9 : 11), type: ext ? 'External' : 'Qdelo', link: ext ? BRANDS[i % BRANDS.length] : undefined,
      code: `${ext ? 'EXT' : 'QD'}${4821 + i * 13}`, discount: 10 + (i % 3) * 5, maxDiscount: 199 + (i % 2) * 100, minAmount: 499, from: expired ? d(1, 9) : d(1, 12),
      to: expired ? d(30, 9) : d(28, 2, 2027), orderMin: 399, terms: 'Earned on a delivered order above the order minimum. One voucher per order. Not exchangeable for cash.', redeemed: 12 + i * 7, active: true,
    };
  });
const spins = (): SpinCoupon[] =>
  Array.from({ length: 9 }, (_, i) => {
    const ext = i % 2 === 0;
    const used = i >= 7;
    return {
      id: `sp${i + 1}`, addedOn: d(4 + i, 12), type: ext ? 'External' : 'Qdelo', link: ext ? BRANDS[i % BRANDS.length] : undefined, code: `SPIN${7310 + i * 17}`,
      discount: 5 + (i % 4) * 5, maxDiscount: 99 + (i % 3) * 100, minAmount: 299 + (i % 2) * 200, activeDays: 15 + (i % 3) * 5, total: 50, redeemed: used ? 50 : 10 + i * 4, active: i < 7,
    };
  });
/** Spin coupons expire when all are given out or their active days have run out. */
export const spinExpired = (s: SpinCoupon) => {
  if (s.redeemed >= s.total) return true;
  const [dd, mm, yy] = s.addedOn.split('/').map(Number);
  const end = new Date(yy, mm - 1, dd + s.activeDays);
  return end < new Date(new Date().toDateString());
};

/* --------------------------------- banners --------------------------------- */

export const TARGET_TYPES = ['No Selection', 'Vendor', 'Website Url', 'Category', 'Offer', 'Product'] as const;
export interface Banner {
  id: string;
  title: string;
  category: Kind;
  areaId: string;
  targetType: (typeof TARGET_TYPES)[number];
  target: string;
  from: string;
  to: string;
  slot: 'Morning' | 'Evening';
  timeFrom: string;
  timeTo: string;
  seq: number;
  active: boolean;
  reports: { date: string; clicks: number; conversions: number }[];
}
const report = (seed: number) => Array.from({ length: 7 }, (_, i) => { const c = 800 + ((seed * 311 + i * 97) % 1800); return { date: d(5 + i, 12), clicks: c, conversions: Math.round(c * (0.06 + ((seed + i) % 5) / 100)) }; });
const banners = (): Banner[] => {
  const r = approved('restaurant');
  const rows: [string, Kind, Banner['targetType'], string, boolean][] = [
    ['New Year Sale', 'restaurant', 'Vendor', r[0].store.name, false], ['Weekend Feast', 'restaurant', 'Website Url', 'www.qdelo.com/feast', false], ['Fresh Fruits', 'grocery', 'Category', 'Daily Needs', false],
    ['Health Week', 'pharmacy', 'Offer', 'Buy 2 Get 1', false], ['Pizza Fest', 'restaurant', 'Product', 'Mexican Pizza', false], ['Holi Colours', 'grocery', 'Category', 'Drinks', true],
  ];
  return rows.map(([title, category, targetType, target, expired], i) => ({
    id: `bn${i + 1}`, title, category, areaId: ['a1', 'a2', 'a3'][i % 3], targetType, target, from: expired ? d(1, 3) : d(1, 12), to: expired ? d(15, 3) : d(31, 1, 2027),
    slot: i % 2 ? 'Evening' : 'Morning', timeFrom: i % 2 ? '06:00 PM' : '06:00 AM', timeTo: i % 2 ? '09:00 PM' : '12:00 PM', seq: (i % 5) + 1, active: !expired, reports: report(i + 1),
  }));
};

export interface PopupBanner {
  id: string;
  addedOn: string;
  for: Kind;
  title: string;
  from: string;
  to: string;
  live: boolean;
}
const popups = (): PopupBanner[] => [
  { id: 'pb1', addedOn: d(1, 12), for: 'restaurant', title: 'Year-end feast · up to 50% off', from: d(10, 12), to: d(31, 12), live: true },
  { id: 'pb2', addedOn: d(28, 11), for: 'grocery', title: 'Winter essentials at best prices', from: d(1, 12), to: d(20, 12), live: false },
  { id: 'pb3', addedOn: d(20, 11), for: 'pharmacy', title: 'Free health check-up with every order', from: d(25, 11), to: d(5, 12), live: false },
  { id: 'pb4', addedOn: d(10, 11), for: 'restaurant', title: 'Diwali specials are back', from: d(10, 11), to: d(18, 11), live: false },
];

/* ------------------------------ newsletters etc ----------------------------- */

export interface Newsletter {
  id: string;
  sentOn: string;
  to: string[];
  subject: string;
  context: string;
  image?: string;
}
const newsletters = (): Newsletter[] =>
  [['December picks', 'Our top restaurants and offers this month.'], ['Healthy winter', 'Five immunity boosters you can order today.'], ['Refer & earn', 'Invite friends and get 200 points each.'], ['New in Gurugram', 'We now deliver in DLF Phase 3.']].map(([subject, context], i) => ({
    id: `nl${i + 1}`, sentOn: d(12 - i * 3, 12), to: CUSTOMERS.slice(i, i + 3 + i).map((c) => c.name), subject, context: `${context} Unsubscribe any time from the app settings.`, image: i % 2 ? undefined : 'banner.jpg',
  }));

export const AUDIENCES = ['User', 'Restaurant Owners', 'Grocery Owners', 'Pharmacy Owners', 'Drivers'] as const;
export interface SentNotice {
  id: string;
  at: string;
  audiences: string[];
  recipients: number;
  title: string;
  content: string;
}
export interface ReceivedNotice {
  id: string;
  at: string;
  title: string;
  body: string;
  read: boolean;
}
const sent = (): SentNotice[] =>
  [['User', 'Happy Doctors Day', 'Order medicines today and get free delivery.'], ['Restaurant Owners', 'Menu update reminder', 'Please update your Christmas menu before 20 Dec.'], ['User,Grocery Owners', 'Eid Mubarak', 'Special offers on sweets and dry fruits.'], ['Drivers', 'Rain bonus', 'Earn ₹20 extra per order during rain hours.'], ['Pharmacy Owners', 'Prescription checks', 'Verify every Rx order before packing.']].map(([a, title, content], i) => ({
    id: `ns${i + 1}`, at: `${d(14 - i * 2, 12)} at 07:30 PM`, audiences: a.split(','), recipients: 40 + i * 37, title, content,
  }));
const received = (): ReceivedNotice[] =>
  [['New vendor signup', 'Spice Hub has applied to join. Review the documents in Restaurant management.'], ['Coupon awaiting approval', '2 vendor coupons are pending your approval.'], ['Low driver supply', 'Lajpat Nagar has more open orders than online drivers.'], ['Payout processed', 'Weekly vendor payouts were processed successfully.']].map(([title, body], i) => ({
    id: `nr${i + 1}`, at: `${d(15 - i, 12)} at 12:4${i} PM`, title, body, read: i > 1,
  }));

/* ------------------------------- memberships -------------------------------- */

export interface Member {
  id: string;
  name: string;
  kind?: Kind; // boost members are vendors
  purchasedOn: string;
  expiresOn: string;
  autoRenew: boolean;
  method: string;
}
export const memberActive = (m: Member) => ymd(m.expiresOn) >= ymd(today());
export interface MembershipPlan {
  id: string;
  areaIds: string[];
  name: string;
  duration: string;
  freeDeliveries: number;
  cashback: number;
  minOrder: number;
  eligible: string;
  orderTypes: string[];
  active: boolean;
  members: Member[];
}
export interface BoostPlan {
  id: string;
  name: string;
  areaIds: string[];
  benefits: string[];
  duration: string;
  description: string;
  planType: 'Free' | 'Paid';
  price: number;
  active: boolean;
  members: Member[];
}
export const DURATIONS = ['15 Days', '1 Month', '3 Months', '6 Months', '1 Year'];
export const ORDER_TYPES = ['Home Delivery', 'Take Away', 'Daily Orders', 'Schedule Orders'];
export const BOOST_BENEFITS = ['Banner Slot', 'Category Listing', 'Priority listing'];
const METHODS = ['Card', 'Wallet', 'UPI'];
const members = (seed: number, n: number, vendors?: Vendor[]): Member[] =>
  Array.from({ length: n }, (_, i) => {
    const v = vendors?.[(i + seed) % vendors.length];
    const expired = i % 4 === 2;
    return {
      id: `m${seed}${i}`, name: v ? v.store.name : CUSTOMERS[(i + seed) % CUSTOMERS.length].name, kind: v?.kind,
      purchasedOn: `${d(1 + i, expired ? 8 : 11)} at 07:00 PM`, expiresOn: expired ? d(1 + i, 11) : d(1 + i, 2, 2027), autoRenew: i % 3 === 0, method: METHODS[(i + seed) % 3],
    };
  });
const plans = (): MembershipPlan[] =>
  [['Qdelo Gold', '3 Months', 10, 5], ['Qdelo Silver', '1 Month', 4, 3], ['Qdelo Platinum', '1 Year', 50, 10], ['Trial Pass', '15 Days', 2, 0]].map(([name, duration, fd, cb], i) => ({
    id: `mp${i + 1}`, areaIds: i === 2 ? ['all'] : ['a1', 'a2'], name: name as string, duration: duration as string, freeDeliveries: fd as number, cashback: cb as number, minOrder: 299 + i * 50,
    eligible: i === 3 ? 'New Customers' : 'All Customers', orderTypes: i === 3 ? ['Home Delivery'] : ORDER_TYPES.slice(0, 3), active: i !== 3, members: members(i + 1, 5 + i),
  }));
const boosts = (): BoostPlan[] => {
  const vs = VENDORS.filter((v) => v.status === 'approved');
  return [['Trial Period', '15 Days', 'Free', 0], ['Basic', '1 Month', 'Paid', 499], ['Premium', '3 Months', 'Paid', 1299], ['Exclusive', '6 Months', 'Paid', 2399]].map(([name, duration, type, price], i) => ({
    id: `bp${i + 1}`, name: name as string, areaIds: ['a1'], benefits: BOOST_BENEFITS.slice(0, 1 + (i % 3)), duration: duration as string,
    description: `${name} boost puts the store higher in search and listings for ${duration}.`, planType: type as 'Free' | 'Paid', price: price as number, active: true, members: members(i + 11, 4 + i, vs),
  }));
};

/* ------------------------------ loyalty & refer ----------------------------- */

export interface LoyaltySettings {
  spendPerPoint: number; // ₹ spent for 1 point
  minOrderEarn: number;
  pointValue: number; // ₹ per point on redemption
  minPointsRedeem: number;
  maxPointsPerOrder: number;
  restrictDiscounted: boolean;
}
export const LOYALTY: LoyaltySettings = { spendPerPoint: 50, minOrderEarn: 499, pointValue: 1, minPointsRedeem: 100, maxPointsPerOrder: 200, restrictDiscounted: true };
export const LOYALTY_TOTALS: [string, number][] = [['Restaurant', 1200], ['Grocery', 1289], ['Pharmacy', 2983], ['Parcel Delivery', 892]];

export interface ReferSettings {
  how: string;
  reward: number;
  maxPerMonth: number;
}
export const REFER: ReferSettings = {
  how: 'Share your referral code with a friend. When they sign up with it and their first order is delivered, you both get reward points in your Qdelo wallet. Points cannot be cancelled or refunded.',
  reward: 200,
  maxPerMonth: 20,
};

export const SEED = {
  coupons: coupons(), offers: offers(), flash: flashSales(), vouchers: vouchers(), spins: spins(), banners: banners(), popups: popups(),
  newsletters: newsletters(), sent: sent(), received: received(), plans: plans(), boosts: boosts(),
};
export { vendorName };
