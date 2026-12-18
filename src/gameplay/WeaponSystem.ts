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
} from "./GameState";
import {
  WEAPON_MODS,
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
  slots = new Map<number, number[]>();
view.add(model, flash);
flash.position.set(0.13, -0.08, -0.85);

const finishes = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
let adsDot: T.Mesh | null = null;
let adsX = 0;
let adsY = -0.14;
let adsZ = -0.26;

export function equip(first = true, reset = false) {
  let g = gun;
  if (reset) slots.clear();
  else slots.set(g.id, [g.ammo, g.reserve, +g.ap]);

  const name = first ? primary() : "PM";
  const i = (g.id = Math.max(0, guns.indexOf(name)));
  const lo = getLoadout(name);
  const wStats = weaponStats(lo);
  const gStats = soldierStats(effectiveGear());

  g.optic = !!lo.optic || i === 5;
  g.quiet = i === 4 || wStats.quiet;
  g.grip = !!lo.grip;
  g.magnified = wStats.magnified || (i === 5 && !lo.optic);
  g.fov = i === 5 && !lo.optic ? 19 : wStats.fov;
  g.adsMult = wStats.adsMult * (1 + gStats.ergo * 0.006);
  g.recoilMult = wStats.recoilMult;
  g.hipSpread = wStats.hipSpreadMult;
  g.cap = arsenal[i].cap;

  const [rounds, reserve, ap] = slots.get(i) || [
    g.cap,
    g.cap * (i === 0 ? 2 : i >= 4 ? 3 : 1),
    0,
  ];
  g.ammo = rounds;
  g.reserve = reserve;
  g.ap = !!ap;
  g.auto = arsenal[i].auto;
  g.reload = g.ads = g.kick = g.delay = 0;
  g.aim = g.fire = false;

  // Strict single active viewmodel: wipe previous geometry cleanly
  model.clear();
  adsDot = null;

  // Scale slightly so 1P viewmodel proportions feel crisp across pistols & rifles
  const viewScale = i === 0 ? 1.32 : 1.12;
  const art = buildWeaponObject(arsenal[i].asset, lo);
  art.rotation.y = Math.PI / 2; // +X forward -> -Z into camera view
  art.scale.setScalar(viewScale);

  // Subdue harsh reflective metals for FPS view lighting
  art.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
      const orig = o.material;
      let mat = finishes.get(orig);
      if (!mat) {
        mat = orig.clone();
        if (/red|iron|steel/i.test(orig.name)) {
          mat.color.multiplyScalar(orig.name === "red" ? 0.5 : 0.72);
        }
        mat.roughness = Math.max(0.42, mat.roughness);
        finishes.set(orig, mat);
      }
      o.material = mat;
    }
  });

  // Position weapon comfortably at bottom-right shoulder pocket
  art.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(art, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  art.position.set(
    -center.x,
    -bounds.min.y - size.y * 0.68,
    -bounds.max.z - (i === 0 ? 0.24 : 0.08),
  );
  model.add(art);
  model.updateMatrixWorld(true);

  // Compute exact ADS alignment point (optic lens center if mounted, else top of receiver rail)
  const opticSock = art.getObjectByName("mount_optic");
  const opticDef = lo.optic ? WEAPON_MODS[lo.optic] : undefined;
  if (opticSock && opticDef) {
    const wp = new T.Vector3();
    opticSock.getWorldPosition(wp);
    model.worldToLocal(wp);
    const lensH =
      (opticDef.id === "rds_open_reflex"
        ? 0.025
        : opticDef.id === "rds_holo"
          ? 0.031
          : 0.039) * viewScale;
    adsX = -wp.x;
    adsY = -(wp.y + lensH);
    adsZ = Math.min(0.08, -0.34 - wp.z);
    if (!opticDef.magnified) {
      adsDot = pane(model, wp.y + lensH, wp.z + 0.005, 0.024);
      adsDot.visible = false;
    }
  } else {
    const railTop = bounds.max.y + art.position.y;
    adsX = 0;
    adsY = -(railTop + 0.012);
    adsZ = i === 0 ? 0.04 : 0;
  }

  // Place muzzle flash at mount_muzzle when unsuppressed
  const muzzleSock = art.getObjectByName("mount_muzzle");
  if (muzzleSock) {
    const mp = new T.Vector3();
    muzzleSock.getWorldPosition(mp);
    model.worldToLocal(mp);
    flash.position.set(0.14 + mp.x, -0.10 + mp.y, mp.z - 0.08);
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
      let pack = compatible[g.id].find(has);
      if (pack && use(pack)) {
        g.reserve += g.cap;
        g.ap = /AP|BP/.test(pack);
      } else g.ap = false;
      let n = Math.min(g.cap - g.ammo, g.reserve);
      g.ammo += n;
      g.reserve -= n;
      cue("reload");
    }
  }
  const adsRate = Math.max(8, 15 * g.adsMult);
  g.ads += (+(g.aim && !g.reload && !med.heal) - g.ads) * dt * adsRate;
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
  const hipX = 0.165 + b * 0.013 + g.sway;
  const hipY = -0.10 + Math.cos(a.bob * 2) * 0.008;
  const hipZ = g.id === 0 ? 0.04 : -0.02;

  model.position.set(
    hipX * f + adsX * g.ads,
    hipY * f + adsY * g.ads - g.kick * 0.006,
    hipZ * f + adsZ * g.ads + g.kick * 0.038,
  );
  model.rotation.set(
    g.kick * 0.075 - (g.reload ? Math.sin(g.reload * 1.9) : med.heal ? 0.9 : 0),
    f * 0.06,
    f * (-0.09 + a.lean * 0.18),
  );
  flash.intensity = g.quiet ? 0 : Math.max(0, g.kick - 0.52) * 6;
  camera.fov = 71 - g.ads * (71 - g.fov);
  camera.updateProjectionMatrix();
}
