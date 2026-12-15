import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, ErrorText, Input, Note, Page, PageHeader, Row, SectionTitle, SuccessModal } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { colors } from '@/theme';

const num = (t: string) => t.replace(/[^\d]/g, '');

/** Page 283 — refer & earn rules. */
export default function Refer() {
  const { refer, setRefer } = useMarketing();
  const [edit, setEdit] = useState(false);
  const [how, setHow] = useState(refer.how);
  const [reward, setReward] = useState(String(refer.reward));
  const [max, setMax] = useState(String(refer.maxPerMonth));
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const save = () => {
    if (how.trim().length < 20) return setErr('Explain how referral works (at least 20 characters)');
    if (!Number(reward)) return setErr('Enter the points sender and receiver get');
    if (!Number(max) || Number(max) > 100) return setErr('Maximum referrals per month must be between 1 and 100');
    setErr(null);
    setRefer({ how: how.trim(), reward: Number(reward), maxPerMonth: Number(max) });
    setEdit(false);
    setToast('Referral rules saved');
  };

  return (
    <Page>
      <PageHeader title="Refer & Earn Management" />
      <Card style={{ gap: 14, maxWidth: 760 }}>
        <SectionTitle title="How does referral works ?" />
        {edit ? <Input multiline value={how} onChangeText={setHow} /> : <Text style={{ color: colors.text, lineHeight: 22 }}>{refer.how}</Text>}
        <Row gap={12} style={{ alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontWeight: '600', width: 260 }}>Sender Get & Receiver Get</Text>
          {edit ? <Input value={reward} onChangeText={(t) => setReward(num(t))} keyboardType="number-pad" containerStyle={{ width: 160 }} right={<Text style={{ color: colors.textMuted }}>Points</Text>} /> : <Text style={{ fontWeight: '800', color: colors.text }}>{refer.reward} Points each</Text>}
        </Row>
        <Row gap={12} style={{ alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontWeight: '600', width: 260 }}>Maximum referrals by a customer in a month</Text>
          {edit ? <Input value={max} onChangeText={(t) => setMax(num(t))} keyboardType="number-pad" containerStyle={{ width: 160 }} /> : <Text style={{ fontWeight: '800', color: colors.text }}>{refer.maxPerMonth}</Text>}
        </Row>
        <Note>Applies only once the referred friend's first order is delivered. If A refers B and B's first order is delivered, both A and B get the points in their Qdelo wallet. Points are not cancelled or refunded.</Note>
        <ErrorText>{err}</ErrorText>
        <Row style={{ justifyContent: 'flex-end' }}>
          {edit ? (
            <>
              <Button title="Cancel" variant="outline" onPress={() => { setEdit(false); setHow(refer.how); setReward(String(refer.reward)); setMax(String(refer.maxPerMonth)); setErr(null); }} />
              <Button title="Save Changes" onPress={save} />
            </>
          ) : (
            <Button title="Edit" icon="create-outline" onPress={() => setEdit(true)} />
          )}
        </Row>
      </Card>
      <View style={{ maxWidth: 760 }}>
        <Card style={{ gap: 6 }}>
          <SectionTitle title="Monthly cap" />
          <Text style={{ color: colors.textMuted }}>A customer can earn at most {refer.reward * refer.maxPerMonth} points a month from referrals ({refer.maxPerMonth} × {refer.reward}).</Text>
        </Card>
      </View>
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
