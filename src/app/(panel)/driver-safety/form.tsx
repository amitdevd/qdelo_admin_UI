import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, Page, PageHeader, Row, SectionTitle, SuccessModal } from '@/components/ui';
import { useFleet } from '@/context/fleet';
import type { SafetyMaterial, SafetySection } from '@/data/drivers';
import { pickFile } from '@/utils/pickFile';
import { colors, radius } from '@/theme';

/** Pages 161 (Add new) and 163 (Edit). "Add more description" repeats the description box and image upload. */
export default function SafetyForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { safety } = useFleet();
  const existing = id ? safety.list.find((m) => m.id === id) : undefined;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [video, setVideo] = useState(existing?.video);
  const [doc, setDoc] = useState(existing?.doc);
  const [sections, setSections] = useState<SafetySection[]>(existing?.sections ?? [{ text: '' }]);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);

  const setSec = (i: number, p: Partial<SafetySection>) => setSections((l) => l.map((s, k) => (k === i ? { ...s, ...p } : s)));

  const submit = () => {
    const e: string[] = [];
    if (!title.trim()) e.push('Enter the title');
    if (!video && !doc) e.push('Upload a video or a document');
    if (!sections.some((s) => s.text.trim())) e.push('Add at least one description');
    setErrors(e);
    if (e.length) return;
    const m: SafetyMaterial = {
      id: existing?.id ?? `sm${Date.now()}`,
      addedOn: existing?.addedOn ?? new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2'),
      title: title.trim(),
      video,
      doc,
      sections: sections.filter((s) => s.text.trim() || s.image).map((s) => ({ ...s, text: s.text.trim() })),
    };
    safety.save(m);
    setDone(existing ? 'Changes saved' : 'Safety material added');
  };

  const FileSlot = ({ icon, label, file, accept, onPick, onClear }: { icon: any; label: string; file?: { name: string }; accept: string; onPick: (f: { name: string; uri?: string }) => void; onClear: () => void }) => (
    <Pressable
      onPress={async () => {
        const f = await pickFile(accept);
        onPick(f ?? { name: label.includes('Video') ? 'Safety video.mp4' : 'Safety guide.pdf' });
      }}
      style={({ hovered }: any) => [{ flex: 1, minWidth: 220, padding: 16, borderRadius: radius.md, borderWidth: 1.5, borderStyle: file ? 'solid' : 'dashed', borderColor: file ? colors.success : hovered ? colors.brand : colors.borderStrong, backgroundColor: file ? colors.successSoft : colors.brandTint, alignItems: 'center', gap: 6 }]}
    >
      <Ionicons name={file ? 'checkmark-circle' : icon} size={28} color={file ? colors.success : colors.brand} />
      <Text style={{ fontWeight: '700', color: colors.text }}>{label}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>{file?.name ?? 'Tap to upload'}</Text>
      {file && (
        <Pressable onPress={onClear} hitSlop={6}>
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>Remove</Text>
        </Pressable>
      )}
    </Pressable>
  );

  return (
    <Page>
      <PageHeader title={existing ? 'Edit' : 'Add new'} subtitle="Drivers safety material" onBack={() => router.back()} />
      <Card style={{ gap: 14 }}>
        <Input label="Title" placeholder="Eg. Helmet and riding safety" value={title} onChangeText={setTitle} />
        <Row gap={12} wrap style={{ alignItems: 'center' }}>
          <FileSlot icon="videocam-outline" label="Upload Video" file={video} accept="video/*" onPick={setVideo} onClear={() => setVideo(undefined)} />
          <Text style={{ color: colors.textMuted, fontWeight: '700' }}>Or</Text>
          <FileSlot icon="document-attach-outline" label="Upload Doc" file={doc} accept="application/pdf,.doc,.docx" onPick={setDoc} onClear={() => setDoc(undefined)} />
        </Row>
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Add Description" right={<Button title="Add more description" icon="add" variant="secondary" size="sm" onPress={() => setSections([...sections, { text: '' }])} />} />
        {sections.map((s, i) => (
          <View key={i} style={{ gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Section {i + 1}</Text>
              {sections.length > 1 && (
                <Pressable onPress={() => setSections(sections.filter((_, k) => k !== i))} hitSlop={8} accessibilityLabel={`Delete section ${i + 1}`}>
                  <Ionicons name="trash" size={18} color={colors.danger} />
                </Pressable>
              )}
            </Row>
            <Input multiline placeholder="Write the safety guidance" value={s.text} onChangeText={(text) => setSec(i, { text })} />
            <Row gap={12}>
              {s.image ? <Image source={{ uri: s.image }} style={{ width: 120, height: 80, borderRadius: radius.sm }} /> : null}
              <Button title={s.image ? 'Change image' : 'Add image'} icon="image-outline" variant="outline" size="sm" onPress={async () => { const p = await pickFile('image/*'); if (p) setSec(i, { image: p.uri }); }} />
              {s.image && <Button title="Remove" variant="ghost" size="sm" onPress={() => setSec(i, { image: undefined })} />}
            </Row>
          </View>
        ))}
      </Card>

      {errors.length > 0 && (
        <Card style={{ gap: 4, borderColor: colors.danger }}>
          {errors.map((e) => (
            <Text key={e} style={{ color: colors.danger, fontSize: 13 }}>{`• ${e}`}</Text>
          ))}
        </Card>
      )}
      <Row style={{ justifyContent: 'center' }}>
        <Button title="Cancel" variant="ghost" size="lg" style={{ minWidth: 140 }} onPress={() => router.back()} />
        <Button title={existing ? 'Save changes' : 'Add safety'} size="lg" style={{ minWidth: 200 }} onPress={submit} />
      </Row>
      <SuccessModal message={done} onClose={() => { setDone(null); router.replace('/driver-safety'); }} />
    </Page>
  );
}
