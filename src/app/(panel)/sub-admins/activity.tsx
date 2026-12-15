import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, DataTable, DateInput, Page, PageHeader, Row, exportCsv, type Column } from '@/components/ui';
import { dateNum, sessionsFor, useStore, type SessionLog } from '@/context/store';

const cols: Column<SessionLog>[] = [
  { key: 'date', title: 'Date', width: 130, sortable: true, value: (r) => dateNum(r.date) },
  { key: 'loginAt', title: 'Last logged in at', width: 200 },
  { key: 'logoutAt', title: 'Last logged out at', width: 200 },
  { key: 'duration', title: 'Total Duration', width: 140 },
];

/** Page 10 — Sub-Admin activity (login / logout sessions). */
export default function SubAdminActivity() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { subAdmins } = useStore();
  const s = subAdmins.find((x) => x.id === id);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const all = useMemo(() => sessionsFor(id), [id]);
  const rows = all.filter((r) => {
    const d = dateNum(r.date);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  return (
    <Page>
      <PageHeader
        title="Sub-Admin activity"
        subtitle={s ? `${s.firstName} ${s.lastName} · ${s.id}` : `Sub-admin ${id}`}
        onBack={() => router.back()}
        actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`sub-admin-${id}-activity`, cols, rows)} />}
      />
      <Row wrap>
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 380 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} pageSize={10} emptyText="No sessions in this date range" />
    </Page>
  );
}
