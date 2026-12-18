import * as T from "three";

// Baked gun UVs include collapsed islands and the arm meshes have only vertex
// colour. Project per triangle once on import to keep texel density in metres.
export function projectSurface(mesh: T.Mesh, repeat: number) {
  const geo = mesh.geometry.index
    ? mesh.geometry.toNonIndexed()
    : mesh.geometry;
  const pos = geo.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1).sub(a);
    c.fromBufferAttribute(pos, i + 2).sub(a);
    b.cross(c);
    const x = Math.abs(b.x),
      y = Math.abs(b.y),
      z = Math.abs(b.z);
    const axis = x > y && x > z ? 0 : y > z ? 1 : 2;
    for (let k = i; k < i + 3; k++)
      uv.setXY(
        k,
        pos.getComponent(k, (axis + 1) % 3) * repeat,
        pos.getComponent(k, (axis + 2) % 3) * repeat,
      );
  }
  geo.setAttribute("uv", uv);
  mesh.geometry = geo;
}

export async function surfaceMaps() {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    [
      "weapons/phosphate",
      "gear/ripstop",
      "gear/field_camo",
      "gear/shell_grain",
    ].map((path) => loader.loadAsync("./assets/models/" + path + ".png")),
  );
  for (const tex of maps) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.colorSpace = T.SRGBColorSpace;
  }
  const [finish, ripstop, camo, grain] = maps;
  return { finish, ripstop, camo, grain };
}

const eyepieces: Record<string, [number, number, number, number]> = {
  optic_2x_prism: [-0.062, 0.016, 0.055, 0.018],
  optic_4x_acog: [-0.081, 0.017, 0.073, 0.021],
  optic_6x_lpvo: [-0.121, 0.019, 0.12, 0.019],
};
let glass: T.MeshStandardMaterial | undefined;
const disc = new T.CircleGeometry(1, 32);
export function addEyepiece(root: T.Group, name: string) {
  const fit = eyepieces[name];
  if (!fit) return;
  if (!glass) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const tint = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of [
      [0, "#102433"],
      [0.58, "#1d3a43"],
      [0.8, "#49868b"],
      [0.88, "#0f1b1e"],
      [0.94, "#516364"],
      [1, "#121516"],
    ] as const)
      tint.addColorStop(at, color);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#abcfcf88";
    ctx.beginPath();
    ctx.ellipse(49, 31, 25, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    glass = new T.MeshStandardMaterial({
      map,
      roughness: 0.19,
      metalness: 0.18,
      emissiveMap: map,
      emissive: 0x505050,
    });
  }
  const lens = new T.Mesh(disc, glass);
  lens.rotation.y = -Math.PI / 2;
  lens.scale.setScalar(fit[1]);
  lens.position.set(fit[0] - 0.0006, 0.042, 0);
  const front = new T.Mesh(disc, glass);
  front.rotation.y = Math.PI / 2;
  front.scale.setScalar(fit[3]);
  front.position.set(fit[2] + 0.0005, 0.042, 0);
  root.add(lens, front);
}

// Artwork placement in each asset's local millimetres. Projecting onto the
// existing surface keeps markings flush on curved slides and scope housings.
const markings: Record<string, [string, number, number, number]> = {
  pm_makarov: ["PM · S17", 37, 107, 55],
  ak74m: ["AK-74M", -82, 151, 80],
  akm: ["AKM", -77, 181, 74],
  mp5: ["MP5", -79, 324, 74],
  m4a1: ["M4A1", -62, 111, 75],
  m870: ["M870", -78, 121, 73],
  night: ["VSS", -79, 119, 69],
  long: ["SVD", -87, 124, 80],
  rys: ["RYS", -69, 124, 58],
  struna: ["STRUNA", -103, 160, 79],
  vulkan: ["VULKÁN", -91, 168, 80],
  rds_open_reflex: ["S17 · R1", -3, 6, 27],
  rds_holo: ["EXPS", -3, 6, 29],
  rds_tube: ["T2 · 1×", -1, 5, 31],
  optic_2x_prism: ["P2 · 2×", 0, 42, 45],
  optic_4x_acog: ["A4 · 4×", 0, 42, 56],
  optic_6x_lpvo: ["LP · 1–6×", 1, 42, 65],
  att_suppressor: ["S17 · QD", 97, 0, 66],
};
const inks = new Map<string, T.CanvasTexture>();
function stamp(name: string, label: string) {
  const cached = inks.get(name);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#cecbba";
  ctx.font = "bold 65px monospace";
  ctx.fillText(label, 78, 63, 420);
  ctx.font = "bold 30px monospace";
  ctx.fillText(
    "SEVER   /   017–" + (Object.keys(markings).indexOf(name) + 10),
    80,
    108,
  );
  ctx.fillStyle = "#d29450";
  for (let i = 0; i < 3; i++) ctx.fillRect(10 + i * 18, 16, 11, 45);
  ctx.fillStyle = "#b6b09e";
  for (let i = 0; i < 16; i++)
    ctx.fillRect(348 + i * 9, 85, 4, i % 4 ? 12 : 23);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  inks.set(name, texture);
  return texture;
}

export function printMark(
  mesh: T.Mesh,
  mat: T.MeshStandardMaterial,
  name: string,
) {
  const item = markings[name];
  if (!item || /lens|glass|fiber|rail/i.test(mat.name)) return;
  const [label, x, y, width] = item;
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const box = geo.boundingBox!;
  if (
    box.min.x * 1000 > x + width / 2 ||
    box.max.x * 1000 < x - width / 2 ||
    box.min.y * 1000 > y + width / 8 ||
    box.max.y * 1000 < y - width / 8
  )
    return;
  const ink = stamp(name, label);
  const frame = new T.Vector3(x, y, width);
  mat.customProgramCacheKey = () => "s17-surface-print";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.s17Ink = { value: ink };
    shader.uniforms.s17Frame = { value: frame };
    shader.vertexShader =
      "varying vec3 s17Surface;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n s17Surface=vec3(position.xy*1000.,normal.z);",
      );
    shader.fragmentShader =
      `varying vec3 s17Surface;
      uniform sampler2D s17Ink;
      uniform vec3 s17Frame;
    ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 s17uv=(s17Surface.xy-s17Frame.xy)*vec2(sign(s17Surface.z),4.)/s17Frame.z+.5;
      vec4 s17Mark=texture2D(s17Ink,s17uv);
      s17Mark.a *= step(max(abs(s17uv.x-.5),abs(s17uv.y-.5)),.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,s17Mark.rgb,s17Mark.a*.78*smoothstep(.52,.92,abs(s17Surface.z)));
    `,
      );
  };
}
