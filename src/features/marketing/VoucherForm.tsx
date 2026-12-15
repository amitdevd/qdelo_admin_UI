import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, DateInput, ErrorText, Grid, Input, RadioGroup, Row, UploadBox } from '@/components/ui';
import type { SpinCoupon, Voucher } from '@/data/marketing';
import { colors } from '@/theme';
import { rangeError } from './bits';

const num = (t: string) => t.replace(/[^\d]/g, '');
export type VoucherDraft = Omit<Voucher, 'id' | 'addedOn' | 'redeemed' | 'active'>;
export type SpinDraft = Omit<SpinCoupon, 'id' | 'addedOn' | 'redeemed' | 'active'>;

/** Pages 334–335 (order vouchers) and 321–322 (spin & win coupons). */
export function VoucherForm({
  visible, mode, initial, codes, onSave, onClose,
}: {
  visible: boolean;
  mode: 'voucher' | 'spin';
  initial?: Partial<Voucher & SpinCoupon>;
  codes: string[];
  onSave: (v: VoucherDraft | SpinDraft) => void;
  onClose: () => void;
}) {
  const [type, setType] = useState<'External' | 'Qdelo'>('Qdelo');
  const [link, setLink] = useState('');
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [maxDisc, setMaxDisc] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [orderMin, setOrderMin] = useState('');
  const [terms, setTerms] = useState('');
  const [days, setDays] = useState('');
  const [total, setTotal] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const i = initial ?? {};
    setType(i.type ?? 'Qdelo'); setLink(i.link ?? ''); setCode(i.code ?? ''); setDiscount(i.discount ? String(i.discount) : ''); setMaxDisc(i.maxDiscount ? String(i.maxDiscount) : '');
    setMinAmount(i.minAmount ? String(i.minAmount) : ''); setFrom(i.from ?? ''); setTo(i.to ?? ''); setOrderMin(i.orderMin ? String(i.orderMin) : ''); setTerms(i.terms ?? '');
    setDays(i.activeDays ? String(i.activeDays) : ''); setTotal(i.total ? String(i.total) : ''); setErr(null);
  }, [visible]);

  const submit = () => {
    if (type === 'External' && !/^(https?:\/\/)?(www\.)?[a-z0-9-]+\.[a-z.]{2,}(\/.*)?$/i.test(link.trim())) return setErr('Enter a valid external link, eg www.ajio.com');
    if (!/^[A-Z0-9]{4,15}$/.test(code)) return setErr('Coupon code must be 4–15 letters or numbers');
    if (codes.includes(code) && code !== initial?.code) return setErr('This code already exists');
    const dsc = Number(discount);
    if (!dsc || dsc > 90) return setErr('Discount must be between 1 and 90%');
    if (!Number(maxDisc)) return setErr('Enter the maximum discount');
    if (!Number(minAmount)) return setErr('Enter the minimum amount');
    const base = { type, link: type === 'External' ? link.trim() : undefined, code, discount: dsc, maxDiscount: Number(maxDisc), minAmount: Number(minAmount) };
    if (mode === 'voucher') {
      const r = rangeError(from, to, { future: !initial?.code });
      if (r) return setErr(r);
      if (!Number(orderMin)) return setErr('Enter the order minimum amount that earns this voucher');
      setErr(null);
      onSave({ ...base, from, to, orderMin: Number(orderMin), terms: terms.trim() || 'One voucher per order. Not exchangeable for cash.' });
    } else {
      if (!Number(days) || Number(days) > 90) return setErr('Active days must be between 1 and 90');
      if (!Number(total)) return setErr('Enter the total number of coupons');
      setErr(null);
      onSave({ ...base, activeDays: Number(days), total: Number(total) });
    }
  };

  return (
    <AppModal visible={visible} onClose={onClose} title={initial?.code ? 'Edit' : 'Add new'} width={560}>
      <View style={{ gap: 12 }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>{mode === 'voucher' ? 'Voucher type' : 'Coupon type'}</Text>
        <RadioGroup options={['External', 'Qdelo']} value={type} onChange={(v) => setType(v as any)} />
        {type === 'External' && <Input label="External link (only for external coupons)" value={link} onChangeText={setLink} placeholder="www.ajio.com" autoCapitalize="none" />}
        <Row gap={14}><UploadBox label="Upload logo" uploaded={!!initial?.code} /></Row>
        <Grid min={200}>
          <Input label="Coupon Code" value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          <Input label="Discount %" value={discount} onChangeText={(t) => setDiscount(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>%</Text>} />
          <Input label="Maximum discount" value={maxDisc} onChangeText={(t) => setMaxDisc(num(t))} keyboardType="number-pad" placeholder="Eg 99" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
          <Input label="Minimum amount" value={minAmount} onChangeText={(t) => setMinAmount(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />
          {mode === 'spin' && <Input label="Active days" value={days} onChangeText={(t) => setDays(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>days</Text>} />}
          {mode === 'spin' && <Input label="Total coupons" value={total} onChangeText={(t) => setTotal(num(t))} keyboardType="number-pad" />}
          {mode === 'voucher' && <Input label="Order minimum amount" value={orderMin} onChangeText={(t) => setOrderMin(num(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>₹</Text>} />}
        </Grid>
        {mode === 'voucher' && (
          <>
            <Row gap={10}><DateInput label="Validity from" value={from} onChange={setFrom} /><DateInput label="To" value={to} onChange={setTo} /></Row>
            <Input label="Terms & Conditions" multiline value={terms} onChangeText={setTerms} />
          </>
        )}
        <ErrorText>{err}</ErrorText>
        <Button title={initial?.code ? 'Save Changes' : mode === 'voucher' ? 'Add Voucher' : 'Add Coupon'} style={{ alignSelf: 'center', minWidth: 180 }} onPress={submit} />
      </View>
    </AppModal>
  );
}
