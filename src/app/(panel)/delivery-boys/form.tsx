import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, ErrorText, Grid, Input, Page, PageHeader, Row, SectionTitle, Select, SuccessModal, Tabs } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { todayStr, useStore } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { SERVICES, VEHICLES, type Driver } from '@/data/drivers';
import { pickFile } from '@/utils/pickFile';
import { isEmail, passwordProblem } from '@/utils/validate';
import { colors, radius } from '@/theme';

const DOCS: { key: keyof Driver['docs']; label: string }[] = [
  { key: 'pan', label: 'Pan Card' },
  { key: 'aadhaarFront', label: 'Aadhar Card · Front' },
  { key: 'aadhaarBack', label: 'Aadhar Card · Back' },
  { key: 'license', label: 'Driving License' },
  { key: 'rc', label: 'Vehicle RC' },
];

/** Pages 121 (Add new driver) and 122 (Edit driver). */
export default function DriverForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { areas } = useStore();
  const { drivers, teams, shifts } = useFleet();
  const existing = id ? drivers.list.find((d) => d.id === id) : undefined;
  const editing = !!existing;

  const [d, setD] = useState({
    image: existing?.image,
    first: existing?.first ?? '',
    last: existing?.last ?? '',
    phone: existing?.phone.replace(/^\+91-?/, '') ?? '',
    emergency: existing?.emergency.replace(/^\+91-?/, '') ?? '',
    email: existing?.email ?? '',
    gender: existing?.gender ?? ('Male' as Driver['gender']),
    areaId: existing?.areaId ?? '',
    vehicle: existing?.vehicle ?? '',
    service: existing?.service ?? '',
    plate: existing?.plate ?? '',
    teamId: existing?.teamId,
    shiftId: existing?.shiftId,
  });
  const [docs, setDocs] = useState<Driver['docs']>(existing?.docs ?? {});
  const [bank, setBank] = useState(existing?.bank ?? { holder: '', bankName: '', branch: '', account: '', ifsc: '' });
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [done, setDone] = useState<string | null>(null);
  const set = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));

  const submit = () => {
    const phoneTaken = drivers.list.some((x) => x.phone.endsWith(d.phone) && x.id !== existing?.id);
    const e: Record<string, string | null> = {
      first: d.first.trim() ? null : 'Enter first name',
      last: d.last.trim() ? null : 'Enter last name',
      phone: !/^\d{10}$/.test(d.phone) ? 'Enter a 10-digit phone number' : phoneTaken ? 'A driver with this number already exists' : null,
      emergency: !/^\d{10}$/.test(d.emergency) ? 'Enter a 10-digit emergency number' : d.emergency === d.phone ? 'Emergency number must be different' : null,
      email: isEmail(d.email) ? null : 'Enter a valid mail id',
      area: d.areaId ? null : 'Select the geo-fence area',
      docs: DOCS.every((x) => docs[x.key]) ? null : 'Upload all 5 documents',
      vehicle: d.vehicle && d.service ? null : 'Select vehicle type and service',
      plate: /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{3,4}$/.test(d.plate) ? null : 'Plate number should look like UP16AB8790',
      bank: bank.holder.trim() && bank.bankName.trim() && bank.branch.trim() ? null : 'Enter account holder, bank and branch name',
      account: /^\d{9,18}$/.test(bank.account) ? null : 'Account number must be 9–18 digits',
      ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(bank.ifsc) ? null : 'IFSC must look like SBIN0001234',
    };
    if (!editing || pw || pw2) {
      e.pw = passwordProblem(pw);
      e.pw2 = pw !== pw2 ? 'Passwords do not match' : null;
    }
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    const base: Driver =
      existing ?? {
        id: `D${Date.now().toString().slice(-5)}`, status: 'approved', joinedOn: todayStr(), first: '', last: '', phone: '', emergency: '', email: '', gender: 'Male', areaId: '',
        docs: {}, vehicle: '', service: '', plate: '', stats: { delivered: 0, rejected: 0, avgMins: 0, rating: 0, revenue: 0, commission: 0, tips: 0 },
        online: false, active: true, wallet: 0, walletTxns: [], warnings: [], bank, selfieToday: false,
      };
    // Replace with the create / update driver API (send the password only when it changed).
    drivers.save({ ...base, ...d, first: d.first.trim(), last: d.last.trim(), phone: `+91-${d.phone}`, emergency: `+91-${d.emergency}`, email: d.email.trim(), docs, bank });
    setDone(editing ? 'Changes saved successfully' : 'Driver added successfully');
  };

  const f = (node: React.ReactNode, k: string) => (
    <View style={{ gap: 6 }}>
      {node}
      <ErrorText>{err[k]}</ErrorText>
    </View>
  );

  return (
    <Page>
      <PageHeader title={editing ? 'Edit driver' : 'Add new driver'} subtitle={editing ? existing!.id : undefined} onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Pressable onPress={async () => { const p = await pickFile('image/*'); if (p) set({ image: p.uri }); }} style={{ alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
          <PersonImage name={`${d.first || '?'} ${d.last}`} uri={d.image} size={80} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>{editing ? 'Change profile image' : 'Upload profile image'}</Text>
        </Pressable>
        <Grid min={260}>
          {f(<Input label="First Name" value={d.first} onChangeText={(first) => set({ first })} />, 'first')}
          {f(<Input label="Last Name" value={d.last} onChangeText={(last) => set({ last })} />, 'last')}
          {f(<Input label="Phone Number" icon="call-outline" keyboardType="phone-pad" maxLength={10} value={d.phone} onChangeText={(t) => set({ phone: t.replace(/\D/g, '') })} />, 'phone')}
          {f(<Input label="Emergency Number" icon="alert-circle-outline" keyboardType="phone-pad" maxLength={10} value={d.emergency} onChangeText={(t) => set({ emergency: t.replace(/\D/g, '') })} />, 'emergency')}
          {f(<Input label="Mail Id" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={d.email} onChangeText={(email) => set({ email })} />, 'email')}
          {f(<Select label="Geo-fence area" options={areas.map((a) => a.areaName)} value={areas.find((a) => a.id === d.areaId)?.areaName} onChange={(n) => set({ areaId: areas.find((a) => a.areaName === n)!.id })} />, 'area')}
          {f(<Input label={editing ? 'Password (leave blank to keep)' : 'Password'} secure icon="lock-closed-outline" value={pw} onChangeText={setPw} />, 'pw')}
          {f(<Input label="Confirm Password" secure icon="lock-closed-outline" value={pw2} onChangeText={setPw2} />, 'pw2')}
        </Grid>
        <View style={{ gap: 6, maxWidth: 280 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Select Gender</Text>
          <Tabs size="sm" tabs={['Male', 'Female'] as const} value={d.gender} onChange={(gender) => set({ gender })} />
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title={editing ? 'Uploaded documents' : 'Upload documents'} />
        <Row gap={12} wrap>
          {DOCS.map((x) => {
            const name = docs[x.key];
            return (
              <Pressable
                key={x.key}
                onPress={async () => { const p = await pickFile(); setDocs({ ...docs, [x.key]: p?.name ?? `${x.label}.jpg` }); }}
                style={({ hovered }: any) => [{ width: 170, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderStyle: name ? 'solid' : 'dashed', borderColor: name ? colors.success : hovered ? colors.brand : colors.borderStrong, backgroundColor: name ? colors.successSoft : colors.brandTint, alignItems: 'center', gap: 4 }]}
              >
                <Ionicons name={name ? 'document-text' : 'cloud-upload-outline'} size={24} color={name ? colors.success : colors.brand} />
                <Text style={{ fontWeight: '700', fontSize: 12, color: colors.text, textAlign: 'center' }}>{x.label}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>{name ?? 'Tap to upload'}</Text>
              </Pressable>
            );
          })}
        </Row>
        <ErrorText>{err.docs}</ErrorText>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Vehicle" />
        <Grid min={240}>
          <Select label="Select vehicle type" options={VEHICLES} value={d.vehicle || undefined} onChange={(vehicle) => set({ vehicle })} />
          <Select label="Select Service" options={SERVICES} value={d.service || undefined} onChange={(service) => set({ service })} />
          {f(<Input label="Vehicle plate no." autoCapitalize="characters" placeholder="UP16AB8790" value={d.plate} onChangeText={(t) => set({ plate: t.toUpperCase().replace(/[^A-Z0-9]/g, '') })} />, 'plate')}
          {editing && <Select label="Assigned Team" options={teams.list.map((t) => t.name)} value={teams.list.find((t) => t.id === d.teamId)?.name} onChange={(n) => set({ teamId: teams.list.find((t) => t.name === n)!.id })} />}
          {editing && <Select label="Assigned Timing" options={shifts.list.map((s) => `${s.from} - ${s.to}`)} value={shifts.list.find((s) => s.id === d.shiftId) ? `${shifts.list.find((s) => s.id === d.shiftId)!.from} - ${shifts.list.find((s) => s.id === d.shiftId)!.to}` : undefined} onChange={(l) => set({ shiftId: shifts.list.find((s) => `${s.from} - ${s.to}` === l)!.id })} />}
        </Grid>
        <ErrorText>{err.vehicle}</ErrorText>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Bank details" />
        <Grid min={240}>
          <Input label="Account holder Name" value={bank.holder} onChangeText={(holder) => setBank({ ...bank, holder })} />
          <Input label="Bank Name" value={bank.bankName} onChangeText={(bankName) => setBank({ ...bank, bankName })} />
          <Input label="Branch Name" value={bank.branch} onChangeText={(branch) => setBank({ ...bank, branch })} />
          <Input label="Account Number" keyboardType="number-pad" value={bank.account} onChangeText={(t) => setBank({ ...bank, account: t.replace(/\D/g, '') })} />
          <Input label="IFSC Code" autoCapitalize="characters" value={bank.ifsc} onChangeText={(t) => setBank({ ...bank, ifsc: t.toUpperCase().replace(/\s/g, '') })} />
        </Grid>
        <ErrorText>{err.bank || err.account || err.ifsc}</ErrorText>
      </Card>

      {Object.values(err).some(Boolean) && <Text style={{ color: colors.danger, textAlign: 'center' }}>Please fix the highlighted fields above.</Text>}
      <Row style={{ justifyContent: 'center' }}>
        <Button title="Cancel" variant="ghost" size="lg" style={{ minWidth: 140 }} onPress={() => router.back()} />
        <Button title={editing ? 'Save Changes' : 'Add Driver'} size="lg" style={{ minWidth: 200 }} onPress={submit} />
      </Row>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/delivery-boys'); }} />
    </Page>
  );
}
