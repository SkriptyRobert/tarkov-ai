import { wagons } from "../world/Railway";
import { sites } from "../world/Sites";
import { contract } from "../gameplay/Contracts";
import { blocks, roads } from "../world/District";
import { exits } from "../world/MapBuilder";
import { p, player } from "../gameplay/PlayerController";
import { currentLang, exitName, siteLabel, targetLabel, tr } from "./I18n";

export function mapView() {
  const rect = (x: number, z: number, w: number, h: number, c: string) =>
    `<rect x="${x - w / 2}" y="${z - h / 2}" width="${w}" height="${h}" fill="${c}"/>`;
  const label = (x: number, z: number, t: string, c = "#f7e7c7") =>
    `<text x="${x}" y="${z}" text-anchor="middle" fill="${c}" font-size="3.1" font-family="Arial" font-weight="bold" stroke="#142227" stroke-width=".92" paint-order="stroke">${t}</text>`;
  const en = currentLang === "en";
  return `<h3>${tr("mapTitle")} <small>200 × 200 m</small></h3><svg class=mapview viewBox="-101 -101 202 202">
<defs><pattern id=mesh width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#465b55" stroke-width=".26"/></pattern></defs>
${rect(0, 0, 200, 200, "#21342f")}${rect(0, 0, 200, 200, "url(#mesh)")}
${rect(0, 0, 16, 197, "#475354")}${roads.map(([x, z, w, h]) => rect(x, z, w, h, "#475354")).join("")}
${rect(0, -73.5, 194, 3, "#728181")}${wagons.map(([x, k]) => rect(x, -73.5, 13, 3, k === "tank" ? "#c5c6b8" : "#b2734a")).join("")}
${sites.map((s, i) => rect(s.x, s.z, 22, 16, i === contract() ? "#a56b26" : s.paint) + label(s.x, s.z + 1, siteLabel(s.name).toUpperCase()) + (i === contract() ? label(s.x, s.z - 10, tr("mapContract"), "#ffd581") : "")).join("")}
${blocks.map(([x, z, n]) => rect(x, z, 16, 12, "#786952") + label(x, z + 1, targetLabel(n))).join("")}
${rect(0, -9, 24, 54, "#826445") + rect(0, 26, 24, 16, "#554838") + label(0, 1, "ЦЕХ 04") + label(0, -13, en ? "OFFICE ↑" : "KANCELÁŘ ↑") + label(-6, 57, en ? "CUSTOMS" : "VRÁTNICE") + label(0, -27, en ? "BASEMENT ↓" : "SUTERÉN ↓") + label(0, 27, en ? "YARD" : "DVŮR") + rect(-14, 49, 20, 16, "#826445") + label(-14, 50, en ? "FUEL" : "PUMPA") + rect(36, 24, 8, 16, "#92643c") + label(36, 26, en ? "BUNKER" : "BUNKR")}
${exits.map((e, i) => (e.visible ? rect(e.position.x, -80, 9, 6, "#49b182") + label(e.position.x, -86, exitName(i).toUpperCase(), "#82ffc5") : "")).join("")}
<g transform="translate(${p.x} ${p.z}) rotate(${(-player.yaw * 180) / Math.PI})"><circle r="4" fill="#121a1c"/><path d="M0 -5L3 3L0 2L-3 3Z" fill="#ffb64b"/></g>
${label(90, -90, "↑ N")}</svg><p>${tr("mapLegend")}</p>`;
}
