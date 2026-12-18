import { Item, put, guns, catalog } from "./GridInventory";
import {
  GEAR_DEFS,
  type SoldierGear,
  type WeaponLoadout,
  type WeaponModSlot,
  WEAPON_MODS,
  gearByLootName,
} from "./ModularData";

type Save = {
  jobs?: number;
  contract?: number;
  readyJobs?: number[];
  cash: number;
  stash: Item[];
  bag: Item[];
  selected?: string;
  mods: string[];
  loadouts?: Record<string, WeaponLoadout>;
  gear?: SoldierGear;
  ownedGear?: string[];
  night: boolean;
  high: boolean;
  upgrades?: {
    medbay?: number;
    workbench?: number;
    supply?: number;
  };
  stats?: {
    raids?: number;
    survived?: number;
    kills?: number;
  };
};
export const save: Save = JSON.parse(localStorage.sever17 || "null") ?? {
  cash: 24500,
  stash: [],
  bag: [],
  mods: ["AK-74M rds_open_reflex", "M4A1 rds_holo"],
  loadouts: {
    "AK-74M": { optic: "rds_open_reflex" },
  },
  gear: {
    helmet: "",
    vest: "vest_plate",
    pack: "pack_assault",
  },
  ownedGear: ["vest_plate", "pack_assault", "vest_light"],
  night: false,
  high: true,
};
if (!save.loadouts) save.loadouts = {};
if (!save.gear) save.gear = { vest: "vest_plate", pack: "pack_assault" };
if (!save.ownedGear) save.ownedGear = ["pack_assault"];
// Migrate legacy "<gun> Optic"/"Suppressor"/"Foregrip" mods cleanly
for (const legacy of [...save.mods]) {
  const sp = legacy.lastIndexOf(" ");
  if (sp <= 0) continue;
  const gName = legacy.slice(0, sp),
    suffix = legacy.slice(sp + 1);
  const map: Record<string, string> = {
    Optic: "rds_open_reflex",
    Suppressor: "att_suppressor",
    Foregrip: "grip_vertical",
  };
  const newId = map[suffix];
  if (newId) {
    const key = gName + " " + newId;
    if (!save.mods.includes(key)) save.mods.push(key);
    save.loadouts[gName] = {
      ...save.loadouts[gName],
      [WEAPON_MODS[newId].slot]: newId,
    };
  }
}

if (!localStorage.sever17) {
  for (let n of [
    "MP5",
    "M870",
    "M4A1",
    "Armor I",
    "IFAK",
    "Tourniquet",
    "Watch",
    "Frag",
    "AP",
  ])
    put(save.stash, 10, n);
  for (let n of [
    "AK-74M",
    "5.45×39 PS",
    "Armor II",
    "NVG",
    "IFAK",
    "Tourniquet",
    "Painkillers",
    "Frag",
  ])
    put(save.bag, 6, n);
}

export function bagCols() {
  const p = save.gear?.pack ? GEAR_DEFS[save.gear.pack] : GEAR_DEFS.pack_assault;
  return p?.cols ?? 6;
}
export function bagRows() {
  const p = save.gear?.pack ? GEAR_DEFS[save.gear.pack] : GEAR_DEFS.pack_assault;
  return p?.rows ?? 6;
}
export function getLoadout(gunName: string): WeaponLoadout {
  return (save.loadouts ??= {})[gunName] ?? {};
}
export function setWeaponMod(gunName: string, slot: WeaponModSlot, modId: string) {
  const lo = ((save.loadouts ??= {})[gunName] ??= {});
  if (modId) lo[slot] = modId;
  else delete lo[slot];
  persist();
}
export function setEquippedGear(slot: "helmet" | "vest" | "pack", gearId: string) {
  (save.gear ??= {})[slot] = gearId;
  persist();
}
export function effectiveGear(): SoldierGear {
  const g: SoldierGear = { ...(save.gear ?? {}) };
  // Also honor highest Armor item sitting directly in backpack
  const bagArmor = save.bag
    .map((i) => gearByLootName(i.name))
    .filter((d) => d && d.slot === "vest")
    .sort((a, b) => (b?.tier ?? 0) - (a?.tier ?? 0))[0];
  if (bagArmor && (!g.vest || (GEAR_DEFS[g.vest]?.tier ?? 0) < bagArmor.tier)) {
    g.vest = bagArmor.id;
  }
  const bagHelmet = save.bag
    .map((i) => gearByLootName(i.name))
    .filter((d) => d && d.slot === "helmet")
    .sort((a, b) => (b?.tier ?? 0) - (a?.tier ?? 0))[0];
  if (bagHelmet && (!g.helmet || (GEAR_DEFS[g.helmet]?.tier ?? 0) < bagHelmet.tier)) {
    g.helmet = bagHelmet.id;
  }
  if (!g.pack) g.pack = "pack_assault";
  return g;
}

export function persist(raid = false) {
  localStorage.sever17 = JSON.stringify(raid ? { ...save, bag: [] } : save);
}
export const has = (n: string) => save.bag.some((a) => a.name === n);
export function use(n: string) {
  let i = save.bag.findIndex((a) => a.name === n);
  return i >= 0 && save.bag.splice(i, 1).length > 0;
}
export function finish(win: boolean) {
  const stats = save.stats ?? {};
  save.stats = {
    raids: (stats.raids ?? 0) + 1,
    survived: (stats.survived ?? 0) + (win ? 1 : 0),
    kills: stats.kills ?? 0,
  };
  const sellRate = 0.6 * (1 + (save.upgrades?.supply ?? 0) * 0.1);
  if (win) {
    for (let a of save.bag) {
      const gdef = gearByLootName(a.name);
      if (gdef && !(save.ownedGear ??= []).includes(gdef.id)) {
        save.ownedGear.push(gdef.id);
      }
      if (!put(save.stash, 10, a.name))
        save.cash += Math.floor((catalog[a.name] ?? 500) * sellRate);
    }
  }
  save.bag = [];
  persist();
}
export function primary() {
  if (save.selected && has(save.selected)) return save.selected;
  return guns.slice(1).reverse().find(has) || "PM";
}
