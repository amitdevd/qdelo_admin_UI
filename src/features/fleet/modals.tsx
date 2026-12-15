import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, DateInput, ErrorText, Input, KeyValue, Row, Select, Tabs } from '@/components/ui';
import { DocList, PersonImage } from '@/components/SubAdminBits';
import { dateNum, todayStr } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { driverName, type Driver } from '@/data/drivers';
import { colors, radius } from '@/theme';

/** Page 126 */
export function DriverDocsModal({ d, onClose }: { d: Driver | null; onClose: () => void }) {
  const docs = d ? ([d.docs.pan, d.docs.aadhaarFront, d.docs.aadhaarBack, d.docs.license, d.docs.rc].filter(Boolean) as string[]) : [];
  return (
    <AppModal visible={!!d} onClose={onClose} title={`Documents · ${d ? driverName(d) : ''}`} width={720}>
      <DocList docs={docs} />
    </AppModal>
  );
}

/** Page 127 */
export function DriverBankModal({ d, onClose }: { d: Driver | null; onClose: () => void }) {
  return (
    <AppModal visible={!!d} onClose={onClose} title="Bank details" width={460}>
      {d && <KeyValue rows={[['Account holder Name', d.bank.holder], ['Bank Name', d.bank.bankName], ['Branch Name', d.bank.branch], ['Account Number', d.bank.account], ['IFSC', d.bank.ifsc]]} />}
    </AppModal>
  );
}

/** Page 120 — selfie the driver took when starting today's shift. */
export function SelfieModal({ d, onClose }: { d: Driver | null; onClose: () => void }) {
  return (
    <AppModal visible={!!d} onClose={onClose} title="Today's Selfie" width={400}>
      {d && (
        <View style={{ alignItems: 'center', gap: 12 }}>
          {d.selfieToday ? (
            <>
              <View style={{ width: 220, height: 260, borderRadius: radius.lg, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <PersonImage name={driverName(d)} uri={d.image} size={120} />
              </View>
              <Badge label="Uploaded at shift start · 09:58 AM" tone="success" icon="checkmark" />
            </>
          ) : (
            <>
              <Ionicons name="camera-outline" size={48} color={colors.textSubtle} />
              <Text style={{ color: colors.textMuted }}>No selfie uploaded today.</Text>
            </>
          )}
        </View>
      )}
    </AppModal>
  );
}

const BLOCK_TYPES = ['Temporary Block', 'Permanent Block'] as const;

/** Pages 111–112 */
export function DriverBlockModal({ d, onClose, onBlock }: { d: Driver | null; onClose: () => void; onBlock: (b: NonNullable<Driver['block']>) => void }) {
  const [type, setType] = useState<(typeof BLOCK_TYPES)[number]>('Temporary Block');
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const temp = type === 'Temporary Block';
  useEffect(() => {
    setReason('');
    setTo('');
    setErr(null);
  }, [d]);
  return (
    <AppModal visible={!!d} onClose={onClose} title={`Reason for blocking · ${d ? driverName(d) : ''}`}>
      <View style={{ gap: 14 }}>
        <Tabs size="sm" tabs={BLOCK_TYPES} value={type} onChange={setType} />
        {temp && (
          <Row gap={10}>
            <DateInput label="From" value={from} onChange={setFrom} />
            <DateInput label="To" value={to} onChange={setTo} />
          </Row>
        )}
        <Input label="Reason for block" multiline value={reason} onChangeText={setReason} />
        <ErrorText>{err}</ErrorText>
        <Button
          title="Submit"
          variant="danger"
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!reason.trim()) return setErr('Enter the reason for blocking');
            if (temp && (isNaN(dateNum(from)) || isNaN(dateNum(to)) || dateNum(to) < dateNum(from))) return setErr('Enter a valid From and To date');
            onBlock(temp ? { type: 'Temporary', reason: reason.trim(), from, to } : { type: 'Permanent', reason: reason.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}

/** Pages 113 and 129 */
export function DriverReasonModal({ title, d, onClose }: { title: string; d: Driver | null; onClose: () => void }) {
  const r = d?.block ?? d?.rejection;
  return (
    <AppModal visible={!!d} onClose={onClose} title={title}>
      {r && (
        <View style={{ gap: 10 }}>
          <Badge label={'type' in r && (r.type === 'Temporary' || r.type === 'Permanent') ? `${r.type} Block` : r.type} tone="danger" />
          {d?.block?.type === 'Temporary' && <KeyValue rows={[['From', d.block.from ?? '—'], ['To', d.block.to ?? '—']]} />}
          <Text style={{ color: colors.text, lineHeight: 21 }}>{r.reason}</Text>
        </View>
      )}
    </AppModal>
  );
}

const REJECT = ['Complete Reject', 'Document Reject'] as const;

/** Page 124 */
export function DriverRejectModal({ d, onClose, onReject }: { d: Driver | null; onClose: () => void; onReject: (r: NonNullable<Driver['rejection']>) => void }) {
  const [type, setType] = useState<(typeof REJECT)[number]>('Complete Reject');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible={!!d} onClose={onClose} title={`Rejected reason · ${d ? driverName(d) : ''}`}>
      <View style={{ gap: 12 }}>
        <Tabs size="sm" tabs={REJECT} value={type} onChange={setType} />
        <Input label="Write reason for rejection" multiline value={reason} onChangeText={setReason} />
        <ErrorText>{err}</ErrorText>
        <Button
          title="Reject"
          variant="danger"
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            if (!reason.trim()) return setErr('Write the reason for rejection');
            onReject({ type, reason: reason.trim() });
            setReason('');
          }}
        />
      </View>
    </AppModal>
  );
}

/** Page 125 — approve by assigning a team and a shift. */
export function AssignModal({ d, onClose, onAssign, approve }: { d: Driver | null; onClose: () => void; onAssign: (teamId: string, shiftId: string) => void; approve?: boolean }) {
  const { teams, shifts, drivers } = useFleet();
  const [team, setTeam] = useState<string | undefined>();
  const [shift, setShift] = useState<string | undefined>();
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setTeam(d?.teamId);
    setShift(d?.shiftId);
    setErr(null);
  }, [d]);
  const count = (teamId: string) => drivers.list.filter((x) => x.status === 'approved' && x.teamId === teamId && x.id !== d?.id).length;
  const teamLabel = (t: { id: string; name: string; maxDrivers: number }) => `${t.name} (${count(t.id)}/${t.maxDrivers})`;
  return (
    <AppModal visible={!!d} onClose={onClose} title={approve ? `Add Team · ${d ? driverName(d) : ''}` : `Team & shift · ${d ? driverName(d) : ''}`} width={460}>
      <View style={{ gap: 12 }}>
        <Select label="Select Team" options={teams.list.map(teamLabel)} value={teams.list.find((t) => t.id === team) ? teamLabel(teams.list.find((t) => t.id === team)!) : undefined} onChange={(l) => setTeam(teams.list.find((t) => teamLabel(t) === l)!.id)} />
        <Select label="Assign Shift" options={shifts.list.map((s) => `${s.name} · ${s.from}–${s.to}`)} value={shifts.list.find((s) => s.id === shift) ? `${shifts.list.find((s) => s.id === shift)!.name} · ${shifts.list.find((s) => s.id === shift)!.from}–${shifts.list.find((s) => s.id === shift)!.to}` : undefined} onChange={(l) => setShift(shifts.list.find((s) => `${s.name} · ${s.from}–${s.to}` === l)!.id)} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={approve ? 'Approve' : 'Save Changes'}
          variant={approve ? 'success' : 'primary'}
          icon={approve ? 'checkmark-circle-outline' : undefined}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!team || !shift) return setErr('Select a team and a shift');
            const t = teams.list.find((x) => x.id === team)!;
            if (count(team) >= t.maxDrivers) return setErr(`${t.name} is full (max ${t.maxDrivers} drivers)`);
            onAssign(team, shift);
          }}
        />
      </View>
    </AppModal>
  );
}
