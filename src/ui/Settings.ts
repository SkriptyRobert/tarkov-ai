export const prefs = {
  volume: 65,
  sensitivity: 100,
  tips: true,
  ...JSON.parse(localStorage.severControls || "{}"),
};
export function settings() {
  return `<div class=options><label>Zvuk <input id=volume type=range min=0 max=100 value="${prefs.volume}"><output>${prefs.volume}%</output></label><label>Citlivost myši <input id=sensitivity type=range min=25 max=220 value="${prefs.sensitivity}"><output>${prefs.sensitivity}%</output></label><label>Tipy na HUD <input id=tips type=checkbox ${prefs.tips ? "checked" : ""}></label></div>`;
}
export function bindSettings() {
  for (let k of ["volume", "sensitivity", "tips"]) {
    let el = document.getElementById(k) as HTMLInputElement;
    el.oninput = () => {
      prefs[k] = k === "tips" ? el.checked : +el.value;
      if (k === "volume") window.dispatchEvent(new Event("sever-volume"));
      if (el.nextElementSibling)
        el.nextElementSibling.textContent = el.value + "%";
      localStorage.severControls = JSON.stringify(prefs);
    };
  }
}
export const help = `<div class=help><div><b>Pohyb</b><p>WASD · pohyb &nbsp; Shift · sprint<br>C / Ctrl · dřep &nbsp; Mezerník · skok<br>Q / E · náklon &nbsp; F · prohledat (držet)</p></div><div><b>Výbava</b><p>Myš · střelba / míření &nbsp; R · přebít<br>1 / 2 · přepnout &nbsp; B · režim &nbsp; H · granát<br>G · GI &nbsp; T · světlo &nbsp; N · noční vidění</p></div><div><b>Zdraví</b><p>4 · zastavit krvácení<br>5 · lékárnička &nbsp; 6 · utišit bolest<br>M · mapa &nbsp; Tab · batoh &nbsp; Esc · pauza</p></div><div><b>Jak se vrátit</b><p>Jdi na sever k zelenému kouři.<br>Vydrž 6 s v zóně. Při smrti ztratíš<br>jen věci, které máš s sebou.</p></div></div>`;
