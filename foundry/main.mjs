import { initialize, surroundings } from "./world.mjs";
import {
  floor,
  blocked as collides,
  indoor,
} from "../src/world/CollisionSystem.ts";
import * as T from "three";
import { renderer, U, setup, draw, camera, resize } from "./render.mjs";
import { boxes } from "./level.mjs";
import { animate, shoot } from "./hero.mjs";
import { audio, report, step, listener, click } from "./audio.mjs";
const V = T.Vector3,
  btn = document.querySelector("button"),
  hud = document.querySelector("footer"),
  keys = new Set(),
  p = new V(-1, 0, 13),
  qa = import.meta.env.DEV && location.search === "?qa";
let yaw = -0.07,
  pitch = 0.038,
  lean = 0,
  ads = 0,
  aim = false,
  crouch = false,
  height = 1.61,
  fire = false,
  pressed = false,
  delay = 0,
  ammo = 30,
  reserve = 120,
  reload = 0,
  sway = 0,
  bob = 0,
  jolt = 0,
  recoil = 0,
  ready = false;
function blocked(v) {
  return collides(v, 0.29, height + 0.08);
}
function simulate(dt) {
  const key = (k) => +keys.has(k),
    damp = (a, b, t = 14) => T.MathUtils.damp(a, b, t, dt);
  ads = damp(ads, +!!(aim && !reload), 19);
  lean = damp(lean, key("KeyE") - key("KeyQ"));
  height = damp(height, crouch ? 1.04 : 1.62);
  let velocity = new V(key("KeyD") - key("KeyA"), 0, key("KeyS") - key("KeyW"))
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), yaw);
  let start = p.clone(),
    speed = crouch ? 1.58 : aim ? 2.16 : key("ShiftLeft") ? 6.6 : 3.74;
  for (let k of ["x", "z"]) {
    p[k] += velocity[k] * dt * speed;
    if (Math.abs(p.x) > 98 || Math.abs(p.z) > 98 || blocked(p)) p[k] = start[k];
  }
  let ground = floor(p);
  p.y = ground > p.y ? ground : Math.max(ground, p.y - dt * 6.4);
  let old = bob;
  bob += Math.hypot(p.x - start.x, p.z - start.z) * 3.66;
  if (Math.floor(old / Math.PI) !== Math.floor(bob / Math.PI)) {
    jolt = 0.029;
    step(p);
  }
  jolt = damp(jolt, 0, 19);
  recoil = damp(recoil, 0, 9);
  sway = damp(sway, 0);
  camera.position
    .set(0.35 * lean + Math.sin(bob) * 0.017, 0, 0)
    .applyAxisAngle(new V(0, 1, 0), yaw)
    .add(p);
  if (blocked(camera.position)) camera.position.copy(p);
  camera.position.y += height - jolt - Math.cos(bob * 2) * 0.018;
  camera.rotation.set(
    pitch + recoil,
    yaw,
    -lean * 0.125 + 0.009 * Math.sin(bob),
    "YXZ",
  );
  camera.fov = 73 - ads * 26;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  listener(camera, indoor(p));
  surroundings(dt, p);
  U.wet.value = T.MathUtils.damp(U.wet.value, +!indoor(p), 1.2, dt);
  delay -= dt;
  if (reload > 0) {
    reload = Math.max(0, reload - dt);
    if (!reload) {
      let n = Math.min(30 - ammo, reserve);
      ammo += n;
      reserve -= n;
      click();
    }
  }
  if ((pressed || fire) && !reload && delay <= 0 && ammo) {
    pressed = false;
    ammo--;
    delay = 0.11;
    report(shoot());
    recoil += 0.021;
    pitch += 0.003;
    yaw += (Math.random() - 0.5) * 0.009;
  }
  animate(dt, ads, bob, sway, lean, reload / 1.76, p.z < 18);
  let text =
    "✚ 100 &nbsp; / &nbsp; <b>" +
    String(ammo).padStart(2, "0") +
    "</b> " +
    reserve;
  if (hud.dataset.ammo !== String(ammo)) {
    hud.innerHTML = text;
    hud.dataset.ammo = String(ammo);
  }
}
onresize = () => {
  resize();
  if (ready) draw(0.016);
};
oncontextmenu = (e) => e.preventDefault();
btn.onclick = () => {
  audio();
  renderer.domElement.requestPointerLock();
};
document.onpointerlockchange = () => {
  btn.hidden = !!document.pointerLockElement;
  document.querySelector("a").hidden = btn.hidden;
  keys.clear();
  pressed = fire = aim = false;
};
onmousemove = (e) => {
  if (document.pointerLockElement) {
    let s = 0.002 * (1 - ads * 0.55);
    yaw -= s * e.movementX;
    pitch = T.MathUtils.clamp(pitch - s * e.movementY, -1.47, 1.47);
    sway = T.MathUtils.clamp(e.movementX * 0.00039, -0.029, 0.029);
  }
};
onkeydown = (e) => {
  if (e.repeat || (!document.pointerLockElement && !qa)) return;
  keys.add(e.code);
  if (e.code === "KeyC") crouch = !crouch;
  if (e.code === "KeyR" && ammo < 30 && reserve && !reload) {
    reload = 1.76;
    click();
  }
  if (e.code === "KeyG") {
    U.gi.value = 1 - U.gi.value;
    hud.dataset.gi = U.gi.value ? "GI ON" : "GI OFF";
    clearTimeout(window.statusTimer);
    window.statusTimer = setTimeout(() => delete hud.dataset.gi, 1000);
  }
  if (e.code === "KeyT") U.torch.value = 1 - U.torch.value;
};
onkeyup = (e) => keys.delete(e.code);
onmousedown = (e) => {
  if (document.pointerLockElement || qa) {
    if (!e.button) {
      fire = true;
      pressed = !reload && ammo > 0;
    }
    if (e.button === 2) aim = true;
  }
};
onmouseup = (e) => {
  if (!e.button) fire = false;
  if (e.button === 2) aim = false;
};
await initialize(true);
function pose(x, z, yaw0, pitch0, y = 0, scope = 0, torch = 0, gi = 1) {
  p.set(x, y, z);
  yaw = yaw0;
  pitch = pitch0;
  ads = scope;
  aim = !!scope;
  U.gi.value = gi;
  U.torch.value = torch;
  simulate(0);
  U.wet.value = +!indoor(p);
  draw(10);
  return renderer.getContext().getError();
}
if (qa) {
  btn.hidden = true;
  document.querySelector("a").hidden = true;
  window.pose = pose;
} else {
  simulate(0);
  draw(1);
  ready = true;
  btn.disabled = false;
  btn.innerHTML =
    "FOUNDRY 04 &nbsp; / &nbsp; CLICK TO ENTER<small>G · BOUNCE LIGHT &nbsp; T · LAMP &nbsp; R · RELOAD</small>";
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.066, (now - last) / 1000);
    last = now;
    if (document.pointerLockElement) {
      simulate(dt);
      draw(dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
