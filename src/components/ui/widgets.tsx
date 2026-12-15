import React, { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radius } from '@/theme';
import type { IconName, Milestone } from '@/navigation/menu';
import { Badge, Button, DateField, Input, Row, Select } from './primitives';
import { Animated } from 'react-native';
import { CountUp, FadeIn, useHoverLift, webTransition } from './motion';

/* ------------------------------ Page scaffolding ---------------------------- */

export function Page({ children }: { children: React.ReactNode }) {
  // Header settles first, the body follows a beat later (one wrapper each, so hidden popups add no gaps).
  const [head, ...rest] = React.Children.toArray(children);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <FadeIn from={10} duration={360}>{head}</FadeIn>
      {rest.length > 0 && (
        <FadeIn style={{ gap: 18, marginTop: 18 }} from={18} delay={70} duration={440}>
          {rest}
        </FadeIn>
      )}
    </ScrollView>
  );
}

export function PageHeader({
  title,
  subtitle,
  milestone,
  actions,
  onBack,
}: {
  title: string;
  subtitle?: string;
  milestone?: Milestone | Milestone[];
  actions?: React.ReactNode;
  onBack?: () => void;
}) {
  const ms = milestone ? (Array.isArray(milestone) ? milestone : [milestone]) : [];
  return (
    <View style={s.header}>
      {onBack && (
        <Pressable onPress={onBack} style={({ hovered }: any) => [s.back, webTransition(), hovered && { backgroundColor: colors.brandSoft, borderColor: colors.brand }]} accessibilityLabel="Back">
          {({ hovered }: any) => <Ionicons name="arrow-back" size={18} color={hovered ? colors.brandDeep : colors.text} />}
        </Pressable>
      )}
      <View style={{ flex: 1, minWidth: 220 }}>
        <Row gap={8} wrap>
          <Text style={s.title}>{title}</Text>
          {ms.map((m) => (
            <Badge key={m} label={m} tone="brand" icon="flag" />
          ))}
        </Row>
        {!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
      </View>
      {actions && <Row wrap gap={10}>{actions}</Row>}
    </View>
  );
}

/** Search + date range + selects row used above nearly every table in the wireframes. */
export function FilterBar({
  search = true,
  dates = true,
  filters = [],
  right,
  placeholder = 'Search by name, id or mobile',
}: {
  search?: boolean;
  dates?: boolean;
  filters?: { label: string; options: string[] }[];
  right?: React.ReactNode;
  placeholder?: string;
}) {
  const [vals, setVals] = useState<Record<string, string>>({});
  return (
    <View style={s.filterBar}>
      {search && <Input icon="search" placeholder={placeholder} containerStyle={{ flexGrow: 1, flexBasis: 240 }} />}
      {dates && (
        <Row gap={8}>
          <Ionicons name="funnel-outline" size={16} color={colors.brand} />
          <DateField placeholder="From" />
          <DateField placeholder="To" />
        </Row>
      )}
      {filters.map((f) => (
        <Select key={f.label} compact placeholder={f.label} value={vals[f.label]} options={f.options} onChange={(v) => setVals((p) => ({ ...p, [f.label]: v }))} />
      ))}
      {right && <Row gap={8} style={{ marginLeft: 'auto' }}>{right}</Row>}
    </View>
  );
}

/* ---------------------------------- Stat card ------------------------------- */

export function StatCard({
  label,
  value,
  icon,
  hint,
  onPress,
  accent,
}: {
  label: string;
  value: string | number;
  icon?: IconName;
  hint?: string;
  onPress?: () => void;
  accent?: boolean;
}) {
  const body = (
    <>
      <Row gap={10}>
        {icon && (
          <View style={[s.statIcon, accent && { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
            <Ionicons name={icon} size={18} color={accent ? '#fff' : colors.brand} />
          </View>
        )}
        <Text style={[s.statLabel, accent && { color: 'rgba(255,255,255,0.85)' }]} numberOfLines={2}>
          {label}
        </Text>
      </Row>
      <StatValue value={value} style={[s.statValue, accent && { color: '#fff' }]} />
      {(hint || onPress) && (
        <Row gap={4}>
          {!!hint && <Text style={[s.statHint, accent && { color: 'rgba(255,255,255,0.8)' }]}>{hint}</Text>}
          {onPress && <Ionicons name="arrow-forward" size={13} color={accent ? '#fff' : colors.brand} style={{ marginLeft: 'auto' }} />}
        </Row>
      )}
    </>
  );
  const [hover, setHover] = useState(false);
  const lift = useHoverLift(hover, onPress ? 4 : 2);
  return (
    <Pressable onPress={onPress} disabled={!onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={{ flexGrow: 1, flexBasis: 170, minWidth: 150 }}>
      <Animated.View style={[s.stat, webTransition('box-shadow, border-color'), hover && s.statHover, lift]}>
        {accent ? (
          <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.statInner, { borderRadius: radius.lg }]}>
            {body}
          </LinearGradient>
        ) : (
          <View style={s.statInner}>{body}</View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** "₹1,02,893" / "1,200" / "4.5" count up from zero; anything else is shown as-is. */
function StatValue({ value, style }: { value: string | number; style: any }) {
  const str = String(value);
  const m = str.match(/^([^\d-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return <Text style={style}>{str}</Text>;
  const [, pre, num, post] = m;
  const n = Number(num.replace(/,/g, ''));
  const dec = (num.split('.')[1] ?? '').length;
  if (!isFinite(n)) return <Text style={style}>{str}</Text>;
  const fmt = (x: number) => `${pre}${dec ? (x / 10 ** dec).toFixed(dec) : x.toLocaleString(num.includes(',') || n >= 1000 ? 'en-IN' : 'en-US')}${post}`;
  return <CountUp value={dec ? Math.round(n * 10 ** dec) : n} format={fmt} style={style} numberOfLines={1} />;
}

/* ---------------------------------- OTP input ------------------------------- */

export function OtpInput({ length = 6, onChange }: { length?: number; onChange?: (v: string) => void }) {
  const [vals, setVals] = useState<string[]>(Array(length).fill(''));
  const refs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  return (
    <Row gap={10} style={{ justifyContent: 'center' }}>
      {vals.map((v, i) => (
        <TextInput
          key={i}
          ref={(r) => {
            refs.current[i] = r;
          }}
          value={v}
          maxLength={1}
          keyboardType="number-pad"
          onChangeText={(t) => {
            const next = [...vals];
            next[i] = t.replace(/\D/g, '');
            setVals(next);
            onChange?.(next.join(''));
            if (t && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyPress={(e) => {
            if (e.nativeEvent.key === 'Backspace' && !vals[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          style={[s.otp, !!v && { borderColor: colors.brand, backgroundColor: colors.brandTint }]}
        />
      ))}
    </Row>
  );
}

/* ----------------------------------- Map ------------------------------------ */

export type MapPin = { x: number; y: number; kind: 'online' | 'offline' | 'onride' | 'demand' | 'pickup' | 'driver' | 'bike'; label?: string };

/**
 * Stylised map canvas (no API key needed). Swap for react-native-maps / Google Maps JS
 * when wiring real data — props are already in percentage coordinates.
 */
export function MapCanvas({ pins = [], route, height = 360, title }: { pins?: MapPin[]; route?: boolean; height?: number; title?: string }) {
  const { width } = useWindowDimensions();
  const pinStyle: Record<MapPin['kind'], { icon: IconName; color: string }> = {
    online: { icon: 'car-sport', color: '#22C55E' },
    offline: { icon: 'car-sport', color: '#9CA3AF' },
    onride: { icon: 'car-sport', color: colors.brand },
    demand: { icon: 'flame', color: '#F59E0B' },
    pickup: { icon: 'location', color: colors.brand },
    driver: { icon: 'person', color: '#fff' },
    bike: { icon: 'bicycle', color: '#fff' },
  };
  return (
    <View style={[s.map, { height }]}>
      <LinearGradient colors={['#1B1620', '#120F16']} style={StyleSheet.absoluteFill} />
      {Array.from({ length: 9 }, (_, i) => (
        <View key={`h${i}`} style={[s.road, { top: `${i * 12 + 4}%`, left: 0, right: 0, height: i % 3 === 0 ? 6 : 2 }]} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <View key={`v${i}`} style={[s.road, { left: `${i * 9 + 3}%`, top: 0, bottom: 0, width: i % 4 === 0 ? 6 : 2 }]} />
      ))}
      <View style={[s.park, { left: '8%', top: '55%', width: '38%', height: '22%' }]} />
      <View style={[s.park, { left: '62%', top: '12%', width: '18%', height: '20%' }]} />
      {route && (
        <View style={[s.route, { left: '22%', top: '66%', width: Math.max(160, width * 0.25), transform: [{ rotate: '-22deg' }] }]}>
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </View>
      )}
      {pins.map((p, i) => {
        const st = pinStyle[p.kind];
        const filled = p.kind === 'driver' || p.kind === 'bike';
        return (
          <View key={i} style={[s.pin, { left: `${p.x}%`, top: `${p.y}%` }]}>
            {p.kind === 'demand' && <View style={s.heat} />}
            <View style={[s.pinDot, filled && { backgroundColor: colors.brand, borderColor: '#fff' }]}>
              <Ionicons name={st.icon} size={13} color={st.color} />
            </View>
            {!!p.label && <Text style={s.pinLabel}>{p.label}</Text>}
          </View>
        );
      })}
      {!!title && (
        <View style={s.mapTitle}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>{title}</Text>
        </View>
      )}
      <Text style={s.mapCredit}>Map preview · connect Google Maps API</Text>
    </View>
  );
}

/* ---------------------------------- Stepper --------------------------------- */

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <Row gap={0} style={{ justifyContent: 'center', marginBottom: 18 }}>
      {steps.map((st, i) => (
        <React.Fragment key={st}>
          <View style={{ alignItems: 'center', gap: 6, width: 120 }}>
            <View style={[s.stepDot, i <= current && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
              {i < current ? <Ionicons name="checkmark" size={14} color="#fff" /> : <Text style={{ color: i <= current ? '#fff' : colors.textMuted, fontWeight: '700', fontSize: 12 }}>{i + 1}</Text>}
            </View>
            <Text style={[s.stepText, i === current && { color: colors.brand }]}>{st}</Text>
          </View>
          {i < steps.length - 1 && <View style={[s.stepLine, i < current && { backgroundColor: colors.brand }]} />}
        </React.Fragment>
      ))}
    </Row>
  );
}

/* ------------------------------ Uploads & docs ------------------------------ */

export function UploadBox({ label, uploaded, size = 92 }: { label?: string; uploaded?: boolean; size?: number }) {
  const [done, setDone] = useState(!!uploaded);
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Pressable onPress={() => setDone(true)} style={[s.upload, { width: size, height: size }, done && { borderStyle: 'solid', borderColor: colors.success, backgroundColor: colors.successSoft }]}>
        <Ionicons name={done ? 'checkmark-circle' : 'cloud-upload-outline'} size={26} color={done ? colors.success : colors.brand} />
        <Text style={{ fontSize: 10, color: colors.textMuted }}>{done ? 'Uploaded' : 'Upload'}</Text>
      </Pressable>
      {!!label && <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>}
    </View>
  );
}

export function DocTiles({ docs, onView }: { docs: { title: string; sides: string[]; expiry?: string }[]; onView?: (t: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {docs.map((d) => (
        <View key={d.title} style={s.doc}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{d.title}</Text>
          {!!d.expiry && <Text style={{ fontSize: 11, color: colors.textMuted }}>Expiry: {d.expiry}</Text>}
          <Row gap={10} style={{ marginTop: 10 }}>
            {d.sides.map((side) => (
              <View key={side} style={{ alignItems: 'center', gap: 6 }}>
                <View style={s.docThumb}>
                  <Ionicons name="document-text" size={26} color={colors.brand} />
                  <Ionicons name="checkmark-circle" size={14} color={colors.success} style={{ position: 'absolute', right: 4, bottom: 4 }} />
                </View>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>{side}</Text>
                <Button title="View" size="sm" variant="secondary" onPress={() => onView?.(`${d.title} · ${side}`)} />
              </View>
            ))}
          </Row>
        </View>
      ))}
    </View>
  );
}

export function Note({ children, tone = 'info' }: { children: React.ReactNode; tone?: 'info' | 'warning' }) {
  const warn = tone === 'warning';
  const fg = warn ? colors.warning : colors.brandDeep;
  return (
    <View style={[s.note, warn && { backgroundColor: colors.warningSoft, borderLeftColor: colors.warning }]}>
      <Ionicons name={warn ? 'warning' : 'information-circle'} size={16} color={fg} />
      <Text style={{ flex: 1, color: fg, fontSize: 12, lineHeight: 18 }}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  back: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: font.h1, fontWeight: '800', color: colors.text, letterSpacing: -0.4, fontFamily: font.family },
  subtitle: { color: colors.textMuted, marginTop: 4, fontSize: 13, fontFamily: font.family },
  filterBar: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, backgroundColor: '#fff',
    borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
  },
  stat: { flexGrow: 1, flexBasis: 170, minWidth: 150, borderRadius: radius.lg, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  statHover: { borderColor: colors.brand, ...(Platform.OS === 'web' ? ({ boxShadow: '0 10px 24px -12px rgba(15,155,116,0.35)' } as object) : { elevation: 4 }) },
  statInner: { padding: 16, gap: 10 },
  statIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  statLabel: { flex: 1, color: colors.textMuted, fontSize: 12, fontWeight: '600', fontFamily: font.family },
  statValue: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5, fontFamily: font.family },
  statHint: { fontSize: 11, color: colors.textMuted },
  otp: {
    width: 48, height: 54, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, textAlign: 'center',
    fontSize: 22, fontWeight: '700', color: colors.text, backgroundColor: '#fff',
  },
  map: { borderRadius: radius.lg, overflow: 'hidden', position: 'relative' },
  road: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.07)' },
  park: { position: 'absolute', backgroundColor: 'rgba(34,197,94,0.10)', borderRadius: 8 },
  route: { position: 'absolute', height: 4, borderRadius: 2, overflow: 'hidden' },
  pin: { position: 'absolute', alignItems: 'center', transform: [{ translateX: -14 }, { translateY: -14 }] },
  pinDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#1A2824', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  heat: { position: 'absolute', width: 70, height: 70, borderRadius: 35, top: -21, backgroundColor: 'rgba(15,155,116,0.28)' },
  pinLabel: { color: '#fff', fontSize: 10, marginTop: 3, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 5, borderRadius: 4 },
  mapTitle: { position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(11,11,16,0.7)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  mapCredit: { position: 'absolute', bottom: 8, left: 12, color: 'rgba(255,255,255,0.45)', fontSize: 10 },
  stepDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  stepText: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textAlign: 'center' },
  stepLine: { height: 2, width: 40, backgroundColor: colors.borderStrong, marginTop: -20 },
  upload: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.brandTint },
  doc: { padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, minWidth: 150 },
  docThumb: { width: 56, height: 66, borderRadius: 8, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.brandSoft, borderLeftWidth: 3, borderLeftColor: colors.brand },
});
