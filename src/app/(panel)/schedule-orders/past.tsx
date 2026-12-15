import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, Card, CellAction, DataTable, DateInput, KeyValue, Page, PageHeader, Row, SearchInput, Select, StatusPill, SuccessModal, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { useOrders } from '@/context/orders';
import { itemsLabel, nowStampFull, payable, scheduleLabel, type Bill, type Line, type PastOrder } from '@/data/orders';
import { AmountCell, downloadInvoice, rs } from '@/features/orders/bits';
import { AmountModal, ItemsModal, PrescriptionModal, RefundModal } from '@/features/orders/modals';
import { colors } from '@/theme';

/** Pages 272–273, 279 — every delivered / missed run of one schedule. */
export default function PastOrders() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { schedules } = useOrders();
  const o = schedules.list.find((s) => s.id === id);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [st, setSt] = useState('Status: All');
  const [items, setItems] = useState<Line[] | null>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [rx, setRx] = useState(false);
  const [refund, setRefund] = useState<PastOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!o)
    return (
      <Page>
        <PageHeader title="Past orders" onBack={() => router.back()} />
        <Text style={{ color: colors.textMuted }}>This schedule was not found.</Text>
        <Button title="Back to schedule orders" onPress={() => router.replace('/schedule-orders' as any)} style={{ alignSelf: 'flex-start' }} />
      </Page>
    );

  const rows = o.past.filter((p) => {
    const t = q.trim().toLowerCase();
    if (t && !`${p.id} ${p.txn} ${p.driverName}`.toLowerCase().includes(t)) return false;
    if (st !== 'Status: All' && p.status !== st) return false;
    const d = dateNum(p.at);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  const cols: Column<PastOrder>[] = [
    { key: 'txn', title: 'Transaction Id', width: 110 },
    { key: 'id', title: 'Order Id', width: 100 },
    { key: 'at', title: 'Date & Time', width: 160, sortable: true, value: (p) => dateNum(p.at), render: (p) => <Text style={{ color: colors.text, fontSize: 12 }}>{p.at}</Text> },
    { key: 'itemsCol', title: 'View Items', width: 110, value: (p) => itemsLabel(p.lines), render: (p) => <Row gap={4}><Text style={{ color: colors.textMuted, fontSize: 12 }}>{itemsLabel(p.lines)}</Text><CellAction icon="eye-outline" a11y={`View items of ${p.id}`} onPress={() => setItems(p.lines)} /></Row> },
    ...(o.service === 'pharmacy' ? [{ key: 'rx', title: 'View Prescription', width: 120, value: () => (o.prescription ? 'Yes' : '—'), render: () => (o.prescription ? <Button title="View" size="sm" variant="secondary" onPress={() => setRx(true)} /> : <Text style={{ color: colors.textSubtle }}>Not needed</Text>) } as Column<PastOrder>] : []),
    { key: 'total', title: 'Total amount', width: 110, value: (p) => payable(p.bill), render: (p) => <AmountCell value={payable(p.bill)} a11y={`Amount details of ${p.id}`} onView={() => setBill(p.bill)} /> },
    { key: 'commission', title: 'Total commissions', width: 110, value: (p) => p.commission, render: (p) => <Text style={{ color: colors.text }}>{rs(p.commission)}</Text> },
    { key: 'driverName', title: 'Assigned Driver', width: 130 },
    { key: 'status', title: 'Status', width: 110, render: (p) => <StatusPill status={p.status} /> },
    { key: 'reason', title: 'Reason', width: 160, value: (p) => p.reason ?? '—' },
    { key: 'invoice', title: 'Invoice', width: 110, value: () => '', render: (p) => (p.status === 'Delivered' ? <Button title="Download" size="sm" variant="outline" icon="download-outline" onPress={() => downloadInvoice({ id: p.id, txn: p.txn, placedOn: p.at, store: o.store, customer: o.customer, address: o.customerAddress, lines: p.lines, bill: p.bill, method: o.method })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
    { key: 'actions', title: 'Action', width: 140, render: (p) => (p.refund ? <Badge label={`Refunded ${rs(p.refund.amount)}`} tone="info" /> : p.status === 'Delivered' ? <Button title="Initiate Refund" size="sm" variant="success" onPress={() => setRefund(p)} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
  ];

  const delivered = o.past.filter((p) => p.status === 'Delivered');
  return (
    <Page>
      <PageHeader
        title="Past orders"
        subtitle={`${o.id} · ${o.store} → ${o.customer}`}
        onBack={() => router.back()}
        actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`past-orders-${o.id.replace('#', '')}`, cols, rows)} />}
      />
      <Card>
        <KeyValue columns={2} rows={[
          ['Schedule', `${scheduleLabel(o)} at ${o.time}`],
          ['Status', o.stage === 'completed' ? `Stopped on ${o.cancelledOn}` : 'Running'],
          ['Runs delivered', `${delivered.length} of ${o.past.length}`],
          ['Total spent', rs(delivered.reduce((t, p) => t + payable(p.bill), 0))],
        ]} />
      </Card>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search order or driver" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Status: All', 'Delivered', 'Cancelled', 'Rejected']} value={st} onChange={setSt} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No past orders yet" />

      <ItemsModal lines={items} onClose={() => setItems(null)} />
      <AmountModal bill={bill} service={o.service} onClose={() => setBill(null)} />
      <PrescriptionModal files={rx ? o.prescription ?? [] : null} medicines={o.lines.filter((l) => l.rx).map((l) => l.name)} onClose={() => setRx(false)} />
      <RefundModal visible={!!refund} max={refund ? payable(refund.bill) : 0} method={o.method} onClose={() => setRefund(null)} onSubmit={(r) => {
        schedules.update(o.id, (s) => ({ ...s, past: s.past.map((p) => (p.id === refund!.id ? { ...p, refund: { ...r, on: nowStampFull() } } : p)) }));
        setToast(`Refund of ${rs(r.amount)} initiated`);
        setRefund(null);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
