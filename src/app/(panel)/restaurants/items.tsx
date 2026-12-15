import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppModal, Badge, Button, CellAction, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Toggle, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum, useStore } from '@/context/store';
import type { Customization, DayAvailability, MenuItem, Option } from '@/data/vendors';
import { useVendorParam } from '@/features/vendors/VendorPages';
import { colors } from '@/theme';

type Pop = { kind: 'custom' | 'sizes' | 'addons' | 'desc' | 'timings'; item: MenuItem } | null;

const ddmmyyyy = (s: string) => s.replace(/\/(\d\d)$/, '/20$1');

/** Pages 45–50 — items of a category with customization, sizes, add-ons, description and timings. */
export default function Items() {
  const router = useRouter();
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const [options, setOptions] = useState<Customization | null>(null);
  const [del, setDel] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!v) return notFound;

  const catId = category ?? cat ?? v.categories[0]?.id;
  const catName = v.categories.find((c) => c.id === catId)?.name ?? 'All';
  const live = pop ? v.items.find((i) => i.id === pop.item.id) ?? null : null;

  const patchItem = (id: string, fn: (i: MenuItem) => MenuItem) => updateVendor(v.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === id ? fn(i) : i)) }));

  const rows = v.items.filter((i) => {
    if (catId && i.catId !== catId) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${i.name} ${i.sku}`.toLowerCase().includes(t)) return false;
    const d = dateNum(ddmmyyyy(i.addedOn));
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  });

  const eye = (kind: NonNullable<Pop>['kind']) => (i: MenuItem) => <CellAction icon="eye-outline" onPress={() => setPop({ kind, item: i })} />;

  const cols: Column<MenuItem>[] = [
    { key: 'addedOn', title: 'Added on', width: 90 },
    { key: 'sku', title: 'SKU no.', width: 110 },
    { key: 'img', title: 'Image', width: 64, render: (i) => <PersonImage name={i.name} uri={i.image} /> },
    { key: 'name', title: 'Item Name', width: 160, sortable: true, render: (i) => <Text style={{ fontWeight: '700', color: colors.text }}>{i.name}</Text> },
    { key: 'type', title: 'Item Type', width: 90, render: (i) => <Badge label={i.type} tone={i.type === 'Veg' ? 'success' : 'danger'} /> },
    { key: 'prepTime', title: 'Preparation Time', width: 100, render: (i) => `${i.prepTime} mins` },
    { key: 'minQty', title: 'Min order Quantity', width: 90 },
    { key: 'maxQty', title: 'Max order Quantity', width: 90 },
    { key: 'rating', title: 'Ratings', width: 110, sortable: true, render: (i) => <Row gap={4}><Text style={{ fontWeight: '700' }}>{i.rating ? i.rating.toFixed(1) : '—'}</Text>{i.rating > 0 && <Stars value={i.rating} size={10} />}</Row> },
    { key: 'custom', title: 'View Customization', width: 110, align: 'center', render: eye('custom') },
    { key: 'sizes', title: 'View Sizes', width: 80, align: 'center', render: eye('sizes') },
    { key: 'addons', title: 'View Add-ons', width: 90, align: 'center', render: eye('addons') },
    { key: 'price', title: 'Item Price', width: 90, sortable: true, render: (i) => `₹${i.price}` },
    { key: 'discounted', title: 'Discounted Price', width: 100, render: (i) => `₹${i.discounted}` },
    { key: 'desc', title: 'View Description', width: 100, align: 'center', render: eye('desc') },
    { key: 'timings', title: 'View Timings', width: 90, align: 'center', render: eye('timings') },
    {
      key: 'stock', title: 'Out of stock', width: 90, value: (i) => (i.outOfStock ? 'Yes' : 'No'),
      render: (i) => (
        <Toggle
          value={i.outOfStock}
          onChange={(on) => {
            patchItem(i.id, (x) => ({ ...x, outOfStock: on }));
            setToast(`${i.name} marked ${on ? 'out of stock' : 'in stock'}`);
          }}
        />
      ),
    },
    {
      key: 'actions', title: 'Action', width: 100,
      render: (i) => (
        <Row gap={4}>
          <CellAction icon="create-outline" onPress={() => router.push({ pathname: '/restaurants/item-form', params: { id: v.id, cat: i.catId, item: i.id } })} />
          <CellAction icon="trash-outline" color={colors.danger} onPress={() => setDel(i)} />
        </Row>
      ),
    },
  ];

  const optionTable = (list: Option[], onToggle: (idx: number, on: boolean) => void, firstTitle = 'Size name') => (
    <DataTable
      pageSize={10}
      columns={[
        { key: 'name', title: firstTitle, width: 180 },
        { key: 'price', title: 'Price', width: 100, render: (o: Option) => `₹${o.price}` },
        { key: 'active', title: 'Active/Inactive', width: 120, render: (o: Option, idx: number) => <Toggle value={o.active} onChange={(on) => onToggle(idx, on)} /> },
      ]}
      data={list}
      emptyText="Nothing added"
    />
  );

  return (
    <Page>
      <PageHeader
        title="View Items"
        subtitle={`${v.store.name} · ${catName}`}
        onBack={() => router.back()}
        actions={
          <>
            <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`items-${v.id}-${catName}`, cols, rows)} />
            <Button title="Add new Item" icon="add" onPress={() => router.push({ pathname: '/restaurants/item-form', params: { id: v.id, cat: catId } })} />
          </>
        }
      />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search item or SKU" />
        <Select compact options={v.categories.map((c) => c.name)} value={catName} onChange={(n) => setCategory(v.categories.find((c) => c.name === n)!.id)} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No items in this category" />

      {/* Page 46 */}
      <AppModal visible={pop?.kind === 'custom'} onClose={() => setPop(null)} title={`Customization · ${live?.name ?? ''}`} width={640}>
        {live && (
          <DataTable
            pageSize={10}
            emptyText="No customization options"
            columns={[
              { key: 'title', title: 'Customization Title', width: 180 },
              { key: 'mandatory', title: 'Mandatory', width: 100, render: (c: Customization) => (c.mandatory ? 'Yes' : 'No') },
              { key: 'view', title: 'View items', width: 100, align: 'center', render: (c: Customization) => <CellAction icon="eye-outline" onPress={() => setOptions(c)} /> },
              {
                key: 'active', title: 'Active/Inactive', width: 120,
                render: (c: Customization) => <Toggle value={c.active} onChange={(on) => patchItem(live.id, (x) => ({ ...x, customizations: x.customizations.map((y) => (y.id === c.id ? { ...y, active: on } : y)) }))} />,
              },
            ]}
            data={live.customizations}
          />
        )}
      </AppModal>
      <AppModal visible={!!options && !!live} onClose={() => setOptions(null)} title={`${options?.title ?? ''} options`} width={520}>
        {options && live &&
          optionTable(
            live.customizations.find((c) => c.id === options.id)?.options ?? [],
            (idx, on) => patchItem(live.id, (x) => ({ ...x, customizations: x.customizations.map((c) => (c.id === options.id ? { ...c, options: c.options.map((o, k) => (k === idx ? { ...o, active: on } : o)) } : c)) })),
            'Item type',
          )}
      </AppModal>

      {/* Page 47 */}
      <AppModal visible={pop?.kind === 'sizes'} onClose={() => setPop(null)} title={`Sizes · ${live?.name ?? ''}`} width={520}>
        {live && optionTable(live.sizes, (idx, on) => patchItem(live.id, (x) => ({ ...x, sizes: x.sizes.map((s, k) => (k === idx ? { ...s, active: on } : s)) })))}
      </AppModal>

      {/* Page 48 */}
      <AppModal visible={pop?.kind === 'addons'} onClose={() => setPop(null)} title={`Add-ons · ${live?.name ?? ''}`} width={640}>
        {live && (
          <DataTable
            pageSize={10}
            emptyText="No add-ons linked"
            columns={[
              { key: 'type', title: 'Item Type', width: 90 },
              { key: 'name', title: 'Item Name', width: 160 },
              { key: 'price', title: 'Price', width: 80, render: (a: any) => (a.priceType === 'Free' ? 'Free' : `₹${a.price}`) },
              { key: 'discounted', title: 'Discounted Price', width: 110, render: (a: any) => (a.priceType === 'Free' ? '—' : `₹${a.discounted}`) },
              {
                key: 'active', title: 'Active/Inactive', width: 120,
                render: (a: any) => (
                  <Toggle
                    value={live.addonIds.includes(a.id)}
                    onChange={(on) => patchItem(live.id, (x) => ({ ...x, addonIds: on ? [...x.addonIds, a.id] : x.addonIds.filter((z) => z !== a.id) }))}
                  />
                ),
              },
            ]}
            data={v.addons}
          />
        )}
      </AppModal>

      {/* Page 50 */}
      <AppModal visible={pop?.kind === 'desc'} onClose={() => setPop(null)} title={`Description · ${live?.name ?? ''}`}>
        <Text style={{ color: colors.text, lineHeight: 21 }}>{live?.description || 'No description added.'}</Text>
      </AppModal>

      {/* Page 49 */}
      <AppModal visible={pop?.kind === 'timings'} onClose={() => setPop(null)} title={`Timings · ${live?.name ?? ''}`} width={600}>
        {live && (
          <DataTable
            pageSize={7}
            columns={[
              { key: 'day', title: 'Days', width: 120 },
              { key: 'type', title: 'Availability Type', width: 140 },
              { key: 'time', title: 'Timings', width: 160, render: (d: DayAvailability) => (d.type === 'Whole Day' ? 'Whole Day' : `${d.from} – ${d.to}`) },
              {
                key: 'active', title: 'Active/Inactive', width: 120,
                render: (d: DayAvailability) => <Toggle value={d.active} onChange={(on) => patchItem(live.id, (x) => ({ ...x, availability: x.availability.map((y) => (y.day === d.day ? { ...y, active: on } : y)) }))} />,
              },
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
          updateVendor(v.id, (x) => ({ ...x, items: x.items.filter((i) => i.id !== del!.id) }));
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
