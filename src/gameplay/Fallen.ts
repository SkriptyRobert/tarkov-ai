import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mats } from "../engine/ProceduralTextures";
import { blocked } from "../world/CollisionSystem";
const cloth = mats.bag.clone(),
  webbing = mats.bag.clone(),
  rubber = mats.gun.clone(),
  red = mats.bag.clone();
cloth.color.set(0xb6b8a1);
webbing.color.set(0x686f62);
rubber.color.set(0x39393c);
red.color.set(0xff8238);
export function fallen(pos: T.Vector3, angle: number, role: string) {
  let g = new T.Group(),
    parts = new Map<T.Material, T.BufferGeometry[]>();
  for (let i = 0; i < 8; i++) {
    g.rotation.y = angle + (i * Math.PI) / 4;
    if (
      [-0.83, 0.78].every(
        (z) =>
          !blocked(
            new T.Vector3(0, 0, z).applyEuler(g.rotation).add(pos),
            0.32,
            0.42,
          ),
      )
    )
      break;
  }
  function shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    yaw = 0,
    roll = 0,
    round = false,
  ) {
    let b = round
      ? new T.SphereGeometry(0.5, 14, 10).scale(w, h, d).toNonIndexed()
      : new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.33);
    b.rotateZ(roll);
    b.rotateY(yaw);
    b.translate(x, y, z);
    if (!parts.has(m)) parts.set(m, []);
    parts.get(m)!.push(b);
  }
  shape(0, 0.43, -0.35, 0.181, 0.028, 0.064, mats.bag);
  let uniform = role === "Scav" ? cloth : webbing;
  shape(0, 0.202, -0.24, 0.54, 0.39, 0.73, uniform);
  shape(0, 0.317, -0.32, 0.47, 0.23, 0.48, webbing);
  shape(0, 0.15, 0.11, 0.44, 0.29, 0.26, uniform);
  shape(0, 0.23, 0.035, 0.495, 0.21, 0.103, rubber);
  shape(0, 0.217, -0.745, 0.314, 0.346, 0.35, rubber, 0, -0.32, true);
  shape(0, 0.246, -0.836, 0.393, 0.388, 0.303, uniform, 0, -0.31, true);
  shape(-0.047, 0.375, -0.743, 0.31, 0.069, 0.112, mats.gun, 0, 0.33);
  shape(-0.051, 0.402, -0.745, 0.254, 0.049, 0.075, rubber, 0, 0.33);
  for (let s of [-1, 1]) {
    shape(0.175 * s, 0.412, -0.42, 0.074, 0.053, 0.346, uniform);
    shape(0.164 * s, 0.431, -0.19, 0.119, 0.1, 0.21, uniform);
    shape(0.164 * s, 0.485, -0.22, 0.13, 0.033, 0.077, webbing);
    shape(0.18 * s, 0.21, -0.78, 0.075, 0.18, 0.15, webbing);
    shape(0.36 * s, 0.177, -0.394, 0.173, 0.206, 0.39, uniform, -s * 0.54);
    shape(
      0.385 * s,
      0.18,
      -0.348,
      0.178,
      0.217,
      0.078,
      role === "The Foreman" ? red : mats.bag,
      -s * 0.54,
    );
    let a = s === 1;
    shape(
      a ? 0.535 : -0.409,
      0.119,
      a ? -0.113 : -0.04,
      0.158,
      0.183,
      0.36,
      uniform,
      a ? 0.58 : 0.19,
    );
    shape(
      a ? 0.644 : -0.366,
      0.089,
      a ? 0.058 : 0.144,
      0.149,
      0.143,
      0.184,
      rubber,
      a ? 0.52 : 0.19,
    );
    shape(0.146 * s, 0.162, 0.371, 0.21, 0.26, 0.485, uniform, s * 0.15);
    shape(0.221 * s, 0.162, 0.373, 0.122, 0.207, 0.19, webbing, s * 0.15);
    shape(0.19 * s, 0.205, 0.588, 0.179, 0.137, 0.17, rubber);
    shape(
      a ? 0.264 : -0.164,
      0.128,
      0.788,
      0.18,
      0.214,
      0.41,
      uniform,
      a ? 0.37 : 0.11,
    );
    shape(a ? 0.36 : -0.18, 0.118, 0.993, 0.191, 0.221, 0.24, rubber, s * 0.49);
    shape(
      a ? 0.415 : -0.236,
      0.165,
      1.061,
      0.189,
      0.27,
      0.15,
      rubber,
      s * 0.57,
      s * -0.58,
    );
  }
  for (let [m, items] of parts) {
    let mesh = new T.Mesh(mergeGeometries(items), m);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}
