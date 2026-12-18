import { sites } from "../world/Sites";
import { save, has, use, persist } from "./GameState";
import { NIGHT_BONUS } from "./HideoutUpgrades";
import type { Target } from "../world/Interactables";
import { tr } from "../ui/I18n";

export const powered = new Set<number>();
export const contract = () => save.contract ?? 0;
export const currentSite = () => sites[contract()];

const raidKills = { scav: 0, guard: 0, boss: 0 };
export function resetRaidKills() {
  raidKills.scav = raidKills.guard = raidKills.boss = 0;
}
export function recordRaidKill(role: string) {
  if (role === "Předák") raidKills.boss++;
  else if (role === "Strážný") raidKills.guard++;
  else raidKills.scav++;
}
export function raidKillBounty() {
  return (
    raidKills.scav * 750 + raidKills.guard * 1800 + raidKills.boss * 8500
  );
}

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
    return tr("powerRestored");
  }
  if (target.vault !== undefined && !powered.has(target.vault))
    return tr("powerFirst");
  return "";
}

export function objective() {
  return has("Kurýrní kufr")
    ? tr("objExtractCase")
    : powered.has(contract())
      ? tr("objLootSafe")
      : tr("objPowerGen");
}

export function claimableContracts(): number[] {
  const ready = [...(save.readyJobs ?? [])];
  if (
    !ready.length &&
    (save.stash.some((a) => a.name === "Kurýrní kufr") || has("Kurýrní kufr"))
  ) {
    ready.push(contract());
  }
  return ready;
}

export function claimContract(siteIndex: number): number {
  const site = sites[siteIndex];
  if (!site) return 0;
  const ready = save.readyJobs ?? [];
  const idx = ready.indexOf(siteIndex);
  if (idx >= 0) {
    ready.splice(idx, 1);
    save.readyJobs = ready;
  } else {
    const stashIdx = save.stash.findIndex((a) => a.name === "Kurýrní kufr");
    if (stashIdx >= 0) save.stash.splice(stashIdx, 1);
    else if (!use("Kurýrní kufr")) return 0;
  }
  save.cash += site.reward;
  save.jobs = (save.jobs ?? 0) + 1;
  save.contract = (siteIndex + 1) % sites.length;
  persist();
  return site.reward;
}

export function collectContract(win: boolean) {
  let msg = "";
  if (win) {
    const kills = raidKills.scav + raidKills.guard + raidKills.boss;
    const bounty = raidKillBounty();
    if (bounty > 0) {
      save.cash += bounty;
      msg += tr("evacKillsBonus", {
        kills,
        bonus: bounty.toLocaleString("cs"),
      });
    }
    if (save.night) {
      save.cash += NIGHT_BONUS;
      msg += tr("evacNightBonus", {
        bonus: NIGHT_BONUS.toLocaleString("cs"),
      });
    }
  }
  if (!win || !use("Kurýrní kufr")) return msg;
  save.readyJobs = [...(save.readyJobs ?? []), contract()];
  return msg + tr("evacReady");
}

export function deliver(win: boolean) {
  if (!win || !use("Kurýrní kufr")) return "";
  const reward = currentSite().reward;
  save.cash += reward;
  save.jobs = (save.jobs ?? 0) + 1;
  save.contract = (contract() + 1) % sites.length;
  return tr("evacDone", { reward: reward.toLocaleString("cs") });
}
