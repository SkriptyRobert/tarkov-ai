import { gate, sideLights } from "./Architecture";
import * as T from "three";
import { scene } from "../engine/Renderer";
import { part as p, wall as w, sign } from "./PropsFactory";
import { place } from "./AssetManager";
import { sites } from "./Sites";
import { add, targets } from "./Interactables";
import { powered } from "../gameplay/Contracts";
const fans: T.Group[] = [],
  indicators: T.MeshBasicMaterial[] = [];
export function animateSites(t: number) {
  fans.forEach((g, i) => (g.rotation.z = t * (powered.has(i) ? 3 : 0.36)));
  indicators.forEach((m, i) =>
    m.color
      .setHex(powered.has(i) ? 0x72ffa0 : 0xff7822)
      .multiplyScalar(1.6 + 0.5 * Math.sin(4 * t)),
  );
}
function rotor(x: number, y: number, z: number) {
  const g = new T.Group();
  const rim = new T.Mesh(
    new T.TorusGeometry(0.92, 0.065, 7, 32),
    new T.MeshStandardMaterial({ color: 0x575955 }),
  );
  rim.position.set(x, y, z);
  scene.add(rim);
  g.position.copy(rim.position);
  const blade = new T.BoxGeometry(0.23, 0.77, 0.042),
    surface = new T.MeshStandardMaterial({ color: 0x30383a });
  for (let j = 0; j < 7; j++) {
    const m = new T.Mesh(blade, surface),
      angle = (j * 2 * Math.PI) / 7;
    m.rotation.set(0, 0.35, angle, "ZXY");
    m.position.set(-Math.sin(angle) * 0.49, Math.cos(angle) * 0.49, 0);
    g.add(m);
  }
  scene.add(g);
  fans.push(g);
}
export function workshops() {
  sites.forEach(({ x, z, sign: title, paint, name }, i) => {
    const h = [5.7, 7.3, 5.25][i],
      steel = "#333c3c";
    p(x, 0.007, z, 22, 0.035, 16, "stone");
    p(x, h, z, 22.8, 0.22, 16.9, "steel");
    for (const s of [-1, 1]) {
      gate(x, z + s * 7.9, s, s === 1 ? 3 : 1.45, 3.45);
      for (const j of [-5, 0, 5])
        sideLights(x + s * 11.06, z + j, h - 1.6, s, 4.35);
      w(x + 10.9 * s, h / 2, z, 0.24, h, 16, "brick");
      for (const j of [-1, 1]) {
        const width = s === 1 ? 8 : 9.55;
        w(
          x + j * (11 - width / 2),
          h / 2,
          z + s * 7.9,
          width,
          h,
          0.21,
          "stone",
        );
        p(
          x + j * (11 - width / 2),
          1.02,
          z + s * 8.025,
          width,
          2.08,
          0.06,
          paint,
        );
        for (let k = 0; k < 8; k++)
          p(
            x + j * (10.78 - k),
            h * 0.55,
            z + s * 8.09,
            0.058,
            h * 0.84,
            0.083,
            "gun",
          );
      }
      w(x, (h + 3.45) / 2, z + s * 7.9, 6, h - 3.45, 0.26, "steel");
      p(x, h - 0.16, z + s * 8.34, 22.8, 0.39, 0.2, paint);
      for (const q of [-6.9, -2, 3.8, 7.9]) {
        p(x + 10.67 * s, h / 2, z + q, 0.28, h, 0.29, "gun");
        p(x + 10.45 * s, 1.15, z + q, 0.31, 2.3, 0.32, paint);
      }
      p(x + 10.47 * s, 3.2, z, 0.22, 0.21, 15, "#77422a");
      for (const lane of [2.4, 8.5]) {
        for (let j = -7; j < 8; j += 2)
          p(x + lane * s, 0.033, z + j, 0.114, 0.009, 1.56, "#c49741");
      }
      for (let j = -6; j <= 6; j += 3) {
        p(x + s * 5.45, h - 0.84, z + j, 9.7, 0.117, 0.11, "gun");
        p(x + 4.54 * s, h - 0.58, z + j, 0.08, 0.91, 0.08, "gun");
      }
      for (let j = 0; j < 3; j++)
        p(
          x + s * (4.7 + j * 0.32),
          h - 1.09,
          z,
          0.185,
          15.92,
          0.185,
          j === 0 ? paint : "gun",
          "round",
          0,
          Math.PI / 2,
        );
      for (let j = 0; j < 8; j++)
        p(x + (3.42 + j * 0.95) * s, 0.3, z + 8.08, 0.945, 0.59, 0.1, "steel");
      for (let j = 0; j < 4; j++)
        p(x + s * (2.94 + 0.23 * j), 1.2, z - 7.75, 0.14, 2.4, 0.15, "gun");
      p(x + s * 5.84, 1.12, z - 7.746, 8.1, 2.24, 0.099, paint);
      sign(
        x + s * 5.8,
        3.41,
        z - 7.716,
        3.74,
        1.09,
        s < 0 ? "⚡  380 V" : "СЕКТОР   0" + (i + 1),
        steel,
      );
      p(x + s * 7.8, 1.18, z + 7.749, 6, 2.4, 0.064, paint);

      p(x + s * 3.23, 1.67, z + 8.22, 0.21, 3.34, 0.26, steel);
      for (let j = 0; j < 6; j++)
        p(x + s * 3.23, 0.22 + j * 0.52, z + 8.24, 0.23, 0.26, 0.27, "#dfa139");
    }
    for (let q = -7; q <= 7; q += 3.5) {
      p(x, h - 0.44, z + q, 21.8, 0.28, 0.16, "gun");
      p(x, h - 0.88, z + q, 7, 0.094, 0.25, "#ebe9c8");
    }
    for (let j = 0; j < 20; j++)
      p(x - 9.5 + j, h + 0.16, z, 0.081, 0.11, 16.88, "gun");
    sign(x, 3.63, z + 10.67, 6.42, 0.97, title, paint);
    p(x, 3.54, z + 9.3, 7.6, 0.14, 2.66, "steel");
    rotor(x + 6, 3.65, z + 8.18);
    place("exterior_aircon_unit", x - 6, 2.77, z + 8.5, 0, false);
    place("utility_box_02", x + 4.4, 0.03, z + 8.47);
    place("fire_hydrant", x - 9, 0, z + 10.8);
    place("flood_lights", x - 3.98, 0.03, z + 8.64, 0.32);
    place("industrial_storage_cart", x + 5, 0.03, z + 4, -0.17);
    place("old_military_compressor", x - 6, 0.03, z + 4.65, 0.16);
    place("industrial_pipes", x + 10.26, 0.03, z, Math.PI / 2);
    place("industrial_pipes", x - 10.26, 0.03, z, Math.PI / 2);
    for (let j = 0; j < 3; j++) {
      const dx = [-7, 5, 7][j],
        asset = ["electrical_cabinet", "drill_press_01", "office_desk"][i];
      place(asset, x + dx, 0.03, z - 5.8);
    }
    if (i === 2) {
      for (const s of [-1, 1])
        p(x + s * 0.46, h + 4, z, 0.15, 8, 0.15, "steel");
      for (let j = 0; j < 12; j++)
        p(x, h + 0.5 + j * 0.61, z, 1.22, 0.11, 0.14, paint);
      for (let j = 0; j < 4; j++)
        p(x, h + 2 + j * 1.6, z, 3.8, 0.12, 0.15, "steel", "box", 0.47 * j);
    } else
      for (const s of [-1, 1]) {
        p(x + s * 8, h + 1.6, z - 3, 0.95, 3.45, 0.95, "steel", "round");
        for (let j = 0; j < 3; j++)
          p(
            x + s * 8,
            h + 0.5 + j * 1.2,
            z - 3,
            0.99,
            0.33,
            0.99,
            paint,
            "round",
          );
      }
    for (const a of [-1, 1]) {
      const rack = x + a * 8.55;
      for (let j = 0; j < 3; j++) {
        p(rack, 1.94 + j * 0.94, z - 0.06, 1.59, 0.094, 6.8, "gun");
        p(rack - a * 0.79, 1.95 + j * 0.94, z - 0.06, 0.06, 0.122, 6.8, paint);
        for (let b = 0; b < 3; b++)
          if ((j + b + i + a) % 3 !== 0)
            place(
              "military_crate",
              rack,
              2 + j * 0.94,
              z - 2.2 + 2.03 * b,
              Math.PI / 2,
              false,
            );
      }
      for (const dz of [-3.45, 3.29])
        w(rack - a * 0.72, 2.1, z + dz, 0.12, 4.2, 0.12, steel);
    }
    for (let j = 0; j < 6; j++) {
      const u = x - 6.1 + j * 2.39;
      p(u, 0.026, z + 10, 0.83, 0.014, 4, "#554f43");
    }
    const top = place("portable_generator", x - 4.5, 0.03, z + 1);
    add("Zapnout generátor", x - 4.5, top, z + 1);
    targets.at(-1)!.station = i;
    const indicator = new T.MeshBasicMaterial();
    indicators.push(indicator);
    const diode = new T.Mesh(new T.SphereGeometry(0.062, 10, 8), indicator);
    diode.position.set(x - 4.5, top + 0.035, z + 1);
    scene.add(diode);
    sign(
      x - 4.5,
      1.28,
      z + 0.75,
      1.24,
      0.33,
      "⚡  START",
      "#282b28",
      "#ffd485",
    );
    p(x - 4.5, 0.65, z + 0.64, 0.082, 1.3, 0.07, "gun");
    const safe = place("military_safe", x + 4.3, 0.03, z - 2.6, -0.26);
    add("Kurýrní trezor", x + 4.3, safe - 0.52, z - 2.6);
    targets.at(-1)!.vault = i;
    for (const [j, key] of [
      "metal_tool_chest",
      "duffel_bag",
      "military_crate",
      "med_case",
    ].entries()) {
      const dx = x + [-8, 7, -4, 8][j],
        dz = z + [-1, 2, -5, -3][j];
      const y = place(key, dx, 0.03, dz);
      add(
        name + " • " + ["Nářadí", "Taška", "Bedna", "Lékárnička"][j],
        dx,
        y,
        dz,
        ...[
          ["Svíčka", "Šrouby"],
          ["Dolary", "Konzerva"],
          ["5.45×39 PS", "9×19 AP"],
          ["IFAK", "Tourniquet"],
        ][j],
      );
    }
  });
  for (const [x, z] of [
    [-8, 20.8],
    [5.3, 29],
    [3, 52],
    [-9, -40],
    [17, 39],
    [37, 55],
    [-31, 18],
    [10, -43],
    [-29, 48],
  ])
    place("industrial_storage_cart", x, 0, z, 0.1);
  for (const [x, z] of [
    [10, 19.5],
    [-10, 29],
    [7, 40],
    [-6, 55],
    [14, -52],
    [-22, 41],
  ])
    place("flood_lights", x, 0, z, -0.48);
  for (const [x, z] of [
    [-9, 19.3],
    [9.8, 28.5],
    [-14, -9],
    [20, 44],
    [22, -33],
  ])
    place("metal_tool_chest", x, 0, z);
  place("portable_generator", 36, -6, -12);
  place("old_military_compressor", 6, -5, -30);
}
