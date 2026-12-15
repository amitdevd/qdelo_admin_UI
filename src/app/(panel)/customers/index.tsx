import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, todayStr, useStore } from '@/context/store';
import { CITIES, cartCount, type Customer } from '@/data/customers';
import {
  AddressesModal, BlockModal, BlockReasonModal, CategoriesModal, NotesModal, NotifyModal, OrdersModal, PlansModal, SendCouponModal, SentCouponsModal,
} from '@/features/customers/modals';
import { pickFile } from '@/utils/pickFile';
import { colors, gradients, radius } from '@/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { CountUp } from '@/components/ui/motion';

type Popup =
  | { kind: 'address' | 'plans' | 'categories' | 'past' | 'cancelled' | 'notify' | 'notes' | 'block' | 'reason' | 'coupon' | 'coupons'; c: Customer }
  | null;

/** Pages 16–18, 27–36 — Customer management list and every row action. */
export default function Customers() {
  const router = useRouter();
  const { customers, saveCustomer, updateCustomer } = useStore();
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(params.q ?? '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [city, setCity] = useState('All cities');
  const [status, setStatus] = useState('All status');
  const [popup, setPopup] = useState<Popup>(null);
  const [unblock, setUnblock] = useState<Customer | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const open = (kind: NonNullable<Popup>['kind'], c: Customer) => setPopup({ kind, c });
  const pc = (kind: NonNullable<Popup>['kind']) => (popup?.kind === kind ? customers.find((x) => x.id === popup.c.id) ?? null : null);
  const close = () => setPopup(null);

  const activeCount = customers.filter((c) => c.active).length;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return customers.filter((c) => {
      if (t && !`${c.id} ${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(t)) return false;
      if (city !== 'All cities' && c.city !== city) return false;
      if (status === 'Active' && !c.active) return false;
      if (status === 'In-Active' && c.active) return false;
      const d = dateNum(c.joinedOn);
      if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
      if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
      return true;
    });
  }, [customers, q, city, status, from, to]);

  const eye = (kind: NonNullable<Popup>['kind']) => (c: Customer) => <CellAction icon="eye-outline" onPress={() => open(kind, c)} />;

  const cols: Column<Customer>[] = [
    { key: 'joinedOn', title: 'Joined on', width: 100, sortable: true, value: (c) => dateNum(c.joinedOn) },
    { key: 'image', title: 'Image', width: 64, render: (c) => <PersonImage name={c.name} uri={c.image} /> },
    { key: 'name', title: 'Customer name', width: 140, sortable: true, render: (c) => <Text style={{ fontWeight: '700', color: colors.text }}>{c.name}</Text> },
    { key: 'phone', title: 'Phone no.', width: 150, render: (c) => <Verified text={c.phone} ok={c.phoneVerified} /> },
    { key: 'email', title: 'Email Id', width: 190, render: (c) => <Verified text={c.email} ok={c.emailVerified} /> },
    { key: 'diet', title: 'Dietary preferences', width: 120, value: (c) => c.diet.join(', '), render: (c) => <Text style={{ fontSize: 12, color: colors.text }}>{c.diet.join('\n')}</Text> },
    { key: 'city', title: 'City', width: 90, sortable: true },
    { key: 'address', title: 'View saved address', width: 100, align: 'center', render: eye('address') },
    { key: 'plans', title: 'View plans', width: 80, align: 'center', render: eye('plans') },
    {
      key: 'orders', title: 'Total Past orders', width: 100, align: 'center', sortable: true, value: (c) => c.orderCount,
      render: (c) => (
        <Row gap={2}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{c.orderCount}</Text>
          <CellAction icon="eye-outline" onPress={() => open('past', c)} />
        </Row>
      ),
    },
    { key: 'cats', title: 'Top order category', width: 100, align: 'center', value: (c) => c.topCategories.join(', '), render: eye('categories') },
    { key: 'cancelled', title: 'Recent cancelled orders', width: 110, align: 'center', render: eye('cancelled') },
    { key: 'behavior', title: 'Order behavior', width: 130, render: (c) => <Text style={{ fontSize: 12, fontWeight: '700', color: c.behavior === 'High refund' || c.behavior === 'Frequent canceller' ? colors.danger : colors.success }}>{c.behavior}</Text> },
    { key: 'lastActive', title: 'Last active on', width: 160 },
    { key: 'device', title: 'Last device used', width: 120 },
    {
      key: 'wallet', title: 'Wallet Amount', width: 110, sortable: true, value: (c) => c.wallet,
      render: (c) => (
        <Pressable onPress={() => router.push({ pathname: '/customers/wallet', params: { id: c.id } })}>
          <Text style={{ color: colors.brand, fontWeight: '800', textDecorationLine: 'underline' }}>₹{c.wallet.toFixed(0)}</Text>
        </Pressable>
      ),
    },
    {
      key: 'cart', title: 'Items in cart', width: 100, align: 'center', value: (c) => cartCount(c),
      render: (c) => (
        <Row gap={2}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{cartCount(c)}</Text>
          <CellAction icon="eye-outline" onPress={() => router.push({ pathname: '/customers/cart', params: { id: c.id } })} />
        </Row>
      ),
    },
    { key: 'notify', title: 'Action', width: 165, render: (c) => <Button title="Send notifications" size="sm" variant="success" onPress={() => open('notify', c)} /> },
    { key: 'notes', title: 'Add notes', width: 120, render: (c) => <Button title={c.notes ? 'View note' : 'Add note'} size="sm" variant={c.notes ? 'secondary' : 'outline'} onPress={() => open('notes', c)} /> },
    { key: 'status', title: 'Status', width: 90, value: (c) => (c.active ? 'Active' : 'In-Active'), render: (c) => <Text style={{ fontWeight: '700', color: c.active ? colors.success : colors.danger }}>{c.active ? 'Active' : 'In-Active'}</Text> },
    {
      key: 'edit', title: 'Action', width: 110,
      render: (c) => (
        <Row gap={6}>
          <CellAction icon="create-outline" onPress={() => router.push({ pathname: '/customers/form', params: { id: c.id } })} />
          <Toggle value={c.active} onChange={(v) => (v ? setUnblock(c) : open('block', c))} />
        </Row>
      ),
    },
    { key: 'reason', title: 'View Reason', width: 90, align: 'center', render: (c) => (c.block ? <CellAction icon="eye-outline" color={colors.danger} onPress={() => open('reason', c)} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
    { key: 'coupon', title: 'Send new Coupon', width: 160, render: (c) => <Button title="Send new coupon" size="sm" variant="success" onPress={() => open('coupon', c)} /> },
    { key: 'coupons', title: 'Sent Coupons', width: 100, render: (c) => <Button title="View" size="sm" variant="secondary" onPress={() => open('coupons', c)} /> },
  ];

  const importCsv = async () => {
    const f = await pickFile('.csv,text/csv');
    if (!f) return;
    try {
      const text = await (await fetch(f.uri)).text();
      const lines = text.split(/\r?\n/).map((l) => l.split(',').map((x) => x.replace(/^"|"$/g, '').trim()));
      const head = lines[0].map((h) => h.toLowerCase());
      const idx = (k: string) => head.findIndex((h) => h.includes(k));
      const [iN, iP, iE, iC] = [idx('name'), idx('phone'), idx('mail'), idx('city')];
      if (iN < 0 || iP < 0) return setToast('CSV needs at least "name" and "phone" columns');
      const added = lines.slice(1).filter((r) => r[iN] && r[iP]);
      added.forEach((r, k) =>
        saveCustomer({
          ...customers[0], id: `C${Date.now()}${k}`, joinedOn: todayStr(), name: r[iN], phone: r[iP], phoneVerified: false, email: iE >= 0 ? r[iE] : '', emailVerified: false,
          city: iC >= 0 && r[iC] ? r[iC] : CITIES[0], image: undefined, addresses: [], plans: [], orderCount: 0, topCategories: [], pastOrders: [], cancelledOrders: [], walletTxns: [], wallet: 0, cart: [], cartNotices: {}, notices: [], notes: '', active: true, block: undefined, coupons: [], behavior: 'Regular', lastActive: '—', device: '—',
        }),
      );
      setToast(`${added.length} customers imported`);
    } catch {
      setToast('Could not read that file');
    }
  };

  return (
    <Page>
      <PageHeader
        title="Customer Management"
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('customers', cols, rows)} />
            <Button title="Import" icon="cloud-upload-outline" variant="outline" onPress={importCsv} />
          </>
        }
      />

      <Row wrap gap={14}>
        <StatTile label="Total active Customers" value={activeCount} active={status === 'Active'} onPress={() => setStatus(status === 'Active' ? 'All status' : 'Active')} />
        <StatTile label="Total In-active Customers" value={customers.length - activeCount} danger active={status === 'In-Active'} onPress={() => setStatus(status === 'In-Active' ? 'All status' : 'In-Active')} />
      </Row>

      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <Button title="Add new customer" icon="person-add-outline" variant="success" onPress={() => router.push('/customers/form')} />
        <SearchInput value={q} onChange={setQ} placeholder="Search customer" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All cities', ...CITIES]} value={city} onChange={setCity} />
        <Select compact options={['All status', 'Active', 'In-Active']} value={status} onChange={setStatus} />
      </Row>

      <DataTable columns={cols} data={rows} emptyText="No customers match these filters" />

      <AddressesModal c={pc('address')} onClose={close} />
      <PlansModal c={pc('plans')} onClose={close} />
      <CategoriesModal c={pc('categories')} onClose={close} />
      <OrdersModal c={pc('past')} kind="past" onClose={close} />
      <OrdersModal c={pc('cancelled')} kind="cancelled" onClose={close} />
      <SentCouponsModal c={pc('coupons')} onClose={close} />
      <BlockReasonModal c={pc('reason')} onClose={close} />
      <NotifyModal
        visible={popup?.kind === 'notify'}
        to={popup?.c.name}
        onClose={close}
        onSend={(n) => {
          updateCustomer(popup!.c.id, (c) => ({ ...c, notices: [n, ...c.notices] }));
          setToast(`Notification sent to ${popup!.c.name}`);
        }}
      />
      <NotesModal
        c={pc('notes')}
        onClose={close}
        onSave={(notes) => {
          updateCustomer(popup!.c.id, (c) => ({ ...c, notes }));
          close();
          setToast(notes ? 'Note saved' : 'Note deleted');
        }}
      />
      <BlockModal
        c={pc('block')}
        onClose={close}
        onBlock={(block) => {
          updateCustomer(popup!.c.id, (c) => ({ ...c, active: false, block }));
          close();
          setToast(`${popup!.c.name} blocked (${block.type.toLowerCase()})`);
        }}
      />
      <SendCouponModal
        c={pc('coupon')}
        onClose={close}
        onSend={(k) => {
          updateCustomer(popup!.c.id, (c) => ({ ...c, coupons: [k, ...c.coupons] }));
          close();
          setToast(`Coupon ${k.code} sent to ${popup!.c.name}`);
        }}
      />
      <ConfirmModal
        visible={!!unblock}
        title="Unblock customer"
        message={`Unblock ${unblock?.name}? They will be able to log in and order again.`}
        confirmText="Unblock"
        onClose={() => setUnblock(null)}
        onConfirm={() => {
          updateCustomer(unblock!.id, (c) => ({ ...c, active: true, block: undefined }));
          setToast(`${unblock!.name} unblocked`);
          setUnblock(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function Verified({ text, ok }: { text: string; ok: boolean }) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: colors.text }} numberOfLines={1}>
        {text}
      </Text>
      <Row gap={3}>
        <Ionicons name={ok ? 'checkmark-circle' : 'alert-circle'} size={11} color={ok ? colors.success : colors.warning} />
        <Text style={{ fontSize: 11, color: ok ? colors.success : colors.warning }}>{ok ? 'Verified' : 'Not-Verified'}</Text>
      </Row>
    </View>
  );
}

function StatTile({ label, value, danger, active, onPress }: { label: string; value: number; danger?: boolean; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ hovered }: any) => [{ borderRadius: radius.lg, minWidth: 230, flexGrow: 1, maxWidth: 320 }, hovered && { transform: [{ translateY: -2 }] }]}>
      <LinearGradient
        colors={danger ? gradients.danger : gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.lg, padding: 18, gap: 4, borderWidth: 2, borderColor: active ? colors.accent : 'transparent' }}
      >
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>{label}</Text>
        <CountUp value={value} style={{ color: '#fff', fontSize: 32, fontWeight: '900' }} />
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>{active ? 'Filter on · tap to clear' : 'Tap to filter'}</Text>
      </LinearGradient>
    </Pressable>
  );
}
