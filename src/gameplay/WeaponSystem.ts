import { armRig, holdWeapon } from "./FieldRig";
import { pane } from "../engine/ViewArt";
import { arsenal } from "./Arsenal";
import * as T from "three";
import { view, camera } from "../engine/Renderer";
import { player } from "./PlayerController";
import { guns } from "./GridInventory";
import {
  save,
  primary,
  has,
  use,
  getLoadout,
  effectiveGear,
  getAmmoPref,
} from "./GameState";
import { getAmmoSpec } from "./CombatMath";
import {
  WEAPON_MODS,
  attachmentScale,
  buildWeaponObject,
  weaponStats,
  soldierStats,
} from "./ModularData";
import { reloadSpeedMult } from "./HideoutUpgrades";
import { cue } from "../engine/AudioSynth";
import { med } from "./MedicalSystem";

export const gun = {
  id: 0,
  ap: false,
  ammoName: "5.45×39 PS",
  ammo: 0,
  reserve: 0,
  cap: 0,
  auto: false,
  aim: false,
  fire: false,
  ads: 0,
  reload: 0,
  kick: 0,
  delay: 0,
  optic: false,
  quiet: false,
  grip: false,
  magnified: false,
  fov: 56,
  adsMult: 1,
  recoilMult: 1,
  hipSpread: 1,
  sway: 0,
};

const model = new T.Group(),
  flash = new T.PointLight(0xff9d39, 0, 2),
  slots = new Map<number, [number, number, string]>();
model.add(flash);
const fill = new T.DirectionalLight(0xffefd9, 1.05);
fill.position.set(-0.6, 0.8, 0.55);
view.add(model, fill);
flash.position.set(0.13, -0.08, -0.85);

let hands: ReturnType<typeof armRig>[] | undefined;
let adsDot: T.Mesh | null = null;
let adsX = 0;
let adsY = -0.14;
let adsZ = -0.26;

export function equip(first = true, reset = false) {
  let g = gun;
  if (reset) slots.clear();
  else slots.set(g.id, [g.ammo, g.reserve, g.ammoName]);

  const name = first ? primary() : "PM";
  const i = (g.id = Math.max(0, guns.indexOf(name)));
  const lo = getLoadout(name);
  const wStats = weaponStats(lo);
  const gStats = soldierStats(effectiveGear());

  g.optic = !!lo.optic;
  g.quiet = i === 4 || wStats.quiet;
  g.grip = !!lo.grip;
  g.magnified = wStats.magnified;
  g.fov = wStats.fov;
  g.adsMult = wStats.adsMult * (1 + gStats.ergo * 0.006);
  g.recoilMult = wStats.recoilMult;
  g.hipSpread = wStats.hipSpreadMult;
  g.cap = arsenal[i].cap;

  const list = compatible[i];
  const pref = getAmmoPref(name);
  const defaultAmmo =
    (pref && list.includes(pref) ? pref : undefined) ??
    (i === 2 ? list[0] : list[1] ?? list[0]) ??
    "5.45×39 PS";

  const [rounds, reserve, loadedName] = slots.get(i) || [
    g.cap,
    g.cap * (i === 0 ? 2 : 1),
    defaultAmmo,
  ];
  g.ammo = rounds;
  g.reserve = reserve;
  g.ammoName = loadedName;
  g.ap = getAmmoSpec(loadedName).tier === "ap";
  g.auto = arsenal[i].auto;
  g.reload = g.ads = g.kick = g.delay = 0;
  g.aim = g.fire = false;

  // Strict single active viewmodel: wipe previous geometry cleanly
  model.clear();
  model.add(flash);
  adsDot = null;

  const viewScale = i === 0 ? 1 : 1.12;
  const art = buildWeaponObject(arsenal[i].asset, lo);

  const carrier = new T.Group();
  holdWeapon(
    carrier,
    art,
    arsenal[i].asset,
    lo,
    (hands ??= [armRig(), armRig()]),
    true,
  );
  carrier.rotation.y = Math.PI / 2;
  carrier.scale.setScalar(viewScale);
  carrier.position.z = i === 0 ? -0.46 : -0.385;
  model.add(carrier);
  model.updateMatrixWorld(true);

  // Compute exact ADS alignment point (optic lens center if mounted, else top of receiver rail)
  const opticSock = art.getObjectByName("mount_optic");
  const opticDef = lo.optic ? WEAPON_MODS[lo.optic] : undefined;
  if (opticSock && opticDef) {
    const wp = new T.Vector3();
    opticSock.getWorldPosition(wp);
    model.worldToLocal(wp);
    const opticScale = attachmentScale(arsenal[i].asset, "optic") * viewScale;
    const lensH =
      (opticDef.id === "rds_open_reflex"
        ? 0.025
        : opticDef.id === "rds_holo"
          ? 0.031
          : opticDef.id === "rds_tube"
            ? 0.039
            : opticDef.id === "optic_2x_prism"
              ? 0.043
              : 0.042) * opticScale;
    adsX = -wp.x;
    adsY = -(wp.y + lensH);
    // Set eye relief from the actual mounted optic, independently of grip length.
    const relief =
      opticDef.id === "rds_tube"
        ? 0.136
        : opticDef.id === "rds_holo"
          ? 0.118
          : opticDef.id === "optic_2x_prism"
            ? 0.078
            : 0.107;
    adsZ = opticDef.magnified
      ? Math.min(0.025, -0.34 - wp.z)
      : -wp.z - relief * opticScale;
    if (!opticDef.magnified) {
      const paneR =
        (opticDef.id === "optic_2x_prism" ? 0.0208 : 0.011) * opticScale;
      adsDot = pane(model, wp.y + lensH, wp.z + 0.005, paneR);
      adsDot.scale.setScalar(0.00135 * opticScale);
      adsDot.visible = false;
    }
  } else {
    // PM has integral irons. Long guns carry an authored sight-line marker.
    const line = art.getObjectByName("sight_line");
    adsX = 0;
    adsY = -((line?.position.y ?? 0.129) + art.position.y) * viewScale;
    adsZ = i === 0 ? 0.04 : 0;
  }

  // Place muzzle flash at mount_muzzle when unsuppressed
  const muzzleSock = art.getObjectByName("mount_muzzle");
  if (muzzleSock) {
    const mp = new T.Vector3();
    muzzleSock.getWorldPosition(mp);
    model.worldToLocal(mp);
    flash.position.set(mp.x, mp.y, mp.z - 0.02);
  }
}

const compatible = arsenal.map((a) => a.ammo);
export function spare() {
  return (
    gun.reserve +
    save.bag.filter((a) => compatible[gun.id].includes(a.name)).length * gun.cap
  );
}
export function reload() {
  if (spare() && gun.ammo < gun.cap && !gun.reload) {
    gun.reload = 1.65;
    cue("reload");
  }
}

export function weapon(dt: number, shoot: () => void) {
  let g = gun,
    a = player;
  if (g.reload) {
    if ((g.reload -= dt * reloadSpeedMult()) <= 0) {
      g.reload = 0;
      const list = compatible[g.id];
      const pref = getAmmoPref(arsenal[g.id].name);
      const pack =
        (pref && list.includes(pref) && has(pref) ? pref : undefined) ??
        list.find(has);
      if (pack && use(pack)) {
        g.reserve += g.cap;
        g.ammoName = pack;
        g.ap = getAmmoSpec(pack).tier === "ap";
      }
      let n = Math.min(g.cap - g.ammo, g.reserve);
      g.ammo += n;
      g.reserve -= n;
      cue("reload");
    }
  }
  const adsRate = Math.max(8, 15 * g.adsMult);
  g.ads +=
    (+(g.aim && !g.reload && !med.heal) - g.ads) * Math.min(1, dt * adsRate);
  if (g.ads > 0.999) g.ads = 1;
  if (g.ads < 0.001) g.ads = 0;
  if (adsDot) adsDot.visible = g.ads > 0.52;

  g.delay -= dt;
  g.kick *= 0.82;
  if (g.fire && !g.reload && !med.heal && g.delay <= 0) {
    if (g.ammo) {
      g.ammo--;
      shoot();
      g.kick = 0.95 * g.recoilMult;
      g.delay = arsenal[g.id].cycle;
      a.pitch += (g.id === 2 ? 0.04 : 0.0085) * g.recoilMult;
    } else reload();
    if (!g.auto) g.fire = false;
  }

  let f = 1 - g.ads,
    b = Math.sin(a.bob);
  g.sway *= 0.86;

  // Interpolate smoothly between relaxed hip/ready pose and dead-center ADS optic/iron sight
  const hipX = (g.id === 0 ? 0.14 : 0.165) + b * 0.013 + g.sway;
  const hipY = (g.id === 0 ? -0.159 : -0.202) + Math.cos(a.bob * 2) * 0.008;
  const hipZ = g.id === 0 ? 0.01 : -0.093;

  model.position.set(
    hipX * f + adsX * g.ads,
    hipY * f + adsY * g.ads - g.kick * 0.006,
    hipZ * f + adsZ * g.ads + g.kick * 0.038,
  );
  model.rotation.set(
    g.kick * 0.075 - (g.reload ? Math.sin(g.reload * 1.9) : med.heal ? 0.9 : 0),
    f * (g.id === 0 ? 0.1 : 0.06),
    f * (-0.09 + a.lean * 0.18),
  );
  flash.intensity = g.quiet ? 0 : Math.max(0, g.kick - 0.52) * 6;
  const fov = 71 - g.ads * (71 - g.fov);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
