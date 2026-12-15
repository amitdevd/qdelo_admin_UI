import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { Button, Card, CellAction, ConfirmModal, DataTable, DateInput, Note, Page, PageHeader, Row, SearchInput, SectionTitle, Select, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { reduceMotion } from '@/components/ui/motion';
import { newId, useMarketing } from '@/context/marketing';
import { spinExpired, today, ymd, type SpinCoupon } from '@/data/marketing';
import { Art } from '@/features/marketing/bits';
import { VoucherForm, type SpinDraft } from '@/features/marketing/VoucherForm';
import { colors } from '@/theme';

const TABS = ['Active', 'Expired'] as const;
const LIVE_MAX = 7; // 8 slices: 7 coupons + "Better luck next time"
const SLICE = ['#0F9B74', '#F59E0B', '#6366F1', '#EC4899', '#0EA5E9', '#22C55E', '#F97316', '#94A3B8'];

/** Wheel preview: 8 slices drawn as rotated spokes around a hub. */
function Wheel({ labels }: { labels: string[] }) {
  const spin = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const size = 240;
  const inner = size - 12; // inside the 6px rim
  const go = () => {
    if (busy) return;
    const pick = Math.floor(Math.random() * 8);
    setBusy(true); setResult(null);
    const to = 5 + pick / 8;
    if (reduceMotion()) { spin.setValue(to % 1); setBusy(false); setResult(labels[(8 - pick) % 8]); return; }
    spin.setValue(0);
    Animated.timing(spin, { toValue: to, duration: 2600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => { setBusy(false); setResult(labels[(8 - pick) % 8]); });
  };
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10, borderTopWidth: 16, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.ink, marginBottom: -14, zIndex: 2 }} />
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', borderWidth: 6, borderColor: colors.ink, transform: [{ rotate: rot }], overflow: 'hidden' }}>
        {labels.map((l, i) => (
          <View key={i} style={{ position: 'absolute', left: inner / 2, top: 0, width: 0, height: inner, transform: [{ rotate: `${i * 45 + 22.5}deg` }], alignItems: 'center' }}>
            <View style={{ position: 'absolute', top: 18, width: 64, marginLeft: -32, paddingVertical: 4, borderRadius: 6, backgroundColor: SLICE[i], alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }} numberOfLines={1}>{l}</Text>
            </View>
          </View>
        ))}
        <View style={{ position: 'absolute', left: inner / 2 - 24, top: inner / 2 - 24, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 11 }}>SPIN</Text>
        </View>
      </Animated.View>
      <Button title={busy ? 'Spinning…' : 'Test spin'} size="sm" variant="outline" onPress={go} disabled={busy} />
      {result && <Text style={{ fontWeight: '800', color: colors.text }}>Result: {result === 'No luck' ? 'Better luck next time' : result}</Text>}
    </View>
  );
}

/** Pages 320–323 — coupons on the customer spin wheel. */
export default function SpinWin() {
  const { spins } = useMarketing();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Active');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [type, setType] = useState('Coupon type: All');
  const [form, setForm] = useState<{ s?: SpinCoupon } | null>(null);
  const [del, setDel] = useState<SpinCoupon | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const live = spins.list.filter((s) => s.active && !spinExpired(s));
  const wheel = [...live.slice(0, LIVE_MAX).map((s) => `${s.discount}% OFF`), ...Array(Math.max(0, LIVE_MAX - live.length)).fill('Empty'), 'No luck'].slice(0, 8);

  const rows = useMemo(
    () =>
      spins.list.filter((s) => {
        if ((tab === 'Expired') !== spinExpired(s)) return false;
        const t = q.trim().toLowerCase();
        if (t && !`${s.code} ${s.link ?? ''}`.toLowerCase().includes(t)) return false;
        if (type !== 'Coupon type: All' && s.type !== type) return false;
        if (!isNaN(ymd(from)) && ymd(s.addedOn) < ymd(from)) return false;
        if (!isNaN(ymd(to)) && ymd(s.addedOn) > ymd(to)) return false;
        return true;
      }),
    [spins.list, tab, q, type, from, to],
  );

  const toggle = (s: SpinCoupon, on: boolean) => {
    if (on && live.length >= LIVE_MAX) return setToast(`Only ${LIVE_MAX} coupons can be live on the wheel. Turn one off first.`);
    spins.update(s.id, (x) => ({ ...x, active: on }));
    setToast(`${s.code} ${on ? 'added to' : 'removed from'} the wheel`);
  };

  const cols: Column<SpinCoupon>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (s) => ymd(s.addedOn), render: (s) => <Text style={{ color: colors.text, fontSize: 12 }}>{s.addedOn}</Text> },
    { key: 'logo', title: 'Logo', width: 80, render: (s) => <Art label={s.type === 'External' ? (s.link ?? '').replace('www.', '').split('.')[0].toUpperCase() : 'QDELO'} seed={s.type === 'External' ? 2 : 0} w={60} h={34} /> },
    { key: 'type', title: 'Coupon type', width: 100 },
    { key: 'link', title: 'External link', width: 150, value: (s) => s.link ?? '—' },
    { key: 'code', title: 'Coupon code', width: 110 },
    { key: 'discount', title: 'Discount %', width: 90, value: (s) => `${s.discount}%` },
    { key: 'maxDiscount', title: 'Max Discount', width: 100, value: (s) => `₹${s.maxDiscount}` },
    { key: 'minAmount', title: 'Minimum amount', width: 110, value: (s) => `₹${s.minAmount}` },
    { key: 'activeDays', title: 'Active days', width: 90, value: (s) => `${s.activeDays} days` },
    { key: 'total', title: 'Total Coupons', width: 100 },
    { key: 'redeemed', title: 'Total redeemed', width: 100, sortable: true },
    ...(tab === 'Active'
      ? [{ key: 'actions', title: 'Action', width: 130, render: (s: SpinCoupon) => (
          <Row gap={6}>
            <CellAction icon="create-outline" a11y={`Edit ${s.code}`} onPress={() => setForm({ s })} />
            <CellAction icon="trash-outline" color={colors.danger} a11y={`Delete ${s.code}`} onPress={() => setDel(s)} />
            <Toggle value={s.active} onChange={(on) => toggle(s, on)} />
          </Row>
        ) } as Column<SpinCoupon>]
      : []),
  ];

  return (
    <Page>
      <PageHeader title="Spin & win Management" subtitle="Coupons customers can win on the spin wheel" actions={<>
        <Button title="Add new" icon="add" onPress={() => setForm({})} />
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`spin-${tab.toLowerCase()}`, cols, rows)} />
      </>} />
      <Row wrap gap={16} style={{ alignItems: 'flex-start' }}>
        <View style={{ flexGrow: 1, flexBasis: 520, gap: 12 }}>
          <View style={{ maxWidth: 360 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
          <Note>The wheel has 8 slices: {LIVE_MAX} coupons are live at a time and 1 shows "Better luck next time". A coupon expires once all of it is given out or its active days end.</Note>
          <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
            <SearchInput value={q} onChange={setQ} placeholder="Search code or link" />
            <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
              <DateInput label="From" value={from} onChange={setFrom} />
              <DateInput label="To" value={to} onChange={setTo} />
            </View>
            <Select compact options={['Coupon type: All', 'External', 'Qdelo']} value={type} onChange={setType} />
          </Row>
        </View>
        <Card style={{ alignItems: 'center', gap: 8, minWidth: 290 }}>
          <SectionTitle title={`Live wheel · ${Math.min(live.length, LIVE_MAX)}/${LIVE_MAX}`} />
          <Wheel labels={wheel} />
        </Card>
      </Row>
      <DataTable columns={cols} data={rows} emptyText={`No ${tab.toLowerCase()} spin coupons`} />

      <VoucherForm visible={!!form} mode="spin" initial={form?.s} codes={spins.list.map((s) => s.code)} onClose={() => setForm(null)} onSave={(d) => {
        const draft = d as SpinDraft;
        const ex = form?.s;
        if (draft.total < (ex?.redeemed ?? 0)) return setToast(`Total can't be less than the ${ex?.redeemed} already redeemed`);
        spins.save({ ...draft, id: ex?.id ?? newId('sp'), addedOn: ex?.addedOn ?? today(), redeemed: ex?.redeemed ?? 0, active: ex ? ex.active : live.length < LIVE_MAX });
        setToast(ex ? `${draft.code} updated` : live.length < LIVE_MAX ? `${draft.code} added to the wheel` : `${draft.code} added · turn it on when a wheel slot frees up`);
        setForm(null);
      }} />
      <ConfirmModal visible={!!del} title="Delete spin coupon" message={`Delete ${del?.code}?`} confirmText="Delete" danger onClose={() => setDel(null)} onConfirm={() => { spins.remove(del!.id); setToast(`${del!.code} deleted`); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
