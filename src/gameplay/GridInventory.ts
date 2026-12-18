import { arsenal } from "./Arsenal";
import { AMMO_SPECS } from "./CombatMath";
import { currentLang } from "../ui/I18n";
export type Item = { name: string; x: number; y: number; r: boolean };
export const guns = arsenal.map((a) => a.name);
export const catalog: Record<string, number> = {
  ...Object.fromEntries(
    Object.entries(AMMO_SPECS).map(([name, spec]) => [name, spec.price]),
  ),
  Roubly: 2500,
  Dolary: 4200,
  Bitcoin: 46000,
  LEDX: 35500,
  "Flash disk": 5300,
  Šrouby: 765,
  Svíčka: 1350,
  Kanystr: 3700,
  Konzerva: 480,
  ...Object.fromEntries(arsenal.map((a) => [a.name, a.price])),
  "Kurýrní kufr": 5200,
  "Armor I": 3200,
  "Armor II": 7800,
  "Armor III": 14500,
  "Helmet I": 1800,
  "Helmet II": 4600,
  "Helmet III": 9800,
  "Pack Sling": 1200,
  "Pack Assault": 2900,
  "Pack Raid": 5600,
  NVG: 4800,
  Frag: 1100,
  IFAK: 2200,
  Tourniquet: 850,
  Painkillers: 1100,
  AP: 4200,
  Watch: 6100,
  GPU: 26000,
  "Office key": 2000,
};
export function size(a: Item) {
  let i = guns.indexOf(a.name),
    [x, y] =
      i > 1 && i !== 6
        ? [4, 2]
        : i === 1 || i === 6
          ? [3, 1]
          : a.name.startsWith("Armor") ||
              a.name.startsWith("Pack") ||
              a.name === "Kanystr"
            ? [2, 2]
            : [
                  "Kurýrní kufr",
                  "PM",
                  "GPU",
                  "Watch",
                  "IFAK",
                  "NVG",
                  "Helmet I",
                  "Helmet II",
                  "Helmet III",
                ].includes(a.name)
              ? [2, 1]
              : [1, 1];
  return a.r ? [y, x] : [x, y];
}
export function fits(g: Item[], cols: number, a: Item, rows = cols) {
  let [w, h] = size(a);
  return (
    a.x >= 0 &&
    a.y >= 0 &&
    a.x + w <= cols &&
    a.y + h <= rows &&
    g.every((b) => {
      let [u, v] = size(b);
      return (
        a.x + w <= b.x || a.y + h <= b.y || b.x + u <= a.x || b.y + v <= a.y
      );
    })
  );
}
export function put(g: Item[], cols: number, name: string, rows = cols) {
  for (let r of [false, true])
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        let a = { x, y, name, r };
        if (fits(g, cols, a, rows)) {
          g.push(a);
          return true;
        }
      }
  return false;
}
function itemRank(name: string): number {
  if (guns.includes(name)) return 0;
  if (
    name.startsWith("Armor") ||
    name.startsWith("Helmet") ||
    name.startsWith("Pack") ||
    name === "NVG"
  )
    return 1;
  if (["IFAK", "Tourniquet", "Painkillers", "Frag"].includes(name)) return 2;
  if (AMMO_SPECS[name] || name === "AP") return 3;
  return 4;
}
export function sortGrid(g: Item[], cols: number, rows = cols): boolean {
  if (g.length < 2) return false;
  const pack = (ordered: Item[]) => {
    const out: Item[] = [];
    for (const item of ordered) {
      if (!put(out, cols, item.name, rows)) return null;
    }
    return out;
  };
  const byCat = [...g].sort((a, b) => {
    const ra = itemRank(a.name);
    const rb = itemRank(b.name);
    if (ra !== rb) return ra - rb;
    const [wa, ha] = size(a);
    const [wb, hb] = size(b);
    const diffArea = wb * hb - wa * ha;
    if (diffArea !== 0) return diffArea;
    return (
      (catalog[b.name] ?? 0) - (catalog[a.name] ?? 0) ||
      a.name.localeCompare(b.name)
    );
  });
  const byArea = [...g].sort((a, b) => {
    const [wa, ha] = size(a);
    const [wb, hb] = size(b);
    return wb * hb - wa * ha || Math.max(wb, hb) - Math.max(wa, ha);
  });
  const packed = pack(byCat) ?? pack(byArea);
  if (!packed) return false;
  g.splice(0, g.length, ...packed);
  return true;
}
export function weight(g: Item[]) {
  return g.reduce(
    (s, a) =>
      s +
      (a.name.startsWith("Armor") ? 7 : size(a).reduce((x, y) => x * y) * 0.55),
    0,
  );
}

export const ammoTypes = Object.keys(AMMO_SPECS);
export function label(n: string) {
  if (currentLang === "en") {
    const enMap: Record<string, string> = {
      Tourniquet: "Tourniquet",
      Painkillers: "Painkillers",
      Frag: "Frag Grenade",
      Watch: "Gold Watch",
      "Office key": "Office Key",
      NVG: "Night Vision",
      "Helmet I": "Light field helmet (Lv 1)",
      "Helmet II": "FAST Helmet (Lv 2)",
      "Helmet III": "Altyn Helmet (Lv 3)",
      "Pack Sling": "Sling Pack (4×4)",
      "Pack Assault": "Assault Pack (6×6)",
      "Pack Raid": "Raid Pack (8×6)",
      Roubly: "Roubles ₽",
      Dolary: "Dollars $",
      AP: "AP",
      "Kurýrní kufr": "Courier Case",
      Šrouby: "Bolts",
      Svíčka: "Spark Plug",
      Kanystr: "Fuel Can",
      Konzerva: "Tushonka",
    };
    return (
      enMap[n] ||
      n
        .replace("Extended", "Extended Mag")
        .replace("Laser", "Laser Sight")
    );
  }
  const localized: Record<string, string> = {
    Tourniquet: "Škrtidlo",
    Painkillers: "Analgin",
    Frag: "Granát",
    Watch: "Zlaté hodinky",
    "Office key": "Klíč od kanceláře",
    NVG: "Noční vidění",
    "Helmet I": "Lehká polní přilba (Lv 1)",
    "Helmet II": "Helma FAST (Lv 2)",
    "Helmet III": "Helma Altyn (Lv 3)",
    "Pack Sling": "Batoh Sling (4×4)",
    "Pack Assault": "Batoh Assault (6×6)",
    "Pack Raid": "Raidový batoh (8×6)",
    Roubly: "Roubly ₽",
    Dolary: "Dolary $",
    AP: "AP",
  };
  return (
    localized[n] ||
    n
      .replace("Armor", "Vesta")
      .replace("Optic", "Kolimátor")
      .replace("Suppressor", "Tlumič")
      .replace("Foregrip", "Přední rukojeť")
      .replace("Laser", "Laser")
      .replace("Extended", "Větší zásobník")
  );
}
