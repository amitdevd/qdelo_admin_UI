import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Input, Page, PageHeader, Row, SearchInput, SuccessModal, Tabs, type Column } from '@/components/ui';
import { useFleet } from '@/context/fleet';
import type { Shift } from '@/data/drivers';
import { colors } from '@/theme';

const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;

/** Pages 155–157 — Drivers shift management. */
export default function Shifts() {
  const { shifts, drivers } = useFleet();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Shift | null>(null);
  const [del, setDel] = useState<Shift | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const onShift = (id: string) => drivers.list.filter((d) => d.status === 'approved' && d.shiftId === id).length;
  const rows = shifts.list.filter((s) => !q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase()));

  const cols: Column<Shift>[] = [
    { key: 'name', title: 'Shift Name', width: 160, sortable: true, render: (s) => <Text style={{ fontWeight: '700', color: colors.text }}>{s.name}</Text> },
    { key: 'timing', title: 'Shift timings', width: 200, value: (s) => `${s.from} - ${s.to}` },
    { key: 'maxDrivers', title: 'Max Drivers allowed', width: 150 },
    { key: 'assigned', title: 'Drivers assigned', width: 140, render: (s) => <Text style={{ fontWeight: '700', color: onShift(s.id) >= s.maxDrivers ? colors.danger : colors.text }}>{`${onShift(s.id)} / ${s.maxDrivers}`}</Text> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (s) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${s.name}`} onPress={() => setEdit(s)} />
          <CellAction icon="trash-outline" a11y={`Delete ${s.name}`} color={colors.danger} onPress={() => setDel(s)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader title="Drivers shift management" subtitle={`${shifts.list.length} shifts`} actions={<Button title="Add new" icon="add" onPress={() => setEdit({ id: '', name: '', from: '10:00 AM', to: '10:00 PM', maxDrivers: 10 })} />} />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search shift" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No shifts" />
      {edit && (
        <ShiftModal
          initial={edit}
          assigned={edit.id ? onShift(edit.id) : 0}
          onClose={() => setEdit(null)}
          onSave={(s) => {
            shifts.save({ ...s, id: s.id || `s${Date.now()}` });
            setToast(edit.id ? 'Shift updated' : 'Shift added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete shift"
        message={del && onShift(del.id) ? `${onShift(del.id)} drivers are on ${del.name}. They will need a new shift.` : `Delete ${del?.name}?`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          drivers.list.filter((d) => d.shiftId === del!.id).forEach((d) => drivers.update(d.id, (x) => ({ ...x, shiftId: undefined })));
          shifts.remove(del!.id);
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function TimePick({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [hm, ap = 'AM'] = value.split(' ');
  const mask = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>{label}</Text>
      <Row gap={8}>
        <Input placeholder="HH:MM" keyboardType="number-pad" value={hm} onChangeText={(t) => onChange(`${mask(t)} ${ap}`)} containerStyle={{ width: 110 }} />
        <View style={{ width: 120 }}>
          <Tabs size="sm" tabs={['AM', 'PM'] as const} value={ap as 'AM' | 'PM'} onChange={(x) => onChange(`${hm} ${x}`)} />
        </View>
      </Row>
    </View>
  );
}

/** Pages 156 (Add new) and 157 (Edit). */
function ShiftModal({ initial, assigned, onClose, onSave }: { initial: Shift; assigned: number; onClose: () => void; onSave: (s: Shift) => void }) {
  const [s, setS] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add New'} width={460}>
      <View style={{ gap: 12 }}>
        <Input label="Shift Name" placeholder="Eg. Morning Shift" value={s.name} onChangeText={(name) => setS({ ...s, name })} />
        <TimePick label="From" value={s.from} onChange={(from) => setS({ ...s, from })} />
        <TimePick label="To" value={s.to} onChange={(to) => setS({ ...s, to })} />
        <Input label="Max Driver allowed" placeholder="Eg. 10" keyboardType="number-pad" value={s.maxDrivers ? String(s.maxDrivers) : ''} onChangeText={(x) => setS({ ...s, maxDrivers: Number(x.replace(/\D/g, '')) })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add Timing'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!s.name.trim()) return setErr('Enter the shift name');
            if (!TIME_RE.test(s.from) || !TIME_RE.test(s.to)) return setErr('Enter times as HH:MM, e.g. 10:00');
            if (s.from === s.to) return setErr('From and To cannot be the same');
            if (!(s.maxDrivers > 0)) return setErr('Enter the max drivers allowed');
            if (s.maxDrivers < assigned) return setErr(`${assigned} drivers are already on this shift`);
            onSave({ ...s, name: s.name.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}
