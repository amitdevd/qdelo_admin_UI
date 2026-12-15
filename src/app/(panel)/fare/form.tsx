import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Grid, Input, Note, Page, PageHeader, Row, SectionTitle, Select, SuccessModal } from '@/components/ui';
import { useStore } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import type { Fare } from '@/data/catalog';
import { colors, radius } from '@/theme';

const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const num = (t: string) => t.replace(/[^\d.]/g, '');

const blank = (kind: Fare['kind']): Fare => ({
  id: '', kind, areaId: '', baseFare: 0, baseDuration: 0, perKm: 0, rainPerKm: 0, night: { perKm: 0, from: '10:00 PM', to: '06:00 AM' }, cancelPerMin: 0, cancelAfter: 0,
  peak: { perKm: 0, from: '07:00 PM', to: '10:00 PM' }, driverPct: 0,
  ...(kind === 'parcel' ? { waitingPerMin: 0, waitingAfter: 0, weights: [{ upto: 10, perKm: 0 }], urgentPerKm: 0 } : {}),
});

/** Pages 168–171 — Add / edit fare for store orders or parcel deliveries. A 0 in any field means that charge is not applied. */
export default function FareForm() {
  const router = useRouter();
  const { kind: kindParam, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  const { areas } = useStore();
  const { fares, vehicles, goods } = useCatalog();
  const existing = id ? fares.list.find((f) => f.id === id) : undefined;
  const kind: Fare['kind'] = existing?.kind ?? (kindParam === 'parcel' ? 'parcel' : 'store');
  const parcel = kind === 'parcel';
  const [f, setF] = useState<Fare>(existing ?? blank(kind));
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const set = (p: Partial<Fare>) => setF((x) => ({ ...x, ...p }));

  const money = (label: string, value: number | undefined, on: (n: number) => void, unit = '₹') => (
    <Input label={label} keyboardType="decimal-pad" value={value ? String(value) : ''} placeholder="0" onChangeText={(t) => on(Number(num(t)) || 0)} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>{unit}</Text>} />
  );
  const window = (label: string, w: Fare['night'], on: (w: Fare['night']) => void) => (
    <Grid min={180}>
      {money(label, w.perKm, (perKm) => on({ ...w, perKm }), '₹/km')}
      <Input label="From (HH:MM AM)" value={w.from} onChangeText={(from) => on({ ...w, from: from.toUpperCase() })} />
      <Input label="To (HH:MM AM)" value={w.to} onChangeText={(to) => on({ ...w, to: to.toUpperCase() })} />
    </Grid>
  );

  const submit = () => {
    const e: string[] = [];
    if (!f.areaId) e.push('Select the area');
    if (parcel && (!f.vehicleId || !f.goodId)) e.push('Select the vehicle type and good type');
    if (!(f.baseFare > 0) || !(f.perKm > 0)) e.push('Base fare and per km charge are required');
    if (f.night.perKm && (!TIME_RE.test(f.night.from) || !TIME_RE.test(f.night.to))) e.push('Night charge timings must look like 10:00 PM');
    if (f.peak.perKm && (!TIME_RE.test(f.peak.from) || !TIME_RE.test(f.peak.to))) e.push('Peak hour timings must look like 07:00 PM');
    if (!(f.driverPct >= 0 && f.driverPct <= 100)) e.push('Driver % must be between 0 and 100');
    if (parcel && f.weights?.some((w, i, all) => !(w.upto > 0) || (i > 0 && w.upto <= all[i - 1].upto))) e.push('Weight slabs must increase, e.g. upto 10 Kgs then upto 20 Kgs');
    const clash = fares.list.find((x) => x.id !== f.id && x.kind === kind && x.areaId === f.areaId && (!parcel || (x.vehicleId === f.vehicleId && x.goodId === f.goodId)));
    if (clash) e.push(parcel ? 'A fare for this area, vehicle and good type already exists. Edit that one instead.' : 'A fare for this area already exists. Edit that one instead.');
    setErrors(e);
    if (e.length) return;
    fares.save({ ...f, id: f.id || `fa${Date.now()}` });
    setDone(existing ? 'Fare updated' : 'Fare added');
  };

  const parcelGoods = goods.list.filter((g) => !f.vehicleId || g.vehicleIds.includes(f.vehicleId));

  return (
    <Page>
      <PageHeader title={existing ? 'Edit' : 'Add new'} subtitle={parcel ? 'Parcel delivery fare' : 'Restaurant / Grocery / Pharmacy delivery fare'} onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Grid min={220}>
          <Select label="Select area" options={areas.map((a) => a.areaName)} value={areas.find((a) => a.id === f.areaId)?.areaName} onChange={(n) => set({ areaId: areas.find((a) => a.areaName === n)!.id })} />
          {parcel && <Select label="Select Vehicle Type" options={vehicles.list.map((v) => v.name)} value={vehicles.list.find((v) => v.id === f.vehicleId)?.name} onChange={(n) => set({ vehicleId: vehicles.list.find((v) => v.name === n)!.id, goodId: undefined })} />}
          {parcel && <Select label="Select good type" options={parcelGoods.map((g) => g.name)} value={goods.list.find((g) => g.id === f.goodId)?.name} onChange={(n) => set({ goodId: goods.list.find((g) => g.name === n)!.id })} />}
        </Grid>
        <Grid min={200}>
          {money('Base fare charge', f.baseFare, (baseFare) => set({ baseFare }))}
          {money('Base duration', f.baseDuration, (baseDuration) => set({ baseDuration }), 'km')}
          {money('Per km charge', f.perKm, (perKm) => set({ perKm }), '₹/km')}
          {money('Rain fare charge', f.rainPerKm, (rainPerKm) => set({ rainPerKm }), '₹/km')}
        </Grid>
        <Note>Rain charge is applied automatically when the weather API reports rain in the area.</Note>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Surge charges" subtitle="Putting 0 in any field means that charge is not applied." />
        {window('Night per km charge', f.night, (night) => set({ night }))}
        <Grid min={200}>
          {money('Cancellation charge per min', f.cancelPerMin, (cancelPerMin) => set({ cancelPerMin }))}
          {money('Cancellation charge applicable after', f.cancelAfter, (cancelAfter) => set({ cancelAfter }), 'mins')}
          {parcel && money('Waiting charge per min', f.waitingPerMin, (waitingPerMin) => set({ waitingPerMin }))}
          {parcel && money('Waiting charge applicable after', f.waitingAfter, (waitingAfter) => set({ waitingAfter }), 'mins')}
        </Grid>
        <Text style={{ fontWeight: '700', color: colors.text }}>Peak hours</Text>
        {window('Peak hour per km charge', f.peak, (peak) => set({ peak }))}
      </Card>

      {parcel && (
        <Card style={{ gap: 12 }}>
          <SectionTitle title="Weight Charge" right={<Button title="Add slab" icon="add" variant="secondary" size="sm" onPress={() => set({ weights: [...(f.weights ?? []), { upto: (f.weights?.at(-1)?.upto ?? 0) + 10, perKm: 0 }] })} />} />
          {(f.weights ?? []).map((w, i) => (
            <Row key={i} gap={10}>
              <Input label={i ? undefined : 'Weight Upto'} keyboardType="number-pad" value={w.upto ? String(w.upto) : ''} onChangeText={(t) => set({ weights: f.weights!.map((x, k) => (k === i ? { ...x, upto: Number(num(t)) } : x)) })} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>Kgs</Text>} containerStyle={{ flex: 1 }} />
              <Input label={i ? undefined : 'Per km charge'} keyboardType="decimal-pad" value={w.perKm ? String(w.perKm) : ''} onChangeText={(t) => set({ weights: f.weights!.map((x, k) => (k === i ? { ...x, perKm: Number(num(t)) } : x)) })} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>₹/km</Text>} containerStyle={{ flex: 1 }} />
              <Pressable onPress={() => set({ weights: f.weights!.filter((_, k) => k !== i) })} hitSlop={8} accessibilityLabel={`Delete weight slab ${i + 1}`} style={{ marginTop: i ? 0 : 20 }}>
                <Ionicons name="trash" size={18} color={colors.danger} />
              </Pressable>
            </Row>
          ))}
          <View style={{ maxWidth: 320 }}>{money('Urgent Delivery per km charge', f.urgentPerKm, (urgentPerKm) => set({ urgentPerKm }), '₹/km')}</View>
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <View style={{ maxWidth: 320 }}>{money('How much % driver get', f.driverPct, (driverPct) => set({ driverPct }), '%')}</View>
        <Note>Admin commission is deducted only from the base duration, base fare and per km charge. Surge, rain and waiting charges go fully to the driver.</Note>
      </Card>

      {errors.length > 0 && (
        <View style={{ gap: 4, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.dangerSoft }}>
          {errors.map((e) => (
            <Text key={e} style={{ color: colors.danger, fontSize: 13 }}>{`• ${e}`}</Text>
          ))}
        </View>
      )}
      <Row style={{ justifyContent: 'center' }}>
        <Button title="Cancel" variant="ghost" size="lg" style={{ minWidth: 140 }} onPress={() => router.back()} />
        <Button title={existing ? 'Save changes' : 'Add charge'} size="lg" style={{ minWidth: 200 }} onPress={submit} />
      </Row>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/fare'); }} />
    </Page>
  );
}
