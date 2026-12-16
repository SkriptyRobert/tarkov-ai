import * as T from "three";
import { scene } from "../engine/Renderer";
import { sites } from "./Sites";
import { powered } from "../gameplay/Contracts";

// A single dynamic mesh for the entire flock. Local triangles span body, elbows and wing tips.
const birds = 18;
const positions = new T.BufferAttribute(
  new Float32Array(birds * 7 * 3),
  3,
).setUsage(T.DynamicDrawUsage);
const geometry = new T.BufferGeometry();
geometry.setAttribute("position", positions);
geometry.setIndex(
  Array.from({ length: birds }, (_, i) =>
    [0, 1, 2, 1, 2, 3, 2, 3, 4, 0, 1, 5, 0, 5, 6].map((k) => k + i * 7),
  ).flat(),
);
const flock = new T.Mesh(
  geometry,
  new T.MeshBasicMaterial({ color: 0x1c2328, side: T.DoubleSide }),
);
flock.frustumCulled = false;
scene.add(flock);
function circle(t: number) {
  const a = t * 0.093;
  flock.position.set(
    44 * Math.sin(a),
    20 + 2 * Math.cos(a * 2),
    38 * Math.cos(a) - 15,
  );
  flock.rotation.y = a;
  for (let i = 0; i < birds; i++) {
    const j = 7 * i,
      x = 7 * Math.cos(i * 13.8 + t * 0.18) + i * 0.44,
      y = Math.sin(i * 4.3 + t * 0.68) * 1.6,
      z = 10 * Math.sin(i * 5.7 + t * 0.15);
    const beat = Math.sin(t * (5.8 + (i % 4)) + i) * 0.32;
    positions.setXYZ(j, x + 0.23, y, z);
    positions.setXYZ(j + 1, x - 0.24, y, z);
    positions.setXYZ(j + 2, x + 0.1, y, z - 0.11);
    for (let side of [-1, 1]) {
      const k = j + (side === 1 ? 5 : 3);
      positions.setXYZ(k, x - 0.12, y + 0.065 + beat * 0.4, z + 0.29 * side);
      positions.setXYZ(k + 1, x - 0.23, y + beat, z + 0.58 * side);
    }
  }
  positions.needsUpdate = true;
}
// Steam from roof exhausts, one camera-facing particle batch.
const outlets = sites
  .slice(0, 2)
  .flatMap((s, i) =>
    [-8, 8].map((dx) => [s.x + dx, (i ? 7.3 : 5.7) + 3.3, s.z - 3]),
  );
const clouds = new T.BufferGeometry();
const vents = new T.BufferAttribute(
  new Float32Array(outlets.length * 16 * 3),
  3,
).setUsage(T.DynamicDrawUsage);
clouds.setAttribute("position", vents);
const steam = new T.Points(
  clouds,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying float alpha;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(1240./max(1.,-v.z),1.,96.);
 alpha=smoothstep(0.,3.,-v.z)*.13;
 }`,
    fragmentShader: `varying float alpha;
 void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(.76,.79,.8,alpha*a*a);}`,
  }),
);
steam.frustumCulled = false;
scene.add(steam);
export function animateAir(time: number) {
  circle(time);
  outlets.forEach(([x, y, z], i) => {
    for (let j = 0; j < 16; j++) {
      const t = (time * (powered.has(i >> 1) ? 0.35 : 0.17) + j / 16) % 1;
      vents.setXYZ(
        i * 16 + j,
        x + t * t * 8 + t * Math.sin(13 * j + time),
        y + t * 4 + t * Math.cos(j + time),
        z + t * Math.sin(41 * j + time * 0.72) * 1.7,
      );
    }
  });
  vents.needsUpdate = true;
}
export function machineLevel(pos: T.Vector3) {
  let strength = 0;
  for (const i of powered) {
    const s = sites[i];
    strength = Math.max(
      strength,
      1 - Math.hypot(s.x - 4.5 - pos.x, s.z + 1 - pos.z, pos.y) / 16,
    );
  }
  return strength;
}
