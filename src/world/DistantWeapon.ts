import * as T from "three";

// A single opaque draw for the whole carried silhouette. Keep every equipped
// part in its authored position, including replacement stocks and suppressors.
const material = new T.MeshLambertMaterial({ vertexColors: true });
const cache = new Map<string, T.BufferGeometry>();

export function clearDistantWeapons() {
  for (const geo of cache.values()) geo.dispose();
  cache.clear();
}

export function distantWeapon(weapon: T.Group, key: string) {
  let geometry = cache.get(key);
  if (!geometry) {
    const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
    let count = 0;
    weapon.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || o.material.transparent) return;
      meshes.push(o);
      count += o.geometry.attributes.position.count;
    });
    const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const normals = new T.BufferAttribute(new Int16Array(count * 3), 3, true);
    const colors = new T.BufferAttribute(new Uint8Array(count * 3), 3, true);
    const index: number[] = [];
    const v = new T.Vector3(),
      normalMatrix = new T.Matrix3();
    let offset = 0;
    for (const mesh of meshes) {
      const geo = mesh.geometry,
        p = geo.attributes.position,
        n = geo.attributes.normal;
      const tint = mesh.material.color;
      normalMatrix.getNormalMatrix(mesh.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
        pos.setXYZ(offset + i, v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyNormalMatrix(normalMatrix);
        normals.setXYZ(offset + i, v.x, v.y, v.z);
        colors.setXYZ(offset + i, tint.r * 0.48, tint.g * 0.48, tint.b * 0.48);
      }
      if (geo.index)
        for (let i = 0; i < geo.index.count; i++)
          index.push(offset + geo.index.getX(i));
      else for (let i = 0; i < p.count; i++) index.push(offset + i);
      offset += p.count;
    }
    geometry = new T.BufferGeometry();
    geometry.setAttribute("position", pos);
    geometry.setAttribute("normal", normals);
    geometry.setAttribute("color", colors);
    geometry.setIndex(index);
    cache.set(key, geometry);
  }
  return new T.Mesh(geometry, material);
}
