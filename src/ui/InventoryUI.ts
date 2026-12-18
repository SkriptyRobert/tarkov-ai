import { arsenal, thumbnails } from "../gameplay/Arsenal";
import { AMMO_SPECS, getAmmoSpec } from "../gameplay/CombatMath";
import {
  Item,
  label,
  ammoTypes,
  guns,
  size,
  weight,
  fits,
  catalog,
  put,
} from "../gameplay/GridInventory";
import {
  save,
  persist,
  bagCols,
  bagRows,
  getLoadout,
  primary,
  setAmmoPref,
  getAmmoPref,
} from "../gameplay/GameState";
import { WEAPON_MODS, GEAR_DEFS } from "../gameplay/ModularData";
import { bagCapKg, bagHeavyKg, sellFactor } from "../gameplay/HideoutUpgrades";
import { tr, currentLang } from "./I18n";

export function icon(n: string) {
  if (WEAPON_MODS[n]) {
    return `<img draggable="false" alt="" class="thumb" src="./assets/icons/${n}.png">`;
  }
  if (GEAR_DEFS[n]) {
    return `<img draggable="false" alt="" class="thumb" src="./assets/icons/${n}.png">`;
  }
  const modId = Object.keys(WEAPON_MODS).find((k) => n.endsWith(" " + k));
  const thumb = modId
    ? modId
    : AMMO_SPECS[n]
      ? AMMO_SPECS[n].icon
      : thumbnails[ammoTypes.includes(n) ? "AP" : n];
  if (thumb)
    return (
      '<img draggable="false" alt="" class="thumb" src="./assets/icons/' +
      thumb +
      '.png">'
    );
  return "<span>" + label(n) + "</span>";
}
export function itemLabel(n: string) {
  if (WEAPON_MODS[n]) {
    return currentLang === "en" ? WEAPON_MODS[n].nameEn : WEAPON_MODS[n].nameCs;
  }
  if (GEAR_DEFS[n]) {
    return currentLang === "en" ? GEAR_DEFS[n].nameEn : GEAR_DEFS[n].nameCs;
  }
  const modId = Object.keys(WEAPON_MODS).find((k) => n.endsWith(" " + k));
  if (modId) {
    const gun = n.slice(0, n.length - modId.length - 1);
    const modName =
      currentLang === "en"
        ? WEAPON_MODS[modId].nameEn
        : WEAPON_MODS[modId].nameCs;
    return `${gun} · ${modName}`;
  }
  return label(n);
}
export const main = document.querySelector("main")!,
  hud = document.querySelector("aside")!;
function itemMeta(n: string): string {
  const gun = arsenal.find((a) => a.name === n);
  if (gun) {
    return `${currentLang === "en" ? "Ammo" : "Střelivo"}: ${gun.ammo.join(" / ")} · ${gun.cap} ${currentLang === "en" ? "rds" : "ran"}`;
  }
  const spec = AMMO_SPECS[n];
  if (spec) {
    const usedBy = arsenal
      .filter((w) => w.ammo.includes(n))
      .map((w) => w.name)
      .join(", ");
    const tierTxt =
      spec.tier === "flesh"
        ? currentLang === "en"
          ? "Flesh (no armor pen)"
          : "Flesh (bez průrazu)"
        : spec.tier === "ap"
          ? currentLang === "en"
            ? "AP (Lv 2–3 pen)"
            : "AP (průraz Lv 2–3)"
          : currentLang === "en"
            ? "Balanced (Lv 1–2)"
            : "Univerzální (Lv 1–2)";
    return `${tierTxt} · Pen ${spec.pen} · ${spec.hpMult.toFixed(2)}× HP${usedBy ? ` · [${usedBy}]` : ""}`;
  }
  return "";
}

export function grid(bag: boolean, container?: Item[]) {
  let g = container ?? (bag ? save.bag : save.stash),
    cols = bag ? bagCols() : container ? 6 : 10,
    rows = bag ? bagRows() : container ? 6 : 10;
  const capKg = bagCapKg(),
    heavyKg = bagHeavyKg(),
    wKg = weight(g),
    sellRate = sellFactor();
  const sortBtn =
    !bag && !container
      ? `<button id="sortStash" class="sortBtn" title="${currentLang === "en" ? "Auto-sort stash" : "Automaticky seřadit sklad"}">↕ ${tr("sortStash")}</button>`
      : "";
  return `<h3>${container ? tr("lootTitle") : bag ? tr("bagTitle") : tr("stashTitle")} <small>${bag ? `${cols}×${rows} · ${wKg.toFixed(1)}/${capKg} KG` : container ? "6 × 6" : "10 × 10"}</small>${sortBtn}</h3>${bag ? '<div class="load"><div style="width:' + Math.min(100, (wKg / capKg) * 100) + "%;background:" + (wKg > heavyKg ? "#ec7950" : "#a9be93") + '"></div></div>' : ""}<div class="grid" data-grid="${container ? 2 : +bag}" style="--n:${cols};grid-template-rows:repeat(${rows},var(--cell))">${g
    .map((a, i) => {
      let [w, h] = size(a);
      const extra = itemMeta(a.name);
      return `<div data-item="${i}" title="${itemLabel(a.name)}${extra ? " · " + extra : ""} • ₽${Math.floor((catalog[a.name] ?? 500) * sellRate)}" class="item ${a.r ? "vertical" : ""} ${guns.includes(a.name) ? "weapon" : (catalog[a.name] ?? 0) >= 5000 ? "rare" : ""}" style="grid-area:${a.y + 1}/${a.x + 1}/span ${h}/span ${w}">${icon(a.name)}<span>${itemLabel(a.name)}</span></div>`;
    })
    .join("")}</div>`;
}
import { equip } from "../gameplay/WeaponSystem";
import { discard } from "../gameplay/Discard";
export function closeActions() {
  document.querySelector(".actions")?.remove();
  drag?.el.remove();
  drag = undefined;
}
function actions(
  el: HTMLElement,
  g: Item[],
  a: Item,
  raid: boolean,
  refresh: () => void,
  container?: Item[],
) {
  closeActions();
  const b = el.getBoundingClientRect(),
    panel = document.createElement("div");
  panel.className = "actions";
  panel.style.left =
    Math.max(8, Math.min(b.right + 6, innerWidth - 246)) + "px";
  panel.style.top = Math.max(8, Math.min(b.top, innerHeight - 255)) + "px";
  const [w, h] = size(a);
  const canRotate = w !== h;
  const fromContainer = !!(container && g === container);
  const isAmmoBox = g === save.bag && ammoTypes.includes(a.name);
  const targetAmmoGun = isAmmoBox
    ? (arsenal.find(
        (w) => w.name === primary() && w.ammo.includes(a.name),
      )?.name ?? arsenal.find((w) => w.ammo.includes(a.name))?.name)
    : undefined;
  const ammoSelected = !!(
    targetAmmoGun && getAmmoPref(targetAmmoGun) === a.name
  );
  const meta = itemMeta(a.name);
  panel.innerHTML =
    "<h3>" +
    itemLabel(a.name) +
    "<small>" +
    weight([a]).toFixed(1) +
    " kg</small></h3>" +
    (meta ? `<p style="font-size:.76em;opacity:.82;margin:0 0 6px;line-height:1.3">${meta}</p>` : "") +
    (fromContainer ? `<button id="takeItem">${tr("takeItem")}</button>` : "") +
    (targetAmmoGun
      ? `<button id="selectAmmo"${ammoSelected ? " disabled" : ""}>${
          ammoSelected
            ? currentLang === "en"
              ? `✓ Active for ${targetAmmoGun}`
              : `✓ Vybráno pro ${targetAmmoGun}`
            : currentLang === "en"
              ? `Load next (${targetAmmoGun})`
              : `Použít při přebití (${targetAmmoGun})`
        }</button>`
      : "") +
    (g === save.bag && guns.slice(1).includes(a.name)
      ? `<button id="equipMain">${tr("setPrimary")}</button>`
      : "") +
    (canRotate ? `<button id="rotateItem">${tr("rotateItem")}</button>` : "") +
    (raid || fromContainer
      ? ""
      : "<button id=transfer>" +
        (g === save.stash ? tr("toBag") : tr("toStash")) +
        "</button>") +
    (fromContainer
      ? ""
      : "<button id=removeItem>" +
        (raid
          ? tr("dropGround")
          : tr("sellFor") + " " + Math.floor(catalog[a.name] * sellFactor())) +
        "</button>") +
    `<button id=cancel>${tr("close")}</button>`;
  document.body.append(panel);
  panel.onclick = (e) => {
    let k = (e.target as HTMLElement).id;
    if (k === "takeItem") {
      if (!put(save.bag, bagCols(), a.name, bagRows())) {
        (e.target as HTMLElement).textContent = tr("noSpace");
        return;
      }
      g.splice(g.indexOf(a), 1);
      closeActions();
      refresh();
      return;
    }
    if (k === "rotateItem") {
      const idx = g.indexOf(a);
      if (idx < 0) return closeActions();
      const cols = g === save.stash ? 10 : bagCols();
      const rows = g === save.stash ? 10 : bagRows();
      const old = g.splice(idx, 1)[0];
      const rotated = { ...old, r: !old.r };
      if (fits(g, cols, rotated, rows)) g.push(rotated);
      else {
        g.splice(idx, 0, old);
        (e.target as HTMLElement).textContent = tr("noSpace");
        return;
      }
      if (!raid) persist();
      closeActions();
      refresh();
      return;
    }
    if (k === "selectAmmo" && targetAmmoGun) {
      setAmmoPref(targetAmmoGun, a.name);
      closeActions();
      refresh();
      return;
    }
    if (k === "equipMain") {
      save.selected = a.name;
      if (raid) equip();
      if (!raid) persist();
      closeActions();
      refresh();
      return;
    }
    if (k === "cancel") return closeActions();
    if (k === "transfer") {
      if (
        !put(
          g === save.stash ? save.bag : save.stash,
          g === save.stash ? bagCols() : 10,
          a.name,
          g === save.stash ? bagRows() : 10,
        )
      ) {
        panel.querySelector("#transfer")!.textContent = tr("noSpace");
        return;
      }
    } else if (k !== "removeItem") return;
    g.splice(g.indexOf(a), 1);
    if (raid) discard(a.name);
    else if (
      k === "removeItem" &&
      guns.includes(a.name) &&
      ![...save.bag, ...save.stash].some((i) => i.name === a.name)
    ) {
      for (const id of Object.values(getLoadout(a.name)))
        if (!put(save.stash, 10, id)) save.mods.push(id);
      delete save.loadouts?.[a.name];
      save.cash += Math.floor(catalog[a.name] * sellFactor());
      persist();
    } else {
      if (k === "removeItem")
        save.cash += Math.floor(catalog[a.name] * sellFactor());
      persist();
    }
    closeActions();
    refresh();
  };
}
let origin: HTMLElement,
  ox = 0,
  oy = 0;
let drag:
  { a: Item; g: Item[]; el: HTMLElement; x: number; y: number } | undefined;
export function bindGrid(
  raid: boolean,
  refresh: () => void,
  container?: Item[],
) {
  const group = (el: HTMLElement) =>
    el.dataset.grid === "2"
      ? container!
      : el.dataset.grid === "1"
        ? save.bag
        : save.stash;
  main.onpointerdown = (e) => {
    closeActions();
    let el = (e.target as HTMLElement).closest<HTMLElement>(".item");
    if (!el) return;
    let g = group(el.parentElement!),
      a = g[+el.dataset.item!];
    if (container && g === save.bag && e.button === 2) {
      actions(el, g, a, true, refresh);
      return;
    }
    if (container && (e.ctrlKey || e.button === 2)) {
      if (g === container && put(save.bag, bagCols(), a.name, bagRows())) {
        g.splice(g.indexOf(a), 1);
        refresh();
      }
      return;
    }
    origin = el;
    ox = e.clientX;
    oy = e.clientY;
    if (e.button === 2) {
      actions(el, g, a, raid, refresh, container);
      return;
    }
    let ghost = el.cloneNode(true) as HTMLElement;
    document.body.append(ghost);
    ghost.classList.add("ghost");
    drag = { a: { ...a }, g, el: ghost, x: e.clientX, y: e.clientY };
    draw();
  };
  function draw() {
    if (!drag) return;
    let [w, h] = size(drag.a);
    Object.assign(drag.el.style, {
      left: drag.x - 12 + "px",
      top: drag.y - 12 + "px",
      width: "calc(var(--cell)*" + w + ")",
      height: "calc(var(--cell)*" + h + ")",
    });
  }
  main.ondblclick = container
    ? (e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>(
          '[data-grid="2"] .item',
        );
        if (!el) return;
        const idx = +el.dataset.item!;
        if (put(save.bag, bagCols(), container[idx].name, bagRows())) {
          container.splice(idx, 1);
          refresh();
        }
      }
    : null;
  window.onpointermove = (e) => {
    if (drag) {
      drag.x = e.clientX;
      drag.y = e.clientY;
      draw();
    }
  };
  window.onpointerup = (e) => {
    if (!drag) return;
    let { a, g, el } = drag;
    el.remove();
    drag = undefined;
    if (Math.hypot(e.clientX - ox, e.clientY - oy) < 8) {
      let selected = g.find((t) => t.x === a.x && t.y === a.y);
      if (container && g === container) {
        if (e.pointerType === "touch" && selected) {
          if (put(save.bag, bagCols(), selected.name, bagRows())) {
            g.splice(g.indexOf(selected), 1);
            refresh();
          } else {
            actions(origin, g, selected, raid, refresh, container);
          }
        }
        return;
      }
      if (selected) actions(origin, g, selected, raid, refresh, container);
      return;
    }
    let dst = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".grid");
    if (!dst) return;
    let dest = group(dst),
      cols = dest === save.stash ? 10 : dest === save.bag ? bagCols() : 6,
      rows = dest === save.stash ? 10 : dest === save.bag ? bagRows() : 6,
      b = dst.getBoundingClientRect(),
      i = g.findIndex((t) => t.x === a.x && t.y === a.y),
      old = g.splice(i, 1)[0];
    if (dest === container && g !== container) {
      g.splice(i, 0, old);
      return;
    }
    a.x = Math.floor(((e.clientX - b.left) * cols) / b.width);
    a.y = Math.floor(((e.clientY - b.top) * rows) / b.height);
    if (fits(dest, cols, a, rows)) dest.push(a);
    else if (dest !== g && put(dest, cols, a.name, rows)) {
    } else g.push(old);
    if (!raid) persist();
    refresh();
  };
  window.onkeyup = (e) => {
    if (e.code === "KeyR" && drag) {
      drag.a.r = !drag.a.r;
      draw();
    }
  };
}
