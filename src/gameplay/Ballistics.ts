import { arsenal } from "./Arsenal";
import * as T from "three";
import { scene, camera } from "../engine/Renderer";
import { trace, indoor, floor } from "../world/CollisionSystem";
import { mobs, hit, noise, suppress } from "./EnemyAI";
import { gun } from "./WeaponSystem";
import { shot, cue } from "../engine/AudioSynth";
import { has } from "./GameState";
import { damageMult } from "./HideoutUpgrades";
import { triggerHitMarker } from "../ui/TacticalHUD";
const V = T.Vector3,
  rand = Math.random;
const brass = new T.InstancedMesh(
  new T.CylinderGeometry(0.013, 0.013, 0.055, 7),
  new T.MeshStandardMaterial({ color: 0xe1ac53 }),
  40,
);
brass.frustumCulled = false;
scene.add(brass);
let shells: T.Vector3[] = [],
  dummy = new T.Object3D();
const fx: { m: T.Mesh; v: T.Vector3; t: number }[] = [];
export function effect(
  o: T.Vector3,
  v: T.Vector3,
  t: number,
  color: number,
  s: number,
) {
  let m = new T.Mesh(
    new T.BoxGeometry(s, s, s),
    new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(color === 0x620d09 ? 1 : 4),
    }),
  );
  scene.add(m);
  m.position.copy(o);
  fx.push({ m, v, t });
  return m;
}
export function resetFX() {
  shells = [];
  tickFX(100);
}
export function tickFX(dt: number) {
  for (let i = fx.length - 1; i >= 0; i--) {
    let a = fx[i];
    a.m.position.addScaledVector(a.v, dt);
    if ((a.t -= dt) < 0) {
      scene.remove(a.m);
      a.m.geometry.dispose();
      (a.m.material as T.Material).dispose();
      fx.splice(i, 1);
    }
  }
  brass.count = shells.length;
  shells.forEach((v, i) => {
    brass.getMatrixAt(i, dummy.matrix);
    dummy.position.setFromMatrixPosition(dummy.matrix);
    if (dummy.position.y > floor(dummy.position)) {
      v.y -= dt * 10;
      dummy.position.addScaledVector(v, dt);
      dummy.rotation.z += dt * 12;
      dummy.updateMatrix();
      brass.setMatrixAt(i, dummy.matrix);
    }
  });
  brass.instanceMatrix.needsUpdate = true;
}
export function fire() {
  let o = camera.position,
    i = gun.id;
  shot(i, gun.quiet, indoor(o));
  noise(o, gun.quiet ? 9 : 46);
  if (shells.length >= 40) shells = [];
  dummy.position
    .set(0.13, -0.1, -0.38)
    .applyQuaternion(camera.quaternion)
    .add(o);
  dummy.updateMatrix();
  brass.setMatrixAt(shells.length, dummy.matrix);
  shells.push(new V(1.7, 1, -0.2).applyQuaternion(camera.quaternion));
  for (let j = 0; j < (i === 2 ? 9 : 1); j++) {
    let s = (i === 2 ? 0.106 : 0.024 * (1 - gun.ads)) * gun.hipSpread,
      d = new V((rand() - 0.5) * s, (rand() - 0.5) * s, -1)
        .normalize()
        .applyQuaternion(camera.quaternion),
      r = trace(o, d),
      ray = new T.Ray(o, d),
      victim,
      point = new V();
    for (let a of mobs)
      if (
        a.hp > 0 &&
        ray.intersectBox(
          new T.Box3().setFromCenterAndSize(
            a.g.position
              .clone()
              .add(
                new V(0, 0.94 * a.body.scale.y + a.body.position.y * 0.5, 0),
              ),
            new V(0.78, 1.88 * a.body.scale.y + a.body.position.y, 0.56),
          ),
          point,
        ) &&
        point.distanceTo(o) < r
      ) {
        r = point.distanceTo(o);
        victim = a;
      }
    let end = o.clone().addScaledVector(d, r - 0.04);
    if (victim) {
      const headshot =
        end.y - victim.g.position.y >
        1.54 * victim.body.scale.y + victim.body.position.y;
      hit(
        victim,
        arsenal[i].power *
          damageMult() *
          (gun.ap || has("AP") ? 1.35 : 1) *
          (headshot ? 2 : 1),
        o,
      );
      if (victim.hp <= 0) {
        cue("kill");
        triggerHitMarker("kill");
      } else {
        cue("hit");
        triggerHitMarker(headshot ? "head" : "hit");
      }
    } else if (r < 110 && j === 0) suppress(end, o);
    if (!j) {
      let start = new V(0.14, -0.12, -1)
        .applyQuaternion(camera.quaternion)
        .add(o);
      let m = effect(
        start.clone().lerp(end, 0.5),
        new V(),
        0.035,
        0xffbb55,
        0.009,
      );
      m.lookAt(end);
      m.scale.z = start.distanceTo(end) / 0.009;
    }
    if (r < 110)
      for (let k = 0; k < 4; k++)
        effect(
          end,
          new V(rand() - 0.5, rand(), rand() - 0.5),
          0.136,
          victim ? 0x7a110d : 0xffaa44,
          0.034,
        );
  }
}
