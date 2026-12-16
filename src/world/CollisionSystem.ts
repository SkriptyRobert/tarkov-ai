import { groundLevel } from "./Land";
import { reserved } from "./Sites";
import { Vector3 as V, Box3, Ray } from "three";
const cells = new Map<string, Box3[]>();
function visit(x: number, z: number, r: number, fn: (arr: Box3[]) => void) {
  for (let i = Math.floor((x - r) / 5); i <= Math.floor((x + r) / 5); i++)
    for (let j = Math.floor((z - r) / 5); j <= Math.floor((z + r) / 5); j++) {
      let k = i + "," + j;
      if (!cells.has(k)) cells.set(k, []);
      fn(cells.get(k)!);
    }
}
export function solid(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  let b = new Box3().setFromCenterAndSize(new V(x, y, z), new V(w, h, d));
  visit(x, z, Math.max(w, d) / 2, (a) => a.push(b));
  return b;
}
export function blocked(p: V, r = 0.34, h = 1.65) {
  if (expanded && touchesRail(p, r, h)) return true;
  let hit = false;
  visit(p.x, p.z, r, (a) => {
    for (let b of a)
      if (
        p.y + 0.32 < b.max.y &&
        p.y + h > b.min.y &&
        p.x + r > b.min.x &&
        p.x - r < b.max.x &&
        p.z + r > b.min.z &&
        p.z - r < b.max.z
      )
        hit = true;
  });
  return hit;
}
export function trace(o: V, d: V, max = 110) {
  let ray = new Ray(o, d),
    v = new V();
  for (let i = 0; i < max + 2; i += 3)
    visit(o.x + d.x * i, o.z + d.z * i, 1.6, (a) => {
      for (let b of a)
        if (!b.isEmpty() && ray.intersectBox(b, v))
          max = Math.min(max, o.distanceTo(v));
    });
  return max;
}
let expanded = false;
export function useFoundry() {
  expanded = true;
}
export function isFoundry() {
  return expanded;
}
export function floor(p: V) {
  let { x, z, y } = p;
  if (x > 32 && x < 40 && z < 32 && z >= 16) return (z - 32) * 0.375;
  if (y < -1 && x >= 24 && x <= 52 && z <= 16 && z >= -15) return -6;
  if (expanded) {
    if (x > -10 && x < -6 && z <= -20 && z > -34) return ((z + 20) * 5) / 14;
    if (y < -1 && z <= -20 && z >= -36 && x >= -10 && x <= 12) return -5;
    if (x > 7.72 && x < 10.28 && z >= -9.86 && z < -3.1)
      return (-z - 3.1) * 0.574;
    if (
      y > 3.5 &&
      Math.abs(x) < 11.8 &&
      z < -9.83 &&
      (z > -12.22 || (Math.abs(x) > 4.22 && z > -17.54))
    )
      return 3.885;
    return groundLevel(x, z);
  }
  if (x > -14 && x < -10 && z >= -6 && z < 6) return (6 - z) / 3;
  if (y > 3.5 && Math.abs(x) < 16 && z <= -6 && z >= -15) return 4;
  return groundLevel(x, z);
}
import { blocks } from "./Blocks";
export function indoor(p: V) {
  return (
    reserved(p.x, p.z) ||
    p.y < -0.6 ||
    (Math.abs(p.x + 6.1) < 1.76 && Math.abs(p.z - 57.3) < 1.42) ||
    blocks.some(([x, z]) => Math.abs(p.x - x) < 8 && Math.abs(p.z - z) < 6) ||
    (expanded
      ? Math.abs(p.x) < 12 && p.z >= -36 && p.z < 18
      : Math.abs(p.x) < 16 && Math.abs(p.z) < 15) ||
    (Math.abs(p.x + 14) < 10 && Math.abs(p.z - 49) < 8)
  );
}

// Continuous player barriers. Keep the space under the raised walkway open.
function touchesRail({ x, y, z }: V, r: number, h: number) {
  const railRadius = r + 0.04;
  const overlaps = (base: number) => y < base + 1.12 && y + h > base;
  if (overlaps(3.86)) {
    if (Math.abs(z + 12.12) < railRadius && Math.abs(x) < 4.2 + r) return true;
    if (
      Math.abs(z + 9.88) < railRadius &&
      (x < 7.77 + r || x > 10.23 - r) &&
      Math.abs(x) < 11.8 + r
    )
      return true;
  }
  if (
    z > -9.88 - railRadius &&
    z < -3.1 + railRadius &&
    Math.abs(Math.abs(x - 9) - 1.23) < railRadius
  ) {
    const step = Math.max(0, Math.min(3.88, (-z - 3.1) * 0.574));
    return overlaps(step - 0.11);
  }
  return false;
}
