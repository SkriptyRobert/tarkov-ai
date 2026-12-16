# Instrukce pro vývoj hry · Sever 17 (Slévárna)

Tento dokument definuje závazný postup pro AI agenty i vývojáře při jakékoli úpravě hry **Sever 17 · Slévárna**. Cílem je udržet `main` stabilní, na `dev` mít vždy pohromadě všechny změny a šetřit čas i AI tokeny tím, že se vynechá zbytečné automatické testování.

---

## 1. Git Flow (`main` ← `dev` ← pracovní větve)

1. **`main` — produkční / vydaná větev (chráněná)**:
   - Do `main` se **nikdy necommituje napřímo** (výjimkou bylo prvotní založení repozitáře).
   - Do `main` jde kód **až přes MR/PR z `dev` poté, co změny otestuje a potvrdí uživatel**.
2. **`dev` — integrační a lokální testovací větev**:
   - Na `dev` běží lokální dev server (`npm run dev` / `http://127.0.0.1:5174/`), kde uživatel hru průběžně testuje.
   - Díky tomu se rozpracované a otestované opravy skládají k sobě a při dalším úkolu nikdy „nezmizí“ ze hry.
3. **Krátké pracovní větve pro jednotlivé úkoly (vždy se všemi předchozími změnami)**:
   - **Každá nová větev nebo úprava musí obsahovat všechny předchozí změny.**
   - Nový úkol proto **vždy** vychází z aktuálního `dev` (který nese celý základ z `main` i všechny předchozí rozpracované úpravy), **nikdy** ze staršího `main` bez změn z `dev`:
     ```powershell
     git checkout dev
     git pull --ff-only origin dev
     git checkout -b <typ>/<kratky-popis>
     ```
   - Pokud existuje jiná rozpracovaná pracovní větev, která ještě nebyla sloučená do `dev`, nejdřív se začlení do `dev` (nebo z ní nová větev rovnou vyjde), aby v nové větvi nikdy nechyběla žádná předchozí úprava.
   - Po dokončení úpravy a rychlé kontrole buildu (`npm run build`) se pracovní větev sloučí zpět do `dev` (`git checkout dev && git merge --no-ff <větev>`), pushne na `origin/dev` a stará jednorázová větev se smaže (`git branch -d <větev>`). Tím má `dev` vždy nejnovější stav a každá další větev plynule navazuje.
   - Konvence názvů větví:
     - `feat/<název>` — nová herní mechanika, zbraň, model, UI
     - `ai/<název>` — chování, navigace a taktika AI scavů / bossů
     - `fix/<název>` — oprava chyby nebo kolize
     - `world/<název>` — úprava mapy, budov, světel, zvuku
     - `perf/<název>` — optimalizace FPS, WebGL draw calls, paměti
     - `refactor/<název>` — refaktoring bez změny funkčnosti
     - `docs/<název>` — dokumentace
4. **MR / PR do `main` až po otestování uživatelem**:
   - Teprve až uživatel změny na `dev` otestuje a schválí, otevře se a sloučí **MR `dev → main`** (přes GitHub UI nebo `gh pr create --base main --head dev`).
   - Popis MR obsahuje stručné shrnutí, dotčené oblasti, výsledek `npm run build` a potvrzení aktualizovaného `CHANGELOG.md`.

### Styl commitů
- Prefixy: `feat:`, `ai:`, `fix:`, `world:`, `perf:`, `refactor:`, `docs:`.
- Nikdy necommitovat `node_modules/`, `dist/`, `.npm-cache/`, `.asset-cache/`, `*.log` ani dočasné snímky `qa/foundry/*.jpg` generované testy (před commitem je vrať přes `git checkout -- qa/`).

---

## 2. Povinný Changelog (`CHANGELOG.md`)

**Při každé věcné změně se doplní záznam do [CHANGELOG.md](./CHANGELOG.md) pod sekci `## [Unreleased]` ještě před sloučením.**

- Kategorie: `### Přidáno`, `### Vylepšeno`, `### Opraveno`, `### Technické`.
- Při vydání do `main` se `[Unreleased]` přejmenuje na `## [X.Y.Z] - YYYY-MM-DD` a nahoře zůstane prázdná sekce `[Unreleased]`.

---

## 3. Ověření po úpravě (bez automatického testování)

- **AI agent nespouští automatické Playwright / QA testy** (`npm run qa:foundry`, skripty ve složce `foundry/*.mjs` ani `check.mjs`), pokud si je uživatel výslovně nevyžádá — zbytečně spotřebovávají čas a AI tokeny.
- Po změně kódu stačí jednorázově spustit `npm run build` pro rychlou kontrolu TypeScriptu (`tsc --noEmit`) a Vite buildu (~1–2 s).
- Hru a hratelnost testuje uživatel ručně v prohlížeči na lokálním serveru (`http://127.0.0.1:5174/`).

---

## 4. Architektura hry a pravidla pro kód

- `src/main.ts` — hlavní smyčka (`tick`, `frame`), stavy hry, ovládání.
- `src/gameplay/` — `EnemyAI.ts`, `Patrols.ts`, `BossAI.ts`, `PlayerController.ts`, `Ballistics.ts`, `GrenadeSystem.ts`, `WeaponSystem.ts`, `MedicalSystem.ts`, `GridInventory.ts`, `LootSystem.ts`, `Contracts.ts`, `Exchange.ts`, `Arsenal.ts`, `GameState.ts`.
- `src/world/` — `CollisionSystem.ts`, `MapBuilder.ts`, `District.ts`, `Workshops.ts`, `Sites.ts`, `Blocks.ts`, `Interactables.ts`, `AssetManager.ts`, `PropsFactory.ts`, `Atmosphere.ts`.
- `src/engine/` — renderování, post-processing, počasí, světla, `AudioSynth.ts`.
- `src/ui/` — UI obrazovky a HUD.
- `foundry/` — úroveň Slévárny, pečení světel `light.bin`, shadery, QA skripty.

### Zásady kódu
1. **Výkon 60 Hz smyčky**: v `tick(dt)` a `ai(dt, t)` se vyhýbej alokacím objektů a polí v každém snímku.
2. **Kompatibilita rozhraní**: zachovej exporty používané scénou a skripty v `foundry/` (`mobs`, `resetAI`, `ai`, `hit`, `p`, `player`, `save`, `targets`, `window.preview`, `window.verifyExit`).
3. **Konzistence kolizí a hitboxů**: změny postoje AI nebo geometrie ověř proti `Ballistics.ts` a `CollisionSystem.ts`.
