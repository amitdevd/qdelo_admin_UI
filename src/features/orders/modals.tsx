import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Button, ErrorText, Input, Note, RadioGroup, Row, Select } from '@/components/ui';
import { STEP_LABEL, lineTotal, payable, type Bill, type Line, type OrderTab, type Step } from '@/data/orders';
import { colors, radius } from '@/theme';
import { TrackMap } from './TrackMap';

const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const onlyNum = (t: string) => t.replace(/[^\d]/g, '');

/** Pages 244, 251, 258 — items list. */
export function ItemsModal({ lines, title = 'Items list', onClose }: { lines: Line[] | null; title?: string; onClose: () => void }) {
  return (
    <AppModal visible={!!lines} onClose={onClose} title={title} width={460}>
      <View style={{ gap: 12 }}>
        {lines?.map((l, i) => (
          <View key={i} style={{ gap: 4, paddingBottom: 10, borderBottomWidth: i < lines.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>
                {l.qty} x {l.name}
                {l.rx ? '  ℞' : ''}
              </Text>
              <Text style={{ fontWeight: '700', color: colors.text }}>{rs(lineTotal(l))}</Text>
            </Row>
            {!!l.pack && <Text style={{ color: colors.textMuted, fontSize: 12 }}>{l.pack} · {rs(l.price)} each</Text>}
            {l.extras?.map((e) => (
              <Row key={e.name} style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Customized · {e.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{rs(e.price)}</Text>
              </Row>
            ))}
          </View>
        ))}
      </View>
    </AppModal>
  );
}

/** Pages 245, 252, 259, 264 — amount details. */
export function AmountModal({ bill, service, onClose }: { bill: Bill | null; service: OrderTab; onClose: () => void }) {
  const rows: [string, number, boolean?][] = bill
    ? ([
        [service === 'parcel' ? 'Delivery Charge' : 'Item Total', bill.itemTotal],
        ...(bill.container ? ([['Container Charge', bill.container]] as [string, number][]) : []),
        ...(bill.deliveryFee ? ([[`Delivery Fee | ${bill.km}km`, bill.deliveryFee]] as [string, number][]) : []),
        ...(service === 'parcel' ? ([[`Distance`, -1]] as [string, number][]) : []),
        ['GST & Other Taxes', bill.gst],
        ...(bill.rainSurge ? ([['Rain Surge', bill.rainSurge]] as [string, number][]) : []),
        ...(bill.tip ? ([['Tip for Delivery Boy', bill.tip]] as [string, number][]) : []),
        ...(bill.discount ? ([['Total Discount', -bill.discount, true]] as [string, number, boolean][]) : []),
      ] as [string, number, boolean?][])
    : [];
  return (
    <AppModal visible={!!bill} onClose={onClose} title="Amount details" width={420}>
      {bill && (
        <View style={{ gap: 10 }}>
          {rows.map(([k, v, minus]) => (
            <Row key={k} style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textMuted }}>{k}</Text>
              <Text style={{ color: minus ? colors.success : colors.text, fontWeight: '600' }}>{k === 'Distance' ? `${bill.km} km` : minus ? `- ${rs(-v)}` : rs(v)}</Text>
            </Row>
          ))}
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Payable Amount</Text>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>{rs(payable(bill))}</Text>
          </Row>
        </View>
      )}
    </AppModal>
  );
}

/** Page 243 / 250 / 256 / 263 — live track with editable approx. delivery time. */
export function TrackModal({
  visible, progress, from, to, driver, eta, onSaveEta, onClose,
}: { visible: boolean; progress: number; from: string; to: string; driver?: string; eta: number; onSaveEta: (m: number) => void; onClose: () => void }) {
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(String(eta));
  useEffect(() => { setVal(String(eta)); setEdit(false); }, [eta, visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Track" width={620}>
      <View style={{ gap: 14 }}>
        <TrackMap progress={progress} from={from} to={to} />
        <Row wrap gap={8}>
          <Ionicons name="bicycle-outline" size={16} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted }}>{driver ? `${driver} is on this order` : 'No driver assigned yet'}</Text>
        </Row>
        <Row gap={12} style={{ alignItems: 'center' }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Approx Delivery Time</Text>
          {edit ? (
            <>
              <Input value={val} onChangeText={(t) => setVal(onlyNum(t))} keyboardType="number-pad" containerStyle={{ width: 120 }} right={<Text style={{ color: colors.textMuted }}>Mins</Text>} />
              <Button title="Save" size="sm" disabled={!Number(val)} onPress={() => { onSaveEta(Number(val)); setEdit(false); }} />
            </>
          ) : (
            <>
              <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{eta} Mins</Text>
              </View>
              <Pressable onPress={() => setEdit(true)} accessibilityLabel="Edit delivery time" hitSlop={8}>
                <Ionicons name="create-outline" size={18} color={colors.brand} />
              </Pressable>
            </>
          )}
        </Row>
      </View>
    </AppModal>
  );
}

/** Page 242 — tracking timeline + change status. */
export function StatusModal({
  visible, flow, timeline, current, onUpdate, onClose,
}: { visible: boolean; flow: readonly string[]; timeline: Step[]; current: string; onUpdate: (s: string) => void; onClose: () => void }) {
  const idx = flow.indexOf(current);
  const next = flow.slice(idx + 1);
  const [pick, setPick] = useState(next[0] ?? '');
  useEffect(() => setPick(flow[flow.indexOf(current) + 1] ?? ''), [current, visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Track Order" width={640}>
      <Row wrap gap={24} style={{ alignItems: 'flex-start' }}>
        <View style={{ flexGrow: 1, minWidth: 240 }}>
          {flow.map((st, i) => {
            const done = timeline.find((t) => t.status === st);
            const last = i === flow.length - 1;
            return (
              <View key={st} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ alignItems: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: done ? colors.brand : '#fff', borderWidth: 2, borderColor: done ? colors.brand : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                    {done && <Ionicons name="checkmark" size={10} color="#fff" />}
                  </View>
                  {!last && <View style={{ width: 2, flex: 1, minHeight: 26, backgroundColor: flow.indexOf(st) < idx ? colors.brand : colors.border }} />}
                </View>
                <View style={{ paddingBottom: last ? 0 : 12 }}>
                  <Text style={{ fontWeight: '700', color: done ? colors.text : colors.textSubtle }}>{STEP_LABEL[st] ?? st}</Text>
                  {done && <Text style={{ fontSize: 11, color: colors.textMuted }}>{done.at}</Text>}
                </View>
              </View>
            );
          })}
        </View>
        <View style={{ flexGrow: 1, minWidth: 220, gap: 14 }}>
          {next.length ? (
            <>
              <Select label="Change Status" options={next} value={pick} onChange={setPick} />
              <Note>Statuses move forward only. The customer and the store are notified on every change.</Note>
              <Button title="Update Status" onPress={() => onUpdate(pick)} disabled={!pick} />
            </>
          ) : (
            <Note>This order is complete. No further status changes.</Note>
          )}
        </View>
      </Row>
    </AppModal>
  );
}

/** Page 238 / 270 — accept with preparation time. */
export function AcceptModal({ visible, service, onAccept, onClose }: { visible: boolean; service: OrderTab; onAccept: (mins: number) => void; onClose: () => void }) {
  const [val, setVal] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setVal(''); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Accept Order" width={420}>
      <View style={{ gap: 12 }}>
        <Input label={service === 'restaurant' ? 'Food Preparation Time' : 'Order Packing Time'} placeholder="Eg 20" value={val} onChangeText={(t) => setVal(onlyNum(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>Mins</Text>} />
        <ErrorText>{err}</ErrorText>
        <Button title="Confirm & Accept" style={{ alignSelf: 'center', minWidth: 180 }} onPress={() => {
          const n = Number(val);
          if (!n || n > 180) return setErr('Enter a time between 1 and 180 minutes');
          onAccept(n);
        }} />
      </View>
    </AppModal>
  );
}

/** Page 240 / 271 — reason for rejection. Also used to stop schedule orders (page 268). */
export function PickReasonModal({
  visible, title, reasons, submit = 'Submit', onSubmit, onClose,
}: { visible: boolean; title: string; reasons: string[]; submit?: string; onSubmit: (r: string) => void; onClose: () => void }) {
  const opts = [...reasons, 'Others'];
  const [val, setVal] = useState(reasons[0]);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setVal(reasons[0]); setText(''); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title={title} width={460}>
      <View style={{ gap: 12 }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>Choose reason</Text>
        <RadioGroup options={opts} value={val} onChange={setVal} />
        {val === 'Others' && <Input multiline placeholder="Write the reason" value={text} onChangeText={setText} />}
        <ErrorText>{err}</ErrorText>
        <Button title={submit} variant="danger" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (val === 'Others' && !text.trim()) return setErr('Write the reason');
          onSubmit(val === 'Others' ? text.trim() : val);
        }} />
      </View>
    </AppModal>
  );
}

/** Page 241 — change driver. */
export function DriverModal({ visible, drivers, current, onSave, onClose }: { visible: boolean; drivers: { id: string; name: string; note?: string }[]; current?: string; onSave: (id: string) => void; onClose: () => void }) {
  const [pick, setPick] = useState(current ?? '');
  useEffect(() => setPick(current ?? ''), [current, visible]);
  const label = (d: { name: string; note?: string }) => (d.note ? `${d.name} · ${d.note}` : d.name);
  const cur = drivers.find((d) => d.id === pick);
  return (
    <AppModal visible={visible} onClose={onClose} title={current ? 'Change Driver' : 'Assign Driver'} width={440}>
      <View style={{ gap: 14 }}>
        <Select label="Select driver" options={drivers.map(label)} value={cur ? label(cur) : ''} onChange={(v) => setPick(drivers.find((d) => label(d) === v)?.id ?? '')} />
        <Button title="Save Changes" disabled={!pick || pick === current} style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => onSave(pick)} />
      </View>
    </AppModal>
  );
}

/** Page 247 — initiate refund. */
export function RefundModal({ visible, max, method, onSubmit, onClose }: { visible: boolean; max: number; method: string; onSubmit: (r: { amount: number; to: 'Source account' | 'Wallet'; reason: string }) => void; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const [to, setTo] = useState<'Source account' | 'Wallet'>('Source account');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setAmount(String(max)); setTo(method === 'Cash' ? 'Wallet' : 'Source account'); setReason(''); setErr(null); }, [visible]);
  return (
    <AppModal visible={visible} onClose={onClose} title="Initiate Refund" width={460}>
      <View style={{ gap: 12 }}>
        <Input label="Amount to be refunded" value={amount} onChangeText={(t) => setAmount(onlyNum(t))} keyboardType="number-pad" right={<Text style={{ color: colors.textMuted }}>max ₹{max}</Text>} />
        <Text style={{ fontWeight: '700', color: colors.text }}>Select return to</Text>
        <RadioGroup options={method === 'Cash' ? ['Wallet'] : ['Source account', 'Wallet']} value={to} onChange={(v) => setTo(v as any)} />
        {method === 'Cash' && <Note>Cash orders can only be refunded to the customer's wallet.</Note>}
        <Input label="Reason for refund" multiline value={reason} onChangeText={setReason} />
        <ErrorText>{err}</ErrorText>
        <Button title="Confirm & submit" style={{ alignSelf: 'center', minWidth: 180 }} onPress={() => {
          const n = Number(amount);
          if (!n) return setErr('Enter the refund amount');
          if (n > max) return setErr(`Refund cannot be more than ₹${max}`);
          if (!reason.trim()) return setErr('Write the reason for refund');
          onSubmit({ amount: n, to, reason: reason.trim() });
        }} />
      </View>
    </AppModal>
  );
}

/** Page 257 — uploaded prescriptions. */
export function PrescriptionModal({ files, medicines, onClose }: { files: string[] | null; medicines: string[]; onClose: () => void }) {
  return (
    <AppModal visible={!!files} onClose={onClose} title="Prescription" width={520}>
      <View style={{ gap: 14 }}>
        <Row wrap gap={12}>
          {files?.map((f) => (
            <View key={f} style={{ width: 150, height: 190, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FAFAF7', padding: 12, gap: 6 }}>
              <Row gap={6}><Ionicons name="medical" size={16} color={colors.brand} /><Text style={{ fontWeight: '800', color: colors.text, fontSize: 12 }}>Rx</Text></Row>
              {medicines.map((m) => <View key={m} style={{ height: 6, borderRadius: 3, backgroundColor: '#E5E7EB', width: `${60 + (m.length % 4) * 10}%` }} />)}
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 10, color: colors.textMuted }} numberOfLines={1}>{f}</Text>
            </View>
          ))}
        </Row>
        <Text style={{ fontWeight: '700', color: colors.text }}>Medicines that need this prescription</Text>
        {medicines.map((m) => <Text key={m} style={{ color: colors.text }}>• {m}</Text>)}
      </View>
    </AppModal>
  );
}
