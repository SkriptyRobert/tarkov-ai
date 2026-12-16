import { sites } from "../world/Sites";
import { save, has, use } from "./GameState";
import type { Target } from "../world/Interactables";
export const powered = new Set<number>();
export const contract = () => save.contract ?? 0;
export const currentSite = () => sites[contract()];
export function resetJobs(targets: Target[]) {
  powered.clear();
  for (const a of targets)
    if (a.vault !== undefined) {
      const site = sites[a.vault];
      a.items = [site.loot, Math.random() < 0.35 ? "GPU" : "Flash disk"];
      if (a.vault === contract()) a.items.push("Kurýrní kufr");
    }
}
export function activate(target: Target) {
  if (target.station !== undefined) {
    powered.add(target.station);
    target.used = true;
    return "Proud obnoven • trezor je v zadní části haly";
  }
  if (target.vault !== undefined && !powered.has(target.vault))
    return "Nejdřív zapni generátor v této hale";
  return "";
}
export function objective() {
  return has("Kurýrní kufr")
    ? "Vynes kufr do evakuační zóny"
    : powered.has(contract())
      ? "Vezmi kufr z trezoru"
      : "Zapni generátor a otevři trezor";
}
export function deliver(win: boolean) {
  if (!win || !use("Kurýrní kufr")) return "";
  const reward = currentSite().reward;
  save.cash += reward;
  save.jobs = (save.jobs ?? 0) + 1;
  save.contract = (contract() + 1) % sites.length;
  return "  •  ZAKÁZKA SPLNĚNA +" + reward.toLocaleString("cs") + " ₽";
}
