import { currentSite, objective } from "../gameplay/Contracts";
import { prefs } from "./Settings";
import { hud } from "./InventoryUI";
import { med } from "../gameplay/MedicalSystem";
import { gun, spare } from "../gameplay/WeaponSystem";
import { player, p } from "../gameplay/PlayerController";
import { guns } from "../gameplay/GridInventory";
import { exits } from "../world/MapBuilder";
const scope = `<div class="scope"><svg viewBox="-200 -200 400 400" aria-hidden="true">
<g fill="none" stroke="#131714">
<path stroke-width=".66" d="M-200 0H-5M5 0H200M0 -200V-5M0 5V200"/>
<path stroke-width="2.6" d="M-200 0H-100M100 0H200M0 100V200"/>
<path stroke-width=".76" d="M-70 -4v8M-50 -3v6M-30 -2v4M30 -2v4M50 -3v6M70 -4v8M-3 27h6M-4 47h8M-6 67h12"/>
<circle r="1.25" fill="#ed4524" stroke-width=".32"/></g></svg></div>`;
export function display(note: string, progress: number) {
  let a = (360 - (Math.round((player.yaw * 180) / Math.PI) % 360)) % 360;
  const markup = `${gun.id === 5 && gun.ads >= 0.86 ? scope : ""}
${gun.ads < 0.1 ? "<div class=point></div>" : ""}<div class=compass>${["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(a / 45) % 8]} &nbsp; ${String(a).padStart(3, "0")}°</div>
<div class=mission>EVAKUACE  /  SEVER ${exits.map((e, i) => (e.visible ? "<p>" + ["Les", "Severní brána", "Kolejiště"][i] + " &nbsp; " + Math.ceil(e.position.distanceTo(p)) + " m</p>" : "")).join("")}<div class=task>◆ ${currentSite().name} · ${Math.round(Math.hypot(currentSite().x - p.x, currentSite().z - p.z))} m<p>${objective()}</p></div></div>
<div class=health>✚ &nbsp; ${Math.ceil(med.hp)} &nbsp; ◈ ${Math.ceil(med.armor)} <b>${med.bleed ? "KRVÁCENÍ " : ""}${med.pain && med.relief < 0 ? "ZLOMENINA" : ""}</b><meter max=100 value=${Math.round(player.stamina)}></meter><small>TAB &nbsp; BATOH &nbsp; / &nbsp; ESC &nbsp; MENU</small></div>
${prefs.tips && gun.ads < 0.1 ? "<div class=tips>M · Mapa &nbsp; F · Prohledat &nbsp; T · Světlo &nbsp; N · NVG<br>4 · Krvácení &nbsp; 5 · Léčba &nbsp; 6 · Bolest</div>" : ""}<div class=ammo>${guns[gun.id]} &nbsp; ${gun.auto ? "AUTO" : "SEMI"} &nbsp; <strong>${gun.ammo}</strong> / ${spare()}${gun.ap ? " AP" : ""}</div>
<div class=note>${note || (med.heal ? "LÉČBA" : gun.reload ? "PŘEBÍJENÍ" : "")}${progress ? "<meter max=1 value=" + progress + "></meter>" : ""}</div>`;
  if (markup !== last || !hud.firstChild) {
    hud.innerHTML = markup;
    last = markup;
  }
}
let last = "";
