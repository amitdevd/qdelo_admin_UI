import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, StatusPill, SuccessModal, Toggle, exportCsv, type Column } from '@/components/ui';
import { useStore } from '@/context/store';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, TARGET_TYPES, isExpired, ymd, type Banner } from '@/data/marketing';
import { Art } from '@/features/marketing/bits';
import { colors } from '@/theme';

const bannerStatus = (b: Banner) => (isExpired(b.to) ? 'Expired' : b.active ? 'Active' : 'Paused');

/** Pages 377–378 — home banners and their click reports. */
export default function Banners() {
  const router = useRouter();
  const { areas } = useStore();
  const { banners } = useMarketing();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [target, setTarget] = useState('Target type: All');
  const [loc, setLoc] = useState('Location: All');
  const [status, setStatus] = useState('Status: All');
  const [report, setReport] = useState<Banner | null>(null);
  const [rFrom, setRFrom] = useState('');
  const [rTo, setRTo] = useState('');
  const [del, setDel] = useState<Banner | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const area = (id: string) => areas.find((a) => a.id === id)?.areaName ?? id;

  const rows = useMemo(
    () =>
      banners.list.filter((b) => {
        const t = q.trim().toLowerCase();
        if (t && !`${b.title} ${b.target}`.toLowerCase().includes(t)) return false;
        if (target !== 'Target type: All' && b.targetType !== target) return false;
        if (loc !== 'Location: All' && area(b.areaId) !== loc) return false;
        if (status !== 'Status: All' && bannerStatus(b) !== status) return false;
        if (!isNaN(ymd(from)) && ymd(b.to) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(b.from) > ymd(to)) return false;
        return true;
      }).sort((a, b) => a.areaId.localeCompare(b.areaId) || a.seq - b.seq),
    [banners.list, q, target, loc, status, from, to],
  );

  const toggle = (b: Banner, on: boolean) => {
    if (on) {
      const live = banners.list.filter((x) => x.id !== b.id && x.areaId === b.areaId && x.active && !isExpired(x.to));
      if (live.length >= 5) return setToast(`${area(b.areaId)} already has 5 live banners. Pause one first.`);
      if (live.some((x) => x.seq === b.seq)) return setToast(`Sequence ${b.seq} is taken in ${area(b.areaId)}. Edit the banner to pick a free number.`);
    }
    banners.update(b.id, (x) => ({ ...x, active: on }));
    setToast(`${b.title} ${on ? 'is live' : 'paused'}`);
  };

  const cols: Column<Banner>[] = [
    { key: 'img', title: 'Banner image', width: 100, render: (b) => <Art label={b.title} seed={Number(b.id.replace(/\D/g, ''))} w={84} h={44} /> },
    { key: 'title', title: 'Title', width: 130 },
    { key: 'loc', title: 'Location', width: 130, value: (b) => area(b.areaId) },
    { key: 'cat', title: 'Category', width: 100, value: (b) => KIND_NAME[b.category] },
    { key: 'targetType', title: 'Target Type', width: 100 },
    { key: 'target', title: 'Target Name/Link', width: 160 },
    { key: 'from', title: 'Start Date', width: 100 },
    { key: 'to', title: 'End Date', width: 100 },
    { key: 'time', title: 'Banner Time', width: 150, value: (b) => `${b.slot} ${b.timeFrom}-${b.timeTo}`, render: (b) => <View><Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>{b.slot}</Text><Text style={{ color: colors.textMuted, fontSize: 11 }}>{b.timeFrom}-{b.timeTo}</Text></View> },
    { key: 'statusCol', title: 'Current Status', width: 110, value: bannerStatus, render: (b) => <StatusPill status={bannerStatus(b)} /> },
    { key: 'seq', title: 'Banner Seq No.', width: 90, value: (b) => String(b.seq).padStart(2, '0') },
    { key: 'reports', title: 'View Reports', width: 100, render: (b) => <Button title="View" size="sm" variant="success" onPress={() => { setReport(b); setRFrom(''); setRTo(''); }} /> },
    { key: 'actions', title: 'Action', width: 130, render: (b) => (
      <Row gap={6}>
        <CellAction icon="create-outline" a11y={`Edit ${b.title}`} onPress={() => router.push(`/banners/form?id=${b.id}` as any)} />
        <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${b.title}`} onPress={() => setDel(b)} />
        {!isExpired(b.to) && <Toggle value={b.active} onChange={(on) => toggle(b, on)} />}
      </Row>
    ) },
  ];

  const rep = (report?.reports ?? []).filter((r) => (isNaN(ymd(rFrom)) || ymd(r.date) >= ymd(rFrom)) && (isNaN(ymd(rTo)) || ymd(r.date) <= ymd(rTo)));
  const totalClicks = rep.reduce((t, r) => t + r.clicks, 0);
  const totalConv = rep.reduce((t, r) => t + r.conversions, 0);

  return (
    <Page>
      <PageHeader title="Banner management" subtitle="Home screen banners · up to 5 live per area" actions={<>
        <Button title="Add new banner" icon="add" onPress={() => router.push('/banners/form' as any)} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('banners', cols, rows)} />
      </>} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search title or target" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Target type: All', ...TARGET_TYPES]} value={target} onChange={setTarget} />
        <Select compact options={['Location: All', ...areas.map((a) => a.areaName)]} value={loc} onChange={setLoc} />
        <Select compact options={['Status: All', 'Active', 'Paused', 'Expired']} value={status} onChange={setStatus} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No banners" />

      <AppModal visible={!!report} onClose={() => setReport(null)} title={`Reports · ${report?.title ?? ''}`} width={560}>
        <View style={{ gap: 12 }}>
          <Row gap={10}><DateInput label="From" value={rFrom} onChange={setRFrom} /><DateInput label="To" value={rTo} onChange={setRTo} /></Row>
          <Row gap={16}>
            <Text style={{ color: colors.textMuted }}>Clicks <Text style={{ fontWeight: '800', color: colors.text }}>{totalClicks.toLocaleString('en-IN')}</Text></Text>
            <Text style={{ color: colors.textMuted }}>Conversions <Text style={{ fontWeight: '800', color: colors.text }}>{totalConv.toLocaleString('en-IN')}</Text></Text>
            <Text style={{ color: colors.textMuted }}>Rate <Text style={{ fontWeight: '800', color: colors.success }}>{totalClicks ? ((totalConv / totalClicks) * 100).toFixed(1) : '0'}%</Text></Text>
          </Row>
          <DataTable
            pageSize={7}
            data={rep}
            columns={[
              { key: 'date', title: 'Date', width: 120 },
              { key: 'clicks', title: 'Total Clicks', width: 120, sortable: true },
              { key: 'conversions', title: 'Total Conversions through click', width: 200, sortable: true },
            ]}
            emptyText="No data in this range"
          />
        </View>
      </AppModal>
      <ConfirmModal visible={!!del} title="Delete banner" message={`Delete "${del?.title}"?`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { banners.remove(del!.id); setToast('Banner deleted'); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
