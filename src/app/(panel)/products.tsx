import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, CellAction, DataTable, DateInput, ErrorText, Input, Note, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import { KIND_LABEL, type ProductRequest } from '@/data/catalog';
import { ProductDetailModal } from '@/features/catalog/ProductDetail';
import { colors } from '@/theme';

const TABS = ['Pending', 'Approved', 'Rejected'] as const;
const LIMITS = ['Till 25', 'Till 50', 'Till 75', 'Till 100'];
const full = (s: string) => s.replace(/\/(\d\d)$/, '/20$1');
const todayShort = () => new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2');

/** Pages 172–179 — Product approval queue for vendor-added products. */
export default function Products() {
  const { products, openLimit, setOpenLimit } = useCatalog();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Pending');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('All vendor types');
  const [cat, setCat] = useState('All categories');
  const [sub, setSub] = useState('All sub-categories');
  const [avail, setAvail] = useState('All status');
  const [view, setView] = useState<ProductRequest | null>(null);
  const [reject, setReject] = useState<ProductRequest | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [showReason, setShowReason] = useState<ProductRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = tab.toLowerCase() as ProductRequest['status'];
  const inTab = products.list.filter((p) => p.status === status);
  const pendingCount = products.list.filter((p) => p.status === 'pending').length;
  const catOptions = Array.from(new Set(inTab.filter((p) => type === 'All vendor types' || KIND_LABEL[p.vendorKind] === type).map((p) => p.category)));
  const subOptions = Array.from(new Set(inTab.filter((p) => p.sub && (cat === 'All categories' || p.category === cat)).map((p) => p.sub!)));

  const rows = useMemo(
    () =>
      inTab.filter((p) => {
        const t = q.trim().toLowerCase();
        if (t && !`${p.vendorName} ${p.store} ${p.item.name} ${p.item.sku}`.toLowerCase().includes(t)) return false;
        if (type !== 'All vendor types' && KIND_LABEL[p.vendorKind] !== type) return false;
        if (cat !== 'All categories' && p.category !== cat) return false;
        if (sub !== 'All sub-categories' && p.sub !== sub) return false;
        if (status === 'approved' && avail !== 'All status' && (avail === 'Available') !== p.available) return false;
        const d = dateNum(full(p.addedOn));
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }),
    [inTab, q, type, cat, sub, avail, from, to, status],
  );

  const base: Column<ProductRequest>[] = [
    { key: 'img', title: 'Vendor image', width: 80, render: (p) => <PersonImage name={p.vendorName} /> },
    { key: 'vendorName', title: 'Vendor name', width: 140 },
    { key: 'type', title: 'Vendor type', width: 100, value: (p) => KIND_LABEL[p.vendorKind] },
    { key: 'store', title: 'Store name', width: 150 },
    { key: 'category', title: 'Category name', width: 130 },
    { key: 'sub', title: 'Sub-category name', width: 130, value: (p) => p.sub ?? '—' },
    { key: 'item', title: 'View item', width: 160, value: (p) => p.item.name, render: (p) => <Row gap={4}><Text style={{ color: colors.text, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{p.item.name}</Text><CellAction icon="eye-outline" a11y={`View ${p.item.name}`} onPress={() => setView(p)} /></Row> },
    { key: 'addedOn', title: 'Added on', width: 90, sortable: true, value: (p) => dateNum(full(p.addedOn)) },
  ];

  const cols: Column<ProductRequest>[] =
    status === 'pending'
      ? [
          ...base,
          {
            key: 'actions', title: 'Action', width: 100,
            render: (p) => (
              <Row gap={4}>
                <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${p.item.name}`} onPress={() => { setReject(p); setReason(''); setErr(null); }} />
                <CellAction icon="checkmark-circle" color={colors.success} a11y={`Approve ${p.item.name}`} onPress={() => { products.update(p.id, (x) => ({ ...x, status: 'approved', available: true })); setToast(`${p.item.name} approved and live in ${p.store}`); }} />
              </Row>
            ),
          },
        ]
      : status === 'approved'
        ? [
            ...base,
            { key: 'sales', title: 'Total Sales', width: 100, sortable: true },
            { key: 'available', title: 'Current Status', width: 120, value: (p) => (p.available ? 'Available' : 'Out of stock'), render: (p) => <Badge label={p.available ? 'Available' : 'Out of stock'} tone={p.available ? 'success' : 'danger'} /> },
            { key: 'actions', title: 'Action', width: 110, render: (p) => <Button title="Move to pending" size="sm" variant="ghost" onPress={() => { products.update(p.id, (x) => ({ ...x, status: 'pending' })); setToast(`${p.item.name} moved back to pending`); }} /> },
          ]
        : [
            ...base,
            { key: 'rejectedOn', title: 'Rejected on', width: 100 },
            { key: 'reason', title: 'Rejected reason', width: 110, align: 'center', render: (p) => <CellAction icon="eye-outline" color={colors.danger} a11y={`Rejected reason of ${p.item.name}`} onPress={() => setShowReason(p)} /> },
          ];

  return (
    <Page>
      <PageHeader title="Product Management" subtitle="Products added by vendors go live only after approval" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`products-${status}`, cols, rows)} />} />
      <View style={{ maxWidth: 480 }}>
        <Tabs tabs={TABS} value={tab} onChange={(t) => { setTab(t); setCat('All categories'); setSub('All sub-categories'); }} />
      </View>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search vendor, store, item or SKU" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All vendor types', 'Restaurant', 'Grocery', 'Pharmacy']} value={type} onChange={(v) => { setType(v); setCat('All categories'); setSub('All sub-categories'); }} />
        <Select compact options={['All categories', ...catOptions]} value={cat} onChange={(v) => { setCat(v); setSub('All sub-categories'); }} />
        <Select compact options={['All sub-categories', ...subOptions]} value={sub} onChange={setSub} />
        {status === 'approved' && <Select compact options={['All status', 'Available', 'Out of stock']} value={avail} onChange={setAvail} />}
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'center' }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>Open product list</Text>
        <Select compact options={LIMITS} value={`Till ${openLimit}`} onChange={(v) => { setOpenLimit(Number(v.split(' ')[1])); setToast(`Vendors can now submit products until ${v.split(' ')[1]} are pending`); }} />
        <Text style={{ color: pendingCount >= openLimit ? colors.danger : colors.textMuted, fontSize: 12 }}>
          {pendingCount} of {openLimit} pending · {pendingCount >= openLimit ? 'list is closed for new submissions' : 'vendors can submit new products'}
        </Text>
      </Row>
      <Note>"Open product list" keeps vendor submissions open until this many products are waiting for approval.</Note>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} products`} />

      <ProductDetailModal item={view?.item ?? null} kind={view?.vendorKind} store={view?.store} onClose={() => setView(null)} />
      <AppModal visible={!!reject} onClose={() => setReject(null)} title={`Rejected reason · ${reject?.item.name ?? ''}`}>
        <View style={{ gap: 12 }}>
          <Input label="Reason (shown to the vendor)" multiline value={reason} onChangeText={setReason} />
          <ErrorText>{err}</ErrorText>
          <Button
            title="Submit"
            variant="danger"
            style={{ alignSelf: 'center', minWidth: 160 }}
            onPress={() => {
              if (!reason.trim()) return setErr('Write the reason for rejection');
              products.update(reject!.id, (x) => ({ ...x, status: 'rejected', reason: reason.trim(), rejectedOn: todayShort() }));
              setToast(`${reject!.item.name} rejected`);
              setReject(null);
            }}
          />
        </View>
      </AppModal>
      <AppModal visible={!!showReason} onClose={() => setShowReason(null)} title="Rejected reason">
        <Text style={{ color: colors.text, lineHeight: 21 }}>{showReason?.reason}</Text>
      </AppModal>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
