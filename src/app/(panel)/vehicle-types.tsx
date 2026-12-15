import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, CellAction, Checkbox, ConfirmModal, DataTable, ErrorText, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, type Column } from '@/components/ui';
import { useCatalog } from '@/context/catalog';
import { BOX_TYPES, type GoodType, type Restricted, type VehicleType } from '@/data/catalog';
import { colors } from '@/theme';

const TABS = ['Vehicle Type', 'Good Type', 'Restricted Items'] as const;
const SERVICES = ['Food, Grocery & Pharmacy', 'Parcel'] as const;

type Del = { kind: 'vehicle' | 'good' | 'restricted'; id: string; name: string } | null;

/** Pages 142–149 — Delivery vehicle & parcel (good) type management. */
export default function VehicleTypes() {
  const { vehicles, goods, restricted, fares } = useCatalog();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Vehicle Type');
  const [q, setQ] = useState('');
  const [veh, setVeh] = useState<VehicleType | null>(null);
  const [good, setGood] = useState<GoodType | null>(null);
  const [rest, setRest] = useState<Restricted | null>(null);
  const [del, setDel] = useState<Del>(null);
  const [toast, setToast] = useState<string | null>(null);

  const match = (s: string) => !q.trim() || s.toLowerCase().includes(q.trim().toLowerCase());
  const vName = (id: string) => vehicles.list.find((v) => v.id === id)?.name ?? '—';
  const actions = (kind: NonNullable<Del>['kind'], id: string, name: string, onEdit: () => void) => (
    <Row gap={4}>
      <CellAction icon="create-outline" a11y={`Edit ${name}`} onPress={onEdit} />
      <CellAction icon="trash-outline" a11y={`Delete ${name}`} color={colors.danger} onPress={() => setDel({ kind, id, name })} />
    </Row>
  );

  const vCols: Column<VehicleType>[] = [
    { key: 'name', title: 'Vehicle Type', width: 160, sortable: true, render: (v) => <Text style={{ fontWeight: '700', color: colors.text }}>{v.name}</Text> },
    { key: 'service', title: 'Selected Service', width: 200, render: (v) => <Badge label={v.service} tone={v.service === 'Parcel' ? 'info' : 'brand'} /> },
    { key: 'weight', title: 'Item weight', width: 130, value: (v) => v.weight ?? '—' },
    { key: 'box', title: 'Box Size', width: 100, value: (v) => v.box ?? '—' },
    { key: 'actions', title: 'Action', width: 100, render: (v) => actions('vehicle', v.id, v.name, () => setVeh(v)) },
  ];
  const gCols: Column<GoodType>[] = [
    { key: 'name', title: 'Good Type', width: 140, sortable: true, render: (g) => <Text style={{ fontWeight: '700', color: colors.text }}>{g.name}</Text> },
    { key: 'box', title: 'Box Type', width: 100 },
    { key: 'size', title: 'Size', width: 80 },
    { key: 'weight', title: 'Weight', width: 110 },
    { key: 'handling', title: 'Handling Requirements', width: 160 },
    { key: 'vehicles', title: 'Associated Vehicle', width: 200, value: (g) => g.vehicleIds.map(vName).join(', '), render: (g) => <Text style={{ fontSize: 12, color: colors.text }}>{g.vehicleIds.map(vName).join('\n')}</Text> },
    { key: 'actions', title: 'Action', width: 100, render: (g) => actions('good', g.id, g.name, () => setGood(g)) },
  ];
  const rCols: Column<Restricted>[] = [
    { key: 'name', title: 'Restricted Items', width: 300, sortable: true, render: (r) => <Text style={{ fontWeight: '700', color: colors.text }}>{r.name}</Text> },
    { key: 'actions', title: 'Action', width: 100, render: (r) => actions('restricted', r.id, r.name, () => setRest(r)) },
  ];

  const used = (d: NonNullable<Del>) =>
    d.kind === 'vehicle' ? fares.list.filter((f) => f.vehicleId === d.id).length + goods.list.filter((g) => g.vehicleIds.includes(d.id)).length : d.kind === 'good' ? fares.list.filter((f) => f.goodId === d.id).length : 0;

  return (
    <Page>
      <PageHeader title="Vehicle & good type Management" />
      <View style={{ maxWidth: 560 }}>
        <Tabs tabs={TABS} value={tab} onChange={(t) => { setTab(t); setQ(''); }} />
      </View>
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder={`Search ${tab.toLowerCase()}`} />
        <View style={{ marginLeft: 'auto' }}>
          <Button
            title="Add new"
            icon="add"
            onPress={() =>
              tab === 'Vehicle Type'
                ? setVeh({ id: '', name: '', service: 'Food, Grocery & Pharmacy' })
                : tab === 'Good Type'
                  ? setGood({ id: '', name: '', box: '', size: '', weight: '', handling: '', vehicleIds: [] })
                  : setRest({ id: '', name: '' })
            }
          />
        </View>
      </Row>
      {tab === 'Vehicle Type' && <DataTable columns={vCols} data={vehicles.list.filter((v) => match(v.name))} emptyText="No vehicle types" />}
      {tab === 'Good Type' && <DataTable columns={gCols} data={goods.list.filter((g) => match(g.name))} emptyText="No good types" />}
      {tab === 'Restricted Items' && (
        <>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>Customers cannot book parcel deliveries for these items.</Text>
          <DataTable columns={rCols} data={restricted.list.filter((r) => match(r.name))} emptyText="No restricted items" />
        </>
      )}

      {veh && <VehicleModal initial={veh} taken={vehicles.list.filter((v) => v.id !== veh.id).map((v) => v.name.toLowerCase())} onClose={() => setVeh(null)} onSave={(v) => { vehicles.save({ ...v, id: v.id || `v${Date.now()}` }); setToast(veh.id ? 'Vehicle type updated' : 'Vehicle type added'); setVeh(null); }} />}
      {good && <GoodModal initial={good} vehicles={vehicles.list} taken={goods.list.filter((g) => g.id !== good.id).map((g) => g.name.toLowerCase())} onClose={() => setGood(null)} onSave={(g) => { goods.save({ ...g, id: g.id || `g${Date.now()}` }); setToast(good.id ? 'Good type updated' : 'Good type added'); setGood(null); }} />}
      {rest && <RestrictedModal initial={rest} taken={restricted.list.filter((r) => r.id !== rest.id).map((r) => r.name.toLowerCase())} onClose={() => setRest(null)} onSave={(r) => { restricted.save({ ...r, id: r.id || `r${Date.now()}` }); setToast(rest.id ? 'Restricted item updated' : 'Restricted item added'); setRest(null); }} />}

      <ConfirmModal
        visible={!!del}
        title="Delete"
        message={del ? (used(del) ? `${del.name} is used in ${used(del)} fare rules / good types. Deleting it removes it from them.` : `Delete ${del.name}?`) : ''}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          const d = del!;
          if (d.kind === 'vehicle') {
            goods.list.filter((g) => g.vehicleIds.includes(d.id)).forEach((g) => goods.update(g.id, (x) => ({ ...x, vehicleIds: x.vehicleIds.filter((z) => z !== d.id) })));
            fares.list.filter((f) => f.vehicleId === d.id).forEach((f) => fares.remove(f.id));
            vehicles.remove(d.id);
          } else if (d.kind === 'good') {
            fares.list.filter((f) => f.goodId === d.id).forEach((f) => fares.remove(f.id));
            goods.remove(d.id);
          } else restricted.remove(d.id);
          setToast(`${d.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/** Pages 148 (Add new) and 149 (Edit). Weight and box size apply to parcel vehicles. */
function VehicleModal({ initial, taken, onClose, onSave }: { initial: VehicleType; taken: string[]; onClose: () => void; onSave: (v: VehicleType) => void }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const parcel = v.service === 'Parcel';
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add New'} width={460}>
      <View style={{ gap: 12 }}>
        <Input label="Vehicle type" placeholder="Eg. Bike" value={v.name} onChangeText={(name) => setV({ ...v, name })} />
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Select Service</Text>
        <Tabs size="sm" tabs={SERVICES} value={v.service} onChange={(service) => setV({ ...v, service })} />
        {parcel && (
          <>
            <Input label="Item Weight" placeholder="Eg. Upto 10kgs" value={v.weight ?? ''} onChangeText={(weight) => setV({ ...v, weight })} />
            <Input label="Box Size" placeholder="Eg. 5x10" value={v.box ?? ''} onChangeText={(box) => setV({ ...v, box })} />
          </>
        )}
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            const n = v.name.trim();
            if (!n) return setErr('Enter the vehicle type');
            if (taken.includes(n.toLowerCase())) return setErr(`${n} already exists`);
            if (parcel && (!v.weight?.trim() || !v.box?.trim())) return setErr('Enter item weight and box size for parcel vehicles');
            onSave({ ...v, name: n, weight: parcel ? v.weight?.trim() : undefined, box: parcel ? v.box?.trim() : undefined });
          }}
        />
      </View>
    </AppModal>
  );
}

/** Pages 146 (Add new) and 147 (Edit). */
function GoodModal({ initial, vehicles, taken, onClose, onSave }: { initial: GoodType; vehicles: VehicleType[]; taken: string[]; onClose: () => void; onSave: (g: GoodType) => void }) {
  const [g, setG] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add New'} width={480}>
      <View style={{ gap: 12 }}>
        <Input label="Good type" placeholder="Eg. Document" value={g.name} onChangeText={(name) => setG({ ...g, name })} />
        <Select label="Select Box Type" options={BOX_TYPES} value={g.box || undefined} onChange={(box) => setG({ ...g, box })} />
        <Row gap={10}>
          <Input label="Size" placeholder="Eg. 2x3" value={g.size} onChangeText={(size) => setG({ ...g, size })} containerStyle={{ flex: 1 }} />
          <Input label="Weight" placeholder="Eg. upto 1 Kg" value={g.weight} onChangeText={(weight) => setG({ ...g, weight })} containerStyle={{ flex: 1 }} />
        </Row>
        <Input label="Handling Requirements" placeholder="Eg. Fragile" value={g.handling} onChangeText={(handling) => setG({ ...g, handling })} />
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Associated vehicle Types</Text>
        <Row wrap gap={14}>
          {vehicles.map((v) => (
            <Checkbox key={v.id} label={v.name} checked={g.vehicleIds.includes(v.id)} onChange={(on) => setG({ ...g, vehicleIds: on ? [...g.vehicleIds, v.id] : g.vehicleIds.filter((z) => z !== v.id) })} />
          ))}
        </Row>
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            const n = g.name.trim();
            if (!n) return setErr('Enter the good type');
            if (taken.includes(n.toLowerCase())) return setErr(`${n} already exists`);
            if (!g.box || !g.size.trim() || !g.weight.trim()) return setErr('Select box type and enter size and weight');
            if (!g.vehicleIds.length) return setErr('Select at least one vehicle');
            onSave({ ...g, name: n });
          }}
        />
      </View>
    </AppModal>
  );
}

/** Page 145 */
function RestrictedModal({ initial, taken, onClose, onSave }: { initial: Restricted; taken: string[]; onClose: () => void; onSave: (r: Restricted) => void }) {
  const [name, setName] = useState(initial.name);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add New'} width={420}>
      <View style={{ gap: 12 }}>
        <Input label="Restricted Item Name" placeholder="Eg. Pets" value={name} onChangeText={setName} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            const n = name.trim();
            if (!n) return setErr('Enter the item name');
            if (taken.includes(n.toLowerCase())) return setErr(`${n} already exists`);
            onSave({ ...initial, name: n });
          }}
        />
      </View>
    </AppModal>
  );
}
