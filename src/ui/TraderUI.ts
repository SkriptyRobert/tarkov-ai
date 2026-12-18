import { offers, exchange } from "../gameplay/Exchange";
import {
  ammoTypes,
  label,
  catalog,
  put,
  guns,
} from "../gameplay/GridInventory";
import {
  save,
  persist,
  primary,
  bagCols,
  bagRows,
  getLoadout,
  available,
  compatibleMod,
  setWeaponMod,
  setEquippedGear,
  effectiveGear,
} from "../gameplay/GameState";
import {
  WEAPON_MODS,
  MOD_LIST,
  GEAR_DEFS,
  GEAR_LIST,
} from "../gameplay/ModularData";
import { icon, itemLabel, main } from "./InventoryUI";
import { AMMO_SPECS } from "../gameplay/CombatMath";
import { arsenal } from "../gameplay/Arsenal";
import { currentLang, tr } from "./I18n";

let tab = 2,
  feedback = "";

const infoCs: Record<string, string> = {
  IFAK: "Obnoví zdraví • klávesa 5",
  Tourniquet: "Zastaví krvácení • klávesa 4",
  Painkillers: "Potlačí bolest • klávesa 6",
  NVG: "Noční vidění • klávesa N",
  Frag: "Tříštivý granát • klávesa H",
  AP: "Průbojné střelivo 5.45×39 (Pen 48)",
  PM: "Taktická pistole (záložní [2]) · 9×18: SP / PM / PBM",
  M4A1: "Modulární karabina AR-15 · 5.45×39: HP / PS / BP",
  AKM: "Těžká útočná puška · 5.45×39: HP / PS / BP",
  "AK-74M": "Útočná puška · 5.45×39: HP / PS / BP",
  M870: "Opakovací brokovnice · 12g: Buckshot / Slug / AP-20",
  MP5: "Kompaktní samopal · 9×19: HP / PST / AP",
  Rys: "Taktický samopal Vector · 9×19: HP / PST / AP",
  Struna: "Poloautomatická puška · 5.45×39: HP / PS / BP",
  Vulkán: "Lehký kulomet M249 · 5.45×39: HP / PS / BP",
  VSS: "Tichá puška s tlumičem · 5.45×39: HP / PS / BP",
  SVD: "Odstřelovací puška · 5.45×39: HP / PS / BP",
};

const infoEn: Record<string, string> = {
  IFAK: "Restores health • key 5",
  Tourniquet: "Stops bleeding • key 4",
  Painkillers: "Relieves pain • key 6",
  NVG: "Night vision • key N",
  Frag: "Frag grenade • key H",
  AP: "Armor-piercing ammo 5.45×39 (Pen 48)",
  PM: "Tactical pistol (sidearm [2]) · 9×18: SP / PM / PBM",
  M4A1: "Modular AR-15 carbine · 5.45×39: HP / PS / BP",
  AKM: "Heavy assault rifle · 5.45×39: HP / PS / BP",
  "AK-74M": "Assault rifle · 5.45×39: HP / PS / BP",
  M870: "Pump shotgun · 12g: Buckshot / Slug / AP-20",
  MP5: "Compact SMG · 9×19: HP / PST / AP",
  Rys: "Tactical SMG Vector · 9×19: HP / PST / AP",
  Struna: "Semi-auto battle rifle · 5.45×39: HP / PS / BP",
  Vulkán: "Light machine gun M249 · 5.45×39: HP / PS / BP",
  VSS: "Integrally suppressed rifle · 5.45×39: HP / PS / BP",
  SVD: "Marksman rifle · 5.45×39: HP / PS / BP",
};

export function trader() {
  const isEn = currentLang === "en";
  const categories = isEn
    ? ["Meds", "Ammo", "Weapons", "Gear & Armor", "Mods", "Barter"]
    : ["Léčení", "Munice", "Zbraně", "Výstroj", "Doplňky", "Směna"];
  const info = isEn ? infoEn : infoCs;
  const gun = primary();
  const lo = getLoadout(gun);
  const gear = effectiveGear();

  const items: string[] =
    [
      ["IFAK", "Tourniquet", "Painkillers"],
      [...ammoTypes, "Frag"],
      [
        "M4A1",
        "AKM",
        "AK-74M",
        "M870",
        "MP5",
        "SVD",
        "VSS",
        "Struna",
        "Vulkán",
        "Rys",
        "PM",
      ],
      [...GEAR_LIST.map((g) => g.id), "NVG"],
      MOD_LIST.filter((m) => compatibleMod(gun, m.slot, m.id)).map(
        (m) => gun + " " + m.id,
      ),
    ][tab] ?? [];

  const getPrice = (n: string) => {
    if (catalog[n] !== undefined) return catalog[n];
    if (GEAR_DEFS[n]) return GEAR_DEFS[n].price;
    const modId = Object.keys(WEAPON_MODS).find((k) => n.endsWith(" " + k));
    if (modId) return WEAPON_MODS[modId].price;
    return 2000;
  };

  return `<h3>${tr("trader")} <small>${tab === 4 ? tr("forGun") + " " + gun : tab === 3 ? (isEn ? "Helmets, Vests & Packs auto-equip" : "Helmy, vesty a batohy se ihned nasadí") : tr("buyToStash")}</small></h3><nav>${categories.map((s, i) => "<button data-tab=" + i + ' class="' + (tab === i ? "on" : "") + '">' + s + "</button>").join("")}</nav>
<div class=shop>${
    tab === 5
      ? offers
          .map((offer, i) => {
            const locked = (save.jobs ?? 0) < offer.jobs;
            return (
              '<button data-exchange="' +
              i +
              '" ' +
              (locked ? "disabled" : "") +
              ">" +
              icon(offer.item) +
              "<div>" +
              label(offer.item) +
              "<small>" +
              offer.needs
                .map(
                  (n) =>
                    (save.stash.some((a) => a.name === n) ? "✓ " : "") +
                    label(n),
                )
                .join(" + ") +
              "</small></div><b>" +
              (locked ? "◆ " + offer.jobs : tr("barter")) +
              "</b></button>"
            );
          })
          .join("")
      : ""
  }${items
    .map((n) => {
      const price = getPrice(n);
      const gdef = GEAR_DEFS[n];
      const modId = Object.keys(WEAPON_MODS).find((k) => n.endsWith(" " + k));
      const mdef = modId ? WEAPON_MODS[modId] : undefined;
      const isModOwned = !!(mdef && available(mdef.id));
      const isModEquipped = !!(mdef && lo[mdef.slot] === mdef.id);
      const isGearOwned = !!(gdef && available(gdef.lootName));
      const isGearEquipped = !!(gdef && gear[gdef.slot] === gdef.id);
      const isGunOwned =
        guns.includes(n) &&
        (n === "PM" ||
          save.bag.some((a) => a.name === n) ||
          save.stash.some((a) => a.name === n));
      const isGunPrimary = n === gun;

      const ammoSpec = AMMO_SPECS[n];
      const compatibleGuns = ammoSpec
        ? arsenal
            .filter((w) => w.ammo.includes(n))
            .map((w) => w.name)
            .join(", ")
        : "";
      const roleNote = ammoSpec
        ? ammoSpec.tier === "flesh"
          ? isEn
            ? "Unarmored limbs/flesh · no armor pen"
            : "Tělo/končetiny · bez průrazu"
          : ammoSpec.tier === "ap"
            ? isEn
              ? "Pierces Lv 2–3 armor"
              : "Průbojné proti Lv 2–3"
            : isEn
              ? "Balanced vs Lv 1–2"
              : "Univerzální proti Lv 1–2"
        : "";
      const pelletTag =
        ammoSpec?.pelletCount === 9
          ? isEn
            ? "9 pellets · "
            : "9 broků · "
          : ammoSpec?.pelletCount === 1
            ? isEn
              ? "Slug · "
              : "Jednotná střela · "
            : "";
      const ammoDesc = ammoSpec
        ? `${pelletTag}Pen ${ammoSpec.pen} · ${ammoSpec.hpMult.toFixed(2)}× HP · ${roleNote} · [${compatibleGuns}]`
        : undefined;

      const sub = mdef
        ? isEn
          ? mdef.descEn
          : mdef.descCs
        : gdef
          ? isEn
            ? gdef.descEn
            : gdef.descCs
          : ammoDesc || info[n] || (tab === 1 ? tr("oneMag") : tr("permMod"));

      const rightBadge =
        isModEquipped || isGearEquipped || isGunPrimary
          ? tr("equipped")
          : isModOwned || isGearOwned
            ? isEn
              ? "EQUIP"
              : "NASADIT"
            : isGunOwned
              ? isEn
                ? "OWNED · ₽ " + price.toLocaleString("cs")
                : "VE SKLADU · ₽ " + price.toLocaleString("cs")
              : price === 0
                ? isEn
                  ? "OWNED"
                  : "VE VÝBAVĚ"
                : "₽ " + price.toLocaleString("cs");

      const disabled =
        isModEquipped ||
        isGearEquipped ||
        n === "PM" ||
        (!isModOwned && !isGearOwned && save.cash < price);

      return `<button data-buy="${n}" class="${isModEquipped || isGearEquipped || isGunPrimary ? "on" : ""}" ${disabled ? "disabled" : ""}>${icon(n)}<div>${itemLabel(n)}<small>${sub}</small></div><b>${rightBadge}</b></button>`;
    })
    .join("")}
<p>${tab === 5 ? tr("barterHint") : tab === 4 ? tr("modsHint") : tab === 1 ? tr("ammoHint") : tr("buyHint")}</p><p class=feedback>${feedback}</p></div>`;
}

export function bindShop(refresh: () => void) {
  main.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        tab = +b.dataset.tab!;
        feedback = "";
        refresh();
      }),
  );
  main.querySelectorAll<HTMLButtonElement>("[data-exchange]").forEach(
    (b) =>
      (b.onclick = () => {
        feedback = exchange(+b.dataset.exchange!)
          ? tr("barterOk")
          : tr("barterFail");
        refresh();
      }),
  );
  main.querySelectorAll<HTMLButtonElement>("[data-buy]").forEach(
    (b) =>
      (b.onclick = () => {
        const n = b.dataset.buy!;
        const gdef = GEAR_DEFS[n];
        const modId = Object.keys(WEAPON_MODS).find((k) => n.endsWith(" " + k));
        const mdef = modId ? WEAPON_MODS[modId] : undefined;

        if (mdef || gdef) {
          const before = save.cash;
          const ok = mdef
            ? setWeaponMod(primary(), mdef.slot, mdef.id, "buy")
            : setEquippedGear(gdef.slot, gdef.id, "buy");
          feedback = ok
            ? "✓ " +
              itemLabel(n) +
              (before > save.cash ? " · −" + (before - save.cash) + " ₽" : "")
            : tr("noSpace");
          refresh();
          return;
        }

        const price = catalog[n] ?? 0;
        if (save.cash < price) return;
        if (guns.includes(n)) {
          // Put bought weapon into backpack directly if possible so it equips immediately!
          if (put(save.bag, bagCols(), n, bagRows())) {
            save.selected = n;
          } else if (!put(save.stash, 10, n, 10)) {
            feedback = tr("stashFull");
            refresh();
            return;
          }
        } else if (!put(save.stash, 10, n, 10)) {
          feedback = tr("stashFull");
          refresh();
          return;
        }
        save.cash -= price;
        feedback = "✓ " + label(n) + "  ·  −" + price + " ₽";
        persist();
        refresh();
      }),
  );
}
