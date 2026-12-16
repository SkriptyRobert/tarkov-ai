import { sites } from "./Sites";
import { blocks } from "./Blocks";
export const trackZ = -73.5;
export const roads = [
  [-33, 61, 65, 6],
  [33, 54, 65, 5],
  [-33, 12, 65, 5],
  [34, -16, 67, 6],
  [0, -55, 126, 5],
  [-56, 0, 5, 158],
  [28, 0, 5, 153],
];
const lanes = [[0, 0, 16, 200], [-14, 49, 22, 21], ...roads];
export function onRoad(x: number, z: number, r = 0) {
  return lanes.some(
    ([a, b, w, d]) =>
      Math.abs(x - a) <= w / 2 + r && Math.abs(z - b) <= d / 2 + r,
  );
}
export function clearGround(x: number, z: number, r: number) {
  return (
    !onRoad(x, z, r) &&
    Math.abs(z - trackZ) > 2.35 + r &&
    !sites.some(
      (s) => Math.abs(x - s.x) < 12 + r && Math.abs(z - s.z) < 10 + r,
    ) &&
    !blocks.some(
      ([a, b]) => Math.abs(x - a) < 9 + r && Math.abs(z - b) < 7 + r,
    ) &&
    !(z < -71 && Math.abs(Math.abs(x) - 66) < 6 + r)
  );
}
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function forest() {
  const rng = random(914),
    trees: number[][] = [];
  for (let i = 0; i < 1100; i++) {
    const x = rng() * 190 - 95,
      z = rng() * 190 - 95,
      h = 5 + rng() * 10;
    if (
      (Math.abs(x) < 61 && Math.abs(z) < 84) ||
      !clearGround(x, z, 3.4) ||
      trees.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 13)
    )
      continue;
    trees.push([x, z, h]);
  }
  return trees;
}
const ramp = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};
function height(x: number, z: number) {
  const X = Math.abs(x),
    Z = Math.abs(z);
  const edge = Math.max(ramp((X - 57) / 20), ramp((Z - 82) / 13));
  const hill = (a: number, b: number, w: number, d: number) =>
    Math.max(0, 1 - ((x - a) / w) ** 2 - ((z - b) / d) ** 2) ** 2;
  let y =
    edge *
    (1.9 +
      0.78 * Math.sin(x * 0.18 + z * 0.13) +
      0.52 * Math.cos(z * 0.32 - x * 0.08) +
      0.19 * Math.sin(0.63 * x) * Math.cos(0.5 * z));
  y +=
    1.55 * hill(-43, -9, 10, 6) +
    1.4 * hill(55, 20, 6, 7) +
    1.6 * hill(-38, -62, 13, 6) +
    1.2 * hill(45, -62, 12, 6) +
    1.8 * hill(-24, 81, 16, 7) +
    1.5 * hill(53, 76, 11, 12);
  if (!y) return 0;
  for (const [a, b, w, d] of lanes)
    y *= ramp(
      (Math.max(Math.abs(x - a) - w / 2, Math.abs(z - b) - d / 2) - 1) / 6,
    );
  for (const s of sites)
    y *= ramp(
      (Math.max(Math.abs(x - s.x) - 12, Math.abs(z - s.z) - 10) - 1) / 8,
    );
  for (const [a, b] of blocks)
    y *= ramp((Math.max(Math.abs(x - a) - 9, Math.abs(z - b) - 7) - 1) / 5);
  return (
    y *
    ramp((Math.abs(z - trackZ) - 3) / 7) *
    (z < -70 ? ramp((Math.abs(X - 66) - 5) / 7) : 1) *
    ramp((99 - Math.max(X, Z)) / 6)
  );
}
export const heights = Float32Array.from({ length: 201 * 201 }, (_, i) =>
  height((i % 201) - 100, Math.floor(i / 201) - 100),
);
// Same diagonal as the indexed terrain mesh.
export function elevation(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) >= 100) return 0;
  const a = Math.floor(x),
    b = Math.floor(z),
    i = a + 100 + (b + 100) * 201,
    u = x - a,
    v = z - b;
  return u + v <= 1
    ? heights[i] * (1 - u - v) + heights[i + 1] * u + heights[i + 201] * v
    : heights[i + 202] * (u + v - 1) +
        heights[i + 1] * (1 - v) +
        heights[i + 201] * (1 - u);
}

export const crossings = [
  [-56, 5],
  [0, 16],
  [28, 5],
];
export function groundLevel(x: number, z: number) {
  const d = Math.abs(z - trackZ);
  if (d > 2.85 || Math.abs(x) > 97) return elevation(x, z);
  if (crossings.some(([a, w]) => Math.abs(x - a) < w * 0.5))
    return 0.22 * ramp((2.85 - d) / 0.65);
  return (
    0.11 * ramp((2.2 - d) / 0.85) +
    0.13 * ramp((0.31 - Math.abs(d - 0.79)) / 0.25)
  );
}
