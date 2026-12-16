# Instrukce pro vývoj hry · Sever 17 (Slévárna)

Tento dokument definuje závazný postup pro AI agenty i vývojáře při jakékoli úpravě hry **Sever 17 · Slévárna**. Cílem je udržet větev `main` vždy stabilní, sestavitelnou a otestovanou.

---

## 1. Pravidla pro Git, větve a Merge Requesty (MR / PR)

1. **Hlavní větev `main` je chráněná**:
   - Do `main` se **nikdy necommituje ani nepushuje napřímo** (výjimkou je pouze prvotní založení prázdného repozitáře).
   - `main` musí vždy procházet kompletní kontrolou (`npm run build` a QA testy).
2. **Každá změna jde do pracovní větve (ne přímo do `main`)**:
   - Nový úkol začínej v pracovní větvi vycházející z aktuálního `main` (`git fetch origin && git checkout main && git pull --ff-only origin main && git checkout -b <typ>/<kratky-popis>`).
   - **Navazující změny při lokálním testování**: Pokud v repozitáři už existuje nezačleněná větev, kterou uživatel právě lokálně testuje a ještě nebyla sloučena do `main`, **nikdy ji tiše neodkládej stranou přepnutím na izolovaný `main`** (jinak uživateli z běžící hry zmizí předchozí opravy). V takovém případě buď pokračuj na aktivní testovací větvi, nebo předchozí testovanou větev do nové větve zahrň / předem se domluv s uživatelem.
   - Konvence názvů větví:
     - `feat/<název>` — nová herní mechanika, zbraň, předmět, UI prvek
     - `ai/<název>` — změny chování, navigace a taktiky AI scavů / bossů
     - `fix/<název>` — oprava chyby nebo kolize
     - `world/<název>` — úprava mapy, budov, osvětlení, materiálů, zvuku
     - `perf/<název>` — optimalizace FPS, WebGL draw calls, paměti
     - `refactor/<název>` — čistý refaktoring bez změny funkčnosti
     - `docs/<název>` — úprava dokumentace
3. **Styl commitů**:
   - Používej srozumitelné prefixy (`feat:`, `ai:`, `fix:`, `world:`, `perf:`, `refactor:`, `docs:`), např. `ai: add multi-layer A* pathfinding and cover tactics`.
   - Nepřidávej vygenerované ani dočasné soubory (`node_modules/`, `dist/`, `.npm-cache/`, `.asset-cache/`, `*.log`).
4. **Merge Request (MR / Pull Request) do `main` až po otestování uživatelem**:
   - Po automatických QA kontrolách pushni pracovní větev na `origin` a nech uživatele změny otestovat přímo ve hře.
   - **MR / PR do `main` zakládej a slučuj až poté, co uživatel změny sám otestuje a potvrdí** (nikdy před jeho kontrolou).
   - Popis MR musí obsahovat:
     - Stručné shrnutí změn a důvod úpravy
     - Seznam změněných oblastí / souborů
     - Přesný výpis spuštěných testů a jejich reálných výsledků
     - Potvrzení, že byl aktualizován `CHANGELOG.md`

---

## 2. Povinný Changelog (`CHANGELOG.md`)

**Agent musí při každé změně aktualizovat `CHANGELOG.md` ještě před vytvořením MR do `main`.**

Pravidla zápisu:
- Změny se zapisují pod sekci `## [Unreleased]` (při vydání nové verze se přesunou pod hlavičku `## [X.Y.Z] - YYYY-MM-DD`).
- Záznamy se člení do kategorií:
  - `### Přidáno` — nové funkce, mechaniky, obsah
  - `### Vylepšeno` — vylepšení existujícího chování, AI, grafiky, výkonu, UX
  - `### Opraveno` — opravy chyb a regresí
  - `### Technické` — refaktoring, testy, build, dokumentace
- Každý bod má být konkrétní a uvést dotčené moduly (např. `EnemyAI.ts`, `Patrols.ts`), aby bylo z historie okamžitě jasné, co se změnilo a proč.

---

## 3. Povinné testování před otevřením MR

Před každým MR do `main` musí agent spustit kontroly a ověřit, že všechny projdou bez chyb:

| Kdy spustit | Příkaz | Co ověřuje |
| --- | --- | --- |
| **Vždy** | `npm run build` | Kontrolu TypeScriptu (`tsc --noEmit`) a produkční Vite build |
| **Vždy** | `npm run qa:foundry` | Hlavní herní smyčku, 57 GLB modelů, loot, evakuaci a 0 WebGL/console chyb (`foundry/check.mjs`) |
| **Vždy** | `node foundry/expansion.mjs` | Zakázky, směnu, generování 12 sad hlídek a pohyb všech AI (`moved > 0.9 * total`) |
| **Změny mapy / kolizí / pohybu** | `node foundry/routes.mjs` | Průchodnost areálem, zábradlím, kanceláří, schodišti a bunkrem |
| **Před větším MR / změny UI & buildu** | `node foundry/live.mjs` | Běh sestavené produkční verze (`vite preview`) v prohlížeči |
| **Změny AI (`EnemyAI`, `Patrols`, `BossAI`)** | Cílená simulace v `?qa` | Ověření A\* navigace, krytí, obcházení, zorného pole, reakce na zásah a výkonu `ai()` (cíl `< 1 ms/tik`) |

> Poznámka: Dočasné testovací skripty ukládej mimo repozitář (nebo je před commitem odstraň), případně rozšiř oficiální QA skripty ve složce `foundry/`.

---

## 4. Architektura hry a pravidla pro kód

### Struktura hlavních modulů
- `src/main.ts` — hlavní herní smyčka (`tick`, `frame`), stavy hry (`title`, `home`, `raid`, `loot`, `pause`, `pack`, `map`), ovládání.
- `src/gameplay/`:
  - `EnemyAI.ts` — vnímání AI (zrak, sluch, světlo), stavy (`PATROL`, `INVESTIGATE`, `COMBAT`), krytí, obcházení, uhýbání granátům, animace a trasírky.
  - `Patrols.ts` — generování hlídek (`patrolPlan`), 3vrstvá navigační mřížka (`ensureNav`), A\* (`findPath`) a prostorové dotazy (`findCover`, `findFlank`, `evadePoint`).
  - `BossAI.ts` — profily rolí (`Předák`, `Strážný`, `Scav`).
  - `PlayerController.ts`, `Ballistics.ts`, `GrenadeSystem.ts`, `WeaponSystem.ts`, `MedicalSystem.ts`, `GridInventory.ts`, `LootSystem.ts`, `Contracts.ts`, `Exchange.ts`, `Arsenal.ts`, `GameState.ts`.
- `src/world/`:
  - `CollisionSystem.ts` — kolizní boxy (`solid`, `blocked`), paprsky (`trace`), výška podlahy (`floor`), zóny budov (`indoor`).
  - `MapBuilder.ts`, `District.ts`, `Workshops.ts`, `Sites.ts`, `Blocks.ts`, `Interactables.ts`, `AssetManager.ts`, `PropsFactory.ts`, `Atmosphere.ts`.
- `src/engine/` — renderování, post-processing, počasí, volumetrická světla, procedurální zvuky (`AudioSynth.ts`).
- `src/ui/` — úkryt, obchodník, inventář, mapa, taktický HUD, nastavení.
- `foundry/` — slévárna (úroveň, pečení světel `light.bin`, shadery, QA skripty). Další detaily viz [FOUNDRY.md](./FOUNDRY.md).

### Zásady pro kvalitní kód hry
1. **Výkon 60 Hz smyčky**: V `tick(dt)` a `ai(dt, t)` se vyhýbej zbytečným alokacím nových objektů/polí v každém snímku; používej znovupoužitelné buffery a časově omezené přepočty cest.
2. **Zachování kompatibility QA**: Skripty v `foundry/` importují vybrané symboly (`mobs`, `resetAI`, `ai`, `hit`, `p`, `player`, `save`, `targets`, `window.preview`, `window.verifyExit`). Při změně rozhraní vždy aktualizuj i příslušné QA testy.
3. **Konzistence kolizí a hitboxů**: Pokud změníš postoj AI (např. přikrčení) nebo geometrii mapy, zkontroluj synchronizaci s `Ballistics.ts` a `CollisionSystem.ts`.
4. **Bezpečný fallback**: Žádná AI ani hráč nesmí uvíznout ve zdi nebo propadnout mimo podlahu — pohyb vždy ověřuj přes `blocked()`, `floor()` a ochranu proti pádům.

---

## 5. Checklist před otevřením MR (Definition of Done)

- [ ] Pracuji v nové větvi založené z aktuálního `main` (ne přímo v `main`).
- [ ] Kód je přehledný, bez duplicit a nezanechal jsem v repozitáři dočasné soubory ani `.log` výpisy.
- [ ] `CHANGELOG.md` je doplněný o srozumitelný popis všech změn v této větvi.
- [ ] Prošel `npm run build`.
- [ ] Prošly relevantní QA testy (`npm run qa:foundry`, `node foundry/expansion.mjs`, případně `routes.mjs` / `live.mjs`).
- [ ] Všechny výsledky kontrol jsou pravdivě uvedeny v popisu MR.
