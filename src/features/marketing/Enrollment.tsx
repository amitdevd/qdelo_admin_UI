import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppModal, Badge, Button, Card, Checkbox, ConfirmModal, DataTable, DateInput, ErrorText, KeyValue, Page, PageHeader, Row, SearchInput, Select, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { today, ymd, type Enrollment } from '@/data/marketing';
import { VENDORS, vendorName, type Vendor } from '@/data/vendors';
import { colors, radius } from '@/theme';
import { money } from './bits';

/** Products of a vendor grouped by menu category / sub-category. */
export function productGroups(v: Vendor): { group: string; items: { name: string; veg?: boolean; rating: number; price: number }[] }[] {
  if (v.kind === 'restaurant')
    return v.categories.map((c) => ({ group: c.name, items: v.items.filter((i) => i.catId === c.id).map((i) => ({ name: i.name, veg: i.type === 'Veg', rating: i.rating, price: i.discounted })) })).filter((g) => g.items.length);
  return v.subCategories.map((s) => ({ group: s.name, items: v.products.filter((p) => p.subId === s.id).map((p) => ({ name: p.name, rating: p.rating, price: p.discounted })) })).filter((g) => g.items.length);
}

/** Pages 197, 206, 209, 211 — pick a vendor's products for a campaign. */
export function AddProductsModal({
  visible, vendorIds, initialVendor, picked, summary, onSave, onClose,
}: { visible: boolean; vendorIds: string[]; initialVendor?: string; picked: Record<string, string[]>; summary: [string, string][]; onSave: (vendorId: string, products: string[]) => void; onClose: () => void }) {
  const vendors = vendorIds.map((id) => VENDORS.find((v) => v.id === id)).filter(Boolean) as Vendor[];
  const [vid, setVid] = useState(initialVendor ?? vendorIds[0] ?? '');
  const [group, setGroup] = useState('All');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { const v = initialVendor ?? vendorIds[0] ?? ''; setVid(v); setSel(picked[v] ?? []); setGroup('All'); setQ(''); setErr(null); }, [visible]);
  const v = vendors.find((x) => x.id === vid);
  const groups = v ? productGroups(v) : [];
  const items = groups.filter((g) => group === 'All' || g.group === group).flatMap((g) => g.items).filter((i) => !q.trim() || i.name.toLowerCase().includes(q.trim().toLowerCase()));
  const label = (x: Vendor) => `${x.store.name} · ${vendorName(x)}`;
  return (
    <AppModal visible={visible} onClose={onClose} title="Add Products" width={720}>
      <View style={{ gap: 12 }}>
        <Card style={{ backgroundColor: colors.brandSoft }}><KeyValue columns={2} rows={summary} /></Card>
        <Select label="Vendor" options={vendors.map(label)} value={v ? label(v) : undefined} onChange={(l) => { const x = vendors.find((y) => label(y) === l)!; setVid(x.id); setSel(picked[x.id] ?? []); setGroup('All'); }} />
        {v && <Tabs size="sm" tabs={['All', ...groups.map((g) => g.group)]} value={group} onChange={setGroup} />}
        <Row gap={10}>
          <SearchInput value={q} onChange={setQ} placeholder="Search product" />
          <Checkbox checked={items.length > 0 && items.every((i) => sel.includes(i.name))} label="Select all" onChange={(c) => setSel(c ? Array.from(new Set([...sel, ...items.map((i) => i.name)])) : sel.filter((s) => !items.some((i) => i.name === s)))} />
        </Row>
        <Row wrap gap={10}>
          {items.map((i) => {
            const on = sel.includes(i.name);
            return (
              <Pressable key={i.name} onPress={() => setSel(on ? sel.filter((s) => s !== i.name) : [...sel, i.name])} accessibilityLabel={`Pick ${i.name}`} style={{ width: 160, padding: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brandSoft : '#fff', gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>{i.name}</Text>
                  <Checkbox checked={on} onChange={() => setSel(on ? sel.filter((s) => s !== i.name) : [...sel, i.name])} />
                </Row>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>★ {i.rating.toFixed(1)} · {money(i.price)}{i.veg === undefined ? '' : i.veg ? ' · Veg' : ' · Non-Veg'}</Text>
              </Pressable>
            );
          })}
          {!items.length && <Text style={{ color: colors.textMuted }}>No products match.</Text>}
        </Row>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textMuted }}>{sel.length} selected</Text>
          <Button title="Save products" onPress={() => { if (!sel.length) return setErr('Pick at least one product'); onSave(vid, sel); }} />
        </Row>
      </View>
    </AppModal>
  );
}

/** Pages 196, 205, 207 — vendors enrolled in an offer / flash sale. */
export function EnrolledPage({
  title, subtitle, enrolled, vendorIds, expired, summary, onChange, backTo,
}: { title: string; subtitle: string; enrolled: Enrollment[]; vendorIds: string[]; expired: boolean; summary: [string, string][]; onChange: (e: Enrollment[]) => void; backTo: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [view, setView] = useState<Enrollment | null>(null);
  const [edit, setEdit] = useState<{ vendor?: string } | null>(null);
  const [del, setDel] = useState<Enrollment | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const picked = useMemo(() => Object.fromEntries(enrolled.map((e) => [e.vendorId, e.products])), [enrolled]);

  const rows = enrolled.filter((e) => {
    const v = VENDORS.find((x) => x.id === e.vendorId);
    const t = q.trim().toLowerCase();
    if (t && !`${v?.store.name} ${v ? vendorName(v) : ''}`.toLowerCase().includes(t)) return false;
    if (!isNaN(ymd(from)) && ymd(e.addedOn) < ymd(from)) return false;
    if (!isNaN(ymd(to)) && ymd(e.addedOn) > ymd(to)) return false;
    return true;
  });
  const vOf = (e: Enrollment) => VENDORS.find((x) => x.id === e.vendorId);
  const cols: Column<Enrollment>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (e) => ymd(e.addedOn), render: (e) => <Text style={{ color: colors.text, fontSize: 12 }}>{e.addedOn}</Text> },
    { key: 'vendor', title: 'Vendor Name', width: 220, value: (e) => (vOf(e) ? vendorName(vOf(e)!) : e.vendorId), render: (e) => <Row gap={8}><PersonImage name={vOf(e) ? vendorName(vOf(e)!) : 'V'} size={30} /><View><Text style={{ color: colors.text, fontWeight: '600' }}>{vOf(e) ? vendorName(vOf(e)!) : e.vendorId}</Text><Text style={{ color: colors.textMuted, fontSize: 11 }}>{vOf(e)?.store.name}</Text></View></Row> },
    { key: 'productsCol', title: 'View Products', width: 140, value: (e) => e.products.length, render: (e) => <Button title={`${e.products.length} products`} size="sm" variant="secondary" onPress={() => setView(e)} /> },
    ...(expired
      ? [{ key: 'revenue', title: 'Total revenue Generated', width: 150, sortable: true, value: (e: Enrollment) => e.revenue, render: (e: Enrollment) => <Text style={{ color: colors.text, fontWeight: '700' }}>{money(e.revenue)}</Text> } as Column<Enrollment>]
      : [{ key: 'actions', title: 'Action', width: 160, render: (e: Enrollment) => (
          <Row gap={6}>
            <Button title="Edit products" size="sm" variant="outline" onPress={() => setEdit({ vendor: e.vendorId })} />
            <Button title="Remove" size="sm" variant="ghost" onPress={() => setDel(e)} />
          </Row>
        ) } as Column<Enrollment>]),
  ];

  return (
    <Page>
      <PageHeader title={title} subtitle={subtitle} onBack={() => router.replace(backTo as any)} actions={<>
        {!expired && <Button title="Add Products" icon="add" onPress={() => setEdit({})} />}
        <Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('enrolled-vendors', cols, rows)} />
      </>} />
      <Row wrap gap={10}>
        <Badge label={`${enrolled.length} vendors enrolled`} tone="brand" />
        <Badge label={`${enrolled.reduce((t, e) => t + e.products.length, 0)} products`} tone="neutral" />
        {expired && <Badge label={`Revenue ${money(enrolled.reduce((t, e) => t + e.revenue, 0))}`} tone="success" />}
      </Row>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search vendor or store" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No vendors enrolled yet" />

      <AppModal visible={!!view} onClose={() => setView(null)} title={`Products · ${view && vOf(view) ? vOf(view)!.store.name : ''}`} width={460}>
        <View style={{ gap: 6 }}>{view?.products.map((p, i) => <Text key={p} style={{ color: colors.text }}>{String(i + 1).padStart(2, '0')}. {p}</Text>)}</View>
      </AppModal>
      <AddProductsModal visible={!!edit} vendorIds={vendorIds} initialVendor={edit?.vendor} picked={picked} summary={summary} onClose={() => setEdit(null)} onSave={(vid, products) => {
        const ex = enrolled.find((e) => e.vendorId === vid);
        onChange(ex ? enrolled.map((e) => (e.vendorId === vid ? { ...e, products } : e)) : [{ vendorId: vid, addedOn: today(), products, revenue: 0 }, ...enrolled]);
        setToast(`${products.length} products saved`);
        setEdit(null);
      }} />
      <ConfirmModal visible={!!del} title="Remove vendor" message={`Remove ${del && vOf(del) ? vOf(del)!.store.name : ''} and its products from this campaign?`} confirmText="Remove" danger onClose={() => setDel(null)} onConfirm={() => { onChange(enrolled.filter((e) => e !== del)); setToast('Vendor removed'); setDel(null); }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
