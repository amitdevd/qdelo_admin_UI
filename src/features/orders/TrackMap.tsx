import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Backdrop } from '@/components/GeoMap';
import { reduceMotion } from '@/components/ui/motion';
import { colors, radius } from '@/theme';

/** Route waypoints in 0..1 map space: store → customer. */
const ROUTE = [
  { x: 0.14, y: 0.2 },
  { x: 0.14, y: 0.46 },
  { x: 0.55, y: 0.46 },
  { x: 0.55, y: 0.63 },
  { x: 0.84, y: 0.63 },
  { x: 0.84, y: 0.8 },
];

/**
 * Page 243 — live order tracking. A drawn map with the route and a rider moving along it.
 * `progress` 0..1 = how far along the route the rider is (by status). Swap for Google Maps + rider GPS later.
 */
export function TrackMap({ progress, height = 280, from = 'Store', to = 'Customer', moving = true }: { progress: number; height?: number; from?: string; to?: string; moving?: boolean }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const p = useRef(new Animated.Value(Math.max(0, progress - 0.12))).current;

  useEffect(() => {
    if (reduceMotion() || !moving) return p.setValue(progress);
    p.setValue(Math.max(0, progress - 0.12));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: progress, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        Animated.delay(900),
        Animated.timing(p, { toValue: Math.max(0, progress - 0.12), duration: 0, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, moving]);

  const pts = ROUTE.map((r) => ({ x: r.x * size.w, y: r.y * size.h }));
  const lens = pts.slice(1).map((b, i) => Math.hypot(b.x - pts[i].x, b.y - pts[i].y));
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  // Cumulative fractions for interpolation along the polyline.
  const stops = [0, ...lens.map((_, i) => lens.slice(0, i + 1).reduce((a, b) => a + b, 0) / total)];
  const tx = size.w ? p.interpolate({ inputRange: stops, outputRange: pts.map((q) => q.x - 15) }) : 0;
  const ty = size.w ? p.interpolate({ inputRange: stops, outputRange: pts.map((q) => q.y - 15) }) : 0;

  return (
    <View onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[s.map, { height }]}>
      <Backdrop />
      {size.w > 0 &&
        pts.slice(1).map((b, i) => {
          const a = pts[i];
          const len = lens[i];
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          return <View key={i} style={[s.seg, { width: len + 5, left: (a.x + b.x) / 2 - (len + 5) / 2, top: (a.y + b.y) / 2 - 2.5, transform: [{ rotate: `${ang}rad` }] }]} />;
        })}
      {size.w > 0 && (
        <>
          <Pin x={pts[0].x} y={pts[0].y} icon="storefront" color={colors.brand} label={from} />
          <Pin x={pts[pts.length - 1].x} y={pts[pts.length - 1].y} icon="location" color="#DC2626" label={to} />
          <Animated.View style={[s.rider, { transform: [{ translateX: tx as any }, { translateY: ty as any }] }]}>
            <Ionicons name="bicycle" size={17} color="#fff" />
          </Animated.View>
        </>
      )}
    </View>
  );
}

function Pin({ x, y, icon, color, label }: { x: number; y: number; icon: any; color: string; label: string }) {
  return (
    <View style={{ position: 'absolute', left: x - 13, top: y - 30, alignItems: 'center' }} pointerEvents="none">
      <View style={[s.pin, { backgroundColor: color }]}>
        <Ionicons name={icon} size={14} color="#fff" />
      </View>
      <Text style={s.pinLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  map: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#EFE9DD', borderWidth: 1, borderColor: colors.border },
  seg: { position: 'absolute', height: 5, borderRadius: 3, backgroundColor: '#E2574C' },
  pin: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  pinLabel: { marginTop: 2, fontSize: 10, fontWeight: '800', color: colors.text, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 5, borderRadius: 4, maxWidth: 110 },
  rider: { position: 'absolute', left: 0, top: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
});
