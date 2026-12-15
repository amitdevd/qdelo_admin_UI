import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radius, shadow } from '@/theme';
import type { IconName } from '@/navigation/menu';
import { Backdrop, sheetMotion } from './modalMotion';
import { FadeIn, useHoverLift, usePop, usePresence, usePressScale, useSpring, webTransition } from './motion';

/* ---------------------------------- Button --------------------------------- */

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'dark';
type Size = 'sm' | 'md' | 'lg';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  disabled,
  style,
  full,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}) {
  // Every variant has the same 1.5px border (transparent on filled ones) so heights always line up.
  const pad = size === 'sm' ? { h: 32, px: 12, fs: 12, ic: 14 } : size === 'lg' ? { h: 48, px: 24, fs: 15, ic: 18 } : { h: 40, px: 16, fs: 13, ic: 16 };
  const isGrad = variant === 'primary' || variant === 'danger' || variant === 'success';
  const grad = variant === 'danger' ? gradients.danger : variant === 'success' ? gradients.success : gradients.brand;
  const fg = variant === 'outline' ? colors.brand : variant === 'ghost' ? colors.text : variant === 'secondary' ? colors.brandDeep : '#fff';
  const press = usePressScale(size === 'sm' ? 0.94 : 0.97);
  const off = disabled || loading;
  const [hover, setHover] = useState(false);
  const lift = useHoverLift(hover && !off, size === 'sm' ? 1 : 2);

  const inner = (
    <View style={[styles.btnInner, { height: pad.h - 3, paddingHorizontal: pad.px }]}>
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={pad.ic} color={fg} />}
          <Text style={[styles.btnText, { color: fg, fontSize: pad.fs }]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      accessibilityLabel={title}
      style={[styles.btn, full && { alignSelf: 'stretch' }, style]}
    >
      {({ hovered }: any) => (
        <Animated.View
          style={[
            styles.btnShell,
            { height: pad.h },
            variant === 'secondary' && { backgroundColor: hovered ? colors.brandSoft : colors.brandTint, borderColor: colors.brandSoft },
            variant === 'outline' && { borderColor: colors.brand, backgroundColor: hovered ? colors.brandTint : '#fff' },
            variant === 'ghost' && { backgroundColor: hovered ? '#E2EAE7' : '#EEF3F1', borderColor: '#E2EAE7' },
            variant === 'dark' && { backgroundColor: colors.ink, borderColor: colors.ink },
            variant === 'primary' && !off && (shadow.glow as object),
            hovered && !off && isGrad && styles.btnHover,
            off && { opacity: 0.5 },
            webTransition('background-color, border-color, box-shadow, filter, opacity'),
            { transform: [...press.style.transform, ...lift.transform] },
          ]}
        >
          {isGrad ? (
            <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.sm }]} />
          ) : null}
          {inner}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color = colors.textMuted,
  bg,
  size = 18,
  badge,
  label,
}: {
  icon: IconName;
  onPress?: () => void;
  color?: string;
  bg?: string;
  size?: number;
  badge?: number;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      style={({ hovered }: any) => [
        styles.iconBtn,
        { backgroundColor: bg ?? (hovered ? colors.brandTint : 'transparent') },
        webTransition(),
      ]}
    >
      <Ionicons name={icon} size={size} color={color} />
      {!!badge && <BadgeDot n={badge} />}
    </Pressable>
  );
}

/** Counter dot that bounces whenever the number changes. */
function BadgeDot({ n }: { n: number }) {
  const v = usePop(true);
  useEffect(() => {
    v.setValue(0.4);
    Animated.spring(v, { toValue: 1, friction: 4, tension: 200, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View style={[styles.badgeDot, { transform: [{ scale: v }] }]}>
      <Text style={styles.badgeDotText}>{n > 99 ? '99+' : n}</Text>
    </Animated.View>
  );
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return <View style={[styles.card, padded && { padding: 18 }, style]}>{children}</View>;
}

export function SectionTitle({ title, right, subtitle }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitleText}>{title}</Text>
        {!!subtitle && <Text style={styles.muted}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/* ---------------------------------- Inputs --------------------------------- */

export function Input({
  label,
  icon,
  secure,
  style,
  containerStyle,
  right,
  ...rest
}: TextInputProps & {
  label?: string;
  icon?: IconName;
  secure?: boolean;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const [hidden, setHidden] = useState(!!secure);
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputWrap,
          webTransition(),
          rest.multiline && { height: undefined, minHeight: 96, alignItems: 'flex-start', paddingVertical: 10 },
          focus && styles.inputFocus,
        ]}
      >
        {icon && <Ionicons name={icon} size={17} color={focus ? colors.brand : colors.textSubtle} />}
        <TextInput
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={hidden}
          {...rest}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[styles.input, rest.multiline && { textAlignVertical: 'top', minHeight: 76 }, style]}
        />
        {secure && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={8}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={colors.textMuted} />
          </Pressable>
        )}
        {right}
      </View>
    </View>
  );
}

export function DateField({ label, value, placeholder = 'dd/mm/yyyy', time }: { label?: string; value?: string; placeholder?: string; time?: boolean }) {
  return (
    <Input
      label={label}
      defaultValue={value}
      placeholder={time ? 'hh:mm' : placeholder}
      right={<Ionicons name={time ? 'time-outline' : 'calendar-outline'} size={17} color={colors.brand} />}
      containerStyle={{ minWidth: 130, flexGrow: 1, flexBasis: 130 }}
    />
  );
}

/** Lightweight dropdown that opens a list in a modal (works the same on web, iOS and Android). */
export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  compact,
  multi,
  values,
  onChangeMulti,
}: {
  label?: string;
  value?: string;
  options: string[];
  onChange?: (v: string) => void;
  placeholder?: string;
  compact?: boolean;
  multi?: boolean;
  values?: string[];
  onChangeMulti?: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const { mounted, t } = usePresence(open);
  const chevron = useSpring(open ? 1 : 0, { friction: 8, tension: 160 });
  const display = multi ? (values?.length ? values.join(', ') : placeholder) : value ?? placeholder;
  return (
    <View style={{ gap: 6, minWidth: compact ? 120 : 160 }}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <Pressable onPress={() => setOpen(true)} style={({ hovered }: any) => [styles.inputWrap, compact && { height: 36 }, webTransition(), (hovered || open) && { borderColor: colors.brand }]}>
        <Text style={[styles.input, { color: value || values?.length ? colors.text : colors.textSubtle }]} numberOfLines={1}>
          {display}
        </Text>
        <Animated.View style={{ transform: [{ rotate: chevron.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Ionicons name="chevron-down" size={16} color={open ? colors.brand : colors.textMuted} />
        </Animated.View>
      </Pressable>
      {mounted && (
        <Modal transparent visible animationType="none" onRequestClose={() => setOpen(false)}>
          <Backdrop t={t} />
          <Pressable style={styles.selectOverlay} onPress={() => setOpen(false)} disabled={!open}>
            <Animated.View style={[{ width: '100%', maxWidth: 360 }, sheetMotion(t)]}>
              <Pressable style={styles.selectSheet}>
                <Text style={[styles.sectionTitleText, { marginBottom: 8 }]}>{label ?? placeholder}</Text>
                <ScrollView style={{ maxHeight: 360 }}>
                  {options.map((o, i) => {
                    const selected = multi ? values?.includes(o) : value === o;
                    return (
                      <FadeIn key={o} delay={Math.min(i, 10) * 18} duration={240} from={6}>
                        <Pressable
                          onPress={() => {
                            if (multi) {
                              const next = selected ? (values ?? []).filter((x) => x !== o) : [...(values ?? []), o];
                              onChangeMulti?.(next);
                            } else {
                              onChange?.(o);
                              setOpen(false);
                            }
                          }}
                          style={({ hovered }: any) => [styles.selectRow, webTransition(), (hovered || selected) && { backgroundColor: colors.brandTint }]}
                        >
                          <Text style={{ flex: 1, color: selected ? colors.brand : colors.text, fontWeight: selected ? '600' : '400' }}>{o}</Text>
                          <Pop on={!!selected}><Ionicons name="checkmark" size={18} color={colors.brand} /></Pop>
                        </Pressable>
                      </FadeIn>
                    );
                  })}
                </ScrollView>
                {multi && <Button title="Done" onPress={() => setOpen(false)} style={{ marginTop: 10 }} />}
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

/** Scales its child in/out (check marks, radio dots). */
function Pop({ on, children }: { on: boolean; children: React.ReactNode }) {
  const v = usePop(on);
  return <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ scale: v }] }}>{children}</Animated.View>;
}

/* ------------------------------ Toggles & picks ---------------------------- */

export function Toggle({ value, onChange, label }: { value: boolean; onChange?: (v: boolean) => void; label?: string }) {
  const v = useSpring(value ? 1 : 0, { friction: 7, tension: 160 });
  return (
    <Pressable onPress={() => onChange?.(!value)} style={styles.toggleRow} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}>
      {!!label && <Text style={styles.toggleLabel}>{label}</Text>}
      <View style={styles.track}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[styles.thumb, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }, { scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.85, 1] }) }] }]} />
      </View>
    </Pressable>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange?: (v: boolean) => void; label?: string }) {
  return (
    <Pressable onPress={() => onChange?.(!checked)} style={styles.toggleRow} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label}>
      <View style={[styles.check, webTransition(), checked && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
        <Pop on={checked}><Ionicons name="checkmark" size={13} color="#fff" /></Pop>
      </View>
      {!!label && <Text style={styles.toggleLabel}>{label}</Text>}
    </Pressable>
  );
}

export function RadioGroup({ options, value, onChange }: { options: string[]; value?: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 10 }}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={styles.toggleRow} accessibilityRole="radio" accessibilityState={{ checked: value === o }}>
          <View style={[styles.radio, webTransition(), value === o && { borderColor: colors.brand }]}>
            <Pop on={value === o}><View style={styles.radioDot} /></Pop>
          </View>
          <Text style={styles.toggleLabel}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* --------------------------------- Display --------------------------------- */

type Tone = 'brand' | 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'dark';
const TONES: Record<Tone, [string, string]> = {
  brand: [colors.brandSoft, colors.brandDeep],
  success: [colors.successSoft, colors.success],
  danger: [colors.dangerSoft, colors.danger],
  warning: [colors.warningSoft, colors.warning],
  info: [colors.infoSoft, colors.info],
  neutral: ['#EEF3F1', colors.textMuted],
  dark: [colors.ink, '#fff'],
};

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon && <Ionicons name={icon} size={11} color={fg} />}
      <Text style={[styles.badgeText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  active: 'success', completed: 'success', resolved: 'success', delivered: 'success', confirmed: 'success', approved: 'success',
  'profile verified': 'success', credit: 'success', online: 'success', idle: 'success',
  pending: 'warning', 'in progress': 'warning', 'on the way': 'info', accepted: 'info', arrived: 'info', started: 'brand',
  'on its way': 'info', 'picked up': 'brand', 'on ride': 'brand', open: 'danger',
  cancelled: 'danger', rejected: 'danger', deleted: 'danger', blocked: 'danger', expired: 'danger', debit: 'danger',
  'driver not assigned': 'danger', 'logged out': 'neutral', offline: 'neutral',
};

export function StatusPill({ status }: { status: string }) {
  return <Badge label={status} tone={STATUS_TONE[status.toLowerCase()] ?? 'neutral'} />;
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline'}
          size={size}
          color="#F5A524"
        />
      ))}
    </View>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <LinearGradient colors={gradients.brand} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.36 }}>{initials}</Text>
    </LinearGradient>
  );
}

export function KeyValue({ rows, columns = 1 }: { rows: [string, React.ReactNode][]; columns?: 1 | 2 }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {rows.map(([k, v]) => (
        <View key={k} style={[styles.kvRow, { width: columns === 2 ? '50%' : '100%' }]}>
          <Text style={styles.kvKey}>{k}</Text>
          {typeof v === 'string' || typeof v === 'number' ? <Text style={styles.kvVal}>{v}</Text> : <View style={{ flex: 1.3 }}>{v}</View>}
        </View>
      ))}
    </View>
  );
}

export function Row({ children, gap = 12, wrap, style }: { children: React.ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Grid({ children, min = 260, gap = 16 }: { children: React.ReactNode; min?: number; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {React.Children.map(children, (c) => (c ? <View style={{ flexGrow: 1, flexBasis: min, minWidth: Math.min(min, 280) }}>{c}</View> : null))}
    </View>
  );
}

export const styles = StyleSheet.create({
  btn: { borderRadius: radius.sm, alignSelf: 'flex-start' },
  btnShell: { borderRadius: radius.sm, borderWidth: 1.5, borderColor: 'transparent', overflow: 'hidden', justifyContent: 'center' },
  btnHover: Platform.select({ web: { filter: 'brightness(1.07)' } as any, default: {} }),
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  btnText: { fontWeight: '600', letterSpacing: 0.2, fontFamily: font.family },
  iconBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  badgeDot: {
    position: 'absolute', top: 2, right: 0, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  badgeDotText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, ...(shadow.card as object) },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  sectionTitleText: { fontSize: font.h3, fontWeight: '700', color: colors.text, fontFamily: font.family },
  muted: { color: colors.textMuted, fontSize: font.small, fontFamily: font.family },
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.3, fontFamily: font.family },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 12, backgroundColor: '#fff',
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
  },
  inputFocus: { borderColor: colors.brand, backgroundColor: colors.brandTint, ...(Platform.OS === 'web' ? ({ boxShadow: '0 0 0 3px rgba(15,155,116,0.14)' } as object) : {}) },
  input: { flex: 1, minWidth: 0, fontSize: 14, color: colors.text, fontFamily: font.family, outlineStyle: 'none' } as any,
  selectOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  selectSheet: { width: '100%', backgroundColor: '#fff', borderRadius: radius.lg, padding: 16 },
  selectRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10, borderRadius: radius.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleLabel: { fontSize: 14, color: colors.text, fontFamily: font.family },
  track: { width: 40, height: 22, borderRadius: 11, backgroundColor: '#D3DEDA', justifyContent: 'center', overflow: 'hidden' },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', marginLeft: 2, ...(Platform.OS === 'web' ? ({ boxShadow: '0 1px 3px rgba(0,0,0,0.25)' } as object) : { elevation: 2 }) },
  check: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { fontSize: 11, fontWeight: '600', fontFamily: font.family },
  kvRow: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  kvKey: { flex: 1, color: colors.textMuted, fontSize: 13, fontFamily: font.family },
  kvVal: { flex: 1.3, color: colors.text, fontSize: 13, fontWeight: '600', fontFamily: font.family },
});
