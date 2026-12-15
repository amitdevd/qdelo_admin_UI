import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, CellAction, DataTable, DateInput, ErrorText, Grid, Input, Page, PageHeader, RadioGroup, Row, SearchInput, Select, StatusPill, SuccessModal, Tabs, UploadBox, exportCsv, type Column } from '@/components/ui';
import { dateNum, useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { useSupport } from '@/context/support';
import { PRIORITIES, SUBMITTERS, dateNow, stampNow, type Priority, type Submitter, type Ticket, type TicketStatus } from '@/data/support';
import { VENDORS, vendorName } from '@/data/vendors';
import { driverName } from '@/data/orders';
import { TextModal } from '@/features/marketing/bits';
import { colors, radius } from '@/theme';

const TABS = ['New Complaints', 'Ongoing Complaints', 'Resolved Complaints'] as const;
const PRI_TONE: Record<Priority, 'neutral' | 'info' | 'warning' | 'danger'> = { Low: 'neutral', Medium: 'info', High: 'warning', Critical: 'danger' };
const inTab = (t: (typeof TABS)[number], s: TicketStatus) => (t === 'New Complaints' ? s === 'New Complaint' : t === 'Ongoing Complaints' ? s === 'In-progress' : s === 'Resolved' || s === 'Closed');

/** Pages 284–292 — support tickets from users, owners and drivers. */
export default function Tickets() {
  const { tickets, reasonsFor } = useSupport();
  const [tab, setTab] = useState<(typeof TABS)[number]>('New Complaints');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [by, setBy] = useState('Submitted by: All');
  const [type, setType] = useState('Ticket type: All');
  const [pri, setPri] = useState('Priority: All');
  const [desc, setDesc] = useState<string | null>(null);
  const [files, setFiles] = useState<string[] | null>(null);
  const [remark, setRemark] = useState<{ t: Ticket; next: TicketStatus } | null>(null);
  const [viewRemark, setViewRemark] = useState<string | null>(null);
  const [create, setCreate] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const types = reasonsFor('Ticket type');

  const rows = useMemo(
    () =>
      tickets.list.filter((t) => {
        if (!inTab(tab, t.status)) return false;
        const s = q.trim().toLowerCase();
        if (s && !`${t.id} ${t.name} ${t.phone} ${t.title}`.toLowerCase().includes(s)) return false;
        if (by !== 'Submitted by: All' && t.by !== by) return false;
        if (type !== 'Ticket type: All' && t.type !== type) return false;
        if (pri !== 'Priority: All' && t.priority !== pri) return false;
        const d = dateNum(t.raisedOn);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }),
    [tickets.list, tab, q, by, type, pri, from, to],
  );
  const count = (t: (typeof TABS)[number]) => tickets.list.filter((x) => inTab(t, x.status)).length;

  const setStatus = (t: Ticket, next: TicketStatus) => {
    if (next === t.status) return;
    if (next === 'In-progress' && !t.remarks) return setRemark({ t, next });
    if (next === 'Resolved' || next === 'Closed') return setRemark({ t, next });
    tickets.update(t.id, (x) => ({ ...x, status: next }));
    setToast(`${t.id} is now ${next}`);
  };
  const nextOptions = (s: TicketStatus): TicketStatus[] => (s === 'New Complaint' ? ['New Complaint', 'In-progress', 'Resolved', 'Closed'] : s === 'In-progress' ? ['In-progress', 'Resolved', 'Closed'] : [s]);

  const cols: Column<Ticket>[] = [
    { key: 'raisedOn', title: 'Raised on', width: 160, sortable: true, value: (t) => dateNum(t.raisedOn), render: (t) => <Text style={{ color: colors.text, fontSize: 12 }}>{t.raisedOn}</Text> },
    { key: 'id', title: 'Ticket Id', width: 90 },
    { key: 'by', title: 'Submitted by', width: 120 },
    { key: 'name', title: 'Name', width: 140 },
    { key: 'phone', title: 'Phone Number', width: 130 },
    { key: 'type', title: 'Ticket Type', width: 130 },
    { key: 'priority', title: 'Priority', width: 90, render: (t) => <Badge label={t.priority} tone={PRI_TONE[t.priority]} /> },
    { key: 'title', title: 'Title', width: 190 },
    { key: 'descCol', title: 'View Description', width: 100, value: () => '', render: (t) => <CellAction icon="eye-outline" a11y={`Description of ${t.id}`} onPress={() => setDesc(t.description)} /> },
    { key: 'files', title: 'View attachments', width: 110, value: (t) => t.attachments.length, render: (t) => (t.attachments.length ? <Button title={`${t.attachments.length} file${t.attachments.length > 1 ? 's' : ''}`} size="sm" variant="secondary" onPress={() => setFiles(t.attachments)} /> : <Text style={{ color: colors.textSubtle }}>None</Text>) },
    {
      key: 'status', title: 'Status', width: 160,
      render: (t) => (tab === 'Resolved Complaints' ? <StatusPill status={t.status} /> : <Select compact options={nextOptions(t.status)} value={t.status} onChange={(v) => setStatus(t, v as TicketStatus)} />),
    },
    ...(tab === 'Ongoing Complaints' ? [{ key: 'remarks', title: 'Remarks', width: 200, render: (t: Ticket) => <Row gap={4}><Text style={{ color: colors.textMuted, fontSize: 12, flex: 1 }} numberOfLines={2}>{t.remarks ?? '—'}</Text><CellAction icon="create-outline" a11y={`Edit remark of ${t.id}`} onPress={() => setRemark({ t, next: t.status })} /></Row> } as Column<Ticket>] : []),
    ...(tab === 'Resolved Complaints'
      ? [
          { key: 'resolvedOn', title: 'Resolved On', width: 100 } as Column<Ticket>,
          { key: 'remarksCol', title: 'Remarks', width: 90, value: (t: Ticket) => t.remarks ?? '', render: (t: Ticket) => <CellAction icon="eye-outline" a11y={`Remarks of ${t.id}`} onPress={() => setViewRemark(t.remarks ?? '')} /> } as Column<Ticket>,
          { key: 'actions', title: 'Action', width: 100, render: (t: Ticket) => <Button title="Reopen" size="sm" variant="ghost" onPress={() => { tickets.update(t.id, (x) => ({ ...x, status: 'In-progress', resolvedOn: undefined })); setToast(`${t.id} reopened`); }} /> } as Column<Ticket>,
        ]
      : []),
  ];

  return (
    <Page>
      <PageHeader title="Ticket Management" subtitle="Complaints from users, store owners and drivers" actions={<>
        <Button title="Create new ticket" icon="add" onPress={() => setCreate(true)} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('tickets', cols, rows)} />
      </>} />
      <View style={{ maxWidth: 620 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row gap={14}>{TABS.map((t) => <Text key={t} style={{ color: colors.textMuted, fontSize: 12 }}>{t.split(' ')[0]}: <Text style={{ fontWeight: '800', color: t === 'New Complaints' && count(t) ? colors.danger : colors.text }}>{count(t)}</Text></Text>)}</Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search ticket, name, phone or title" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Submitted by: All', ...SUBMITTERS]} value={by} onChange={setBy} />
        <Select compact options={['Ticket type: All', ...types]} value={type} onChange={setType} />
        <Select compact options={['Priority: All', ...PRIORITIES]} value={pri} onChange={setPri} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()}`} />

      <TextModal title="Description" text={desc} onClose={() => setDesc(null)} />
      <TextModal title="Remark" text={viewRemark} onClose={() => setViewRemark(null)} />
      <AppModal visible={!!files} onClose={() => setFiles(null)} title="Attachment" width={520}>
        <Row wrap gap={12}>
          {files?.map((f) => (
            <View key={f} style={{ width: 150, height: 120, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: '#F4F1EA', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Ionicons name={f.endsWith('.pdf') ? 'document-text-outline' : 'image-outline'} size={30} color={colors.textMuted} />
              <Text style={{ fontSize: 11, color: colors.textMuted }}>{f}</Text>
            </View>
          ))}
        </Row>
      </AppModal>
      <RemarkModal r={remark} onClose={() => setRemark(null)} onSubmit={(text) => {
        const { t, next } = remark!;
        const done = next === 'Resolved' || next === 'Closed';
        tickets.update(t.id, (x) => ({ ...x, status: next, remarks: text, resolvedOn: done ? dateNow() : x.resolvedOn }));
        setToast(next === t.status ? 'Remark updated' : `${t.id} moved to ${next}`);
        setRemark(null);
      }} />
      <CreateTicket visible={create} types={types} onClose={() => setCreate(false)} onSave={(t) => {
        tickets.save({ ...t, id: `#${289400 + tickets.list.length}`, raisedOn: stampNow(), status: 'New Complaint' });
        setTab('New Complaints');
        setToast('Ticket created');
        setCreate(false);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function RemarkModal({ r, onSubmit, onClose }: { r: { t: Ticket; next: TicketStatus } | null; onSubmit: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setText(r?.t.remarks ?? ''); setErr(null); }, [r]);
  const moving = r && r.next !== r.t.status;
  return (
    <AppModal visible={!!r} onClose={onClose} title={moving ? `Add remarks · ${r!.next}` : 'Remarks'} width={460}>
      <View style={{ gap: 12 }}>
        <Input multiline value={text} onChangeText={setText} placeholder="Write your remark here..." />
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="outline" onPress={onClose} />
          <Button title="Submit" onPress={() => { if (text.trim().length < 5) return setErr('Write a short remark'); onSubmit(text.trim()); }} />
        </Row>
      </View>
    </AppModal>
  );
}

function CreateTicket({ visible, types, onSave, onClose }: { visible: boolean; types: string[]; onSave: (t: Omit<Ticket, 'id' | 'raisedOn' | 'status'>) => void; onClose: () => void }) {
  const { customers } = useStore();
  const { drivers } = useFleet();
  const [by, setBy] = useState<Submitter>('User');
  const [who, setWho] = useState('');
  const [type, setType] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setBy('User'); setWho(''); setType(''); setPriority('Medium'); setTitle(''); setDescription(''); setFile(false); setErr(null); }, [visible]);

  const people: { name: string; phone: string }[] =
    by === 'User' ? customers.map((c) => ({ name: c.name, phone: c.phone }))
      : by === 'Driver' ? drivers.list.filter((d) => d.status === 'approved').map((d) => ({ name: driverName(d), phone: d.phone }))
        : VENDORS.filter((v) => v.status === 'approved' && v.kind === (by === 'Restaurant Owner' ? 'restaurant' : by === 'Grocery Owner' ? 'grocery' : 'pharmacy')).map((v) => ({ name: vendorName(v), phone: v.owner.phone }));
  const person = people.find((x) => x.name === who);
  return (
    <AppModal visible={visible} onClose={onClose} title="Add new Ticket" width={600}>
      <View style={{ gap: 12 }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>For</Text>
        <RadioGroup options={['User', 'Restaurant Owner', 'Grocery Owner', 'Pharmacy Owner', 'Driver']} value={by} onChange={(v) => { setBy(v as Submitter); setWho(''); }} />
        <Grid min={220}>
          <Select label={`Select ${by}`} options={people.map((x) => x.name)} value={who || undefined} onChange={setWho} />
          <Input label="Phone Number" value={person?.phone ?? ''} editable={false} placeholder="Filled after selecting" />
          <Select label="Ticket Type" options={types} value={type || undefined} onChange={setType} />
          <Select label="Priority" options={[...PRIORITIES]} value={priority} onChange={(v) => setPriority(v as Priority)} />
        </Grid>
        <Input label="Title" value={title} onChangeText={setTitle} />
        <Input label="Description" multiline value={description} onChangeText={setDescription} />
        <Pressable onPress={() => setFile((x) => !x)} accessibilityLabel="Add attachment" style={{ alignSelf: 'flex-start' }}><View pointerEvents="none"><UploadBox key={String(file)} label={file ? 'Attachment added' : 'Any Attachments'} uploaded={file} /></View></Pressable>
        <ErrorText>{err}</ErrorText>
        <Button title="Add Ticket" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!person) return setErr(`Select the ${by.toLowerCase()}`);
          if (!type) return setErr('Select the ticket type');
          if (!title.trim()) return setErr('Enter the title');
          if (description.trim().length < 10) return setErr('Describe the issue (at least 10 characters)');
          onSave({ by, name: person.name, phone: person.phone, type, priority, title: title.trim(), description: description.trim(), attachments: file ? ['attachment-1.png'] : [] });
        }} />
      </View>
    </AppModal>
  );
}
