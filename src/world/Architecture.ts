import { part as p, wall as w } from "./PropsFactory";
import { solid } from "./CollisionSystem";
const iron = "frame",
  sides = [-1, 1];
export function storefront(x: number, z: number, s: number, k: string) {
  const face = z + 6 * s;
  for (const j of sides) {
    const a = x + j * 5;
    // Keep the entire sealed window collision plane, including glass.
    solid(a, 1.8, face, 6, 3.6, 0.24);
    p(a, 0.55, face, 6, 1.1, 0.24, k);
    p(a, 3.24, face, 6, 0.72, 0.24, k);
    for (const [d, b] of [
      [4.575, 0.93],
      [7.575, 0.85],
    ])
      p(x + j * d, 1.99, face, b, 1.78, 0.24, k);
    for (const d of [3.05, 6.1]) {
      const u = x + j * d;
      p(u, 1.99, face, 2.14, 1.8, 0.032, "glazing");
      for (const h of [1.12, 2.38, 2.85])
        p(u, h, face, 2.23, 0.074, 0.21, iron);
      for (const off of [-1.04, -0.34, 0.34, 1.04])
        p(u + off, 1.99, face, 0.068, 1.78, 0.2, iron);
      p(u, 1.06, face + s * 0.11, 2.35, 0.105, 0.52, "stone");
    }
  }
  gate(x, face, s, 2, 2.9, 0.76);
}
// Steel shutters parked along the wall, clear of the doorway.
export function gate(
  x: number,
  face: number,
  s: number,
  r: number,
  h: number,
  width = r,
) {
  const z = face + s * 0.195;
  p(x, h + 0.12, z, r * 4 + 0.26, 0.16, 0.22, iron);
  for (const j of sides) {
    const a = x + j * (r + width * 0.5 + 0.04);
    p(a, h * 0.5, z, width, h - 0.07, 0.087, "marine");
    for (let i = 0; i < 8; i++)
      p(
        a + (width * (i - 3.5)) / 8,
        h * 0.5,
        z + s * 0.056,
        0.054,
        h - 0.14,
        0.052,
        "marine",
      );
    for (const b of [0.12, h * 0.52, h - 0.13])
      p(a, b, z + s * 0.09, width, 0.084, 0.085, iron);
    for (const t of sides)
      p(
        a + t * (width * 0.5 - 0.05),
        h * 0.5,
        z + s * 0.095,
        0.085,
        h,
        0.081,
        iron,
      );
    p(x + j * (r + 0.18), 1.15, z + s * 0.17, 0.061, 0.46, 0.085, "tank");
  }
}
export function sideLights(
  x: number,
  z: number,
  y: number,
  s: number,
  width: number,
) {
  p(x, y, z, 0.16, 1.84, width, iron);
  p(x + s * 0.092, y, z, 0.046, 1.65, width - 0.16, "smoke");
  for (let i = -1; i <= 1; i++)
    p(x + s * 0.135, y, z + width * i * 0.25, 0.09, 1.74, 0.055, iron);
  p(x + s * 0.13, y + 0.32, z, 0.1, 0.06, width, iron);
  p(x + s * 0.09, y - 0.95, z, 0.41, 0.105, width + 0.23, "stone");
}
export function controlRoom() {
  const z = -12.24;
  for (const s of sides) {
    p(-8 + s * 1.25, 5.15, z, 0.116, 2.56, 0.42, iron);
    for (let i = 0; i < 5; i++)
      p(
        -8 + s * 1.25,
        4.09 + i * 0.48,
        z + 0.22,
        0.118,
        0.24,
        0.035,
        "#d18b36",
      );
    p(-8 + s * 2.51, 4.36, z + 0.113, 2.36, 0.91, 0.06, "marine");
    p(-8 + s * 2.51, 5.6, z + 0.12, 2.21, 1.28, 0.074, iron);
    for (let j = -1; j <= 1; j++)
      p(-8 + s * 2.51 + j * 0.7, 5.6, z + 0.169, 0.635, 1.14, 0.026, "smoke");
  }
  p(-8, 6.42, z + 0.16, 5.38, 0.114, 0.19, iron);
  // Console bank along the east partition, away from the desk and safe.
  w(-4.77, 4.34, -15.08, 0.75, 0.9, 3.86, "marine");
  p(-4.81, 4.82, -15.08, 0.91, 0.089, 4, iron);
  for (let i = 0; i < 3; i++) {
    const a = -16.36 + i * 1.28;
    p(-4.57, 5.51, a, 0.42, 1.36, 1.255, "marine");
    p(-4.79, 5.55, a, 0.06, 1.12, 1.14, iron);
    for (let j = 0; j < 7; j++) {
      p(
        -5.09,
        4.88,
        a + 0.135 * (j - 3),
        0.12,
        0.044,
        0.08,
        j === i ? "#f25031" : "tank",
      );
      p(-4.93, 4.92, a + 0.135 * (j - 3), 0.06, 0.12, 0.06, "frame", "round");
    }
  }
  for (const h of [4.1, 6.36]) p(-8, h, -17.65, 7.4, 0.09, 0.13, "rust");
}
