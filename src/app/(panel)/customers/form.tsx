import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, Card, ErrorText, Grid, Input, OtpInput, Page, PageHeader, Row, Select, SuccessModal } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { todayStr, useStore } from '@/context/store';
import { CITIES, DIETS, type Customer } from '@/data/customers';
import { pickFile } from '@/utils/pickFile';
import { isEmail } from '@/utils/validate';
import { colors } from '@/theme';

/** Page 26 — Add Customer (also used to edit). */
export default function CustomerForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { customers, saveCustomer } = useStore();
  const existing = id ? customers.find((c) => c.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone.replace(/^\+91-?/, '') ?? '');
  const [verified, setVerified] = useState(existing?.phoneVerified ?? false);
  const [alt, setAlt] = useState(existing?.altPhone ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [city, setCity] = useState<string | undefined>(existing?.city);
  const [diet, setDiet] = useState<string[]>(existing?.diet ?? []);
  const [note, setNote] = useState(existing?.notes ?? '');
  const [image, setImage] = useState(existing?.image);
  const [otpOpen, setOtpOpen] = useState(false);
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [done, setDone] = useState<string | null>(null);

  const phoneOk = /^\d{10}$/.test(phone);

  const submit = () => {
    const e = {
      name: name.trim().length >= 2 ? null : 'Enter the full name',
      phone: !phoneOk ? 'Enter a 10-digit phone number' : customers.some((c) => c.phone.replace(/\D/g, '').endsWith(phone) && c.id !== existing?.id) ? 'A customer with this number already exists' : null,
      alt: alt && !/^\d{10}$/.test(alt) ? 'Alternate number must be 10 digits' : alt && alt === phone ? 'Use a different number' : null,
      email: email && !isEmail(email) ? 'Enter a valid mail id' : null,
      city: city ? null : 'Select a city',
      diet: diet.length ? null : 'Select at least one dietary preference',
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    const base: Customer = existing ?? {
      id: `C${Date.now().toString().slice(-6)}`, joinedOn: todayStr(), name: '', phone: '', phoneVerified: false, email: '', emailVerified: false, diet: [], city: '',
      addresses: [], plans: [], topCategories: [], orderCount: 0, pastOrders: [], cancelledOrders: [], behavior: 'Regular', lastActive: '—', device: '—',
      wallet: 0, walletTxns: [], cart: [], cartNotices: {}, notices: [], notes: '', active: true, coupons: [],
    };
    // Replace with the create / update customer API.
    saveCustomer({ ...base, name: name.trim(), phone: `+91-${phone}`, phoneVerified: verified, altPhone: alt || undefined, email: email.trim(), city: city!, diet, notes: note.trim(), image });
    setDone(existing ? 'Customer updated successfully' : 'Customer added successfully');
  };

  return (
    <Page>
      <PageHeader title={existing ? 'Edit Customer' : 'Add Customer'} subtitle={existing ? `${existing.id} · joined ${existing.joinedOn}` : undefined} onBack={() => router.back()} />
      <Card style={{ gap: 16, maxWidth: 860 }}>
        <Pressable
          onPress={async () => {
            const f = await pickFile('image/*');
            if (f) setImage(f.uri);
          }}
          style={{ alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
        >
          {image || name ? (
            <PersonImage name={name || '?'} uri={image} size={84} />
          ) : (
            <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandTint }}>
              <Ionicons name="camera-outline" size={26} color={colors.brand} />
            </View>
          )}
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload profile image</Text>
        </Pressable>

        <View style={{ gap: 6 }}>
          <Input label="Full Name" placeholder="Customer's full name" value={name} onChangeText={setName} />
          <ErrorText>{err.name}</ErrorText>
        </View>

        <Grid min={300}>
          <View style={{ gap: 6 }}>
            <Input
              label="Phone Number"
              icon="call-outline"
              placeholder="10-digit number"
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={(t) => {
                setPhone(t.replace(/\D/g, ''));
                setVerified(false);
              }}
              right={
                verified ? (
                  <Badge label="Verified" tone="success" icon="checkmark" />
                ) : (
                  <Pressable disabled={!phoneOk} onPress={() => setOtpOpen(true)} hitSlop={6}>
                    <Text style={{ color: phoneOk ? colors.brand : colors.textSubtle, fontWeight: '800' }}>Verify</Text>
                  </Pressable>
                )
              }
            />
            <ErrorText>{err.phone}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Input label="Alternate Phone Number" icon="call-outline" placeholder="Optional" keyboardType="phone-pad" maxLength={10} value={alt} onChangeText={(t) => setAlt(t.replace(/\D/g, ''))} />
            <ErrorText>{err.alt}</ErrorText>
          </View>
        </Grid>

        <View style={{ gap: 6 }}>
          <Input label="Mail Id" icon="mail-outline" placeholder="Optional" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <ErrorText>{err.email}</ErrorText>
        </View>

        <Grid min={300}>
          <View style={{ gap: 6 }}>
            <Select label="Select City" options={CITIES} value={city} onChange={setCity} />
            <ErrorText>{err.city}</ErrorText>
          </View>
          <View style={{ gap: 6 }}>
            <Select label="Select Dietary Preferences" multi options={DIETS} values={diet} onChangeMulti={setDiet} />
            <ErrorText>{err.diet}</ErrorText>
          </View>
        </Grid>

        <Input label="Any Note" multiline placeholder="Optional note for admins" value={note} onChangeText={setNote} />

        <Row style={{ justifyContent: 'center' }}>
          <Button title="Cancel" variant="ghost" size="lg" onPress={() => router.back()} style={{ minWidth: 140 }} />
          <Button title={existing ? 'Save Changes' : 'Add Customer'} size="lg" onPress={submit} style={{ minWidth: 200 }} />
        </Row>
      </Card>

      <AppModal visible={otpOpen} onClose={() => setOtpOpen(false)} title="Verify phone number" width={440}>
        <View style={{ gap: 16 }}>
          <Text style={{ color: colors.textMuted }}>A 6-digit OTP has been sent to +91-{phone}.</Text>
          <OtpInput onChange={setOtp} />
          <Button
            title="Verify"
            disabled={otp.length !== 6}
            style={{ alignSelf: 'center', minWidth: 160 }}
            onPress={() => {
              // Replace with send / verify OTP API.
              setVerified(true);
              setOtpOpen(false);
            }}
          />
        </View>
      </AppModal>

      <SuccessModal
        message={done}
        onClose={() => {
          setDone(null);
          router.replace('/customers');
        }}
      />
    </Page>
  );
}
