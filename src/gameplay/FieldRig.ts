import * as T from "three";
import { model } from "../world/AssetManager";
import type { WeaponLoadout } from "./ModularData";

// Centres of the rear grips in the exported receiver coordinate systems (metres).
const grips: Record<string, [number, number]> = {
  pm_makarov: [-0.071, 0.058],
  m4a1: [-0.153, 0.047],
  akm: [-0.164, 0.098],
  ak74m: [-0.153, 0.077],
  mp5: [-0.155, 0.218],
  m870: [-0.208, 0.091],
  night: [-0.148, 0.067],
  long: [-0.187, 0.076],
  rys: [-0.078, 0.062],
  struna: [-0.152, 0.076],
  vulkan: [-0.164, 0.087],
};
const up = new T.Vector3(0, 1, 0),
  roll = new T.Vector3(0, 0, 1);
const axis = new T.Vector3();
function span(part: T.Group, a: T.Vector3, b: T.Vector3, length: number) {
  part.position.copy(a);
  axis.subVectors(b, a);
  part.scale.y = axis.length() / length;
  part.quaternion.setFromUnitVectors(up, axis.normalize());
}

export function armRig() {
  const root = new T.Group();
  const glove = model("field_glove"),
    upper = model("field_upper"),
    sleeve = model("field_sleeve");
  root.add(upper, sleeve, glove);
  return {
    root,
    glove,
    upper,
    sleeve,
    target: new T.Vector3(),
    rotation: new T.Quaternion(),
    wrist: new T.Vector3(),
    elbow: new T.Vector3(),
    shoulder: new T.Vector3(),
  };
}
type Arm = ReturnType<typeof armRig>;

// The carrier pivots at the firing hand so a stock or optic swap cannot move the hands.
export function holdWeapon(
  carrier: T.Group,
  art: T.Group,
  asset: string,
  mods: WeaponLoadout,
  arms: Arm[],
  fps = false,
) {
  const [x, y] = grips[asset];
  const front = art.getObjectByName("mount_grip")!.position;
  const pistol = asset === "pm_makarov";
  const horizontal = !mods.grip && !pistol;
  const depth =
    mods.grip === "grip_vertical" ? 0.061 : mods.grip ? 0.034 : -0.014;
  art.position.set(-x, -y, 0);
  carrier.add(art);
  for (let i = 0; i < 2; i++) {
    const arm = arms[i];
    arm.glove.scale.z = i ? 1 : -1;
    arm.target.set(0, 0, 0);
    if (!i) {
      if (pistol) arm.target.set(0.019, -0.012, -0.019);
      else arm.target.set(front.x - x, front.y - y - depth, 0);
    }
    arm.rotation.setFromAxisAngle(
      roll,
      !i && horizontal
        ? Math.PI / 2
        : !i && mods.grip === "grip_angled"
          ? 0.75
          : -0.18,
    );
    arm.shoulder.set(i ? -0.211 : 0.211, 1.465, -0.021);
    arm.upper.visible = !fps;
    if (fps) {
      carrier.add(arm.root);
      arm.glove.position.copy(arm.target);
      arm.glove.quaternion.copy(arm.rotation);
      wristPoint(arm, i);
      arm.elbow.set(i ? -0.28 : -0.065, -0.19, i ? 0.18 : -0.24);
      span(arm.sleeve, arm.elbow, arm.wrist, 0.29);
    }
  }
}

function wristPoint(a: Arm, i: number) {
  a.wrist
    .set(-0.054, -0.026, i ? 0.026 : -0.026)
    .applyQuaternion(a.glove.quaternion)
    .add(a.glove.position);
}

// Two-link IK in torso space. Project a down/out pole onto the bend plane.
export function followWeapon(carrier: T.Group, arms: Arm[], release = 0) {
  for (let i = 0; i < 2; i++) {
    const a = arms[i],
      q = carrier.quaternion;
    a.glove.position.copy(a.target).applyQuaternion(q).add(carrier.position);
    a.glove.quaternion.multiplyQuaternions(q, a.rotation);
    if (release) {
      a.glove.position.lerp(axis.set(i ? -0.42 : 0.41, 0.86, 0.12), release);
    }
    wristPoint(a, i);
    axis.subVectors(a.wrist, a.shoulder);
    const d = Math.max(0.001, axis.length());
    axis.divideScalar(d);
    const along = (d * d + 0.335 ** 2 - 0.315 ** 2) / (2 * d);
    a.elbow.set(i ? -0.58 : 0.58, -1, -0.28);
    a.elbow
      .addScaledVector(axis, -axis.dot(a.elbow))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0.001, 0.335 ** 2 - along ** 2)))
      .addScaledVector(axis, along)
      .add(a.shoulder);
    span(a.upper, a.elbow, a.shoulder, 0.31);
    span(a.sleeve, a.elbow, a.wrist, 0.29);
  }
}

// Blend the original textured trousers over the knee. One skeleton per leg,
// with weights shared by all instances of the same mesh.
const weighted = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
export function legRig(limb: T.Object3D, pivot: T.Group) {
  const thigh = new T.Bone(),
    knee = new T.Bone();
  thigh.add(knee);
  knee.position.y = 0.48;
  const skeleton = new T.Skeleton([thigh, knee]);
  const parts: T.Mesh[] = [];
  limb.traverse((o) => {
    if (o instanceof T.Mesh) parts.push(o);
  });
  for (const part of parts) {
    let geo = weighted.get(part.geometry);
    if (!geo) {
      geo = part.geometry.clone();
      const p = geo.attributes.position;
      const indices = new Uint16Array(p.count * 4),
        weights = new Float32Array(p.count * 4);
      for (let j = 0; j < p.count; j++) {
        const w = T.MathUtils.smoothstep(p.getY(j), 0.395, 0.56);
        indices[j * 4 + 1] = 1;
        weights[j * 4] = w;
        weights[j * 4 + 1] = 1 - w;
      }
      geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
      geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
      weighted.set(part.geometry, geo);
    }
    const skin = new T.SkinnedMesh(geo, part.material);
    skin.castShadow = skin.receiveShadow = true;
    skin.frustumCulled = false;
    skin.bind(skeleton, new T.Matrix4());
    pivot.add(skin);
  }
  limb.removeFromParent();
  pivot.position.y = 0.94;
  thigh.position.y = -0.94;
  pivot.add(thigh);
  // Bind coordinates are the original avatar's absolute vertex positions.
  skeleton.boneInverses[1].makeTranslation(0, -0.48, 0);
  return knee;
}
