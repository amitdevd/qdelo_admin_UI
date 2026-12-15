import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, ConfirmModal, DataTable, DateInput, Note, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { useSupport } from '@/context/support';
import { ymd } from '@/data/marketing';
import { dateNow, type DriverDelete, type UserDelete } from '@/data/support';
import { driverName } from '@/data/orders';
import { colors } from '@/theme';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Pages 233–235 — drivers asking to delete their account, and deleted customer accounts. */
export default function DeleteRequests() {
  const { driverDeletes, userDeletes } = useSupport();
  const { drivers, teams, shifts } = useFleet();
  const { customers } = useStore();
  const [who, setWho] = useState<'Driver' | 'User'>('Driver');
  const [tab, setTab] = useState<'Pending' | 'Approved'>('Pending');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [veh, setVeh] = useState('Vehicle type: All');
  const [gender, setGender] = useState('Gender: All');
  const [team, setTeam] = useState('Team: All');
  const [city, setCity] = useState('City: All');
  const [approve, setApprove] = useState<DriverDelete | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const dOf = (r: DriverDelete) => drivers.list.find((d) => d.id === r.driverId);
  const cOf = (r: UserDelete) => customers.find((c) => c.id === r.customerId);
  const teamName = (id?: string) => teams.list.find((t) => t.id === id)?.name ?? '—';
  const shiftName = (id?: string) => { const s = shifts.list.find((x) => x.id === id); return s ? `${s.from}-${s.to}` : '—'; };

  const dRows = useMemo(
    () =>
      driverDeletes.list.filter((r) => {
        const d = dOf(r);
        if (!d || r.status !== (tab === 'Pending' ? 'pending' : 'approved')) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${driverName(d)} ${d.phone} ${d.email} ${d.plate}`.toLowerCase().includes(t)) return false;
        if (veh !== 'Vehicle type: All' && d.vehicle !== veh) return false;
        if (gender !== 'Gender: All' && d.gender !== gender) return false;
        if (team !== 'Team: All' && teamName(d.teamId) !== team) return false;
        const x = ymd(r.status === 'approved' ? r.deletedOn : r.requestedOn);
        if (!isNaN(ymd(from)) && x < ymd(from)) return false;
        if (!isNaN(ymd(to)) && x > ymd(to)) return false;
        return true;
      }),
    [driverDeletes.list, drivers.list, tab, q, veh, gender, team, from, to],
  );
  const uRows = useMemo(
    () =>
      userDeletes.list.filter((r) => {
        const c = cOf(r);
        if (!c) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(t)) return false;
        if (city !== 'City: All' && c.city !== city) return false;
        const x = ymd(r.deletedOn);
        if (!isNaN(ymd(from)) && x < ymd(from)) return false;
        if (!isNaN(ymd(to)) && x > ymd(to)) return false;
        return true;
      }),
    [userDeletes.list, customers, q, city, from, to],
  );

  const dCols: Column<DriverDelete>[] = [
    { key: 'joined', title: 'Joined on', width: 100, value: (r) => dOf(r)!.joinedOn },
    { key: tab === 'Pending' ? 'requestedOn' : 'deletedOn', title: tab === 'Pending' ? 'Requested on' : 'Deleted on', width: 100, sortable: true, value: (r) => ymd(tab === 'Pending' ? r.requestedOn : r.deletedOn), render: (r) => <Text style={{ color: colors.text, fontSize: 12 }}>{tab === 'Pending' ? r.requestedOn : r.deletedOn}</Text> },
    { key: 'img', title: 'Image', width: 60, render: (r) => <PersonImage name={driverName(dOf(r)!)} /> },
    { key: 'name', title: 'Name', width: 140, value: (r) => driverName(dOf(r)!) },
    { key: 'phone', title: 'Phone no.', width: 130, value: (r) => dOf(r)!.phone },
    { key: 'email', title: 'Mail Id', width: 180, value: (r) => dOf(r)!.email },
    { key: 'gender', title: 'Gender', width: 70, value: (r) => dOf(r)!.gender },
    { key: 'emergency', title: 'Emergency No.', width: 130, value: (r) => dOf(r)!.emergency },
    { key: 'vehicle', title: 'Vehicle Type', width: 100, value: (r) => dOf(r)!.vehicle },
    { key: 'service', title: 'Service type', width: 150, value: (r) => dOf(r)!.service },
    { key: 'plate', title: 'Vehicle plate number', width: 120, value: (r) => dOf(r)!.plate },
    { key: 'team', title: 'Assigned Team', width: 100, value: (r) => teamName(dOf(r)!.teamId) },
    { key: 'shift', title: 'Assigned Shift', width: 140, value: (r) => shiftName(dOf(r)!.shiftId) },
    { key: 'delivered', title: 'Total Orders delivered', width: 110, value: (r) => dOf(r)!.stats.delivered },
    { key: 'rejected', title: 'Total Orders rejected', width: 110, value: (r) => dOf(r)!.stats.rejected },
    { key: 'rating', title: 'Overall Ratings', width: 110, value: (r) => dOf(r)!.stats.rating, render: (r) => <Stars value={dOf(r)!.stats.rating} /> },
    { key: 'revenue', title: 'Total revenue Generated', width: 120, value: (r) => rs(dOf(r)!.stats.revenue) },
    { key: 'commission', title: 'Total Commissions', width: 110, value: (r) => rs(dOf(r)!.stats.commission) },
    { key: 'tips', title: 'Total Tips', width: 90, value: (r) => rs(dOf(r)!.stats.tips) },
    { key: 'wallet', title: 'Wallet balance', width: 100, value: (r) => rs(dOf(r)!.wallet) },
    { key: 'reason', title: 'Deleting Reason', width: 160 },
    ...(tab === 'Pending' ? [{ key: 'actions', title: 'Action', width: 100, render: (r: DriverDelete) => <Button title="Approve" size="sm" variant="danger" onPress={() => setApprove(r)} /> } as Column<DriverDelete>] : []),
  ];
  const uCols: Column<UserDelete>[] = [
    { key: 'joined', title: 'Joined on', width: 100, value: (r) => cOf(r)!.joinedOn },
    { key: 'img', title: 'Image', width: 60, render: (r) => <PersonImage name={cOf(r)!.name} /> },
    { key: 'name', title: 'User name', width: 140, value: (r) => cOf(r)!.name },
    { key: 'phone', title: 'Phone no.', width: 130, value: (r) => cOf(r)!.phone },
    { key: 'email', title: 'Email Id', width: 180, value: (r) => cOf(r)!.email },
    { key: 'diet', title: 'Dietary preferences', width: 120, value: (r) => cOf(r)!.diet.join(', ') },
    { key: 'city', title: 'City', width: 90, value: (r) => cOf(r)!.city },
    { key: 'orders', title: 'Total Past orders', width: 100, value: (r) => cOf(r)!.orderCount },
    { key: 'top', title: 'Top order category', width: 130, value: (r) => cOf(r)!.topCategories.join(', ') },
    { key: 'behavior', title: 'Order behavior', width: 120, value: (r) => cOf(r)!.behavior },
    { key: 'deletedOn', title: 'Deleted on', width: 160, sortable: true, value: (r) => ymd(r.deletedOn), render: (r) => <Text style={{ color: colors.text, fontSize: 12 }}>{r.deletedOn}</Text> },
    { key: 'device', title: 'Last device used', width: 120, value: (r) => cOf(r)!.device },
    { key: 'reason', title: 'Delete Reason', width: 170 },
    { key: 'allow', title: 'Allow Re-registration', width: 130, value: (r) => (r.allowReRegister ? 'Yes' : 'No'), render: (r) => <Toggle value={r.allowReRegister} onChange={(v) => { userDeletes.update(r.id, (x) => ({ ...x, allowReRegister: v })); setToast(v ? `${cOf(r)!.name} can sign up again with ${cOf(r)!.phone}` : `${cOf(r)!.phone} is blocked from signing up again`); }} /> },
  ];

  const vehicles = Array.from(new Set(drivers.list.map((d) => d.vehicle)));
  return (
    <Page>
      <PageHeader title="Delete request Management" subtitle="Account deletion requests" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => (who === 'Driver' ? exportCsv(`driver-deletes-${tab.toLowerCase()}`, dCols, dRows) : exportCsv('deleted-users', uCols, uRows))} />} />
      <View style={{ maxWidth: 360 }}><Tabs tabs={['Driver', 'User'] as const} value={who} onChange={(v) => { setWho(v); setQ(''); }} /></View>
      {who === 'Driver' && <View style={{ maxWidth: 300 }}><Tabs size="sm" tabs={['Pending', 'Approved'] as const} value={tab} onChange={setTab} /></View>}
      {who === 'User' && <Note>If admin turns re-registration off, the user can't sign up again with the same phone number. If it is on, they can create a new account with it.</Note>}
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder={who === 'Driver' ? 'Search driver, phone, email or plate' : 'Search user, phone or email'} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        {who === 'Driver' ? (
          <>
            <Select compact options={['Vehicle type: All', ...vehicles]} value={veh} onChange={setVeh} />
            <Select compact options={['Gender: All', 'Male', 'Female']} value={gender} onChange={setGender} />
            <Select compact options={['Team: All', ...teams.list.map((t) => t.name)]} value={team} onChange={setTeam} />
          </>
        ) : (
          <Select compact options={['City: All', ...Array.from(new Set(customers.map((c) => c.city)))]} value={city} onChange={setCity} />
        )}
      </Row>
      {who === 'Driver' ? <DataTable columns={dCols} data={dRows} emptyText={`No ${tab.toLowerCase()} driver requests`} /> : <DataTable columns={uCols} data={uRows} emptyText="No deleted users" />}
      <ConfirmModal
        visible={!!approve}
        title="Approve delete request"
        message={approve && dOf(approve) ? `Delete ${driverName(dOf(approve)!)}'s account? They are taken off all shifts and teams${dOf(approve)!.wallet ? `, and the wallet balance of ${rs(dOf(approve)!.wallet)} must be settled first` : ''}. This cannot be undone.` : ''}
        confirmText="Approve & delete"
        danger
        onClose={() => setApprove(null)}
        onConfirm={() => {
          driverDeletes.update(approve!.id, (x) => ({ ...x, status: 'approved', deletedOn: dateNow() }));
          drivers.update(approve!.driverId, (d) => ({ ...d, active: false, online: false }));
          setToast(`${driverName(dOf(approve!)!)}'s account deleted`);
          setApprove(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
