import { save, persist } from "./GameState";
import { put } from "./GridInventory";

export const offers = [
  { needs: ["Konzerva", "Svíčka"], item: "IFAK", jobs: 0 },
  { needs: ["Šrouby", "Svíčka", "Kanystr"], item: "Armor III", jobs: 0 },
  { needs: ["Flash disk", "Šrouby"], item: "NVG", jobs: 1 },
  { needs: ["Watch", "Kanystr", "Flash disk"], item: "Vulkán", jobs: 2 },
];
export function exchange(index: number) {
  const offer = offers[index];
  if (!offer || offer.jobs > (save.jobs ?? 0)) return false;
  const stash = save.stash.slice();
  for (const n of offer.needs) {
    const i = stash.findIndex((a) => a.name === n);
    if (i === -1) return false;
    stash.splice(i, 1);
  }
  if (!put(stash, 10, offer.item)) return false;
  save.stash = stash;
  persist();
  return true;
}
