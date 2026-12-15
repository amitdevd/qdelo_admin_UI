import React, { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Button, Card, Grid, Note, Page, PageHeader, Row, Tabs, exportCsv } from '@/components/ui';
import { SupportChatPopup } from '@/components/shell/SupportChatPopup';
import { getDashboard, orderTotal, type DashboardData, type OrderRow, type Period, type Split } from '@/data/dashboard';
import { colors, font, gradients, radius } from '@/theme';
import { isLiveHref } from '@/navigation/menu';
import { CountUp, FadeIn, ease, reduceMotion } from '@/components/ui/motion';

const PERIODS = ['Today', 'This week', 'This month'] as const;
const fmt = (n: number) => n.toLocaleString('en-IN');

/** Wireframe page 6 — Welcome to Dashboard. */
export default function Dashboard() {
  const [period, setPeriod] = useState<Period>('This month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const data = useMemo(() => getDashboard(period), [period]);

  const applyRange = () => {
    if (from && to) setPeriod('Custom');
  };

  return (
    <View style={{ flex: 1 }}>
      <Page>
        <PageHeader
          title="Welcome to Dashboard"
          subtitle={period === 'Custom' ? `Showing ${from} – ${to}` : `Showing ${period.toLowerCase()}`}
          actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportDashboard(data, period)} />}
        />

        <Card style={{ gap: 14 }}>
          <Row wrap gap={12} style={{ alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, flexBasis: 320 }}>
              <DateRangeInput label="From" value={from} onChange={setFrom} />
              <DateRangeInput label="To" value={to} onChange={setTo} />
              <Button title="Apply" variant="secondary" onPress={applyRange} disabled={!from || !to} style={{ alignSelf: 'flex-end' }} />
            </View>
            <View style={{ flexBasis: 260, flexGrow: 1, maxWidth: 420, minWidth: 0 }}>
              <Tabs
                size="sm"
                tabs={PERIODS}
                value={(period === 'Custom' ? '' : period) as (typeof PERIODS)[number]}
                onChange={(p) => {
                  setFrom('');
                  setTo('');
                  setPeriod(p);
                }}
              />
            </View>
          </Row>
          <Note>For the analytics we need to integrate Google Analytics & Facebook Pixel (backend milestone).</Note>
        </Card>

        <Grid min={300}>
          <FadeIn delay={80} style={{ height: '100%' }}>
            <RevenueCard value={data.revenue} />
          </FadeIn>
          <FadeIn delay={140} style={{ height: '100%' }}>
            <EntityCard label="Total users registered" icon="people-outline" total={data.users.total} split={data.users} href="/customers" />
          </FadeIn>
        </Grid>

        <Grid min={250}>
          {data.entities.map((e, i) => (
            <FadeIn key={e.key} delay={200 + i * 70} style={{ height: '100%' }}>
              <EntityCard label={e.label} icon={e.icon as any} total={e.total} split={e.split} href={e.href} />
            </FadeIn>
          ))}
        </Grid>

        <Text style={s.section}>Orders</Text>
        <Grid min={420}>
          {data.orders.map((o, i) => (
            <FadeIn key={o.key} delay={420 + i * 80} style={{ height: '100%' }}>
              <OrdersCard title={o.label} icon={o.icon as any} rows={o.rows} href={o.href} />
            </FadeIn>
          ))}
        </Grid>
      </Page>
      <SupportChatPopup />
    </View>
  );
}

function DateRangeInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  // Accepts dd/mm/yyyy and inserts the slashes as you type.
  const mask = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
  };
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.dateBox}>
        <Ionicons name="calendar-outline" size={16} color={colors.brand} />
        <TextInput value={value} onChangeText={(t) => onChange(mask(t))} placeholder="dd/mm/yyyy" placeholderTextColor={colors.textSubtle} keyboardType="number-pad" style={s.dateInput} />
      </View>
    </View>
  );
}

function RevenueCard({ value }: { value: number }) {
  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.revenue}>
      <View style={s.revIcon}>
        <Ionicons name="trending-up" size={22} color="#fff" />
      </View>
      <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 13 }}>Total Revenue</Text>
      <CountUp value={value} format={(n) => `$${fmt(n)}`} style={{ color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1 }} />
      <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Across restaurant, grocery, pharmacy and parcel orders</Text>
    </LinearGradient>
  );
}

function EntityCard({ label, icon, total, split, href }: { label: string; icon: any; total: number; split: Split; href: string }) {
  const router = useRouter();
  const live = isLiveHref(href);
  const sum = split.active + split.inactive || 1;
  return (
    <Pressable disabled={!live} onPress={() => router.push(href as any)} style={({ hovered }: any) => [s.card, hovered && live && s.cardHover]}>
      <Row gap={10}>
        <View style={s.icon}>
          <Ionicons name={icon} size={18} color={colors.brand} />
        </View>
        <Text style={s.cardLabel} numberOfLines={2}>
          {label}
        </Text>
        {live && <Ionicons name="arrow-forward" size={14} color={colors.textSubtle} />}
      </Row>
      <CountUp value={total} style={s.big} />
      <Bar ratio={split.active / sum} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Legend color={colors.brand} label="Active" value={split.active} />
        <Legend color={colors.accent} label="Inactive" value={split.inactive} />
      </Row>
    </Pressable>
  );
}

/** Active (green) vs inactive (amber) bar; the green part grows in from the left and follows filter changes. */
function Bar({ ratio }: { ratio: number }) {
  const a = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (reduceMotion()) return a.setValue(ratio);
    Animated.timing(a, { toValue: ratio, duration: 900, easing: ease, useNativeDriver: false }).start();
  }, [ratio, a]);
  return (
    <View style={s.bar}>
      <Animated.View style={{ width: a.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: colors.brand }} />
      <View style={{ flex: 1, backgroundColor: colors.accent }} />
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <Row gap={6}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text>
      <CountUp value={value} style={{ color: colors.text, fontWeight: '800', fontSize: 13 }} />
    </Row>
  );
}

const STATUS = [
  { key: 'ongoing', label: 'Ongoing', color: colors.info, bg: colors.infoSoft },
  { key: 'completed', label: 'Completed', color: colors.success, bg: colors.successSoft },
  { key: 'cancelled', label: 'Cancelled', color: colors.danger, bg: colors.dangerSoft },
] as const;

function OrdersCard({ title, icon, rows, href }: { title: string; icon: any; rows: OrderRow[]; href: string }) {
  const router = useRouter();
  const live = isLiveHref(href);
  return (
    <Pressable disabled={!live} onPress={() => router.push(href as any)} style={({ hovered }: any) => [s.card, { gap: 14 }, hovered && live && s.cardHover]}>
      <Row gap={10}>
        <View style={s.icon}>
          <Ionicons name={icon} size={18} color={colors.brand} />
        </View>
        <Text style={[s.cardLabel, { fontSize: 14, color: colors.text }]}>{title}</Text>
        <CountUp value={orderTotal(rows)} style={s.total} />
      </Row>
      {rows.map((r) => (
        <View key={r.label} style={s.orderRow}>
          <Text style={s.rowLabel}>{rows.length > 1 ? r.label : 'All orders'}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flex: 1 }}>
            {STATUS.map((st) => (
              <View key={st.key} style={[s.pill, { backgroundColor: st.bg }]}>
                <Text style={{ color: st.color, fontSize: 11, fontWeight: '700' }}>{st.label}</Text>
                <CountUp value={r[st.key]} style={{ color: colors.text, fontSize: 16, fontWeight: '800' }} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </Pressable>
  );
}

function exportDashboard(d: DashboardData, period: Period) {
  type R = { metric: string; value: number };
  const rows: R[] = [
    { metric: 'Total Revenue ($)', value: d.revenue },
    { metric: 'Total users registered', value: d.users.total },
    { metric: 'Users active', value: d.users.active },
    { metric: 'Users inactive', value: d.users.inactive },
    ...d.entities.flatMap((e) => [
      { metric: e.label, value: e.total },
      { metric: `${e.label} · active`, value: e.split.active },
      { metric: `${e.label} · inactive`, value: e.split.inactive },
    ]),
    ...d.orders.flatMap((o) =>
      o.rows.flatMap((r) => [
        { metric: `${o.label} · ${r.label} · ongoing`, value: r.ongoing },
        { metric: `${o.label} · ${r.label} · completed`, value: r.completed },
        { metric: `${o.label} · ${r.label} · cancelled`, value: r.cancelled },
      ]),
    ),
  ];
  exportCsv(`ad-ui-dashboard-${period.replace(/\s/g, '-').toLowerCase()}`, [
    { key: 'metric', title: 'Metric' },
    { key: 'value', title: 'Value' },
  ], rows);
}

const s = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 4, fontFamily: font.family },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6, fontFamily: font.family },
  dateBox: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  dateInput: { flex: 1, fontSize: 14, color: colors.text, outlineStyle: 'none', minWidth: 0 } as any,
  revenue: { borderRadius: radius.lg, padding: 22, gap: 6, minHeight: 170, justifyContent: 'flex-end' },
  revIcon: { position: 'absolute', top: 18, right: 18, width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 12, height: '100%' },
  cardHover: { borderColor: colors.brand, transform: [{ translateY: -2 }] },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  cardLabel: { flex: 1, color: colors.textMuted, fontSize: 13, fontWeight: '700', fontFamily: font.family },
  big: { fontSize: 30, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  bar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.border },
  total: { fontSize: 22, fontWeight: '900', color: colors.brandDeep },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  rowLabel: { width: 112, color: colors.text, fontWeight: '700', fontSize: 13 },
  pill: { flex: 1, minWidth: 80, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 10, gap: 2 },
});
