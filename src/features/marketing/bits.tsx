import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppModal, Button, DataTable, DateInput, ErrorText, Row, Select, type Column } from '@/components/ui';
import { useStore } from '@/context/store';
import { VENDORS, vendorName, type Vendor } from '@/data/vendors';
import { isValidDate, ymd } from '@/data/marketing';
import { colors, radius } from '@/theme';

const PALETTES: [string, string][] = [['#0F9B74', '#0B6B52'], ['#F59E0B', '#D97706'], ['#6366F1', '#4338CA'], ['#EC4899', '#BE185D'], ['#0EA5E9', '#0369A1']];

/** Placeholder artwork for offers, banners, sales and logos (until real uploads exist). */
export function Art({ label, seed = 0, w = 72, h = 44, icon = 'image-outline' }: { label?: string; seed?: number; w?: number; h?: number; icon?: any }) {
  return (
    <LinearGradient colors={PALETTES[seed % PALETTES.length]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: w, height: h, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', padding: 4 }}>
      {label ? <Text style={{ color: '#fff', fontWeight: '900', fontSize: Math.max(9, Math.min(13, w / 7)), textAlign: 'center' }} numberOfLines={2}>{label}</Text> : <Ionicons name={icon} size={18} color="#fff" />}
    </LinearGradient>
  );
}

/** Read-only long text (description, T&C, reasons). */
export function TextModal({ title, text, onClose }: { title: string; text: string | null; onClose: () => void }) {
  return (
    <AppModal visible={text !== null} onClose={onClose} title={title} width={480}>
      <Text style={{ color: colors.text, lineHeight: 21 }}>{text}</Text>
    </AppModal>
  );
}

/** Validates a from/to pair of dd/mm/yyyy dates. */
export function rangeError(from: string, to: string, opts: { future?: boolean } = {}) {
  if (!isValidDate(from)) return 'Enter a valid start date (dd/mm/yyyy)';
  if (!isValidDate(to)) return 'Enter a valid end date (dd/mm/yyyy)';
  if (ymd(to) < ymd(from)) return 'End date must be on or after the start date';
  if (opts.future) {
    const n = new Date();
    const t = Number(`${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getDate()).padStart(2, '0')}`);
    if (ymd(to) < t) return 'End date must be today or later';
  }
  return null;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINS = ['00', '15', '30', '45'];
/** "06:00 AM" picker. */
export function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const m = value.match(/(\d{2}):(\d{2}) (AM|PM)/) ?? ['', '06', '00', 'AM'];
  const set = (h: string, mi: string, ap: string) => onChange(`${h}:${mi} ${ap}`);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>{label}</Text>
      <Row gap={6}>
        <View style={{ width: 78 }}><Select compact options={HOURS} value={m[1]} onChange={(h) => set(h, m[2], m[3])} /></View>
        <View style={{ width: 78 }}><Select compact options={MINS} value={MINS.includes(m[2]) ? m[2] : '00'} onChange={(x) => set(m[1], x, m[3])} /></View>
        <View style={{ width: 78 }}><Select compact options={['AM', 'PM']} value={m[3]} onChange={(x) => set(m[1], m[2], x)} /></View>
      </Row>
    </View>
  );
}
/** Minutes since midnight for "06:00 PM". */
export const toMins = (t: string) => {
  const m = t.match(/(\d{2}):(\d{2}) (AM|PM)/);
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
};

/** Pages 202, 214, 336 — renew an expired item: only the dates (and time) change. */
export function RenewModal({
  visible, from, to, withTime, timeFrom, timeTo, onSave, onClose,
}: { visible: boolean; from: string; to: string; withTime?: boolean; timeFrom?: string; timeTo?: string; onSave: (v: { from: string; to: string; timeFrom?: string; timeTo?: string }) => void; onClose: () => void }) {
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);
  const [tf, setTf] = useState(timeFrom ?? '06:00 AM');
  const [tt, setTt] = useState(timeTo ?? '10:00 AM');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setF(''); setT(''); setTf(timeFrom ?? '06:00 AM'); setTt(timeTo ?? '10:00 AM'); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Renew Again" width={460}>
      <View style={{ gap: 12 }}>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Previous validity {from} – {to}. For renewing, only the {withTime ? 'date & time' : 'date'} can be changed.</Text>
        <Row gap={10}>
          <DateInput label="From" value={f} onChange={setF} />
          <DateInput label="To" value={t} onChange={setT} />
        </Row>
        {withTime && (
          <Row wrap gap={14}>
            <TimeField label="Sale from" value={tf} onChange={setTf} />
            <TimeField label="Sale to" value={tt} onChange={setTt} />
          </Row>
        )}
        <ErrorText>{err}</ErrorText>
        <Button title="Save Changes" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          const e = rangeError(f, t, { future: true });
          if (e) return setErr(e);
          if (withTime && toMins(tt) <= toMins(tf)) return setErr('Sale end time must be after the start time');
          onSave({ from: f, to: t, timeFrom: withTime ? tf : undefined, timeTo: withTime ? tt : undefined });
        }} />
      </View>
    </AppModal>
  );
}

/** Pages 192, 195, 204 — vendors a campaign applies to. */
export function VendorListModal({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
  const { areas } = useStore();
  const rows = (ids ?? []).map((id) => VENDORS.find((v) => v.id === id)).filter(Boolean) as Vendor[];
  const cols: Column<Vendor>[] = [
    { key: 'owner', title: 'Vendor Name', width: 150, value: (v) => vendorName(v) },
    { key: 'storeName', title: 'Store name', width: 160, value: (v) => v.store.name },
    { key: 'area', title: 'Area Name', width: 150, value: (v) => areas.find((a) => a.id === v.areaId)?.areaName ?? '—' },
  ];
  return (
    <AppModal visible={!!ids} onClose={onClose} title={`Vendors (${rows.length})`} width={560}>
      <DataTable columns={cols} data={rows} pageSize={6} emptyText="No vendors selected" />
    </AppModal>
  );
}

/** Pages 191 — product list of a coupon. */
export function ProductListModal({ names, onClose }: { names: string[] | null; onClose: () => void }) {
  return (
    <AppModal visible={!!names} onClose={onClose} title="Product list" width={420}>
      <View style={{ gap: 8 }}>
        {names?.map((n, i) => (
          <Row key={n + i} gap={10} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Text style={{ width: 24, color: colors.textMuted }}>{String(i + 1).padStart(2, '0')}</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{n}</Text>
          </Row>
        ))}
        {!names?.length && <Text style={{ color: colors.textMuted }}>Applies to all products.</Text>}
      </View>
    </AppModal>
  );
}

/** Area names for ids ("all" = every area). */
export function useAreaNames() {
  const { areas } = useStore();
  return (ids: string[]) => (ids.includes('all') ? 'All areas' : ids.map((id) => areas.find((a) => a.id === id)?.areaName ?? id).join(', '));
}

/** Simple ₹ / % formatter used by tables. */
export const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
