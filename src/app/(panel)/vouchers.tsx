import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, StatCard, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { newId, useMarketing } from '@/context/marketing';
import { isExpired, today, ymd, type Voucher } from '@/data/marketing';
import { Art, RenewModal, TextModal } from '@/features/marketing/bits';
import { VoucherForm, type VoucherDraft } from '@/features/marketing/VoucherForm';
import { colors } from '@/theme';

const TABS = ['Active', 'Expired'] as const;

/** Pages 333–338 — vouchers customers earn on an order. */
export default function Vouchers() {
  const { vouchers } = useMarketing();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Active');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('Voucher type: All');
  const [form, setForm] = useState<{ v?: Voucher } | null>(null);
  const [renew, setRenew] = useState<Voucher | null>(null);
  const [del, setDel] = useState<Voucher | null>(null);
  const [terms, setTerms] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      vouchers.list.filter((v) => {
        if ((tab === 'Expired') !== isExpired(v.to)) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${v.code} ${v.link ?? ''}`.toLowerCase().includes(t)) return false;
        if (type !== 'Voucher type: All' && v.type !== type) return false;
        if (!isNaN(ymd(from)) && ymd(v.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(v.addedOn) > ymd(to)) return false;
        return true;
      }),
    [vouchers.list, tab, q, type, from, to],
  );

  const cols: Column<Voucher>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (v) => ymd(v.addedOn), render: (v) => <Text style={{ color: colors.text, fontSize: 12 }}>{v.addedOn}</Text> },
    { key: 'logo', title: 'Logo', width: 80, render: (v) => <Art label={v.type === 'External' ? (v.link ?? '').replace('www.', '').split('.')[0].toUpperCase() : 'QDELO'} seed={v.type === 'External' ? 2 : 0} w={60} h={34} /> },
    { key: 'type', title: 'Voucher type', width: 100 },
    { key: 'link', title: 'External link', width: 150, value: (v) => v.link ?? '—' },
    { key: 'code', title: 'Coupon code', width: 110 },
    { key: 'discount', title: 'Discount %', width: 90, value: (v) => `${v.discount}%` },
    { key: 'maxDiscount', title: 'Max Discount', width: 100, value: (v) => `₹${v.maxDiscount}` },
    { key: 'minAmount', title: 'Minimum amount', width: 110, value: (v) => `₹${v.minAmount}` },
    { key: 'validity', title: 'Validity', width: 170, value: (v) => `${v.from} - ${v.to}` },
    { key: 'orderMin', title: 'Order minimum amount', width: 120, value: (v) => `₹${v.orderMin}` },
    { key: 'tc', title: 'View T&C', width: 80, value: () => '', render: (v) => <CellAction icon="eye-outline" a11y={`Terms of ${v.code}`} onPress={() => setTerms(v.terms)} /> },
    { key: 'redeemed', title: 'Total redeem', width: 90, sortable: true },
    tab === 'Active'
      ? { key: 'actions', title: 'Action', width: 130, render: (v) => (
          <Row gap={6}>
            <CellAction icon="create-outline" a11y={`Edit ${v.code}`} onPress={() => setForm({ v })} />
            <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${v.code}`} onPress={() => setDel(v)} />
            <Toggle value={v.active} onChange={(a) => { vouchers.update(v.id, (x) => ({ ...x, active: a })); setToast(`${v.code} ${a ? 'activated' : 'paused'}`); }} />
          </Row>
        ) }
      : { key: 'actions', title: 'Action', width: 120, render: (v) => <Button title="Renew again" size="sm" variant="success" onPress={() => setRenew(v)} /> },
  ];

  return (
    <Page>
      <PageHeader
        title="Orders Voucher Management"
        subtitle="Vouchers customers unlock after an order"
        actions={<>
          <Button title="Add new" icon="add" onPress={() => setForm({})} />
          <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`vouchers-${tab.toLowerCase()}`, cols, rows)} />
        </>}
      />
      <Row wrap gap={14}>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Total Vouchers Created" value={String(vouchers.list.length)} icon="ticket-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Total Vouchers Used" value={String(vouchers.list.reduce((t, v) => t + v.redeemed, 0))} icon="checkmark-done-outline" /></View>
      </Row>
      <View style={{ maxWidth: 360 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search code or link" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Voucher type: All', 'External', 'Qdelo']} value={type} onChange={setType} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} vouchers`} />

      <VoucherForm visible={!!form} mode="voucher" initial={form?.v} codes={vouchers.list.map((v) => v.code)} onClose={() => setForm(null)} onSave={(d) => {
        const draft = d as VoucherDraft;
        const ex = form?.v;
        vouchers.save({ ...draft, id: ex?.id ?? newId('vc'), addedOn: ex?.addedOn ?? today(), redeemed: ex?.redeemed ?? 0, active: ex?.active ?? true });
        setToast(ex ? `${draft.code} updated` : `${draft.code} added`);
        setForm(null);
      }} />
      <RenewModal visible={!!renew} from={renew?.from ?? ''} to={renew?.to ?? ''} onClose={() => setRenew(null)} onSave={(r) => {
        vouchers.update(renew!.id, (x) => ({ ...x, from: r.from, to: r.to, active: true }));
        setToast(`${renew!.code} renewed till ${r.to}`);
        setRenew(null);
      }} />
      <TextModal title="Terms & conditions" text={terms} onClose={() => setTerms(null)} />
      <ConfirmModal visible={!!del} title="Delete voucher" message={`Delete ${del?.code}?`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { vouchers.remove(del!.id); setToast(`${del!.code} deleted`); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
