import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppModal, Badge, Button, CellAction, DataTable, DateInput, ErrorText, Input, Page, PageHeader, RadioGroup, Row, SearchInput, Select, Stars, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore } from '@/context/store';
import { OFF_REASONS, revenueFor, type Branch, type RevenueRow, type Timing, type Vendor } from '@/data/vendors';
import { colors } from '@/theme';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Reads ?id= and returns the vendor, or renders a not-found page. */
export function useVendorParam(): { v: Vendor | undefined; notFound: React.ReactElement } {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { vendors } = useStore();
  const v = vendors.find((x) => x.id === id);
  const notFound = (
    <Page>
      <PageHeader title="Not found" subtitle={`No store with id ${id}`} onBack={() => router.back()} />
    </Page>
  );
  return { v, notFound };
}

/* ------------------------------ Revenue (page 38) ----------------------------- */

const revCols: Column<RevenueRow>[] = [
  { key: 'date', title: 'Date', width: 130, sortable: true, value: (r) => dateNum(r.date) },
  { key: 'orderId', title: 'Order id', width: 120 },
  { key: 'earnings', title: 'Total Earnings', width: 140, sortable: true, render: (r) => inr(r.earnings) },
  { key: 'commission', title: 'Total Commissions', width: 150, sortable: true, render: (r) => inr(r.commission) },
];

export function VendorRevenue() {
  const router = useRouter();
  const { v, notFound } = useVendorParam();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const all = useMemo(() => (v ? revenueFor(v) : []), [v]);
  if (!v) return notFound;
  const rows = all.filter((r) => {
    if (q.trim() && !r.orderId.includes(q.trim())) return false;
    const d = dateNum(r.date);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });
  const total = rows.reduce((t, r) => t + r.earnings, 0);
  const comm = rows.reduce((t, r) => t + r.commission, 0);
  return (
    <Page>
      <PageHeader title="Revenue details" subtitle={v.store.name} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`revenue-${v.id}`, revCols, rows)} />} />
      <Row wrap gap={14}>
        <Badge label={`Total Revenue · ${inr(total)}`} tone="brand" />
        <Badge label={`Total Commission · ${inr(comm)}`} tone="warning" />
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search order id" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={revCols} data={rows} pageSize={10} emptyText="No orders in this range" />
    </Page>
  );
}

/* --------------------------- Timings (pages 39–41) ---------------------------- */

const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const toMins = (t: string) => {
  const [hm, ap] = t.split(' ');
  const [h, m] = hm.split(':').map(Number);
  return ((h % 12) + (ap === 'PM' ? 12 : 0)) * 60 + m;
};

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [hm, ap = 'AM'] = value.split(' ');
  const mask = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>{label}</Text>
      <Row gap={8}>
        <Input placeholder="HH:MM" value={hm} onChangeText={(t) => onChange(`${mask(t)} ${ap}`)} containerStyle={{ width: 110 }} keyboardType="number-pad" />
        <View style={{ width: 120 }}>
          <Tabs size="sm" tabs={['AM', 'PM'] as const} value={ap as 'AM' | 'PM'} onChange={(x) => onChange(`${hm} ${x}`)} />
        </View>
      </Row>
    </View>
  );
}

export function VendorTimings() {
  const router = useRouter();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [edit, setEdit] = useState<Timing | null>(null);
  const [draft, setDraft] = useState({ open: '', close: '' });
  const [off, setOff] = useState<Timing | null>(null);
  const [offReason, setOffReason] = useState(OFF_REASONS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const setDay = (day: string, patch: Partial<Timing>) => updateVendor(v.id, (x) => ({ ...x, timings: x.timings.map((t) => (t.day === day ? { ...t, ...patch } : t)) }));

  const cols: Column<Timing>[] = [
    { key: 'day', title: 'Day', width: 130, render: (t) => <Text style={{ fontWeight: '700', color: colors.text }}>{t.day}</Text> },
    { key: 'open', title: 'Opening Timings', width: 140 },
    { key: 'close', title: 'Closing Timings', width: 140 },
    { key: 'off', title: 'Temporary Off', width: 120, render: (t) => <Toggle value={t.off} onChange={(on) => (on ? (setOff(t), setOffReason(OFF_REASONS[0])) : (setDay(t.day, { off: false, offReason: undefined }), setToast(`${t.day} is open again`)))} /> },
    { key: 'offReason', title: 'Off Reason', width: 140, render: (t) => (t.off ? <Badge label={t.offReason ?? 'Off'} tone="danger" /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
    {
      key: 'actions', title: 'Action', width: 90,
      render: (t) => (
        <CellAction
          icon="create-outline"
          onPress={() => {
            setEdit(t);
            setDraft({ open: t.open, close: t.close });
            setErr(null);
          }}
        />
      ),
    },
  ];

  return (
    <Page>
      <PageHeader title="Timings" subtitle={v.store.name} onBack={() => router.back()} />
      <DataTable columns={cols} data={v.timings} pageSize={7} />

      <AppModal visible={!!edit} onClose={() => setEdit(null)} title={`Edit timings · ${edit?.day ?? ''}`} width={440}>
        <View style={{ gap: 14 }}>
          <TimeField label="Opening Timing" value={draft.open} onChange={(open) => setDraft({ ...draft, open })} />
          <TimeField label="Closing Timing" value={draft.close} onChange={(close) => setDraft({ ...draft, close })} />
          <ErrorText>{err}</ErrorText>
          <Button
            title="Save Changes"
            style={{ alignSelf: 'center', minWidth: 180 }}
            onPress={() => {
              if (!TIME_RE.test(draft.open) || !TIME_RE.test(draft.close)) return setErr('Enter times as HH:MM, e.g. 09:30');
              if (toMins(draft.close) === toMins(draft.open)) return setErr('Opening and closing time cannot be the same');
              setDay(edit!.day, draft);
              setToast(`${edit!.day} timings updated`);
              setEdit(null);
            }}
          />
        </View>
      </AppModal>

      <AppModal visible={!!off} onClose={() => setOff(null)} title={`Disable Availability · ${off?.day ?? ''}`} width={420}>
        <View style={{ gap: 14 }}>
          <RadioGroup options={OFF_REASONS} value={offReason} onChange={setOffReason} />
          <Button
            title="Submit"
            variant="danger"
            style={{ alignSelf: 'center', minWidth: 160 }}
            onPress={() => {
              setDay(off!.day, { off: true, offReason });
              setToast(`${off!.day} marked off (${offReason})`);
              setOff(null);
            }}
          />
        </View>
      </AppModal>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/* ---------------------------- Branches (page 56) ------------------------------ */

export function VendorBranches() {
  const router = useRouter();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [city, setCity] = useState('All cities');
  if (!v) return notFound;
  const cities = Array.from(new Set(v.branches.map((b) => b.city)));
  const rows = v.branches.filter((b) => {
    const t = q.trim().toLowerCase();
    if (t && !`${b.name} ${b.manager} ${b.phone} ${b.email}`.toLowerCase().includes(t)) return false;
    if (city !== 'All cities' && b.city !== city) return false;
    const d = dateNum(b.addedOn.replace(/\/(\d\d)$/, '/20$1'));
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  const cols: Column<Branch>[] = [
    { key: 'addedOn', title: 'Added on', width: 100 },
    { key: 'img', title: 'Branch image', width: 80, render: (b) => <PersonImage name={b.name} /> },
    { key: 'name', title: 'Branch name', width: 170, render: (b) => <Text style={{ fontWeight: '700', color: colors.text }}>{b.name}</Text> },
    { key: 'address', title: 'Address', width: 160 },
    { key: 'city', title: 'City', width: 100 },
    { key: 'mimg', title: 'Manager Image', width: 80, render: (b) => <PersonImage name={b.manager} /> },
    { key: 'manager', title: 'Manager Name', width: 140 },
    { key: 'phone', title: 'Phone no.', width: 140 },
    { key: 'email', title: 'Mail Id', width: 200 },
    { key: 'staff', title: 'Total Staff', width: 80 },
    { key: 'coupons', title: 'Total Coupons', width: 90 },
    { key: 'offers', title: 'Total Enrolled offers', width: 100 },
    { key: 'items', title: 'Total Items', width: 80 },
    { key: 'rating', title: 'Overall ratings', width: 120, render: (b) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{b.rating.toFixed(1)}</Text><Stars value={b.rating} size={11} /></Row> },
    { key: 'orders', title: 'Total Orders', width: 90, sortable: true },
    { key: 'takeAwayOrders', title: 'Total take away orders', width: 110 },
    { key: 'revenue', title: 'Total Revenues', width: 120, sortable: true, render: (b) => inr(b.revenue) },
    { key: 'commission', title: 'Total commissions', width: 120, render: (b) => inr(b.commission) },
    { key: 'available', title: 'Availability Status', width: 110, value: (b) => (b.available ? 'Available' : 'Unavailable'), render: (b) => <Text style={{ fontWeight: '700', color: b.available ? colors.success : colors.danger }}>{b.available ? 'Available' : 'Unavailable'}</Text> },
    {
      key: 'actions', title: 'Action', width: 80,
      render: (b) => <Toggle value={b.available} onChange={(on) => updateVendor(v.id, (x) => ({ ...x, branches: x.branches.map((y) => (y.id === b.id ? { ...y, available: on } : y)) }))} />,
    },
  ];

  return (
    <Page>
      <PageHeader title="Branches" subtitle={`${v.store.name} · ${v.branches.length} branches`} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`branches-${v.id}`, cols, rows)} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search branch or manager" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All cities', ...cities]} value={city} onChange={setCity} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No branches" />
    </Page>
  );
}

