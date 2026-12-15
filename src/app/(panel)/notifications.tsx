import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, Card, Checkbox, DataTable, DateInput, ErrorText, Grid, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { newId, useMarketing } from '@/context/marketing';
import { AUDIENCES, ymd, type SentNotice } from '@/data/marketing';
import { VENDORS, vendorName } from '@/data/vendors';
import { driverName } from '@/data/orders';
import { colors, radius } from '@/theme';

const TABS = ['Received Notifications', 'Sent Notifications'] as const;
const stamp = () => {
  const d = new Date();
  const h = d.getHours();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} at ${p(((h + 11) % 12) + 1)}:${p(d.getMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** Pages 298–300 — admin inbox and push notifications to users, owners and drivers. */
export default function Notifications() {
  const { received, sent } = useMarketing();
  const { customers } = useStore();
  const { drivers } = useFleet();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Received Notifications');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [aud, setAud] = useState('User Type: All');
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const people: Record<(typeof AUDIENCES)[number], string[]> = useMemo(() => ({
    User: customers.map((c) => c.name),
    'Restaurant Owners': VENDORS.filter((v) => v.kind === 'restaurant' && v.status === 'approved').map(vendorName),
    'Grocery Owners': VENDORS.filter((v) => v.kind === 'grocery' && v.status === 'approved').map(vendorName),
    'Pharmacy Owners': VENDORS.filter((v) => v.kind === 'pharmacy' && v.status === 'approved').map(vendorName),
    Drivers: drivers.list.filter((d) => d.status === 'approved').map(driverName),
  }), [customers, drivers.list]);

  const rows = useMemo(
    () =>
      sent.list.filter((n) => {
        const t = q.trim().toLowerCase();
        if (t && !`${n.title} ${n.content}`.toLowerCase().includes(t)) return false;
        if (aud !== 'User Type: All' && !n.audiences.includes(aud)) return false;
        if (!isNaN(ymd(from)) && ymd(n.at) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(n.at) > ymd(to)) return false;
        return true;
      }),
    [sent.list, q, aud, from, to],
  );
  const unread = received.list.filter((r) => !r.read).length;

  const cols: Column<SentNotice>[] = [
    { key: 'aud', title: 'User type', width: 200, value: (n) => n.audiences.join(', '), render: (n) => <Row wrap gap={4}>{n.audiences.map((a) => <Badge key={a} label={a} tone="brand" />)}</Row> },
    { key: 'recipients', title: 'Recipients', width: 90 },
    { key: 'title', title: 'Title', width: 170 },
    { key: 'content', title: 'Content', width: 280, render: (n) => <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>{n.content}</Text> },
    { key: 'at', title: 'Date & Time', width: 170, sortable: true, value: (n) => ymd(n.at) * 10000 + n.at.length, render: (n) => <Text style={{ color: colors.text, fontSize: 12 }}>{n.at}</Text> },
  ];

  return (
    <Page>
      <PageHeader title="Notifications" subtitle="Admin alerts and push notifications" actions={<Button title="Send Notifications" icon="paper-plane-outline" onPress={() => setOpen(true)} />} />
      <View style={{ maxWidth: 520 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      {tab === 'Received Notifications' ? (
        <View style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textMuted }}>{unread ? `${unread} unread` : 'All caught up'}</Text>
            {unread > 0 && <Button title="Mark all as read" size="sm" variant="ghost" onPress={() => received.setAll((l) => l.map((r) => ({ ...r, read: true })))} />}
          </Row>
          {received.list.map((r) => (
            <Pressable key={r.id} onPress={() => received.update(r.id, (x) => ({ ...x, read: true }))} accessibilityLabel={r.title}>
              <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start', borderLeftWidth: 4, borderLeftColor: r.read ? colors.border : colors.brand }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: r.read ? '#EEF3F1' : colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="notifications" size={18} color={r.read ? colors.textMuted : colors.brand} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ fontWeight: r.read ? '600' : '800', color: colors.text }}>{r.title}</Text>
                    {!r.read && <Badge label="New" tone="brand" />}
                  </Row>
                  <Text style={{ color: colors.textMuted, lineHeight: 19 }}>{r.body}</Text>
                  <Text style={{ color: colors.textSubtle, fontSize: 11 }}>{r.at}</Text>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
            <SearchInput value={q} onChange={setQ} placeholder="Search title or content" />
            <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
              <DateInput label="From" value={from} onChange={setFrom} />
              <DateInput label="To" value={to} onChange={setTo} />
            </View>
            <Select compact options={['User Type: All', ...AUDIENCES]} value={aud} onChange={setAud} />
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('sent-notifications', cols, rows)} />
          </Row>
          <DataTable columns={cols} data={rows} emptyText="No notifications sent" />
        </>
      )}
      <SendModal visible={open} people={people} onClose={() => setOpen(false)} onSend={(picked, title, content) => {
        const audiences = Object.keys(picked).filter((k) => picked[k].length);
        const recipients = Object.values(picked).reduce((t, l) => t + l.length, 0);
        sent.save({ id: newId('ns'), at: stamp(), audiences, recipients, title, content });
        setTab('Sent Notifications');
        setToast(`Notification sent to ${recipients} people`);
        setOpen(false);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function SendModal({ visible, people, onSend, onClose }: { visible: boolean; people: Record<string, string[]>; onSend: (picked: Record<string, string[]>, title: string, content: string) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setPicked({}); setTitle(''); setContent(''); setErr(null); }, [visible]);
  const total = Object.values(picked).reduce((t, l) => t + l.length, 0);
  return (
    <AppModal visible={visible} onClose={onClose} title="Send notification" width={760}>
      <View style={{ gap: 14 }}>
        <Grid min={200}>
          {AUDIENCES.map((a) => (
            <View key={a} style={{ gap: 6, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
              <Select label={`Select ${a}`} multi options={people[a]} values={picked[a] ?? []} onChangeMulti={(v) => setPicked({ ...picked, [a]: v })} placeholder="Select" />
              <Checkbox checked={(picked[a]?.length ?? 0) === people[a].length && people[a].length > 0} label={`Select All (${people[a].length})`} onChange={(c) => setPicked({ ...picked, [a]: c ? people[a] : [] })} />
            </View>
          ))}
        </Grid>
        <Input label="Title" value={title} onChangeText={setTitle} />
        <Input label="Context" multiline value={content} onChangeText={setContent} />
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textMuted }}>{total} recipients selected</Text>
          <Row gap={10}>
            <Button title="Cancel" variant="outline" onPress={onClose} />
            <Button title="Send" icon="paper-plane-outline" onPress={() => {
              if (!total) return setErr('Select at least one recipient');
              if (!title.trim()) return setErr('Enter the title');
              if (!content.trim()) return setErr('Write the context');
              onSend(picked, title.trim(), content.trim());
            }} />
          </Row>
        </Row>
      </View>
    </AppModal>
  );
}
