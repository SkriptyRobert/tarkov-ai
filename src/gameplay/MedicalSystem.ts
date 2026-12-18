import { use } from "./GameState";
import { maxHp, ifakHeal, bleedMult } from "./HideoutUpgrades";
import { cue } from "../engine/AudioSynth";
export const med = {
  hp: 100,
  armor: 0,
  bleed: false,
  pain: false,
  relief: 0,
  heal: 0,
  hit: 0,
};
export function hurt(d: number) {
  let a = Math.min(med.armor, d * 0.65);
  med.armor -= a;
  med.hp -= d - a;
  med.hit = 1;
  if (Math.random() < 0.19 * bleedMult()) med.bleed = true;
  if (Math.random() < 0.14) med.pain = true;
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
  med.relief -= dt;
  if (med.bleed) med.hp -= dt * 0.72;
  if (med.heal) {
    med.heal = Math.max(0, med.heal - dt);
    if (!med.heal) med.hp = Math.min(maxHp(), med.hp + ifakHeal());
  }
}
