import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Checkbox, DateInput, ErrorText, Grid, Input, Note, Page, PageHeader, RadioGroup, Row, SectionTitle, Select, SuccessModal } from '@/components/ui';
import { useStore } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import { newId, useMarketing } from '@/context/marketing';
import { KIND_BY_NAME, KIND_NAME, PAYMENT_SCOPES, productNames, today, type Coupon, type Kind } from '@/data/marketing';
import { VENDORS } from '@/data/vendors';
import { rangeError } from '@/features/marketing/bits';
import { colors } from '@/theme';

const num = (t: string) => t.replace(/[^\d]/g, '');

/** Pages 184–185 — add / edit a coupon. */
export default function CouponForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { areas } = useStore();
  const { commission } = useCatalog();
  const { coupons } = useMarketing();
  const ex = coupons.list.find((c) => c.id === id);
  const vendorMade = ex?.createdBy === 'Vendor';

  const [areaIds, setAreaIds] = useState<string[]>(ex?.areaIds ?? []);
  const [kind, setKind] = useState<Kind | ''>(ex?.kind ?? '');
  const [vendorIds, setVendorIds] = useState<string[]>(ex?.vendorIds ?? []);
  const [name, setName] = useState(ex?.name ?? '');
  const [code, setCode] = useState(ex?.code ?? '');
  const [type, setType] = useState<Coupon['type']>(ex?.type ?? 'Public');
  const [dtype, setDtype] = useState<Coupon['discountType']>(ex?.discountType ?? 'Percentage');
  const [value, setValue] = useState(ex ? String(ex.value) : '');
  const [bears, setBears] = useState<Coupon['bears']>(ex?.bears ?? 'Admin');
  const [forAll, setForAll] = useState(ex?.forAll ?? true);
  const [products, setProducts] = useState<string[]>(ex?.products ?? []);
  const [minValue, setMinValue] = useState(ex ? String(ex.minValue) : '');
  const [usage, setUsage] = useState(ex ? String(ex.usageLimit) : '');
  const [maxDisc, setMaxDisc] = useState(ex ? String(ex.maxDiscount) : '');
  const [from, setFrom] = useState(ex?.from ?? '');
  const [to, setTo] = useState(ex?.to ?? '');
  const [payment, setPayment] = useState<Coupon['payment']>(ex?.payment ?? 'All');
  const [description, setDescription] = useState(ex?.description ?? '');
  const [terms, setTerms] = useState(ex?.terms ?? '');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const areaOpts = areas.map((a) => a.areaName);
  const pool = VENDORS.filter((v) => v.status === 'approved' && v.kind === kind && (!areaIds.length || areaIds.includes(v.areaId)));
  const label = (vid: string) => { const v = VENDORS.find((x) => x.id === vid); return v ? `${v.store.name} (${v.id})` : vid; };
  const productPool = useMemo(() => Array.from(new Set(VENDORS.filter((v) => vendorIds.includes(v.id)).flatMap(productNames))), [vendorIds]);

  // Who bears the discount — worked example on a ₹100 item (page 183 note).
  const rate = kind ? commission[kind].value : 10;
  const disc = dtype === 'Percentage' ? Math.min(Number(value) || 0, 100) : Math.min(Number(value) || 0, 100);
  const after = 100 - disc;
  const fee = Math.round((after * rate) / 10) / 10;

  const save = () => {
    if (!vendorMade) {
      if (!areaIds.length) return setErr('Select at least one area');
      if (!kind) return setErr('Select the vendor type');
      if (!vendorIds.length) return setErr('Select at least one vendor');
    }
    if (!name.trim()) return setErr('Enter the coupon name');
    if (!/^[A-Z0-9]{4,15}$/.test(code)) return setErr('Coupon code must be 4–15 letters or numbers');
    if (coupons.list.some((c) => c.code === code && c.id !== ex?.id)) return setErr('This coupon code already exists');
    const v = Number(value);
    if (!v) return setErr('Enter the discount value');
    if (dtype === 'Percentage' && v > 90) return setErr('Percentage discount cannot be more than 90%');
    if (!forAll && !products.length) return setErr('Select the products this coupon applies to');
    if (!Number(minValue)) return setErr('Enter the minimum order value');
    if (dtype === 'Fixed amount' && v >= Number(minValue)) return setErr('Fixed discount must be less than the minimum value');
    if (!Number(usage)) return setErr('Enter the usage limit per customer');
    if (!Number(maxDisc)) return setErr('Enter the maximum discount');
    const r = rangeError(from, to, { future: !ex });
    if (r) return setErr(r);
    setErr(null);
    const c: Coupon = {
      id: ex?.id ?? newId('cp'), createdBy: ex?.createdBy ?? 'Admin', kind: kind as Kind, vendorIds, areaIds, name: name.trim(), code, type, discountType: dtype, value: v, bears,
      forAll, products: forAll ? [] : products, minValue: Number(minValue), usageLimit: Number(usage), maxDiscount: dtype === 'Fixed amount' ? v : Number(maxDisc),
      from, to, payment, description: description.trim() || `${name.trim()} on ${KIND_NAME[kind as Kind].toLowerCase()} orders.`, terms: terms.trim(),
      addedOn: ex?.addedOn ?? today(), status: ex?.status ?? 'approved', used: ex?.used ?? 0, active: ex?.active ?? true,
    };
    coupons.save(c);
    setDone(ex ? `${code} updated` : `${code} created and live`);
  };

  return (
    <Page>
      <PageHeader title={ex ? 'Edit Coupon' : 'Add new Coupon'} onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Where it applies" />
        {vendorMade ? (
          <Note>This coupon was created by a vendor, so its area, vendor type and vendor can't be changed here.</Note>
        ) : (
          <Grid min={240}>
            <Select label="Select area" multi options={areaOpts} values={areaIds.map((a) => areas.find((x) => x.id === a)?.areaName ?? a)} onChangeMulti={(v) => { setAreaIds(areas.filter((a) => v.includes(a.areaName)).map((a) => a.id)); setVendorIds([]); }} placeholder="Select areas" />
            <Select label="Select type" options={['Restaurant', 'Grocery', 'Pharmacy']} value={kind ? KIND_NAME[kind] : undefined} onChange={(v) => { setKind(KIND_BY_NAME[v]); setVendorIds([]); setProducts([]); }} />
            <View style={{ gap: 6 }}>
              <Select label="Select Vendor" multi options={pool.map((v) => label(v.id))} values={vendorIds.map(label)} onChangeMulti={(vals) => setVendorIds(pool.filter((v) => vals.includes(label(v.id))).map((v) => v.id))} placeholder={kind ? 'Select vendors' : 'Pick a type first'} />
              {pool.length > 0 && <Checkbox checked={vendorIds.length === pool.length} label={`Select all (${pool.length})`} onChange={(c) => setVendorIds(c ? pool.map((v) => v.id) : [])} />}
            </View>
          </Grid>
        )}
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Coupon details" />
        <Grid min={240}>
          <Input label="Coupon Name" value={name} onChangeText={setName} placeholder="Eg Get 50% off" />
          <Input label="Coupon Code" value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Eg SAVE50" autoCapitalize="characters" />
        </Grid>
        <Row wrap gap={28} style={{ alignItems: 'flex-start' }}>
          <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: colors.text }}>Coupon type</Text><RadioGroup options={['Public', 'Private']} value={type} onChange={(v) => setType(v as any)} /></View>
          <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: colors.text }}>Discount type</Text><RadioGroup options={['Percentage', 'Fixed amount']} value={dtype} onChange={(v) => setDtype(v as any)} /></View>
          <View style={{ width: 160 }}><Input label={dtype === 'Percentage' ? 'Discount %' : 'Discount ₹'} value={value} onChangeText={(t) => setValue(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>{dtype === 'Percentage' ? '%' : '₹'}</Text>} /></View>
          <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: colors.text }}>Who bears discount</Text><RadioGroup options={['Admin', 'Vendor']} value={bears} onChange={(v) => setBears(v as any)} /></View>
        </Row>
        <Note>
          {`On a ₹100 item with ${dtype === 'Percentage' ? `${disc}%` : `₹${disc}`} off: the customer pays ₹${after}. Commission (${rate}%) is ₹${fee}. `}
          {bears === 'Vendor' ? `Vendor earns ₹${(after - fee).toFixed(1)} and bears the discount loss.` : `Admin pays the vendor the ₹${disc} difference, so the vendor still earns ₹${(100 - (100 * rate) / 100).toFixed(1)}. Admin bears the discount loss.`}
        </Note>
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Coupon Applicable for</Text>
          <RadioGroup options={['All Products', 'Specific Products']} value={forAll ? 'All Products' : 'Specific Products'} onChange={(v) => setForAll(v === 'All Products')} />
          {!forAll && <Select label="Select Products" multi options={productPool} values={products} onChangeMulti={setProducts} placeholder={vendorIds.length ? 'Select products' : 'Select vendors first'} />}
        </View>
        <Grid min={200}>
          <Input label="Minimum Value" value={minValue} onChangeText={(t) => setMinValue(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
          <Input label="Usage limit (per customer)" value={usage} onChangeText={(t) => setUsage(num(t))} keyboardType="number-pad" placeholder="Eg 2 times" />
          <Input label="Maximum discount" value={dtype === 'Fixed amount' ? value : maxDisc} editable={dtype === 'Percentage'} onChangeText={(t) => setMaxDisc(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
        </Grid>
        <Row gap={10} style={{ maxWidth: 420 }}>
          <DateInput label="Validity from" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </Row>
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Applicable for</Text>
          <Row wrap gap={18}>{PAYMENT_SCOPES.map((p) => <Checkbox key={p} checked={payment === p} label={p} onChange={() => setPayment(p)} />)}</Row>
        </View>
        <Input label="Description" multiline value={description} onChangeText={setDescription} />
        <Input label="Terms & Conditions" multiline value={terms} onChangeText={setTerms} />
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="outline" size="lg" onPress={() => router.back()} />
          <Button title={ex ? 'Save Changes' : 'Add Coupon'} size="lg" onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/coupons' as any); }} />
    </Page>
  );
}
