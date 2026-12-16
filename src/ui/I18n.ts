export type Lang = "cs" | "en";

const stored = (() => {
  try {
    return JSON.parse(localStorage.severControls || "{}") as { lang?: Lang };
  } catch {
    return {};
  }
})();

export let currentLang: Lang = stored.lang === "en" ? "en" : "cs";

export function setLanguage(lang: Lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
}

document.documentElement.lang = currentLang;

const dict = {
  // Title / Main Menu
  stationBanner: {
    cs: "KARSK &nbsp; / &nbsp; CELNÍ AREÁL",
    en: "KARSK &nbsp; / &nbsp; CUSTOMS YARD",
  },
  sectorTag: {
    cs: "SLÉVÁRNA &nbsp; // &nbsp; SEKTOR 04",
    en: "FOUNDRY &nbsp; // &nbsp; SECTOR 04",
  },
  play: { cs: "HRÁT", en: "PLAY" },
  hideoutTag: { cs: "ÚKRYT &nbsp; ↗", en: "HIDEOUT &nbsp; ↗" },
  settingsBtn: { cs: "NASTAVENÍ", en: "SETTINGS" },
  controlsBtn: { cs: "OVLÁDÁNÍ", en: "CONTROLS" },
  settingsTitle: { cs: "Nastavení", en: "Settings" },
  controlsTitle: { cs: "Ovládání", en: "Controls" },
  backMain: { cs: "← Hlavní menu", en: "← Main menu" },
  mainMenuFoot: {
    cs: "HLAVNÍ MENU <span>04 &nbsp; / &nbsp; NAKLÁDACÍ DVŮR</span>",
    en: "MAIN MENU <span>04 &nbsp; / &nbsp; LOADING YARD</span>",
  },
  graphics: { cs: "Grafika", en: "Graphics" },
  high: { cs: "Vysoká", en: "High" },
  medium: { cs: "Střední", en: "Medium" },

  // Settings & Controls
  sound: { cs: "Zvuk", en: "Volume" },
  sensitivity: { cs: "Citlivost myši", en: "Mouse sensitivity" },
  hudTips: { cs: "Tipy na HUD", en: "HUD tips" },
  language: { cs: "Jazyk / Language", en: "Language / Jazyk" },
  settingsAndControls: {
    cs: "Nastavení a ovládání",
    en: "Settings & controls",
  },
  close: { cs: "Zavřít", en: "Close" },
  back: { cs: "Zpět", en: "Back" },

  // Hideout
  hideoutTitle: { cs: "ÚKRYT", en: "HIDEOUT" },
  contracts: { cs: "Zakázky", en: "Contracts" },
  readyShort: { cs: "odevzdat", en: "turn in" },
  clickItemHint: {
    cs: "<b>Klikni na věc</b> → přesunout nebo prodat",
    en: "<b>Click item</b> → move or sell",
  },
  primarySidearm: { cs: "HLAVNÍ / ZÁLOŽNÍ", en: "PRIMARY / SIDEARM" },
  noArmor: { cs: "Bez vesty", en: "No armor" },
  medsCount: { cs: "Léčení", en: "Meds" },
  ammoCount: { cs: "Munice", en: "Ammo" },
  fragsCount: { cs: "Granáty", en: "Frags" },
  bagHint: {
    cs: "Přetáhni sem výbavu ze skladu.<br>R při tažení otočí předmět.<br>Nouzová výbava · PM a škrtidlo · H v raidu hodí granát.",
    en: "Drag gear here from stash.<br>Press R while dragging to rotate.<br>Emergency kit · PM & tourniquet · Press H in raid to throw frag.",
  },
  defaultBanner: {
    cs: "KARSK  /  PRŮMYSLOVÝ AREÁL",
    en: "KARSK  /  INDUSTRIAL YARD",
  },
  footerMission: {
    cs: "Vynes kurýrní kufr za {reward} ₽ &nbsp; / &nbsp; M · mapa &nbsp; / &nbsp; H · granát",
    en: "Extract courier case for {reward} ₽ &nbsp; / &nbsp; M · map &nbsp; / &nbsp; H · frag",
  },
  deploy: { cs: "NASADIT DO RAIDU &nbsp; ↗", en: "DEPLOY TO RAID &nbsp; ↗" },
  turnInBtn: {
    cs: "✓ Odevzdat zakázku (+{reward} ₽)",
    en: "✓ Turn in contract (+{reward} ₽)",
  },
  contractTurnedIn: {
    cs: "ZAKÁZKA ODEVZDÁNA  •  +{reward} ₽",
    en: "CONTRACT TURNED IN  •  +{reward} ₽",
  },

  // Contracts Modal
  courierService: {
    cs: "KARSK &nbsp; / &nbsp; KURÝRNÍ SLUŽBA",
    en: "KARSK &nbsp; / &nbsp; COURIER SERVICE",
  },
  chooseContract: { cs: "Zakázky a odevzdání", en: "Contracts & Turn-In" },
  contractsDesc: {
    cs: "1. Vyber zakázku a v raidu zapni generátor v cílové hale.<br>2. Otevři trezor, vezmi <b>Kurýrní kufr</b> a evakuuj na sever.<br>3. Po návratu odevzdej splněnou zakázku zde v menu pro výplatu.",
    en: "1. Select a contract and power the generator inside the target hall.<br>2. Loot the <b>Courier case</b> from the safe and extract north.<br>3. Turn in completed contracts right here in the menu for your payout.",
  },
  statusActive: { cs: "AKTIVNÍ", en: "ACTIVE" },
  statusReady: {
    cs: "SPLNĚNO — PŘIPRAVENO K ODEVZDÁNÍ",
    en: "COMPLETED — READY TO TURN IN",
  },
  completedTimes: { cs: "Splněno", en: "Completed" },

  // Trader & Inventory
  trader: { cs: "OBCHODNÍK", en: "TRADER" },
  forGun: { cs: "PRO", en: "FOR" },
  buyToStash: { cs: "NÁKUP → SKLAD", en: "BUY → STASH" },
  equipped: { cs: "NASAZENO", en: "EQUIPPED" },
  barter: { cs: "Směnit", en: "Barter" },
  barterOk: { cs: "✓ Směna dokončena", en: "✓ Barter completed" },
  barterFail: {
    cs: "Chybí předměty nebo místo ve skladu",
    en: "Missing items or stash is full",
  },
  stashFull: { cs: "Sklad je plný", en: "Stash is full" },
  oneMag: { cs: "1 zásobník", en: "1 magazine" },
  permMod: { cs: "Trvalé vylepšení", en: "Permanent upgrade" },
  barterHint: {
    cs: "Směňuješ věci ze skladu. ◆ značí potřebný počet splněných zakázek.",
    en: "Trades items from your stash. ◆ marks required completed contracts.",
  },
  modsHint: {
    cs: "Doplňky se nasadí automaticky na hlavní zbraň z batohu.",
    en: "Attachments auto-equip onto your primary weapon in the backpack.",
  },
  ammoHint: {
    cs: "Základní munici dostaneš zdarma. Další balíčky se spotřebují při přebití.",
    en: "Base ammo is free. Extra packs are consumed on reload.",
  },
  buyHint: {
    cs: "Kliknutím na řádek koupíš předmět do skladu.",
    en: "Click a row to purchase an item into your stash.",
  },
  lootTitle: { cs: "OBSAH", en: "LOOT" },
  bagTitle: { cs: "BATOH", en: "BACKPACK" },
  stashTitle: { cs: "SKLAD", en: "STASH" },
  setPrimary: { cs: "Nastavit jako hlavní", en: "Set as primary" },
  toBag: { cs: "Přidat do batohu", en: "Move to backpack" },
  toStash: { cs: "Vrátit do skladu", en: "Move to stash" },
  noSpace: { cs: "Není místo", en: "No space" },
  dropGround: { cs: "Vyhodit na zem", en: "Drop on ground" },
  sellFor: { cs: "Prodat za ₽", en: "Sell for ₽" },

  // Raid / Pause / Loot / HUD
  bodyPrefix: { cs: "Tělo • ", en: "Body • " },
  closeTab: { cs: "Zavřít &nbsp; [Tab]", en: "Close &nbsp; [Tab]" },
  lootHint: {
    cs: "Ctrl + klik nebo dvojklik pro přesun do batohu",
    en: "Ctrl + click or double-click to move into backpack",
  },
  pause: { cs: "Pauza", en: "Pause" },
  leaveRaid: { cs: "Opustit výpravu", en: "Abandon raid" },
  resume: { cs: "Pokračovat", en: "Resume" },
  packHint: {
    cs: "Klikni na věc → Vyhodit na zem<br>Přetáhni pro přesun • R otočit • Tab zpět",
    en: "Click item → Drop on ground<br>Drag to move • R rotate • Tab back",
  },
  closeMap: { cs: "M · Zavřít mapu", en: "M · Close map" },
  activateMouse: { cs: "Kliknutím aktivuj myš", en: "Click to lock mouse" },
  missingNvg: { cs: "Chybí noční vidění", en: "No NVG equipped" },
  giOn: { cs: "GI zapnuto", en: "GI enabled" },
  giOff: { cs: "GI vypnuto", en: "GI disabled" },
  evacWin: {
    cs: "EVAKUACE  /  KOŘIST ULOŽENA",
    en: "EXTRACTED  /  LOOT SECURED",
  },
  evacReady: {
    cs: "  •  KURÝRNÍ KUFR ZÍSKÁN — ODEVZDEJ V ZAKÁZKÁCH",
    en: "  •  COURIER CASE SECURED — TURN IN UNDER CONTRACTS",
  },
  evacDone: {
    cs: "  •  ZAKÁZKA SPLNĚNA +{reward} ₽",
    en: "  •  CONTRACT COMPLETED +{reward} ₽",
  },
  kia: {
    cs: "SMRT  /  VÝBAVA ZTRACENA",
    en: "KIA  /  GEAR LOST",
  },
  evacHud: { cs: "EVAKUACE", en: "EXTRACTING" },
  evacNorth: { cs: "EVAKUACE  /  SEVER", en: "EXTRACTION  /  NORTH" },
  holdF: { cs: "Drž [F]  •  ", en: "Hold [F]  •  " },
  healing: { cs: "LÉČBA", en: "HEALING" },
  reloading: { cs: "PŘEBÍJENÍ", en: "RELOADING" },
  bleed: { cs: "KRVÁCENÍ ", en: "BLEEDING " },
  pain: { cs: "ZLOMENINA", en: "FRACTURE" },
  hudBarHint: {
    cs: "TAB &nbsp; BATOH &nbsp; / &nbsp; ESC &nbsp; MENU",
    en: "TAB &nbsp; BACKPACK &nbsp; / &nbsp; ESC &nbsp; MENU",
  },
  hudTipsLine1: {
    cs: "M · Mapa &nbsp; F · Prohledat &nbsp; H · Granát ({frags}) &nbsp; R · Přebít &nbsp; B · Režim",
    en: "M · Map &nbsp; F · Loot &nbsp; H · Frag ({frags}) &nbsp; R · Reload &nbsp; B · Mode",
  },
  hudTipsLine2: {
    cs: "4 · Krvácení &nbsp; 5 · Léčba &nbsp; 6 · Bolest &nbsp; T · Světlo &nbsp; N · NVG &nbsp; C · Dřep",
    en: "4 · Bleed &nbsp; 5 · Heal &nbsp; 6 · Pain &nbsp; T · Light &nbsp; N · NVG &nbsp; C · Crouch",
  },
  fragBadge: { cs: "H · Granát", en: "H · Frag" },
  takeItem: { cs: "Vzít do batohu", en: "Take to bag" },
  rotateItem: { cs: "Otočit (90°)", en: "Rotate (90°)" },
  touchFire: { cs: "PAL", en: "FIRE" },
  touchAim: { cs: "MÍŘIT", en: "AIM" },
  touchInteract: { cs: "DRŽET", en: "HOLD" },
  touchHeal: { cs: "LÉČIT", en: "HEAL" },
  touchSprint: { cs: "SPRINT", en: "SPRINT" },
  loadError: {
    cs: "Chyba při načítání areálu • ",
    en: "Failed to load zone • ",
  },

  // Map
  mapTitle: { cs: "KARSK  /  MAPA", en: "KARSK  /  MAP" },
  mapContract: { cs: "◆ ZAKÁZKA", en: "◆ CONTRACT" },
  mapLegend: {
    cs: "<b>▲ Tvoje poloha</b> &nbsp; Zelená • aktivní evakuace",
    en: "<b>▲ Your position</b> &nbsp; Green • active extract",
  },

  // Contracts runtime
  powerRestored: {
    cs: "Proud obnoven • trezor je v zadní části haly",
    en: "Power restored • safe is at the back of the hall",
  },
  powerFirst: {
    cs: "Nejdřív zapni generátor v této hale",
    en: "Turn on the generator in this hall first",
  },
  objTurnInMenu: {
    cs: "Odevzdej zakázku v menu Úkryt",
    en: "Turn in completed contract in Hideout menu",
  },
  objExtractCase: {
    cs: "Vynes kufr do evakuační zóny",
    en: "Carry the case to the extraction zone",
  },
  objLootSafe: {
    cs: "Vezmi kufr z trezoru",
    en: "Take the courier case from the safe",
  },
  objPowerGen: {
    cs: "Zapni generátor a otevři trezor",
    en: "Power the generator and open the safe",
  },
  needOfficeKey: {
    cs: "Potřebuješ klíč od kanceláře",
    en: "You need the Office key",
  },
  officeUnlocked: {
    cs: "Kancelář odemčena",
    en: "Office unlocked",
  },
} as const;

export type DictKey = keyof typeof dict;

export function tr(key: DictKey, vars?: Record<string, string | number>): string {
  let s: string = dict[key][currentLang];
  if (vars)
    for (const [k, v] of Object.entries(vars))
      s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function exitName(i: number): string {
  return currentLang === "en"
    ? ["Forest", "North Gate", "Railyard"][i]
    : ["Les", "Severní brána", "Kolejiště"][i];
}

export function siteLabel(name: string): string {
  if (currentLang === "cs") return name;
  return (
    (
      {
        Rozvodna: "Substation",
        Strojírna: "Machine Shop",
        Radiostanice: "Radio Station",
      } as Record<string, string>
    )[name] ?? name
  );
}

export function targetLabel(name: string): string {
  if (currentLang === "cs") return name;
  const map: Record<string, string> = {
    "Kancelář předáka": "Foreman's Office",
    "Vojenský trezor": "Military Safe",
    "Vojenská bedna": "Military Crate",
    "Sportovní taška": "Duffel Bag",
    "Kufr s nářadím": "Toolbox",
    "Lékařský kufr": "Med Case",
    "Motorový prostor": "Engine Bay",
    "Zavazadlový prostor": "Trunk",
    Bunda: "Jacket",
    "Prohledat Scava": "Loot Scav",
    "Prohledat předáka": "Loot Foreman",
    "Prohledat strážného": "Loot Guard",
    Generátor: "Generator",
    Trezor: "Safe",
    OŠETŘOVNA: "INFIRMARY",
    UBYTOVNA: "BARRACKS",
    DISPEČINK: "DISPATCH",
    CELNICE: "CUSTOMS",
    SERVIS: "SERVICE BAY",
    ELEKTRO: "ELECTRICAL",
    KOTELNA: "BOILER HOUSE",
    DÍLNY: "WORKSHOPS",
    ARCHIV: "ARCHIVE",
    EXPEDICE: "SHIPPING",
  };
  if (map[name]) return map[name];
  if (name.startsWith("Generátor")) return name.replace("Generátor", "Generator");
  if (name.startsWith("Trezor")) return name.replace("Trezor", "Safe");
  return name;
}
