import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, SendMessageModal, StatusPill, SuccessModal, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, memberActive, ymd, type Member } from '@/data/marketing';
import { colors } from '@/theme';

/** Pages 217–218, 222 — who bought a plan, renewal and expiry reminders. */
export default function Members() {
  const { plan, boost } = useLocalSearchParams<{ plan?: string; boost?: string }>();
  const router = useRouter();
  const { plans, boosts, autoRenewAll } = useMarketing();
  const p = plans.list.find((x) => x.id === plan);
  const b = boosts.list.find((x) => x.id === boost);
  const isBoost = !!b;
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [st, setSt] = useState('Status: All');
  const [remind, setRemind] = useState<Member | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const list = p?.members ?? b?.members ?? [];
  const rows = useMemo(
    () =>
      list.filter((m) => {
        if (q.trim() && !m.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
        if (st !== 'Status: All' && (memberActive(m) ? 'Active' : 'Expired') !== st) return false;
        if (!isNaN(ymd(from)) && ymd(m.purchasedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(m.purchasedOn) > ymd(to)) return false;
        return true;
      }),
    [list, q, st, from, to],
  );

  const setRenew = (m: Member, v: boolean) => {
    const fn = (x: { members: Member[] }) => ({ ...x, members: x.members.map((y) => (y.id === m.id ? { ...y, autoRenew: v } : y)) });
    if (p) plans.update(p.id, (x) => ({ ...x, ...fn(x) }));
    if (b) boosts.update(b.id, (x) => ({ ...x, ...fn(x) }));
    setToast(`Auto renewal ${v ? 'on' : 'off'} for ${m.name}`);
  };

  if (!p && !b) return <Page><PageHeader title="Members" onBack={() => router.back()} /><Text style={{ color: colors.textMuted }}>This plan was not found.</Text></Page>;

  const cols: Column<Member>[] = [
    { key: 'name', title: isBoost ? 'Vendor Name' : 'Customer Name', width: 200, render: (m) => <Row gap={8}><PersonImage name={m.name} size={30} /><Text style={{ color: colors.text, fontWeight: '600' }}>{m.name}</Text></Row> },
    ...(isBoost ? [{ key: 'kindCol', title: 'Vendor Type', width: 100, value: (m: Member) => (m.kind ? KIND_NAME[m.kind] : '—') } as Column<Member>] : []),
    { key: 'purchasedOn', title: 'Purchased on', width: 170, sortable: true, value: (m) => ymd(m.purchasedOn) },
    { key: 'expiresOn', title: 'Expired on', width: 110 },
    { key: 'statusCol', title: 'Status', width: 90, value: (m) => (memberActive(m) ? 'Active' : 'Expired'), render: (m) => <StatusPill status={memberActive(m) ? 'Active' : 'Expired'} /> },
    { key: 'renew', title: 'Renewal Option', width: 120, value: (m) => (autoRenewAll || m.autoRenew ? 'On' : 'Off'), render: (m) => (autoRenewAll ? <Text style={{ color: colors.textMuted, fontSize: 12 }}>On (all plans)</Text> : <Toggle value={m.autoRenew} onChange={(v) => setRenew(m, v)} />) },
    { key: 'method', title: 'Payment Method', width: 110 },
    { key: 'notify', title: 'Expiry Notification', width: 140, render: (m) => <Button title="Send Reminder" size="sm" variant="outline" onPress={() => setRemind(m)} /> },
  ];

  return (
    <Page>
      <PageHeader title="Members" subtitle={`${isBoost ? 'Visibility boost' : 'Membership plan'} · ${p?.name ?? b?.name}`} onBack={() => router.back()} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('members', cols, rows)} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder={isBoost ? 'Search vendor' : 'Search customer'} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="Purchased from" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['Status: All', 'Active', 'Expired']} value={st} onChange={setSt} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No members yet" />
      <SendMessageModal visible={!!remind} to={remind?.name} onClose={() => setRemind(null)} onSend={() => { setToast(`Expiry reminder sent to ${remind!.name}`); setRemind(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
