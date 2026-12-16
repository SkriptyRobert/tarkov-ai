import { supply } from "./AssetManager";
import * as T from "three";
import { mats, canvas } from "../engine/ProceduralTextures";
import { scene } from "../engine/Renderer";
import { solid } from "./CollisionSystem";
const batches = new Map<string, T.Matrix4[]>(),
  dummy = new T.Object3D();
export function part(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  k: string,
  shape = "box",
  rot = 0,
  tilt = 0,
) {
  let key = k + "|" + shape;
  if (!batches.has(key)) batches.set(key, []);
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, d);
  dummy.rotation.set(tilt, rot, 0, "YXZ");
  dummy.updateMatrix();
  batches.get(key)!.push(dummy.matrix.clone());
}
export function wall(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  k = "stone",
) {
  part(x, y, z, w, h, d, k);
  return solid(x, y, z, w, h, d);
}
function grass() {
  const g = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 6; i++) {
    const x = 0.22 * Math.cos(i * 2.4),
      z = 0.22 * Math.sin(i * 2.4);
    pts.push(
      x - z * 0.23,
      0,
      z + x * 0.23,
      x + z * 0.23,
      0,
      z - x * 0.23,
      x * 2,
      1 - i * 0.085,
      z * 2,
    );
  }
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  return g;
}
export function bake() {
  for (let [key, items] of batches) {
    let [k, s] = key.split("|"),
      g =
        s === "box"
          ? new T.BoxGeometry()
          : s === "grass"
            ? grass()
            : s === "rock"
              ? new T.DodecahedronGeometry(0.5)
              : s === "tank"
                ? new T.CapsuleGeometry(0.5, 3.8, 6, 36).scale(1, 1 / 4.8, 1)
                : s === "wheel"
                  ? new T.CylinderGeometry(0.5, 0.5, 1, 24)
                  : new T.CylinderGeometry(0.5, 0.5, 1, 12);
    let m = mats[k]?.clone() || new T.MeshStandardMaterial({ color: k });
    if (s === "grass") m.side = T.DoubleSide;
    if (m.map)
      m.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vec2 tile=uv*max(vec2(.26),vec2(abs(normal.x)>.5?sz.z:sz.x,abs(normal.y)>.5?sz.z:sz.y)/${k === "road" ? "6.0" : "3.0"});
vMapUv=tile;vNormalMapUv=tile;vRoughnessMapUv=tile;
#ifdef USE_METALNESSMAP
vMetalnessMapUv=tile;
#endif
`,
        );
      };
    m.customProgramCacheKey = () =>
      k === "road" ? "wet-road" : m.map ? "tiled-prop" : "plain-prop";
    let mesh = new T.InstancedMesh(g, m, items.length);
    items.forEach((v, i) => mesh.setMatrixAt(i, v));
    mesh.userData.surface = k;
    mesh.receiveShadow = true;
    mesh.castShadow =
      k !== "glazing" && s !== "grass" && k !== "road" && k !== "ballast";
    scene.add(mesh);
  }
}
export function sign(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  t: string,
  bg = "#243336",
  fg = "#eee4c9",
  angle = 0,
) {
  let a = canvas(768, 192);
  a.fillStyle = bg;
  a.fillRect(0, 0, 768, 192);
  a.fillStyle = a.strokeStyle = fg;
  a.lineWidth = 6;
  a.strokeRect(8, 8, 752, 176);
  a.font = "900 130px Arial";
  a.textAlign = "center";
  a.fillText(t, 384, 143, 710);
  let map = new T.CanvasTexture(a.canvas);
  map.colorSpace = T.SRGBColorSpace;
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map }),
  );
  m.position.set(x, y, z);
  m.rotation.y = angle;
  scene.add(m);
  return m;
}
export function crate(x: number, y: number, z: number, loot = false) {
  const frame = "#433728",
    rim = "#c39962",
    iron = "#242a2c";
  if (loot) return supply(x, y, z);
  solid(x, y + 0.63, z, 1.72, 1.26, 1.42);
  part(x, y + 0.62, z, 1.62, 1.16, 1.31, frame);
  for (let i = 0; i < 6; i++) {
    part(x, y + 0.14 + i * 0.193, z, 1.65, 0.18, 1.35, "wood");
    part(x - 0.675 + i * 0.27, y + 1.205, z, 0.255, 0.075, 1.35, "wood");
  }
  for (let s of [-1, 1]) {
    part(x + s * 0.746, y + 0.63, z, 0.14, 1.26, 1.44, rim);
    part(x, y + 0.626 + s * 0.546, z, 1.72, 0.135, 1.45, rim);
    part(x + s * 0.53, y + 0.632, z, 0.056, 1.268, 1.46, iron);
    for (let j of [-1, 1])
      for (let t of [-1, 1])
        part(
          x + j * 0.75,
          y + 0.63 + t * 0.54,
          z + s * 0.73,
          0.04,
          0.04,
          0.024,
          iron,
        );
  }
}
