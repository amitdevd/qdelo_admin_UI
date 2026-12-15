import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, CellAction, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, StatusPill, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PopIn } from '@/components/ui/motion';
import { dateNum } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { useOrders } from '@/context/orders';
import { useSupport } from '@/context/support';
import {
  PARCEL_FLOW, PAY_METHODS, PLACED_BY, STORE_FLOW, SERVICE_LABEL, driverName, itemsLabel, makeBill, nowStampFull, payable,
  type Bill, type Line, type OrderTab, type ParcelOrder, type ParcelStatus, type Service, type Stage, type StoreOrder, type StoreStatus,
} from '@/data/orders';
import { VENDORS } from '@/data/vendors';
import { CUSTOMERS } from '@/data/customers';
import { AmountCell, EditCell, SettingsCard, TwoLine, downloadInvoice, rs } from '@/features/orders/bits';
import { AcceptModal, AmountModal, DriverModal, ItemsModal, PickReasonModal, PrescriptionModal, RefundModal, StatusModal, TrackModal } from '@/features/orders/modals';
import { colors, radius, shadow } from '@/theme';

const SERVICE_TABS = ['Restaurant Orders', 'Grocery Orders', 'Pharmacy Orders', 'Parcel Delivery'] as const;
const TAB_KEY: Record<(typeof SERVICE_TABS)[number], OrderTab> = { 'Restaurant Orders': 'restaurant', 'Grocery Orders': 'grocery', 'Pharmacy Orders': 'pharmacy', 'Parcel Delivery': 'parcel' };
const STAGES = ['New', 'Ongoing', 'Completed'] as const;
const PROGRESS: Record<string, number> = { Pending: 0, Accepted: 0.08, Preparing: 0.12, Handover: 0.3, 'Out for Delivery': 0.7, Delivered: 1, Arrived: 0.25, Picked: 0.6 };

/** Pages 236–265 — live orders for every service. */
export default function Orders() {
  const params = useLocalSearchParams<{ tab?: string; stage?: string }>();
  const router = useRouter();
  const { orders, parcels, settings, setSettings, alertShown, setAlertShown } = useOrders();
  const { drivers } = useFleet();
  const { reasonsFor } = useSupport();
  const [svc, setSvc] = useState<(typeof SERVICE_TABS)[number]>(SERVICE_TABS.find((t) => TAB_KEY[t] === params.tab) ?? 'Restaurant Orders');
  const [stageTab, setStageTab] = useState<(typeof STAGES)[number]>(STAGES.find((s) => s.toLowerCase() === params.stage) ?? 'Ongoing');
  const tab = TAB_KEY[svc];
  const stage = stageTab.toLowerCase() as Stage;

  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [otype, setOtype] = useState('All order types');
  const [by, setBy] = useState('Placed by: All');
  const [st, setSt] = useState('Status: All');
  const [pm, setPm] = useState('Payment: All');
  useEffect(() => { setSt('Status: All'); setOtype('All order types'); }, [svc, stageTab]);

  // popups
  const [items, setItems] = useState<Line[] | null>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [rx, setRx] = useState<StoreOrder | null>(null);
  const [accept, setAccept] = useState<StoreOrder | null>(null);
  const [reject, setReject] = useState<{ id: string; parcel?: boolean } | null>(null);
  const [status, setStatus] = useState<{ id: string; parcel?: boolean } | null>(null);
  const [driver, setDriver] = useState<{ id: string; parcel?: boolean } | null>(null);
  const [track, setTrack] = useState<{ id: string; parcel?: boolean } | null>(null);
  const [refund, setRefund] = useState<{ id: string; parcel?: boolean } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [alert, setAlert] = useState<StoreOrder | null>(null);

  const findAny = (x: { id: string; parcel?: boolean } | null) => (x ? (x.parcel ? parcels.list.find((p) => p.id === x.id) : orders.list.find((o) => o.id === x.id)) : undefined);

  // Page 239 — demo: a fresh order arrives a few seconds after opening the page (once per session).
  useEffect(() => {
    if (alertShown) return;
    const t = setTimeout(() => {
      const v = VENDORS.find((x) => x.kind === 'restaurant' && x.status === 'approved')!;
      const it = v.items[0];
      const c = CUSTOMERS[0];
      const lines: Line[] = [{ name: it.name, qty: 1, price: it.sizes[1].price, pack: it.sizes[1].name }];
      const o: StoreOrder = {
        id: `#${79500 + Math.floor(Math.random() * 400)}`, txn: `#T${24500 + Math.floor(Math.random() * 400)}`, service: 'restaurant', stage: 'new', status: 'Pending',
        orderType: 'Home delivery', when: 'Deliver now', placedOn: nowStampFull(), placedBy: 'User', vendorId: v.id, store: v.store.name,
        storeAddress: `${v.store.address1}, ${v.store.address2}`, customer: c.name, customerPhone: c.phone, customerAddress: `${c.addresses[0]?.address}, ${c.addresses[0]?.city}`,
        lines, bill: makeBill('restaurant', lines[0].price, true, 7), commission: Math.round(lines[0].price * 0.15), method: 'UPI', eta: 30,
        timeline: [{ status: 'Pending', at: nowStampFull() }],
      };
      orders.save(o);
      setAlert(o);
      setAlertShown(true);
    }, 6000);
    return () => clearTimeout(t);
  }, [alertShown]);

  const fleetFor = (parcel: boolean) =>
    drivers.list
      .filter((d) => d.status === 'approved' && d.active && (parcel ? d.service === 'Parcel' : d.service !== 'Parcel'))
      .map((d) => ({ id: d.id, name: driverName(d), note: `${d.online ? 'Online' : 'Offline'} · ${d.vehicle}` }));

  const inRange = (placedOn: string) => {
    const d = dateNum(placedOn);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  };

  const storeRows = useMemo(
    () =>
      tab === 'parcel'
        ? []
        : orders.list.filter((o) => {
            if (o.service !== tab || o.stage !== stage) return false;
            const t = q.trim().toLowerCase();
            if (t && !`${o.id} ${o.txn} ${o.store} ${o.customer} ${o.driverName ?? ''}`.toLowerCase().includes(t)) return false;
            if (otype !== 'All order types' && o.orderType !== otype) return false;
            if (by !== 'Placed by: All' && o.placedBy !== by) return false;
            if (st !== 'Status: All' && o.status !== st) return false;
            if (pm !== 'Payment: All' && o.method !== pm) return false;
            return inRange(o.placedOn);
          }),
    [orders.list, tab, stage, q, otype, by, st, pm, from, to],
  );
  const parcelRows = useMemo(
    () =>
      tab !== 'parcel'
        ? []
        : parcels.list.filter((o) => {
            if (o.stage !== stage) return false;
            const t = q.trim().toLowerCase();
            if (t && !`${o.id} ${o.txn} ${o.placedBy} ${o.driverName ?? ''} ${o.goodType}`.toLowerCase().includes(t)) return false;
            if (st !== 'Status: All' && o.status !== st) return false;
            if (pm !== 'Payment: All' && o.method !== pm) return false;
            return inRange(o.placedOn);
          }),
    [parcels.list, tab, stage, q, st, pm, from, to],
  );

  const counts = (s: Stage) => (tab === 'parcel' ? parcels.list.filter((p) => p.stage === s).length : orders.list.filter((o) => o.service === tab && o.stage === s).length);
  const statusOptions =
    stage === 'new' ? ['Pending'] : stage === 'completed' ? (tab === 'parcel' ? ['Delivered', 'Cancelled'] : ['Delivered', 'Cancelled', 'Rejected']) : tab === 'parcel' ? ['Accepted', 'Arrived', 'Picked'] : ['Accepted', 'Preparing', 'Handover', 'Out for Delivery'];

  /* ---------------------------- mutations ---------------------------- */

  const advanceStore = (id: string, next: string) =>
    orders.update(id, (o) => ({ ...o, status: next as StoreStatus, stage: next === 'Delivered' ? 'completed' : o.stage, timeline: [...o.timeline, { status: next, at: nowStampFull() }] }));
  const advanceParcel = (id: string, next: string) =>
    parcels.update(id, (o) => ({ ...o, status: next as ParcelStatus, stage: next === 'Delivered' ? 'completed' : o.stage, timeline: [...o.timeline, { status: next, at: nowStampFull() }] }));

  /* ----------------------------- columns ----------------------------- */

  const common = (label: string): Column<StoreOrder>[] => [
    { key: 'txn', title: 'Transaction Id', width: 110 },
    { key: 'id', title: 'Order Id', width: 90 },
    ...(tab === 'restaurant' ? [{ key: 'orderType', title: 'Order type', width: 110 } as Column<StoreOrder>] : []),
    { key: 'placedOn', title: 'Placed on', width: 150, sortable: true, value: (o) => dateNum(o.placedOn) * 10000 + o.placedOn.length, render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.placedOn}</Text> },
    { key: 'placedBy', title: 'Placed by', width: 80 },
    { key: 'storeCol', title: `${label} name & address`, width: 190, value: (o) => o.store, render: (o) => <TwoLine top={o.store} bottom={o.storeAddress} /> },
    { key: 'userCol', title: 'User name & address', width: 190, value: (o) => o.customer, render: (o) => <TwoLine top={o.customer} bottom={o.orderType === 'Take away' ? 'Take away · picks up at store' : o.customerAddress} /> },
    { key: 'itemsCol', title: 'View Items', width: 100, value: (o) => itemsLabel(o.lines), render: (o) => <Row gap={4}><Text style={{ color: colors.textMuted, fontSize: 12 }}>{itemsLabel(o.lines)}</Text><CellAction icon="eye-outline" a11y={`View items of ${o.id}`} onPress={() => setItems(o.lines)} /></Row> },
    ...(tab === 'pharmacy'
      ? [{ key: 'rx', title: 'Prescription', width: 100, value: (o: StoreOrder) => (o.prescription ? 'Yes' : 'Not needed'), render: (o: StoreOrder) => (o.prescription ? <Button title="View" size="sm" variant="secondary" onPress={() => setRx(o)} /> : <Text style={{ color: colors.textSubtle, fontSize: 12 }}>Not needed</Text>) } as Column<StoreOrder>]
      : []),
    ...(tab === 'restaurant' && stage === 'ongoing'
      ? [{ key: 'when', title: 'Schedule Type', width: 120, value: (o: StoreOrder) => (o.time ? `${o.when} ${o.time}` : o.when), render: (o: StoreOrder) => <TwoLine top={o.when} bottom={o.time} /> } as Column<StoreOrder>]
      : []),
    { key: 'total', title: 'Total amount', width: 110, sortable: true, value: (o) => payable(o.bill), render: (o) => <AmountCell value={payable(o.bill)} a11y={`Amount details of ${o.id}`} onView={() => setBill(o.bill)} /> },
    { key: 'commission', title: 'Total commissions', width: 100, value: (o) => o.commission, render: (o) => <Text style={{ color: colors.text }}>{rs(o.commission)}</Text> },
    { key: 'method', title: 'Payment Method', width: 100 },
  ];

  const storeCols = (): Column<StoreOrder>[] => {
    const label = tab === 'restaurant' ? 'Restaurant' : tab === 'grocery' ? 'Store' : 'Pharmacy';
    if (stage === 'new')
      return [
        ...common(label),
        {
          key: 'actions', title: 'Action', width: 100,
          render: (o) => (
            <Row gap={4}>
              <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${o.id}`} onPress={() => setReject({ id: o.id })} />
              <CellAction icon="checkmark-circle" color={colors.success} a11y={`Accept ${o.id}`} onPress={() => setAccept(o)} />
            </Row>
          ),
        },
      ];
    if (stage === 'ongoing')
      return [
        ...common(label),
        { key: 'status', title: 'Current Status', width: 150, render: (o) => <EditCell a11y={`Change status of ${o.id}`} onEdit={() => setStatus({ id: o.id })}><StatusPill status={o.status} /></EditCell> },
        {
          key: 'driverName', title: 'Assigned Driver', width: 150, value: (o) => o.driverName ?? (o.orderType === 'Take away' ? 'Take away' : 'Not assigned'),
          render: (o) =>
            o.orderType === 'Take away' ? <Text style={{ color: colors.textSubtle, fontSize: 12 }}>Take away</Text> : (
              <EditCell a11y={`${o.driverName ? 'Change' : 'Assign'} driver of ${o.id}`} onEdit={() => setDriver({ id: o.id })}>
                {o.driverName ? <Text style={{ color: colors.text, fontSize: 13 }} numberOfLines={1}>{o.driverName}</Text> : <Badge label="Not assigned" tone="danger" />}
              </EditCell>
            ),
        },
        { key: 'actions', title: 'Action', width: 90, render: (o) => <Button title="Track" size="sm" onPress={() => setTrack({ id: o.id })} /> },
      ];
    return [
      ...common(label),
      { key: 'driverName', title: 'Assigned Driver', width: 130, value: (o) => o.driverName ?? '—' },
      { key: 'status', title: 'Status', width: 110, render: (o) => <StatusPill status={o.status} /> },
      { key: 'reason', title: 'Reason', width: 140, value: (o) => o.reason ?? '—' },
      { key: 'invoice', title: 'Invoice', width: 110, value: () => '', render: (o) => (o.status === 'Delivered' ? <Button title="Download" size="sm" variant="outline" icon="download-outline" onPress={() => downloadInvoice({ ...o, address: o.customerAddress })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
      {
        key: 'actions', title: 'Action', width: 140,
        render: (o) =>
          o.refund ? <Badge label={`Refunded ${rs(o.refund.amount)}`} tone="info" /> : o.status === 'Delivered' || o.method !== 'Cash' ? <Button title="Initiate Refund" size="sm" variant="success" onPress={() => setRefund({ id: o.id })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>,
      },
    ];
  };

  const parcelCols = (): Column<ParcelOrder>[] => {
    const base: Column<ParcelOrder>[] = [
      { key: 'txn', title: 'Transaction Id', width: 110 },
      { key: 'id', title: 'Order Id', width: 90 },
      { key: 'placedOn', title: 'Placed on', width: 150, sortable: true, value: (o) => dateNum(o.placedOn), render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.placedOn}</Text> },
      { key: 'placedBy', title: 'Placed by', width: 120 },
      { key: 'pickup', title: 'Pickup address', width: 180, render: (o) => <TwoLine top={o.pickup.split(', ').slice(0, 2).join(', ')} bottom={o.pickup.split(', ').slice(2).join(', ')} /> },
      { key: 'pickupAt', title: 'Pickup date & Time', width: 150, render: (o) => <Text style={{ color: colors.text, fontSize: 12 }}>{o.pickupAt}</Text> },
      { key: 'drop', title: 'Drop address', width: 180, render: (o) => <TwoLine top={o.drop.split(', ').slice(0, 2).join(', ')} bottom={o.drop.split(', ').slice(2).join(', ')} /> },
      { key: 'goodType', title: 'Order type', width: 100 },
      { key: 'total', title: 'Total amount', width: 110, sortable: true, value: (o) => payable(o.bill), render: (o) => <AmountCell value={payable(o.bill)} a11y={`Amount details of ${o.id}`} onView={() => setBill(o.bill)} /> },
      { key: 'method', title: 'Payment Method', width: 100 },
    ];
    const drv: Column<ParcelOrder> = {
      key: 'driverName', title: 'Driver Name', width: 150, value: (o) => o.driverName ?? 'Not assigned',
      render: (o) =>
        stage === 'completed' ? <Text style={{ color: colors.text }}>{o.driverName ?? '—'}</Text> : (
          <EditCell a11y={`${o.driverName ? 'Change' : 'Assign'} driver of ${o.id}`} onEdit={() => setDriver({ id: o.id, parcel: true })}>
            {o.driverName ? <Text style={{ color: colors.text }} numberOfLines={1}>{o.driverName}</Text> : <Badge label="Not assigned" tone="danger" />}
          </EditCell>
        ),
    };
    const veh: Column<ParcelOrder> = { key: 'vehicle', title: 'Vehicle Type', width: 110 };
    if (stage === 'new')
      return [...base, drv, veh, {
        key: 'actions', title: 'Action', width: 100,
        render: (o) => (
          <Row gap={4}>
            <CellAction icon="close-circle" color={colors.danger} a11y={`Reject ${o.id}`} onPress={() => setReject({ id: o.id, parcel: true })} />
            <CellAction icon="checkmark-circle" color={colors.success} a11y={`Accept ${o.id}`} onPress={() => (o.driverName ? (advanceParcel(o.id, 'Accepted'), parcels.update(o.id, (x) => ({ ...x, stage: 'ongoing' })), setToast(`${o.id} accepted · ${o.driverName} is on the way to pickup`)) : setDriver({ id: o.id, parcel: true }))} />
          </Row>
        ),
      }];
    if (stage === 'ongoing')
      return [...base, drv, veh,
        { key: 'status', title: 'Current Status', width: 130, render: (o) => <EditCell a11y={`Change status of ${o.id}`} onEdit={() => setStatus({ id: o.id, parcel: true })}><StatusPill status={o.status} /></EditCell> },
        { key: 'actions', title: 'Action', width: 90, render: (o) => <Button title="Track" size="sm" onPress={() => setTrack({ id: o.id, parcel: true })} /> },
      ];
    return [...base, drv, veh,
      { key: 'status', title: 'Status', width: 110, render: (o) => <StatusPill status={o.status} /> },
      { key: 'reason', title: 'Reason', width: 140, value: (o) => o.reason ?? '—' },
      { key: 'invoice', title: 'Invoice', width: 110, value: () => '', render: (o) => (o.status === 'Delivered' ? <Button title="Download" size="sm" variant="outline" icon="download-outline" onPress={() => downloadInvoice({ ...o, customer: o.placedBy, address: o.drop })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
      { key: 'actions', title: 'Action', width: 140, render: (o) => (o.refund ? <Badge label={`Refunded ${rs(o.refund.amount)}`} tone="info" /> : <Button title="Initiate Refund" size="sm" variant="success" onPress={() => setRefund({ id: o.id, parcel: true })} />) },
    ];
  };

  const sCols = tab === 'parcel' ? [] : storeCols();
  const pCols = tab === 'parcel' ? parcelCols() : [];

  const cur = findAny(status) as (StoreOrder | ParcelOrder) | undefined;
  const trk = findAny(track) as (StoreOrder | ParcelOrder) | undefined;
  const drvTarget = findAny(driver) as (StoreOrder | ParcelOrder) | undefined;
  const rfTarget = findAny(refund) as (StoreOrder | ParcelOrder) | undefined;

  return (
    <Page>
      <PageHeader
        title="Order Management"
        subtitle="Live orders across restaurants, stores, pharmacies and parcels"
        actions={
          <>
            {tab !== 'parcel' && <Button title="Create new Order" icon="add" onPress={() => router.push(`/orders/create?service=${tab}` as any)} />}
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => (tab === 'parcel' ? exportCsv(`parcel-${stage}`, pCols, parcelRows) : exportCsv(`${tab}-orders-${stage}`, sCols, storeRows))} />
          </>
        }
      />
      <Row wrap gap={16} style={{ alignItems: 'flex-start' }}>
        <View style={{ gap: 12, flexGrow: 1, minWidth: 300, flexBasis: 520 }}>
          <Tabs tabs={SERVICE_TABS} value={svc} onChange={setSvc} />
          <View style={{ maxWidth: 440 }}>
            <Tabs size="sm" tabs={STAGES} value={stageTab} onChange={setStageTab} />
          </View>
          <Row gap={14}>
            {STAGES.map((s) => (
              <Text key={s} style={{ color: colors.textMuted, fontSize: 12 }}>
                {s}: <Text style={{ fontWeight: '800', color: s === 'New' && counts('new') ? colors.danger : colors.text }}>{counts(s.toLowerCase() as Stage)}</Text>
              </Text>
            ))}
          </Row>
        </View>
        <SettingsCard tab={tab} value={settings[tab]} onSave={(v) => { setSettings(tab, v); setToast('Order settings saved'); }} />
      </Row>

      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder={tab === 'parcel' ? 'Search order, customer or driver' : 'Search order, store, user or driver'} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        {tab === 'restaurant' && <Select compact options={['All order types', 'Home delivery', 'Take away']} value={otype} onChange={setOtype} />}
        {tab !== 'parcel' && <Select compact options={['Placed by: All', ...PLACED_BY]} value={by} onChange={setBy} />}
        {statusOptions.length > 1 && <Select compact options={['Status: All', ...statusOptions]} value={st} onChange={setSt} />}
        <Select compact options={['Payment: All', ...PAY_METHODS]} value={pm} onChange={setPm} />
      </Row>

      {tab === 'parcel' ? (
        <DataTable columns={pCols} data={parcelRows} emptyText={`No ${stageTab.toLowerCase()} parcel deliveries`} />
      ) : (
        <DataTable columns={sCols} data={storeRows} emptyText={`No ${stageTab.toLowerCase()} ${SERVICE_LABEL[tab].toLowerCase()} orders`} />
      )}

      {/* ---------------------------- popups ---------------------------- */}
      <ItemsModal lines={items} onClose={() => setItems(null)} />
      <AmountModal bill={bill} service={tab} onClose={() => setBill(null)} />
      <PrescriptionModal files={rx?.prescription ?? null} medicines={rx?.lines.filter((l) => l.rx).map((l) => l.name) ?? []} onClose={() => setRx(null)} />
      <AcceptModal
        visible={!!accept}
        service={tab}
        onClose={() => setAccept(null)}
        onAccept={(m) => {
          orders.update(accept!.id, (o) => ({ ...o, status: 'Accepted', stage: 'ongoing', prepTime: m, timeline: [...o.timeline, { status: 'Accepted', at: nowStampFull() }] }));
          setToast(`${accept!.id} accepted · ready in ${m} mins`);
          setAccept(null);
        }}
      />
      <PickReasonModal
        visible={!!reject}
        title="Reason for rejection"
        reasons={reject?.parcel ? ['No driver available nearby', 'Restricted item in parcel', 'Pickup address out of range'] : reasonsFor('Reject Order')}
        onClose={() => setReject(null)}
        onSubmit={(r) => {
          const patch = { stage: 'completed' as Stage, reason: r };
          if (reject!.parcel) parcels.update(reject!.id, (o) => ({ ...o, ...patch, status: 'Cancelled', timeline: [...o.timeline, { status: 'Cancelled', at: nowStampFull() }] }));
          else orders.update(reject!.id, (o) => ({ ...o, ...patch, status: 'Rejected', timeline: [...o.timeline, { status: 'Rejected', at: nowStampFull() }] }));
          setToast(`${reject!.id} rejected · customer will be refunded`);
          setReject(null);
        }}
      />
      <StatusModal
        visible={!!cur}
        flow={status?.parcel ? PARCEL_FLOW : STORE_FLOW}
        timeline={cur?.timeline ?? []}
        current={cur?.status ?? 'Pending'}
        onClose={() => setStatus(null)}
        onUpdate={(s) => {
          if (status!.parcel) advanceParcel(status!.id, s);
          else advanceStore(status!.id, s);
          setToast(s === 'Delivered' ? `${status!.id} delivered · moved to Completed` : `${status!.id} is now ${s}`);
          setStatus(null);
        }}
      />
      <DriverModal
        visible={!!drvTarget}
        drivers={fleetFor(!!driver?.parcel)}
        current={drvTarget?.driverId}
        onClose={() => setDriver(null)}
        onSave={(id) => {
          const d = drivers.list.find((x) => x.id === id)!;
          const name = driverName(d);
          if (driver!.parcel) {
            parcels.update(driver!.id, (o) => ({ ...o, driverId: id, driverName: name }));
            if ((drvTarget as ParcelOrder).stage === 'new') { advanceParcel(driver!.id, 'Accepted'); parcels.update(driver!.id, (o) => ({ ...o, stage: 'ongoing' })); }
          } else orders.update(driver!.id, (o) => ({ ...o, driverId: id, driverName: name }));
          setToast(`${name} assigned to ${driver!.id}`);
          setDriver(null);
        }}
      />
      <TrackModal
        visible={!!trk}
        progress={PROGRESS[trk?.status ?? 'Pending'] ?? 0}
        from={track?.parcel ? 'Pickup' : (trk as StoreOrder | undefined)?.store ?? 'Store'}
        to={track?.parcel ? 'Drop' : (trk as StoreOrder | undefined)?.customer ?? 'Customer'}
        driver={trk?.driverName}
        eta={trk?.eta ?? 30}
        onClose={() => setTrack(null)}
        onSaveEta={(m) => {
          if (track!.parcel) parcels.update(track!.id, (o) => ({ ...o, eta: m }));
          else orders.update(track!.id, (o) => ({ ...o, eta: m }));
          setToast(`Approx delivery time updated to ${m} mins`);
        }}
      />
      <RefundModal
        visible={!!rfTarget}
        max={rfTarget ? payable(rfTarget.bill) : 0}
        method={rfTarget?.method ?? 'Card'}
        onClose={() => setRefund(null)}
        onSubmit={(r) => {
          const rec = { ...r, on: nowStampFull() };
          if (refund!.parcel) parcels.update(refund!.id, (o) => ({ ...o, refund: rec }));
          else orders.update(refund!.id, (o) => ({ ...o, refund: rec }));
          setToast(`Refund of ${rs(r.amount)} initiated to ${r.to === 'Wallet' ? 'customer wallet' : 'source account'}`);
          setRefund(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />

      {alert && (
        <View style={{ position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as any, right: 24, bottom: 24, width: 320, zIndex: 50 }}>
          <PopIn>
            <View style={{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border, ...(shadow.card as object) }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Badge label="New Order Alert" tone="danger" icon="notifications" />
                <CellAction icon="close" a11y="Dismiss alert" color={colors.textMuted} onPress={() => setAlert(null)} />
              </Row>
              <Text style={{ fontWeight: '800', color: colors.text }}>{alert.customer}</Text>
              <Text style={{ color: colors.textMuted }}>{alert.lines.map((l) => `${l.qty}x ${l.name}`).join(', ')} · {alert.store}</Text>
              <Row gap={8}>
                <Button title="Reject" size="sm" variant="outline" onPress={() => { setReject({ id: alert.id }); setAlert(null); }} />
                <Button title="Accept" size="sm" onPress={() => { setAccept(alert); setAlert(null); }} />
                <Button title="View" size="sm" variant="ghost" onPress={() => { setSvc('Restaurant Orders'); setStageTab('New'); setAlert(null); }} />
              </Row>
            </View>
          </PopIn>
        </View>
      )}
    </Page>
  );
}
