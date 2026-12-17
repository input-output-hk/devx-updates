# scripts/readiness

Everything that produces hard-fork readiness evidence. The library these scripts use is in `lib/readiness/`; the
evidence they produce is in `content/readiness/` and `data/readiness/`.

- `cli.ts`: `npm run readiness -- <command>`. Discovery and collection (`inventory`, `discover`, `collect`,
  `refresh-native`, `report`), register checks (`check-changes`, `check-boundary`, `check-leads`, `check-upgrades`,
  `check-devnet`), derived registers (`classify-surfaces`, `transitive`, `unlocks`) and integrity (`validate`,
  `replay`, `diff`). `npm run readiness -- help` lists them all.
- `devnet/`: the local Dijkstra devnet and the probes that run real tools against it. This is where most Dijkstra
  test results come from.
- `ledgerjs-dijkstra/`: offline Dijkstra diagnostic for the Ledger hardware-wallet library.
- `aiken-dijkstra-smoke.py`: Aiken smoke test (see `docs/AIKEN-DIJKSTRA-DIAGNOSTIC.md`).
- `bump-solve/`: checks whether a tool still builds after raising a dependency pin.
- `gradle-worker.sh`, `gradle-resolution.init.gradle`, `poetry-capture.py`: helpers that let collection read Gradle
  and Poetry dependency graphs in isolation, without installing projects.
- `fixtures/`: test inputs for the unit tests in `lib/readiness/`.

See `docs/HARDFORK-READINESS.md` for the overall model and `docs/READINESS-OPERATIONS.md` for the routine.
