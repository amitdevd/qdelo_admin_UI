import React, { createContext, useContext, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, PARCELS, SCHEDULES, STORE_ORDERS, type OrderSettings, type OrderTab, type ParcelOrder, type ScheduleOrder, type StoreOrder } from '@/data/orders';

function useList<T extends { id: string }>(seed: T[]) {
  const [list, setList] = useState(seed);
  return {
    list,
    save: (x: T) => setList((l) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l])),
    update: (id: string, fn: (x: T) => T) => setList((l) => l.map((y) => (y.id === id ? fn(y) : y))),
    remove: (id: string) => setList((l) => l.filter((y) => y.id !== id)),
  };
}
type ListApi<T extends { id: string }> = ReturnType<typeof useList<T>>;

interface Orders {
  orders: ListApi<StoreOrder>;
  parcels: ListApi<ParcelOrder>;
  schedules: ListApi<ScheduleOrder>;
  settings: Record<OrderTab, OrderSettings>;
  setSettings: (tab: OrderTab, s: OrderSettings) => void;
  /** The demo "new order alert" shows once per session. */
  alertShown: boolean;
  setAlertShown: (v: boolean) => void;
}

const Ctx = createContext<Orders | null>(null);

/** Orders & live ops demo state (M8). Replace each mutation with the matching API call / socket event. */
export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const orders = useList(STORE_ORDERS);
  const parcels = useList(PARCELS);
  const schedules = useList(SCHEDULES);
  const [settings, setAll] = useState(DEFAULT_SETTINGS);
  const [alertShown, setAlertShown] = useState(false);
  const value = useMemo<Orders>(
    () => ({ orders, parcels, schedules, settings, setSettings: (tab, s) => setAll((a) => ({ ...a, [tab]: s })), alertShown, setAlertShown }),
    [orders.list, parcels.list, schedules.list, settings, alertShown],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useOrders = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useOrders must be used inside OrdersProvider');
  return c;
};
