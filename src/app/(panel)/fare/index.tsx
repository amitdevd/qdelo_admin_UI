import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, KeyValue, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, type Column } from '@/components/ui';
import { useStore } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import type { Fare } from '@/data/catalog';
import { colors } from '@/theme';

const TABS = ['Restaurant/ Grocery/ Pharmacy', 'Parcel Deliveries'] as const;
const rs = (n?: number) => (n ? `₹${n}` : '—');

/** Pages 164–167 — Fare management. */
export default function FareList() {
  const router = useRouter();
  const { areas } = useStore();
  const { fares, vehicles, goods } = useCatalog();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Restaurant/ Grocery/ Pharmacy');
  const [q, setQ] = useState('');
  const [veh, setVeh] = useState('All vehicles');
  const [area, setArea] = useState('All areas');
  const [good, setGood] = useState('All good types');
  const [view, setView] = useState<Fare | null>(null);
  const [del, setDel] = useState<Fare | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const parcel = tab === 'Parcel Deliveries';
  const areaName = (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';
  const vName = (id?: string) => vehicles.list.find((v) => v.id === id)?.name ?? '—';
  const gName = (id?: string) => goods.list.find((g) => g.id === id)?.name ?? '—';

  const rows = fares.list.filter((f) => {
    if (f.kind !== (parcel ? 'parcel' : 'store')) return false;
    if (q.trim() && !areaName(f.areaId).toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (area !== 'All areas' && areaName(f.areaId) !== area) return false;
    if (parcel && veh !== 'All vehicles' && vName(f.vehicleId) !== veh) return false;
    if (parcel && good !== 'All good types' && gName(f.goodId) !== good) return false;
    return true;
  });

  const cols: Column<Fare>[] = [
    ...(parcel ? [{ key: 'veh', title: 'Vehicle type', width: 120, value: (f: Fare) => vName(f.vehicleId) }] : []),
    { key: 'area', title: 'Area', width: 170, value: (f) => areaName(f.areaId), render: (f) => <Text style={{ fontWeight: '700', color: colors.text }}>{areaName(f.areaId)}</Text> },
    ...(parcel ? [{ key: 'good', title: 'Good type', width: 120, value: (f: Fare) => gName(f.goodId) }] : []),
    { key: 'baseFare', title: 'Base fare', width: 100, render: (f) => `₹${f.baseFare}` },
    { key: 'perKm', title: 'Per km charge', width: 110, render: (f) => `₹${f.perKm}` },
    { key: 'rainPerKm', title: 'Rain Charge', width: 100, render: (f) => rs(f.rainPerKm) },
    { key: 'driverPct', title: 'Driver %', width: 90, render: (f) => `${f.driverPct}%` },
    { key: 'other', title: 'View other charges', width: 130, render: (f) => <Button title="View" size="sm" variant="secondary" onPress={() => setView(f)} /> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (f) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit fare for ${areaName(f.areaId)}`} onPress={() => router.push({ pathname: '/fare/form', params: { kind: f.kind, id: f.id } })} />
          <CellAction icon="trash-outline" a11y={`Delete fare for ${areaName(f.areaId)}`} color={colors.danger} onPress={() => setDel(f)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader title="Fare Management" actions={<Button title="Add new" icon="add" onPress={() => router.push({ pathname: '/fare/form', params: { kind: parcel ? 'parcel' : 'store' } })} />} />
      <View style={{ maxWidth: 520 }}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder="Search area" />
        {parcel && <Select compact options={['All vehicles', ...vehicles.list.filter((v) => v.service === 'Parcel' || goods.list.some((g) => g.vehicleIds.includes(v.id))).map((v) => v.name)]} value={veh} onChange={setVeh} />}
        <Select compact options={['All areas', ...areas.map((a) => a.areaName)]} value={area} onChange={setArea} />
        {parcel && <Select compact options={['All good types', ...goods.list.map((g) => g.name)]} value={good} onChange={setGood} />}
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No fare rules for these filters" />

      <AppModal visible={!!view} onClose={() => setView(null)} title={`Other charges · ${view ? areaName(view.areaId) : ''}`} width={520}>
        {view && (
          <KeyValue
            rows={[
              ['Base duration', `${view.baseDuration} km included in base fare`],
              ['Night per km charge', view.night.perKm ? `₹${view.night.perKm} · ${view.night.from} – ${view.night.to}` : 'Not charged'],
              ['Cancellation charge', view.cancelPerMin ? `₹${view.cancelPerMin}/min after ${view.cancelAfter} mins` : 'Not charged'],
              ...(view.kind === 'parcel' ? ([['Waiting charge', view.waitingPerMin ? `₹${view.waitingPerMin}/min after ${view.waitingAfter} mins` : 'Not charged']] as [string, string][]) : []),
              ['Peak hour per km charge', view.peak.perKm ? `₹${view.peak.perKm} · ${view.peak.from} – ${view.peak.to}` : 'Not charged'],
              ...(view.kind === 'parcel' ? ((view.weights ?? []).map((w) => [`Weight upto ${w.upto} Kgs`, `₹${w.perKm} per km`]) as [string, string][]) : []),
              ...(view.kind === 'parcel' ? ([['Urgent Delivery per km', rs(view.urgentPerKm)]] as [string, string][]) : []),
            ]}
          />
        )}
      </AppModal>
      <ConfirmModal
        visible={!!del}
        title="Delete fare rule"
        message={`Delete this fare for ${del ? areaName(del.areaId) : ''}? Orders in this area will have no fare until you add one.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          fares.remove(del!.id);
          setToast('Fare rule deleted');
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
