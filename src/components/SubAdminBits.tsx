import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Checkbox } from '@/components/ui';
import type { ModuleAccess } from '@/context/store';
import { colors, radius } from '@/theme';

export function PersonImage({ name, uri, size = 34 }: { name: string; uri?: string; size?: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return <Avatar name={name} size={size} />;
}

/** Module / View / Action grid used in Add-Edit sub-admin (pages 14–15) and View Modules (page 11). */
export function AccessTable({ access, onChange }: { access: ModuleAccess[]; onChange?: (a: ModuleAccess[]) => void }) {
  const editable = !!onChange;
  const rows = editable ? access : access.filter((a) => a.view || a.action);
  const allOn = access.every((a) => a.view && a.action);
  const set = (i: number, patch: Partial<ModuleAccess>) => {
    const next = access.map((a, j) => (j === i ? { ...a, ...patch } : a));
    onChange?.(next);
  };
  return (
    <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', backgroundColor: colors.ink2, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Text style={{ flex: 1, color: '#fff', fontWeight: '700', fontSize: 12 }}>Module</Text>
        <Text style={{ width: 80, color: '#fff', fontWeight: '700', fontSize: 12, textAlign: 'center' }}>View</Text>
        <Text style={{ width: 80, color: '#fff', fontWeight: '700', fontSize: 12, textAlign: 'center' }}>Action</Text>
      </View>
      {editable && (
        <Pressable
          onPress={() => onChange!(access.map((a) => ({ ...a, view: !allOn, action: !allOn })))}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: colors.brandTint }}
        >
          <Ionicons name={allOn ? 'checkbox' : 'square-outline'} size={18} color={colors.brand} />
          <Text style={{ fontWeight: '700', color: colors.brandDeep }}>{allOn ? 'Remove all access' : 'Give full access to all modules'}</Text>
        </Pressable>
      )}
      {rows.length === 0 && <Text style={{ padding: 16, color: colors.textMuted }}>No modules assigned.</Text>}
      {rows.map((a, i) => (
        <View key={a.module} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ flex: 1, color: colors.text, fontSize: 13 }}>{a.module}</Text>
          <View style={{ width: 80, alignItems: 'center' }}>
            {editable ? <Checkbox checked={a.view} onChange={(v) => set(i, v ? { view: true } : { view: false, action: false })} /> : <Ionicons name={a.view ? 'checkmark-circle' : 'close-circle'} size={18} color={a.view ? colors.success : colors.textSubtle} />}
          </View>
          <View style={{ width: 80, alignItems: 'center' }}>
            {editable ? <Checkbox checked={a.action} onChange={(v) => set(i, v ? { action: true, view: true } : { action: false })} /> : <Ionicons name={a.action ? 'checkmark-circle' : 'close-circle'} size={18} color={a.action ? colors.success : colors.textSubtle} />}
          </View>
        </View>
      ))}
    </View>
  );
}

export function DocList({ docs, onView }: { docs: string[]; onView?: (d: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {docs.map((d, i) => (
        <Pressable key={d + i} onPress={() => onView?.(d)} style={({ hovered }: any) => [{ width: 160, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: hovered ? colors.brand : colors.border, backgroundColor: colors.surfaceAlt, alignItems: 'center', gap: 8 }]}>
          <View style={{ width: 64, height: 76, borderRadius: 8, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="document-text" size={30} color={colors.brand} />
          </View>
          <Text style={{ fontWeight: '700', color: colors.text, fontSize: 12 }}>Document {String(i + 1).padStart(2, '0')}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }} numberOfLines={1}>
            {d}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
