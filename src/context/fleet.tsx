import React, { createContext, useContext, useMemo, useState } from 'react';
import { BONUSES, DRIVERS, PERKS, SAFETY, SETTINGS, SHIFTS, TEAMS, type Bonus, type Driver, type FleetSettings, type Perk, type SafetyMaterial, type Shift, type Team } from '@/data/drivers';

/** Generic in-memory list with save (insert or replace by id) and delete. */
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

interface Fleet {
  drivers: ListApi<Driver>;
  teams: ListApi<Team>;
  shifts: ListApi<Shift>;
  safety: ListApi<SafetyMaterial>;
  bonuses: ListApi<Bonus>;
  perks: ListApi<Perk>;
  settings: FleetSettings;
  setSettings: (patch: Partial<FleetSettings>) => void;
}

const Ctx = createContext<Fleet | null>(null);

/** Delivery fleet demo state (M6). Replace each mutation with the matching API call. */
export function FleetProvider({ children }: { children: React.ReactNode }) {
  const drivers = useList(DRIVERS);
  const teams = useList(TEAMS);
  const shifts = useList(SHIFTS);
  const safety = useList(SAFETY);
  const bonuses = useList(BONUSES);
  const perks = useList(PERKS);
  const [settings, setAll] = useState(SETTINGS);
  const value = useMemo<Fleet>(
    () => ({ drivers, teams, shifts, safety, bonuses, perks, settings, setSettings: (p) => setAll((s) => ({ ...s, ...p })) }),
    [drivers.list, teams.list, shifts.list, safety.list, bonuses.list, perks.list, settings], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useFleet = () => {
  const f = useContext(Ctx);
  if (!f) throw new Error('useFleet must be used inside FleetProvider');
  return f;
};
