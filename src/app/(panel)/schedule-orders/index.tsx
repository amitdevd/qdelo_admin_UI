import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, CellAction, DataTable, DateInput, Note, Page, PageHeader, Row, SearchInput, Select, StatusPill, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { dateNum } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { useOrders } from '@/context/orders';
import { useSupport } from '@/context/support';
import { PAY_METHODS, STORE_FLOW, driverName, itemsLabel, nowStampFull, payable, scheduleLabel, type Bill, type Line, type ScheduleOrder, type Stage, type StoreStatus } from '@/data/orders';
import { AmountCell, EditCell, TwoLine, rs } from '@/features/orders/bits';
import { AcceptModal, AmountModal, DriverModal, ItemsModal, PickReasonModal, PrescriptionModal, StatusModal, TrackModal } from '@/features/orders/modals';
import { ScheduleModal } from '@/features/orders/ScheduleModal';
import { colors } from '@/theme';

const SVC = ['Grocery Orders', 'Pharmacy Orders'] as const;
const STAGES = ['New', 'Ongoing', 'Completed'] as const;
const PROGRESS: Record<string, number> = { Accepted: 0.08, Preparing: 0.12, Handover: 0.3, 'Out for Delivery': 0.7, Delivered: 1 };

/** Pages 266–282 — repeating (scheduled) grocery & pharmacy orders. */
export default function ScheduleOrders() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const router = useRouter();
  const { schedules } = useOrders();
  const { drivers } = useFleet();
  const { reasonsFor } = useSupport();
  const [svc, setSvc] = useState<(typeof SVC)[number]>(params.tab === 'pharmacy' ? 'Pharmacy Orders' : 'Grocery Orders');
  const [stageTab, setStageTab] = useState<(typeof STAGES)[number]>('Ongoing');
  const service = svc === 'Grocery Orders' ? 'grocery' : 'pharmacy';
  const stage = stageTab.toLowerCase() as Stage;
  const label = service === 'grocery' ? 'Store' : 'Pharmacy';

  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [by, setBy] = useState('Placed by: All');
  const [st, setSt] = useState('Status: All');
  const [pm, setPm] = useState('Payment: All');
  const [cr, setCr] = useState('Reason: All');
  useEffect(() => setSt('Status: All'), [stageTab]);

  const [items, setItems] = useState<Line[] | null>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [rx, setRx] = useState<ScheduleOrder | null>(null);
  const [accept, setAccept] = useState<string | null>(null);
  const [reject, setReject] = useState<string | null>(null);
  const [stop, setStop] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [driver, setDriver] = useState<string | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const [sched, setSched] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const byId = (id: string | null) => (id ? schedules.list.find((s) => s.id === id) : undefined);

  const rows = useMemo(
    () =>
      schedules.list.filter((o) => {
        if (o.service !== service || o.stage !== stage) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${o.id} ${o.txn} ${o.store} ${o.customer} ${o.driverName ?? ''}`.toLowerCase().includes(t)) return false;
        if (stage !== 'completed' && by !== 'Placed by: All' && o.placedBy !== by) return false;
        if (stage === 'ongoing' && st !== 'Status: All' && o.status !== st) return false;
        if (stage === 'completed' && cr !== 'Reason: All' && o.cancelReason !== cr) return false;
        if (pm !== 'Payment: All' && o.method !== pm) return false;
        const d = dateNum(stage === 'completed' ? o.cancelledOn ?? o.placedOn : o.placedOn);
        if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
        if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
        return true;
      }),
    [schedules.list, service, stage, q, by, st, pm, cr, from, to],
  );

  const head: Column<ScheduleOrder>[] = [
    { key: 'txn', title: 'Transaction Id', width: 110 },
    { key: 'id', title: 'Order Id', width: 90 },
    { key: 'placedOn', title: 'Placed on', width: 150, sortable: true, value: (o) => dateNum(o.placedOn), render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.placedOn}</Text> },
    { key: 'placedBy', title: 'Placed by', width: 80 },
  ];
  const parties: Column<ScheduleOrder>[] = [
    { key: 'storeCol', title: `${label} name & address`, width: 190, value: (o) => o.store, render: (o) => <TwoLine top={o.store} bottom={o.storeAddress} /> },
    { key: 'userCol', title: 'User name & address', width: 190, value: (o) => o.customer, render: (o) => <TwoLine top={o.customer} bottom={o.customerAddress} /> },
  ];
  const schedCol = (edit: boolean): Column<ScheduleOrder> => ({
    key: 'sched', title: 'Schedule Type · Time', width: 170, value: (o) => `${scheduleLabel(o)} ${o.time}`,
    render: (o) => <EditCell a11y={`Change schedule of ${o.id}`} onEdit={edit ? () => setSched(o.id) : undefined}><TwoLine top={scheduleLabel(o)} bottom={o.time} /></EditCell>,
  });
  const money: Column<ScheduleOrder>[] = [
    { key: 'itemsCol', title: 'View Items', width: 100, value: (o) => itemsLabel(o.lines), render: (o) => <Row gap={4}><Text style={{ color: colors.textMuted, fontSize: 12 }}>{itemsLabel(o.lines)}</Text><CellAction icon="eye-outline" a11y={`View items of ${o.id}`} onPress={() => setItems(o.lines)} /></Row> },
    ...(service === 'pharmacy'
      ? [{ key: 'rx', title: 'Prescription', width: 100, value: (o: ScheduleOrder) => (o.prescription ? 'Yes' : 'Not needed'), render: (o: ScheduleOrder) => (o.prescription ? <Button title="View" size="sm" variant="secondary" onPress={() => setRx(o)} /> : <Text style={{ color: colors.textSubtle, fontSize: 12 }}>Not needed</Text>) } as Column<ScheduleOrder>]
      : []),
    { key: 'total', title: 'Total amount', width: 110, value: (o) => payable(o.bill), render: (o) => <AmountCell value={payable(o.bill)} a11y={`Amount details of ${o.id}`} onView={() => setBill(o.bill)} /> },
    { key: 'commission', title: 'Total commissions', width: 100, value: (o) => o.commission, render: (o) => <Text style={{ color: colors.text }}>{rs(o.commission)}</Text> },
    { key: 'method', title: 'Payment Method', width: 100 },
  ];
  const pastBtn: Column<ScheduleOrder> = { key: 'pastCol', title: 'Past orders', width: 110, value: (o) => o.past.length, render: (o) => <Button title={`View (${o.past.length})`} size="sm" variant="secondary" onPress={() => router.push(`/schedule-orders/past?id=${encodeURIComponent(o.id)}` as any)} /> };

  const cols: Column<ScheduleOrder>[] =
    stage === 'new'
      ? [...head, ...parties, schedCol(false), ...money, {
          key: 'actions', title: 'Action', width: 100,
          render: (o) => (
            <Row gap={4}>
              <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${o.id}`} onPress={() => setReject(o.id)} />
              <CellAction icon="checkmark-circle" color={colors.success} a11y={`Accept ${o.id}`} onPress={() => setAccept(o.id)} />
            </Row>
          ),
        }]
      : stage === 'ongoing'
        ? [...head, ...parties, schedCol(true), ...money,
            { key: 'status', title: 'Current Status', width: 150, render: (o) => <EditCell a11y={`Change status of ${o.id}`} onEdit={() => setStatus(o.id)}><StatusPill status={o.status} /></EditCell> },
            { key: 'driverName', title: 'Assigned Driver', width: 150, value: (o) => o.driverName ?? 'Not assigned', render: (o) => <EditCell a11y={`${o.driverName ? 'Change' : 'Assign'} driver of ${o.id}`} onEdit={() => setDriver(o.id)}>{o.driverName ? <Text style={{ color: colors.text }} numberOfLines={1}>{o.driverName}</Text> : <Badge label="Not assigned" tone="danger" />}</EditCell> },
            pastBtn,
            { key: 'actions', title: 'Action', width: 90, render: (o) => <Button title="Track" size="sm" onPress={() => setTrack(o.id)} /> },
            { key: 'stop', title: 'Cancel Order', width: 110, render: (o) => <Button title="Stop Order" size="sm" variant="danger" onPress={() => setStop(o.id)} /> },
          ]
        : [
            { key: 'cancelledOn', title: 'Cancelled on', width: 150, sortable: true, value: (o) => dateNum(o.cancelledOn ?? ''), render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.cancelledOn}</Text> },
            ...parties,
            schedCol(false),
            { key: 'spent', title: 'Total Spent amount', width: 120, value: (o) => o.past.filter((p) => p.status === 'Delivered').reduce((t, p) => t + payable(p.bill), 0), render: (o) => <Text style={{ color: colors.text, fontWeight: '700' }}>{rs(o.past.filter((p) => p.status === 'Delivered').reduce((t, p) => t + payable(p.bill), 0))}</Text> },
            { key: 'commission', title: 'Total commissions', width: 110, value: (o) => o.past.filter((p) => p.status === 'Delivered').reduce((t, p) => t + p.commission, 0), render: (o) => <Text style={{ color: colors.text }}>{rs(o.past.filter((p) => p.status === 'Delivered').reduce((t, p) => t + p.commission, 0))}</Text> },
            { key: 'method', title: 'Payment Method', width: 100 },
            { key: 'cancelReason', title: 'Cancellation Reason', width: 170 },
            pastBtn,
          ];

  const flowNext = (id: string, next: string) =>
    schedules.update(id, (o) => {
      if (next !== 'Delivered') return { ...o, status: next as StoreStatus, timeline: [...o.timeline, { status: next, at: nowStampFull() }] };
      // A delivered run is logged in past orders; the schedule waits for its next run.
      const run = { id: `#${88900 + o.past.length}${o.id.slice(-2)}`, txn: `#T${33900 + o.past.length}`, at: nowStampFull(), lines: o.lines, bill: o.bill, commission: o.commission, driverName: o.driverName ?? '—', status: 'Delivered' as const };
      return { ...o, status: 'Accepted', driverName: undefined, past: [run, ...o.past], timeline: [{ status: 'Pending', at: o.placedOn }, { status: 'Accepted', at: nowStampFull() }] };
    });

  const cur = byId(status);
  const trk = byId(track);
  const drv = byId(driver);
  const sc = byId(sched);
  const fleet = drivers.list.filter((d) => d.status === 'approved' && d.active && d.service !== 'Parcel').map((d) => ({ id: d.id, name: driverName(d), note: `${d.online ? 'Online' : 'Offline'} · ${d.vehicle}` }));

  return (
    <Page>
      <PageHeader
        title="Schedule Orders Management"
        subtitle="Repeating orders customers set up once (daily, weekly, monthly)"
        actions={<>
          <Button title="Create new Order" icon="add" onPress={() => router.push(`/orders/create?service=${service}&schedule=1` as any)} />
          <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`schedule-${service}-${stage}`, cols, rows)} />
        </>}
      />
      <View style={{ maxWidth: 460 }}><Tabs tabs={SVC} value={svc} onChange={setSvc} /></View>
      <View style={{ maxWidth: 440 }}><Tabs size="sm" tabs={STAGES} value={stageTab} onChange={setStageTab} /></View>
      {stage === 'ongoing' && <Note>If a customer wants to stop a schedule, they can do it from the app or ask the admin. "Stop Order" ends all future runs; past orders stay in the history.</Note>}
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder={`Search order, ${label.toLowerCase()}, user or driver`} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        {stage !== 'completed' && <Select compact options={['Placed by: All', 'User', 'Admin']} value={by} onChange={setBy} />}
        {stage === 'ongoing' && <Select compact options={['Status: All', 'Accepted', 'Preparing', 'Handover', 'Out for Delivery']} value={st} onChange={setSt} />}
        {stage === 'completed' && <Select compact options={['Reason: All', ...Array.from(new Set(schedules.list.filter((s) => s.cancelReason).map((s) => s.cancelReason!)))]} value={cr} onChange={setCr} />}
        <Select compact options={['Payment: All', ...PAY_METHODS]} value={pm} onChange={setPm} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText={stage === 'completed' ? 'No stopped schedules' : `No ${stageTab.toLowerCase()} schedule orders`} />

      <ItemsModal lines={items} onClose={() => setItems(null)} />
      <AmountModal bill={bill} service={service} onClose={() => setBill(null)} />
      <PrescriptionModal files={rx?.prescription ?? null} medicines={rx?.lines.filter((l) => l.rx).map((l) => l.name) ?? []} onClose={() => setRx(null)} />
      <AcceptModal visible={!!accept} service={service} onClose={() => setAccept(null)} onAccept={(m) => {
        schedules.update(accept!, (o) => ({ ...o, stage: 'ongoing', status: 'Accepted', prepTime: m, timeline: [...o.timeline, { status: 'Accepted', at: nowStampFull() }] }));
        setToast(`${accept} accepted · first run will be packed in ${m} mins`);
        setAccept(null);
      }} />
      <PickReasonModal visible={!!reject} title="Reason for rejection" reasons={reasonsFor('Reject Order')} onClose={() => setReject(null)} onSubmit={(r) => {
        schedules.update(reject!, (o) => ({ ...o, stage: 'completed', status: 'Rejected', cancelledOn: nowStampFull(), cancelReason: r }));
        setToast(`${reject} rejected`);
        setReject(null);
      }} />
      <PickReasonModal visible={!!stop} title="Cancel Schedule Order" reasons={reasonsFor('Schedule cancellation order')} submit="Stop Order" onClose={() => setStop(null)} onSubmit={(r) => {
        schedules.update(stop!, (o) => ({ ...o, stage: 'completed', status: 'Cancelled', cancelledOn: nowStampFull(), cancelReason: r }));
        setToast(`Schedule ${stop} stopped · moved to Completed`);
        setStop(null);
      }} />
      <StatusModal visible={!!cur} flow={STORE_FLOW} timeline={cur?.timeline ?? []} current={cur?.status ?? 'Pending'} onClose={() => setStatus(null)} onUpdate={(s) => {
        flowNext(status!, s);
        setToast(s === 'Delivered' ? `Run delivered · added to past orders of ${status}` : `${status} is now ${s}`);
        setStatus(null);
      }} />
      <DriverModal visible={!!drv} drivers={fleet} current={drivers.list.find((d) => driverName(d) === drv?.driverName)?.id} onClose={() => setDriver(null)} onSave={(id) => {
        const name = driverName(drivers.list.find((d) => d.id === id)!);
        schedules.update(driver!, (o) => ({ ...o, driverName: name }));
        setToast(`${name} assigned to ${driver}`);
        setDriver(null);
      }} />
      <TrackModal visible={!!trk} progress={PROGRESS[trk?.status ?? 'Accepted'] ?? 0} from={trk?.store ?? 'Store'} to={trk?.customer ?? 'Customer'} driver={trk?.driverName} eta={trk?.eta ?? 30} onClose={() => setTrack(null)} onSaveEta={(m) => { schedules.update(track!, (o) => ({ ...o, eta: m })); setToast(`Approx delivery time updated to ${m} mins`); }} />
      <ScheduleModal visible={!!sc} type={sc?.scheduleType ?? 'Daily'} day={sc?.day} time={sc?.time ?? '08:00 AM'} onClose={() => setSched(null)} onSave={(v) => {
        schedules.update(sched!, (o) => ({ ...o, scheduleType: v.type, day: v.day, time: v.time }));
        setToast(`Schedule changed to ${v.type}${v.day ? ` (${v.day})` : ''} at ${v.time}`);
        setSched(null);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
