import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, Input, Note, Page, PageHeader, Row, SectionTitle, Tabs } from '@/components/ui';
import { Backdrop } from '@/components/GeoMap';
import { PopIn } from '@/components/ui/motion';
import { useStore, type GeoArea } from '@/context/store';
import { useFleet } from '@/context/fleet';
import { useOrders } from '@/context/orders';
import { VENDORS } from '@/data/vendors';
import { driverName } from '@/data/orders';
import { colors, radius } from '@/theme';

const TABS = ['Drivers', 'Restaurants', 'Grocery', 'Pharmacy'] as const;
type Tab = (typeof TABS)[number];
const KIND: Record<Exclude<Tab, 'Drivers'>, 'restaurant' | 'grocery' | 'pharmacy'> = { Restaurants: 'restaurant', Grocery: 'grocery', Pharmacy: 'pharmacy' };
const ICON: Record<Tab, any> = { Drivers: 'bicycle', Restaurants: 'restaurant', Grocery: 'basket', Pharmacy: 'medkit' };

interface Spot { id: string; name: string; sub: string; live: boolean; areaId: string }

const center = (a: GeoArea) => ({ x: a.points.reduce((t, p) => t + p.x, 0) / a.points.length, y: a.points.reduce((t, p) => t + p.y, 0) / a.points.length });
/** Stable pseudo-random spot inside a circle, from an id. */
const scatter = (id: string, i: number) => {
  const n = [...id].reduce((t, c) => t + c.charCodeAt(0), 0) + i * 37;
  const ang = (n * 137.5 * Math.PI) / 180;
  const r = 0.25 + ((n * 7) % 60) / 100;
  return { dx: Math.cos(ang) * r, dy: Math.sin(ang) * r };
};

/** Page 339 — where drivers and stores are concentrated, per geo-fence area. */
export default function HeatMap() {
  const { areas } = useStore();
  const { drivers } = useFleet();
  const { orders } = useOrders();
  const [tab, setTab] = useState<Tab>('Drivers');
  const [q, setQ] = useState('');
  const [miss, setMiss] = useState(false);
  const [area, setArea] = useState<GeoArea | null>(null);
  const [pick, setPick] = useState<Spot | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const spots: Spot[] = useMemo(() => {
    if (tab === 'Drivers')
      return drivers.list.filter((d) => d.status === 'approved' && d.active).map((d) => ({ id: d.id, name: driverName(d), sub: `${d.vehicle} · ${d.service}`, live: d.online, areaId: d.areaId }));
    return VENDORS.filter((v) => v.kind === KIND[tab] && v.status === 'approved').map((v) => ({ id: v.id, name: v.store.name, sub: v.store.address2, live: v.available, areaId: v.areaId }));
  }, [tab, drivers.list]);

  // Live demand = open orders per area (by store area) — shown next to supply.
  const demand = (areaId: string) => orders.list.filter((o) => o.stage !== 'completed' && VENDORS.find((v) => v.id === o.vendorId)?.areaId === areaId).length;
  const perArea = areas.map((a) => ({ a, list: spots.filter((s) => s.areaId === a.id) }));
  const max = Math.max(1, ...perArea.map((p) => p.list.length));

  const go = () => {
    const t = q.trim().toLowerCase();
    if (!t) return;
    const hit = areas.find((a) => `${a.areaName} ${a.mapName}`.toLowerCase().includes(t));
    setMiss(!hit);
    if (hit) { setArea(hit); setPick(null); }
  };

  const zoomList = area ? spots.filter((s) => s.areaId === area.id) : [];

  return (
    <Page>
      <PageHeader title={area ? `Heat Map for ${tab}` : 'Heat Map'} subtitle={area ? `Area - ${area.areaName}` : 'Supply across geo-fence areas. Bigger, redder circles = more concentration.'} onBack={area ? () => { setArea(null); setPick(null); } : undefined} />
      <View style={{ maxWidth: 560 }}><Tabs tabs={TABS} value={tab} onChange={(t) => { setTab(t); setPick(null); }} /></View>
      <Row gap={10} style={{ maxWidth: 520 }}>
        <Input value={q} onChangeText={(t) => { setQ(t); setMiss(false); }} placeholder="Search area (eg Sector 63)" icon="search" containerStyle={{ flex: 1 }} onSubmitEditing={go} />
        <Button title="Go" onPress={go} />
      </Row>
      {miss && <Note tone="warning">No geo-fence area matches "{q}". Try "Sector 18" or "Lajpat".</Note>}

      <Row wrap gap={16} style={{ alignItems: 'flex-start' }}>
        <View onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[s.map, { flexGrow: 1, flexBasis: 560 }]}>
          <Backdrop />
          {size.w > 0 && !area &&
            perArea.map(({ a, list }) => {
              const c = center(a);
              const heat = list.length / max;
              const d = 70 + heat * 90;
              const live = list.filter((x) => x.live).length;
              return (
                <Pressable key={a.id} onPress={() => { setArea(a); setPick(null); }} accessibilityLabel={`Open ${a.areaName}`} style={[s.circle, { width: d, height: d, borderRadius: d / 2, left: c.x * size.w - d / 2, top: c.y * size.h - d / 2, backgroundColor: `rgba(220,38,38,${0.08 + heat * 0.22})`, borderColor: `rgba(220,38,38,${0.35 + heat * 0.5})` }]}>
                  {list.slice(0, 8).map((x, i) => {
                    const p = scatter(x.id, i);
                    return <Ionicons key={x.id} name={ICON[tab]} size={14} color={x.live ? '#DC2626' : '#9CA3AF'} style={{ position: 'absolute', left: d / 2 + p.dx * (d / 2 - 10) - 7, top: d / 2 + p.dy * (d / 2 - 10) - 7 }} />;
                  })}
                  <View style={s.count}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>{live}/{list.length}</Text></View>
                </Pressable>
              );
            })}
          {size.w > 0 && area &&
            zoomList.map((x, i) => {
              const p = scatter(x.id, i);
              const on = pick?.id === x.id;
              return (
                <Pressable key={x.id} onPress={() => setPick(x)} accessibilityLabel={x.name} style={{ position: 'absolute', left: size.w / 2 + p.dx * size.w * 0.4 - 17, top: size.h / 2 + p.dy * size.h * 0.4 - 17 }}>
                  <View style={[s.bigPin, { backgroundColor: x.live ? '#DC2626' : '#9CA3AF' }, on && { transform: [{ scale: 1.2 }], borderColor: colors.ink }]}>
                    <Ionicons name={ICON[tab]} size={16} color="#fff" />
                  </View>
                </Pressable>
              );
            })}
          {area && pick && (
            <View style={{ position: 'absolute', left: 12, bottom: 12 }}>
              <PopIn>
                <View style={s.info}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{pick.name}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{pick.sub}</Text>
                  <Badge label={tab === 'Drivers' ? (pick.live ? 'Online' : 'Offline') : pick.live ? 'Open' : 'Closed'} tone={pick.live ? 'success' : 'neutral'} />
                </View>
              </PopIn>
            </View>
          )}
          {area && !zoomList.length && <View style={s.empty}><Text style={{ fontWeight: '700', color: colors.text }}>No {tab.toLowerCase()} in this area</Text></View>}
        </View>

        <Card style={{ flexGrow: 1, flexBasis: 280, maxWidth: 380, gap: 10 }}>
          {!area ? (
            <>
              <SectionTitle title="Areas" subtitle={tab === 'Drivers' ? 'online / total drivers · open orders' : 'open / total stores · open orders'} />
              {[...perArea].sort((x, y) => y.list.length - x.list.length).map(({ a, list }) => (
                <Pressable key={a.id} onPress={() => setArea(a)} accessibilityLabel={`Area ${a.areaName}`} style={({ hovered }: any) => [s.row, hovered && { backgroundColor: colors.brandSoft }]}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: `rgba(220,38,38,${0.25 + (list.length / max) * 0.75})` }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{a.areaName}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11 }}>{a.mapName}</Text>
                  </View>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{list.filter((x) => x.live).length}/{list.length}</Text>
                  <Badge label={`${demand(a.id)} orders`} tone={demand(a.id) > list.filter((x) => x.live).length ? 'danger' : 'neutral'} />
                </Pressable>
              ))}
              <Note>Red badge = more open orders than live {tab === 'Drivers' ? 'drivers' : 'stores'} in that area.</Note>
            </>
          ) : (
            <>
              <SectionTitle title={`${zoomList.length} ${tab.toLowerCase()}`} subtitle={`${zoomList.filter((x) => x.live).length} ${tab === 'Drivers' ? 'online' : 'open'} · ${demand(area.id)} open orders`} />
              {zoomList.map((x) => (
                <Pressable key={x.id} onPress={() => setPick(x)} style={({ hovered }: any) => [s.row, (hovered || pick?.id === x.id) && { backgroundColor: colors.brandSoft }]}>
                  <Ionicons name={ICON[tab]} size={16} color={x.live ? '#DC2626' : '#9CA3AF'} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={1}>{x.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11 }} numberOfLines={1}>{x.sub}</Text>
                  </View>
                  <Badge label={tab === 'Drivers' ? (x.live ? 'Online' : 'Offline') : x.live ? 'Open' : 'Closed'} tone={x.live ? 'success' : 'neutral'} />
                </Pressable>
              ))}
            </>
          )}
        </Card>
      </Row>
    </Page>
  );
}

const s = StyleSheet.create({
  map: { height: 460, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#EFE9DD', borderWidth: 1, borderColor: colors.border, minWidth: 300 },
  circle: { position: 'absolute', borderWidth: 2 },
  count: { position: 'absolute', bottom: -10, alignSelf: 'center', left: '50%', marginLeft: -22, width: 44, alignItems: 'center', backgroundColor: colors.ink, borderRadius: 10, paddingVertical: 2 },
  bigPin: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  info: { backgroundColor: '#fff', padding: 12, borderRadius: radius.md, gap: 4, borderWidth: 1, borderColor: colors.border, minWidth: 200 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: radius.sm },
  empty: { position: 'absolute', alignSelf: 'center', top: '45%', backgroundColor: 'rgba(255,255,255,0.92)', padding: 12, borderRadius: radius.md },
});
