import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, DateInput, ErrorText, RadioGroup, Row, Select } from '@/components/ui';
import { SCHEDULE_TYPES, type ScheduleType } from '@/data/orders';
import { colors } from '@/theme';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINS = ['00', '15', '30', '45'];
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => `${i + 1}${[1, 21].includes(i + 1) ? 'st' : [2, 22].includes(i + 1) ? 'nd' : [3, 23].includes(i + 1) ? 'rd' : 'th'} of month`);

/** Page 267 — change schedule type and time slot. */
export function ScheduleModal({
  visible, type, day, time, onSave, onClose,
}: { visible: boolean; type: ScheduleType; day?: string; time: string; onSave: (v: { type: ScheduleType; day?: string; time: string }) => void; onClose: () => void }) {
  const [t, setT] = useState<ScheduleType>(type);
  const [d, setD] = useState(day ?? '');
  const [hh, setHh] = useState('08');
  const [mm, setMm] = useState('00');
  const [ap, setAp] = useState('AM');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setT(type); setD(day ?? ''); setErr(null);
    const m = time.match(/(\d{2}):(\d{2}) (AM|PM)/);
    if (m) { setHh(m[1]); setMm(MINS.includes(m[2]) ? m[2] : '00'); setAp(m[3]); }
  }, [visible]);

  return (
    <AppModal visible={visible} onClose={onClose} title="Change Schedule Type" width={480}>
      <View style={{ gap: 14 }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>Choose type</Text>
        <RadioGroup options={[...SCHEDULE_TYPES]} value={t} onChange={(v) => { setT(v as ScheduleType); setD(''); }} />
        {t === 'Weekly' && <Select label="Day of week" options={WEEK} value={WEEK.includes(d) ? d : ''} onChange={setD} />}
        {t === 'Monthly' && <Select label="Date every month" options={MONTH_DAYS} value={MONTH_DAYS.includes(d) ? d : ''} onChange={setD} />}
        {t === 'One Time' && <DateInput label="Delivery date" value={/^\d{2}\/\d{2}\/\d{4}$/.test(d) ? d : ''} onChange={setD} />}
        <Text style={{ fontWeight: '700', color: colors.text }}>Select Time Slot</Text>
        <Row gap={10}>
          <View style={{ width: 90 }}><Select options={HOURS} value={hh} onChange={setHh} /></View>
          <Text style={{ fontWeight: '800', color: colors.text }}>:</Text>
          <View style={{ width: 90 }}><Select options={MINS} value={mm} onChange={setMm} /></View>
          <View style={{ width: 90 }}><Select options={['AM', 'PM']} value={ap} onChange={setAp} /></View>
        </Row>
        <ErrorText>{err}</ErrorText>
        <Button title="Save Changes" style={{ alignSelf: 'center', minWidth: 160 }} onPress={() => {
          if (t !== 'Daily' && !d) return setErr(t === 'Weekly' ? 'Choose the day of the week' : t === 'Monthly' ? 'Choose the date' : 'Enter the delivery date');
          if (t === 'One Time' && !/^\d{2}\/\d{2}\/\d{4}$/.test(d)) return setErr('Enter the date as dd/mm/yyyy');
          onSave({ type: t, day: t === 'Daily' ? undefined : d, time: `${hh}:${mm} ${ap}` });
        }} />
      </View>
    </AppModal>
  );
}
