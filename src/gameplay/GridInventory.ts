import { arsenal } from "./Arsenal";
import { currentLang } from "../ui/I18n";
export type Item = { name: string; x: number; y: number; r: boolean };
export const guns = arsenal.map((a) => a.name);
export const catalog: Record<string, number> = {
  "5.45×39 PS": 650,
  "5.45×39 BP": 1750,
  "9×18 PM": 350,
  "9×19 PST": 550,
  "9×19 AP": 1350,
  "12g Buckshot": 625,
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
  "Armor I": 3100,
  "Armor II": 6300,
  "Armor III": 9800,
  "Helmet I": 1400,
  "Helmet II": 3800,
  "Helmet III": 7400,
  "Pack Sling": 1200,
  "Pack Assault": 2900,
  "Pack Raid": 5600,
  NVG: 4800,
  Frag: 900,
  IFAK: 850,
  Tourniquet: 350,
  Painkillers: 480,
  AP: 1900,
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
export function weight(g: Item[]) {
  return g.reduce(
    (s, a) =>
      s +
      (a.name.startsWith("Armor") ? 7 : size(a).reduce((x, y) => x * y) * 0.55),
    0,
  );
}

export const ammoTypes = [
  "9×18 PM",
  "9×19 PST",
  "12g Buckshot",
  "5.45×39 PS",
  "9×19 AP",
  "5.45×39 BP",
];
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
