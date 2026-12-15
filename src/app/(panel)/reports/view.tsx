import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, DataTable, DateInput, Note, Page, PageHeader, Row, Tabs, exportCsv, type Column } from '@/components/ui';
import { ORDER_SERVICES, REPORTS, SERIES, reportSeries, type Point, type ReportKey } from '@/data/reports';
import { ymd } from '@/data/marketing';
import { colors, radius } from '@/theme';

const fmt = (n: number, money?: boolean) => (money ? `₹${n.toLocaleString('en-IN')}` : n.toLocaleString('en-IN'));
const RANGES = ['7 days', '14 days', '30 days', '90 days'] as const;

/** Pages 346–352 — one report: chart, totals and the daily table. */
export default function ReportView() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const router = useRouter();
  const meta = REPORTS.find((r) => r.key === type);
  const key = (meta?.key ?? 'customers') as ReportKey;
  const [svc, setSvc] = useState<(typeof ORDER_SERVICES)[number]>('Restaurant');
  const [range, setRange] = useState<(typeof RANGES)[number]>('14 days');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [hover, setHover] = useState<Point | null>(null);
  const series = SERIES[key];
  const all = useMemo(() => reportSeries(key, 90, ORDER_SERVICES.indexOf(svc)), [key, svc]);

  const custom = !isNaN(ymd(from)) || !isNaN(ymd(to));
  const rows = custom
    ? all.filter((p) => (isNaN(ymd(from)) || p.ymd >= ymd(from)) && (isNaN(ymd(to)) || p.ymd <= ymd(to)))
    : all.slice(-Number(range.split(' ')[0]));
  const bars = series.filter((s) => s.key !== 't');
  const max = Math.max(1, ...rows.map((p) => (key === 'sales' ? (p.t as number) : Math.max(...bars.map((s) => p[s.key] as number)))));
  const totals = series.map((s) => rows.reduce((t, p) => t + (p[s.key] as number), 0));

  if (!meta) return <Page><PageHeader title="Report" onBack={() => router.back()} /><Text style={{ color: colors.textMuted }}>Unknown report.</Text></Page>;

  const cols: Column<Point>[] = [
    { key: 'date', title: 'Date', width: 120, sortable: true, value: (p) => p.ymd, render: (p) => <Text style={{ color: colors.text }}>{p.date}</Text> },
    ...series.map((s) => ({ key: s.key, title: s.label, width: 190, sortable: true, value: (p: Point) => p[s.key] as number, render: (p: Point) => <Text style={{ color: s.key === 't' ? colors.text : colors.text, fontWeight: s.key === 't' ? '800' : '500' }}>{fmt(p[s.key] as number, s.money)}</Text> }) as Column<Point>),
  ];

  return (
    <Page>
      <PageHeader title={`${meta.name} report`} subtitle={meta.desc} onBack={() => router.replace('/reports' as any)} actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv(`report-${key}${key === 'orders' ? `-${svc.toLowerCase()}` : ''}`, cols, [...rows].reverse())} />} />
      {key === 'orders' && <View style={{ maxWidth: 620 }}><Tabs tabs={ORDER_SERVICES} value={svc} onChange={setSvc} /></View>}
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <View style={{ maxWidth: 440, flexGrow: 1 }}><Tabs size="sm" tabs={RANGES} value={custom ? ('' as any) : range} onChange={(r) => { setRange(r); setFrom(''); setTo(''); }} /></View>
        <View style={{ flexDirection: 'row', gap: 10, maxWidth: 360, flexGrow: 1 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      {custom && <Note>Showing a custom range ({rows.length} days). Data is kept for the last 90 days.</Note>}

      <Row wrap gap={12}>
        {series.map((s, i) => (
          <Card key={s.key} style={{ flexGrow: 1, flexBasis: 200, gap: 4 }}>
            <Row gap={6}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: s.color }} /><Text style={{ color: colors.textMuted, fontSize: 12 }}>{s.label}</Text></Row>
            <Text style={{ fontSize: 20, fontWeight: '900', color: colors.text }}>{fmt(totals[i], s.money)}</Text>
          </Card>
        ))}
      </Row>

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{hover ? hover.date : `Daily ${meta.name.toLowerCase()}`}</Text>
          <Row gap={12} wrap>
            {hover ? bars.map((s) => <Text key={s.key} style={{ color: colors.textMuted, fontSize: 12 }}>{s.label.replace('Total ', '')}: <Text style={{ color: colors.text, fontWeight: '800' }}>{fmt(hover[s.key] as number, s.money)}</Text></Text>)
              : bars.length > 1 && bars.map((s) => <Row key={s.key} gap={4}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: s.color }} /><Text style={{ color: colors.textMuted, fontSize: 11 }}>{s.label.replace('Total ', '')}</Text></Row>)}
          </Row>
        </Row>
        <View style={{ height: 220, flexDirection: 'row', alignItems: 'flex-end', gap: rows.length > 40 ? 1 : 4, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          {rows.map((p) => (
            <Pressable key={p.id} onHoverIn={() => setHover(p)} onHoverOut={() => setHover(null)} onPress={() => setHover(p)} accessibilityLabel={`Day ${p.date}`}
              style={{ flex: 1, height: '100%', justifyContent: 'flex-end', flexDirection: key === 'sales' ? 'column-reverse' : 'row', alignItems: 'flex-end', gap: key === 'sales' ? 0 : 1, opacity: hover && hover.id !== p.id ? 0.55 : 1 }}>
              {key === 'sales'
                ? bars.map((s) => <View key={s.key} style={{ width: '100%', height: `${((p[s.key] as number) / max) * 100}%`, backgroundColor: s.color, borderTopLeftRadius: s.key === 'c' ? radius.sm / 2 : 0, borderTopRightRadius: s.key === 'c' ? radius.sm / 2 : 0 }} />)
                : bars.map((s) => <View key={s.key} style={{ flex: 1, height: `${((p[s.key] as number) / max) * 100}%`, backgroundColor: s.color, borderTopLeftRadius: 3, borderTopRightRadius: 3, minHeight: 1 }} />)}
            </Pressable>
          ))}
        </View>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textSubtle, fontSize: 11 }}>{rows[0]?.date}</Text>
          <Text style={{ color: colors.textSubtle, fontSize: 11 }}>{rows[rows.length - 1]?.date}</Text>
        </Row>
      </Card>
      <DataTable columns={cols} data={[...rows].reverse()} emptyText="No data in this range" />
    </Page>
  );
}
