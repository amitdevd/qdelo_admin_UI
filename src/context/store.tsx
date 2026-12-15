import React, { createContext, useContext, useMemo, useState } from 'react';
import { MENU } from '@/navigation/menu';
import { CUSTOMERS, type Customer } from '@/data/customers';
import { DRUG_TYPES, VENDORS, type Vendor } from '@/data/vendors';

export interface DrugType {
  id: string;
  name: string;
}

/* ----------------------------------- Types ---------------------------------- */

export type Pt = { x: number; y: number }; // 0..1 position on the map canvas

export interface GeoArea {
  id: string;
  mapName: string;
  areaName: string;
  description: string;
  autoAllocation: boolean;
  points: Pt[];
}

export interface ModuleAccess {
  module: string;
  view: boolean;
  action: boolean;
}

export interface SubAdmin {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  image?: string;
  areaIds: string[];
  addedOn: string; // dd/mm/yyyy
  active: boolean;
  documents: string[];
  access: ModuleAccess[];
}

export interface SessionLog {
  date: string;
  loginAt: string;
  logoutAt: string;
  duration: string;
}

export interface ActionLog {
  module: string;
  performedFor?: string;
  userType?: string;
  action: string;
  reason?: string;
  at: string;
}

export interface Profile {
  name: string;
  image?: string;
  phone: string;
  email: string;
}

export type CmsAudience = 'User' | 'Restaurant/Grocery/Pharmacy/Drivers';
export type CmsPage = 'Terms & Conditions' | 'Privacy Policy' | 'Return Policy' | 'Refund Policy';
export interface Faq {
  id: string;
  question: string;
  answer: string;
}

/* ---------------------------------- Seeds ----------------------------------- */

const square = (cx: number, cy: number, w = 0.26, h = 0.24): Pt[] => [
  { x: cx - w / 2, y: cy - h / 2 },
  { x: cx + w / 2, y: cy - h / 2 },
  { x: cx + w / 2, y: cy + h / 2 },
  { x: cx - w / 2, y: cy + h / 2 },
];

const AREAS: GeoArea[] = [
  { id: 'a1', mapName: 'Noida zone 1', areaName: 'Sector 63 Noida', description: 'Covers Sector 62, 63 and 64 industrial and residential blocks including the Electronic City metro belt.', autoAllocation: true, points: square(0.35, 0.4) },
  { id: 'a2', mapName: 'Noida zone 2', areaName: 'Sector 18 Noida', description: 'Atta market, DLF Mall of India and surrounding residential sectors 15–27.', autoAllocation: false, points: square(0.6, 0.55) },
  { id: 'a3', mapName: 'Haryana zone 3', areaName: 'DLF Phase 3 Gurugram', description: 'Cyber Hub, DLF Phase 2–3 and U-Block. High lunch-time demand from offices.', autoAllocation: true, points: square(0.5, 0.35, 0.3, 0.2) },
  { id: 'a4', mapName: 'Delhi zone 1', areaName: 'Connaught Place', description: 'Inner and outer circle, Janpath and Barakhamba Road.', autoAllocation: true, points: square(0.7, 0.3, 0.2, 0.22) },
  { id: 'a5', mapName: 'Delhi zone 2', areaName: 'Lajpat Nagar', description: 'Lajpat Nagar I–IV, Defence Colony and Andrews Ganj.', autoAllocation: false, points: square(0.3, 0.7, 0.24, 0.2) },
];

export const ACCESS_MODULES = MENU.filter((m) => m.slug !== 'dashboard').map((m) => m.label);

const access = (granted: string[]): ModuleAccess[] =>
  ACCESS_MODULES.map((module) => ({ module, view: granted.includes(module), action: granted.includes(module) }));

const SUB_ADMINS: SubAdmin[] = [
  { id: '21029', firstName: 'Ankit', lastName: 'Sharma', phone: '9836281912', email: 'ankit23@gmail.com', areaIds: ['a1', 'a2'], addedOn: '21/02/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Customer management', 'Restaurant management', 'Orders Management']) },
  { id: '21030', firstName: 'Anwar', lastName: 'Khan', phone: '9876501234', email: 'anwarkhan123@gmail.com', areaIds: ['a3'], addedOn: '24/02/2025', active: true, documents: ['Aadhaar card.pdf', 'Offer letter.pdf'], access: access(['Grocery Store Management', 'Pharmacy Store Management']) },
  { id: '21031', firstName: 'Priya', lastName: 'Mehta', phone: '9811122233', email: 'priya.mehta@gmail.com', areaIds: ['a4', 'a5'], addedOn: '02/03/2025', active: false, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Coupon Management', 'Offers Management', 'Banner Management']) },
  { id: '21032', firstName: 'Rohit', lastName: 'Verma', phone: '9899012345', email: 'rohit.v@gmail.com', areaIds: ['a1'], addedOn: '11/03/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Delivery boy Management', 'Allocation Management']) },
  { id: '21033', firstName: 'Sneha', lastName: 'Kapoor', phone: '9810098100', email: 'sneha.k@gmail.com', areaIds: ['a2', 'a3'], addedOn: '20/03/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Ticket Management', 'Support chat']) },
  { id: '21034', firstName: 'Alok', lastName: 'Sharma', phone: '9871234560', email: 'alok.sharma@gmail.com', areaIds: ['a5'], addedOn: '05/04/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Customer management', 'Banner Management']) },
  { id: '21035', firstName: 'Karan', lastName: 'Malhotra', phone: '9999012399', email: 'karan.m@gmail.com', areaIds: ['a1', 'a4'], addedOn: '18/04/2025', active: false, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Payment Management', 'Refund Management']) },
  { id: '21036', firstName: 'Neha', lastName: 'Gupta', phone: '9812233445', email: 'neha.gupta@gmail.com', areaIds: ['a3'], addedOn: '29/04/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Reports Management']) },
  { id: '21037', firstName: 'Vikas', lastName: 'Yadav', phone: '9810567890', email: 'vikas.y@gmail.com', areaIds: ['a2'], addedOn: '06/05/2025', active: true, documents: ['Aadhaar card.pdf', 'PAN card.pdf'], access: access(['Product Management', 'Delete Product request']) },
];

/** Demo login/logout sessions for any sub-admin (page 10). */
export const sessionsFor = (seed: string): SessionLog[] => {
  const n = Number(seed.slice(-2)) || 1;
  return Array.from({ length: 12 }, (_, i) => {
    const day = 28 - i;
    const start = 9 + ((n + i) % 8);
    const mins = 20 + ((n * 7 + i * 13) % 200);
    const end = start * 60 + mins;
    const fmt = (m: number) => {
      const h = Math.floor(m / 60);
      const mm = String(m % 60).padStart(2, '0');
      return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${mm}${h >= 12 ? 'pm' : 'am'}`;
    };
    return {
      date: `${String(day).padStart(2, '0')}/02/2025`,
      loginAt: `${day}/02/25 at ${fmt(start * 60)}`,
      logoutAt: `${day}/02/25 at ${fmt(end)}`,
      duration: mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}mins` : `${mins}mins`,
    };
  });
};

/** Demo actions performed by a sub-admin (page 382). */
export const actionsFor = (seed: string): ActionLog[] => {
  const n = Number(seed.slice(-1)) || 1;
  const base: ActionLog[] = [
    { module: 'Customer management', performedFor: 'Akash Sharma', userType: 'User', action: 'Block', reason: 'Fake profile', at: '21/02/2025 at 04:30PM' },
    { module: 'Customer management', performedFor: 'Riya Sen', userType: 'User', action: 'Unblock', reason: 'Verified identity', at: '21/02/2025 at 05:10PM' },
    { module: 'Banner Management', action: 'Add', at: '22/02/2025 at 11:02AM' },
    { module: 'Restaurant management', performedFor: 'Spice Hub', userType: 'Vendor', action: 'Complete reject', reason: 'Invalid FSSAI licence', at: '22/02/2025 at 01:45PM' },
    { module: 'Banner Management', action: 'Edit', at: '23/02/2025 at 10:20AM' },
    { module: 'Customer management', performedFor: 'Mohit Jain', userType: 'User', action: 'Wallet credit', reason: 'Refund for missing item', at: '23/02/2025 at 03:15PM' },
    { module: 'Restaurant management', performedFor: 'Tandoori Nights', userType: 'Vendor', action: 'Approve', at: '24/02/2025 at 12:00PM' },
    { module: 'Banner Management', action: 'Delete', at: '25/02/2025 at 09:40AM' },
  ];
  return [...base.slice(n % 3), ...base.slice(0, n % 3)];
};

const LOREM =
  'These terms govern the use of the platform by customers and partners. By placing an order you agree to the pricing, delivery timelines and cancellation rules shown at checkout.\n\nOrders can be cancelled before the store accepts them. Once accepted, cancellation charges may apply as per the policy for that category. Refunds are processed to the original payment method or the wallet within 5–7 working days.\n\nWe may update these terms from time to time. Continued use of the app after an update means you accept the revised terms.';

const CMS_PAGES: CmsPage[] = ['Terms & Conditions', 'Privacy Policy', 'Return Policy', 'Refund Policy'];
const AUDIENCES: CmsAudience[] = ['User', 'Restaurant/Grocery/Pharmacy/Drivers'];

const initialCms = () => {
  const out: Record<string, string> = {};
  CMS_PAGES.forEach((p) => AUDIENCES.forEach((a) => (out[`${p}|${a}`] = `${p} (${a === 'User' ? 'customers' : 'partners'})\n\n${LOREM}`)));
  return out;
};

const FAQ_SEED: Faq[] = [
  { id: 'f1', question: 'How do I track my order?', answer: 'Open My Orders and tap the order. You will see live status and the delivery partner location once the order is picked up.' },
  { id: 'f2', question: 'Can I cancel an order after placing it?', answer: 'Yes, until the store accepts it. After that, cancellation charges may apply.' },
  { id: 'f3', question: 'When will I get my refund?', answer: 'Refunds reach the original payment method in 5–7 working days, or instantly if you choose the wallet.' },
  { id: 'f4', question: 'How do I schedule a grocery or pharmacy order?', answer: 'Choose Schedule at checkout and pick a date and time slot.' },
];

/* ---------------------------------- Store ----------------------------------- */

interface Store {
  areas: GeoArea[];
  saveArea: (a: GeoArea) => void;
  deleteArea: (id: string) => void;
  subAdmins: SubAdmin[];
  saveSubAdmin: (s: SubAdmin) => void;
  deleteSubAdmin: (id: string) => void;
  profile: Profile;
  setProfile: (p: Profile) => void;
  cms: Record<string, string>;
  setCms: (key: string, text: string) => void;
  faqs: Record<CmsAudience, Faq[]>;
  setFaqs: (aud: CmsAudience, list: Faq[]) => void;
  help: Record<CmsAudience, { phone: string; email: string }>;
  setHelp: (aud: CmsAudience, v: { phone: string; email: string }) => void;
  sos: string;
  setSos: (v: string) => void;
  customers: Customer[];
  saveCustomer: (c: Customer) => void;
  updateCustomer: (id: string, fn: (c: Customer) => Customer) => void;
  vendors: Vendor[];
  saveVendor: (v: Vendor) => void;
  updateVendor: (id: string, fn: (v: Vendor) => Vendor) => void;
  drugTypes: DrugType[];
  saveDrugType: (d: DrugType) => void;
  deleteDrugType: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

/** In-memory demo data shared across screens. Replace each setter with the matching API call. */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [areas, setAreas] = useState(AREAS);
  const [subAdmins, setSubAdmins] = useState(SUB_ADMINS);
  const [profile, setProfile] = useState<Profile>({ name: 'AD_UI Admin', phone: '+91-9898986765', email: 'admin@adui.com' });
  const [cms, setCmsAll] = useState(initialCms);
  const [faqs, setFaqsAll] = useState<Record<CmsAudience, Faq[]>>({ User: FAQ_SEED, 'Restaurant/Grocery/Pharmacy/Drivers': FAQ_SEED.slice(1, 3) });
  const [help, setHelpAll] = useState<Record<CmsAudience, { phone: string; email: string }>>({
    User: { phone: '+91-9898986765', email: 'support@adui.com' },
    'Restaurant/Grocery/Pharmacy/Drivers': { phone: '+91-9898986700', email: 'partners@adui.com' },
  });
  const [sos, setSos] = useState('+91-9898986765');
  const [customers, setCustomers] = useState(CUSTOMERS);
  const [vendors, setVendors] = useState(VENDORS);
  const [drugTypes, setDrugTypes] = useState<DrugType[]>(DRUG_TYPES.map((name, i) => ({ id: `d${i + 1}`, name })));

  const value = useMemo<Store>(
    () => ({
      areas,
      saveArea: (a) => setAreas((l) => (l.some((x) => x.id === a.id) ? l.map((x) => (x.id === a.id ? a : x)) : [a, ...l])),
      deleteArea: (id) => setAreas((l) => l.filter((x) => x.id !== id)),
      subAdmins,
      saveSubAdmin: (s) => setSubAdmins((l) => (l.some((x) => x.id === s.id) ? l.map((x) => (x.id === s.id ? s : x)) : [s, ...l])),
      deleteSubAdmin: (id) => setSubAdmins((l) => l.filter((x) => x.id !== id)),
      profile,
      setProfile,
      cms,
      setCms: (key, text) => setCmsAll((c) => ({ ...c, [key]: text })),
      faqs,
      setFaqs: (aud, list) => setFaqsAll((f) => ({ ...f, [aud]: list })),
      help,
      setHelp: (aud, v) => setHelpAll((h) => ({ ...h, [aud]: v })),
      sos,
      setSos,
      customers,
      saveCustomer: (c) => setCustomers((l) => (l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? c : x)) : [c, ...l])),
      updateCustomer: (id, fn) => setCustomers((l) => l.map((x) => (x.id === id ? fn(x) : x))),
      vendors,
      saveVendor: (v) => setVendors((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l])),
      updateVendor: (id, fn) => setVendors((l) => l.map((x) => (x.id === id ? fn(x) : x))),
      drugTypes,
      saveDrugType: (d) => setDrugTypes((l) => (l.some((x) => x.id === d.id) ? l.map((x) => (x.id === d.id ? d : x)) : [...l, d])),
      deleteDrugType: (id) => setDrugTypes((l) => l.filter((x) => x.id !== id)),
    }),
    [areas, subAdmins, profile, cms, faqs, help, sos, customers, vendors, drugTypes],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
};

export { AUDIENCES, CMS_PAGES };

export const todayStr = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

/** dd/mm/yyyy → sortable number (yyyymmdd). Returns NaN for incomplete input. */
export const dateNum = (s: string) => {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? Number(m[3] + m[2] + m[1]) : NaN;
};
