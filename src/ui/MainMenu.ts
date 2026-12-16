import { main, hud, closeActions } from "./InventoryUI";
import { settings, bindSettings, helpHtml, prefs } from "./Settings";
import { save, persist } from "../gameplay/GameState";
import { setLanguage, tr } from "./I18n";

export function titleScreen(
  start: () => void,
  resize: (high: boolean) => void,
) {
  closeActions();
  hud.innerHTML = "";
  main.className = "title";
  function screen(tab = "") {
    main.innerHTML = `<div class="frame ${tab ? "reading" : ""}"><div class="station"><span aria-hidden="true">◢ ◢ ◢</span> ${tr("stationBanner")}<b>SU — 017</b></div>
 <div class="print" aria-hidden="true"></div>
 <div class="titleContent">
 <small>${tr("sectorTag")}</small>
 <h1>SEVER<em>17</em></h1>
 ${
   !tab
     ? `<div class="menuList"><button id="enter">${tr("play")} <span>${tr("hideoutTag")}</span></button>
 <button id="options">${tr("settingsBtn")}</button>
 <button id="controls">${tr("controlsBtn")}</button>
 <button id="langToggle">${tr("language")} <span>${prefs.lang.toUpperCase()}</span></button></div>`
     : `<div class="sub"><h2>${tab === "options" ? tr("settingsTitle") : tr("controlsTitle")}</h2>${tab === "options" ? settings() + '<button id="graphics">' + tr("graphics") + " · " + (save.high ? tr("high") : tr("medium")) + "</button>" : helpHtml()}<button id="back">${tr("backMain")}</button></div>`
 }
 </div><div class="frameBottom">${tr("mainMenuFoot")}</div></div>`;
    const bind = (id: string, fn: () => void) => {
      const b = document.getElementById(id);
      if (b) b.onclick = fn;
    };
    bind("enter", start);
    bind("back", () => screen());
    bind("options", () => screen("options"));
    bind("controls", () => screen("controls"));
    bind("langToggle", () => {
      prefs.lang = prefs.lang === "cs" ? "en" : "cs";
      setLanguage(prefs.lang);
      localStorage.severControls = JSON.stringify(prefs);
      screen();
    });
    if (tab === "options") {
      bindSettings(() => screen(tab));
      bind("graphics", () => {
        save.high = !save.high;
        persist();
        resize(save.high);
        screen(tab);
      });
    }
  }
  screen();
}
