import { part as p, sign } from "./PropsFactory";
import { solid } from "./CollisionSystem";
import { trackZ as z, random, crossings } from "./Land";
const sides = [-1, 1],
  half = Math.PI / 2;
export const wagons: [number, string][] = [
  [-46, "freight"],
  [-31, "tank"],
  [18, "marine"],
  [43, "tank"],
];
export function railway() {
  const rng = random(308);
  p(0, 0.01, z, 194, 0.062, 4.4, "ballast");
  for (let x = -96; x <= 96; x += 0.69) {
    p(x, 0.069, z, 0.24, 0.082, 2.77, "tie", "box", (rng() - 0.5) * 0.032);
    for (const s of sides) p(x, 0.112, z + s * 0.79, 0.19, 0.04, 0.32, "frame");
  }
  for (const s of sides) {
    const a = z + s * 0.79;
    p(0, 0.143, a, 194, 0.045, 0.155, "rust");
    p(0, 0.19, a, 194, 0.093, 0.058, "rust");
    p(0, 0.239, a, 194, 0.038, 0.086, "gun");
    for (let i = 0; i < 500; i++) {
      const x = rng() * 191 - 95.5,
        r = 0.04 + rng() * 0.16;
      p(
        x,
        0.04,
        z + s * (1.31 + rng() * 0.89),
        r,
        r * 0.51,
        r * 0.81,
        "#5d564b",
        "rock",
        rng() * 6,
        rng(),
      );
    }
  }
  for (const [x, w] of crossings) {
    for (const s of sides) {
      for (let i = 0; i < 5; i++)
        p(x, 0.11, z + (0.99 + i * 0.269) * s, w, 0.22, 0.257, "tie");
      p(x, 0.11, z + 2.49 * s, w, 0.22, 0.68, "ballast", "box", 0, 0.29 * s);
    }
    for (let i = -2; i <= 2; i++)
      p(x, 0.11, z + 0.26 * i, w, 0.22, 0.25, "tie");
  }
  for (const [x, k] of wagons) {
    const tank = k === "tank";
    solid(x, 2.11, z, 12.76, 3.98, 2.91);
    p(x, 1.29, z, 12.9, 0.27, 2.86, "frame");
    p(x, 1.1, z, 11, 0.33, 0.84, "frame");
    for (const s of sides) {
      const ax = x + s * 4.44;
      p(ax, 1.02, z, 2.75, 0.19, 2.18, "frame");
      p(x + s * 6.71, 1.11, z, 0.62, 0.22, 0.34, "frame");
      for (const t of sides) {
        const a = ax + t * 0.86;
        p(a, 0.696, z, 0.13, 2.32, 0.13, "frame", "round", 0, half);
        for (const side of sides) {
          p(
            a,
            0.696,
            z + side * 0.79,
            0.88,
            0.155,
            0.88,
            "frame",
            "wheel",
            0,
            half,
          );
          p(
            a,
            0.696,
            z + side * 0.88,
            0.69,
            0.047,
            0.69,
            "rust",
            "wheel",
            0,
            half,
          );
          p(
            a,
            0.696,
            z + side * 1.11,
            0.34,
            0.23,
            0.34,
            "frame",
            "round",
            0,
            half,
          );
          p(a, 0.696, z + side * 1.24, 0.2, 0.06, 0.2, "gun", "round", 0, half);
        }
        p(ax, 0.76, z + t * 1.03, 2.44, 0.24, 0.17, "frame");
        for (let i = -1; i <= 1; i++)
          p(
            ax + i * 0.21,
            0.92,
            z + t * 1.06,
            0.146,
            0.33,
            0.146,
            "rust",
            "round",
          );
        p(
          x + s * 6.63,
          1.26,
          z + t * 0.92,
          0.28,
          0.41,
          0.28,
          "frame",
          "round",
          half,
          half,
        );
        p(
          x + s * 6.86,
          1.26,
          z + t * 0.92,
          0.41,
          0.065,
          0.41,
          "frame",
          "wheel",
          half,
          half,
        );
      }
      p(x, 1.29, z + s * 1.45, 12.98, 0.22, 0.084, "rust");
      for (let i = -6; i <= 6; i++)
        p(
          x + i,
          1.29,
          z + s * 1.5,
          0.18,
          0.073,
          0.02,
          i % 2 ? "#e1ba51" : "#ebe1ce",
        );
    }
    if (tank) {
      p(x, 2.81, z, 2.72, 12.74, 2.72, "tank", "tank", half, half);
      p(x, 4.22, z, 1.05, 0.48, 1.05, "rust", "wheel");
      p(x, 4.5, z, 1.24, 0.1, 1.24, "frame", "wheel");
      for (const s of sides) {
        for (const i of [1.32, 4.34])
          p(
            x + i * s,
            2.81,
            z,
            2.78,
            0.106,
            2.78,
            "frame",
            "wheel",
            half,
            half,
          );
        p(x + 4.34 * s, 1.64, z, 0.46, 0.56, 2.37, "rust");
        p(x, 4.21, z + s * 0.64, 3.25, 0.092, 0.66, "frame");
        p(x, 4.99, z + s * 0.93, 3.28, 0.052, 0.052, "rust");
        for (const a of [-1.6, 0, 1.6])
          p(x + a, 4.61, z + s * 0.93, 0.046, 0.8, 0.046, "rust");
        for (const a of [-0.32, 0.32])
          p(x + 2.2 + a, 2.85, z + s * 1.46, 0.06, 3.21, 0.06, "frame");
        for (let j = 0; j < 10; j++)
          p(
            x + 2.2,
            1.56 + j * 0.31,
            z + s * 1.46,
            0.68,
            0.045,
            0.052,
            "frame",
          );
        sign(
          x - 2.84,
          2.83,
          z + s * 1.378,
          2.32,
          0.49,
          "НЕФТЬ  •  " + (x + 4381),
          "#272927",
          "#e8e1c8",
          s < 0 ? Math.PI : 0,
        );
      }
    } else {
      p(x, 2.85, z, 12.55, 2.86, 2.77, k);
      p(x, 4.32, z, 12.85, 0.14, 2.99, "frame");
      for (let i = -6; i <= 6; i++)
        p(x + i, 4.42, z, 0.065, 0.07, 2.98, "rust");
      for (const s of sides) {
        for (let j = -6; j <= 6; j++) {
          if (Math.abs(j) < 2) continue;
          p(x + j, 2.85, z + s * 1.42, 0.112, 2.84, 0.13, k);
        }
        for (const h of [1.58, 4.12])
          p(x, h, z + s * 1.47, 12.7, 0.095, 0.11, "frame");
        p(x, 2.86, z + s * 1.46, 3.58, 2.46, 0.133, k);
        for (let i = -5; i <= 5; i++)
          p(x + i * 0.32, 2.86, z + s * 1.54, 0.06, 2.44, 0.053, k);
        for (const a of [-1.76, 1.76])
          p(x + a, 2.86, z + s * 1.56, 0.092, 2.49, 0.082, "frame");
        p(x + 1.38, 2.37, z + s * 1.6, 0.057, 0.59, 0.07, "frame");
        for (let j = 0; j < 4; j++)
          p(x + s * 6.31, 1.8 + j * 0.68, z, 0.12, 0.1, 2.79, k);
        sign(
          x - 3.52,
          3.46,
          z + s * 1.52,
          2.36,
          0.51,
          "РЖД   " + (x + 736250),
          "#362f29",
          "#ddd6bc",
          s < 0 ? Math.PI : 0,
        );
      }
    }
  }
}
