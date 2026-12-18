# Contributing

Keep PRs small, focused, and easy to review.

## Workflow

1. Branch from `dev` (`main` is release-only and auto-deploys):
   ```bash
   git checkout dev && git pull --ff-only origin dev
   git checkout -b feat/short-name
   ```
   Prefixes: `feat/`, `fix/`, `ai/`, `world/`, `perf/`, `refactor/`, `docs/`.
2. Make your changes and add a brief line under `## [Unreleased]` in [CHANGELOG.md](./CHANGELOG.md).
3. Verify compilation before opening a PR targeting `dev`:
   ```bash
   npm run build
   ```
4. Never commit `node_modules/`, `dist/`, `qa/`, logs, or Blender backup files (`.blend1`).

Using an AI assistant? Point it to [AGENTS.md](./AGENTS.md).
