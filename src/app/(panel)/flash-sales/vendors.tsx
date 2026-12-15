import React from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Page, PageHeader } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, isExpired } from '@/data/marketing';
import { EnrolledPage } from '@/features/marketing/Enrollment';
import { money } from '@/features/marketing/bits';
import { colors } from '@/theme';

/** Pages 205–208 — vendors enrolled in a flash sale (expired: revenue generated). */
export default function FlashSaleVendors() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { flash } = useMarketing();
  const f = flash.list.find((x) => x.id === id);
  if (!f) return <Page><PageHeader title="Vendors" /><Text style={{ color: colors.textMuted }}>This flash sale was not found.</Text></Page>;
  return (
    <EnrolledPage
      title="Vendors"
      subtitle={`${KIND_NAME[f.kind]} flash sale · ${f.discount}% off · ${f.from} - ${f.to}, ${f.timeFrom}-${f.timeTo}`}
      enrolled={f.enrolled}
      vendorIds={f.vendorIds}
      expired={isExpired(f.to)}
      summary={[['Starts on', f.from], ['Time', `${f.timeFrom} to ${f.timeTo}`], ['Minimum Amount', money(f.minValue)], ['Discount %', `${f.discount}%`]]}
      onChange={(enrolled) => flash.update(f.id, (x) => ({ ...x, enrolled }))}
      backTo="/flash-sales"
    />
  );
}
