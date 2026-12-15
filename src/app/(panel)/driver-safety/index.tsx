import React, { useState } from 'react';
import { Image, Linking, Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, Page, PageHeader, Row, SearchInput, SuccessModal, type Column } from '@/components/ui';
import { useFleet } from '@/context/fleet';
import type { SafetyMaterial } from '@/data/drivers';
import { colors, radius } from '@/theme';

type Pop = { kind: 'desc' | 'video' | 'doc'; m: SafetyMaterial } | null;

/** Pages 158–160, 162 — Drivers safety material management. */
export default function DriverSafety() {
  const router = useRouter();
  const { safety } = useFleet();
  const [q, setQ] = useState('');
  const [pop, setPop] = useState<Pop>(null);
  const [del, setDel] = useState<SafetyMaterial | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const rows = safety.list.filter((m) => !q.trim() || m.title.toLowerCase().includes(q.trim().toLowerCase()));

  const viewBtn = (kind: NonNullable<Pop>['kind'], has: (m: SafetyMaterial) => boolean) => (m: SafetyMaterial) =>
    has(m) ? <CellAction icon={kind === 'video' ? 'play-circle-outline' : kind === 'doc' ? 'document-text-outline' : 'eye-outline'} a11y={`View ${kind} of ${m.title}`} onPress={() => setPop({ kind, m })} /> : <Text style={{ color: colors.textSubtle }}>—</Text>;

  const cols: Column<SafetyMaterial>[] = [
    { key: 'addedOn', title: 'Added on', width: 100 },
    { key: 'title', title: 'Title', width: 260, sortable: true, render: (m) => <Text style={{ fontWeight: '700', color: colors.text }}>{m.title}</Text> },
    { key: 'desc', title: 'View Description', width: 120, align: 'center', render: viewBtn('desc', () => true) },
    { key: 'video', title: 'View Video', width: 100, align: 'center', render: viewBtn('video', (m) => !!m.video) },
    { key: 'doc', title: 'View Document', width: 110, align: 'center', render: viewBtn('doc', (m) => !!m.doc) },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (m) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${m.title}`} onPress={() => router.push({ pathname: '/driver-safety/form', params: { id: m.id } })} />
          <CellAction icon="trash-outline" a11y={`Delete ${m.title}`} color={colors.danger} onPress={() => setDel(m)} />
        </Row>
      ),
    },
  ];

  const m = pop?.m;
  return (
    <Page>
      <PageHeader title="Drivers safety material management" subtitle="Videos, documents and guides shown in the delivery partner app" actions={<Button title="Add new" icon="add" onPress={() => router.push('/driver-safety/form')} />} />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search title" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No safety material yet" />

      <AppModal visible={pop?.kind === 'desc'} onClose={() => setPop(null)} title="Description" width={640}>
        {m && (
          <View style={{ gap: 14 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{m.title}</Text>
            {m.sections.map((s, i) => (
              <View key={i} style={{ gap: 8 }}>
                {s.image && <Image source={{ uri: s.image }} style={{ width: '100%', height: 200, borderRadius: radius.md }} resizeMode="cover" />}
                <Text style={{ color: colors.text, lineHeight: 22 }}>{s.text}</Text>
              </View>
            ))}
          </View>
        )}
      </AppModal>

      <AppModal visible={pop?.kind === 'video'} onClose={() => setPop(null)} title={m?.video?.name ?? 'Video'} width={720}>
        {m?.video &&
          (m.video.uri && Platform.OS === 'web' ? (
            React.createElement('video', { src: m.video.uri, controls: true, style: { width: '100%', borderRadius: 12, background: '#000' } })
          ) : (
            <View style={{ height: 320, borderRadius: radius.md, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Ionicons name="play-circle" size={64} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '700' }}>{m.video.name}</Text>
              <Text style={{ color: colors.textOnDarkMuted, fontSize: 12 }}>Demo file. Uploaded videos play here.</Text>
            </View>
          ))}
      </AppModal>

      <AppModal visible={pop?.kind === 'doc'} onClose={() => setPop(null)} title="Document" width={460}>
        {m?.doc && (
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 120, height: 150, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="document-text" size={56} color={colors.brand} />
            </View>
            <Text style={{ fontWeight: '700', color: colors.text }}>{m.doc.name}</Text>
            <Button title="Open document" icon="open-outline" variant="outline" disabled={!m.doc.uri} onPress={() => m.doc?.uri && Linking.openURL(m.doc.uri)} />
          </View>
        )}
      </AppModal>

      <ConfirmModal
        visible={!!del}
        title="Delete safety material"
        message={`Delete "${del?.title}"? Drivers will no longer see it.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          safety.remove(del!.id);
          setToast('Safety material deleted');
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
