import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, DataTable, DateInput, Page, PageHeader, Row, SearchInput, exportCsv, type Column } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { dateNum } from '@/context/store';
import { useSupport } from '@/context/support';
import type { Feedback } from '@/data/support';
import { colors } from '@/theme';

/** Page 293 — free-text feedback from customers. */
export default function FeedbackPage() {
  const router = useRouter();
  const { feedback } = useSupport();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const rows = useMemo(() => feedback.list.filter((f) => {
    const t = q.trim().toLowerCase();
    if (t && !`${f.name} ${f.text}`.toLowerCase().includes(t)) return false;
    const d = dateNum(f.at);
    if (!isNaN(dateNum(from)) && d < dateNum(from)) return false;
    if (!isNaN(dateNum(to)) && d > dateNum(to)) return false;
    return true;
  }), [feedback.list, q, from, to]);
  const cols: Column<Feedback>[] = [
    { key: 'at', title: 'Submitted on', width: 170, sortable: true, value: (f) => dateNum(f.at), render: (f) => <Text style={{ color: colors.text, fontSize: 12 }}>{f.at}</Text> },
    { key: 'img', title: 'Image', width: 60, render: (f) => <PersonImage name={f.name} /> },
    {
      key: 'name', title: 'Submitted by', width: 160,
      render: (f) => <Pressable onPress={() => router.push(`/customers?q=${encodeURIComponent(f.name)}` as any)} accessibilityLabel={`Open ${f.name}`}><Text style={{ color: colors.brand, fontWeight: '700', textDecorationLine: 'underline' }}>{f.name}</Text></Pressable>,
    },
    { key: 'text', title: 'Feedback', width: 420, render: (f) => <Text style={{ color: colors.text, lineHeight: 19 }}>{f.text}</Text> },
  ];
  return (
    <Page>
      <PageHeader title="Feedback Management" subtitle="Tap a name to open that customer" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => exportCsv('feedback', cols, rows)} />} />
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search name or feedback" />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No feedback yet" />
    </Page>
  );
}
