import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, DataTable, DateInput, Note, Page, PageHeader, Row, SearchInput, Select, StatCard, StatusPill, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { PAY_METHODS } from '@/data/orders';
import { ORDER_TYPE_LABEL, useLedger, type PaymentRow } from '@/features/finance/ledger';
import { colors } from '@/theme';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const TYPES = ['Order type: All', 'Restaurant Orders', 'Grocery orders', 'Pharmacy Orders', 'Parcel'];
const TYPE_KEY: Record<string, string> = { 'Restaurant Orders': 'restaurant', 'Grocery orders': 'grocery', 'Pharmacy Orders': 'pharmacy', Parcel: 'parcel' };

/** Page 230 — every customer payment and the admin's cut. */
export default function Payments() {
  const { payments } = useLedger();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [st, setSt] = useState('Payment status: All');
  const [pm, setPm] = useState('Method: All');

  const rows = useMemo(
    () =>
      payments.filter((p) => {
        const t = q.trim().toLowerCase();
        if (t && !`${p.txn} ${p.orderId} ${p.party} ${p.payer} ${p.phone}`.toLowerCase().includes(t)) return false;
        if (type !== TYPES[0] && p.type !== TYPE_KEY[type]) return false;
        if (st !== 'Payment status: All' && p.status !== st) return false;
        if (pm !== 'Method: All' && p.method !== pm) return false;
        const d = dateNum(p.at);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }).sort((a, b) => dateNum(b.at) - dateNum(a.at)),
    [payments, q, type, st, pm, from, to],
  );
  const paid = rows.filter((r) => r.status === 'Paid');

  const cols: Column<PaymentRow>[] = [
    { key: 'txn', title: 'Transaction ID', width: 110 },
    { key: 'orderId', title: 'Order ID', width: 100 },
    { key: 'at', title: 'Date & Time', width: 160, sortable: true, value: (p) => dateNum(p.at), render: (p) => <Text style={{ color: colors.text, fontSize: 12 }}>{p.at}</Text> },
    { key: 'typeCol', title: 'Order type', width: 120, value: (p) => ORDER_TYPE_LABEL[p.type] },
    { key: 'party', title: 'Vendor/Driver Name', width: 160 },
    { key: 'payer', title: 'Payment By', width: 130 },
    { key: 'phone', title: 'Phone number', width: 130 },
    { key: 'amount', title: 'Total Amount', width: 100, sortable: true, value: (p) => p.amount, render: (p) => <Text style={{ color: colors.text, fontWeight: '700' }}>{rs(p.amount)}</Text> },
    { key: 'method', title: 'Payment Method', width: 100 },
    { key: 'commission', title: 'Admin Earned commission', width: 130, sortable: true, value: (p) => p.commission, render: (p) => <Text style={{ color: colors.success, fontWeight: '700' }}>{rs(p.commission)}</Text> },
    { key: 'status', title: 'Payment Status', width: 110, render: (p) => <StatusPill status={p.status} /> },
  ];

  return (
    <Page>
      <PageHeader title="Payment Management" subtitle="Customer payments across all services" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('payments', cols, rows)} />} />
      <Row wrap gap={14}>
        <View style={{ flexGrow: 1, flexBasis: 220 }}><StatCard label="Total Revenue (paid)" value={rs(paid.reduce((t, r) => t + r.amount, 0))} icon="cash-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}><StatCard label="Admin commission earned" value={rs(paid.reduce((t, r) => t + r.commission, 0))} icon="pie-chart-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}><StatCard label="Pending (cash on delivery)" value={rs(rows.filter((r) => r.status === 'Pending').reduce((t, r) => t + r.amount, 0))} icon="time-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}><StatCard label="Refunded" value={rs(rows.filter((r) => r.status === 'Refunded').reduce((t, r) => t + r.amount, 0))} icon="return-down-back-outline" /></View>
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search transaction, order, name or phone" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={TYPES} value={type} onChange={setType} />
        <Select compact options={['Payment status: All', 'Paid', 'Pending', 'Failed', 'Refunded']} value={st} onChange={setSt} />
        <Select compact options={['Method: All', ...PAY_METHODS]} value={pm} onChange={setPm} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No payments match" />
      <Note>Only for parcel delivery commission: amount from customer − driver delivery fee (75%) = admin commission.</Note>
    </Page>
  );
}
