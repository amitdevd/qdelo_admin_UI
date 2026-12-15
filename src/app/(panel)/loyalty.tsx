import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Checkbox, DataTable, ErrorText, Input, Note, Page, PageHeader, Row, SectionTitle, StatCard, SuccessModal } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { LOYALTY_TOTALS, type LoyaltySettings } from '@/data/marketing';
import { colors } from '@/theme';

const num = (t: string) => t.replace(/[^\d]/g, '');

/** Page 297 — how customers earn and redeem loyalty points. */
export default function Loyalty() {
  const { loyalty, setLoyalty } = useMarketing();
  const [f, setF] = useState<Record<keyof LoyaltySettings, string | boolean>>({ ...(Object.fromEntries(Object.entries(loyalty).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)])) as any) });
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const n = (k: keyof LoyaltySettings) => Number(f[k]) || 0;
  const draft: LoyaltySettings = { spendPerPoint: n('spendPerPoint'), minOrderEarn: n('minOrderEarn'), pointValue: n('pointValue'), minPointsRedeem: n('minPointsRedeem'), maxPointsPerOrder: n('maxPointsPerOrder'), restrictDiscounted: !!f.restrictDiscounted };
  const dirty = JSON.stringify(draft) !== JSON.stringify(loyalty);
  const field = (k: keyof LoyaltySettings, label: string, unit: string, hint?: string) => (
    <Row gap={12} style={{ alignItems: 'center' }}>
      <Text style={{ color: colors.text, fontWeight: '600', width: 230 }}>{label}</Text>
      <Input value={String(f[k])} onChangeText={(t) => setF({ ...f, [k]: num(t) })} keyboardType="number-pad" containerStyle={{ width: 150 }} right={<Text style={{ color: colors.textMuted, fontSize: 12 }}>{unit}</Text>} accessibilityLabel={label} />
      {!!hint && <Text style={{ color: colors.textMuted, fontSize: 12, flexShrink: 1 }}>{hint}</Text>}
    </Row>
  );
  // Worked example for a ₹1,000 order.
  const earned = draft.spendPerPoint ? Math.floor(1000 / draft.spendPerPoint) : 0;
  const total = LOYALTY_TOTALS.reduce((t, [, v]) => t + v, 0);

  const save = () => {
    if (!draft.spendPerPoint) return setErr('Enter how much a customer spends to earn 1 point');
    if (!draft.minOrderEarn) return setErr('Enter the minimum order value to earn points');
    if (!draft.pointValue) return setErr('Enter the value of 1 point');
    if (!draft.minPointsRedeem) return setErr('Enter the minimum points needed to redeem');
    if (!draft.maxPointsPerOrder) return setErr('Enter the maximum points per order');
    if (draft.maxPointsPerOrder < draft.minPointsRedeem) return setErr('Max points per order must be at least the minimum points to redeem');
    setErr(null);
    setLoyalty(draft);
    setToast('Loyalty rules saved');
  };

  return (
    <Page>
      <PageHeader title="Loyalty Management" subtitle="Customers earn points on orders and redeem them as a discount" />
      <Row wrap gap={14}>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Total points earned" value={total.toLocaleString('en-IN')} icon="star-outline" /></View>
        <View style={{ flexGrow: 1, flexBasis: 220, maxWidth: 320 }}><StatCard label="Worth (at current rate)" value={`₹${(total * loyalty.pointValue).toLocaleString('en-IN')}`} icon="cash-outline" /></View>
      </Row>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Earning" />
        {field('spendPerPoint', 'Amount spent for 1 loyalty point', '₹', `A ₹1,000 order earns ${earned} points`)}
        {field('minOrderEarn', 'Minimum order value to earn points', '₹')}
        <DataTable
          serial
          pageSize={4}
          data={LOYALTY_TOTALS.map(([k, v]) => ({ id: k, k, v }))}
          columns={[{ key: 'k', title: 'Points Earned for', width: 220 }, { key: 'v', title: 'Total Points Earned by customer', width: 240, value: (r) => r.v.toLocaleString('en-IN') }]}
        />
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Redeem" />
        {field('pointValue', '1 Loyalty point =', '₹ off', `${draft.minPointsRedeem || 0} points = ₹${(draft.minPointsRedeem || 0) * draft.pointValue} discount`)}
        {field('minPointsRedeem', 'Minimum points required to redeem', 'points')}
        {field('maxPointsPerOrder', 'Max points can be redeemed per order', 'points', `Up to ₹${draft.maxPointsPerOrder * draft.pointValue} off per order`)}
        <Checkbox checked={!!f.restrictDiscounted} label="Restrict redemption on discounted items" onChange={(c) => setF({ ...f, restrictDiscounted: c })} />
        <Note>Points can't be used on items that are already discounted (offers, flash sales, coupons) while this is on.</Note>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button title="Reset" variant="ghost" disabled={!dirty} onPress={() => { setF(Object.fromEntries(Object.entries(loyalty).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)])) as any); setErr(null); }} />
          <Button title="Save Changes" size="lg" disabled={!dirty} onPress={save} />
        </Row>
      </Card>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
