import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore } from '@/context/store';
import { vendorName, type Vendor, type VendorKind, type VendorStatus } from '@/data/vendors';
import { BankModal, ChargesModal, DocsModal, RejectModal, RejectedReasonModal } from './modals';
import { colors } from '@/theme';

const TABS = ['Approved owners', 'Request for verification', 'Rejected owners'] as const;
const TAB_STATUS: Record<(typeof TABS)[number], VendorStatus> = { 'Approved owners': 'approved', 'Request for verification': 'pending', 'Rejected owners': 'rejected' };

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Approved / verification / rejected vendor lists (restaurant pages 37, 57–64).
 * Built generic so Grocery and Pharmacy stores (M5) reuse it with their own `kind` and routes.
 */
export function VendorList({ kind, title, noun, basePath, catalogueLabel = 'View Catalogue' }: { kind: VendorKind; title: string; noun: string; basePath: string; catalogueLabel?: string }) {
  const router = useRouter();
  const { vendors, areas, updateVendor, drugTypes } = useStore();
  const isRest = kind === 'restaurant';
  const isPharma = kind === 'pharmacy';
  const prefLabel = isPharma ? 'Drug Preference' : 'Dietary Preference';
  const allPref = isPharma ? 'All drug types' : 'All diets';
  const prefOptions = isPharma ? drugTypes.map((d) => d.name) : ['Veg', 'Non-Veg', 'Vegan'];
  const [tab, setTab] = useState<(typeof TABS)[number]>('Approved owners');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [diet, setDiet] = useState(kind === 'pharmacy' ? 'All drug types' : 'All diets');
  const [city, setCity] = useState('All cities');
  const [take, setTake] = useState('Take away: All');
  const [area, setArea] = useState('All areas');
  const [docs, setDocs] = useState<Vendor | null>(null);
  const [bank, setBank] = useState<Vendor | null>(null);
  const [charges, setCharges] = useState<{ v: Vendor; mode: 'approve' | 'edit' } | null>(null);
  const [reject, setReject] = useState<Vendor | null>(null);
  const [reason, setReason] = useState<Vendor | null>(null);
  const [avail, setAvail] = useState<Vendor | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = TAB_STATUS[tab];
  const mine = vendors.filter((v) => v.kind === kind);
  const counts = { approved: 0, pending: 0, rejected: 0 } as Record<VendorStatus, number>;
  mine.forEach((v) => counts[v.status]++);
  const cities = Array.from(new Set(mine.map((v) => v.store.city)));
  const areaName = (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return mine.filter((v) => {
      if (v.status !== status) return false;
      if (t && !`${v.id} ${vendorName(v)} ${v.owner.phone} ${v.owner.email} ${v.store.name}`.toLowerCase().includes(t)) return false;
      if (diet !== allPref && !v.diet.includes(diet)) return false;
      if (city !== 'All cities' && v.store.city !== city) return false;
      if (isRest && take === 'Take away: Yes' && !v.takeAway) return false;
      if (isRest && take === 'Take away: No' && v.takeAway) return false;
      if (area !== 'All areas' && areaName(v.areaId) !== area) return false;
      const d = dateNum(v.joinedOn);
      if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
      if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
      return true;
    });
  }, [mine, status, q, diet, city, take, area, from, to, areas]);

  const go = (path: string, v: Vendor) => router.push({ pathname: `${basePath}/${path}` as any, params: { id: v.id } });
  const view = (onPress: () => void) => <Button title="View" size="sm" variant="secondary" onPress={onPress} />;

  const base: Column<Vendor>[] = [
    { key: 'joinedOn', title: 'Joined on', width: 100, sortable: true, value: (v) => dateNum(v.joinedOn) },
    { key: 'area', title: 'Area name', width: 140, value: (v) => areaName(v.areaId) },
    { key: 'img', title: 'Image', width: 64, render: (v) => <PersonImage name={vendorName(v)} uri={v.owner.image} /> },
    { key: 'name', title: 'Name', width: 140, sortable: true, value: (v) => vendorName(v) },
    { key: 'phone', title: 'Phone no', width: 140, value: (v) => v.owner.phone },
    { key: 'email', title: 'Mail Id', width: 180, value: (v) => v.owner.email },
    { key: 'store', title: `${noun} name`, width: 150, sortable: true, value: (v) => v.store.name, render: (v) => <Text style={{ fontWeight: '700', color: colors.text }}>{v.store.name}</Text> },
    { key: 'logo', title: 'Image', width: 64, render: (v) => <PersonImage name={v.store.name} uri={v.store.logo} /> },
    { key: 'sphone', title: `${noun} Phone no.`, width: 140, value: (v) => v.store.phone },
    { key: 'semail', title: `${noun} email id`, width: 170, value: (v) => v.store.email },
    { key: 'addr', title: `${noun} address`, width: 190, value: (v) => `${v.store.address1}, ${v.store.address2}` },
    { key: 'city', title: 'City', width: 90, value: (v) => v.store.city },
    { key: 'diet', title: prefLabel, width: 120, value: (v) => v.diet.join(', '), render: (v) => <Text style={{ fontSize: 12, color: colors.text }}>{v.diet.join('\n')}</Text> },
    { key: 'min', title: 'Min Order Value', width: 100, value: (v) => v.minOrder, render: (v) => inr(v.minOrder) },
    ...(isRest ? [{ key: 'take', title: 'Take away orders', width: 90, value: (v: Vendor) => (v.takeAway ? 'Yes' : 'No') }] : []),
    { key: 'delivery', title: 'Delivery option', width: 140, value: (v) => v.delivery },
  ];

  const docsCols: Column<Vendor>[] = [
    { key: 'docs', title: 'View documents', width: 90, align: 'center', render: (v) => <CellAction icon="eye-outline" onPress={() => setDocs(v)} /> },
    { key: 'bank', title: 'View bank details', width: 100, align: 'center', render: (v) => <CellAction icon="eye-outline" onPress={() => setBank(v)} /> },
  ];

  const approvedCols: Column<Vendor>[] = [
    ...base,
    { key: 'radius', title: 'Delivery Radius', width: 90, value: (v) => `${v.charges.deliveryRadius}km` },
    { key: 'staff', title: 'Total Staffs', width: 80, value: (v) => v.stats.staff },
    { key: 'coupons', title: 'Total Coupon', width: 80, value: (v) => v.stats.coupons },
    { key: 'offers', title: 'Total Enrolled Offer', width: 90, value: (v) => v.stats.offers },
    { key: 'itemCount', title: 'Total Items added', width: 90, value: (v) => v.items.length },
    { key: 'rating', title: 'Overall rating', width: 120, value: (v) => v.stats.rating.toFixed(1), render: (v) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{v.stats.rating.toFixed(1)}</Text><Stars value={v.stats.rating} size={11} /></Row> },
    ...docsCols,
    { key: 'orders', title: isRest ? 'Total Orders' : 'Total Daily Orders', width: 90, sortable: true, value: (v) => v.stats.orders },
    { key: 'tOrders', title: isRest ? 'Total Take away orders' : 'Total schedule orders', width: 100, value: (v) => v.stats.takeAwayOrders },
    {
      key: 'revenue', title: 'Total revenue Generated', width: 140, sortable: true, value: (v) => v.stats.revenue,
      render: (v) => <Row gap={2}><Text style={{ fontWeight: '700', color: colors.text }}>{inr(v.stats.revenue)}</Text><CellAction icon="eye-outline" onPress={() => go('revenue', v)} /></Row>,
    },
    { key: 'commission', title: 'Total Commission', width: 110, value: (v) => v.stats.commission, render: (v) => inr(v.stats.commission) },
    ...(isRest ? [{ key: 'branches', title: 'View Branches', width: 100, render: (v: Vendor) => view(() => go('branches', v)) }] : []),
    { key: 'avail', title: 'Availability Status', width: 110, value: (v) => (v.available ? 'Available' : 'Unavailable'), render: (v) => <Text style={{ fontWeight: '700', color: v.available ? colors.success : colors.danger }}>{v.available ? 'Available' : 'Unavailable'}</Text> },
    { key: 'timing', title: 'View Timing', width: 80, align: 'center', render: (v) => <CellAction icon="time-outline" onPress={() => go('timings', v)} /> },
    { key: 'comm', title: 'View commission', width: 110, render: (v) => view(() => setCharges({ v, mode: 'edit' })) },
    { key: 'cat', title: catalogueLabel, width: 110, render: (v) => view(() => go('catalogue', v)) },
    {
      key: 'actions', title: 'Action', width: 110,
      render: (v) => (
        <Row gap={6}>
          <CellAction icon="create-outline" onPress={() => go('form', v)} />
          <Toggle value={v.available} onChange={() => setAvail(v)} />
        </Row>
      ),
    },
  ];

  const pendingCols: Column<Vendor>[] = [
    ...base,
    ...docsCols,
    {
      key: 'actions', title: 'Action', width: 110,
      render: (v) => (
        <Row gap={4}>
          <CellAction icon="close-circle" a11y="Reject" color={colors.danger} onPress={() => setReject(v)} />
          <CellAction icon="checkmark-circle" a11y="Approve" color={colors.success} onPress={() => setCharges({ v, mode: 'approve' })} />
        </Row>
      ),
    },
  ];

  const rejectedCols: Column<Vendor>[] = [
    ...base,
    ...docsCols,
    { key: 'reason', title: 'View Rejected reason', width: 120, align: 'center', value: (v) => v.rejection?.reason ?? '', render: (v) => <CellAction icon="eye-outline" color={colors.danger} onPress={() => setReason(v)} /> },
  ];

  const cols = status === 'approved' ? approvedCols : status === 'pending' ? pendingCols : rejectedCols;

  return (
    <Page>
      <PageHeader
        title={title}
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`${kind}-${status}`, cols, rows)} />
            <Button title={`Add new ${noun.toLowerCase()}`} icon="add" onPress={() => router.push(`${basePath}/form` as any)} />
          </>
        }
      />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: -8 }}>
        {counts.approved} approved · {counts.pending} waiting for verification · {counts.rejected} rejected
      </Text>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search by owner, store, phone or email" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={[allPref, ...prefOptions]} value={diet} onChange={setDiet} />
        <Select compact options={['All cities', ...cities]} value={city} onChange={setCity} />
        {isRest && <Select compact options={['Take away: All', 'Take away: Yes', 'Take away: No']} value={take} onChange={setTake} />}
        {status === 'approved' && <Select compact options={['All areas', ...areas.map((a) => a.areaName)]} value={area} onChange={setArea} />}
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${noun.toLowerCase()}s in this list`} />

      <DocsModal v={docs} onClose={() => setDocs(null)} />
      <BankModal v={bank} onClose={() => setBank(null)} />
      <RejectedReasonModal v={reason} onClose={() => setReason(null)} />
      <ChargesModal
        v={charges?.v ?? null}
        mode={charges?.mode ?? 'edit'}
        onClose={() => setCharges(null)}
        onSave={(c) => {
          const { v, mode } = charges!;
          updateVendor(v.id, (x) => ({ ...x, charges: c, ...(mode === 'approve' ? { status: 'approved' as const, rejection: undefined } : {}) }));
          setCharges(null);
          setToast(mode === 'approve' ? `${v.store.name} approved` : 'Commission updated');
        }}
      />
      <RejectModal
        v={reject}
        onClose={() => setReject(null)}
        onReject={(type, why) => {
          updateVendor(reject!.id, (x) => ({ ...x, status: 'rejected', rejection: { type, reason: why } }));
          setToast(`${reject!.store.name} rejected`);
          setReject(null);
        }}
      />
      <ConfirmModal
        visible={!!avail}
        title={avail?.available ? `Make ${noun.toLowerCase()} unavailable` : `Make ${noun.toLowerCase()} available`}
        message={avail?.available ? `${avail?.store.name} will stop receiving new orders until you turn it back on.` : `${avail?.store.name} will start receiving orders again.`}
        confirmText={avail?.available ? 'Turn off' : 'Turn on'}
        danger={avail?.available}
        onClose={() => setAvail(null)}
        onConfirm={() => {
          updateVendor(avail!.id, (x) => ({ ...x, available: !x.available }));
          setToast(`${avail!.store.name} is now ${avail!.available ? 'unavailable' : 'available'}`);
          setAvail(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
