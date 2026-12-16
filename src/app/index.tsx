import React, { useRef } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Head } from 'expo-router/head';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui';
import { FadeIn, webTransition } from '@/components/ui/motion';
import { Logo } from '@/components/shell/Logo';
import { useAuth } from '@/context/auth';
import { MENU } from '@/navigation/menu';
import { LiveBoard } from '@/features/landing/LiveBoard';
import { colors, radius } from '@/theme';

const GITHUB = 'https://github.com/amitdevd/qdelo_admin_UI';

const SERVICES = [
  { icon: 'restaurant-outline', name: 'Restaurants', text: 'Menus with sizes, add-ons and prep times. Delivery and take-away orders.' },
  { icon: 'basket-outline', name: 'Grocery', text: 'Catalogue by sub-category and pack size. Daily, weekly and monthly repeat orders.' },
  { icon: 'medkit-outline', name: 'Pharmacy', text: 'Drug types and prescription checks before an order leaves the store.' },
  { icon: 'cube-outline', name: 'Parcel', text: 'Vehicle and goods types, restricted items, and fares by distance and weight.' },
] as const;

const FLOW = [
  { title: 'Placed', text: 'A new-order alert appears. Accept it with a preparation time, or reject it with a reason.' },
  { title: 'Preparing', text: 'The store packs the order. You can change the rider or the promised delivery time.' },
  { title: 'On the way', text: 'Follow the rider on the map and move the status along if needed.' },
  { title: 'Delivered', text: 'The invoice is ready. Refund to the source account or the wallet when something went wrong.' },
  { title: 'Settled', text: 'Commission is kept and the vendor payout goes out with a receipt.' },
];

/** Sidebar modules grouped the way an operations team works. Labels come straight from the app menu. */
const GROUPS: { title: string; slugs: string[] }[] = [
  { title: 'Stores and catalogue', slugs: ['restaurants', 'grocery-stores', 'pharmacy-stores', 'drug-types', 'categories', 'products', 'delete-product-requests', 'commission', 'vehicle-types', 'fare'] },
  { title: 'Riders', slugs: ['delivery-boys', 'delivery-teams', 'shifts', 'allocation', 'driver-safety', 'driver-bonus', 'driver-perks', 'heat-map'] },
  { title: 'Orders', slugs: ['orders', 'schedule-orders'] },
  { title: 'Customers', slugs: ['customers', 'ratings', 'feedback', 'loyalty', 'refer', 'membership', 'delete-requests'] },
  { title: 'Marketing', slugs: ['coupons', 'vouchers', 'offers', 'flash-sales', 'banners', 'popup-banners', 'newsletter', 'notifications', 'spin-win'] },
  { title: 'Money', slugs: ['payments', 'refunds', 'payouts', 'withdrawals'] },
  { title: 'Support and admin', slugs: ['dashboard', 'tickets', 'support-chat', 'reasons', 'reports', 'geofence', 'sub-admins', 'sub-admin-logs', 'account', 'cms'] },
];
const short = (label: string) => label.replace(/\s*Management$/i, '').replace(/\s*management$/i, '').trim();

/** Public landing page at "/". Signed-in admins get a shortcut to the dashboard. */
export default function Landing() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  const mid = width >= 700;
  const scroll = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);
  const spots = useRef<Record<string, number>>({});
  const mark = (k: string) => (e: { nativeEvent: { layout: { y: number } } }) => { spots.current[k] = e.nativeEvent.layout.y; };
  const go = (k: string) => scroll.current?.scrollTo({ y: Math.max(0, (spots.current[k] ?? 0) - 72), animated: true });
  const open = () => router.push((user ? '/dashboard' : '/login') as any);
  const cta = user ? 'Go to dashboard' : 'Open live demo';
  const pad = wide ? 64 : mid ? 40 : 20;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <Head>
        <title>AD_UI · Delivery admin console</title>
        <meta name="description" content="One admin console for food, grocery, pharmacy and parcel delivery: stores, riders, orders, offers and payouts." />
      </Head>

      {/* Navigation */}
      <View style={[s.nav, { paddingHorizontal: pad }]}>
        <Pressable onPress={() => scroll.current?.scrollTo({ y: 0, animated: true })} accessibilityLabel="Back to top">
          <Logo width={wide ? 150 : 120} />
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 28 : 10 }}>
          {wide && (
            <>
              <NavLink label="Services" onPress={() => go('services')} />
              <NavLink label="Order flow" onPress={() => go('flow')} />
              <NavLink label="Modules" onPress={() => go('modules')} />
            </>
          )}
          {!user && mid && <Button title="Sign in" variant="ghost" onPress={() => router.push('/login' as any)} />}
          <Button title={mid ? cta : user ? 'Dashboard' : 'Live demo'} onPress={open} />
        </View>
      </View>

      <ScrollView ref={scroll as any} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 0 }}>
        {/* Hero */}
        <View style={[s.hero, { paddingHorizontal: pad, flexDirection: wide ? 'row' : 'column', paddingTop: wide ? 72 : 40 }]}>
          <View style={{ flex: wide ? 1.05 : undefined, maxWidth: 620, gap: 22, alignSelf: wide ? 'auto' : 'stretch' }}>
            <FadeIn from={14} duration={520}>
              <Text style={[s.h1, { fontSize: wide ? 54 : mid ? 44 : 34, lineHeight: wide ? 60 : mid ? 50 : 40 }]}>
                Run food, grocery, pharmacy and parcel delivery from one admin console.
              </Text>
            </FadeIn>
            <FadeIn from={14} delay={90} duration={520}>
              <Text style={s.lead}>
                AD_UI gives your operations team one place to approve stores, dispatch riders, follow every order, run offers and settle payouts.
              </Text>
            </FadeIn>
            <FadeIn from={14} delay={170} duration={520} style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                <Button title={cta} size="lg" icon={user ? 'grid-outline' : 'play-circle-outline'} onPress={open} />
                <Button title="View code on GitHub" size="lg" variant="outline" icon="logo-github" onPress={() => Linking.openURL(GITHUB)} />
              </View>
              {!user && <Text style={s.hint}>Sign in with any email and a password of 6 or more characters. Everything inside is sample data.</Text>}
            </FadeIn>
          </View>
          <FadeIn from={24} delay={220} duration={640} style={{ flex: wide ? 1 : undefined, alignItems: wide ? 'flex-end' : 'stretch', alignSelf: wide ? 'auto' : 'stretch', marginTop: wide ? 0 : 36 }}>
            <LiveBoard />
          </FadeIn>
        </View>

        {/* Services */}
        <View onLayout={mark('services')} style={[s.section, { paddingHorizontal: pad }]}>
          <Text style={s.h2}>Four businesses, one set of tools</Text>
          <Text style={s.sub}>Each service keeps its own rules, while orders, riders and payouts share the same screens.</Text>
          <View style={{ flexDirection: mid ? 'row' : 'column', flexWrap: 'wrap', marginTop: 32 }}>
            {SERVICES.map((sv, i) => (
              <View key={sv.name} style={[s.service, { width: wide ? '25%' : mid ? '50%' : '100%' }, i > 0 && (wide ? s.ruleLeft : !mid ? s.ruleTop : i % 2 === 1 ? s.ruleLeft : s.ruleTop), mid && !wide && i >= 2 && s.ruleTop]}>
                <Ionicons name={sv.icon} size={26} color={colors.brand} />
                <Text style={s.serviceName}>{sv.name}</Text>
                <Text style={s.body}>{sv.text}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Order flow: a real sequence, so it is numbered */}
        <View onLayout={mark('flow')} style={[s.section, s.flowBand, { paddingHorizontal: pad }]}>
          <Text style={s.h2}>From the first tap to the vendor payout</Text>
          <Text style={s.sub}>What the admin sees and can do at each stage of an order.</Text>
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 0 : 22, marginTop: 36 }}>
            {FLOW.map((f, i) => (
              <View key={f.title} style={{ flex: wide ? 1 : undefined, flexDirection: wide ? 'column' : 'row', gap: 14 }}>
                <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center' }}>
                  <View style={s.step}><Text style={s.stepNum}>{i + 1}</Text></View>
                  {i < FLOW.length - 1 && <View style={wide ? s.lineH : s.lineV} />}
                </View>
                <View style={{ flex: 1, paddingRight: wide ? 24 : 0, gap: 6 }}>
                  <Text style={s.stepTitle}>{f.title}</Text>
                  <Text style={s.body}>{f.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Modules */}
        <View onLayout={mark('modules')} style={[s.section, s.dark, { paddingHorizontal: pad }]}>
          <Text style={[s.h2, { color: '#fff' }]}>Everything in the sidebar</Text>
          <Text style={[s.sub, { color: colors.textOnDarkMuted }]}>{MENU.length} modules, grouped the way an operations team works.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 36, rowGap: 32 }}>
            {GROUPS.map((g) => (
              <View key={g.title} style={{ width: wide ? '25%' : mid ? '50%' : '100%', paddingRight: 24, gap: 10 }}>
                <Text style={s.groupTitle}>{g.title}</Text>
                {g.slugs.map((slug) => {
                  const m = MENU.find((x) => x.slug === slug);
                  if (!m) return null;
                  return (
                    <View key={slug} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Ionicons name={m.icon} size={15} color={colors.brandBright} />
                      <Text style={s.module}>{short(m.label)}</Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <Text style={s.stack}>Built with Expo, React Native Web, TypeScript and expo-router. It runs in the browser today, and the same code can ship as Android and iOS apps.</Text>
        </View>

        {/* Closing call to action */}
        <View style={[s.section, { paddingHorizontal: pad, alignItems: mid ? 'flex-start' : 'stretch' }]}>
          <View style={[s.closing, { flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start' }]}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={s.h2}>See it with sample data</Text>
              <Text style={s.body}>Approve a coupon, assign a rider, settle a payout. Nothing you do in the demo is saved, so try anything.</Text>
            </View>
            <Button title={cta} size="lg" icon={user ? 'grid-outline' : 'play-circle-outline'} onPress={open} />
          </View>
        </View>

        {/* Footer */}
        <View style={[s.footer, { paddingHorizontal: pad, flexDirection: mid ? 'row' : 'column' }]}>
          <View style={{ gap: 8 }}>
            <Logo width={120} />
            <Text style={s.foot}>Designed and built by Andy Dev Design. © {new Date().getFullYear()}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 22, alignItems: 'center' }}>
            <NavLink label="GitHub" onPress={() => Linking.openURL(GITHUB)} />
            <NavLink label={user ? 'Dashboard' : 'Sign in'} onPress={open} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function NavLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ hovered, focused }: any) => [{ paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: hovered || focused ? colors.brand : 'transparent' }, webTransition('border-color, color')]}>
      {({ hovered }: any) => <Text style={{ fontWeight: '700', color: hovered ? colors.brandDeep : colors.text, fontSize: 14 }}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  nav: { height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: 'rgba(255,255,255,0.96)', zIndex: 10 },
  hero: { gap: 48, paddingBottom: 88, alignItems: 'center', backgroundColor: colors.brandTint },
  h1: { color: colors.text, fontWeight: '800', letterSpacing: -1.6 },
  lead: { color: colors.textMuted, fontSize: 18, lineHeight: 28, maxWidth: 540 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19, maxWidth: 480 },
  section: { paddingVertical: 88 },
  h2: { color: colors.text, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, maxWidth: 640 },
  sub: { color: colors.textMuted, fontSize: 16, lineHeight: 24, marginTop: 10, maxWidth: 560 },
  body: { color: colors.textMuted, fontSize: 15, lineHeight: 23, maxWidth: 420 },
  service: { paddingVertical: 8, paddingHorizontal: 24, paddingLeft: 0, gap: 10, marginBottom: 20 },
  ruleLeft: { borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 24 },
  ruleTop: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 24 },
  serviceName: { fontSize: 19, fontWeight: '800', color: colors.text },
  flowBand: { backgroundColor: colors.surfaceAlt, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  stepNum: { color: '#fff', fontWeight: '900' },
  lineH: { flex: 1, height: 2, backgroundColor: colors.brandSoft, marginHorizontal: 8 },
  lineV: { width: 2, flex: 1, minHeight: 28, backgroundColor: colors.brandSoft, marginVertical: 6 },
  stepTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  dark: { backgroundColor: colors.ink },
  groupTitle: { color: '#fff', fontWeight: '800', fontSize: 15, marginBottom: 4 },
  module: { color: colors.textOnDark, fontSize: 14 },
  stack: { color: colors.textOnDarkMuted, fontSize: 14, lineHeight: 21, marginTop: 48, maxWidth: 640 },
  closing: { width: '100%', gap: 24, padding: 32, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.brandSoft, backgroundColor: colors.brandTint },
  footer: { paddingVertical: 32, borderTopWidth: 1, borderTopColor: colors.border, justifyContent: 'space-between', gap: 20 },
  foot: { color: colors.textMuted, fontSize: 13 },
});
