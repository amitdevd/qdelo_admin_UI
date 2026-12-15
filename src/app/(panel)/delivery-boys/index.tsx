import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Button, Card, CellAction, ConfirmModal, DataTable, DateInput, Input, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { VEHICLES, driverName, type Driver, type DriverStatus } from '@/data/drivers';
import { AssignModal, DriverBankModal, DriverBlockModal, DriverDocsModal, DriverReasonModal, DriverRejectModal, SelfieModal } from '@/features/fleet/modals';
import { colors } from '@/theme';

const TABS = ['Approved Drivers', 'Request for verification', 'Rejected Drivers'] as const;
const STATUS: Record<(typeof TABS)[number], DriverStatus> = { 'Approved Drivers': 'approved', 'Request for verification': 'pending', 'Rejected Drivers': 'rejected' };
const SORTS = ['Sort: A-Z', 'Sort: Z-A', 'Sort: Top rated', 'Sort: Most deliveries'];
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

type Pop = { kind: 'docs' | 'bank' | 'selfie' | 'block' | 'reason' | 'reject' | 'approve' | 'assign'; d: Driver } | null;

/** Pages 107, 111–113, 120, 123–129 — Delivery boy management. */
export default function DeliveryBoys() {
  const router = useRouter();
  const { drivers, teams, shifts, settings, setSettings } = useFleet();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Approved Drivers');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [vehicle, setVehicle] = useState('All vehicles');
  const [gender, setGender] = useState('All genders');
  const [team, setTeam] = useState('All teams');
  const [shift, setShift] = useState('All shifts');
  const [sort, setSort] = useState(SORTS[0]);
  const [avail, setAvail] = useState('Online & Offline');
  const [walletMin, setWalletMin] = useState(String(settings.walletMin));
  const [pop, setPop] = useState<Pop>(null);
  const [unblock, setUnblock] = useState<Driver | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const status = STATUS[tab];
  const teamName = (id?: string) => teams.list.find((t) => t.id === id)?.name ?? '—';
  const shiftOf = (id?: string) => shifts.list.find((s) => s.id === id);
  const live = pop ? drivers.list.find((x) => x.id === pop.d.id) ?? null : null;
  const pd = (k: NonNullable<Pop>['kind']) => (pop?.kind === k ? live : null);
  const close = () => setPop(null);
  const counts = { approved: 0, pending: 0, rejected: 0 } as Record<DriverStatus, number>;
  drivers.list.forEach((d) => counts[d.status]++);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = drivers.list.filter((d) => {
      if (d.status !== status) return false;
      if (t && !`${d.id} ${driverName(d)} ${d.phone} ${d.email} ${d.plate}`.toLowerCase().includes(t)) return false;
      if (vehicle !== 'All vehicles' && d.vehicle !== vehicle) return false;
      if (gender !== 'All genders' && d.gender !== gender) return false;
      if (status === 'approved') {
        if (team !== 'All teams' && teamName(d.teamId) !== team) return false;
        if (shift !== 'All shifts' && shiftOf(d.shiftId)?.name !== shift) return false;
        if (avail === 'Online' && !d.online) return false;
        if (avail === 'Offline' && d.online) return false;
      }
      const j = dateNum(d.joinedOn);
      if (!isNaN(dateNum(from)) && j < dateNum(from)) return false;
      if (!isNaN(dateNum(to)) && j > dateNum(to)) return false;
      return true;
    });
    const by: Record<string, (a: Driver, b: Driver) => number> = {
      'Sort: A-Z': (a, b) => driverName(a).localeCompare(driverName(b)),
      'Sort: Z-A': (a, b) => driverName(b).localeCompare(driverName(a)),
      'Sort: Top rated': (a, b) => b.stats.rating - a.stats.rating,
      'Sort: Most deliveries': (a, b) => b.stats.delivered - a.stats.delivered,
    };
    return [...list].sort(by[sort]);
  }, [drivers.list, status, q, vehicle, gender, team, shift, avail, sort, from, to, teams.list, shifts.list]);

  const go = (path: string, d: Driver) => router.push({ pathname: `/delivery-boys/${path}` as any, params: { id: d.id } });
  const eye = (kind: NonNullable<Pop>['kind'], label: string) => (d: Driver) => <CellAction icon="eye-outline" a11y={`${label} of ${driverName(d)}`} onPress={() => setPop({ kind, d })} />;
  const view = (label: string, onPress: () => void) => <Button title="View" size="sm" variant="secondary" onPress={onPress} />;

  const base: Column<Driver>[] = [
    { key: 'joinedOn', title: 'Joined on', width: 100, sortable: true, value: (d) => dateNum(d.joinedOn) },
    { key: 'img', title: 'Image', width: 64, render: (d) => <PersonImage name={driverName(d)} uri={d.image} /> },
    { key: 'name', title: 'Name', width: 140, value: (d) => driverName(d), render: (d) => <Text style={{ fontWeight: '700', color: colors.text }}>{driverName(d)}</Text> },
    { key: 'phone', title: 'Phone no.', width: 140 },
    { key: 'email', title: 'Mail Id', width: 180 },
    { key: 'gender', title: 'Gender', width: 80 },
    { key: 'docs', title: 'View documents', width: 90, align: 'center', render: eye('docs', 'Documents') },
    { key: 'emergency', title: 'Emergency No.', width: 140 },
    { key: 'vehicle', title: 'Vehicle Type', width: 110 },
    { key: 'service', title: 'Service type', width: 150 },
    { key: 'plate', title: 'Vehicle plate number', width: 130 },
  ];

  const approvedCols: Column<Driver>[] = [
    ...base,
    { key: 'team', title: 'Assigned Team', width: 110, value: (d) => teamName(d.teamId), render: (d) => <Pressable onPress={() => setPop({ kind: 'assign', d })}><Text style={{ color: colors.brand, fontWeight: '700', textDecorationLine: 'underline' }}>{teamName(d.teamId)}</Text></Pressable> },
    { key: 'shift', title: "Today's Shift", width: 150, value: (d) => (shiftOf(d.shiftId) ? `${shiftOf(d.shiftId)!.from}–${shiftOf(d.shiftId)!.to}` : '—') },
    { key: 'selfie', title: "Today's Selfie", width: 90, align: 'center', render: (d) => <CellAction icon={d.selfieToday ? 'camera' : 'camera-outline'} color={d.selfieToday ? colors.brand : colors.textSubtle} a11y={`Selfie of ${driverName(d)}`} onPress={() => setPop({ kind: 'selfie', d })} /> },
    { key: 'delivered', title: 'Total Orders delivered', width: 110, sortable: true, value: (d) => d.stats.delivered, render: (d) => <Pressable onPress={() => go('orders', d)}><Text style={{ color: colors.brand, fontWeight: '800', textDecorationLine: 'underline' }}>{d.stats.delivered}</Text></Pressable> },
    { key: 'rejected', title: 'Total Orders rejected', width: 100, value: (d) => d.stats.rejected },
    { key: 'rate', title: 'Rejection Rate', width: 90, value: (d) => `${((d.stats.rejected / Math.max(1, d.stats.delivered + d.stats.rejected)) * 100).toFixed(1)}%` },
    { key: 'avg', title: 'Avg Delivery Time', width: 100, value: (d) => `${d.stats.avgMins} mins` },
    { key: 'rating', title: 'Overall Ratings', width: 120, sortable: true, value: (d) => d.stats.rating.toFixed(1), render: (d) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{d.stats.rating.toFixed(1)}</Text><Stars value={d.stats.rating} size={10} /></Row> },
    { key: 'revenue', title: 'Total revenue Generated', width: 130, sortable: true, value: (d) => d.stats.revenue, render: (d) => <Row gap={2}><Text style={{ fontWeight: '700' }}>{inr(d.stats.revenue)}</Text><CellAction icon="eye-outline" a11y={`Revenue of ${driverName(d)}`} onPress={() => go('revenue', d)} /></Row> },
    { key: 'commission', title: 'Total Commissions', width: 110, value: (d) => inr(d.stats.commission) },
    { key: 'tips', title: 'Total Tips', width: 90, value: (d) => inr(d.stats.tips) },
    { key: 'goal', title: 'View Earnings goal', width: 100, render: (d) => view('goal', () => go('goals', d)) },
    { key: 'bank', title: 'View bank details', width: 90, align: 'center', render: eye('bank', 'Bank details') },
    { key: 'online', title: 'Availability Status', width: 110, value: (d) => (d.online ? 'Online' : 'Offline'), render: (d) => <Badge label={d.online ? 'Online' : 'Offline'} tone={d.online ? 'success' : 'neutral'} icon={d.online ? 'radio-button-on' : undefined} /> },
    { key: 'hours', title: 'View Working Hours', width: 100, align: 'center', render: (d) => <CellAction icon="time-outline" a11y={`Working hours of ${driverName(d)}`} onPress={() => go('working-hours', d)} /> },
    { key: 'warnings', title: 'View sent Warnings', width: 110, render: (d) => <Button title={`View (${d.warnings.length})`} size="sm" variant={d.warnings.length ? 'outline' : 'secondary'} onPress={() => go('warnings', d)} /> },
    { key: 'wallet', title: 'View Wallet', width: 100, value: (d) => d.wallet, render: (d) => <Pressable onPress={() => go('wallet', d)}><Text style={{ color: d.wallet < settings.walletMin ? colors.danger : colors.brand, fontWeight: '800', textDecorationLine: 'underline' }}>{inr(d.wallet)}</Text></Pressable> },
    {
      key: 'actions', title: 'Action', width: 110,
      render: (d) => (
        <Row gap={6}>
          <CellAction icon="create-outline" a11y={`Edit ${driverName(d)}`} onPress={() => go('form', d)} />
          <Toggle value={d.active} onChange={(on) => (on ? setUnblock(d) : setPop({ kind: 'block', d }))} />
        </Row>
      ),
    },
    { key: 'reason', title: 'View Reason', width: 90, align: 'center', render: (d) => (d.block ? <CellAction icon="eye-outline" color={colors.danger} a11y={`Block reason of ${driverName(d)}`} onPress={() => setPop({ kind: 'reason', d })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>) },
  ];

  const pendingCols: Column<Driver>[] = [
    ...base,
    { key: 'bank', title: 'View bank details', width: 90, align: 'center', render: eye('bank', 'Bank details') },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (d) => (
        <Row gap={4}>
          <CellAction icon="close-circle" color={colors.danger} a11y="Reject" onPress={() => setPop({ kind: 'reject', d })} />
          <CellAction icon="checkmark-circle" color={colors.success} a11y="Approve" onPress={() => setPop({ kind: 'approve', d })} />
        </Row>
      ),
    },
  ];

  const rejectedCols: Column<Driver>[] = [
    ...base,
    { key: 'bank', title: 'View bank details', width: 90, align: 'center', render: eye('bank', 'Bank details') },
    { key: 'reason', title: 'View Rejected Reason', width: 120, align: 'center', render: (d) => <CellAction icon="eye-outline" color={colors.danger} a11y={`Rejected reason of ${driverName(d)}`} onPress={() => setPop({ kind: 'reason', d })} /> },
  ];

  const cols = status === 'approved' ? approvedCols : status === 'pending' ? pendingCols : rejectedCols;
  const lowWallet = drivers.list.filter((d) => d.status === 'approved' && d.wallet < settings.walletMin).length;

  return (
    <Page>
      <PageHeader
        title="Delivery boy Management"
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`drivers-${status}`, cols, rows)} />
            <Button title="Add New Driver" icon="person-add-outline" onPress={() => router.push('/delivery-boys/form')} />
          </>
        }
      />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: -8 }}>
        {counts.approved} approved · {counts.pending} waiting for verification · {counts.rejected} rejected
      </Text>

      {status === 'approved' && (
        <Card style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
          <View style={{ width: 240 }}>
            <Input label="Set wallet minimum balance (₹)" keyboardType="number-pad" value={walletMin} onChangeText={(t) => setWalletMin(t.replace(/\D/g, ''))} />
          </View>
          <Button
            title="Save Changes"
            disabled={walletMin === '' || Number(walletMin) === settings.walletMin}
            onPress={() => {
              setSettings({ walletMin: Number(walletMin) });
              setToast(`Wallet minimum balance set to ₹${walletMin}`);
            }}
          />
          <Text style={{ color: lowWallet ? colors.danger : colors.textMuted, fontSize: 12, flex: 1, minWidth: 200 }}>
            {lowWallet ? `${lowWallet} drivers are below the minimum balance (shown in red) and cannot take cash orders.` : 'All drivers are above the minimum balance.'}
          </Text>
        </Card>
      )}

      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search name, phone, email or plate" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        <Select compact options={['All vehicles', ...VEHICLES]} value={vehicle} onChange={setVehicle} />
        <Select compact options={['All genders', 'Male', 'Female']} value={gender} onChange={setGender} />
        {status === 'approved' && (
          <>
            <Select compact options={['All teams', ...teams.list.map((t) => t.name)]} value={team} onChange={setTeam} />
            <Select compact options={['All shifts', ...shifts.list.map((s) => s.name)]} value={shift} onChange={setShift} />
            <Select compact options={['Online & Offline', 'Online', 'Offline']} value={avail} onChange={setAvail} />
          </>
        )}
        <Select compact options={SORTS} value={sort} onChange={setSort} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No drivers in this list" />

      <DriverDocsModal d={pd('docs')} onClose={close} />
      <DriverBankModal d={pd('bank')} onClose={close} />
      <SelfieModal d={pd('selfie')} onClose={close} />
      <DriverReasonModal d={pd('reason')} title={live?.block ? 'Reason for blocking' : 'Rejected reason'} onClose={close} />
      <DriverBlockModal
        d={pd('block')}
        onClose={close}
        onBlock={(block) => {
          drivers.update(live!.id, (x) => ({ ...x, active: false, online: false, block }));
          setToast(`${driverName(live!)} blocked (${block.type.toLowerCase()})`);
          close();
        }}
      />
      <DriverRejectModal
        d={pd('reject')}
        onClose={close}
        onReject={(rejection) => {
          drivers.update(live!.id, (x) => ({ ...x, status: 'rejected', rejection }));
          setToast(`${driverName(live!)} rejected`);
          close();
        }}
      />
      <AssignModal
        d={pd('approve') ?? pd('assign')}
        approve={pop?.kind === 'approve'}
        onClose={close}
        onAssign={(teamId, shiftId) => {
          const approve = pop?.kind === 'approve';
          drivers.update(live!.id, (x) => ({ ...x, teamId, shiftId, ...(approve ? { status: 'approved' as const, rejection: undefined } : {}) }));
          setToast(approve ? `${driverName(live!)} approved and added to ${teamName(teamId)}` : 'Team and shift updated');
          close();
        }}
      />
      <ConfirmModal
        visible={!!unblock}
        title="Unblock driver"
        message={`Unblock ${unblock ? driverName(unblock) : ''}? They can go online and take orders again.`}
        confirmText="Unblock"
        onClose={() => setUnblock(null)}
        onConfirm={() => {
          drivers.update(unblock!.id, (x) => ({ ...x, active: true, block: undefined }));
          setToast(`${driverName(unblock!)} unblocked`);
          setUnblock(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
