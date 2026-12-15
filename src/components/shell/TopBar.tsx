import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { colors, font, radius, shadow } from '@/theme';
import { findTitle, isLiveHref } from '@/navigation/menu';
import { Badge, IconButton } from '@/components/ui';
import { PopIn } from '@/components/ui/motion';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore } from '@/context/store';

export function TopBar({ onMenu, compact, onLogout }: { onMenu: () => void; compact: boolean; onLogout: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useStore();
  const [menu, setMenu] = useState(false);
  const { title } = findTitle(pathname);

  return (
    <View style={s.bar}>
      <IconButton icon="menu" onPress={onMenu} color={colors.text} label="Toggle menu" />
      <View style={{ flex: 1 }}>
        <Text style={s.crumb} numberOfLines={1}>
          AD_UI <Text style={{ color: colors.textSubtle }}>/</Text> <Text style={{ color: colors.text }}>{title}</Text>
        </Text>
      </View>
      {isLiveHref('/support-chat') && <IconButton icon="chatbubbles-outline" badge={3} onPress={() => router.push('/support-chat')} color={colors.text} label="Support chat" />}
      {isLiveHref('/notifications') && <IconButton icon="notifications-outline" badge={5} onPress={() => router.push('/notifications')} color={colors.text} label="Notifications" />}
      <Pressable onPress={() => setMenu(true)} style={s.profile} accessibilityLabel="Profile menu">
        <PersonImage name={profile.name} uri={profile.image} size={34} />
        {!compact && (
          <View>
            <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }}>{profile.name}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>Super Admin</Text>
          </View>
        )}
        <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
      </Pressable>

      <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={{ flex: 1 }} onPress={() => setMenu(false)}>
          <PopIn visible={menu} style={s.dropdown}>
            <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 6 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{profile.name}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>{profile.email}</Text>
              <Badge label="Super Admin" tone="brand" />
            </View>
            {[
              ...(isLiveHref('/account') ? [{ icon: 'settings-outline', label: 'Account Setting', on: () => router.push('/account') }] : []),
              { icon: 'log-out-outline', label: 'Logout', on: onLogout },
            ].map((m) => (
              <Pressable
                key={m.label}
                onPress={() => {
                  setMenu(false);
                  m.on();
                }}
                style={({ hovered }: any) => [s.ddItem, hovered && { backgroundColor: colors.brandTint }]}
              >
                <Ionicons name={m.icon as any} size={18} color={m.label === 'Logout' ? colors.danger : colors.text} />
                <Text style={{ color: m.label === 'Logout' ? colors.danger : colors.text, fontWeight: '600' }}>{m.label}</Text>
              </Pressable>
            ))}
          </PopIn>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    height: 64, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.94)',
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  crumb: { fontSize: 13, color: colors.textMuted, fontWeight: '600', fontFamily: font.family },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8 },
  dropdown: { position: 'absolute', top: 60, right: 16, width: 250, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, ...(shadow.card as object) },
  ddItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
});
