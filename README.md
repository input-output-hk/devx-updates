# IOG's Developer Proposal Initiative

This website contains the information and updates IOG's Developer Proposal Initiative funded by the treasury

## Hardfork readiness

The readiness work answers one question: **which tools in the Cardano developer catalog stop working after the
Dijkstra hard fork (protocol version 12), why, and which upstream fixes would unblock the most of them?** The answer
is published on the site at `/map/dijkstra`. The rule throughout is that *unknown means work to do, never an implicit
pass*.

### How it works

Each step writes a register (a JSON or YAML file) in `content/readiness/dijkstra/`. Each register builds on the ones
before it.

1. **What changes** (`changes.json`). Every change Dijkstra makes, tied to the exact source lines in a pinned
   cardano-node release, and grouped by *surface*: block encoding, transaction encoding, era identity,
   node-to-client protocol, Plutus, protocol parameters, and so on.
2. **Which components must adapt** (`boundary.json`). The libraries and services that implement those surfaces, such
   as gouroboros, Pallas, CSL, CML, Ogmios, Kupo, db-sync and Blockfrost. Each one gets an evidence-backed status:
   gap, in progress, released, and so on.
3. **Which tools are exposed** (`classification.json`, `transitive.json`, `leads.json`). Catalog tools are scanned
   for the components they depend on, directly or only through a lockfile. Each possible exposure is then confirmed
   or ruled out by reading the tool's shipped code.
4. **What the fork actually does** (`devnet.json`). A local one-pool devnet is forked into Dijkstra, and real
   versions of the components and tools are run against it. Each check records pass or fail with logs. This is the
   test layer; see below.
5. **What to fix first** (`unlocks.json`, `upgrades.json`, `critical-path.json`). From the above, work out how many
   tools each upstream fix unblocks, what upgrading costs once a fix is released, and the order of fixes. The site
   draws this as the critical-path graph.
6. **Follow-up** (`tracking.yaml`). Decisions kept by hand: tools that were dismissed, components marked ready, for
   example from a tested fork. Day-to-day outreach status lives in the GitHub project, not here.

Separately, `data/readiness/` holds a replayable dependency graph of the catalog. It is used to work out who must
upgrade once a component ships a fix.

### How it's tested

There are two kinds of test, and they answer different questions.

- **Hard-fork tests: does this tool work on Dijkstra?** These run real software. The devnet recipe and its
  per-ecosystem probes (Go, Rust, JS, Python, JVM, Ogmios, Blockfrost and db-sync) are in
  `scripts/readiness/devnet/`. There are also offline diagnostics for single components, such as
  `scripts/readiness/ledgerjs-dijkstra/` and `scripts/readiness/aiken-dijkstra-smoke.py`. The raw output of every
  run is kept, with checksums, in `content/readiness/dijkstra-runs/<date>/`. The pass and fail results are recorded in
  `devnet.json`. When a register is replaced, the previous assessment is archived in
  `content/readiness/dijkstra-history/`.
- **Repository tests: is the evidence consistent?** `npm run test:readiness` runs the unit tests in
  `lib/readiness/*.test.ts` on recorded fixtures. `npm run readiness -- check-*`, `validate` and `replay` check that
  every register parses, refers only to known changes, components and tools, and cites sources that still say what
  is claimed. CI runs these; they never touch a node.

A devnet result can't be replayed byte for byte, because keys, hashes and slots change between runs. Rerunning the
recipe should reproduce the same pass and fail results.

### Where things live

| Path | What's there |
| --- | --- |
| `content/readiness/dijkstra/` | The current registers ([README](content/readiness/dijkstra/README.md)) |
| `content/readiness/dijkstra-runs/` | Raw evidence from each test run, with a README of exact commands |
| `content/readiness/dijkstra-history/` | Earlier complete assessments, kept byte for byte |
| `scripts/readiness/` | The CLI and every test runner ([README](scripts/readiness/README.md)) |
| `lib/readiness/` | Parsers, analysis and site views, with their unit tests ([README](lib/readiness/README.md)) |
| `data/readiness/` | Dependency-graph snapshots and evidence |
| `app/map/dijkstra/` | The site pages: overview, devnet, changes, evidence, history |

### Further reading

- [Dependency mapping and hardfork readiness](docs/HARDFORK-READINESS.md): current state of the Dijkstra assessment and the dependency graph, how they work, decisions, known limits, and next evolutions.
- [Dependency review task briefs](docs/DEPENDENCY-REVIEW-TASKS.md): manually launched discovery, challenge, and evidence-verification tasks.
- [Readiness operations](docs/READINESS-OPERATIONS.md): collection, native profiles, review packets, evidence replay, and scheduled discovery.
