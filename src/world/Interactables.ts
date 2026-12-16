import * as T from "three";
import { solid } from "./CollisionSystem";
import { scene } from "../engine/Renderer";
import { mats } from "../engine/ProceduralTextures";
export type Target = {
  name: string;
  p: T.Vector3;
  items: string[];
  used?: boolean;
  station?: number;
  vault?: number;
  visual?: T.Object3D;
};
export const targets: Target[] = [];
export function add(
  name: string,
  x: number,
  y: number,
  z: number,
  ...items: string[]
) {
  targets.push({ name, p: new T.Vector3(x, y, z), items });
}
const door = new T.Mesh(new T.BoxGeometry(2.4, 3, 0.22), mats.steel);
let box = solid(7, 5.5, -8, 2.4, 3, 0.22);
door.position.set(7, 5.5, -8);
scene.add(door);
add("Kancelář předáka", 7, 5.4, -8);
export function foundryOffice() {
  box.makeEmpty();
  door.position.set(-8, 5.15, -12.24);
  door.scale.y = 0.85;
  targets[0].p.copy(door.position);
  box = solid(-8, 5.15, -12.24, 2.4, 2.55, 0.22);
}
export function unlock(open: boolean) {
  door.visible = !open;
  if (open) box.makeEmpty();
  else box.setFromObject(door);
}
