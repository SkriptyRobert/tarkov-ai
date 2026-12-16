import { pane } from "../src/engine/ViewArt.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hands, scene, U, camera } from "./render.mjs";
import { boxes } from "./level.mjs";
const V = T.Vector3,
  hero = new T.Group(),
  groups = new Map();
hands.add(hero);
let light = new T.DirectionalLight(0xffddb4, 3.8),
  rim = new T.DirectionalLight(0xaccdfa, 2.4),
  fill = new T.HemisphereLight(0xe4efff, 0x897d70, 1.05),
  burst = new T.PointLight(0xff8a30, 0, 2.4);
light.position.set(-4, 4, -1);
rim.position.set(3, 2, 2);
burst.position.set(0.13, -0.04, -0.83);
hands.add(light, rim, fill, burst);
function finish(color, metalness, roughness) {
  let m = new T.MeshStandardMaterial({ color, metalness, roughness });
  m.onBeforeCompile = (s) => {
    s.uniforms.grain = U.noiseMap;
    s.fragmentShader =
      "uniform sampler2D grain;\n" +
      s.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
vec2 coord=vViewPosition.xy+vViewPosition.z*vec2(.72,.54);
vec4 gr=texture2D(grain,coord*vec2(1.7,.76));
roughnessFactor=clamp(roughnessFactor+gr.r*.27-.092,.26,.95);
diffuseColor.rgb*=.71+.28*gr.g+.36*gr.b;
diffuseColor.rgb+=vec3(.06)*smoothstep(.76,.9,gr.g);`,
      );
  };
  return m;
}
const dark = finish(0x35383a, 0.54, 0.48),
  edge = finish(0x4a4e52, 0.66, 0.39),
  plastic = finish(0x202326, 0.08, 0.54),
  rubber = finish(0x121518, 0.03, 0.69),
  glove = finish(0x2d302b, 0.02, 0.91),
  cloth = finish(0x464938, 0.02, 0.93),
  brass = finish(0xbf863c, 0.44, 0.28);
function add(m, g, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  if (!groups.has(m)) groups.set(m, []);
  groups.get(m).push(g.index ? g.toNonIndexed() : g);
}
function block(m, x, y, z, w, h, d, r = 0.003, rx = 0, ry = 0, rz = 0) {
  add(m, new RoundedBoxGeometry(w, h, d, 2, r), x, y, z, rx, ry, rz);
}
function cyl(m, x, y, z, r, h, rx = Math.PI / 2, rz = 0) {
  const b = Math.min(0.0016, r * 0.16, h * 0.24),
    l = h * 0.5;
  const profile = [
    [0, -l],
    [r - b, -l],
    [r - b * 0.29, -l + b * 0.29],
    [r, -l + b],
    [r, l - b],
    [r - b * 0.29, l - b * 0.29],
    [r - b, l],
    [0, l],
  ].map(([x, y]) => new T.Vector2(x, y));
  add(m, new T.LatheGeometry(profile, 48), x, y, z, rx, 0, rz);
}
function band(m, x, y, z, r, t) {
  add(m, new T.TorusGeometry(r, t, 32, 96), x, y, z);
}
function link(m, a, b, r, r2 = r) {
  let start = new V(...a),
    end = new V(...b),
    dir = end.clone().sub(start),
    mid = start.lerp(end, 0.5);
  let g = new T.CylinderGeometry(r2, r, dir.length() + 0.008, 16);
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.normalize()),
  );
  add(m, g, mid.x, mid.y, mid.z);
}
block(dark, 0, -0.116, -0.39, 0.082, 0.095, 0.35, 0.009);
cyl(dark, 0, -0.084, -0.393, 0.039, 0.334);
block(edge, 0, -0.086, -0.223, 0.071, 0.061, 0.018, 0.012);
block(dark, 0, -0.074, -0.21, 0.034, 0.023, 0.02, 0.005);
for (let i = 0; i < 5; i++)
  block(edge, 0, -0.072 + i * 0.002, -0.199, 0.023, 0.0007, 0.001);
for (let j of [-1, 1]) {
  block(edge, 0.039 * j, -0.107, -0.39, 0.006, 0.009, 0.337);
  block(plastic, 0.038 * j, -0.127, -0.381, 0.008, 0.021, 0.19);
  for (let i = 0; i < 5; i++)
    cyl(
      edge,
      j * 0.044,
      -0.123,
      -0.25 - i * 0.063,
      0.005,
      0.006,
      0,
      Math.PI / 2,
    );
}
for (let i = 0; i < 5; i++)
  band(dark, 0, -0.085, -0.247 - i * 0.061, 0.038, 0.002);
block(dark, 0, -0.047, -0.389, 0.056, 0.017, 0.19);
for (let j = 0; j < 13; j++)
  block(edge, 0, -0.035, -0.303 - j * 0.014, 0.063, 0.008, 0.008, 0.001);
block(plastic, 0, -0.111, -0.643, 0.084, 0.093, 0.198, 0.022);
for (let j = 0; j < 10; j++)
  block(rubber, 0, -0.119, -0.556 - j * 0.018, 0.087, 0.067, 0.009, 0.004);
cyl(dark, 0, -0.076, -0.678, 0.019, 0.24);
cyl(edge, 0, -0.109, -0.841, 0.016, 0.224);
cyl(dark, 0, -0.109, -0.95, 0.022, 0.09);
for (let j = 0; j < 3; j++)
  band(edge, 0, -0.109, -0.976 + j * 0.022, 0.022, 0.002);
block(dark, 0, -0.081, -0.883, 0.018, 0.07, 0.032);
band(edge, 0, -0.055, -0.884, 0.019, 0.003);
block(plastic, 0, -0.215, -0.484, 0.068, 0.15, 0.105, 0.012, -0.19);
block(plastic, 0, -0.323, -0.52, 0.066, 0.104, 0.099, 0.009, -0.47);
block(plastic, 0, -0.2, -0.291, 0.061, 0.16, 0.085, 0.014, 0.29);
block(dark, 0, -0.03, -0.358, 0.065, 0.028, 0.086, 0.004);
for (let i = 0; i < 6; i++)
  band(
    i === 0 || i === 5 ? edge : plastic,
    0,
    0.011,
    -0.33 - i * 0.006,
    0.041,
    0.0042,
  );
for (let j of [-1, 1]) {
  block(
    dark,
    j * 0.037,
    -0.009,
    -0.343,
    0.012,
    0.046,
    0.039,
    0.005,
    0,
    0,
    -j * 0.2,
  );
  cyl(edge, j * 0.046, 0.009, -0.347, 0.011, 0.014, 0, Math.PI / 2);
  cyl(plastic, j * 0.055, 0.009, -0.347, 0.012, 0.009, 0, Math.PI / 2);
  block(edge, j * 0.036, -0.033, -0.357, 0.009, 0.018, 0.064);
}
cyl(dark, 0, 0.055, -0.346, 0.012, 0.011, 0);
for (let i = 0; i < 4; i++)
  cyl(edge, 0, 0.055 + i * 0.002, -0.346, 0.0125, 0.0009, 0);
const dot = pane(hero, 0.011, -0.341, 0.037);
link(cloth, [-0.287, -0.326, -0.09], [-0.105, -0.206, -0.546], 0.095, 0.071);
link(rubber, [-0.119, -0.219, -0.497], [-0.091, -0.188, -0.555], 0.077, 0.069);
block(
  glove,
  -0.069,
  -0.161,
  -0.605,
  0.102,
  0.107,
  0.166,
  0.043,
  -0.19,
  -0.18,
  0.25,
);
block(
  rubber,
  -0.098,
  -0.152,
  -0.605,
  0.066,
  0.083,
  0.132,
  0.029,
  -0.19,
  -0.18,
  0.25,
);
for (let i = 0; i < 4; i++) {
  let z = -0.573 - i * 0.032;
  link(glove, [-0.074, -0.178, z], [0.015, -0.175, z], 0.021, 0.018);
  link(glove, [0.015, -0.175, z], [0.044, -0.131, z], 0.018, 0.015);
  block(glove, -0.115, -0.154, z, 0.029, 0.054, 0.028, 0.012, -0.3);
}
link(glove, [-0.089, -0.159, -0.546], [-0.072, -0.092, -0.572], 0.027, 0.023);
link(glove, [-0.072, -0.092, -0.572], [-0.045, -0.081, -0.629], 0.026, 0.019);
block(glove, -0.072, -0.096, -0.568, 0.049, 0.048, 0.053, 0.021);
block(rubber, -0.057, -0.081, -0.605, 0.039, 0.036, 0.059, 0.016, 0.08, -0.42);
for (let i = 0; i < 4; i++)
  block(
    rubber,
    -0.079,
    -0.121 - i * 0.004,
    -0.55 + i * 0.008,
    0.038,
    0.036,
    0.005,
    0.002,
    0.2,
  );
block(glove, 0.024, -0.216, -0.249, 0.137, 0.141, 0.161, 0.046, 0.25);
link(cloth, [0.048, -0.245, -0.194], [0.182, -0.341, -0.033], 0.066, 0.084);
for (let [m, gs] of groups) hero.add(new T.Mesh(mergeGeometries(gs), m));
const shell = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.038, 9), brass);
let shells = [],
  sparks = [],
  marks = [],
  puff = new T.Mesh(
    new T.IcosahedronGeometry(0.064, 1),
    new T.MeshBasicMaterial({ color: new T.Color(16, 6, 0.45) }),
  );
hero.add(puff);
puff.position.set(0, -0.109, -1.035);
const sparkGeo = new T.IcosahedronGeometry(0.012),
  sparkMat = new T.MeshBasicMaterial({ color: new T.Color(8, 3, 0.18) });
const obstacles = boxes.map((b) => new T.Box3(new V(...b.lo), new V(...b.hi)));
let kick = 0;
export function shoot(onlyKick = false) {
  kick = 1;
  if (onlyKick) return;
  let m = shell.clone();
  m.position.set(0.11, -0.086, -0.42);
  hands.add(m);
  shells.push({ m, v: new V(1.1, 0.68, 0) });
  let ray = new T.Ray(camera.position, camera.getWorldDirection(new V())),
    v = new V(),
    dist = 100,
    point;
  for (let b of obstacles)
    if (ray.intersectBox(b, v) && v.distanceTo(ray.origin) < dist) {
      dist = v.distanceTo(ray.origin);
      point = v.clone();
    }
  if (!point) return;
  let mark = new T.Mesh(sparkGeo, new T.MeshBasicMaterial({ color: 0x100c0a }));
  mark.position.copy(point);
  mark.scale.setScalar(2.2);
  scene.add(mark);
  marks.push(mark);
  if (marks.length > 90) {
    let a = marks.shift();
    scene.remove(a);
    a.material.dispose();
  }
  for (let i = 0; i < 8; i++) {
    let b = new T.Mesh(sparkGeo, sparkMat);
    b.position.copy(point);
    scene.add(b);
    sparks.push({
      m: b,
      v: new V().randomDirection().multiplyScalar(2.6),
      life: 0.16,
    });
  }
  return point;
}
export function animate(dt, ads, bob, sway, lean, reload, inside) {
  let f = 1 - ads;
  dot.visible = ads > 0.7;
  hero.position.set(
    (0.17 + sway + Math.sin(bob) * 0.008) * f,
    -0.011 - (0.106 + Math.cos(bob * 2) * 0.006) * f,
    0.028 * f + kick * 0.042,
  );
  hero.rotation.set(
    kick * 0.062 - Math.sin(reload * Math.PI) * 0.79,
    0.154 * f,
    (-0.08 + lean * 0.13) * f + Math.sin(reload * Math.PI) * 0.62,
  );
  light.intensity = inside ? 1.57 : 5.7;
  fill.intensity = inside ? 0.92 : 1.88;
  puff.visible = kick > 0.63;
  burst.intensity = kick * 1.1;
  U.flash.value = kick;
  kick *= Math.exp(-dt * 32);
  for (let a of [shells, sparks])
    for (let i = a.length - 1; i >= 0; i--) {
      let e = a[i];
      e.v.y -= dt * 7;
      e.m.position.addScaledVector(e.v, dt);
      e.m.rotation.z += dt * 14;
      if (e.life !== undefined ? (e.life -= dt) < 0 : e.m.position.y < -0.65) {
        e.m.removeFromParent();
        a.splice(i, 1);
      }
    }
}
