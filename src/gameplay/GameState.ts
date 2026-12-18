import { Item, put, guns, catalog, size } from "./GridInventory";
import { ARMOR_SPECS } from "./CombatMath";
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
  physicalKit?: boolean;
  mods: string[];
  loadouts?: Record<string, WeaponLoadout>;
  gear?: SoldierGear;
  gearDur?: Record<string, number>;
  ammoPref?: Record<string, string>;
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
  mods: [],
  loadouts: {},
  gear: {
    helmet: "",
    vest: "vest_plate",
    pack: "pack_assault",
  },
  ownedGear: ["vest_plate", "pack_assault", "vest_light"],
  night: false,
  high: true,
};
for (const def of Object.values(WEAPON_MODS)) catalog[def.id] = def.price;
save.mods ??= [];
if (!save.loadouts) save.loadouts = {};
if (!save.gear) save.gear = { vest: "vest_plate", pack: "pack_assault" };
if (!save.gearDur) save.gearDur = {};
if (!save.ammoPref) save.ammoPref = {};
if (!save.ownedGear) save.ownedGear = ["pack_assault"];
// Migrate legacy "<gun> Optic"/"Suppressor"/"Foregrip" mods cleanly
if (!save.physicalKit)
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
    "NVG",
    "IFAK",
    "Tourniquet",
    "Painkillers",
    "Frag",
  ])
    put(save.bag, 6, n);
}

// Older saves granted permanent, per-weapon unlocks. Keep each paid copy once,
// either mounted or in the hideout reserve when there is no grid space.
if (!save.physicalKit) {
  const reserve: string[] = [];
  for (const [gun, lo] of Object.entries(save.loadouts)) {
    for (const [slot, id] of Object.entries(lo)) {
      if (
        !id ||
        !compatibleMod(gun, slot as WeaponModSlot) ||
        WEAPON_MODS[id]?.slot !== slot ||
        !save.mods.includes(gun + " " + id)
      )
        delete lo[slot as WeaponModSlot];
    }
  }
  for (const key of new Set(save.mods)) {
    const split = key.lastIndexOf(" "),
      gun = key.slice(0, split),
      id = key.slice(split + 1);
    const def = WEAPON_MODS[id];
    if (def && save.loadouts[gun]?.[def.slot] !== id) reserve.push(id);
  }
  for (const id of save.ownedGear) {
    const def = GEAR_DEFS[id];
    if (
      def &&
      save.gear[def.slot] !== id &&
      ![...save.bag, ...save.stash].some((i) => i.name === def.lootName)
    )
      reserve.push(def.lootName);
  }
  save.mods = reserve.filter((n) => !put(save.stash, 10, n));
  save.ownedGear = [];
  save.physicalKit = true;
}
// Older physical saves allowed a full-length scope on the sidearm. Preserve
// the actual part even when the stash is completely full.
const sidearm = save.loadouts.PM;
if (sidearm?.optic && !compatibleMod("PM", "optic", sidearm.optic)) {
  if (WEAPON_MODS[sidearm.optic] && !put(save.stash, 10, sidearm.optic))
    save.mods.push(sidearm.optic);
  delete sidearm.optic;
}
export function bagCols() {
  return GEAR_DEFS[save.gear?.pack ?? ""]?.cols ?? 4;
}
export function bagRows() {
  return GEAR_DEFS[save.gear?.pack ?? ""]?.rows ?? 3;
}
export function getLoadout(gunName: string): WeaponLoadout {
  return save.loadouts?.[gunName] ?? {};
}
export function effectiveGear(): SoldierGear {
  return { ...save.gear };
}
export function getGearDur(id?: string): number {
  if (!id || !ARMOR_SPECS[id]) return 0;
  const max = ARMOR_SPECS[id].maxDur;
  const stored = save.gearDur?.[id];
  return stored === undefined ? max : Math.max(0, Math.min(max, stored));
}
export function setGearDur(id: string | undefined, dur: number) {
  if (!id || !ARMOR_SPECS[id]) return;
  (save.gearDur ??= {})[id] = Math.max(
    0,
    Math.min(ARMOR_SPECS[id].maxDur, dur),
  );
}
export function gearRepairCost(): number {
  let total = 0;
  for (const id of [save.gear?.helmet, save.gear?.vest]) {
    if (!id || !ARMOR_SPECS[id]) continue;
    const missing = ARMOR_SPECS[id].maxDur - getGearDur(id);
    if (missing > 0.05) {
      total += Math.ceil(missing * ARMOR_SPECS[id].repairCostPerPt);
    }
  }
  return total;
}
export function repairAllGear(): boolean {
  const cost = gearRepairCost();
  if (cost <= 0 || save.cash < cost) return false;
  save.cash -= cost;
  for (const id of [save.gear?.helmet, save.gear?.vest]) {
    if (id && ARMOR_SPECS[id]) setGearDur(id, ARMOR_SPECS[id].maxDur);
  }
  persist();
  return true;
}
export function getAmmoPref(gunName: string): string | undefined {
  return save.ammoPref?.[gunName];
}
export function setAmmoPref(gunName: string, ammoName: string) {
  (save.ammoPref ??= {})[gunName] = ammoName;
  persist();
}
export function available(name: string, raid = false) {
  return (
    save.bag.some((i) => i.name === name) ||
    (!raid &&
      (save.stash.some((i) => i.name === name) || save.mods.includes(name)))
  );
}
export function compatibleMod(gun: string, slot: WeaponModSlot, id?: string) {
  if (gun === "PM" && slot === "optic" && id) return id === "rds_open_reflex";
  return !(
    (gun === "PM" && (slot === "stock" || slot === "grip")) ||
    (gun === "VSS" && slot === "muzzle")
  );
}
function area(item: Item) {
  const [x, y] = size(item);
  return x * y;
}
type Source = "home" | "buy" | "raid" | "drop";
// Stage the entire exchange before committing. A failed fit leaves cash, equipment
// and both grids intact, including rotations and the old pack's contents.
function swap(
  next: string,
  prev: string,
  source: Source,
  price: number,
  cols = bagCols(),
  rows = bagRows(),
) {
  const raid = source === "raid" || source === "drop";
  const bag = save.bag.slice(),
    stash = save.stash.slice(),
    reserve = save.mods.slice();
  let cost = 0;
  if (next) {
    const b = bag.findIndex((i) => i.name === next),
      s = stash.findIndex((i) => i.name === next);
    if (b >= 0) bag.splice(b, 1);
    else if (raid) return false;
    else if (s >= 0) stash.splice(s, 1);
    else if (reserve.includes(next)) reserve.splice(reserve.indexOf(next), 1);
    else if (source === "buy" && price > 0 && save.cash >= price) cost = price;
    else return false;
  }
  if (cols < bagCols() || rows < bagRows()) {
    const items = bag.splice(0).sort((a, b) => area(b) - area(a));
    for (const item of items)
      if (
        !put(bag, cols, item.name, rows) &&
        (raid || !put(stash, 10, item.name))
      )
        return false;
  }
  if (
    prev &&
    source !== "drop" &&
    (raid || !put(stash, 10, prev)) &&
    !put(bag, cols, prev, rows)
  )
    return false;
  save.cash -= cost;
  save.bag = bag;
  save.stash = stash;
  save.mods = reserve;
  return true;
}
export function setWeaponMod(
  gun: string,
  slot: WeaponModSlot,
  id: string,
  source: Source = "home",
) {
  const def = WEAPON_MODS[id],
    old = getLoadout(gun)[slot] ?? "";
  if (
    !guns.includes(gun) ||
    (gun !== "PM" && !available(gun, source === "raid" || source === "drop"))
  )
    return false;
  if (id && (def?.slot !== slot || !compatibleMod(gun, slot, id))) return false;
  if (old === id) return true;
  if (!swap(id, old, source, def?.price)) return false;
  const lo = ((save.loadouts ??= {})[gun] ??= {});
  if (id) lo[slot] = id;
  else delete lo[slot];
  if (source === "home" || source === "buy") persist();
  return true;
}
export function setEquippedGear(
  slot: "helmet" | "vest" | "pack",
  id: string,
  source: Source = "home",
) {
  const def = GEAR_DEFS[id],
    old = save.gear?.[slot] ?? "";
  if (id && def?.slot !== slot) return false;
  if (old === id) return true;
  if (
    !swap(
      def?.lootName ?? "",
      GEAR_DEFS[old]?.lootName ?? "",
      source,
      def?.price,
      slot === "pack" ? (def?.cols ?? 4) : bagCols(),
      slot === "pack" ? (def?.rows ?? 3) : bagRows(),
    )
  )
    return false;
  (save.gear ??= {})[slot] = id;
  if (source === "home" || source === "buy") persist();
  return true;
}
// A gun found in the field must never inherit parts from a gun left at home.
let locker: Record<string, WeaponLoadout> | undefined;
export function beginRaid() {
  locker = storedLoadouts();
  save.loadouts = Object.fromEntries(
    Object.entries(save.loadouts ?? {}).filter(([gun]) => !locker?.[gun]),
  );
  persist(true);
}
function storedLoadouts() {
  return Object.fromEntries(
    Object.entries(save.loadouts ?? {}).filter(
      ([name]) => name !== "PM" && !has(name),
    ),
  );
}
export function persist(raid = false) {
  localStorage.sever17 = JSON.stringify(
    raid
      ? { ...save, bag: [], gear: {}, loadouts: locker ?? storedLoadouts() }
      : save,
  );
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
      if (!put(save.stash, 10, a.name)) {
        if (WEAPON_MODS[a.name] || gearByLootName(a.name))
          save.mods.push(a.name);
        else save.cash += Math.floor((catalog[a.name] ?? 500) * sellRate);
      }
    }
  } else {
    for (const id of [save.gear?.helmet, save.gear?.vest])
      if (id && save.gearDur) delete save.gearDur[id];
    save.gear = {};
    save.loadouts = {};
  }
  for (const [gun, lo] of Object.entries(locker ?? {})) {
    const current = getLoadout(gun);
    for (const id of Object.values(current))
      if (!put(save.stash, 10, id)) save.mods.push(id);
    (save.loadouts ??= {})[gun] = lo;
  }
  locker = undefined;
  for (const [gun, lo] of Object.entries(save.loadouts ?? {})) {
    if (gun === "PM" || save.stash.some((i) => i.name === gun)) continue;
    for (const id of Object.values(lo))
      if (!put(save.stash, 10, id)) save.mods.push(id);
    delete save.loadouts?.[gun];
  }
  save.bag = [];
  persist();
}
export function primary() {
  if (save.selected && has(save.selected)) return save.selected;
  return guns.slice(1).reverse().find(has) || "PM";
}
