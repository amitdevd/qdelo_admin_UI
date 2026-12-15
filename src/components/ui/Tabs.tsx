import React, { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radius } from '@/theme';
import { useSpring, webTransition } from './motion';

/** Segmented tabs with a gradient pill that slides to the active tab. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  size = 'md',
}: {
  tabs: readonly T[];
  value: T;
  onChange: (t: T) => void;
  size?: 'sm' | 'md';
}) {
  const [layouts, setLayouts] = useState<Record<string, { x: number; w: number }>>({});
  const active = layouts[value];
  const ready = !!active && Object.keys(layouts).length === tabs.length;
  // Jump straight to the first measured position, then spring on every later change.
  const shown = useRef(false);
  const first = ready && !shown.current;
  if (ready) shown.current = true;
  const x = useSpring(active?.x ?? 0, { friction: 9, tension: 140, immediate: first });
  const w = useSpring(active?.w ?? 0, { friction: 9, tension: 140, immediate: first });

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[s.wrap, size === 'sm' && { padding: 3 }]} accessibilityRole="tablist">
        {ready && (
          <Animated.View pointerEvents="none" style={[s.pill, { left: x, width: w, top: size === 'sm' ? 3 : 4, bottom: size === 'sm' ? 3 : 4 }]}>
            <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.sm }]} />
          </Animated.View>
        )}
        {tabs.map((t) => {
          const on = t === value;
          return (
            <Pressable
              key={t}
              onPress={() => onChange(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onLayout={(e) => {
                const { x: lx, width } = e.nativeEvent.layout;
                setLayouts((l) => (l[t]?.x === lx && l[t]?.w === width ? l : { ...l, [t]: { x: lx, w: width } }));
              }}
              style={({ hovered }: any) => [s.tab, size === 'sm' && s.tabSm, webTransition(), !on && hovered && { backgroundColor: 'rgba(255,255,255,0.7)' }]}
            >
              {on && !ready && <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.sm }]} />}
              <Text style={[s.text, webTransition('color', 220), size === 'sm' && { fontSize: 12 }, on && { color: '#fff' }]} numberOfLines={1}>
                {t}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexGrow: 1, backgroundColor: '#EAF1EE', borderRadius: radius.md, padding: 4, gap: 4 },
  pill: { position: 'absolute', borderRadius: radius.sm, overflow: 'hidden' },
  tab: { flexGrow: 1, paddingVertical: 10, paddingHorizontal: 18, borderRadius: radius.sm, alignItems: 'center', overflow: 'hidden' },
  tabSm: { paddingVertical: 7, paddingHorizontal: 12 },
  text: { fontWeight: '600', color: colors.textMuted, fontSize: 13, fontFamily: font.family },
});
