/* Customer management demo data (wireframe pages 16–36). Replace with the customers API. */

export const CITIES = ['Noida', 'Delhi', 'Gurugram', 'Ghaziabad', 'Faridabad'];
export const DIETS = ['Veg', 'Non-Veg', 'Vegan'];
export const SERVICES = ['Restaurant', 'Grocery', 'Pharmacy', 'Parcel'];
export const BEHAVIORS = ['High refund', 'Frequent canceller', 'Regular', 'High value'];

export type TxnType = 'Purchasing' | 'Added Money into wallet' | 'Admin Credited' | 'Admin Debited' | 'Withdrawal Request' | 'Refund';
export const TXN_TYPES: TxnType[] = ['Purchasing', 'Added Money into wallet', 'Admin Credited', 'Admin Debited', 'Withdrawal Request', 'Refund'];

export interface WalletTxn {
  id: string;
  type: TxnType;
  ref?: string;
  at: string;
  amount: number;
  status: 'Credit' | 'Debit';
  reason?: string;
}

export interface Address {
  type: 'Home' | 'Office' | 'Other';
  for: 'Self' | 'Others';
  name: string;
  mobile: string;
  address: string;
  city: string;
  landmark: string;
}

export interface Plan {
  name: string;
  duration: string;
  purchasedOn: string;
  expiresOn: string;
  amount: number;
  method: string;
  status: 'Active' | 'Expired';
}

export interface Order {
  category: string;
  type: 'Home delivery' | 'Take away' | 'Scheduled';
  id: string;
  placedOn: string;
  items: number;
  amount: number;
  placedBy: 'User' | 'Vendor' | 'Admin';
  address: string;
  city: string;
  method: string;
  status: 'Completed' | 'Refunded' | 'Cancelled';
  reason?: string;
}

export interface CartLine {
  qty: number;
  name: string;
  price: number;
  options?: string[];
}
export interface CartGroup {
  category: string;
  lastAdded: string;
  orderType: 'Home Delivery' | 'Take-away';
  items: CartLine[];
}

export interface Notice {
  title: string;
  description: string;
  sentOn: string;
}

export interface Coupon {
  code: string;
  expiresOn: string;
  discount: number;
  minOrder: number;
  maxDiscount: number;
  service: string;
  sentOn: string;
  status: 'Active' | 'Expired' | 'Redeemed';
}

export interface Block {
  type: 'Temporary' | 'Permanent';
  reason: string;
  from?: string;
  to?: string;
}

export interface Customer {
  id: string;
  joinedOn: string;
  name: string;
  image?: string;
  phone: string;
  phoneVerified: boolean;
  altPhone?: string;
  email: string;
  emailVerified: boolean;
  diet: string[];
  city: string;
  addresses: Address[];
  plans: Plan[];
  topCategories: string[];
  orderCount: number;
  pastOrders: Order[];
  cancelledOrders: Order[];
  behavior: string;
  lastActive: string;
  device: string;
  wallet: number;
  walletTxns: WalletTxn[];
  cart: CartGroup[];
  cartNotices: Record<string, Notice[]>; // by cart category
  notices: Notice[];
  notes: string;
  active: boolean;
  block?: Block;
  coupons: Coupon[];
}

const NAMES = ['Rahul Kumar', 'Ankit Gupta', 'Priya Singh', 'Neha Verma', 'Arjun Mehta', 'Sakshi Jain', 'Vikram Rao', 'Pooja Nair', 'Rohan Das', 'Aisha Khan', 'Karan Shah', 'Meera Iyer', 'Siddharth Roy', 'Tanya Bansal', 'Imran Ali', 'Divya Kapoor'];
const DEVICES = ['iPhone 15', 'Samsung S23', 'OnePlus 11', 'Redmi Note 13', 'iPhone 13', 'Pixel 8'];
const CATS = ['Chinese', 'Biryani', 'Daily Needs', 'Baby Products', 'Milk Products', 'Mexican', 'Medicines', 'Pizza', 'Fruits & Veggies'];
const pad = (n: number) => String(n).padStart(2, '0');

function makeCustomer(i: number): Customer {
  const name = NAMES[i % NAMES.length];
  const first = name.split(' ')[0].toLowerCase();
  const city = CITIES[i % CITIES.length];
  const phone = `+91-${9800000000 + i * 1379113}`;
  const order = (k: number, status: Order['status'], reason?: string): Order => ({
    category: ['Restaurant order', 'Grocery order', 'Pharmacy order'][(i + k) % 3],
    type: k % 3 === 1 ? 'Take away' : 'Home delivery',
    id: `#${217290 + i * 10 + k}`,
    placedOn: `${pad(20 - k)}/02/25 at 0${(k % 4) + 5}:00pm`,
    items: 2 + ((i + k) % 5),
    amount: 199 + ((i * 97 + k * 131) % 900),
    placedBy: k === 2 ? 'Vendor' : 'User',
    address: k % 3 === 1 ? 'Max Restaurant' : `C-${10 + i} 2nd floor sector ${60 + (i % 9)}`,
    city,
    method: ['Card', 'UPI', 'Wallet', 'COD'][(i + k) % 4],
    status,
    reason,
  });
  const txns: WalletTxn[] = [
    { id: `#5261${pad(i)}1`, type: 'Purchasing', ref: `#7291${i}`, at: '21/02/2025 at 07:00PM', amount: 199 + ((i * 61) % 7) * 50, status: 'Debit' },
    { id: `#5261${pad(i)}2`, type: 'Added Money into wallet', at: '20/02/2025 at 01:15PM', amount: 500 + ((i * 173) % 9) * 100, status: 'Credit' },
    { id: `#5261${pad(i)}3`, type: 'Admin Credited', at: '18/02/2025 at 11:30AM', amount: 150, status: 'Credit', reason: 'Compensation for late delivery' },
    { id: `#5261${pad(i)}4`, type: 'Refund', ref: `#7288${i}`, at: '15/02/2025 at 08:40PM', amount: 249, status: 'Credit', reason: 'Food was missing' },
    { id: `#5261${pad(i)}5`, type: 'Admin Debited', at: '12/02/2025 at 10:05AM', amount: 50, status: 'Debit', reason: 'Duplicate refund reversed' },
  ];
  const wallet = txns.reduce((t, x) => t + (x.status === 'Credit' ? x.amount : -x.amount), 0);
  const blocked = i % 6 === 3;
  return {
    id: `C${1000 + i}`,
    joinedOn: `${pad(1 + ((i * 3) % 27))}/${pad(1 + (i % 9))}/2025`,
    name,
    phone,
    phoneVerified: i % 4 !== 2,
    email: `${first}${10 + i}@gmail.com`,
    emailVerified: i % 3 === 0,
    diet: i % 3 === 0 ? ['Veg', 'Vegan'] : i % 3 === 1 ? ['Non-Veg'] : ['Veg'],
    city,
    addresses: [
      { type: 'Home', for: 'Self', name, mobile: phone, address: `H-${20 + i}, Sector ${15 + i}`, city, landmark: 'Near metro station' },
      { type: 'Office', for: 'Self', name, mobile: phone, address: `3rd floor, Tower B, Sector ${60 + (i % 5)}`, city, landmark: 'Near Max hospital' },
      ...(i % 2 ? [{ type: 'Other' as const, for: 'Others' as const, name: 'Sunita Kumar', mobile: '+91-9811111111', address: `B-${i} Green Park`, city: 'Delhi', landmark: 'Opp. temple' }] : []),
    ],
    plans: [
      { name: 'Exclusive', duration: '3 Months', purchasedOn: '21/02/25', expiresOn: '21/05/25', amount: 499, method: 'Card', status: i % 2 ? 'Active' : 'Expired' },
      { name: 'Trial Period', duration: '15 Days', purchasedOn: '01/01/25', expiresOn: '15/01/25', amount: 0, method: '—', status: 'Expired' },
    ],
    orderCount: 8 + ((i * 7) % 30),
    topCategories: [CATS[i % CATS.length], CATS[(i + 3) % CATS.length], CATS[(i + 5) % CATS.length]],
    pastOrders: [order(0, 'Completed'), order(1, i % 2 ? 'Refunded' : 'Completed', i % 2 ? 'Food was missing' : undefined), order(2, 'Completed'), order(3, 'Completed'), order(4, 'Completed')],
    cancelledOrders: [order(5, 'Cancelled', 'Placed by mistake'), order(6, 'Cancelled', 'Delivery taking too long')].slice(0, 1 + (i % 2)),
    behavior: BEHAVIORS[i % BEHAVIORS.length],
    lastActive: `${pad(22 - (i % 10))}/04/25 at 0${(i % 9) + 1}:00pm`,
    device: DEVICES[i % DEVICES.length],
    wallet,
    walletTxns: txns,
    cart: [
      { category: 'Restaurant', lastAdded: '12/02/2025', orderType: 'Home Delivery', items: [{ qty: 1, name: 'Mexican Pizza', price: 399, options: ['Size: Large', 'Extra Dip', 'Extra mayo'] }, { qty: 2, name: 'Burger', price: 299, options: ['Add-on: 2 x Coke'] }] },
      { category: 'Grocery', lastAdded: '11/02/2025', orderType: 'Home Delivery', items: [{ qty: 2, name: 'Amul Milk 1L', price: 66 }, { qty: 1, name: 'Brown Bread', price: 45 }] },
      ...(i % 2 ? [{ category: 'Pharmacy', lastAdded: '10/02/2025', orderType: 'Home Delivery' as const, items: [{ qty: 1, name: 'Dolo 650 (strip)', price: 30 }, { qty: 3, name: 'ORS sachet', price: 20 }] }] : []),
    ],
    cartNotices: { Restaurant: [{ title: 'Your pizza is waiting!', description: 'Complete your order in the next 30 mins and get free delivery.', sentOn: '12/02/2025' }] },
    notices: [],
    notes: i % 3 === 1 ? 'Prefers contactless delivery. Call before arriving.' : '',
    active: !blocked,
    block: blocked ? { type: 'Temporary', reason: 'Multiple refund requests flagged as suspicious.', from: '21/08/2025', to: '29/08/2025' } : undefined,
    coupons: [
      { code: 'SAVE20', expiresOn: '12/02/25', discount: 12, minOrder: 399, maxDiscount: 99, service: 'Restaurant', sentOn: '02/02/2025', status: 'Expired' },
      { code: 'FRESH10', expiresOn: '30/06/25', discount: 10, minOrder: 299, maxDiscount: 75, service: 'Grocery', sentOn: '05/03/2025', status: i % 2 ? 'Redeemed' : 'Active' },
    ],
  };
}

export const CUSTOMERS: Customer[] = Array.from({ length: 16 }, (_, i) => makeCustomer(i + 1));

export const cartCount = (c: Customer) => c.cart.reduce((n, g) => n + g.items.reduce((t, l) => t + l.qty, 0), 0);

export const nowStamp = () => {
  const d = new Date();
  const h = d.getHours();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} at ${pad(((h + 11) % 12) + 1)}:${pad(d.getMinutes())}${h >= 12 ? 'PM' : 'AM'}`;
};
