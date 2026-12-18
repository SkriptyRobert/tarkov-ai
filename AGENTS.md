# AGENTS.md — Sever 17 Development Guide

Concise rules for AI coding agents and contributors working on **Sever 17 · Foundry**.

## 1. Git Flow (`main` ← `dev` ← feature branches)

- **`main`**: Production release branch (auto-deploys to GitHub Pages & itch.io). **Never commit directly to `main`**—merge from `dev` only after user testing.
- **`dev`**: Integration branch (`npm run dev` on `http://127.0.0.1:5174/`).
- **Task branches**: Always branch off latest `dev` (never older `main`):
  ```powershell
  git checkout dev; git pull --ff-only origin dev; git checkout -b <type>/<short-name>
  ```
  Prefixes: `feat/`, `ai/`, `fix/`, `world/`, `perf/`, `refactor/`, `docs/`. Merge finished work back to `dev` (`--no-ff`), push `origin/dev`, and delete the temp branch.
- **Commit prefixes**: `feat:`, `ai:`, `fix:`, `world:`, `perf:`, `refactor:`, `docs:`.

## 2. Changelog

Add every user-facing change to [CHANGELOG.md](./CHANGELOG.md) under `## [Unreleased]` before merging. Rename `[Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` on `main` releases.

## 3. Verification (Save Tokens)

- **Do not run** slow automated Playwright/QA suites (`npm run qa:foundry`, `foundry/*.mjs`) unless explicitly asked.
- Run `npm run build` (`tsc --noEmit && vite build`) after code changes; gameplay is tested manually in the browser.

## 4. Code Architecture & Rules

- `src/main.ts` — 60 Hz game loop (`tick`, `frame`), states, input.
- `src/gameplay/` — `EnemyAI.ts`, `Patrols.ts`, `BossAI.ts`, `CombatMath.ts`, `Ballistics.ts`, `WeaponSystem.ts`, `MedicalSystem.ts`, `GridInventory.ts`, `LootSystem.ts`, `Contracts.ts`, `Exchange.ts`, `Arsenal.ts`, `GameState.ts`.
- `src/world/` — `CollisionSystem.ts`, `MapBuilder.ts`, `District.ts`, `Workshops.ts`, `Sites.ts`, `Interactables.ts`, `AssetManager.ts`, `PropsFactory.ts`, `Atmosphere.ts`.
- `src/engine/` & `src/ui/` — renderer, weather/lighting shaders, WebAudio synth, HUD & Hideout UI.
- `foundry/` — Foundry level data, baked `light.bin`, shaders.

**Rules:**
1. Avoid per-frame object/array allocations inside `tick(dt)` and `ai(dt, t)`.
2. Preserve `foundry/` exports (`mobs`, `resetAI`, `ai`, `hit`, `p`, `player`, `save`, `targets`, `window.preview`, `window.verifyExit`).
3. Verify AI stance/geometry changes against `Ballistics.ts` and `CollisionSystem.ts`.
