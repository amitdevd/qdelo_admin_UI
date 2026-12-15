import React, { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, DataTable, Page, PageHeader, Row, SearchInput, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore, type SubAdmin } from '@/context/store';
import { colors } from '@/theme';

/** Page 381 — Sub-admin logs management. */
export default function SubAdminLogs() {
  const router = useRouter();
  const { subAdmins } = useStore();
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? subAdmins.filter((s) => `${s.id} ${s.firstName} ${s.lastName}`.toLowerCase().includes(t)) : subAdmins;
  }, [subAdmins, q]);

  const cols: Column<SubAdmin>[] = [
    { key: 'image', title: 'Image', width: 80, render: (s) => <PersonImage name={`${s.firstName} ${s.lastName}`} uri={s.image} /> },
    { key: 'name', title: 'Sub-Admin Name', width: 200, sortable: true, value: (s) => `${s.firstName} ${s.lastName}`, render: (s) => <Text style={{ fontWeight: '600', color: colors.text }}>{`${s.firstName} ${s.lastName}`}</Text> },
    { key: 'id', title: 'Sub-admin Id', width: 140, sortable: true },
    { key: 'view', title: 'View Activity', width: 140, align: 'center', render: (s) => <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/sub-admin-logs/[id]', params: { id: s.id } })} /> },
  ];

  return (
    <Page>
      <PageHeader title="Sub-admin logs management" subtitle="Every action a sub-admin performs, by module" />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search sub-admin" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No sub-admins found" />
    </Page>
  );
}
