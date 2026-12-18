import {
  patrolPlan,
  follow,
  population,
  rejoin,
  findPath,
  findCover,
  findFlank,
  evadePoint,
  isPitHazard,
  clearSegment,
  type Route,
} from "./Patrols";
import { arsenal } from "./Arsenal";
import * as T from "three";
import { scene, camera } from "../engine/Renderer";

import { p, player } from "./PlayerController";
import {
  trace,
  blocked,
  indoor,
  floor,
  isFoundry,
} from "../world/CollisionSystem";
import { elite, profile, type RoleProfile } from "./BossAI";
import { hurt } from "./MedicalSystem";
import { cue, shot } from "../engine/AudioSynth";
import { add } from "../world/Interactables";
import { lamp } from "../engine/LightingWeather";
import { save } from "./GameState";
import { weight } from "./GridInventory";
import { bagHeavyKg } from "./HideoutUpgrades";
import { model } from "../world/AssetManager";
import { camos } from "../engine/ProceduralTextures";

const SOLDIER_TOGGLES = [
  "head_beanie",
  "head_cap",
  "head_helmet_nvg",
  "head_altyn",
  "rig_light",
  "rig_plate",
  "rig_heavy",
  "pack_sling",
  "pack_tac",
  "pack_tanks",
  "gear_kneepad_L",
  "gear_kneepad_R",
  "gear_holster",
] as const;

type KitSpec = {
  head: string;
  rig: string;
  pack: string;
  kneepads: boolean;
  holster: boolean;
  topCamo: T.Texture;
  pantsCamo: T.Texture | null;
  topColor: number;
  pantsColor: number;
  vestColor: number;
  scale: number;
};

const SCAV_KITS: Omit<KitSpec, "scale">[] = [
  {
    head: "head_beanie",
    rig: "rig_light",
    pack: "pack_sling",
    kneepads: false,
    holster: true,
    topCamo: camos.flannel,
    pantsCamo: null,
    topColor: 0xd4e2e6,
    pantsColor: 0x313942,
    vestColor: 0x3f433d,
  },
  {
    head: "head_cap",
    rig: "rig_plate",
    pack: "pack_sling",
    kneepads: true,
    holster: false,
    topCamo: camos.woodland,
    pantsCamo: camos.woodland,
    topColor: 0xd2d6c8,
    pantsColor: 0xc2c7b8,
    vestColor: 0x5c604c,
  },
  {
    head: "head_beanie",
    rig: "rig_light",
    pack: "pack_tac",
    kneepads: false,
    holster: true,
    topCamo: camos.desert,
    pantsCamo: camos.desert,
    topColor: 0xd9cfb8,
    pantsColor: 0xc9beaa,
    vestColor: 0x736954,
  },
  {
    head: "head_helmet_nvg",
    rig: "rig_light",
    pack: "",
    kneepads: true,
    holster: true,
    topCamo: camos.urban,
    pantsCamo: camos.woodland,
    topColor: 0xc8cfd6,
    pantsColor: 0xc2c7b8,
    vestColor: 0x454a50,
  },
];

function applySoldierKit(root: T.Object3D, i: number, squad: number, seed: number) {
  const kit: KitSpec =
    i === 0
      ? {
          head: "head_altyn",
          rig: "rig_heavy",
          pack: "pack_tanks",
          kneepads: true,
          holster: true,
          topCamo: camos.desert,
          pantsCamo: camos.desert,
          topColor: 0xbcb09a,
          pantsColor: 0xa49984,
          vestColor: 0x54594f,
          scale: 1.06,
        }
      : i < 3
        ? {
            head: "head_helmet_nvg",
            rig: "rig_plate",
            pack: "pack_tac",
            kneepads: true,
            holster: true,
            topCamo: camos.urban,
            pantsCamo: camos.urban,
            topColor: 0xbec7d0,
            pantsColor: 0xadb6bf,
            vestColor: 0x4d5349,
            scale: 1.01,
          }
        : {
            ...SCAV_KITS[(i + squad + seed) % SCAV_KITS.length],
            scale: 0.985 + (i % 3) * 0.012,
          };
  root.scale.setScalar(kit.scale);
  const keep = new Set([kit.head, kit.rig, kit.pack].filter(Boolean));
  if (kit.kneepads) keep.add("gear_kneepad_L").add("gear_kneepad_R");
  if (kit.holster) keep.add("gear_holster");
  for (const partName of SOLDIER_TOGGLES) {
    const obj = root.getObjectByName(partName);
    if (obj) obj.visible = keep.has(partName);
  }
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const mat = o.material as T.MeshStandardMaterial;
    const matName = mat.name;
    if (!/^(uniform|pants|vest)$/.test(matName)) return;
    if (!o.userData.clonedMat) {
      o.material = mat.clone();
      o.userData.clonedMat = true;
    }
    const target = o.material as T.MeshStandardMaterial;
    if (matName === "uniform") {
      target.map = kit.topCamo;
      target.color.setHex(kit.topColor);
      target.roughness = 0.86;
      target.needsUpdate = true;
    } else if (matName === "pants") {
      target.map = kit.pantsCamo;
      target.color.setHex(kit.pantsColor);
      target.roughness = 0.88;
      target.needsUpdate = true;
    } else if (matName === "vest") {
      target.color.setHex(kit.vestColor);
    }
  });
}

const V = T.Vector3,
  rand = Math.random;

export type Tactic =
  | "HOLD"
  | "ADVANCE"
  | "COVER"
  | "PEEK"
  | "FLANK"
  | "RELOAD"
  | "SEARCH"
  | "EVADE"
  | "REJOIN";

function spawn(role: string) {
  const g = new T.Group(),
    body = new T.Group(),
    legs = [new T.Group(), new T.Group()];
  const flash = new T.Mesh(
    new T.SphereGeometry(0.075, 8, 6),
    new T.MeshBasicMaterial({ color: new T.Color(8, 3, 0.2) }),
  );
  flash.position.set(0.13, 1.34, 0.9);
  body.add(flash);
  g.add(body);
  g.visible = false;
  scene.add(g);
  const arms = [new T.Group(), new T.Group()],
    held = new T.Group();
  body.add(held);
  return {
    route: null as Route | null,
    body,
    arms,
    held,
    fall: 0,
    g,
    role,
    legs,
    flash,
    hp: 100,
    maxHp: 100,
    state: "PATROL",
    tactic: "HOLD" as Tactic,
    tacticTimer: 0,
    goal: new V(),
    home: new V(),
    lastSeen: new V(),
    lastVel: new V(),
    lastPathGoal: new V(9999, 0, 9999),
    path: [] as T.Vector3[],
    pathIdx: 0,
    repath: 0,
    stuck: 0,
    prevPos: new V(),
    delay: 0,
    burst: 0,
    ammo: 10,
    reload: 0,
    alert: 0,
    detect: 0,
    side: 1,
    crouch: false,
    coverCrouch: false,
    crouchLerp: 0,
    stride: 0,
    lookYaw: 0,
    scanPhase: rand() * 6.28,
  };
}

export type Mob = ReturnType<typeof spawn>;

const loadouts = [3, 6, 7, 0, 8, 1, 2, 9, 7, 1];
export const mobs = Array.from({ length: population }, (_, i) =>
  spawn(elite[i] || "Scav"),
);

const tracers: { m: T.Mesh; t: number }[] = [];
const prevPlayerPos = new V();
let hasPrevPlayer = false;

function clearTracers() {
  for (const tr of tracers) {
    scene.remove(tr.m);
    tr.m.geometry.dispose();
    (tr.m.material as T.Material).dispose();
  }
  tracers.length = 0;
}

function spawnTracer(start: T.Vector3, end: T.Vector3) {
  const dist = start.distanceTo(end);
  if (dist < 0.25 || tracers.length > 24) return;
  const m = new T.Mesh(
    new T.BoxGeometry(0.013, 0.013, 1),
    new T.MeshBasicMaterial({ color: 0xffc966 }),
  );
  m.position.copy(start).lerp(end, 0.5);
  m.lookAt(end);
  m.scale.z = dist;
  scene.add(m);
  tracers.push({ m, t: 0.042 });
}

function tickTracers(dt: number) {
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i];
    if ((tr.t -= dt) <= 0) {
      scene.remove(tr.m);
      tr.m.geometry.dispose();
      (tr.m.material as T.Material).dispose();
      tracers.splice(i, 1);
    }
  }
}

export function resetAI() {
  clearTracers();
  hasPrevPlayer = false;
  const plans = patrolPlan();
  const raidSeed = Math.floor(rand() * 4);
  mobs.forEach((a, i) => {
    const prof = profile(a.role);
    a.route = plans[i];
    a.home.copy(a.route.path[a.route.next - 1]);
    a.g.rotation.y = 0;
    if (!a.held.children.length) {
      const avatar = model("modular_soldier");
      a.body.add(avatar);
      a.legs.forEach((pivot, j) => {
        const limb = avatar.getObjectByName(j ? "legR" : "legL")!;
        pivot.position.y = 0.94;
        a.body.add(pivot);
        pivot.attach(limb);
      });
      a.arms.forEach((pivot, j) => {
        const limb = avatar.getObjectByName(j ? "armR" : "armL")!;
        pivot.position.set(j ? 0.29 : -0.29, 1.43, -0.07);
        a.body.add(pivot);
        pivot.attach(limb);
      });
      const prop = model(arsenal[loadouts[i % loadouts.length]].asset);
      prop.getObjectByName("gloves")?.removeFromParent();
      prop.getObjectByName("hands")?.removeFromParent();
      a.held.add(prop);
    }
    applySoldierKit(a.body, i, plans[i].squad, raidSeed);
    a.held.position.set(0, 1.145, 0.42);
    a.held.rotation.set(0, -1.24, 0);
    a.arms.forEach((l) => l.rotation.set(0, 0, 0));
    a.fall = 0;
    a.body.rotation.set(0, 0, 0);
    a.body.position.set(0, 0, 0);
    a.legs.forEach((l) => l.rotation.set(0, 0, 0));
    a.g.position.copy(a.home);
    a.prevPos.copy(a.home);
    a.g.visible = true;
    a.maxHp = a.hp = i === 0 ? 235 : i < 3 ? 128 : 65;
    a.state = "PATROL";
    a.tactic = "HOLD";
    a.tacticTimer = 0;
    a.alert = 0;
    a.detect = 0;
    a.delay = 1.0;
    a.flash.visible = false;
    a.goal.copy(a.home);
    a.lastSeen.copy(a.home);
    a.lastVel.set(0, 0, 0);
    a.lastPathGoal.set(9999, 0, 9999);
    a.path = [];
    a.pathIdx = 0;
    a.repath = 0;
    a.stuck = 0;
    a.burst = 0;
    a.ammo = prof.mag;
    a.reload = 0;
    a.side = i % 2 ? 1 : -1;
    a.crouch = false;
    a.coverCrouch = false;
    a.crouchLerp = 0;
    a.stride = 0;
    a.lookYaw = 0;
  });
}

function ceilingBlocked(a: T.Vector3, b: T.Vector3): boolean {
  const aLow = a.y < -1.5,
    bLow = b.y < -1.5;
  if (aLow === bLow) return false;
  const dy = b.y - a.y;
  if (Math.abs(dy) < 0.05) return false;
  // Service tunnel slab at y = -1.7 (excluding the ramp at z >= 16)
  const uTunnel = (-1.7 - a.y) / dy;
  if (uTunnel > 0 && uTunnel < 1) {
    const x = a.x + (b.x - a.x) * uTunnel;
    const z = a.z + (b.z - a.z) * uTunnel;
    if (x >= 23.5 && x <= 52.5 && z >= -15.5 && z <= 15.8) return true;
  }
  // Foundry bunker slab at y = -0.35 (excluding the open stair shaft)
  if (isFoundry()) {
    const uFoundry = (-0.35 - a.y) / dy;
    if (uFoundry > 0 && uFoundry < 1) {
      const x = a.x + (b.x - a.x) * uFoundry;
      const z = a.z + (b.z - a.z) * uFoundry;
      if (
        x >= -10.5 &&
        x <= 12.5 &&
        z >= -36.5 &&
        z <= -19.5 &&
        !(x > -10 && x < -6 && z >= -34 && z <= -20)
      )
        return true;
    }
  }
  return false;
}

const tmpDir = new V();
function hasLOS(eye: T.Vector3, target: T.Vector3, dist?: number): boolean {
  if (ceilingBlocked(eye, target)) return false;
  tmpDir.copy(target).sub(eye);
  const r = dist ?? tmpDir.length();
  if (r < 0.05) return true;
  tmpDir.divideScalar(r);
  return trace(eye, tmpDir, r) >= r - 0.14;
}

function occupiedPositions(exclude: Mob): T.Vector3[] {
  const list: T.Vector3[] = [];
  for (const m of mobs) {
    if (m !== exclude && m.hp > 0) list.push(m.g.position);
  }
  return list;
}

function seekCoverFor(a: Mob, threat: T.Vector3, duration: number) {
  const cover = findCover(a.g.position, threat, occupiedPositions(a));
  if (cover) {
    a.tactic = "COVER";
    a.tacticTimer = duration;
    a.goal.copy(cover.pos);
    a.coverCrouch = cover.crouch;
    a.repath = 0;
    return true;
  }
  return false;
}

function alertNearby(
  origin: Mob,
  threat: T.Vector3,
  radius: number,
  seekCover = false,
) {
  for (const mate of mobs) {
    if (mate === origin || mate.hp <= 0) continue;
    const sameSquad =
      origin.route && mate.route && mate.route.squad === origin.route.squad;
    const d = mate.g.position.distanceTo(origin.g.position);
    if (!sameSquad && d > radius) continue;
    if (sameSquad && d > 36) continue;
    if (mate.state === "PATROL") {
      mate.state = "INVESTIGATE";
      mate.alert = Math.max(mate.alert, 5.5);
      mate.detect = Math.max(mate.detect, 0.45);
      mate.lastSeen.copy(threat);
      mate.goal.copy(threat);
      mate.repath = 0;
      if (seekCover && rand() < 0.6) seekCoverFor(mate, threat, 1.5);
    } else if (mate.state === "INVESTIGATE") {
      mate.alert = Math.max(mate.alert, 5);
      mate.lastSeen.copy(threat);
      if (mate.tactic !== "COVER") {
        mate.goal.copy(threat);
        mate.repath = 0;
      }
    }
  }
}

export function noise(o: T.Vector3, r: number) {
  for (const a of mobs) {
    if (a.hp <= 0) continue;
    const dist = a.g.position.distanceTo(o);
    const levelDiff = Math.abs(a.g.position.y - o.y);
    const effR = levelDiff > 3.2 ? r * 0.58 : r;
    if (dist < effR) {
      const close = dist < effR * 0.62;
      a.alert = Math.max(a.alert, close ? 8 : 4.5);
      a.detect = Math.max(a.detect, close ? 0.5 : 0.25);
      if (a.state !== "COMBAT") {
        a.state = "INVESTIGATE";
        if (close) {
          a.lastSeen.copy(o);
          a.goal.copy(o);
        } else {
          // Distant gunshot: investigate partway toward sound instead of sprinting across whole map
          a.lastSeen.copy(a.g.position).lerp(o, 0.55);
          a.goal.copy(a.lastSeen);
        }
        a.tactic = "ADVANCE";
        a.repath = 0;
      }
    }
  }
}

export function warn(o: T.Vector3, r = 9.5) {
  for (const a of mobs) {
    if (a.hp <= 0) continue;
    if (a.tactic === "EVADE" && a.tacticTimer > 0.35) continue;
    const dist = a.g.position.distanceTo(o);
    if (dist > r || Math.abs(a.g.position.y - o.y) > 2.5) continue;
    const eye = a.g.position.clone().add(new V(0, 1.35, 0));
    if (dist < 4.5 || hasLOS(eye, o, dist)) {
      const safe = evadePoint(a.g.position, o);
      if (safe) {
        a.tactic = "EVADE";
        a.tacticTimer = 1.6;
        a.goal.copy(safe);
        a.crouch = false;
        a.alert = Math.max(a.alert, 7);
        a.repath = 0;
        cue("radio");
      }
    }
  }
}

export function suppress(impact: T.Vector3, shooterOrigin: T.Vector3) {
  for (const a of mobs) {
    if (a.hp <= 0) continue;
    if (a.g.position.distanceToSquared(impact) > 3.8 * 3.8) continue;
    a.alert = Math.max(a.alert, 7.5);
    a.detect = Math.max(a.detect, 0.65);
    a.lastSeen.copy(shooterOrigin);
    if (a.state === "PATROL") {
      a.state = "INVESTIGATE";
      cue("radio");
    }
    if (a.tactic !== "COVER" && a.tactic !== "EVADE") {
      if (!seekCoverFor(a, shooterOrigin, 1.5 + rand() * 0.7)) {
        a.goal.copy(shooterOrigin);
        a.repath = 0;
      }
    }
  }
}

export function hit(a: Mob, d: number, fromPos?: T.Vector3) {
  if (a.hp <= 0) return;
  a.hp -= d;
  const threat = fromPos ?? p;
  if (a.hp <= 0) {
    save.stats = {
      ...save.stats,
      kills: (save.stats?.kills ?? 0) + 1,
    };
    a.g.visible = true;
    a.flash.visible = false;
    a.crouch = false;
    const v = a.g.position,
      i = loadouts[mobs.indexOf(a) % loadouts.length];
    add(
      a.role === "Scav"
        ? "Prohledat Scava"
        : a.role === elite[0]
          ? "Prohledat předáka"
          : "Prohledat strážného",
      v.x,
      v.y + 0.34,
      v.z,
      arsenal[i].name,
      arsenal[i].ammo.at(-1)!,
      "Roubly",
      ...(a.role === elite[0]
        ? ["Office key", "GPU", "Bitcoin"]
        : ["Watch", rand() > 0.5 ? "IFAK" : "Frag"]),
    );
    // Nearby squadmates react to seeing/hearing a buddy go down
    alertNearby(a, threat, 16, true);
    return;
  }

  // Surviving hit immediately triggers reaction, radio alert, and cover seeking
  a.alert = Math.max(a.alert, 9);
  a.detect = 1;
  a.lastSeen.copy(threat);
  if (a.state === "PATROL") {
    a.state = "INVESTIGATE";
    cue("radio");
  }
  alertNearby(a, threat, 18, true);
  if (a.tactic !== "EVADE") {
    if (!seekCoverFor(a, threat, 1.5 + rand() * 0.9)) {
      a.goal.copy(threat);
      a.tactic = "ADVANCE";
      a.repath = 0;
    }
  }
}

export function collapse(dt: number) {
  for (const a of mobs)
    if (a.hp <= 0 && a.fall < 1) {
      a.fall = Math.min(1, a.fall + dt * 1.77);
      const k = a.fall * a.fall * (3 - 2 * a.fall);
      a.body.rotation.x = -Math.PI * 0.5 * k;
      a.body.rotation.z = 0.19 * k;
      a.body.position.set(0, 0.35 * k, 0.88 * k);
      a.arms.forEach((l, j) =>
        l.rotation.set(1.34 * k, 0, (j ? 0.85 : -0.57) * k, "ZXY"),
      );
      a.held.rotation.set(1.57 * k, -1.24 * (1 - k), -0.34 * k);
      a.held.position.set(-0.81 * k, 1.145 - 0.23 * k, 0.42 - 0.72 * k);
      a.legs[0].rotation.z = -0.29 * k;
      a.legs[1].rotation.z = 0.22 * k;
    }
}

function squadAnchors(a: Mob): number {
  let count = 0;
  for (const m of mobs) {
    if (
      m !== a &&
      m.hp > 0 &&
      m.state === "COMBAT" &&
      m.tactic !== "FLANK" &&
      ((m.route && a.route && m.route.squad === a.route.squad) ||
        m.g.position.distanceToSquared(a.g.position) < 20 * 20)
    )
      count++;
  }
  return count;
}

function chooseCombatTactic(a: Mob, range: number, prof: RoleProfile) {
  a.crouch = false;
  if (a.reload > 0 || a.hp < a.maxHp * 0.48 || rand() < prof.coverBias * 0.72) {
    if (seekCoverFor(a, p, a.reload > 0 ? a.reload + 0.3 : 1.3 + rand() * 0.8))
      return;
  }
  if (
    squadAnchors(a) > 0 &&
    range > 7 &&
    range < 28 &&
    rand() < prof.flankBias
  ) {
    const flank = findFlank(a.g.position, p, a.side, occupiedPositions(a));
    if (flank) {
      a.tactic = "FLANK";
      a.tacticTimer = 3.2;
      a.goal.copy(flank);
      a.repath = 0;
      return;
    }
  }
  if (range > prof.range[1]) {
    a.tactic = "ADVANCE";
    a.tacticTimer = 2.2;
    a.goal.copy(p);
    a.repath = 0;
    return;
  }
  if (range < prof.range[0] && a.role === "Scav") {
    if (seekCoverFor(a, p, 1.5)) return;
  }
  a.tactic = "HOLD";
  a.tacticTimer = 1.4;
}

function pickPeekSpot(a: Mob, threat: T.Vector3): T.Vector3 | null {
  const pos = a.g.position;
  const toT = threat.clone().sub(pos);
  toT.y = 0;
  if (toT.lengthSq() < 0.1) return null;
  toT.normalize();
  const perp = new V(-toT.z, 0, toT.x);
  for (const s of [a.side, -a.side]) {
    for (const step of [1.4, 2.2]) {
      const cand = pos.clone().addScaledVector(perp, s * step);
      const fy = floor(cand);
      if (Math.abs(fy - pos.y) > 0.35) continue;
      cand.y = fy;
      if (blocked(cand, 0.36, 1.72)) continue;
      const eye = cand.clone().add(new V(0, 1.48, 0));
      const targetEye = camera.position.y > p.y + 0.2 ? camera.position : p.clone().add(new V(0, 1.35, 0));
      if (hasLOS(eye, targetEye)) return cand;
    }
  }
  return null;
}

function moveMob(
  a: Mob,
  desiredDir: T.Vector3,
  speed: number,
  dt: number,
  onStairPath: boolean,
) {
  const pos = a.g.position;
  const oldX = pos.x,
    oldZ = pos.z;

  const tryStep = (nx: number, nz: number): number | null => {
    if (Math.abs(nx) > 97 || Math.abs(nz) > 97) return null;
    const probe = new V(nx, pos.y, nz);
    const fy = floor(probe);
    if (Math.abs(fy - pos.y) > 0.48) return null;
    probe.y = fy;
    if (isPitHazard(probe, onStairPath)) return null;
    if (blocked(probe, 0.34, a.crouch ? 1.2 : 1.68)) return null;
    if (probe.distanceTo(p) < 0.85 && probe.distanceTo(p) < pos.distanceTo(p))
      return null;
    return fy;
  };

  let moved = 0;
  if (speed > 0.01 && desiredDir.lengthSq() > 0.001) {
    const step = speed * dt;
    let placed = false;

    // 1. Direct desired move
    const fy0 = tryStep(pos.x + desiredDir.x * step, pos.z + desiredDir.z * step);
    if (fy0 !== null) {
      pos.set(pos.x + desiredDir.x * step, fy0, pos.z + desiredDir.z * step);
      placed = true;
    } else {
      // 2. Steer left/right around local obstacles
      for (const ang of [0.58 * a.side, -0.58 * a.side, 1.08 * a.side, -1.08 * a.side]) {
        const c = Math.cos(ang),
          s = Math.sin(ang);
        const rx = desiredDir.x * c - desiredDir.z * s;
        const rz = desiredDir.x * s + desiredDir.z * c;
        const fy = tryStep(pos.x + rx * step, pos.z + rz * step);
        if (fy !== null) {
          pos.set(pos.x + rx * step, fy, pos.z + rz * step);
          placed = true;
          break;
        }
      }
    }

    // 3. Axis sliding fallback
    if (!placed) {
      const fx = tryStep(pos.x + desiredDir.x * step, pos.z);
      if (fx !== null) {
        pos.x += desiredDir.x * step;
        pos.y = fx;
        placed = true;
      }
      const fz = tryStep(pos.x, pos.z + desiredDir.z * step);
      if (fz !== null) {
        pos.z += desiredDir.z * step;
        pos.y = fz;
        placed = true;
      }
    }

    moved = Math.hypot(pos.x - oldX, pos.z - oldZ);
    if (moved < step * 0.2) {
      a.stuck += dt;
      if (a.stuck > 0.35) {
        a.side *= -1;
        a.repath = 0;
        if (a.stuck > 0.95) {
          if (a.state === "PATROL") {
            rejoin(a.route!, pos);
            a.tactic = "REJOIN";
          } else if (a.tactic === "COVER" || a.tactic === "FLANK") {
            a.tactic = "HOLD";
            a.tacticTimer = 0.8;
          } else if (a.state === "INVESTIGATE") {
            a.tactic = "SEARCH";
            a.tacticTimer = 2.0;
          }
          a.stuck = 0;
        }
      }
    } else {
      a.stuck = Math.max(0, a.stuck - dt * 2);
    }
  } else {
    a.stuck = 0;
  }

  // Gentle mob-to-mob separation so squadmates don't overlap into one mesh
  let sepX = 0,
    sepZ = 0;
  for (const other of mobs) {
    if (other === a || other.hp <= 0) continue;
    if (Math.abs(other.g.position.y - pos.y) > 1.4) continue;
    const dx = pos.x - other.g.position.x;
    const dz = pos.z - other.g.position.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > 0.0001 && d2 < 1.1) {
      const d = Math.sqrt(d2);
      const w = (1.05 - d) / 1.05;
      sepX += (dx / d) * w;
      sepZ += (dz / d) * w;
    }
  }
  if (sepX !== 0 || sepZ !== 0) {
    const push = Math.min(1.4 * dt, Math.hypot(sepX, sepZ) * dt * 1.8);
    const len = Math.hypot(sepX, sepZ);
    const nx = pos.x + (sepX / len) * push;
    const nz = pos.z + (sepZ / len) * push;
    const fy = tryStep(nx, nz);
    if (fy !== null) pos.set(nx, fy, nz);
  }

  return Math.hypot(pos.x - oldX, pos.z - oldZ);
}

const onStair = (y: number) =>
  (y > 0.15 && y < 3.75) ||
  (y < -0.15 && y > -4.9) ||
  (y < -5.1 && y > -5.9);

function followNavPath(a: Mob, target: T.Vector3, dt: number): { dir: T.Vector3; onStairPath: boolean; arrived: boolean } {
  const pos = a.g.position;
  a.repath -= dt;
  const targetMoved = target.distanceToSquared(a.lastPathGoal) > 5.5;
  if (a.repath <= 0 || !a.path.length || targetMoved) {
    a.path = findPath(pos, target);
    a.pathIdx = 0;
    a.repath = 0.45 + rand() * 0.35;
    a.lastPathGoal.copy(target);
  }
  while (a.pathIdx < a.path.length - 1) {
    const wp = a.path[a.pathIdx];
    if (
      Math.hypot(wp.x - pos.x, wp.z - pos.z) < 0.52 &&
      Math.abs(wp.y - pos.y) < 0.75
    )
      a.pathIdx++;
    else break;
  }
  const active = a.path[a.pathIdx] ?? target;
  const distToEnd = Math.hypot(target.x - pos.x, target.z - pos.z);
  const arrived =
    distToEnd < 0.5 && Math.abs(target.y - pos.y) < 0.9;

  const onStairPath =
    onStair(pos.y) ||
    Math.abs(active.y - pos.y) > 0.14 ||
    (a.pathIdx + 1 < a.path.length &&
      Math.abs(a.path[a.pathIdx + 1].y - pos.y) > 0.14);

  const dir = new V(active.x - pos.x, 0, active.z - pos.z);
  if (dir.lengthSq() > 0.0001) dir.normalize();
  return { dir, onStairPath, arrived };
}

export function ai(dt: number, t: number) {
  tickTracers(dt);

  // Track smoothed player movement velocity for last-seen prediction
  const playerVel = new V();
  if (hasPrevPlayer && dt > 0.0001) {
    playerVel.copy(p).sub(prevPlayerPos).divideScalar(dt);
    if (playerVel.lengthSq() > 64) playerVel.setLength(8);
  }
  prevPlayerPos.copy(p);
  hasPrevPlayer = true;

  // Player footsteps & weight acoustics
  const heavy = weight(save.bag) > bagHeavyKg();
  const stepNoise = player.sprint
    ? heavy
      ? 21
      : 17
    : player.walk
      ? player.crouch
        ? heavy
          ? 4.5
          : 1.8
        : heavy
          ? 12.5
          : 6.5
      : 0;

  const camDir = camera.getWorldDirection(new V());
  const targetPoint =
    camera.position.y > p.y + 0.2
      ? camera.position.clone()
      : p.clone().add(new V(0, player.crouch ? 0.9 : 1.4, 0));

  for (const a of mobs) {
    if (a.hp <= 0) continue;
    const pos = a.g.position;
    a.g.visible = pos.distanceToSquared(p) < 92 * 92;

    const prof = profile(a.role);
    const eye = new V(pos.x, pos.y + (a.crouch ? 1.12 : 1.5), pos.z);
    const d = targetPoint.clone().sub(eye);
    const r = d.length() || 0.001;
    d.divideScalar(r);

    a.delay -= dt;
    a.alert -= dt;
    a.tacticTimer -= dt;
    if (a.reload > 0) a.reload = Math.max(0, a.reload - dt);
    a.flash.visible =
      a.state === "COMBAT" && a.delay > 0.106 && a.delay < 0.162;

    // 1. Acoustic footstep check
    if (stepNoise > 0 && r < stepNoise) {
      const levelDiff = Math.abs(pos.y - p.y);
      const wallMuffle = hasLOS(eye, targetPoint, r) ? 1 : 0.62;
      const effNoise = stepNoise * (levelDiff > 3.2 ? 0.5 : 1) * wallMuffle;
      if (r < effNoise) {
        a.alert = Math.max(a.alert, player.sprint ? 5.5 : 3.5);
        a.detect = Math.max(a.detect, 0.45);
        if (a.state !== "COMBAT") {
          a.lastSeen.copy(p);
          a.goal.copy(p);
          a.state = "INVESTIGATE";
          a.tactic = "ADVANCE";
          a.repath = 0;
        }
      }
    }

    // 2. Vision, FOV cone & awareness buildup
    const lit = lamp.visible && camDir.dot(d) < -0.91;
    const fwdX = Math.sin(a.g.rotation.y);
    const fwdZ = Math.cos(a.g.rotation.y);
    const horizLen = Math.hypot(d.x, d.z) || 1;
    const cosAng = (fwdX * d.x + fwdZ * d.z) / horizLen;
    const inFov =
      a.state === "PATROL"
        ? cosAng > 0.22 || r < 2.6
        : cosAng > -0.28 || r < 4.5;

    let maxR =
      a.state === "COMBAT" || a.alert > 0
        ? save.night
          ? 26
          : 38
        : save.night
          ? 15
          : 28;
    if (lit) maxR = Math.max(maxR, 46);
    if (player.crouch && !lit && a.state === "PATROL") maxR *= 0.72;
    if (player.sprint) maxR *= 1.18;

    const sight = r < maxR && (inFov || lit) && hasLOS(eye, targetPoint, r);
    if (lit && sight && r < 52) {
      a.alert = Math.max(a.alert, 5);
      a.lastSeen.copy(p);
    }

    if (sight) {
      const distFactor = Math.max(0.45, 22 / Math.max(4, r));
      const stanceFactor = player.sprint
        ? 1.5
        : player.crouch && !lit
          ? 0.65
          : 1.0;
      const nightFactor = save.night && !lit ? 0.72 : 1.0;
      const stateFactor =
        a.state === "COMBAT" ? 9 : a.alert > 0 ? 3.5 : 1.9;
      a.detect = Math.min(
        1,
        a.detect +
          dt *
            prof.reaction *
            distFactor *
            stanceFactor *
            nightFactor *
            stateFactor,
      );
      if (a.detect >= 0.34 && a.state === "PATROL") {
        a.state = "INVESTIGATE";
        a.alert = Math.max(a.alert, 4);
        a.lastSeen.copy(p);
        a.goal.copy(p);
        a.tactic = "ADVANCE";
        a.repath = 0;
      }
    } else {
      a.detect = Math.max(0, a.detect - dt * 0.42);
    }

    const seen = sight && (a.state === "COMBAT" || a.detect >= 1);

    // 3. State & Tactical Brain
    let moveDir = new V();
    let moveSpeed = 0;
    let faceDir: T.Vector3 | null = null;
    let onStairPath = onStair(pos.y);

    if (a.tactic === "EVADE" && a.tacticTimer > 0 && pos.distanceTo(a.goal) > 0.6) {
      const nav = followNavPath(a, a.goal, dt);
      moveDir.copy(nav.dir);
      moveSpeed = prof.sprintSpeed;
      onStairPath = nav.onStairPath;
      faceDir = moveDir;
      a.crouch = false;
    } else if (seen) {
      if (a.state !== "COMBAT") {
        cue("radio");
        alertNearby(a, p, 18, false);
        a.delay = 0.42 + rand() * 0.25;
        a.state = "COMBAT";
        chooseCombatTactic(a, r, prof);
      }
      a.state = "COMBAT";
      a.lastSeen.copy(p);
      a.lastVel.copy(playerVel);
      a.alert = 6.5;

      // Shooting logic (only when not sprinting full speed to cover/evade)
      const readyToShoot =
        a.reload <= 0 &&
        (a.tactic !== "COVER" ||
          pos.distanceTo(a.goal) < 0.6 ||
          a.tacticTimer < 0.3);

      if (readyToShoot && a.delay <= 0) {
        const muzzle = eye
          .clone()
          .add(new V(fwdX * 0.65, -0.14, fwdZ * 0.65));
        const aimDir = targetPoint.clone().sub(muzzle).normalize();
        const hitDist = trace(muzzle, aimDir, r + 2);
        const tracerEnd = muzzle
          .clone()
          .addScaledVector(aimDir, Math.min(r, hitDist));
        spawnTracer(muzzle, tracerEnd);
        shot(1, false, indoor(pos), pos);

        const firstShotScale = a.burst === 0 ? 0.55 : 1.0;
        const stanceScale = player.sprint ? 0.45 : player.crouch ? 0.68 : 1.0;
        const moveScale =
          a.tactic === "FLANK" || a.tactic === "ADVANCE" ? 0.85 : 1.0;
        const hitProb =
          prof.accuracy *
          Math.min(1, 15 / Math.max(4, r)) *
          firstShotScale *
          stanceScale *
          moveScale;
        if (rand() < hitProb) hurt(prof.damage);

        a.burst++;
        a.ammo--;
        if (a.ammo <= 0) {
          a.reload = prof.reload;
          a.delay = prof.reload + 0.2;
          if (!seekCoverFor(a, p, prof.reload)) {
            a.tactic = "RELOAD";
            a.tacticTimer = prof.reload;
          }
        } else if (a.burst % prof.burst === 0) {
          a.delay = prof.pause * (0.85 + rand() * 0.35);
          chooseCombatTactic(a, r, prof);
        } else {
          a.delay = prof.cadence;
        }
      }

      // Movement in COMBAT
      if (a.tactic === "COVER" || a.tactic === "RELOAD") {
        const nav = followNavPath(a, a.goal, dt);
        onStairPath = nav.onStairPath;
        if (nav.arrived) {
          a.crouch = a.coverCrouch;
          moveSpeed = 0;
          if (a.tacticTimer <= 0 && a.reload <= 0) {
            const peek = pickPeekSpot(a, p);
            if (peek) {
              a.tactic = "PEEK";
              a.tacticTimer = 1.0;
              a.goal.copy(peek);
              a.crouch = false;
              a.repath = 0;
            } else {
              a.tactic = "HOLD";
              a.tacticTimer = 1.1;
              a.crouch = false;
            }
          }
        } else {
          a.crouch = false;
          moveDir.copy(nav.dir);
          moveSpeed = prof.sprintSpeed * 0.92;
        }
      } else if (a.tactic === "PEEK") {
        a.crouch = false;
        const nav = followNavPath(a, a.goal, dt);
        onStairPath = nav.onStairPath;
        if (nav.arrived || a.tacticTimer <= 0) {
          moveSpeed = 0;
          if (a.tacticTimer <= 0) chooseCombatTactic(a, r, prof);
        } else {
          moveDir.copy(nav.dir);
          moveSpeed = prof.combatSpeed * 0.9;
        }
      } else if (a.tactic === "FLANK") {
        a.crouch = false;
        const nav = followNavPath(a, a.goal, dt);
        onStairPath = nav.onStairPath;
        if (nav.arrived || a.tacticTimer <= 0) {
          chooseCombatTactic(a, r, prof);
        } else {
          moveDir.copy(nav.dir);
          moveSpeed = prof.combatSpeed * 1.05;
        }
      } else if (a.tactic === "ADVANCE") {
        a.crouch = false;
        a.goal.copy(p);
        if (r <= prof.range[1] * 0.82) {
          chooseCombatTactic(a, r, prof);
        } else {
          const nav = followNavPath(a, a.goal, dt);
          onStairPath = nav.onStairPath;
          moveDir.copy(nav.dir);
          moveSpeed = prof.combatSpeed;
        }
      } else {
        // HOLD: gentle tactical micro-shift between shots
        a.crouch = false;
        if (a.tacticTimer <= 0) chooseCombatTactic(a, r, prof);
        else if (a.delay > 0.25) {
          const perp = new V(d.z, 0, -d.x).normalize();
          moveDir.copy(perp).multiplyScalar(a.side * Math.sin(t * 1.7));
          moveSpeed = 0.85;
        }
      }

      faceDir = new V(p.x - pos.x, 0, p.z - pos.z);
    } else if (a.alert > 0) {
      // INVESTIGATE / SEARCH / BREAK-LOS PURSUIT
      if (a.state === "COMBAT") {
        // Just lost sight: predict corner step + optional suppression shot for aggressive roles
        if (
          prof.suppress &&
          a.reload <= 0 &&
          a.ammo > 0 &&
          a.delay <= 0 &&
          a.alert > 5.7
        ) {
          const muzzle = eye
            .clone()
            .add(new V(fwdX * 0.65, -0.14, fwdZ * 0.65));
          const cornerAim = a.lastSeen
            .clone()
            .add(new V(0, 1.25, 0))
            .sub(muzzle);
          const cDist = cornerAim.length() || 1;
          cornerAim.divideScalar(cDist);
          const wallDist = trace(muzzle, cornerAim, cDist);
          if (wallDist > 1.5) {
            spawnTracer(
              muzzle,
              muzzle.clone().addScaledVector(cornerAim, Math.min(cDist, wallDist)),
            );
            shot(1, false, indoor(pos), pos);
            a.ammo--;
            a.delay = 0.85;
          }
        }
        a.state = "INVESTIGATE";
        if (a.tactic !== "COVER" && a.tactic !== "FLANK") {
          a.tactic = "ADVANCE";
          const lead = a.lastSeen
            .clone()
            .addScaledVector(a.lastVel, 0.85);
          a.goal.copy(clearSegment(a.lastSeen, lead) ? lead : a.lastSeen);
          a.repath = 0;
        }
      } else {
        a.state = "INVESTIGATE";
      }

      if (a.tactic === "COVER") {
        const nav = followNavPath(a, a.goal, dt);
        onStairPath = nav.onStairPath;
        if (nav.arrived) {
          a.crouch = a.coverCrouch;
          moveSpeed = 0;
          faceDir = a.lastSeen.clone().sub(pos);
          if (a.tacticTimer <= 0 && a.reload <= 0) {
            a.crouch = false;
            a.tactic = "ADVANCE";
            a.goal.copy(a.lastSeen);
            a.repath = 0;
          }
        } else {
          a.crouch = false;
          moveDir.copy(nav.dir);
          moveSpeed = prof.sprintSpeed * 0.88;
          faceDir = moveDir;
        }
      } else if (a.tactic === "SEARCH") {
        a.crouch = false;
        moveSpeed = 0;
        a.lookYaw = Math.sin((t + a.scanPhase) * 1.9) * 0.95;
        faceDir = a.lastSeen.clone().sub(pos);
        if (a.tacticTimer <= 0) {
          a.tactic = "ADVANCE";
          a.goal.copy(a.lastSeen);
        }
      } else {
        a.crouch = false;
        const target = a.tactic === "FLANK" ? a.goal : a.lastSeen;
        const nav = followNavPath(a, target, dt);
        onStairPath = nav.onStairPath;
        if (nav.arrived || pos.distanceTo(target) < 1.8) {
          a.tactic = "SEARCH";
          a.tacticTimer = 2.4;
          moveSpeed = 0;
        } else {
          moveDir.copy(nav.dir);
          moveSpeed = prof.combatSpeed * 0.92;
          faceDir =
            pos.distanceTo(a.lastSeen) < 6
              ? a.lastSeen.clone().sub(pos)
              : moveDir;
        }
      }
    } else {
      // PATROL (and pathfind back if returning from elsewhere!)
      a.crouch = false;
      if (a.state !== "PATROL") {
        rejoin(a.route!, pos);
        const wp = a.route!.path[a.route!.next];
        a.tactic =
          Math.abs(wp.y - pos.y) > 0.25 || !clearSegment(pos, wp)
            ? "REJOIN"
            : "HOLD";
        a.repath = 0;
        a.state = "PATROL";
      }

      const route = a.route!;
      const wp = route.path[route.next];
      if (a.tactic === "REJOIN") {
        const nav = followNavPath(a, wp, dt);
        onStairPath = nav.onStairPath;
        moveDir.copy(nav.dir);
        moveSpeed = Math.max(route.speed, 1.85);
        faceDir = moveDir;
        if (
          nav.arrived ||
          (Math.abs(wp.y - pos.y) < 0.2 && clearSegment(pos, wp))
        ) {
          a.tactic = "HOLD";
          a.path = [];
        }
      } else {
        follow(route, pos, a.goal, dt);
        if (route.wait > 0) {
          moveSpeed = 0;
          a.lookYaw = Math.sin((t + a.scanPhase) * 1.35) * 0.65;
        } else {
          a.lookYaw = 0;
          moveDir.copy(a.goal).sub(pos);
          moveDir.y = 0;
          if (moveDir.lengthSq() > 0.0001) moveDir.normalize();
          moveSpeed = route.speed;
          faceDir = moveDir;
        }
      }
    }

    // 4. Execute movement with wall sliding, separation & pit protection
    const actualMoved = moveMob(a, moveDir, moveSpeed, dt, onStairPath);
    const actualSpeed = dt > 0.0001 ? actualMoved / dt : 0;

    // 5. Smooth facing & look scanning
    if (faceDir) {
      faceDir.y = 0;
      if (faceDir.lengthSq() > 0.001) {
        const targetYaw =
          Math.atan2(faceDir.x, faceDir.z) +
          (a.tactic === "SEARCH" || (a.state === "PATROL" && a.route!.wait > 0)
            ? a.lookYaw
            : 0);
        const diff = Math.atan2(
          Math.sin(targetYaw - a.g.rotation.y),
          Math.cos(targetYaw - a.g.rotation.y),
        );
        a.g.rotation.y += diff * Math.min(1, dt * (a.state === "COMBAT" ? 12 : 7.5));
      }
    } else if (a.state === "PATROL" && a.route!.wait > 0) {
      // Turn head/body gently at patrol stops
      a.g.rotation.y += Math.sin((t + a.scanPhase) * 1.4) * dt * 0.7;
    }

    // 6. Visual crouch, weapon posture, and speed-matched leg animation
    a.crouchLerp += ((a.crouch ? 1 : 0) - a.crouchLerp) * Math.min(1, dt * 10);
    a.body.position.y = -0.32 * a.crouchLerp;

    const alertPose = a.state === "COMBAT" || a.state === "INVESTIGATE" ? 1 : 0;
    const kick =
      a.state === "COMBAT" && a.delay > 0.05 && a.delay < 0.16 ? 0.04 : 0;
    a.held.position.y +=
      (1.145 + alertPose * 0.065 - kick * 0.2 - a.held.position.y) *
      Math.min(1, dt * 10);
    a.held.position.z +=
      (0.42 - kick + alertPose * 0.03 - a.held.position.z) *
      Math.min(1, dt * 10);

    if (actualSpeed > 0.15) {
      a.stride += actualSpeed * dt * 3.1;
      const amp = Math.min(0.44, actualSpeed * 0.135);
      a.legs[0].rotation.x = Math.sin(a.stride) * amp - 0.25 * a.crouchLerp;
      a.legs[1].rotation.x =
        Math.sin(a.stride + Math.PI) * amp + 0.15 * a.crouchLerp;
    } else {
      a.legs[0].rotation.x +=
        (-0.55 * a.crouchLerp - a.legs[0].rotation.x) * Math.min(1, dt * 10);
      a.legs[1].rotation.x +=
        (0.35 * a.crouchLerp - a.legs[1].rotation.x) * Math.min(1, dt * 10);
    }
  }
}
