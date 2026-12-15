import React from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Page, PageHeader } from '@/components/ui';
import { useMarketing } from '@/context/marketing';
import { KIND_NAME, isExpired, offerValue } from '@/data/marketing';
import { EnrolledPage } from '@/features/marketing/Enrollment';
import { money } from '@/features/marketing/bits';
import { colors } from '@/theme';

/** Page 196 — vendors enrolled in an offer. */
export default function OfferVendors() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { offers } = useMarketing();
  const o = offers.list.find((x) => x.id === id);
  if (!o) return <Page><PageHeader title="Vendors" /><Text style={{ color: colors.textMuted }}>This offer was not found.</Text></Page>;
  const value = offerValue(o);
  return (
    <EnrolledPage
      title={`Vendors · ${o.name}`}
      subtitle={`${KIND_NAME[o.kind]} offer · ${o.from} - ${o.to}`}
      enrolled={o.enrolled}
      vendorIds={o.vendorIds}
      expired={isExpired(o.to)}
      summary={[['Offer', o.name], ['Validity', `${o.from} - ${o.to}`], ['Minimum Amount', money(o.minOrder)], ['Discount', value]]}
      onChange={(enrolled) => offers.update(o.id, (x) => ({ ...x, enrolled }))}
      backTo="/offers"
    />
  );
}
