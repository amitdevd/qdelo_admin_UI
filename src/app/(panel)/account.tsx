import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, ErrorText, Input, KeyValue, Page, PageHeader, Row, SuccessModal, Tabs } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore, type Profile } from '@/context/store';
import { pickFile } from '@/utils/pickFile';
import { isEmail, passwordProblem } from '@/utils/validate';
import { colors } from '@/theme';

const TABS = ['Account Settings', 'Change Password'] as const;

/** Pages 324–325 — Settings: Account Settings and Change Password. */
export default function Account() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Account Settings');
  return (
    <Page>
      <PageHeader title="Settings" />
      <View style={{ maxWidth: 420 }}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      {tab === 'Account Settings' ? <AccountSettings /> : <ChangePassword onDone={() => setTab('Account Settings')} />}
    </Page>
  );
}

function AccountSettings() {
  const { profile, setProfile } = useStore();
  const [editing, setEditing] = useState(false);
  const [p, setP] = useState<Profile>(profile);
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [toast, setToast] = useState<string | null>(null);

  const save = () => {
    const e = {
      name: p.name.trim() ? null : 'Enter your name',
      phone: p.phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a valid phone number',
      email: isEmail(p.email) ? null : 'Enter a valid mail id',
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    // Replace with the update-profile API.
    setProfile({ ...p, name: p.name.trim(), phone: p.phone.trim(), email: p.email.trim() });
    setEditing(false);
    setToast('Profile updated successfully');
  };

  return (
    <Card style={{ gap: 18, maxWidth: 640 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>Account Settings</Text>
        {!editing && <Button title="Edit" icon="create-outline" variant="outline" size="sm" onPress={() => { setP(profile); setEditing(true); }} />}
      </Row>
      <Row gap={16}>
        <PersonImage name={editing ? p.name || profile.name : profile.name} uri={editing ? p.image : profile.image} size={80} />
        {editing && (
          <Pressable
            onPress={async () => {
              const f = await pickFile('image/*');
              if (f) setP((x) => ({ ...x, image: f.uri }));
            }}
          >
            <Text style={{ color: colors.brand, fontWeight: '700' }}>Change profile picture</Text>
          </Pressable>
        )}
      </Row>
      {editing ? (
        <View style={{ gap: 12 }}>
          <Input label="Name" value={p.name} onChangeText={(name) => setP({ ...p, name })} />
          <ErrorText>{err.name}</ErrorText>
          <Input label="Phone Number" icon="call-outline" keyboardType="phone-pad" value={p.phone} onChangeText={(phone) => setP({ ...p, phone })} />
          <ErrorText>{err.phone}</ErrorText>
          <Input label="Mail Id" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={p.email} onChangeText={(email) => setP({ ...p, email })} />
          <ErrorText>{err.email}</ErrorText>
          <Row style={{ justifyContent: 'flex-end' }}>
            <Button title="Cancel" variant="ghost" onPress={() => setEditing(false)} />
            <Button title="Save Changes" onPress={save} />
          </Row>
        </View>
      ) : (
        <KeyValue rows={[['Name', profile.name], ['Phone Number', profile.phone], ['Mail Id', profile.email]]} />
      )}
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Card>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [oldPw, setOld] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [toast, setToast] = useState<string | null>(null);

  const save = () => {
    const e = {
      old: oldPw ? null : 'Enter your old password',
      pw: passwordProblem(pw) ?? (pw === oldPw ? 'New password must be different from the old one' : null),
      pw2: pw !== pw2 ? 'Passwords do not match' : null,
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    // Replace with the change-password API (it should verify the old password).
    setToast('Password changed successfully');
  };

  const clear = () => {
    setOld('');
    setPw('');
    setPw2('');
    setErr({});
  };

  return (
    <Card style={{ gap: 12, maxWidth: 520 }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 4 }}>Change password</Text>
      <Input label="Enter your old password*" secure icon="lock-closed-outline" value={oldPw} onChangeText={setOld} />
      <ErrorText>{err.old}</ErrorText>
      <Input label="Enter your new password*" secure icon="lock-closed-outline" value={pw} onChangeText={setPw} />
      <ErrorText>{err.pw}</ErrorText>
      <Input label="Re-enter your new password*" secure icon="lock-closed-outline" value={pw2} onChangeText={setPw2} onSubmitEditing={save} />
      <ErrorText>{err.pw2}</ErrorText>
      <Row style={{ marginTop: 6 }}>
        <Button title="Save Password" onPress={save} />
        <Button title="Cancel" variant="ghost" onPress={() => { clear(); onDone(); }} />
      </Row>
      <SuccessModal
        message={toast}
        onClose={() => {
          setToast(null);
          clear();
          onDone();
        }}
      />
    </Card>
  );
}
