import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, ConfirmModal, DataTable, DateInput, Page, PageHeader, Row, SearchInput, Select, Stars, SuccessModal, Tabs, exportCsv, type Column } from '@/components/ui';
import { useSupport } from '@/context/support';
import { ymd } from '@/data/marketing';
import { dateNow, type ReviewDelete, type UserRating } from '@/data/support';
import { VENDORS } from '@/data/vendors';
import { colors } from '@/theme';

const TABS = ['User ratings', 'Delete Request', 'Approved Request'] as const;
const FOR_OPTS = ['Order for: All', 'Restaurant Orders', 'Grocery Orders', 'Pharmacy Orders'];
const OWNER_OPTS = ['Owner type: All', 'Restaurant Owner', 'Grocery Owner', 'Pharmacy Owner', 'Driver'];

/** Pages 313–319 — customer ratings, and requests from owners/drivers to remove a review. */
export default function Ratings() {
  const { ratings, reviewDeletes } = useSupport();
  const [tab, setTab] = useState<(typeof TABS)[number]>('User ratings');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [forF, setForF] = useState(FOR_OPTS[0]);
  const [owner, setOwner] = useState(OWNER_OPTS[0]);
  const [items, setItems] = useState<UserRating | null>(null);
  const [stars, setStars] = useState<UserRating | null>(null);
  const [reviews, setReviews] = useState<UserRating | null>(null);
  const [review, setReview] = useState<ReviewDelete | null>(null);
  const [approve, setApprove] = useState<ReviewDelete | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const store = (id: string) => VENDORS.find((v) => v.id === id)?.store.name ?? '—';
  const inRange = (d: string) => (isNaN(ymd(from)) || ymd(d) >= ymd(from)) && (isNaN(ymd(to)) || ymd(d) <= ymd(to));

  const rRows = useMemo(() => ratings.list.filter((r) => {
    const t = q.trim().toLowerCase();
    if (t && !`${r.orderId} ${r.user} ${store(r.vendorId)}`.toLowerCase().includes(t)) return false;
    if (forF !== FOR_OPTS[0] && r.orderFor !== forF) return false;
    return inRange(r.addedOn);
  }), [ratings.list, q, forF, from, to]);
  const dRows = useMemo(() => reviewDeletes.list.filter((r) => {
    if (r.status !== (tab === 'Delete Request' ? 'pending' : 'approved')) return false;
    const t = q.trim().toLowerCase();
    if (t && !`${r.who} ${ratings.list.find((x) => x.id === r.ratingId)?.user ?? ''}`.toLowerCase().includes(t)) return false;
    if (owner !== OWNER_OPTS[0] && r.owner !== owner) return false;
    return inRange(r.requestedOn);
  }), [reviewDeletes.list, ratings.list, tab, q, owner, from, to]);

  const rCols: Column<UserRating>[] = [
    { key: 'addedOn', title: 'Added on', width: 100, sortable: true, value: (r) => ymd(r.addedOn), render: (r) => <Text style={{ color: colors.text, fontSize: 12 }}>{r.addedOn}</Text> },
    { key: 'orderId', title: 'Order id', width: 90 },
    { key: 'orderFor', title: 'Order for', width: 130 },
    { key: 'store', title: 'Store Name', width: 150, value: (r) => store(r.vendorId) },
    { key: 'orderType', title: 'Order type', width: 120 },
    { key: 'user', title: 'User name', width: 130 },
    { key: 'itemsCol', title: 'View Items', width: 90, render: (r) => <Button title="Items" size="sm" variant="secondary" onPress={() => setItems(r)} /> },
    { key: 'starsCol', title: 'View Ratings', width: 130, value: (r) => r.storeStars, render: (r) => <Button title={`★ ${r.storeStars} · ${r.driverStars}`} size="sm" variant="ghost" onPress={() => setStars(r)} /> },
    { key: 'revCol', title: 'View Reviews', width: 100, render: (r) => <Button title="Reviews" size="sm" variant="secondary" onPress={() => setReviews(r)} /> },
  ];
  const dCols: Column<ReviewDelete>[] = [
    { key: 'requestedOn', title: 'Requested on', width: 110, sortable: true, value: (r) => ymd(r.requestedOn), render: (r) => <Text style={{ color: colors.text, fontSize: 12 }}>{r.requestedOn}</Text> },
    { key: 'owner', title: 'Owner type', width: 130 },
    { key: 'who', title: 'Store/Driver name', width: 160 },
    { key: 'user', title: 'User name', width: 130, value: (r) => ratings.list.find((x) => x.id === r.ratingId)?.user ?? '(review removed)' },
    { key: 'revCol', title: 'View Reviews', width: 100, render: (r) => <Button title="Review" size="sm" variant="secondary" onPress={() => setReview(r)} /> },
    ...(tab === 'Delete Request'
      ? [{ key: 'actions', title: 'Action', width: 100, render: (r: ReviewDelete) => <Button title="Approve" size="sm" variant="danger" onPress={() => setApprove(r)} /> } as Column<ReviewDelete>]
      : [{ key: 'approvedOn', title: 'Approved On', width: 110 } as Column<ReviewDelete>]),
  ];

  return (
    <Page>
      <PageHeader title="Ratings & Reviews" actions={<Button title="Export" icon="download-outline" variant="outline" onPress={() => (tab === 'User ratings' ? exportCsv('ratings', rCols, rRows) : exportCsv('review-deletes', dCols, dRows))} />} />
      <View style={{ maxWidth: 560 }}><Tabs tabs={TABS} value={tab} onChange={setTab} /></View>
      <Row wrap gap={10} style={{ alignItems: 'flex-end' }}>
        <SearchInput value={q} onChange={setQ} placeholder={tab === 'User ratings' ? 'Search order, user or store' : 'Search store, driver or user'} />
        <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1, maxWidth: 360 }}>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
        </View>
        {tab === 'User ratings' ? <Select compact options={FOR_OPTS} value={forF} onChange={setForF} /> : <Select compact options={OWNER_OPTS} value={owner} onChange={setOwner} />}
      </Row>
      {tab === 'User ratings' ? <DataTable columns={rCols} data={rRows} emptyText="No ratings" /> : <DataTable columns={dCols} data={dRows} emptyText={tab === 'Delete Request' ? 'No pending delete requests' : 'No approved requests'} />}

      <AppModal visible={!!items} onClose={() => setItems(null)} title="Items list" width={420}>
        <View style={{ gap: 8 }}>{items?.items.map((i) => <Row key={i.name} style={{ justifyContent: 'space-between' }}><Text style={{ color: colors.text }}>{i.qty} x {i.name}</Text><Text style={{ color: colors.text, fontWeight: '700' }}>₹{i.price * i.qty}</Text></Row>)}</View>
      </AppModal>
      <AppModal visible={!!stars} onClose={() => setStars(null)} title="Ratings" width={420}>
        {stars && (
          <View style={{ gap: 10 }}>
            {stars.items.map((i) => <Row key={i.name} style={{ justifyContent: 'space-between' }}><Text style={{ color: colors.text }}>{i.name}</Text><Stars value={i.stars} /></Row>)}
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontWeight: '700', color: colors.text }}>{stars.orderFor.replace(' Orders', '')} ratings</Text><Stars value={stars.storeStars} /></Row>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontWeight: '700', color: colors.text }}>Driver Ratings · {stars.driver}</Text><Stars value={stars.driverStars} /></Row>
          </View>
        )}
      </AppModal>
      <AppModal visible={!!reviews} onClose={() => setReviews(null)} title="Reviews" width={460}>
        {reviews && (
          <View style={{ gap: 12 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{reviews.orderFor.replace(' Orders', '')} review</Text>
            <Text style={{ color: colors.text, lineHeight: 21 }}>{reviews.storeReview}</Text>
            <Text style={{ fontWeight: '800', color: colors.text }}>Driver review</Text>
            <Text style={{ color: colors.text, lineHeight: 21 }}>{reviews.driverReview}</Text>
          </View>
        )}
      </AppModal>
      <AppModal visible={!!review} onClose={() => setReview(null)} title="Reviews" width={440}><Text style={{ color: colors.text, lineHeight: 21 }}>{review?.review}</Text></AppModal>
      <ConfirmModal visible={!!approve} title="Approve delete request" message={`Remove this review about ${approve?.who}? It will no longer show in the app or count toward the rating.`} confirmText="Approve" danger onClose={() => setApprove(null)} onConfirm={() => {
        reviewDeletes.update(approve!.id, (x) => ({ ...x, status: 'approved', approvedOn: dateNow() }));
        ratings.update(approve!.ratingId, (r) => (approve!.owner === 'Driver' ? { ...r, driverReview: '(removed on request)' } : { ...r, storeReview: '(removed on request)' }));
        setToast('Review removed');
        setApprove(null);
      }} />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
