import { currentSite, objective } from "../gameplay/Contracts";
import { prefs } from "./Settings";
import { hud } from "./InventoryUI";
import { med } from "../gameplay/MedicalSystem";
import { gun, spare } from "../gameplay/WeaponSystem";
import { player, p } from "../gameplay/PlayerController";
import { guns } from "../gameplay/GridInventory";
import { save } from "../gameplay/GameState";
import { exits } from "../world/MapBuilder";
import { exitName, siteLabel, tr } from "./I18n";

let hitUntil = 0;
let hitKind: "hit" | "head" | "kill" = "hit";
export function triggerHitMarker(kind: "hit" | "head" | "kill") {
  hitKind = kind;
  hitUntil = performance.now() + (kind === "kill" ? 210 : 140);
}

const scope = `<div class="scope"><svg viewBox="-200 -200 400 400" aria-hidden="true">
<g fill="none" stroke="#131714">
<path stroke-width=".66" d="M-200 0H-5M5 0H200M0 -200V-5M0 5V200"/>
<path stroke-width="2.6" d="M-200 0H-100M100 0H200M0 100V200"/>
<path stroke-width=".76" d="M-70 -4v8M-50 -3v6M-30 -2v4M30 -2v4M50 -3v6M70 -4v8M-3 27h6M-4 47h8M-6 67h12"/>
<circle r="1.25" fill="#ed4524" stroke-width=".32"/></g></svg></div>`;

export function display(note: string, progress: number) {
  const a = (360 - (Math.round((player.yaw * 180) / Math.PI) % 360)) % 360;
  const frags = save.bag.filter((item) => item.name === "Frag").length;
const hitHtml =
  performance.now() < hitUntil
    ? `<div class="hitmark ${hitKind}"><svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M-12 -12L-5 -5M12 -12L5 -5M-12 12L-5 5M12 12L5 5"/></svg></div>`
    : "";
const armorHud = `${med.headMax ? `H:${Math.ceil(med.headArmor)}` : ""}${med.headMax && med.vestMax ? " " : ""}${med.vestMax ? `V:${Math.ceil(med.vestArmor)}` : !med.headMax ? Math.ceil(med.armor) : ""}`;
const markup = `${gun.magnified && gun.ads >= 0.86 ? scope : ""}${hitHtml}
${gun.ads < 0.1 ? "<div class=point></div>" : ""}<div class=compass>${["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(a / 45) % 8]} &nbsp; ${String(a).padStart(3, "0")}°</div>
<div class=mission>${tr("evacNorth")} ${exits.map((e, i) => (e.visible ? "<p>" + exitName(i) + " &nbsp; " + Math.ceil(e.position.distanceTo(p)) + " m</p>" : "")).join("")}<div class=task>◆ ${siteLabel(currentSite().name)} · ${Math.round(Math.hypot(currentSite().x - p.x, currentSite().z - p.z))} m<p>${objective()}</p></div></div>
<div class=health>✚ &nbsp; ${Math.ceil(med.hp)} &nbsp; ◈ ${armorHud} <b>${med.bleed ? tr("bleed") : ""}${med.pain && med.relief < 0 ? tr("pain") : ""}</b><meter max=100 value=${Math.round(player.stamina)}></meter><small>${tr("hudBarHint")}</small></div>
${prefs.tips && gun.ads < 0.1 ? `<div class=tips>${tr("hudTipsLine1", { frags })}<br>${tr("hudTipsLine2")}</div>` : ""}<div class=ammo>${guns[gun.id]} &nbsp; ${gun.auto ? "AUTO" : "SEMI"} &nbsp; <strong>${gun.ammo}</strong> / ${spare()} &nbsp; <small>${gun.ammoName} · ${tr("fragBadge")} ×${frags}</small></div>
<div class=note>${note || (med.heal ? tr("healing") : gun.reload ? tr("reloading") : "")}${progress ? "<meter max=1 value=" + progress + "></meter>" : ""}</div>`;
  if (markup !== last || !hud.firstChild) {
    hud.innerHTML = markup;
    last = markup;
  }
}
let last = "";
