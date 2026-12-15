import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, DateInput, ErrorText, Grid, Input, Note, Page, PageHeader, RadioGroup, Row, SectionTitle, Select, SuccessModal, UploadBox } from '@/components/ui';
import { useStore } from '@/context/store';
import { newId, useMarketing } from '@/context/marketing';
import { KIND_BY_NAME, KIND_NAME, TARGET_TYPES, isExpired, productNames, type Banner, type Kind } from '@/data/marketing';
import { VENDORS } from '@/data/vendors';
import { TimeField, rangeError, toMins } from '@/features/marketing/bits';
import { colors } from '@/theme';

/** Pages 379–380 — add / edit a banner. */
export default function BannerForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { areas } = useStore();
  const { banners, offers } = useMarketing();
  const ex = banners.list.find((b) => b.id === id);

  const [category, setCategory] = useState<Kind>(ex?.category ?? 'restaurant');
  const [title, setTitle] = useState(ex?.title ?? '');
  const [areaId, setAreaId] = useState(ex?.areaId ?? areas[0]?.id ?? '');
  const [targetType, setTargetType] = useState<Banner['targetType']>(ex?.targetType ?? 'No Selection');
  const [target, setTarget] = useState(ex?.target ?? '');
  const [vendorForProduct, setVendorForProduct] = useState('');
  const [from, setFrom] = useState(ex?.from ?? '');
  const [to, setTo] = useState(ex?.to ?? '');
  const [seq, setSeq] = useState(ex ? String(ex.seq) : '');
  const [slot, setSlot] = useState<Banner['slot']>(ex?.slot ?? 'Morning');
  const [timeFrom, setTimeFrom] = useState(ex?.timeFrom ?? '06:00 AM');
  const [timeTo, setTimeTo] = useState(ex?.timeTo ?? '12:00 PM');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const vendors = VENDORS.filter((v) => v.status === 'approved' && v.kind === category);
  const live = banners.list.filter((b) => b.id !== ex?.id && b.areaId === areaId && b.active && !isExpired(b.to));
  const taken = live.map((b) => b.seq);
  const cats = Array.from(new Set(vendors.flatMap((v) => (v.kind === 'restaurant' ? v.categories.map((c) => c.name) : v.subCategories.map((s) => s.name)))));
  const pv = VENDORS.find((v) => v.store.name === vendorForProduct);

  const save = () => {
    if (!title.trim()) return setErr('Enter the banner title');
    if (!areaId) return setErr('Select the location');
    if (targetType !== 'No Selection' && !target.trim()) return setErr(`Choose the ${targetType.toLowerCase()} the banner opens`);
    if (targetType === 'Website Url' && !/^(https?:\/\/)?(www\.)?[a-z0-9-]+\.[a-z.]{2,}(\/.*)?$/i.test(target.trim())) return setErr('Enter a valid website URL');
    const r = rangeError(from, to, { future: !ex });
    if (r) return setErr(r);
    if (!seq) return setErr('Pick a banner sequence number');
    if (taken.includes(Number(seq))) return setErr(`Sequence ${seq} is already used by a live banner here`);
    if (toMins(timeTo) <= toMins(timeFrom)) return setErr('Banner end time must be after the start time');
    setErr(null);
    banners.save({
      id: ex?.id ?? newId('bn'), title: title.trim(), category, areaId, targetType, target: targetType === 'No Selection' ? '—' : target.trim(), from, to, slot, timeFrom, timeTo,
      seq: Number(seq), active: ex?.active ?? live.length < 5, reports: ex?.reports ?? [],
    });
    setDone(ex ? 'Banner updated' : live.length < 5 ? 'Banner added and live' : 'Banner added · paused because 5 are already live here');
  };

  return (
    <Page>
      <PageHeader title={ex ? 'Edit' : 'Add new'} subtitle="Banner" onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Row gap={14}><UploadBox label="Upload banner image" uploaded={!!ex} size={120} /></Row>
        <Grid min={240}>
          <Select label="Select Category" options={['Restaurant', 'Grocery', 'Pharmacy']} value={KIND_NAME[category]} onChange={(v) => { setCategory(KIND_BY_NAME[v]); setTarget(''); setVendorForProduct(''); }} />
          <Input label="Title" value={title} onChangeText={setTitle} />
          <Select label="Select Location" options={areas.map((a) => a.areaName)} value={areas.find((a) => a.id === areaId)?.areaName} onChange={(v) => { setAreaId(areas.find((a) => a.areaName === v)!.id); setSeq(''); }} />
        </Grid>
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Select Target Type" subtitle="Where the banner opens when tapped" />
        <RadioGroup options={[...TARGET_TYPES]} value={targetType} onChange={(v) => { setTargetType(v as any); setTarget(''); }} />
        {targetType === 'Vendor' && <Select label="Vendor" options={vendors.map((v) => v.store.name)} value={target || undefined} onChange={setTarget} />}
        {targetType === 'Website Url' && <Input label="Website URL" value={target} onChangeText={setTarget} placeholder="www.qdelo.com/offers" autoCapitalize="none" />}
        {targetType === 'Category' && <Select label="Category" options={cats} value={target || undefined} onChange={setTarget} />}
        {targetType === 'Offer' && <Select label="Select Offer" options={offers.list.filter((o) => o.kind === category && !isExpired(o.to)).map((o) => o.name)} value={target || undefined} onChange={setTarget} />}
        {targetType === 'Product' && (
          <Grid min={240}>
            <Select label="Vendor" options={vendors.map((v) => v.store.name)} value={vendorForProduct || undefined} onChange={(v) => { setVendorForProduct(v); setTarget(''); }} />
            <Select label="Select Product" options={pv ? productNames(pv) : []} value={target || undefined} onChange={setTarget} placeholder={pv ? 'Select product' : 'Pick a vendor first'} />
          </Grid>
        )}
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Schedule" />
        <Row gap={10} style={{ maxWidth: 420 }}><DateInput label="Start Date" value={from} onChange={setFrom} /><DateInput label="End Date" value={to} onChange={setTo} /></Row>
        <View style={{ maxWidth: 260 }}>
          <Select label={`Banner Sequence Number · ${live.length}/5 live here`} options={['1', '2', '3', '4', '5'].map((n) => (taken.includes(Number(n)) ? `${n} (taken)` : n))} value={seq || undefined} onChange={(v) => setSeq(v.split(' ')[0])} />
        </View>
        <Note>5 represents the total banners that can be live in one location at a time. The sequence sets their order in the app carousel.</Note>
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Banner Time</Text>
          <RadioGroup options={['Morning', 'Evening']} value={slot} onChange={(v) => { setSlot(v as any); if (v === 'Evening') { setTimeFrom('06:00 PM'); setTimeTo('09:00 PM'); } else { setTimeFrom('06:00 AM'); setTimeTo('12:00 PM'); } }} />
          <Row wrap gap={18}><TimeField label="From" value={timeFrom} onChange={setTimeFrom} /><TimeField label="To" value={timeTo} onChange={setTimeTo} /></Row>
        </View>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Cancel" variant="outline" size="lg" onPress={() => router.back()} />
          <Button title={ex ? 'Save Changes' : 'Add Banner'} size="lg" onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/banners' as any); }} />
    </Page>
  );
}
