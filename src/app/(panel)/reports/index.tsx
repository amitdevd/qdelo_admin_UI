import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Page, PageHeader, Row } from '@/components/ui';
import { REPORTS } from '@/data/reports';
import { colors, radius } from '@/theme';

/** Page 345 — list of reports. */
export default function Reports() {
  const router = useRouter();
  return (
    <Page>
      <PageHeader title="Report Management" subtitle="Daily numbers with charts and CSV export" />
      <Row wrap gap={14}>
        {REPORTS.map((r, i) => (
          <Pressable key={r.key} onPress={() => router.push(`/reports/view?type=${r.key}` as any)} accessibilityLabel={`Open ${r.name} report`}
            style={({ hovered }: any) => ({ flexGrow: 1, flexBasis: 280, maxWidth: 420, padding: 18, gap: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: hovered ? colors.brand : colors.border, backgroundColor: '#fff' })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={r.icon as any} size={20} color={colors.brandDeep} />
              </View>
              <Text style={{ color: colors.textSubtle, fontWeight: '800' }}>{String(i + 1).padStart(2, '0')}</Text>
            </Row>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{r.name}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>{r.desc}</Text>
            <Row gap={4}><Text style={{ color: colors.brand, fontWeight: '700' }}>View Reports</Text><Ionicons name="arrow-forward" size={14} color={colors.brand} /></Row>
          </Pressable>
        ))}
      </Row>
    </Page>
  );
}
