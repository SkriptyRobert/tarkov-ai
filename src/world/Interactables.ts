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
const leaves: T.Group[] = [];
let opened = false,
  slide = 0;
export function animateOffice(dt: number) {
  const next = Math.min(1, Math.max(0, slide + (opened ? 1 : -1) * dt * 2));
  if (slide === next) return;
  slide = next;
  leaves.forEach(
    (g, i) =>
      (g.position.x =
        -8 + (i ? 1 : -1) * (0.597 + 1.23 * slide * slide * (3 - 2 * slide))),
  );
  if (opened && slide === 1) box.makeEmpty();
}
export function foundryOffice() {
  box.makeEmpty();
  door.position.set(-8, 5.15, -12.48);
  door.scale.y = 0.85;
  door.visible = false;
  for (const s of [-1, 1]) {
    const leaf = new T.Group();
    leaf.position.set(-8 + s * 0.597, 5.15, -12.48);
    const piece = (
      x: number,
      y: number,
      d: number,
      w: number,
      h: number,
      b: number,
      k: string,
    ) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, b), mats[k]);
      m.position.set(x, y, d);
      leaf.add(m);
    };
    piece(0, 0, 0, 1.19, 2.53, 0.125, "marine");
    for (const j of [-1, 1]) {
      piece(0, 0.39, j * 0.073, 0.89, 0.75, 0.05, "frame");
      piece(0, 0.39, j * 0.104, 0.77, 0.62, 0.021, "smoke");
      piece(0, -1, j * 0.073, 1.13, 0.37, 0.036, "frame");
      piece(-s * 0.45, -0.29, j * 0.117, 0.056, 0.38, 0.09, "tank");
      piece(0, 0.98, j * 0.075, 1.16, 0.093, 0.032, "freight");
    }
    leaves.push(leaf);
    scene.add(leaf);
  }
  for (let i = 0; i < 3; i++) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const a = c.getContext("2d")!;
    a.fillStyle = "#091d26";
    a.fillRect(0, 0, 512, 512);
    a.font = "bold 34px monospace";
    a.fillStyle = "#d6e5ca";
    a.fillText(["TURBINE  04", "LINE  17", "POWER  02"][i], 24, 55);
    for (let j = 0; j < 10; j++) {
      a.fillStyle = "#234447";
      a.fillRect(24, 85 + j * 24, 460, 2);
      a.fillStyle = j === i ? "#ff7249" : "#7feaab";
      a.fillRect(27 + j * 46, 386, 27, 17);
    }
    a.beginPath();
    for (let j = 0; j < 456; j++)
      a.lineTo(
        27 + j,
        195 + 59 * Math.sin(j * 0.043 + i) + 22 * Math.sin(j * 0.16 * (i + 1)),
      );
    a.strokeStyle = "#77ffcb";
    a.lineWidth = 5;
    a.stroke();
    a.fillText(["1450 RPM", "035.2 MW", "380 V"][i], 28, 475);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const panel = new T.Mesh(
      new T.PlaneGeometry(1.03, 1),
      new T.MeshBasicMaterial({ map }),
    );
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(-4.825, 5.55, -16.36 + i * 1.28);
    scene.add(panel);
  }
  targets[0].p.copy(door.position);
  box = solid(-8, 5.15, -12.48, 2.4, 2.55, 0.22);
}
export function unlock(open: boolean) {
  if (leaves.length) {
    opened = open;
    if (!open) {
      slide = 0;
      leaves.forEach((g, i) => (g.position.x = -8 + (i ? 1 : -1) * 0.597));
      box.setFromObject(door);
    }
    return;
  }
  door.visible = !open;
  if (open) box.makeEmpty();
  else box.setFromObject(door);
}
