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
import { med, syncPlayerArmor } from "../gameplay/MedicalSystem";
import { icon, itemLabel, closeActions } from "./InventoryUI";
import { currentLang, tr } from "./I18n";

export function resetWear() {
  syncPlayerArmor();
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
        const ok = gear
          ? setEquippedGear(gear.slot, next, source)
          : setWeaponMod(guns[gun.id], WEAPON_MODS[id].slot, next, source);
        if (!ok) {
          document.getElementById("fieldError")!.textContent = tr("noSpace");
          return;
        }
        if (action === "drop") {
          if (gear && save.gearDur) delete save.gearDur[gear.id];
          discard(gear?.lootName ?? id);
        }
        syncPlayerArmor();
        equip(gun.id !== 0);
        refresh();
      };
    });
}
