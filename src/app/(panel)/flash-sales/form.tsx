import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Checkbox, DateInput, ErrorText, Grid, Input, Note, Page, PageHeader, RadioGroup, Row, SectionTitle, Select, SuccessModal, UploadBox } from '@/components/ui';
import { useStore } from '@/context/store';
import { newId, useMarketing } from '@/context/marketing';
import { KIND_BY_NAME, KIND_NAME, today, type FlashSale, type Kind } from '@/data/marketing';
import { VENDORS } from '@/data/vendors';
import { TimeField, rangeError, toMins } from '@/features/marketing/bits';
import { colors } from '@/theme';

const num = (t: string) => t.replace(/[^\d]/g, '');

/** Pages 212–213 — add / edit a flash sale. */
export default function FlashSaleForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { areas } = useStore();
  const { flash } = useMarketing();
  const ex = flash.list.find((f) => f.id === id);

  const [areaIds, setAreaIds] = useState<string[]>(ex?.areaIds ?? []);
  const [kind, setKind] = useState<Kind | ''>(ex?.kind ?? '');
  const [addBy, setAddBy] = useState<FlashSale['addBy']>(ex?.addBy ?? 'Both');
  const [vendorIds, setVendorIds] = useState<string[]>(ex?.vendorIds ?? []);
  const [discount, setDiscount] = useState(ex ? String(ex.discount) : '');
  const [bears, setBears] = useState<FlashSale['bears']>(ex?.bears ?? 'Vendor');
  const [minValue, setMinValue] = useState(ex ? String(ex.minValue) : '');
  const [from, setFrom] = useState(ex?.from ?? '');
  const [to, setTo] = useState(ex?.to ?? '');
  const [timeFrom, setTimeFrom] = useState(ex?.timeFrom ?? '06:00 PM');
  const [timeTo, setTimeTo] = useState(ex?.timeTo ?? '09:00 PM');
  const [description, setDescription] = useState(ex?.description ?? '');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const pool = kind ? VENDORS.filter((v) => v.status === 'approved' && v.kind === kind && (!areaIds.length || areaIds.includes(v.areaId))) : [];
  const label = (vid: string) => { const v = VENDORS.find((x) => x.id === vid); return v ? `${v.store.name} (${v.id})` : vid; };

  const save = () => {
    if (!areaIds.length) return setErr('Select at least one area');
    if (!kind) return setErr('Select the vendor type');
    if (!vendorIds.length) return setErr('Select at least one vendor');
    if (!Number(discount) || Number(discount) > 90) return setErr('Discount must be between 1 and 90%');
    if (!Number(minValue)) return setErr('Enter the minimum amount');
    const r = rangeError(from, to, { future: !ex });
    if (r) return setErr(r);
    if (toMins(timeTo) <= toMins(timeFrom)) return setErr('Sale end time must be after the start time');
    setErr(null);
    flash.save({
      id: ex?.id ?? newId('fs'), areaIds, kind, addBy, vendorIds, discount: Number(discount), bears, minValue: Number(minValue), from, to, timeFrom, timeTo,
      description: description.trim() || `${discount}% off on selected ${KIND_NAME[kind].toLowerCase()} items during the sale hours.`, addedOn: ex?.addedOn ?? today(),
      enrolled: (ex?.enrolled ?? []).filter((e) => vendorIds.includes(e.vendorId)),
    });
    setDone(ex ? 'Flash sale updated' : 'Flash sale created');
  };

  return (
    <Page>
      <PageHeader title={ex ? 'Edit' : 'Add new'} subtitle="Flash sale" onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Row gap={14}><UploadBox label="Upload image" uploaded={!!ex} size={110} /></Row>
        <Grid min={240}>
          <Select label="Select area" multi options={areas.map((a) => a.areaName)} values={areaIds.map((a) => areas.find((x) => x.id === a)?.areaName ?? a)} onChangeMulti={(v) => { setAreaIds(areas.filter((a) => v.includes(a.areaName)).map((a) => a.id)); setVendorIds([]); }} placeholder="Select areas" />
          <Select label="Select type" options={['Restaurant', 'Grocery', 'Pharmacy Stores']} value={kind ? (kind === 'pharmacy' ? 'Pharmacy Stores' : KIND_NAME[kind]) : undefined} onChange={(v) => { setKind(KIND_BY_NAME[v]); setVendorIds([]); }} />
        </Grid>
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Who can add products?</Text>
          <RadioGroup options={['Admin', 'Both']} value={addBy} onChange={(v) => setAddBy(v as any)} />
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>Both = vendors can add their own products from the vendor app, and admin can add too.</Text>
        </View>
        <View style={{ gap: 6 }}>
          <Select label="Select Vendor" multi options={pool.map((v) => label(v.id))} values={vendorIds.map(label)} onChangeMulti={(vals) => setVendorIds(pool.filter((v) => vals.includes(label(v.id))).map((v) => v.id))} placeholder={kind ? 'Select vendors' : 'Pick a type first'} />
          {pool.length > 0 && <Checkbox checked={vendorIds.length === pool.length} label={`Select all (${pool.length})`} onChange={(c) => setVendorIds(c ? pool.map((v) => v.id) : [])} />}
        </View>
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Sale" />
        <Row wrap gap={24} style={{ alignItems: 'flex-start' }}>
          <View style={{ width: 160 }}><Input label="Discount %" value={discount} onChangeText={(t) => setDiscount(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>%</Text>} /></View>
          <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: colors.text }}>Who bears discount?</Text><RadioGroup options={['Admin', 'Vendor']} value={bears} onChange={(v) => setBears(v as any)} /></View>
          <View style={{ width: 180 }}><Input label="Minimum amount" value={minValue} onChangeText={(t) => setMinValue(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} /></View>
        </Row>
        <Row gap={10} style={{ maxWidth: 420 }}><DateInput label="Starts from" value={from} onChange={setFrom} /><DateInput label="Ends on" value={to} onChange={setTo} /></Row>
        <Note>The sale will happen every day in this date range, between the sale hours below.</Note>
        <Row wrap gap={18}>
          <TimeField label="Sale Duration · From" value={timeFrom} onChange={setTimeFrom} />
          <TimeField label="To" value={timeTo} onChange={setTimeTo} />
        </Row>
        <Input label="Description" multiline value={description} onChangeText={setDescription} />
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="outline" size="lg" onPress={() => router.back()} />
          <Button title={ex ? 'Save Changes' : 'Add sale'} size="lg" onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/flash-sales' as any); }} />
    </Page>
  );
}
