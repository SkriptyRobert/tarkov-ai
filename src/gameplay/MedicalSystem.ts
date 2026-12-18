import { save, use, getGearDur, setGearDur } from "./GameState";
import { maxHp, ifakHeal, bleedMult } from "./HideoutUpgrades";
import { cue } from "../engine/AudioSynth";
import { ARMOR_SPECS, type HitZone, resolveArmorHit } from "./CombatMath";

export const med = {
  hp: 100,
  armor: 0,
  headArmor: 0,
  headMax: 0,
  vestArmor: 0,
  vestMax: 0,
  bleed: false,
  pain: false,
  relief: 0,
  heal: 0,
  hit: 0,
  limbSlow: 0,
};

export function syncPlayerArmor() {
  const hId = save.gear?.helmet;
  const vId = save.gear?.vest;
  med.headMax = hId ? (ARMOR_SPECS[hId]?.maxDur ?? 0) : 0;
  med.headArmor = hId ? getGearDur(hId) : 0;
  med.vestMax = vId ? (ARMOR_SPECS[vId]?.maxDur ?? 0) : 0;
  med.vestArmor = vId ? getGearDur(vId) : 0;
  med.armor = med.headArmor + med.vestArmor;
}

export function hurt(
  d: number,
  zone: HitZone = "torso",
  ammoName = "5.45×39 PS",
) {
  const hId = save.gear?.helmet;
  const vId = save.gear?.vest;
  const armorId = zone === "head" ? hId : zone === "torso" ? vId : undefined;
  const curDur =
    zone === "head" ? med.headArmor : zone === "torso" ? med.vestArmor : 0;

  const res = resolveArmorHit({
    targetLabel: "Player",
    baseDamage: d,
    zone,
    ammoName,
    armorId,
    currentDur: curDur,
  });

  if (zone === "head") {
    med.headArmor = res.nextDur;
    if (hId) setGearDur(hId, res.nextDur);
  } else if (zone === "torso") {
    med.vestArmor = res.nextDur;
    if (vId) setGearDur(vId, res.nextDur);
  }
  med.armor = med.headArmor + med.vestArmor;
  med.hp -= res.hpDmg;
  med.hit = 1;

  if (zone === "head") {
    if (Math.random() < (res.penetrated ? 0.55 : 0.35)) med.pain = true;
    if (res.penetrated && Math.random() < 0.12 * bleedMult()) med.bleed = true;
  } else if (zone === "limbs") {
    if (Math.random() < 0.14 * bleedMult()) med.bleed = true;
    if (Math.random() < 0.25) med.pain = true;
    med.limbSlow = Math.max(med.limbSlow, 0.9);
  } else {
    if (Math.random() < (res.penetrated ? 0.11 : 0.02) * bleedMult())
      med.bleed = true;
    if (Math.random() < 0.12) med.pain = true;
  }
  cue("pulse");
}

export function treat(k: string) {
  if (k === "Digit4" && med.bleed && use("Tourniquet")) med.bleed = false;
  if (k === "Digit5" && !med.heal && med.hp < maxHp() && use("IFAK"))
    med.heal = 2;
  if (k === "Digit6" && use("Painkillers")) med.relief = 80;
}

export function health(dt: number) {
  med.hit = Math.max(0, med.hit - dt * 1.6);
  med.limbSlow = Math.max(0, med.limbSlow - dt);
  med.relief -= dt;
  if (med.bleed) med.hp -= dt * 0.72;
  if (med.heal) {
    med.heal = Math.max(0, med.heal - dt);
    if (!med.heal) med.hp = Math.min(maxHp(), med.hp + ifakHeal());
  }
}
