import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorText, Grid, Input, Note, Page, PageHeader, Row, SectionTitle, SuccessModal, Tabs } from '@/components/ui';
import { useCatalog } from '@/context/catalog';
import { useStore } from '@/context/store';
import { KIND_LABEL, type CommissionRule, type CommissionSettings, type StoreKind } from '@/data/catalog';
import { colors } from '@/theme';

const KINDS: StoreKind[] = ['restaurant', 'grocery', 'pharmacy'];
const PLURAL: Record<StoreKind, string> = { restaurant: 'restaurants', grocery: 'grocery stores', pharmacy: 'pharmacies' };
const TYPES = ['Percentage', 'Fixed'] as const;
const num = (t: string) => Number(t.replace(/[^\d.]/g, '')) || 0;

/** Page 215 — Default commission & other charges per vendor type. Vendors on "Default Commission" follow these values. */
export default function Commission() {
  const { commission, setCommission } = useCatalog();
  const { vendors } = useStore();
  const [c, setC] = useState<CommissionSettings>(commission);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const dirty = JSON.stringify(c) !== JSON.stringify(commission);
  const set = (k: StoreKind, p: Partial<CommissionRule>) => setC({ ...c, [k]: { ...c[k], ...p } });
  const onDefault = (k: StoreKind) => vendors.filter((v) => v.kind === k && v.status === 'approved' && v.charges.useDefault).length;

  const field = (k: StoreKind, label: string, key: keyof CommissionRule, unit: string) => (
    <Input label={label} keyboardType="decimal-pad" value={String(c[k][key] ?? 0)} onChangeText={(t) => set(k, { [key]: num(t) } as Partial<CommissionRule>)} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>{unit}</Text>} />
  );

  const save = () => {
    for (const k of KINDS) {
      const r = c[k];
      if (r.type === 'Percentage' && r.value > 100) return setErr(`${KIND_LABEL[k]} commission % cannot be more than 100`);
      if (r.gst > 100 || (r.vat ?? 0) > 100) return setErr(`${KIND_LABEL[k]} tax % cannot be more than 100`);
    }
    setErr(null);
    setCommission(c);
    setToast('Commission settings saved');
  };

  return (
    <Page>
      <PageHeader title="Commission Management" subtitle="Default commission & other charges per order" />
      {KINDS.map((k) => (
        <Card key={k} style={{ gap: 14 }}>
          <SectionTitle title={`Commission for ${KIND_LABEL[k].toLowerCase()} orders`} subtitle={`${onDefault(k)} approved ${PLURAL[k]} use this default`} />
          <Row wrap gap={12} style={{ alignItems: 'flex-end' }}>
            <View style={{ width: 220 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6 }}>Commission</Text>
              <Tabs size="sm" tabs={TYPES} value={c[k].type} onChange={(type) => set(k, { type })} />
            </View>
            <View style={{ width: 200 }}>{field(k, c[k].type === 'Percentage' ? 'Commission %' : 'Commission per order', 'value', c[k].type === 'Percentage' ? '%' : '₹')}</View>
          </Row>
          <Grid min={180}>
            {k === 'restaurant' && field(k, 'Container Charge', 'containerCharge', '₹')}
            {field(k, 'GST %', 'gst', '%')}
            {k === 'restaurant' && field(k, 'VAT tax', 'vat', '%')}
            {k === 'restaurant' && field(k, 'Platform Fee', 'platformFee', '₹')}
          </Grid>
        </Card>
      ))}
      <Note>Vendors set to "Set New Commission" keep their own rate. Change those from the vendor's View commission popup.</Note>
      <ErrorText>{err}</ErrorText>
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button title="Reset" variant="ghost" disabled={!dirty} onPress={() => { setC(commission); setErr(null); }} />
        <Button title="Save Changes" size="lg" disabled={!dirty} onPress={save} />
      </Row>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
