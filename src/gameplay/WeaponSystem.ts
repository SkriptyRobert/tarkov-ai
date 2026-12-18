import { overlayArt, updateArt } from "../engine/ViewArt";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { arsenal } from "./Arsenal";
import { model as prefab } from "../world/AssetManager";
import * as T from "three";
import { view, camera } from "../engine/Renderer";
import { mats } from "../engine/ProceduralTextures";
import { player } from "./PlayerController";
import { guns } from "./GridInventory";
import { save, primary, has, use } from "./GameState";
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
  laser: false,
  sway: 0,
};
const model = new T.Group(),
  flash = new T.PointLight(0xff9d39, 0, 2),
  slots = new Map<number, number[]>();
view.add(model, flash);
flash.position.set(0.13, -0.08, -0.85);
const metal = mats.gun.clone(),
  black = mats.gun.clone(),
  brown = mats.wood.clone(),
  glove = mats.bag.clone();
black.color.set(0x454950);
metal.color.set(0x65696a);
brown.color.set(0xad6742);
glove.color.set(0x47483f);
const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.095),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 40);
const finishes = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
const finish = new T.MeshStandardMaterial({
  color: 0x30373b,
  roughness: 0.48,
  metalness: 0.65,
});
export function equip(first = true, reset = false) {
  let g = gun;
  if (reset) slots.clear();
  else slots.set(g.id, [g.ammo, g.reserve, +g.ap]);
  let name = first ? primary() : "PM",
    i = (g.id = guns.indexOf(name)),
    mod = (s: string) => save.mods.includes(name + " " + s);
  g.optic = mod("Optic") || i === 5;
  g.quiet = i === 4 || mod("Suppressor");
  g.grip = mod("Foregrip");
  g.laser = mod("Laser");
  g.cap = arsenal[i].cap + (mod("Extended") ? 6 : 0);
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
  model.clear();
  if (i === 3) return;
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material = metal,
    round = false,
  ) {
    let a = new T.Mesh(round ? tube : box, m);
    a.position.set(x, y, z);
    a.scale.set(w, round ? d : h, round ? h : d);
    if (round) a.rotation.x = Math.PI / 2;
    model.add(a);
    return a;
  }
  function mountAtt(
    asset: string,
    x: number,
    y: number,
    z: number,
    align: "center" | "top" | "bottom" = "center",
    scale = 1,
  ) {
    const holder = new T.Group();
    const att = prefab(asset);
    att.rotation.y = Math.PI / 2;
    att.scale.setScalar(scale);
    const b = new T.Box3().setFromObject(att, true);
    const h = b.max.y - b.min.y;
    att.position.y -=
      align === "top" ? b.max.y : align === "center" ? b.min.y + h * 0.5 : b.min.y;
    holder.position.set(x, y, z);
    holder.add(att);
    model.add(holder);
    return holder;
  }
  const len = arsenal[i].length,
    base = i ? -0.25 : -0.46,
    Y = g.optic ? -0.126 : -0.108;
  if (i >= 4) {
    const art = prefab(arsenal[i].asset);
    art.rotation.y = Math.PI / 2;
    const bounds = new T.Box3().setFromObject(art, true);
    art.position.set(
      0,
      -bounds.max.y - (g.optic ? 0.045 : 0.028),
      -bounds.max.z - 0.086,
    );
    // Subdue reflective paint and bevel the exposed rear edge of the foreground art.
    art.traverse((o) => {
      if (o instanceof T.Mesh && /red|iron|steel/.test(o.material.name)) {
        const original = o.material as T.MeshStandardMaterial;
        let mat = finishes.get(original);
        if (!mat) {
          mat = original.clone();
          mat.color.multiplyScalar(original.name === "red" ? 0.46 : 0.64);
          mat.roughness = Math.max(0.56, mat.roughness);
          finishes.set(original, mat);
        }
        o.material = mat;
      }
    });
    model.add(art);
    const y = g.optic ? -0.064 : -0.05;
    part(0, y, -0.33, 0.07, 0.031, 0.12, finish);
    for (const side of [-1, 1])
      part(side * 0.03, y + 0.006, -0.326, 0.009, 0.021, 0.118, black);
    if (g.quiet && i !== 4)
      mountAtt("att_suppressor", 0, -0.12, -arsenal[i].length - 0.09, "center");
    if (g.grip) {
      const gz = i === 6 ? -0.36 : -Math.min(0.6, arsenal[i].length * 0.56);
      mountAtt("att_grip", 0, -0.175, gz, "top", 0.92);
    }
    if (g.laser) {
      const lz = i === 6 ? -0.34 : -Math.min(0.56, arsenal[i].length * 0.52);
      const peg = mountAtt("att_laser", 0.044, -0.108, lz, "center", 0.92);
      const dot = new T.Mesh(
        box,
        new T.MeshBasicMaterial({ color: 0xff2b2b }),
      );
      dot.scale.set(0.007, 0.007, 0.01);
      dot.position.set(0, 0.004, -0.056);
      peg.add(dot);
    }
  } else {
    part(0, Y, base - len * 0.42, 0.084, 0.093, len * 0.84, black);
    part(
      0,
      Y + 0.035,
      base - len * 0.36,
      0.078,
      0.073,
      len * 0.73,
      black,
      true,
    );
    part(0, Y + 0.031, base + 0.008, 0.068, 0.054, 0.021, metal);
    part(0, Y + 0.045, base + 0.022, 0.032, 0.011, 0.02, black);
    part(0, Y - 0.11, base - 0.059, 0.076, 0.175, 0.1, black).rotation.x = 0.22;
    part(0.019, Y - 0.18, base + 0.058, 0.13, 0.168, 0.33, glove).rotation.x =
      0.44;
    part(0.067, Y - 0.231, base + 0.22, 0.15, 0.17, 0.22, glove).rotation.y =
      0.34;
    if (i) {
      part(0, Y - 0.145, base - 0.22, 0.062, 0.23, 0.094, metal).rotation.x =
        i === 3 ? -0.24 : 0.06;
      part(
        0,
        Y,
        base - len * 0.78,
        0.092,
        0.098,
        len * 0.37,
        i === 2 || i === 5 ? brown : black,
      );
      part(
        -0.037,
        Y - 0.068,
        base - len * 0.74,
        0.145,
        0.121,
        0.19,
        glove,
        true,
      );
      for (let j = 0; j < 4; j++)
        part(
          -0.068,
          Y - 0.026,
          base - len * 0.74 + j * 0.033,
          0.065,
          0.09,
          0.03,
          glove,
          true,
        );
      part(
        -0.149,
        Y - 0.159,
        base - len * 0.61,
        0.137,
        0.16,
        0.38,
        glove,
        true,
      ).rotation.y = -0.63;
      for (let j = 0; j < 20; j++)
        part(0, Y + 0.069, base - 0.02 - j * 0.014, 0.068, 0.011, 0.008, black);
      for (let j = 0; j < 8; j++)
        part(0, Y, base - len * 0.64 - j * 0.017, 0.097, 0.106, 0.007, metal);
      part(0, Y, base - len, 0.043, 0.043, 0.24, metal, true);
      if (i === 2)
        part(0, Y - 0.052, base - len, 0.041, 0.041, 0.22, black, true);
    }
    if (g.quiet) mountAtt("att_suppressor", 0, Y, base - len - 0.1, "center", 0.9);
    if (g.grip && i > 0)
      mountAtt("att_grip", 0, Y - 0.05, base - len * 0.56, "top", 0.9);
    if (g.laser) {
      const peg = mountAtt(
        "att_laser",
        i > 0 ? 0.048 : 0,
        i > 0 ? Y + 0.005 : Y - 0.048,
        base - len * (i > 0 ? 0.58 : 0.48),
        i > 0 ? "center" : "top",
        0.88,
      );
      const dot = new T.Mesh(
        box,
        new T.MeshBasicMaterial({ color: 0xff2b2b }),
      );
      dot.scale.set(0.007, 0.007, 0.01);
      dot.position.set(0, 0.004, -0.052);
      peg.add(dot);
    }
    for (let j of [-1, 1]) {
      part(j * 0.044, Y - 0.004, base - 0.13, 0.008, 0.036, 0.16, metal);
      part(j * 0.033, Y + 0.044, base - 0.022, 0.013, 0.028, 0.034, black);
    }
  }
  if (i < 3) {
    const mount = i === 0 ? -0.495 : -0.316;
    part(0, g.optic ? -0.07 : -0.053, mount, 0.063, 0.029, 0.092, finish);
    for (const side of [-1, 1]) {
      part(side * 0.03, -0.091, base + 0.022, 0.009, 0.038, 0.007, black);
      part(side * 0.028, -0.091, base + 0.026, 0.003, 0.022, 0.003, finish);
    }
  }
  model.add(overlayArt(i, g.optic));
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
    g.reload = Math.max(0, g.reload - dt * reloadSpeedMult());
    if (!g.reload) {
      const pack = compatible[g.id].find(has);
      if (
        pack &&
        (g.reserve < g.cap - g.ammo || /AP|BP/.test(pack)) &&
        use(pack)
      ) {
        g.reserve += g.cap;
        g.ap = /AP|BP/.test(pack);
      } else g.ap = false;
      let n = Math.min(g.cap - g.ammo, g.reserve);
      g.ammo += n;
      g.reserve -= n;
      cue("reload");
    }
  }
  g.ads += (+(g.aim && !g.reload && !med.heal) - g.ads) * dt * 16;
  if (g.ads < 0.001) g.ads = 0;
  g.delay -= dt;
  g.kick *= 0.82;
  if (g.fire && !g.reload && !med.heal && g.delay <= 0) {
    if (g.ammo) {
      g.ammo--;
      shoot();
      g.kick = g.grip ? 0.72 : 1;
      g.delay = arsenal[g.id].cycle;
      a.pitch += (g.id === 2 ? 0.04 : 0.008) * (g.grip ? 0.68 : 1);
    } else reload();
    if (!g.auto) g.fire = false;
  }
  updateArt(g.ads);
  let f = 1 - g.ads,
    b = Math.sin(a.bob);
  g.sway *= 0.86;
  model.position.set(
    (0.156 + b * 0.014 + g.sway) * f,
    (-0.109 + Math.cos(a.bob * 2) * 0.009) * f - g.kick * 0.007,
    0.032 * f + g.kick * 0.044 - (g.id >= 4 ? 0.075 * f : 0),
  );
  model.rotation.set(
    g.kick * 0.087 - (g.reload ? Math.sin(g.reload * 1.9) : med.heal ? 0.9 : 0),
    f * 0.116,
    f * (-0.13 + a.lean * 0.18),
  );
  flash.intensity = g.quiet ? 0 : Math.max(0, g.kick - 0.58) * 6;
  camera.fov = 71 - g.ads * (g.id === 5 ? 52 : 21);
  camera.updateProjectionMatrix();
}
