# AGENTS.md — tds-tool-businesscard-pkg

Tool pack for the public tools platform with two tools. The Visitenkarten-Designer runs
entirely in the browser: no upload, no account, no network call. The Digitale Visitenkarte
(premium) saves through `tds-ext-tools-pkg` and is shown by the site at `/karte/<address>`.
It builds against `@tracht-digital-labs/tds-tools-contract` and is composed into
`tds-tools-frontend` at build time.

The platform rules (unique ids, package-subpath components, contract stability)
live in `tds-tools-contract-pkg/AGENTS.md`. Read that first.

## Commands

```bash
npm install --no-package-lock   # never npm ci; CI has no lockfile
npm run build                   # tsup
npm run type-check              # tsc
npm run test:run                # vitest
npm run lint:primitives         # fails on a control without a shared class
npm pack --dry-run              # before any release that moves files around
```

## Hard rules

- **Every push to `main` publishes a `@latest` patch** and deploys `tds-tools-frontend` (dispatches its `release.yml`).
  Don't bump the version by hand for a patch, and don't dispatch a second release.
  A docs-only commit carries `[skip ci]`.
- One renderer for preview and export (`src/card.ts`). Never add a second one.
- `src/card.ts` must stay in `files`; the island imports it from the tarball.
- No runtime dependencies, no CSS. Network calls only in `src/cardpage/api.ts`; the print designer never makes one.
- `src/cardpage/CardPage.tsx` is the one card renderer for the editor preview and the public page; it re-checks the card with `normalize` and renders text only.
- Stay inside the `0.2.x` line. The site pins `^0.2.0`, so a minor bump needs a coordinated repin.
- Follows the TDS quality standard (`../tds-ops/standards/quality.md`): no AI slop, clean code.

## Topic files

| File | Read before |
|---|---|
| [docs/agents/architecture.md](docs/agents/architecture.md) | Changing the renderer, colours, `files` or dependencies |
| [docs/agents/cardpage.md](docs/agents/cardpage.md) | Touching the digital business card (`src/cardpage/`, its editor) |
| [docs/agents/conventions.md](docs/agents/conventions.md) | Touching any markup or styling in `islands/` or `tools/` |
| [docs/agents/testing.md](docs/agents/testing.md) | Writing or changing tests |

Workspace rules: `../CLAUDE.md`. Cross-repo state: `../MIGRATION-STATUS.md`.
