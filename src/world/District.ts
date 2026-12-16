import { wreck } from "./AssetManager";
import { part as p, wall as w, crate, sign } from "./PropsFactory";
import { solid } from "./CollisionSystem";
import { add } from "./Interactables";
import { blocks } from "./Blocks";
export { blocks } from "./Blocks";
const dark = "#253138",
  orange = "#c85b31",
  cream = "#d0c6a9",
  glass = "#354b54",
  rubber = "#181d21",
  ochre = "#db952f";
function depot(x: number, z: number, name: string, layers: number) {
  let h = layers * 3.6,
    k = layers % 2 ? "brick" : "stone";
  p(x, 0.005, z, 16, 0.04, 12, "stone");
  for (let s of [-1, 1]) {
    w(x + s * 7.9, h / 2, z, 0.24, h, 12, k);
    for (let j of [-1, 1]) w(x + j * 5, 1.8, z + s * 6, 6, 3.6, 0.24, k);
    w(x, 3.25, z + s * 6, 4, 0.7, 0.24, "steel");
    if (layers > 1) w(x, (h + 3.6) / 2, z + s * 6, 16, h - 3.6, 0.25, k);
    for (let f = 0; f < layers; f++) {
      p(x, 3.55 + f * 3.6, z, 16.55, 0.24, 12.6, "stone");
      for (let i = -2; i <= 2; i++) {
        if (!i && !f) continue;
        let a = x + i * 3.05,
          b = 2 + f * 3.6,
          c = z + s * 6.16;
        p(a, b, c, 2.14, 1.75, 0.13, dark);
        for (let j of [-1, 1])
          p(
            a + 0.5 * j,
            b,
            c + s * 0.08,
            0.91,
            1.55,
            0.05,
            (i + f * 5 + j) % 7 === 0 ? "#ab8756" : glass,
          );
        p(a, b + 0.4, c + s * 0.12, 2.14, 0.08, 0.08, dark);
        p(a, b - 0.91, c, 2.33, 0.12, 0.44, "stone");
        if (!f)
          for (let t = -2; t <= 2; t++)
            p(a + t * 0.38, b, c + s * 0.19, 0.035, 1.8, 0.05, "gun");
      }
      for (let j of [-4, 0, 4]) {
        p(x + s * 8.06, 2 + f * 3.6, z + j, 0.16, 1.74, 2.7, dark);
        for (let i of [-1, 1])
          p(
            x + s * 8.16,
            2 + f * 3.6,
            z + j + i * 0.64,
            0.09,
            1.49,
            1.19,
            glass,
          );
      }
    }
    p(x + s * 7.65, h / 2, z + 6.25, 0.18, h, 0.18, "gun", "round");
    p(x + s * 1.98, 1.48, z + 6.2, 0.19, 2.96, 0.21, ochre);
    p(x + s * 5, 0.43, z + 6.14, 6, 0.86, 0.12, layers % 2 ? dark : "#47635e");
  }
  sign(x, 3.51, z + 6.38, 4.7, 1, name, layers === 2 ? "#883c28" : "#2f4848");
  p(x, 2.94, z + 6.92, 5, 0.12, 1.9, "steel");
  for (let j of [-1, 1]) {
    p(x + j * 5.5, 2.9, z + 6.44, 1.85, 0.18, 0.66, dark);
    p(x + j * 5.5, 2.81, z + 6.57, 1.72, 0.07, 0.38, cream);
  }
  p(x, h + 0.78, z, 4, 1.45, 3, "steel");
  for (let i = 0; i < 8; i++)
    p(x - 1.6 + i * 0.44, h + 0.78, z + 1.53, 0.2, 1.05, 0.08, dark);
  p(x + 5, h + 2, z - 3, 0.12, 4, 0.12, orange, "round");
  for (let i = 1; i <= 4; i++)
    p(x + 5, h + 2 + i * 0.46, z - 3, 2 - i * 0.23, 0.06, 0.055, dark);
  w(x - 3, 1.52, z, 0.23, 3.04, 7, "stone");
  if (name === "OŠETŘOVNA" || name === "UBYTOVNA") {
    for (let j of [-3, 0, 3]) {
      w(x + 5, 0.3, z + j, 3, 0.6, 1.58, "gun");
      p(x + 5, 0.69, z + j, 3.04, 0.21, 1.62, "#ccc8ad");
      p(x + 3.98, 0.86, z + j, 0.73, 0.16, 1.29, cream);
      p(x + 5.68, 0.82, z + j, 1.72, 0.1, 1.59, "#5b756b");
    }
    sign(
      x + 4,
      2.1,
      z + 6.39,
      1.6,
      1.5,
      name === "OŠETŘOVNA" ? "+" : "08",
      "#984234",
    );
  } else if (layers === 1 || name === "KOTELNA") {
    for (let i = 0; i < 3; i++) {
      w(x + 6, 1.55, z - 3 + i * 3, 2, 3.1, 2, "steel");
      for (let j = 0; j < 7; j++)
        p(x + 4.96, 1.92 + j * 0.12, z - 3 + i * 3, 0.11, 0.07, 1.62, dark);
      p(x + 6, 2.8, z, 0.3, 0.3, 11, orange);
    }
    crate(x + 3, 0, z + 2);
    crate(x + 3, 0, z - 2);
  } else {
    w(x + 4, 0.48, z + 1, 5, 0.96, 0.8, "wood");
    p(x + 4, 1, z + 1, 5.25, 0.09, 1, dark);
    for (let t of [-1, 1]) {
      p(x + 4 + t, 1.32, z + 1, 0.78, 0.62, 0.22, dark);
      p(x + 4 + t, 1.34, z + 1.12, 0.69, 0.49, 0.04, glass);
    }
  }
  crate(x - 5, 0, z - 2, true);
  add(
    name,
    x - 5,
    0.65,
    z - 2,
    ...(name === "OŠETŘOVNA"
      ? ["IFAK", "Tourniquet", "Painkillers"]
      : layers === 3
        ? ["Watch", "AP"]
        : ["IFAK", "Frag"]),
  );
}
function truck(x: number, z: number, c: string) {
  wreck(x, z);
}
function gantry(z: number) {
  for (let x of [-9, 9]) {
    w(x, 3.45, z, 0.36, 6.9, 0.45, "gun");
    p(x, 1.16, z, 0.48, 2.32, 0.55, ochre);
    for (let j = 0; j < 5; j++) p(x, 0.41 + j * 0.4, z, 0.49, 0.17, 0.56, dark);
  }
  for (let h of [6.1, 7.2]) p(0, h, z, 18.55, 0.16, 1.2, "gun");
  for (let x = -9; x <= 9; x += 1.5) p(x, 6.64, z, 0.14, 1.1, 0.98, orange);
  for (let y of [6.58, 7.64])
    p(0, y, z, 0.68, 19, 0.68, orange, "round", Math.PI / 2, Math.PI / 2);
  sign(
    0,
    6.72,
    z + 0.64,
    7.8,
    1.75,
    z > 0 ? "← KLINIKA    •    BUNKR →" : "↑   SEVER    /    EXIT",
  );
}
export const roads = [
  [-33, 61, 65, 6],
  [33, 54, 65, 5],
  [-33, 12, 65, 5],
  [34, -16, 67, 6],
  [0, -55, 126, 5],
  [-56, 0, 5, 158],
  [28, 0, 5, 153],
];
export function district(foundry = false) {
  for (let b of blocks) depot(...b);
  for (let [x, z, width, depth] of roads) {
    if (foundry && z === 12) {
      x = -39;
      width = 53;
    }
    if (foundry && z === -16) {
      x = 40;
      width = 55;
    }
    p(
      x,
      -0.006 + roads.findIndex((a) => a[0] === x && a[1] === z) * 0.0003,
      z,
      width,
      0.013,
      depth,
      "road",
    );
  }
  gantry(40);
  if (!foundry) gantry(-32);
  truck(5, 51, "#677056");
  truck(foundry ? -18 : -11, 27, orange);
  truck(-4, foundry ? -41 : -31, "#4e6465");
  truck(30, -21, cream);
  truck(-33, 47, dark);
  truck(9, -51, orange);
  for (let [x, z] of [
    [-45, 50],
    [47, 34],
    [49, -30],
    [-38, -15],
    [-19, -25],
    [17, -16],
  ]) {
    for (let s of [-1, 1]) {
      let a = x + 3.25 * s;
      p(a, 4.4, z, 5.76, 8.8, 5.76, "steel", "round");
      solid(a, 4.4, z, 5.4, 8.8, 5.4);
      for (let h of [0.3, 2, 6, 8.8])
        p(a, h, z, 5.93, 0.19, 5.93, orange, "round");
      for (let j = 0; j < 15; j++) {
        let t = (j * 6.283) / 15;
        p(
          a + 2.8 * Math.sin(t),
          9.35,
          z + 2.8 * Math.cos(t),
          0.063,
          1.15,
          0.063,
          dark,
        );
      }
      p(a, 9.9, z, 5.9, 0.068, 5.9, dark, "round");
      sign(a, 4.38, z + 2.93, 2.5, 1.18, s > 0 ? "T–02" : "T–01", orange);
    }
  }
  for (let z of [-75, -72]) {
    p(0, 0.085, z, 180, 0.14, 0.12, "gun");
    for (let x = -88; x < 90; x += 0.86)
      p(x, 0.038, z, 0.26, 0.075, 4.6, "wood");
  }
  for (let x of [-46, -31, 22, 44]) {
    w(x, 2.2, -73.5, 13, 3, 3.7, "steel");
    for (let i = -6; i <= 6; i++) p(x + i, 2.2, -73.5, 0.1, 3.15, 3.91, orange);
    for (let i of [-5, -4, 4, 5])
      p(x + i, 0.52, -73.5, 1.05, 3, 1.05, dark, "round", 0, 1.57);
  }
  for (let [x, z] of [
    [-10, 63],
    [10, 36],
    [foundry ? -17 : -11, -20],
    [-28, -11],
    [13, -43],
    [-43, 16],
    [42, 17],
    [-31, -52],
    [33, -60],
    [38, 70],
    [-17, 37],
    [16, 8],
  ]) {
    for (let i = 0; i < 3; i++) {
      let a = x + i * 1.84;
      crate(a, 0, z);
      if (i === 1) crate(a, 1.27, z);
    }
    for (let j = 0; j < 5; j++)
      p(x - 2, 0.08 + j * 0.16, z, 1.67, 0.11, 1.39, "wood");
    solid(x - 2, 0.4, z, 1.67, 0.8, 1.39);
  }
  for (let [x, z] of [
    [-23, 36],
    [16, 32],
    [-36, -43],
    [33, -33],
    [-36, 18],
    [33, 73],
    [-5, 82],
  ]) {
    for (let i = 0; i < 6; i++) {
      w(x + i * 2, 1.05, z, 1.98, 2.1, 0.19, "steel");
      p(x + i * 2 - 1, 1.2, z, 0.13, 2.4, 0.16, dark);
    }
    p(x + 5, 2.11, z, 12.2, 0.12, 0.24, orange);
  }
  if (foundry) return;
  // Painted freight lanes, roof trusses and overhead conduit
  for (let s of [-1, 1]) {
    for (let i = -13; i < 14; i += 2)
      p(3.47 * s, 0.038, i, 0.12, 0.013, 1.56, ochre);
    for (let z of [-12, -4, 4, 12]) {
      p(0, 7.64, z, 31.9, 0.13, 0.16, dark);
      for (let j = -7; j < 8; j++) p(j * 2, 8.16, z, 0.13, 1.17, 0.15, dark);
    }
    for (let x of [6, 6.41])
      p(
        x * s,
        7.28,
        0,
        0.26,
        29,
        0.26,
        s > 0 ? orange : dark,
        "round",
        0,
        1.57,
      );
    for (let z of [-10, -2, 6, 12]) {
      p(15.56 * s, 2.1, z, 0.41, 4.2, 0.42, orange, "round");
      p(15.56 * s, 4.2, z, 0.63, 0.3, 0.64, dark, "round");
    }
  }
  for (let i = 0; i < 8; i++)
    p(-15 + i * 4, 7.9, 15.59, 3.6, 1.85, 0.13, glass);
  for (let i = -16; i <= 16; i++) p(i, 7.88, 15.67, 0.065, 1.93, 0.09, dark);
  p(0, 7.82, 15.68, 32, 0.08, 0.09, dark);
}
