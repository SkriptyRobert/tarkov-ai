import { currentSite, contract } from "../gameplay/Contracts";
import { sites } from "../world/Sites";
import { label, ammoTypes } from "../gameplay/GridInventory";
import { main, grid, bindGrid, icon, hud } from "./InventoryUI";
import { save, primary, persist } from "../gameplay/GameState";
import { trader, bindShop } from "./TraderUI";
import { settings, bindSettings, help } from "./Settings";
export function hideout(
  start: () => void,
  result = "",
  back: () => void = () => location.reload(),
) {
  hud.innerHTML = "";
  main.className = "home";
  function show() {
    main.innerHTML = `<header><i>Ⅲ</i> SEVER <em>17</em><small> / &nbsp; ÚKRYT</small><button id=back>← Hlavní menu</button><button id=jobs>◆ Zakázky · ${save.jobs ?? 0}</button><strong>₽ ${save.cash.toLocaleString("cs")}</strong><button id=config>⚙ &nbsp; Nastavení a ovládání</button></header>
<section><article>${grid(false)}<p><b>Klikni na věc</b> → přesunout nebo prodat</p></article>
<article>${grid(true)}<div class=kit>${icon(primary())}<small>HLAVNÍ / ZÁLOŽNÍ</small><br><b>${primary()}</b> &nbsp; / &nbsp; PM<br>${label(save.bag.filter((a) => a.name.startsWith("Armor")).sort((a, b) => b.name.length - a.name.length)[0]?.name || "Bez vesty")} · Léčení ×${save.bag.filter((a) => ["IFAK", "Tourniquet", "Painkillers"].includes(a.name)).length} · Munice ×${save.bag.filter((a) => ammoTypes.includes(a.name)).length}</div>
<p>Přetáhni sem výbavu ze skladu.<br>R při tažení otočí předmět.<br>Nouzová výbava · PM a škrtidlo.</p></article>
<article>${trader()}</article></section>
<footer><div><b>${result || "KARSK  /  PRŮMYSLOVÝ AREÁL"}</b><p>${currentSite().name} · Vynes kurýrní kufr za ${currentSite().reward.toLocaleString("cs")} ₽ &nbsp; / &nbsp; M · mapa</p></div>
<button id=q>Grafika · ${save.high ? "Vysoká" : "Střední"}</button>
<button id=start>NASADIT DO RAIDU &nbsp; ↗</button></footer>`;
    for (let id of ["jobs", "back", "q", "start", "config"])
      document.getElementById(id)!.onclick = () => {
        if (id === "jobs") {
          const dialog = document.createElement("dialog");
          dialog.className = "jobs";
          dialog.innerHTML =
            "<small>KARSK &nbsp; / &nbsp; KURÝRNÍ SLUŽBA</small><h2>Vyber zakázku</h2><p>Zapni v hale generátor a otevři trezor. Vezmi kufr a vydej se k zelenému kouři.<br>Po evakuaci dostaneš odměnu. Ostatní kořist zůstane tobě.</p>" +
            sites
              .map(
                (s, i) =>
                  '<button data-site="' +
                  i +
                  '" class="' +
                  (contract() === i ? "on" : "") +
                  '"><b>0' +
                  (i + 1) +
                  " &nbsp; " +
                  s.name +
                  "</b> · " +
                  s.loot +
                  "<strong>+" +
                  s.reward.toLocaleString("cs") +
                  " ₽</strong></button>",
              )
              .join("") +
            "<button id=cancelJob>Zpět</button>";
          main.append(dialog);
          dialog.showModal();
          dialog.onclose = () => dialog.remove();
          dialog.onclick = (e) => {
            const b = (e.target as HTMLElement).closest("button");
            if (!b) return;
            if (b.dataset.site !== undefined) {
              save.contract = +b.dataset.site;
              persist();
            }
            dialog.close();
            show();
          };
          return;
        }
        if (id === "back") return back();
        if (id === "start") return start();
        if (id === "config") {
          let dialog = document.createElement("dialog");
          dialog.innerHTML =
            "<h2>Nastavení a ovládání</h2>" +
            settings() +
            help +
            "<button>Zavřít</button>";
          main.append(dialog);
          dialog.showModal();
          bindSettings();
          dialog.querySelector("button")!.onclick = () => dialog.close();
          dialog.onclose = () => dialog.remove();
          return;
        }
        if (id === "q") save.high = !save.high;

        persist();
        show();
      };
    bindShop(show);
    bindGrid(false, show);
  }
  show();
}
