import { Item, put, guns, catalog } from "./GridInventory";
type Save = {
  jobs?: number;
  contract?: number;
  readyJobs?: number[];
  cash: number;
  stash: Item[];
  bag: Item[];
  selected?: string;
  mods: string[];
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
  mods: ["AK-74M Optic"],
  night: false,
  high: true,
};
if (!localStorage.sever17) {
  for (let n of [
    "MP5",
    "M870",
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
  if (win)
    for (let a of save.bag)
      if (!put(save.stash, 10, a.name))
        save.cash += Math.floor(catalog[a.name] * sellRate);
  save.bag = [];
  persist();
}
export function primary() {
  if (save.selected && has(save.selected)) return save.selected;
  return guns.slice(1).reverse().find(has) || "PM";
}
