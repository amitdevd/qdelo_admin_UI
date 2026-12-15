import React from 'react';
import { Text, View } from 'react-native';
import { AppModal, Badge, KeyValue, Row } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { KIND_LABEL, type ProductDetail as Detail, type StoreKind } from '@/data/catalog';
import { colors, radius } from '@/theme';

/** Pages 174–176, 181 — product detail popup; fields change with the vendor type. */
export function ProductDetailModal({ item, kind, store, onClose }: { item: Detail | null; kind?: StoreKind; store?: string; onClose: () => void }) {
  return (
    <AppModal visible={!!item} onClose={onClose} title="Product detail" width={620}>
      {item && kind && (
        <View style={{ gap: 14 }}>
          <Row gap={16} style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 120, height: 120, borderRadius: radius.lg, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <PersonImage name={item.name} size={72} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Row gap={6} wrap>
                <Badge label={KIND_LABEL[kind]} tone="brand" />
                {store && <Badge label={store} tone="neutral" />}
              </Row>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{item.name}</Text>
              {!!item.qty && <Text style={{ color: colors.textMuted }}>{item.qty}</Text>}
              {!!item.prepTime && <Text style={{ color: colors.textMuted }}>Preparation Time - {item.prepTime} Mins</Text>}
              <Row gap={8}>
                <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text }}>₹{item.discounted}</Text>
                {item.discounted < item.price && <Text style={{ color: colors.textSubtle, textDecorationLine: 'line-through' }}>₹{item.price}</Text>}
              </Row>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>SKU No. - {item.sku}</Text>
            </View>
          </Row>
          <Text style={{ fontWeight: '800', color: colors.text }}>Highlights</Text>
          <KeyValue
            rows={[
              ...(item.brand ? ([['Brand', item.brand]] as [string, string][]) : []),
              ...(item.diet ? ([['Dietary Preferences', item.diet]] as [string, string][]) : []),
            ]}
          />
          {!!item.drugInfo && <Section title="Drug Information" text={item.drugInfo} />}
          {!!item.nutrition && <Section title="Nutrition Information" text={item.nutrition} />}
          <Section title="Description" text={item.description || 'No description added.'} />
        </View>
      )}
    </AppModal>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '800', color: colors.text }}>{title}</Text>
      <Text style={{ color: colors.text, lineHeight: 21 }}>{text}</Text>
    </View>
  );
}
