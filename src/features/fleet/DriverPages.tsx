import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { AppModal, Badge, Button, DataTable, DateInput, ErrorText, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, exportCsv, type Column } from '@/components/ui';
import { CountUp } from '@/components/ui/motion';
import { AmountModal } from '@/features/customers/modals';
import { dateNum, todayStr } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { nowStamp } from '@/data/customers';
import { DRIVER_TXN_TYPES, driverName, driverRevenue, earningGoals, ordersByDay, workingHours, type Driver, type DriverTxn, type Warning } from '@/data/drivers';
import { colors, gradients, radius } from '@/theme';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function useDriver(): { d: Driver | undefined; notFound: React.ReactElement } {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { drivers } = useFleet();
  const d = drivers.list.find((x) => x.id === id);
  return { d, notFound: <Page><PageHeader title="Not found" subtitle={`No driver with id ${id}`} onBack={() => router.back()} /></Page> };
}

const inRange = (date: string, from: string, to: string) => {
  const d = dateNum(date);
  if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
  if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
  return true;
};

function Total({ label, value, prefix = '' }: { label: string; value: number; prefix?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingVertical: 12, paddingHorizontal: 18, borderRadius: radius.lg, backgroundColor: colors.brandSoft, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ color: colors.brandDeep, fontWeight: '700' }}>{label}</Text>
      <CountUp value={value} format={(n) => `${prefix}${n.toLocaleString('en-IN')}`} style={{ color: colors.brandDeep, fontWeight: '900', fontSize: 22 }} />
    </View>
  );
}

function DayMonthFilters({ from, to, day, month, set }: { from: string; to: string; day: string; month: string; set: (p: Partial<{ from: string; to: string; day: string; month: string }>) => void }) {
  return (
    <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
      <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
        <DateInput label="From" value={from} onChange={(v) => set({ from: v })} />
        <DateInput label="To" value={to} onChange={(v) => set({ to: v })} />
      </View>
      <Select compact options={['All days', ...DAYS]} value={day} onChange={(v) => set({ day: v })} />
      <Select compact options={['All months', ...MONTHS]} value={month} onChange={(v) => set({ month: v })} />
    </Row>
  );
}

/* ------------------------------ Wallet (108–110) ------------------------------ */

const walletCols: Column<DriverTxn>[] = [
  { key: 'id', title: 'Transaction Id', width: 120 },
  { key: 'type', title: 'Type', width: 180 },
  { key: 'ref', title: 'Order Id', width: 110, value: (t) => t.ref ?? '—' },
  { key: 'at', title: 'Date & Time', width: 190, sortable: true, value: (t) => dateNum(t.at) },
  { key: 'amount', title: 'Amount', width: 100, render: (t) => <Text style={{ fontWeight: '800', color: t.status === 'Credit' ? colors.success : colors.danger }}>{`${t.status === 'Credit' ? '+' : '−'}₹${t.amount}`}</Text> },
  { key: 'status', title: 'Status', width: 90, render: (t) => <Badge label={t.status} tone={t.status === 'Credit' ? 'success' : 'danger'} /> },
  { key: 'reason', title: 'Reason', width: 200, value: (t) => t.reason ?? '—' },
];

export function DriverWallet() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const { drivers, settings } = useFleet();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('All types');
  const [status, setStatus] = useState('All');
  const [mode, setMode] = useState<'add' | 'debit' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!d) return notFound;
  const rows = d.walletTxns.filter((t) => {
    const s = q.trim().toLowerCase();
    if (s && !`${t.id} ${t.ref ?? ''} ${t.reason ?? ''}`.toLowerCase().includes(s)) return false;
    if (type !== 'All types' && t.type !== type) return false;
    if (status !== 'All' && t.status !== status) return false;
    return inRange(t.at, from, to);
  });
  return (
    <Page>
      <PageHeader title="Wallet" subtitle={`${driverName(d)} · ${d.phone}`} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`driver-wallet-${d.id}`, walletCols, rows)} />} />
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.lg, padding: 22, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '700' }}>Total Balance</Text>
          <CountUp value={Math.round(d.wallet * 100)} format={(n) => `₹${(n / 100).toFixed(2)}`} style={{ color: '#fff', fontSize: 38, fontWeight: '900' }} />
          {d.wallet < settings.walletMin && <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '700' }}>Below the ₹{settings.walletMin} minimum balance · cash orders paused</Text>}
        </View>
        <Button title="Add Money" icon="add-circle-outline" variant="success" onPress={() => setMode('add')} />
        <Button title="Debit Money" icon="remove-circle-outline" variant="danger" onPress={() => setMode('debit')} />
      </LinearGradient>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search transaction or order id" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All types', ...DRIVER_TXN_TYPES]} value={type} onChange={setType} />
        <Select compact options={['All', 'Credit', 'Debit']} value={status} onChange={setStatus} />
      </Row>
      <DataTable columns={walletCols} data={rows} emptyText="No transactions" />
      <AmountModal
        mode={mode}
        balance={d.wallet}
        onClose={() => setMode(null)}
        onSave={(amount, reason) => {
          const credit = mode === 'add';
          drivers.update(d.id, (x) => ({
            ...x,
            wallet: Math.round((x.wallet + (credit ? amount : -amount)) * 100) / 100,
            walletTxns: [{ id: `#${Date.now().toString().slice(-6)}`, type: credit ? 'Admin Credited' : 'Admin Debited', at: nowStamp(), amount, status: credit ? 'Credit' : 'Debit', reason }, ...x.walletTxns],
          }));
          setToast(`₹${amount} ${credit ? 'added to' : 'deducted from'} ${driverName(d)}'s wallet`);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/* ---------------------------- Working hours (114) ---------------------------- */

export function WorkingHours() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const [f, setF] = useState({ from: '', to: '', day: 'All days', month: 'All months' });
  const all = useMemo(() => (d ? workingHours(d) : []), [d]);
  if (!d) return notFound;
  const rows = all.filter((r) => inRange(r.date, f.from, f.to) && (f.day === 'All days' || r.day === f.day) && (f.month === 'All months' || r.month === f.month));
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'date', title: 'Date', width: 120, sortable: true, value: (r) => dateNum(r.date) },
    { key: 'day', title: 'Day', width: 110 },
    { key: 'login', title: 'Last logged in at', width: 140 },
    { key: 'logout', title: 'Last logged out at', width: 140 },
    { key: 'hours', title: 'Total Hours', width: 110, sortable: true, render: (r) => `${r.hours} Hrs` },
  ];
  return (
    <Page>
      <PageHeader title="Working hours" subtitle={driverName(d)} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`hours-${d.id}`, cols, rows)} />} />
      <DayMonthFilters {...f} set={(p) => setF({ ...f, ...p })} />
      <Total label="Total Hours" value={rows.reduce((t, r) => t + r.hours, 0)} />
      <DataTable columns={cols} data={rows} pageSize={10} emptyText="No sessions for these filters" />
    </Page>
  );
}

/* ------------------------------ Warnings (115–116) ----------------------------- */

export function Warnings() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const { drivers } = useFleet();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!d) return notFound;
  const rows = d.warnings.filter((w) => inRange(w.sentOn, from, to));
  const cols: Column<Warning>[] = [
    { key: 'sentOn', title: 'Sent on', width: 130, sortable: true, value: (w) => dateNum(w.sentOn) },
    { key: 'message', title: 'Warning message', width: 520 },
  ];
  return (
    <Page>
      <PageHeader title="Warnings" subtitle={driverName(d)} onBack={() => router.back()} actions={<Button title="Send new warning" icon="warning-outline" variant="danger" onPress={() => { setMsg(''); setErr(null); setOpen(true); }} />} />
      <Row wrap gap={10}>
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <Total label="Total Warnings sent" value={d.warnings.length} />
      <DataTable columns={cols} data={rows} emptyText="No warnings sent" />
      <AppModal visible={open} onClose={() => setOpen(false)} title="Send warning">
        <View style={{ gap: 12 }}>
          <Input label="Warning message" multiline placeholder="Eg. Many complaints are coming about late deliveries" value={msg} onChangeText={setMsg} />
          <ErrorText>{err}</ErrorText>
          <Button
            title="Submit"
            variant="danger"
            style={{ alignSelf: 'center', minWidth: 160 }}
            onPress={() => {
              if (msg.trim().length < 5) return setErr('Write the warning message');
              drivers.update(d.id, (x) => ({ ...x, warnings: [{ sentOn: todayStr(), message: msg.trim() }, ...x.warnings] }));
              setOpen(false);
              setToast(`Warning sent to ${driverName(d)}`);
            }}
          />
        </View>
      </AppModal>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/* ---------------------------- Orders completed (117) --------------------------- */

export function OrdersCompleted() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const [f, setF] = useState({ from: '', to: '', day: 'All days', month: 'All months' });
  const all = useMemo(() => (d ? ordersByDay(d) : []), [d]);
  if (!d) return notFound;
  const rows = all.filter((r) => inRange(r.date, f.from, f.to) && (f.day === 'All days' || r.day === f.day) && (f.month === 'All months' || r.month === f.month));
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'date', title: 'Date', width: 130, sortable: true, value: (r) => dateNum(r.date) },
    { key: 'day', title: 'Day', width: 120 },
    { key: 'orders', title: 'Orders completed', width: 150, sortable: true },
  ];
  return (
    <Page>
      <PageHeader title="Orders completed" subtitle={driverName(d)} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`orders-${d.id}`, cols, rows)} />} />
      <DayMonthFilters {...f} set={(p) => setF({ ...f, ...p })} />
      <Total label="Orders completed" value={rows.reduce((t, r) => t + r.orders, 0)} />
      <DataTable columns={cols} data={rows} pageSize={10} emptyText="No orders for these filters" />
    </Page>
  );
}

/* ---------------------------- Revenue details (118) ---------------------------- */

export function DriverRevenue() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const all = useMemo(() => (d ? driverRevenue(d) : []), [d]);
  if (!d) return notFound;
  const rows = all.filter((r) => (!q.trim() || r.orderId.includes(q.trim())) && inRange(r.date, from, to));
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'date', title: 'Date', width: 120, sortable: true, value: (r) => dateNum(r.date) },
    { key: 'orderId', title: 'Order id', width: 110 },
    { key: 'earnings', title: 'Total Earnings', width: 130, sortable: true, render: (r) => `₹${r.earnings}` },
    { key: 'tips', title: 'Total Tips', width: 110, render: (r) => `₹${r.tips}` },
  ];
  return (
    <Page>
      <PageHeader title="Revenue details" subtitle={driverName(d)} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`driver-revenue-${d.id}`, cols, rows)} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search order id" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <Row wrap gap={12}>
        <Total label="Total Revenue" prefix="₹" value={rows.reduce((t, r) => t + r.earnings, 0)} />
        <Total label="Total Tips" prefix="₹" value={rows.reduce((t, r) => t + r.tips, 0)} />
      </Row>
      <DataTable columns={cols} data={rows} pageSize={10} emptyText="No orders in this range" />
    </Page>
  );
}

/* ------------------------------ Earning goal (119) ------------------------------ */

export function EarningGoals() {
  const router = useRouter();
  const { d, notFound } = useDriver();
  const [status, setStatus] = useState('All status');
  const all = useMemo(() => (d ? earningGoals(d) : []), [d]);
  if (!d) return notFound;
  const rows = all.filter((r) => status === 'All status' || r.status === status);
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'month', title: 'Month', width: 120 },
    { key: 'target', title: 'Target goal', width: 120, render: (r) => `₹${r.target.toLocaleString('en-IN')}` },
    { key: 'achieved', title: 'Achieved Goal', width: 130, render: (r) => `₹${r.achieved.toLocaleString('en-IN')}` },
    {
      key: 'progress', title: 'Progress', width: 200,
      render: (r) => (
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden', width: 160 }}>
          <View style={{ width: `${Math.min(100, (r.achieved / r.target) * 100)}%`, height: '100%', backgroundColor: r.achieved >= r.target ? colors.success : colors.accent }} />
        </View>
      ),
    },
    { key: 'status', title: 'Status', width: 140, render: (r) => <Badge label={r.status} tone={r.status === 'Completed' ? 'success' : 'warning'} /> },
  ];
  return (
    <Page>
      <PageHeader title="Earning goal" subtitle={driverName(d)} onBack={() => router.back()} />
      <Row wrap>
        <Select compact options={['All status', 'Completed', 'Not Completed']} value={status} onChange={setStatus} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No goals" />
    </Page>
  );
}
