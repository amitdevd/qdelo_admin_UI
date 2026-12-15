/* Vendor (restaurant / grocery / pharmacy store) demo data. Restaurant screens: wireframe pages 37–64. Replace with the vendors API. */

export type VendorKind = 'restaurant' | 'grocery' | 'pharmacy';
export type VendorStatus = 'approved' | 'pending' | 'rejected';
export type DeliveryOption = 'In-house delivery' | 'Platform delivery';
export const DELIVERY_OPTIONS: DeliveryOption[] = ['In-house delivery', 'Platform delivery'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const OFF_REASONS = ['Maintenance', 'Holidays', 'Emergency'];

export interface Charges {
  deliveryRadius: number; // km
  useDefault: boolean;
  commissionType: 'Percentage' | 'Fixed';
  commission: number;
  containerCharge: number;
  gst: number;
  vat: number;
  platformFee: number;
}

export const DEFAULT_CHARGES: Charges = { deliveryRadius: 10, useDefault: true, commissionType: 'Percentage', commission: 15, containerCharge: 20, gst: 5, vat: 0, platformFee: 10 };

export interface Timing {
  day: string;
  open: string; // "10:00 AM"
  close: string;
  off: boolean;
  offReason?: string;
}

export interface Branch {
  id: string;
  addedOn: string;
  name: string;
  address: string;
  city: string;
  manager: string;
  phone: string;
  email: string;
  staff: number;
  coupons: number;
  offers: number;
  items: number;
  rating: number;
  orders: number;
  takeAwayOrders: number;
  revenue: number;
  commission: number;
  available: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  image?: string;
}

export interface Option {
  name: string;
  price: number;
  active: boolean;
}

export interface Customization {
  id: string;
  title: string;
  mandatory: boolean;
  active: boolean;
  options: Option[];
}

export interface DayAvailability {
  day: string;
  type: 'Whole Day' | 'Special Time';
  from?: string;
  to?: string;
  active: boolean;
}

export interface MenuItem {
  id: string;
  catId: string;
  addedOn: string;
  sku: string;
  name: string;
  image?: string;
  type: 'Veg' | 'Non-Veg';
  prepTime: number; // mins
  minQty: number;
  maxQty: number;
  rating: number;
  price: number;
  discounted: number;
  description: string;
  metaTitle: string;
  metaDescription: string;
  outOfStock: boolean;
  customizations: Customization[];
  sizes: Option[];
  addonIds: string[];
  availability: DayAvailability[];
}

export interface Addon {
  id: string;
  name: string;
  image?: string;
  type: 'Veg' | 'Non-Veg' | 'Vegan';
  priceType: 'Free' | 'Paid';
  price: number;
  discounted: number;
  active: boolean;
}

export interface Vendor {
  id: string;
  kind: VendorKind;
  status: VendorStatus;
  joinedOn: string;
  areaId: string;
  owner: { first: string; last: string; phone: string; email: string; image?: string; phoneVerified: boolean };
  store: { name: string; logo?: string; phone: string; email: string; address1: string; address2: string; city: string };
  /** Dietary preferences (restaurant / grocery) or drug types (pharmacy). */
  diet: string[];
  minOrder: number;
  takeAway: boolean;
  delivery: DeliveryOption;
  /** For grocery / pharmacy stores, `orders` = daily orders and `takeAwayOrders` = schedule orders. */
  stats: { staff: number; coupons: number; offers: number; orders: number; takeAwayOrders: number; revenue: number; commission: number; rating: number };
  available: boolean;
  ownerDocs: string[];
  storeDocs: string[];
  bank: { bankName: string; holder: string; account: string; ifsc: string; branch: string };
  charges: Charges;
  rejection?: { type: 'Complete Reject' | 'Document Reject'; reason: string };
  timings: Timing[];
  branches: Branch[];
  categories: MenuCategory[];
  items: MenuItem[];
  addons: Addon[];
  /** Grocery / pharmacy catalogue: category → sub-category → product. */
  subCategories: SubCategory[];
  products: Product[];
}

export interface SubCategory {
  id: string;
  catId: string;
  name: string;
  image?: string;
}

export interface Variant {
  id: string;
  image?: string;
  quantity: number;
  unit: string;
  sku: string;
  stock: number;
  skuLimit: number;
  price: number;
  discounted: number;
}

export interface Product {
  id: string;
  subId: string;
  addedOn: string;
  name: string;
  images: string[];
  brand: string;
  /** Grocery */
  diet?: 'Veg' | 'Non-Veg' | 'Vegan';
  nutrition?: string;
  /** Pharmacy */
  prescription?: boolean;
  drugInfo?: string;
  dosage?: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
  quantity: number;
  unit: string;
  sku: string;
  stock: number;
  skuLimit: number;
  price: number;
  discounted: number;
  rating: number;
  minQty: number;
  maxQty: number;
  outOfStock: boolean;
  variants: Variant[];
  availability: DayAvailability[];
}

export const GROCERY_UNITS = ['Kg', 'Ltr', 'Grams', 'Dozen', 'Pieces'];
export const PHARMACY_UNITS = ['mL', 'Pieces', 'Stripes', 'Tablets'];

/** Master lists the admin picks store categories / sub-categories from (pages 69, 71, 92, 94). */
export const STORE_MASTER: Record<'grocery' | 'pharmacy', { categories: string[]; subCategories: string[] }> = {
  grocery: {
    categories: ['Daily Needs', 'Non-Veg', 'Drinks', 'Beverages', 'Fruits & Vegetables', 'Dairy', 'Snacks', 'Personal Care', 'Household'],
    subCategories: ['Breads', 'Coke', 'Milk', 'Snacks', 'Soaps', 'Washing Powder', 'Eggs', 'Juices', 'Butter & Cheese', 'Chicken', 'Fish'],
  },
  pharmacy: {
    categories: ['Tablets', 'Syringe', 'Syrups', 'Baby Products', 'Personal Care', 'Devices'],
    subCategories: ['BP', 'Sugar', 'Fever', 'Thyroid', 'Pain relief', 'Cold & Cough', 'Vitamins', 'Diapers'],
  },
};

/** Default pharmacy drug types (page 374); managed in Pharmacy drug type Management. */
export const DRUG_TYPES = ['Allopathic', 'Ayurvedic', 'Homeopathic', 'Unani', 'OTC'];

/** Master list the admin picks restaurant categories from (page 43). */
export const MASTER_CATEGORIES = ['Mexican', 'Indian', 'Chinese', 'South Indian', 'Italian', 'Pizza', 'Burgers', 'Desserts', 'Beverages', 'Biryani', 'Rolls & Wraps'];

const pad = (n: number) => String(n).padStart(2, '0');

const STORES = [
  ['Max Restaurant', 'Sam', 'Curran'],
  ['Spice Hub', 'Rajeev', 'Malhotra'],
  ['Tandoori Nights', 'Harpreet', 'Singh'],
  ['Green Bowl', 'Ananya', 'Rao'],
  ['Pizza Point', 'Marco', 'Dsouza'],
  ['Dragon Wok', 'Li', 'Wei'],
  ['Biryani House', 'Imran', 'Qureshi'],
  ['Dosa Corner', 'Venkat', 'Iyer'],
  ['Burger Barn', 'Rohit', 'Khanna'],
  ['The Dessert Lab', 'Kavya', 'Shah'],
  ['Wrap & Roll', 'Neeraj', 'Gupta'],
  ['Cafe Mocha', 'Simran', 'Kaur'],
];
const CITIES = ['Noida', 'Delhi', 'Gurugram', 'Ghaziabad', 'Faridabad'];
const AREA_IDS = ['a1', 'a2', 'a3', 'a4', 'a5'];

export const defaultTimings = (): Timing[] =>
  DAYS.map((day, i) => ({ day, open: '10:00 AM', close: '10:00 PM', off: i === 2, offReason: i === 2 ? 'Holidays' : undefined }));

export const wholeWeek = (): DayAvailability[] => DAYS.map((day) => ({ day, type: 'Whole Day', active: true }));

function menu(seed: number) {
  const categories: MenuCategory[] = [
    { id: 'cat1', name: 'Mexican' },
    { id: 'cat2', name: 'Indian' },
    { id: 'cat3', name: 'Chinese' },
    { id: 'cat4', name: 'South Indian' },
  ];
  const addons: Addon[] = [
    { id: 'ad1', name: 'Coke', type: 'Veg', priceType: 'Paid', price: 79, discounted: 69, active: true },
    { id: 'ad2', name: 'Fries', type: 'Veg', priceType: 'Paid', price: 113, discounted: 99, active: true },
    { id: 'ad3', name: 'Ketchup', type: 'Veg', priceType: 'Free', price: 0, discounted: 0, active: true },
    { id: 'ad4', name: 'Chicken Nuggets', type: 'Non-Veg', priceType: 'Paid', price: 149, discounted: 129, active: true },
    { id: 'ad5', name: 'Extra Cheese', type: 'Veg', priceType: 'Paid', price: 49, discounted: 39, active: false },
  ];
  const dish = (k: number, catId: string, name: string, type: MenuItem['type'], price: number): MenuItem => ({
    id: `it${k}`,
    catId,
    addedOn: `${pad(10 + k)}/02/25`,
    sku: `SKU${26700 + seed * 10 + k}`,
    name,
    type,
    prepTime: 15 + (k % 3) * 5,
    minQty: 1,
    maxQty: 10,
    rating: 3.5 + ((k + seed) % 3) * 0.5,
    price,
    discounted: Math.round(price * 0.8),
    description: `${name} made fresh to order with house-made sauces and seasonal ingredients. Serves one.`,
    metaTitle: `${name} | Order online`,
    metaDescription: `Order ${name} online for fast delivery.`,
    outOfStock: k === 3,
    customizations: k % 2 === 0
      ? [
          { id: `cu${k}a`, title: 'Crust', mandatory: true, active: true, options: [{ name: 'Thin Crust', price: 99, active: true }, { name: 'New Hand Tossed', price: 0, active: true }, { name: 'Cheese Burst', price: 149, active: true }] },
          { id: `cu${k}b`, title: 'Spice level', mandatory: false, active: true, options: [{ name: 'Mild', price: 0, active: true }, { name: 'Hot', price: 0, active: true }] },
        ]
      : [],
    sizes: [
      { name: 'Small', price: Math.round(price * 0.6), active: true },
      { name: 'Medium', price, active: true },
      { name: 'Large', price: Math.round(price * 1.6), active: k % 3 !== 0 },
    ],
    addonIds: ['ad1', 'ad2', 'ad3'],
    availability: DAYS.map((day, d) => (d >= 1 && d <= 4 ? { day, type: 'Special Time' as const, from: '05:00 PM', to: '09:00 PM', active: true } : { day, type: 'Whole Day' as const, active: true })),
  });
  const items: MenuItem[] = [
    dish(1, 'cat1', 'Mexican Pizza', 'Veg', 399),
    dish(2, 'cat1', 'Chicken Burrito', 'Non-Veg', 349),
    dish(3, 'cat1', 'Loaded Nachos', 'Veg', 249),
    dish(4, 'cat2', 'Paneer Butter Masala', 'Veg', 329),
    dish(5, 'cat2', 'Butter Chicken', 'Non-Veg', 429),
    dish(6, 'cat3', 'Hakka Noodles', 'Veg', 219),
    dish(7, 'cat3', 'Chilli Chicken', 'Non-Veg', 299),
    dish(8, 'cat4', 'Masala Dosa', 'Veg', 179),
  ];
  return { categories, addons, items };
}

const GROCERY_STORES = [
  ['Max Store', 'Sam', 'Curran'], ['Fresh Mart', 'Aman', 'Verma'], ['Daily Basket', 'Pooja', 'Arora'], ['Green Grocer', 'Nitin', 'Bhatia'],
  ['Kirana King', 'Ramesh', 'Yadav'], ['Super Saver', 'Shalini', 'Mehra'], ['Organic Hub', 'Tara', 'Nair'], ['Quick Needs', 'Vivek', 'Jain'],
  ['Farm Fresh', 'Gurpreet', 'Kaur'], ['City Mart', 'Faisal', 'Ahmed'], ['Value Bazaar', 'Deepak', 'Soni'], ['Home Needs', 'Ritu', 'Saxena'],
];
const PHARMACY_STORES = [
  ['Apollo Care', 'Arvind', 'Kumar'], ['MedPlus Point', 'Sneha', 'Reddy'], ['Health First', 'Manoj', 'Tiwari'], ['Wellness Chemist', 'Nidhi', 'Goel'],
  ['City Pharmacy', 'Ashok', 'Pandey'], ['LifeLine Meds', 'Farah', 'Siddiqui'], ['Cure Plus', 'Harish', 'Menon'], ['Jan Aushadhi', 'Sunil', 'Rawat'],
  ['24x7 Chemist', 'Kiran', 'Bedi'], ['Care & Cure', 'Payal', 'Ahuja'], ['MediQuick', 'Rajat', 'Chawla'], ['Sanjivani', 'Lata', 'Joshi'],
];
const pick = <T,>(l: T[], i: number) => l[i % l.length];

function storeCatalog(kind: 'grocery' | 'pharmacy', seed: number) {
  const g = kind === 'grocery';
  const categories: MenuCategory[] = (g ? ['Daily Needs', 'Non-Veg', 'Drinks'] : ['Tablets', 'Syrups', 'Baby Products']).map((name, k) => ({ id: `sc${k + 1}`, name }));
  const subNames = g ? [['Breads', 'Milk', 'Eggs'], ['Chicken', 'Fish'], ['Coke', 'Juices']] : [['Fever', 'BP', 'Sugar'], ['Cold & Cough'], ['Diapers']];
  const subCategories: SubCategory[] = [];
  subNames.forEach((names, c) => names.forEach((name, k) => subCategories.push({ id: `ss${c + 1}${k + 1}`, catId: `sc${c + 1}`, name })));
  const P = (k: number, subId: string, name: string, brand: string, qty: number, unit: string, price: number, extra: Partial<Product> = {}): Product => ({
    id: `p${k}`,
    subId,
    addedOn: `${pad(10 + k)}/02/25`,
    name,
    images: [],
    brand,
    description: `${name} by ${brand}. Stored and delivered as per the manufacturer's instructions.`,
    metaTitle: `${name} | Buy online`,
    metaDescription: `Order ${name} online for quick delivery.`,
    quantity: qty,
    unit,
    sku: `${g ? 'GR' : 'PH'}${27800 + seed * 10 + k}`,
    stock: k === 4 ? 12 : 100 + ((k * 37 + seed) % 900),
    skuLimit: 20,
    price,
    discounted: Math.round(price * 0.88),
    rating: 3.5 + ((k + seed) % 4) * 0.4,
    minQty: 1,
    maxQty: 10,
    outOfStock: k === 3,
    variants: [],
    availability: wholeWeek(),
    ...extra,
  });
  const products: Product[] = g
    ? [
        P(1, 'ss11', 'Brown Bread', 'Britannia', 1, 'Pieces', 55, { diet: 'Veg', nutrition: 'Per 100 g: Energy 247 kcal, Protein 9 g, Carbs 46 g, Fat 3 g, Fibre 6 g.', variants: [{ id: 'v1', quantity: 2, unit: 'Pieces', sku: `GRV${seed}1`, stock: 300, skuLimit: 20, price: 105, discounted: 95 }] }),
        P(2, 'ss12', 'Toned Milk', 'Amul', 1, 'Ltr', 66, { diet: 'Veg', nutrition: 'Per 100 ml: Energy 58 kcal, Protein 3 g, Fat 3 g, Calcium 120 mg.', variants: [{ id: 'v2', quantity: 500, unit: 'mL', sku: `GRV${seed}2`, stock: 400, skuLimit: 30, price: 34, discounted: 33 }] }),
        P(3, 'ss13', 'Farm Eggs', 'Eggoz', 6, 'Pieces', 89, { diet: 'Non-Veg', nutrition: 'Per egg: Energy 72 kcal, Protein 6 g, Fat 5 g.' }),
        P(4, 'ss21', 'Chicken Breast', 'Licious', 500, 'Grams', 289, { diet: 'Non-Veg', nutrition: 'Per 100 g: Energy 165 kcal, Protein 31 g, Fat 3.6 g.' }),
        P(5, 'ss31', 'Coca-Cola', 'Coca-Cola', 750, 'Ltr', 45, { diet: 'Vegan', nutrition: 'Per 100 ml: Energy 44 kcal, Sugar 10.6 g.', unit: 'mL' }),
        P(6, 'ss32', 'Orange Juice', 'Real', 1, 'Ltr', 125, { diet: 'Vegan', nutrition: 'Per 100 ml: Energy 52 kcal, Vitamin C 25 mg.' }),
      ]
    : [
        P(1, 'ss11', 'Paracip 500', 'Cipla', 10, 'Tablets', 32, { prescription: false, drugInfo: 'Paracetamol 500 mg. Relieves fever and mild pain.', dosage: 'Adults: 1 tablet every 6 hours as needed. Do not exceed 4 tablets in 24 hours.' }),
        P(2, 'ss12', 'Telma 40', 'Glenmark', 15, 'Tablets', 210, { prescription: true, drugInfo: 'Telmisartan 40 mg for high blood pressure.', dosage: 'As prescribed by your doctor, usually once a day.' }),
        P(3, 'ss13', 'Glycomet 500', 'USV', 20, 'Tablets', 48, { prescription: true, drugInfo: 'Metformin 500 mg for type 2 diabetes.', dosage: 'As prescribed by your doctor, with meals.' }),
        P(4, 'ss21', 'Benadryl Syrup', 'J&J', 100, 'mL', 125, { prescription: false, drugInfo: 'Cough syrup for dry and allergic cough.', dosage: 'Adults: 10 ml three times a day. Children: ask a doctor.' }),
        P(5, 'ss31', 'Pampers Pants M', 'Pampers', 30, 'Pieces', 699, { prescription: false, drugInfo: 'Baby diaper pants, medium size (7–12 kg).', dosage: 'Not applicable.' }),
      ];
  return { categories, subCategories, products };
}

function makeVendor(i: number, status: VendorStatus, kind: VendorKind = 'restaurant'): Vendor {
  const [name, first, last] = kind === 'grocery' ? pick(GROCERY_STORES, i) : kind === 'pharmacy' ? pick(PHARMACY_STORES, i) : STORES[i % STORES.length];
  const city = CITIES[i % CITIES.length];
  const slug = name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8);
  const orders = 400 + ((i * 137) % 1600);
  const revenue = orders * (180 + (i % 5) * 40);
  return {
    id: `${kind === 'grocery' ? 'G' : kind === 'pharmacy' ? 'P' : 'R'}${2100 + i}`,
    kind,
    status,
    joinedOn: `${pad(1 + ((i * 5) % 27))}/${pad(1 + (i % 11))}/2025`,
    areaId: AREA_IDS[i % AREA_IDS.length],
    owner: { first, last, phone: `+91-${9898900000 + i * 2711}`, email: `${first.toLowerCase()}${20 + i}@gmail.com`, phoneVerified: true },
    store: { name, phone: `+91-${9811100000 + i * 3917}`, email: `${slug}@gmail.com`, address1: `Shop ${10 + i}, Sector ${60 + (i % 8)} Market`, address2: `${city}`, city },
    diet: kind === 'pharmacy' ? [pick(DRUG_TYPES, i), pick(DRUG_TYPES, i + 2)] : i % 3 === 0 ? ['Veg'] : ['Veg', 'Non-Veg'],
    minOrder: 149 + (i % 4) * 100,
    takeAway: kind === 'restaurant' && i % 3 !== 2,
    delivery: i % 2 ? 'Platform delivery' : 'In-house delivery',
    stats: { staff: 6 + (i % 10), coupons: 5 + (i % 15), offers: 2 + (i % 12), orders, takeAwayOrders: Math.round(orders * 0.25), revenue, commission: Math.round(revenue * 0.15), rating: 3.6 + ((i * 3) % 14) / 10 },
    available: i % 7 !== 4,
    ownerDocs: ['Aadhaar card.pdf', 'PAN card.pdf'],
    storeDocs: kind === 'pharmacy' ? ['Drug licence.pdf', 'GST certificate.pdf', 'Pharmacist registration.pdf'] : ['FSSAI licence.pdf', 'GST certificate.pdf', 'Shop act licence.pdf'],
    bank: { bankName: ['SBI Bank', 'HDFC Bank', 'ICICI Bank', 'Axis Bank'][i % 4], holder: `${first} ${last}`, account: `98987367${pad(i)}${pad(i * 7 % 100)}`, ifsc: ['SBIN0001234', 'HDFC0000456', 'ICIC0000789', 'UTIB0000321'][i % 4], branch: city },
    charges: { ...DEFAULT_CHARGES, deliveryRadius: 5 + (i % 4) * 2.5 },
    rejection: status === 'rejected' ? { type: i % 2 ? 'Document Reject' : 'Complete Reject', reason: i % 2 ? `${kind === 'pharmacy' ? 'Drug' : 'FSSAI'} licence is expired. Please upload a valid licence and apply again.` : 'Store address could not be verified during the site visit.' } : undefined,
    timings: defaultTimings(),
    branches: Array.from({ length: 1 + (i % 4) }, (_, b) => ({
      id: `b${b + 1}`,
      addedOn: `${pad(5 + b * 6)}/03/25`,
      name: `${name}-${pad(b + 1)}`,
      address: `Sector ${62 + b} market`,
      city: CITIES[(i + b) % CITIES.length],
      manager: ['Rahul Sharma', 'Ankita Das', 'Suresh Pal', 'Megha Joshi'][b % 4],
      phone: `+91-${9898989800 + b}`,
      email: `branch${b + 1}.${slug}@gmail.com`,
      staff: 6 + b * 2,
      coupons: 4 + b,
      offers: 2 + b,
      items: 60 + b * 15,
      rating: 4 - b * 0.2,
      orders: 210 - b * 30,
      takeAwayOrders: 60 - b * 8,
      revenue: 200000 - b * 35000,
      commission: 30000 - b * 5000,
      available: b !== 2,
    })),
    ...(kind === 'restaurant' ? { ...menu(i), subCategories: [], products: [] } : { ...storeCatalog(kind, i), items: [], addons: [] }),
  };
}

const batch = (kind: VendorKind) => [
  ...Array.from({ length: 9 }, (_, i) => makeVendor(i, 'approved', kind)),
  ...Array.from({ length: 4 }, (_, i) => makeVendor(i + 9, 'pending', kind)),
  ...Array.from({ length: 3 }, (_, i) => makeVendor(i + 13, 'rejected', kind)),
];

export const VENDORS: Vendor[] = [...batch('restaurant'), ...batch('grocery'), ...batch('pharmacy')];

export interface RevenueRow {
  date: string;
  orderId: string;
  earnings: number;
  commission: number;
}

/** Demo per-order revenue for a vendor (page 38). */
export const revenueFor = (v: Vendor): RevenueRow[] =>
  Array.from({ length: 18 }, (_, k) => {
    const earnings = 150 + ((Number(v.id.slice(1)) * 31 + k * 67) % 700);
    return {
      date: `${pad(28 - k)}/02/2025`,
      orderId: `#${68700 + k * 3 + Number(v.id.slice(-2))}`,
      earnings,
      commission: v.charges.commissionType === 'Percentage' ? Math.round((earnings * v.charges.commission) / 100) : v.charges.commission,
    };
  });

export const vendorName = (v: Vendor) => `${v.owner.first} ${v.owner.last}`;
export const itemCount = (v: Vendor) => v.items.length;
