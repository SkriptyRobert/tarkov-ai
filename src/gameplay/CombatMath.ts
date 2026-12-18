import * as T from "three";

export type HitZone = "head" | "torso" | "limbs";
export type AmmoTier = "flesh" | "balanced" | "ap";

export interface AmmoSpec {
  tier: AmmoTier;
  pen: number;
  hpMult: number;
  armorDmg: number;
  price: number;
  icon: "ammo_flesh" | "ammo_balanced" | "ammo_ap";
  pelletCount?: number;
}

export interface ArmorSpec {
  classVal: number;
  maxDur: number;
  repairCostPerPt: number;
}

export const ZONE_MULT: Record<HitZone, number> = {
  head: 2.2,
  torso: 1.0,
  limbs: 0.7,
};

export const AMMO_SPECS: Record<string, AmmoSpec> = {
  // 9x18 (PM)
  "9×18 SP": {
    tier: "flesh",
    pen: 12,
    hpMult: 1.2,
    armorDmg: 0.35,
    price: 750,
    icon: "ammo_flesh",
  },
  "9×18 PM": {
    tier: "balanced",
    pen: 24,
    hpMult: 1.0,
    armorDmg: 0.65,
    price: 1200,
    icon: "ammo_balanced",
  },
  "9×18 PBM": {
    tier: "ap",
    pen: 40,
    hpMult: 0.92,
    armorDmg: 1.0,
    price: 2800,
    icon: "ammo_ap",
  },

  // 9x19 (MP5, Rys)
  "9×19 HP": {
    tier: "flesh",
    pen: 12,
    hpMult: 1.2,
    armorDmg: 0.35,
    price: 850,
    icon: "ammo_flesh",
  },
  "9×19 PST": {
    tier: "balanced",
    pen: 28,
    hpMult: 1.0,
    armorDmg: 0.65,
    price: 1600,
    icon: "ammo_balanced",
  },
  "9×19 AP": {
    tier: "ap",
    pen: 46,
    hpMult: 0.92,
    armorDmg: 1.05,
    price: 3800,
    icon: "ammo_ap",
  },

  // 12 gauge (M870)
  "12g Buckshot": {
    tier: "flesh",
    pen: 12,
    hpMult: 1.2,
    armorDmg: 0.35,
    price: 950,
    icon: "ammo_flesh",
    pelletCount: 9,
  },
  "12g Slug": {
    tier: "balanced",
    pen: 28,
    hpMult: 1.0,
    armorDmg: 0.65,
    price: 1750,
    icon: "ammo_balanced",
    pelletCount: 1,
  },
  "12g AP-20": {
    tier: "ap",
    pen: 48,
    hpMult: 0.92,
    armorDmg: 1.05,
    price: 4100,
    icon: "ammo_ap",
    pelletCount: 1,
  },

  // 5.45 / Rifle (AK-74M, AKM, M4A1, Struna, Vulkán, VSS, SVD)
  "5.45×39 HP": {
    tier: "flesh",
    pen: 14,
    hpMult: 1.2,
    armorDmg: 0.35,
    price: 1100,
    icon: "ammo_flesh",
  },
  "5.45×39 PS": {
    tier: "balanced",
    pen: 28,
    hpMult: 1.0,
    armorDmg: 0.65,
    price: 2100,
    icon: "ammo_balanced",
  },
  "5.45×39 BP": {
    tier: "ap",
    pen: 48,
    hpMult: 0.92,
    armorDmg: 1.05,
    price: 4800,
    icon: "ammo_ap",
  },
};

export const ARMOR_SPECS: Record<string, ArmorSpec> = {
  helmet_beanie: { classVal: 20, maxDur: 25, repairCostPerPt: 55 },
  helmet_fast: { classVal: 36, maxDur: 45, repairCostPerPt: 95 },
  helmet_altyn: { classVal: 50, maxDur: 65, repairCostPerPt: 155 },
  vest_light: { classVal: 20, maxDur: 45, repairCostPerPt: 75 },
  vest_plate: { classVal: 36, maxDur: 70, repairCostPerPt: 130 },
  vest_heavy: { classVal: 50, maxDur: 95, repairCostPerPt: 210 },
};

const DEFAULT_AMMO: AmmoSpec = {
  tier: "balanced",
  pen: 26,
  hpMult: 1.0,
  armorDmg: 0.65,
  price: 1600,
  icon: "ammo_balanced",
};

export function getAmmoSpec(ammoName: string): AmmoSpec {
  if (ammoName === "AP") return AMMO_SPECS["5.45×39 BP"];
  return AMMO_SPECS[ammoName] ?? DEFAULT_AMMO;
}

export interface HitResolution {
  zone: HitZone;
  spec: AmmoSpec;
  effAC: number;
  ratio: number;
  penetrated: boolean;
  blocked: boolean;
  hpDmg: number;
  armorDmg: number;
  nextDur: number;
}

export function resolveArmorHit(params: {
  targetLabel?: string;
  baseDamage: number;
  zone: HitZone;
  ammoName: string;
  armorId?: string;
  currentDur: number;
}): HitResolution {
  const {
    targetLabel = "target",
    baseDamage,
    zone,
    ammoName,
    armorId,
    currentDur,
  } = params;
  const spec = getAmmoSpec(ammoName);
  const zoneMult = ZONE_MULT[zone];
  const armorSpec =
    zone === "limbs" || !armorId ? undefined : ARMOR_SPECS[armorId];

  if (!armorSpec || currentDur <= 0) {
    const hpDmg = baseDamage * spec.hpMult * zoneMult;
    const res: HitResolution = {
      zone,
      spec,
      effAC: 0,
      ratio: 99,
      penetrated: true,
      blocked: false,
      hpDmg,
      armorDmg: 0,
      nextDur: Math.max(0, currentDur),
    };
    logHit(targetLabel, ammoName, res, currentDur);
    return res;
  }

  const durRatio = T.MathUtils.clamp(currentDur / armorSpec.maxDur, 0, 1);
  const effAC = armorSpec.classVal * (0.45 + 0.55 * durRatio);
  const ratio = spec.pen / Math.max(1, effAC);

  let penetrated = false;
  let hpDmg = 0;
  let armorDmg = 0;

  if (ratio >= 1.15) {
    penetrated = true;
    hpDmg = baseDamage * spec.hpMult * zoneMult * 0.85;
    armorDmg = baseDamage * spec.armorDmg * 0.55;
  } else if (ratio >= 0.7) {
    const penChance = T.MathUtils.clamp((ratio - 0.65) / 0.5, 0.08, 0.9);
    penetrated = Math.random() < penChance;
    hpDmg = penetrated
      ? baseDamage * spec.hpMult * zoneMult * 0.65
      : baseDamage * 0.22;
    armorDmg = baseDamage * spec.armorDmg * 0.85;
  } else {
    penetrated = false;
    hpDmg = baseDamage * (zone === "head" ? 0.06 : 0.1);
    armorDmg = baseDamage * spec.armorDmg * 0.7;
  }

  const nextDur = Math.max(0, currentDur - armorDmg);
  const res: HitResolution = {
    zone,
    spec,
    effAC,
    ratio,
    penetrated,
    blocked: !penetrated,
    hpDmg,
    armorDmg,
    nextDur,
  };
  logHit(targetLabel, ammoName, res, armorSpec.maxDur);
  return res;
}

function logHit(
  targetLabel: string,
  ammoName: string,
  r: HitResolution,
  maxDur: number,
) {
  const w = window as unknown as {
    __combatDebug?: boolean;
    __combatLog?: string[];
  };
  const enabled =
    w.__combatDebug ||
    (import.meta.env.DEV &&
      typeof location !== "undefined" &&
      location.search === "?qa");
  if (!enabled) return;
  const line = `[HIT] ${targetLabel} zone=${r.zone} ammo=${ammoName}(${r.spec.tier}) pen=${r.spec.pen} effAC=${r.effAC.toFixed(1)} ratio=${r.ratio.toFixed(2)} pen=${r.penetrated} hpDmg=${r.hpDmg.toFixed(1)} armorDmg=${r.armorDmg.toFixed(1)} dur=${r.nextDur.toFixed(1)}/${maxDur}`;
  (w.__combatLog ??= []).push(line);
  if (w.__combatLog.length > 60) w.__combatLog.shift();
  console.log(line);
}
