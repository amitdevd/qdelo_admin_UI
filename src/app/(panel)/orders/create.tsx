import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, Card, ConfirmModal, ErrorText, Input, Note, Page, PageHeader, RadioGroup, Row, SearchInput, Select, SectionTitle, SuccessModal, Tabs, Toggle, UploadBox } from '@/components/ui';
import { useStore } from '@/context/store';
import { useCatalog } from '@/context/catalog';
import { useOrders } from '@/context/orders';
import { CUSTOMERS } from '@/data/customers';
import { SCHEDULE_TYPES, clock, nowStampFull, payable, type Bill, type Line, type ScheduleType, type Service } from '@/data/orders';
import { VENDORS, type MenuItem, type Product, type Vendor } from '@/data/vendors';
import { rs } from '@/features/orders/bits';
import { CustomizeModal, ItemTile, LocationModal, OptionsModal, QtyStepper, StoreCard, Thumb, pureVeg, storeMeta, type CartLine } from '@/features/orders/createParts';
import { colors, radius } from '@/theme';

type Step = 'home' | 'stores' | 'items' | 'summary';
const SERVICES: { key: Service; label: string; icon: any }[] = [
  { key: 'restaurant', label: 'Food', icon: 'fast-food-outline' },
  { key: 'grocery', label: 'Grocery', icon: 'basket-outline' },
  { key: 'pharmacy', label: 'Pharmacy', icon: 'medkit-outline' },
];
const COUPONS = [
  { code: 'FLAT45', title: 'Get Flat ₹45 Off', note: 'On orders above ₹200', min: 200, off: (t: number) => 45 },
  { code: 'SAVE125', title: 'Get Flat ₹125 Off', note: 'On orders above ₹599', min: 599, off: (t: number) => 125 },
  { code: 'FIRST10', title: '10% Off up to ₹100', note: 'On any order', min: 0, off: (t: number) => Math.min(100, Math.round(t * 0.1)) },
];
const CONTACTLESS = [
  { k: 'Leave at Door', icon: 'home-outline' },
  { k: 'Avoid Ringing Bell', icon: 'notifications-off-outline' },
  { k: 'Leave with Security', icon: 'shield-checkmark-outline' },
  { k: 'Avoid calling', icon: 'call-outline' },
];
const TIPS = ['₹20', '₹30', '₹50', 'Other'];

/** Pages 353–373 — admin places an order for a customer (food, grocery, pharmacy). */
export default function CreateOrder() {
  const params = useLocalSearchParams<{ service?: string; schedule?: string }>();
  const router = useRouter();
  const { areas } = useStore();
  const { commission, cats } = useCatalog();
  const { orders, schedules } = useOrders();
  const areaNames = areas.map((a) => a.areaName);

  const [service, setService] = useState<Service>((['restaurant', 'grocery', 'pharmacy'] as Service[]).find((s) => s === params.service) ?? 'restaurant');
  const [step, setStep] = useState<Step>('home');
  const [loc, setLoc] = useState({ area: areaNames[0] ?? 'Sector 63 Noida', line: 'Sector 63, Noida, UP' });
  const [locOpen, setLocOpen] = useState(false);
  const [q, setQ] = useState('');
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [vegOnly, setVegOnly] = useState(false);

  const [store, setStore] = useState<Vendor | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [swap, setSwap] = useState<Vendor | null>(null);
  const [menuTab, setMenuTab] = useState('All');
  const [itemQ, setItemQ] = useState('');
  const [veg, setVeg] = useState(false);
  const [nonVeg, setNonVeg] = useState(false);
  const [custom, setCustom] = useState<MenuItem | null>(null);
  const [options, setOptions] = useState<Product | null>(null);

  // summary
  const [coupon, setCoupon] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [svcType, setSvcType] = useState<'Home Delivery' | 'Take Away'>('Home Delivery');
  const [custPick, setCustPick] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [addr, setAddr] = useState('');
  const [addrOpen, setAddrOpen] = useState(false);
  const [when, setWhen] = useState<'Deliver now' | 'Schedule order'>('Deliver now');
  const [repeat, setRepeat] = useState<ScheduleType>(params.schedule ? 'Daily' : 'One Time');
  const [slot, setSlot] = useState('08:00 AM');
  const [note, setNote] = useState('');
  const [contactless, setContactless] = useState<string[]>([]);
  const [tip, setTip] = useState<string | null>(null);
  const [tipOther, setTipOther] = useState('');
  const [rxDone, setRxDone] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ msg: string; to: string } | null>(null);

  const stores = VENDORS.filter((v) => v.kind === service && v.status === 'approved');
  // Categories that at least one store here actually sells (master list order first).
  const catNames = useMemo(() => {
    const sold = new Set(stores.flatMap((v) => v.categories.map((c) => c.name)));
    const master = cats.list.filter((c) => c.kind === service && sold.has(c.name)).map((c) => c.name);
    return Array.from(new Set([...master, ...sold])).slice(0, 8);
  }, [service, cats.list]);
  const shownStores = stores.filter((v) => {
    if (q.trim() && !v.store.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (catFilter && !v.categories.some((c) => c.name === catFilter)) return false;
    if (vegOnly && !pureVeg(v)) return false;
    return true;
  });

  /* ------------------------------ cart ------------------------------ */
  const qtyOf = (prefix: string) => cart.filter((l) => l.key.startsWith(prefix)).reduce((t, l) => t + l.qty, 0);
  const addLine = (l: CartLine) => setCart((c) => (c.some((x) => x.key === l.key) ? c.map((x) => (x.key === l.key ? { ...x, qty: x.qty + l.qty } : x)) : [...c, l]));
  const setQty = (key: string, n: number) => setCart((c) => (n <= 0 ? c.filter((x) => x.key !== key) : c.map((x) => (x.key === key ? { ...x, qty: n } : x))));
  const setQtyByPrefix = (prefix: string, n: number) => {
    const lines = cart.filter((l) => l.key.startsWith(prefix));
    if (!lines.length) return;
    const last = lines[lines.length - 1];
    setQty(last.key, last.qty + (n - qtyOf(prefix)));
  };
  const count = cart.reduce((t, l) => t + l.qty, 0);
  const itemTotal = cart.reduce((t, l) => t + l.unitPrice * l.qty, 0);
  const needsRx = cart.some((l) => l.rx);

  const openStore = (v: Vendor) => {
    if (store && store.id !== v.id && cart.length) return setSwap(v);
    setStore(v); setMenuTab('All'); setItemQ(''); setStep('items');
  };

  /* ------------------------------ bill ------------------------------ */
  const rule = commission[service];
  const delivery = !(service === 'restaurant' && svcType === 'Take Away');
  const km = store ? Number(storeMeta(store).km) : 0;
  const cp = COUPONS.find((c) => c.code === coupon);
  const tipVal = tip === 'Other' ? Number(tipOther) || 0 : tip ? Number(tip.replace('₹', '')) : 0;
  const bill: Bill = {
    itemTotal,
    container: service === 'restaurant' ? rule.containerCharge ?? 0 : 0,
    km: delivery ? Math.round(km) : 0,
    deliveryFee: delivery ? 15 + Math.round(km) * 5 : 0,
    gst: Math.round((itemTotal * rule.gst) / 100),
    rainSurge: 0,
    tip: delivery ? tipVal : 0,
    discount: cp && itemTotal >= cp.min ? cp.off(itemTotal) : 0,
  };
  const saved = bill.discount;

  /* ------------------------------ place ------------------------------ */
  const place = (method: 'Cash' | 'UPI') => {
    if (!name.trim()) return setErr('Enter the customer name');
    if (!/^\+?[\d\- ]{10,15}$/.test(phone.trim())) return setErr('Enter a valid phone number');
    if (delivery && !addr.trim()) return setErr('Add the delivery address');
    if (needsRx && !rxDone) return setErr('Upload the prescription for Rx medicines');
    if (store && itemTotal < store.minOrder) return setErr(`Minimum order for ${store.store.name} is ${rs(store.minOrder)}`);
    if (cp && itemTotal < cp.min) return setErr(`${cp.code} needs a minimum order of ${rs(cp.min)}`);
    setErr(null);
    const v = store!;
    const lines: Line[] = cart.map((l) => ({ name: l.name, qty: l.qty, price: l.unitPrice - l.extras.reduce((t, e) => t + e.price, 0), pack: l.pack, extras: l.extras.length ? l.extras : undefined, rx: l.rx }));
    const id = `#${80000 + Math.floor(Math.random() * 9000)}`;
    const txn = `#T${30000 + Math.floor(Math.random() * 9000)}`;
    const comm = rule.type === 'Percentage' ? Math.round((itemTotal * rule.value) / 100) : rule.value;
    const repeating = service !== 'restaurant' && when === 'Schedule order' && repeat !== 'One Time';
    if (repeating) {
      schedules.save({
        id: `#S${id.slice(1)}`, txn, service: service as 'grocery' | 'pharmacy', stage: 'new', status: 'Pending', placedOn: nowStampFull(), placedBy: 'Admin',
        vendorId: v.id, store: v.store.name, storeAddress: `${v.store.address1}, ${v.store.address2}`, customer: name.trim(), customerAddress: addr.trim(),
        scheduleType: repeat, day: repeat === 'Weekly' ? 'Monday' : repeat === 'Monthly' ? '1st of month' : undefined, time: slot,
        lines, bill, commission: comm, method, eta: 30, timeline: [{ status: 'Pending', at: nowStampFull() }], past: [],
        prescription: needsRx ? ['Prescription upload.jpg'] : undefined,
      });
    } else {
      orders.save({
        id, txn, service, stage: 'new', status: 'Pending', orderType: delivery ? 'Home delivery' : 'Take away', when, time: when === 'Schedule order' ? slot : undefined,
        placedOn: nowStampFull(), placedBy: 'Admin', vendorId: v.id, store: v.store.name, storeAddress: `${v.store.address1}, ${v.store.address2}`,
        customer: name.trim(), customerPhone: phone.trim(), customerAddress: delivery ? addr.trim() : 'Take away',
        lines, bill, commission: comm, method, eta: 30, timeline: [{ status: 'Pending', at: nowStampFull() }],
        prescription: needsRx ? ['Prescription upload.jpg'] : undefined, instruction: [note.trim(), ...contactless].filter(Boolean).join(' · ') || undefined,
      });
    }
    setDone({
      msg: method === 'Cash' ? `Order placed · ${name.trim()} pays ${rs(payable(bill))} in cash` : `Payment link sent successfully to ${phone.trim()}`,
      to: repeating ? `/schedule-orders?tab=${service}` : `/orders?tab=${service}&stage=new`,
    });
  };

  const back = () => {
    if (step === 'summary') return setStep('items');
    if (step === 'items') return setStep(catFilter || q ? 'stores' : 'home');
    if (step === 'stores') return setStep('home');
    router.back();
  };

  /* ------------------------------ views ------------------------------ */
  const cartBar = count > 0 && step !== 'summary' && store && (
    <Pressable onPress={() => setStep('summary')} accessibilityLabel="View cart" style={({ hovered }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: hovered ? colors.brandDeep : colors.brand })}>
      <Ionicons name="cart" size={20} color="#fff" />
      <Text style={{ color: '#fff', fontWeight: '800', flex: 1 }}>{count} item{count > 1 ? 's' : ''} | {rs(itemTotal)} · from {store.store.name}</Text>
      <Text style={{ color: '#fff', fontWeight: '800' }}>View cart</Text>
      <Ionicons name="arrow-forward" size={18} color="#fff" />
    </Pressable>
  );

  const home = (
    <>
      <Card style={{ gap: 14 }}>
        <Pressable onPress={() => setLocOpen(true)} accessibilityLabel="Change location" style={{ gap: 2, alignSelf: 'flex-start' }}>
          <Text style={{ color: colors.textMuted, fontSize: 12, textDecorationLine: 'underline' }}>Location</Text>
          <Row gap={6}><Ionicons name="location" size={16} color={colors.danger} /><Text style={{ fontWeight: '800', color: colors.text }}>{loc.area}</Text><Ionicons name="chevron-down" size={16} color={colors.text} /></Row>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{loc.line}</Text>
        </Pressable>
        <Row wrap gap={14}>
          {SERVICES.map((s) => {
            const on = s.key === service;
            return (
              <Pressable key={s.key} onPress={() => { if (s.key !== service) { setService(s.key); setCart([]); setStore(null); setCatFilter(null); } }} accessibilityLabel={s.label} style={{ width: 130, paddingVertical: 14, alignItems: 'center', gap: 8, borderRadius: radius.lg, borderWidth: 2, borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brandSoft : '#fff' }}>
                <Ionicons name={s.icon} size={30} color={on ? colors.brandDeep : colors.textMuted} />
                <Text style={{ fontWeight: '800', color: on ? colors.brandDeep : colors.text }}>{s.label}</Text>
              </Pressable>
            );
          })}
        </Row>
        <SearchInput value={q} onChange={(t) => { setQ(t); if (t.trim()) setStep('stores'); }} placeholder={`Search ${service === 'restaurant' ? 'restaurant' : service === 'grocery' ? 'store' : 'pharmacy'}`} />
      </Card>
      <SectionTitle title={service === 'restaurant' ? 'Food Categories' : 'Store Categories'} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
        {catNames.map((c) => (
          <Pressable key={c} onPress={() => { setCatFilter(c); setStep('stores'); }} accessibilityLabel={`Category ${c}`} style={{ alignItems: 'center', gap: 6, width: 92 }}>
            <Thumb kind={service} size={72} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center' }} numberOfLines={2}>{c}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <SectionTitle title={service === 'restaurant' ? 'Top Restaurants' : service === 'grocery' ? 'Top Stores' : 'Top Pharmacy'} right={<Button title="See all" size="sm" variant="ghost" onPress={() => { setCatFilter(null); setStep('stores'); }} />} />
      <Row wrap gap={12}>{stores.slice(0, 6).map((v) => <StoreCard key={v.id} v={v} onPress={() => openStore(v)} />)}</Row>
    </>
  );

  const storeList = (
    <>
      <Row wrap gap={10} style={{ alignItems: 'center' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search store" />
        {catFilter && <Pressable onPress={() => setCatFilter(null)} accessibilityLabel="Clear category"><Badge label={`${catFilter}  ✕`} tone="brand" /></Pressable>}
        {service === 'restaurant' && <Row gap={8}><Toggle value={vegOnly} onChange={setVegOnly} /><Text style={{ color: colors.text, fontWeight: '600' }}>Pure veg only</Text></Row>}
      </Row>
      <Text style={{ color: colors.textMuted }}>{shownStores.length} {service === 'restaurant' ? 'restaurants' : service === 'grocery' ? 'stores' : 'pharmacies'} deliver to {loc.area}</Text>
      <View style={{ gap: 12 }}>{shownStores.map((v) => <StoreCard key={v.id} v={v} wide onPress={() => openStore(v)} />)}</View>
      {!shownStores.length && <Note>No store matches. Clear the filters to see all.</Note>}
    </>
  );

  const items = store && (() => {
    const restaurant = store.kind === 'restaurant';
    const tabs = ['All', ...(restaurant ? store.categories.map((c) => c.name) : store.subCategories.map((s) => s.name))];
    const t = itemQ.trim().toLowerCase();
    const dishes = restaurant
      ? store.items.filter((it) => (menuTab === 'All' || store.categories.find((c) => c.id === it.catId)?.name === menuTab) && (!t || it.name.toLowerCase().includes(t)) && (!veg || it.type === 'Veg') && (!nonVeg || it.type === 'Non-Veg'))
      : [];
    const prods = !restaurant ? store.products.filter((p) => (menuTab === 'All' || store.subCategories.find((s) => s.id === p.subId)?.name === menuTab) && (!t || p.name.toLowerCase().includes(t))) : [];
    const m = storeMeta(store);
    return (
      <>
        <Card style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Thumb kind={store.kind} size={110} />
          <View style={{ flex: 1, gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontSize: 18, fontWeight: '900', color: colors.text }}>{store.store.name}</Text>{pureVeg(store) && <Badge label="Veg" tone="success" icon="leaf" />}</Row>
            <Text style={{ color: colors.textMuted }}>{restaurant ? store.categories.map((c) => c.name).join(', ') : store.categories.map((c) => c.name).join(', ')}</Text>
            <Text style={{ color: colors.textMuted }}>{store.store.address2} | {m.km} KM</Text>
            <Row gap={6}><Ionicons name="star" size={14} color="#F5A524" /><Text style={{ fontWeight: '700', color: colors.text }}>{store.stats.rating.toFixed(1)} ({m.reviews}) | {m.mins}</Text></Row>
            {!!m.offer && <Text style={{ color: colors.success, fontWeight: '800' }}>{m.offer}</Text>}
          </View>
        </Card>
        {cartBar}
        <Row wrap gap={12} style={{ alignItems: 'center' }}>
          <SearchInput value={itemQ} onChange={setItemQ} placeholder={service === 'pharmacy' ? 'Search medicine' : 'Search items'} />
          {restaurant && <Row gap={8}><Toggle value={veg} onChange={(v) => { setVeg(v); if (v) setNonVeg(false); }} /><Text style={{ fontWeight: '600', color: colors.text }}>Veg</Text></Row>}
          {restaurant && <Row gap={8}><Toggle value={nonVeg} onChange={(v) => { setNonVeg(v); if (v) setVeg(false); }} /><Text style={{ fontWeight: '600', color: colors.text }}>Non-veg</Text></Row>}
        </Row>
        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>Menu</Text>
        <Tabs size="sm" tabs={tabs} value={menuTab} onChange={setMenuTab} />
        <Row wrap gap={14}>
          {restaurant
            ? dishes.map((it, i) => (
                <ItemTile key={it.id} kind="restaurant" name={it.name} sub={`${it.prepTime} mins`} price={it.price} discounted={it.discounted} rating={it.rating} veg={it.type === 'Veg'} flash={i % 2 === 0} outOfStock={it.outOfStock}
                  qty={qtyOf(`${it.id}|`)} onAdd={() => setCustom(it)} onQty={(n) => (n > qtyOf(`${it.id}|`) ? setCustom(it) : setQtyByPrefix(`${it.id}|`, n))} />
              ))
            : prods.map((p, i) => (
                <ItemTile key={p.id} kind={store.kind} name={p.name} sub={`${p.quantity} ${p.unit}`} price={p.price} discounted={p.discounted} rating={p.rating} rx={p.prescription} flash={i % 3 === 0} outOfStock={p.outOfStock}
                  options={1 + p.variants.length} qty={qtyOf(`${p.id}|`)}
                  onAdd={() => (p.variants.length ? setOptions(p) : addLine({ key: `${p.id}|${p.quantity} ${p.unit}`, name: p.name, unitPrice: p.discounted, qty: 1, pack: `${p.quantity} ${p.unit}`, extras: [], rx: p.prescription }))}
                  onQty={(n) => (p.variants.length && n > qtyOf(`${p.id}|`) ? setOptions(p) : setQtyByPrefix(`${p.id}|`, n))} />
              ))}
        </Row>
        {(restaurant ? !dishes.length : !prods.length) && <Note>No items match your search.</Note>}
      </>
    );
  })();

  const addons = store?.kind === 'restaurant' ? store.addons.filter((a) => a.active && a.priceType === 'Paid') : [];
  const summary = store && (
    <Row wrap gap={18} style={{ alignItems: 'flex-start' }}>
      <View style={{ flexGrow: 1, flexBasis: 460, gap: 16 }}>
        <Card style={{ gap: 12 }}>
          <SectionTitle title={`Items from ${store.store.name}`} right={<Button title="Add more" size="sm" variant="ghost" icon="add" onPress={() => setStep('items')} />} />
          {cart.map((l) => (
            <Row key={l.key} gap={12} style={{ alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <Thumb kind={store.kind} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{l.name}{l.rx ? '  ℞' : ''}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>{[l.pack, ...l.extras.map((e) => e.name)].filter(Boolean).join(' · ') || 'Regular'}</Text>
              </View>
              <QtyStepper small value={l.qty} onChange={(n) => setQty(l.key, n)} />
              <Text style={{ width: 70, textAlign: 'right', fontWeight: '800', color: colors.text }}>{rs(l.unitPrice * l.qty)}</Text>
            </Row>
          ))}
          {!cart.length && <Note>The cart is empty. Add items from the menu.</Note>}
        </Card>

        {addons.length > 0 && (
          <Card style={{ gap: 10 }}>
            <SectionTitle title="Add- Ons" />
            <Row wrap gap={10}>
              {addons.map((a) => {
                const key = `addon-${a.id}|`;
                const n = qtyOf(key);
                return (
                  <View key={a.id} style={{ width: 130, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 6 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={1}>{a.name}</Text>
                    <Text style={{ color: colors.textMuted }}>{rs(a.discounted)}</Text>
                    {n ? <QtyStepper small value={n} onChange={(x) => setQtyByPrefix(key, x)} /> : <Button title="Add" size="sm" variant="outline" onPress={() => addLine({ key: `${key}x`, name: a.name, unitPrice: a.discounted, qty: 1, extras: [], veg: a.type !== 'Non-Veg' })} />}
                  </View>
                );
              })}
            </Row>
          </Card>
        )}

        {needsRx && (
          <Card style={{ gap: 10 }}>
            <SectionTitle title="Upload Prescription" subtitle="Needed for medicines marked ℞" />
            <Pressable onPress={() => setRxDone(true)}><UploadBox label={rxDone ? 'Prescription added' : 'Tap to upload'} uploaded={rxDone} /></Pressable>
          </Card>
        )}

        <Card style={{ gap: 10 }}>
          <SectionTitle title="Apply Promo Code" />
          <Row gap={10}>
            <Input value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="Enter Coupon Code" containerStyle={{ flex: 1 }} />
            <Button title="Apply" onPress={() => { const c = COUPONS.find((x) => x.code === code.trim()); if (!c) return setErr('This coupon code is not valid'); setErr(null); setCoupon(c.code); }} />
          </Row>
          {COUPONS.map((c) => {
            const ok = itemTotal >= c.min;
            const on = coupon === c.code;
            return (
              <Row key={c.code} style={{ padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brandSoft : '#fff', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{c.code} · <Text style={{ color: colors.success }}>{c.title}</Text></Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{ok ? c.note : `Add ${rs(c.min - itemTotal)} more to use this`}</Text>
                </View>
                {on ? <Button title="Remove" size="sm" variant="ghost" onPress={() => setCoupon(null)} /> : <Button title="Apply" size="sm" variant="outline" disabled={!ok} onPress={() => { setCoupon(c.code); setCode(c.code); }} />}
              </Row>
            );
          })}
        </Card>
      </View>

      <View style={{ flexGrow: 1, flexBasis: 380, gap: 16 }}>
        <Card style={{ gap: 12 }}>
          {service === 'restaurant' && store.takeAway && (
            <>
              <SectionTitle title="Service Type" />
              <RadioGroup options={['Take Away', 'Home Delivery']} value={svcType} onChange={(v) => setSvcType(v as any)} />
            </>
          )}
          <SectionTitle title="Customer Details" />
          <Select label="Existing customer (optional)" options={CUSTOMERS.map((c) => `${c.name} · ${c.phone}`)} value={custPick} onChange={(v) => {
            setCustPick(v);
            const c = CUSTOMERS.find((x) => `${x.name} · ${x.phone}` === v);
            if (c) { setName(c.name); setPhone(c.phone); const a = c.addresses[0]; if (a) setAddr(`${a.address}, ${a.city}`); }
          }} />
          <Input label="Name" value={name} onChangeText={setName} />
          <Input label="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          {delivery && (
            <>
              <Text style={{ fontWeight: '700', color: colors.text }}>Deliver to</Text>
              <Pressable onPress={() => setAddrOpen(true)} accessibilityLabel="Choose delivery address" style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: addr ? colors.border : colors.danger }}>
                <Ionicons name="home-outline" size={18} color={colors.brand} />
                <Text style={{ flex: 1, color: addr ? colors.text : colors.textMuted }} numberOfLines={2}>{addr || 'Add delivery address'}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </Pressable>
            </>
          )}
          <SectionTitle title="Order Schedule" />
          <RadioGroup options={['Deliver now', 'Schedule order']} value={when} onChange={(v) => setWhen(v as any)} />
          {when === 'Schedule order' && (
            <Row wrap gap={10}>
              {service !== 'restaurant' && <View style={{ width: 160 }}><Select label="Repeat" options={[...SCHEDULE_TYPES]} value={repeat} onChange={(v) => setRepeat(v as ScheduleType)} /></View>}
              <View style={{ width: 160 }}><Select label="Time slot" options={Array.from({ length: 28 }, (_, i) => clock(7 * 60 + i * 30))} value={slot} onChange={setSlot} /></View>
            </Row>
          )}
          {when === 'Schedule order' && service !== 'restaurant' && repeat !== 'One Time' && <Note>This becomes a {repeat.toLowerCase()} schedule order. You'll find it in Schedule Orders Management.</Note>}
          <SectionTitle title="Add Instruction" />
          <Input multiline value={note} onChangeText={setNote} placeholder="Write here" />
          {delivery && (
            <>
              <SectionTitle title="Contact Less Delivery" />
              <Row wrap gap={10}>
                {CONTACTLESS.map((c) => {
                  const on = contactless.includes(c.k);
                  return (
                    <Pressable key={c.k} onPress={() => setContactless(on ? contactless.filter((x) => x !== c.k) : [...contactless, c.k])} accessibilityLabel={c.k} style={{ width: 92, padding: 10, alignItems: 'center', gap: 6, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brandSoft : '#fff' }}>
                      <Ionicons name={c.icon as any} size={20} color={on ? colors.brandDeep : colors.textMuted} />
                      <Text style={{ fontSize: 11, textAlign: 'center', color: colors.text }}>{c.k}</Text>
                    </Pressable>
                  );
                })}
              </Row>
              <SectionTitle title="Tip for Delivery Boy" />
              <Row wrap gap={8}>
                {TIPS.map((t) => <Button key={t} title={t} size="sm" variant={tip === t ? 'primary' : 'outline'} onPress={() => setTip(tip === t ? null : t)} />)}
              </Row>
              {tip === 'Other' && <Input value={tipOther} onChangeText={(t) => setTipOther(t.replace(/[^\d]/g, ''))} placeholder="Enter Tip Amount" keyboardType="number-pad" />}
            </>
          )}
        </Card>

        <Card style={{ gap: 10 }}>
          <Pressable onPress={() => setShowBill((s) => !s)} accessibilityLabel="Toggle bill details" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="receipt-outline" size={20} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '900', color: colors.text, fontSize: 16 }}>To Pay {rs(payable(bill))}</Text>
              {saved > 0 && <Text style={{ color: colors.success, fontSize: 12 }}>{rs(saved)} saved on the total</Text>}
            </View>
            <Ionicons name={showBill ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text} />
          </Pressable>
          {showBill && (
            <View style={{ gap: 6 }}>
              {([
                ['Item Total', bill.itemTotal], ['Container Charge', bill.container], [`Delivery Fee | ${bill.km}km`, bill.deliveryFee], ['GST & Other Taxes', bill.gst], ['Tip for Delivery Boy', bill.tip], ['Discount', -bill.discount],
              ] as [string, number][]).filter(([, v]) => v).map(([k, v]) => (
                <Row key={k} style={{ justifyContent: 'space-between' }}><Text style={{ color: colors.textMuted }}>{k}</Text><Text style={{ color: v < 0 ? colors.success : colors.text }}>{v < 0 ? `- ${rs(-v)}` : rs(v)}</Text></Row>
              ))}
            </View>
          )}
          <ErrorText>{err}</ErrorText>
          <Row gap={10}>
            <Button title="Pay by cash" variant="outline" size="lg" style={{ flex: 1 }} disabled={!cart.length} onPress={() => place('Cash')} />
            <Button title="Send payment link" size="lg" style={{ flex: 1 }} disabled={!cart.length} onPress={() => place('UPI')} />
          </Row>
        </Card>
      </View>
    </Row>
  );

  const title = step === 'home' ? 'Create New Order' : step === 'stores' ? (service === 'restaurant' ? 'Select restaurant' : 'Select Store') : step === 'items' ? 'Select Items' : 'Review & place order';

  return (
    <Page>
      <PageHeader title={title} subtitle={step === 'home' ? 'Place an order on behalf of a customer' : `${loc.area}${store && step !== 'stores' ? ` · ${store.store.name}` : ''}`} onBack={back} />
      {step === 'home' && home}
      {step === 'stores' && storeList}
      {step === 'items' && items}
      {step === 'summary' && summary}
      {step === 'home' && cartBar}

      <LocationModal visible={locOpen} areas={areaNames} value={loc} onClose={() => setLocOpen(false)} onSave={(v) => { setLoc(v); setLocOpen(false); }} />
      <LocationModal visible={addrOpen} title="Add delivery address" withHouse areas={areaNames} value={{ area: loc.area, line: '' }} onClose={() => setAddrOpen(false)} onSave={(v) => { setAddr(`${v.line}, ${v.area}`); setAddrOpen(false); }} />
      {store && <CustomizeModal v={store} item={custom} onClose={() => setCustom(null)} onAdd={(l) => { addLine({ ...l, key: `${custom!.id}|${l.pack}|${l.extras.map((e) => e.name).join(',')}` }); setCustom(null); }} />}
      <OptionsModal product={options} inCart={(pack) => cart.find((l) => l.key === `${options?.id}|${pack}`)?.qty ?? 0} onClose={() => setOptions(null)} onAdd={(pack, price) => { addLine({ key: `${options!.id}|${pack}`, name: options!.name, unitPrice: price, qty: 1, pack, extras: [], rx: options!.prescription }); setOptions(null); }} />
      <ConfirmModal visible={!!swap} title="Replace cart items?" message={`Your cart has items from ${store?.store.name}. Start a new cart with ${swap?.store.name}?`} confirmText="Start new cart" onClose={() => setSwap(null)} onConfirm={() => { setCart([]); setCoupon(null); setStore(swap); setMenuTab('All'); setStep('items'); setSwap(null); }} />
      <SuccessModal message={done?.msg ?? null} onClose={() => { const to = done!.to; setDone(null); router.replace(to as any); }} />
    </Page>
  );
}
