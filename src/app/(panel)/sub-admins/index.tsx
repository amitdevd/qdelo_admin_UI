import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, SuccessModal, Toggle, exportCsv, type Column } from '@/components/ui';
import { AccessTable, DocList, PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore, type SubAdmin } from '@/context/store';
import { colors } from '@/theme';

/** Pages 9–13 — Sub-admin list with modules, credentials, status, delete, documents and activity logs. */
export default function SubAdmins() {
  const router = useRouter();
  const { subAdmins, areas, saveSubAdmin, deleteSubAdmin } = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [modules, setModules] = useState<SubAdmin | null>(null);
  const [docs, setDocs] = useState<SubAdmin | null>(null);
  const [del, setDel] = useState<SubAdmin | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const areaName = (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = dateNum(from);
    const tt = dateNum(to);
    return subAdmins.filter((s) => {
      if (t && !`${s.id} ${s.firstName} ${s.lastName} ${s.phone} ${s.email}`.toLowerCase().includes(t)) return false;
      const d = dateNum(s.addedOn);
      if (!isNaN(f) && d < f) return false;
      if (!isNaN(tt) && d > tt) return false;
      return true;
    });
  }, [subAdmins, q, from, to]);

  const cols: Column<SubAdmin>[] = [
    { key: 'image', title: 'Image', width: 70, render: (s) => <PersonImage name={`${s.firstName} ${s.lastName}`} uri={s.image} /> },
    { key: 'id', title: 'Sub-admin Id', width: 110, sortable: true },
    { key: 'name', title: 'Name', width: 150, sortable: true, value: (s) => `${s.firstName} ${s.lastName}`, render: (s) => <Text style={{ fontWeight: '600', color: colors.text }}>{`${s.firstName} ${s.lastName}`}</Text> },
    { key: 'phone', title: 'Phone Number', width: 130 },
    { key: 'email', title: 'Mail Id', width: 200 },
    {
      key: 'area',
      title: 'Area',
      width: 170,
      value: (s) => s.areaIds.map(areaName).join(', '),
      render: (s) => (
        <View style={{ gap: 2 }}>
          {s.areaIds.map((id) => (
            <Text key={id} style={{ fontSize: 12, color: colors.text }} numberOfLines={1}>
              {areaName(id)}
            </Text>
          ))}
        </View>
      ),
    },
    { key: 'addedOn', title: 'Added on', width: 110, sortable: true, value: (s) => dateNum(s.addedOn) },
    { key: 'modules', title: 'View Modules', width: 110, align: 'center', render: (s) => <CellAction icon="eye-outline" onPress={() => setModules(s)} /> },
    { key: 'cred', title: 'Send Credentials', width: 110, align: 'center', render: (s) => <CellAction icon="paper-plane-outline" onPress={() => setToast(`Credentials sent successfully to ${s.email}`)} /> },
    { key: 'edit', title: 'Action Edit', width: 90, align: 'center', render: (s) => <CellAction icon="create-outline" onPress={() => router.push({ pathname: '/sub-admins/form', params: { id: s.id } })} /> },
    {
      key: 'active',
      title: 'Active/Inactive',
      width: 120,
      align: 'center',
      value: (s) => (s.active ? 'Active' : 'Inactive'),
      render: (s) => (
        <Toggle
          value={s.active}
          onChange={(v) => {
            saveSubAdmin({ ...s, active: v });
            setToast(`${s.firstName} is now ${v ? 'active' : 'inactive'}`);
          }}
        />
      ),
    },
    { key: 'delete', title: 'Delete', width: 80, align: 'center', render: (s) => <CellAction icon="trash-outline" color={colors.danger} onPress={() => setDel(s)} /> },
    { key: 'docs', title: 'View Documents', width: 130, align: 'center', render: (s) => <Button title="View" size="sm" variant="secondary" onPress={() => setDocs(s)} /> },
    { key: 'logs', title: 'View activity logs', width: 140, align: 'center', render: (s) => <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/sub-admins/activity', params: { id: s.id } })} /> },
  ];

  return (
    <Page>
      <PageHeader
        title="Sub-Admin Management"
        subtitle={`${subAdmins.length} sub-admins · ${subAdmins.filter((s) => s.active).length} active`}
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('sub-admins', cols, rows)} />
            <Button title="Add Sub-Admin" icon="person-add-outline" onPress={() => router.push('/sub-admins/form')} />
          </>
        }
      />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search sub-admin" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 380 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No sub-admins found" />

      <AppModal visible={!!modules} onClose={() => setModules(null)} title={`Modules · ${modules?.firstName ?? ''} ${modules?.lastName ?? ''}`}>
        {modules && <AccessTable access={modules.access} />}
      </AppModal>

      <AppModal visible={!!docs} onClose={() => setDocs(null)} title={`Documents · ${docs?.firstName ?? ''} ${docs?.lastName ?? ''}`}>
        {docs && (docs.documents.length ? <DocList docs={docs.documents} /> : <Badge label="No documents uploaded" tone="warning" />)}
      </AppModal>

      <ConfirmModal
        visible={!!del}
        title="Delete sub-admin"
        message={`Delete ${del?.firstName} ${del?.lastName} (${del?.id})? They will lose access immediately.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          deleteSubAdmin(del!.id);
          setDel(null);
          setToast('Sub-admin deleted');
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
