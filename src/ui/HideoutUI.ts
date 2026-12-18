import {
  currentSite,
  contract,
  claimableContracts,
  claimContract,
} from "../gameplay/Contracts";
import { sites } from "../world/Sites";
import { label, ammoTypes, sortGrid } from "../gameplay/GridInventory";
import { main, grid, bindGrid, icon, hud } from "./InventoryUI";
import {
  save,
  primary,
  persist,
  effectiveGear,
  getGearDur,
  gearRepairCost,
  repairAllGear,
} from "../gameplay/GameState";
import { ARMOR_SPECS } from "../gameplay/CombatMath";
import {
  anyUpgradeReady,
  canUpgrade,
  countOwned,
  nextTier,
  stationLevel,
  upgradeStation,
  type StationId,
} from "../gameplay/HideoutUpgrades";
import { trader, bindShop } from "./TraderUI";
import { workbenchHtml, bindWorkbench, stopWorkbench3D } from "./WorkbenchUI";
import { settings, bindSettings, helpHtml } from "./Settings";
import { siteLabel, tr, currentLang } from "./I18n";
import { soldierStats } from "../gameplay/ModularData";

export function hideout(
  start: () => void,
  result = "",
  back: () => void = () => location.reload(),
) {
  hud.innerHTML = "";
  main.className = "home";
  let banner = result;
  let screen: "trader" | "workbench" = "trader";

  function openJobs() {
    const dialog = document.createElement("dialog");
    dialog.className = "jobs";
    const renderDialog = () => {
      const ready = claimableContracts();
      dialog.innerHTML =
        `<small>${tr("courierService")}</small><h2>${tr("chooseContract")}</h2><p>${tr("contractsDesc")}</p>` +
        sites
          .map((s, i) => {
            const isReady = ready.includes(i);
            const active = contract() === i;
            const status = isReady
              ? `<span class="jobBadge ready">${tr("statusReady")}</span>`
              : active
                ? `<span class="jobBadge">${tr("statusActive")}</span>`
                : "";
            return (
              `<div class="jobRow">` +
              `<button data-site="${i}" class="${active ? "on" : ""}">` +
              `<b>0${i + 1} &nbsp; ${siteLabel(s.name)}</b> · ${label(s.loot)} ${status}` +
              `<strong>+${s.reward.toLocaleString("cs")} ₽</strong></button>` +
              (isReady
                ? `<button class="claimBtn" data-claim="${i}">${tr("turnInBtn", { reward: s.reward.toLocaleString("cs") })}</button>`
                : "") +
              `</div>`
            );
          })
          .join("") +
        `<button id=cancelJob>${tr("back")}</button>`;
    };
    renderDialog();
    main.append(dialog);
    dialog.showModal();
    dialog.onclose = () => dialog.remove();
    dialog.onclick = (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      if (b.dataset.claim !== undefined) {
        const reward = claimContract(+b.dataset.claim);
        if (reward > 0) {
          banner = tr("contractTurnedIn", {
            reward: reward.toLocaleString("cs"),
          });
        }
        dialog.close();
        show();
        return;
      }
      if (b.dataset.site !== undefined) {
        save.contract = +b.dataset.site;
        persist();
      }
      dialog.close();
      show();
    };
  }

  function openConfig() {
    const dialog = document.createElement("dialog");
    dialog.innerHTML =
      `<h2>${tr("settingsAndControls")}</h2>` +
      settings() +
      helpHtml() +
      `<button>${tr("close")}</button>`;
    main.append(dialog);
    dialog.showModal();
    bindSettings(() => {
      dialog.close();
      show();
      openConfig();
    });
    dialog.querySelector("button")!.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
  }

  function openUpgrades() {
    const dialog = document.createElement("dialog");
    dialog.className = "upgradesModal";
    const stationOrder: StationId[] = ["medbay", "workbench", "supply"];
    const renderUpgrades = () => {
      const stats = save.stats ?? {};
      dialog.innerHTML =
        `<small>${tr("hideoutTitle")}</small><h2>${tr("upgradesTitle")}</h2>` +
        `<p>${tr("upgradesDesc")}</p>` +
        `<div class="statsRow">${tr("statsSummary", {
          raids: stats.raids ?? 0,
          survived: stats.survived ?? 0,
          kills: stats.kills ?? 0,
        })}</div>` +
        stationOrder
          .map((id) => {
            const lv = stationLevel(id);
            const tier = nextTier(id);
            const title = tr(`${id}Title`);
            const effectText =
              lv === 0
                ? tr(`${id}Lv1`)
                : lv === 1
                  ? tr(`${id}Lv2`)
                  : tr(`${id}Lv2`);
            const reqHtml = tier
              ? `<div class="reqList"><span class="${save.cash >= tier.cash ? "ok" : "miss"}">₽ ${tier.cash.toLocaleString("cs")}</span>` +
                tier.items
                  .map(([item, need]) => {
                    const have = countOwned(item);
                    return `<span class="${have >= need ? "ok" : "miss"}">${label(item)} ${have}/${need}</span>`;
                  })
                  .join("") +
                `</div>`
              : "";
            const btnHtml = tier
              ? `<button data-up="${id}" ${canUpgrade(id) ? "" : "disabled"}>${tr("upgradeBtn")}</button>`
              : `<button disabled>${tr("maxLevel")}</button>`;
            return `<div class="upgradeCard"><div><b>${title} · Lv ${lv}/2</b><p>${effectText}</p>${reqHtml}</div>${btnHtml}</div>`;
          })
          .join("") +
        `<button id="closeUp">${tr("close")}</button>`;
    };
    renderUpgrades();
    main.append(dialog);
    dialog.showModal();
    dialog.onclose = () => dialog.remove();
    dialog.onclick = (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      if (b.id === "closeUp") {
        dialog.close();
        return;
      }
      const id = b.dataset.up as StationId | undefined;
      if (id && upgradeStation(id)) {
        banner = tr("upgradeDone", { station: tr(`${id}Title`) });
        dialog.close();
        show();
      }
    };
  }

  function show() {
    const ready = claimableContracts();
    const canUp = anyUpgradeReady();
    const upLevelSum =
      stationLevel("medbay") +
      stationLevel("workbench") +
      stationLevel("supply");
    const readyReward = ready.length ? sites[ready[0]].reward : 0;
    const gear = effectiveGear();
    const gearSum = soldierStats(gear);
    const repairCost = gearRepairCost();
    const headDur = gear.helmet
      ? `${Math.ceil(getGearDur(gear.helmet))}/${ARMOR_SPECS[gear.helmet]?.maxDur ?? gearSum.helmet?.armor ?? 0}`
      : "";
    const vestDur = gear.vest
      ? `${Math.ceil(getGearDur(gear.vest))}/${ARMOR_SPECS[gear.vest]?.maxDur ?? gearSum.vest?.armor ?? 0}`
      : "";
    const armorHudSummary =
      [headDur && `H ${headDur}`, vestDur && `V ${vestDur}`]
        .filter(Boolean)
        .join(" · ") || "0";
    const armorLabel = gearSum.vest
      ? (currentLang === "en" ? gearSum.vest.nameEn : gearSum.vest.nameCs)
      : tr("noArmor");
    const helmLabel = gearSum.helmet
      ? (currentLang === "en" ? gearSum.helmet.nameEn : gearSum.helmet.nameCs)
      : "";
    const medsN = save.bag.filter((a) =>
      ["IFAK", "Tourniquet", "Painkillers"].includes(a.name),
    ).length;
    const ammoN = save.bag.filter((a) => ammoTypes.includes(a.name)).length;
    const fragN = save.bag.filter((a) => a.name === "Frag").length;

    const bodyHtml =
      screen === "workbench"
        ? workbenchHtml()
        : `<section><article>${grid(false)}<p>${tr("clickItemHint")}</p></article>
<article>${grid(true)}<div class=kit id=openWbFromKit title="${currentLang === "en" ? "Open 3D Workbench" : "Otevřít 3D Zbraňovou dílnu"}">${icon(primary())}<small>${tr("primarySidearm")}</small><br><b>${primary()}</b> &nbsp; / &nbsp; PM<br>${armorLabel}${helmLabel ? " + " + helmLabel : ""} (${armorHudSummary}) · ${gearSum.cols}×${gearSum.rows} · ${tr("medsCount")} ×${medsN} · ${tr("ammoCount")} ×${ammoN} · ${tr("fragsCount")} ×${fragN}</div>
<p>${tr("bagHint")}</p></article>
<article>${trader()}</article></section>`;

    main.innerHTML = `<header><i>Ⅲ</i> SEVER <em>17</em><small> / &nbsp; ${tr("hideoutTitle")}</small><button id=tabTrader class="${screen === "trader" ? "on" : ""}">${currentLang === "en" ? "Trader & Stash" : "Obchodník & Sklad"}</button><button id=tabWb class="${screen === "workbench" ? "on" : ""}">${currentLang === "en" ? "Workbench & Gear" : "Dílna & Výstroj"}</button><button id=back>${tr("backMain")}</button><button id=jobs class="${ready.length ? "ready" : ""}">◆ ${tr("contracts")} · ${save.jobs ?? 0}${ready.length ? ` (+${ready.length} ${tr("readyShort")})` : ""}</button><button id=upgrades class="${canUp ? "ready" : ""}">▲ ${tr("upgradesBtn")} · ${upLevelSum}/6</button><strong>₽ ${save.cash.toLocaleString("cs")}</strong><button id=config>⚙ &nbsp; ${tr("settingsAndControls")}</button></header>
${bodyHtml}
<footer><div><b>${banner || tr("defaultBanner")}</b><p>${siteLabel(currentSite().name)} · ${tr("footerMission", { reward: currentSite().reward.toLocaleString("cs") })}</p></div>
${ready.length ? `<button id=claimNow class=claimBtn>${tr("turnInBtn", { reward: readyReward.toLocaleString("cs") })}</button>` : ""}
${repairCost > 0 ? `<button id=repairArmor class="${save.cash >= repairCost ? "ready" : ""}" ${save.cash < repairCost ? "disabled" : ""}>🔧 ${tr("repairArmorBtn", { cost: repairCost.toLocaleString("cs") })}</button>` : ""}
<button id=timeMode class="${save.night ? "night" : ""}">${save.night ? tr("nightMode") : tr("dayMode")}</button>
<button id=q>${tr("graphics")} · ${save.high ? tr("high") : tr("medium")}</button>
<button id=start>${tr("deploy")}</button></footer>`;

    for (const id of [
      "tabTrader",
      "tabWb",
      "jobs",
      "upgrades",
      "back",
      "timeMode",
      "q",
      "start",
      "config",
      "claimNow",
      "repairArmor",
    ]) {
      const btn = document.getElementById(id);
      if (!btn) continue;
      btn.onclick = () => {
        if (id === "tabTrader") {
          screen = "trader";
          stopWorkbench3D();
          return show();
        }
        if (id === "tabWb") {
          screen = "workbench";
          return show();
        }
        if (id === "jobs") return openJobs();
        if (id === "upgrades") return openUpgrades();
        if (id === "back") {
          stopWorkbench3D();
          return back();
        }
        if (id === "start") {
          stopWorkbench3D();
          return start();
        }
        if (id === "config") return openConfig();
        if (id === "claimNow" && ready.length) {
          const reward = claimContract(ready[0]);
          if (reward > 0)
            banner = tr("contractTurnedIn", {
              reward: reward.toLocaleString("cs"),
            });
          show();
          return;
        }
        if (id === "repairArmor" && repairCost > 0 && repairAllGear()) {
          banner = tr("repairDone", { cost: repairCost.toLocaleString("cs") });
          show();
          return;
        }
        if (id === "timeMode") save.night = !save.night;
        if (id === "q") save.high = !save.high;
        persist();
        show();
      };
    }
    if (screen === "workbench") {
      bindWorkbench(show);
    } else {
      stopWorkbench3D();
      const kitEl = document.getElementById("openWbFromKit");
      if (kitEl) {
        kitEl.style.cursor = "pointer";
        kitEl.onclick = () => {
          screen = "workbench";
          show();
        };
      }
      bindShop(show);
      bindGrid(false, show);
      const sortBtn = document.getElementById("sortStash");
      if (sortBtn)
        sortBtn.onclick = () => {
          if (sortGrid(save.stash, 10, 10)) {
            persist();
            show();
          }
        };
    }
  }
  show();
}
