import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, Row, Toggle } from '@/components/ui';
import { lineTotal, payable, SERVICE_LABEL, type Bill, type Line, type OrderSettings, type OrderTab } from '@/data/orders';
import { colors } from '@/theme';

export const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Name on the first line, muted detail below (store + address, user + address …). */
export function TwoLine({ top, bottom }: { top: string; bottom?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }} numberOfLines={1}>{top}</Text>
      {!!bottom && <Text style={{ color: colors.textMuted, fontSize: 11 }} numberOfLines={2}>{bottom}</Text>}
    </View>
  );
}

/** "₹768 👁" — amount with a view-details eye. */
export function AmountCell({ value, onView, a11y }: { value: number; onView: () => void; a11y: string }) {
  return (
    <Pressable onPress={onView} accessibilityLabel={a11y} style={({ hovered }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: hovered ? 0.75 : 1 })}>
      <Text style={{ color: colors.text, fontWeight: '700' }}>{rs(value)}</Text>
      <Ionicons name="eye-outline" size={16} color={colors.brand} />
    </Pressable>
  );
}

/** Text with a small edit pencil (Current status / Assigned driver cells). */
export function EditCell({ children, onEdit, a11y }: { children: React.ReactNode; onEdit?: () => void; a11y: string }) {
  return (
    <Row gap={6}>
      <View style={{ flexShrink: 1 }}>{children}</View>
      {onEdit && (
        <Pressable onPress={onEdit} accessibilityLabel={a11y} hitSlop={6}>
          <Ionicons name="create-outline" size={16} color={colors.brand} />
        </Pressable>
      )}
    </Row>
  );
}

/** Pages 236 etc. — order acceptance timing + auto reject, per service. */
export function SettingsCard({ tab, value, onSave }: { tab: OrderTab; value: OrderSettings; onSave: (s: OrderSettings) => void }) {
  const [mins, setMins] = useState(String(value.acceptMins));
  const [auto, setAuto] = useState(value.autoReject);
  useEffect(() => { setMins(String(value.acceptMins)); setAuto(value.autoReject); }, [tab, value]);
  const dirty = Number(mins) !== value.acceptMins || auto !== value.autoReject;
  return (
    <Card style={{ gap: 10, flexGrow: 1, maxWidth: 460, minWidth: 280 }}>
      <Row style={{ justifyContent: 'space-between' }} gap={10}>
        <Text style={{ fontWeight: '700', color: colors.text, flexShrink: 1 }}>Set order acceptance timing</Text>
        <Input value={mins} onChangeText={(t) => setMins(t.replace(/[^\d]/g, ''))} keyboardType="number-pad" containerStyle={{ width: 110 }} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>Mins</Text>} accessibilityLabel="Order acceptance timing" />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>Order Auto Reject</Text>
        <Toggle value={auto} onChange={setAuto} />
      </Row>
      <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 17 }}>
        {auto
          ? `If a ${tab === 'parcel' ? 'driver' : SERVICE_LABEL[tab].toLowerCase() + ' store'} does not accept within ${Number(mins) || 0} mins, the order is rejected automatically and the customer is refunded.`
          : 'Auto reject is off. New orders wait until they are accepted or rejected.'}
      </Text>
      <Button title="Save Changes" size="sm" style={{ alignSelf: 'flex-end' }} disabled={!dirty || !Number(mins)} onPress={() => onSave({ acceptMins: Number(mins), autoReject: auto })} />
    </Card>
  );
}

/** Downloads a simple HTML invoice (web) or shares it as text (native). */
export function downloadInvoice(o: { id: string; txn: string; placedOn: string; store?: string; customer: string; address: string; lines?: Line[]; bill: Bill; method: string }) {
  const rows = (o.lines ?? []).map((l) => `<tr><td>${l.qty} x ${l.name}${l.pack ? ` (${l.pack})` : ''}</td><td style="text-align:right">${rs(lineTotal(l))}</td></tr>`).join('');
  const b = o.bill;
  const extra: [string, number][] = [
    ['Container charge', b.container], [`Delivery fee (${b.km} km)`, b.deliveryFee], ['GST & other taxes', b.gst], ['Rain surge', b.rainSurge], ['Tip', b.tip], ['Discount', -b.discount],
  ].filter(([, v]) => v) as [string, number][];
  const html = `<!doctype html><meta charset="utf-8"><title>Invoice ${o.id}</title>
<body style="font-family:system-ui,sans-serif;max-width:560px;margin:32px auto;color:#111">
<h2 style="margin:0">AD_UI · Tax invoice</h2><p style="color:#666">Order ${o.id} · Txn ${o.txn}<br>${o.placedOn}</p>
${o.store ? `<p><b>From</b><br>${o.store}</p>` : ''}<p><b>Billed to</b><br>${o.customer}<br>${o.address}</p>
<table style="width:100%;border-collapse:collapse" cellpadding="6">${rows}
${extra.map(([k, v]) => `<tr><td style="color:#555">${k}</td><td style="text-align:right">${v < 0 ? '- ' + rs(-v) : rs(v)}</td></tr>`).join('')}
<tr style="border-top:2px solid #111"><td><b>Total paid (${o.method})</b></td><td style="text-align:right"><b>${rs(payable(b))}</b></td></tr></table></body>`;
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${o.id.replace('#', '')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    Share.share({ title: `Invoice ${o.id}`, message: `Invoice ${o.id}\nTotal ${rs(payable(b))}` });
  }
}
