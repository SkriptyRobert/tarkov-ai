import { machineLevel } from "./world/Atmosphere";
import { activate, deliver } from "./gameplay/Contracts";
import { arsenal } from "./gameplay/Arsenal";
import "./style.css";
import * as T from "three";
import { camera, renderer, scene } from "./engine/Renderer";
import {
  initialize,
  conditions,
  resize,
  shoot,
  raidFrame,
  U,
} from "../foundry/world.mjs";
const u = {
  nv: { value: 0 },
  wet: { value: 0 },
  hurt: { value: 0 },
  blur: { value: 0 },
};
import { lamp } from "./engine/LightingWeather";
import { audio, ambience, cue, mute } from "./engine/AudioSynth";
import { animateMap, exits } from "./world/MapBuilder";
import { indoor } from "./world/CollisionSystem";
import { targets, Target } from "./world/Interactables";
import { save, persist, finish, has } from "./gameplay/GameState";
import { put } from "./gameplay/GridInventory";
import { resetLoot, loot, searchGrid, syncLoot } from "./gameplay/LootSystem";
import { gun, equip, weapon, reload } from "./gameplay/WeaponSystem";
import { med, treat, health } from "./gameplay/MedicalSystem";
import { move, p, keys, player } from "./gameplay/PlayerController";
import { noise, collapse, resetAI, ai, mobs } from "./gameplay/EnemyAI";
import { grenades, toss } from "./gameplay/GrenadeSystem";
import { effect, fire, tickFX, resetFX } from "./gameplay/Ballistics";
import { main, hud, bindGrid, grid } from "./ui/InventoryUI";
import { display } from "./ui/TacticalHUD";
import { mapView } from "./ui/MapUI";
import { prefs, settings, bindSettings, help } from "./ui/Settings";
import { closeActions } from "./ui/InventoryUI";
import { hideout } from "./ui/HideoutUI";
import { titleScreen } from "./ui/MainMenu";
import { hands, draw as renderMenu, useHero } from "../foundry/render.mjs";
import { surroundings } from "../foundry/world.mjs";
import { label } from "./gameplay/GridInventory";
await initialize().catch((err) => {
  main.textContent = "Chyba při načítání areálu • " + err.message;
  throw err;
});
let mode = "home",
  t = 0,
  search = 0,
  exit = 0,
  note = "",
  until = 0,
  target: Target | undefined;
let qa = import.meta.env.DEV && location.search === "?qa";
function message(s: string) {
  note = s;
  until = t + 2;
}
function clear() {
  keys.clear();
  gun.fire = gun.aim = false;
  target = undefined;
  search = 0;
}
function play() {
  closeActions();
  mode = "raid";
  main.className = "";
  main.innerHTML = "";
  audio();
  if (!qa)
    renderer.domElement
      .requestPointerLock()
      ?.catch(() => message("Kliknutím aktivuj myš"));
}
function title() {
  mode = "title";
  conditions(false, save.high);
  useHero(true);
  hands.visible = false;
  mobs.forEach((m) => (m.g.visible = false));
  exits.forEach((g) => (g.visible = false));
  p.set(-1.6, 0, 31.9);
  camera.position.set(-1.6, 1.62, 31.9);
  camera.rotation.set(0.13, -0.1, 0, "YXZ");
  U.nv.value = U.hurt.value = U.torch.value = 0;
  titleScreen(() => {
    mode = "home";
    hideout(deploy, "", title);
  }, resize);
  background(0.04);
}
function background(dt: number) {
  surroundings(dt, p);
  renderMenu(dt);
}
function inspect(a: Target) {
  mode = "loot";
  clear();
  document.exitPointerLock();
  hud.innerHTML = "";
  const contents = searchGrid(a);
  function show() {
    syncLoot(a, contents);
    main.className = "searching";
    main.innerHTML =
      '<div class="split"><div><h2>' +
      label(a.name).replace("Prohledat ", "Tělo • ") +
      '</h2><p>Ctrl + klik nebo dvojklik pro přesun do batohu</p></div><button id="resume">Zavřít &nbsp; [Tab]</button><div>' +
      grid(false, contents) +
      "</div><div>" +
      grid(true) +
      "</div></div>";
    document.getElementById("resume")!.onclick = play;
    bindGrid(true, show, contents);
  }
  show();
}
function deploy() {
  hands.visible = true;
  closeActions();
  persist(true);
  resetLoot();
  resetAI();
  resetFX();
  grenades(10);
  for (let a of [...scene.children])
    if (a.name === "drop") {
      scene.remove(a);
      a.traverse((n) => {
        if (n instanceof T.Mesh) n.geometry.dispose();
      });
    }
  if (!has("Tourniquet")) put(save.bag, 6, "Tourniquet");
  Object.assign(player, {
    yaw: 0,
    pitch: 0,
    stamina: 100,
    lean: 0,
    vy: 0,
    crouch: false,
    bob: 0,
    shake: 0,
  });
  Object.assign(med, {
    hp: 100,
    armor: has("Armor III")
      ? 100
      : has("Armor II")
        ? 70
        : has("Armor I")
          ? 40
          : 0,
    bleed: false,
    pain: false,
    heal: 0,
    relief: 0,
    hit: 0,
  });
  let off = Math.floor(Math.random() * 3);
  exits.forEach((g, i) => (g.visible = i !== off));
  p.set(-3, 0, 71);
  t = exit = until = acc = elapsedDraw = 0;
  equip(true, true);
  conditions(save.night, save.high);
  lamp.visible = false;
  U.torch.value = 0;
  u.nv.value = 0;
  u.wet.value = 1;
  clear();
  play();
}
function end(win: boolean) {
  mode = "home";
  clear();
  document.exitPointerLock();
  mute();
  const bonus = deliver(win);
  finish(win);
  hideout(
    deploy,
    win ? "EVAKUACE  /  KOŘIST ULOŽENA" + bonus : "SMRT  /  VÝBAVA ZTRACENA",
    title,
  );
}
function menu(pack = false) {
  mode = pack ? "pack" : "pause";
  clear();
  document.exitPointerLock();
  hud.innerHTML = "";
  main.className = "";
  main.innerHTML =
    "<div class=panel>" +
    (pack
      ? grid(true) +
        "<p>Klikni na věc → Vyhodit na zem<br>Přetáhni pro přesun • R otočit • Tab zpět</p>"
      : `<h2>Pauza</h2>${help}${settings()}<button id=quality>Grafika · ${save.high ? "Vysoká" : "Střední"}</button><button id=leave>Opustit výpravu</button>`) +
    "<button id=resume>Pokračovat</button></div>";
  document.getElementById("resume")!.onclick = play;
  if (pack) bindGrid(true, () => menu(true));
  else {
    bindSettings();
    document.getElementById("quality")!.onclick = () => {
      save.high = !save.high;
      persist(true);
      conditions(save.night, save.high);
      menu();
    };
    document.getElementById("leave")!.onclick = () => end(false);
  }
}
oncontextmenu = (e) => e.preventDefault();
onkeydown = (e) => {
  let k = e.code;
  if (k === "Tab") e.preventDefault();
  if (e.repeat || mode === "title" || mode === "home") return;
  if (k === "KeyM" && (mode === "raid" || mode === "map")) {
    if (mode === "map") return play();
    clear();
    mode = "map";
    document.exitPointerLock();
    hud.innerHTML = "";
    main.className = "";
    main.innerHTML =
      "<div class=panel>" +
      mapView() +
      "<button id=resume>M · Zavřít mapu</button></div>";
    document.getElementById("resume")!.onclick = play;
    return;
  }
  if (k === "Tab" && mode !== "pause")
    return mode === "pack" || mode === "loot" ? play() : menu(true);
  if (k === "Escape") return mode === "raid" ? menu() : play();
  if (mode !== "raid") return;
  keys.add(k);
  treat(k);
  switch (k) {
    case "KeyC":
      player.crouch = !player.crouch;
      break;
    case "KeyT":
      lamp.visible = !lamp.visible;
      break;
    case "KeyN":
      if (has("NVG")) u.nv.value = 1 - u.nv.value;
      else message("Chybí noční vidění");
      break;
    case "KeyG":
      U.gi.value = 1 - U.gi.value;
      message(U.gi.value ? "GI zapnuto" : "GI vypnuto");
      break;
    case "KeyH":
      toss();
      break;
    case "KeyB":
      if (arsenal[gun.id].auto) gun.auto = !gun.auto;
      break;
    case "KeyR":
      reload();
      break;
    case "Digit1":
    case "Digit2":
      equip(k === "Digit1");
  }
};
addEventListener("keyup", (e) => keys.delete(e.code));
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && mode === "raid" && !qa) menu();
};
renderer.domElement.onmousedown = (e) => {
  if (mode !== "raid") return;
  if (!document.pointerLockElement && !qa) return play();
  if (e.button === 0) gun.fire = true;
  if (e.button === 2) gun.aim = true;
};
onmouseup = (e) => {
  if (e.button === 0) gun.fire = false;
  if (e.button === 2) gun.aim = false;
};
onmousemove = (e) => {
  if (document.pointerLockElement && mode === "raid") {
    let s = ((0.002 * prefs.sensitivity) / 100) * (1 - gun.ads * 0.62);
    player.yaw -= e.movementX * s;
    player.pitch = T.MathUtils.clamp(
      player.pitch - e.movementY * s,
      -1.45,
      1.45,
    );
    gun.sway = T.MathUtils.clamp(e.movementX * 0.0006, -0.035, 0.035);
  }
};
onresize = () => resize(save.high);
function tick(dt: number) {
  t += dt;
  health(dt);
  move(dt, gun.ads);
  weapon(dt, () => {
    fire();
    if (gun.id === 3) shoot(true);
  });
  tickFX(dt);
  grenades(dt);
  collapse(dt);
  if (!qa) ai(dt, t);
  let roof = indoor(p),
    zone = exits.some((a) => a.visible && a.position.distanceTo(p) < 5);
  exit = zone ? exit + dt : 0;
  ambience(roof, p.y < -2, zone, machineLevel(p));
  if (Math.floor(t) !== Math.floor(t - dt)) {
    if (player.stamina < 22) cue("breath");
    if (med.hp < 30) cue("pulse");
    if (med.bleed) {
      let m = effect(
        p.clone().add(new T.Vector3(0, 0.05, 0)),
        new T.Vector3(),
        22,
        0x620d09,
        0.24,
      );
      m.scale.y = 0.035;
    }
  }
  const forward = camera.getWorldDirection(new T.Vector3());
  const score = (a: Target) => {
    const delta = a.p.clone().sub(camera.position);
    return (
      delta.length() * 0.19 -
      forward.dot(delta.normalize()) * 7 -
      (a.visual ? 0.065 : 0)
    );
  };
  let near = targets
    .filter(
      (a) =>
        !a.used &&
        camera.position.distanceTo(a.p) < 2.95 &&
        (a.name !== "Vojenský trezor" || targets[0].used),
    )
    .sort((a, b) => score(a) - score(b))[0];
  if (near && keys.has("KeyF")) {
    if (target !== near) search = 0;
    target = near;
    search += dt;
    if (search >= 1.2) {
      const response = activate(near);
      if (near.station !== undefined) {
        noise(near.p, 24);
        cue("radio");
      }
      if (response) message(response);
      else if (near === targets[0]) message(loot(near));
      else return inspect(near);
      search = 0;
      keys.delete("KeyF");
    }
  } else search = 0;
  display(
    zone
      ? "EVAKUACE  " + (6 - exit).toFixed(1)
      : t < until
        ? note
        : near
          ? "Drž [F]  •  " + label(near.name)
          : "",
    zone ? exit / 6 : search / 1.2,
  );
  if (!has("NVG")) u.nv.value = 0;
  u.hurt.value = med.hit + (med.bleed ? 0.45 : 0);
  u.blur.value =
    (save.high ? gun.ads : 0) + (med.pain && med.relief <= 0 ? 0.8 : 0);
  u.wet.value += (+!roof - u.wet.value) * dt * 0.9;
  if (med.hp <= 0 || exit >= 6) end(med.hp > 0);
}
function draw(dt: number) {
  animateMap(t);
  raidFrame(dt, p, gun, player, u, lamp.visible, med.heal);
}
// Limit GPU queue depth. Input, simulation and sound keep updating during an expensive frame.
const gl = renderer.getContext() as WebGL2RenderingContext;
const frames: WebGLSync[] = [];
function submit(render: () => void) {
  while (frames.length) {
    const status = gl.clientWaitSync(frames[0], 0, 0);
    if (status === gl.TIMEOUT_EXPIRED) break;
    gl.deleteSync(frames.shift()!);
  }
  if (frames.length >= 2) return false;
  render();
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (fence) frames.push(fence);
  return true;
}
let elapsedDraw = 0;
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "title" && !qa) {
    acc += dt;
    if (acc > 0.065) {
      if (submit(() => background(Math.min(0.15, acc)))) acc = 0;
    }
  }
  if (mode === "raid" && !qa) {
    acc += dt;
    while (acc >= 1 / 60 && mode === "raid") {
      tick(1 / 60);
      acc -= 1 / 60;
    }
    elapsedDraw = Math.min(0.1, elapsedDraw + dt);
    if (mode === "raid" && submit(() => draw(elapsedDraw))) elapsedDraw = 0;
  }
  requestAnimationFrame(frame);
}
title();
requestAnimationFrame(frame);
if (qa)
  Object.assign(window, {
    verifyExit: () => {
      p.copy(exits.find((e) => e.visible)!.position);
      for (let i = 0; i < 365 && mode === "raid"; i++) tick(1 / 60);
      return (
        String(mode) === "home" && save.stash.some((a) => a.name === "AK-74M")
      );
    },
    preview: (
      x: number,
      y: number,
      z: number,
      pitch = 0,
      steps = 4,
      yaw = 0,
    ) => {
      p.set(x, y, z);
      player.pitch = pitch;
      player.yaw = yaw;
      u.wet.value = +!indoor(p);
      for (let i = 0; i < steps && mode === "raid"; i++) tick(1 / 60);
      draw(0.04);
      return renderer.getContext().getError();
    },
  });
