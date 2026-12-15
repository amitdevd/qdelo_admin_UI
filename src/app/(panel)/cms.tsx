import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal, Button, Card, ConfirmModal, ErrorText, Input, Page, PageHeader, Row, SuccessModal, Tabs } from '@/components/ui';
import { AUDIENCES, CMS_PAGES, useStore, type CmsAudience, type CmsPage, type Faq } from '@/context/store';
import { isEmail } from '@/utils/validate';
import { colors, radius } from '@/theme';

const TABS = [...CMS_PAGES, "Faq's", 'Help', 'SOS'] as const;
type Tab = (typeof TABS)[number];

/** Pages 326–332 — CMS: policies, FAQs, help contact and SOS number, per audience. */
export default function Cms() {
  const [tab, setTab] = useState<Tab>('Terms & Conditions');
  const [aud, setAud] = useState<CmsAudience>('User');
  const [toast, setToast] = useState<string | null>(null);

  return (
    <Page>
      <PageHeader title="CMS" subtitle="Content shown inside the customer and partner apps" />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab !== 'SOS' && (
        <View style={{ maxWidth: 480 }}>
          <Tabs size="sm" tabs={AUDIENCES} value={aud} onChange={setAud} />
        </View>
      )}
      {(CMS_PAGES as readonly string[]).includes(tab) && <PolicyEditor key={`${tab}|${aud}`} page={tab as CmsPage} aud={aud} onSaved={setToast} />}
      {tab === "Faq's" && <Faqs aud={aud} onSaved={setToast} />}
      {tab === 'Help' && <Help key={aud} aud={aud} onSaved={setToast} />}
      {tab === 'SOS' && <Sos onSaved={setToast} />}
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function PolicyEditor({ page, aud, onSaved }: { page: CmsPage; aud: CmsAudience; onSaved: (m: string) => void }) {
  const { cms, setCms } = useStore();
  const key = `${page}|${aud}`;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(cms[key] ?? '');
  useEffect(() => setText(cms[key] ?? ''), [cms, key]);

  return (
    <Card style={{ gap: 14 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{page}</Text>
        {!editing && <Button title="Edit" icon="create-outline" variant="outline" size="sm" onPress={() => setEditing(true)} />}
      </Row>
      {editing ? (
        <>
          <Input multiline value={text} onChangeText={setText} style={{ minHeight: 320 }} />
          <Row style={{ justifyContent: 'flex-end' }}>
            <Button title="Cancel" variant="ghost" onPress={() => { setText(cms[key] ?? ''); setEditing(false); }} />
            <Button
              title="Save Changes"
              disabled={!text.trim()}
              onPress={() => {
                setCms(key, text.trim());
                setEditing(false);
                onSaved(`${page} updated`);
              }}
            />
          </Row>
        </>
      ) : (
        <Text style={{ color: colors.text, lineHeight: 22 }}>{cms[key]}</Text>
      )}
    </Card>
  );
}

function Faqs({ aud, onSaved }: { aud: CmsAudience; onSaved: (m: string) => void }) {
  const { faqs, setFaqs } = useStore();
  const list = faqs[aud];
  const [open, setOpen] = useState<string | null>(list[0]?.id ?? null);
  const [form, setForm] = useState<Faq | null>(null);
  const [del, setDel] = useState<Faq | null>(null);

  return (
    <Card style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>FAQ's</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>List of questions · {list.length}</Text>
        </View>
        <Button title="Add new question" icon="add" onPress={() => setForm({ id: '', question: '', answer: '' })} />
      </Row>
      {list.length === 0 && <Text style={{ color: colors.textMuted, padding: 12 }}>No questions yet.</Text>}
      {list.map((f, i) => {
        const isOpen = open === f.id;
        return (
          <View key={f.id} style={{ borderWidth: 1, borderColor: isOpen ? colors.brand : colors.border, borderRadius: radius.md, overflow: 'hidden' }}>
            <Pressable onPress={() => setOpen(isOpen ? null : f.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: isOpen ? colors.brandTint : '#fff' }}>
              <Text style={{ fontWeight: '800', color: colors.brand, width: 24 }}>{i + 1}.</Text>
              <Text style={{ flex: 1, fontWeight: '600', color: colors.text }}>{f.question}</Text>
              <Ionicons name="create-outline" size={17} color={colors.brand} onPress={() => setForm(f)} />
              <Ionicons name="trash-outline" size={17} color={colors.danger} onPress={() => setDel(f)} />
              <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
            </Pressable>
            {isOpen && <Text style={{ paddingHorizontal: 48, paddingBottom: 14, paddingTop: 4, color: colors.text, lineHeight: 21, backgroundColor: colors.brandTint }}>{f.answer}</Text>}
          </View>
        );
      })}

      {form && (
        <FaqForm
          initial={form}
          onClose={() => setForm(null)}
          onSave={(f) => {
            const isNew = !f.id;
            setFaqs(aud, isNew ? [...list, { ...f, id: `f${Date.now()}` }] : list.map((x) => (x.id === f.id ? f : x)));
            setForm(null);
            onSaved(isNew ? 'Question added' : 'Question updated');
          }}
        />
      )}
      <ConfirmModal
        visible={!!del}
        title="Delete question"
        message={`Delete "${del?.question}"?`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          setFaqs(aud, list.filter((x) => x.id !== del!.id));
          setDel(null);
          onSaved('Question deleted');
        }}
      />
    </Card>
  );
}

function FaqForm({ initial, onClose, onSave }: { initial: Faq; onClose: () => void; onSave: (f: Faq) => void }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <AppModal visible onClose={onClose} title={initial.id ? 'Edit question' : 'Add new question'}>
      <View style={{ gap: 12 }}>
        <Input label="Enter Question" value={f.question} onChangeText={(question) => setF({ ...f, question })} />
        <Input label="Enter Answer" multiline value={f.answer} onChangeText={(answer) => setF({ ...f, answer })} />
        <ErrorText>{err}</ErrorText>
        <Button
          title={initial.id ? 'Save Changes' : 'Add'}
          style={{ alignSelf: 'center', minWidth: 160 }}
          onPress={() => {
            if (!f.question.trim() || !f.answer.trim()) return setErr('Enter both the question and the answer');
            onSave({ ...f, question: f.question.trim(), answer: f.answer.trim() });
          }}
        />
      </View>
    </AppModal>
  );
}

function Help({ aud, onSaved }: { aud: CmsAudience; onSaved: (m: string) => void }) {
  const { help, setHelp } = useStore();
  const [v, setV] = useState(help[aud]);
  const [err, setErr] = useState<Record<string, string | null>>({});
  return (
    <Card style={{ gap: 12, maxWidth: 560 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>Help</Text>
      <Input label="Phone Number" icon="call-outline" keyboardType="phone-pad" value={v.phone} onChangeText={(phone) => setV({ ...v, phone })} />
      <ErrorText>{err.phone}</ErrorText>
      <Input label="Mail Id" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" value={v.email} onChangeText={(email) => setV({ ...v, email })} />
      <ErrorText>{err.email}</ErrorText>
      <Button
        title="Save Changes"
        onPress={() => {
          const e = { phone: v.phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a valid phone number', email: isEmail(v.email) ? null : 'Enter a valid mail id' };
          setErr(e);
          if (e.phone || e.email) return;
          setHelp(aud, { phone: v.phone.trim(), email: v.email.trim() });
          onSaved('Help contact updated');
        }}
      />
    </Card>
  );
}

function Sos({ onSaved }: { onSaved: (m: string) => void }) {
  const { sos, setSos } = useStore();
  const [v, setV] = useState(sos);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card style={{ gap: 12, maxWidth: 560 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>SOS</Text>
      <Text style={{ color: colors.textMuted, fontSize: 13 }}>Number dialled when a customer or delivery partner presses SOS in the app.</Text>
      <Input label="SOS Phone Number" icon="call-outline" keyboardType="phone-pad" value={v} onChangeText={setV} />
      <ErrorText>{err}</ErrorText>
      <Button
        title="Save Changes"
        onPress={() => {
          if (v.replace(/\D/g, '').length < 10) return setErr('Enter a valid phone number');
          setErr(null);
          setSos(v.trim());
          onSaved('SOS number updated');
        }}
      />
    </Card>
  );
}
