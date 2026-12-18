import { armRig, followWeapon, holdWeapon } from "../gameplay/FieldRig";
import * as T from "three";
import { arsenal } from "../gameplay/Arsenal";
import { guns } from "../gameplay/GridInventory";
import {
  save,
  persist,
  primary,
  getLoadout,
  available,
  compatibleMod,
  setWeaponMod,
  setEquippedGear,
  effectiveGear,
} from "../gameplay/GameState";
import {
  MOD_LIST,
  GEAR_LIST,
  type WeaponModSlot,
  type GearSlot,
  weaponStats,
  soldierStats,
  buildWeaponObject,
  attachGearToSoldier,
} from "../gameplay/ModularData";
import { model as prefab } from "../world/AssetManager";
import { icon } from "./InventoryUI";
import { currentLang } from "./I18n";

let wbRenderer: T.WebGLRenderer | null = null;
let wbScene: T.Scene | null = null;
let wbCam: T.PerspectiveCamera | null = null;
let wbStage: T.Group | null = null;
let wbGunGroup: T.Group | null = null;
let wbManGroup: T.Group | null = null;
let resizeObserver: ResizeObserver | undefined;
let wbRaf = 0;
let wbYaw = 0;
let wbPitch = 0;
let wbFocus: "both" | "gun" | "soldier" = "both";
let wbGunName = "";

function ensureScene() {
  if (wbRenderer) return;
  wbRenderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  wbRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  wbRenderer.toneMapping = T.ACESFilmicToneMapping;
  wbRenderer.toneMappingExposure = 1.35;

  wbScene = new T.Scene();
  wbCam = new T.PerspectiveCamera(38, 16 / 9, 0.05, 30);
  wbScene.add(new T.HemisphereLight(0xdce8f0, 0x353b36, 1.8));
  const key = new T.DirectionalLight(0xffe7c8, 2.6);
  key.position.set(2.5, 3.8, 3.2);
  const rim = new T.DirectionalLight(0x88b4e6, 1.7);
  rim.position.set(-3, 2.2, -2.5);
  wbScene.add(key, rim);

  wbStage = new T.Group();
  wbScene.add(wbStage);
  wbGunGroup = new T.Group();
  wbManGroup = new T.Group();
  wbStage.add(wbGunGroup, wbManGroup);

  // Subtle dark tactical floor disc under preview stage
  const floor = new T.Mesh(
    new T.CylinderGeometry(1.45, 1.5, 0.03, 36),
    new T.MeshStandardMaterial({
      color: 0x182022,
      roughness: 0.72,
      metalness: 0.25,
    }),
  );
  floor.position.y = -0.015;
  wbStage.add(floor);
}

export function stopWorkbench3D() {
  resizeObserver?.disconnect();
  if (wbRaf) {
    cancelAnimationFrame(wbRaf);
    wbRaf = 0;
  }
}

function updatePreviewModels() {
  if (!wbGunGroup || !wbManGroup || !wbCam) return;
  const gName = wbGunName || primary();
  const asset = arsenal.find((a) => a.name === gName)?.asset ?? "akm";
  const lo = getLoadout(gName);
  const gear = effectiveGear();

  wbGunGroup.clear();
  const wep = buildWeaponObject(asset, lo, gName === "PM");
  const wb = new T.Box3();
  wep.updateMatrixWorld(true);
  wep.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    wb.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
  });
  const wc = wb.getCenter(new T.Vector3());
  const wMax = Math.max(
    wb.getSize(new T.Vector3()).x,
    wb.getSize(new T.Vector3()).y,
    0.35,
  );
  const gScale = (wbFocus === "both" ? 1.23 : 1.05) / wMax;
  wep.scale.setScalar(gScale);
  wep.position.set(-wc.x * gScale, -wc.y * gScale, -wc.z * gScale);
  wbGunGroup.add(wep);

  wbManGroup.clear();
  const soldier = prefab("tactical_soldier");
  attachGearToSoldier(soldier, gear);
  wbManGroup.add(soldier);

  if (wbFocus === "gun") {
    wbGunGroup.visible = true;
    wbManGroup.visible = false;
    wbGunGroup.position.set(0, 0.88, 0);
    wbCam.position.set(0, 0.92, 1.45);
    wbCam.lookAt(0, 0.86, 0);
  } else if (wbFocus === "soldier") {
    wbGunGroup.visible = false;
    wbManGroup.visible = true;
    // Show the very same grip, sleeves and gun assembly as the raid.
    const arms = [armRig(), armRig()];
    const carrier = new T.Group();
    for (const [i, name] of ["armL", "armR"].entries()) {
      soldier.getObjectByName(name)?.removeFromParent();
      soldier.add(arms[i].root);
    }
    soldier.add(carrier);
    wep.scale.setScalar(1);
    holdWeapon(carrier, wep, asset, lo, arms);
    carrier.position.set(-0.112, 1.25, gName === "PM" ? 0.51 : 0.365);
    carrier.rotation.set(0, -1.34, -0.32, "YZX");
    followWeapon(carrier, arms);
    wbManGroup.position.set(0, 0, 0);
    wbCam.position.set(0, 1.05, 3.12);
    wbCam.lookAt(0, 0.95, 0);
  } else {
    wbGunGroup.visible = true;
    wbManGroup.visible = true;
    wbGunGroup.position.set(-0.58, 1, 0);
    wbGunGroup.rotation.y = 0.22;
    wbManGroup.position.set(0.59, 0, 0);
    wbManGroup.rotation.y = -0.22;
    wbCam.position.set(0, 1.02, 3.14);
    wbCam.lookAt(0, 0.92, 0);
  }
}

export function workbenchHtml(activeGunName?: string) {
  wbGunName = activeGunName || wbGunName || primary();
  if (
    !guns.includes(wbGunName) ||
    (wbGunName !== "PM" && !available(wbGunName))
  )
    wbGunName = primary();
  const isEn = currentLang === "en";
  const gName = wbGunName;
  const lo = getLoadout(gName);
  const gear = effectiveGear();
  const wStats = weaponStats(lo);
  const sStats = soldierStats(gear);
  const ownedGuns = Array.from(
    new Set([
      "PM",
      ...save.bag.filter((a) => guns.includes(a.name)).map((a) => a.name),
      ...save.stash.filter((a) => guns.includes(a.name)).map((a) => a.name),
    ]),
  );

  const modSlotHtml = (
    title: string,
    slot: WeaponModSlot,
    mods: typeof MOD_LIST,
  ) => {
    if (!compatibleMod(gName, slot)) return "";
    const cur = lo[slot] ?? "";
    return `<div class="wbGroup"><h4>${title}</h4><div class="wbBtns">
      <button class="wbItem ${!cur ? "on" : ""}" data-mod-slot="${slot}" data-mod-id=""><span>${isEn ? "Default" : "Výchozí"}</span></button>
      ${mods
        .map((m) => {
          const owned = available(m.id);
          const active = cur === m.id;
          return `<button class="wbItem ${active ? "on" : ""} ${owned ? "owned" : ""}" ${!owned && !active ? "disabled" : ""} data-mod-slot="${slot}" data-mod-id="${m.id}" title="${isEn ? m.descEn : m.descCs}">
            ${icon(m.id)}
            <div><b>${isEn ? m.nameEn : m.nameCs}</b><small>${active ? (isEn ? "EQUIPPED" : "NASAZENO") : owned ? (isEn ? "Owned" : "Vlastněno") : "₽ " + m.price.toLocaleString("cs")}</small></div>
          </button>`;
        })
        .join("")}
    </div></div>`;
  };

  const gearSlotHtml = (
    title: string,
    slot: GearSlot,
    items: typeof GEAR_LIST,
    allowEmpty: boolean,
  ) => {
    const cur = gear[slot] ?? "";
    return `<div class="wbGroup"><h4>${title}</h4><div class="wbBtns">
      ${allowEmpty ? `<button class="wbItem ${!cur ? "on" : ""}" data-gear-slot="${slot}" data-gear-id=""><span>${isEn ? "None" : "Bez"}</span></button>` : ""}
      ${items
        .map((g) => {
          const owned = available(g.lootName);
          const active = cur === g.id;
          return `<button class="wbItem ${active ? "on" : ""} ${owned ? "owned" : ""}" ${!owned && !active ? "disabled" : ""} data-gear-slot="${slot}" data-gear-id="${g.id}" title="${isEn ? g.descEn : g.descCs}">
            ${icon(g.id)}
            <div><b>${isEn ? g.nameEn : g.nameCs}</b><small>${active ? (isEn ? "EQUIPPED" : "NASAZENO") : owned ? (isEn ? "Owned" : "Vlastněno") : "₽ " + g.price.toLocaleString("cs")}</small></div>
          </button>`;
        })
        .join("")}
    </div></div>`;
  };

  const totalErgo = Math.max(10, Math.min(100, wStats.ergo + sStats.ergo));
  const recoilControl = Math.round((1 - wStats.recoilMult) * 100);
  const armorPct = Math.round((sStats.armor / 175) * 100);
  const capPct = Math.round(((sStats.cols * sStats.rows) / 48) * 100);

  return `<div class="wbLayout">
    <div class="wbLeft">
      <div class="wbToolbar">
        <div class="wbGuns">${ownedGuns
          .map(
            (gn) =>
              `<button data-wb-gun="${gn}" class="${gn === gName ? "on" : ""}">${icon(gn)}${gn}</button>`,
          )
          .join("")}</div>
        <div class="wbViewModes">
          <button data-wb-focus="both" class="${wbFocus === "both" ? "on" : ""}">${isEn ? "Both" : "Společně"}</button>
          <button data-wb-focus="gun" class="${wbFocus === "gun" ? "on" : ""}">${isEn ? "Weapon" : "Zbraň"}</button>
          <button data-wb-focus="soldier" class="${wbFocus === "soldier" ? "on" : ""}">${isEn ? "Soldier" : "Voják"}</button>
        </div>
      </div>
      <div class="wbViewport" id="wbViewport"><small class="wbHint">${isEn ? "Drag 3D model to inspect" : "Tažením myši otáčejte 3D náhledem"}</small></div>
      <div class="wbStats">
        <div><span>${isEn ? "Ergonomics" : "Ergonomie"}</span><meter max="100" value="${totalErgo}"></meter><b>${totalErgo}</b></div>
        <div><span>${isEn ? "Recoil Reduction" : "Tlumení zpětného rázu"}</span><meter max="65" value="${Math.max(0, recoilControl)}"></meter><b>−${Math.max(0, recoilControl)}%</b></div>
        <div><span>${isEn ? "Total Armor" : "Ochrana celkem"}</span><meter max="100" value="${armorPct}"></meter><b>${sStats.armor}</b></div>
        <div><span>${isEn ? "Backpack Grid" : "Kapacita batohu"}</span><meter max="100" value="${capPct}"></meter><b>${sStats.cols} × ${sStats.rows}</b></div>
      </div>
      <p class="wbFeedback" id="wbFeedback">${isEn ? "Locked parts · buy at Trader or extract from a raid" : "Zamčené díly koupíš u obchodníka nebo přineseš z raidu."}</p>
    </div>
    <div class="wbRight">
      <h3>${isEn ? `WEAPON MODS · ${gName}` : `ÚPRAVA ZBRANĚ · ${gName}`}</h3>
      ${modSlotHtml(
        isEn ? "Red-Dot & Optics" : "Kolimátory a Optiky",
        "optic",
        MOD_LIST.filter((m) => m.slot === "optic"),
      )}
      ${modSlotHtml(
        isEn ? "Foregrip" : "Přední rukojeť",
        "grip",
        MOD_LIST.filter((m) => m.slot === "grip"),
      )}
      ${modSlotHtml(
        isEn ? "Stock" : "Pažba",
        "stock",
        MOD_LIST.filter((m) => m.slot === "stock"),
      )}
      ${modSlotHtml(
        isEn ? "Muzzle" : "Ústí / Tlumič",
        "muzzle",
        MOD_LIST.filter((m) => m.slot === "muzzle"),
      )}
    </div>
    <div class="wbRight wbGear">
      <h3>${isEn ? "MODULAR SOLDIER GEAR" : "VÝSTROJ OPERÁTORA"}</h3>
      ${gearSlotHtml(
        isEn ? "Helmet" : "Helma",
        "helmet",
        GEAR_LIST.filter((g) => g.slot === "helmet"),
        true,
      )}
      ${gearSlotHtml(
        isEn ? "Armor Vest" : "Taktická vesta",
        "vest",
        GEAR_LIST.filter((g) => g.slot === "vest"),
        true,
      )}
      ${gearSlotHtml(
        isEn ? "Backpack" : "Batoh",
        "pack",
        GEAR_LIST.filter((g) => g.slot === "pack"),
        true,
      )}
    </div>
  </div>`;
}

export function bindWorkbench(refresh: () => void) {
  ensureScene();
  const vp = document.getElementById("wbViewport");
  if (!vp || !wbRenderer || !wbScene || !wbCam || !wbStage) return;

  stopWorkbench3D();
  vp.prepend(wbRenderer.domElement);
  updatePreviewModels();
  const render = () => {
    if (!wbGunGroup || !wbManGroup || !wbRenderer || !wbScene || !wbCam) return;
    wbGunGroup.rotation.set(wbPitch, wbYaw + 0.12, 0);
    wbManGroup.rotation.y = wbYaw - (wbFocus === "soldier" ? 0.71 : 0.18);
    wbRenderer.render(wbScene, wbCam);
  };
  const fit = () => {
    const r = vp.getBoundingClientRect();
    if (r.width > 10 && r.height > 10 && wbRenderer && wbCam) {
      wbRenderer.setSize(r.width, r.height, false);
      wbCam.aspect = r.width / r.height;
      const width =
        wbFocus === "both" ? 2.63 : wbFocus === "soldier" ? 2.23 : 1.31;
      const height = wbFocus === "gun" ? 0.86 : 2.15;
      wbCam.position.z =
        Math.max(height, width / wbCam.aspect) /
        (2 * Math.tan((wbCam.fov * Math.PI) / 360));
      wbCam.updateProjectionMatrix();
      render();
    }
  };
  fit();
  resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(vp);

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  vp.onpointerdown = (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    vp.setPointerCapture(e.pointerId);
  };
  vp.onpointermove = (e) => {
    if (!dragging) return;
    wbYaw += (e.clientX - lastX) * 0.01;
    wbPitch = T.MathUtils.clamp(
      wbPitch + (e.clientY - lastY) * 0.006,
      -0.35,
      0.55,
    );
    lastX = e.clientX;
    lastY = e.clientY;
    if (!wbRaf)
      wbRaf = requestAnimationFrame(() => {
        wbRaf = 0;
        render();
      });
  };
  vp.onpointerup = vp.onpointercancel = () => (dragging = false);

  const panels = Array.from(document.querySelectorAll<HTMLElement>(".wbRight"));
  function redraw() {
    const offsets = panels.map((el) => el.scrollTop);
    refresh();
    document
      .querySelectorAll<HTMLElement>(".wbRight")
      .forEach((el, i) => (el.scrollTop = offsets[i]));
  }
  const msg = (s: string) => {
    const el = document.getElementById("wbFeedback");
    if (el) el.textContent = s;
  };

  document.querySelectorAll<HTMLButtonElement>("[data-wb-gun]").forEach(
    (b) =>
      (b.onclick = () => {
        wbGunName = b.dataset.wbGun!;
        if (wbGunName !== "PM" && save.bag.some((i) => i.name === wbGunName)) {
          save.selected = wbGunName;
          persist();
        }
        redraw();
      }),
  );

  document.querySelectorAll<HTMLButtonElement>("[data-wb-focus]").forEach(
    (b) =>
      (b.onclick = () => {
        wbFocus = b.dataset.wbFocus as "both" | "gun" | "soldier";
        redraw();
      }),
  );

  document.querySelectorAll<HTMLButtonElement>("[data-mod-slot]").forEach(
    (b) =>
      (b.onclick = () => {
        const slot = b.dataset.modSlot as WeaponModSlot;
        const modId = b.dataset.modId!;
        const gName = wbGunName || primary();
        if (!setWeaponMod(gName, slot, modId))
          return msg(currentLang === "en" ? "No space" : "Nedostatek místa");
        redraw();
      }),
  );

  document.querySelectorAll<HTMLButtonElement>("[data-gear-slot]").forEach(
    (b) =>
      (b.onclick = () => {
        const slot = b.dataset.gearSlot as GearSlot;
        const gearId = b.dataset.gearId!;
        if (!setEquippedGear(slot, gearId))
          return msg(currentLang === "en" ? "No space" : "Nedostatek místa");
        redraw();
      }),
  );
}
