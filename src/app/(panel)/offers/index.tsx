import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, isExpired, offerValue, ymd, type Offer } from '@/data/marketing';
import { AddProductsModal } from '@/features/marketing/Enrollment';
import { Art, RenewModal, TextModal, VendorListModal, money, useAreaNames } from '@/features/marketing/bits';
import { colors } from '@/theme';

const TABS = ['Active', 'Expired'] as const;

/** Pages 194–202 — platform offers vendors enrol in. */
export default function Offers() {
  const router = useRouter();
  const { offers } = useMarketing();
  const areaNames = useAreaNames();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Active');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState('Offer for: All');
  const [desc, setDesc] = useState<string | null>(null);
  const [vendors, setVendors] = useState<string[] | null>(null);
  const [add, setAdd] = useState<Offer | null>(null);
  const [renew, setRenew] = useState<Offer | null>(null);
  const [del, setDel] = useState<Offer | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      offers.list.filter((o) => {
        if ((tab === 'Expired') !== isExpired(o.to)) return false;
        if (q.trim() && !o.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (kind !== 'Offer for: All' && KIND_NAME[o.kind] !== kind) return false;
        if (!isNaN(ymd(from)) && ymd(o.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(o.addedOn) > ymd(to)) return false;
        return true;
      }),
    [offers.list, tab, q, kind, from, to],
  );

  const cols: Column<Offer>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (o) => ymd(o.addedOn), render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.addedOn}</Text> },
    { key: 'img', title: 'Offer image', width: 90, render: (o) => <Art label={o.name} seed={Number(o.id.replace(/\D/g, ''))} /> },
    { key: 'area', title: 'Area name', width: 150, value: (o) => areaNames(o.areaIds) },
    { key: 'name', title: 'Offer name', width: 140 },
    { key: 'from', title: 'Starts from', width: 100 },
    { key: 'to', title: 'Ends on', width: 100, render: (o) => <Text style={{ color: tab === 'Expired' ? colors.danger : colors.text, fontSize: 12 }}>{o.to}</Text> },
    { key: 'discountType', title: 'Discount Type', width: 110 },
    { key: 'criteria', title: 'Offer Criteria', width: 100 },
    { key: 'valueCol', title: 'Discount Value', width: 110, value: offerValue },
    { key: 'minOrder', title: 'Minimum Order value', width: 120, value: (o) => money(o.minOrder) },
    { key: 'kindCol', title: 'Offer For', width: 100, value: (o) => KIND_NAME[o.kind] },
    { key: 'vendorsCol', title: 'Vendor List', width: 100, value: (o) => o.vendorIds.length, render: (o) => <Button title={`View (${o.vendorIds.length})`} size="sm" variant="secondary" onPress={() => setVendors(o.vendorIds)} /> },
    { key: 'descCol', title: 'View description', width: 100, value: () => '', render: (o) => <CellAction icon="eye-outline" a11y={`Description of ${o.name}`} onPress={() => setDesc(o.description)} /> },
    {
      key: 'enrolledCol', title: `Total ${KIND_NAME.restaurant}/${KIND_NAME.grocery}/${KIND_NAME.pharmacy} enrolled`, width: 150, value: (o) => o.enrolled.length,
      render: (o) => <Button title={`${o.enrolled.length} ${KIND_NAME[o.kind].toLowerCase()}${o.kind === 'pharmacy' ? ' stores' : o.kind === 'grocery' ? ' stores' : 's'}`} size="sm" variant="ghost" onPress={() => router.push(`/offers/vendors?id=${o.id}` as any)} />,
    },
    ...(tab === 'Active'
      ? [
          { key: 'manage', title: 'Manage Products', width: 130, render: (o: Offer) => <Button title="+Add Products" size="sm" variant="outline" onPress={() => setAdd(o)} /> } as Column<Offer>,
          { key: 'actions', title: 'Action', width: 90, render: (o: Offer) => (
            <Row gap={6}>
              <CellAction icon="create-outline" a11y={`Edit ${o.name}`} onPress={() => router.push(`/offers/form?id=${o.id}` as any)} />
              <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${o.name}`} onPress={() => setDel(o)} />
            </Row>
          ) } as Column<Offer>,
        ]
      : [{ key: 'actions', title: 'Action', width: 120, render: (o: Offer) => <Button title="Renew Again" size="sm" variant="success" onPress={() => setRenew(o)} /> } as Column<Offer>]),
  ];

  return (
    <Page>
      <PageHeader title="Offer Management" subtitle="Platform offers that vendors join" actions={<>
        <Button title="Add new offer" icon="add" onPress={() => router.push('/offers/form' as any)} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`offers-${tab.toLowerCase()}`, cols, rows)} />
      </>} />
      <View style={{ maxWidth: 360 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search offer" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Offer for: All', 'Restaurant', 'Grocery', 'Pharmacy']} value={kind} onChange={setKind} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} offers`} />

      <TextModal title="Description" text={desc} onClose={() => setDesc(null)} />
      <VendorListModal ids={vendors} onClose={() => setVendors(null)} />
      <AddProductsModal
        visible={!!add}
        vendorIds={add?.vendorIds ?? []}
        picked={Object.fromEntries((add?.enrolled ?? []).map((e) => [e.vendorId, e.products]))}
        summary={add ? [['Offer', add.name], ['Validity', `${add.from} - ${add.to}`], ['Minimum Amount', money(add.minOrder)], ['Discount', offerValue(add)]] : []}
        onClose={() => setAdd(null)}
        onSave={(vid, products) => {
          offers.update(add!.id, (o) => {
            const ex = o.enrolled.find((e) => e.vendorId === vid);
            return { ...o, enrolled: ex ? o.enrolled.map((e) => (e.vendorId === vid ? { ...e, products } : e)) : [{ vendorId: vid, addedOn: o.addedOn, products, revenue: 0 }, ...o.enrolled] };
          });
          setToast(`${products.length} products added to ${add!.name}`);
          setAdd(null);
        }}
      />
      <RenewModal visible={!!renew} from={renew?.from ?? ''} to={renew?.to ?? ''} onClose={() => setRenew(null)} onSave={(r) => { offers.update(renew!.id, (o) => ({ ...o, from: r.from, to: r.to })); setToast(`${renew!.name} renewed till ${r.to}`); setRenew(null); }} />
      <ConfirmModal visible={!!del} title="Delete offer" message={`Delete ${del?.name}? Enrolled vendors will be removed from it.`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { offers.remove(del!.id); setToast(`${del!.name} deleted`); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
