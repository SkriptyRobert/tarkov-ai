import { main, hud, closeActions } from "./InventoryUI";
import { settings, bindSettings, help } from "./Settings";
import { save, persist } from "../gameplay/GameState";
export function titleScreen(
  start: () => void,
  resize: (high: boolean) => void,
) {
  closeActions();
  hud.innerHTML = "";
  main.className = "title";
  function screen(tab = "") {
    main.innerHTML = `<div class="frame"><div class="station"><span></span> KARSK &nbsp; / &nbsp; CELNÍ AREÁL</div>
 <div class="titleContent">
 <small>SLÉVÁRNA &nbsp; // &nbsp; SEKTOR 04</small>
 <h1>SEVER <em>17</em></h1>
 ${
   !tab
     ? `<div class="menuList"><button id="enter">HRÁT <span>ÚKRYT &nbsp; ↗</span></button>
 <button id="options">NASTAVENÍ <span>02</span></button>
 <button id="controls">OVLÁDÁNÍ <span>03</span></button></div>`
     : `<div class="sub"><h2>${tab === "options" ? "Nastavení" : "Ovládání"}</h2>${tab === "options" ? settings() + '<button id="graphics">Grafika · ' + (save.high ? "Vysoká" : "Střední") + "</button>" : help}<button id="back">← Hlavní menu</button></div>`
 }
 </div><div class="frameBottom">HLAVNÍ MENU <span>04 &nbsp; / &nbsp; NAKLÁDACÍ DVŮR</span></div></div>`;
    const bind = (id: string, fn: () => void) => {
      const b = document.getElementById(id);
      if (b) b.onclick = fn;
    };
    bind("enter", start);
    bind("back", () => screen());
    bind("options", () => screen("options"));
    bind("controls", () => screen("controls"));
    if (tab === "options") {
      bindSettings();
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
