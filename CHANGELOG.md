# Changelog

Všechny významné změny v projektu **Sever 17 · Slévárna** se zaznamenávají do tohoto souboru.
Každá větev musí před sloučením (MR) do `main` obsahovat záznam změn v sekci `[Unreleased]`.

---

## [Unreleased]

### Přidáno
- **Odevzdávání zakázek v menu (`src/gameplay/Contracts.ts`, `src/gameplay/GameState.ts`, `src/ui/HideoutUI.ts`, `src/main.ts`)**:
  - Po evakuaci s kurýrním kufrem v běžné hře se zakázka označí jako splněná (`save.readyJobs`) a lze ji odevzdat přímo v menu Úkrytu (zvýrazněné tlačítko `Zakázky`, rychlé tlačítko v patičce i v modálu `Zakázky`, včetně rozpoznání kufru uloženého ve skladu/batohu).
- **Lokalizace Čeština / English (`src/ui/I18n.ts`, `src/ui/Settings.ts`, `src/ui/MainMenu.ts`, UI moduly)**:
  - Přidán přepínač jazyka `CZ / EN` do hlavního menu i do nastavení (`Nastavení / Settings` v úkrytu i v pauze během raidu), ukládaný v `localStorage.severControls`.
  - Přeloženo hlavní menu, úkryt, obchodník, inventář, mapa, nastavení, nápověda, hlášky a taktický HUD.

### Vylepšeno
- **HUD a informace v menu (`src/ui/TacticalHUD.ts`, `src/ui/Settings.ts`, `src/ui/HideoutUI.ts`)**:
  - Do tipů na HUD i vedle ukazatele munice přidán návod a počet granátů (`H · Granát ×N` / `H · Frag ×N`) spolu s `R · Přebít`, `B · Režim` a `C · Dřep`.
  - Zpřehledněno ovládání a postup plnění i odevzdávání zakázek v nápovědě a v dialogu zakázek.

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
