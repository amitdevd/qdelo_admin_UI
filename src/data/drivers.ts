/* Delivery fleet demo data (wireframe pages 107–129, 150–163, 301–311, 391). Replace with the fleet APIs. */

export type DriverStatus = 'approved' | 'pending' | 'rejected';
export const VEHICLES = ['Bike', 'Mini Truck', 'Three wheeler'];
export const SERVICES = ['Food, Grocery & Pharmacy', 'Parcel'];
export const MODULES = ['Restaurant', 'Grocery', 'Pharmacy', 'Parcel'];
export const DRIVER_TXN_TYPES = ['Earning', 'Added Money into wallet', 'Cash order', 'Admin Credited', 'Withdrawal Request', 'Admin Debited'];

export interface DriverTxn {
  id: string;
  type: string;
  ref?: string;
  at: string;
  amount: number;
  status: 'Credit' | 'Debit';
  reason?: string;
}

export interface Warning {
  sentOn: string;
  message: string;
}

export interface Driver {
  id: string;
  status: DriverStatus;
  joinedOn: string;
  image?: string;
  first: string;
  last: string;
  phone: string;
  emergency: string;
  email: string;
  gender: 'Male' | 'Female';
  areaId: string;
  docs: { pan?: string; aadhaarFront?: string; aadhaarBack?: string; license?: string; rc?: string };
  vehicle: string;
  service: string;
  plate: string;
  teamId?: string;
  shiftId?: string;
  stats: { delivered: number; rejected: number; avgMins: number; rating: number; revenue: number; commission: number; tips: number };
  online: boolean;
  active: boolean;
  block?: { type: 'Temporary' | 'Permanent'; reason: string; from?: string; to?: string };
  rejection?: { type: 'Complete Reject' | 'Document Reject'; reason: string };
  wallet: number;
  walletTxns: DriverTxn[];
  warnings: Warning[];
  bank: { holder: string; bankName: string; branch: string; account: string; ifsc: string };
  selfieToday: boolean;
}

export interface Team {
  id: string;
  name: string;
  image?: string;
  areaId: string;
  module: string;
  maxDrivers: number;
}

export interface Shift {
  id: string;
  name: string;
  from: string;
  to: string;
  maxDrivers: number;
}

export interface SafetySection {
  text: string;
  image?: string;
}
export interface SafetyMaterial {
  id: string;
  addedOn: string;
  title: string;
  video?: { name: string; uri?: string };
  doc?: { name: string; uri?: string };
  sections: SafetySection[];
}

export interface Bonus {
  id: string;
  addedOn: string;
  name: string;
  durationN: number;
  durationUnit: 'Days' | 'Weeks' | 'Months';
  rides: number;
  amount: number;
}

export const PERK_TYPES = ['Fuel coupons', 'Mobile Recharge Plans', 'Accidental Insurance Coverage', 'Bike maintenance subsidy'];
export interface Perk {
  id: string;
  addedOn: string;
  type: string;
  amount: number;
  rating: number;
  workedN: number;
  workedUnit: 'Weeks' | 'Months' | 'Years';
  deliveries: number;
  from: string;
  to: string;
  active: boolean;
  /** driverId → coupon sent to that driver */
  sent: Record<string, { name: string; code: string; description: string; sentOn: string }>;
}

export interface FleetSettings {
  walletMin: number;
  allocation: { retries: number; startBefore: number; expiresSecs: number; maxTasks: number; maxCash: number; maxRadius: number; autoPauseCash: number };
  perOrder: { deliveries: number; perDelivery: number };
  peak: { from: string; to: string; perDelivery: number };
  referral: { amount: number; deliveries: number };
}

const pad = (n: number) => String(n).padStart(2, '0');
const FIRST = ['Jhon', 'Rahul', 'Amit', 'Sunil', 'Pooja', 'Ravi', 'Deepak', 'Kavita', 'Arjun', 'Mohit', 'Nisha', 'Vijay', 'Sanjay', 'Anita', 'Ankur', 'Farhan'];
const LAST = ['Shaw', 'Kumar', 'Singh', 'Yadav', 'Sharma', 'Verma', 'Gupta', 'Patel', 'Rawat', 'Khan', 'Joshi', 'Mishra'];
const FEMALE = ['Pooja', 'Kavita', 'Nisha', 'Anita'];
const AREAS = ['a1', 'a2', 'a3', 'a4', 'a5'];

export const TEAMS: Team[] = [
  { id: 't1', name: 'Team-A', areaId: 'a1', module: 'Restaurant', maxDrivers: 20 },
  { id: 't2', name: 'Team-B', areaId: 'a2', module: 'Grocery', maxDrivers: 15 },
  { id: 't3', name: 'Team-C', areaId: 'a3', module: 'Pharmacy', maxDrivers: 10 },
  { id: 't4', name: 'Team-D', areaId: 'a4', module: 'Parcel', maxDrivers: 12 },
];

export const SHIFTS: Shift[] = [
  { id: 's1', name: 'Morning', from: '06:00 AM', to: '02:00 PM', maxDrivers: 25 },
  { id: 's2', name: 'Day', from: '10:00 AM', to: '10:00 PM', maxDrivers: 30 },
  { id: 's3', name: 'Evening', from: '02:00 PM', to: '11:00 PM', maxDrivers: 25 },
  { id: 's4', name: 'Night', from: '10:00 PM', to: '06:00 AM', maxDrivers: 10 },
];

function makeDriver(i: number, status: DriverStatus): Driver {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 5) % LAST.length];
  const delivered = status === 'approved' ? 120 + ((i * 97) % 900) : 0;
  const rejected = status === 'approved' ? 3 + ((i * 7) % 40) : 0;
  const revenue = delivered * (35 + (i % 4) * 5);
  const txns: DriverTxn[] = [
    { id: `#5261${pad(i)}1`, type: 'Earning', ref: `#729${pad(i)}`, at: '21/02/2025 at 07:00PM', amount: 399, status: 'Credit' },
    { id: `#5261${pad(i)}2`, type: 'Added Money into wallet', at: '20/02/2025 at 01:00PM', amount: 200, status: 'Credit' },
    { id: `#5261${pad(i)}3`, type: 'Cash order', ref: `#728${pad(i)}`, at: '19/02/2025 at 09:10PM', amount: 349, status: 'Debit' },
    { id: `#5261${pad(i)}4`, type: 'Admin Credited', at: '18/02/2025 at 11:00AM', amount: 150, status: 'Credit', reason: 'For Good Performance' },
    { id: `#5261${pad(i)}5`, type: 'Withdrawal Request', ref: `#WR${pad(i)}`, at: '16/02/2025 at 06:30PM', amount: 500, status: 'Debit' },
    { id: `#5261${pad(i)}6`, type: 'Admin Debited', at: '14/02/2025 at 10:00AM', amount: 50, status: 'Debit', reason: 'For Violating Rule' },
  ];
  const blocked = status === 'approved' && i % 7 === 5;
  return {
    id: `D${3100 + i}`,
    status,
    joinedOn: `${pad(1 + ((i * 3) % 27))}/${pad(1 + (i % 11))}/2025`,
    first,
    last,
    phone: `+91-${7878700000 + i * 3119}`,
    emergency: `+91-${8926800000 + i * 1777}`,
    email: `${first.toLowerCase()}${10 + i}@gmail.com`,
    gender: FEMALE.includes(first) ? 'Female' : 'Male',
    areaId: AREAS[i % AREAS.length],
    docs: { pan: 'Pan card.jpg', aadhaarFront: 'Aadhaar front.jpg', aadhaarBack: 'Aadhaar back.jpg', license: 'Driving license.jpg', rc: 'Vehicle RC.jpg' },
    vehicle: VEHICLES[i % 3 === 2 ? 1 : i % 5 === 4 ? 2 : 0],
    service: i % 3 === 2 ? 'Parcel' : 'Food, Grocery & Pharmacy',
    plate: `UP16${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(66 + (i % 20))}${8700 + i * 13}`,
    teamId: status === 'approved' ? TEAMS[i % TEAMS.length].id : undefined,
    shiftId: status === 'approved' ? SHIFTS[i % SHIFTS.length].id : undefined,
    stats: { delivered, rejected, avgMins: 22 + (i % 15), rating: 3.6 + ((i * 3) % 14) / 10, revenue, commission: Math.round(revenue * 0.1), tips: 20 * (5 + (i % 30)) },
    online: status === 'approved' && !blocked && i % 3 !== 1,
    active: !blocked,
    block: blocked ? { type: 'Temporary', reason: 'Multiple late deliveries and customer complaints this week.', from: '21/08/2025', to: '29/08/2025' } : undefined,
    rejection: status === 'rejected' ? { type: i % 2 ? 'Document Reject' : 'Complete Reject', reason: i % 2 ? 'Driving licence image is blurry. Please upload a clear photo of both sides.' : 'Vehicle RC does not match the plate number provided.' } : undefined,
    wallet: txns.reduce((t, x) => t + (x.status === 'Credit' ? x.amount : -x.amount), 0) + 400 + i * 17,
    walletTxns: txns,
    warnings: i % 3 === 0 ? [{ sentOn: '21/02/2025', message: 'Many complaints are coming about late deliveries.' }, { sentOn: '22/02/2025', message: 'Kindly behave properly with customers.' }] : [],
    bank: { holder: `${first} ${last}`, bankName: ['SBI Bank', 'HDFC Bank', 'ICICI Bank'][i % 3], branch: 'Noida', account: `98987367${pad(i)}${pad((i * 7) % 100)}`, ifsc: ['SBIN0001234', 'HDFC0000456', 'ICIC0000789'][i % 3] },
    selfieToday: status === 'approved' && i % 4 !== 3,
  };
}

export const DRIVERS: Driver[] = [
  ...Array.from({ length: 14 }, (_, i) => makeDriver(i, 'approved')),
  ...Array.from({ length: 4 }, (_, i) => makeDriver(i + 14, 'pending')),
  ...Array.from({ length: 3 }, (_, i) => makeDriver(i + 18, 'rejected')),
];

export const SAFETY: SafetyMaterial[] = [
  {
    id: 'sm1', addedOn: '21/02/25', title: 'Helmet and riding safety', video: { name: 'Helmet safety.mp4' },
    sections: [
      { text: 'Always wear an ISI-marked helmet with the strap fastened, even for short trips. Replace a helmet after any fall.' },
      { text: 'Keep to the speed limit. A delivery is never worth an accident; customers are told when you are delayed.' },
    ],
  },
  {
    id: 'sm2', addedOn: '05/03/25', title: 'Handling cash on delivery', doc: { name: 'COD handbook.pdf' },
    sections: [{ text: 'Count cash in front of the customer, give change before handing over the order, and deposit cash above the in-hand limit the same day.' }],
  },
  {
    id: 'sm3', addedOn: '12/04/25', title: 'Night delivery guidelines', video: { name: 'Night riding.mp4' }, doc: { name: 'Night checklist.pdf' },
    sections: [{ text: 'Use reflective jackets, keep headlights on, and use the in-app SOS if you feel unsafe at any drop location.' }],
  },
];

export const BONUSES: Bonus[] = [
  { id: 'bn1', addedOn: '21/02/25', name: 'Weekly', durationN: 2, durationUnit: 'Weeks', rides: 50, amount: 120 },
  { id: 'bn2', addedOn: '21/02/25', name: 'Monthly', durationN: 2, durationUnit: 'Months', rides: 150, amount: 400 },
  { id: 'bn3', addedOn: '01/03/25', name: 'Festival', durationN: 10, durationUnit: 'Days', rides: 60, amount: 300 },
];

export const PERKS: Perk[] = [
  { id: 'pk1', addedOn: '21/02/2025', type: 'Fuel coupons', amount: 499, rating: 4, workedN: 2, workedUnit: 'Months', deliveries: 150, from: '12/08/2025', to: '12/09/2025', active: true, sent: {} },
  { id: 'pk2', addedOn: '21/02/2025', type: 'Mobile Recharge Plans', amount: 299, rating: 4, workedN: 1, workedUnit: 'Months', deliveries: 100, from: '01/09/2025', to: '30/09/2025', active: true, sent: {} },
  { id: 'pk3', addedOn: '01/03/2025', type: 'Accidental Insurance Coverage', amount: 999, rating: 3, workedN: 6, workedUnit: 'Months', deliveries: 300, from: '01/01/2025', to: '31/12/2025', active: false, sent: {} },
];

export const SETTINGS: FleetSettings = {
  walletMin: 200,
  allocation: { retries: 20, startBefore: 10, expiresSecs: 20, maxTasks: 2, maxCash: 2000, maxRadius: 10, autoPauseCash: 2000 },
  perOrder: { deliveries: 20, perDelivery: 10 },
  peak: { from: '06:00 PM', to: '10:00 PM', perDelivery: 10 },
  referral: { amount: 200, deliveries: 200 },
};

/* ------------------------------ Derived demo reports ----------------------------- */

const seedOf = (d: Driver) => Number(d.id.slice(1));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayOf = (dd: number, mm: number, yyyy: number) => DAYS[new Date(yyyy, mm - 1, dd).getDay()];

/** Last 45 days of login sessions (page 114). */
export const workingHours = (d: Driver) =>
  Array.from({ length: 45 }, (_, k) => {
    const date = new Date(2025, 1, 28 - k);
    const s = seedOf(d) + k;
    const startH = 8 + (s % 4);
    const hrs = 6 + (s % 7);
    const fmt = (h: number) => `${pad(((h + 11) % 12) + 1)}:00${h % 24 >= 12 ? 'PM' : 'AM'}`;
    return {
      date: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
      day: DAYS[date.getDay()],
      month: date.toLocaleString('en-US', { month: 'long' }),
      login: fmt(startH),
      logout: fmt(startH + hrs),
      hours: hrs,
    };
  });

/** Orders completed per day (page 117). */
export const ordersByDay = (d: Driver) =>
  workingHours(d).map((w, k) => ({ date: w.date, day: w.day, month: w.month, orders: 8 + ((seedOf(d) * 7 + k * 11) % 30) }));

/** Per-order earnings and tips (page 118). */
export const driverRevenue = (d: Driver) =>
  Array.from({ length: 20 }, (_, k) => ({ date: `${pad(28 - k)}/02/2025`, orderId: `#${68700 + seedOf(d) * 3 + k}`, earnings: 60 + ((seedOf(d) + k * 37) % 160), tips: (k % 3) * 10 }));

/** Monthly earning goals (page 119). */
export const earningGoals = (d: Driver) =>
  ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025', 'Jul 2025'].map((month, k) => {
    const target = 10000;
    const achieved = 4000 + ((seedOf(d) * 13 + k * 1700) % 8000);
    return { month, target, achieved, status: achieved >= target ? 'Completed' : 'Not Completed' };
  });

/** Weekly delivered orders for a team (page 151). */
export const teamReport = (t: Team, driverCount: number) =>
  Array.from({ length: 10 }, (_, k) => {
    const end = new Date(2025, 4, 31 - k * 7);
    const start = new Date(end.getTime() - 6 * 86400000);
    const f = (x: Date) => `${pad(x.getDate())}/${pad(x.getMonth() + 1)}/${String(x.getFullYear()).slice(2)}`;
    return { range: `${f(start)} - ${f(end)}`, start: `${pad(start.getDate())}/${pad(start.getMonth() + 1)}/${start.getFullYear()}`, delivered: driverCount * (25 + ((Number(t.id.slice(1)) * 17 + k * 23) % 30)) };
  });

export const driverName = (d: Driver) => `${d.first} ${d.last}`;
export { dayOf };
