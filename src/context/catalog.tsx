import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  COMMISSION, DELETE_REQUESTS, FARES, FEATURED, GOODS, MASTER_CATS, MASTER_SUBS, PRODUCT_REQUESTS, RESTRICTED, VEHICLE_TYPES,
  type CommissionSettings, type DeleteRequest, type Fare, type Featured, type GoodType, type MasterCategory, type MasterSub, type ProductRequest, type Restricted, type VehicleType,
} from '@/data/catalog';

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

interface Catalog {
  cats: ListApi<MasterCategory>;
  subs: ListApi<MasterSub>;
  featured: ListApi<Featured>;
  vehicles: ListApi<VehicleType>;
  goods: ListApi<GoodType>;
  restricted: ListApi<Restricted>;
  fares: ListApi<Fare>;
  products: ListApi<ProductRequest>;
  deletes: ListApi<DeleteRequest>;
  commission: CommissionSettings;
  setCommission: (c: CommissionSettings) => void;
  /** "Open product list": vendors can list new products until this many are waiting for approval. */
  openLimit: number;
  setOpenLimit: (n: number) => void;
}

const Ctx = createContext<Catalog | null>(null);

/** Catalogue & pricing demo state (M7). Replace each mutation with the matching API call. */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const cats = useList(MASTER_CATS);
  const subs = useList(MASTER_SUBS);
  const featured = useList(FEATURED);
  const vehicles = useList(VEHICLE_TYPES);
  const goods = useList(GOODS);
  const restricted = useList(RESTRICTED);
  const fares = useList(FARES);
  const products = useList(PRODUCT_REQUESTS);
  const deletes = useList(DELETE_REQUESTS);
  const [commission, setCommission] = useState(COMMISSION);
  const [openLimit, setOpenLimit] = useState(100);
  const value = useMemo<Catalog>(
    () => ({ cats, subs, featured, vehicles, goods, restricted, fares, products, deletes, commission, setCommission, openLimit, setOpenLimit }),
    [cats.list, subs.list, featured.list, vehicles.list, goods.list, restricted.list, fares.list, products.list, deletes.list, commission, openLimit], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCatalog = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCatalog must be used inside CatalogProvider');
  return c;
};
