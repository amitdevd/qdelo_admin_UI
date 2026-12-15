import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, exportCsv, type Column } from '@/components/ui';
import { actionsFor, dateNum, useStore, type ActionLog } from '@/context/store';
import { colors } from '@/theme';

const TONE: Record<string, 'danger' | 'success' | 'info' | 'warning' | 'neutral'> = {
  Block: 'danger', Delete: 'danger', 'Complete reject': 'danger', Unblock: 'success', Approve: 'success', Add: 'info', Edit: 'warning', 'Wallet credit': 'success',
};

const cols: Column<ActionLog>[] = [
  { key: 'module', title: 'Assigned Module', width: 190, sortable: true, render: (r) => <Text style={{ fontWeight: '600', color: colors.text }}>{r.module}</Text> },
  { key: 'performedFor', title: 'Action performed for', width: 170, value: (r) => r.performedFor ?? '—', render: (r) => <Text style={{ color: colors.text }}>{r.performedFor ?? '—'}</Text> },
  { key: 'userType', title: 'User type', width: 110, value: (r) => r.userType ?? '—', render: (r) => <Text style={{ color: colors.text }}>{r.userType ?? '—'}</Text> },
  { key: 'action', title: 'Action', width: 150, render: (r) => <Badge label={r.action} tone={TONE[r.action] ?? 'neutral'} /> },
  { key: 'reason', title: 'Reason', width: 190, value: (r) => r.reason ?? '—', render: (r) => <Text style={{ color: colors.text }}>{r.reason ?? '—'}</Text> },
  { key: 'at', title: 'Date & time', width: 190, sortable: true, value: (r) => dateNum(r.at) },
];

/** Page 382 — a sub-admin's activity, filterable by module and date, exportable. */
export default function SubAdminLogDetail() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { subAdmins } = useStore();
  const s = subAdmins.find((x) => x.id === id);
  const all = useMemo(() => actionsFor(id), [id]);
  const modules = ['All', ...Array.from(new Set(all.map((a) => a.module)))];
  const [module, setModule] = useState('All');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = all.filter((r) => {
    if (module !== 'All' && r.module !== module) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${r.performedFor ?? ''} ${r.action} ${r.reason ?? ''}`.toLowerCase().includes(t)) return false;
    const d = dateNum(r.at);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  return (
    <Page>
      <PageHeader
        title="Activity"
        subtitle={s ? `${s.firstName} ${s.lastName} · ${s.id}` : `Sub-admin ${id}`}
        onBack={() => router.back()}
        actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`sub-admin-${id}-actions`, cols, rows)} />}
      />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search by name, action or reason" />
        <View style={{ minWidth: 200 }}>
          <Select label="Module Name" value={module} options={modules} onChange={setModule} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 380 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No activity for these filters" />
    </Page>
  );
}
