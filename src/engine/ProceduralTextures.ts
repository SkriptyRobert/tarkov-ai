import * as T from "three";
export function canvas(w = 256, h = w) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
const colors: Record<string, string> = {
  stone: "#999689",

  steel: "#727d80",
  brick: "#995c43",
  wood: "#96734c",
  bag: "#988969",
  soil: "#615542",
  gun: "#62676b",
};
function make(k: string) {
  const c = canvas(),
    h = canvas(),
    r = canvas(),
    m = canvas(),
    n = canvas(),
    rand = Math.random;
  function fill(a: CanvasRenderingContext2D, s: string) {
    a.fillStyle = s;
    a.fillRect(0, 0, 256, 256);
  }
  fill(c, colors[k]);
  fill(h, "#888");
  fill(r, k === "gun" ? "#777" : "#ddd");
  fill(m, k === "gun" || k === "steel" ? "#ccc" : "#000");
  for (let i = 0; i < 1300; i++) {
    let x = rand() * 256,
      y = rand() * 256,
      l = rand() * 65;
    c.fillStyle =
      k === "steel" ? "#9c401113" : rand() < 0.5 ? "#ffffff0d" : "#10090010";
    if (k === "gun" || k === "wood") c.fillRect(x, y, l, rand() * 2);
    else c.fillRect(x, y, rand() * 6, l);
  }
  if (k === "brick" || k === "stone")
    for (let a of [c, h]) {
      a.strokeStyle = "#39352f";
      a.lineWidth = k === "brick" ? 2 : 1;
      let b = k === "brick" ? 16 : 128;
      for (let y = 0; y < 256; y += b)
        for (let x = -b; x < 256; x += 2 * b)
          a.strokeRect(x + ((y / b) % 2) * b, y, 2 * b, b);
    }
  const data = [c, h, n].map((a) => a.getImageData(0, 0, 256, 256)),
    [C, H, N] = data.map((i) => i.data);
  for (let i = 0; i < 65536; i++) {
    let x = i % 256,
      y = i >> 8,
      v = (rand() - 0.5) * (k === "gun" ? 16 : 45);
    for (let j = 0; j < 3; j++) C[i * 4 + j] += v;
    H[i * 4] +=
      v * 0.37 +
      (k === "steel"
        ? 55 * Math.sin((x * Math.PI) / 8)
        : k === "bag"
          ? 20 * ((x % 2) + (y % 2))
          : 0);
  }
  for (let i = 0; i < 65536; i++) {
    let f = (x: number, y: number) =>
      H[(((i + x) & 255) + ((((i >> 8) + y) & 255) << 8)) * 4];
    for (let j of [0, 1]) {
      let s = 0;
      for (let t of [-1, 0, 1])
        s += (2 - Math.abs(t)) * (j ? f(t, -1) - f(t, 1) : f(-1, t) - f(1, t));
      N[i * 4 + j] = 128 + s * 0.43;
    }
    N[i * 4 + 2] = 240;
    N[i * 4 + 3] = 255;
  }
  c.putImageData(data[0], 0, 0);
  n.putImageData(data[2], 0, 0);
  let [map, normalMap, roughnessMap, metalnessMap] = [c, n, r, m].map((a) => {
    let t = new T.CanvasTexture(a.canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    metalnessMap,
    metalness: 1,
  });
}
export const mats = Object.fromEntries(
  Object.keys(colors).map((k) => [k, make(k)]),
);

const loader = new T.TextureLoader();
for (const name of ["road", "earth", "ballast", "oxide"]) {
  const [map, normalMap, roughnessMap] = [0, 1, 2].map((i) => {
    const t = loader.load("./assets/surfaces/" + name + i + ".webp");
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  });
  map.colorSpace = T.SRGBColorSpace;
  mats[name] = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    metalness: name === "oxide" ? 0.38 : 0,
  });
}
for (const [key, color] of Object.entries({
  freight: "#bb5030",
  tank: "#cee0d5",
  frame: "#393537",
  marine: "#32747b",
  rust: "#80452c",
  tie: "#534131",
})) {
  mats[key] = mats.oxide.clone();
  mats[key].color.set(color);
}
mats.tie.metalness = 0;

mats.glazing = new T.MeshStandardMaterial({
  color: 0x668d99,
  transparent: true,
  opacity: 0.32,
  roughness: 0.19,
  depthWrite: false,
});
mats.smoke = new T.MeshStandardMaterial({
  color: 0x263e50,
  metalness: 0.48,
  roughness: 0.21,
  envMapIntensity: 1.5,
});

function makeCamo(
  palette: [string, string, string, string],
  seedBase: number,
  plaid = false,
) {
  const c = canvas(256, 256);
  let s = seedBase | 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
  c.fillStyle = palette[0];
  c.fillRect(0, 0, 256, 256);
  if (plaid) {
    c.globalAlpha = 0.42;
    for (let k = 0; k < 256; k += 32) {
      c.fillStyle = palette[1];
      c.fillRect(k, 0, 14, 256);
      c.fillRect(0, k, 256, 14);
      c.fillStyle = palette[2];
      c.fillRect(k + 20, 0, 4, 256);
      c.fillRect(0, k + 20, 256, 4);
    }
    c.globalAlpha = 0.25;
    for (let k = 0; k < 256; k += 32) {
      c.fillStyle = palette[3];
      c.fillRect(k + 6, 0, 2, 256);
      c.fillRect(0, k + 6, 256, 2);
    }
    c.globalAlpha = 1;
  } else {
    for (let layer = 1; layer < 4; layer++) {
      c.fillStyle = palette[layer];
      const count = layer === 1 ? 52 : layer === 2 ? 42 : 34;
      for (let i = 0; i < count; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        const rx = 10 + rnd() * (layer === 1 ? 28 : 18);
        const ry = 8 + rnd() * (layer === 1 ? 22 : 14);
        const rot = rnd() * Math.PI;
        for (const ox of [-256, 0, 256]) {
          for (const oy of [-256, 0, 256]) {
            c.save();
            c.translate(x + ox, y + oy);
            c.rotate(rot);
            c.beginPath();
            c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
        }
      }
    }
  }
  // Subtle fabric weave
  c.fillStyle = "#00000014";
  for (let i = 0; i < 600; i++) {
    c.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  const tex = new T.CanvasTexture(c.canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export const camos = {
  woodland: makeCamo(["#4d5939", "#374229", "#69553b", "#22261e"], 107),
  urban: makeCamo(["#525860", "#3a4047", "#747b85", "#24282e"], 219),
  desert: makeCamo(["#9c8d6e", "#7c6d4f", "#baab89", "#4f4433"], 331),
  flannel: makeCamo(["#28464e", "#1b3038", "#3d6b73", "#151f24"], 443, true),
};
