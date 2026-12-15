import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, CellAction, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, StatCard, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { ORDER_TYPE_LABEL, useLedger, type RefundRow } from '@/features/finance/ledger';
import { TextModal } from '@/features/marketing/bits';
import { colors } from '@/theme';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const TYPES = ['Order type: All', 'Restaurant Orders', 'Grocery orders', 'Pharmacy Orders', 'Parcel'];
const TYPE_KEY: Record<string, string> = { 'Restaurant Orders': 'restaurant', 'Grocery orders': 'grocery', 'Pharmacy Orders': 'pharmacy', Parcel: 'parcel' };

/** Pages 231–232 — refunds made from Orders (manual) and for rejected / cancelled online orders (automatic). */
export default function Refunds() {
  const { refunds } = useLedger();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [dest, setDest] = useState('Return to: All');
  const [reason, setReason] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      refunds.filter((r) => {
        const t = q.trim().toLowerCase();
        if (t && !`${r.id} ${r.txn} ${r.orderId} ${r.payer}`.toLowerCase().includes(t)) return false;
        if (type !== TYPES[0] && r.type !== TYPE_KEY[type]) return false;
        if (dest !== 'Return to: All' && r.to !== dest) return false;
        const d = dateNum(r.at);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }).sort((a, b) => dateNum(b.at) - dateNum(a.at)),
    [refunds, q, type, dest, from, to],
  );

  const cols: Column<RefundRow>[] = [
    { key: 'id', title: 'Refund Id', width: 100 },
    { key: 'txn', title: 'Transaction Id', width: 110 },
    { key: 'orderId', title: 'Order ID', width: 100 },
    { key: 'at', title: 'Date & Time', width: 160, sortable: true, value: (r) => dateNum(r.at), render: (r) => <Text style={{ color: colors.text, fontSize: 12 }}>{r.at}</Text> },
    { key: 'typeCol', title: 'Order type', width: 120, value: (r) => ORDER_TYPE_LABEL[r.type] },
    { key: 'payer', title: 'Payment By', width: 130 },
    { key: 'method', title: 'Payment method', width: 100 },
    { key: 'to', title: 'Return to', width: 110 },
    { key: 'amount', title: 'Total Amount', width: 100, value: (r) => rs(r.amount) },
    { key: 'refunded', title: 'Refunded amount', width: 110, sortable: true, value: (r) => r.refunded, render: (r) => <Text style={{ color: colors.danger, fontWeight: '700' }}>{rs(r.refunded)}</Text> },
    { key: 'reason', title: 'Reason for refund', width: 220, render: (r) => <Row gap={4}><Text style={{ color: colors.textMuted, fontSize: 12, flex: 1 }} numberOfLines={1}>{r.reason}</Text><CellAction icon="eye-outline" a11y={`Reason for ${r.id}`} onPress={() => setReason(r.reason)} /></Row> },
  ];

  return (
    <Page>
      <PageHeader title="Refund Management" subtitle="Refunds started from Orders, and automatic refunds for rejected or cancelled online orders" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('refunds', cols, rows)} />} />
      <Row wrap gap={14}>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Total Refunds" value={rs(rows.reduce((t, r) => t + r.refunded, 0))} icon="return-down-back-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Refund count" value={String(rows.length)} icon="receipt-outline" /></View>
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search refund, order or customer" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={TYPES} value={type} onChange={setType} />
        <Select compact options={['Return to: All', 'Source account', 'Wallet']} value={dest} onChange={setDest} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No refunds yet" />
      <TextModal title="Reason for refund" text={reason} onClose={() => setReason(null)} />
    </Page>
  );
}
