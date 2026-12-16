import * as T from "three";
import { scene } from "../engine/Renderer";
import { mats } from "../engine/ProceduralTextures";
import { solid } from "./CollisionSystem";
import { part as p } from "./PropsFactory";
import { forest, heights, elevation, clearGround, random } from "./Land";

export function landscape(foundry: boolean) {
  const g = new T.PlaneGeometry(200, 200, 200, 200).rotateX(-Math.PI / 2);
  const pos = g.attributes.position,
    uv = g.attributes.uv,
    idx = [],
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = (i % 201) - 100,
      z = Math.floor(i / 201) - 100,
      y = heights[i];
    pos.setY(i, y - 0.01);
    uv.setXY(i, x / 5, -z / 5);
    const v =
      0.93 +
      0.14 * Math.sin(0.31 * x + 0.17 * z) +
      0.09 * Math.cos(0.58 * z - 0.45 * x);
    colors.push(v, v + 0.05 * y, v * 0.86);
    if (
      x === 100 ||
      z === 100 ||
      (x >= 32 && x < 40 && z >= 16 && z < 32) ||
      (foundry && x >= -12 && x < 12 && z >= -36 && z < 34)
    )
      continue;
    idx.push(i, i + 201, i + 1, i + 1, i + 201, i + 202);
  }
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const earth = mats.earth.clone();
  earth.vertexColors = true;
  const mesh = new T.Mesh(g, earth);
  mesh.receiveShadow = true;
  scene.add(mesh);
  const rng = random(827);
  const fir = branches(),
    trees = forest();
  const crowns = new T.InstancedMesh(
    fir,
    new T.MeshStandardMaterial({
      map: sprig(),
      alphaTest: 0.32,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 1,
    }),
    trees.length,
  );
  const tmp = new T.Object3D();
  trees.forEach(([x, z, h], i) => {
    const y = elevation(x, z);
    p(x, y + h * 0.38 - 0.2, z, 0.36, h * 0.76 + 0.4, 0.36, "tie", "round");
    solid(x, y + 2, z, 0.38, 4, 0.38);
    tmp.position.set(x, y, z);
    tmp.rotation.y = rng() * 6;
    const width = h * (0.77 + rng() * 0.33);
    tmp.scale.set(width, h, width);
    tmp.updateMatrix();
    crowns.setMatrixAt(i, tmp.matrix);
    crowns.setColorAt(
      i,
      new T.Color().setHSL(
        0.21 + rng() * 0.1,
        0.17 + rng() * 0.25,
        0.19 + rng() * 0.13,
      ),
    );
  });
  crowns.castShadow = crowns.receiveShadow = true;
  scene.add(crowns);
  for (let i = 0; i < 5200; i++) {
    const x = rng() * 190 - 95,
      z = rng() * 190 - 95;
    if (
      Math.abs(x) < 19 ||
      !clearGround(x, z, 0.65) ||
      (x > 31 && x < 41 && z > 15 && z < 33)
    )
      continue;
    const y = elevation(x, z);
    if (y > 0.16 && rng() < 0.1) {
      const s = 0.26 + rng() * 1.14;
      p(
        x,
        y - 0.08,
        z,
        s,
        s * 0.66,
        s * 0.83,
        "#625e51",
        "rock",
        rng() * 6,
        rng(),
      );
      continue;
    }
    const h = 0.12 + rng() * 0.38;
    p(
      x,
      y - 0.05,
      z,
      h,
      h,
      h,
      i % 2 ? "#80723d" : "#565b33",
      "grass",
      rng() * 6,
    );
  }
}
// Layered, drooping sprays with broken silhouettes and darker undersides.
function branches() {
  const pos: number[] = [],
    col: number[] = [],
    uv: number[] = [],
    rng = random(63);
  for (let j = 0; j < 81; j++) {
    const t = j / 81,
      a = j * 2.4,
      y = 0.28 + t * 0.72,
      r = (0.146 * (1 - t) + 0.009) * (0.68 + 0.42 * rng());
    function pt(l: number, w: number, h: number, b: number) {
      pos.push(
        r * (l * Math.cos(a) - w * Math.sin(a)),
        y + h * r,
        r * (l * Math.sin(a) + w * Math.cos(a)),
      );
      col.push(b, b, b);
    }
    const shade = 0.55 + 0.65 * rng();
    for (const s of [-1, 1]) {
      const root = () => pt(0, 0, 0.24, 0.35),
        tip = () => pt(1, 0, -0.31, shade);
      const inner = () => pt(0, 0.49 * s, -0.2, 0.36),
        outer = () => pt(1, 0.49 * s, -0.82, shade);
      root();
      inner();
      tip();
      inner();
      outer();
      tip();
      uv.push(0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function sprig() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!,
    rng = random(78);
  function line(
    x: number,
    y: number,
    a: number,
    b: number,
    w: number,
    v: number,
  ) {
    ctx.strokeStyle = "rgb(" + v + "," + v + "," + v + ")";
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, 256 - y);
    ctx.lineTo(a, 256 - b);
    ctx.stroke();
  }
  line(0, 1, 512, 1, 14, 113);
  for (let i = 0; i < 34; i++) {
    const x = i * 14,
      l = (0.64 + 0.34 * rng()) * (1 - x / 510) ** 0.57,
      v = 156 + 85 * rng();
    line(x, 0, x + 143 * l, 229 * l, 6, v);
    for (let k = 0; k < 52; k++) {
      const t = rng(),
        a = x + t * 143 * l,
        b = t * 229 * l;
      line(
        a,
        b,
        a + (rng() - 0.29) * 76 * l,
        b + 44 * l,
        3 + rng() * 6,
        v + rng() * 24,
      );
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
