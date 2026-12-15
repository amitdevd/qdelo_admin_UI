import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Small motion kit built on React Native's Animated (no extra packages, works on web, iOS and Android).
 * Every helper respects the OS "reduce motion" setting.
 */

export const NATIVE = Platform.OS !== 'web';

let reduce = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => (reduce = !!v))
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => (reduce = v));

export const reduceMotion = () => reduce;

export const ease = Easing.bezier(0.22, 1, 0.36, 1); // easeOutQuint-ish

/** Fades + slides children in when they mount (or when `trigger` changes). */
export function FadeIn({
  children,
  delay = 0,
  duration = 380,
  from = 12,
  trigger,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  from?: number;
  trigger?: unknown;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: ease, useNativeDriver: NATIVE });
    a.start();
    return () => a.stop();
  }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Springs from small to full size; used for modals and success icons. */
export function PopIn({ children, visible = true, style, from = 0.92 }: { children: React.ReactNode; visible?: boolean; style?: StyleProp<ViewStyle>; from?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return v.setValue(0);
    if (reduce) return v.setValue(1);
    v.setValue(0);
    Animated.spring(v, { toValue: 1, friction: 7, tension: 90, useNativeDriver: NATIVE }).start();
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View
      style={[style, { opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/** Counts a number up from 0 when it first appears or changes. */
export function CountUp({ value, format = (n) => n.toLocaleString('en-IN'), duration = 900, style, numberOfLines }: { value: number; format?: (n: number) => string; duration?: number; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const [shown, setShown] = useState(reduce ? value : 0);
  const prev = useRef(0);
  useEffect(() => {
    if (reduce) return setShown(value);
    const start = prev.current;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const k = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (value - start) * k));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <Text style={style} numberOfLines={numberOfLines}>{format(shown)}</Text>;
}

/** Animated value that follows `to` with a spring. Handy for toggles, tabs and drawers. */
export function useSpring(to: number, config: { friction?: number; tension?: number; immediate?: boolean } = {}) {
  const v = useRef(new Animated.Value(to)).current;
  useEffect(() => {
    if (reduce || config.immediate) return v.setValue(to);
    Animated.spring(v, { toValue: to, friction: config.friction ?? 8, tension: config.tension ?? 120, useNativeDriver: false }).start();
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/**
 * Smooth CSS transitions for hover / focus colour changes on web (no-op on native).
 * Never include `transform` for elements that Animated also drives, or the two fight.
 */
export function webTransition(props = 'background-color, border-color, color, box-shadow, opacity, filter', ms = 180): object {
  if (Platform.OS !== 'web' || reduce) return {};
  return { transitionProperty: props, transitionDuration: `${ms}ms`, transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' };
}

/**
 * Mount/unmount with an enter AND exit animation.
 * Returns `mounted` (keep rendering while it animates out) and `t` (0 hidden → 1 shown).
 */
export function usePresence(visible: boolean, { enter = 260, exit = 180 }: { enter?: number; exit?: number } = {}) {
  const t = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reduce) return t.setValue(1);
      t.setValue(0);
      const a = Animated.spring(t, { toValue: 1, friction: 8, tension: 95, useNativeDriver: NATIVE });
      a.start();
      return () => a.stop();
    }
    if (reduce) { t.setValue(0); setMounted(false); return; }
    const a = Animated.timing(t, { toValue: 0, duration: exit, easing: Easing.in(Easing.cubic), useNativeDriver: NATIVE });
    a.start(({ finished }) => finished && setMounted(false));
    return () => a.stop();
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  return { mounted, t, enter };
}

/** Keeps the last non-empty value while something animates out (so a closing popup doesn't go blank). */
export function useLatest<T>(value: T, keep: boolean): T {
  const ref = useRef(value);
  if (keep) ref.current = value;
  return keep ? value : ref.current;
}

/** Horizontal shake whenever `trigger` changes to a truthy value (form errors). */
export function useShake(trigger: unknown) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger || reduce) return;
    v.setValue(0);
    Animated.sequence([6, -6, 4, -4, 2, 0].map((x) => Animated.timing(v, { toValue: x, duration: 45, useNativeDriver: NATIVE }))).start();
  }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps
  return { transform: [{ translateX: v }] };
}

/** Springs to 1 when `on` turns true (a check mark or radio dot "popping" in). */
export function usePop(on: boolean) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return v.setValue(on ? 1 : 0);
    Animated.spring(v, { toValue: on ? 1 : 0, friction: 5, tension: 220, useNativeDriver: NATIVE }).start();
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** Lifts a card a few px with a stronger shadow while hovered (web) — pass Pressable's `hovered`. */
export function useHoverLift(hovered: boolean, lift = 3) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    Animated.spring(v, { toValue: hovered ? 1 : 0, friction: 9, tension: 170, useNativeDriver: NATIVE }).start();
  }, [hovered]); // eslint-disable-line react-hooks/exhaustive-deps
  return { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] }) }] };
}

/** Press-scale feedback for any Pressable: spread the returned handlers and wrap content in Animated.View with `style`. */
export function usePressScale(scaleTo = 0.96) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => () => {
    if (reduce) return;
    Animated.spring(v, { toValue: x, friction: 6, tension: 260, useNativeDriver: NATIVE }).start();
  };
  return { onPressIn: to(scaleTo), onPressOut: to(1), style: { transform: [{ scale: v }] } };
}
