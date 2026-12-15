import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Checkbox, ErrorText, Grid, Input, Page, PageHeader, Row, SectionTitle, SuccessModal, Tabs, Toggle } from '@/components/ui';
import { useStore } from '@/context/store';
import { DAYS, type Customization, type MenuItem, type Option } from '@/data/vendors';
import { useVendorParam } from '@/features/vendors/VendorPages';
import { pickFile } from '@/utils/pickFile';
import { colors, radius } from '@/theme';

const TIME_RE = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const num = (t: string) => t.replace(/[^\d]/g, '');

/** Page 51 — Add Item (also edits an item). */
export default function ItemForm() {
  const router = useRouter();
  const { cat, item: itemId } = useLocalSearchParams<{ cat?: string; item?: string }>();
  const { v, notFound } = useVendorParam();
  const { updateVendor } = useStore();
  const existing = v?.items.find((i) => i.id === itemId);

  const [images, setImages] = useState<string[]>(existing?.image ? [existing.image] : []);
  const [f, setF] = useState({
    sku: existing?.sku ?? '',
    name: existing?.name ?? '',
    metaTitle: existing?.metaTitle ?? '',
    description: existing?.description ?? '',
    metaDescription: existing?.metaDescription ?? '',
    type: existing?.type ?? ('Veg' as MenuItem['type']),
    minQty: String(existing?.minQty ?? 1),
    maxQty: String(existing?.maxQty ?? 10),
    prepTime: String(existing?.prepTime ?? ''),
    price: existing ? String(existing.price) : '',
    discounted: existing ? String(existing.discounted) : '',
    outOfStock: existing?.outOfStock ?? false,
  });
  const [customs, setCustoms] = useState<Customization[]>(existing?.customizations ?? []);
  const [sizes, setSizes] = useState<Option[]>(existing?.sizes ?? []);
  const [addonIds, setAddonIds] = useState<string[]>(existing?.addonIds ?? []);
  const [addonFilter, setAddonFilter] = useState<'All' | 'Veg' | 'Non-Veg' | 'Vegan'>('All');
  const activeDays = existing?.availability.filter((d) => d.active) ?? [];
  const [days, setDays] = useState<string[]>(existing ? activeDays.map((d) => d.day) : DAYS);
  const [mode, setMode] = useState<'Whole Day' | 'Special Timing'>(activeDays[0]?.type === 'Special Time' ? 'Special Timing' : 'Whole Day');
  const [fromT, setFromT] = useState(activeDays[0]?.from ?? '11:00 AM');
  const [toT, setToT] = useState(activeDays[0]?.to ?? '11:00 PM');
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  if (!v) return notFound;

  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));
  const catId = existing?.catId ?? cat ?? v.categories[0]?.id;
  const catName = v.categories.find((c) => c.id === catId)?.name;

  const setCustom = (i: number, patch: Partial<Customization>) => setCustoms((l) => l.map((c, k) => (k === i ? { ...c, ...patch } : c)));

  const submit = () => {
    const e: string[] = [];
    if (!f.name.trim()) e.push('Enter the item name');
    if (!f.sku.trim()) e.push('Enter the SKU number');
    else if (v.items.some((i) => i.sku.toLowerCase() === f.sku.trim().toLowerCase() && i.id !== existing?.id)) e.push('This SKU is already used by another item');
    const price = Number(f.price);
    const disc = f.discounted ? Number(f.discounted) : price;
    if (!(price > 0)) e.push('Enter the item price');
    if (disc > price) e.push('Discounted price cannot be more than the item price');
    if (!(Number(f.prepTime) > 0)) e.push('Enter the preparation time in minutes');
    if (!(Number(f.minQty) >= 1) || Number(f.maxQty) < Number(f.minQty)) e.push('Max order quantity must be at least the min order quantity');
    customs.forEach((c, i) => {
      if (!c.title.trim()) e.push(`Customization ${i + 1}: enter a title`);
      if (!c.options.some((o) => o.name.trim())) e.push(`Customization ${i + 1}: add at least one option`);
    });
    if (sizes.some((s) => !s.name.trim() || !(s.price > 0))) e.push('Every size needs a name and a price');
    if (!days.length) e.push('Select at least one day the item is available');
    if (mode === 'Special Timing' && (!TIME_RE.test(fromT) || !TIME_RE.test(toT))) e.push('Enter special timings as HH:MM AM/PM');
    setErrors(e);
    if (e.length) return;

    const next: MenuItem = {
      id: existing?.id ?? `it${Date.now()}`,
      catId: catId!,
      addedOn: existing?.addedOn ?? new Date().toLocaleDateString('en-GB').replace(/\/(\d\d)(\d\d)$/, '/$2'),
      sku: f.sku.trim(),
      name: f.name.trim(),
      image: images[0],
      type: f.type,
      prepTime: Number(f.prepTime),
      minQty: Number(f.minQty),
      maxQty: Number(f.maxQty),
      rating: existing?.rating ?? 0,
      price,
      discounted: disc,
      description: f.description.trim(),
      metaTitle: f.metaTitle.trim(),
      metaDescription: f.metaDescription.trim(),
      outOfStock: f.outOfStock,
      customizations: customs.map((c) => ({ ...c, title: c.title.trim(), options: c.options.filter((o) => o.name.trim()) })),
      sizes,
      addonIds,
      availability: DAYS.map((day) => ({ day, type: mode === 'Whole Day' ? 'Whole Day' : 'Special Time', ...(mode === 'Special Timing' ? { from: fromT, to: toT } : {}), active: days.includes(day) })),
    };
    // Replace with the create / update item API.
    updateVendor(v.id, (x) => ({ ...x, items: existing ? x.items.map((i) => (i.id === next.id ? next : i)) : [...x.items, next] }));
    setDone(existing ? 'Item updated successfully' : 'Item added successfully');
  };

  const addons = v.addons.filter((a) => addonFilter === 'All' || a.type === addonFilter);

  return (
    <Page>
      <PageHeader title={existing ? 'Edit Item' : 'Add Item'} subtitle={`${v.store.name} · ${catName ?? ''}`} onBack={() => router.back()} />

      <Card style={{ gap: 14 }}>
        <Row gap={12} wrap>
          {images.map((u, i) => (
            <View key={u + i}>
              <Image source={{ uri: u }} style={{ width: 96, height: 96, borderRadius: radius.md }} />
              <Pressable onPress={() => setImages(images.filter((_, k) => k !== i))} style={{ position: 'absolute', top: -6, right: -6, backgroundColor: '#fff', borderRadius: 12 }}>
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
          <Input label="SKU no." value={f.sku} onChangeText={(sku) => set({ sku: sku.toUpperCase() })} />
          <Input label="Item Name" value={f.name} onChangeText={(name) => set({ name })} />
          <Input label="Meta Title" value={f.metaTitle} onChangeText={(metaTitle) => set({ metaTitle })} />
          <Input label="Description" multiline value={f.description} onChangeText={(description) => set({ description })} />
          <Input label="Meta Description" multiline value={f.metaDescription} onChangeText={(metaDescription) => set({ metaDescription })} />
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Item Type</Text>
            <Tabs size="sm" tabs={['Veg', 'Non-Veg'] as const} value={f.type} onChange={(type) => set({ type })} />
          </View>
          <Input label="Min order Quantity" placeholder="Eg. 02" keyboardType="number-pad" value={f.minQty} onChangeText={(t) => set({ minQty: num(t) })} />
          <Input label="Max order Quantity" placeholder="Eg. 02" keyboardType="number-pad" value={f.maxQty} onChangeText={(t) => set({ maxQty: num(t) })} />
          <Input label="Preparation Time (mins)" placeholder="Eg. 30" keyboardType="number-pad" value={f.prepTime} onChangeText={(t) => set({ prepTime: num(t) })} />
          <Input label="Item Price (₹)" placeholder="Eg. 499" keyboardType="number-pad" value={f.price} onChangeText={(t) => set({ price: num(t) })} />
          <Input label="Discounted Price (₹)" placeholder="Eg. 399" keyboardType="number-pad" value={f.discounted} onChangeText={(t) => set({ discounted: num(t) })} />
        </Grid>
        <Toggle label="Product Out of stock" value={f.outOfStock} onChange={(outOfStock) => set({ outOfStock })} />
      </Card>

      <Card style={{ gap: 14 }}>
        <SectionTitle title="Customization Option" subtitle="e.g. Crust → Thin Crust ₹99, New Hand Tossed ₹0" right={<Button title="Add more" icon="add" variant="secondary" size="sm" onPress={() => setCustoms([...customs, { id: `cu${Date.now()}`, title: '', mandatory: false, active: true, options: [{ name: '', price: 0, active: true }] }])} />} />
        {customs.length === 0 && <Text style={{ color: colors.textMuted }}>No customization. Tap "Add more" to add one.</Text>}
        {customs.map((c, i) => (
          <View key={c.id} style={{ gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
            <Row gap={10}>
              <Input label="Customization Title" placeholder="e.g. Crust" value={c.title} onChangeText={(title) => setCustom(i, { title })} containerStyle={{ flex: 1 }} />
              <Pressable onPress={() => setCustoms(customs.filter((_, k) => k !== i))} hitSlop={8} style={{ marginTop: 20 }}>
                <Ionicons name="trash" size={20} color={colors.danger} />
              </Pressable>
            </Row>
            {c.options.map((o, k) => (
              <Row key={k} gap={10}>
                <Input placeholder="Option Name, e.g. New Hand Tossed" value={o.name} onChangeText={(name) => setCustom(i, { options: c.options.map((x, j) => (j === k ? { ...x, name } : x)) })} containerStyle={{ flex: 2 }} />
                <Input placeholder="Item Price" keyboardType="number-pad" value={o.price ? String(o.price) : ''} onChangeText={(t) => setCustom(i, { options: c.options.map((x, j) => (j === k ? { ...x, price: Number(num(t)) } : x)) })} containerStyle={{ flex: 1 }} />
                {c.options.length > 1 && (
                  <Pressable onPress={() => setCustom(i, { options: c.options.filter((_, j) => j !== k) })} hitSlop={8}>
                    <Ionicons name="remove-circle" size={22} color={colors.danger} />
                  </Pressable>
                )}
                {k === c.options.length - 1 && (
                  <Pressable onPress={() => setCustom(i, { options: [...c.options, { name: '', price: 0, active: true }] })} hitSlop={8}>
                    <Ionicons name="add-circle" size={22} color={colors.success} />
                  </Pressable>
                )}
              </Row>
            ))}
            <Row gap={10}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>Mandatory</Text>
              <View style={{ width: 140 }}>
                <Tabs size="sm" tabs={['Yes', 'No'] as const} value={c.mandatory ? 'Yes' : 'No'} onChange={(x) => setCustom(i, { mandatory: x === 'Yes' })} />
              </View>
            </Row>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Size" right={<Button title="Add more" icon="add" variant="secondary" size="sm" onPress={() => setSizes([...sizes, { name: '', price: 0, active: true }])} />} />
        {sizes.length === 0 && <Text style={{ color: colors.textMuted }}>Single size. Tap "Add more" to sell in sizes.</Text>}
        {sizes.map((s, i) => (
          <Row key={i} gap={10}>
            <Input placeholder="Size Type, e.g. Medium" value={s.name} onChangeText={(name) => setSizes(sizes.map((x, k) => (k === i ? { ...x, name } : x)))} containerStyle={{ flex: 2 }} />
            <Input placeholder="Price" keyboardType="number-pad" value={s.price ? String(s.price) : ''} onChangeText={(t) => setSizes(sizes.map((x, k) => (k === i ? { ...x, price: Number(num(t)) } : x)))} containerStyle={{ flex: 1 }} />
            <Pressable onPress={() => setSizes(sizes.filter((_, k) => k !== i))} hitSlop={8}>
              <Ionicons name="trash" size={20} color={colors.danger} />
            </Pressable>
          </Row>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Add-ons" subtitle={`${addonIds.length} selected`} />
        <View style={{ maxWidth: 420 }}>
          <Tabs size="sm" tabs={['All', 'Veg', 'Non-Veg', 'Vegan'] as const} value={addonFilter} onChange={setAddonFilter} />
        </View>
        {addons.length === 0 && <Text style={{ color: colors.textMuted }}>No add-ons of this type. Create them in Catalogue → Add-ons.</Text>}
        {addons.map((a) => (
          <Row key={a.id} gap={10}>
            <Checkbox checked={addonIds.includes(a.id)} onChange={(on) => setAddonIds(on ? [...addonIds, a.id] : addonIds.filter((z) => z !== a.id))} label={a.name} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>{a.priceType === 'Free' ? '₹0' : `₹${a.discounted}`}</Text>
            {a.priceType === 'Paid' && a.discounted < a.price && <Text style={{ color: colors.textSubtle, textDecorationLine: 'line-through' }}>₹{a.price}</Text>}
          </Row>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Product Availability" />
        <Row gap={8} wrap>
          {DAYS.map((d) => {
            const on = days.includes(d);
            return (
              <Pressable key={d} onPress={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.brand : '#fff', borderWidth: 1, borderColor: on ? colors.brand : colors.border }}>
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
            <Input label="From" placeholder="05:00 PM" value={fromT} onChangeText={setFromT} containerStyle={{ width: 160 }} />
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
          router.replace({ pathname: '/restaurants/items', params: { id: v.id, cat: catId } });
        }}
      />
    </Page>
  );
}
