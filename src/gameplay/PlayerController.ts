import { Vector3 as V } from "three";
import { camera } from "../engine/Renderer";
import { onRoad, trackZ } from "../world/Land";
import { blocked, floor, indoor } from "../world/CollisionSystem";
import { med } from "./MedicalSystem";
import { weight } from "./GridInventory";
import { bagHeavyKg } from "./HideoutUpgrades";
import { save } from "./GameState";
import { footstep } from "../engine/AudioSynth";
export const keys = new Set<string>(),
  touchMove = {
    x: 0,
    y: 0,
    sprint: false,
    jump: false,
    interact: false,
    firing: false,
  },
  p = new V(),
  player = {
    yaw: 0,
    pitch: 0,
    crouch: false,
    lean: 0,
    vy: 0,
    stamina: 100,
    bob: 0,
    sprint: false,
    walk: false,
    shake: 0,
  };
const key = (s: string) => +keys.has(s);
const yawAxis = new V(0, 1, 0);
const moveDir = new V();
export function move(dt: number, ads: number) {
  let a = player,
    c = a.crouch || key("ControlLeft"),
    limp = (med.pain && med.relief <= 0) || med.limbSlow > 0,
    heavy = weight(save.bag) > bagHeavyKg();
  const kx = key("KeyD") - key("KeyA") + touchMove.x;
  const kz = key("KeyS") - key("KeyW") + touchMove.y;
  moveDir.set(kx, 0, kz);
  if (moveDir.lengthSq() > 1) moveDir.normalize();
  const dir = moveDir.applyAxisAngle(yawAxis, a.yaw);
  a.walk = dir.lengthSq() > 0.002;
  const wantsSprint = !!(key("ShiftLeft") || touchMove.sprint);
  a.sprint = !!(a.walk && !ads && !c && wantsSprint && a.stamina > 0);
  a.stamina = Math.min(
    100,
    Math.max(
      0,
      a.stamina + dt * (a.sprint ? -15 : wantsSprint ? 0 : heavy ? 5 : 10),
    ),
  );
  let start = p.clone();
  let speed = a.sprint ? 7 : c ? 1.95 : ads ? 2.45 : 4.15;
  for (let k of ["x", "z"] as const) {
    let old = p[k];
    p[k] += dir[k] * dt * speed * (limp ? 0.62 : 1);
    if (Math.abs(p[k]) > 98 || blocked(p, 0.31, c ? 1.13 : 1.75)) p[k] = old;
  }
  let y = floor(p);
  if (p.y <= y + 0.04 && (key("Space") || touchMove.jump) && !c) a.vy = 4.8;
  p.y += dt * (a.vy -= dt * 14);
  if (p.y <= y) {
    p.y = y;
    a.vy = 0;
  }
  if (a.walk) {
    let old = a.bob;
    a.bob += Math.hypot(p.x - start.x, p.z - start.z) * 2.35;
    const stride = Math.floor(a.bob / Math.PI);
    if (p.y === y && Math.floor(old / Math.PI) !== stride) {
      const inside = indoor(p);
      const surface = inside
        ? y > 0.08 && p.z > -18 && p.z < 0 && Math.abs(p.x) < 12
          ? "metal"
          : "step"
        : Math.abs(p.z - trackZ) < 2.2
          ? "gravel"
          : Math.abs(p.x) < 12 && p.z >= 18 && p.z < 34
            ? "step"
            : onRoad(p.x, p.z)
              ? "road"
              : "dirt";
      footstep(surface, c ? 0.43 : a.sprint ? 1.32 : 1, stride, inside);
    }
  }
  a.lean += (key("KeyE") - key("KeyQ") - a.lean) * dt * 10;
  camera.position
    .set(0.39 * a.lean, c ? 1.03 : 1.62, 0)
    .applyAxisAngle(new V(0, 1, 0), a.yaw)
    .add(p);
  if (blocked(camera.position, 0.04, 0.05)) {
    camera.position.x = p.x;
    camera.position.z = p.z;
  }
  camera.position.y += Math.sin(a.bob * 2) * 0.024;
  a.shake = Math.max(0, a.shake - dt);
  camera.rotation.set(
    a.pitch + a.shake * (Math.random() - 0.5) * 0.11,
    a.yaw,
    -a.lean * 0.122,
    "YXZ",
  );
}
