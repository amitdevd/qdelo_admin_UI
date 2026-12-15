import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Input, Note, Page, PageHeader, Row, SearchInput, SuccessModal, Tabs, type Column } from '@/components/ui';
import { useSupport } from '@/context/support';
import { REASON_TABS, type Reason, type ReasonTab } from '@/data/support';
import { colors } from '@/theme';

const WHERE: Record<ReasonTab, string> = {
  'Cancellation order': 'Customers pick one of these when they cancel an order.',
  'Schedule cancellation order': 'Shown when a schedule order is stopped (Schedule Orders → Stop Order).',
  'Reject Order': 'Shown when a store or admin rejects a new order (Orders → ✗).',
  'Delete account request': 'Customers and drivers pick one of these when they delete their account.',
  'Ticket type': 'The ticket types available in Ticket Management and in the apps.',
};

/** Pages 294–296 — reason lists used across the apps. */
export default function Reasons() {
  const { reasons } = useSupport();
  const [tab, setTab] = useState<ReasonTab>('Cancellation order');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ r?: Reason } | null>(null);
  const [del, setDel] = useState<Reason | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const rows = reasons.list.filter((r) => r.tab === tab && (!q.trim() || r.text.toLowerCase().includes(q.trim().toLowerCase())));
  const cols: Column<Reason>[] = [
    { key: 'text', title: tab === 'Ticket type' ? 'Ticket type' : 'Reason', width: 420 },
    { key: 'actions', title: 'Action', width: 100, render: (r) => (
      <Row gap={6}>
        <CellAction icon="create-outline" a11y={`Edit ${r.text}`} onPress={() => setForm({ r })} />
        <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${r.text}`} onPress={() => setDel(r)} />
      </Row>
    ) },
  ];
  return (
    <Page>
      <PageHeader title="Reason Management" subtitle="Reason lists shown in the customer, vendor and driver apps" />
      <Tabs tabs={REASON_TABS} value={tab} onChange={setTab} />
      <Note>{WHERE[tab]}</Note>
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder="Search reason" />
        <Button title={tab === 'Ticket type' ? 'Add new type' : 'Add new reason'} icon="add" onPress={() => setForm({})} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No reasons yet" />
      <ReasonForm visible={!!form} initial={form?.r} existing={reasons.list.filter((r) => r.tab === tab && r.id !== form?.r?.id).map((r) => r.text.toLowerCase())} onClose={() => setForm(null)} onSave={(text) => {
        if (form?.r) reasons.update(form.r.id, (x) => ({ ...x, text }));
        else reasons.save({ id: `rs${Date.now()}`, tab, text });
        setToast(form?.r ? 'Reason updated' : 'Reason added');
        setForm(null);
      }} />
      <ConfirmModal visible={!!del} title="Delete reason" message={`Delete "${del?.text}"?`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => {
        if (rows.length <= 1) { setToast('Keep at least one reason in this list'); return setDel(null); }
        reasons.remove(del!.id); setToast('Reason deleted'); setDel(null);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function ReasonForm({ visible, initial, existing, onSave, onClose }: { visible: boolean; initial?: Reason; existing: string[]; onSave: (t: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setText(initial?.text ?? ''); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title={initial ? 'Edit Reason' : 'Add new Reason'} width={440}>
      <View style={{ gap: 12 }}>
        <Input label="Reason" value={text} onChangeText={setText} />
        <ErrorText>{err}</ErrorText>
        <Button title={initial ? 'Save Changes' : 'Save'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (text.trim().length < 3) return setErr('Enter the reason');
          if (existing.includes(text.trim().toLowerCase())) return setErr('This reason already exists');
          onSave(text.trim());
        }} />
      </View>
    </AppModal>
  );
}
