import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, ReasonModal, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { useSupport } from '@/context/support';
import { dateNow, type Withdrawal } from '@/data/support';
import { TextModal } from '@/features/marketing/bits';
import { colors } from '@/theme';

const TABS = ['New', 'Approved', 'Rejected'] as const;
const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const mask = (a: string) => (a.length > 4 ? `${'•'.repeat(Math.max(0, a.length - 4))}${a.slice(-4)}` : a);

/** Pages 225–229 — wallet withdrawal requests from drivers and customers. */
export default function Withdrawals() {
  const { withdrawals } = useSupport();
  const [tab, setTab] = useState<(typeof TABS)[number]>('New');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [by, setBy] = useState('Requested by: All');
  const [approve, setApprove] = useState<Withdrawal | null>(null);
  const [reject, setReject] = useState<Withdrawal | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = tab === 'New' ? 'new' : tab === 'Approved' ? 'approved' : 'rejected';
  const rows = useMemo(
    () =>
      withdrawals.list.filter((w) => {
        if (w.status !== status) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${w.id} ${w.name} ${w.account} ${w.txn ?? ''}`.toLowerCase().includes(t)) return false;
        if (by !== 'Requested by: All' && w.by !== by) return false;
        const d = dateNum(w.requestedOn);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }),
    [withdrawals.list, status, q, by, from, to],
  );
  const count = (s: Withdrawal['status']) => withdrawals.list.filter((w) => w.status === s).length;

  const cols: Column<Withdrawal>[] = [
    { key: 'id', title: 'Requested ID', width: 100 },
    ...(tab === 'Approved' ? [{ key: 'txn', title: 'Transaction ID', width: 110 } as Column<Withdrawal>] : []),
    { key: 'by', title: 'Requested by', width: 100, render: (w) => <Badge label={w.by} tone={w.by === 'Driver' ? 'info' : 'brand'} /> },
    { key: 'name', title: 'Name', width: 150 },
    { key: 'requestedOn', title: 'Requested On', width: 160, sortable: true, value: (w) => dateNum(w.requestedOn), render: (w) => <Text style={{ color: colors.text, fontSize: 12 }}>{w.requestedOn}</Text> },
    { key: 'account', title: 'Account No.', width: 150, value: (w) => w.account, render: (w) => <View><Text style={{ color: colors.text }}>{mask(w.account)}</Text><Text style={{ color: colors.textMuted, fontSize: 11 }}>{w.bank}</Text></View> },
    ...(tab === 'Approved' ? [{ key: 'approvedOn', title: 'Approved on', width: 100 } as Column<Withdrawal>] : []),
    { key: 'amount', title: 'Total Amount', width: 100, sortable: true, value: (w) => w.amount, render: (w) => <Text style={{ color: colors.text, fontWeight: '700' }}>{rs(w.amount)}</Text> },
    ...(tab === 'New'
      ? [{ key: 'actions', title: 'Action', width: 100, render: (w: Withdrawal) => (
          <Row gap={4}>
            <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${w.id}`} onPress={() => setReject(w)} />
            <CellAction icon="checkmark-circle" color={colors.success} a11y={`Approve ${w.id}`} onPress={() => setApprove(w)} />
          </Row>
        ) } as Column<Withdrawal>]
      : tab === 'Rejected'
        ? [{ key: 'reasonCol', title: 'View rejected reason', width: 120, value: (w: Withdrawal) => w.reason ?? '', render: (w: Withdrawal) => <CellAction icon="eye-outline" color={colors.danger} a11y={`Reason for ${w.id}`} onPress={() => setReason(w.reason ?? '')} /> } as Column<Withdrawal>]
        : []),
  ];

  return (
    <Page>
      <PageHeader title="Withdrawal Management" subtitle="Drivers and customers moving wallet money to their bank" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`withdrawals-${tab.toLowerCase()}`, cols, rows)} />} />
      <View style={{ maxWidth: 460 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row gap={14}>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>New: <Text style={{ fontWeight: '800', color: count('new') ? colors.danger : colors.text }}>{count('new')}</Text> · {rs(withdrawals.list.filter((w) => w.status === 'new').reduce((t, w) => t + w.amount, 0))} waiting</Text>
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search request, name or account" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Requested by: All', 'Driver', 'Customer']} value={by} onChange={setBy} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} withdrawal requests`} />

      <ConfirmModal
        visible={!!approve}
        title="Approve withdrawal"
        message={`Send ${approve ? rs(approve.amount) : ''} to ${approve?.name}'s ${approve?.bank} account ending ${approve?.account.slice(-4)}? The amount leaves their wallet.`}
        confirmText="Approve & pay"
        onClose={() => setApprove(null)}
        onConfirm={() => {
          withdrawals.update(approve!.id, (w) => ({ ...w, status: 'approved', txn: `TXN${Math.floor(700000 + Math.random() * 99999)}`, approvedOn: dateNow() }));
          setToast(`${rs(approve!.amount)} sent to ${approve!.name}`);
          setApprove(null);
        }}
      />
      <ReasonModal visible={!!reject} title="Reason for rejection" freeText onClose={() => setReject(null)} onSubmit={(r) => {
        if (!r.trim()) return;
        withdrawals.update(reject!.id, (w) => ({ ...w, status: 'rejected', reason: r.trim() }));
        setToast(`${reject!.id} rejected · amount stays in the wallet`);
        setReject(null);
      }} />
      <TextModal title="Reason" text={reason} onClose={() => setReason(null)} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
