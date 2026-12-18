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

const eyepieces: Record<string, [number, number]> = {
  optic_2x_prism: [-0.062, 0.016],
  optic_4x_acog: [-0.081, 0.017],
  optic_6x_lpvo: [-0.121, 0.019],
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
  root.add(lens);
}
