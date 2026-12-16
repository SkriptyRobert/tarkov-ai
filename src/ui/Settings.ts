import { currentLang, setLanguage, tr, type Lang } from "./I18n";

export const prefs: {
  volume: number;
  sensitivity: number;
  tips: boolean;
  lang: Lang;
} = {
  volume: 65,
  sensitivity: 100,
  tips: true,
  lang: currentLang,
  ...JSON.parse(localStorage.severControls || "{}"),
};

setLanguage(prefs.lang === "en" ? "en" : "cs");

export function settings() {
  return `<div class=options><label>${tr("sound")} <input id=volume type=range min=0 max=100 value="${prefs.volume}"><output>${prefs.volume}%</output></label><label>${tr("sensitivity")} <input id=sensitivity type=range min=25 max=220 value="${prefs.sensitivity}"><output>${prefs.sensitivity}%</output></label><label>${tr("hudTips")} <input id=tips type=checkbox ${prefs.tips ? "checked" : ""}></label><label>${tr("language")} <select id=lang><option value="cs" ${prefs.lang === "cs" ? "selected" : ""}>Čeština</option><option value="en" ${prefs.lang === "en" ? "selected" : ""}>English</option></select></label></div>`;
}

export function bindSettings(onLangChange?: () => void) {
  for (const k of ["volume", "sensitivity", "tips"] as const) {
    const el = document.getElementById(k) as HTMLInputElement | null;
    if (!el) continue;
    el.oninput = () => {
      if (k === "tips") prefs.tips = el.checked;
      else prefs[k] = +el.value;
      if (k === "volume") window.dispatchEvent(new Event("sever-volume"));
      if (el.nextElementSibling)
        el.nextElementSibling.textContent = el.value + "%";
      localStorage.severControls = JSON.stringify(prefs);
    };
  }
  const langEl = document.getElementById("lang") as HTMLSelectElement | null;
  if (langEl) {
    langEl.onchange = () => {
      prefs.lang = langEl.value === "en" ? "en" : "cs";
      setLanguage(prefs.lang);
      localStorage.severControls = JSON.stringify(prefs);
      onLangChange?.();
    };
  }
}

export function helpHtml() {
  if (currentLang === "en") {
    return `<div class=help><div><b>Movement</b><p>WASD · move &nbsp; Shift · sprint<br>C / Ctrl · crouch &nbsp; Space · jump<br>Q / E · lean &nbsp; F · search / interact (hold)</p></div><div><b>Combat &amp; Gear</b><p>LMB / RMB · shoot / aim &nbsp; R · reload<br>1 / 2 · switch weapon &nbsp; B · fire mode<br>H · throw frag grenade &nbsp; T · flashlight &nbsp; N · NVG &nbsp; G · GI</p></div><div><b>Medical &amp; Menus</b><p>4 · stop bleeding (tourniquet)<br>5 · use IFAK medkit &nbsp; 6 · painkillers<br>M · map &nbsp; Tab · backpack &nbsp; Esc · pause</p></div><div><b>Contracts &amp; Extraction</b><p>Power generator in target hall, loot courier case from safe, extract north at green smoke (6 s). Turn in contracts in Hideout → Contracts.</p></div></div>`;
  }
  return `<div class=help><div><b>Pohyb</b><p>WASD · pohyb &nbsp; Shift · sprint<br>C / Ctrl · dřep &nbsp; Mezerník · skok<br>Q / E · náklon &nbsp; F · prohledat / zapnout (držet)</p></div><div><b>Boj a výbava</b><p>LMB / RMB · střelba / míření &nbsp; R · přebít<br>1 / 2 · přepnout zbraň &nbsp; B · režim střelby<br>H · hodit granát &nbsp; T · světlo &nbsp; N · NVG &nbsp; G · GI</p></div><div><b>Zdraví a menu</b><p>4 · zastavit krvácení (škrtidlo)<br>5 · lékárnička IFAK &nbsp; 6 · utišit bolest<br>M · mapa &nbsp; Tab · batoh &nbsp; Esc · pauza</p></div><div><b>Zakázky a evakuace</b><p>V hale zapni generátor, vezmi z trezoru kurýrní kufr a jdi k zelenému kouři na severu (6 s). Splněnou zakázku odevzdej v Úkrytu → Zakázky.</p></div></div>`;
}
