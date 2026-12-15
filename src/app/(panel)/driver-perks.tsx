import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, ErrorText, Input, KeyValue, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Toggle, type Column } from '@/components/ui';
import { dateNum, todayStr, useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { PERK_TYPES, driverName, type Driver, type Perk } from '@/data/drivers';
import { colors } from '@/theme';

const digits = (t: string) => t.replace(/\D/g, '');
const monthsSince = (ddmmyyyy: string) => {
  const [d, m, y] = ddmmyyyy.split('/').map(Number);
  return Math.max(0, (2025 - y) * 12 + (12 - m) + (d > 15 ? 0 : 1));
};
const unitMonths = { Weeks: 0.25, Months: 1, Years: 12 } as const;

/** Pages 303–308 — Driver perks management. */
export default function DriverPerks() {
  const { areas } = useStore();
  const { perks, drivers } = useFleet();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [edit, setEdit] = useState<Perk | null>(null);
  const [del, setDel] = useState<Perk | null>(null);
  const [elig, setElig] = useState<Perk | null>(null);
  const [send, setSend] = useState<{ perk: Perk; d: Driver } | null>(null);
  const [sent, setSent] = useState<{ perk: Perk; d: Driver } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const areaName = (id: string) => areas.find((a) => a.id === id)?.areaName ?? '—';
  const eligible = (p: Perk) =>
    drivers.list.filter((d) => d.status === 'approved' && d.active && d.stats.rating >= p.rating && d.stats.delivered >= p.deliveries && monthsSince(d.joinedOn) >= p.workedN * unitMonths[p.workedUnit]);
  const livePerk = elig ? perks.list.find((p) => p.id === elig.id) ?? null : null;

  const rows = perks.list.filter((p) => {
    if (q.trim() && !p.type.toLowerCase().includes(q.trim().toLowerCase())) return false;
    const d = dateNum(p.addedOn);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  const cols: Column<Perk>[] = [
    { key: 'addedOn', title: 'Added on', width: 100 },
    { key: 'type', title: 'Perks Type', width: 200, render: (p) => <Text style={{ fontWeight: '700', color: colors.text }}>{p.type}</Text> },
    { key: 'amount', title: 'Total amount of Coupon', width: 120, render: (p) => `₹${p.amount}` },
    { key: 'rating', title: 'Ratings', width: 120, render: (p) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{p.rating}</Text><Stars value={p.rating} size={10} /></Row> },
    { key: 'worked', title: 'Working Duration', width: 120, value: (p) => `${p.workedN} ${p.workedUnit}` },
    { key: 'deliveries', title: 'Total Deliveries', width: 110 },
    { key: 'duration', title: 'Duration', width: 190, value: (p) => `${p.from} - ${p.to}` },
    { key: 'status', title: 'Status', width: 110, value: (p) => (p.active ? 'Active' : 'Inactive'), render: (p) => <Toggle value={p.active} onChange={(on) => perks.update(p.id, (x) => ({ ...x, active: on }))} /> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (p) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${p.type}`} onPress={() => setEdit(p)} />
          <CellAction icon="trash-outline" a11y={`Delete ${p.type}`} color={colors.danger} onPress={() => setDel(p)} />
        </Row>
      ),
    },
    { key: 'eligible', title: 'Eligible Drivers', width: 130, render: (p) => <Button title={`View (${eligible(p).length})`} size="sm" variant="secondary" onPress={() => setElig(p)} /> },
  ];

  return (
    <Page>
      <PageHeader title="Driver Perks Management" actions={<Button title="Add new" icon="add" onPress={() => setEdit({ id: '', addedOn: '', type: '', amount: 0, rating: 4, workedN: 1, workedUnit: 'Months', deliveries: 0, from: todayStr(), to: '', active: true, sent: {} })} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search perk type" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No perks" />

      {edit && (
        <PerkModal
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={(p) => {
            perks.save({ ...p, id: p.id || `pk${Date.now()}`, addedOn: p.addedOn || todayStr() });
            setToast(edit.id ? 'Perk updated' : 'Perk added');
            setEdit(null);
          }}
        />
      )}

      {/* Page 304 */}
      <AppModal visible={!!livePerk} onClose={() => setElig(null)} title={`Eligible Drivers · ${livePerk?.type ?? ''}`} width={880}>
        {livePerk && (
          <EligibleTable
            list={eligible(livePerk)}
            perk={livePerk}
            areaName={areaName}
            onSend={(d) => setSend({ perk: livePerk, d })}
            onView={(d) => setSent({ perk: livePerk, d })}
          />
        )}
      </AppModal>

      {send && (
        <SendCouponModal
          perk={send.perk}
          d={send.d}
          onClose={() => setSend(null)}
          onSend={(c) => {
            perks.update(send.perk.id, (x) => ({ ...x, sent: { ...x.sent, [send.d.id]: { ...c, sentOn: todayStr() } } }));
            setToast(`Coupon sent to ${driverName(send.d)}`);
            setSend(null);
          }}
        />
      )}

      {/* Page 306 */}
      <AppModal visible={!!sent} onClose={() => setSent(null)} title={`Sent coupon · ${sent ? driverName(sent.d) : ''}`} width={460}>
        {sent && sent.perk.sent[sent.d.id] && (
          <KeyValue
            rows={[
              ['Coupon Name', sent.perk.sent[sent.d.id].name],
              ['Coupon Code', sent.perk.sent[sent.d.id].code],
              ['Description', sent.perk.sent[sent.d.id].description],
              ['Sent on', sent.perk.sent[sent.d.id].sentOn],
            ]}
          />
        )}
      </AppModal>

      <ConfirmModal
        visible={!!del}
        title="Delete perk"
        message={`Delete the ${del?.type} perk? Coupons already sent stay with the drivers.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          perks.remove(del!.id);
          setToast('Perk deleted');
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function EligibleTable({ list, perk, areaName, onSend, onView }: { list: Driver[]; perk: Perk; areaName: (id: string) => string; onSend: (d: Driver) => void; onView: (d: Driver) => void }) {
  const [q, setQ] = useState('');
  const rows = list.filter((d) => !q.trim() || driverName(d).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <View style={{ gap: 12 }}>
      <SearchInput value={q} onChange={setQ} placeholder="Search driver" />
      <DataTable
        pageSize={6}
        emptyText="No driver meets this perk's rating, working duration and deliveries yet"
        columns={[
          { key: 'name', title: 'Driver Name', width: 150, value: (d: Driver) => driverName(d) },
          { key: 'area', title: 'Area name', width: 150, value: (d: Driver) => areaName(d.areaId) },
          { key: 'spent', title: 'Total Duration spent', width: 140, value: (d: Driver) => `${monthsSince(d.joinedOn)} Months` },
          { key: 'rating', title: 'Ratings', width: 110, render: (d: Driver) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{d.stats.rating.toFixed(1)}</Text><Stars value={d.stats.rating} size={10} /></Row> },
          { key: 'del', title: 'Total Deliveries done', width: 140, value: (d: Driver) => d.stats.delivered },
          {
            key: 'send', title: 'Send Coupon', width: 120,
            render: (d: Driver) => (perk.sent[d.id] ? <Button title="View" size="sm" variant="secondary" onPress={() => onView(d)} /> : <Button title="Send" size="sm" variant="success" disabled={!perk.active} onPress={() => onSend(d)} />),
          },
        ]}
        data={rows}
      />
      {!perk.active && <Badge label="This perk is inactive. Turn it on to send coupons." tone="warning" />}
    </View>
  );
}

/** Page 305 */
function SendCouponModal({ perk, d, onClose, onSend }: { perk: Perk; d: Driver; onClose: () => void; onSend: (c: { name: string; code: string; description: string }) => void }) {
  const [c, setC] = useState({ name: perk.type, code: '', description: `${perk.type} worth ₹${perk.amount}` });
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={`Send coupon · ${driverName(d)}`} width={460}>
      <View style={{ gap: 12 }}>
        <Input label="Coupon Name" value={c.name} onChangeText={(name) => setC({ ...c, name })} />
        <Input label="Coupon Code" autoCapitalize="characters" placeholder="Eg. FUEL499" value={c.code} onChangeText={(code) => setC({ ...c, code: code.toUpperCase().replace(/\s/g, '') })} />
        <Input label="Description" multiline value={c.description} onChangeText={(description) => setC({ ...c, description })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title="Send Coupon"
          icon="paper-plane-outline"
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!c.name.trim() || !/^[A-Z0-9]{4,16}$/.test(c.code)) return setErr('Enter a coupon name and a 4–16 character code');
            onSend({ name: c.name.trim(), code: c.code, description: c.description.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}

/** Pages 307 (Add) and 308 (Edit). */
function PerkModal({ initial, onClose, onSave }: { initial: Perk; onClose: () => void; onSave: (p: Perk) => void }) {
  const [p, setP] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit Perk' : 'Add new perk'} width={520}>
      <View style={{ gap: 12 }}>
        <Select label="Select type" options={PERK_TYPES} value={p.type || undefined} onChange={(type) => setP({ ...p, type })} />
        <Input label="Total Perk Amount (₹)" keyboardType="number-pad" value={p.amount ? String(p.amount) : ''} onChangeText={(t) => setP({ ...p, amount: Number(digits(t)) })} />
        <Select label="Rating (at least)" options={['1 Star', '2 Star', '3 Star', '4 Star', '5 Star']} value={`${p.rating} Star`} onChange={(r) => setP({ ...p, rating: Number(r[0]) })} />
        <Row gap={10}>
          <Input label="Worked with us" keyboardType="number-pad" value={p.workedN ? String(p.workedN) : ''} onChangeText={(t) => setP({ ...p, workedN: Number(digits(t)) })} containerStyle={{ flex: 1 }} />
          <View style={{ flex: 1 }}>
            <Select label="Unit" options={['Weeks', 'Months', 'Years']} value={p.workedUnit} onChange={(u) => setP({ ...p, workedUnit: u as Perk['workedUnit'] })} />
          </View>
        </Row>
        <Input label="Total Deliveries" keyboardType="number-pad" value={p.deliveries ? String(p.deliveries) : ''} onChangeText={(t) => setP({ ...p, deliveries: Number(digits(t)) })} />
        <Row gap={10}>
          <DateInput label="Duration From" value={p.from} onChange={(from) => setP({ ...p, from })} />
          <DateInput label="To" value={p.to} onChange={(to) => setP({ ...p, to })} />
        </Row>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'center' }}>
          <Button title="Cancel" variant="ghost" onPress={onClose} />
          <Button
            title={initial.id ? 'Save Changes' : 'Add Perk'}
            style={{ minWidth: 160 }}
            onPress={() => {
              if (!p.type) return setErr('Select the perk type');
              if (!(p.amount > 0) || !(p.workedN > 0) || !(p.deliveries > 0)) return setErr('Enter amount, working duration and deliveries');
              if (isNaN(dateNum(p.from)) || isNaN(dateNum(p.to)) || dateNum(p.to) < dateNum(p.from)) return setErr('Enter a valid duration (To after From)');
              onSave(p);
            }}
          />
        </Row>
      </View>
    </AppModal>
  );
}
