import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import { KIND_LABEL, type DeleteRequest } from '@/data/catalog';
import { ProductDetailModal } from '@/features/catalog/ProductDetail';
import { colors } from '@/theme';

const TABS = ['Pending', 'Approved'] as const;
const full = (s: string) => s.replace(/\/(\d\d)$/, '/20$1');
const todayShort = () => new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2');

/** Pages 180–182 — vendors asking to delete a live product. */
export default function DeleteProductRequests() {
  const { deletes, products } = useCatalog();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Pending');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('All vendor types');
  const [cat, setCat] = useState('All categories');
  const [view, setView] = useState<DeleteRequest | null>(null);
  const [approve, setApprove] = useState<DeleteRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = tab.toLowerCase() as DeleteRequest['status'];
  const inTab = deletes.list.filter((d) => d.status === status);
  const cats = Array.from(new Set(inTab.map((d) => d.category)));
  const rows = inTab.filter((d) => {
    const t = q.trim().toLowerCase();
    if (t && !`${d.vendorName} ${d.store} ${d.item.name}`.toLowerCase().includes(t)) return false;
    if (type !== 'All vendor types' && KIND_LABEL[d.vendorKind] !== type) return false;
    if (cat !== 'All categories' && d.category !== cat) return false;
    const x = dateNum(full(d.requestedOn));
    if (!isNaN(dateNum(from)) && x < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && x > dateNum(to)) return false;
    return true;
  });

  const cols: Column<DeleteRequest>[] = [
    { key: 'img', title: 'Vendor image', width: 80, render: (d) => <PersonImage name={d.vendorName} /> },
    { key: 'vendorName', title: 'Vendor name', width: 140 },
    { key: 'type', title: 'Vendor type', width: 100, value: (d) => KIND_LABEL[d.vendorKind] },
    { key: 'store', title: 'Store name', width: 150 },
    { key: 'category', title: 'Category name', width: 130 },
    { key: 'sub', title: 'Sub-category name', width: 130, value: (d) => d.sub ?? '—' },
    { key: 'item', title: 'View item', width: 160, value: (d) => d.item.name, render: (d) => <Row gap={4}><Text style={{ color: colors.text, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{d.item.name}</Text><CellAction icon="eye-outline" a11y={`View ${d.item.name}`} onPress={() => setView(d)} /></Row> },
    { key: 'requestedOn', title: 'Requested on', width: 110, sortable: true, value: (d) => dateNum(full(d.requestedOn)) },
    ...(status === 'pending'
      ? [{ key: 'actions', title: 'Action', width: 110, render: (d: DeleteRequest) => <Button title="Approve" size="sm" variant="danger" onPress={() => setApprove(d)} /> }]
      : [{ key: 'approvedOn', title: 'Approved on', width: 110 } as Column<DeleteRequest>]),
  ];

  return (
    <Page>
      <PageHeader title="Delete Product request" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`delete-requests-${status}`, cols, rows)} />} />
      <View style={{ maxWidth: 360 }}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search vendor, store or item" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All vendor types', 'Restaurant', 'Grocery', 'Pharmacy']} value={type} onChange={setType} />
        <Select compact options={['All categories', ...cats]} value={cat} onChange={setCat} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} delete requests`} />

      <ProductDetailModal item={view?.item ?? null} kind={view?.vendorKind} store={view?.store} onClose={() => setView(null)} />
      <ConfirmModal
        visible={!!approve}
        title="Approve delete request"
        message={`Delete "${approve?.item.name}" from ${approve?.store}? Customers will no longer see it. This cannot be undone.`}
        confirmText="Approve & delete"
        danger
        onClose={() => setApprove(null)}
        onConfirm={() => {
          deletes.update(approve!.id, (x) => ({ ...x, status: 'approved', approvedOn: todayShort() }));
          products.list.filter((p) => p.vendorId === approve!.vendorId && p.item.sku === approve!.item.sku).forEach((p) => products.remove(p.id));
          setToast(`${approve!.item.name} deleted from ${approve!.store}`);
          setApprove(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
