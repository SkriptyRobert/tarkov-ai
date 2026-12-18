import {
  currentSite,
  contract,
  claimableContracts,
  claimContract,
} from "../gameplay/Contracts";
import { sites } from "../world/Sites";
import { label, ammoTypes } from "../gameplay/GridInventory";
import { main, grid, bindGrid, icon, hud } from "./InventoryUI";
import { save, primary, persist } from "../gameplay/GameState";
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
import { settings, bindSettings, helpHtml } from "./Settings";
import { siteLabel, tr } from "./I18n";

export function hideout(
  start: () => void,
  result = "",
  back: () => void = () => location.reload(),
) {
  hud.innerHTML = "";
  main.className = "home";
  let banner = result;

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
    const armor =
      save.bag
        .filter((a) => a.name.startsWith("Armor"))
        .sort((a, b) => b.name.length - a.name.length)[0]?.name || "";
    const medsN = save.bag.filter((a) =>
      ["IFAK", "Tourniquet", "Painkillers"].includes(a.name),
    ).length;
    const ammoN = save.bag.filter((a) => ammoTypes.includes(a.name)).length;
    const fragN = save.bag.filter((a) => a.name === "Frag").length;

    main.innerHTML = `<header><i>Ⅲ</i> SEVER <em>17</em><small> / &nbsp; ${tr("hideoutTitle")}</small><button id=back>${tr("backMain")}</button><button id=jobs class="${ready.length ? "ready" : ""}">◆ ${tr("contracts")} · ${save.jobs ?? 0}${ready.length ? ` (+${ready.length} ${tr("readyShort")})` : ""}</button><button id=upgrades class="${canUp ? "ready" : ""}">▲ ${tr("upgradesBtn")} · ${upLevelSum}/6</button><strong>₽ ${save.cash.toLocaleString("cs")}</strong><button id=config>⚙ &nbsp; ${tr("settingsAndControls")}</button></header>
<section><article>${grid(false)}<p>${tr("clickItemHint")}</p></article>
<article>${grid(true)}<div class=kit>${icon(primary())}<small>${tr("primarySidearm")}</small><br><b>${primary()}</b> &nbsp; / &nbsp; PM<br>${armor ? label(armor) : tr("noArmor")} · ${tr("medsCount")} ×${medsN} · ${tr("ammoCount")} ×${ammoN} · ${tr("fragsCount")} ×${fragN}</div>
<p>${tr("bagHint")}</p></article>
<article>${trader()}</article></section>
<footer><div><b>${banner || tr("defaultBanner")}</b><p>${siteLabel(currentSite().name)} · ${tr("footerMission", { reward: currentSite().reward.toLocaleString("cs") })}</p></div>
${ready.length ? `<button id=claimNow class=claimBtn>${tr("turnInBtn", { reward: readyReward.toLocaleString("cs") })}</button>` : ""}
<button id=timeMode class="${save.night ? "night" : ""}">${save.night ? tr("nightMode") : tr("dayMode")}</button>
<button id=q>${tr("graphics")} · ${save.high ? tr("high") : tr("medium")}</button>
<button id=start>${tr("deploy")}</button></footer>`;

    for (const id of [
      "jobs",
      "upgrades",
      "back",
      "timeMode",
      "q",
      "start",
      "config",
      "claimNow",
    ]) {
      const btn = document.getElementById(id);
      if (!btn) continue;
      btn.onclick = () => {
        if (id === "jobs") return openJobs();
        if (id === "upgrades") return openUpgrades();
        if (id === "back") return back();
        if (id === "start") return start();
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
        if (id === "timeMode") save.night = !save.night;
        if (id === "q") save.high = !save.high;
        persist();
        show();
      };
    }
    bindShop(show);
    bindGrid(false, show);
  }
  show();
}
