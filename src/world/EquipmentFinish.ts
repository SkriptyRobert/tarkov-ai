import * as T from "three";

// Baked gun UVs include collapsed islands and the arm meshes have only vertex
// colour. Project per triangle once on import to keep texel density in metres.
export function projectSurface(mesh: T.Mesh, repeat: number) {
  const source = mesh.geometry;
  if (!source.attributes.normal) source.computeVertexNormals();
  const dye = source.attributes.color,
    rgb: number[] = [];
  const p = source.attributes.position;
  const n = source.attributes.normal;
  const indices = source.index;
  // Split only at projection seams, keeping vertices shared on flat faces.
  const table = new Int32Array(p.count * 3).fill(-1);
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    order: number[] = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const count = indices?.count ?? p.count;
  for (let i = 0; i < count; i += 3) {
    a.fromBufferAttribute(p, indices?.getX(i) ?? i);
    b.fromBufferAttribute(p, indices?.getX(i + 1) ?? i + 1).sub(a);
    c.fromBufferAttribute(p, indices?.getX(i + 2) ?? i + 2).sub(a);
    b.cross(c);
    const x = Math.abs(b.x),
      y = Math.abs(b.y),
      z = Math.abs(b.z);
    const axis = x > y && x > z ? 0 : y > z ? 1 : 2;
    for (let k = i; k < i + 3; k++) {
      const v = indices?.getX(k) ?? k;
      const slot = v * 3 + axis;
      if (table[slot] < 0) {
        table[slot] = position.length / 3;
        position.push(p.getX(v), p.getY(v), p.getZ(v));
        if (dye) rgb.push(dye.getX(v), dye.getY(v), dye.getZ(v));
        normal.push(n.getX(v), n.getY(v), n.getZ(v));
        uv.push(
          p.getComponent(v, axis === 0 ? 2 : 0) * repeat,
          p.getComponent(v, axis === 1 ? 2 : 1) * repeat,
        );
      }
      order.push(table[slot]);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(order);
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (dye) geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  mesh.geometry = geo;
}

export async function surfaceMaps() {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    [
      "weapons/blued",
      "gear/ripstop",
      "gear/field_camo",
      "gear/shell_grain",
      "weapons/walnut",
      "weapons/moulded",
      "weapons/satin",
    ].map((path) => loader.loadAsync("./assets/models/" + path + ".png")),
  );
  for (const tex of maps) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.colorSpace = T.SRGBColorSpace;
  }
  const [finish, ripstop, camo, grain, walnut, moulded, satin] = maps;
  satin.colorSpace = T.NoColorSpace;
  return { finish, ripstop, camo, grain, walnut, moulded, satin };
}

// Artwork placement in each asset's local millimetres. Projecting onto the
// existing surface keeps markings flush on curved slides and scope housings.
const markings: Record<string, [string, number, number, number]> = {
  pm_makarov: ["PM · S17", 37, 107, 55],
  ak74m: ["AK-74M", -82, 151, 80],
  akm: ["AKM", -77, 181, 74],
  mp5: ["MP5", -77, 132, 51],
  m4a1: ["M4A1", -64, 127, 42],
  m870: ["M870", -78, 121, 73],
  night: ["VSS", -79, 119, 69],
  long: ["SVD", -87, 124, 80],
  rys: ["RYS", -69, 124, 58],
  struna: ["STRUNA", -103, 161, 67],
  vulkan: ["VULKÁN", -63, 168, 69],
  rds_open_reflex: ["S17 · R1", -3, 6, 27],
  rds_holo: ["EXPS", -3, 6, 29],
  rds_tube: ["T2 · 1×", -1, 5, 31],
  optic_2x_prism: ["P2 · 2×", 0, 42, 34],
  optic_4x_acog: ["A4 · 4×", 0, 42, 34],
  optic_6x_lpvo: ["LP · 1–6×", 0, 42, 34],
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
      diffuseColor.rgb=mix(diffuseColor.rgb,s17Mark.rgb,s17Mark.a*.83*smoothstep(.72,.96,abs(s17Surface.z)));
    `,
      );
  };
}
