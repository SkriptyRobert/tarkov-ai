# Sever 17 · Slévárna (`tarkov-ai`)

Taktická 3D extraction střílečka v prohlížeči postavená na TypeScriptu, Three.js a Vite.

## Spuštění

```powershell
npm install
npm run dev
```

Hra poběží lokálně na adrese vypsané Vite (hlavní cesta i `/foundry/`).

## Sestavení a QA kontrola

```powershell
npm run build
npm run qa:foundry
node foundry/expansion.mjs
node foundry/routes.mjs
node foundry/live.mjs
```

## Vývojový workflow

Pravidla vývoje, zakládání větví z `main`, povinné testy před MR a vedení záznamů změn jsou popsány v [AGENTS.md](./AGENTS.md). Historie změn je v [CHANGELOG.md](./CHANGELOG.md) a detaily k mapě Slévárny v [FOUNDRY.md](./FOUNDRY.md).
