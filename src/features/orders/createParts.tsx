import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Badge, Button, Checkbox, ErrorText, Input, RadioGroup, Row, Select } from '@/components/ui';
import { Backdrop } from '@/components/GeoMap';
import type { MenuItem, Product, Vendor } from '@/data/vendors';
import { colors, radius } from '@/theme';
import { rs } from './bits';

export interface CartLine {
  key: string;
  name: string;
  unitPrice: number; // incl. size + options
  qty: number;
  pack?: string;
  extras: { name: string; price: number }[];
  rx?: boolean;
  veg?: boolean;
}

/** Deterministic "listing" facts for a store card (distance, delivery time, offer). */
export const storeMeta = (v: Vendor) => {
  const n = Number(v.id.replace(/\D/g, '')) || 1;
  return { km: (2 + (n % 9) + (n % 3) / 2).toFixed(1), mins: `${25 + (n % 4) * 5}-${30 + (n % 4) * 5} Min`, offer: n % 2 === 0 ? 'FLAT 10% OFF' : n % 3 === 0 ? '₹50 OFF above ₹299' : undefined, reviews: `${1 + (n % 5)}.${n % 9}K` };
};
export const pureVeg = (v: Vendor) => v.kind === 'restaurant' && v.items.length > 0 && v.items.every((i) => i.type === 'Veg');
const ICON: Record<Vendor['kind'], any> = { restaurant: 'fast-food', grocery: 'basket', pharmacy: 'medkit' };

export function Thumb({ kind, size = 64, tint = colors.brandSoft }: { kind: Vendor['kind']; size?: number; tint?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={ICON[kind]} size={size * 0.45} color={colors.brandDeep} />
    </View>
  );
}

export function VegMark({ veg }: { veg: boolean }) {
  const c = veg ? colors.success : colors.danger;
  return (
    <View style={{ width: 14, height: 14, borderWidth: 1.5, borderColor: c, alignItems: 'center', justifyContent: 'center', borderRadius: 2 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c }} />
    </View>
  );
}

/** Page 354 / 362 / 369 — store row card. */
export function StoreCard({ v, onPress, wide }: { v: Vendor; onPress?: () => void; wide?: boolean }) {
  const m = storeMeta(v);
  return (
    <Pressable onPress={onPress} accessibilityLabel={`Open ${v.store.name}`} style={({ hovered }: any) => [{ flexDirection: 'row', gap: 14, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: hovered && onPress ? colors.brand : colors.border, backgroundColor: '#fff', flexGrow: 1, flexBasis: wide ? 520 : 300, maxWidth: wide ? undefined : 520 }]}>
      <Thumb kind={v.kind} size={wide ? 96 : 76} />
      <View style={{ flex: 1, gap: 3 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '800', color: colors.text, fontSize: 15, flexShrink: 1 }} numberOfLines={1}>{v.store.name}</Text>
          {pureVeg(v) && <Badge label="Veg" tone="success" icon="leaf" />}
        </Row>
        <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>{v.kind === 'restaurant' ? v.categories.map((c) => c.name).join(', ') : v.kind === 'grocery' ? 'Grocery & daily needs' : 'Medicines & health care'}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>{v.store.address2} | {m.km} KM</Text>
        <Row gap={6}>
          <Ionicons name="star" size={13} color="#F5A524" />
          <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{v.stats.rating.toFixed(1)} ({m.reviews}) | {m.mins}</Text>
        </Row>
        {!!m.offer && <Text style={{ color: colors.success, fontWeight: '800', fontSize: 12 }}>{m.offer}</Text>}
        {!v.available && <Badge label="Closed now" tone="danger" />}
      </View>
    </Pressable>
  );
}

export function QtyStepper({ value, onChange, min = 0, max = 10, small }: { value: number; onChange: (n: number) => void; min?: number; max?: number; small?: boolean }) {
  const h = small ? 30 : 36;
  const btn = (icon: any, to: number, dis: boolean, label: string) => (
    <Pressable onPress={() => !dis && onChange(to)} disabled={dis} accessibilityLabel={label} style={{ width: h, height: h, alignItems: 'center', justifyContent: 'center', opacity: dis ? 0.35 : 1 }}>
      <Ionicons name={icon} size={16} color={colors.brandDeep} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.brand, borderRadius: radius.sm, backgroundColor: colors.brandSoft }}>
      {btn('remove', value - 1, value <= min, 'Decrease quantity')}
      <Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '800', color: colors.brandDeep }}>{value}</Text>
      {btn('add', value + 1, value >= max, 'Increase quantity')}
    </View>
  );
}

/** Page 355 / 363 / 370 — product tile with Add or a stepper once in the cart. */
export function ItemTile({
  kind, name, sub, price, discounted, rating, veg, rx, flash, outOfStock, options, qty, onAdd, onQty,
}: {
  kind: Vendor['kind']; name: string; sub?: string; price: number; discounted: number; rating: number; veg?: boolean; rx?: boolean; flash?: boolean; outOfStock?: boolean; options?: number;
  qty: number; onAdd: () => void; onQty: (n: number) => void;
}) {
  return (
    <View style={{ width: 200, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', overflow: 'hidden', opacity: outOfStock ? 0.55 : 1 }}>
      <View style={{ height: 96, backgroundColor: '#F4F1EA', alignItems: 'center', justifyContent: 'center' }}>
        <Thumb kind={kind} size={64} tint="#fff" />
        {flash && <View style={{ position: 'absolute', top: 8, left: 0, backgroundColor: colors.success, paddingHorizontal: 8, paddingVertical: 2, borderTopRightRadius: 6, borderBottomRightRadius: 6 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Flash Sale 10 % Off</Text></View>}
        {rx && <View style={{ position: 'absolute', top: 8, right: 8 }}><Badge label="Rx" tone="danger" /></View>}
      </View>
      <View style={{ padding: 10, gap: 4 }}>
        <Row gap={6}>
          {veg !== undefined && <VegMark veg={veg} />}
          <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>{name}</Text>
        </Row>
        <Row gap={4}><Ionicons name="star" size={11} color="#F5A524" /><Text style={{ fontSize: 11, color: colors.textMuted }}>{rating.toFixed(1)}{sub ? ` · ${sub}` : ''}</Text></Row>
        <Row gap={6}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{rs(discounted)}</Text>
          {discounted < price && <Text style={{ color: colors.textSubtle, fontSize: 12, textDecorationLine: 'line-through' }}>{rs(price)}</Text>}
        </Row>
        {!!options && options > 1 && <Text style={{ fontSize: 11, color: colors.brand, fontWeight: '700' }}>{options} Options</Text>}
        <View style={{ marginTop: 4, alignItems: 'flex-start' }}>
          {outOfStock ? <Badge label="Out of stock" tone="danger" /> : qty > 0 ? <QtyStepper small value={qty} onChange={onQty} /> : <Button title="Add" size="sm" onPress={onAdd} style={{ minWidth: 90 }} />}
        </View>
      </View>
    </View>
  );
}

/** Page 356 — customise a dish: size, options, add-ons, quantity. */
export function CustomizeModal({ v, item, onAdd, onClose }: { v: Vendor; item: MenuItem | null; onAdd: (l: Omit<CartLine, 'key'>) => void; onClose: () => void }) {
  // Size prices are list prices; apply the dish's discount so they match the menu card.
  const ratio = item && item.price ? item.discounted / item.price : 1;
  const sizes = (item?.sizes.filter((s) => s.active) ?? []).map((s) => ({ ...s, price: Math.round(s.price * ratio) }));
  const groups = item?.customizations.filter((c) => c.active) ?? [];
  const addons = v.addons.filter((a) => a.active && item?.addonIds.includes(a.id));
  const [size, setSize] = useState('');
  const [pick, setPick] = useState<Record<string, string[]>>({});
  const [adds, setAdds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setSize(sizes[1]?.name ?? sizes[0]?.name ?? ''); setPick({}); setAdds([]); setQty(item?.minQty ?? 1); setErr(null); }, [item]);
  if (!item) return null;
  const sizeObj = sizes.find((s) => s.name === size);
  const extras = [
    ...groups.flatMap((g) => (pick[g.id] ?? []).map((n) => { const o = g.options.find((x) => x.name === n)!; return { name: `${g.title}: ${o.name}`, price: o.price }; })),
    ...addons.filter((a) => adds.includes(a.id)).map((a) => ({ name: a.name, price: a.priceType === 'Free' ? 0 : a.discounted })),
  ];
  const unit = (sizeObj?.price ?? item.discounted) + extras.reduce((t, e) => t + e.price, 0);
  const label = (name: string, price: number) => `${name}${price ? `   +${rs(price)}` : '   Free'}`;
  return (
    <AppModal visible={!!item} onClose={onClose} title={item.name} width={520}
      footer={
        <Row style={{ justifyContent: 'space-between', flex: 1 }}>
          <QtyStepper value={qty} min={item.minQty} max={item.maxQty} onChange={setQty} />
          <Button title={`Add | ${rs(unit * qty)}`} onPress={() => {
            const missing = groups.find((g) => g.mandatory && !(pick[g.id]?.length));
            if (missing) return setErr(`Choose ${missing.title.toLowerCase()}`);
            onAdd({ name: item.name, unitPrice: unit, qty, pack: size || undefined, extras, veg: item.type === 'Veg' });
          }} />
        </Row>
      }>
      <View style={{ gap: 16 }}>
        <Row gap={8}><VegMark veg={item.type === 'Veg'} /><Text style={{ color: colors.textMuted, flex: 1 }}>{item.description}</Text></Row>
        {sizes.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>Quantity</Text>
            <RadioGroup options={sizes.map((s) => label(s.name, s.price))} value={sizeObj ? label(sizeObj.name, sizeObj.price) : ''} onChange={(v2) => setSize(sizes.find((s) => label(s.name, s.price) === v2)?.name ?? '')} />
          </View>
        )}
        {groups.map((g) => (
          <View key={g.id} style={{ gap: 8 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{g.title} {g.mandatory ? <Text style={{ color: colors.danger, fontSize: 12 }}>(Required · pick 1)</Text> : <Text style={{ color: colors.textMuted, fontSize: 12 }}>(Optional)</Text>}</Text>
            {g.mandatory ? (
              <RadioGroup options={g.options.filter((o) => o.active).map((o) => label(o.name, o.price))} value={(() => { const n = pick[g.id]?.[0]; const o = g.options.find((x) => x.name === n); return o ? label(o.name, o.price) : ''; })()} onChange={(v2) => setPick({ ...pick, [g.id]: [g.options.find((o) => label(o.name, o.price) === v2)!.name] })} />
            ) : (
              g.options.filter((o) => o.active).map((o) => {
                const on = pick[g.id]?.includes(o.name) ?? false;
                return <Checkbox key={o.name} checked={on} label={label(o.name, o.price)} onChange={(c) => setPick({ ...pick, [g.id]: c ? [...(pick[g.id] ?? []), o.name] : (pick[g.id] ?? []).filter((n) => n !== o.name) })} />;
              })
            )}
          </View>
        ))}
        {addons.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>Add Ons</Text>
            {addons.map((a) => <Checkbox key={a.id} checked={adds.includes(a.id)} label={label(a.name, a.priceType === 'Free' ? 0 : a.discounted)} onChange={(c) => setAdds(c ? [...adds, a.id] : adds.filter((x) => x !== a.id))} />)}
          </View>
        )}
        <ErrorText>{err}</ErrorText>
      </View>
    </AppModal>
  );
}

/** Page 364 — pick a pack size for a grocery / pharmacy product. */
export function OptionsModal({ product, inCart, onAdd, onClose }: { product: Product | null; inCart: (pack: string) => number; onAdd: (pack: string, price: number) => void; onClose: () => void }) {
  if (!product) return null;
  const opts = [{ pack: `${product.quantity} ${product.unit}`, price: product.price, discounted: product.discounted }, ...product.variants.map((x) => ({ pack: `${x.quantity} ${x.unit}`, price: x.price, discounted: x.discounted }))];
  return (
    <AppModal visible onClose={onClose} title={`More Options · ${product.name}`} width={440}>
      <View style={{ gap: 10 }}>
        {opts.map((o) => (
          <Row key={o.pack} style={{ justifyContent: 'space-between', padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
            <View>
              <Text style={{ fontWeight: '700', color: colors.text }}>{o.pack}</Text>
              <Row gap={6}><Text style={{ fontWeight: '800', color: colors.text }}>{rs(o.discounted)}</Text>{o.discounted < o.price && <Text style={{ color: colors.textSubtle, fontSize: 12, textDecorationLine: 'line-through' }}>{rs(o.price)}</Text>}</Row>
            </View>
            {inCart(o.pack) ? <Badge label={`${inCart(o.pack)} in cart`} tone="brand" /> : <Button title="Add" size="sm" onPress={() => onAdd(o.pack, o.discounted)} />}
          </Row>
        ))}
      </View>
    </AppModal>
  );
}

/** Page 353 / 359 — pick a delivery location on the map. */
export function LocationModal({
  visible, areas, value, onSave, onClose, title = 'Add location', withHouse,
}: { visible: boolean; areas: string[]; value: { area: string; line: string }; onSave: (v: { area: string; line: string }) => void; onClose: () => void; title?: string; withHouse?: boolean }) {
  const [area, setArea] = useState(value.area);
  const [line, setLine] = useState(value.line);
  const [house, setHouse] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setArea(value.area); setLine(value.line); setHouse(''); setErr(null); }, [visible]);
  const pin = useMemo(() => ({ left: `${30 + (areas.indexOf(area) * 13) % 45}%`, top: `${30 + (areas.indexOf(area) * 17) % 40}%` }), [area, areas]);
  return (
    <AppModal visible={visible} onClose={onClose} title={title} width={520}>
      <View style={{ gap: 12 }}>
        <Select label="Search area" options={areas} value={area} onChange={setArea} />
        <View style={{ height: 200, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#EFE9DD', borderWidth: 1, borderColor: colors.border }}>
          <Backdrop />
          <View style={{ position: 'absolute', ...(pin as any), marginLeft: -14, marginTop: -30 }}><Ionicons name="location" size={30} color="#DC2626" /></View>
        </View>
        {withHouse && <Input label="House / Flat / Floor No." value={house} onChangeText={setHouse} />}
        <Input label={withHouse ? 'Apartment / Road / Area' : 'Address line'} value={line} onChangeText={setLine} placeholder="Eg B-302, 1st floor" />
        <ErrorText>{err}</ErrorText>
        <Button title="Continue" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (!area) return setErr('Choose the area');
          if (!line.trim()) return setErr('Enter the address');
          onSave({ area, line: [house.trim(), line.trim()].filter(Boolean).join(', ') });
        }} />
      </View>
    </AppModal>
  );
}
