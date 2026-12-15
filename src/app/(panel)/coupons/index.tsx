import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, ReasonModal, Row, SearchInput, Select, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, isExpired, today, ymd, type Coupon } from '@/data/marketing';
import { VENDORS, vendorName } from '@/data/vendors';
import { ProductListModal, TextModal, VendorListModal, useAreaNames } from '@/features/marketing/bits';
import { colors } from '@/theme';

const TABS = ['Pending', 'Approved', 'Rejected', 'Expired'] as const;

/** Pages 183–193 — vendor and admin coupons. */
export default function Coupons() {
  const router = useRouter();
  const { coupons } = useMarketing();
  const areaNames = useAreaNames();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Pending');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState('Vendor type: All');
  const [type, setType] = useState('Type: All');
  const [desc, setDesc] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [vendors, setVendors] = useState<string[] | null>(null);
  const [products, setProducts] = useState<string[] | null>(null);
  const [reject, setReject] = useState<Coupon | null>(null);
  const [del, setDel] = useState<Coupon | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const inTab = (c: Coupon) =>
    tab === 'Pending' ? c.status === 'pending' : tab === 'Rejected' ? c.status === 'rejected' : tab === 'Expired' ? c.status === 'approved' && isExpired(c.to) : c.status === 'approved' && !isExpired(c.to);
  const rows = useMemo(
    () =>
      coupons.list.filter((c) => {
        if (!inTab(c)) return false;
        const v = VENDORS.find((x) => x.id === c.vendorIds[0]);
        const t = q.trim().toLowerCase();
        if (t && !`${c.name} ${c.code} ${v?.store.name ?? ''} ${v ? vendorName(v) : ''}`.toLowerCase().includes(t)) return false;
        if (kind !== 'Vendor type: All' && KIND_NAME[c.kind] !== kind) return false;
        if (type !== 'Type: All' && c.type !== type) return false;
        if (!isNaN(ymd(from)) && ymd(c.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(c.addedOn) > ymd(to)) return false;
        return true;
      }),
    [coupons.list, tab, q, kind, type, from, to],
  );
  const count = (t: (typeof TABS)[number]) => coupons.list.filter((c) => (t === 'Pending' ? c.status === 'pending' : t === 'Rejected' ? c.status === 'rejected' : t === 'Expired' ? c.status === 'approved' && isExpired(c.to) : c.status === 'approved' && !isExpired(c.to))).length;

  const vendorOf = (c: Coupon) => VENDORS.find((v) => v.id === c.vendorIds[0]);
  const admin = (c: Coupon) => c.createdBy === 'Admin';
  const cols: Column<Coupon>[] = [
    ...(tab === 'Approved' ? [{ key: 'createdBy', title: 'Created By', width: 90, render: (c: Coupon) => <Badge label={c.createdBy} tone={admin(c) ? 'brand' : 'neutral'} /> } as Column<Coupon>] : []),
    { key: 'img', title: 'Vendor image', width: 80, render: (c) => (admin(c) ? <Text style={{ color: colors.textSubtle }}>—</Text> : <PersonImage name={vendorOf(c) ? vendorName(vendorOf(c)!) : 'V'} />) },
    {
      key: 'vendor', title: 'Vendor name', width: 140, value: (c) => (admin(c) ? `${c.vendorIds.length} vendors` : vendorOf(c) ? vendorName(vendorOf(c)!) : '—'),
      render: (c) => (admin(c) ? <Button title={`View (${c.vendorIds.length})`} size="sm" variant="secondary" onPress={() => setVendors(c.vendorIds)} /> : <Text style={{ color: colors.text }}>{vendorOf(c) ? vendorName(vendorOf(c)!) : '—'}</Text>),
    },
    { key: 'kindCol', title: 'Vendor type', width: 100, value: (c) => KIND_NAME[c.kind] },
    { key: 'store', title: 'Store name', width: 140, value: (c) => (admin(c) ? '—' : vendorOf(c)?.store.name ?? '—') },
    ...(tab === 'Approved' ? [{ key: 'area', title: 'Area name', width: 130, value: (c: Coupon) => areaNames(c.areaIds) } as Column<Coupon>] : []),
    { key: 'name', title: 'Coupon name', width: 130 },
    { key: 'code', title: 'Coupon code', width: 110, render: (c) => <Badge label={c.code} tone="dark" /> },
    { key: 'type', title: 'Coupon type', width: 90 },
    { key: 'forCol', title: 'Coupon for', width: 130, value: (c) => (c.forAll ? 'All Products' : 'Specific Products'), render: (c) => (c.forAll ? <Text style={{ color: colors.text }}>All Products</Text> : <Button title="Specific Products" size="sm" variant="ghost" onPress={() => setProducts(c.products)} />) },
    ...(tab === 'Approved' ? [{ key: 'bears', title: 'Bears discount', width: 100 } as Column<Coupon>] : []),
    { key: 'valueCol', title: 'Discount value', width: 100, value: (c) => (c.discountType === 'Percentage' ? `${c.value}%` : `₹${c.value}`) },
    { key: 'minValue', title: 'Minimum value', width: 100, value: (c) => `₹${c.minValue}` },
    { key: 'usageLimit', title: 'Usage limit', width: 80 },
    { key: 'maxDiscount', title: 'Maximum discount', width: 100, value: (c) => `₹${c.maxDiscount}` },
    { key: 'validity', title: 'Validity', width: 170, value: (c) => `${c.from} - ${c.to}`, render: (c) => <Text style={{ color: tab === 'Expired' ? colors.danger : colors.text, fontSize: 12 }}>{c.from} - {c.to}</Text> },
    ...(tab === 'Approved' ? [{ key: 'payment', title: 'Applicable for', width: 100 } as Column<Coupon>] : []),
    { key: 'descCol', title: 'View description', width: 100, value: () => '', render: (c) => <CellAction icon="eye-outline" a11y={`Description of ${c.code}`} onPress={() => setDesc(c.description)} /> },
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (c) => ymd(c.addedOn), render: (c) => <Text style={{ color: colors.text, fontSize: 12 }}>{c.addedOn}</Text> },
    ...(tab === 'Rejected'
      ? [
          { key: 'rejectedOn', title: 'Rejected on', width: 100 } as Column<Coupon>,
          { key: 'reasonCol', title: 'View reason', width: 90, value: (c: Coupon) => c.reason ?? '', render: (c: Coupon) => <CellAction icon="eye-outline" color={colors.danger} a11y={`Reason for ${c.code}`} onPress={() => setReason(c.reason ?? '')} /> } as Column<Coupon>,
        ]
      : []),
    ...(tab === 'Approved' || tab === 'Expired' ? [{ key: 'used', title: 'Total coupon used', width: 100, sortable: true } as Column<Coupon>] : []),
    ...(tab === 'Pending'
      ? [{
          key: 'actions', title: 'Action', width: 100,
          render: (c: Coupon) => (
            <Row gap={4}>
              <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${c.code}`} onPress={() => setReject(c)} />
              <CellAction icon="checkmark-circle" color={colors.success} a11y={`Approve ${c.code}`} onPress={() => { coupons.update(c.id, (x) => ({ ...x, status: 'approved' })); setToast(`${c.code} approved · live for customers`); }} />
            </Row>
          ),
        } as Column<Coupon>]
      : tab === 'Approved'
        ? [{
            key: 'actions', title: 'Action', width: 130,
            render: (c: Coupon) => (
              <Row gap={6}>
                <CellAction icon="create-outline" a11y={`Edit ${c.code}`} onPress={() => router.push(`/coupons/form?id=${c.id}` as any)} />
                <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${c.code}`} onPress={() => setDel(c)} />
                <Toggle value={c.active} onChange={(v) => { coupons.update(c.id, (x) => ({ ...x, active: v })); setToast(`${c.code} ${v ? 'activated' : 'paused'}`); }} />
              </Row>
            ),
          } as Column<Coupon>]
        : []),
  ];

  return (
    <Page>
      <PageHeader
        title="Coupon Management"
        subtitle="Approve vendor coupons and create platform coupons"
        actions={<>
          <Button title="Add new Coupon" icon="add" onPress={() => router.push('/coupons/form' as any)} />
          <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`coupons-${tab.toLowerCase()}`, cols, rows)} />
        </>}
      />
      <View style={{ maxWidth: 620 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row gap={14}>{TABS.map((t) => <Text key={t} style={{ color: colors.textMuted, fontSize: 12 }}>{t}: <Text style={{ fontWeight: '800', color: t === 'Pending' && count(t) ? colors.danger : colors.text }}>{count(t)}</Text></Text>)}</Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search coupon, code, vendor or store" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Vendor type: All', 'Restaurant', 'Grocery', 'Pharmacy']} value={kind} onChange={setKind} />
        <Select compact options={['Type: All', 'Public', 'Private']} value={type} onChange={setType} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} coupons`} />

      <TextModal title="Description" text={desc} onClose={() => setDesc(null)} />
      <TextModal title="Rejected reason" text={reason} onClose={() => setReason(null)} />
      <VendorListModal ids={vendors} onClose={() => setVendors(null)} />
      <ProductListModal names={products} onClose={() => setProducts(null)} />
      <ReasonModal visible={!!reject} title={`Reject reason · ${reject?.code ?? ''}`} freeText onClose={() => setReject(null)} onSubmit={(r) => {
        if (!r.trim()) return;
        coupons.update(reject!.id, (x) => ({ ...x, status: 'rejected', reason: r.trim(), rejectedOn: today() }));
        setToast(`${reject!.code} rejected · vendor notified`);
        setReject(null);
      }} />
      <ConfirmModal visible={!!del} title="Delete coupon" message={`Delete ${del?.code}? Customers who saved it can no longer apply it.`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { coupons.remove(del!.id); setToast(`${del!.code} deleted`); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
