import {
  compatibleMod,
  effectiveGear,
  getLoadout,
  primary,
  save,
  setEquippedGear,
  setWeaponMod,
} from "../gameplay/GameState";
import {
  GEAR_DEFS,
  WEAPON_MODS,
  gearByLootName,
} from "../gameplay/ModularData";
import { discard } from "../gameplay/Discard";
import { equip, gun } from "../gameplay/WeaponSystem";
import { guns } from "../gameplay/GridInventory";
import { med } from "../gameplay/MedicalSystem";
import { icon, itemLabel, closeActions } from "./InventoryUI";
import { currentLang, tr } from "./I18n";

// Keep accumulated wear when the player takes off and puts back on the same kit.
const wear = new Map<string, number>();
export function resetWear() {
  wear.clear();
}
function protection() {
  let total = 0;
  for (const id of [save.gear?.vest, save.gear?.helmet])
    if (id) total += Math.max(0, GEAR_DEFS[id].armor - (wear.get(id) ?? 0));
  return total;
}
function recordWear() {
  let damage = Math.max(0, protection() - med.armor);
  for (const id of [save.gear?.vest, save.gear?.helmet]) {
    if (!id) continue;
    const lost = wear.get(id) ?? 0;
    const hit = Math.min(damage, GEAR_DEFS[id].armor - lost);
    wear.set(id, lost + hit);
    damage -= hit;
  }
}
export function equipmentHtml() {
  const en = currentLang === "en",
    name = guns[gun.id];
  const installed = [
    ...Object.values(effectiveGear()),
    ...Object.values(getLoadout(name)),
  ].filter(Boolean);
  const loose = [
    ...new Set(save.bag.map((i) => gearByLootName(i.name)?.id ?? i.name)),
  ].filter(
    (id) =>
      !installed.includes(id) &&
      (GEAR_DEFS[id] ||
        (WEAPON_MODS[id] && compatibleMod(name, WEAPON_MODS[id].slot, id))),
  );
  function row(id: string, mounted: boolean) {
    return `<div class="fieldRow" data-part="${id}">${icon(id)}<span>${itemLabel(id)}</span>
      ${
        mounted
          ? `<button data-action="remove">${en ? "Stow" : "Sundat"}</button><button data-action="drop">${en ? "Drop" : "Zahodit"}</button>`
          : `<button data-action="mount">${en ? "Equip" : "Nasadit"}</button>`
      }</div>`;
  }
  return `<div class="fieldKit"><h3>${en ? "Equipped" : "Nasazeno"} · ${name} <small>◈ ${Math.ceil(med.armor)}</small></h3>
    ${primary() !== "PM" ? `<button id="switchKit">${en ? "Switch to" : "Přepnout na"} ${gun.id === 0 ? primary() : "PM"}</button>` : ""}
    ${installed.map((id) => row(id, true)).join("")}
    <h3>${en ? "Compatible in bag" : "K nasazení z batohu"}</h3>
    ${loose.map((id) => row(id, false)).join("") || "—"}<p id="fieldError" role="status"></p></div>`;
}
export function bindEquipment(refresh: () => void) {
  const toggle = document.getElementById("switchKit");
  if (toggle)
    toggle.onclick = () => {
      closeActions();
      equip(gun.id === 0);
      refresh();
    };
  document
    .querySelectorAll<HTMLButtonElement>(".fieldRow button")
    .forEach((button) => {
      button.onclick = () => {
        closeActions();
        const id = button.closest<HTMLElement>("[data-part]")!.dataset.part!;
        const gear = GEAR_DEFS[id],
          action = button.dataset.action;
        const source = action === "drop" ? "drop" : "raid",
          next = action === "mount" ? id : "";
        recordWear();
        const ok = gear
          ? setEquippedGear(gear.slot, next, source)
          : setWeaponMod(guns[gun.id], WEAPON_MODS[id].slot, next, source);
        if (!ok) {
          document.getElementById("fieldError")!.textContent = tr("noSpace");
          return;
        }
        if (action === "drop") discard(gear?.lootName ?? id);
        med.armor = protection();
        equip(gun.id !== 0);
        refresh();
      };
    });
}
