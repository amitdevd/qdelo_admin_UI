import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppModal, Badge, Button, ErrorText, Input } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { pickFile } from '@/utils/pickFile';
import { colors } from '@/theme';

export function PopularTag({ tag }: { tag: string | null }) {
  if (!tag) return null;
  return <Badge label={tag} tone={tag === 'Most Popular' ? 'success' : 'warning'} icon={tag === 'Most Popular' ? 'trending-up' : 'trending-down'} />;
}

/** Image + name modal used for categories and sub-categories (pages 134–135, 138–140). */
export function NameImageModal({ title, initial, taken, placeholder = 'Eg. Mexican', onClose, onSave }: { title: string; initial: { name: string; image?: string }; taken: string[]; placeholder?: string; onClose: () => void; onSave: (v: { name: string; image?: string }) => void }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={title} width={420}>
      <View style={{ gap: 14 }}>
        <Pressable onPress={async () => { const p = await pickFile('image/*'); if (p) setV({ ...v, image: p.uri }); }} style={{ alignItems: 'center', gap: 6, alignSelf: 'center' }}>
          <PersonImage name={v.name || '?'} uri={v.image} size={72} />
          <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Upload Image</Text>
        </Pressable>
        <Input label="Name" placeholder={placeholder} value={v.name} onChangeText={(name) => setV({ ...v, name })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.name ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            const n = v.name.trim();
            if (!n) return setErr('Enter the name');
            if (taken.includes(n.toLowerCase())) return setErr(`${n} already exists`);
            onSave({ ...v, name: n });
          }}
        />
      </View>
    </AppModal>
  );
}
