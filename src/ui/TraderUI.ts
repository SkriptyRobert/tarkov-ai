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
import { currentLang, tr } from "./I18n";

let tab = 2,
  feedback = "";

const infoCs: Record<string, string> = {
  IFAK: "Obnoví zdraví • 5",
  Tourniquet: "Zastaví krvácení • 4",
  Painkillers: "Potlačí bolest • 6",
  NVG: "Noční vidění • N",
  Frag: "Granát • H",
  AP: "Munice pro celou výpravu",
  PM: "Taktická pistole (záložní 2)",
  M4A1: "Modulární karabina AR-15 / M4",
  AKM: "Těžká útočná puška 7.62",
  "AK-74M": "Útočná puška 5.45",
  M870: "Opakovací brokovnice 12g",
  MP5: "Kompaktní samopal",
  Rys: "Taktický samopal Vector",
  Struna: "Bojová puška SCAR-H",
  Vulkán: "Lehký kulomet M249",
  VSS: "Tichá puška s tlumičem",
  SVD: "Odstřelovací puška Marksman",
};

const infoEn: Record<string, string> = {
  IFAK: "Restores health • 5",
  Tourniquet: "Stops bleeding • 4",
  Painkillers: "Relieves pain • 6",
  NVG: "Night vision • N",
  Frag: "Frag grenade • H",
  AP: "Armor-piercing ammo for whole raid",
  PM: "Tactical pistol (sidearm 2)",
  M4A1: "Modular AR-15 / M4 carbine",
  AKM: "Heavy assault rifle 7.62",
  "AK-74M": "Assault rifle 5.45",
  M870: "Pump shotgun 12g",
  MP5: "Compact SMG",
  Rys: "Tactical SMG Vector",
  Struna: "Battle rifle SCAR-H",
  Vulkán: "Light machine gun M249",
  VSS: "Integrally suppressed rifle",
  SVD: "Marksman precision rifle",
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
      ["M4A1", "AKM", "AK-74M", "M870", "MP5", "SVD", "VSS", "Struna", "Vulkán", "Rys", "PM"],
      [...GEAR_LIST.map((g) => g.id), "NVG"],
      MOD_LIST.filter(
        (m) =>
          !(
            (gun === "VSS" && m.slot === "muzzle") ||
            (gun === "PM" && m.slot === "stock")
          ),
      ).map((m) => gun + " " + m.id),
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
      const isModOwned = !!(mdef && save.mods.includes(n));
      const isModEquipped = !!(mdef && lo[mdef.slot] === mdef.id);
      const isGearOwned = !!(
        gdef &&
        ((save.ownedGear ?? []).includes(gdef.id) ||
          save.bag.some((a) => a.name === gdef.lootName) ||
          save.stash.some((a) => a.name === gdef.lootName))
      );
      const isGearEquipped = !!(gdef && gear[gdef.slot] === gdef.id);
      const isGunOwned =
        guns.includes(n) &&
        (n === "PM" ||
          save.bag.some((a) => a.name === n) ||
          save.stash.some((a) => a.name === n));
      const isGunPrimary = n === gun;

      const sub = mdef
        ? isEn
          ? mdef.descEn
          : mdef.descCs
        : gdef
          ? isEn
            ? gdef.descEn
            : gdef.descCs
          : info[n] || (tab === 1 ? tr("oneMag") : tr("permMod"));

      const rightBadge = isModEquipped || isGearEquipped || isGunPrimary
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
        (n === "PM") ||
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

        if (mdef) {
          if (!save.mods.includes(n)) {
            if (save.cash < mdef.price) return;
            save.cash -= mdef.price;
            save.mods.push(n);
            feedback = "✓ " + itemLabel(n) + " · −" + mdef.price + " ₽";
          } else {
            feedback = "✓ " + itemLabel(n);
          }
          setWeaponMod(primary(), mdef.slot, mdef.id);
          persist();
          refresh();
          return;
        }

        if (gdef) {
          const owned =
            (save.ownedGear ?? []).includes(gdef.id) ||
            save.bag.some((a) => a.name === gdef.lootName) ||
            save.stash.some((a) => a.name === gdef.lootName);
          if (!owned) {
            if (save.cash < gdef.price) return;
            save.cash -= gdef.price;
            (save.ownedGear ??= []).push(gdef.id);
            feedback = "✓ " + itemLabel(n) + " · −" + gdef.price + " ₽";
          } else {
            feedback = "✓ " + itemLabel(n);
          }
          if (gdef.slot === "pack" && gdef.cols && gdef.rows) {
            const keep: typeof save.bag = [];
            for (const item of save.bag) {
              if (!put(keep, gdef.cols, item.name, gdef.rows)) {
                put(save.stash, 10, item.name, 10);
              }
            }
            save.bag = keep;
          }
          setEquippedGear(gdef.slot, gdef.id);
          persist();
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
