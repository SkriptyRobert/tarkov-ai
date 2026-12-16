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

  function show() {
    const ready = claimableContracts();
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

    main.innerHTML = `<header><i>Ⅲ</i> SEVER <em>17</em><small> / &nbsp; ${tr("hideoutTitle")}</small><button id=back>${tr("backMain")}</button><button id=jobs class="${ready.length ? "ready" : ""}">◆ ${tr("contracts")} · ${save.jobs ?? 0}${ready.length ? ` (+${ready.length} ${tr("readyShort")})` : ""}</button><strong>₽ ${save.cash.toLocaleString("cs")}</strong><button id=config>⚙ &nbsp; ${tr("settingsAndControls")}</button></header>
<section><article>${grid(false)}<p>${tr("clickItemHint")}</p></article>
<article>${grid(true)}<div class=kit>${icon(primary())}<small>${tr("primarySidearm")}</small><br><b>${primary()}</b> &nbsp; / &nbsp; PM<br>${armor ? label(armor) : tr("noArmor")} · ${tr("medsCount")} ×${medsN} · ${tr("ammoCount")} ×${ammoN} · ${tr("fragsCount")} ×${fragN}</div>
<p>${tr("bagHint")}</p></article>
<article>${trader()}</article></section>
<footer><div><b>${banner || tr("defaultBanner")}</b><p>${siteLabel(currentSite().name)} · ${tr("footerMission", { reward: currentSite().reward.toLocaleString("cs") })}</p></div>
${ready.length ? `<button id=claimNow class=claimBtn>${tr("turnInBtn", { reward: readyReward.toLocaleString("cs") })}</button>` : ""}
<button id=q>${tr("graphics")} · ${save.high ? tr("high") : tr("medium")}</button>
<button id=start>${tr("deploy")}</button></footer>`;

    for (const id of ["jobs", "back", "q", "start", "config", "claimNow"]) {
      const btn = document.getElementById(id);
      if (!btn) continue;
      btn.onclick = () => {
        if (id === "jobs") return openJobs();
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
