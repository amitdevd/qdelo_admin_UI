import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Badge, Button, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, SuccessModal, exportCsv, type Column } from '@/components/ui';
import { AmountModal } from '@/features/customers/modals';
import { dateNum, useStore } from '@/context/store';
import { TXN_TYPES, nowStamp, type WalletTxn } from '@/data/customers';
import { colors, gradients, radius } from '@/theme';

const cols: Column<WalletTxn>[] = [
  { key: 'id', title: 'Transaction Id', width: 130 },
  { key: 'type', title: 'Type', width: 190 },
  { key: 'ref', title: 'Order Id/Request Id', width: 150, value: (t) => t.ref ?? '—', render: (t) => <Text style={{ color: colors.text }}>{t.ref ?? '—'}</Text> },
  { key: 'at', title: 'Date & Time', width: 190, sortable: true, value: (t) => dateNum(t.at) },
  { key: 'amount', title: 'Amount', width: 110, sortable: true, render: (t) => <Text style={{ fontWeight: '800', color: t.status === 'Credit' ? colors.success : colors.danger }}>{`${t.status === 'Credit' ? '+' : '−'}₹${t.amount}`}</Text> },
  { key: 'status', title: 'Status', width: 100, render: (t) => <Badge label={t.status} tone={t.status === 'Credit' ? 'success' : 'danger'} /> },
  { key: 'reason', title: 'Reason', width: 220, value: (t) => t.reason ?? '—', render: (t) => <Text style={{ color: colors.text }}>{t.reason ?? '—'}</Text> },
];

/** Pages 19, 24, 25 — customer wallet with add / debit money. */
export default function CustomerWallet() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { customers, updateCustomer } = useStore();
  const c = customers.find((x) => x.id === id);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('All types');
  const [status, setStatus] = useState('All');
  const [mode, setMode] = useState<'add' | 'debit' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (!c) return [];
    const t = q.trim().toLowerCase();
    return c.walletTxns.filter((x) => {
      if (t && !`${x.id} ${x.ref ?? ''} ${x.reason ?? ''}`.toLowerCase().includes(t)) return false;
      if (type !== 'All types' && x.type !== type) return false;
      if (status !== 'All' && x.status !== status) return false;
      const d = dateNum(x.at);
      if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
      if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
      return true;
    });
  }, [c, q, type, status, from, to]);

  if (!c) {
    return (
      <Page>
        <PageHeader title="Wallet" onBack={() => router.back()} subtitle="Customer not found" />
      </Page>
    );
  }

  const save = (amount: number, reason: string) => {
    const credit = mode === 'add';
    const txn: WalletTxn = { id: `#${Date.now().toString().slice(-6)}`, type: credit ? 'Admin Credited' : 'Admin Debited', at: nowStamp(), amount, status: credit ? 'Credit' : 'Debit', reason };
    // Replace with the wallet credit / debit API.
    updateCustomer(c.id, (x) => ({ ...x, wallet: Math.round((x.wallet + (credit ? amount : -amount)) * 100) / 100, walletTxns: [txn, ...x.walletTxns] }));
    setToast(`₹${amount} ${credit ? 'added to' : 'deducted from'} ${c.name}'s wallet`);
  };

  return (
    <Page>
      <PageHeader title="Wallet" subtitle={`${c.name} · ${c.phone}`} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`wallet-${c.id}`, cols, rows)} />} />
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.lg, padding: 22, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '700' }}>Total Balance</Text>
          <Text style={{ color: '#fff', fontSize: 38, fontWeight: '900' }}>₹{c.wallet.toFixed(2)}</Text>
        </View>
        <Button title="Add Money" icon="add-circle-outline" variant="success" onPress={() => setMode('add')} />
        <Button title="Debit Money" icon="remove-circle-outline" variant="danger" onPress={() => setMode('debit')} />
      </LinearGradient>

      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search transaction or order id" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All types', ...TXN_TYPES]} value={type} onChange={setType} />
        <Select compact options={['All', 'Credit', 'Debit']} value={status} onChange={setStatus} />
      </Row>

      <DataTable columns={cols} data={rows} emptyText="No transactions for these filters" />
      <AmountModal mode={mode} balance={c.wallet} onClose={() => setMode(null)} onSave={save} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
