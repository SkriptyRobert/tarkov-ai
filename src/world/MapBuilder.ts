import { controlRoom } from "./Architecture";
import { landscape } from "./Landscape";
import { animateAir } from "./Atmosphere";

import { workshops, animateSites } from "./Workshops";
import * as T from "three";
import { scene } from "../engine/Renderer";
import { beam } from "../engine/VolumetricLights";
import { district } from "./District";
import { part as p, wall as w, sign, bake, crate } from "./PropsFactory";
import { add } from "./Interactables";
import { solid } from "./CollisionSystem";
const V = T.Vector3,
  rand = Math.random,
  iron = "#303738",
  red = "#98432a",
  gold = "#e2ac48";
const lights: T.PointLight[] = [];
function lamp(x: number, y: number, z: number, warm = true, h = y) {
  let c = warm ? 0xffad52 : 0xbbebff;
  p(x, y + 0.13, z, 1.3, 0.28, 0.58, iron);
  let a = new T.Mesh(
    new T.BoxGeometry(1.13, 0.09, 0.46),
    new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(5) }),
  );
  a.position.set(x, y, z);
  scene.add(a);
  let l = new T.PointLight(c, 24, 13, 1.6);
  l.position.set(x, y - 0.4, z);
  lights.push(l);
  scene.add(l);
  beam(scene, a.position, new V(x + 1, y - h, z + 1), 2, c, 0.18);
}
export const exits = [-66, 0, 66].map((x) => {
  let g = new T.Group();
  scene.add(g);
  g.position.set(x, 0, -80);
  let l = new T.PointLight(0x33ff88, 18, 8);
  l.position.y = 0.6;
  g.add(l);
  for (let i = 0; i < 30; i++) {
    let a = new T.Mesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshBasicMaterial({
        color: 0x42ff89,
        opacity: 0.115,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    g.add(a);
  }
  return g;
});
export function animateMap(t: number) {
  animateAir(t);
  animateSites(t);
  lights.forEach(
    (l, i) =>
      (l.intensity =
        16 + 3 * Math.sin(t * 21 + i) + (i === 2 ? 12 * Math.sin(5 * t) : 0)),
  );
  for (let g of exits)
    g.children.forEach((a, i) => {
      if (!i) {
        (a as T.PointLight).intensity = 26 + 9 * Math.sin(t * 5);
        return;
      }
      let y = (i * 0.52 + t * 1.6) % 15;
      a.position.set(0.13 * y * Math.sin(y + t), y, 0.08 * y * Math.cos(y + t));
      a.scale.setScalar(0.24 + y * 0.094);
    });
}
function cache(x: number, y: number, z: number, ...items: string[]) {
  crate(x, y, z, true);
  add("Vojenská bedna", x, y + 0.8, z, ...items);
}
export function build(foundry = false) {
  landscape(foundry);
  if (foundry) {
    for (let [z, d] of [
      [-68, 64],
      [67, 66],
    ])
      p(0, -0.05, z, 16, 0.1, d, "road");
  } else {
    p(0, -0.05, 0, 16, 0.1, 200, "road");
  }
  p(-14, -0.045, 49, 22, 0.1, 21, "road");
  for (let s of [-1, 1]) {
    w(s * 99, 2, 0, 1, 5, 200);
    w(0, 2, s * 99, 200, 5, 1);
    for (let i = -96; i < 98; i += 4) {
      p(s * 98, 2.6, i, 0.33, 5.2, 0.35, "stone");
      p(i, 2.6, s * 98, 0.35, 5.2, 0.33, "stone");
    }
  }
  if (foundry) {
    controlRoom();
    add("Vojenský trezor", -10.68, 4.7, -15.73, "GPU", "Watch", "SVD");
    cache(-1, -5, -22, "Armor II", "IFAK");
    cache(8, -5, -32, "VSS", "Frag");
    cache(-2, 0, -30, "Watch", "AP");
    cache(-5, 0, 5, "IFAK", "Tourniquet");
    cache(4, 0, 14, "Frag", "AP");
  } else {
    // depot
    p(0, -0.025, 0, 32, 0.1, 30, "stone");
    for (let s of [-1, 1]) {
      for (let a of [-1, 1]) {
        w(9.8 * a, 4.6, s * 15, 12.4, 9.2, 0.45, "brick");
        w(16 * s, 4.6, a * 9, 0.45, 9.2, 12, "steel");
      }
      w(0, 7.3, s * 15, 7.3, 3.8, 0.46, "steel");
      w(16 * s, 7.3, 0, 0.45, 3.8, 6, "steel");
      for (let x = -15; x <= 15; x += 5) {
        p(x, 7.5, s * 15.3, 4.85, 3, 0.18, "steel");
        if (x !== 0) p(x, 4.6, s * 15.5, 0.24, 9.2, 0.3, iron);
      }
      for (let z of [-12, -4, 4, 12]) {
        w(8 * s, 4.5, z, 0.55, 9, 0.55);
        p(8 * s, 1.1, z, 0.61, 2.2, 0.61, gold);
        p(0, 8.7, z, 32, 0.4, 0.32, iron);
      }
      p(12 * s, 9.3, 0, 9, 0.24, 31, "steel");
      for (let z = -12; z <= 12; z += 6) {
        p(5 * s, 9.3, z, 5, 0.24, 3.5, "steel");
        beam(
          scene,
          new V(s * 5, 9, z + 3),
          new V(s * 5 + 4, 0, z + 6),
          2.6,
          0xffe6bc,
          0.21,
        );
      }
      for (let z of [-3, 4, 10]) {
        crate(9 * s, 0, z);
        crate(10.8 * s, 0, z);
        crate(10 * s, 1.27, z);
      }
    }
    p(0, 9.3, 0, 5, 0.25, 31, "steel");
    sign(0, 7.35, 15.79, 7.8, 2, "СКЛАД   17");
    sign(0, 5.8, 15.82, 5, 0.72, "WAREHOUSE", "#b98332", "#221f1c");
    lamp(0, 5.34, 15.8);
    lamp(-4, 7, -4, false);
    for (let i = 0; i < 24; i++)
      p(-12, (i + 0.5) / 6, 5.75 - i * 0.5, 4, 0.17, 0.5, "steel");
    p(0, 3.91, -10.5, 32, 0.18, 9, "steel");
    for (let i = -10; i < 16; i += 2) p(i, 4.55, -6, 0.06, 1.1, 0.06, gold);
    for (let y of [4.5, 5.1]) p(3, y, -6, 26, 0.07, 0.07, gold);
    w(3, 5.5, -11.5, 0.24, 3, 7, "stone");
    w(4.4, 5.5, -8, 2.8, 3, 0.22);
    w(12.1, 5.5, -8, 7.8, 3, 0.22);
    sign(7, 7.36, -7.8, 4, 0.76, "OFFICE  /  02");
    w(12, 4.7, -13, 1.5, 1.4, 1, "gun");
    add("Vojenský trezor", 12, 5, -12.4, "GPU", "Watch", "SVD");
    cache(-5, 0, 3, "IFAK", "Watch");
    cache(5, 0, -4, "MP5", "AP");
    for (let x of [12, 14])
      for (let z of [-4, 0, 4]) {
        w(x, 2, z, 0.16, 4, 0.16, red);
        for (let y of [1, 2.6, 4]) p(13, y, z, 2, 0.14, 4, "steel");
      }
  }
  // service tunnel
  for (let i = 0; i < 32; i++)
    p(36, -(i + 0.5) * 0.1875, 31.75 - i * 0.5, 8, 0.2, 0.5, "stone");
  for (let x of [32, 40]) w(x, -2.8, 24, 0.25, 6.65, 16);
  sign(36, 2.38, 32.16, 7, 1.16, "↓   BUNKER   04");
  p(36, 2.38, 32.1, 7.08, 1.22, 0.08, "#243336");
  for (let x of [32.6, 39.4]) p(x, 1.48, 32, 0.16, 3.04, 0.16, gold);
  p(38, -6.11, 0.5, 28, 0.22, 31, "stone");
  p(38, -1.7, 0.5, 28, 0.4, 31, "stone");
  w(38, -0.98, 16, 28, 1.92, 0.4, "stone");
  for (let x of [24, 52]) w(x, -4, 0.5, 0.5, 5, 31);
  w(38, -4, -15, 28, 5, 0.4);
  w(28, -4, 16, 8, 5, 0.4);
  w(46, -4, 16, 12, 5, 0.4);
  for (let x of [32, 40]) {
    w(x, -4, 9, 0.36, 5, 14);
    w(x, -4, -5, 0.36, 5, 6);
    p(
      x + (x === 32 ? 0.5 : -0.5),
      -2.6,
      5,
      0.22,
      20,
      0.22,
      red,
      "round",
      0,
      1.57,
    );
  }
  lamp(36, -2.2, 11, true, 4);
  lamp(36, -2.2, -2, false, 4);
  lamp(46, -2.2, -9, true, 4);
  w(46, -5, -11, 5, 2, 3, "wood");
  for (let x = 44; x <= 48; x += 0.3) p(x, -5, -9.45, 0.12, 1.4, 0.15, iron);
  sign(36, -3.7, -14.7, 6, 1.4, "ГЕНЕРАТОР →");
  cache(39, -6, 4, "AK-74M", "Frag");
  cache(28, -6, -10, "VSS", "Armor III");
  // station (АЗС • КАРСК-92)
  p(-14, 5, 49, 20, 0.56, 16, red);
  p(-14, 4.62, 49, 20.2, 0.22, 16.2, "#e1cc9b");
  for (const z of [44, 49, 54]) p(-14, 4.42, z, 19.6, 0.16, 0.22, iron);
  for (const x of [-21, -15, -9]) p(x, 4.42, 49, 0.2, 0.16, 15.6, iron);
  sign(-14, 5.32, 57.14, 9, 1.54, "БЕНЗИН   //   92", "#a03b21");
  for (let x of [-21, -9])
    for (let z of [44, 54]) {
      p(x, 0.16, z, 0.68, 0.32, 0.68, iron);
      w(x, 2.4, z, 0.44, 4.5, 0.44, iron);
      p(x + 1.15, 0.08, z, 2.5, 0.16, 1.18, "stone");
      p(x + 1.15, 0.17, z, 2.38, 0.04, 1.06, "#46494b");
      for (const s of [-1, 1])
        p(x + 2.25, 0.48, z + s * 0.44, 0.16, 0.88, 0.16, "#d9a22b", "round");
    }
  lamp(-13, 4.45, 51, false);
  lamp(-19, 4.45, 47, false);
  cache(-18, 0, 46, "IFAK", "Frag", "Kanystr");
  // Operator kiosk (КАССА)
  w(-24.8, 1.45, 49, 0.24, 2.9, 3.8, "brick");
  w(-23.2, 1.45, 50.8, 3.4, 2.9, 0.24, "brick");
  w(-21.6, 0.55, 49, 0.24, 1.1, 3.8, "brick");
  w(-21.6, 2.55, 49, 0.24, 0.7, 3.8, "brick");
  w(-24.2, 1.45, 47.2, 1.4, 2.9, 0.24, "brick");
  w(-21.95, 1.45, 47.2, 0.7, 2.9, 0.24, "brick");
  p(-23.2, 3.02, 49, 3.9, 0.26, 4.2, red);
  p(-23.2, 2.86, 49, 3.96, 0.1, 4.26, "#e1cc9b");
  p(-21.56, 1.65, 49, 0.06, 1.1, 2.8, "#182428");
  p(-22.45, 0.52, 49.4, 0.8, 1.04, 2.1, "wood");
  sign(-21.45, 2.55, 49, 2.3, 0.44, "КАССА  •  АЗС 04", "#242a2d", "#e8dfc5", Math.PI / 2);
  add("Bunda", -22.5, 1.25, 49.4, "Watch", "Roubly");
  // Price totem at gas station entrance
  w(-8.4, 2.05, 56.4, 0.34, 4.1, 1.56, "#272b2e");
  p(-8.4, 4.16, 56.4, 0.42, 0.16, 1.72, red);
  for (const [idx, row] of [
    "АИ–92  •  48",
    "АИ–95  •  52",
    "ДТ     •  51",
  ].entries()) {
    const sy = 3.55 - idx * 0.52;
    sign(-8.21, sy, 56.4, 1.42, 0.42, row, "#181d20", "#f4b94b", Math.PI / 2);
    sign(-8.59, sy, 56.4, 1.42, 0.42, row, "#181d20", "#f4b94b", -Math.PI / 2);
  }
  for (let [x, z] of [
    [14, 48],
    [20, 42],
    [-24, 22],
    [22, -33],
    [-18, -41],
    [foundry ? 16 : 12, 24],
    [-30, 50],
  ]) {
    w(x, 1.5, z, 4, 3, 10, "steel");
    for (let i = -2; i <= 2; i++)
      p(x + i * 0.93, 1.5, z + 5.06, 0.08, 3, 0.1, iron);
    for (let i of [0, 3]) p(x, i, z, 4.15, 0.12, 10.15, red);
    sign(x, 2, z + 5.13, 2.4, 0.64, "SEV • 17");
  }
  for (let z of foundry ? [60, -46] : [34, 60, -46])
    for (let x of [-5, 5]) {
      w(x, 0.52, z, 5, 1, 1);
      for (let i = -2; i <= 2; i++)
        p(x + i, 0.69, z + 0.52, 0.48, 0.42, 0.04, iron);
    }
  for (let x of [11, 16])
    for (let z of [60, 65]) w(x, 4, z, 0.32, 8, 0.32, iron);
  for (let y of [6, 9]) p(13.5, y, 62.5, 6, 0.3, 6, "steel");
  w(13.5, 6.7, 62.5, 5, 1.4, 5, "wood");
  lamp(13, 8, 59);
  for (let x of [-32, 30, 37]) {
    p(x, 14, -24, 3, 28, 3, "brick", "round");
    solid(x, 4, -24, 2.75, 8, 2.75);
    for (let y of [21, 25, 28])
      p(x, y, -24, 3.12, 1.55, 3.12, "#dad0ba", "round");
  }
  for (let x of [-27, 8])
    for (let z = -66; z <= 70; z += 22) {
      if (x === 8 && Math.abs(z) < (foundry ? 37 : 17)) continue;
      p(x, 4, z, 0.19, 8, 0.19, iron);
      p(x, 8, z, 1.8, 0.12, 0.18, iron);
      for (let i = 0; i < 3; i++)
        p(x + i * 0.64 - 0.64, 8, z, 0.04, 0.04, 22, iron);
    }
  for (let i = 0; i < 35; i++) {
    let x = 19 + rand() * 7,
      z = rand() * 84 - 42;
    p(x, 0.55, z, 0.84, 1.1, 0.84, red, "round");
    solid(x, 0.55, z, 0.8, 1.1, 0.8);
    for (let y of [0.2, 0.9]) p(x, y, z, 0.89, 0.06, 0.89, iron, "round");
  }
  // Customs weighbridge. Leave the west lane and the booth door open.
  if (foundry) {
    const x = -6.1,
      z = 57.3;
    w(x, 1.27, z - 1.42, 3.54, 2.54, 0.15, "steel");
    w(x - 1.69, 1.27, z, 0.15, 2.54, 2.84, "steel");
    for (const y of [0.57, 2.36]) {
      const h = y === 0.57 ? 1.14 : 0.36;
      w(x, y, z + 1.39, 3.54, h, 0.15, "steel");
      w(x + 1.69, y, z + 0.58, 0.15, h, 1.66, "steel");
    }
    for (let i = 0; i < 5; i++)
      p(x - 1.68 + 0.84 * i, 1.65, z + 1.37, 0.063, 1.16, 0.11, iron);
    for (let i = -1; i <= 1; i++)
      p(x + 1.69, 1.65, z + 0.58 + 0.8 * i, 0.104, 1.18, 0.067, iron);
    for (let j = 0; j < 12; j++)
      p(x - 1.65 + 0.3 * j, 0.56, z + 1.48, 0.055, 1.08, 0.04, iron);
    p(x, 2.61, z, 4.14, 0.18, 3.42, iron);
    p(x, 2.73, z, 4.22, 0.065, 3.51, red);
    sign(x, 2.36, z + 1.49, 3.35, 0.35, "ТАМОЖНЯ   /   КПП 01", red);
    p(x + 1.21, 3.41, z, 0.082, 1.39, 0.082, iron, "round");
    p(x + 1.21, 4.16, z, 0.41, 0.16, 0.29, gold);
    w(-3.65, 0.57, z, 0.36, 1.14, 0.36, red);
    for (let j = 0; j < 12; j++)
      p(-3.65, 1.1 + j * 0.31, z, 0.14, 0.316, 0.14, j % 2 ? "#ded9b8" : red);
    cache(x - 0.56, 0, z, "9×18 PM", "Dolary", "Office key");
  }
  workshops();
  district(foundry);
  bake();
}
