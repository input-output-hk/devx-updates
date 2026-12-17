# lib/readiness

The library behind the readiness registers and the `/map/readiness` and `/map/dijkstra` pages. Everything here runs
at build time or from `npm run readiness` (`scripts/readiness/cli.ts`); nothing runs in the browser.

## How it fits together

- **Collection.** `discovery.ts`, `collect*.ts` and one adapter per ecosystem (`yarn.ts`, `pnpm.ts`, `bun.ts`,
  `npm-roots.ts`, `cabal.ts`, `go.ts`, `gradle*.ts`, `poetry.ts`, `uv.ts`) read each catalog tool's committed
  lockfiles and manifests and record which boundary components it depends on. Nothing is installed.
- **Storage and replay.** `store.ts`, `snapshot-*.ts`, `comparison*.ts`, `report-*.ts`, `replay.ts` and
  `rebuild.ts` write the content-addressed snapshots in `data/readiness/` and check that a report can be rebuilt from
  them.
- **Dijkstra registers.** Each file parses and validates one register in `content/readiness/dijkstra/`:
  `dijkstra.ts` (changes), `boundary.ts`, `surfaces.ts`, `leads.ts`, `transitive.ts`, `unlocks.ts`, `upgrades.ts`,
  `devnet.ts` and `tracking.ts`. `critical-path.ts` and `fix-graph.ts` derive the fix order from them.
- **Site views.** `dijkstra-site.ts`, `dijkstra-history.ts`, `hardfork-states.ts`, `site.ts` and `site-reports.ts`
  turn the registers into what the pages render.

## Tests

Each module's tests sit beside it as `*.test.ts`. Run them all with `npm run test:readiness`. They use recorded
outputs and fixtures, never a live network or node, and they load every committed Dijkstra register through the site
view. See `docs/HARDFORK-READINESS.md` for the full check sequence.
