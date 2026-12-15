import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppModal, Button, Card, CellAction, ConfirmModal, DataTable, ErrorText, Input, Page, PageHeader, Row, SearchInput, SectionTitle, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { todayStr, useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { driverName, type Bonus, type Driver } from '@/data/drivers';
import { colors } from '@/theme';

const TABS = ['Incentive', 'Bonus'] as const;
const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const digits = (t: string) => t.replace(/\D/g, '');

/** Pages 301–302, 309–311 — Driver bonus / incentive management. */
export default function DriverBonus() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Incentive');
  const [toast, setToast] = useState<string | null>(null);
  return (
    <Page>
      <PageHeader title="Driver Bonus/Incentive Management" />
      <View style={{ maxWidth: 360 }}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      {tab === 'Incentive' ? <Incentives onSaved={setToast} /> : <Bonuses onSaved={setToast} />}
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

type IncRow = { d: Driver; date: string; deliveries: number; earned: number };

function useAreaName() {
  const { areas } = useStore();
  return (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';
}

const driverCols = (areaName: (id: string) => string, countTitle: string): Column<IncRow>[] => [
  { key: 'date', title: 'Date', width: 100 },
  { key: 'img', title: 'Driver image', width: 90, render: (r) => <PersonImage name={driverName(r.d)} uri={r.d.image} /> },
  { key: 'name', title: 'Driver name', width: 150, value: (r) => driverName(r.d) },
  { key: 'gender', title: 'Gender', width: 80, value: (r) => r.d.gender },
  { key: 'area', title: 'Area name', width: 160, value: (r) => areaName(r.d.areaId) },
  { key: 'deliveries', title: countTitle, width: 150, sortable: true },
  { key: 'earned', title: 'Total Incentives Earned', width: 160, sortable: true, render: (r) => <Text style={{ fontWeight: '800', color: colors.success }}>₹{r.earned}</Text> },
];

/** Page 301 */
function Incentives({ onSaved }: { onSaved: (m: string) => void }) {
  const { drivers, settings, setSettings } = useFleet();
  const areaName = useAreaName();
  const [po, setPo] = useState({ deliveries: String(settings.perOrder.deliveries), perDelivery: String(settings.perOrder.perDelivery) });
  const [pk, setPk] = useState({ from: settings.peak.from, to: settings.peak.to, perDelivery: String(settings.peak.perDelivery) });
  const [err, setErr] = useState<{ po?: string | null; pk?: string | null }>({});

  const approved = drivers.list.filter((d) => d.status === 'approved' && d.active);
  const today = todayStr();
  const perOrderRows: IncRow[] = useMemo(
    () =>
      approved
        .map((d, i) => {
          const n = 12 + ((Number(d.id.slice(1)) * 7 + i) % 22);
          return { d, date: today, deliveries: n, earned: n >= settings.perOrder.deliveries ? n * settings.perOrder.perDelivery : 0 };
        })
        .filter((r) => r.earned > 0),
    [approved, settings.perOrder, today],
  );
  const peakRows: IncRow[] = useMemo(
    () => approved.map((d, i) => { const n = 2 + ((Number(d.id.slice(1)) * 3 + i) % 9); return { d, date: today, deliveries: n, earned: n * settings.peak.perDelivery }; }),
    [approved, settings.peak, today],
  );

  const poCols = driverCols(areaName, 'Total Deliveries completed');
  const pkCols = driverCols(areaName, `Deliveries ${settings.peak.from} - ${settings.peak.to}`);

  return (
    <>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Per Order Incentive" subtitle="Paid for every delivery once a driver completes the daily target" right={<Button title="View Reports" icon="download-outline" variant="outline" size="sm" onPress={() => exportCsv('per-order-incentive', poCols, perOrderRows)} />} />
        <Row wrap gap={12} style={{ alignItems: 'flex-end' }}>
          <Input label="Total Deliveries in a Day" placeholder="Eg 20" keyboardType="number-pad" value={po.deliveries} onChangeText={(t) => setPo({ ...po, deliveries: digits(t) })} containerStyle={{ width: 220 }} />
          <Input label="Per delivery incentive (₹)" placeholder="Eg 10" keyboardType="number-pad" value={po.perDelivery} onChangeText={(t) => setPo({ ...po, perDelivery: digits(t) })} containerStyle={{ width: 220 }} />
          <Button
            title="Save Changes"
            onPress={() => {
              if (!(Number(po.deliveries) > 0) || !(Number(po.perDelivery) > 0)) return setErr({ po: 'Enter both values' });
              setErr({});
              setSettings({ perOrder: { deliveries: Number(po.deliveries), perDelivery: Number(po.perDelivery) } });
              onSaved('Per order incentive saved');
            }}
          />
        </Row>
        <ErrorText>{err.po}</ErrorText>
        <DataTable columns={poCols} data={perOrderRows} pageSize={5} emptyText="No driver reached the daily target yet" />
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Peak hour Incentive" subtitle="Extra amount for every delivery inside the peak window" right={<Button title="View Reports" icon="download-outline" variant="outline" size="sm" onPress={() => exportCsv('peak-hour-incentive', pkCols, peakRows)} />} />
        <Row wrap gap={12} style={{ alignItems: 'flex-end' }}>
          <Input label="From" placeholder="06:00 PM" value={pk.from} onChangeText={(from) => setPk({ ...pk, from: from.toUpperCase() })} containerStyle={{ width: 150 }} />
          <Input label="To" placeholder="10:00 PM" value={pk.to} onChangeText={(to) => setPk({ ...pk, to: to.toUpperCase() })} containerStyle={{ width: 150 }} />
          <Input label="Per delivery incentive (₹)" placeholder="Eg 10" keyboardType="number-pad" value={pk.perDelivery} onChangeText={(t) => setPk({ ...pk, perDelivery: digits(t) })} containerStyle={{ width: 220 }} />
          <Button
            title="Save Changes"
            onPress={() => {
              if (!TIME_RE.test(pk.from) || !TIME_RE.test(pk.to)) return setErr({ pk: 'Enter times as HH:MM AM/PM, e.g. 06:00 PM' });
              if (!(Number(pk.perDelivery) > 0)) return setErr({ pk: 'Enter the per delivery incentive' });
              setErr({});
              setSettings({ peak: { from: pk.from, to: pk.to, perDelivery: Number(pk.perDelivery) } });
              onSaved('Peak hour incentive saved');
            }}
          />
        </Row>
        <ErrorText>{err.pk}</ErrorText>
        <DataTable columns={pkCols} data={peakRows} pageSize={5} emptyText="No peak hour deliveries yet" />
      </Card>
    </>
  );
}

/** Pages 302, 309–311 */
function Bonuses({ onSaved }: { onSaved: (m: string) => void }) {
  const { bonuses, drivers, settings, setSettings } = useFleet();
  const areaName = useAreaName();
  const [ref, setRef] = useState({ amount: String(settings.referral.amount), deliveries: String(settings.referral.deliveries) });
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Bonus | null>(null);
  const [del, setDel] = useState<Bonus | null>(null);
  const [who, setWho] = useState<Bonus | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const achievers = (b: Bonus) => drivers.list.filter((d) => d.status === 'approved' && d.stats.delivered >= b.rides * 4);
  const rows = bonuses.list.filter((b) => !q.trim() || b.name.toLowerCase().includes(q.trim().toLowerCase()));

  const cols: Column<Bonus>[] = [
    { key: 'addedOn', title: 'Added on', width: 100 },
    { key: 'name', title: 'Bonus Name', width: 150, sortable: true, render: (b) => <Text style={{ fontWeight: '700', color: colors.text }}>{b.name}</Text> },
    { key: 'duration', title: 'Total duration', width: 120, value: (b) => `${b.durationN} ${b.durationUnit}` },
    { key: 'rides', title: 'Total Rides', width: 100, sortable: true },
    { key: 'amount', title: 'Bonus amount', width: 110, render: (b) => `₹${b.amount}` },
    { key: 'achieved', title: 'Total driver achieved', width: 140, value: (b) => achievers(b).length, render: (b) => <Pressable onPress={() => setWho(b)}><Text style={{ color: colors.brand, fontWeight: '800', textDecorationLine: 'underline' }}>{achievers(b).length}</Text></Pressable> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (b) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${b.name}`} onPress={() => setEdit(b)} />
          <CellAction icon="trash-outline" a11y={`Delete ${b.name}`} color={colors.danger} onPress={() => setDel(b)} />
        </Row>
      ),
    },
  ];

  return (
    <>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Referral Bonus" subtitle="Paid to a driver when the driver they referred completes the delivery target" />
        <Row wrap gap={12} style={{ alignItems: 'flex-end' }}>
          <Input label="Referral bonus (₹)" placeholder="Eg 200" keyboardType="number-pad" value={ref.amount} onChangeText={(t) => setRef({ ...ref, amount: digits(t) })} containerStyle={{ width: 200 }} />
          <Input label="After completing total deliveries" placeholder="Eg 200" keyboardType="number-pad" value={ref.deliveries} onChangeText={(t) => setRef({ ...ref, deliveries: digits(t) })} containerStyle={{ width: 260 }} />
          <Button
            title="Save Changes"
            onPress={() => {
              if (!(Number(ref.amount) > 0) || !(Number(ref.deliveries) > 0)) return setErr('Enter the referral amount and deliveries');
              setErr(null);
              setSettings({ referral: { amount: Number(ref.amount), deliveries: Number(ref.deliveries) } });
              onSaved('Referral bonus saved');
            }}
          />
        </Row>
        <ErrorText>{err}</ErrorText>
      </Card>

      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder="Search bonus" />
        <View style={{ marginLeft: 'auto' }}>
          <Button title="Add new" icon="add" onPress={() => setEdit({ id: '', addedOn: '', name: '', durationN: 1, durationUnit: 'Weeks', rides: 0, amount: 0 })} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No bonuses" />

      {edit && (
        <BonusModal
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={(b) => {
            bonuses.save({ ...b, id: b.id || `bn${Date.now()}`, addedOn: b.addedOn || new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2') });
            onSaved(edit.id ? 'Bonus updated' : 'Bonus added');
            setEdit(null);
          }}
        />
      )}
      <AppModal visible={!!who} onClose={() => setWho(null)} title={`Drivers list · ${who?.name ?? ''} bonus`} width={820}>
        {who && (
          <DataTable
            pageSize={6}
            emptyText="No driver has achieved this bonus yet"
            columns={[
              { key: 'img', title: 'Driver image', width: 90, render: (d: Driver) => <PersonImage name={driverName(d)} uri={d.image} /> },
              { key: 'name', title: 'Driver name', width: 150, value: (d: Driver) => driverName(d) },
              { key: 'gender', title: 'Gender', width: 80 },
              { key: 'area', title: 'Area name', width: 160, value: (d: Driver) => areaName(d.areaId) },
              { key: 'rides', title: 'Total rides completed', width: 150, value: (d: Driver) => d.stats.delivered },
              { key: 'on', title: 'Completed on', width: 120, value: (d: Driver) => d.joinedOn.replace(/\/20(\d\d)$/, '/$1') },
            ]}
            data={achievers(who)}
          />
        )}
      </AppModal>
      <ConfirmModal
        visible={!!del}
        title="Delete bonus"
        message={`Delete the ${del?.name} bonus? Drivers who already earned it keep their payout.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          bonuses.remove(del!.id);
          onSaved(`${del!.name} bonus deleted`);
          setDel(null);
        }}
      />
    </>
  );
}

/** Pages 309 (Add new) and 310 (Edit). */
function BonusModal({ initial, onClose, onSave }: { initial: Bonus; onClose: () => void; onSave: (b: Bonus) => void }) {
  const [b, setB] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add new'} width={460}>
      <View style={{ gap: 12 }}>
        <Input label="Bonus Name" placeholder="Eg. Weekly bonus" value={b.name} onChangeText={(name) => setB({ ...b, name })} />
        <Input label="Total Rides" placeholder="Eg. 50" keyboardType="number-pad" value={b.rides ? String(b.rides) : ''} onChangeText={(t) => setB({ ...b, rides: Number(digits(t)) })} />
        <Row gap={10}>
          <Input label="Total Duration" placeholder="Eg. 2" keyboardType="number-pad" value={b.durationN ? String(b.durationN) : ''} onChangeText={(t) => setB({ ...b, durationN: Number(digits(t)) })} containerStyle={{ flex: 1 }} />
          <View style={{ flex: 1 }}>
            <Select label="Unit" options={['Days', 'Weeks', 'Months']} value={b.durationUnit} onChange={(u) => setB({ ...b, durationUnit: u as Bonus['durationUnit'] })} />
          </View>
        </Row>
        <Input label="Total Bonus (₹)" placeholder="Eg. 500" keyboardType="number-pad" value={b.amount ? String(b.amount) : ''} onChangeText={(t) => setB({ ...b, amount: Number(digits(t)) })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add Bonus'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!b.name.trim()) return setErr('Enter the bonus name');
            if (!(b.rides > 0) || !(b.durationN > 0) || !(b.amount > 0)) return setErr('Enter rides, duration and bonus amount');
            onSave({ ...b, name: b.name.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}
