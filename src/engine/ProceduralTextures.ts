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
