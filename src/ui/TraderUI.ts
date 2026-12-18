import { offers, exchange } from "../gameplay/Exchange";
import {
  ammoTypes,
  label,
  catalog,
  put,
  guns,
} from "../gameplay/GridInventory";
import { save, persist, primary } from "../gameplay/GameState";
import { icon, main } from "./InventoryUI";
import { currentLang, tr } from "./I18n";

let tab = 0,
  feedback = "";

const infoCs: Record<string, string> = {
  IFAK: "Obnoví zdraví • 5",
  Tourniquet: "Zastaví krvácení • 4",
  Painkillers: "Potlačí bolest • 6",
  NVG: "Noční vidění • N",
  Frag: "Granát • H",
  AP: "Munice pro celou výpravu",
  "Armor I": "40 bodů ochrany",
  "Armor II": "70 bodů ochrany",
  "Armor III": "100 bodů ochrany",
  Rys: "Kompaktní samopal · 3 × 1",
  Struna: "Poloautomatická karabina",
  Vulkán: "Lehký kulomet · 40 ran",
  MP5: "Lehký samopal",
  M870: "Brokovnice",
  "AK-74M": "Útočná puška",
  AKM: "Těžká útočná puška",
  VSS: "Tichá puška",
  SVD: "Puška s optikou",
};

const infoEn: Record<string, string> = {
  IFAK: "Restores health • 5",
  Tourniquet: "Stops bleeding • 4",
  Painkillers: "Relieves pain • 6",
  NVG: "Night vision • N",
  Frag: "Frag grenade • H",
  AP: "Armor-piercing ammo for whole raid",
  "Armor I": "40 armor points",
  "Armor II": "70 armor points",
  "Armor III": "100 armor points",
  Rys: "Compact SMG · 3 × 1",
  Struna: "Semi-auto carbine",
  Vulkán: "Light machine gun · 40 rds",
  MP5: "Light SMG",
  M870: "Shotgun",
  "AK-74M": "Assault rifle",
  AKM: "Heavy assault rifle",
  VSS: "Suppressed rifle",
  SVD: "Marksman rifle with scope",
};

export function trader() {
  const categories =
    currentLang === "en"
      ? ["Meds", "Ammo", "Weapons", "Armor", "Mods", "Barter"]
      : ["Léčení", "Munice", "Zbraně", "Ochrana", "Doplňky", "Směna"];
  const info = currentLang === "en" ? infoEn : infoCs;
  const gun = primary();
  const items =
    [
      ["IFAK", "Tourniquet", "Painkillers"],
      [...ammoTypes, "Frag"],
      [...guns.slice(6), ...guns.slice(1, 6)],
      ["Armor I", "Armor II", "Armor III", "NVG"],
      ["Optic", "Suppressor", "Extended"]
        .filter(
          (n) =>
            !(
              (gun === "VSS" && n === "Suppressor") ||
              (gun === "SVD" && n === "Optic")
            ),
        )
        .map((n) => gun + " " + n),
    ][tab] ?? [];
  const prices: Record<string, number> = {
    ...catalog,
    [gun + " Optic"]: 2300,
    [gun + " Suppressor"]: 3100,
    [gun + " Extended"]: 1450,
  };
  return `<h3>${tr("trader")} <small>${tab === 4 ? tr("forGun") + " " + gun : tr("buyToStash")}</small></h3><nav>${categories.map((s, i) => "<button data-tab=" + i + ' class="' + (tab === i ? "on" : "") + '">' + s + "</button>").join("")}</nav>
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
  }${items.map((n) => `<button data-buy="${n}" ${save.mods.includes(n) || save.cash < prices[n] ? "disabled" : ""}>${icon(tab === 4 ? gun : n)}<div>${label(n)}<small>${info[n] || (tab === 1 ? tr("oneMag") : tr("permMod"))}</small></div><b>${save.mods.includes(n) ? tr("equipped") : "₽ " + prices[n].toLocaleString("cs")}</b></button>`).join("")}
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
        const n = b.dataset.buy!,
          price =
            catalog[n] ??
            (n.endsWith("Optic") ? 2300 : n.endsWith("Extended") ? 1450 : 3100);
        if (!catalog[n]) save.mods.push(n);
        else if (!put(save.stash, 10, n)) {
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
