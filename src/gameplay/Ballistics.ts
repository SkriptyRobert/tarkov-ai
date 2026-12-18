import { arsenal } from "./Arsenal";
import * as T from "three";
import { scene, camera } from "../engine/Renderer";
import { trace, indoor, floor } from "../world/CollisionSystem";
import { mobs, hit, noise, suppress } from "./EnemyAI";
import { gun } from "./WeaponSystem";
import { shot, cue } from "../engine/AudioSynth";
import { damageMult } from "./HideoutUpgrades";
import { triggerHitMarker } from "../ui/TacticalHUD";
import { getAmmoSpec, type HitZone } from "./CombatMath";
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
const headBox = new T.Box3();
const torsoBox = new T.Box3();
const limbsBox = new T.Box3();
const boxCenter = new V();
const boxSize = new V();

export function fire() {
  let o = camera.position,
    i = gun.id;
  const ammoName = gun.ammoName || arsenal[i].ammo[1] || "5.45×39 PS";
  const spec = getAmmoSpec(ammoName);
  const pellets = spec.pelletCount ?? 1;
  const slugMult = i === 2 && pellets === 1 ? 4.4 : 1;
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
  for (let j = 0; j < pellets; j++) {
    let s =
        (i === 2
          ? pellets > 1
            ? 0.106
            : 0.008 + 0.014 * (1 - gun.ads)
          : 0.024 * (1 - gun.ads)) * gun.hipSpread,
      d = new V((rand() - 0.5) * s, (rand() - 0.5) * s, -1)
        .normalize()
        .applyQuaternion(camera.quaternion),
      r = trace(o, d),
      ray = new T.Ray(o, d),
      victim,
      hitZone: HitZone = "torso",
      point = new V();
    for (let a of mobs) {
      if (a.hp <= 0) continue;
      const basePos = a.g.position;
      const sc = a.body.scale.y;
      const h = (1.88 - 0.46 * a.crouchLerp) * sc;
      // 1. Head / Helmet zone (top ~18%)
      boxCenter.set(basePos.x, basePos.y + h * 0.91, basePos.z);
      boxSize.set(0.34, h * 0.22, 0.34);
      headBox.setFromCenterAndSize(boxCenter, boxSize);
      // 2. Torso / Vest zone (mid ~42%)
      boxCenter.set(basePos.x, basePos.y + h * 0.61, basePos.z);
      boxSize.set(0.44, h * 0.42, 0.36);
      torsoBox.setFromCenterAndSize(boxCenter, boxSize);
      // 3. Limbs (legs + outer arms)
      boxCenter.set(basePos.x, basePos.y + h * 0.4, basePos.z);
      boxSize.set(0.76, h * 0.8, 0.48);
      limbsBox.setFromCenterAndSize(boxCenter, boxSize);

      let mobDist = Infinity;
      let mobZone: HitZone | null = null;
      if (ray.intersectBox(headBox, point)) {
        const dist = point.distanceTo(o);
        if (dist < r) {
          mobDist = dist;
          mobZone = "head";
        }
      }
      if (ray.intersectBox(torsoBox, point)) {
        const dist = point.distanceTo(o);
        if (dist < r && (mobZone === null || dist < mobDist - 0.03)) {
          mobDist = dist;
          mobZone = "torso";
        }
      }
      if (ray.intersectBox(limbsBox, point)) {
        const dist = point.distanceTo(o);
        if (dist < r && (mobZone === null || dist < mobDist - 0.08)) {
          mobDist = dist;
          mobZone = "limbs";
        }
      }
      if (mobZone !== null && mobDist < r) {
        r = mobDist;
        victim = a;
        hitZone = mobZone;
      }
    }
    let end = o.clone().addScaledVector(d, r - 0.04);
    if (victim) {
      hit(
        victim,
        arsenal[i].power * slugMult * damageMult(),
        o,
        hitZone,
        ammoName,
      );
      if (victim.hp <= 0) {
        cue("kill");
        triggerHitMarker("kill");
      } else {
        cue("hit");
        triggerHitMarker(hitZone === "head" ? "head" : "hit");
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
