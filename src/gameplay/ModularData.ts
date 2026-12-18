import * as T from "three";
import { model as prefab } from "../world/AssetManager";

export type WeaponModSlot = "optic" | "grip" | "stock" | "muzzle";

export interface WeaponModDef {
  id: string;
  slot: WeaponModSlot;
  kind: "rds" | "optic" | "grip" | "stock" | "muzzle";
  nameCs: string;
  nameEn: string;
  descCs: string;
  descEn: string;
  price: number;
  ergo: number;
  recoilPct: number; // negative reduces recoil, e.g. -28 means -28%
  hipSpreadMult?: number;
  fov?: number;
  adsMult?: number;
  quiet?: boolean;
  magnified?: boolean;
}

export const WEAPON_MODS: Record<string, WeaponModDef> = {
  // 3x Red-Dot Sights (Kolimátory)
  rds_open_reflex: {
    id: "rds_open_reflex",
    slot: "optic",
    kind: "rds",
    nameCs: "Kolimátor Open Reflex",
    nameEn: "Open Reflex RDS",
    descCs: "Kompaktní otevřený kolimátor · +4 ergonomie",
    descEn: "Compact open reflex sight · +4 ergo",
    price: 1900,
    ergo: 4,
    recoilPct: 0,
    fov: 54,
    adsMult: 1.06,
  },
  rds_holo: {
    id: "rds_holo",
    slot: "optic",
    kind: "rds",
    nameCs: "Kolimátor Holo EXPS",
    nameEn: "Holographic EXPS",
    descCs: "Široké zorné pole · −3 % zpětný ráz",
    descEn: "Wide holographic window · -3% recoil",
    price: 2400,
    ergo: 2,
    recoilPct: -3,
    fov: 52,
    adsMult: 1.02,
  },
  rds_tube: {
    id: "rds_tube",
    slot: "optic",
    kind: "rds",
    nameCs: "Mikro kolimátor T2",
    nameEn: "Micro Tube Red-Dot",
    descCs: "Odolný tubusový zaměřovač · +3 ergonomie",
    descEn: "Compact enclosed red-dot · +3 ergo",
    price: 2200,
    ergo: 3,
    recoilPct: 0,
    fov: 50,
    adsMult: 1.04,
  },
  // 3x Magnified Optics (Optiky)
  optic_2x_prism: {
    id: "optic_2x_prism",
    slot: "optic",
    kind: "optic",
    nameCs: "Optika 2× Prism",
    nameEn: "2× Prism Scope",
    descCs: "Přiblížení 2× pro střední vzdálenost",
    descEn: "2× prism magnification · crisp reticle",
    price: 3400,
    ergo: -2,
    recoilPct: -2,
    fov: 38,
    adsMult: 0.92,
  },
  optic_4x_acog: {
    id: "optic_4x_acog",
    slot: "optic",
    kind: "optic",
    nameCs: "Optika 4× ACOG",
    nameEn: "4× Tactical ACOG",
    descCs: "Taktický puškohled 4× · světlovodné vlákno",
    descEn: "4× tactical prism · illuminated crosshair",
    price: 4600,
    ergo: -5,
    recoilPct: -4,
    fov: 25,
    adsMult: 0.85,
    magnified: true,
  },
  optic_6x_lpvo: {
    id: "optic_6x_lpvo",
    slot: "optic",
    kind: "optic",
    nameCs: "Optika 1–6× LPVO",
    nameEn: "1–6× Variable LPVO",
    descCs: "Odstřelovací optika 6× · daleký dosah",
    descEn: "6× long-range precision variable scope",
    price: 6200,
    ergo: -8,
    recoilPct: -5,
    fov: 17,
    adsMult: 0.78,
    magnified: true,
  },
  // 3x Foregrips (Rukojeti)
  grip_vertical: {
    id: "grip_vertical",
    slot: "grip",
    kind: "grip",
    nameCs: "Svislá rukojeť Tactical",
    nameEn: "Vertical Foregrip",
    descCs: "−28 % zpětný ráz · +3 ergonomie",
    descEn: "-28% recoil · +3 ergo",
    price: 1850,
    ergo: 3,
    recoilPct: -28,
    hipSpreadMult: 0.88,
  },
  grip_angled: {
    id: "grip_angled",
    slot: "grip",
    kind: "grip",
    nameCs: "Šikmá rukojeť AFG",
    nameEn: "Angled Foregrip AFG",
    descCs: "+9 ergonomie · −16 % zpětný ráz · přesnější bok",
    descEn: "+9 ergo · -16% recoil · tighter hipfire",
    price: 1650,
    ergo: 9,
    recoilPct: -16,
    hipSpreadMult: 0.8,
  },
  grip_stubby: {
    id: "grip_stubby",
    slot: "grip",
    kind: "grip",
    nameCs: "Krátká rukojeť Stubby",
    nameEn: "Compact Stubby Grip",
    descCs: "+6 ergonomie · −20 % zpětný ráz",
    descEn: "+6 ergo · -20% recoil",
    price: 1450,
    ergo: 6,
    recoilPct: -20,
    hipSpreadMult: 0.84,
  },
  // 3x Stocks (Pažby)
  stock_folding: {
    id: "stock_folding",
    slot: "stock",
    kind: "stock",
    nameCs: "Sklopná pažba Skeleton",
    nameEn: "Skeleton Folding Stock",
    descCs: "+10 ergonomie · −10 % zpětný ráz",
    descEn: "+10 ergo · -10% recoil",
    price: 1750,
    ergo: 10,
    recoilPct: -10,
  },
  stock_tactical: {
    id: "stock_tactical",
    slot: "stock",
    kind: "stock",
    nameCs: "Taktická výsuvná pažba",
    nameEn: "Tactical Crane Stock",
    descCs: "+5 ergonomie · −22 % zpětný ráz",
    descEn: "+5 ergo · -22% recoil",
    price: 2400,
    ergo: 5,
    recoilPct: -22,
  },
  stock_heavy: {
    id: "stock_heavy",
    slot: "stock",
    kind: "stock",
    nameCs: "Těžká přesná pažba PRS",
    nameEn: "Precision Heavy Stock",
    descCs: "−36 % zpětný ráz · stabilní střelba",
    descEn: "-36% recoil · maximum stability",
    price: 3200,
    ergo: -4,
    recoilPct: -36,
  },
  // Muzzle
  att_suppressor: {
    id: "att_suppressor",
    slot: "muzzle",
    kind: "muzzle",
    nameCs: "Tlumič Tactical",
    nameEn: "Tactical Suppressor",
    descCs: "Tichá střelba · −12 % zpětný ráz",
    descEn: "Silent shots · -12% recoil",
    price: 3100,
    ergo: -4,
    recoilPct: -12,
    quiet: true,
  },
};

export const MOD_LIST = Object.values(WEAPON_MODS);

export type GearSlot = "helmet" | "vest" | "pack";

export interface GearDef {
  id: string;
  slot: GearSlot;
  tier: number;
  lootName: string;
  nameCs: string;
  nameEn: string;
  descCs: string;
  descEn: string;
  price: number;
  armor: number;
  ergo: number;
  cols?: number;
  rows?: number;
}

export const GEAR_DEFS: Record<string, GearDef> = {
  // 3x Helmets
  helmet_beanie: {
    id: "helmet_beanie",
    slot: "helmet",
    tier: 1,
    lootName: "Helmet I",
    nameCs: "Lehká polní přilba (Lv 1)",
    nameEn: "Light field helmet (Lv 1)",
    descCs: "25 výdrž · AC 2 · +4 ergonomie",
    descEn: "25 dur · AC 2 · +4 ergo",
    price: 1800,
    armor: 25,
    ergo: 4,
  },
  helmet_fast: {
    id: "helmet_fast",
    slot: "helmet",
    tier: 2,
    lootName: "Helmet II",
    nameCs: "Helma FAST Tactical (Lv 2)",
    nameEn: "High-Cut FAST Helmet (Lv 2)",
    descCs: "45 výdrž · AC 4 · taktické lišty",
    descEn: "45 dur · AC 4 · tactical shell",
    price: 4600,
    armor: 45,
    ergo: 0,
  },
  helmet_altyn: {
    id: "helmet_altyn",
    slot: "helmet",
    tier: 3,
    lootName: "Helmet III",
    nameCs: "Těžká helma Altyn (Lv 3)",
    nameEn: "Heavy Altyn Helmet (Lv 3)",
    descCs: "65 výdrž · AC 5 · pancéřové hledí",
    descEn: "65 dur · AC 5 · heavy visor",
    price: 9800,
    armor: 65,
    ergo: -5,
  },
  // 3x Vests
  vest_light: {
    id: "vest_light",
    slot: "vest",
    tier: 1,
    lootName: "Armor I",
    nameCs: "Lehká takt. vesta (Lv 1)",
    nameEn: "Light Chest Rig (Lv 1)",
    descCs: "45 výdrž · AC 2 · +2 ergonomie",
    descEn: "45 dur · AC 2 · +2 ergo",
    price: 3200,
    armor: 45,
    ergo: 2,
  },
  vest_plate: {
    id: "vest_plate",
    slot: "vest",
    tier: 2,
    lootName: "Armor II",
    nameCs: "Nosič plátů Plate (Lv 2)",
    nameEn: "Plate Carrier Vest (Lv 2)",
    descCs: "70 výdrž · AC 4 · MOLLE sumky",
    descEn: "70 dur · AC 4 · mag pouches",
    price: 7800,
    armor: 70,
    ergo: -3,
  },
  vest_heavy: {
    id: "vest_heavy",
    slot: "vest",
    tier: 3,
    lootName: "Armor III",
    nameCs: "Těžká zbroj Heavy (Lv 3)",
    nameEn: "Heavy Body Armor (Lv 3)",
    descCs: "95 výdrž · AC 5 · nárameníky",
    descEn: "95 dur · AC 5 · shoulder pads",
    price: 14500,
    armor: 95,
    ergo: -8,
  },
  // 3x Backpacks
  pack_sling: {
    id: "pack_sling",
    slot: "pack",
    tier: 1,
    lootName: "Pack Sling",
    nameCs: "Malý batoh Sling (4×4)",
    nameEn: "Small Sling Pack (4×4)",
    descCs: "Kapacita 4 × 4 · +3 ergonomie",
    descEn: "4 × 4 grid · +3 ergo",
    price: 1200,
    armor: 0,
    ergo: 3,
    cols: 4,
    rows: 4,
  },
  pack_assault: {
    id: "pack_assault",
    slot: "pack",
    tier: 2,
    lootName: "Pack Assault",
    nameCs: "Útočný batoh Assault (6×6)",
    nameEn: "Assault Pack (6×6)",
    descCs: "Kapacita 6 × 6 · vyvážený batoh",
    descEn: "6 × 6 grid · balanced tactical",
    price: 2900,
    armor: 0,
    ergo: 0,
    cols: 6,
    rows: 6,
  },
  pack_raid: {
    id: "pack_raid",
    slot: "pack",
    tier: 3,
    lootName: "Pack Raid",
    nameCs: "Velký raidový batoh (8×6)",
    nameEn: "Military Raid Pack (8×6)",
    descCs: "Kapacita 8 × 6 (48 slotů) · maximum kořisti",
    descEn: "8 × 6 grid (48 slots) · max loot",
    price: 5600,
    armor: 0,
    ergo: -4,
    cols: 8,
    rows: 6,
  },
};

export const GEAR_LIST = Object.values(GEAR_DEFS);

export type WeaponLoadout = Partial<Record<WeaponModSlot, string>>;
export type SoldierGear = Partial<Record<GearSlot, string>>;

export function gearByLootName(name: string): GearDef | undefined {
  return GEAR_LIST.find((g) => g.lootName === name);
}

export function weaponStats(loadout: WeaponLoadout = {}) {
  let ergo = 55;
  let recoilMult = 1;
  let hipSpreadMult = 1;
  let adsMult = 1;
  let fov = 56;
  let magnified = false;
  let quiet = false;
  for (const slot of ["optic", "grip", "stock", "muzzle"] as WeaponModSlot[]) {
    const id = loadout[slot];
    if (!id) continue;
    const def = WEAPON_MODS[id];
    if (!def) continue;
    ergo += def.ergo;
    recoilMult += def.recoilPct / 100;
    if (def.hipSpreadMult) hipSpreadMult *= def.hipSpreadMult;
    if (def.adsMult) adsMult *= def.adsMult;
    if (def.fov) fov = def.fov;
    if (def.magnified) magnified = true;
    if (def.quiet) quiet = true;
  }
  ergo = T.MathUtils.clamp(ergo, 15, 95);
  recoilMult = T.MathUtils.clamp(recoilMult, 0.35, 1.15);
  return { ergo, recoilMult, hipSpreadMult, adsMult, fov, magnified, quiet };
}

export function soldierStats(gear: SoldierGear = {}) {
  const helmet = gear.helmet ? GEAR_DEFS[gear.helmet] : undefined;
  const vest = gear.vest ? GEAR_DEFS[gear.vest] : undefined;
  const pack = gear.pack ? GEAR_DEFS[gear.pack] : undefined;
  const armor = (helmet?.armor ?? 0) + (vest?.armor ?? 0);
  const ergo = (helmet?.ergo ?? 0) + (vest?.ergo ?? 0) + (pack?.ergo ?? 0);
  const cols = pack?.cols ?? 4;
  const rows = pack?.rows ?? 3;
  return { armor, ergo, cols, rows, helmet, vest, pack };
}

export function attachmentScale(asset: string, slot: WeaponModSlot) {
  if (asset === "pm_makarov")
    return slot === "optic" ? 0.8 : slot === "muzzle" ? 0.68 : 1;
  if (slot === "optic") return asset === "mp5" || asset === "rys" ? 1 : 1.09;
  return 1;
}

/**
 * Build a socket-assembled weapon Object3D (`+X` muzzle, `+Y` up) with all selected mods snapped to `mount_*` sockets.
 */
export function buildWeaponObject(
  asset: string,
  loadout: WeaponLoadout = {},
  ignoreStock = false,
): T.Group {
  const gun = prefab(asset);
  const irons = gun.getObjectByName("iron_sights");
  if (irons) irons.visible = !loadout.optic;
  const defStock = gun.getObjectByName("default_stock");
  const hasCustomStock =
    !ignoreStock && !!loadout.stock && !!gun.getObjectByName("mount_stock");
  if (defStock) defStock.visible = !hasCustomStock;

  const slotToSocket: Record<WeaponModSlot, string> = {
    optic: "mount_optic",
    grip: "mount_grip",
    stock: "mount_stock",
    muzzle: "mount_muzzle",
  };
  for (const slot of ["optic", "grip", "stock", "muzzle"] as WeaponModSlot[]) {
    if (slot === "stock" && ignoreStock) continue;
    const modId = loadout[slot];
    if (!modId) continue;
    const sock = gun.getObjectByName(slotToSocket[slot]);
    if (!sock) continue;
    const att = prefab(modId);
    att.scale.setScalar(attachmentScale(asset, slot));
    sock.add(att);
  }
  gun.updateMatrixWorld(true);
  return gun;
}

// Fitted jacket variant shared by all body instances. Keep the original mesh
// for unequipped soldiers and preserve the armholes, face and waistband.
const original = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
function undressTorso(node: T.Object3D) {
  if (node instanceof T.Mesh)
    node.geometry = original.get(node.geometry) ?? node.geometry;
}
const jackets = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
function dressTorso(node: T.Object3D) {
  if (!(node instanceof T.Mesh)) return;
  const src = node.geometry as T.BufferGeometry;
  let fit = jackets.get(src);
  if (!fit) {
    fit = src.clone();
    const p = fit.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const w = T.MathUtils.clamp(
        Math.min((y - 0.98) / 0.15, (1.64 - y) / 0.15),
        0,
        1,
      );
      p.setZ(i, p.getZ(i) * (1 - 0.32 * w));
    }
    fit.computeBoundingSphere();
    fit.computeBoundingBox();
    jackets.set(src, fit);
    jackets.set(fit, fit);
    original.set(fit, src);
  }
  node.geometry = fit;
}

/**
 * Snap modular gear (`helmet_*`, `vest_*`, `pack_*`) directly onto `tactical_soldier` sockets.
 */
export function attachGearToSoldier(root: T.Object3D, gear: SoldierGear = {}) {
  root
    .getObjectByName("shell")
    ?.traverse(gear.vest ? dressTorso : undressTorso);
  const map: Array<[GearSlot, string]> = [
    ["helmet", "socket_head"],
    ["vest", "socket_torso"],
    ["pack", "socket_back"],
  ];
  for (const [slot, socketName] of map) {
    const sock = root.getObjectByName(socketName);
    if (!sock) continue;
    sock.clear();
    const gearId = gear[slot];
    if (!gearId) continue;
    const item = prefab(gearId);
    if (slot === "pack") {
      // Shared back-pad plane at z=0. The socket sits 15 cm behind the spine.
      item.position.set(0, 0.01, gear.vest ? -0.041 : -0.016);
    } else if (gearId === "helmet_fast") {
      item.scale.setScalar(0.91);
      item.position.y = 0.008;
    }
    sock.add(item);
  }
}
