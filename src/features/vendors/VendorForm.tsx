import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, Card, ErrorText, Grid, Input, OtpInput, Page, PageHeader, Row, SectionTitle, Select, SuccessModal, Tabs } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { todayStr, useStore } from '@/context/store';
import { DEFAULT_CHARGES, DELIVERY_OPTIONS, defaultTimings, type Charges, type DeliveryOption, type Vendor, type VendorKind } from '@/data/vendors';
import { CITIES, DIETS } from '@/data/customers';
import { pickFile } from '@/utils/pickFile';
import { isEmail, passwordProblem } from '@/utils/validate';
import { ChargesFields, chargesProblem } from './modals';
import { colors, radius } from '@/theme';

const YES_NO = ['Yes', 'No'] as const;

/** Restaurant pages 54 (Add) and 55 (Edit). Reused for grocery and pharmacy stores. */
export function VendorForm({ kind, noun, basePath }: { kind: VendorKind; noun: string; basePath: string }) {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { vendors, areas, saveVendor, drugTypes } = useStore();
  const isRest = kind === 'restaurant';
  const isPharma = kind === 'pharmacy';
  const existing = id ? vendors.find((v) => v.id === id) : undefined;
  const editing = !!existing;

  const [owner, setOwner] = useState(existing?.owner ?? { first: '', last: '', phone: '', email: '', phoneVerified: false });
  const [store, setStore] = useState(existing?.store ?? { name: '', phone: '', email: '', address1: '', address2: '', city: '' });
  const [areaId, setAreaId] = useState(existing?.areaId ?? '');
  const [diet, setDiet] = useState<string[]>(existing?.diet ?? []);
  const [minOrder, setMinOrder] = useState(existing ? String(existing.minOrder) : '');
  const [takeAway, setTakeAway] = useState<'Yes' | 'No'>(existing?.takeAway === false ? 'No' : 'Yes');
  const [delivery, setDelivery] = useState<DeliveryOption>(existing?.delivery ?? 'In-house delivery');
  const [ownerDocs, setOwnerDocs] = useState<string[]>(existing?.ownerDocs ?? []);
  const [storeDocs, setStoreDocs] = useState<string[]>(existing?.storeDocs ?? []);
  const [bank, setBank] = useState(existing?.bank ?? { bankName: '', holder: '', account: '', ifsc: '', branch: '' });
  const [confirmAcc, setConfirmAcc] = useState(existing?.bank.account ?? '');
  const [charges, setCharges] = useState<Charges>(existing?.charges ?? DEFAULT_CHARGES);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [otpOpen, setOtpOpen] = useState(false);
  const [otp, setOtp] = useState('');
  const [secs, setSecs] = useState(60);
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!otpOpen) return;
    setSecs(60);
    const t = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [otpOpen]);

  const phoneDigits = owner.phone.replace(/\D/g, '').slice(-10);

  const addDoc = async (list: string[], set: (l: string[]) => void, slot?: number) => {
    const f = await pickFile();
    const name = f?.name ?? `Document ${String((slot ?? list.length) + 1).padStart(2, '0')}.pdf`;
    const next = [...list];
    if (slot !== undefined) next[slot] = name;
    else next.push(name);
    set(next);
  };

  const submit = () => {
    const e: Record<string, string | null> = {
      first: owner.first.trim() ? null : 'Enter first name',
      last: owner.last.trim() ? null : 'Enter last name',
      phone: phoneDigits.length === 10 ? null : 'Enter a 10-digit phone number',
      email: isEmail(owner.email) ? null : 'Enter a valid mail id',
      area: areaId ? null : 'Select the geo-fence area',
      store: store.name.trim() ? null : `Enter the ${noun.toLowerCase()} name`,
      address: store.address1.trim() ? null : 'Enter address line 01',
      city: store.city ? null : 'Select a city',
      sphone: store.phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a valid phone number',
      diet: diet.length ? null : isPharma ? 'Select at least one drug type' : 'Select at least one dietary preference',
      min: Number(minOrder) >= 0 && minOrder !== '' ? null : 'Enter the minimum order value',
      ownerDocs: ownerDocs.filter(Boolean).length >= 2 ? null : "Upload both owner's documents",
      storeDocs: storeDocs.length ? null : 'Upload at least one store document',
      bankName: bank.bankName.trim() && bank.holder.trim() ? null : 'Enter bank name and account holder name',
      account: /^\d{9,18}$/.test(bank.account) ? (bank.account === confirmAcc ? null : 'Account numbers do not match') : 'Account number must be 9–18 digits',
      ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(bank.ifsc) ? null : 'IFSC must look like SBIN0001234',
      charges: chargesProblem(charges),
    };
    if (!editing || pw || pw2) {
      e.pw = passwordProblem(pw);
      e.pw2 = pw !== pw2 ? 'Passwords do not match' : null;
    }
    setErr(e);
    if (Object.values(e).some(Boolean)) return;

    const base: Vendor =
      existing ??
      ({
        id: `${kind[0].toUpperCase()}${Date.now().toString().slice(-5)}`,
        kind,
        status: 'approved',
        joinedOn: todayStr(),
        stats: { staff: 0, coupons: 0, offers: 0, orders: 0, takeAwayOrders: 0, revenue: 0, commission: 0, rating: 0 },
        available: true,
        timings: defaultTimings(),
        branches: [],
        categories: [],
        items: [],
        addons: [],
        subCategories: [],
        products: [],
      } as unknown as Vendor);
    // Replace with the create / update vendor API (send the password only when it changed).
    saveVendor({
      ...base,
      areaId,
      owner: { ...owner, first: owner.first.trim(), last: owner.last.trim(), phone: `+91-${phoneDigits}`, email: owner.email.trim() },
      store: { ...store, name: store.name.trim() },
      diet,
      minOrder: Number(minOrder),
      takeAway: isRest && takeAway === 'Yes',
      delivery,
      ownerDocs: ownerDocs.filter(Boolean),
      storeDocs,
      bank: { ...bank, branch: bank.branch || store.city },
      charges,
    });
    setDone(editing ? 'Changes saved successfully' : `${noun} added successfully`);
  };

  const DocSlot = ({ label, name, onPress }: { label: string; name?: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={({ hovered }: any) => [{ width: 170, padding: 12, borderRadius: radius.md, borderWidth: 1.5, borderStyle: name ? 'solid' : 'dashed', borderColor: name ? colors.success : hovered ? colors.brand : colors.borderStrong, backgroundColor: name ? colors.successSoft : colors.brandTint, alignItems: 'center', gap: 4 }]}>
      <Ionicons name={name ? 'document-text' : 'cloud-upload-outline'} size={24} color={name ? colors.success : colors.brand} />
      <Text style={{ fontWeight: '700', fontSize: 12, color: colors.text }}>{label}</Text>
      <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>
        {name ?? 'Tap to upload'}
      </Text>
    </Pressable>
  );

  const field = (node: React.ReactNode, key: string) => (
    <View style={{ gap: 6 }}>
      {node}
      <ErrorText>{err[key]}</ErrorText>
    </View>
  );

  return (
    <Page>
      <PageHeader title={editing ? `Edit ${noun}` : `Add ${noun}`} subtitle={editing ? `${existing!.store.name} · ${existing!.id}` : undefined} onBack={() => router.back()} />

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Personal info" />
        <Pressable
          onPress={async () => {
            const f = await pickFile('image/*');
            if (f) setOwner({ ...owner, image: f.uri });
          }}
          style={{ alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
        >
          <PersonImage name={`${owner.first || '?'} ${owner.last}`} uri={owner.image} size={80} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload profile image</Text>
        </Pressable>
        <Grid min={280}>
          {field(<Input label="First Name" value={owner.first} onChangeText={(first) => setOwner({ ...owner, first })} />, 'first')}
          {field(<Input label="Last Name" value={owner.last} onChangeText={(last) => setOwner({ ...owner, last })} />, 'last')}
          {field(
            <Input
              label="Phone Number"
              icon="call-outline"
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit number"
              value={phoneDigits}
              onChangeText={(t) => setOwner({ ...owner, phone: t.replace(/\D/g, ''), phoneVerified: false })}
              right={owner.phoneVerified ? <Badge label="Verified" tone="success" icon="checkmark" /> : (
                <Pressable disabled={phoneDigits.length !== 10} onPress={() => setOtpOpen(true)} hitSlop={6}>
                  <Text style={{ color: phoneDigits.length === 10 ? colors.brand : colors.textSubtle, fontWeight: '800' }}>Verify</Text>
                </Pressable>
              )}
            />,
            'phone',
          )}
          {field(<Input label="Mail Id" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={owner.email} onChangeText={(email) => setOwner({ ...owner, email })} />, 'email')}
        </Grid>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: -6 }}>A verification link is sent to this mail id when you save.</Text>
        <Grid min={280}>
          {field(<Select label="Add location (geo-fence area)" options={areas.map((a) => a.areaName)} value={areas.find((a) => a.id === areaId)?.areaName} onChange={(n) => setAreaId(areas.find((a) => a.areaName === n)!.id)} />, 'area')}
          <Input label="Set Delivery Radius (km)" placeholder="Eg. 10" keyboardType="decimal-pad" value={String(charges.deliveryRadius || '')} onChangeText={(t) => setCharges({ ...charges, deliveryRadius: Number(t.replace(/[^\d.]/g, '')) || 0 })} />
        </Grid>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Store info" />
        <Pressable
          onPress={async () => {
            const f = await pickFile('image/*');
            if (f) setStore({ ...store, logo: f.uri });
          }}
          style={{ alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
        >
          <PersonImage name={store.name || '?'} uri={store.logo} size={80} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload {noun.toLowerCase()} logo</Text>
        </Pressable>
        <Grid min={280}>
          {field(<Input label={`${noun} Name`} value={store.name} onChangeText={(name) => setStore({ ...store, name })} />, 'store')}
          {field(<Input label="Phone Number" icon="call-outline" keyboardType="phone-pad" value={store.phone} onChangeText={(phone) => setStore({ ...store, phone })} />, 'sphone')}
          {field(<Input label="Address line 01" value={store.address1} onChangeText={(address1) => setStore({ ...store, address1 })} />, 'address')}
          <Input label="Address line 02" value={store.address2} onChangeText={(address2) => setStore({ ...store, address2 })} />
          {field(<Select label="City" options={CITIES} value={store.city || undefined} onChange={(city) => setStore({ ...store, city })} />, 'city')}
          <Input label={`${noun} email`} icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={store.email} onChangeText={(email) => setStore({ ...store, email })} />
          {field(<Select label={isPharma ? 'Select Drug Preferences' : 'Select Dietary Preferences'} multi options={isPharma ? drugTypes.map((d) => d.name) : DIETS} values={diet} onChangeMulti={setDiet} />, 'diet')}
          {field(<Input label="Min order value (₹)" keyboardType="number-pad" value={minOrder} onChangeText={(t) => setMinOrder(t.replace(/\D/g, ''))} />, 'min')}
        </Grid>
        <Grid min={280}>
          {isRest && (
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Accept take away orders</Text>
              <Tabs size="sm" tabs={YES_NO} value={takeAway} onChange={setTakeAway} />
            </View>
          )}
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Select Delivery option</Text>
            <Tabs size="sm" tabs={DELIVERY_OPTIONS} value={delivery} onChange={setDelivery} />
          </View>
        </Grid>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Other details" />
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Owner's documents</Text>
        <Row gap={12} wrap>
          {[0, 1].map((i) => (
            <DocSlot key={i} label={`Document ${String(i + 1).padStart(2, '0')}`} name={ownerDocs[i]} onPress={() => addDoc(ownerDocs, setOwnerDocs, i)} />
          ))}
        </Row>
        <ErrorText>{err.ownerDocs}</ErrorText>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Store documents</Text>
        <Row gap={12} wrap>
          {storeDocs.map((d, i) => (
            <DocSlot key={d + i} label={`Document ${String(i + 1).padStart(2, '0')}`} name={d} onPress={() => addDoc(storeDocs, setStoreDocs, i)} />
          ))}
          <DocSlot label="Add document" onPress={() => addDoc(storeDocs, setStoreDocs)} />
        </Row>
        <ErrorText>{err.storeDocs}</ErrorText>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Bank details" />
        <Grid min={280}>
          <Input label="Bank Name" value={bank.bankName} onChangeText={(bankName) => setBank({ ...bank, bankName })} />
          <Input label="Account holder name" value={bank.holder} onChangeText={(holder) => setBank({ ...bank, holder })} />
          <Input label="Account Number" keyboardType="number-pad" value={bank.account} onChangeText={(t) => setBank({ ...bank, account: t.replace(/\D/g, '') })} />
          <Input label="Confirm Account Number" keyboardType="number-pad" value={confirmAcc} onChangeText={(t) => setConfirmAcc(t.replace(/\D/g, ''))} />
          <Input label="IFSC" autoCapitalize="characters" value={bank.ifsc} onChangeText={(t) => setBank({ ...bank, ifsc: t.toUpperCase().replace(/\s/g, '') })} />
        </Grid>
        <ErrorText>{err.bankName || err.account || err.ifsc}</ErrorText>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Commission & Taxes" />
        <ChargesFields value={charges} onChange={setCharges} showRadius={false} kind={kind} />
        <ErrorText>{err.charges}</ErrorText>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Password" subtitle={editing ? 'Leave blank to keep the current password' : 'The owner logs in to the partner app with this'} />
        <Grid min={280}>
          {field(<Input label="Password" secure icon="lock-closed-outline" value={pw} onChangeText={setPw} />, 'pw')}
          {field(<Input label="Confirm Password" secure icon="lock-closed-outline" value={pw2} onChangeText={setPw2} />, 'pw2')}
        </Grid>
      </Card>

      {Object.values(err).some(Boolean) && <Text style={{ color: colors.danger, textAlign: 'center' }}>Please fix the highlighted fields above.</Text>}
      <Row style={{ justifyContent: 'center' }}>
        <Button title="Cancel" variant="ghost" size="lg" onPress={() => router.back()} style={{ minWidth: 140 }} />
        <Button title={editing ? 'Save Changes' : 'Continue'} size="lg" style={{ minWidth: 220 }} onPress={submit} />
      </Row>

      <AppModal visible={otpOpen} onClose={() => setOtpOpen(false)} title="Verify phone number" width={440}>
        <View style={{ gap: 16 }}>
          <Text style={{ color: colors.textMuted }}>Enter the OTP sent to +91-{phoneDigits}.</Text>
          <OtpInput onChange={setOtp} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.textMuted }}>{secs > 0 ? `Resend (${secs} sec)` : "Didn't get it?"}</Text>
            <Pressable disabled={secs > 0} onPress={() => setSecs(60)}>
              <Text style={{ color: secs > 0 ? colors.textSubtle : colors.brand, fontWeight: '700' }}>Resend</Text>
            </Pressable>
          </Row>
          <Button
            title="Verify"
            disabled={otp.length !== 6}
            style={{ alignSelf: 'center', minWidth: 160 }}
            onPress={() => {
              setOwner({ ...owner, phoneVerified: true });
              setOtpOpen(false);
            }}
          />
        </View>
      </AppModal>
      <SuccessModal
        message={done}
        onClose={() => {
          setDone(null);
          router.replace(basePath as any);
        }}
      />
    </Page>
  );
}
