import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, Card, CellAction, ConfirmModal, DataTable, DateInput, ErrorText, Grid, Input, Note, Page, PageHeader, Row, SearchInput, SectionTitle, Select, Stars, SuccessModal, Tabs, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore } from '@/context/store';
import { DAYS, GROCERY_UNITS, PHARMACY_UNITS, STORE_MASTER, wholeWeek, type DayAvailability, type MenuCategory, type Product, type SubCategory, type Variant, type Vendor } from '@/data/vendors';
import { pickFile } from '@/utils/pickFile';
import { useVendorParam } from './VendorPages';
import { colors, radius } from '@/theme';

type StoreKind = 'grocery' | 'pharmacy';
const ddmmyyyy = (s: string) => s.replace(/\/(\d\d)$/, '/20$1');
export const isLowStock = (p: { stock: number; skuLimit: number }) => p.stock <= p.skuLimit;
const todayShort = () => new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2');

function ImagePick({ uri, name, onPick, label }: { uri?: string; name: string; onPick: (u: string) => void; label: string }) {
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

/** Category or sub-category picker (pages 69, 71, 92, 94). */
function PickModal({ title, label, options, initial, onClose, onSave }: { title: string; label: string; options: string[]; initial: { name: string; image?: string }; onClose: () => void; onSave: (v: { name: string; image?: string }) => void }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={title} width={440}>
      <View style={{ gap: 14 }}>
        <ImagePick uri={v.image} name={v.name} onPick={(image) => setV({ ...v, image })} label="Upload image" />
        <Select label={label} options={options} value={v.name || undefined} onChange={(name) => setV({ ...v, name })} />
        <ErrorText>{err}</ErrorText>
        <Button title={initial.name ? 'Save Changes' : title} style={{ alignSelf: 'center', minWidth: 180 }} onPress={() => (v.name ? onSave(v) : setErr(`Select a ${label.toLowerCase().replace('select ', '')}`))} />
      </View>
    </AppModal>
  );
}

/* ------------------------- Categories (pages 68–69, 91–92) ------------------------- */

export function StoreCategories({ kind, basePath }: { kind: StoreKind; basePath: string }) {
  const router = useRouter();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<MenuCategory | null>(null);
  const [del, setDel] = useState<MenuCategory | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const rows = v.categories.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const subCount = (id: string) => v.subCategories.filter((s) => s.catId === id).length;

  const cols: Column<MenuCategory>[] = [
    { key: 'img', title: 'Category Image', width: 120, render: (c) => <PersonImage name={c.name} uri={c.image} size={40} /> },
    { key: 'name', title: 'Category', width: 200, render: (c) => <Text style={{ fontWeight: '700', color: colors.text }}>{c.name}</Text> },
    { key: 'subs', title: 'Sub-categories', width: 110, value: (c) => subCount(c.id) },
    { key: 'view', title: 'View Sub-Category', width: 140, render: (c) => <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: `${basePath}/subcategories` as any, params: { id: v.id, cat: c.id } })} /> },
    {
      key: 'actions', title: 'Action', width: 110,
      render: (c) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${c.name}`} onPress={() => setEdit(c)} />
          <CellAction icon="trash-outline" a11y={`Delete ${c.name}`} color={colors.danger} onPress={() => setDel(c)} />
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
      const [iN, iC, iS, iP, iB] = [col('name'), head.findIndex((h) => h.startsWith('categ')), col('sub'), col('price'), col('brand')];
      if (iN < 0 || iC < 0 || iS < 0 || iP < 0) return setToast('CSV needs "name", "category", "sub-category" and "price" columns');
      let added = 0;
      updateVendor(v.id, (x) => {
        const categories = [...x.categories];
        const subCategories = [...x.subCategories];
        const products = [...x.products];
        lines.slice(1).filter((r) => r[iN] && r[iC] && r[iS]).forEach((r, k) => {
          let c = categories.find((c2) => c2.name.toLowerCase() === r[iC].toLowerCase());
          if (!c) categories.push((c = { id: `sc${Date.now()}${k}`, name: r[iC] }));
          let sc = subCategories.find((s2) => s2.catId === c!.id && s2.name.toLowerCase() === r[iS].toLowerCase());
          if (!sc) subCategories.push((sc = { id: `ss${Date.now()}${k}`, catId: c.id, name: r[iS] }));
          const price = Number(r[iP]) || 0;
          products.push({
            id: `p${Date.now()}${k}`, subId: sc.id, addedOn: todayShort(), name: r[iN], images: [], brand: iB >= 0 ? r[iB] : '', description: '', metaTitle: '', metaDescription: '',
            quantity: 1, unit: kind === 'grocery' ? 'Pieces' : 'Stripes', sku: `IMP${Date.now().toString().slice(-5)}${k}`, stock: 0, skuLimit: 10, price, discounted: price, rating: 0,
            minQty: 1, maxQty: 10, outOfStock: true, variants: [], availability: wholeWeek(), ...(kind === 'pharmacy' ? { prescription: false } : { diet: 'Veg' as const }),
          });
          added++;
        });
        return { ...x, categories, subCategories, products };
      });
      setToast(`Products imported. Set stock for them in View Items.`);
    } catch {
      setToast('Could not read that file');
    }
  };

  return (
    <Page>
      <PageHeader
        title="Catalogue"
        subtitle={`${v.store.name} · ${v.categories.length} categories · ${v.products.length} items`}
        onBack={() => router.back()}
        actions={
          <>
            <Button title="Import bulk Products" icon="cloud-upload-outline" variant="outline" onPress={importBulk} />
            <Button title="Add new category" icon="add" onPress={() => setEdit({ id: '', name: '' })} />
          </>
        }
      />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search category" />
      </Row>
      <LowStockNote v={v} />
      <DataTable columns={cols} data={rows} emptyText="No categories" />
      {edit && (
        <PickModal
          title={edit.id ? 'Edit Category' : 'Add new Category'}
          label="Select Category"
          options={STORE_MASTER[kind].categories.filter((m) => m === edit.name || !v.categories.some((c) => c.name === m))}
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={(c) => {
            updateVendor(v.id, (x) => ({ ...x, categories: edit.id ? x.categories.map((y) => (y.id === edit.id ? { ...y, ...c } : y)) : [...x.categories, { id: `sc${Date.now()}`, ...c }] }));
            setToast(edit.id ? 'Category updated' : 'Category added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete category"
        message={`Delete ${del?.name}? Its ${del ? subCount(del.id) : 0} sub-categories and their items will be deleted too.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          const subs = v.subCategories.filter((s) => s.catId === del!.id).map((s) => s.id);
          updateVendor(v.id, (x) => ({ ...x, categories: x.categories.filter((c) => c.id !== del!.id), subCategories: x.subCategories.filter((s) => s.catId !== del!.id), products: x.products.filter((p) => !subs.includes(p.subId)) }));
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function LowStockNote({ v, subId }: { v: Vendor; subId?: string }) {
  const low = v.products.filter((p) => (!subId || p.subId === subId) && (isLowStock(p) || p.variants.some(isLowStock)));
  if (!low.length) return null;
  return <Note tone="warning">{`Low stock alert: ${low.map((p) => p.name).join(', ')} ${low.length === 1 ? 'has' : 'have'} reached the SKU limit.`}</Note>;
}

/* ----------------------- Sub-categories (pages 70–71, 93–94) ----------------------- */

export function StoreSubCategories({ kind, basePath }: { kind: StoreKind; basePath: string }) {
  const router = useRouter();
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<SubCategory | null>(null);
  const [del, setDel] = useState<SubCategory | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const category = v.categories.find((c) => c.id === cat) ?? v.categories[0];
  const rows = v.subCategories.filter((s) => s.catId === category?.id && (!q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase())));
  const count = (id: string) => v.products.filter((p) => p.subId === id).length;

  const cols: Column<SubCategory>[] = [
    { key: 'img', title: 'Image', width: 90, render: (s) => <PersonImage name={s.name} uri={s.image} size={40} /> },
    { key: 'name', title: 'Sub-Category Name', width: 200, render: (s) => <Text style={{ fontWeight: '700', color: colors.text }}>{s.name}</Text> },
    { key: 'count', title: 'Items', width: 80, value: (s) => count(s.id) },
    { key: 'view', title: 'View Items', width: 120, render: (s) => <Button title="View" size="sm" variant="secondary" onPress={() => router.push({ pathname: `${basePath}/items` as any, params: { id: v.id, sub: s.id } })} /> },
    {
      key: 'actions', title: 'Action', width: 110,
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
        title="Sub-Categories"
        subtitle={`${v.store.name} · ${category?.name ?? ''}`}
        onBack={() => router.back()}
        actions={<Button title="Add new Sub-category" icon="add" onPress={() => setEdit({ id: '', catId: category!.id, name: '' })} />}
      />
      <Row wrap gap={10}>
        <SearchInput value={q} onChange={setQ} placeholder="Search sub-category" />
        <Select compact options={v.categories.map((c) => c.name)} value={category?.name} onChange={(n) => router.setParams({ cat: v.categories.find((c) => c.name === n)!.id })} />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No sub-categories in this category" />
      {edit && (
        <PickModal
          title={edit.id ? 'Edit Sub-category' : 'Add Sub-category'}
          label="Select Sub-category"
          options={STORE_MASTER[kind].subCategories.filter((m) => m === edit.name || !v.subCategories.some((s) => s.catId === edit.catId && s.name === m))}
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={(s) => {
            updateVendor(v.id, (x) => ({ ...x, subCategories: edit.id ? x.subCategories.map((y) => (y.id === edit.id ? { ...y, ...s } : y)) : [...x.subCategories, { id: `ss${Date.now()}`, catId: edit.catId, ...s }] }));
            setToast(edit.id ? 'Sub-category updated' : 'Sub-category added');
            setEdit(null);
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete sub-category"
        message={`Delete ${del?.name}? Its ${del ? count(del.id) : 0} items will be deleted too.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          updateVendor(v.id, (x) => ({ ...x, subCategories: x.subCategories.filter((s) => s.id !== del!.id), products: x.products.filter((p) => p.subId !== del!.id) }));
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/* ---------------------------- Items (pages 72–76, 95) ---------------------------- */

type Pop = { kind: 'nutrition' | 'variants' | 'desc' | 'dosage' | 'timings'; p: Product } | null;

export function StoreItems({ kind, basePath }: { kind: StoreKind; basePath: string }) {
  const router = useRouter();
  const { sub } = useLocalSearchParams<{ sub?: string }>();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pop, setPop] = useState<Pop>(null);
  const [del, setDel] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const g = kind === 'grocery';
  const subCat = v.subCategories.find((s) => s.id === sub) ?? v.subCategories[0];
  const live = pop ? v.products.find((p) => p.id === pop.p.id) ?? null : null;
  const patch = (id: string, fn: (p: Product) => Product) => updateVendor(v.id, (x) => ({ ...x, products: x.products.map((p) => (p.id === id ? fn(p) : p)) }));

  const rows = v.products.filter((p) => {
    if (p.subId !== subCat?.id) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(t)) return false;
    const d = dateNum(ddmmyyyy(p.addedOn));
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  const eye = (k: NonNullable<Pop>['kind']) => (p: Product) => <CellAction icon="eye-outline" a11y={`View ${k} of ${p.name}`} onPress={() => setPop({ kind: k, p })} />;

  const cols: Column<Product>[] = [
    { key: 'addedOn', title: 'Added on', width: 90 },
    { key: 'img', title: 'Image', width: 64, render: (p) => <PersonImage name={p.name} uri={p.images[0]} /> },
    {
      key: 'name', title: 'Item Name', width: 170, sortable: true,
      render: (p) => (
        <View style={{ gap: 3 }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{p.name}</Text>
          {p.outOfStock ? <Badge label="Out of stock" tone="danger" /> : isLowStock(p) ? <Badge label="Low stock" tone="warning" /> : null}
        </View>
      ),
    },
    g
      ? { key: 'diet', title: 'Dietary Preferences', width: 110, render: (p) => <Badge label={p.diet ?? '—'} tone={p.diet === 'Non-Veg' ? 'danger' : 'success'} /> }
      : { key: 'prescription', title: 'Prescription Required', width: 110, value: (p) => (p.prescription ? 'Yes' : 'No'), render: (p) => <Badge label={p.prescription ? 'Yes' : 'No'} tone={p.prescription ? 'warning' : 'neutral'} /> },
    { key: 'brand', title: 'Brand name', width: 120 },
    ...(g ? [{ key: 'nutrition', title: 'View Nutrition Information', width: 120, align: 'center' as const, render: eye('nutrition') }] : []),
    { key: 'qty', title: 'Quantity', width: 110, value: (p) => `${p.quantity} ${p.unit}` },
    { key: 'sku', title: 'SKU No.', width: 100 },
    { key: 'stock', title: 'Total Stocks', width: 110, sortable: true, render: (p) => <Text style={{ fontWeight: '700', color: isLowStock(p) ? colors.danger : colors.text }}>{`${p.stock} ${p.unit}`}</Text> },
    { key: 'skuLimit', title: 'SKU limit', width: 80 },
    { key: 'price', title: 'Item Price', width: 90, sortable: true, render: (p) => `₹${p.price}` },
    { key: 'discounted', title: 'Discounted Price', width: 100, render: (p) => `₹${p.discounted}` },
    { key: 'rating', title: 'Ratings', width: 110, render: (p) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{p.rating ? p.rating.toFixed(1) : '—'}</Text>{p.rating > 0 && <Stars value={p.rating} size={10} />}</Row> },
    ...(g ? [{ key: 'variants', title: 'View Variants', width: 100, align: 'center' as const, render: (p: Product) => <Row gap={2}><Text style={{ color: colors.textMuted, fontSize: 12 }}>{p.variants.length}</Text><CellAction icon="eye-outline" a11y={`View variants of ${p.name}`} onPress={() => setPop({ kind: 'variants', p })} /></Row> }] : []),
    { key: 'desc', title: 'View Description', width: 100, align: 'center', render: eye('desc') },
    ...(!g ? [{ key: 'dosage', title: 'View Dosage', width: 90, align: 'center' as const, render: eye('dosage') }] : []),
    { key: 'timings', title: 'View Timings', width: 90, align: 'center', render: eye('timings') },
    {
      key: 'stockToggle', title: 'Out of stock', width: 90, value: (p) => (p.outOfStock ? 'Yes' : 'No'),
      render: (p) => <Toggle value={p.outOfStock} onChange={(on) => { patch(p.id, (x) => ({ ...x, outOfStock: on })); setToast(`${p.name} marked ${on ? 'out of stock' : 'in stock'}`); }} />,
    },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (p) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${p.name}`} onPress={() => router.push({ pathname: `${basePath}/item-form` as any, params: { id: v.id, sub: p.subId, item: p.id } })} />
          <CellAction icon="trash-outline" a11y={`Delete ${p.name}`} color={colors.danger} onPress={() => setDel(p)} />
        </Row>
      ),
    },
  ];

  const varCols: Column<Variant>[] = [
    { key: 'img', title: 'Image', width: 64, render: (x) => <PersonImage name={live?.name ?? 'Item'} uri={x.image ?? live?.images[0]} /> },
    { key: 'qty', title: 'Quantity', width: 110, value: (x) => `${x.quantity} ${x.unit}` },
    { key: 'sku', title: 'SKU NO.', width: 100 },
    { key: 'stock', title: 'Total Stocks', width: 100, render: (x) => <Text style={{ fontWeight: '700', color: isLowStock(x) ? colors.danger : colors.text }}>{x.stock}</Text> },
    { key: 'skuLimit', title: 'SKU limit', width: 80 },
    { key: 'price', title: 'Item Price', width: 90, render: (x) => `₹${x.price}` },
    { key: 'discounted', title: 'Discounted Price', width: 110, render: (x) => `₹${x.discounted}` },
  ];

  return (
    <Page>
      <PageHeader
        title="View Items"
        subtitle={`${v.store.name} · ${subCat?.name ?? ''}`}
        onBack={() => router.back()}
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`items-${v.id}-${subCat?.name}`, cols, rows)} />
            <Button title="Add new Item" icon="add" onPress={() => router.push({ pathname: `${basePath}/item-form` as any, params: { id: v.id, sub: subCat?.id } })} />
          </>
        }
      />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search item, brand or SKU" />
        <Select compact options={v.subCategories.map((s) => s.name)} value={subCat?.name} onChange={(n) => router.setParams({ sub: v.subCategories.find((s) => s.name === n)!.id })} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <Note>If any product reaches the SKU limit, the store gets a low stock alert. If it goes out of stock, customers cannot order it.</Note>
      <LowStockNote v={v} subId={subCat?.id} />
      <DataTable columns={cols} data={rows} emptyText="No items in this sub-category" />

      <AppModal visible={pop?.kind === 'nutrition'} onClose={() => setPop(null)} title={`Nutrition Information · ${live?.name ?? ''}`}>
        <Text style={{ color: colors.text, lineHeight: 21 }}>{live?.nutrition || 'Not added.'}</Text>
      </AppModal>
      <AppModal visible={pop?.kind === 'desc'} onClose={() => setPop(null)} title={`Description · ${live?.name ?? ''}`}>
        <View style={{ gap: 10 }}>
          {!g && !!live?.drugInfo && <Text style={{ color: colors.text, fontWeight: '700' }}>{live.drugInfo}</Text>}
          <Text style={{ color: colors.text, lineHeight: 21 }}>{live?.description || 'Not added.'}</Text>
        </View>
      </AppModal>
      <AppModal visible={pop?.kind === 'dosage'} onClose={() => setPop(null)} title={`Dosage · ${live?.name ?? ''}`}>
        <Text style={{ color: colors.text, lineHeight: 21 }}>{live?.dosage || 'Not added.'}</Text>
      </AppModal>
      <AppModal visible={pop?.kind === 'variants'} onClose={() => setPop(null)} title={`Variants · ${live?.name ?? ''}`} width={820}>
        {live && <DataTable columns={varCols} data={live.variants} pageSize={6} emptyText="No variants. This item is sold in one size." />}
      </AppModal>
      <AppModal visible={pop?.kind === 'timings'} onClose={() => setPop(null)} title={`Timings · ${live?.name ?? ''}`} width={600}>
        {live && (
          <DataTable
            pageSize={7}
            columns={[
              { key: 'day', title: 'Days', width: 120 },
              { key: 'type', title: 'Availability Type', width: 140 },
              { key: 'time', title: 'Timings', width: 160, render: (d: DayAvailability) => (d.type === 'Whole Day' ? 'Whole Day' : `${d.from} – ${d.to}`) },
              { key: 'active', title: 'Active/Inactive', width: 120, render: (d: DayAvailability) => <Toggle value={d.active} onChange={(on) => patch(live.id, (x) => ({ ...x, availability: x.availability.map((y) => (y.day === d.day ? { ...y, active: on } : y)) }))} /> },
            ]}
            data={live.availability}
          />
        )}
      </AppModal>
      <ConfirmModal
        visible={!!del}
        title="Delete item"
        message={`Delete ${del?.name}? This cannot be undone.`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          updateVendor(v.id, (x) => ({ ...x, products: x.products.filter((p) => p.id !== del!.id) }));
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

/* ---------------------------- Add / Edit item (pages 77, 96) ---------------------------- */

const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const digits = (t: string) => t.replace(/[^\d]/g, '');

export function StoreItemForm({ kind, basePath }: { kind: StoreKind; basePath: string }) {
  const router = useRouter();
  const { sub, item: itemId } = useLocalSearchParams<{ sub?: string; item?: string }>();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const g = kind === 'grocery';
  const units = g ? GROCERY_UNITS : PHARMACY_UNITS;
  const existing = v?.products.find((p) => p.id === itemId);

  const [images, setImages] = useState<string[]>(existing?.images ?? []);
  const [f, setF] = useState({
    name: existing?.name ?? '',
    brand: existing?.brand ?? '',
    drugInfo: existing?.drugInfo ?? '',
    description: existing?.description ?? '',
    metaTitle: existing?.metaTitle ?? '',
    metaDescription: existing?.metaDescription ?? '',
    dosage: existing?.dosage ?? '',
    nutrition: existing?.nutrition ?? '',
    diet: existing?.diet ?? ('Veg' as 'Veg' | 'Non-Veg' | 'Vegan'),
    prescription: existing?.prescription ? 'Yes' : ('No' as 'Yes' | 'No'),
    quantity: existing ? String(existing.quantity) : '',
    unit: existing?.unit ?? units[0],
    sku: existing?.sku ?? '',
    stock: existing ? String(existing.stock) : '',
    skuLimit: existing ? String(existing.skuLimit) : '',
    price: existing ? String(existing.price) : '',
    discounted: existing ? String(existing.discounted) : '',
    minQty: String(existing?.minQty ?? 1),
    maxQty: String(existing?.maxQty ?? 10),
    outOfStock: existing?.outOfStock ?? false,
  });
  const [variants, setVariants] = useState<Variant[]>(existing?.variants ?? []);
  const activeDays = existing?.availability.filter((d) => d.active) ?? [];
  const [days, setDays] = useState<string[]>(existing ? activeDays.map((d) => d.day) : DAYS);
  const [mode, setMode] = useState<'Whole Day' | 'Special Timing'>(activeDays[0]?.type === 'Special Time' ? 'Special Timing' : 'Whole Day');
  const [fromT, setFromT] = useState(activeDays[0]?.from ?? '09:00 AM');
  const [toT, setToT] = useState(activeDays[0]?.to ?? '09:00 PM');
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  if (!v) return notFound;

  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));
  const subId = existing?.subId ?? sub ?? v.subCategories[0]?.id;
  const subName = v.subCategories.find((s) => s.id === subId)?.name;
  const setVar = (i: number, patch: Partial<Variant>) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const allSkus = (exceptId?: string) => v.products.filter((p) => p.id !== exceptId).flatMap((p) => [p.sku, ...p.variants.map((x) => x.sku)].map((s) => s.toLowerCase()));

  const submit = () => {
    const e: string[] = [];
    const price = Number(f.price);
    const disc = f.discounted ? Number(f.discounted) : price;
    if (!f.name.trim()) e.push('Enter the item name');
    if (!f.brand.trim()) e.push('Enter the brand name');
    if (!(Number(f.quantity) > 0)) e.push('Enter the quantity, e.g. 1 Kg');
    if (!f.sku.trim()) e.push('Enter the SKU number');
    const taken = allSkus(existing?.id);
    const ownSkus = [f.sku, ...variants.map((x) => x.sku)].map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (ownSkus.some((s) => taken.includes(s)) || new Set(ownSkus).size !== ownSkus.length) e.push('Each SKU must be unique across the store');
    if (f.stock === '' || f.skuLimit === '') e.push('Enter total stock and SKU limit');
    if (!(price > 0)) e.push('Enter the item price');
    if (disc > price) e.push('Discounted price cannot be more than the item price');
    if (!(Number(f.minQty) >= 1) || Number(f.maxQty) < Number(f.minQty)) e.push('Max order quantity must be at least the min order quantity');
    if (!g && !f.dosage.trim()) e.push('Enter the dosage');
    variants.forEach((x, i) => {
      if (!(x.quantity > 0) || !x.sku.trim() || !(x.price > 0)) e.push(`Variant ${i + 1}: quantity, SKU and price are required`);
      if (x.discounted > x.price) e.push(`Variant ${i + 1}: discounted price cannot be more than the price`);
    });
    if (!days.length) e.push('Select at least one day the item is available');
    if (mode === 'Special Timing' && (!TIME_RE.test(fromT) || !TIME_RE.test(toT))) e.push('Enter special timings as HH:MM AM/PM');
    setErrors(e);
    if (e.length) return;

    const next: Product = {
      id: existing?.id ?? `p${Date.now()}`,
      subId: subId!,
      addedOn: existing?.addedOn ?? todayShort(),
      name: f.name.trim(),
      images,
      brand: f.brand.trim(),
      ...(g ? { diet: f.diet, nutrition: f.nutrition.trim() } : { prescription: f.prescription === 'Yes', drugInfo: f.drugInfo.trim(), dosage: f.dosage.trim() }),
      description: f.description.trim(),
      metaTitle: f.metaTitle.trim(),
      metaDescription: f.metaDescription.trim(),
      quantity: Number(f.quantity),
      unit: f.unit,
      sku: f.sku.trim(),
      stock: Number(f.stock),
      skuLimit: Number(f.skuLimit),
      price,
      discounted: disc,
      rating: existing?.rating ?? 0,
      minQty: Number(f.minQty),
      maxQty: Number(f.maxQty),
      outOfStock: f.outOfStock || Number(f.stock) === 0,
      variants: variants.map((x) => ({ ...x, discounted: x.discounted || x.price })),
      availability: DAYS.map((day) => ({ day, type: mode === 'Whole Day' ? 'Whole Day' : 'Special Time', ...(mode === 'Special Timing' ? { from: fromT, to: toT } : {}), active: days.includes(day) })),
    };
    // Replace with the create / update product API.
    updateVendor(v.id, (x) => ({ ...x, products: existing ? x.products.map((p) => (p.id === next.id ? next : p)) : [...x.products, next] }));
    setDone(existing ? 'Item updated successfully' : 'Item added successfully');
  };

  const num = (label: string, key: keyof typeof f, ph: string) => (
    <Input label={label} placeholder={ph} keyboardType="number-pad" value={f[key] as string} onChangeText={(t) => set({ [key]: digits(t) } as any)} />
  );

  return (
    <Page>
      <PageHeader title={existing ? 'Edit Item' : 'Add Item'} subtitle={`${v.store.name} · ${subName ?? ''}`} onBack={() => router.back()} />

      <Card style={{ gap: 14 }}>
        <Row gap={12} wrap>
          {images.map((u, i) => (
            <View key={u + i}>
              <Image source={{ uri: u }} style={{ width: 96, height: 96, borderRadius: radius.md }} />
              <Pressable onPress={() => setImages(images.filter((_, k) => k !== i))} style={{ position: 'absolute', top: -6, right: -6, backgroundColor: '#fff', borderRadius: 12 }} accessibilityLabel="Remove image">
                <Ionicons name="close-circle" size={22} color={colors.danger} />
              </Pressable>
            </View>
          ))}
          {images.length < 4 && (
            <Pressable
              onPress={async () => {
                const p = await pickFile('image/*');
                if (p) setImages([...images, p.uri]);
              }}
              style={{ width: 96, height: 96, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandTint, gap: 4 }}
            >
              <Ionicons name={images.length ? 'add' : 'image-outline'} size={24} color={colors.brand} />
              <Text style={{ fontSize: 11, color: colors.brand, fontWeight: '700', textAlign: 'center' }}>{images.length ? 'Add more' : 'Upload Item Image'}</Text>
            </Pressable>
          )}
        </Row>
        <Grid min={280}>
          <Input label="Item Name" placeholder={g ? 'Eg. Brown Bread' : 'Eg. Paracip 250'} value={f.name} onChangeText={(name) => set({ name })} />
          <Input label="Brand Name" placeholder={g ? 'Eg. Britannia' : 'Eg. Cipla'} value={f.brand} onChangeText={(brand) => set({ brand })} />
          {!g && <Input label="Drug Information" multiline value={f.drugInfo} onChangeText={(drugInfo) => set({ drugInfo })} />}
          <Input label="Description" multiline value={f.description} onChangeText={(description) => set({ description })} />
          <Input label="Meta Title" value={f.metaTitle} onChangeText={(metaTitle) => set({ metaTitle })} />
          <Input label="Meta Description" multiline value={f.metaDescription} onChangeText={(metaDescription) => set({ metaDescription })} />
          {g ? (
            <Input label="Nutrition Information" multiline placeholder="Per 100 g: Energy, Protein, Carbs, Fat…" value={f.nutrition} onChangeText={(nutrition) => set({ nutrition })} />
          ) : (
            <Input label="Dosage" multiline placeholder="Eg. 1 tablet twice a day after meals" value={f.dosage} onChangeText={(dosage) => set({ dosage })} />
          )}
          {g ? (
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Dietary Preferences</Text>
              <Tabs size="sm" tabs={['Veg', 'Non-Veg', 'Vegan'] as const} value={f.diet} onChange={(diet) => set({ diet })} />
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Prescription Required</Text>
              <Tabs size="sm" tabs={['Yes', 'No'] as const} value={f.prescription} onChange={(prescription) => set({ prescription })} />
            </View>
          )}
        </Grid>
        <Grid min={200}>
          {num('Quantity', 'quantity', 'Eg. 02')}
          <Select label="Unit" options={units} value={f.unit} onChange={(unit) => set({ unit })} />
          <Input label="SKU No." placeholder="Eg. 213045" value={f.sku} onChangeText={(t) => set({ sku: t.toUpperCase() })} />
          {num(`Total Stocks (${f.unit})`, 'stock', 'Eg. 1000')}
          {num('SKU limit (low stock alert at)', 'skuLimit', 'Eg. 20')}
          {num('Item Price (₹)', 'price', 'Eg. 499')}
          {num('Discounted Price (₹)', 'discounted', 'Eg. 399')}
          {num('Min order Quantity', 'minQty', 'Eg. 02')}
          {num('Max order Quantity', 'maxQty', 'Eg. 02')}
        </Grid>
        <Toggle label="Product Out of stock" value={f.outOfStock} onChange={(outOfStock) => set({ outOfStock })} />
      </Card>

      {g && (
        <Card style={{ gap: 12 }}>
          <SectionTitle
            title="Variants"
            subtitle="Other pack sizes of this item, each with its own SKU, stock and price"
            right={<Button title="Add Variant" icon="add" variant="secondary" size="sm" onPress={() => setVariants([...variants, { id: `v${Date.now()}`, quantity: 0, unit: units[0], sku: '', stock: 0, skuLimit: 10, price: 0, discounted: 0 }])} />}
          />
          {variants.length === 0 && <Text style={{ color: colors.textMuted }}>No variants.</Text>}
          {variants.map((x, i) => (
            <View key={x.id} style={{ gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>Variant {i + 1}</Text>
                <Pressable onPress={() => setVariants(variants.filter((_, k) => k !== i))} hitSlop={8} accessibilityLabel={`Delete variant ${i + 1}`}>
                  <Ionicons name="trash" size={20} color={colors.danger} />
                </Pressable>
              </Row>
              <Grid min={160}>
                <Input label="Quantity" keyboardType="number-pad" value={x.quantity ? String(x.quantity) : ''} onChangeText={(t) => setVar(i, { quantity: Number(digits(t)) })} />
                <Select label="Unit" options={[...units, 'mL']} value={x.unit} onChange={(unit) => setVar(i, { unit })} />
                <Input label="SKU No." value={x.sku} onChangeText={(t) => setVar(i, { sku: t.toUpperCase() })} />
                <Input label="Total Stocks" keyboardType="number-pad" value={String(x.stock || '')} onChangeText={(t) => setVar(i, { stock: Number(digits(t)) })} />
                <Input label="SKU limit" keyboardType="number-pad" value={String(x.skuLimit || '')} onChangeText={(t) => setVar(i, { skuLimit: Number(digits(t)) })} />
                <Input label="Item Price" keyboardType="number-pad" value={x.price ? String(x.price) : ''} onChangeText={(t) => setVar(i, { price: Number(digits(t)) })} />
                <Input label="Discounted Price" keyboardType="number-pad" value={x.discounted ? String(x.discounted) : ''} onChangeText={(t) => setVar(i, { discounted: Number(digits(t)) })} />
              </Grid>
            </View>
          ))}
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Product Availability" />
        <Row gap={8} wrap>
          {DAYS.map((d) => {
            const on = days.includes(d);
            return (
              <Pressable key={d} onPress={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])} accessibilityLabel={d} accessibilityState={{ selected: on }} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.brand : '#fff', borderWidth: 1, borderColor: on ? colors.brand : colors.border }}>
                <Text style={{ color: on ? '#fff' : colors.text, fontWeight: '700', fontSize: 12 }}>{d.slice(0, 3).toUpperCase()}</Text>
              </Pressable>
            );
          })}
        </Row>
        <View style={{ maxWidth: 320 }}>
          <Tabs size="sm" tabs={['Whole Day', 'Special Timing'] as const} value={mode} onChange={setMode} />
        </View>
        {mode === 'Special Timing' && (
          <Row gap={10}>
            <Input label="From" placeholder="09:00 AM" value={fromT} onChangeText={setFromT} containerStyle={{ width: 160 }} />
            <Input label="To" placeholder="09:00 PM" value={toT} onChangeText={setToT} containerStyle={{ width: 160 }} />
          </Row>
        )}
      </Card>

      {errors.length > 0 && (
        <Card style={{ gap: 4, borderColor: colors.danger }}>
          <Text style={{ color: colors.danger, fontWeight: '700', marginBottom: 2 }}>Please fix these before saving:</Text>
          {errors.map((e) => (
            <Text key={e} style={{ color: colors.danger, fontSize: 13, lineHeight: 20 }}>{`• ${e}`}</Text>
          ))}
        </Card>
      )}
      <Row style={{ justifyContent: 'center' }}>
        <Button title="Discard" variant="outline" size="lg" onPress={() => router.back()} style={{ minWidth: 160 }} />
        <Button title={existing ? 'Save Changes' : 'Add Item'} size="lg" onPress={submit} style={{ minWidth: 200 }} />
      </Row>
      <SuccessModal
        message={done}
        onClose={() => {
          setDone(null);
          router.replace({ pathname: `${basePath}/items` as any, params: { id: v.id, sub: subId } });
        }}
      />
    </Page>
  );
}
