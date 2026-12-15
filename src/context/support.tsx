import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  CHATS, DRIVER_DELETES, FEEDBACK, PAYOUTS, REASONS, REVIEW_DELETES, TICKETS, USER_DELETES, USER_RATINGS, WITHDRAWALS,
  type Chat, type DriverDelete, type Feedback, type Payout, type Reason, type ReasonTab, type ReviewDelete, type Ticket, type UserDelete, type UserRating, type Withdrawal,
} from '@/data/support';

function useList<T>(seed: T[], key: (x: T) => string) {
  const [list, setList] = useState(seed);
  return {
    list,
    save: (x: T) => setList((l) => (l.some((y) => key(y) === key(x)) ? l.map((y) => (key(y) === key(x) ? x : y)) : [x, ...l])),
    update: (id: string, fn: (x: T) => T) => setList((l) => l.map((y) => (key(y) === id ? fn(y) : y))),
    remove: (id: string) => setList((l) => l.filter((y) => key(y) !== id)),
    setAll: setList,
  };
}
type ListApi<T> = ReturnType<typeof useList<T>>;
const byId = (x: { id: string }) => x.id;

interface Support {
  withdrawals: ListApi<Withdrawal>;
  payouts: ListApi<Payout>;
  reasons: ListApi<Reason>;
  reasonsFor: (tab: ReasonTab) => string[];
  tickets: ListApi<Ticket>;
  driverDeletes: ListApi<DriverDelete>;
  userDeletes: ListApi<UserDelete>;
  ratings: ListApi<UserRating>;
  reviewDeletes: ListApi<ReviewDelete>;
  feedback: ListApi<Feedback>;
  chats: ListApi<Chat>;
}

const Ctx = createContext<Support | null>(null);

/** Finance & support demo state (M10). Replace each mutation with the matching API call. */
export function SupportProvider({ children }: { children: React.ReactNode }) {
  const withdrawals = useList(WITHDRAWALS, byId);
  const payouts = useList(PAYOUTS, (p) => p.vendorId);
  const reasons = useList(REASONS, byId);
  const tickets = useList(TICKETS, byId);
  const driverDeletes = useList(DRIVER_DELETES, byId);
  const userDeletes = useList(USER_DELETES, byId);
  const ratings = useList(USER_RATINGS, byId);
  const reviewDeletes = useList(REVIEW_DELETES, byId);
  const feedback = useList(FEEDBACK, byId);
  const chats = useList(CHATS, byId);
  const value = useMemo<Support>(
    () => ({ withdrawals, payouts, reasons, reasonsFor: (tab) => reasons.list.filter((r) => r.tab === tab).map((r) => r.text), tickets, driverDeletes, userDeletes, ratings, reviewDeletes, feedback, chats }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [withdrawals.list, payouts.list, reasons.list, tickets.list, driverDeletes.list, userDeletes.list, ratings.list, reviewDeletes.list, feedback.list, chats.list],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSupport = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSupport must be used inside SupportProvider');
  return c;
};
