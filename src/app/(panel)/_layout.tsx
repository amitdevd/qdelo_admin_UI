import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Redirect, Slot, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { ConfirmModal } from '@/components/ui';
import { NATIVE, reduceMotion } from '@/components/ui/motion';

// Material "standard" curve: starts and ends softly, no overshoot.
const SMOOTH = Easing.bezier(0.4, 0, 0.2, 1);
const glide = (v: Animated.Value, toValue: number, native: boolean, duration = 300) =>
  reduceMotion() ? v.setValue(toValue) : Animated.timing(v, { toValue, duration, easing: SMOOTH, useNativeDriver: native }).start();
import { useAuth } from '@/context/auth';
import { colors } from '@/theme';

export default function PanelLayout() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 1024;
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [askLogout, setAskLogout] = useState(false);
  // Desktop: 0 = full sidebar, 1 = mini. Width can't use the native driver.
  const mini = useRef(new Animated.Value(0)).current;
  // Mobile drawer: 0 = closed, 1 = open. Only transform/opacity, so native driver is fine.
  const slide = useRef(new Animated.Value(0)).current;
  const [drawerMounted, setDrawerMounted] = useState(false);
  useEffect(() => glide(mini, collapsed ? 1 : 0, false), [collapsed]);
  useEffect(() => {
    if (drawer) setDrawerMounted(true);
    glide(slide, drawer ? 1 : 0, NATIVE, drawer ? 320 : 260);
  }, [drawer]);

  if (!user) return <Redirect href="/login" />;

  const openLogout = () => {
    setDrawer(false);
    setAskLogout(true);
  };

  return (
    <SafeAreaView style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.ink }} edges={['top', 'left', 'right']}>
      {wide && <Sidebar t={mini} onLogout={openLogout} />}
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar compact={width < 720} onMenu={() => (wide ? setCollapsed((c) => !c) : setDrawer(true))} onLogout={openLogout} />
        <View style={{ flex: 1 }}>
          <Slot />
        </View>
      </View>
      {!wide && drawerMounted && (
        <View style={StyleSheet.absoluteFill} pointerEvents={drawer ? 'auto' : 'none'}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: slide }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setDrawer(false)} accessibilityLabel="Close menu" />
          </Animated.View>
          <Animated.View style={{ height: '100%', width: 288, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-300, 0], extrapolate: 'clamp' }) }] }}>
            <Sidebar onNavigate={() => setDrawer(false)} onLogout={openLogout} />
          </Animated.View>
        </View>
      )}
      {/* Wireframe page 8 */}
      <ConfirmModal
        visible={askLogout}
        title="Logout"
        message="Are you sure you want to log out?"
        confirmText="Yes"
        danger
        onClose={() => setAskLogout(false)}
        onConfirm={() => {
          setAskLogout(false);
          signOut();
          router.replace('/login');
        }}
      />
    </SafeAreaView>
  );
}
