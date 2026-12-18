import { printMark, projectSurface, surfaceMaps } from "./EquipmentFinish";
import { gunModels } from "../gameplay/Arsenal";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { scene, renderer } from "../engine/Renderer";
import { solid } from "./CollisionSystem";
import { add, targets } from "./Interactables";
// Longest dimension in metres, including the opened panels of wrecks.
const manifest = {
  vehicles: { soviet_sedan_wreck: 4.32, cargo_truck_wreck: 7.45 },
  characters: {
    tactical_soldier: 0,
    field_glove: 0,
    field_support: 0,
    field_upper: 0,
    field_sleeve: 0,
  },
  gear: {
    helmet_beanie: 0,
    helmet_fast: 0,
    helmet_altyn: 0,
    vest_light: 0,
    vest_plate: 0,
    vest_heavy: 0,
    pack_sling: 0,
    pack_assault: 0,
    pack_raid: 0,
  },
  attachments: {
    rds_open_reflex: 0,
    rds_holo: 0,
    rds_tube: 0,
    optic_2x_prism: 0,
    optic_4x_acog: 0,
    optic_6x_lpvo: 0,
    grip_vertical: 0,
    grip_angled: 0,
    grip_stubby: 0,
    stock_folding: 0,
    stock_tactical: 0,
    stock_heavy: 0,
    att_suppressor: 0,
  },
  weapons: Object.fromEntries(Object.keys(gunModels).map((k) => [k, 0])),
  haven: {
    portable_generator: 0.86,
    industrial_storage_cart: 1.75,
    utility_box_02: 1.35,
    exterior_aircon_unit: 1.25,
    metal_tool_chest: 1.15,
    flood_lights: 2.4,
    drill_press_01: 1.84,
    old_military_compressor: 2.45,
    fire_hydrant: 0.91,
    propane_tank: 0.56,
    metal_jerrycan_green: 0.5,
  },
  props: {
    sandbag_wall: 3.58,
    military_crate: 1.48,
    duffel_bag: 0.82,
    red_toolbox: 0.57,
    med_case: 0.52,
    oil_barrel: 0.91,
    wooden_pallet: 1.22,
    concrete_barrier: 2.44,
    electrical_cabinet: 1.58,
    industrial_pipes: 5,
    office_desk: 1.9,
    military_safe: 1.45,
    fuel_pump: 1.82,
  },
  loot: {
    analgin: 0.11,
    coin: 0.085,
    plug: 0.092,
    bolts: 0.1,
    flash_drive: 0.096,
    goggles: 0.19,
    ledx: 0.12,
    vest1: 0.55,
    vest2: 0.55,
    vest3: 0.55,
    sealed_case: 0.42,
    ammo_box: 0.23,
    cash_bundle: 0.16,
    ifak_medkit: 0.21,
    tourniquet: 0.18,
    gpu_card: 0.31,
    gold_watch: 0.2,
    tushonka_can: 0.14,
    fuel_can: 0.48,
    frag_grenade: 0.14,
    key_ring: 0.125,
  },
};
const library = new Map<string, T.Group>(),
  batches = new Map<string, T.Matrix4[]>();
export async function loadAssets() {
  const loader = new GLTFLoader();
  const { finish, ripstop, camo, grain, walnut, moulded, satin } =
    await surfaceMaps();
  await Promise.all(
    Object.entries(manifest).flatMap(([folder, entries]) =>
      Object.entries(entries).map(async ([name, length]) => {
        const path = "./assets/models/" + folder + "/" + name + ".glb";
        let root: T.Group;
        try {
          root = (await loader.loadAsync(path)).scene;
        } catch (err) {
          console.error("Failed to load GLB asset:", path, err);
          throw err;
        }
        if (length > 0) {
          const bounds = new T.Box3().setFromObject(root),
            size = bounds.getSize(new T.Vector3()),
            center = bounds.getCenter(new T.Vector3());
          const scale = length / Math.max(size.x, size.y, size.z);
          if (!Number.isFinite(scale)) throw Error("Prázdný model " + path);
          root.scale.setScalar(scale);
          root.position
            .set(-center.x, -bounds.min.y, -center.z)
            .multiplyScalar(scale);
        } else {
          // Exact Blender-baked real-world metres and socket/rail origins preserved
          root.position.set(0, 0, 0);
          root.scale.setScalar(1);
        }
        root.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.castShadow = o.receiveShadow = true;
            // The same glTF material may be shared across stock and receiver.
            if (folder === "weapons" || folder === "attachments")
              o.material = o.material.clone();
            const mat = o.material as T.MeshStandardMaterial;
            if (name.startsWith("field_")) {
              const glove = name === "field_glove" || name === "field_support";
              projectSurface(o, glove ? 9 : 4);
              // GLB only supplies vertex dye. Keep shading independent from
              // the glTF default material used by other unpainted meshes.
              const cloth = mat.clone();
              cloth.map = glove ? ripstop : camo;
              cloth.color.setScalar(glove ? 3.5 : 2.45);
              cloth.metalness = 0;
              cloth.roughness = glove ? 0.69 : 0.91;
              cloth.vertexColors = true;
              o.material = cloth;
            }
            if (
              folder === "gear" &&
              (name.startsWith("pack_") ||
                name.startsWith("vest_") ||
                (name.startsWith("helmet_") && name !== "helmet_fast"))
            ) {
              mat.map = name.startsWith("helmet_") ? grain : ripstop;
            }
            if (
              (folder === "weapons" || folder === "attachments") &&
              !mat.map &&
              !/glass|lens|reticle|fiber|baffle/i.test(mat.name)
            ) {
              const stock =
                o.parent?.name === "default_stock" ||
                o.name === "default_stock";
              const wood =
                /wood|walnut/i.test(mat.name) ||
                (name === "akm" && mat.name === "Material.028") ||
                (name === "night" &&
                  stock &&
                  mat.name.startsWith("material_2")) ||
                (name === "long" && /material_[45]/.test(mat.name));
              const polymer =
                !wood &&
                (/polymer|rubber|field_green/i.test(mat.name) ||
                  (stock && !/steel|gunmetal/.test(mat.name)) ||
                  (name === "struna" && mat.name.startsWith("material_4")));
              const steel = /steel|rail|h-190/.test(mat.name);
              const tint = wood
                ? 0x644331
                : polymer
                  ? name === "vulkan"
                    ? 0x393a32
                    : 0x30302d
                  : mat.name === "oxide"
                    ? 0x414341
                    : steel
                      ? 0x626361
                      : /material_4|gunmetal/.test(mat.name)
                        ? 0x414343
                        : 0x464745;
              mat.color.setHex(
                mat.name === "field_green"
                  ? 0x50503b
                  : mat.name === "rubber"
                    ? 0x21211e
                    : tint,
              );
              mat.roughness = wood
                ? 0.75
                : polymer
                  ? 0.81
                  : steel
                    ? 0.54
                    : 0.68;
              mat.metalness = wood || polymer ? 0.025 : steel ? 0.58 : 0.42;
              projectSurface(o, wood ? 3.5 : polymer ? 9 : 4.5);
              mat.map = wood ? walnut : polymer ? moulded : finish;
              if (!wood && !polymer) mat.roughnessMap = satin;
              mat.envMapIntensity = wood || polymer ? 0.25 : 0.54;
              const printFace = "receiver";
              if (
                folder === "attachments" ||
                o.parent?.name === printFace ||
                o.name === printFace
              )
                printMark(o, mat, name);
            }
            if (
              folder === "attachments" &&
              /lens|glass/i.test(o.material?.name || "")
            ) {
              o.material.transparent = true;
              o.material.color.setHex(0x326874);
              o.material.metalness = 0.05;
              o.material.envMapIntensity = 0.08;
              o.material.opacity = 0.032;
              o.material.side = T.FrontSide;
              o.material.forceSinglePass = true;
              o.material.depthWrite = false;
              o.material.roughness = 0.14;
              o.castShadow = false;
            }
            if (
              folder === "attachments" &&
              /baffle/i.test(o.material?.name || "")
            ) {
              o.material.color.setHex(0x08090b);
              o.material.metalness = 0;
              o.material.roughness = 0.98;
              o.material.envMapIntensity = 0.02;
            }
            for (const tex of [o.material.map, o.material.normalMap])
              if (tex)
                tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          }
        });

        const model = new T.Group();
        model.name = name;
        model.add(root);
        model.updateMatrixWorld(true);
        library.set(name, model);
      }),
    ),
  );
}
export function model(name: string) {
  const src = library.get(name);
  if (!src) throw Error("Chybí model " + name);
  return src.clone();
}
export function place(
  name: string,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  cover = true,
) {
  const o = model(name);
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  const bounds = new T.Box3().setFromObject(o),
    s = bounds.getSize(new T.Vector3()),
    p = bounds.getCenter(new T.Vector3());
  if (cover) solid(p.x, p.y, p.z, s.x, s.y, s.z);
  const tile =
    name + ":" + Math.floor((x + 22) / 44) + ":" + Math.floor((z + 22) / 44);
  if (!batches.has(tile)) batches.set(tile, []);
  batches.get(tile)!.push(o.matrixWorld.clone());
  return bounds.max.y;
}
export function wreck(x: number, z: number, car = false, yaw = 0) {
  place(car ? "soviet_sedan_wreck" : "cargo_truck_wreck", x, 0, z, yaw);
  for (const side of [-1, 1]) {
    const r = side * (car ? 1.95 : 3.42);
    add(
      side > 0 ? "Motorový prostor" : "Zavazadlový prostor",
      x + Math.sin(yaw) * r,
      0.95,
      z + Math.cos(yaw) * r,
      ...(side > 0 ? ["Svíčka", "Šrouby"] : ["Roubly", "9×18 PM", "IFAK"]),
    );
  }
}
export function supply(x: number, y: number, z: number) {
  place("military_crate", x, y, z);
}
function graffiti() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#302921";
  ctx.font = "900 137px Arial";
  ctx.fillText("СЕКТОР 04", 28, 178);
  ctx.fillStyle = "#983916";
  ctx.fillRect(32, 211, 846, 17);
  ctx.font = "bold 66px monospace";
  ctx.fillText("←  ПОГРУЗКА", 40, 317);
  for (let i = 0; i < 19000; i++)
    ctx.clearRect(
      Math.random() * 1024,
      Math.random() * 384,
      Math.random() * 6,
      Math.random() * 5,
    );
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const decal = new T.Mesh(
    new T.PlaneGeometry(5.5, 2.06),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
  );
  decal.position.set(7.84, 2.12, 18.212);
  scene.add(decal);
  const other = decal.clone();
  other.rotation.y = -Math.PI / 2;
  other.position.set(11.77, 3.54, 22);
  scene.add(other);
}
export function dress() {
  graffiti();
  for (const [x, z] of [
    [2.6, 6],
    [-3, -7],
    [2.26, 26],
    [-8, 23],
    [10.4, 59],
    [13.93, 59],
  ])
    place("sandbag_wall", x, 0, z);
  wreck(6.88, 23.27, true, -0.94);
  wreck(-7.83, 26.54, false, 1.55);
  place("industrial_pipes", 8.7, 0, 18.58);
  place("industrial_pipes", 11.48, 0.24, 21, -Math.PI / 2);
  place("industrial_pipes", 11.48, 0.24, 26, -Math.PI / 2);
  place("electrical_cabinet", 10.57, 0, 26.83, -Math.PI / 2);
  place("electrical_cabinet", 10.57, 0, 27.87, -Math.PI / 2);
  for (let i = 0; i < 6; i++)
    place("wooden_pallet", 9.78, 0.154 * i, 24.88, 1.54 + i * 0.034);
  place("oil_barrel", 9, 0, 25.9);
  place("electrical_cabinet", 4.92, 0, 18.63, -0.13);
  for (let i = 0; i < 4; i++)
    place("wooden_pallet", 9.88, 0.153 * i, 21.8, i * 0.045);
  for (const [x, z] of [
    [9, 20],
    [9.56, 20.45],
    [8.65, 20.62],
    [-5, 21],
    [-5.66, 21],
    [4.3, 28.6],
    [7, -6],
    [5, -33],
    [-1, -28],
  ])
    place("oil_barrel", x, 0, z);
  for (const [x, z] of [
    [3.12, 21.5],
    [-5.3, 30],
    [3, 37],
    [-4.7, 39],
    [3.3, 65],
    [-7, 65],
  ])
    place("concrete_barrier", x, 0, z, 0.1);

  for (const x of [-21, -9])
    for (const z of [44, 54])
      place("fuel_pump", x + 1.05, 0.16, z, x < -15 ? Math.PI : 0);
  for (const [px, pz, yaw] of [
    [-23.2, 46.1, 0.3],
    [-23.7, 46.1, -0.4],
    [-23.45, 46.55, 1.1],
  ])
    place("propane_tank", px, 0, pz, yaw);
  for (const [jx, jy, jz, yaw] of [
    [-20.6, 0, 50.6, 0.45],
    [-11.1, 0.16, 44.05, -0.25],
    [8.1, 0, 21.4, 0.7],
  ])
    place("metal_jerrycan_green", jx, jy, jz, yaw, false);
  place("exterior_aircon_unit", -25.1, 1.65, 49, -Math.PI / 2, false);

  place("military_safe", -10.68, 3.885, -16.53);
  let desk = place("office_desk", -6, 3.885, -15.4);
  let table = 0;
  const sets: [string, string, string[]][] = [
    ["duffel_bag", "Sportovní taška", ["Dolary", "Konzerva", "9×19 PST"]],
    ["red_toolbox", "Kufr s nářadím", ["Šrouby", "Svíčka", "Flash disk"]],
    ["med_case", "Lékařský kufr", ["IFAK", "Painkillers", "Tourniquet"]],
    [
      "military_crate",
      "Vojenská bedna",
      ["5.45×39 BP", "9×19 AP", "12g Buckshot", "Frag"],
    ],
  ];
  [
    [-4, 0, 19],
    [3, 0, 30],
    [-5, 0, 13],
    [1.52, 0, 20],
    [6, 0, -12],
    [2, -5, -34],
    [7, -5, -21],
    [-4, -5, -33],
    [31, -6, 9],
    [41, -6, -11],
    [1, 0, 56],
    [-8, 0, 53],
    [-4, 0, -24],
    [9, 0, -34],
    [-7, 0, 38],
    [12, 0, -45],
  ].forEach(([x, y, z], i) => {
    const [name, label, items] = sets[i % 4];
    const top = place(name, x, y, z, 0.17);
    if (i === 3) table = top;
    add(label, x, top, z, ...items);
  });
  const loose: [string, string, number, number, number][] = [
    ["ammo_box", "5.45×39 PS", 1.14, table, 20],
    ["ifak_medkit", "IFAK", 1.76, table, 20],
    ["frag_grenade", "Frag", 2.07, table, 20],
    ["key_ring", "Office key", -4.28, 0, 18.53],
    ["gpu_card", "GPU", -5.48, desk, -15.4],
    ["gold_watch", "Watch", -6.6, desk, -15.19],
    ["cash_bundle", "Roubly", -6.25, desk, -15.14],
    ["fuel_can", "Kanystr", 8.48, 0, 21.68],
    ["fuel_can", "Kanystr", -20.5, 0, 49.9],
    ["bolts", "Šrouby", -19.8, 0.16, 53.6],
    ["tushonka_can", "Konzerva", -4.6, 0, 5.75],
    ["tourniquet", "Tourniquet", -4.54, 0, 13.2],
    ["ammo_box", "9×19 AP", 3, -5, -34],
    ["cash_bundle", "Bitcoin", 8.7, -5, -21],
    ["ifak_medkit", "LEDX", 41.5, -6, -11],
  ];
  for (const [name, item, x, y, z] of loose) {
    const obj = model(name);
    obj.position.set(x, y, z);
    obj.rotation.y = -0.31;
    scene.add(obj);
    add(item, x, y + 0.053, z, item);
    targets.at(-1)!.visual = obj;
  }
  for (const [tile, matrices] of batches) {
    const [name] = tile.split(":");
    library.get(name)!.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const inst = new T.InstancedMesh(o.geometry, o.material, matrices.length);
      inst.castShadow = inst.receiveShadow = true;
      inst.name = name;
      inst.userData.staticCover = true;
      matrices.forEach((m, i) =>
        inst.setMatrixAt(i, new T.Matrix4().multiplyMatrices(m, o.matrixWorld)),
      );
      inst.updateMatrix();
      inst.matrixAutoUpdate = false;
      inst.computeBoundingSphere();
      scenery.push(inst);
      scene.add(inst);
    });
  }
  batches.clear();
}

// Static batches use world coordinates. Leave a generous margin for large props and shadows.
const scenery: T.InstancedMesh[] = [];
const lastCull = new T.Vector3(Infinity, 0, 0);
export function cullDetails(eye: T.Vector3) {
  if (lastCull.distanceToSquared(eye) < 4) return;
  lastCull.copy(eye);
  for (const inst of scenery) {
    const sphere = inst.boundingSphere!;
    const distance = inst.name.includes("wreck") ? 110 : 67;
    inst.visible =
      eye.distanceToSquared(sphere.center) < (distance + sphere.radius) ** 2;
  }
}
