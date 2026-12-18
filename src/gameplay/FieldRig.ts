import { floor } from "../world/CollisionSystem";
import * as T from "three";
import { model } from "../world/AssetManager";
import type { WeaponLoadout } from "./ModularData";

// Centres of the rear grips in the exported receiver coordinate systems (metres).
const grips: Record<string, [number, number]> = {
  pm_makarov: [-0.046, 0.044],
  m4a1: [-0.153, 0.047],
  akm: [-0.164, 0.098],
  ak74m: [-0.153, 0.077],
  mp5: [-0.203, 0.164],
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
  const glove = new T.Group(),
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
    const shape = pistol && !i ? "field_support" : "field_glove";
    if (arm.glove.name !== shape) {
      arm.glove.clear().add(model(shape));
      arm.glove.name = shape;
    }
    const hand = pistol ? (i ? 0.84 : 0.87) : 1;
    arm.glove.scale.set(hand, hand, i ? hand : -hand);
    arm.target.set(0, 0, 0);
    if (!i) {
      if (pistol) arm.target.set(0.021, -0.012, -0.025);
      else arm.target.set(front.x - x, front.y - y - depth, 0);
    }
    arm.rotation.setFromAxisAngle(
      roll,
      !i && horizontal
        ? Math.PI / 2
        : !i && mods.grip === "grip_angled"
          ? 0.75
          : pistol
            ? i
              ? -0.23
              : 0.12
            : -0.18,
    );
    arm.shoulder.set(i ? -0.211 : 0.211, 1.465, -0.021);
    arm.upper.visible = !fps;
    if (fps) {
      carrier.add(arm.root);
      arm.glove.position.copy(arm.target);
      arm.glove.quaternion.copy(arm.rotation);
      wristPoint(arm, i);
      arm.elbow.set(
        i ? -0.28 : pistol ? -0.26 : -0.065,
        -0.19,
        i ? 0.18 : -0.24,
      );
      span(arm.sleeve, arm.elbow, arm.wrist, 0.29);
    }
  }
}

function wristPoint(a: Arm, i: number) {
  a.wrist
    .set(
      a.glove.scale.x < 1 ? -0.046 : -0.054,
      a.glove.scale.x < 1 ? -0.016 : -0.026,
      i ? 0.026 : -0.026,
    )
    .multiplyScalar(a.glove.scale.x)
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
export function legRig(limb: T.Object3D, pivot: T.Group, hipX: number) {
  const thigh = new T.Bone(),
    knee = new T.Bone();
  thigh.add(knee);
  knee.position.y = 0.48;
  const ankle = new T.Bone();
  ankle.position.y = -0.365;
  knee.add(ankle);
  const skeleton = new T.Skeleton([thigh, knee, ankle]);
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
        const boot = 1 - T.MathUtils.smoothstep(p.getY(j), 0.105, 0.245);
        indices[j * 4 + 1] = 1;
        indices[j * 4 + 2] = 2;
        weights[j * 4 + 2] = boot;
        weights[j * 4] = w;
        weights[j * 4 + 1] = 1 - w - boot;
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
  pivot.position.set(hipX, 0.94, 0);
  thigh.position.set(-hipX, -0.94, 0);
  knee.position.x = hipX;
  pivot.add(thigh);
  // Bind coordinates are the original avatar's absolute vertex positions.
  skeleton.boneInverses[1].makeTranslation(-hipX, -0.48, 0);
  skeleton.boneInverses[2].makeTranslation(-hipX, -0.115, 0);
  return { pivot, knee, ankle, hipX, x: 0, z: 0, lift: 0, planted: false };
}

// One step spans one unit of phase. Store contact points in world space so the
// planted sole stays fixed during strafes, turns and changes of frame rate.
export function stepLeg(
  foot: ReturnType<typeof legRig>,
  body: T.Group,
  pos: T.Vector3,
  yaw: number,
  phase: number,
  dx: number,
  dz: number,
  distance: number,
  step: number,
  walking: boolean,
  dt: number,
) {
  const scale = body.scale.y,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const restX = pos.x + c * foot.hipX * scale,
    restZ = pos.z - s * foot.hipX * scale;
  if (!foot.planted) {
    foot.x = restX;
    foot.z = restZ;
    foot.planted = true;
  }
  let pitch = 0;
  if (!walking) {
    const settle = Math.min(1, dt * 14);
    foot.x += (restX - foot.x) * settle;
    foot.z += (restZ - foot.z) * settle;
    foot.lift *= 1 - settle;
  } else if (phase >= 1) {
    const t = phase - 1;
    const advance = distance / (scale * step);
    const reach = (step * scale * (1.5 - t)) / distance;
    // Cubic ease toward the predicted landing point, including body travel.
    const blend =
      1 -
      (1 - T.MathUtils.smoothstep(t, 0, 1)) /
        Math.max(0.00001, 1 - T.MathUtils.smoothstep(t - advance, 0, 1));
    foot.x += (restX + dx * reach - foot.x) * blend;
    foot.z += (restZ + dz * reach - foot.z) * blend;
    foot.lift = Math.sin(Math.PI * t) * (0.055 + 0.09 * step);
    pitch = 0.32 * Math.sin(t * Math.PI * 2);
  } else {
    foot.lift = 0;
  }
  const x = (foot.x - pos.x) / scale,
    z = (foot.z - pos.z) / scale;
  // Keep the feet on their own side of the centreline during lateral travel.
  const side = foot.hipX > 0 ? 1 : -1;
  const lateral =
    side *
    T.MathUtils.clamp(
      side * (x * c - z * s - foot.hipX - body.position.x / scale),
      -0.07,
      0.245,
    );
  const forward = T.MathUtils.clamp(x * s + z * c, -0.39, 0.39);
  // Match ramp height without reaching across a drop to another storey.
  const ground = floor(axis.set(foot.x, pos.y, foot.z)) - pos.y;
  const rise = Math.abs(ground) < 0.24 ? ground / scale : 0;
  const down = Math.max(
    0.12,
    0.825 + body.position.y / scale - foot.lift - rise,
  );
  solveLeg(foot, lateral, forward, down, pitch);
}

export function solveLeg(
  foot: ReturnType<typeof legRig>,
  lateral: number,
  forward: number,
  down: number,
  pitch: number,
) {
  const vertical = Math.hypot(down, lateral);
  const d = T.MathUtils.clamp(Math.hypot(vertical, forward), 0.1, 0.82499);
  const a = 0.46,
    b = 0.365;
  const flex = Math.acos((d * d - a * a - b * b) / (2 * a * b));
  const thigh =
    -Math.atan2(forward, vertical) -
    Math.atan2(b * Math.sin(flex), a + b * Math.cos(flex));
  foot.pivot.rotation.set(thigh, 0, Math.atan2(lateral, down), "ZXY");
  foot.knee.rotation.x = flex;
  foot.ankle.quaternion
    .copy(foot.pivot.quaternion)
    .multiply(foot.knee.quaternion)
    .invert();
  foot.ankle.rotateX(pitch);
}
