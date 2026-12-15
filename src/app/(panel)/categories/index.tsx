import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Note, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useCatalog } from '@/context/catalog';
import { KIND_LABEL, popularity, type Featured, type MasterCategory, type StoreKind } from '@/data/catalog';
import { NameImageModal, PopularTag } from '@/features/catalog/bits';
import { colors } from '@/theme';

const TABS = ['Restaurant', 'Grocery', 'Pharmacy', 'Featured Category'] as const;
type Tab = (typeof TABS)[number];
const KIND: Record<string, StoreKind> = { Restaurant: 'restaurant', Grocery: 'grocery', Pharmacy: 'pharmacy' };

/** Pages 130–136, 140–141 — Category & sub-category management. */
export default function Categories() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { cats, subs, featured } = useCatalog();
  const [tab, setTab] = useState<Tab>((TABS as readonly string[]).includes(params.tab ?? '') ? (params.tab as Tab) : 'Restaurant');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<MasterCategory | null>(null);
  const [del, setDel] = useState<MasterCategory | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (tab === 'Featured Category') {
    return (
      <Page>
        <PageHeader title="Category & sub category management" />
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <FeaturedTab onToast={setToast} />
        <SuccessModal message={toast} onClose={() => setToast(null)} />
      </Page>
    );
  }

  const kind = KIND[tab];
  const mine = cats.list.filter((c) => c.kind === kind);
  const rows = mine.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const subCount = (id: string) => subs.list.filter((s) => s.catId === id).length;
  const isFeatured = (id: string) => featured.list.some((f) => f.catId === id);

  const cols: Column<MasterCategory>[] = [
    { key: 'img', title: 'Category image', width: 110, render: (c) => <PersonImage name={c.name} uri={c.image} size={40} /> },
    {
      key: 'name', title: 'Category Name', width: 220, sortable: true,
      render: (c) => (
        <View style={{ gap: 4 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{c.name}</Text>
          <PopularTag tag={popularity(c, mine)} />
        </View>
      ),
    },
    ...(kind === 'restaurant'
      ? []
      : [{ key: 'subs', title: 'View Sub-Categories', width: 150, render: (c: MasterCategory) => <Button title={`View (${subCount(c.id)})`} size="sm" variant="secondary" onPress={() => router.push({ pathname: '/categories/subcategories', params: { cat: c.id } })} /> }]),
    { key: 'items', title: 'Total Items', width: 100, sortable: true },
    { key: 'orders', title: 'Total Orders', width: 110, sortable: true },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (c) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${c.name}`} onPress={() => setEdit(c)} />
          <CellAction icon="trash-outline" a11y={`Delete ${c.name}`} color={colors.danger} onPress={() => setDel(c)} />
        </Row>
      ),
    },
  ];

  return (
    <Page>
      <PageHeader title="Category & sub category management" />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder={`Search ${tab.toLowerCase()} category`} />
        <View style={{ marginLeft: 'auto' }}>
          <Button title="Add new" icon="add" onPress={() => setEdit({ id: '', kind, name: '', items: 0, orders: 0 })} />
        </View>
      </Row>
      <Note>"Most popular" and "Least popular" tags are set automatically from the highest and lowest total orders in each category list.</Note>
      <DataTable columns={cols} data={rows} emptyText="No categories" />

      {edit && (
        <NameImageModal
          title={edit.id ? 'Edit' : 'Add New'}
          initial={edit}
          taken={mine.filter((c) => c.id !== edit.id).map((c) => c.name.toLowerCase())}
          onClose={() => setEdit(null)}
          onSave={(v) => {
            cats.save({ ...edit, ...v, id: edit.id || `m${kind[0]}${Date.now()}` });
            setToast(edit.id ? 'Category updated' : 'Category added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete category"
        message={
          del
            ? `Delete ${del.name}?${subCount(del.id) ? ` Its ${subCount(del.id)} sub-categories will be deleted too.` : ''}${isFeatured(del.id) ? ' It will also be removed from Featured categories.' : ''}`
            : ''
        }
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          subs.list.filter((s) => s.catId === del!.id).forEach((s) => subs.remove(s.id));
          featured.list.filter((f) => f.catId === del!.id).forEach((f) => featured.remove(f.id));
          cats.remove(del!.id);
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/** Pages 131–133 — categories shown on the customer home page. */
function FeaturedTab({ onToast }: { onToast: (m: string) => void }) {
  const { cats, featured } = useCatalog();
  const [type, setType] = useState('All types');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Featured | null>(null);
  const [del, setDel] = useState<Featured | null>(null);
  const catOf = (f: Featured) => cats.list.find((c) => c.id === f.catId);
  const rows = featured.list.filter((f) => (type === 'All types' || KIND_LABEL[f.kind] === type) && (!q.trim() || (catOf(f)?.name ?? '').toLowerCase().includes(q.trim().toLowerCase())));

  const cols: Column<Featured>[] = [
    { key: 'type', title: 'Type', width: 120, value: (f) => KIND_LABEL[f.kind] },
    { key: 'img', title: 'Category image', width: 110, render: (f) => <PersonImage name={catOf(f)?.name ?? '?'} uri={catOf(f)?.image} size={40} /> },
    { key: 'name', title: 'Category Name', width: 220, value: (f) => catOf(f)?.name ?? '—', render: (f) => <Text style={{ fontWeight: '700', color: colors.text }}>{catOf(f)?.name ?? '—'}</Text> },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (f) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit featured ${catOf(f)?.name}`} onPress={() => setEdit(f)} />
          <CellAction icon="trash-outline" a11y={`Remove featured ${catOf(f)?.name}`} color={colors.danger} onPress={() => setDel(f)} />
        </Row>
      ),
    },
  ];

  return (
    <>
      <Row wrap gap={10}>
        <Select compact options={['All types', 'Restaurant', 'Grocery', 'Pharmacy']} value={type} onChange={setType} />
        <SearchInput value={q} onChange={setQ} placeholder="Search featured category" />
        <View style={{ marginLeft: 'auto' }}>
          <Button title="Add new" icon="add" onPress={() => setEdit({ id: '', kind: 'restaurant', catId: '' })} />
        </View>
      </Row>
      <Note>Featured categories are shown on the home page of the customer app, in this order.</Note>
      <DataTable columns={cols} data={rows} emptyText="No featured categories" />
      {edit && (
        <FeaturedModal
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={(f) => {
            featured.save({ ...f, id: f.id || `f${Date.now()}` });
            onToast(edit.id ? 'Featured category updated' : 'Featured category added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Remove from featured"
        message={`Remove ${del ? catOf(del)?.name : ''} from the customer home page? The category itself is not deleted.`}
        confirmText="Remove"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          featured.remove(del!.id);
          onToast('Removed from featured');
          setDel(null);
        }}
      />
    </>
  );
}

const KINDS = ['Restaurant', 'Grocery', 'Pharmacy'] as const;

/** Pages 132 (Add New) and 133 (Edit). */
function FeaturedModal({ initial, onClose, onSave }: { initial: Featured; onClose: () => void; onSave: (f: Featured) => void }) {
  const { cats, featured } = useCatalog();
  const [f, setF] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const options = cats.list.filter((c) => c.kind === f.kind && (c.id === initial.catId || !featured.list.some((x) => x.catId === c.id)));
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit' : 'Add New'} width={440}>
      <View style={{ gap: 12 }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Select type</Text>
        <Tabs size="sm" tabs={KINDS} value={KIND_LABEL[f.kind] as (typeof KINDS)[number]} onChange={(k) => setF({ ...f, kind: KIND[k], catId: '' })} />
        <Select label="Select Category" options={options.map((c) => c.name)} value={cats.list.find((c) => c.id === f.catId)?.name} onChange={(n) => setF({ ...f, catId: options.find((c) => c.name === n)!.id })} />
        {options.length === 0 && <Text style={{ color: colors.textMuted, fontSize: 12 }}>Every {KIND_LABEL[f.kind].toLowerCase()} category is already featured.</Text>}
        <ErrorText>{err}</ErrorText>
        <Button title={initial.id ? 'Save Changes' : 'Add'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => (f.catId ? onSave(f) : setErr('Select a category'))} />
      </View>
    </AppModal>
  );
}
