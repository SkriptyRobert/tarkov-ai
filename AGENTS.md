# Instrukce pro vývoj hry · Sever 17 (Slévárna)

Tento dokument definuje závazný postup pro AI agenty i vývojáře při jakékoli úpravě hry **Sever 17 · Slévárna**. Cílem je udržet `main` stabilní, na `dev` mít vždy pohromadě všechny testované změny a zbytečně neplýtvat časem ani tokeny opakovanými testy.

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
   - Po dokončení a rychlém ověření se pracovní větev sloučí zpět do `dev` (`git checkout dev && git merge --no-ff <větev>`), pushne na `origin/dev` a stará jednorázová větev se smaže (`git branch -d <větev>`). Tím má `dev` vždy nejnovější stav a každá další větev plynule navazuje.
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
   - Popis MR obsahuje stručné shrnutí, dotčené oblasti, reálné výsledky kontrol a potvrzení aktualizovaného `CHANGELOG.md`.

### Styl commitů
- Prefixy: `feat:`, `ai:`, `fix:`, `world:`, `perf:`, `refactor:`, `docs:`.
- Nikdy necommitovat `node_modules/`, `dist/`, `.npm-cache/`, `.asset-cache/`, `*.log` ani dočasné snímky `qa/foundry/*.jpg` generované testy (před commitem je vrať přes `git checkout -- qa/`).

---

## 2. Povinný Changelog (`CHANGELOG.md`)

**Při každé věcné změně se doplní záznam do [CHANGELOG.md](./CHANGELOG.md) pod sekci `## [Unreleased]` ještě před sloučením.**

- Kategorie: `### Přidáno`, `### Vylepšeno`, `### Opraveno`, `### Technické`.
- Při vydání do `main` se `[Unreleased]` přejmenuje na `## [X.Y.Z] - YYYY-MM-DD` a nahoře zůstane prázdná sekce `[Unreleased]`.

---

## 3. Úsporné a cílené testování (bez duplicit)

**Nespouštěj zbytečně celou sadu 4–5 Playwright testů po každé drobné úpravě.** Testuj cíleně podle toho, co se měnilo:

| Situace | Příkaz | Poznámka |
| --- | --- | --- |
| **Každá změna kódu** | `npm run build` | Rychlá kontrola TS (`tsc --noEmit`) + Vite build (~1–2 s) |
| **Změna AI (`EnemyAI`, `Patrols`, `BossAI`)** | `node foundry/expansion.mjs` | Stačí tento 1 skript (hlídky, pohyb všech 26 AI) |
| **Změna mapy / kolizí / schodišť** | `node foundry/routes.mjs` | Stačí tento 1 skript (průchodnost areálem a bunkrem) |
| **Pouze před finálním MR `dev → main`** | `npm run qa:foundry` + `node foundry/live.mjs` | Kompletní kontrola 57 GLB modelů, lootu, evakuace a produkčního buildu |

- Nepoužívej zastaralý kořenový skript `check.mjs` (platné testy jsou jen ve složce `foundry/`, viz [FOUNDRY.md](./FOUNDRY.md)).
- Dočasné testovací skripty ukládej mimo repozitář a po použití je smaž.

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
2. **Kompatibilita QA**: zachovej exporty používané v `foundry/` (`mobs`, `resetAI`, `ai`, `hit`, `p`, `player`, `save`, `targets`, `window.preview`, `window.verifyExit`); při změně počtu GLB aktualizuj kontrolu v `foundry/check.mjs`.
3. **Konzistence kolizí a hitboxů**: změny postoje AI nebo geometrie ověř proti `Ballistics.ts` a `CollisionSystem.ts`.
