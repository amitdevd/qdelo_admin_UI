import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, Note, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, isExpired, ymd, type FlashSale } from '@/data/marketing';
import { AddProductsModal } from '@/features/marketing/Enrollment';
import { Art, RenewModal, TextModal, VendorListModal, money } from '@/features/marketing/bits';
import { colors } from '@/theme';

const TABS = ['Active', 'Expired'] as const;

/** Pages 203–214 — daily flash sales. */
export default function FlashSales() {
  const router = useRouter();
  const { flash } = useMarketing();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Active');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState('Vendor type: All');
  const [desc, setDesc] = useState<string | null>(null);
  const [vendors, setVendors] = useState<string[] | null>(null);
  const [add, setAdd] = useState<FlashSale | null>(null);
  const [renew, setRenew] = useState<FlashSale | null>(null);
  const [del, setDel] = useState<FlashSale | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      flash.list.filter((f) => {
        if ((tab === 'Expired') !== isExpired(f.to)) return false;
        if (q.trim() && !`${f.description} ${KIND_NAME[f.kind]}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (kind !== 'Vendor type: All' && KIND_NAME[f.kind] !== kind) return false;
        if (!isNaN(ymd(from)) && ymd(f.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(f.addedOn) > ymd(to)) return false;
        return true;
      }),
    [flash.list, tab, q, kind, from, to],
  );

  const cols: Column<FlashSale>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (f) => ymd(f.addedOn), render: (f) => <Text style={{ color: colors.text, fontSize: 12 }}>{f.addedOn}</Text> },
    { key: 'img', title: 'Sale image', width: 90, render: (f) => <Art label={`${f.discount}% OFF`} seed={Number(f.id.replace(/\D/g, '')) + 1} /> },
    { key: 'kindCol', title: 'Vendor type', width: 100, value: (f) => KIND_NAME[f.kind] },
    { key: 'vendorsCol', title: 'Vendor list', width: 100, value: (f) => f.vendorIds.length, render: (f) => <Button title={`View (${f.vendorIds.length})`} size="sm" variant="secondary" onPress={() => setVendors(f.vendorIds)} /> },
    { key: 'addBy', title: 'Products can be added by', width: 130, render: (f) => <Badge label={f.addBy === 'Both' ? 'Vendor & Admin' : 'Admin only'} tone={f.addBy === 'Both' ? 'brand' : 'neutral'} /> },
    { key: 'dates', title: 'Date Duration', width: 170, value: (f) => `${f.from} - ${f.to}`, render: (f) => <Text style={{ color: tab === 'Expired' ? colors.danger : colors.text, fontSize: 12 }}>{f.from} - {f.to}</Text> },
    { key: 'time', title: 'Time Duration', width: 150, value: (f) => `${f.timeFrom}-${f.timeTo}` },
    { key: 'bears', title: 'Bears discount by', width: 110 },
    { key: 'discount', title: 'Discount %', width: 90, value: (f) => `${f.discount}%` },
    { key: 'minValue', title: 'Minimum value', width: 100, value: (f) => money(f.minValue) },
    { key: 'descCol', title: 'View description', width: 100, value: () => '', render: (f) => <CellAction icon="eye-outline" a11y={`Description of sale ${f.id}`} onPress={() => setDesc(f.description)} /> },
    { key: 'enrolledCol', title: 'Total enrolled', width: 130, value: (f) => f.enrolled.length, render: (f) => <Button title={`${f.enrolled.length} ${f.kind === 'restaurant' ? 'restaurants' : 'stores'}`} size="sm" variant="ghost" onPress={() => router.push(`/flash-sales/vendors?id=${f.id}` as any)} /> },
    ...(tab === 'Active'
      ? [
          { key: 'manage', title: 'Manage Products', width: 130, render: (f: FlashSale) => <Button title="+Add Products" size="sm" variant="outline" onPress={() => setAdd(f)} /> } as Column<FlashSale>,
          { key: 'actions', title: 'Action', width: 90, render: (f: FlashSale) => (
            <Row gap={6}>
              <CellAction icon="create-outline" a11y={`Edit sale ${f.id}`} onPress={() => router.push(`/flash-sales/form?id=${f.id}` as any)} />
              <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete sale ${f.id}`} onPress={() => setDel(f)} />
            </Row>
          ) } as Column<FlashSale>,
        ]
      : [{ key: 'actions', title: 'Action', width: 120, render: (f: FlashSale) => <Button title="Renew Again" size="sm" variant="success" onPress={() => setRenew(f)} /> } as Column<FlashSale>]),
  ];

  return (
    <Page>
      <PageHeader title="Flash sale Management" subtitle="Time-boxed daily discounts on selected products" actions={<>
        <Button title="Add new sale" icon="add" onPress={() => router.push('/flash-sales/form' as any)} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`flash-sales-${tab.toLowerCase()}`, cols, rows)} />
      </>} />
      <View style={{ maxWidth: 360 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Note>The sale runs every day between its start and end date, only during the sale hours. If the vendor bears the discount, the commission is charged on the discounted price; if admin bears it, admin makes up the difference to the vendor.</Note>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search sale" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Vendor type: All', 'Restaurant', 'Grocery', 'Pharmacy']} value={kind} onChange={setKind} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} flash sales`} />

      <TextModal title="Description" text={desc} onClose={() => setDesc(null)} />
      <VendorListModal ids={vendors} onClose={() => setVendors(null)} />
      <AddProductsModal
        visible={!!add}
        vendorIds={add?.vendorIds ?? []}
        picked={Object.fromEntries((add?.enrolled ?? []).map((e) => [e.vendorId, e.products]))}
        summary={add ? [['Starts on', add.from], ['Time', `${add.timeFrom} to ${add.timeTo}`], ['Minimum Amount', money(add.minValue)], ['Discount %', `${add.discount}%`]] : []}
        onClose={() => setAdd(null)}
        onSave={(vid, products) => {
          flash.update(add!.id, (f) => {
            const ex = f.enrolled.find((e) => e.vendorId === vid);
            return { ...f, enrolled: ex ? f.enrolled.map((e) => (e.vendorId === vid ? { ...e, products } : e)) : [{ vendorId: vid, addedOn: f.addedOn, products, revenue: 0 }, ...f.enrolled] };
          });
          setToast(`${products.length} products added to the sale`);
          setAdd(null);
        }}
      />
      <RenewModal visible={!!renew} withTime from={renew?.from ?? ''} to={renew?.to ?? ''} timeFrom={renew?.timeFrom} timeTo={renew?.timeTo} onClose={() => setRenew(null)} onSave={(r) => {
        flash.update(renew!.id, (f) => ({ ...f, from: r.from, to: r.to, timeFrom: r.timeFrom!, timeTo: r.timeTo! }));
        setToast(`Flash sale renewed till ${r.to}`);
        setRenew(null);
      }} />
      <ConfirmModal visible={!!del} title="Delete flash sale" message="Delete this flash sale? Enrolled products go back to their normal price." confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { flash.remove(del!.id); setToast('Flash sale deleted'); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
