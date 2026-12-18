import { thumbnails } from "./Arsenal";
import * as T from "three";
import { scene } from "../engine/Renderer";
import { model } from "../world/AssetManager";
import { p, player } from "./PlayerController";
import { gun, equip } from "./WeaponSystem";
import { guns, ammoTypes, label } from "./GridInventory";
import { add, targets, Target } from "../world/Interactables";
import { blocked, floor } from "../world/CollisionSystem";
import { WEAPON_MODS } from "./ModularData";
import { has, getLoadout, save } from "./GameState";
const bags = new Map<Target, T.Group>();
export function collect(a: Target) {
  let g = bags.get(a);
  if (!g) return;
  scene.remove(g);
  bags.delete(a);
}
export function clearDrops() {
  for (let a of bags.keys()) collect(a);
}
export function discard(name: string) {
  const loose =
    name !== "PM" && guns.includes(name) && !has(name)
      ? Object.values(getLoadout(name))
      : [];
  if (loose.length) delete save.loadouts?.[name];
  if (guns[gun.id] === name && !has(name)) equip();
  let v = p
    .clone()
    .add(
      new T.Vector3((Math.random() - 0.5) * 0.8, 0, -1.12).applyAxisAngle(
        new T.Vector3(0, 1, 0),
        player.yaw,
      ),
    );
  if (blocked(v, 0.36, 0.33) || Math.abs(v.y - floor(v)) > 0.65) v.copy(p);
  v.y = floor(v) + 0.15;
  add("Odloženo • " + label(name), v.x, v.y, v.z, name, ...loose);
  const g = model(
    ammoTypes.includes(name)
      ? "ammo_box"
      : (WEAPON_MODS[name]?.id ?? thumbnails[name] ?? "duffel_bag"),
  );
  for (const node of ["gloves", "hands"])
    g.getObjectByName(node)?.removeFromParent();
  if (guns.includes(name) || name.startsWith("Armor"))
    g.rotation.x = Math.PI / 2;
  g.position.copy(v);
  g.position.y += floor(v) + 0.032 - new T.Box3().setFromObject(g, true).min.y;
  g.rotateOnWorldAxis(new T.Vector3(0, 1, 0), player.yaw);
  scene.add(g);
  bags.set(targets.at(-1)!, g);
}
