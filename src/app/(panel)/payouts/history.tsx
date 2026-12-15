import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppModal, Button, CellAction, DataTable, DateInput, KeyValue, Page, PageHeader, Row, exportCsv, type Column } from '@/components/ui';
import { useSupport } from '@/context/support';
import { ymd } from '@/data/marketing';
import type { PayoutEntry } from '@/data/support';
import { VENDORS, vendorName } from '@/data/vendors';
import { colors, radius } from '@/theme';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Pages 387–388 — payout history and receipts of one vendor. */
export default function PayoutHistory() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { payouts } = useSupport();
  const p = payouts.list.find((x) => x.vendorId === id);
  const v = VENDORS.find((x) => x.id === id);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [receipt, setReceipt] = useState<PayoutEntry | null>(null);
  if (!p || !v) return <Page><PageHeader title="Payout History" onBack={() => router.back()} /><Text style={{ color: colors.textMuted }}>This vendor was not found.</Text></Page>;

  const rows = p.history.filter((h) => (isNaN(ymd(from)) || ymd(h.date) >= ymd(from)) && (isNaN(ymd(to)) || ymd(h.date) <= ymd(to)));
  const cols: Column<PayoutEntry>[] = [
    { key: 'date', title: 'Payout date', width: 140, sortable: true, value: (h) => ymd(h.date), render: (h) => <Text style={{ color: colors.text }}>{h.date}</Text> },
    { key: 'amount', title: 'Amount', width: 140, sortable: true, value: (h) => h.amount, render: (h) => <Text style={{ color: colors.text, fontWeight: '700' }}>{rs(h.amount)}</Text> },
    { key: 'receiptCol', title: 'View Receipt', width: 120, value: (h) => h.receipt, render: (h) => <CellAction icon="document-text-outline" a11y={`Receipt of ${h.date}`} onPress={() => setReceipt(h)} /> },
  ];
  return (
    <Page>
      <PageHeader title="Payout History" subtitle={`${vendorName(v)} · ${v.store.name}`} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`payouts-${v.id}`, cols, rows)} />} />
      <Row gap={10} style={{ maxWidth: 420 }}><DateInput label="From" value={from} onChange={setFrom} /><DateInput label="To" value={to} onChange={setTo} /></Row>
      <DataTable columns={cols} data={rows} emptyText="No payouts in this range" />
      <AppModal visible={!!receipt} onClose={() => setReceipt(null)} title="Payout receipt" width={420}>
        {receipt && (
          <View style={{ gap: 14, padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FAFAF7' }}>
            <Row gap={8}><Ionicons name="checkmark-circle" size={22} color={colors.success} /><Text style={{ fontWeight: '900', fontSize: 16, color: colors.text }}>Payment successful</Text></Row>
            <KeyValue rows={[['Paid to', vendorName(v)], ['Store', v.store.name], ['Bank', `${v.bank.bankName} ••${v.bank.account.slice(-4)}`], ['Date', receipt.date], ['Amount', rs(receipt.amount)], ['Reference', receipt.id.toUpperCase()]]} />
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>{receipt.receipt}</Text>
          </View>
        )}
      </AppModal>
    </Page>
  );
}
