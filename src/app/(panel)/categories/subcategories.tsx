import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, CellAction, ConfirmModal, DataTable, Page, PageHeader, Row, SearchInput, Select, SuccessModal, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useCatalog } from '@/context/catalog';
import { KIND_LABEL, popularity, type MasterSub } from '@/data/catalog';
import { NameImageModal, PopularTag } from '@/features/catalog/bits';
import { colors } from '@/theme';

/** Pages 137–139 — sub-categories of a grocery or pharmacy category. */
export default function SubCategories() {
  const router = useRouter();
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const { cats, subs } = useCatalog();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<MasterSub | null>(null);
  const [del, setDel] = useState<MasterSub | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const parents = cats.list.filter((c) => c.kind !== 'restaurant');
  const parent = parents.find((c) => c.id === cat) ?? parents[0];
  const mine = subs.list.filter((s) => s.catId === parent?.id);
  const rows = mine.filter((s) => !q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase()));

  const cols: Column<MasterSub>[] = [
    { key: 'img', title: 'Sub-Category image', width: 130, render: (s) => <PersonImage name={s.name} uri={s.image} size={40} /> },
    { key: 'name', title: 'Sub-Category Name', width: 220, sortable: true, render: (s) => <View style={{ gap: 4 }}><Text style={{ fontWeight: '700', color: colors.text }}>{s.name}</Text><PopularTag tag={popularity(s, mine)} /></View> },
    { key: 'items', title: 'Total Items', width: 100, sortable: true },
    { key: 'orders', title: 'Total Orders', width: 110, sortable: true },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (s) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${s.name}`} onPress={() => setEdit(s)} />
          <CellAction icon="trash-outline" a11y={`Delete ${s.name}`} color={colors.danger} onPress={() => setDel(s)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Sub-categories"
        subtitle={parent ? `${KIND_LABEL[parent.kind]} · ${parent.name}` : undefined}
        onBack={() => router.back()}
        actions={<Button title="Add new" icon="add" disabled={!parent} onPress={() => setEdit({ id: '', catId: parent!.id, name: '', items: 0, orders: 0 })} />}
      />
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder="Search sub-category" />
        <Select compact options={parents.map((c) => `${KIND_LABEL[c.kind]} · ${c.name}`)} value={parent ? `${KIND_LABEL[parent.kind]} · ${parent.name}` : undefined} onChange={(l) => router.setParams({ cat: parents.find((c) => `${KIND_LABEL[c.kind]} · ${c.name}` === l)!.id })} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No sub-categories yet" />
      {edit && (
        <NameImageModal
          title={edit.id ? 'Edit' : 'Add New'}
          placeholder="Eg. Breads"
          initial={edit}
          taken={mine.filter((s) => s.id !== edit.id).map((s) => s.name.toLowerCase())}
          onClose={() => setEdit(null)}
          onSave={(v) => {
            subs.save({ ...edit, ...v, id: edit.id || `ms${Date.now()}` });
            setToast(edit.id ? 'Sub-category updated' : 'Sub-category added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete sub-category"
        message={`Delete ${del?.name}?`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          subs.remove(del!.id);
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
