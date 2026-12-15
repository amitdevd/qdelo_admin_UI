import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Pt } from '@/context/store';
import { colors, radius } from '@/theme';

/**
 * Lightweight drawn map for geo-fences (pages 341–343). Pins mark the fence corners and are joined into a polygon.
 * In edit mode, tap the map to drop a corner. Swap the backdrop for react-native-maps / Google Maps when the API key is ready.
 */
export function GeoMap({ points, onChange, height = 260, label }: { points: Pt[]; onChange?: (p: Pt[]) => void; height?: number; label?: string }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const editable = !!onChange;

  const add = (e: any) => {
    if (!editable || !size.w) return;
    const ne = e.nativeEvent;
    const x = (ne.offsetX ?? ne.locationX) / size.w;
    const y = (ne.offsetY ?? ne.locationY) / size.h;
    if (points.length >= 8) return;
    onChange!([...points, { x: clamp(x), y: clamp(y) }]);
  };

  const px = points.map((p) => ({ x: p.x * size.w, y: p.y * size.h }));

  return (
    <View style={{ gap: 8 }}>
      <Pressable onPress={add} disabled={!editable} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[s.map, { height }, editable && ({ cursor: 'crosshair' } as any)]}>
        <Backdrop />
        {size.w > 0 && px.length > 2 && <View pointerEvents="none" style={[s.fill, bbox(px)]} />}
        {size.w > 0 &&
          px.map((a, i) => {
            if (px.length < 2) return null;
            const b = px[(i + 1) % px.length];
            if (px.length === 2 && i === 1) return null;
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            return (
              <View
                key={`l${i}`}
                pointerEvents="none"
                style={[s.edge, { width: len, left: (a.x + b.x) / 2 - len / 2, top: (a.y + b.y) / 2 - 1, transform: [{ rotate: `${ang}rad` }] }]}
              />
            );
          })}
        {size.w > 0 &&
          px.map((p, i) => (
            <View key={`p${i}`} pointerEvents="none" style={[s.pin, { left: p.x - 12, top: p.y - 26 }]}>
              <Ionicons name="location" size={26} color="#DC2626" />
            </View>
          ))}
        {!!label && (
          <View style={s.tag} pointerEvents="none">
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{label}</Text>
          </View>
        )}
        {editable && points.length === 0 && (
          <View style={s.hint} pointerEvents="none">
            <Ionicons name="hand-left-outline" size={16} color={colors.text} />
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>Tap on the map to drop the fence corners</Text>
          </View>
        )}
      </Pressable>
      {editable && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Text style={{ color: colors.textMuted, fontSize: 12, flex: 1 }}>{points.length} of 8 corners · at least 3 needed</Text>
          <Pressable onPress={() => onChange!(points.slice(0, -1))} disabled={!points.length} hitSlop={6}>
            <Text style={[s.link, !points.length && { color: colors.textSubtle }]}>Undo</Text>
          </Pressable>
          <Pressable onPress={() => onChange!([])} disabled={!points.length} hitSlop={6}>
            <Text style={[s.link, !points.length && { color: colors.textSubtle }]}>Clear</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const clamp = (v: number) => Math.max(0.02, Math.min(0.98, v));

const bbox = (px: { x: number; y: number }[]) => {
  const xs = px.map((p) => p.x);
  const ys = px.map((p) => p.y);
  return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
};

/** Static city-map look: land, parks, a river and a road grid. */
export function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[s.park, { left: '6%', top: '10%', width: '16%', height: '18%' }]} />
      <View style={[s.park, { left: '62%', top: '64%', width: '20%', height: '22%' }]} />
      <View style={[s.park, { left: '40%', top: '72%', width: '9%', height: '12%' }]} />
      <View style={[s.water, { left: '-5%', top: '82%', width: '60%', height: 22, transform: [{ rotate: '-8deg' }] }]} />
      <View style={[s.water, { left: '50%', top: '-10%', width: 18, height: '70%', transform: [{ rotate: '14deg' }] }]} />
      {[12, 28, 46, 63, 80].map((t) => (
        <View key={`h${t}`} style={[s.road, { left: 0, right: 0, top: `${t}%`, height: t === 46 ? 7 : 4 }]} />
      ))}
      {[10, 24, 38, 55, 70, 86].map((l) => (
        <View key={`v${l}`} style={[s.road, { top: 0, bottom: 0, left: `${l}%`, width: l === 55 ? 7 : 4 }]} />
      ))}
      <View style={[s.road, { left: '-10%', top: '50%', width: '130%', height: 6, transform: [{ rotate: '-24deg' }] }]} />
    </View>
  );
}

const s = StyleSheet.create({
  map: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#EFE9DD', borderWidth: 1, borderColor: colors.border },
  park: { position: 'absolute', backgroundColor: '#C9E7B8', borderRadius: 10 },
  water: { position: 'absolute', backgroundColor: '#A9D3F0', borderRadius: 12 },
  road: { position: 'absolute', backgroundColor: '#FFFFFF' },
  fill: { position: 'absolute', backgroundColor: 'rgba(220,38,38,0.08)' },
  edge: { position: 'absolute', height: 2, backgroundColor: '#1F2937' },
  pin: { position: 'absolute' },
  tag: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(12,20,18,0.75)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  hint: { position: 'absolute', alignSelf: 'center', top: '42%', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  link: { color: colors.brand, fontWeight: '700', fontSize: 13 },
});
