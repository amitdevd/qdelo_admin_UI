/* Finance, support & reports demo data (M10). Wireframe pages 225–235, 284–296, 312–319, 345–352, 383–388. */
import { CUSTOMERS } from './customers';
import { DRIVERS } from './drivers';
import { VENDORS, vendorName, type VendorKind } from './vendors';

const pad = (n: number) => String(n).padStart(2, '0');
const d = (day: number, month: number, year = 2026) => `${pad(day)}/${pad(month)}/${year}`;
const at = (day: number, month: number, h: number, m = 0) => `${d(day, month)} at ${pad(((h + 11) % 12) + 1)}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
export const stampNow = () => {
  const n = new Date();
  const h = n.getHours();
  return `${pad(n.getDate())}/${pad(n.getMonth() + 1)}/${n.getFullYear()} at ${pad(((h + 11) % 12) + 1)}:${pad(n.getMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const dateNow = () => stampNow().slice(0, 10);

/* ------------------------------- withdrawals ------------------------------- */

export interface Withdrawal {
  id: string;
  by: 'Driver' | 'Customer';
  name: string;
  requestedOn: string;
  account: string;
  bank: string;
  amount: number;
  status: 'new' | 'approved' | 'rejected';
  txn?: string;
  approvedOn?: string;
  reason?: string;
}
const WD_STATUS: Withdrawal['status'][] = ['new', 'new', 'approved', 'new', 'rejected', 'approved', 'new', 'approved', 'rejected', 'approved', 'new', 'approved'];
export const WITHDRAWALS: Withdrawal[] = WD_STATUS.map((status, i) => {
  const driver = i % 2 === 0;
  const dr = DRIVERS[(i * 3) % DRIVERS.length];
  const c = CUSTOMERS[(i * 5) % CUSTOMERS.length];
  return {
    id: `#${28760 + i}`, by: driver ? 'Driver' : 'Customer', name: driver ? `${dr.first} ${dr.last}` : c.name, requestedOn: at(1 + i, 12, 9 + (i % 10), (i * 7) % 60),
    account: driver ? dr.bank.account : `5021${String(100000 + i * 7919).slice(0, 6)}`, bank: driver ? dr.bank.bankName : 'HDFC Bank', amount: 300 + ((i * 433) % 2400),
    status, txn: status === 'approved' ? `TXN${748290 + i}` : undefined, approvedOn: status === 'approved' ? d(3 + i, 12) : undefined,
    reason: status === 'rejected' ? 'Bank account name does not match the registered name. Update the bank details and request again.' : undefined,
  };
});

/* --------------------------------- payouts --------------------------------- */

export interface PayoutEntry { id: string; date: string; amount: number; receipt: string }
export interface Payout {
  vendorId: string;
  lastPaidAt: string;
  lastPaid: number;
  earnings: number;
  pending: number;
  commission: number;
  tax: number;
  history: PayoutEntry[];
  dispute?: { issue: string; raisedOn: string; resolved?: string };
}
export const PAYOUTS: Payout[] = VENDORS.filter((v) => v.status === 'approved').map((v, i) => {
  const earnings = 8000 + ((i * 1777) % 22000);
  const pending = i % 6 === 5 ? 0 : 1500 + ((i * 911) % 6000);
  const history = Array.from({ length: 3 + (i % 4) }, (_, k) => ({ id: `ph${i}-${k}`, date: d(28 - k * 7 > 0 ? 28 - k * 7 : 1, 11 - Math.floor(k / 4)), amount: 1500 + ((i + k) * 613) % 4000, receipt: `receipt-${v.id}-${k}.pdf` }));
  return {
    vendorId: v.id, lastPaidAt: `${history[0].date} at 08:15 PM`, lastPaid: history[0].amount, earnings, pending,
    commission: Math.round(earnings * (v.kind === 'restaurant' ? 0.15 : v.kind === 'grocery' ? 0.1 : 0.08)), tax: Math.round(earnings * 0.02), history,
    dispute: i % 7 === 2 ? { issue: 'Vendor says the commission was charged on the delivery fee for 3 orders in November.', raisedOn: d(9, 12) } : undefined,
  };
});

/* --------------------------------- reasons --------------------------------- */

export const REASON_TABS = ['Cancellation order', 'Schedule cancellation order', 'Reject Order', 'Delete account request', 'Ticket type'] as const;
export type ReasonTab = (typeof REASON_TABS)[number];
export interface Reason { id: string; tab: ReasonTab; text: string }
const R: Record<ReasonTab, string[]> = {
  'Cancellation order': ['Ordered by mistake', 'Delivery is taking too long', 'Changed my mind', 'Wrong delivery address', 'Found a better price'],
  'Schedule cancellation order': ['Not required anymore', 'Moving to another address', 'Found a better price', 'Quality issues'],
  'Reject Order': ['Item not available', 'Store is closing soon', 'Too many orders right now', 'Delivery address out of range', 'Duplicate order', 'Order quantity too large'],
  'Delete account request': ['Not using the app anymore', 'Privacy concerns', 'Too many notifications', 'Changing job', 'Created a second account'],
  'Ticket type': ['Delivery delay', 'Payment issue', 'Wrong item', 'Technical bug', 'Refund not received'],
};
export const REASONS: Reason[] = REASON_TABS.flatMap((tab, t) => R[tab].map((text, i) => ({ id: `rs${t}${i}`, tab, text })));

/* --------------------------------- tickets --------------------------------- */

export const SUBMITTERS = ['User', 'Driver', 'Restaurant Owner', 'Grocery Owner', 'Pharmacy Owner', 'Admin'] as const;
export type Submitter = (typeof SUBMITTERS)[number];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type Priority = (typeof PRIORITIES)[number];
export type TicketStatus = 'New Complaint' | 'In-progress' | 'Resolved' | 'Closed';
export interface Ticket {
  id: string;
  raisedOn: string;
  by: Submitter;
  name: string;
  phone: string;
  type: string;
  priority: Priority;
  title: string;
  description: string;
  attachments: string[];
  status: TicketStatus;
  remarks?: string;
  resolvedOn?: string;
}
const TITLES = [['Payment issue', 'Amount has been deducted', 'Money was deducted twice for order #78911 but the order shows failed.'], ['Delivery delay', 'Order arrived 50 mins late', 'The rider waited at the store for a long time and the food arrived cold.'], ['Wrong item', 'Received the wrong medicine', 'I ordered Dolo 650 but received Crocin. Please arrange a replacement.'], ['Technical bug', 'App crashes on checkout', 'The app closes every time I tap Place order on Android 14.'], ['Refund not received', 'Refund still pending', 'Refund for a cancelled order was promised in 3 days but it has been a week.']];
const T_STATUS: TicketStatus[] = ['New Complaint', 'New Complaint', 'In-progress', 'New Complaint', 'Resolved', 'In-progress', 'Closed', 'New Complaint', 'Resolved', 'In-progress', 'New Complaint', 'Resolved'];
export const TICKETS: Ticket[] = T_STATUS.map((status, i) => {
  const by = SUBMITTERS[i % 5];
  const c = CUSTOMERS[(i * 3) % CUSTOMERS.length];
  const dr = DRIVERS[i % DRIVERS.length];
  const v = VENDORS.filter((x) => x.status === 'approved' && x.kind === (by === 'Restaurant Owner' ? 'restaurant' : by === 'Grocery Owner' ? 'grocery' : 'pharmacy'))[i % 3];
  const [type, title, description] = TITLES[i % TITLES.length];
  const name = by === 'User' ? c.name : by === 'Driver' ? `${dr.first} ${dr.last}` : v ? vendorName(v) : 'Admin';
  const done = status === 'Resolved' || status === 'Closed';
  return {
    id: `#${289370 + i}`, raisedOn: at(2 + i, 12, 10 + (i % 9), (i * 13) % 60), by, name, phone: by === 'User' ? c.phone : by === 'Driver' ? dr.phone : v?.owner.phone ?? '+91 9876500000',
    type, priority: PRIORITIES[(i * 3) % 4], title, description, attachments: i % 3 === 1 ? [] : ['screenshot-1.png', ...(i % 2 ? ['invoice.pdf'] : [])], status,
    remarks: status !== 'New Complaint' ? (done ? 'Checked with the payment gateway. Refund processed to source account.' : 'Asked finance team to check the gateway logs.') : undefined,
    resolvedOn: done ? d(5 + i, 12) : undefined,
  };
});

/* --------------------------- account delete requests ------------------------ */

export interface DriverDelete { id: string; driverId: string; requestedOn: string; reason: string; status: 'pending' | 'approved'; deletedOn?: string }
export const DRIVER_DELETES: DriverDelete[] = DRIVERS.filter((x) => x.status === 'approved').slice(0, 6).map((dr, i) => ({
  id: `dd${i}`, driverId: dr.id, requestedOn: d(4 + i, 12), reason: R['Delete account request'][i % 5], status: i < 4 ? 'pending' : 'approved', deletedOn: i < 4 ? undefined : d(8 + i, 12),
}));
export interface UserDelete { id: string; customerId: string; deletedOn: string; reason: string; allowReRegister: boolean }
export const USER_DELETES: UserDelete[] = CUSTOMERS.slice(0, 6).map((c, i) => ({ id: `ud${i}`, customerId: c.id, deletedOn: at(2 + i * 2, 12, 19), reason: R['Delete account request'][(i + 2) % 5], allowReRegister: i % 2 === 0 }));

/* ------------------------------ ratings & reviews ---------------------------- */

export type RatingFor = 'Restaurant Orders' | 'Grocery Orders' | 'Pharmacy Orders';
export interface UserRating {
  id: string;
  addedOn: string;
  orderId: string;
  orderFor: RatingFor;
  vendorId: string;
  orderType: string;
  user: string;
  items: { name: string; qty: number; price: number; stars: number }[];
  storeStars: number;
  driverStars: number;
  driver: string;
  storeReview: string;
  driverReview: string;
}
const FOR: Record<VendorKind, RatingFor> = { restaurant: 'Restaurant Orders', grocery: 'Grocery Orders', pharmacy: 'Pharmacy Orders' };
const REVIEWS = ['Food was hot and well packed. Loved the taste.', 'Some items were missing, the store called and refunded quickly.', 'Fresh vegetables, will order again.', 'Packaging was damaged but the products were fine.', 'Medicines delivered on time with a proper bill.'];
const D_REVIEWS = ['Rider was polite and followed the instructions.', 'Took a longer route and was late.', 'Called before arriving, very helpful.', 'Did not wear the helmet.'];
export const USER_RATINGS: UserRating[] = Array.from({ length: 12 }, (_, i) => {
  const v = VENDORS.filter((x) => x.status === 'approved')[(i * 4) % VENDORS.filter((x) => x.status === 'approved').length];
  const names = v.kind === 'restaurant' ? v.items.map((x) => [x.name, x.discounted] as const) : v.products.map((x) => [x.name, x.discounted] as const);
  const dr = DRIVERS[(i * 2) % DRIVERS.length];
  return {
    id: `ur${i}`, addedOn: d(1 + i, 12), orderId: `#${27390 + i}`, orderFor: FOR[v.kind], vendorId: v.id, orderType: v.kind === 'restaurant' ? (i % 3 ? 'Home delivery' : 'Take away') : i % 2 ? 'Daily delivery' : 'Schedule Orders',
    user: CUSTOMERS[(i * 7) % CUSTOMERS.length].name, items: names.slice(0, 2 + (i % 2)).map(([name, price], k) => ({ name, qty: 1 + ((i + k) % 2), price, stars: 3 + ((i + k) % 3) })),
    storeStars: 2 + (i % 4), driverStars: 3 + (i % 3), driver: `${dr.first} ${dr.last}`, storeReview: REVIEWS[i % REVIEWS.length], driverReview: D_REVIEWS[i % D_REVIEWS.length],
  };
});
export interface ReviewDelete { id: string; requestedOn: string; owner: 'Restaurant Owner' | 'Grocery Owner' | 'Pharmacy Owner' | 'Driver'; who: string; ratingId: string; review: string; status: 'pending' | 'approved'; approvedOn?: string }
export const REVIEW_DELETES: ReviewDelete[] = USER_RATINGS.slice(0, 6).map((r, i) => {
  const v = VENDORS.find((x) => x.id === r.vendorId)!;
  const driver = i % 4 === 3;
  return {
    id: `rd${i}`, requestedOn: d(6 + i, 12), owner: driver ? 'Driver' : v.kind === 'restaurant' ? 'Restaurant Owner' : v.kind === 'grocery' ? 'Grocery Owner' : 'Pharmacy Owner', who: driver ? r.driver : v.store.name,
    ratingId: r.id, review: driver ? r.driverReview : r.storeReview, status: i < 4 ? 'pending' : 'approved', approvedOn: i < 4 ? undefined : d(10 + i, 12),
  };
});

/* --------------------------------- feedback -------------------------------- */

export interface Feedback { id: string; at: string; customerId: string; name: string; text: string }
const FB = ['Overall service needs to update. Delivery slots are always full in the evening.', 'Loved the new flash sale section!', 'Please add an option to tip the store staff.', 'Customer care took too long to respond to my chat.', 'The app is much faster after the last update.', 'Would like to see more pure-veg restaurants near Sector 18.'];
export const FEEDBACK: Feedback[] = FB.map((text, i) => { const c = CUSTOMERS[(i * 2 + 1) % CUSTOMERS.length]; return { id: `fb${i}`, at: at(14 - i * 2 > 0 ? 14 - i * 2 : 1, 12, 19, 30), customerId: c.id, name: c.name, text }; });

/* ------------------------------- support chat ------------------------------ */

export const CHAT_TABS = ['Users', 'Restaurant owners', 'Grocery owners', 'Pharmacy owners', 'Drivers'] as const;
export type ChatTab = (typeof CHAT_TABS)[number];
export interface ChatMsg { id: string; me: boolean; text: string; at: string }
export interface Chat { id: string; tab: ChatTab; name: string; unread: number; messages: ChatMsg[] }
const OPENERS: Record<ChatTab, string[]> = {
  Users: ['My order is late, where is the rider?', 'I want to change my delivery address.', 'Coupon SAVE50 is not applying.'],
  'Restaurant owners': ['Can you increase my preparation time limit?', 'Payout for last week is not received.'],
  'Grocery owners': ['How do I add a flash sale product?', 'Customer returned an item, what should I do?'],
  'Pharmacy owners': ['Prescription upload is blurry, can I reject?', 'Please verify my new drug licence.'],
  Drivers: ['My bike broke down, can you reassign the order?', 'Rain bonus was not added yesterday.'],
};
let mid = 0;
export const CHATS: Chat[] = CHAT_TABS.flatMap((tab, t) =>
  OPENERS[tab].map((text, i) => {
    const name = tab === 'Users' ? CUSTOMERS[(t + i * 3) % CUSTOMERS.length].name : tab === 'Drivers' ? `${DRIVERS[i].first} ${DRIVERS[i].last}` : vendorName(VENDORS.filter((v) => v.status === 'approved' && v.kind === (tab === 'Restaurant owners' ? 'restaurant' : tab === 'Grocery owners' ? 'grocery' : 'pharmacy'))[i]);
    return {
      id: `ch${t}${i}`, tab, name, unread: i === 0 ? 2 : 0,
      messages: [
        { id: `m${mid++}`, me: false, text, at: '08:30 AM' },
        { id: `m${mid++}`, me: true, text: 'Hi! Thanks for reaching out. Let me check this for you.', at: '08:32 AM' },
        { id: `m${mid++}`, me: false, text: 'Okay, please be quick.', at: '08:33 AM' },
        ...(i === 0 ? [{ id: `m${mid++}`, me: false, text: 'Any update?', at: '09:00 AM' }] : []),
      ],
    };
  }),
);
