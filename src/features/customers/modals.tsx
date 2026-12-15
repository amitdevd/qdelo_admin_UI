import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, DataTable, DateInput, ErrorText, Input, KeyValue, Row, Select, StatusPill, Tabs, type Column } from '@/components/ui';
import { SERVICES, type Address, type Block, type Coupon, type Customer, type Notice, type Order, type Plan } from '@/data/customers';
import { dateNum, todayStr } from '@/context/store';
import { colors } from '@/theme';

/* -------------------------------- View modals -------------------------------- */

const addrCols: Column<Address>[] = [
  { key: 'type', title: 'Address type', width: 110 },
  { key: 'for', title: 'Address for', width: 100 },
  { key: 'name', title: 'Name', width: 130 },
  { key: 'mobile', title: 'Mobile no.', width: 140 },
  { key: 'address', title: 'Address', width: 220 },
  { key: 'city', title: 'City', width: 100 },
  { key: 'landmark', title: 'Landmark', width: 160 },
];

/** Page 30 */
export function AddressesModal({ c, onClose }: { c: Customer | null; onClose: () => void }) {
  return (
    <AppModal visible={!!c} onClose={onClose} title={`Saved address · ${c?.name ?? ''}`} width={980}>
      {c && <DataTable columns={addrCols} data={c.addresses} pageSize={5} emptyText="No saved addresses" />}
    </AppModal>
  );
}

const planCols: Column<Plan>[] = [
  { key: 'name', title: 'Plan Name', width: 130 },
  { key: 'duration', title: 'Plan duration', width: 120 },
  { key: 'purchasedOn', title: 'Purchased on', width: 120 },
  { key: 'expiresOn', title: 'Expired on', width: 110 },
  { key: 'amount', title: 'Total amount', width: 110, render: (p) => `₹${p.amount}` },
  { key: 'method', title: 'Payment method', width: 130 },
  { key: 'status', title: 'Status', width: 100, render: (p) => <StatusPill status={p.status} /> },
];

/** Page 31 */
export function PlansModal({ c, onClose }: { c: Customer | null; onClose: () => void }) {
  return (
    <AppModal visible={!!c} onClose={onClose} title={`Membership Plans · ${c?.name ?? ''}`} width={940}>
      {c && <DataTable columns={planCols} data={c.plans} pageSize={5} emptyText="No plans purchased" />}
    </AppModal>
  );
}

/** Page 32 */
export function CategoriesModal({ c, onClose }: { c: Customer | null; onClose: () => void }) {
  return (
    <AppModal visible={!!c} onClose={onClose} title={`Top order category · ${c?.name ?? ''}`} width={420}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {c?.topCategories.map((t, i) => <Badge key={t} label={`${i + 1}. ${t}`} tone={i === 0 ? 'brand' : 'neutral'} />)}
      </View>
    </AppModal>
  );
}

const orderCols = (cancelled: boolean): Column<Order>[] => [
  { key: 'category', title: 'Order category', width: 140 },
  { key: 'type', title: 'Order type', width: 120 },
  { key: 'id', title: 'Order Id', width: 100 },
  { key: 'placedOn', title: 'Placed on', width: 170 },
  { key: 'items', title: 'Total items', width: 90, align: 'center' },
  { key: 'amount', title: 'Total amount', width: 110, render: (o) => `₹${o.amount}` },
  ...(cancelled ? [] : [{ key: 'placedBy', title: 'Placed by', width: 100 } as Column<Order>]),
  { key: 'address', title: 'Address', width: 200 },
  { key: 'city', title: 'City', width: 90 },
  { key: 'method', title: 'Payment method', width: 120 },
  { key: 'status', title: 'Status', width: 110, render: (o) => <StatusPill status={o.status} /> },
  { key: 'reason', title: 'Reason', width: 180, render: (o) => <Text style={{ color: colors.text, fontSize: 13 }}>{o.reason ?? '—'}</Text> },
];

/** Pages 33 (past orders) and 34 (cancelled orders). Last 5 orders are shown. */
export function OrdersModal({ c, kind, onClose }: { c: Customer | null; kind: 'past' | 'cancelled'; onClose: () => void }) {
  const list = c ? (kind === 'past' ? c.pastOrders : c.cancelledOrders).slice(0, 5) : [];
  return (
    <AppModal visible={!!c} onClose={onClose} title={`${kind === 'past' ? 'Past orders' : 'Cancelled orders'} · ${c?.name ?? ''}`} width={1100}>
      <Text style={{ color: colors.textMuted, fontSize: 12, marginBottom: 10 }}>Last 5 orders are shown here.</Text>
      <DataTable columns={orderCols(kind === 'cancelled')} data={list} pageSize={5} emptyText="No orders" />
    </AppModal>
  );
}

/* ------------------------------- Action modals ------------------------------- */

/** Pages 21 and 35 — title + description notification composer. */
export function NotifyModal({ visible, to, onClose, onSend }: { visible: boolean; to?: string; onClose: () => void; onSend: (n: Notice) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const close = () => {
    setTitle('');
    setDescription('');
    setErr(null);
    onClose();
  };
  return (
    <AppModal visible={visible} onClose={close} title={to ? `Send notification · ${to}` : 'Send notification'}>
      <View style={{ gap: 12 }}>
        <Input label="Title" placeholder="e.g. Your cart is waiting" value={title} onChangeText={setTitle} />
        <Input label="Description" placeholder="Write the message" multiline value={description} onChangeText={setDescription} />
        <ErrorText>{err}</ErrorText>
        <Button
          title="Send notification"
          icon="paper-plane-outline"
          style={{ alignSelf: 'center', minWidth: 200 }}
          onPress={() => {
            if (!title.trim() || !description.trim()) return setErr('Enter a title and a description');
            onSend({ title: title.trim(), description: description.trim(), sentOn: todayStr() });
            close();
          }}
        />
      </View>
    </AppModal>
  );
}

const noticeCols: Column<Notice>[] = [
  { key: 'title', title: 'Title', width: 180 },
  { key: 'description', title: 'Description', width: 300 },
  { key: 'sentOn', title: 'Sent on', width: 110 },
];

/** Page 22 */
export function NoticesModal({ title, list, onClose }: { title: string | null; list: Notice[]; onClose: () => void }) {
  return (
    <AppModal visible={!!title} onClose={onClose} title={title ?? ''} width={720}>
      <DataTable columns={noticeCols} data={list} pageSize={5} emptyText="No notifications sent yet" />
    </AppModal>
  );
}

/** Page 36 — add / view / edit admin notes. */
export function NotesModal({ c, onClose, onSave }: { c: Customer | null; onClose: () => void; onSave: (notes: string) => void }) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  React.useEffect(() => {
    setText(c?.notes ?? '');
    setEditing(!c?.notes);
  }, [c]);
  return (
    <AppModal visible={!!c} onClose={onClose} title={`${c?.notes ? 'Notes' : 'Add notes'} · ${c?.name ?? ''}`}>
      {editing ? (
        <View style={{ gap: 12 }}>
          <Input multiline placeholder="Internal note about this customer (only admins can see it)" value={text} onChangeText={setText} />
          <Button title="Save Changes" style={{ alignSelf: 'center', minWidth: 180 }} onPress={() => onSave(text.trim())} />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <Text style={{ color: colors.text, lineHeight: 21 }}>{c?.notes}</Text>
          <Row style={{ justifyContent: 'flex-end' }}>
            <Button title="Delete note" variant="ghost" onPress={() => onSave('')} />
            <Button title="Edit" icon="create-outline" variant="outline" onPress={() => setEditing(true)} />
          </Row>
        </View>
      )}
    </AppModal>
  );
}

const BLOCK_TYPES = ['Temporary Block', 'Permanent Block'] as const;

/** Pages 27 (temporary) and 29 (permanent). */
export function BlockModal({ c, onClose, onBlock }: { c: Customer | null; onClose: () => void; onBlock: (b: Block) => void }) {
  const [type, setType] = useState<(typeof BLOCK_TYPES)[number]>('Temporary Block');
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const temp = type === 'Temporary Block';

  const submit = () => {
    if (!reason.trim()) return setErr('Enter the reason for blocking');
    if (temp) {
      if (isNaN(dateNum(from)) || isNaN(dateNum(to))) return setErr('Enter both From and To dates (dd/mm/yyyy)');
      if (dateNum(to) < dateNum(from)) return setErr('To date must be after From date');
    }
    setErr(null);
    onBlock(temp ? { type: 'Temporary', reason: reason.trim(), from, to } : { type: 'Permanent', reason: reason.trim() });
    setReason('');
    setTo('');
  };

  return (
    <AppModal visible={!!c} onClose={onClose} title={`Reason for blocking · ${c?.name ?? ''}`}>
      <View style={{ gap: 14 }}>
        <Tabs size="sm" tabs={BLOCK_TYPES} value={type} onChange={setType} />
        {temp && (
          <Row gap={10}>
            <DateInput label="From" value={from} onChange={setFrom} />
            <DateInput label="To" value={to} onChange={setTo} />
          </Row>
        )}
        <Input label="Reason for block" multiline placeholder="e.g. Repeated fake refund requests" value={reason} onChangeText={setReason} />
        <ErrorText>{err}</ErrorText>
        <Button title="Submit" variant="danger" style={{ alignSelf: 'center', minWidth: 180 }} onPress={submit} />
      </View>
    </AppModal>
  );
}

/** Page 28 */
export function BlockReasonModal({ c, onClose }: { c: Customer | null; onClose: () => void }) {
  const b = c?.block;
  return (
    <AppModal visible={!!c} onClose={onClose} title="Reason">
      {b ? (
        <View style={{ gap: 12 }}>
          <Badge label={`${b.type} Block`} tone="danger" icon="ban" />
          {b.type === 'Temporary' && <KeyValue rows={[['From', b.from ?? '—'], ['To', b.to ?? '—']]} />}
          <Text style={{ color: colors.text, lineHeight: 21 }}>{b.reason}</Text>
        </View>
      ) : (
        <Text style={{ color: colors.textMuted }}>This customer is not blocked.</Text>
      )}
    </AppModal>
  );
}

/** Page 17 */
export function SendCouponModal({ c, onClose, onSend }: { c: Customer | null; onClose: () => void; onSend: (k: Coupon) => void }) {
  const blank = { code: '', expiresOn: '', discount: '', minOrder: '', maxDiscount: '', service: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<string | null>(null);
  const set = (patch: Partial<typeof blank>) => setF((x) => ({ ...x, ...patch }));
  const num = (v: string) => v.replace(/[^\d]/g, '');

  const submit = () => {
    const d = Number(f.discount);
    if (!/^[A-Z0-9]{4,12}$/.test(f.code)) return setErr('Coupon code: 4–12 letters or numbers');
    if (isNaN(dateNum(f.expiresOn)) || dateNum(f.expiresOn) < dateNum(todayStr())) return setErr('Expiry must be today or a future date');
    if (!(d > 0 && d <= 100)) return setErr('Discount must be between 1 and 100%');
    if (!f.minOrder || !f.maxDiscount) return setErr('Enter minimum order amount and maximum discount');
    if (!f.service) return setErr('Select a service');
    setErr(null);
    onSend({ code: f.code, expiresOn: f.expiresOn, discount: d, minOrder: Number(f.minOrder), maxDiscount: Number(f.maxDiscount), service: f.service, sentOn: todayStr(), status: 'Active' });
    setF(blank);
  };

  return (
    <AppModal visible={!!c} onClose={onClose} title={`Send new coupon · ${c?.name ?? ''}`}>
      <View style={{ gap: 12 }}>
        <Input label="Coupon Code" placeholder="e.g. SAVE20" autoCapitalize="characters" value={f.code} onChangeText={(t) => set({ code: t.toUpperCase().replace(/\s/g, '') })} />
        <DateInput label="Expired On" value={f.expiresOn} onChange={(expiresOn) => set({ expiresOn })} />
        <Row gap={10}>
          <Input label="Discount %" keyboardType="number-pad" placeholder="e.g. 15" value={f.discount} onChangeText={(t) => set({ discount: num(t) })} containerStyle={{ flex: 1 }} />
          <Input label="Minimum order amount" keyboardType="number-pad" placeholder="₹" value={f.minOrder} onChangeText={(t) => set({ minOrder: num(t) })} containerStyle={{ flex: 1 }} />
        </Row>
        <Input label="Maximum discount" keyboardType="number-pad" placeholder="₹" value={f.maxDiscount} onChangeText={(t) => set({ maxDiscount: num(t) })} />
        <Select label="Select Service" options={SERVICES} value={f.service || undefined} onChange={(service) => set({ service })} />
        <ErrorText>{err}</ErrorText>
        <Button title="Send" icon="paper-plane-outline" style={{ alignSelf: 'center', minWidth: 180 }} onPress={submit} />
      </View>
    </AppModal>
  );
}

const couponCols: Column<Coupon>[] = [
  { key: 'code', title: 'Coupon Code', width: 110 },
  { key: 'expiresOn', title: 'Expired on', width: 100 },
  { key: 'discount', title: 'Discount %', width: 90, render: (k) => `${k.discount}%` },
  { key: 'minOrder', title: 'Min order amount', width: 120, render: (k) => `₹${k.minOrder}` },
  { key: 'maxDiscount', title: 'Max discount', width: 100, render: (k) => `₹${k.maxDiscount}` },
  { key: 'service', title: 'Service', width: 100 },
  { key: 'sentOn', title: 'Sent on', width: 100 },
  { key: 'status', title: 'Status', width: 100, render: (k) => <Badge label={k.status} tone={k.status === 'Active' ? 'success' : k.status === 'Redeemed' ? 'info' : 'danger'} /> },
];

/** Page 18 */
export function SentCouponsModal({ c, onClose }: { c: Customer | null; onClose: () => void }) {
  return (
    <AppModal visible={!!c} onClose={onClose} title={`Sent Coupons · ${c?.name ?? ''}`} width={940}>
      {c && <DataTable columns={couponCols} data={c.coupons} pageSize={6} emptyText="No coupons sent" />}
    </AppModal>
  );
}

/** Pages 24 (add) and 25 (debit). */
export function AmountModal({ mode, balance, onClose, onSave }: { mode: 'add' | 'debit' | null; balance: number; onClose: () => void; onSave: (amount: number, reason: string) => void }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const add = mode === 'add';
  const close = () => {
    setAmount('');
    setReason('');
    setErr(null);
    onClose();
  };
  return (
    <AppModal visible={!!mode} onClose={close} title={add ? 'Add Money' : 'Debit Money'} width={440}>
      <View style={{ gap: 12 }}>
        <Input label={add ? 'Enter Amount to Add' : 'Enter Amount to Deduct'} placeholder="Eg. 299" keyboardType="decimal-pad" value={amount} onChangeText={(t) => setAmount(t.replace(/[^\d.]/g, ''))} />
        <Input label={add ? 'Reason for adding Money' : 'Reason for deducting Money'} placeholder={add ? 'Eg. Good Performance' : 'Eg. Poor Performance'} value={reason} onChangeText={setReason} />
        {!add && <Text style={{ color: colors.textMuted, fontSize: 12 }}>Available balance: ₹{balance.toFixed(2)}</Text>}
        <ErrorText>{err}</ErrorText>
        <Button
          title="Save & Continue"
          variant={add ? 'primary' : 'danger'}
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            const n = Number(amount);
            if (!(n > 0)) return setErr('Enter an amount greater than 0');
            if (!add && n > balance) return setErr('Amount is more than the wallet balance');
            if (!reason.trim()) return setErr('Enter a reason');
            onSave(Math.round(n * 100) / 100, reason.trim());
            close();
          }}
        />
      </View>
    </AppModal>
  );
}
