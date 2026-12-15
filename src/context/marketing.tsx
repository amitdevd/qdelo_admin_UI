import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  LOYALTY, REFER, SEED,
  type Banner, type BoostPlan, type Coupon, type FlashSale, type LoyaltySettings, type MembershipPlan, type Newsletter, type Offer, type PopupBanner, type ReceivedNotice, type ReferSettings, type SentNotice, type SpinCoupon, type Voucher,
} from '@/data/marketing';

function useList<T extends { id: string }>(seed: T[]) {
  const [list, setList] = useState(seed);
  return {
    list,
    save: (x: T) => setList((l) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l])),
    update: (id: string, fn: (x: T) => T) => setList((l) => l.map((y) => (y.id === id ? fn(y) : y))),
    remove: (id: string) => setList((l) => l.filter((y) => y.id !== id)),
    setAll: setList,
  };
}
type ListApi<T extends { id: string }> = ReturnType<typeof useList<T>>;

interface Marketing {
  coupons: ListApi<Coupon>;
  offers: ListApi<Offer>;
  flash: ListApi<FlashSale>;
  vouchers: ListApi<Voucher>;
  spins: ListApi<SpinCoupon>;
  banners: ListApi<Banner>;
  popups: ListApi<PopupBanner>;
  newsletters: ListApi<Newsletter>;
  sent: ListApi<SentNotice>;
  received: ListApi<ReceivedNotice>;
  plans: ListApi<MembershipPlan>;
  boosts: ListApi<BoostPlan>;
  autoRenewAll: boolean;
  setAutoRenewAll: (v: boolean) => void;
  loyalty: LoyaltySettings;
  setLoyalty: (v: LoyaltySettings) => void;
  refer: ReferSettings;
  setRefer: (v: ReferSettings) => void;
}

const Ctx = createContext<Marketing | null>(null);
export const newId = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;

/** Marketing & engagement demo state (M9). Replace each mutation with the matching API call. */
export function MarketingProvider({ children }: { children: React.ReactNode }) {
  const coupons = useList(SEED.coupons);
  const offers = useList(SEED.offers);
  const flash = useList(SEED.flash);
  const vouchers = useList(SEED.vouchers);
  const spins = useList(SEED.spins);
  const banners = useList(SEED.banners);
  const popups = useList(SEED.popups);
  const newsletters = useList(SEED.newsletters);
  const sent = useList(SEED.sent);
  const received = useList(SEED.received);
  const plans = useList(SEED.plans);
  const boosts = useList(SEED.boosts);
  const [autoRenewAll, setAutoRenewAll] = useState(false);
  const [loyalty, setLoyalty] = useState(LOYALTY);
  const [refer, setRefer] = useState(REFER);
  const value = useMemo<Marketing>(
    () => ({ coupons, offers, flash, vouchers, spins, banners, popups, newsletters, sent, received, plans, boosts, autoRenewAll, setAutoRenewAll, loyalty, setLoyalty, refer, setRefer }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [coupons.list, offers.list, flash.list, vouchers.list, spins.list, banners.list, popups.list, newsletters.list, sent.list, received.list, plans.list, boosts.list, autoRenewAll, loyalty, refer],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMarketing = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMarketing must be used inside MarketingProvider');
  return c;
};
