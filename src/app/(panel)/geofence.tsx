import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Input, Note, Page, PageHeader, Row, SearchInput, SuccessModal, Toggle, type Column } from '@/components/ui';
import { GeoMap } from '@/components/GeoMap';
import { useStore, type GeoArea, type Pt } from '@/context/store';
import { colors } from '@/theme';

const AUTO_HELP =
  'Auto allocation delivery: when ON, orders of this zone are assigned to drivers automatically. When OFF, the admin assigns each order of this zone to a driver manually.';

/** Pages 340–344 — Geo-fence area management. */
export default function Geofence() {
  const { areas, saveArea, deleteArea } = useStore();
  const [q, setQ] = useState('');
  const [form, setForm] = useState<GeoArea | null>(null);
  const [viewMap, setViewMap] = useState<GeoArea | null>(null);
  const [viewDesc, setViewDesc] = useState<GeoArea | null>(null);
  const [del, setDel] = useState<GeoArea | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? areas.filter((a) => `${a.mapName} ${a.areaName}`.toLowerCase().includes(t)) : areas;
  }, [areas, q]);

  const cols: Column<GeoArea>[] = [
    { key: 'mapName', title: 'Map Name', width: 170, sortable: true },
    { key: 'areaName', title: 'Area name', width: 200, sortable: true },
    { key: 'desc', title: 'View description', width: 140, align: 'center', render: (a) => <Button title="View" size="sm" variant="secondary" onPress={() => setViewDesc(a)} /> },
    { key: 'map', title: 'View on map', width: 120, align: 'center', render: (a) => <CellAction icon="map-outline" label="Map" onPress={() => setViewMap(a)} /> },
    {
      key: 'auto',
      title: 'Driver Auto allocation',
      width: 170,
      align: 'center',
      value: (a) => (a.autoAllocation ? 'On' : 'Off'),
      render: (a) => (
        <Toggle
          value={a.autoAllocation}
          onChange={(v) => {
            saveArea({ ...a, autoAllocation: v });
            setToast(`Auto allocation turned ${v ? 'on' : 'off'} for ${a.areaName}`);
          }}
        />
      ),
    },
    {
      key: 'actions',
      title: 'Action',
      width: 120,
      render: (a) => (
        <Row gap={4}>
          <CellAction icon="create-outline" onPress={() => setForm(a)} />
          <CellAction icon="trash-outline" color={colors.danger} onPress={() => setDel(a)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Geo-fence area management"
        subtitle={`${areas.length} delivery zones`}
        actions={<Button title="Add new area" icon="add" onPress={() => setForm({ id: '', mapName: '', areaName: '', description: '', autoAllocation: true, points: [] })} />}
      />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search area" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No areas match your search" />

      {form && (
        <AreaForm
          initial={form}
          onClose={() => setForm(null)}
          onSave={(a) => {
            const isNew = !a.id;
            saveArea(isNew ? { ...a, id: `a${Date.now()}` } : a);
            setForm(null);
            setToast(isNew ? 'Area added successfully' : 'Changes saved successfully');
          }}
        />
      )}

      <AppModal visible={!!viewMap} onClose={() => setViewMap(null)} title={viewMap?.areaName} width={760}>
        {viewMap && <GeoMap points={viewMap.points} height={380} label={viewMap.mapName} />}
      </AppModal>

      <AppModal visible={!!viewDesc} onClose={() => setViewDesc(null)} title="Description">
        <Text style={{ fontWeight: '700', color: colors.text, marginBottom: 6 }}>{viewDesc?.areaName}</Text>
        <Text style={{ color: colors.text, lineHeight: 21 }}>{viewDesc?.description || 'No description added.'}</Text>
      </AppModal>

      <ConfirmModal
        visible={!!del}
        title="Delete area"
        message={`Delete ${del?.areaName}? Sub-admins assigned to this area will lose it.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          deleteArea(del!.id);
          setDel(null);
          setToast('Area deleted');
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/** Pages 341 (Add new) and 342 (Edit). */
function AreaForm({ initial, onClose, onSave }: { initial: GeoArea; onClose: () => void; onSave: (a: GeoArea) => void }) {
  const [a, setA] = useState(initial);
  const [search, setSearch] = useState(initial.areaName);
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (patch: Partial<GeoArea>) => setA((x) => ({ ...x, ...patch }));

  const locate = () => {
    if (!search.trim()) return;
    // Demo: drops a default square fence. With Google Places, centre the map on the searched place instead.
    const c = { x: 0.5, y: 0.45 };
    const pts: Pt[] = [
      { x: c.x - 0.15, y: c.y - 0.14 },
      { x: c.x + 0.15, y: c.y - 0.14 },
      { x: c.x + 0.15, y: c.y + 0.14 },
      { x: c.x - 0.15, y: c.y + 0.14 },
    ];
    set({ areaName: search.trim(), points: pts });
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (!a.areaName.trim()) e.area = 'Search and select an area';
    if (a.points.length < 3) e.points = 'Mark at least 3 corners on the map';
    if (!a.mapName.trim()) e.mapName = 'Enter a map name';
    setErr(e);
    if (!Object.keys(e).length) onSave({ ...a, areaName: a.areaName.trim(), mapName: a.mapName.trim() });
  };

  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add new'} width={760}>
      <View style={{ gap: 14 }}>
        <Row gap={10} style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Input label="Search area" icon="search" placeholder="e.g. Sector 63 Noida" value={search} onChangeText={setSearch} onSubmitEditing={locate} />
          </View>
          <Button title="Search" variant="secondary" onPress={locate} />
        </Row>
        <ErrorText>{err.area}</ErrorText>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Locate on map</Text>
        <GeoMap points={a.points} onChange={(points) => set({ points })} height={300} label={a.areaName || undefined} />
        <ErrorText>{err.points}</ErrorText>
        <Input label="Map Name" placeholder="e.g. Noida zone 1" value={a.mapName} onChangeText={(mapName) => set({ mapName })} />
        <ErrorText>{err.mapName}</ErrorText>
        <Input label="Description" placeholder="Landmarks, sectors or notes for this zone" multiline value={a.description} onChangeText={(description) => set({ description })} />
        <Toggle label="Auto allocation delivery" value={a.autoAllocation} onChange={(autoAllocation) => set({ autoAllocation })} />
        <Note>{AUTO_HELP}</Note>
        <Button title={initial.id ? 'Save Changes' : 'Add Area'} onPress={submit} style={{ alignSelf: 'center', minWidth: 200 }} />
      </View>
    </AppModal>
  );
}
