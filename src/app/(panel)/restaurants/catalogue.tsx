import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Input, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, Toggle, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { useStore } from '@/context/store';
import { MASTER_CATEGORIES, wholeWeek, type Addon, type MenuCategory, type MenuItem } from '@/data/vendors';
import { useVendorParam } from '@/features/vendors/VendorPages';
import { pickFile } from '@/utils/pickFile';
import { colors, radius } from '@/theme';

const TABS = ['Categories', 'Add-ons'] as const;

/** Pages 42–44 (categories) and 52–53 (add-ons). */
export default function Catalogue() {
  const router = useRouter();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Categories');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<MenuCategory | null>(null);
  const [addon, setAddon] = useState<Addon | null>(null);
  const [del, setDel] = useState<{ kind: 'cat' | 'addon'; id: string; name: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const t = q.trim().toLowerCase();
  const cats = v.categories.filter((c) => !t || c.name.toLowerCase().includes(t));
  const addons = v.addons.filter((a) => !t || a.name.toLowerCase().includes(t));

  const catCols: Column<MenuCategory>[] = [
    { key: 'img', title: 'Category Image', width: 120, render: (c) => <PersonImage name={c.name} uri={c.image} size={40} /> },
    { key: 'name', title: 'Category', width: 200, render: (c) => <Text style={{ fontWeight: '700', color: colors.text }}>{c.name}</Text> },
    { key: 'count', title: 'Items', width: 90, value: (c) => v.items.filter((i) => i.catId === c.id).length },
    { key: 'view', title: 'View Items', width: 120, render: (c) => <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/restaurants/items', params: { id: v.id, cat: c.id } })} /> },
    {
      key: 'actions', title: 'Action', width: 110,
      render: (c) => (
        <Row gap={4}>
          <CellAction icon="create-outline" onPress={() => setCat(c)} />
          <CellAction icon="trash-outline" color={colors.danger} onPress={() => setDel({ kind: 'cat', id: c.id, name: c.name })} />
        </Row>
      ),
    },
  ];

  const addonCols: Column<Addon>[] = [
    { key: 'img', title: 'Add-on Image', width: 110, render: (a) => <PersonImage name={a.name} uri={a.image} size={40} /> },
    { key: 'name', title: 'Add-on Name', width: 170, render: (a) => <Text style={{ fontWeight: '700', color: colors.text }}>{a.name}</Text> },
    { key: 'type', title: 'Type', width: 100 },
    { key: 'priceType', title: 'Price Type', width: 100 },
    { key: 'price', title: 'Price', width: 90, render: (a) => (a.priceType === 'Free' ? '—' : `₹${a.price}`) },
    { key: 'discounted', title: 'Discounted Price', width: 120, render: (a) => (a.priceType === 'Free' ? '—' : `₹${a.discounted}`) },
    {
      key: 'actions', title: 'Action', width: 150,
      render: (a) => (
        <Row gap={6}>
          <CellAction icon="create-outline" onPress={() => setAddon(a)} />
          <CellAction icon="trash-outline" color={colors.danger} onPress={() => setDel({ kind: 'addon', id: a.id, name: a.name })} />
          <Toggle value={a.active} onChange={(on) => updateVendor(v.id, (x) => ({ ...x, addons: x.addons.map((y) => (y.id === a.id ? { ...y, active: on } : y)) }))} />
        </Row>
      ),
    },
  ];

  const importBulk = async () => {
    const f = await pickFile('.csv,text/csv');
    if (!f) return;
    try {
      const text = await (await fetch(f.uri)).text();
      const lines = text.split(/\r?\n/).map((l) => l.split(',').map((x) => x.replace(/^"|"$/g, '').trim()));
      const head = lines[0].map((h) => h.toLowerCase());
      const col = (k: string) => head.findIndex((h) => h.includes(k));
      const [iN, iC, iP, iT] = [col('name'), col('categ'), col('price'), col('type')];
      if (iN < 0 || iC < 0 || iP < 0) return setToast('CSV needs "name", "category" and "price" columns');
      updateVendor(v.id, (x) => {
        const categories = [...x.categories];
        const items = [...x.items];
        lines.slice(1).filter((r) => r[iN] && r[iC]).forEach((r, k) => {
          let c = categories.find((c2) => c2.name.toLowerCase() === r[iC].toLowerCase());
          if (!c) {
            c = { id: `cat${Date.now()}${k}`, name: r[iC] };
            categories.push(c);
          }
          const price = Number(r[iP]) || 0;
          items.push({
            id: `it${Date.now()}${k}`, catId: c.id, addedOn: new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2'), sku: `SKU${Date.now().toString().slice(-5)}${k}`,
            name: r[iN], type: iT >= 0 && /non/i.test(r[iT]) ? 'Non-Veg' : 'Veg', prepTime: 20, minQty: 1, maxQty: 10, rating: 0, price, discounted: price,
            description: '', metaTitle: '', metaDescription: '', outOfStock: false, customizations: [], sizes: [], addonIds: [], availability: wholeWeek(),
          } as MenuItem);
        });
        return { ...x, categories, items };
      });
      setToast(`${lines.length - 1} products imported`);
    } catch {
      setToast('Could not read that file');
    }
  };

  return (
    <Page>
      <PageHeader
        title="Catalogue"
        subtitle={`${v.store.name} · ${v.categories.length} categories · ${v.items.length} items`}
        onBack={() => router.back()}
        actions={<Button title="Import bulk Products" icon="cloud-upload-outline" variant="outline" onPress={importBulk} />}
      />
      <View style={{ maxWidth: 360 }}>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </View>
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder={tab === 'Categories' ? 'Search category' : 'Search add-on'} />
        <View style={{ marginLeft: 'auto' }}>
          {tab === 'Categories' ? (
            <Button title="Add new category" icon="add" onPress={() => setCat({ id: '', name: '' })} />
          ) : (
            <Button title="Add new Add-on" icon="add" onPress={() => setAddon({ id: '', name: '', type: 'Veg', priceType: 'Paid', price: 0, discounted: 0, active: true })} />
          )}
        </View>
      </Row>
      {tab === 'Categories' ? <DataTable columns={catCols} data={cats} emptyText="No categories" /> : <DataTable columns={addonCols} data={addons} emptyText="No add-ons" />}

      {cat && (
        <CategoryModal
          initial={cat}
          taken={v.categories.filter((c) => c.id !== cat.id).map((c) => c.name)}
          onClose={() => setCat(null)}
          onSave={(c) => {
            updateVendor(v.id, (x) => ({ ...x, categories: c.id ? x.categories.map((y) => (y.id === c.id ? c : y)) : [...x.categories, { ...c, id: `cat${Date.now()}` }] }));
            setToast(cat.id ? 'Category updated' : 'Category added');
            setCat(null);
          }}
        />
      )}
      {addon && (
        <AddonModal
          initial={addon}
          onClose={() => setAddon(null)}
          onSave={(a) => {
            updateVendor(v.id, (x) => ({ ...x, addons: a.id ? x.addons.map((y) => (y.id === a.id ? a : y)) : [...x.addons, { ...a, id: `ad${Date.now()}` }] }));
            setToast(addon.id ? 'Add-on updated' : 'Add-on added');
            setAddon(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title={del?.kind === 'cat' ? 'Delete category' : 'Delete add-on'}
        message={del?.kind === 'cat' ? `Delete ${del?.name}? Its ${v.items.filter((i) => i.catId === del?.id).length} items will be deleted too.` : `Delete ${del?.name}? It will be removed from every item.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          const d = del!;
          updateVendor(v.id, (x) =>
            d.kind === 'cat'
              ? { ...x, categories: x.categories.filter((c) => c.id !== d.id), items: x.items.filter((i) => i.catId !== d.id) }
              : { ...x, addons: x.addons.filter((a) => a.id !== d.id), items: x.items.map((i) => ({ ...i, addonIds: i.addonIds.filter((z) => z !== d.id) })) },
          );
          setToast(`${d.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function ImagePick({ uri, name, onPick, label = 'Upload Image' }: { uri?: string; name: string; onPick: (u: string) => void; label?: string }) {
  return (
    <Pressable
      onPress={async () => {
        const f = await pickFile('image/*');
        if (f) onPick(f.uri);
      }}
      style={{ alignItems: 'center', gap: 6, alignSelf: 'center' }}
    >
      {uri || name ? (
        <PersonImage name={name || '?'} uri={uri} size={72} />
      ) : (
        <View style={{ width: 72, height: 72, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandTint }}>
          <Ionicons name="image-outline" size={24} color={colors.brand} />
        </View>
      )}
      <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

/** Pages 43–44 */
function CategoryModal({ initial, taken, onClose, onSave }: { initial: MenuCategory; taken: string[]; onClose: () => void; onSave: (c: MenuCategory) => void }) {
  const [c, setC] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const options = MASTER_CATEGORIES.filter((m) => !taken.includes(m));
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit Category' : 'Add new Category'} width={440}>
      <View style={{ gap: 14 }}>
        <ImagePick uri={c.image} name={c.name} onPick={(image) => setC({ ...c, image })} label="Upload category image" />
        <Select label="Select Category" options={options} value={c.name || undefined} onChange={(name) => setC({ ...c, name })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add category'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!c.name) return setErr('Select a category');
            onSave(c);
          }}
        />
      </View>
    </AppModal>
  );
}

/** Page 53 */
function AddonModal({ initial, onClose, onSave }: { initial: Addon; onClose: () => void; onSave: (a: Addon) => void }) {
  const [a, setA] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const num = (t: string) => Number(t.replace(/[^\d]/g, '')) || 0;
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit Add-on' : 'Add new Add-on'} width={480}>
      <View style={{ gap: 14 }}>
        <ImagePick uri={a.image} name={a.name} onPick={(image) => setA({ ...a, image })} label="Upload Item Image" />
        <Input label="Add-on name" placeholder="e.g. Coke" value={a.name} onChangeText={(name) => setA({ ...a, name })} />
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Add-on Type</Text>
          <Tabs size="sm" tabs={['Veg', 'Non-Veg', 'Vegan'] as const} value={a.type} onChange={(type) => setA({ ...a, type })} />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Price Type</Text>
          <Tabs size="sm" tabs={['Free', 'Paid'] as const} value={a.priceType} onChange={(priceType) => setA({ ...a, priceType, ...(priceType === 'Free' ? { price: 0, discounted: 0 } : {}) })} />
        </View>
        {a.priceType === 'Paid' && (
          <Row gap={10}>
            <Input label="Item Price" placeholder="Eg. 499" keyboardType="number-pad" value={a.price ? String(a.price) : ''} onChangeText={(t) => setA({ ...a, price: num(t) })} containerStyle={{ flex: 1 }} />
            <Input label="Discounted Price" placeholder="Eg. 399" keyboardType="number-pad" value={a.discounted ? String(a.discounted) : ''} onChangeText={(t) => setA({ ...a, discounted: num(t) })} containerStyle={{ flex: 1 }} />
          </Row>
        )}
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add Add-ons'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!a.name.trim()) return setErr('Enter the add-on name');
            if (a.priceType === 'Paid' && !(a.price > 0)) return setErr('Enter the price');
            if (a.priceType === 'Paid' && a.discounted > a.price) return setErr('Discounted price cannot be more than the price');
            onSave({ ...a, name: a.name.trim(), discounted: a.priceType === 'Paid' ? a.discounted || a.price : 0 });
          }}
        />
      </View>
    </AppModal>
  );
}
