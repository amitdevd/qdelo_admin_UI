import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Redirect, Slot, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, gradients } from '@/theme';
import { Logo } from '@/components/shell/Logo';
import { useAuth } from '@/context/auth';
import { FadeIn } from '@/components/ui/motion';

const VERTICALS = [
  { icon: 'restaurant', label: 'Restaurants' },
  { icon: 'basket', label: 'Grocery' },
  { icon: 'medkit', label: 'Pharmacy' },
  { icon: 'cube', label: 'Parcel' },
] as const;

/** Split-screen auth shell. The wireframe shows a shopping illustration above the form; here it becomes a brand hero. */
export default function AuthLayout() {
  const { user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  if (user) return <Redirect href="/dashboard" />;

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.ink }}>
      {wide && (
        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <View style={s.orb1} />
          <View style={s.orb2} />
          <FadeIn style={s.logoCard}>
            <Logo width={220} />
          </FadeIn>
          <FadeIn delay={100}>
            <Text style={s.heroTitle}>AD_UI{'\n'}Admin Console</Text>
          </FadeIn>
          <FadeIn delay={180}>
          <Text style={s.heroSub}>Stores, riders, orders, payouts and offers across food, grocery, pharmacy and parcel, managed from one place.</Text>
          </FadeIn>
          <View style={s.tiles}>
            {VERTICALS.map((v, i) => (
              <FadeIn key={v.label} delay={250 + i * 90} style={s.tile}>
                <View style={s.tileIcon}>
                  <Ionicons name={v.icon} size={20} color="#fff" />
                </View>
                <Text style={s.tileText}>{v.label}</Text>
              </FadeIn>
            ))}
          </View>
        </LinearGradient>
      )}
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={s.formSide}>
        {!wide && (
          <View style={{ marginBottom: 24 }}>
            <Logo width={200} />
          </View>
        )}
        <Slot />
        <Pressable onPress={() => router.replace('/' as any)} accessibilityRole="link" style={({ hovered }: any) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 24, opacity: hovered ? 0.7 : 1 }]}>
          <Ionicons name="arrow-back" size={14} color={colors.brand} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 13 }}>Back to AD_UI home</Text>
        </Pressable>
        <Text style={s.copy}>© {new Date().getFullYear()} AD_UI · Andy Dev Design</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { flex: 1, padding: 56, justifyContent: 'center', overflow: 'hidden' },
  orb1: { position: 'absolute', width: 440, height: 440, borderRadius: 220, backgroundColor: 'rgba(45,212,160,0.18)', top: -140, right: -120 },
  orb2: { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(245,158,11,0.10)', bottom: -90, left: -70 },
  logoCard: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 14, marginBottom: 36 },
  heroTitle: { color: '#fff', fontSize: 40, fontWeight: '800', letterSpacing: -1, lineHeight: 48 },
  heroSub: { color: 'rgba(255,255,255,0.78)', fontSize: 16, marginTop: 14, maxWidth: 460, lineHeight: 24 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 34, maxWidth: 620 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  tileIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  tileText: { color: '#fff', fontWeight: '700' },
  formSide: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  copy: { color: colors.textSubtle, fontSize: 12, marginTop: 12 },
});
