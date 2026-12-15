import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, Button, ErrorText, Input, KeyValue, Row, Tabs } from '@/components/ui';
import { DocList } from '@/components/SubAdminBits';
import { DEFAULT_CHARGES, type Charges, type Vendor, type VendorKind } from '@/data/vendors';
import { useCatalog } from '@/context/catalog';
import { colors } from '@/theme';

/** Pages 61 — owner and store documents. */
export function DocsModal({ v, onClose }: { v: Vendor | null; onClose: () => void }) {
  return (
    <AppModal visible={!!v} onClose={onClose} title={`Documents · ${v?.store.name ?? ''}`} width={720}>
      {v && (
        <View style={{ gap: 18 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Owner Documents</Text>
          <DocList docs={v.ownerDocs} />
          <Text style={{ fontWeight: '800', color: colors.text }}>Store Documents</Text>
          <DocList docs={v.storeDocs} />
        </View>
      )}
    </AppModal>
  );
}

/** Page 62 */
export function BankModal({ v, onClose }: { v: Vendor | null; onClose: () => void }) {
  return (
    <AppModal visible={!!v} onClose={onClose} title="Bank details" width={460}>
      {v && (
        <KeyValue
          rows={[
            ['Account holder Name', v.bank.holder],
            ['Bank Name', v.bank.bankName],
            ['Branch Name', v.bank.branch],
            ['Account Number', v.bank.account],
            ['IFSC', v.bank.ifsc],
          ]}
        />
      )}
    </AppModal>
  );
}

const COMMISSION_MODES = ['Default Commission', 'Set New Commission'] as const;
const TYPES = ['Percentage', 'Fixed'] as const;

/** Charges editor body, shared by the approve flow (page 58), view commission (page 59) and the add/edit form (page 54). */
export function ChargesFields({ value, onChange, showRadius = true, kind = 'restaurant' }: { value: Charges; onChange: (c: Charges) => void; showRadius?: boolean; kind?: VendorKind }) {
  const rule = useCatalog().commission[kind];
  const set = (patch: Partial<Charges>) => onChange({ ...value, ...patch });
  const num = (t: string) => Number(t.replace(/[^\d.]/g, '')) || 0;
  return (
    <View style={{ gap: 12 }}>
      {showRadius && <Input label="Set Delivery Radius (km)" placeholder="Eg. 10" keyboardType="decimal-pad" value={String(value.deliveryRadius || '')} onChangeText={(t) => set({ deliveryRadius: num(t) })} />}
      <Tabs
        size="sm"
        tabs={COMMISSION_MODES}
        value={value.useDefault ? 'Default Commission' : 'Set New Commission'}
        onChange={(m) => set(m === 'Default Commission' ? { useDefault: true, commissionType: rule.type, commission: rule.value } : { useDefault: false })}
      />
      {value.useDefault ? (
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          Platform default: {rule.type === 'Percentage' ? `${rule.value}%` : `₹${rule.value}`} per order. Change it in Commission Management.
        </Text>
      ) : (
        <Row gap={10} style={{ alignItems: 'flex-end' }}>
          <View style={{ width: 200 }}>
            <Tabs size="sm" tabs={TYPES} value={value.commissionType} onChange={(commissionType) => set({ commissionType })} />
          </View>
          <Input label={value.commissionType === 'Percentage' ? 'Commission %' : 'Commission (₹ per order)'} keyboardType="decimal-pad" value={String(value.commission)} onChangeText={(t) => set({ commission: num(t) })} containerStyle={{ flex: 1 }} />
        </Row>
      )}
      <Row gap={10}>
        <Input label="Container Charge (₹)" keyboardType="decimal-pad" value={String(value.containerCharge)} onChangeText={(t) => set({ containerCharge: num(t) })} containerStyle={{ flex: 1 }} />
        <Input label="GST %" keyboardType="decimal-pad" value={String(value.gst)} onChangeText={(t) => set({ gst: num(t) })} containerStyle={{ flex: 1 }} />
      </Row>
      <Row gap={10}>
        <Input label="VAT tax %" keyboardType="decimal-pad" value={String(value.vat)} onChangeText={(t) => set({ vat: num(t) })} containerStyle={{ flex: 1 }} />
        <Input label="Platform Fee (₹)" keyboardType="decimal-pad" value={String(value.platformFee)} onChangeText={(t) => set({ platformFee: num(t) })} containerStyle={{ flex: 1 }} />
      </Row>
    </View>
  );
}

export const chargesProblem = (c: Charges): string | null => {
  if (!(c.deliveryRadius > 0 && c.deliveryRadius <= 50)) return 'Delivery radius must be between 1 and 50 km';
  if (c.commissionType === 'Percentage' && !(c.commission >= 0 && c.commission <= 100)) return 'Commission % must be between 0 and 100';
  if (c.gst > 100 || c.vat > 100) return 'Tax % cannot be more than 100';
  return null;
};

/**
 * Page 58 (approve: "Set commission & other charges") and page 59 (view / edit commission of an approved store).
 */
export function ChargesModal({ v, mode, onClose, onSave }: { v: Vendor | null; mode: 'approve' | 'edit'; onClose: () => void; onSave: (c: Charges) => void }) {
  const [c, setC] = useState<Charges>(DEFAULT_CHARGES);
  const [editing, setEditing] = useState(mode === 'approve');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (v) setC(v.charges);
    setEditing(mode === 'approve');
    setErr(null);
  }, [v, mode]);

  const rule = useCatalog().commission[v?.kind ?? 'restaurant'];
  // Vendors on the default follow the current Commission Management value.
  const c0 = v ? (v.charges.useDefault ? { ...v.charges, commissionType: rule.type, commission: rule.value } : v.charges) : undefined;
  return (
    <AppModal visible={!!v} onClose={onClose} title={mode === 'approve' ? `Set commission & other charges · ${v?.store.name ?? ''}` : `Commission · ${v?.store.name ?? ''}`} width={560}>
      {editing ? (
        <View style={{ gap: 12 }}>
          <ChargesFields value={c} onChange={setC} kind={v?.kind} />
          <ErrorText>{err}</ErrorText>
          <Button
            title={mode === 'approve' ? 'Approve' : 'Save Changes'}
            variant={mode === 'approve' ? 'success' : 'primary'}
            icon={mode === 'approve' ? 'checkmark-circle-outline' : undefined}
            style={{ alignSelf: 'center', minWidth: 200 }}
            onPress={() => {
              const p = chargesProblem(c);
              if (p) return setErr(p);
              onSave(c);
            }}
          />
        </View>
      ) : (
        c0 && (
          <View style={{ gap: 14 }}>
            <KeyValue
              rows={[
                ['Delivery Radius', `${c0.deliveryRadius} km`],
                ['Commission', <Row gap={6} key="c"><Text style={{ fontWeight: '600', color: colors.text }}>{c0.commissionType === 'Percentage' ? `${c0.commission}%` : `₹${c0.commission}`}</Text>{c0.useDefault && <Badge label="Default" tone="neutral" />}</Row>],
                ['Container Charge', `₹${c0.containerCharge}`],
                ['GST %', `${c0.gst}%`],
                ['VAT tax', `${c0.vat}%`],
                ['Platform Fee', `₹${c0.platformFee}`],
              ]}
            />
            <Button title="Edit" icon="create-outline" variant="outline" style={{ alignSelf: 'flex-end' }} onPress={() => setEditing(true)} />
          </View>
        )
      )}
    </AppModal>
  );
}

const REJECT_TYPES = ['Complete Reject', 'Document Reject'] as const;

/** Page 60 */
export function RejectModal({ v, onClose, onReject }: { v: Vendor | null; onClose: () => void; onReject: (type: (typeof REJECT_TYPES)[number], reason: string) => void }) {
  const [type, setType] = useState<(typeof REJECT_TYPES)[number]>('Complete Reject');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible={!!v} onClose={onClose} title={`Rejected reason · ${v?.store.name ?? ''}`}>
      <View style={{ gap: 12 }}>
        <Tabs size="sm" tabs={REJECT_TYPES} value={type} onChange={setType} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          {type === 'Complete Reject' ? 'The application is closed. The vendor must apply again from scratch.' : 'The vendor can re-upload documents and stays in the verification queue after re-submitting.'}
        </Text>
        <Input label="Write reason for rejection" multiline value={reason} onChangeText={setReason} />
        <ErrorText>{err}</ErrorText>
        <Button
          title="Reject"
          variant="danger"
          style={{ alignSelf: 'center', minWidth: 180 }}
          onPress={() => {
            if (!reason.trim()) return setErr('Write the reason for rejection');
            onReject(type, reason.trim());
            setReason('');
            setErr(null);
          }}
        />
      </View>
    </AppModal>
  );
}

/** Page 64 */
export function RejectedReasonModal({ v, onClose }: { v: Vendor | null; onClose: () => void }) {
  return (
    <AppModal visible={!!v} onClose={onClose} title="Rejected reason">
      {v?.rejection && (
        <View style={{ gap: 10 }}>
          <Badge label={v.rejection.type} tone="danger" />
          <Text style={{ color: colors.text, lineHeight: 21 }}>{v.rejection.reason}</Text>
        </View>
      )}
    </AppModal>
  );
}
