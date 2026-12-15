import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorText, Grid, Input, Note, Page, PageHeader, Row, SectionTitle, SuccessModal } from '@/components/ui';
import { useFleet } from '@/context/fleet';
import type { FleetSettings } from '@/data/drivers';
import { colors } from '@/theme';

type A = FleetSettings['allocation'];
const FIELDS: { key: keyof A; label: string; hint: string; unit: string; min: number; max: number }[] = [
  { key: 'retries', label: 'Total no. of Retries for drivers', hint: 'How many drivers an order is offered to before it goes to manual assignment.', unit: 'tries', min: 1, max: 100 },
  { key: 'startBefore', label: 'Start allocation before (mins)', hint: 'For scheduled orders: start looking for a driver this many minutes before pickup.', unit: 'mins', min: 0, max: 180 },
  { key: 'expiresSecs', label: 'Request expires in (secs)', hint: 'How long a driver has to accept before the order moves to the next driver.', unit: 'secs', min: 5, max: 300 },
  { key: 'maxTasks', label: 'Max. Task per person', hint: 'After accepting orders: how many orders one driver can carry at once.', unit: 'orders', min: 1, max: 10 },
  { key: 'maxCash', label: 'Max. cash in hand per driver (₹)', hint: 'Drivers above this cash-in-hand do not get new cash-on-delivery orders.', unit: '₹', min: 0, max: 100000 },
  { key: 'maxRadius', label: 'Max. delivery Radius (km)', hint: 'Only drivers within this distance of the store get the request.', unit: 'km', min: 1, max: 50 },
  { key: 'autoPauseCash', label: 'Auto-pause delivery when cash exceeds limit (₹)', hint: 'The driver is paused from all deliveries until they deposit cash.', unit: '₹', min: 0, max: 100000 },
];

/** Page 391 — Allocation management. */
export default function Allocation() {
  const { settings, setSettings } = useFleet();
  const [a, setA] = useState<Record<keyof A, string>>(() => Object.fromEntries(Object.entries(settings.allocation).map(([k, v]) => [k, String(v)])) as Record<keyof A, string>);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dirty = FIELDS.some((f) => Number(a[f.key]) !== settings.allocation[f.key]);

  const save = () => {
    for (const f of FIELDS) {
      const n = Number(a[f.key]);
      if (a[f.key] === '' || n < f.min || n > f.max) return setErr(`${f.label}: enter a value between ${f.min} and ${f.max}`);
    }
    if (Number(a.autoPauseCash) < Number(a.maxCash)) return setErr('Auto-pause limit should be at least the max cash in hand');
    setErr(null);
    setSettings({ allocation: Object.fromEntries(FIELDS.map((f) => [f.key, Number(a[f.key])])) as A });
    setToast('Allocation settings saved');
  };

  return (
    <Page>
      <PageHeader title="Allocation Management" subtitle="How orders are offered to delivery partners" />
      <Card style={{ gap: 16 }}>
        <SectionTitle title="Auto-allocation rules" />
        <Grid min={320}>
          {FIELDS.map((f) => (
            <View key={f.key} style={{ gap: 4 }}>
              <Input label={f.label} keyboardType="number-pad" value={a[f.key]} onChangeText={(t) => setA({ ...a, [f.key]: t.replace(/\D/g, '') })} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>{f.unit}</Text>} />
              <Text style={{ color: colors.textMuted, fontSize: 11, lineHeight: 16 }}>{f.hint}</Text>
            </View>
          ))}
        </Grid>
        <Note>These rules apply to geo-fence areas with "Auto allocation delivery" turned on. Other areas are assigned manually.</Note>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Reset" variant="ghost" disabled={!dirty} onPress={() => { setA(Object.fromEntries(Object.entries(settings.allocation).map(([k, v]) => [k, String(v)])) as Record<keyof A, string>); setErr(null); }} />
          <Button title="Save Changes" disabled={!dirty} onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
