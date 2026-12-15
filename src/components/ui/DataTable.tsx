import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius } from '@/theme';
import { FadeIn, PopIn, webTransition } from './motion';

export interface Column<T> {
  key: string;
  title: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
  render?: (row: T, index: number) => React.ReactNode;
  /** Value used for export/sort when `render` returns a node. Defaults to row[key]. */
  value?: (row: T) => string | number;
  sortable?: boolean;
}

/** Turns table rows into CSV and downloads it (web) or opens the share sheet (native). Opens in Excel. */
export function exportCsv<T>(filename: string, columns: Column<T>[], rows: T[]) {
  const cols = columns.filter((c) => c.key !== 'actions' && c.key !== 'sr');
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    cols.map((c) => esc(c.title)).join(','),
    ...rows.map((r) =>
      cols
        .map((c) => {
          const raw = (r as any)[c.key];
          return esc(raw !== undefined && typeof raw !== 'object' ? raw : c.value ? c.value(r) : '');
        })
        .join(','),
    ),
  ];
  const csv = lines.join('\n');
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    Share.share({ title: filename, message: csv });
  }
}

export function DataTable<T>({
  columns,
  data,
  pageSize = 8,
  serial = true,
  emptyText = 'No records found',
}: {
  columns: Column<T>[];
  data: T[];
  pageSize?: number;
  serial?: boolean;
  emptyText?: string;
}) {
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [width, setWidth] = useState(0);

  const sorted = useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.key === sort.key);
    const get = (r: T) => (col?.value ? col.value(r) : (r as any)[sort.key]);
    return [...data].sort((a, b) => (get(a) > get(b) ? sort.dir : get(a) < get(b) ? -sort.dir : 0));
  }, [data, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const p = Math.min(page, pages - 1);
  const rows = sorted.slice(p * pageSize, p * pageSize + pageSize);
  // Rows re-animate when the page, sort or row count changes, not on every toggle inside a row.
  const animKey = `${p}|${sort?.key ?? ''}${sort?.dir ?? ''}|${sorted.length}`;
  const cols: Column<T>[] = serial ? [{ key: 'sr', title: 'Sr No', width: 64 }, ...columns] : columns;

  return (
    <View style={s.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={{ minWidth: width || undefined }}>
          <View style={s.head}>
            {cols.map((c) => (
              <Pressable
                key={c.key}
                disabled={!c.sortable}
                onPress={() => setSort((cur) => ({ key: c.key, dir: cur?.key === c.key && cur.dir === 1 ? -1 : 1 }))}
                style={({ hovered }: any) => [s.cell, { width: c.width ?? 140 }, c.align === 'center' && { alignItems: 'center' }, webTransition('background-color'), c.sortable && hovered && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={s.headText} numberOfLines={2}>
                    {c.title}
                  </Text>
                  {c.sortable && (
                    <Ionicons
                      name={sort?.key === c.key ? (sort.dir === 1 ? 'arrow-up' : 'arrow-down') : 'swap-vertical'}
                      size={12}
                      color={sort?.key === c.key ? colors.brandBright : colors.textOnDarkMuted}
                    />
                  )}
                </View>
              </Pressable>
            ))}
            <View style={{ flexGrow: 1 }} />
          </View>
          {rows.length === 0 && (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <PopIn from={0.6}><Ionicons name="file-tray-outline" size={28} color={colors.textSubtle} /></PopIn>
              <FadeIn delay={80} from={6}><Text style={{ color: colors.textMuted, marginTop: 6 }}>{emptyText}</Text></FadeIn>
            </View>
          )}
          {rows.map((r, i) => (
            <FadeIn key={i} delay={i * 28} duration={300} from={6} trigger={animKey}>
            <Pressable style={({ hovered }: any) => [s.row, webTransition('background-color', 140), i % 2 === 1 && { backgroundColor: colors.surfaceAlt }, hovered && { backgroundColor: colors.brandTint }]}>
              {cols.map((c) => {
                const idx = p * pageSize + i;
                const content = c.key === 'sr' ? idx + 1 : c.render ? c.render(r, idx) : (r as any)[c.key] !== undefined ? (r as any)[c.key] : c.value?.(r);
                return (
                  <View
                    key={c.key}
                    style={[s.cell, { width: c.width ?? 140 }, c.align === 'center' && { alignItems: 'center' }, c.align === 'right' && { alignItems: 'flex-end' }]}
                  >
                    {typeof content === 'string' || typeof content === 'number' ? (
                      <Text style={s.cellText} numberOfLines={2}>
                        {content}
                      </Text>
                    ) : (
                      content
                    )}
                  </View>
                );
              })}
              <View style={{ flexGrow: 1 }} />
            </Pressable>
            </FadeIn>
          ))}
        </View>
      </ScrollView>
      <View style={s.footer}>
        <Text style={s.footText}>
          Showing {sorted.length ? p * pageSize + 1 : 0}–{Math.min(sorted.length, (p + 1) * pageSize)} of {sorted.length}
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <PageBtn label="First" onPress={() => setPage(0)} disabled={p === 0} />
          <PageBtn icon="chevron-back" onPress={() => setPage(p - 1)} disabled={p === 0} />
          {Array.from({ length: pages }, (_, n) => n)
            .filter((n) => Math.abs(n - p) < 3)
            .map((n) => (
              <PageBtn key={n} label={String(n + 1)} active={n === p} onPress={() => setPage(n)} />
            ))}
          <PageBtn icon="chevron-forward" onPress={() => setPage(p + 1)} disabled={p >= pages - 1} />
          <PageBtn label="Last" onPress={() => setPage(pages - 1)} disabled={p >= pages - 1} />
        </View>
      </View>
    </View>
  );
}

function PageBtn({ label, icon, onPress, disabled, active }: { label?: string; icon?: any; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ hovered }: any) => [s.pageBtn, webTransition(), hovered && !disabled && !active && { borderColor: colors.brand, backgroundColor: colors.brandTint }, active && { backgroundColor: colors.brand, borderColor: colors.brand }, disabled && { opacity: 0.4 }]}>
      {icon ? <Ionicons name={icon} size={14} color={colors.text} /> : <Text style={[s.pageText, active && { color: '#fff' }]}>{label}</Text>}
    </Pressable>
  );
}

/** Small icon action used inside table cells (view, edit, delete, track…). */
export function CellAction({ icon, onPress, color = colors.brand, label, a11y }: { icon: any; onPress?: () => void; color?: string; label?: string; a11y?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={a11y ?? label} style={({ hovered, pressed }: any) => [s.cellAction, webTransition('background-color, transform', 140), hovered && { backgroundColor: colors.brandSoft, transform: [{ scale: 1.1 }] }, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Ionicons name={icon} size={16} color={color} />
      {!!label && <Text style={{ fontSize: 11, color, fontWeight: '600' }}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  head: { flexDirection: 'row', backgroundColor: colors.ink2 },
  headText: { color: colors.textOnDark, fontSize: 12, fontWeight: '700', letterSpacing: 0.3, fontFamily: font.family },
  row: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, minHeight: 48, alignItems: 'center' },
  cell: { paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center' },
  cellText: { color: colors.text, fontSize: 13, fontFamily: font.family },
  footer: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    padding: 12, borderTopWidth: 1, borderTopColor: colors.border,
  },
  footText: { color: colors.textMuted, fontSize: 12, fontFamily: font.family },
  pageBtn: { minWidth: 30, height: 30, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  pageText: { fontSize: 12, fontWeight: '600', color: colors.text },
  cellAction: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6, borderRadius: 8, alignSelf: 'flex-start' },
});
