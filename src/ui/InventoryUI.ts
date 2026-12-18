import { thumbnails } from "../gameplay/Arsenal";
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
import { save, persist } from "../gameplay/GameState";
import { bagCapKg, bagHeavyKg, sellFactor } from "../gameplay/HideoutUpgrades";
import { tr } from "./I18n";
const modThumb: Record<string, string> = {
  Optic: "att_optic",
  Suppressor: "att_suppressor",
  Foregrip: "att_grip",
  Laser: "att_laser",
  Extended: "ammo_box",
};
export function icon(n: string) {
  const modKey = Object.keys(modThumb).find((k) => n.endsWith(" " + k));
  const thumb = modKey
    ? modThumb[modKey]
    : thumbnails[ammoTypes.includes(n) ? "AP" : n];
  if (thumb)
    return (
      '<img draggable="false" alt="" class="thumb" src="./assets/icons/' +
      thumb +
      '.png">'
    );
  return "<span>" + label(n) + "</span>";
}
export const main = document.querySelector("main")!,
  hud = document.querySelector("aside")!;
export function grid(bag: boolean, container?: Item[]) {
  let g = container ?? (bag ? save.bag : save.stash),
    n = bag || container ? 6 : 10;
  const capKg = bagCapKg(),
    heavyKg = bagHeavyKg(),
    wKg = weight(g),
    sellRate = sellFactor();
  return `<h3>${container ? tr("lootTitle") : bag ? tr("bagTitle") : tr("stashTitle")} <small>${bag ? wKg.toFixed(1) + " / " + capKg + " KG" : container ? "6 × 6" : "10 × 10"}</small></h3>${bag ? '<div class="load"><div style="width:' + Math.min(100, (wKg / capKg) * 100) + "%;background:" + (wKg > heavyKg ? "#ec7950" : "#a9be93") + '"></div></div>' : ""}<div class="grid" data-grid="${container ? 2 : +bag}" style="--n:${n}">${g
    .map((a, i) => {
      let [w, h] = size(a);
      return `<div data-item="${i}" title="${label(a.name)} • ₽${Math.floor(catalog[a.name] * sellRate)}" class="item ${a.r ? "vertical" : ""} ${guns.includes(a.name) ? "weapon" : catalog[a.name] >= 5000 ? "rare" : ""}" style="grid-area:${a.y + 1}/${a.x + 1}/span ${h}/span ${w}">${icon(a.name)}<span>${label(a.name)}</span></div>`;
    })
    .join("")}</div>`;
}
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
  panel.style.left = Math.max(8, Math.min(b.right + 6, innerWidth - 246)) + "px";
  panel.style.top = Math.max(8, Math.min(b.top, innerHeight - 255)) + "px";
  const [w, h] = size(a);
  const canRotate = w !== h;
  const fromContainer = !!(container && g === container);
  panel.innerHTML =
    "<h3>" +
    label(a.name) +
    "<small>" +
    weight([a]).toFixed(1) +
    " kg</small></h3>" +
    (fromContainer ? `<button id="takeItem">${tr("takeItem")}</button>` : "") +
    (!raid && g === save.bag && guns.slice(1).includes(a.name)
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
      if (!put(save.bag, 6, a.name)) {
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
      const cap = g === save.stash ? 10 : 6;
      const old = g.splice(idx, 1)[0];
      const rotated = { ...old, r: !old.r };
      if (fits(g, cap, rotated)) g.push(rotated);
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
    if (k === "equipMain") {
      save.selected = a.name;
      persist();
      closeActions();
      refresh();
      return;
    }
    if (k === "cancel") return closeActions();
    if (k === "transfer") {
      if (
        !put(
          g === save.stash ? save.bag : save.stash,
          g === save.stash ? 6 : 10,
          a.name,
        )
      ) {
        panel.querySelector("#transfer")!.textContent = tr("noSpace");
        return;
      }
    } else if (k !== "removeItem") return;
    g.splice(g.indexOf(a), 1);
    if (raid) discard(a.name);
    else {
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
      if (g === container && put(save.bag, 6, a.name)) {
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
        if (put(save.bag, 6, container[idx].name)) {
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
          if (put(save.bag, 6, selected.name)) {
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
      n = dest === save.stash ? 10 : 6,
      b = dst.getBoundingClientRect(),
      i = g.findIndex((t) => t.x === a.x && t.y === a.y),
      old = g.splice(i, 1)[0];
    if (dest === container && g !== container) {
      g.splice(i, 0, old);
      return;
    }
    a.x = Math.floor(((e.clientX - b.left) * n) / b.width);
    a.y = Math.floor(((e.clientY - b.top) * n) / b.height);
    if (fits(dest, n, a)) dest.push(a);
    else if (dest !== g && put(dest, n, a.name)) {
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
