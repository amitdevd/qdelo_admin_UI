import React, { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius } from '@/theme';
import { FadeIn, useShake, webTransition } from './motion';

/** dd/mm/yyyy text field that inserts the slashes while typing. */
export function DateInput({ label, value, onChange, placeholder = 'dd/mm/yyyy' }: { label?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const mask = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 8);
    return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
  };
  return (
    <View style={{ flexGrow: 1, flexBasis: 140, minWidth: 130 }}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <FocusBox>
        {(focus) => (
          <>
            <Ionicons name="calendar-outline" size={16} color={colors.brand} />
            <TextInput value={value} onChangeText={(t) => onChange(mask(t))} placeholder={placeholder} placeholderTextColor={colors.textSubtle} keyboardType="number-pad" style={s.input} {...focus} />
          </>
        )}
      </FocusBox>
    </View>
  );
}

/** Search box used above every list. */
export function SearchInput({ value, onChange, placeholder = 'Search' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <FocusBox style={{ flexGrow: 1, minWidth: 220, maxWidth: 420 }}>
      {(focus, on) => (
        <>
          <Ionicons name="search" size={16} color={on ? colors.brand : colors.textSubtle} />
          <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.textSubtle} style={s.input} {...focus} />
          {!!value && (
            <FadeIn from={0} duration={160}>
              <Pressable onPress={() => onChange('')} accessibilityLabel="Clear search" hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={colors.textSubtle} />
              </Pressable>
            </FadeIn>
          )}
        </>
      )}
    </FocusBox>
  );
}

/** Input shell that glows while its field is focused. */
function FocusBox({ children, style }: { children: (focus: { onFocus: () => void; onBlur: () => void }, on: boolean) => React.ReactNode; style?: object }) {
  const [on, setOn] = useState(false);
  return (
    <View style={[s.box, webTransition(), on && s.focus, style]}>
      {children({ onFocus: () => setOn(true), onBlur: () => setOn(false) }, on)}
    </View>
  );
}

/** Small "Label: error" helper under form fields. Shakes each time a new error appears. */
export function ErrorText({ children }: { children?: string | null }) {
  const shake = useShake(children);
  if (!children) return null;
  return (
    <FadeIn from={-4} duration={220} trigger={children}>
      <Animated.View style={shake}>
        <Text style={{ color: colors.danger, fontSize: 12, marginTop: -6 }}>{children}</Text>
      </Animated.View>
    </FadeIn>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6, fontFamily: font.family },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  focus: { borderColor: colors.brand, backgroundColor: colors.brandTint, ...(Platform.OS === 'web' ? ({ boxShadow: '0 0 0 3px rgba(15,155,116,0.14)' } as object) : {}) },
  input: { flex: 1, fontSize: 14, color: colors.text, outlineStyle: 'none', minWidth: 0, fontFamily: font.family } as any,
});
