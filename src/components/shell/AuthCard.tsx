import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, shadow } from '@/theme';
import { FadeIn, PopIn } from '@/components/ui/motion';

export function AuthCard({ title, subtitle, children, onBack, icon }: { title: string; subtitle?: string; children: React.ReactNode; onBack?: () => void; icon?: React.ComponentProps<typeof Ionicons>['name'] }) {
  return (
    <PopIn from={0.96} style={[s.card, shadow.card as object]}>
      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.accent} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        {onBack && (
          <Pressable onPress={onBack} style={s.back} accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
        )}
        {icon && (
          <View style={s.icon}>
            <Ionicons name={icon} size={20} color={colors.brand} />
          </View>
        )}
      </View>
      <Text style={s.title}>{title}</Text>
      {!!subtitle && <Text style={s.sub}>{subtitle}</Text>}
      <View style={{ marginTop: 24, gap: 16 }}>{children}</View>
    </PopIn>
  );
}

export function TextLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} disabled={disabled}>
      <Text style={{ color: disabled ? colors.textSubtle : colors.brand, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function FieldError({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <FadeIn from={-4} duration={220} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: -8 }}>
      <Ionicons name="alert-circle" size={14} color={colors.danger} />
      <Text style={{ color: colors.danger, fontSize: 12 }}>{children}</Text>
    </FadeIn>
  );
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 440, backgroundColor: '#fff', borderRadius: radius.xl, padding: 32, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  accent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  back: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#EEF3F1', alignItems: 'center', justifyContent: 'center' },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  sub: { color: colors.textMuted, marginTop: 6, lineHeight: 20 },
});
