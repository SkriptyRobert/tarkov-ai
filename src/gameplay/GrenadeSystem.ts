import * as T from "three";
import { camera, scene } from "../engine/Renderer";
import { floor, blocked } from "../world/CollisionSystem";
import { use } from "./GameState";
import { mobs, hit, noise, warn } from "./EnemyAI";
import { hurt } from "./MedicalSystem";
import { p, player } from "./PlayerController";
import { cue } from "../engine/AudioSynth";
import { effect } from "./Ballistics";
const V = T.Vector3;
let list: { m: T.Mesh; v: T.Vector3; t: number }[] = [];
export function toss() {
  if (!use("Frag")) return;
  cue("pin");
  let m = new T.Mesh(
    new T.SphereGeometry(0.11),
    new T.MeshStandardMaterial({ color: 0x514c38 }),
  );
  scene.add(m);
  m.position.copy(camera.position);
  list.push({
    m,
    v: camera
      .getWorldDirection(new V())
      .multiplyScalar(15)
      .add(new V(0, 3, 0)),
    t: 2.6,
  });
}
export function grenades(dt: number) {
  list = list.filter((a) => {
    let o = a.m.position;
    a.v.y -= dt * 12;
    o.addScaledVector(a.v, dt);
    if (blocked(o, 0.1, 0.1)) {
      o.addScaledVector(a.v, -dt);
      a.v.multiplyScalar(-0.45);
    }
    if (o.y < floor(o) + 0.11) {
      o.y = floor(o) + 0.11;
      a.v.y *= -0.46;
      a.v.multiplyScalar(0.72);
    }
    if (
      a.t < 2.2 &&
      Math.floor((a.t + dt) * 4) !== Math.floor(a.t * 4)
    )
      warn(o, 9.5);
    if ((a.t -= dt) > 0) return true;
    scene.remove(a.m);
    if (dt > 5) return false;
    cue("blast");
    noise(o, 88);
    player.shake = Math.max(0, 1 - p.distanceTo(o) / 23);
    let damage = (v: T.Vector3) => Math.max(0, 185 - v.distanceTo(o) * 23);
    if (damage(p)) hurt(damage(p));
    for (let b of mobs)
      if (b.hp > 0 && damage(b.g.position)) hit(b, damage(b.g.position));
    for (let i = 0; i < 36; i++)
      effect(
        o,
        new V().randomDirection().multiplyScalar(11),
        0.26,
        0xff9a34,
        0.12,
      );
    return false;
  });
}
