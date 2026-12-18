import { save, persist } from "./GameState";

export type StationId = "medbay" | "workbench" | "supply";

export interface UpgradeTier {
  cash: number;
  items: [string, number][];
}

export const STATIONS: Record<StationId, [UpgradeTier, UpgradeTier]> = {
  medbay: [
    {
      cash: 3000,
      items: [
        ["IFAK", 1],
        ["Šrouby", 1],
      ],
    },
    {
      cash: 7500,
      items: [
        ["LEDX", 1],
        ["Šrouby", 2],
      ],
    },
  ],
  workbench: [
    {
      cash: 4000,
      items: [
        ["Svíčka", 1],
        ["Šrouby", 2],
      ],
    },
    {
      cash: 9000,
      items: [
        ["Kanystr", 1],
        ["Flash disk", 1],
        ["Šrouby", 2],
      ],
    },
  ],
  supply: [
    {
      cash: 3500,
      items: [
        ["Watch", 1],
        ["Šrouby", 1],
      ],
    },
    {
      cash: 8500,
      items: [
        ["GPU", 1],
        ["Šrouby", 2],
      ],
    },
  ],
};

export function stationLevel(id: StationId): number {
  return Math.min(2, Math.max(0, save.upgrades?.[id] ?? 0));
}

export function nextTier(id: StationId): UpgradeTier | null {
  const lv = stationLevel(id);
  return lv < 2 ? STATIONS[id][lv] : null;
}

export function countOwned(name: string): number {
  let n = 0;
  for (const a of save.stash) if (a.name === name) n++;
  for (const a of save.bag) if (a.name === name) n++;
  return n;
}

export function canUpgrade(id: StationId): boolean {
  const tier = nextTier(id);
  if (!tier || save.cash < tier.cash) return false;
  return tier.items.every(([name, need]) => countOwned(name) >= need);
}

export function anyUpgradeReady(): boolean {
  return (["medbay", "workbench", "supply"] as const).some(canUpgrade);
}

function consumeItem(name: string, count: number) {
  for (let n = 0; n < count; n++) {
    let i = save.stash.findIndex((a) => a.name === name);
    if (i >= 0) save.stash.splice(i, 1);
    else {
      i = save.bag.findIndex((a) => a.name === name);
      if (i >= 0) save.bag.splice(i, 1);
    }
  }
}

export function upgradeStation(id: StationId): boolean {
  const tier = nextTier(id);
  if (!tier || !canUpgrade(id)) return false;
  save.cash -= tier.cash;
  for (const [name, need] of tier.items) consumeItem(name, need);
  save.upgrades = { ...save.upgrades, [id]: stationLevel(id) + 1 };
  persist();
  return true;
}

export const maxHp = () => [100, 115, 130][stationLevel("medbay")];
export const ifakHeal = () => [54, 62, 74][stationLevel("medbay")];
export const bleedMult = () => [1, 0.8, 0.6][stationLevel("medbay")];
export const damageMult = () => [1, 1.15, 1.25][stationLevel("workbench")];
export const reloadSpeedMult = () => [1, 1.15, 1.25][stationLevel("workbench")];
export const bagCapKg = () => 30 + stationLevel("supply") * 4;
export const bagHeavyKg = () => 21 + stationLevel("supply") * 4;
export const sellFactor = () => 0.6 * (1 + stationLevel("supply") * 0.1);
export const NIGHT_BONUS = 4000;
