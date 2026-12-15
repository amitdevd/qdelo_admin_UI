import React, { useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { colors, font, gradients, radius } from '@/theme';
import { VISIBLE_MENU, hrefOf } from '@/navigation/menu';
import { Logo } from './Logo';
import { FadeIn, webTransition } from '@/components/ui/motion';

export const SIDEBAR_FULL = 288;
export const SIDEBAR_MINI = 72;
const PAD = 12; // list padding; item icon sits at PAD + 15 so it is centred (x = 36) in the mini bar too
const BRAND_H = 124;

type ItemProps = { label: string; icon: any; active?: boolean; onPress: () => void; danger?: boolean; t: Animated.Value };

/** Menu row. Lives outside Sidebar so it is not re-mounted on every render (that replayed the highlight). */
function Item({ label, icon, active, onPress, danger, t }: ItemProps) {
  const width = t.interpolate({ inputRange: [0, 1], outputRange: [SIDEBAR_FULL - PAD * 2, SIDEBAR_MINI - PAD * 2] });
  const labelOpacity = t.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  return (
    <Animated.View style={{ width, height: 38, borderRadius: radius.sm, overflow: 'hidden' }}>
      <Pressable onPress={onPress} accessibilityLabel={label} style={({ hovered }: any) => [st.item, webTransition(), hovered && !active && st.itemHover]}>
        {({ hovered }: any) => (
          <>
            {active && (
              <FadeIn from={0} duration={260} style={StyleSheet.absoluteFill}>
                <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.sm }]} />
              </FadeIn>
            )}
            <HoverNudge on={hovered && !active}><Ionicons name={icon} size={18} color={active ? '#fff' : hovered ? (danger ? '#FCA5A5' : '#fff') : danger ? '#F87171' : colors.textOnDarkMuted} /></HoverNudge>
            <Animated.Text style={[st.itemText, webTransition('color'), { opacity: labelOpacity }, hovered && !active && { color: '#fff' }, active && { color: '#fff', fontWeight: '700' }, danger && { color: '#F87171' }]} numberOfLines={1}>
              {label}
            </Animated.Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Icon slides a couple of px right while its row is hovered (pure CSS on web). */
function HoverNudge({ on, children }: { on: boolean; children: React.ReactNode }) {
  return <View style={[webTransition('transform', 200), { transform: [{ translateX: on ? 3 : 0 }, { scale: on ? 1.08 : 1 }] }]}>{children}</View>;
}

/**
 * Side menu in wireframe order (PDF page 7). Only modules from released milestones are listed.
 * `t` runs 0 (open) → 1 (mini). Width, labels and logo all follow it, so collapse/expand glides instead of jumping.
 */
export function Sidebar({ t, onNavigate, onLogout }: { t?: Animated.Value; onNavigate?: () => void; onLogout: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const still = useRef(new Animated.Value(0)).current;
  const p = t ?? still;

  const go = (href: string) => {
    router.push(href as any);
    onNavigate?.();
  };

  const width = p.interpolate({ inputRange: [0, 1], outputRange: [SIDEBAR_FULL, SIDEBAR_MINI] });
  const fullOpacity = p.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const miniOpacity = p.interpolate({ inputRange: [0.55, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const miniScale = p.interpolate({ inputRange: [0.55, 1], outputRange: [0.7, 1], extrapolate: 'clamp' });

  return (
    <Animated.View style={[st.wrap, { width }]}>
      <LinearGradient colors={gradients.sidebar} style={StyleSheet.absoluteFill} />
      <View style={st.glow} pointerEvents="none">
        <LinearGradient colors={gradients.glow} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      </View>
      <View style={st.brand}>
        <Animated.View style={{ position: 'absolute', left: 20, top: 20, width: 240, gap: 6, opacity: fullOpacity }} pointerEvents="none">
          <Logo dark width={170} />
          <Text style={st.brandSub}>AD_UI · ADMIN CONSOLE</Text>
        </Animated.View>
        <Animated.View style={{ position: 'absolute', left: SIDEBAR_MINI / 2 - 19, top: (BRAND_H - 38) / 2, opacity: miniOpacity, transform: [{ scale: miniScale }] }} pointerEvents="none">
          <Logo mono size={38} />
        </Animated.View>
      </View>

      <ScrollView contentContainerStyle={{ paddingVertical: 10, paddingHorizontal: PAD, gap: 2 }} showsVerticalScrollIndicator={false}>
        {VISIBLE_MENU.map((m) => {
          const href = hrefOf(m.slug);
          return <Item key={m.slug} t={p} label={m.label} icon={m.icon} active={pathname === href || pathname.startsWith(href + '/')} onPress={() => go(href)} />;
        })}
        <View style={st.divider} />
        <Item t={p} label="Logout" icon="log-out-outline" danger onPress={onLogout} />
      </ScrollView>
      <Animated.View style={[st.footer, { opacity: fullOpacity }]} pointerEvents="none">
        <Text style={{ color: colors.textOnDarkMuted, fontSize: 11 }} numberOfLines={1}>AD_UI · v0.1</Text>
      </Animated.View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { height: '100%', borderRightWidth: 1, borderRightColor: colors.inkLine, overflow: 'hidden', backgroundColor: colors.ink },
  glow: { position: 'absolute', top: -120, left: -120, width: 360, height: 360, borderRadius: 180, overflow: 'hidden' },
  brand: { height: BRAND_H, borderBottomWidth: 1, borderBottomColor: colors.inkLine },
  brandSub: { color: colors.textOnDarkMuted, fontSize: 10, letterSpacing: 2.4, fontWeight: '700', marginLeft: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingLeft: 15, height: 38, width: SIDEBAR_FULL - PAD * 2 },
  itemHover: { backgroundColor: 'rgba(255,255,255,0.05)' },
  itemText: { width: 200, color: colors.textOnDark, fontSize: 13, fontWeight: '500', fontFamily: font.family },
  divider: { height: 1, backgroundColor: colors.inkLine, marginVertical: 8 },
  footer: { padding: 14, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: colors.inkLine, width: SIDEBAR_FULL },
});
