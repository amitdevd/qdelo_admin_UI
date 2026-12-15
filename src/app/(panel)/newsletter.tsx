import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppModal, Button, Checkbox, DataTable, DateInput, ErrorText, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, UploadBox, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore } from '@/context/store';
import { newId, useMarketing } from '@/context/marketing';
import { today, ymd, type Newsletter } from '@/data/marketing';
import { Art, TextModal } from '@/features/marketing/bits';
import { colors } from '@/theme';

/** Pages 389–390 — newsletters emailed to customers. */
export default function NewsletterPage() {
  const { newsletters } = useMarketing();
  const { customers } = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      newsletters.list.filter((n) => {
        const t = q.trim().toLowerCase();
        if (t && !`${n.subject} ${n.context} ${n.to.join(' ')}`.toLowerCase().includes(t)) return false;
        if (!isNaN(ymd(from)) && ymd(n.sentOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(n.sentOn) > ymd(to)) return false;
        return true;
      }),
    [newsletters.list, q, from, to],
  );

  const cols: Column<Newsletter>[] = [
    { key: 'sentOn', title: 'Sent on', width: 100, sortable: true, value: (n) => ymd(n.sentOn), render: (n) => <Text style={{ color: colors.text, fontSize: 12 }}>{n.sentOn}</Text> },
    { key: 'img', title: 'Image', width: 90, render: (n) => (n.image ? <Art label={n.subject} seed={Number(n.id.replace(/\D/g, ''))} w={70} h={40} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
    { key: 'toCol', title: 'Sent to', width: 220, value: (n) => n.to.join(', '), render: (n) => <Row gap={6}><PersonImage name={n.to[0] ?? 'U'} size={26} /><Text style={{ color: colors.text, flexShrink: 1 }} numberOfLines={1}>{n.to[0]}{n.to.length > 1 ? ` +${n.to.length - 1} more` : ''}</Text></Row> },
    { key: 'subject', title: 'Subject', width: 180 },
    { key: 'context', title: 'Context', width: 300, render: (n) => <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2} onPress={() => setView(n.context)}>{n.context}</Text> },
  ];

  return (
    <Page>
      <PageHeader title="Newsletter Management" subtitle="Email newsletters sent to customers" actions={<>
        <Button title="Send New" icon="paper-plane-outline" onPress={() => setOpen(true)} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('newsletters', cols, rows)} />
      </>} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search subject or recipient" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No newsletters sent yet" />
      <TextModal title="Context" text={view} onClose={() => setView(null)} />
      <SendNewsletter visible={open} people={customers.map((c) => c.name)} onClose={() => setOpen(false)} onSend={(n) => {
        newsletters.save({ ...n, id: newId('nl'), sentOn: today() });
        setToast(`Newsletter sent to ${n.to.length} customer${n.to.length > 1 ? 's' : ''}`);
        setOpen(false);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function SendNewsletter({ visible, people, onSend, onClose }: { visible: boolean; people: string[]; onSend: (n: Omit<Newsletter, 'id' | 'sentOn'>) => void; onClose: () => void }) {
  const [to, setTo] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [context, setContext] = useState('');
  const [image, setImage] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setTo([]); setSubject(''); setContext(''); setImage(false); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Send New" width={520}>
      <View style={{ gap: 12 }}>
        <Select label="Send To" multi options={people} values={to} onChangeMulti={setTo} placeholder="Select customers" />
        <Checkbox checked={to.length === people.length && people.length > 0} label={`Select All (${people.length})`} onChange={(c) => setTo(c ? people : [])} />
        <Input label="Subject" value={subject} onChangeText={setSubject} />
        <Input label="Context" multiline value={context} onChangeText={setContext} />
        <Pressable onPress={() => setImage((x) => !x)} accessibilityLabel="Upload image" style={{ alignSelf: 'flex-start' }}><View pointerEvents="none"><UploadBox key={String(image)} label={image ? 'Image added · tap to remove' : 'Upload Image (optional)'} uploaded={image} /></View></Pressable>
        <ErrorText>{err}</ErrorText>
        <Button title="Send" icon="paper-plane-outline" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!to.length) return setErr('Select at least one customer');
          if (!subject.trim()) return setErr('Enter the subject');
          if (!context.trim()) return setErr('Write the context');
          onSend({ to, subject: subject.trim(), context: context.trim(), image: image ? 'upload.jpg' : undefined });
        }} />
      </View>
    </AppModal>
  );
}
