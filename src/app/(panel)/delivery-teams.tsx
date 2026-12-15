import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, DateInput, ErrorText, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { MODULES, driverName, teamReport, type Driver, type Team } from '@/data/drivers';
import { pickFile } from '@/utils/pickFile';
import { colors } from '@/theme';

const FILTERS = ['All', ...MODULES] as const;

/** Pages 150–154 — Delivery team management. */
export default function DeliveryTeams() {
  const { areas } = useStore();
  const { teams, drivers } = useFleet();
  const [mod, setMod] = useState<(typeof FILTERS)[number]>('All');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Team | null>(null);
  const [del, setDel] = useState<Team | null>(null);
  const [members, setMembers] = useState<Team | null>(null);
  const [report, setReport] = useState<Team | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const areaName = (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';
  const inTeam = (id: string) => drivers.list.filter((d) => d.status === 'approved' && d.teamId === id);
  const rows = teams.list.filter((t) => (mod === 'All' || t.module === mod) && (!q.trim() || `${t.name} ${areaName(t.areaId)}`.toLowerCase().includes(q.trim().toLowerCase())));

  const cols: Column<Team>[] = [
    { key: 'img', title: 'Team image', width: 90, render: (t) => <PersonImage name={t.name} uri={t.image} size={36} /> },
    { key: 'name', title: 'Team Name', width: 140, sortable: true, render: (t) => <Text style={{ fontWeight: '700', color: colors.text }}>{t.name}</Text> },
    { key: 'area', title: 'Selected area', width: 170, value: (t) => areaName(t.areaId) },
    { key: 'module', title: 'Module Name', width: 120 },
    {
      key: 'drivers', title: 'Total drivers', width: 130, value: (t) => inTeam(t.id).length,
      render: (t) => (
        <Pressable onPress={() => setMembers(t)}>
          <Text style={{ color: colors.brand, fontWeight: '800', textDecorationLine: 'underline' }}>{`${inTeam(t.id).length} / ${t.maxDrivers}`}</Text>
        </Pressable>
      ),
    },
    { key: 'report', title: 'Performance Report', width: 140, render: (t) => <Button title="View" size="sm" variant="secondary" onPress={() => setReport(t)} /> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (t) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${t.name}`} onPress={() => setEdit(t)} />
          <CellAction icon="trash-outline" a11y={`Delete ${t.name}`} color={colors.danger} onPress={() => setDel(t)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader title="Delivery team management" subtitle={`${teams.list.length} teams`} actions={<Button title="Add new" icon="add" onPress={() => setEdit({ id: '', name: '', areaId: '', module: '', maxDrivers: 10 })} />} />
      <View style={{ maxWidth: 560 }}>
        <Tabs size="sm" tabs={FILTERS} value={mod} onChange={setMod} />
      </View>
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search team or area" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No teams" />

      {edit && (
        <TeamModal
          initial={edit}
          minDrivers={edit.id ? inTeam(edit.id).length : 0}
          taken={teams.list.filter((t) => t.id !== edit.id).map((t) => t.name.toLowerCase())}
          onClose={() => setEdit(null)}
          onSave={(t) => {
            teams.save({ ...t, id: t.id || `t${Date.now()}` });
            setToast(edit.id ? 'Team updated' : 'Team added');
            setEdit(null);
          }}
        />
      )}
      <MembersModal team={members} list={members ? inTeam(members.id) : []} onClose={() => setMembers(null)} />
      <ReportModal team={report} drivers={report ? inTeam(report.id).length : 0} onClose={() => setReport(null)} />
      <ConfirmModal
        visible={!!del}
        title="Delete team"
        message={del && inTeam(del.id).length ? `${del.name} has ${inTeam(del.id).length} drivers. They will be left without a team until you assign a new one.` : `Delete ${del?.name}?`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          inTeam(del!.id).forEach((d) => drivers.update(d.id, (x) => ({ ...x, teamId: undefined })));
          teams.remove(del!.id);
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/** Pages 153 (Edit) and 154 (Add new). */
function TeamModal({ initial, minDrivers, taken, onClose, onSave }: { initial: Team; minDrivers: number; taken: string[]; onClose: () => void; onSave: (t: Team) => void }) {
  const { areas } = useStore();
  const [t, setT] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit team' : 'Add new team'} width={480}>
      <View style={{ gap: 12 }}>
        <Pressable onPress={async () => { const p = await pickFile('image/*'); if (p) setT({ ...t, image: p.uri }); }} style={{ alignItems: 'center', gap: 6, alignSelf: 'center' }}>
          <PersonImage name={t.name || '?'} uri={t.image} size={72} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload team image</Text>
        </Pressable>
        <Input label="Team name" placeholder="Eg. Team A" value={t.name} onChangeText={(name) => setT({ ...t, name })} />
        <Select label="Select area" options={areas.map((a) => a.areaName)} value={areas.find((a) => a.id === t.areaId)?.areaName} onChange={(n) => setT({ ...t, areaId: areas.find((a) => a.areaName === n)!.id })} />
        <Input label="Maximum limit (drivers)" placeholder="Eg. 10" keyboardType="number-pad" value={t.maxDrivers ? String(t.maxDrivers) : ''} onChangeText={(x) => setT({ ...t, maxDrivers: Number(x.replace(/\D/g, '')) })} />
        <Select label="Select Module" options={MODULES} value={t.module || undefined} onChange={(module) => setT({ ...t, module })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!t.name.trim()) return setErr('Enter the team name');
            if (taken.includes(t.name.trim().toLowerCase())) return setErr('A team with this name already exists');
            if (!t.areaId || !t.module) return setErr('Select the area and the module');
            if (!(t.maxDrivers > 0)) return setErr('Enter the maximum number of drivers');
            if (t.maxDrivers < minDrivers) return setErr(`This team already has ${minDrivers} drivers; the limit cannot be lower`);
            onSave({ ...t, name: t.name.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}

/** Page 152 */
function MembersModal({ team, list, onClose }: { team: Team | null; list: Driver[]; onClose: () => void }) {
  const [q, setQ] = useState('');
  const rows = list.filter((d) => !q.trim() || driverName(d).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <AppModal visible={!!team} onClose={onClose} title={`Drivers · ${team?.name ?? ''}`} width={640}>
      <View style={{ gap: 12 }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search driver" />
        <DataTable
          pageSize={6}
          emptyText="No drivers in this team yet. Assign them from Delivery boy management."
          columns={[
            { key: 'joinedOn', title: 'Added on', width: 110 },
            { key: 'img', title: 'Image', width: 64, render: (d: Driver) => <PersonImage name={driverName(d)} uri={d.image} /> },
            { key: 'name', title: 'Driver name', width: 160, value: (d: Driver) => driverName(d) },
            { key: 'vehicle', title: 'Vehicle Type', width: 120 },
          ]}
          data={rows}
        />
      </View>
    </AppModal>
  );
}

/** Page 151 */
function ReportModal({ team, drivers, onClose }: { team: Team | null; drivers: number; onClose: () => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const all = team ? teamReport(team, Math.max(1, drivers)) : [];
  const rows = all.filter((r) => (isNaN(dateNum(from)) || dateNum(r.start) >= dateNum(from)) && (isNaN(dateNum(to)) || dateNum(r.start) <= dateNum(to)));
  const cols: Column<(typeof rows)[number]>[] = [
    { key: 'range', title: 'From-To', width: 200 },
    { key: 'delivered', title: 'Total Orders Delivered', width: 180, sortable: true },
  ];
  return (
    <AppModal visible={!!team} onClose={onClose} title={`Performance report · ${team?.name ?? ''}`} width={560}>
      <View style={{ gap: 12 }}>
        <Row gap={10} style={{ alignItems: 'flex-end' }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
          <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`team-report-${team?.name}`, cols, rows)} />
        </Row>
        <DataTable columns={cols} data={rows} pageSize={6} emptyText="No weeks in this range" />
      </View>
    </AppModal>
  );
}
