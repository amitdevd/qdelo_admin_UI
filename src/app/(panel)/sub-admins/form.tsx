import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, ErrorText, Grid, Input, Page, PageHeader, Row, SectionTitle, Select, SuccessModal } from '@/components/ui';
import { AccessTable, PersonImage } from '@/components/SubAdminBits';
import { ACCESS_MODULES, todayStr, useStore, type SubAdmin } from '@/context/store';
import { pickFile } from '@/utils/pickFile';
import { isEmail, passwordProblem } from '@/utils/validate';
import { colors, radius } from '@/theme';

const blank = (): SubAdmin => ({
  id: '',
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  areaIds: [],
  addedOn: todayStr(),
  active: true,
  documents: [],
  access: ACCESS_MODULES.map((module) => ({ module, view: false, action: false })),
});

/** Pages 14 (Add Sub-Admin) and 15 (Edit Sub-Admin). */
export default function SubAdminForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { subAdmins, areas, saveSubAdmin } = useStore();
  const existing = id ? subAdmins.find((s) => s.id === id) : undefined;
  const editing = !!existing;

  const [s, setS] = useState<SubAdmin>(() => existing ?? blank());
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [done, setDone] = useState<string | null>(null);
  const set = (patch: Partial<SubAdmin>) => setS((x) => ({ ...x, ...patch }));

  const areaNames = areas.map((a) => a.areaName);
  const selectedNames = s.areaIds.map((aid) => areas.find((a) => a.id === aid)?.areaName).filter(Boolean) as string[];

  const uploadDoc = async (slot: number) => {
    const f = await pickFile();
    const name = f?.name ?? `Document ${String(slot + 1).padStart(2, '0')}.pdf`;
    const docs = [...s.documents];
    docs[slot] = name;
    set({ documents: docs });
  };

  const submit = () => {
    const e: Record<string, string | null> = {};
    if (!s.firstName.trim()) e.firstName = 'Enter first name';
    if (!s.lastName.trim()) e.lastName = 'Enter last name';
    if (!/^\d{10}$/.test(s.phone)) e.phone = 'Enter a 10-digit phone number';
    if (!isEmail(s.email)) e.email = 'Enter a valid mail id';
    else if (subAdmins.some((x) => x.email.toLowerCase() === s.email.trim().toLowerCase() && x.id !== s.id)) e.email = 'This mail id is already used by another sub-admin';
    if (!s.areaIds.length) e.area = 'Select at least one geo-fence area';
    if (!editing || pw || pw2) {
      e.pw = passwordProblem(pw);
      e.pw2 = pw !== pw2 ? 'Passwords do not match' : null;
    }
    if (!s.access.some((a) => a.view)) e.access = 'Give access to at least one module';
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    // Replace with the create / update sub-admin API (send the password only when it changed).
    const id = s.id || String(21000 + Math.floor(Math.random() * 9000));
    saveSubAdmin({ ...s, id, email: s.email.trim(), firstName: s.firstName.trim(), lastName: s.lastName.trim() });
    setDone(editing ? 'Changes saved successfully' : 'Sub-admin added successfully');
  };

  return (
    <Page>
      <PageHeader title={editing ? 'Edit Sub-Admin' : 'Add Sub-Admin'} subtitle={editing ? `Sub-admin Id ${s.id}` : 'Create a login for a sub-admin and choose what they can access'} onBack={() => router.back()} />
      {id && !existing && <Text style={{ color: colors.danger }}>Sub-admin {id} was not found. You are adding a new one.</Text>}

      <Card style={{ gap: 16 }}>
        <Row gap={16}>
          <Pressable
            onPress={async () => {
              const f = await pickFile('image/*');
              if (f) set({ image: f.uri });
            }}
            style={{ alignItems: 'center', gap: 6 }}
          >
            {s.image || s.firstName ? (
              <PersonImage name={`${s.firstName || '?'} ${s.lastName}`} uri={s.image} size={84} />
            ) : (
              <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandTint }}>
                <Ionicons name="camera-outline" size={26} color={colors.brand} />
              </View>
            )}
            <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload profile image</Text>
          </Pressable>
        </Row>

        <Grid min={260}>
          <View style={{ gap: 6 }}>
            <Input label="First Name" placeholder="First name" value={s.firstName} onChangeText={(firstName) => set({ firstName })} />
            <ErrorText>{err.firstName}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Input label="Last Name" placeholder="Last name" value={s.lastName} onChangeText={(lastName) => set({ lastName })} />
            <ErrorText>{err.lastName}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Input label="Phone Number" icon="call-outline" placeholder="10-digit number" keyboardType="phone-pad" maxLength={10} value={s.phone} onChangeText={(t) => set({ phone: t.replace(/\D/g, '') })} />
            <ErrorText>{err.phone}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Input label="Mail Id" icon="mail-outline" placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" value={s.email} onChangeText={(email) => set({ email })} />
            <ErrorText>{err.email}</ErrorText>
          </View>
        </Grid>

        <View style={{ gap: 6, maxWidth: 540 }}>
          <Select
            label="Select geo-fence area"
            multi
            options={areaNames}
            values={selectedNames}
            placeholder="Select"
            onChangeMulti={(names) => set({ areaIds: areas.filter((a) => names.includes(a.areaName)).map((a) => a.id) })}
          />
          <ErrorText>{err.area}</ErrorText>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Upload documents</Text>
          <Row gap={14} wrap>
            {[0, 1].map((slot) => {
              const name = s.documents[slot];
              return (
                <Pressable key={slot} onPress={() => uploadDoc(slot)} style={({ hovered }: any) => [{ width: 180, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderStyle: name ? 'solid' : 'dashed', borderColor: name ? colors.success : hovered ? colors.brand : colors.borderStrong, backgroundColor: name ? colors.successSoft : colors.brandTint, alignItems: 'center', gap: 6 }]}>
                  <Ionicons name={name ? 'document-text' : 'cloud-upload-outline'} size={26} color={name ? colors.success : colors.brand} />
                  <Text style={{ fontWeight: '700', fontSize: 12, color: colors.text }}>Document {String(slot + 1).padStart(2, '0')}</Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>
                    {name ?? 'Tap to upload'}
                  </Text>
                </Pressable>
              );
            })}
          </Row>
        </View>

        <Grid min={260}>
          <View style={{ gap: 6 }}>
            <Input label={editing ? 'Password (leave blank to keep)' : 'Password'} icon="lock-closed-outline" placeholder="8+ characters, letters and numbers" secure value={pw} onChangeText={setPw} />
            <ErrorText>{err.pw}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Input label="Confirm Password" icon="lock-closed-outline" placeholder="Re-enter password" secure value={pw2} onChangeText={setPw2} />
            <ErrorText>{err.pw2}</ErrorText>
          </View>
        </Grid>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Access Module" subtitle="View = can open the module. Action = can add, edit, block or delete in it." />
        <AccessTable access={s.access} onChange={(access) => set({ access })} />
        <ErrorText>{err.access}</ErrorText>
      </Card>

      <Row style={{ justifyContent: 'center' }}>
        <Button title="Cancel" variant="ghost" size="lg" onPress={() => router.back()} style={{ minWidth: 140 }} />
        <Button title={editing ? 'Save Changes' : 'Submit'} size="lg" onPress={submit} style={{ minWidth: 200 }} />
      </Row>

      <SuccessModal
        message={done}
        onClose={() => {
          setDone(null);
          router.replace('/sub-admins');
        }}
      />
    </Page>
  );
}
