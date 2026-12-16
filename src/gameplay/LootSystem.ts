import { resetJobs } from "./Contracts";
import { save } from "./GameState";
import { put, Item } from "./GridInventory";
import { targets, Target, unlock } from "../world/Interactables";
import { tr } from "../ui/I18n";

import { collect, clearDrops } from "./Discard";
let original: string[][];
export function resetLoot() {
  clearDrops();
  if (!original) original = targets.map((a) => [...a.items]);
  targets.splice(original.length);
  targets.forEach((a, i) => {
    a.used = false;
    if (a.visual) a.visual.visible = true;
    a.items = [...original[i]];
    if (a.name === "Bunda" && Math.random() < 0.14) a.items.push("Office key");
  });
  resetJobs(targets);
  unlock(false);
}
export function loot(a: Target) {
  if (a === targets[0]) {
    if (!save.bag.some((i) => i.name === "Office key"))
      return tr("needOfficeKey");
    unlock(true);
    a.used = true;
    return tr("officeUnlocked");
  }
  return "";
}
export function searchGrid(a: Target) {
  const contents: Item[] = [];
  for (const n of a.items)
    if (!put(contents, 6, n)) throw Error("Plný kontejner");
  return contents;
}
export function syncLoot(a: Target, items: Item[]) {
  a.items = items.map((i) => i.name);
  a.used = !a.items.length;
  if (a.used) {
    if (a.visual) a.visual.visible = false;
    collect(a);
  }
}
