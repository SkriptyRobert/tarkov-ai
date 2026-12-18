# Changelog

Všechny významné změny v projektu **Sever 17 · Slévárna** se zaznamenávají do tohoto souboru.
Každá větev musí před sloučením (MR) do `main` obsahovat záznam změn v sekci `[Unreleased]`.

---

## [Unreleased]

---

## [0.6.0] - 2026-12-18

### Technické
- Veřejné repozitářové dokumenty v angličtině (`README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `FOUNDRY.md`), `LICENSE` (MIT) a metadata v `package.json`.

### Přidáno
- **3zónové hitboxy a oddělená výdrž zbroje (`CombatMath.ts`, `Ballistics.ts`, `MedicalSystem.ts`, `EnemyAI.ts`)**: samostatné zásahové zóny **hlava/helma (`2.2×`)**, **trup/vesta (`1.0×`)** a **nechráněné končetiny (`0.7×`)** s výpočtem penetrace vs. efektivní třídy zbroje a degradací výdrže pro hráče i všechny AI (včetně **Altynu** a **Heavy Armor** u Předáka).
- **3 úrovně munice a vlastní ikony (`Arsenal.ts`, `GridInventory.ts`, `InventoryUI.ts`, `ammo_{flesh,balanced,ap}.glb`)**: každá ráže má munici **Flesh** (nízká penetrace, vysoké poškození těla / broky), **Balanced** (univerzální / jednotná střela pro M870) a **AP** (průbojná), s výběrem aktivní munice v batohu a novými barevně rozlišenými 3D modely i ikonami krabiček.
- **Trvalá výdrž a opravy zbroje (`GameState.ts`, `FieldEquipment.ts`, `HideoutUI.ts`)**: poškození helmy a vesty se přenáší z raidu do Úkrytu s možností opravy za rubly.
- **Odměny za eliminaci při extrakci (`Contracts.ts`)**: vyplacení bonusu za eliminované Scavy (`750 ₽`), Strážné (`1 800 ₽`) a Předáka (`8 500 ₽`) při úspěšné evakuaci.

### Vylepšeno
- **Nižší šance na krvácení (`MedicalSystem.ts`)**: snížena pravděpodobnost vyvolání krvácení po zásahu (hlava při průstřelu `25 %` → `12 %`, končetiny `30 %` → `14 %`, trup `24 % / 10 %` → `11 % / 2 %`), aby nebylo nutné používat turniket po každé krátké přestřelce.
- **Vyvážení obtížnosti Scavů a Strážných (~55 % na stupnici) (`BossAI.ts`, `EnemyAI.ts`)**: zmírněna přesnost (`0.24` / `0.29`), základní poškození (`26` / `30`), první výstřel v dávce (`0.62`), krycí střelba za běhu (`< 16 m`) a podíl `BP` munice u Strážných (`15 %`); Boss Předák i mobilní režim zůstávají beze změny.
- **Popisy zbraní, detailní info u munice a tlačítko Seřadit ve skladu (`TraderUI.ts`, `WorkbenchUI.ts`, `InventoryUI.ts`, `GridInventory.ts`)**: u každé zbraně v obchodě, dílně i batohu/skladu se nyní zobrazuje její kompatibilní střelivo; u nábojů jsou popsané penetrace, účinek i kompatibilní zbraně; v hlavičce skladu přibylo tlačítko **↕ Seřadit** pro automatické srovnání předmětů.
- **Původní obtížnost pro mobilní/dotykové ovládání (`BossAI.ts`, `EnemyAI.ts`)**: při hraní na telefonu (`isTouchMode()`) se automaticky aktivují mírnější profily Scavů, Strážných i Bosse (nižší dmg, kratší dávky, delší pauzy i reakce a méně agresivní přesuny), aby šlo hru pohodlně ovládat dotykem.
- **Nebezpečnost AI Scavů a Strážných (`BossAI.ts`, `EnemyAI.ts`)**: zvýšena kadence, velikost dávek (`4–5` ran), přesnost i základní poškození (`32` / `35` dmg s municí `Balanced` a občasným `AP` u Strážných); Scavové při přesunu do krytu vracejí krycí palbu a rychleji zahajují boj.
- **AI stavový automat a Boss Předák (`BossAI.ts`, `EnemyAI.ts`)**: přidány taktiky **`RETREAT`** a **`HEAL`** za krytem při poklesu HP, doplnění zásobníku po přebití, reálný zvuk zbraně podle výbavy AI a agresivnější Předák (`240 HP`, vyšší přesnost i dávky, rádiové varování před útokem, spravedlivá reakční prodleva a vyváženější tabulka kořisti).
- **Ekonomické vyvážení (`GridInventory.ts`, `ModularData.ts`, `Sites.ts`)**: upraveny ceny léčení, zbrojí Lv 1–3 i průbojné munice oproti zvýšeným odměnám za zakázky a noční bonus (`+4 000 ₽`).

---

## [0.5.1] - 2026-12-18

### Opraveno
- **Sklíčko u `2× Prism` a výzbroj bosse Předáka (`WeaponSystem.ts`, `EnemyAI.ts`, `Patrols.ts`)**: průměr průhledového sklíčka u `2× Prism` zvětšen tak, aby přiléhalo až k černému okraji tubusu bez vnitřní kruhové hrany; opraven index výzbroje bosse **Předáka** (`Vulkán` + `Armor III` + `Helma Altyn`).
- **Optika `2× Prism` (`optic_2x_prism.glb`, `AssetManager.ts`, `WeaponSystem.ts`)**: odstraněno Z-fighting problikávání uvnitř tubusu, zvětšen průměr průhledu, opravena poloha oka (eye relief) i matný černý vnitřek bez vlnité kovové textury a sjednoceno čisté antireflexní sklo objektivu bez čelního zásahu montáže.
- **Plovoucí artefakt na `VSS` (`night.glb`)**: odstraněny zbloudilé oddělené plošky nad závěrem a zadní hledí je usazeno přímo na pouzdro závěru.
- **Optiky `4× ACOG` a `1–6× LPVO`**: sjednocená geometrie bez překrývajících se stěn v dutině a matný černý vnitřek.

### Vylepšeno
- **Náhodné spawny bosse Předáka (`Patrols.ts`)**: Předák se strážnými se v každém raidu náhodně objevuje v jednom ze tří sektorů — **v hale**, **v podzemí pod halou** nebo **v bunkru** — a vyhrazená zóna mu nekonfliktně patří bez překryvu s okolními Scavy.
- **Přepracované 3D modely a ikony pro granát, IFAK a škrtidlo**: nové detailní modely a vyrenderované inventářové ikony pro **tříštivý granát (`frag_grenade.glb`)**, taktické pouzdro **IFAK (`ifak_medkit.glb`)** se zipem, MOLLE vazbou a 3D křížem a bojové škrtidlo **CAT Gen7 (`tourniquet.glb`)** s kovovým vratidlem a červeným páskem TIME.

---

## [0.5.0] - 2026-12-18

### Opraveno
- Zeštíhlená ramena pod animovanými rukávy, kompaktnější MP5 s novým úchopem a souvislé předpažbí M4A1.
- Ramenní díly bundy zůstávají na trupu při výměně paží v dílně a v raidu.
- Opravená poloha zásobníků Struny a MP5, usazení lišt a osa míření. SVD bez optiky používá mechanická mířidla. Optika 2× má opravenou výšku záměrného bodu.
- Batohy Sling, Assault a Raid mají nové zádové panely a velikosti podle postavy. Uchycení zohledňuje vestu. Odstraněny volné smyčky mezi batohem a zády.
- PM používá nízký kompaktní kolimátor. Nekompatibilní optika ze staré sestavy se vrátí do skladu nebo rezervy. Stejná omezení platí v obchodě, dílně a raidu.

### Vylepšeno
- Nové modely MP5, M4A1, Vulkánu a všech tří výměnných pažeb včetně ikon. Jemnější struktura kovu a polymeru, tlumené dřevo a větší průhled kolimátorů při míření.
- Sdílené vrcholy mimo UV švy, sloučené modely zbraní vzdálených protivníků a omezení výpočtů animací mimo dohled.
- Deset dlouhých zbraní má samostatná průhledová mířidla, která se skryjí po nasazení optiky. PM používá vlastní osu hledí a mušky. Duté optiky 2×, 4× a 1–6× mají průhledné čočky.
- Nové textury černěného kovu, polymeru a ořechového dřeva a mapa drsnosti kovu.
- Nový model PM, tři průhledové kolimátory, skla zvětšovacích optik, typová označení a upravený úchop z první osoby.
- V obou náhledech postavy v dílně se používá stejná kostra, úchop a sestava jako v raidu. Přidán přenos váhy a dýchání s podporou nastavení omezeného pohybu.

### Vylepšeno
- Nová lehká polní přilba místo kulichu, přepracovaná těžká přilba s hledím a tři texturované vesty podle rozměrů trupu. Ikony pocházejí ze stejných modelů. Původní uložené vybavení zůstává kompatibilní.
- Vojáci při chůzi střídají opěrnou a švihovou nohu. Poloha bot vychází ze skutečného posunu a výšky terénu, kotníky se ohýbají nezávisle na kolenou. Rychlost hlídek je 1,24–1,56 m/s.
- Textilní vzor na rukavicích a rukávech, nové mapování povrchů zbraní, okuláry zvětšovacích optik a osvětlení rukou. Režim Voják v dílně ukazuje aktuální sestavu v rukou.

### Přidáno
- **Polní výstroj (Tab)** – nasazení z batohu, sundání a odhození doplňků, helmy, vesty i batohu. Doplňky lze koupit u obchodníka a získat z výbavy protivníků. V dílně jsou nedostupné díly zamčené.
- **Modely rukou** – rukavice a rukávy z Blenderu, společné úchopy pro pohled hráče a AI, ohyb loktů a kolen při chůzi, úkrocích a přikrčení.

### Vylepšeno
- Zbraně mají sdílenou texturu a odstíny podle materiálu. Upraveny rozměry vest a poloha batohů. Dílna zobrazuje obě sestavy mezi panely a překresluje náhled jen při změně.
- Výstroj se eviduje po kusech. Starší odemčené díly se převedou na nasazené či skladované kusy. Při neúspěšném raidu se ztrácí i nesená výstroj. Bez batohu zbývají kapsy 4 × 3. Při nedostatku místa se výměna zruší.


### Opraveno
- **Jednotný viewmodel zbraní bez překrývání a oprava náhledu u obchodníka (`WeaponSystem.ts`, `foundry/world.mjs`, `style.css`)**:
  - Odstraněna kolize starého procedurálního pohledu `hero.mjs` / `ViewArt` iron-sightů přes nové `.glb` zbraně (`useHero(false)` a kompletní vykreslování všech zbraní `PM`, `MP5`, `M870`, `AK-74M`, `M4A1`, `AKM`, `SVD`, `VSS`, `Rys`, `Struna`, `Vulkán` čistě přes `.glb` sockety).
  - Odstraněny staré hranaté fallback modely postav i zbraní; chybějící assety hlásí explicitní chybu v [AssetManager.ts](src/world/AssetManager.ts).
  - Opraven rozvrh položek v [TraderUI.ts](src/ui/TraderUI.ts) a [style.css](src/style.css); v obchodníkovi jsou nyní odemčené a koupitelné všechny základní zbraně, výstroj i doplňky.

### Přidáno
- **Modulární zbraňový systém se sockety a 3D dílna (`ModularData.ts`, `WorkbenchUI.ts`, `HideoutUI.ts`)**:
  - Přidána karabina **`M4A1 / AR-15`** ([m4a1.glb](public/assets/models/weapons/m4a1.glb)), nová brokovnice **`M870`** ([m870.glb](public/assets/models/weapons/m870.glb)) a realistické modely všech zbývajících zbraní s Picatinny lištami, oddělitelnou pažbou (`default_stock`) a sockety `mount_optic`, `mount_grip`, `mount_stock`, `mount_muzzle`.
  - Vytvořena kompletní sada modulárních doplňků (`3×` kolimátor `rds_*`, `3×` optika `optic_2x_prism / 4x_acog / 6x_lpvo`, `3×` rukojeť `grip_*`, `3×` pažba `stock_*`, `att_suppressor`) s průhlednými skly zaměřovačů, dynamickým FOV zoomem, posunem kamery na osu zaměřovače při ADS a reálnými modifikátory ergonomie a zpětného rázu.
  - Přidána nová záložka **`Dílna & Výstroj`** ([WorkbenchUI.ts](src/ui/WorkbenchUI.ts)) s otáčecím 3D náhledem zbraně i vojáka, výběrem slotů a živými ukazateli statistik (`Ergonomie`, `Tlumení zpětného rázu`, `Ochrana`, `Kapacita batohu`).
- **Realistický modulární voják a systém výstroje (`tactical_soldier.glb`, `gear/*.glb`, `EnemyAI.ts`, `GridInventory.ts`)**:
  - Nahrazeny staré modely postav realisticky proporčním taktickým vojákem ([tactical_soldier.glb](public/assets/models/characters/tactical_soldier.glb)) se sockety `socket_head`, `socket_torso`, `socket_back`, `socket_hand_r` a anatomickým dělením končetin.
  - Přidány 3 varianty pro každý slot výstroje: **3× helmy** (`helmet_beanie`, `helmet_fast`, `helmet_altyn`), **3× taktické vesty** (`vest_light`, `vest_plate`, `vest_heavy`) a **3× batohy** s dynamickou velikostí mřížky inventáře (`4×4`, `6×6`, `8×6`).
  - Scavové, stráže i boss v raidu nosí náhodné kombinace nové výstroje a při eliminaci zanechávají přesně ty kusy výstroje a zbraň, které mají vizuálně nasazené.
- **Realistická benzinová pumpa (`АЗС • КАРСК-92`), Poly Haven rekvizity a nová zbraň `AKM` přes Blender MCP**:
  - Vytvořen a optimalizován 3D model výdejního stojanu paliva ([fuel_pump.glb](public/assets/models/props/fuel_pump.glb), `1 592` polys, `147 kB`) s hadicí a pistolí, doplněný v [MapBuilder.ts](src/world/MapBuilder.ts) a [AssetManager.ts](src/world/AssetManager.ts) o betonové ostrůvky, ochranné patníky, ocelové nosníky přístřešku, operátorskou budku (`КАССА • АЗС 04`), cenový totem (`АИ-92 / АИ-95 / ДТ`) a CC0 rekvizity z Poly Haven (`propane_tank.glb`, `metal_jerrycan_green.glb`).
  - Přidána útočná puška **`AKM`** ([akm.glb](public/assets/models/weapons/akm.glb), `5 492` polys, `448 kB`) sladěná s rukama v pohledu z první osoby ([Arsenal.ts](src/gameplay/Arsenal.ts), [TraderUI.ts](src/ui/TraderUI.ts), [EnemyAI.ts](src/gameplay/EnemyAI.ts)) a vyrenderovány ikony `akm.png` a `fuel_pump.png` přes `scripts/icons.mjs`.
  - Doplněny zdroje licencí v [public/assets/models/sources.txt](public/assets/models/sources.txt) a [public/assets/models/haven/sources.txt](public/assets/models/haven/sources.txt).

---

## [0.4.0] - 2026-12-18

### Přidáno
- **Vylepšování Úkrytu a statistiky operátora (`src/gameplay/HideoutUpgrades.ts`, `src/gameplay/GameState.ts`, `src/ui/HideoutUI.ts`, `src/ui/InventoryUI.ts`, `src/gameplay/MedicalSystem.ts`, `src/gameplay/WeaponSystem.ts`, `src/gameplay/PlayerController.ts`, `src/main.ts`)**:
  - Přidány 3 stanice úkrytu (`Ošetřovna`, `Pracovní stůl`, `Zásobování`, každá Lv 0–2) využívající nalezený materiál ze skladu i batohu (`Šrouby`, `Svíčka`, `Kanystr`, `Flash disk`, `LEDX`, `GPU`, `Watch`, `IFAK`) s bonusy na max HP (`115`/`130`), sílu IFAK, odolnost krvácení, poškození a rychlost přebíjení (`+15 %`/`+25 %`), nosnost batohu (`34`/`38 kg`), výnos z prodeje (`+10 %`/`+20 %`) a startovní záložní výbavu.
  - Přidáno sledování statistik (`save.stats`: počet raidů, přežití, eliminace).
- **Volba denního / nočního raidu (`src/ui/HideoutUI.ts`, `src/gameplay/GameState.ts`, `src/gameplay/Contracts.ts`)**:
  - Přepínač `☀ Den` / `☾ Noc (+3 000 ₽)` přímo v Úkrytu před vstupem do raidu s vyplacením nočního příplatku při evakuaci.
- **Taktický hitmarker, zvuk zásahu a poplach generátoru (`src/ui/TacticalHUD.ts`, `src/gameplay/Ballistics.ts`, `src/engine/AudioSynth.ts`, `src/main.ts`, `src/style.css`)**:
  - Přidán vizuální hitmarker uprostřed zaměřovače (zásah těla, headshot, eliminace), krevní efekt zásahu a procedurální zvukové potvrzení (`hit`, `kill`).
  - Spuštění generátoru v cílové hale nyní vyvolá krátký poplach (`alarm`) a přiláká okolní hlídky (`noise` 38 m).

---

## [0.3.4] - 2026-12-17

### Přidáno
- **Automatický deploy na itch.io (`.github/workflows/deploy.yml`)**:
  - Do workflow přidán krok `butler push ./dist bertsoftware/sever-17-foundry:html5` při každém buildu na `main` (vyžaduje secret `BUTLER_API_KEY` v repozitáři; pokud není nastaven, bezpečně se přeskočí bez ovlivnění GitHub Pages).

### Technické
- **Úklid repozitáře a rozšířený `.gitignore`**:
  - Rozšířen [.gitignore](.gitignore) o `qa/`, `*.tsbuildinfo`, zálohy Blenderu (`*.blend1`, `*.blend2`, `*.blend@`), `.env*`, OS a editorové soubory (`.DS_Store`, `Thumbs.db`, `.vscode/`, `.idea/`).
  - Odstraněny ze sledování testovací snímky `qa/` (130 souborů, ~24,7 MB), nesouvisející soubory v kořenu (`Ostrov.blend`, `Ostrov.png`, `Ostrov.py`, `Riftwood_Shrine.blend`, `test.png`), zastaralý kořenový skript `check.mjs` a lokální soubory `*.log`.

---

## [0.3.3] - 2026-12-16

### Vylepšeno
- **Intuitivnější ovládání pravým palcem na mobilu (`src/ui/TouchControls.ts`, `src/gameplay/PlayerController.ts`, `src/main.ts`, `src/style.css`)**:
  - Dvojklik a podržení/tažení kdekoli na pravé ploše (`#tcLook`) umožňuje současně střílet i plynule otáčet kamerou jedním pravým palcem (se zvýrazněním aktivní střelby pod prstem).
  - Tlačítko `MÍŘIT` (`#tcAim`) nově funguje hybridně: rychlé klepnutí přepíná ADS, podržení s tažením plynule otáčí kamerou v mířidlech a po uvolnění ADS vypne.
  - Zvětšené tlačítko `PAL` (`#tcFire`) s tažením pro míření i automatickým opakováním výstřelů u SEMI zbraní při podržení (`touchMove.firing`), plus doplněné sekundární levé tlačítko `PAL` (`#tcFireL`) nad joystickem.

---

## [0.3.2] - 2026-12-16

### Přidáno
- **Dotykové ovládání a responzivní UI pro mobily (`src/ui/TouchControls.ts`, `src/gameplay/PlayerController.ts`, `src/main.ts`, `src/ui/InventoryUI.ts`, `src/ui/I18n.ts`, `src/style.css`, `index.html`, `foundry/render.mjs`)**:
  - Přidán automatický dotykový režim (`pointer: coarse` / první dotyk) bez blokování na Pointer Locku.
  - Plovoucí levý virtuální joystick pro plynulý pohyb i automatický sprint, dotykové rozhlížení pravou stranou obrazovky, tlačítko palby s tažením pro míření, přepínání ADS, přebíjení, dřep, skok, granáty, kontextové tlačítko držení pro interakci/loot (`[F]`), přepínání zbraně, režimu střelby, svítilny, rychlé léčení, batoh, mapu a pauzu.
  - Upravený dotykový inventář a lootování (přímé vzetí položky klepnutím, tlačítka `Vzít do batohu` a `Otočit (90°)`) a responzivní rozložení HUD/menu se škálováním pixel ratio (`1.25` / `1`) pro mobilní GPU.

---

## [0.3.1] - 2026-12-16

### Přidáno
- **Nasazení na GitHub Pages (`.github/workflows/deploy.yml`, `public/.nojekyll`)**:
  - Přidán GitHub Actions workflow pro automatické sestavení (`npm run build`) a nasazení složky `dist/` na GitHub Pages při každém pushi do `main`.

### Opraveno
- **Relativní cesty pro běh v podsložkách (`vite.config.mjs`, `foundry/index.html`, `foundry/material.mjs`, `src/world/AssetManager.ts`, `src/engine/ProceduralTextures.ts`, `src/ui/InventoryUI.ts`)**:
  - Nastaveno `base: "./"` ve Vite konfiguraci a přepnuty cesty k `.glb` modelům, `.webp` texturám, ikonám, `light.bin` a přesměrování z `/foundry/` na relativní cesty, aby hra fungovala jak na lokálním serveru, tak na GitHub Pages (`/tarkov-ai/`) nebo itch.io.
- Z průchodu uprostřed haly zmizel rozvaděč včetně mřížky, kolize a zapečeného stínu.

### Vylepšeno
- Tři částečně zavřená průmyslová vrata přerušují přímý výhled skrz slévárnu. Průchody se střídají po stranách a nahrazují původní betonové zátarasy u vstupu.
- Střed haly má při rozdělení hlídek nejvýše jednu vlastní skupinu. Další skupiny dostaly stanoviště u kolejí a venkovních budov.
- Hlavní menu opět ukazuje živý deštivý dvůr. Zachováno rozložení tlačítek a typografie Sever 17.
- Zvukové efekty střelby mají více vrstev, proměnlivý dozvuk podle prostředí a útlum vysokých frekvencí na dálku. Kroky střídají čtyři varianty podle povrchu, hlasitost se mění při sprintu a přikrčení.
- Kroky se neozývají ve vzduchu a na vyvýšeném terénu už nezní kovová lávka.
- Hlavní menu má plakátovou typografii a nové ovládání. Úkryt přebírá barvy a navigační prvky.
- Sklady mají průhledná přízemní okna s ocelovými rámy, parapety a otevřená vrata. Dílny dostaly boční pásy oken a vrata.
- Kancelář v hale je nově velín s přístrojovým pultem, třemi displeji a posuvnými dveřmi, které se po odemčení klíčem otevřou.

---

## [0.3.0] - 2026-12-16

### Přidáno
- **Výškový terén, příroda a nová železnice (`src/world/Land.ts`, `src/world/Landscape.ts`, `src/world/Railway.ts`, `foundry/yard.mjs`)**:
  - Přidán výškový profil terénu (`heights`, `elevation()`, `groundLevel()`) se zatravněnými kopci po obvodu areálu, vyrovnáváním pod cestami/budovami/kolejištěm a plynulými železničními přejezdy (`crossings`).
  - Nahrazeny kuželové a staré GLB stromy procedurálním lesem (`forest()`, instancované větve `branches()` s alfa texturou jehličí `sprig()`), kameny (`rock`) a trsy trávy (`grass`) v `Landscape.ts` (úklid v `MapBuilder.ts`, `AssetManager.ts`).
  - Přepracována trať (`railway()`, `trackZ = -73.5`, délka 194 m) se štěrkovým náspem (`ballast`), pražci (`tie`), kolejnicemi a detailními cisternovými (`tank`, `НЕФТЬ`) i nákladními/kontejnerovými vagóny (`freight`, `marine`, `РЖД`), promítnutými i do mapy (`src/ui/MapUI.ts`).
  - Přidán generátor periodických 1024×1024 WebP PBR textur (`foundry/surfaces.mjs` → `public/assets/surfaces/{road,earth,ballast,oxide}{0,1,2}.webp`) a nový QA test terénu a železnice (`foundry/yard.mjs`).
- **Odevzdávání zakázek v menu (`src/gameplay/Contracts.ts`, `src/gameplay/GameState.ts`, `src/ui/HideoutUI.ts`, `src/main.ts`)**:
  - Po evakuaci s kurýrním kufrem v běžné hře se zakázka označí jako splněná (`save.readyJobs`) a lze ji odevzdat přímo v menu Úkrytu (zvýrazněné tlačítko `Zakázky`, rychlé tlačítko v patičce i v modálu `Zakázky`, včetně rozpoznání kufru uloženého ve skladu/batohu).
- **Lokalizace Čeština / English (`src/ui/I18n.ts`, `src/ui/Settings.ts`, `src/ui/MainMenu.ts`, UI moduly)**:
  - Přidán přepínač jazyka `CZ / EN` do hlavního menu i do nastavení (`Nastavení / Settings` v úkrytu i v pauze během raidu), ukládaný v `localStorage.severControls`.
  - Přeloženo hlavní menu, úkryt, obchodník, inventář, mapa, nastavení, nápověda, hlášky a taktický HUD.

### Vylepšeno
- **PBR povrchy, silnice a výška terénu v kolizích/AI (`src/engine/ProceduralTextures.ts`, `src/world/PropsFactory.ts`, `foundry/world.mjs`, `src/world/CollisionSystem.ts`, `src/gameplay/Patrols.ts`)**:
  - Přidáno načítání WebP PBR map (`road`, `earth`, `ballast`, `oxide`) a kovových/dřevěných odstínů (`freight`, `tank`, `frame`, `marine`, `rust`, `tie`), upraveno UV mapování a selektivní `castShadow` v `PropsFactory.ts`.
  - Shader hlavní silnice v `foundry/world.mjs` rozšířen o vyjeté koleje, opotřebované vodorovné značení a realističtější kaluže.
  - `CollisionSystem.floor()` a venkovní navigační síť v `Patrols.ts` nově používají `groundLevel(x, z)`; zpřesněna detekce horního patra v `Patrols.layerOf` (`|x| < 17 && |z| < 19`).
- **HUD a informace v menu (`src/ui/TacticalHUD.ts`, `src/ui/Settings.ts`, `src/ui/HideoutUI.ts`)**:
  - Do tipů na HUD i vedle ukazatele munice přidán návod a počet granátů (`H · Granát ×N` / `H · Frag ×N`) spolu s `R · Přebít`, `B · Režim` a `C · Dřep`.
  - Zpřehledněno ovládání a postup plnění i odevzdávání zakázek v nápovědě a v dialogu zakázek.

### Technické
- **Zjednodušení vývojového workflow (`AGENTS.md`)**:
  - Odebráno automatické spouštění Playwright/QA testů ze standardního postupu po úpravách (šetří čas i AI tokeny); ponechána pouze rychlá kontrola `npm run build` a ruční testování v prohlížeči.

---

## [0.2.0] - 2026-12-16

### Přidáno
- **Nová role/model pro strážné (`public/assets/models/characters/guard_tactical.glb`, `src/world/AssetManager.ts`, `src/gameplay/EnemyAI.ts`)**: Přidán samostatný taktický model `guard_tactical` (`1.86 m`) pro strážné (`Strážný`) s balistickou helmou 6B47, NVG montáží, brýlemi, sluchátky, nosičem plátů a stehenním pouzdrem.

### Vylepšeno
- **Přepracované optimalizované 3D modely vojáků (`scripts/generate_blender_assets.py`)**:
  - Kompletně nová anatomická a taktická geometrie pro `scav_tactical` (`~2 800` trojúhelníků, kšiltovka s brýlemi, kukla/šátek, vesta se sumkami, vysílačka, plátěný batoh se spacákem) a `boss_foreman` (`~3 376` trojúhelníků, těžká titanová helma Altyn se štítem, pancéřový límec a nárameníky s pruhy Slévárny, dvojice tlakových lahví na zádech).
  - Ruce v přirozeném úchopu zbraní (`armL`/`armR`) se zaoblenými klouby a oddělenými normálami koncovek proti tmavému stínování.
  - Výrazně snížená velikost souborů a počet draw calls na postavu pro plynulý běh 26 AI v prohlížeči (`scav_tactical.glb` `735 kB → 401 kB`, `boss_foreman.glb` `744 kB → 417 kB`, `guard_tactical.glb` `352 kB`).

### Opraveno
- **Nákladní auto v komíně (`src/world/District.ts`, `src/world/MapBuilder.ts`)**: Přesunut vrak nákladního auta ze `(30, -21)` na silnici `(28, -8)` mimo cihlový komín `(30, -24)`, posunuto auto u kontejneru z `(-33, 47)` na `(-34, 47)` a doplněna kolize (`solid`) pro všechny tři cihlové komíny.
- **Nápis při výstupu z haly (`foundry/level.mjs`)**: Posunut štít `КАРСК 17` z výšky `y = 3` (uprostřed průchodu dveřmi) na horní překlad brány (`y = 4.6`, výška `0.64`) se světlým kontrastním písmem.
- **Plovoucí zářivky nad schodištěm do bunkru (`foundry/level.mjs`)**: Přesunuta světelná tělesa z otevřené šachty schodiště (`x = -7`) nad stropní pole bunkru (`x = -4.5`, `0.5`, `8`) a přisazena ke stropu (`y = -0.4`).
- **Portál a geometrie servisního tunelu (`src/world/MapBuilder.ts`, `src/world/District.ts`)**:
  - Opraveny rozměry červených potrubních trubek v tunelu (`0.22, 20, 0.22` místo svislých `0.22, 0.22, 21` vyčnívajících nad povrch).
  - Doplněno betonové nadpraží nad vjezdem do bunkru (`z = 16`, `y = -1.94..-0.02`), které uzavírá prázdnou mezeru mezi terénem a stropem tunelu.
  - Přesunuta hromada palet a beden z `[42, 17]` na `[44, 19]`, aby palety nepřečnívaly do vzduchu nad stěnou rampy.
  - Zvýšena a oboustranně podložena cedule `↓ BUNKER 04` (`y = 2.38`), aby hráč při vstupu na rampu neprocházel skrz text.

### Technické
- Aktualizován očekávaný počet GLB modelů v `foundry/check.mjs` (`56 → 57`) a soupis `public/assets/models/sizes.txt`.
- Upřesněn vývojový postup v `AGENTS.md`: nerozpojovat neotestované větve při lokálním testování a neotevírat MR do `main` před otestováním uživatelem.

---

## [0.1.0] - 2026-12-16

### Přidáno
- Prvotní nastavení Git repozitáře s hlavní větví `main`.
- Pravidla vývoje, větvení, testování a povinného changelogu v `AGENTS.md` a přehled projektu v `README.md`.
- 3vrstvá navigační mřížka a A\* hledání cest napříč areálem, bunkry a horním ochozem v `src/gameplay/Patrols.ts` (`ensureNav`, `findPath`, `smoothPath`, `findCover`, `findFlank`, `evadePoint`).
- Taktičtí profily rolí (`Předák`, `Strážný`, `Scav`) v `src/gameplay/BossAI.ts`.
- Vizuální trasírky střel AI (`spawnTracer`), reakce na blízký dopad střely (`suppress` v `src/gameplay/Ballistics.ts` a `src/gameplay/EnemyAI.ts`) a uhýbání před hozeným granátem (`warn` v `src/gameplay/GrenadeSystem.ts`).

### Vylepšeno
- **Pohyb AI scavů (`src/gameplay/EnemyAI.ts`, `src/gameplay/Patrols.ts`)**:
  - Nahrazen přímý pohyb s okamžitým resetem na start za směrové vyhýbání překážkám, klouzání podél zdí (`moveMob`), plynulou změnu výšky na rampách a schodech (`floor()`), vzájemný odstup mezi AI a návrat na hlídku pomocí A\* (`REJOIN`).
  - Plynulejší sledování hlídkové trasy (`follow`), rozhlížení na zastávkách, animace přikrčení za nízkým krytem a kroky odpovídající skutečné rychlosti pohybu.
- **Inteligence AI scavů (`src/gameplay/EnemyAI.ts`, `src/gameplay/BossAI.ts`, `src/world/CollisionSystem.ts`)**:
  - Zorný kužel (`PATROL` vs bojová ostražitost), postupné rozpoznávání podle vzdálenosti, baterky, tmy a postoje hráče, plus kontrola neprůhlednosti stropů bunkrů (`ceilingBlocked`).
  - Realistická akustika kroků (sprint, chůze, přikrčení, přetížení) a odstupňovaná reakce na vzdálenou střelbu.
  - Reakce na nefatální zásah, upozornění okolních spojenců při pádu kolegy, zásobník a přebíjení v krytu, vykukování (`PEEK`), týmové obcházení (`FLANK`) a prohledávání poslední známé pozice (`SEARCH`).
- **Hitboxy (`src/gameplay/Ballistics.ts`)**: Přizpůsobení výšky zásahu a headshot prahu při přikrčení AI v krytu.
