import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { colors } from '@/theme';

/** Dimmed backdrop that fades with the popup. */
export function Backdrop({ t }: { t: Animated.Value }) {
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]} />;
}

/** Popup sheet: rises a little and scales up on open, sinks and fades on close. */
export const sheetMotion = (t: Animated.Value) => ({
  opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
  transform: [
    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) },
    { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
  ],
});
