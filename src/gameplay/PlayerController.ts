import { Vector3 as V } from "three";
import { camera } from "../engine/Renderer";
import { blocked, floor } from "../world/CollisionSystem";
import { med } from "./MedicalSystem";
import { weight } from "./GridInventory";
import { save } from "./GameState";
import { cue } from "../engine/AudioSynth";
export const keys = new Set<string>(),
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
export function move(dt: number, ads: number) {
  let a = player,
    c = a.crouch || key("ControlLeft"),
    limp = med.pain && med.relief <= 0,
    heavy = weight(save.bag) > 21;
  let dir = new V(key("KeyD") - key("KeyA"), 0, key("KeyS") - key("KeyW"))
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), a.yaw);
  a.walk = !!dir.length();
  a.sprint = !!(a.walk && !ads && !c && key("ShiftLeft") && a.stamina > 0);
  a.stamina = Math.min(
    100,
    Math.max(
      0,
      a.stamina + dt * (a.sprint ? -15 : key("ShiftLeft") ? 0 : heavy ? 5 : 10),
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
  if (p.y <= y + 0.04 && key("Space") && !c) a.vy = 4.8;
  p.y += dt * (a.vy -= dt * 14);
  if (p.y <= y) {
    p.y = y;
    a.vy = 0;
  }
  if (a.walk) {
    let old = a.bob;
    a.bob += Math.hypot(p.x - start.x, p.z - start.z) * 2.35;
    if (Math.floor(old / Math.PI) !== Math.floor(a.bob / Math.PI))
      cue(
        p.y > 3
          ? "metal"
          : p.y < 0 || Math.abs(p.z) < 15
            ? "step"
            : Math.abs(p.x) < 8
              ? "road"
              : "dirt",
      );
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
