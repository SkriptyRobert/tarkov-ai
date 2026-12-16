# Sever 17 · Slévárna

Vývojovou verzi spustí `npm run dev`. Hra je na kořenové adrese. Cesta `/foundry/` vede do stejného menu. Uložená výbava a zakázky používají klíč `sever17` v localStorage konkrétního prohlížeče a portu.

## Rozšíření

| Oblast | Kde ji upravit |
| --- | --- |
| Poloha, odměna, barva a obsah trezoru | `src/world/Sites.ts` |
| Budovy, vybavení, animace ventilátorů a interakce | `src/world/Workshops.ts` |
| Hejno a pára | `src/world/Atmosphere.ts` |
| Hlídky, výběr oblastí, hledání cesty | `src/gameplay/Patrols.ts` |
| Chování jednotlivců a reakce skupiny | `src/gameplay/EnemyAI.ts` |
| Průběh zakázky a výplata při návratu | `src/gameplay/Contracts.ts` |
| Nabídky směny a postup | `src/gameplay/Exchange.ts` |
| Katalog herních zbraní a přiřazení náhledů | `src/gameplay/Arsenal.ts` |
| Normalizace importů a prostorové dávkování | `src/world/AssetManager.ts` |

V nových areálech je generátor na levé straně od hlavního vstupu. Po spuštění přivolá okolní hlídky. Kurýrní kufr je jen v trezoru vybrané zakázky. Odevzdá se při úspěšné evakuaci a další zakázka se vybere automaticky. V úkrytu ji lze změnit. Směna čerpá předměty ze skladu a při nedostatku místa ponechá původní obsah.

## Obnova modelů a ikon

Hotové GLB a PNG jsou v `public/assets`. Pro běžnou hru stačí tyto soubory. Blender spouštěj v samostatném procesu na pozadí, protože generátory pracují s prázdnou scénou.

- `node scripts/blender-link.mjs industrial` vyhledá modely přes doplněk Blender MCP na lokálním portu 9876.
- `./scripts/polyhaven.ps1` v PowerShellu 7 stáhne výběr z Poly Haven a porovná součty souborů s manifestem. Zdroje uvádí `public/assets/models/haven/sources.txt`.
- `blender -b --factory-startup --python-exit-code 1 -P scripts/import_haven.py` převede ověřené soubory na GLB.
- `blender -b --factory-startup --python-exit-code 1 -P scripts/generate_blender_assets.py` vytvoří lokální modely včetně rozšíření `series17.py` a aktualizuje soupis velikostí.
- `node scripts/icons.mjs` vykreslí průhledné náhledy v Chromu. Při změně počtu GLB aktualizuj i očekávaný počet v testu.

## Kontrola změn

- `npm run build` kontroluje TypeScript a sestaví distribuční verzi.
- `npm run qa:foundry` kontroluje hlavní herní smyčku v rozlišení 1920 × 1080.
- `node foundry/expansion.mjs` testuje směnu, dvanáct sad hlídek, první zakázku a tři nové herní modely.
- `node foundry/routes.mjs` ověřuje průchod areálem, kanceláří a podzemím.
- `node foundry/live.mjs` spouští sestavenou verzi v běžném režimu.

Testovací režim `?qa` ve vývoji umožňuje posouvat simulaci po krocích. Playwright používá oddělený profil a softwarový WebGL. Výsledky neslouží k měření výkonu fyzické grafické karty.

