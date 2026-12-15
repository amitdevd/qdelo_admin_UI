import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Checkbox, DateInput, ErrorText, Grid, Input, Note, Page, PageHeader, RadioGroup, Row, SectionTitle, Select, SuccessModal, UploadBox } from '@/components/ui';
import { useStore } from '@/context/store';
import { newId, useMarketing } from '@/context/marketing';
import { KIND_BY_NAME, KIND_NAME, today, type Kind, type Offer } from '@/data/marketing';
import { VENDORS } from '@/data/vendors';
import { rangeError } from '@/features/marketing/bits';
import { colors } from '@/theme';

const num = (t: string) => t.replace(/[^\d]/g, '');

/** Pages 200–201 — add / edit an offer. */
export default function OfferForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { areas } = useStore();
  const { offers } = useMarketing();
  const ex = offers.list.find((o) => o.id === id);

  const [areaIds, setAreaIds] = useState<string[]>(ex?.areaIds ?? []);
  const [name, setName] = useState(ex?.name ?? '');
  const [description, setDescription] = useState(ex?.description ?? '');
  const [dtype, setDtype] = useState<Offer['discountType']>(ex?.discountType ?? 'Percentage');
  const [value, setValue] = useState(ex?.value ? String(ex.value) : '');
  const [buyQty, setBuyQty] = useState(ex?.buyQty ? String(ex.buyQty) : '');
  const [buyCat, setBuyCat] = useState(ex?.buyCat ?? '');
  const [getQty, setGetQty] = useState(ex?.getQty ? String(ex.getQty) : '');
  const [getCat, setGetCat] = useState(ex?.getCat ?? '');
  const [minOrder, setMinOrder] = useState(ex ? String(ex.minOrder) : '');
  const [criteria, setCriteria] = useState<Offer['criteria']>(ex?.criteria ?? 'Every Order');
  const [from, setFrom] = useState(ex?.from ?? '');
  const [to, setTo] = useState(ex?.to ?? '');
  const [kind, setKind] = useState<Kind>(ex?.kind ?? 'restaurant');
  const [vendorIds, setVendorIds] = useState<string[]>(ex?.vendorIds ?? []);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const pool = VENDORS.filter((v) => v.status === 'approved' && v.kind === kind && (!areaIds.length || areaIds.includes(v.areaId)));
  const cats = Array.from(new Set(pool.flatMap((v) => (v.kind === 'restaurant' ? v.categories.map((c) => c.name) : v.subCategories.map((s) => s.name)))));
  const label = (vid: string) => { const v = VENDORS.find((x) => x.id === vid); return v ? `${v.store.name} (${v.id})` : vid; };

  const save = () => {
    if (!areaIds.length) return setErr('Select at least one area');
    if (!name.trim()) return setErr('Enter the offer name');
    if (dtype === 'Percentage' && (!Number(value) || Number(value) > 90)) return setErr('Discount must be between 1 and 90%');
    if (dtype === 'Buy X Get Y') {
      if (!Number(buyQty) || !buyCat) return setErr('Set how many items the customer buys and from which category');
      if (!Number(getQty) || !getCat) return setErr('Set how many items the customer gets and from which category');
    }
    if (!Number(minOrder)) return setErr(dtype === 'Free Delivery' ? 'For free delivery, enter the minimum order value' : 'Enter the minimum order value');
    const r = rangeError(from, to, { future: !ex });
    if (r) return setErr(r);
    if (!vendorIds.length) return setErr('Select at least one vendor');
    setErr(null);
    const o: Offer = {
      id: ex?.id ?? newId('of'), areaIds, name: name.trim(), description: description.trim() || name.trim(), discountType: dtype, value: dtype === 'Percentage' ? Number(value) : 0,
      buyQty: dtype === 'Buy X Get Y' ? Number(buyQty) : undefined, buyCat: dtype === 'Buy X Get Y' ? buyCat : undefined, getQty: dtype === 'Buy X Get Y' ? Number(getQty) : undefined, getCat: dtype === 'Buy X Get Y' ? getCat : undefined,
      minOrder: Number(minOrder), criteria, from, to, kind, vendorIds, addedOn: ex?.addedOn ?? today(), enrolled: (ex?.enrolled ?? []).filter((e) => vendorIds.includes(e.vendorId)),
    };
    offers.save(o);
    setDone(ex ? `${o.name} updated` : `${o.name} created · vendors can now add products`);
  };

  return (
    <Page>
      <PageHeader title={ex ? 'Edit offer' : 'Add new offer'} onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Row gap={14}><UploadBox label="Upload offer image" uploaded={!!ex} size={110} /></Row>
        <Grid min={240}>
          <Select label="Select area" multi options={areas.map((a) => a.areaName)} values={areaIds.map((a) => areas.find((x) => x.id === a)?.areaName ?? a)} onChangeMulti={(v) => { setAreaIds(areas.filter((a) => v.includes(a.areaName)).map((a) => a.id)); setVendorIds([]); }} placeholder="Select areas" />
          <Input label="Offer Name" value={name} onChangeText={setName} placeholder="Eg Save20" />
        </Grid>
        <Input label="Description" multiline value={description} onChangeText={setDescription} />
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Discount" />
        <RadioGroup options={['Percentage', 'Free Delivery', 'Buy X Get Y']} value={dtype} onChange={(v) => setDtype(v as any)} />
        {dtype === 'Percentage' && <View style={{ maxWidth: 200 }}><Input label="Discount %" value={value} onChangeText={(t) => setValue(num(t))} keyboardType="number-pad" placeholder="Eg 10" right={<Text style={{ color: colors.textMuted }}>%</Text>} /></View>}
        {dtype === 'Free Delivery' && <Note>For free delivery, enter the minimum order value directly below.</Note>}
        {dtype === 'Buy X Get Y' && (
          <Grid min={240}>
            <Card style={{ gap: 10, backgroundColor: colors.brandSoft }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Customer Buys</Text>
              <Input label="Total Quantity" value={buyQty} onChangeText={(t) => setBuyQty(num(t))} keyboardType="number-pad" />
              <Select label="Select category" options={cats} value={buyCat || undefined} onChange={(v) => { setBuyCat(v); if (!getCat) setGetCat(v); }} />
            </Card>
            <Card style={{ gap: 10, backgroundColor: colors.brandSoft }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Customer Gets</Text>
              <Input label="Total Quantity" value={getQty} onChangeText={(t) => setGetQty(num(t))} keyboardType="number-pad" />
              <Select label="Select category" options={cats} value={getCat || undefined} onChange={setGetCat} />
            </Card>
          </Grid>
        )}
        <Grid min={220}>
          <Input label="Minimum Order Value" value={minOrder} onChangeText={(t) => setMinOrder(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
          <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: colors.text }}>Offer criteria</Text><RadioGroup options={['First order', 'Every Order']} value={criteria} onChange={(v) => setCriteria(v as any)} /></View>
        </Grid>
        <Row gap={10} style={{ maxWidth: 420 }}><DateInput label="Starts from" value={from} onChange={setFrom} /><DateInput label="Ends on" value={to} onChange={setTo} /></Row>
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Vendors" />
        <RadioGroup options={['Restaurant', 'Grocery Stores', 'Pharmacy Stores']} value={kind === 'restaurant' ? 'Restaurant' : kind === 'grocery' ? 'Grocery Stores' : 'Pharmacy Stores'} onChange={(v) => { setKind(KIND_BY_NAME[v]); setVendorIds([]); setBuyCat(''); setGetCat(''); }} />
        <Select label={`Select ${KIND_NAME[kind].toLowerCase()} vendors`} multi options={pool.map((v) => label(v.id))} values={vendorIds.map(label)} onChangeMulti={(vals) => setVendorIds(pool.filter((v) => vals.includes(label(v.id))).map((v) => v.id))} placeholder="Select vendors" />
        {pool.length > 0 && <Checkbox checked={vendorIds.length === pool.length} label={`Select All (${pool.length})`} onChange={(c) => setVendorIds(c ? pool.map((v) => v.id) : [])} />}
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="outline" size="lg" onPress={() => router.back()} />
          <Button title={ex ? 'Save Changes' : 'Add Offer'} size="lg" onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/offers' as any); }} />
    </Page>
  );
}
