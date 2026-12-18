# Foundry Map & Assets Reference

Run `npm run dev` to launch the game (both `/` and `/foundry/` open the same menu). Progress saves under `localStorage.sever17`.

## Module Map

| Area | File |
| --- | --- |
| Contract zones, rewards & safes | `src/world/Sites.ts` |
| Hall buildings & props | `src/world/Workshops.ts` |
| AI patrols & navigation mesh | `src/gameplay/Patrols.ts` |
| AI behavior & Foreman Boss | `src/gameplay/EnemyAI.ts`, `src/gameplay/BossAI.ts` |
| Hitboxes, penetration & ammo math | `src/gameplay/CombatMath.ts`, `src/gameplay/Ballistics.ts` |
| Weapons & inventory items | `src/gameplay/Arsenal.ts`, `src/gameplay/GridInventory.ts` |
| GLB loading & material finishes | `src/world/AssetManager.ts` |

## Assets & Icons

- Prebuilt `.glb` and `.png` files live in `public/assets/`.
- Regenerate inventory PNG thumbnails: `node scripts/icons.mjs`
- Optional QA checks: `npm run build`, `npm run qa:foundry` (Playwright WebGL `?qa` mode).
