import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppModal, Badge, Button, CellAction, DataTable, Page, PageHeader, Row, SuccessModal, type Column } from '@/components/ui';
import { NoticesModal, NotifyModal } from '@/features/customers/modals';
import { useStore } from '@/context/store';
import { cartCount, type CartGroup } from '@/data/customers';
import { colors, radius } from '@/theme';

/** Pages 20–23 — customer's cart by category, cart reminders and item details. */
export default function CustomerCart() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { customers, updateCustomer } = useStore();
  const c = customers.find((x) => x.id === id);
  const [items, setItems] = useState<CartGroup | null>(null);
  const [notify, setNotify] = useState<CartGroup | null>(null);
  const [sent, setSent] = useState<CartGroup | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!c) {
    return (
      <Page>
        <PageHeader title="Cart Items" onBack={() => router.back()} subtitle="Customer not found" />
      </Page>
    );
  }

  const cols: Column<CartGroup>[] = [
    { key: 'category', title: 'Category type', width: 140, render: (g) => <Text style={{ fontWeight: '700', color: colors.text }}>{g.category}</Text> },
    {
      key: 'items', title: 'Total Items', width: 120, value: (g) => g.items.reduce((t, l) => t + l.qty, 0),
      render: (g) => (
        <Row gap={2}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{String(g.items.reduce((t, l) => t + l.qty, 0)).padStart(2, '0')}</Text>
          <CellAction icon="eye-outline" onPress={() => setItems(g)} />
        </Row>
      ),
    },
    { key: 'lastAdded', title: 'Last added on', width: 130 },
    { key: 'notify', title: 'Send Notification', width: 160, render: (g) => <Button title="Send Notification" size="sm" variant="success" onPress={() => setNotify(g)} /> },
    { key: 'sent', title: 'View sent notification', width: 180, render: (g) => <Button title={`View sent (${(c.cartNotices[g.category] ?? []).length})`} size="sm" variant="secondary" onPress={() => setSent(g)} /> },
  ];

  const total = (g: CartGroup) => g.items.reduce((t, l) => t + l.qty * l.price, 0);

  return (
    <Page>
      <PageHeader title="Cart Items" subtitle={`${c.name} · ${c.phone}`} onBack={() => router.back()} />
      <View style={{ alignSelf: 'flex-start', paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.lg, backgroundColor: colors.brandSoft, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ color: colors.brandDeep, fontWeight: '700' }}>Total Items in cart</Text>
        <Text style={{ color: colors.brandDeep, fontWeight: '900', fontSize: 26 }}>{cartCount(c)}</Text>
      </View>
      <DataTable columns={cols} data={c.cart} emptyText="Cart is empty" />

      <AppModal visible={!!items} onClose={() => setItems(null)} title={`Items list · ${items?.category ?? ''}`} width={520}>
        {items && (
          <View style={{ gap: 12 }}>
            <Row gap={8}>
              <Text style={{ color: colors.textMuted }}>Order type</Text>
              <Badge label={items.orderType} tone="brand" />
            </Row>
            {items.items.map((l, i) => (
              <View key={i} style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>
                    {l.qty} x {l.name}
                  </Text>
                  <Text style={{ fontWeight: '800', color: colors.text }}>₹{l.qty * l.price}</Text>
                </Row>
                {!!l.options?.length && (
                  <>
                    <Text style={{ fontSize: 11, color: colors.brand, fontWeight: '700' }}>Customized</Text>
                    {l.options.map((o) => (
                      <Text key={o} style={{ fontSize: 12, color: colors.textMuted }}>
                        • {o}
                      </Text>
                    ))}
                  </>
                )}
              </View>
            ))}
            <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Cart value</Text>
              <Text style={{ fontWeight: '900', color: colors.brandDeep, fontSize: 18 }}>₹{total(items)}</Text>
            </Row>
          </View>
        )}
      </AppModal>

      <NotifyModal
        visible={!!notify}
        to={notify ? `${c.name} · ${notify.category} cart` : undefined}
        onClose={() => setNotify(null)}
        onSend={(n) => {
          const cat = notify!.category;
          updateCustomer(c.id, (x) => ({ ...x, cartNotices: { ...x.cartNotices, [cat]: [n, ...(x.cartNotices[cat] ?? [])] } }));
          setToast('Notification sent');
        }}
      />
      <NoticesModal title={sent ? `Sent notifications · ${sent.category}` : null} list={sent ? c.cartNotices[sent.category] ?? [] : []} onClose={() => setSent(null)} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
