import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Badge, Button, Card, Checkbox, CellAction, ConfirmModal, DataTable, ErrorText, Grid, Input, Note, Page, PageHeader, RadioGroup, Row, SearchInput, Select, SuccessModal, Tabs, Toggle, UploadBox, exportCsv, type Column } from '@/components/ui';
import { useStore } from '@/context/store';
import { newId, useMarketing } from '@/context/marketing';
import { BOOST_BENEFITS, DURATIONS, ORDER_TYPES, type BoostPlan, type MembershipPlan } from '@/data/marketing';
import { Art, TextModal, money, useAreaNames } from '@/features/marketing/bits';
import { colors } from '@/theme';

const TABS = ['Membership plans', 'Visibility boost'] as const;
const num = (t: string) => t.replace(/[^\d]/g, '');

/** Pages 216–224 — customer membership plans and vendor visibility boosts. */
export default function Membership() {
  const router = useRouter();
  const { plans, boosts, autoRenewAll, setAutoRenewAll } = useMarketing();
  const areaNames = useAreaNames();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Membership plans');
  const [q, setQ] = useState('');
  const [pForm, setPForm] = useState<{ p?: MembershipPlan } | null>(null);
  const [bForm, setBForm] = useState<{ b?: BoostPlan } | null>(null);
  const [del, setDel] = useState<{ id: string; name: string; boost: boolean } | null>(null);
  const [desc, setDesc] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const t = q.trim().toLowerCase();
  const pRows = plans.list.filter((p) => !t || p.name.toLowerCase().includes(t));
  const bRows = boosts.list.filter((b) => !t || b.name.toLowerCase().includes(t));

  const pCols: Column<MembershipPlan>[] = [
    { key: 'area', title: 'Area name', width: 150, value: (p) => areaNames(p.areaIds) },
    { key: 'name', title: 'Plan Name', width: 130 },
    { key: 'duration', title: 'Duration', width: 90 },
    { key: 'freeDeliveries', title: 'Free Deliveries', width: 100 },
    { key: 'cashback', title: 'Cashback %', width: 90, value: (p) => `${p.cashback}%` },
    { key: 'minOrder', title: 'Minimum order value', width: 120, value: (p) => money(p.minOrder) },
    { key: 'eligible', title: 'Eligible For', width: 120 },
    { key: 'orderTypes', title: 'Order type', width: 170, value: (p) => p.orderTypes.join(', '), render: (p) => <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>{p.orderTypes.join(', ')}</Text> },
    { key: 'members', title: 'Total Purchased', width: 120, value: (p) => p.members.length, render: (p) => <Button title={`${p.members.length} members`} size="sm" variant="ghost" icon="eye-outline" onPress={() => router.push(`/membership/members?plan=${p.id}` as any)} /> },
    { key: 'actions', title: 'Action', width: 130, render: (p) => (
      <Row gap={6}>
        <CellAction icon="create-outline" a11y={`Edit ${p.name}`} onPress={() => setPForm({ p })} />
        <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${p.name}`} onPress={() => setDel({ id: p.id, name: p.name, boost: false })} />
        <Toggle value={p.active} onChange={(v) => { plans.update(p.id, (x) => ({ ...x, active: v })); setToast(`${p.name} ${v ? 'is on sale' : 'hidden from the app'}`); }} />
      </Row>
    ) },
  ];
  const bCols: Column<BoostPlan>[] = [
    { key: 'img', title: 'Image', width: 90, render: (b) => <Art label={b.name} seed={Number(b.id.replace(/\D/g, '')) + 1} /> },
    { key: 'name', title: 'Plan Name', width: 130 },
    { key: 'area', title: 'Area name', width: 150, value: (b) => areaNames(b.areaIds) },
    { key: 'benefits', title: 'Benefit', width: 200, value: (b) => b.benefits.join(', '), render: (b) => <Row wrap gap={4}>{b.benefits.map((x) => <Badge key={x} label={x} tone="brand" />)}</Row> },
    { key: 'duration', title: 'Duration', width: 90 },
    { key: 'descCol', title: 'View description', width: 100, value: () => '', render: (b) => <CellAction icon="eye-outline" a11y={`Description of ${b.name}`} onPress={() => setDesc(b.description)} /> },
    { key: 'planType', title: 'Plan Type', width: 80 },
    { key: 'price', title: 'Total Price', width: 90, value: (b) => (b.planType === 'Free' ? 'Free' : money(b.price)) },
    { key: 'members', title: 'Total Purchased', width: 120, value: (b) => b.members.length, render: (b) => <Button title={`${b.members.length} vendors`} size="sm" variant="ghost" icon="eye-outline" onPress={() => router.push(`/membership/members?boost=${b.id}` as any)} /> },
    { key: 'actions', title: 'Action', width: 130, render: (b) => (
      <Row gap={6}>
        <CellAction icon="create-outline" a11y={`Edit ${b.name}`} onPress={() => setBForm({ b })} />
        <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${b.name}`} onPress={() => setDel({ id: b.id, name: b.name, boost: true })} />
        <Toggle value={b.active} onChange={(v) => { boosts.update(b.id, (x) => ({ ...x, active: v })); setToast(`${b.name} ${v ? 'is on sale' : 'hidden from vendors'}`); }} />
      </Row>
    ) },
  ];

  return (
    <Page>
      <PageHeader title="Membership & visibility Management" subtitle="Plans customers buy for perks, and boosts vendors buy for visibility" />
      <Row wrap gap={16} style={{ alignItems: 'flex-start' }}>
        <View style={{ flexGrow: 1, gap: 12, flexBasis: 420 }}>
          <View style={{ maxWidth: 460 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
          <Row wrap gap={10}>
            <SearchInput value={q} onChange={setQ} placeholder="Search plan" />
            <Button title="Add new" icon="add" onPress={() => (tab === 'Membership plans' ? setPForm({}) : setBForm({}))} />
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => (tab === 'Membership plans' ? exportCsv('membership-plans', pCols, pRows) : exportCsv('visibility-boost', bCols, bRows))} />
          </Row>
        </View>
        {tab === 'Membership plans' && (
          <Card style={{ gap: 8, maxWidth: 420, flexGrow: 1 }}>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontWeight: '800', color: colors.text }}>Auto renewal plan</Text><Toggle value={autoRenewAll} onChange={(v) => { setAutoRenewAll(v); setToast(v ? 'Auto renewal on for every member' : 'Auto renewal follows each member’s own setting'); }} /></Row>
            <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 17 }}>When on, every purchased plan renews automatically using the payment method the customer used last time. When off, you can turn renewal on for a particular member from the members list.</Text>
          </Card>
        )}
      </Row>
      {tab === 'Membership plans' ? <DataTable columns={pCols} data={pRows} emptyText="No membership plans" /> : <DataTable columns={bCols} data={bRows} emptyText="No visibility boost plans" />}

      <PlanForm visible={!!pForm} initial={pForm?.p} onClose={() => setPForm(null)} onSave={(v) => {
        const ex = pForm?.p;
        plans.save({ ...v, id: ex?.id ?? newId('mp'), active: ex?.active ?? true, members: ex?.members ?? [] });
        setToast(ex ? `${v.name} updated` : `${v.name} added`);
        setPForm(null);
      }} />
      <BoostForm visible={!!bForm} initial={bForm?.b} onClose={() => setBForm(null)} onSave={(v) => {
        const ex = bForm?.b;
        boosts.save({ ...v, id: ex?.id ?? newId('bp'), active: ex?.active ?? true, members: ex?.members ?? [] });
        setToast(ex ? `${v.name} updated` : `${v.name} added`);
        setBForm(null);
      }} />
      <TextModal title="Description" text={desc} onClose={() => setDesc(null)} />
      <ConfirmModal visible={!!del} title="Delete plan" message={`Delete ${del?.name}? Current members keep their benefits until expiry.`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { (del!.boost ? boosts : plans).remove(del!.id); setToast(`${del!.name} deleted`); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function AreaPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { areas } = useStore();
  const all = value.includes('all');
  return (
    <View style={{ gap: 6 }}>
      <Select label="Select area" multi options={areas.map((a) => a.areaName)} values={all ? [] : value.map((id) => areas.find((a) => a.id === id)?.areaName ?? id)} onChangeMulti={(v) => onChange(areas.filter((a) => v.includes(a.areaName)).map((a) => a.id))} placeholder={all ? 'All areas' : 'Select areas'} />
      <Checkbox checked={all} label="Select All areas" onChange={(c) => onChange(c ? ['all'] : [])} />
    </View>
  );
}

function PlanForm({ visible, initial, onSave, onClose }: { visible: boolean; initial?: MembershipPlan; onSave: (p: Omit<MembershipPlan, 'id' | 'active' | 'members'>) => void; onClose: () => void }) {
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [fd, setFd] = useState('');
  const [cb, setCb] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [eligible, setEligible] = useState('All Customers');
  const [types, setTypes] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setAreaIds(initial?.areaIds ?? []); setName(initial?.name ?? ''); setDuration(initial?.duration ?? ''); setFd(initial ? String(initial.freeDeliveries) : ''); setCb(initial ? String(initial.cashback) : '');
    setMinOrder(initial ? String(initial.minOrder) : ''); setEligible(initial?.eligible ?? 'All Customers'); setTypes(initial?.orderTypes ?? []); setErr(null);
  }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title={initial ? 'Edit' : 'Add new'} width={600}>
      <View style={{ gap: 12 }}>
        <AreaPicker value={areaIds} onChange={setAreaIds} />
        <Grid min={200}>
          <Input label="Plan Name" value={name} onChangeText={setName} placeholder="Eg Exclusive" />
          <Select label="Select Duration" options={DURATIONS} value={duration || undefined} onChange={setDuration} />
        </Grid>
        <Text style={{ fontWeight: '800', color: colors.text }}>Benefits</Text>
        <Grid min={160}>
          <Input label="Free Delivery" value={fd} onChangeText={(t) => setFd(num(t))} keyboardType="number-pad" placeholder="Eg 200" />
          <Input label="Cashback %" value={cb} onChangeText={(t) => setCb(num(t))} keyboardType="number-pad" placeholder="Eg 10" right={<Text style={{ color: colors.textMuted }}>%</Text>} />
          <Input label="Minimum order Value" value={minOrder} onChangeText={(t) => setMinOrder(num(t))} keyboardType="number-pad" placeholder="Eg 399" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
        </Grid>
        <Select label="Eligible For" options={['All Customers', 'New Customers', 'Inactive Customers (30+ days)']} value={eligible} onChange={setEligible} />
        <Text style={{ fontWeight: '700', color: colors.text }}>Order type</Text>
        <Row wrap gap={16}>
          {ORDER_TYPES.map((o) => <Checkbox key={o} checked={types.includes(o)} label={o} onChange={(c) => setTypes(c ? [...types, o] : types.filter((x) => x !== o))} />)}
          <Checkbox checked={types.length === ORDER_TYPES.length} label="Select All" onChange={(c) => setTypes(c ? ORDER_TYPES : [])} />
        </Row>
        <ErrorText>{err}</ErrorText>
        <Button title={initial ? 'Save Changes' : 'Add plan'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!areaIds.length) return setErr('Select the areas');
          if (!name.trim()) return setErr('Enter the plan name');
          if (!duration) return setErr('Select the duration');
          if (!Number(fd) && !Number(cb)) return setErr('Give at least one benefit: free deliveries or cashback');
          if (Number(cb) > 50) return setErr('Cashback cannot be more than 50%');
          if (!Number(minOrder)) return setErr('Enter the minimum order value');
          if (!types.length) return setErr('Pick at least one order type');
          onSave({ areaIds, name: name.trim(), duration, freeDeliveries: Number(fd) || 0, cashback: Number(cb) || 0, minOrder: Number(minOrder), eligible, orderTypes: types });
        }} />
      </View>
    </AppModal>
  );
}

function BoostForm({ visible, initial, onSave, onClose }: { visible: boolean; initial?: BoostPlan; onSave: (p: Omit<BoostPlan, 'id' | 'active' | 'members'>) => void; onClose: () => void }) {
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [planType, setPlanType] = useState<BoostPlan['planType']>('Paid');
  const [price, setPrice] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setAreaIds(initial?.areaIds ?? []); setName(initial?.name ?? ''); setDuration(initial?.duration ?? ''); setBenefits(initial?.benefits ?? []); setDescription(initial?.description ?? '');
    setPlanType(initial?.planType ?? 'Paid'); setPrice(initial?.price ? String(initial.price) : ''); setErr(null);
  }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title={initial ? 'Edit' : 'Add new'} width={560}>
      <View style={{ gap: 12 }}>
        <Row gap={14}><UploadBox label="Upload image" uploaded={!!initial} /></Row>
        <AreaPicker value={areaIds} onChange={setAreaIds} />
        <Grid min={200}>
          <Input label="Plan Name" value={name} onChangeText={setName} placeholder="Eg Exclusive" />
          <Select label="Select Duration" options={DURATIONS} value={duration || undefined} onChange={setDuration} />
        </Grid>
        <Text style={{ fontWeight: '700', color: colors.text }}>Benefits</Text>
        <Row wrap gap={16}>{BOOST_BENEFITS.map((b) => <Checkbox key={b} checked={benefits.includes(b)} label={b} onChange={(c) => setBenefits(c ? [...benefits, b] : benefits.filter((x) => x !== b))} />)}</Row>
        <Input label="Description" multiline value={description} onChangeText={setDescription} />
        <Text style={{ fontWeight: '700', color: colors.text }}>Plan Type</Text>
        <RadioGroup options={['Free', 'Paid']} value={planType} onChange={(v) => setPlanType(v as any)} />
        {planType === 'Paid' && <View style={{ maxWidth: 220 }}><Input label="Total Amount" value={price} onChangeText={(t) => setPrice(num(t))} keyboardType="number-pad" placeholder="Eg 799" right={<Text style={{ color: colors.textMuted }}>₹</Text>} /></View>}
        <Note>Vendors buy boosts from the vendor app. Banner Slot reserves a home banner, Category Listing pins them in their category and Priority listing ranks them higher in search.</Note>
        <ErrorText>{err}</ErrorText>
        <Button title={initial ? 'Save Changes' : 'Add plan'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!areaIds.length) return setErr('Select the areas');
          if (!name.trim()) return setErr('Enter the plan name');
          if (!duration) return setErr('Select the duration');
          if (!benefits.length) return setErr('Pick at least one benefit');
          if (planType === 'Paid' && !Number(price)) return setErr('Enter the amount for a paid plan');
          onSave({ areaIds, name: name.trim(), duration, benefits, description: description.trim() || `${name.trim()} visibility boost for ${duration}.`, planType, price: planType === 'Paid' ? Number(price) : 0 });
        }} />
      </View>
    </AppModal>
  );
}
