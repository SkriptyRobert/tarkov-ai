import { groundLevel } from "../world/Land";
import { Vector3 } from "three";
import { blocked, floor, isFoundry, trace } from "../world/CollisionSystem";
import { sites } from "../world/Sites";
import { contract } from "./Contracts";

type Post = [number, number, number];
export type Route = {
  path: Vector3[];
  next: number;
  speed: number;
  wait: number;
  squad: number;
};

export const population = 26;

const MIN = -96,
  MAX = 96,
  SIZE = MAX - MIN + 1, // 193
  CELLS = SIZE * SIZE, // 37249
  LAYERS = 3,
  TOTAL = LAYERS * CELLS;

// 8 neighbor offsets: 0..3 cardinal (E, W, S, N), 4..7 diagonal
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const STEP_COST = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];

const navWalk = new Uint8Array(TOTAL);
const navMask = new Uint8Array(TOTAL);
const navCover = new Uint8Array(TOTAL);
const navY = new Float32Array(TOTAL);
const portals = new Map<number, number[]>();

// Reusable A* buffers (zero allocation during gameplay)
const aSeen = new Int32Array(TOTAL);
const aClosed = new Int32Array(TOTAL);
const aG = new Float32Array(TOTAL);
const aParent = new Int32Array(TOTAL);
const heapNode = new Int32Array(TOTAL);
const heapF = new Float32Array(TOTAL);
let aGen = 1;
let builtForFoundry: boolean | null = null;

const rand = (n: number) => Math.floor(Math.random() * n);
const shuffle = <T>(a: T[]) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const depot: Post[] = [
  [0, 0, 9],
  [0, 0, -8],
  [0, 0, -24],
  [35, -6, 3],
  [0, -5, -26],
  [-16, 0, 44],
  [26, 0, 58],
  [-43, 0, 31],
  [-38, 0, 5],
  [39, 0, -48],
  [1, 0, 29],
  [-4, 0, -54],
  [-21, 0, -65],
];

const tmpA = new Vector3();
const tmpB = new Vector3();
const tmpC = new Vector3();

function idOf(layer: number, ix: number, iz: number) {
  return layer * CELLS + iz * SIZE + ix;
}

function coordsOf(id: number): [number, number, number] {
  const layer = Math.floor(id / CELLS);
  const rem = id - layer * CELLS;
  const iz = Math.floor(rem / SIZE);
  const ix = rem - iz * SIZE;
  return [layer, ix + MIN, iz + MIN];
}

export function layerOf(p: Vector3): number {
  if (p.y < -0.25) return 1;
  if (p.y > 0.25 && Math.abs(p.x) < 17 && Math.abs(p.z) < 19) return 2;
  return 0;
}

function candidateSurfaceY(
  layer: number,
  x: number,
  z: number,
  foundry: boolean,
): number | null {
  if (layer === 0) {
    if (foundry && x >= -10 && x <= -6 && z <= -20 && z >= -36) return null;
    if (x >= 32 && x <= 40 && z >= 16 && z < 32) return null;
    if (foundry && x > 7.4 && x < 10.6 && z >= -10 && z <= -3.1) return null;
    if (!foundry && x > -14.2 && x < -9.8 && z >= -6 && z < 6) return null;
    return groundLevel(x, z);
  }
  if (layer === 1) {
    if (x > 32 && x < 40 && z >= 16 && z <= 31) return (z - 32) * 0.375;
    if (x >= 24 && x <= 52 && z >= -15 && z <= 16) return -6;
    if (foundry) {
      if (x > -10 && x < -6 && z <= -20 && z > -34) return ((z + 20) * 5) / 14;
      if (x >= -10 && x <= 12 && z <= -20 && z >= -36) return -5;
    }
    return null;
  }
  if (foundry) {
    if (x > 7.5 && x < 10.5 && z >= -9.8 && z <= -3.5)
      return (-z - 3.1) * 0.574;
    if (Math.abs(x) <= 11.5 && z <= -10 && z >= -17) return 3.885;
  } else {
    if (x > -14 && x < -10 && z >= -5.5 && z <= 5.5) return (6 - z) / 3;
    if (Math.abs(x) <= 15.5 && z <= -6 && z >= -14.5) return 4;
  }
  return null;
}

function cellWalkable(
  layer: number,
  x: number,
  z: number,
  foundry: boolean,
): number | null {
  const y = candidateSurfaceY(layer, x, z, foundry);
  if (y === null) return null;
  tmpA.set(x, y, z);
  const fy = floor(tmpA);
  if (Math.abs(fy - y) > 0.14) return null;
  tmpA.y = fy;
  if (blocked(tmpA, 0.385, 1.78)) return null;
  return fy;
}

function edgeClear(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
): boolean {
  if (Math.abs(y1 - y2) > 0.72) return false;
  for (const t of [0.35, 0.65]) {
    tmpA.set(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t);
    if (blocked(tmpA, 0.35, 1.72)) return false;
  }
  return true;
}

function linkPortal(a: number, b: number) {
  if (!navWalk[a] || !navWalk[b]) return;
  const [, ax, az] = coordsOf(a);
  const [, bx, bz] = coordsOf(b);
  if (!edgeClear(ax, navY[a], az, bx, navY[b], bz)) return;
  let la = portals.get(a);
  if (!la) portals.set(a, (la = []));
  if (!la.includes(b)) la.push(b);
  let lb = portals.get(b);
  if (!lb) portals.set(b, (lb = []));
  if (!lb.includes(a)) lb.push(a);
}

export function ensureNav(force = false) {
  const foundry = isFoundry();
  if (!force && builtForFoundry === foundry) return;
  builtForFoundry = foundry;
  navWalk.fill(0);
  navMask.fill(0);
  navCover.fill(0);
  portals.clear();

  for (let layer = 0; layer < LAYERS; layer++) {
    const x0 = layer === 0 ? MIN : layer === 1 ? -10 : -15;
    const x1 = layer === 0 ? MAX : layer === 1 ? 52 : 15;
    const z0 = layer === 0 ? MIN : layer === 1 ? -36 : -17;
    const z1 = layer === 0 ? MAX : layer === 1 ? 31 : 6;
    for (let z = z0; z <= z1; z++) {
      const iz = z - MIN;
      for (let x = x0; x <= x1; x++) {
        const ix = x - MIN;
        const fy = cellWalkable(layer, x, z, foundry);
        if (fy === null) continue;
        const id = idOf(layer, ix, iz);
        navWalk[id] = 1;
        navY[id] = fy;
      }
    }
  }

  // Compute cardinal edges + cover adjacency first
  for (let layer = 0; layer < LAYERS; layer++) {
    const x0 = layer === 0 ? MIN : layer === 1 ? -10 : -15;
    const x1 = layer === 0 ? MAX : layer === 1 ? 52 : 15;
    const z0 = layer === 0 ? MIN : layer === 1 ? -36 : -17;
    const z1 = layer === 0 ? MAX : layer === 1 ? 31 : 6;
    for (let z = z0; z <= z1; z++) {
      const iz = z - MIN;
      for (let x = x0; x <= x1; x++) {
        const ix = x - MIN;
        const id = idOf(layer, ix, iz);
        if (!navWalk[id]) continue;
        let mask = 0;
        let blockedSides = 0;
        for (let k = 0; k < 4; k++) {
          const nx = ix + DX[k],
            nz = iz + DZ[k];
          if (nx < 0 || nx >= SIZE || nz < 0 || nz >= SIZE) {
            blockedSides++;
            continue;
          }
          const nid = idOf(layer, nx, nz);
          if (
            navWalk[nid] &&
            edgeClear(x, navY[id], z, x + DX[k], navY[nid], z + DZ[k])
          ) {
            mask |= 1 << k;
          } else {
            blockedSides++;
          }
        }
        if (blockedSides > 0) navCover[id] = 1;
        navMask[id] = mask;
      }
    }
  }

  // Add diagonal edges strictly without corner cutting
  for (let layer = 0; layer < LAYERS; layer++) {
    const x0 = layer === 0 ? MIN : layer === 1 ? -10 : -15;
    const x1 = layer === 0 ? MAX : layer === 1 ? 52 : 15;
    const z0 = layer === 0 ? MIN : layer === 1 ? -36 : -17;
    const z1 = layer === 0 ? MAX : layer === 1 ? 31 : 6;
    for (let z = z0; z <= z1; z++) {
      const iz = z - MIN;
      for (let x = x0; x <= x1; x++) {
        const ix = x - MIN;
        const id = idOf(layer, ix, iz);
        if (!navWalk[id]) continue;
        let mask = navMask[id];
        for (let k = 4; k < 8; k++) {
          const dx = DX[k],
            dz = DZ[k];
          const nx = ix + dx,
            nz = iz + dz;
          if (nx < 0 || nx >= SIZE || nz < 0 || nz >= SIZE) continue;
          const nid = idOf(layer, nx, nz);
          if (!navWalk[nid]) continue;
          const bitX = dx > 0 ? 0 : 1;
          const bitZ = dz > 0 ? 2 : 3;
          const midX = idOf(layer, ix + dx, iz);
          const midZ = idOf(layer, ix, iz + dz);
          if (
            mask & (1 << bitX) &&
            mask & (1 << bitZ) &&
            navMask[midX] & (1 << bitZ) &&
            navMask[midZ] & (1 << bitX) &&
            edgeClear(x, navY[id], z, x + dx, navY[nid], z + dz)
          ) {
            mask |= 1 << k;
          }
        }
        navMask[id] = mask;
      }
    }
  }

  // Layer portals (stairs & ramps)
  for (let x = 33; x <= 39; x++)
    linkPortal(idOf(0, x - MIN, 32 - MIN), idOf(1, x - MIN, 31 - MIN));
  if (foundry) {
    for (let x = -9; x <= -7; x++)
      linkPortal(idOf(0, x - MIN, -19 - MIN), idOf(1, x - MIN, -20 - MIN));
    linkPortal(idOf(0, 9 - MIN, -3 - MIN), idOf(2, 9 - MIN, -4 - MIN));
  } else {
    for (let x = -13; x <= -11; x++)
      linkPortal(idOf(0, x - MIN, 6 - MIN), idOf(2, x - MIN, 5 - MIN));
  }
}

function refreshOfficeDoorCells() {
  const foundry = isFoundry();
  const cx = foundry ? -8 : 7;
  const cz = foundry ? -12 : -8;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx,
        z = cz + dz;
      const ix = x - MIN,
        iz = z - MIN;
      if (ix < 0 || ix >= SIZE || iz < 0 || iz >= SIZE) continue;
      const id = idOf(2, ix, iz);
      const fy = cellWalkable(2, x, z, foundry);
      if (fy === null) {
        navWalk[id] = 0;
        navMask[id] = 0;
      } else {
        navWalk[id] = 1;
        navY[id] = fy;
      }
    }
  }
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx,
        z = cz + dz;
      const ix = x - MIN,
        iz = z - MIN;
      const id = idOf(2, ix, iz);
      if (!navWalk[id]) continue;
      let mask = 0;
      for (let k = 0; k < 4; k++) {
        const nid = idOf(2, ix + DX[k], iz + DZ[k]);
        if (
          navWalk[nid] &&
          edgeClear(x, navY[id], z, x + DX[k], navY[nid], z + DZ[k])
        )
          mask |= 1 << k;
      }
      navMask[id] = mask;
    }
  }
}

function snapNode(p: Vector3, maxR = 4): number {
  ensureNav();
  const prefLayer = layerOf(p);
  const cx = Math.max(0, Math.min(SIZE - 1, Math.round(p.x) - MIN));
  const cz = Math.max(0, Math.min(SIZE - 1, Math.round(p.z) - MIN));
  let best = -1;
  let bestDist = Infinity;
  for (let pass = 0; pass < 2; pass++) {
    const lStart = pass === 0 ? prefLayer : 0;
    const lEnd = pass === 0 ? prefLayer : LAYERS - 1;
    for (let layer = lStart; layer <= lEnd; layer++) {
      for (let r = 0; r <= maxR; r++) {
        let foundAtR = false;
        for (let dz = -r; dz <= r; dz++) {
          const iz = cz + dz;
          if (iz < 0 || iz >= SIZE) continue;
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
            const ix = cx + dx;
            if (ix < 0 || ix >= SIZE) continue;
            const id = idOf(layer, ix, iz);
            if (!navWalk[id]) continue;
            const dy = navY[id] - p.y;
            const d2 =
              (ix + MIN - p.x) ** 2 + (iz + MIN - p.z) ** 2 + dy * dy * 2.5;
            if (d2 < bestDist) {
              bestDist = d2;
              best = id;
              foundAtR = true;
            }
          }
        }
        if (foundAtR && best !== -1) break;
      }
    }
    if (best !== -1) return best;
  }
  return best;
}

export function clearSegment(a: Vector3, b: Vector3): boolean {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.15) return true;
  if (Math.abs(a.y - b.y) > 0.25) return false;
  const steps = Math.max(2, Math.ceil(dist / 0.48));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + dx * t;
    const z = a.z + dz * t;
    const y = a.y + (b.y - a.y) * t;
    tmpB.set(x, y, z);
    if (Math.abs(floor(tmpB) - y) > 0.18) return false;
    if (blocked(tmpB, 0.36, 1.72)) return false;
  }
  return true;
}

function smoothPath(raw: Vector3[]): Vector3[] {
  if (raw.length <= 2) return raw;
  const out = [raw[0]];
  let anchor = 0;
  while (anchor < raw.length - 1) {
    let far = anchor + 1;
    const limit = Math.min(raw.length - 1, anchor + 14);
    for (let test = limit; test > anchor + 1; test--) {
      if (clearSegment(raw[anchor], raw[test])) {
        far = test;
        break;
      }
    }
    out.push(raw[far]);
    anchor = far;
  }
  return out;
}

export function findPath(
  from: Vector3,
  to: Vector3,
  maxExpand = 2600,
): Vector3[] {
  ensureNav();
  if (from.y > 3 || to.y > 3) refreshOfficeDoorCells();

  const sameFlat =
    Math.abs(from.y - to.y) < 0.2 &&
    layerOf(from) === layerOf(to) &&
    from.distanceToSquared(to) < 28 * 28;
  if (sameFlat && clearSegment(from, to)) {
    return [to.clone()];
  }

  const start = snapNode(from, 3);
  const goal = snapNode(to, 4);
  if (start === -1 || goal === -1) return [];
  if (start === goal) return [new Vector3(to.x, navY[goal], to.z)];

  const [gl, gx, gz] = coordsOf(goal);
  const gy = navY[goal];

  const gen = ++aGen;
  let heapSize = 0;

  const push = (node: number, f: number) => {
    let i = heapSize++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= f) break;
      heapNode[i] = heapNode[p];
      heapF[i] = heapF[p];
      i = p;
    }
    heapNode[i] = node;
    heapF[i] = f;
  };

  const pop = () => {
    const top = heapNode[0];
    const lastN = heapNode[--heapSize];
    const lastF = heapF[heapSize];
    if (heapSize > 0) {
      let i = 0;
      const half = heapSize >> 1;
      while (i < half) {
        let c = (i << 1) + 1;
        const r = c + 1;
        if (r < heapSize && heapF[r] < heapF[c]) c = r;
        if (lastF <= heapF[c]) break;
        heapNode[i] = heapNode[c];
        heapF[i] = heapF[c];
        i = c;
      }
      heapNode[i] = lastN;
      heapF[i] = lastF;
    }
    return top;
  };

  const heur = (l: number, x: number, z: number, y: number) => {
    const dx = Math.abs(x - gx),
      dz = Math.abs(z - gz);
    return (
      dx +
      dz -
      0.586 * Math.min(dx, dz) +
      Math.abs(y - gy) * 0.5 +
      (l !== gl ? 3 : 0)
    );
  };

  aSeen[start] = gen;
  aG[start] = 0;
  aParent[start] = -1;
  const [sl, sx, sz] = coordsOf(start);
  push(start, heur(sl, sx, sz, navY[start]));

  let bestNode = start;
  let bestH = heur(sl, sx, sz, navY[start]);
  let reached = false;
  let expanded = 0;

  while (heapSize > 0 && expanded < maxExpand) {
    const cur = pop();
    if (aClosed[cur] === gen) continue;
    aClosed[cur] = gen;
    if (cur === goal) {
      bestNode = cur;
      reached = true;
      break;
    }
    expanded++;

    const [cl, cx, cz] = coordsOf(cur);
    const cy = navY[cur];
    const hCur = heur(cl, cx, cz, cy);
    if (hCur < bestH) {
      bestH = hCur;
      bestNode = cur;
    }

    const mask = navMask[cur];
    const ix = cx - MIN,
      iz = cz - MIN;
    const curG = aG[cur];

    for (let k = 0; k < 8; k++) {
      if (!(mask & (1 << k))) continue;
      const nx = ix + DX[k],
        nz = iz + DZ[k];
      const nid = idOf(cl, nx, nz);
      if (aClosed[nid] === gen) continue;
      const ng = curG + STEP_COST[k];
      if (aSeen[nid] !== gen || ng < aG[nid]) {
        aSeen[nid] = gen;
        aG[nid] = ng;
        aParent[nid] = cur;
        push(nid, ng + heur(cl, nx + MIN, nz + MIN, navY[nid]) * 1.05);
      }
    }

    const pList = portals.get(cur);
    if (pList) {
      for (const nid of pList) {
        if (aClosed[nid] === gen) continue;
        const ng = curG + 1.4;
        if (aSeen[nid] !== gen || ng < aG[nid]) {
          aSeen[nid] = gen;
          aG[nid] = ng;
          aParent[nid] = cur;
          const [nl, nx, nz] = coordsOf(nid);
          push(nid, ng + heur(nl, nx, nz, navY[nid]) * 1.05);
        }
      }
    }
  }

  if (bestNode === start) return [];
  const raw: Vector3[] = [];
  for (let n = bestNode; n !== -1 && n !== start; n = aParent[n]) {
    const [, x, z] = coordsOf(n);
    raw.push(new Vector3(x, navY[n], z));
  }
  raw.reverse();
  if (!raw.length) return [];

  const withOrigin = [from.clone(), ...raw];
  const smoothed = smoothPath(withOrigin);
  smoothed.shift(); // remove origin

  if (reached && smoothed.length) {
    const dest = new Vector3(to.x, navY[goal], to.z);
    if (
      Math.abs(dest.y - smoothed[smoothed.length - 1].y) < 0.2 &&
      !blocked(dest, 0.35, 1.72)
    ) {
      smoothed[smoothed.length - 1] = dest;
    }
  }
  return smoothed;
}

export function findCover(
  from: Vector3,
  threat: Vector3,
  taken: Vector3[],
  minR = 2.5,
  maxR = 11,
): { pos: Vector3; crouch: boolean } | null {
  ensureNav();
  const layer = layerOf(from);
  const cx = Math.max(0, Math.min(SIZE - 1, Math.round(from.x) - MIN));
  const cz = Math.max(0, Math.min(SIZE - 1, Math.round(from.z) - MIN));
  const threatDist = from.distanceTo(threat);

  type Cand = { id: number; x: number; y: number; z: number; pre: number };
  const cands: Cand[] = [];
  const ir = Math.ceil(maxR);

  for (let dz = -ir; dz <= ir; dz += 1) {
    const iz = cz + dz;
    if (iz < 0 || iz >= SIZE) continue;
    for (let dx = -ir; dx <= ir; dx += 1) {
      const ix = cx + dx;
      if (ix < 0 || ix >= SIZE) continue;
      const d = Math.hypot(dx, dz);
      if (d < minR || d > maxR) continue;
      const id = idOf(layer, ix, iz);
      if (!navWalk[id] || !navCover[id]) continue;
      const x = ix + MIN,
        z = iz + MIN,
        y = navY[id];
      if (taken.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 2.6)) continue;
      const dThreat = Math.hypot(x - threat.x, z - threat.z);
      if (dThreat < 3.2 && threatDist > 4) continue;
      const pre =
        (dThreat >= threatDist - 1 ? 3 : -2) -
        Math.abs(d - 5) * 0.45 +
        Math.random() * 1.5;
      cands.push({ id, x, y, z, pre });
    }
  }

  cands.sort((a, b) => b.pre - a.pre);
  const maxCheck = Math.min(14, cands.length);
  const threatEye = tmpA.set(threat.x, threat.y + 1.45, threat.z);

  let best: { pos: Vector3; crouch: boolean; score: number } | null = null;
  for (let i = 0; i < maxCheck; i++) {
    const c = cands[i];
    const dirStand = tmpB.set(
      c.x - threatEye.x,
      c.y + 1.45 - threatEye.y,
      c.z - threatEye.z,
    );
    const distStand = dirStand.length();
    dirStand.normalize();
    const standHidden =
      trace(threatEye, dirStand, distStand) < distStand - 0.35;

    let crouchHidden = standHidden;
    if (!standHidden) {
      const dirCrouch = tmpC.set(
        c.x - threatEye.x,
        c.y + 0.9 - threatEye.y,
        c.z - threatEye.z,
      );
      const distCrouch = dirCrouch.length();
      dirCrouch.normalize();
      crouchHidden =
        trace(threatEye, dirCrouch, distCrouch) < distCrouch - 0.35;
    }

    if (!standHidden && !crouchHidden) continue;
    const score =
      c.pre +
      (standHidden ? 16 : 11) +
      (Math.hypot(c.x - threat.x, c.z - threat.z) > 6 ? 2 : 0);
    if (!best || score > best.score) {
      best = {
        pos: new Vector3(c.x, c.y, c.z),
        crouch: !standHidden && crouchHidden,
        score,
      };
    }
  }
  return best ? { pos: best.pos, crouch: best.crouch } : null;
}

export function findFlank(
  from: Vector3,
  threat: Vector3,
  side: number,
  taken: Vector3[],
): Vector3 | null {
  ensureNav();
  const dx = threat.x - from.x,
    dz = threat.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 2) return null;
  const fx = dx / dist,
    fz = dz / dist;
  // Perpendicular vector
  const px = -fz * side,
    pz = fx * side;
  const radius = Math.max(7, Math.min(15, dist * 0.72));
  const candAngles = [0.65, 1.0, 1.35];

  for (const ang of candAngles) {
    const c = Math.cos(ang),
      s = Math.sin(ang);
    // Target point offset sideways around threat
    const tx = threat.x - fx * radius * c + px * radius * s;
    const tz = threat.z - fz * radius * c + pz * radius * s;
    const probe = new Vector3(
      Math.max(MIN + 2, Math.min(MAX - 2, tx)),
      threat.y,
      Math.max(MIN + 2, Math.min(MAX - 2, tz)),
    );
    const node = snapNode(probe, 3);
    if (node === -1) continue;
    const [, nx, nz] = coordsOf(node);
    if (taken.some((t) => (t.x - nx) ** 2 + (t.z - nz) ** 2 < 3)) continue;
    return new Vector3(nx, navY[node], nz);
  }
  return null;
}

export function evadePoint(from: Vector3, hazard: Vector3): Vector3 | null {
  ensureNav();
  const layer = layerOf(from);
  const dx = from.x - hazard.x,
    dz = from.z - hazard.z;
  const d = Math.hypot(dx, dz) || 1;
  const ux = dx / d,
    uz = dz / d;
  for (const ang of [0, 0.6, -0.6, 1.2, -1.2]) {
    const c = Math.cos(ang),
      s = Math.sin(ang);
    const rx = ux * c - uz * s,
      rz = ux * s + uz * c;
    const target = new Vector3(
      Math.max(MIN + 2, Math.min(MAX - 2, hazard.x + rx * 9.5)),
      from.y,
      Math.max(MIN + 2, Math.min(MAX - 2, hazard.z + rz * 9.5)),
    );
    const node = snapNode(target, 2);
    if (node !== -1 && Math.floor(node / CELLS) === layer) {
      const [, nx, nz] = coordsOf(node);
      if (Math.hypot(nx - hazard.x, nz - hazard.z) > 6.8)
        return new Vector3(nx, navY[node], nz);
    }
  }
  return null;
}

export function isPitHazard(v: Vector3, onStairPath: boolean): boolean {
  if (onStairPath) return false;
  if (v.y > -0.2 && v.y < 0.2) {
    if (isFoundry() && v.x > -10 && v.x < -6 && v.z < -20 && v.z > -36)
      return true;
    if (v.x > 32 && v.x < 40 && v.z >= 16 && v.z < 32) return true;
  }
  if (v.y < -0.5 && v.z > 15.6 && v.x > 31 && v.x < 41) return true;
  return false;
}

// Build paths over traversable floor cells only. Sampling halfway rejects thin walls.
function walkable(v: Vector3) {
  return (
    Math.abs(floor(v) - v.y) < 0.05 &&
    !blocked(v, 0.395, 1.8) &&
    !(v.y === 0 && v.x > 7.5 && v.x < 10.5 && v.z <= -3 && v.z >= -10)
  );
}

function trail([x, y, z]: Post, used: Vector3[], minSpan = 9, stayLevel = false) {
  const origin = new Vector3(x, y, z),
    dirs = [
      new Vector3(1, 0, 0),
      new Vector3(-1, 0, 0),
      new Vector3(0, 0, 1),
      new Vector3(0, 0, -1),
    ];
  for (let trial = 0; trial < 24; trial++) {
    const start = origin
      .clone()
      .add(new Vector3(rand(11) - 5, 0, rand(11) - 5));
    if (
      !walkable(start) ||
      (stayLevel && Math.abs(start.y - y) > 1.2) ||
      used.some((p) => p.distanceTo(start) < 6)
    )
      continue;
    const nodes = [start],
      parent = [-1],
      seen = new Set([start.x * 512 + start.z]);
    for (let i = 0; i < nodes.length && nodes.length < 440; i++) {
      for (const d of shuffle(dirs)) {
        const v = nodes[i].clone().add(d),
          id = v.x * 512 + v.z;
        if (
          seen.has(id) ||
          v.distanceTo(origin) > 14 ||
          !walkable(v) ||
          (stayLevel && Math.abs(v.y - y) > 1.2) ||
          !walkable(v.clone().lerp(nodes[i], 0.5))
        )
          continue;
        seen.add(id);
        nodes.push(v);
        parent.push(i);
      }
    }
    const choices = nodes
      .map((_, i) => i)
      .filter((i) => nodes[i].distanceTo(start) > minSpan);
    if (!choices.length) continue;
    const path: Vector3[] = [];
    for (let i = choices[rand(choices.length)]; i !== -1; i = parent[i])
      path.push(nodes[i]);
    path.reverse();
    if (path.slice(0, 6).some((p) => used.some((v) => v.distanceTo(p) < 1.6)))
      continue;
    return path.concat(path.slice(1, -1).reverse());
  }
  return null;
}

export function patrolPlan() {
  ensureNav();
  const orders: Route[] = [],
    used: Vector3[] = [];
  const primary = sites[contract()];
  const bossZones: Post[] = isFoundry()
    ? [
        [0, 0, 0],
        [0, -5, -26],
        [35, -6, -5],
      ]
    : [
        [0, 0, 0],
        [35, -6, -5],
      ];
  const boss: Post = bossZones[rand(bossZones.length)];
  const jobs: Post[] = [
    [primary.x, 0, primary.z],
    ...sites.filter((s) => s !== primary).map((s) => [s.x, 0, s.z] as Post),
  ];
  // Reserve the boss zone for Předák and his guards; move overlapping posts out.
  const posts = [...depot];
  if (isFoundry()) {
    const east: Post = [50, 0, 5];
    const west: Post = [-45, 0, 50];
    posts[10] = [41, 0, -67];
    if (boss[1] === 0) {
      posts[0] = east;
      posts[1] = west;
    } else if (boss[1] === -5) {
      posts[4] = west;
    } else if (boss[1] === -6) {
      posts[3] = east;
    }
  }
  const assigned = [boss, ...jobs, ...shuffle(posts)];
  for (let squad = 0; orders.length < population; squad++) {
    const post = assigned[squad % assigned.length];
    const stay = squad === 0 && boss[1] < -1;
    const path =
      trail(post, used, 9, stay) ??
      (squad === 0 ? trail(post, used, 4, stay) : null);
    if (!path) {
      if (squad > 60) throw Error("Nelze sestavit trasy hlídek");
      continue;
    }
    const count = Math.min(population - orders.length, squad < 2 ? 3 : 2);
    const speed = 1.24 + Math.random() * 0.32;
    for (let j = 0; j < count; j++) {
      used.push(path[j * 2]);
      orders.push({ squad, path, next: j * 2 + 1, speed, wait: 0 });
    }
  }
  return orders;
}

export function follow(route: Route, pos: Vector3, goal: Vector3, dt: number) {
  const { path } = route;
  if (route.wait > 0) {
    route.wait -= dt;
    goal.copy(pos);
    return;
  }
  if (pos.distanceTo(path[route.next]) < 0.42) {
    route.next = (route.next + 1) % path.length;
    if (route.next === 1 || route.next === path.length / 2 + 1)
      route.wait = 1.4;
  }
  // Smooth corner anticipation: if the waypoint after next is unobstructed, steer slightly ahead
  const lookAhead = (route.next + 1) % path.length;
  if (
    route.wait <= 0 &&
    pos.distanceTo(path[route.next]) < 0.9 &&
    clearSegment(pos, path[lookAhead])
  ) {
    route.next = lookAhead;
    if (route.next === 1 || route.next === path.length / 2 + 1)
      route.wait = 1.4;
  }
  goal.copy(path[route.next]);
}

export function rejoin(route: Route, pos: Vector3) {
  const cost = (v: Vector3) =>
    v.distanceToSquared(pos) + Math.abs(v.y - pos.y) * 16;
  route.next = route.path.reduce(
    (i, v, j) => (cost(v) < cost(route.path[i]) ? j : i),
    route.next,
  );
}
