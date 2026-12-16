import { touchMove } from "../gameplay/PlayerController";
import { tr } from "./I18n";

export interface TouchCallbacks {
  onLook: (dx: number, dy: number) => void;
  onFire: (active: boolean) => void;
  onAimToggle: () => void;
  onReload: () => void;
  onCrouchToggle: () => void;
  onFrag: () => void;
  onSwapWeapon: () => void;
  onFireMode: () => void;
  onLight: () => void;
  onHeal: () => void;
  onBag: () => void;
  onMap: () => void;
  onPause: () => void;
}

export interface TouchHudSnapshot {
  canInteract: boolean;
  interactLabel: string;
  interactProgress: number;
  adsActive: boolean;
  crouched: boolean;
  autoActive: boolean;
  hasAuto: boolean;
  lampOn: boolean;
  frags: number;
  needsMed: boolean;
  slotLabel: string;
}

let active =
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;

export function isTouchMode() {
  return active;
}

function setTouchBodyClass(on: boolean) {
  document.body.classList.toggle("touch", on);
}

if (typeof document !== "undefined") {
  setTouchBodyClass(active);
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch" && !active) {
        active = true;
        setTouchBodyClass(true);
      }
    },
    { passive: true, capture: true },
  );
}

let root: HTMLDivElement | null = null;
let joyBase: HTMLDivElement | null = null;
let joyKnob: HTMLDivElement | null = null;
let joySprintTag: HTMLSpanElement | null = null;
let interactBtn: HTMLButtonElement | null = null;
let interactText: HTMLSpanElement | null = null;
let interactBar: HTMLSpanElement | null = null;
let aimBtn: HTMLButtonElement | null = null;
let crouchBtn: HTMLButtonElement | null = null;
let modeBtn: HTMLButtonElement | null = null;
let lightBtn: HTMLButtonElement | null = null;
let fragBtn: HTMLButtonElement | null = null;
let healBtn: HTMLButtonElement | null = null;
let swapBtn: HTMLButtonElement | null = null;
let fireBtn: HTMLButtonElement | null = null;

let joyPointer: number | null = null;
let joyOriginX = 0;
let joyOriginY = 0;
let lookPointer: number | null = null;
let lookLastX = 0;
let lookLastY = 0;
let firePointer: number | null = null;
let fireLastX = 0;
let fireLastY = 0;
let callbacksRef: TouchCallbacks | null = null;
let lastInteractLabel = "";
let lastCanInteract = false;
let lastFrags = -1;
let lastSlot = "";

const JOY_RADIUS = 46;

function resetJoystickVisual() {
  if (!joyBase || !joyKnob || !joySprintTag) return;
  joyBase.style.left = "";
  joyBase.style.bottom = "";
  joyBase.style.top = "";
  joyBase.classList.remove("active", "sprint");
  joyKnob.style.transform = "translate(-50%, -50%)";
}

export function resetTouchInputs() {
  joyPointer = null;
  lookPointer = null;
  firePointer = null;
  touchMove.x = 0;
  touchMove.y = 0;
  touchMove.sprint = false;
  touchMove.jump = false;
  touchMove.interact = false;
  callbacksRef?.onFire(false);
  fireBtn?.classList.remove("on");
  interactBtn?.classList.remove("on");
  resetJoystickVisual();
}

export function setTouchRaidVisible(visible: boolean) {
  if (!root) return;
  const show = visible && active;
  root.classList.toggle("visible", show);
  if (!show) resetTouchInputs();
  else refreshTouchLabels();
}

export function refreshTouchLabels() {
  if (!root) return;
  if (fireBtn) fireBtn.textContent = tr("touchFire");
  if (aimBtn) aimBtn.textContent = tr("touchAim");
  if (healBtn) healBtn.textContent = "✚ " + tr("touchHeal");
  if (joySprintTag) joySprintTag.textContent = tr("touchSprint");
}

export function mountTouchControls(callbacks: TouchCallbacks) {
  callbacksRef = callbacks;
  if (root) return;

  root = document.createElement("div");
  root.id = "touch";
  root.innerHTML = `
    <div id="tcLook" class="tcLook"></div>
    <div id="tcJoyArea" class="tcJoyArea">
      <div id="tcJoyBase" class="tcJoyBase">
        <span id="tcSprint" class="tcSprint">${tr("touchSprint")}</span>
        <div id="tcJoyKnob" class="tcJoyKnob"></div>
      </div>
    </div>
    <div class="tcTopBar">
      <button id="tcPause" type="button" class="tcPill" aria-label="Pause">☰</button>
      <button id="tcBag" type="button" class="tcPill" aria-label="Backpack">🎒</button>
      <button id="tcMap" type="button" class="tcPill" aria-label="Map">🗺</button>
      <button id="tcSwap" type="button" class="tcPill">1/2</button>
      <button id="tcMode" type="button" class="tcPill">SEMI</button>
      <button id="tcLight" type="button" class="tcPill" aria-label="Light">🔦</button>
      <button id="tcHeal" type="button" class="tcPill tcHeal">✚ ${tr("touchHeal")}</button>
    </div>
    <button id="tcInteract" type="button" class="tcInteract">
      <span id="tcInteractText"></span>
      <span id="tcInteractBar" class="tcInteractBar"></span>
    </button>
    <div class="tcActions">
      <button id="tcFire" type="button" class="tcFire">${tr("touchFire")}</button>
      <button id="tcAim" type="button" class="tcBtn tcAim">${tr("touchAim")}</button>
      <button id="tcReload" type="button" class="tcBtn tcReload">↻ R</button>
      <button id="tcCrouch" type="button" class="tcBtn tcCrouch">⌄ C</button>
      <button id="tcJump" type="button" class="tcBtn tcJump">↑</button>
      <button id="tcFrag" type="button" class="tcBtn tcFrag">💣 <b>0</b></button>
    </div>
  `;
  document.body.append(root);

  const joyArea = root.querySelector<HTMLDivElement>("#tcJoyArea")!;
  const lookArea = root.querySelector<HTMLDivElement>("#tcLook")!;
  joyBase = root.querySelector<HTMLDivElement>("#tcJoyBase");
  joyKnob = root.querySelector<HTMLDivElement>("#tcJoyKnob");
  joySprintTag = root.querySelector<HTMLSpanElement>("#tcSprint");
  interactBtn = root.querySelector<HTMLButtonElement>("#tcInteract");
  interactText = root.querySelector<HTMLSpanElement>("#tcInteractText");
  interactBar = root.querySelector<HTMLSpanElement>("#tcInteractBar");
  aimBtn = root.querySelector<HTMLButtonElement>("#tcAim");
  crouchBtn = root.querySelector<HTMLButtonElement>("#tcCrouch");
  modeBtn = root.querySelector<HTMLButtonElement>("#tcMode");
  lightBtn = root.querySelector<HTMLButtonElement>("#tcLight");
  fragBtn = root.querySelector<HTMLButtonElement>("#tcFrag");
  healBtn = root.querySelector<HTMLButtonElement>("#tcHeal");
  swapBtn = root.querySelector<HTMLButtonElement>("#tcSwap");
  fireBtn = root.querySelector<HTMLButtonElement>("#tcFire");

  const updateJoy = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginX;
    const dy = clientY - joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(JOY_RADIUS, dist);
    const scale = dist > 0 ? clamped / dist : 0;
    const kx = dx * scale;
    const ky = dy * scale;
    const nx = kx / JOY_RADIUS;
    const ny = ky / JOY_RADIUS;
    touchMove.x = Math.abs(nx) < 0.14 ? 0 : nx;
    touchMove.y = Math.abs(ny) < 0.14 ? 0 : ny;
    touchMove.sprint = dist >= JOY_RADIUS * 0.84 && ny < -0.5;
    if (joyKnob && joyBase) {
      joyKnob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
      joyBase.classList.toggle("sprint", touchMove.sprint);
    }
  };

  joyArea.addEventListener("pointerdown", (e) => {
    if (joyPointer !== null) return;
    e.preventDefault();
    e.stopPropagation();
    joyPointer = e.pointerId;
    joyArea.setPointerCapture(e.pointerId);
    const rect = joyArea.getBoundingClientRect();
    joyOriginX = Math.max(
      rect.left + 58,
      Math.min(rect.right - 58, e.clientX),
    );
    joyOriginY = Math.max(
      rect.top + 58,
      Math.min(rect.bottom - 58, e.clientY),
    );
    if (joyBase) {
      joyBase.style.left = joyOriginX - rect.left + "px";
      joyBase.style.top = joyOriginY - rect.top + "px";
      joyBase.style.bottom = "auto";
      joyBase.classList.add("active");
    }
    updateJoy(e.clientX, e.clientY);
  });

  joyArea.addEventListener("pointermove", (e) => {
    if (e.pointerId !== joyPointer) return;
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  });

  const endJoy = (e: PointerEvent) => {
    if (e.pointerId !== joyPointer) return;
    joyPointer = null;
    touchMove.x = 0;
    touchMove.y = 0;
    touchMove.sprint = false;
    resetJoystickVisual();
  };
  joyArea.addEventListener("pointerup", endJoy);
  joyArea.addEventListener("pointercancel", endJoy);

  lookArea.addEventListener("pointerdown", (e) => {
    if (lookPointer !== null) return;
    e.preventDefault();
    lookPointer = e.pointerId;
    lookArea.setPointerCapture(e.pointerId);
    lookLastX = e.clientX;
    lookLastY = e.clientY;
  });

  lookArea.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookPointer) return;
    e.preventDefault();
    const dx = e.clientX - lookLastX;
    const dy = e.clientY - lookLastY;
    lookLastX = e.clientX;
    lookLastY = e.clientY;
    callbacks.onLook(dx, dy);
  });

  const endLook = (e: PointerEvent) => {
    if (e.pointerId === lookPointer) lookPointer = null;
  };
  lookArea.addEventListener("pointerup", endLook);
  lookArea.addEventListener("pointercancel", endLook);

  fireBtn!.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    firePointer = e.pointerId;
    fireBtn!.setPointerCapture(e.pointerId);
    fireLastX = e.clientX;
    fireLastY = e.clientY;
    fireBtn!.classList.add("on");
    callbacks.onFire(true);
  });

  fireBtn!.addEventListener("pointermove", (e) => {
    if (e.pointerId !== firePointer) return;
    e.preventDefault();
    const dx = e.clientX - fireLastX;
    const dy = e.clientY - fireLastY;
    fireLastX = e.clientX;
    fireLastY = e.clientY;
    callbacks.onLook(dx, dy);
  });

  const endFire = (e: PointerEvent) => {
    if (e.pointerId !== firePointer) return;
    firePointer = null;
    fireBtn!.classList.remove("on");
    callbacks.onFire(false);
  };
  fireBtn!.addEventListener("pointerup", endFire);
  fireBtn!.addEventListener("pointercancel", endFire);

  const tap = (el: HTMLElement, fn: () => void) => {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
  };

  tap(aimBtn!, callbacks.onAimToggle);
  tap(root.querySelector("#tcReload")!, callbacks.onReload);
  tap(crouchBtn!, callbacks.onCrouchToggle);
  tap(fragBtn!, callbacks.onFrag);
  tap(swapBtn!, callbacks.onSwapWeapon);
  tap(modeBtn!, callbacks.onFireMode);
  tap(lightBtn!, callbacks.onLight);
  tap(healBtn!, callbacks.onHeal);
  tap(root.querySelector("#tcBag")!, callbacks.onBag);
  tap(root.querySelector("#tcMap")!, callbacks.onMap);
  tap(root.querySelector("#tcPause")!, callbacks.onPause);

  const jumpBtn = root.querySelector<HTMLButtonElement>("#tcJump")!;
  jumpBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    touchMove.jump = true;
    jumpBtn.classList.add("on");
  });
  const endJump = () => {
    touchMove.jump = false;
    jumpBtn.classList.remove("on");
  };
  jumpBtn.addEventListener("pointerup", endJump);
  jumpBtn.addEventListener("pointercancel", endJump);

  interactBtn!.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    touchMove.interact = true;
    interactBtn!.classList.add("on");
  });
  const endInteract = () => {
    touchMove.interact = false;
    interactBtn!.classList.remove("on");
  };
  interactBtn!.addEventListener("pointerup", endInteract);
  interactBtn!.addEventListener("pointercancel", endInteract);

  window.addEventListener("blur", resetTouchInputs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetTouchInputs();
  });
}

export function syncTouchHud(s: TouchHudSnapshot) {
  if (!root || !active) return;
  if (s.canInteract !== lastCanInteract) {
    lastCanInteract = s.canInteract;
    interactBtn!.classList.toggle("visible", s.canInteract);
    if (!s.canInteract) {
      touchMove.interact = false;
      interactBtn!.classList.remove("on");
    }
  }
  if (s.canInteract && s.interactLabel !== lastInteractLabel) {
    lastInteractLabel = s.interactLabel;
    interactText!.textContent = `${tr("touchInteract")} • ${s.interactLabel}`;
  }
  if (s.canInteract && interactBar) {
    interactBar.style.transform = `scaleX(${Math.min(1, Math.max(0, s.interactProgress))})`;
  }
  aimBtn!.classList.toggle("on", s.adsActive);
  crouchBtn!.classList.toggle("on", s.crouched);
  lightBtn!.classList.toggle("on", s.lampOn);
  modeBtn!.textContent = s.autoActive ? "AUTO" : "SEMI";
  modeBtn!.disabled = !s.hasAuto;
  healBtn!.classList.toggle("warn", s.needsMed);
  if (s.frags !== lastFrags) {
    lastFrags = s.frags;
    fragBtn!.querySelector("b")!.textContent = String(s.frags);
    fragBtn!.classList.toggle("empty", s.frags <= 0);
  }
  if (s.slotLabel !== lastSlot) {
    lastSlot = s.slotLabel;
    swapBtn!.textContent = s.slotLabel;
  }
}
