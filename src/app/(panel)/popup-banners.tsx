import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, ErrorText, Input, Note, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Toggle, UploadBox, exportCsv, type Column } from '@/components/ui';
import { newId, useMarketing } from '@/context/marketing';
import { KIND_BY_NAME, KIND_NAME, isExpired, today, ymd, type Kind, type PopupBanner } from '@/data/marketing';
import { Art, rangeError } from '@/features/marketing/bits';
import { colors } from '@/theme';

/** Pages 392–393 — the pop-up shown when the app opens. One is live at a time. */
export default function PopupBanners() {
  const { popups } = useMarketing();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [form, setForm] = useState<{ p?: PopupBanner } | null>(null);
  const [del, setDel] = useState<PopupBanner | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      popups.list.filter((p) => {
        if (q.trim() && !p.title.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (!isNaN(ymd(from)) && ymd(p.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(p.addedOn) > ymd(to)) return false;
        return true;
      }),
    [popups.list, q, from, to],
  );

  const goLive = (p: PopupBanner, on: boolean) => {
    if (on && isExpired(p.to)) return setToast('This banner has ended. Edit its dates first.');
    popups.setAll((l) => l.map((x) => ({ ...x, live: on ? x.id === p.id : x.id === p.id ? false : x.live })));
    setToast(on ? `"${p.title}" is now the live pop-up` : 'Pop-up turned off');
  };

  const cols: Column<PopupBanner>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (p) => ymd(p.addedOn), render: (p) => <Text style={{ color: colors.text, fontSize: 12 }}>{p.addedOn}</Text> },
    { key: 'img', title: 'Image', width: 90, render: (p) => <Art label={KIND_NAME[p.for]} seed={Number(p.id.replace(/\D/g, '')) + 2} /> },
    { key: 'forCol', title: 'Banner For', width: 110, value: (p) => KIND_NAME[p.for] },
    { key: 'title', title: 'Title', width: 260 },
    { key: 'duration', title: 'Duration', width: 180, value: (p) => `${p.from}- ${p.to}`, render: (p) => <Text style={{ color: isExpired(p.to) ? colors.danger : colors.text, fontSize: 12 }}>{p.from} - {p.to}</Text> },
    { key: 'liveCol', title: 'Status', width: 110, value: (p) => (p.live ? 'Live' : isExpired(p.to) ? 'Ended' : 'Off'), render: (p) => <Badge label={p.live ? 'Live' : isExpired(p.to) ? 'Ended' : 'Off'} tone={p.live ? 'success' : isExpired(p.to) ? 'danger' : 'neutral'} /> },
    { key: 'actions', title: 'Action', width: 130, render: (p) => (
      <Row gap={6}>
        <CellAction icon="create-outline" a11y={`Edit ${p.title}`} onPress={() => setForm({ p })} />
        <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${p.title}`} onPress={() => setDel(p)} />
        <Toggle value={p.live} onChange={(on) => goLive(p, on)} />
      </Row>
    ) },
  ];

  return (
    <Page>
      <PageHeader title="Pop-up Banner Management" subtitle="Shown once when customers open the app" actions={<>
        <Button title="Add new Banner" icon="add" onPress={() => setForm({})} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('popup-banners', cols, rows)} />
      </>} />
      <Note>One banner will be live at a time. Turning a banner on turns the current one off.</Note>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search title" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No pop-up banners" />
      <PopupForm visible={!!form} initial={form?.p} onClose={() => setForm(null)} onSave={(v) => {
        const ex = form?.p;
        const p: PopupBanner = { id: ex?.id ?? newId('pb'), addedOn: ex?.addedOn ?? today(), live: ex?.live ?? false, ...v };
        popups.save(p);
        setToast(ex ? 'Banner updated' : 'Banner added · turn it on to make it live');
        setForm(null);
      }} />
      <ConfirmModal visible={!!del} title="Delete banner" message={`Delete "${del?.title}"?`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { popups.remove(del!.id); setToast('Banner deleted'); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function PopupForm({ visible, initial, onSave, onClose }: { visible: boolean; initial?: PopupBanner; onSave: (v: { for: Kind; title: string; from: string; to: string }) => void; onClose: () => void }) {
  const [kind, setKind] = useState<Kind | ''>('');
  const [title, setTitle] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setKind(initial?.for ?? ''); setTitle(initial?.title ?? ''); setFrom(initial?.from ?? ''); setTo(initial?.to ?? ''); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title={initial ? 'Edit Banner' : 'Add new Banner'} width={460}>
      <View style={{ gap: 12 }}>
        <Row gap={14}><UploadBox label="Upload image" uploaded={!!initial} /></Row>
        <Select label="Banner For" options={['Restaurant', 'Grocery', 'Pharmacy']} value={kind ? KIND_NAME[kind] : undefined} onChange={(v) => setKind(KIND_BY_NAME[v])} />
        <Input label="Banner Name" value={title} onChangeText={setTitle} />
        <Row gap={10}><DateInput label="From" value={from} onChange={setFrom} /><DateInput label="To" value={to} onChange={setTo} /></Row>
        <ErrorText>{err}</ErrorText>
        <Button title={initial ? 'Save Changes' : 'Add Banner'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!kind) return setErr('Choose who the banner is for');
          if (!title.trim()) return setErr('Enter the banner name');
          const r = rangeError(from, to, { future: !initial });
          if (r) return setErr(r);
          onSave({ for: kind, title: title.trim(), from, to });
        }} />
      </View>
    </AppModal>
  );
}
