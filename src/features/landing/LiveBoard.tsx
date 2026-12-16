import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NATIVE, reduceMotion } from '@/components/ui/motion';
import { colors, radius } from '@/theme';

const STAGES = ['Placed', 'Preparing', 'On the way', 'Delivered'] as const;
const ROWS = [
  { service: 'Restaurant', icon: 'restaurant', item: '2 x Paneer Tikka Pizza', store: 'Tandoori Nights' },
  { service: 'Grocery', icon: 'basket', item: 'Toned Milk 1L, Brown Bread', store: 'Daily Basket' },
  { service: 'Pharmacy', icon: 'medkit', item: 'Dolo 650 (Rx checked)', store: '24x7 Chemist' },
  { service: 'Parcel', icon: 'cube', item: 'Documents, 4.2 km', store: 'Sector 63 to Sector 18' },
] as const;
const START = [0, 2, 1, 3];

/**
 * Hero centrepiece: four sample orders, one per service, moving through their stages on their own.
 * Stops (and shows a mixed snapshot) when the viewer prefers reduced motion.
 */
export function LiveBoard() {
  const [stage, setStage] = useState<number[]>(START);
  const [ids, setIds] = useState([78921, 88140, 79563, 5362]);
  const [done, setDone] = useState(0);
  const turn = useRef(0);

  useEffect(() => {
    if (reduceMotion()) return;
    const t = setInterval(() => {
      const r = turn.current % ROWS.length;
      turn.current += 1;
      setStage((s) => {
        const next = [...s];
        if (next[r] >= 3) {
          next[r] = 0;
          setIds((i) => i.map((x, k) => (k === r ? x + 7 : x)));
        } else {
          next[r] += 1;
          if (next[r] === 3) setDone((d) => d + 1);
        }
        return next;
      });
    }, 1300);
    return () => clearInterval(t);
  }, []);

  return (
    <View style={s.board} accessibilityLabel="Sample orders moving through their stages">
      <View style={s.head}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pulse />
          <Text style={s.headTitle}>Live orders</Text>
        </View>
        <Text style={s.headMeta}>{done ? `${done} delivered while you watched` : 'Sample data'}</Text>
      </View>
      {ROWS.map((r, i) => (
        <OrderRow key={r.service} row={r} id={ids[i]} stage={stage[i]} last={i === ROWS.length - 1} />
      ))}
    </View>
  );
}

function OrderRow({ row, id, stage, last }: { row: (typeof ROWS)[number]; id: number; stage: number; last: boolean }) {
  const fill = useRef(new Animated.Value(stage / 3)).current;
  const flash = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion()) return fill.setValue(stage / 3);
    Animated.timing(fill, { toValue: stage / 3, duration: stage === 0 ? 0 : 650, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    if (stage === 3) {
      flash.setValue(1);
      Animated.timing(flash, { toValue: 0, duration: 1100, useNativeDriver: NATIVE }).start();
    }
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const delivered = stage === 3;
  return (
    <View style={[s.row, !last && s.rowLine]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.successSoft, opacity: flash }]} />
      <View style={s.rowTop}>
        <View style={[s.icon, delivered && { backgroundColor: colors.success }]}>
          <Ionicons name={delivered ? 'checkmark' : (row.icon as any)} size={16} color={delivered ? '#fff' : colors.brandDeep} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.item} numberOfLines={1}>{row.item}</Text>
          <Text style={s.store} numberOfLines={1}>{row.service} order #{id}, {row.store}</Text>
        </View>
        <Text style={[s.status, delivered && { color: colors.success }, stage === 2 && { color: colors.warning }]}>{STAGES[stage]}</Text>
      </View>
      <View style={s.track}>
        <Animated.View style={[s.fill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }, delivered && { backgroundColor: colors.success }]} />
        {STAGES.map((st, k) => (
          <View key={st} style={[s.dot, { left: `${(k / 3) * 100}%` }, k <= stage && { backgroundColor: delivered ? colors.success : colors.brand, borderColor: delivered ? colors.success : colors.brand }]} />
        ))}
      </View>
    </View>
  );
}

/** Amber "live" dot that breathes. */
function Pulse() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion()) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }));
    a.start();
    return () => a.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }] }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
    </View>
  );
}

const s = StyleSheet.create({
  board: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', width: '100%', maxWidth: 520, shadowColor: '#0A6E53', shadowOpacity: 0.12, shadowRadius: 30, shadowOffset: { width: 0, height: 18 } },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surfaceAlt },
  headTitle: { fontWeight: '800', color: colors.text, fontSize: 14 },
  headMeta: { color: colors.textMuted, fontSize: 12 },
  row: { paddingHorizontal: 18, paddingVertical: 14, gap: 12 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  item: { fontWeight: '700', color: colors.text, fontSize: 14 },
  store: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  status: { fontWeight: '800', color: colors.brand, fontSize: 12, minWidth: 74, textAlign: 'right' },
  track: { height: 10, marginHorizontal: 5, justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, height: 3, borderRadius: 2, backgroundColor: colors.brand },
  dot: { position: 'absolute', width: 10, height: 10, marginLeft: -5, borderRadius: 5, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.borderStrong },
});
