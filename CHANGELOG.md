# Changelog

Všechny významné změny v projektu **Sever 17 · Slévárna** se zaznamenávají do tohoto souboru.
Každá větev musí před sloučením (MR) do `main` obsahovat záznam změn v sekci `[Unreleased]`.

---

## [Unreleased]

*(Zde přidávej nové změny před vytvořením MR do `main`.)*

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
