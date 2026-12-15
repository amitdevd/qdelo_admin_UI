import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Badge, Button, ConfirmModal, DataTable, DateInput, ErrorText, Input, KeyValue, Note, Page, PageHeader, Row, SearchInput, Select, SuccessModal, UploadBox, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { useSupport } from '@/context/support';
import { dateNow, stampNow, type Payout } from '@/data/support';
import { VENDORS, vendorName, type Vendor } from '@/data/vendors';
import { colors } from '@/theme';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const KIND = { restaurant: 'Restaurant', grocery: 'Grocery', pharmacy: 'Pharmacy' } as const;

/** Pages 383–388 — paying vendors what they earned. */
export default function Payouts() {
  const router = useRouter();
  const { payouts } = useSupport();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [kind, setKind] = useState('Vendor type: All');
  const [pay, setPay] = useState<Payout | null>(null);
  const [bulk, setBulk] = useState<string | null>(null);
  const [raise, setRaise] = useState<Payout | null>(null);
  const [dispute, setDispute] = useState<Payout | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const vOf = (p: Payout) => VENDORS.find((v) => v.id === p.vendorId) as Vendor;
  const rows = useMemo(
    () =>
      payouts.list.filter((p) => {
        const v = vOf(p);
        const t = q.trim().toLowerCase();
        if (t && !`${vendorName(v)} ${v.store.name}`.toLowerCase().includes(t)) return false;
        if (kind !== 'Vendor type: All' && KIND[v.kind] !== kind) return false;
        const d = dateNum(p.lastPaidAt);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }),
    [payouts.list, q, kind, from, to],
  );

  const doPay = (vendorId: string, amount: number) =>
    payouts.update(vendorId, (p) => ({ ...p, pending: p.pending - amount, lastPaid: amount, lastPaidAt: stampNow(), history: [{ id: `ph${Date.now()}${vendorId}`, date: dateNow(), amount, receipt: `receipt-${vendorId}-${Date.now()}.pdf` }, ...p.history] }));

  const cols: Column<Payout>[] = [
    { key: 'vendor', title: 'Vendor Name', width: 180, value: (p) => vendorName(vOf(p)), render: (p) => <View><Text style={{ color: colors.text, fontWeight: '600' }}>{vendorName(vOf(p))}</Text><Text style={{ color: colors.textMuted, fontSize: 11 }}>{vOf(p).store.name}</Text></View> },
    { key: 'kindCol', title: 'Vendor Type', width: 100, value: (p) => KIND[vOf(p).kind] },
    { key: 'lastPaidAt', title: 'Last payout date & time', width: 170, sortable: true, value: (p) => dateNum(p.lastPaidAt), render: (p) => <Text style={{ color: colors.text, fontSize: 12 }}>{p.lastPaidAt}</Text> },
    { key: 'lastPaid', title: 'Last Paid Amount', width: 110, value: (p) => rs(p.lastPaid) },
    { key: 'earnings', title: 'Total Earnings', width: 110, sortable: true, value: (p) => p.earnings, render: (p) => <Text style={{ color: colors.text }}>{rs(p.earnings)}</Text> },
    { key: 'pending', title: 'Total Payout pending', width: 130, sortable: true, value: (p) => p.pending, render: (p) => <Text style={{ color: p.pending ? colors.danger : colors.success, fontWeight: '800' }}>{rs(p.pending)}</Text> },
    { key: 'commission', title: 'Admin commission', width: 120, value: (p) => rs(p.commission) },
    { key: 'tax', title: 'Tax deductions', width: 100, value: (p) => rs(p.tax) },
    { key: 'hist', title: 'View payout history', width: 120, render: (p) => <Button title={`${p.history.length} payouts`} size="sm" variant="secondary" onPress={() => router.push(`/payouts/history?id=${p.vendorId}` as any)} /> },
    { key: 'actions', title: 'Action', width: 110, render: (p) => <Button title="Pay Now" size="sm" disabled={!p.pending || (!!p.dispute && !p.dispute.resolved)} onPress={() => setPay(p)} /> },
    {
      key: 'disputeCol', title: 'Raise Dispute', width: 140, value: (p) => (p.dispute ? (p.dispute.resolved ? 'Resolved' : 'On discussion') : '—'),
      render: (p) =>
        p.dispute && !p.dispute.resolved ? (
          <Pressable onPress={() => setDispute(p)} accessibilityLabel={`Dispute of ${vOf(p).store.name}`}><Badge label="On discussion" tone="warning" icon="chatbubbles-outline" /></Pressable>
        ) : (
          <Button title={p.dispute?.resolved ? 'Raise again' : 'Raise'} size="sm" variant="ghost" onPress={() => setRaise(p)} />
        ),
    },
  ];

  const bulkRows = bulk ? payouts.list.filter((p) => KIND[vOf(p).kind] === bulk && p.pending > 0 && !(p.dispute && !p.dispute.resolved)) : [];

  return (
    <Page>
      <PageHeader title="Vendor Payout Management" subtitle="Settle what vendors earned after commission and tax" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('vendor-payouts', cols, rows)} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search vendor or store" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Vendor type: All', 'Restaurant', 'Grocery', 'Pharmacy']} value={kind} onChange={setKind} />
        <Select compact options={['Restaurant', 'Grocery', 'Pharmacy']} placeholder="Select Bulk Payout" onChange={setBulk} />
      </Row>
      <Note>Vendors with an open dispute can't be paid until the dispute is resolved.</Note>
      <DataTable columns={cols} data={rows} emptyText="No vendors match" />

      <PayModal p={pay} vendor={pay ? vOf(pay) : undefined} onClose={() => setPay(null)} onPay={(amt) => { doPay(pay!.vendorId, amt); setToast(`${rs(amt)} sent to ${vendorName(vOf(pay!))}`); setPay(null); }} />
      <ConfirmModal
        visible={!!bulk}
        title={`Bulk payout · ${bulk ?? ''}`}
        message={bulkRows.length ? `Pay the full pending amount to ${bulkRows.length} ${bulk?.toLowerCase()} vendors (${rs(bulkRows.reduce((t, p) => t + p.pending, 0))} in total)? Vendors with open disputes are skipped.` : `No ${bulk?.toLowerCase()} vendor has a payable pending amount.`}
        confirmText={bulkRows.length ? 'Pay all' : 'OK'}
        onClose={() => setBulk(null)}
        onConfirm={() => { bulkRows.forEach((p) => doPay(p.vendorId, p.pending)); if (bulkRows.length) setToast(`Paid ${bulkRows.length} vendors`); setBulk(null); }}
      />
      <RaiseModal p={raise} vendor={raise ? vOf(raise) : undefined} onClose={() => setRaise(null)} onSubmit={(issue) => { payouts.update(raise!.vendorId, (p) => ({ ...p, dispute: { issue, raisedOn: dateNow() } })); setToast('Dispute raised · payout on hold'); setRaise(null); }} />
      <AppModal visible={!!dispute} onClose={() => setDispute(null)} title="Raise issue" width={480}>
        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{dispute ? `${vOf(dispute).store.name} · raised on ${dispute.dispute?.raisedOn}` : ''}</Text>
          <Text style={{ color: colors.text, lineHeight: 21 }}>{dispute?.dispute?.issue}</Text>
          <Button title="Mark as resolved" variant="success" style={{ alignSelf: 'center', minWidth: 180 }} onPress={() => { payouts.update(dispute!.vendorId, (p) => ({ ...p, dispute: { ...p.dispute!, resolved: dateNow() } })); setToast('Dispute resolved · payouts unlocked'); setDispute(null); }} />
        </View>
      </AppModal>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function PayModal({ p, vendor, onPay, onClose }: { p: Payout | null; vendor?: Vendor; onPay: (amt: number) => void; onClose: () => void }) {
  const [amt, setAmt] = useState('');
  const [receipt, setReceipt] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setAmt(p ? String(p.pending) : ''); setReceipt(false); setErr(null); }, [p]);
  return (
    <AppModal visible={!!p} onClose={onClose} title="Pay now" width={460}>
      {p && vendor && (
        <View style={{ gap: 12 }}>
          <KeyValue rows={[['Vendor name', vendorName(vendor)], ['Store', vendor.store.name], ['Total Pending Amount', rs(p.pending)]]} />
          <Input label="Enter sending amount" value={amt} onChangeText={(t) => setAmt(t.replace(/[^\d]/g, ''))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
          <Pressable onPress={() => setReceipt((x) => !x)} accessibilityLabel="Upload receipt" style={{ alignSelf: 'flex-start' }}><View pointerEvents="none"><UploadBox key={String(receipt)} label={receipt ? 'Receipt added' : 'Upload receipt'} uploaded={receipt} /></View></Pressable>
          <ErrorText>{err}</ErrorText>
          <Button title="Send" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
            const n = Number(amt);
            if (!n) return setErr('Enter the amount to send');
            if (n > p.pending) return setErr(`Amount can't be more than the pending ${rs(p.pending)}`);
            if (!receipt) return setErr('Upload the transfer receipt');
            onPay(n);
          }} />
        </View>
      )}
    </AppModal>
  );
}

function RaiseModal({ p, vendor, onSubmit, onClose }: { p: Payout | null; vendor?: Vendor; onSubmit: (issue: string) => void; onClose: () => void }) {
  const [issue, setIssue] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setIssue(''); setErr(null); }, [p]);
  return (
    <AppModal visible={!!p} onClose={onClose} title={`Raise issue · ${vendor?.store.name ?? ''}`} width={480}>
      <View style={{ gap: 12 }}>
        <Input label="Issue" multiline value={issue} onChangeText={setIssue} placeholder="What is wrong with this vendor's payout?" />
        <ErrorText>{err}</ErrorText>
        <Button title="Submit" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => { if (issue.trim().length < 10) return setErr('Describe the issue (at least 10 characters)'); onSubmit(issue.trim()); }} />
      </View>
    </AppModal>
  );
}
