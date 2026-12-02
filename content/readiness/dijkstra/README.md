# Dijkstra change, boundary, classification and lead registers, and the unlock report

`changes.json` lists what the Dijkstra hard fork (protocol version 12) changes,
which **surface** each change touches, when it takes effect, and the exact source
lines it rests on. It is the input for the boundary register (R2) and the
classification of catalog tools (R3) described in
[Dependency mapping and hardfork readiness](../../../docs/HARDFORK-READINESS.md).

## What it is pinned to

The current target is the official [cardano-node 11.2.1 tag](https://github.com/IntersectMBO/cardano-node/releases/tag/11.2.1),
revision `90bc1cd9380a78a63091ff673f8c5693152c8f60`, published 2026-11-10 and marked **prerelease** by GitHub.
Versions and source revisions come from its release dependency table, retained with the run evidence.
Earlier assessments are preserved byte for byte, with SHA256 checksums: the integration-node assessment in
`content/readiness/dijkstra-history/2026-10-26-integration/`, the first tagged-node assessment (2026-11-01) in
`content/readiness/dijkstra-history/2026-11-01-node-11.2.0/`, the last 11.2.0 assessment (2026-11-09 to 2026-11-11) in
`content/readiness/dijkstra-history/2026-11-11-node-11.2.0/`, and the first 11.2.1 assessment (2026-11-23 to 2026-11-27) in
`content/readiness/dijkstra-history/2026-11-27-node-11.2.1/`, and the 2026-12-01 refresh, the last with Blockfrost as a
boundary component, in `content/readiness/dijkstra-history/2026-12-01-node-11.2.1/`.

The node repository also has signed tags 11.2.2 (2026-11-17, ouroboros-consensus 5.4.0.1) and 11.2.3 (2026-11-19,
cardano-protocol 0.2.0.2, and cardano-testnet defaulting to Dijkstra). Their GitHub releases are still drafts, so they
have no published binaries or checksums, and on 2026-12-01 the target stays 11.2.1, the newest published release.

| Component | Version | Source commit |
| --- | --- | --- |
| cardano-ledger-dijkstra | 0.5.0.0 | `95b36905` |
| cardano-ledger-conway | 1.24.0.1 | `95b36905` |
| ouroboros-consensus | 5.4.0.0 | `808e4005` |
| ouroboros-network | 2.0.0.0 | `4646039f` |
| plutus-ledger-api | 1.71.0.0 | `261766ad` |
| cardano-api | 11.12.0.0 | `c727cd63` |
| cardano-cli | 11.7.0.0 | `24c05829` |

11.2.1 is a maintenance release on 11.2.0. Its ledger revision is two commits after 11.2.0's and has the same Dijkstra
CDDL; every change citation was re-read there (`check-changes --verify-sources`). One of the two commits fixes a regression
in `cardano-ledger-binary` 1.10.0.0: node 11.2.0 encoded and decoded pool relay IPv4 addresses with their bytes swapped,
while 11.1.3 and 11.2.1 use network order. Consensus 5.4 changes memory use around ledger snapshots, and the header
protocol version becomes 11.3, but only with experimental hard forks off: the Dijkstra devnet still emits 12.0. CLI 11.7
adds the options to build guards and account balance intervals.

The baseline is node 11.1.3 (ouroboros-consensus 4.2.1.0, `82ecba32`). Feature
scope and activation follow the Hard Fork Working Group's
[Dijkstra scope](https://github.com/IntersectMBO/cardano-node/issues/6634), retrieved 2026-10-19.

## Changes by surface

| Surface | Changes | Typical tools exposed |
| --- | --- | --- |
| node-to-client-protocol | `n2c-only-v23` | Local chain-sync/query/submit clients and libraries |
| era-identity | `era-dijkstra` | Anything with a closed era list |
| block-encoding | `block-body-non-segregated`, `header-version-info`, `leios-peras-consensus` | Chain followers, indexers, explorers |
| transaction-encoding | `mempool-tx-is-valid`, `nested-transactions`, `guards`, `account-enhancements`, `removed-encodings`, `mempool-cross-era` | Serialization libraries, transaction builders, wallets |
| transaction-rules | `nested-transactions`, `account-enhancements`, `plutus-legacy-mode`, `withdrawal-drep-requirement` | Builders, wallets, dApps |
| plutus-language / plutus-script-context | `plutus-v4`, `guards` | Script languages, evaluators, cost-model handling |
| protocol-parameters | `protocol-parameters`, `plutus-v4` | Query clients, fee calculators, governance tools |
| stake-pool-registration | `pool-bls-key` | Pool explorers/registries, SPO tooling |
| cardano-cli / cardano-api-haskell | `cli-dijkstra` | Operator scripts, Haskell consumers |
| consensus-participation | `leios-peras-consensus` | Block producers |
| node-configuration | `dijkstra-genesis-config` | Configuration and genesis generators, devnet tools, SPO tooling |

`query-pparams-encoding` also touches protocol-parameters and node-to-client:
local-state-query answers for current and future protocol parameters grow from
Conway's 31 positional fields to 54.

## Findings that need attention first

1. **Node-to-client V23 only (`n2c-only-v23`).** 11.2's consensus drops V16–V22.
   Clients that cannot negotiate V23 disconnect as soon as a node upgrades,
   *before* the fork activates. This is the earliest break in the timeline.
2. **Every block decoder breaks at the fork.** The block body is no longer
   segregated and `invalid_transactions` is gone. The target CDDL also replaces
   the header's `protocol_version`, but the node at the tagged revision
   still emits the ten-field Praos header (devnet check `block-shape`), so a
   decoder that follows the CDDL header breaks too.
3. **Conway-built transactions can fail after the fork.** Consensus re-decodes
   older-era transactions as Dijkstra (`mempool-cross-era`), and Dijkstra drops
   certificate types 0/1 and array-encoded redeemers (`removed-encodings`). At
   the pinned commit, `cardano-cli latest` still builds Conway transactions.
   On the devnet, Conway-built payments, deposit registrations, required
   signers and metadata are accepted; a deposit-less registration is rejected
   as an era mismatch (`cross-era-submission`).
4. **Closed enums.** New native-script type 6, redeemer tag 6, script/language
   tag for PlutusV4, body keys 23–27, witness key 8, parameter keys 34–56.

## Checked and unchanged

`unchanged` in `changes.json` cites areas read at the target and found unchanged:

- **Node-to-node versions** (`node-to-node-versions`): node 11.2 offers V14–V16
  with V15 as latest released, exactly like node 11.1. Peras diffusion is behind
  consensus feature flags and the node starts with none, so relays and
  alternative node implementations see no node-to-node change at the upgrade.
- **Local-state-query set** (`query-set`): only Shelley query version 15 inside
  V23, as before. Answers change shape with the era instead
  (`query-pparams-encoding`).

## Devnet setup (R4)

`dijkstra-genesis-config` is what a Dijkstra devnet needs: the node reads
`DijkstraGenesisFile` and `TestDijkstraHardForkAtEpoch` only with
`ExperimentalHardForksEnabled: true`, which also makes it forge protocol
version 12. cardano-testnet's default configuration leaves that flag off since
PR 6541, so a `--dijkstra-era` testnet must set it explicitly. The genesis file
holds the 24 upgrade parameters, including the PlutusV4 cost model as an array.

## Devnet run (`devnet.json`, R4)

Node 11.2.1 runs a one-pool devnet that enters Dijkstra at epoch 2. Two governance hard forks raise the protocol version
from 10 to 12 before the transaction matrix. The 2026-12-01 run reran every check on a fresh chain with the same 32
transaction encodings as 2026-11-23, against the newest release of each component (and the newest IntersectMBO fork
commits of Ogmios and Kupo), plus db-sync's dijkstra-0-0 release. Logs, fixtures, resolved build inputs and checksums are
retained under `content/readiness/dijkstra-runs/2026-12-01/`; the recipe is in `scripts/readiness/devnet/`. Only what ran
that day is recorded; earlier results stay in the archived assessments and on `/map/dijkstra/history`.

| Check | Result |
| --- | --- |
| `fork-to-pv12` | Dijkstra PV12; 54 protocol parameters. |
| `n2c-handshake` | Only V23 accepted; gouroboros v0.224.1, Ogmios v7.0.0, Kupo v2.12 and db-sync 13.8.0.0 connect. |
| `cross-era-submission` | Unchanged: Conway payment, deposit registration, key-hash signer and metadata accepted; deposit-less registration rejected. |
| `advanced-transactions` | Unchanged: direct deposit, sub-transaction, PlutusV4 reference script, native and PlutusV4 guards and a balance interval accepted; an unmet interval rejected. |
| `block-shape` | Ten-field header (protocol version 12.0), non-segregated body; gouroboros v0.224.1 decodes all 186 Dijkstra blocks. |
| `service-decoding` | Ogmios v7.0.0 and Kupo v2.12, still the newest releases, exit on the first Dijkstra block. |
| `tx-era-detection` | gouroboros v0.224.1 still reports ordinary Dijkstra transactions as Conway, line for line as v0.221.0. |
| `tool-upgrades` | txtop v0.17.0 connects; **raised to gouroboros v0.221.0 it now lists a Dijkstra payment** (twice). It no longer builds with gouroboros v0.222.0 or later (`Connection.Close` takes a context). |
| `pallas-chain-sync` | v1.5.1, now a **stable** release (and main's head), decodes Conway but no Dijkstra block. |
| `pallas-transactions` | v1.5.1 decodes all 32 encodings with an explicit era and unstable; era detection still fails. |
| `cml-decoding` | CML 6.2.0 decodes the Conway control; no Dijkstra block or three-element transaction. |
| `js-sdk-transactions` | @cardano-sdk/core 0.47.1 and @laceio/cardano 0.1.1 fail on balance intervals; @laceio/cardano 0.2.0-canary.3 (still the newest canary) round-trips all 32 with the on-chain ids. |
| `db-sync-and-blockfrost` | db-sync 13.8.0.0 (still the newest numbered release) stops at the first PlutusV4 script; Blockfrost RYO v7.0.1 serves the rest, /network/eras answers HTTP 500. |
| `db-sync-dijkstra-tag` | **db-sync dijkstra-0-0 (8b548af1) indexes every Dijkstra feature from genesis**: sub-transactions and their spends, direct deposits, guards, balance intervals, PlutusV4, pool BLS keys and the 24 new parameters, all matching the node. |
| `db-sync-dijkstra-redeemers` | In dijkstra-0-0 a guard redeemer has no script hash, and every Dijkstra-era redeemer is stored with fee 0 (getPrices has no Dijkstra case; reported on issue #2194 the same day). |
| `csl-decoding` | CSL 17.0.0, 15.0.3 and 18.0.0-beta.1 decode no Dijkstra block or new body. |
| `pycardano-transactions` | PyCardano 0.19.2 fails on Dijkstra metadata and on every new body. |
| `jvm-codecs` | Yaci 0.5.0-pre17 decodes all 192 Dijkstra blocks. cardano-client-lib 0.8.0-pre8: 31 of 32 ids with Era.Dijkstra (not the PlutusV4 guard); 0.7.3 fails on guards and Dijkstra metadata. |
| `fork-chain-sync` | **Ogmios fork a29c0502 now also reads the node's versioned configuration**; full Dijkstra transactions as before. **Kupo fork 52a9bfd5 now also indexes the whole chain through the Ogmios fork** (PR #28), sub-transaction outputs and their spends included, and reads the versioned configuration. |
| `fork-ogmios-api` | Ogmios fork a29c0502 evaluates a PlutusV4 guard, submits, follows the mempool, answers a rejected submission, and returns every node protocol parameter. |
| `blockfrost-dijkstra-data` | With plutusV4 added to db-sync 13.8.0.0's enum by hand, Blockfrost v7.0.1 still misses sub-transactions and direct deposits, answers outside its schema for PlutusV4 and guards, and fails on /network/eras. |
| `blockfrost-platform-submit` | 1.0.0 cannot connect to node 11.2.1; main (d5a48256, unchanged) rejects all 27 three-element encodings. |
| `ccl-quicktx` | 0.8.0-pre8 and 0.7.3: QuickTx stake registration and deregistration still rejected; 0.7.3 also writes duplicate vkey witnesses and a wrong script integrity hash for shared datum hashes. |
| `ccl-dijkstra-transactions` | 0.8.0-pre8: every Dijkstra feature it models is accepted; a missing guard witness and an unmet interval are rejected. |

Components that published nothing new since 2026-11-23 (CSL, CML, PyCardano, cardano-client-lib, Yaci, Blockfrost,
blockfrost-platform, Aiken v1.1.24, @laceio/cardano's canary) were rerun at the same version with the same semantic
result; block counts, hashes and slots differ, which is not progress.

Offline, outside `devnet.json`: ledgerjs v8.2.0's host probe (`ledgerjs-8.2.0-host-results.json` in the run) shows all
14 transactions with a Dijkstra-only field now rejected with "unknown transaction field" instead of being signed without
it, as v8.1.0 did; a pool registration's BLS key is still dropped silently.

Not run: Koios (it reads the db-sync tables), required top-level guards, the historical patched gouroboros controls and
cardano-node-api, db-sync master (unchanged at c49b7268 since its 2026-11-27 run) and hosted Blockfrost. Source progress
remains separate from runtime results: a newly published release is not an end-to-end devnet pass.

## Not yet covered

- JSON representations in cardano-api/cli beyond the era commands.

## Boundary register (`boundary.json`)

`boundary.json` records 61 components, re-observed at their default-branch heads, releases and cited trackers
on 2026-12-01; the components without evidence were last searched again at their heads on 2026-11-23. Earlier pinned evidence is retained where the behavior is unchanged. It gives
a status for each surface group: `gap` (cited code cannot work against the
target), `no-evidence` (nothing found; never a pass), `tracked`, `in-progress`,
`released` and `verified` (R4). `in-progress` needs visible work toward the
target definitions (a branch, an open pull request or unreleased code); a
release built only against superseded Dijkstra definitions, with no such work,
is a `gap`. A component counts as its worst status. Source
evidence is pinned like the change register; issue and pull-request evidence
records URL, state and date.

| Worst status | Components |
| --- | --- |
| gap | 41: cardano-serialization-lib-csl, cardano-multiplatform-lib-cml, pallas, gouroboros, bloxbean-cardano-client-library, pycardano, cometa-js, buildooor, ouroboros-miniprotocols-ts, cardano-data-lite, evolution-sdk, cardanosharp, typhonjs, whisky, elm-cardano, cquisitor-lib, ledgerjs-hw-app-cardano, cardano-hw-interop-lib, cardano-wallet, oura, dolos, carp, scrolls, cf-ledger-sync, cardano-graphql, koios, cardano-rosetta-java, mithril, hydra, aiken, opshin, helios, scalus, uplc-turbo, julc, meshjs-mesh-sdk, lucid-evolution, blaze, atlas, cardano-transaction-lib-ctl, kuber |
| no-evidence | 3: ouroboros-network-js, plu-ts, cncli |
| in-progress | 11: cardano-js-sdk, yaci, apollo, amaru, dingo, ogmios, kupo, yaci-store, adder, utxorpc, yaci-devkit |
| released | 5: cardano-c, cardano-db-sync, plutus-plutus-core, plutarch, plutigo |


Maestro (deprecated, 2026-10-22) and Blockfrost (winding down, 2026-12-02) are
not boundary components: neither will be fixed for Dijkstra, so the
classification treats any shipped call to either as a gap until the tool moves
provider (see below). Blockfrost announced on 2026-12-01 that it is shutting
down (Preview 2026-12-15, Preprod 2026-12-30, Mainnet 2027-01-31). Dolos's
minibf and Demeter serve a Blockfrost-compatible API, so most consumers only
change the endpoint their Blockfrost client calls. Blockfrost's own backend
(the `blockfrost` catalog entry, blockfrost-backend-ryo) is dismissed; its
devnet results stay as evidence, now recorded against the tool.

The 35 components that had no evidence were re-observed at their heads on
2026-10-20 and judged by what their code enumerates: transaction-body keys
ending at 22 (Dijkstra adds 23–27 and redefines 14), parameter-update keys
ending at 33 (Dijkstra adds 34–56), Plutus languages ending at V3, pool
parameters without the BLS key, era tables ending at Conway, script contexts
without V4's fields, and Pallas or Yaci versions that cannot decode Dijkstra
blocks. Transaction rules stay `no-evidence` unless code specific to a rule
change was found.

What changed on 2026-12-01 (every check rerun on 11.2.1; no new node release):

- cardano-db-sync: transaction encoding, protocol parameters and pool registration move from gap to **verified**. Its
  maintainers publish `dijkstra-0-0` (8b548af1, 2026-10-30) as the db-sync release for Dijkstra networks, so the tools
  that read db-sync (Blockfrost, Koios, GraphQL and others) can start their updates on it; on the devnet it indexed every
  Dijkstra feature (`db-sync-dijkstra-tag`). Its schema is marked provisional, and two things are still open
  (`db-sync-dijkstra-redeemers`, issue #2194): guard redeemers have no script hash, and every Dijkstra-era redeemer is
  stored with fee 0. The numbered release 13.8.0.0 and master still stop at the first PlutusV4 script, and anything that
  deploys an older db-sync (Guild Operators downloads 13.7.2.1) still breaks; service channels carry no version, so the
  classification cannot tell those deployments apart. db-sync leaves the fix order and its consumers' 99 decisions on
  its gap were removed (see the lead section).
- Ogmios and Kupo: still in progress here, since nothing is merged upstream or released, but **marked ready by hand**
  (`tracking.yaml` `ready`) so the critical path shows them green: the IntersectMBO forks come from a trusted source and
  pass every check, so developers can use them until upstream releases. Ogmios fork a29c0502 now reads the node's
  versioned configuration (PR #42) and labels native-script guard origins (PR #45); its checklist (issue #21) was closed
  on 2026-11-28 with every fork item done. Left there: the two governance-state queries in Dijkstra. Kupo fork 52a9bfd5
  now indexes the whole chain through the Ogmios fork too (PR #28).
- Mesh: transaction rules move from in-progress to released. 1.9.2 (npm, 2026-11-28) contains PR #871, the
  deposit-bearing stake certificates; consumers pinned below it (epora-wallet, masumi, the IBC incubator) inherit a gap,
  read in `leads.json`. 1.9.2 also drops `@meshsdk/core-csl` (PR #868), so Mesh no longer reaches CSL through Whisky.
- Pallas v1.5.0 and v1.5.1 are now stable releases with the Dijkstra era behind `unstable`; on the devnet v1.5.1 decodes
  every transaction with the era named and no Dijkstra block, as rc.3 did. Open PRs #875 and #885 change the block and
  header decoders. Dolos (2.0.0-beta.2) pins 1.5.1 with `unstable`, Oura 1.5.1 and Mithril 1.5.0 without it: all still gaps.
- gouroboros v0.224.1: same results as v0.221.0. From v0.222.0 `Connection.Close` takes a context, so tools on
  v0.221.0 or older (txtop's release) need a code change to raise their pin.
- ledgerjs v8.2.0 (2026-11-25) rejects transactions with Dijkstra-only fields instead of silently signing them without
  those fields; the fields are still unsupported and a pool BLS key is still dropped. cardano-hw-cli 1.21.0-beta.1 pins it.
- cardano-c 2.0.0-rc.7 and Cometa 2.0.0-rc.5 add the Dijkstra pool-owner witness exemption and follow cardano-ledger
  74fce164 (later than 11.2.1's ledger; parameter 55 becomes a per-byte cost). Cometa still has no pool BLS key.
- New links followed (not run): yaci-store's Dijkstra indexing issues and guard-redeemer PR #1426, Mithril's
  dev-dijkstranet network, Amaru's Dijkstra scope issues, and the open PRs removing the Maestro provider from Blaze,
  Evolution SDK and Whisky.

What changed on 2026-11-25 (cardano-js-sdk is maintained as lace-sdk):

- cardano-js-sdk's code moved to [input-output-hk/lace-sdk](https://github.com/input-output-hk/lace-sdk) in October 2026
  and is published as `@laceio/cardano` (with `@laceio/cardano-ledger` and `@laceio/cardano-trezor`). It is the same
  project, so it keeps its `cardano-js-sdk` id here. `@laceio/cardano/core` exports every name `@cardano-sdk/core` does,
  and most dependents move by renaming imports; the fluent transaction builder, `CmlBip32Ed25519` and two CIP-8 helpers
  are not carried over. The `@cardano-sdk` packages stay published at the versions it was taken from and are to be
  deprecated: Dijkstra fixes ship only in `@laceio/cardano`, so dependents have to move to get them. Lockfile links now
  count `@laceio/cardano*` as cardano-js-sdk; the manifest rule follows at the next full rescan, as changing it
  invalidates the scan cache (no catalog tool depends on `@laceio` yet).
- Transaction encoding and protocol parameters move from gap to in-progress; cardano-js-sdk is now in progress on every
  surface. The `@laceio/cardano` 0.2.0-canary.3 prerelease decodes and re-encodes byte for byte all 32 encodings of the
  2026-11-23 devnet with the on-chain ids, balance intervals included, and reads parameter-update keys 38–56. Its newest
  stable release, 0.1.1, is `@cardano-sdk/core` 0.47.1's code and fails the same way. Nothing stable has the work yet.

What changed on 2026-11-24 (fork rerun on the 2026-11-23 chain):

- Ogmios: protocol parameters move from gap to in-progress. The IntersectMBO fork at 20c383a2 (PR #41) answers every
  Dijkstra parameter with the node's values. Ogmios is now in progress on every surface; nothing is upstream or released.
- Kupo: transaction encoding moves from gap to in-progress. The fork at e9ef0be3 (PR #19) indexes sub-transactions and
  the whole devnet chain. Behind Ogmios instead of a node it still refuses Dijkstra blocks.
- Neither is a fix step any more, so the order below has 19 steps. Four Ogmios clients that had been counted broken only
  through Ogmios were read: cab, kogmios and OgmiosDotnet break on their own code (closed era or Plutus language types,
  schema-validated or renamed protocol parameters, cab's deposit-less stake registration); xogmios passes Ogmios's JSON
  through and now waits on Ogmios's verdict.

What changed on 2026-11-23 (node 11.2.1):

- Yaci: block decoding moves from gap to in-progress. 0.5.0-pre17 decodes every Dijkstra block on the devnet; it is a
  prerelease, so consumers on 0.4.x are not counted as fixed.
- cardano-client-lib: the era-aware reader and Dijkstra models (PR #748) are released in 0.8.0-pre8 and accepted on the
  devnet; kept in progress for the same reason. QuickTx stake registration is still a gap.
- cardano-js-sdk: transaction encoding becomes a gap. 0.47.1 cannot decode balance intervals: it keys them by credential,
  the target by reward account. Issue #1759 asks for the definitions to be updated.
- Ogmios: the IntersectMBO fork now serialises full Dijkstra transactions, evaluates, submits and follows the mempool, so
  transaction encoding and Plutus move from gap to in-progress; protocol parameters stay a gap. Nothing is upstream.
- plu-ts (Pebble): 0.5.0's experimental-v4 target, mirroring plutus-ledger-api 1.71.0.0, makes Plutus language and script
  context released; transaction encoding stays without evidence (Pebble builds with buildooor).
- julc: script context moves from no evidence to a gap: its evaluator refuses Dijkstra guard redeemers.
- Mesh: transaction rules move from no evidence to in-progress (PR #871, deposit-bearing stake certificates, merged and
  unreleased). utxorpc's spec PR #215 is merged, not released.
- Blockfrost v7.0.1, Pallas v1.5.0-rc.3, gouroboros v0.221.0, CSL 18.0.0-beta.1, db-sync 13.8.0.0 and the Kupo fork were
  re-tested: no status change. Oura and Dolos now pin Pallas 1.5.0-rc.3, which still decodes no Dijkstra block.

What changed on 2026-11-11:

- Blockfrost: transaction encoding moves from no evidence to a gap. Past db-sync's PlutusV4 stop, v7.0.0 serves a wrong
  UTxO set after a sub-transaction and misses direct deposits; PlutusV4 scripts come back as a type its API schema does
  not allow. The run-your-own backend has no submission endpoint, as the previous summary wrongly said;
  Blockfrost's open-source submission path is blockfrost-platform, now assessed under this component. Its 1.0.0
  release cannot connect to node 11.2. Main connects but rejects every Dijkstra transaction before the node sees it.
  No Blockfrost repository has an issue, pull request or branch about Dijkstra.
- cardano-db-sync: past the PlutusV4 stop, 13.8.0.0 reads only top-level transaction bodies and stops indexing at the
  first spend of a sub-transaction's output; direct deposits are recorded nowhere.

What changed on 2026-11-10:

- Ogmios and Kupo: the node team is porting both to the node 11.2 libraries in its own forks (IntersectMBO/ogmios,
  IntersectMBO/kupo). Block decoding moves to in progress on the strength of the forks' devnet runs. Both stay gaps:
  the Ogmios fork stubs Dijkstra transaction contents, protocol parameters and mempool monitoring, the Kupo fork stops
  at sub-transactions, and nothing is merged upstream or released. Neither is marked done until the work is merged into
  CardanoSolutions/ogmios and CardanoSolutions/kupo.

What changed on 2026-11-09:

- gouroboros: block decoding is verified from v0.217.0 (the ten-field header is accepted). Era detection still reports
  ordinary Dijkstra transactions as Conway, and block transactions come back in the Conway shape; it stays a gap.
- cardano-db-sync 13.8.0.0 is released on node 11.2.0 and decodes Dijkstra blocks, but exits on the first PlutusV4
  script (`scripttype` has no `plutusV4`). It stays the first fix in the order.
- Blockfrost RYO v7.0.0 (prerelease) serves Dijkstra data from that db-sync; its `/network/eras` gap is reproduced.
- Pallas v1.5.0-rc.1 carries the Dijkstra era behind `unstable` but still decodes no block from the node.
- Yaci becomes a gap: its newest release decodes no Dijkstra block, and the parsing work sits on a feature branch.
- cardano-client-lib 0.8.0-pre7 drops direct deposits and sub-transactions when decoding, so it computes the wrong id.

What changed on 2026-11-01:

- cardano-c 2.0.0-rc.6 contains the new parameter, witness and nested-transaction structures; it is a prerelease, not a runtime verification.
- Plutarch 1.15.0 contains the V4 module and target Plutus API. Cometa 2.0.0-rc.4 has partial coverage; pool BLS handling still has a gap.
- Apollo and Adder show implementation progress; their unsupported paths remain explicit.
- db-sync master now pins node 11.2.0. Its current release still fails at the first Dijkstra block and remains an upstream blocker.

## Classification of all catalog tools (`classification.json`)

`classification.json` records, for every one of the 268 catalog tools, which
changed surfaces it touches, through which channel, and the readiness it
inherits. Each tool's repository was scanned at its default-branch head:

- **implements**: the tool is a boundary component (R2) or the 11.2 component
  set itself (cardano-node, cardano-cli, cardano-submit-api, cardano-testnet).
- **dependency**: a manifest depends on a boundary component or on the Haskell
  ledger/consensus/API packages. When R2 names the release that added a
  surface's support, a version constraint that cannot reach that release is a
  `gap` (Go pins exactly, Cargo and Poetry default to caret, Cabal `^>=` is a
  PVP major, lower bounds never count). Haskell pins of cardano-api,
  cardano-ledger, ouroboros-consensus/-network and plutus-ledger-api are
  compared the same way with the 11.2 component-set versions above.
- **service**: code calls Blockfrost, Koios, Maestro, Ogmios, Kupo, db-sync,
  UTxO RPC/Dolos, the cardano-wallet API, a node socket, cardano-cli commands
  or the submit API. Maestro is deprecated (2026-10-22), so a shipped call to
  it is a `gap` on era identity, transactions and protocol parameters until the
  tool changes provider.
- **marker**: closed era lists, PlutusV3 enums, cost models, raw CBOR codecs,
  segregated block-body fields, legacy stake certificates, script context,
  pool registration, node-to-client code or node configuration and genesis
  files (35 tools, among them Guild Operators, Yaci DevKit, Hydra, Mithril,
  Dandelion and Plutip). Markers show a surface is touched
  but never set readiness.

Prose (docs, READMEs, changelogs) and comments in manifests never establish
exposure. Tests, examples, benchmarks, demos, playgrounds and workshops are
**auxiliary**: their hits are kept with `scope: "auxiliary"` but never set
readiness, and a tool coupled only there has exposure `auxiliary`. So are
development-only manifest declarations: a published npm library's
`devDependencies` (applications bundle theirs and keep them shipped), Cargo
`dev-dependencies`, Cabal `test-suite`/`benchmark` stanzas, Gradle test
configurations and Maven test scope. Every hit
records path, line and a quote at the scanned revision; dependency hits also
keep up to twelve versioned manifest lines (`pins`) for the constraint checks.
Each scanned tool records whether its repository is archived and when it was
last pushed.

| Exposure | Tools |
| --- | --- |
| implements | 65 |
| dependency | 91 |
| service | 40 |
| auxiliary only | 4 |
| marker only | 10 |
| none found | 17 |
| no public source | 41 |

On 2026-12-01, changed surfaces touched through shipped coupling (implements, dependency or service): transaction
encoding 176, era identity 173, protocol parameters 173, PlutusV4/language 164, node-to-client 151, block encoding 143,
transaction rules 133, stake-pool registration 122, script context 75, cardano-cli 45, consensus participation 28,
cardano-api 27, node configuration 4. The most used services in shipped code are Blockfrost (66), Ogmios (64), node
sockets (61), cardano-cli (45), Koios (40), db-sync (36), Kupo (34), UTxO RPC (27), the submit API (26) and Maestro (11).
These counts are recomputed from `classification.json`; the 2026-11-23 figures came from an earlier counting and do not
compare one to one.

Readiness of the 207 tools outside the boundary: 101 gap, 12 in-progress, 18 upstream, 4 released, 72 unassessed.
Eleven catalog repositories are archived, among them cardano-node-api, cardano-rosetta-legacy and Nami.

The 2026-12-01 rescan also counts lace-sdk's `@laceio/cardano`, `@laceio/cardano-ledger` and `@laceio/cardano-trezor` as
cardano-js-sdk in manifests, as lockfiles already did.

The scan is lexical: a dependency proves coupling to a component, not use of a
changed feature. Every inherited gap is therefore read in shipped code and
decided in `leads.json`.

## Lead confirmation (`leads.json`)

`leads.json` decides, for every tool that inherits a gap, whether shipped code
actually reaches it, per tool, dependency and surface, each decision quoting
the lines it rests on:

- `confirmed`: a shipped path reaches the assessed gap.
- `not-reached`: shipped code uses that dependency outside the gap.
- `undetermined`: source reading cannot decide; execution or additional evidence is needed.

696 entries, 1,531 surface decisions (550 confirmed, 939 not reached, 42 undetermined); none is unreviewed, stale or orphaned.

On 2026-12-01, 186 stale leads moved to the newly classified revisions because every cited file was unchanged or changed
only outside a three-line window around the quote; 20 were re-read by hand. The rest:

- Removed with their gap channel: 99 decisions of 33 tools on db-sync's transaction, parameter and pool gaps (now
  released in dijkstra-0-0), Mesh through Whisky (1.9.2 dropped it), Sutra's Maestro calls (gone) and cardano-web3-js's
  db-sync deployment (gone in xray-js).
- New: Mesh through cquisitor-lib (confirmed: `@meshsdk/tx-emulator` validates every transaction with it when created with
  `validator: "cquisitor"`), Cometa through Koios (its new Koios provider reads parameters through Koios's Ogmios
  passthrough: confirmed; no era names: not reached), Mesh's transaction rules for its consumers pinned below 1.9.2
  (epora-wallet confirmed: its publish request passes any certificate type, a stake registration included, to Mesh 1.9.1;
  masumi and the IBC incubator build no stake certificates through Mesh), and dandelion-apis's node configmaps without a
  DijkstraGenesisFile (undetermined, like hydra-pay's).
- Re-read: Guild Operators no longer submits through Koios's Ogmios passthrough, but its deploy script installs and runs
  the latest Ogmios release, now one confirmed decision on every Ogmios surface; Oura, Dolos and Mithril read blocks
  through Pallas 1.5.x and stay confirmed; cardano-hw-cli now signs through ledgerjs 8.2.0 (still confirmed); the other
  re-reads only moved lines or files.

On 2026-11-26, cardano-hw-cli's CSL decisions were re-read and merged into one `not-reached`: v1.20.0 decodes
transaction files, witnesses and cost models with cardano-hw-interop-lib, and uses CSL only for key hashes, addresses
and, for Keystone, native scripts, key derivation and the device's vkey signatures. It still waits on
cardano-hw-interop-lib and ledgerjs-hw-app-cardano; the fix order is unchanged.

On 2026-11-23, 227 stale leads moved to the newly classified revisions because every cited file was unchanged or changed
only outside the cited hunk; 19 were re-read by hand (Oura and Dolos now pin Pallas 1.5.0-rc.3, still confirmed; Yano now
pins Yaci 0.5.0-pre17 and cardano-client-lib 0.8.0-pre8, its block API still confirmed through Yaci; cardano-web3-js moved
to the xray monorepo, unchanged; the IBC light client now tries only the Conway and Babbage block types, still confirmed).
Decisions whose gap channel disappeared were removed (the IBC incubator raised its gouroboros and plutigo pins; Yano dropped
Aiken; Gerolamo no longer pulls CSL). 83 decisions were new: Blockfrost transaction encoding for 58 tools (49 confirmed, 7
not reached, 2 undetermined), cardano-client-lib QuickTx stake registration for 11 (Yaci DevKit, Rosetta Java and the
client bindings confirmed), cardano-js-sdk balance intervals for 6 (Lace, Mesh, Nami and Blaze confirmed), julc for Yano
(confirmed: its default admission engine evaluates on julc) and cardano-client-lib, db-sync for cardano-web3-js (confirmed:
it deploys db-sync 13.7.1.0), and four own-code reads (none confirmed).

On 2026-11-09, 180 leads whose quoted lines were unchanged at the newly classified revision moved to it; 7 were re-read by hand (Dolos and Oura now pin Pallas 1.4, still confirmed; Gerolamo now evaluates Plutus through buildooor, now confirmed). 81 decisions on gaps that closed (gouroboros block decoding, db-sync block and era handling, Sorbet's removed CML) were removed, and 10 new ones decided: Yaci Store, Yaci DevKit, Yano, Yaci Bridge, Ledger Sync and Rosetta Java confirmed through Yaci's block decoding; cardano-client-lib (Yaci only in an unbuilt tool), Scalus and Mesh (Kupo only in comments) and Pebble's own V4 marker not reached.

Changed source citations were re-read and moved to the new revision only when the evidence still supported the decision.
Ambiguous or missing paths remain undetermined. The sections below describe historical reading passes; their counts are as of that pass.

Two kinds of decision were added on 2026-10-26:

- **Own code** (`via: "own"`, 130 decisions on 48 tools): the shipped marker
  lines of tools that are not boundary components. Confirmed for AdaLite,
  libcardano and cardano-wallet-sdk-dart (deposit-less stake certificates),
  stakepool-operator-scripts (era names in the min-UTxO calculation, unknown
  parameters in vote tallies), gastronomy (Conway `MintedTx` on chain
  transactions) and catalyst-voices (blocks through Pallas, PlutusV4
  reference scripts).
- **Open surfaces:** a component's `no-evidence`, `tracked` or `in-progress`
  surfaces may be decided. `not-reached` reads were extended to those
  surfaces where the same reading covers them, which cleared most "waits on a
  verdict" states.

Most of the other new decisions come from the lockfile links in
`transitive.json` (30 links, 29 tools) and from CSL's new cited gaps (108
consumer surfaces).

### Libraries and node-to-client (2026-10-20)

The first pass (170 decisions) confirmed **21 tools outside the boundary**:

| Through | Tools | What breaks |
| --- | --- | --- |
| gouroboros below v0.213.0 | txtop, cardano-node-api (archived), Bursa, IBC incubator | txtop and cardano-node-api open node-to-client connections without V23; all four decode transactions or blocks with pre-target ledger types |
| ouroboros-miniprotocols-ts | Gerolamo | its own node-to-client responder offers only V16–V19, so 11.2 clients cannot connect |
| cardano-wallet | Daedalus, cardano-wallet-js | both run on the wallet's REST API, whose backend cannot connect to 11.2 |
| CSL (no PlutusV4) | Yoroi (deprecated), cardano-dev-wallet, Hydra SDK, Masumi, cardano-rosetta-legacy (archived), csl-mobile-bridge | decode transactions or witnesses they did not build; csl-mobile-bridge re-exports the API |
| cardano-js-sdk (parameter keys stop at 37) | Lace, Nami (archived) | decode transactions with parameter updates for keys 38–56 |
| Scalus (no V4 evaluation) | Yano | evaluates scripts through Scalus |
| cardano-api below 11.8 | Marlowe, Marconi, sc-tools, Midgard | follow the node or build and submit transactions fixed to the Conway era |

What reading changed:

1. **Most CSL coupling is not reached.** Blockfrost-js, GovTool,
   cardano-signer, catalyst-core, cardano-mcp, cardano-wallet-js and the halo2
   submitter use CSL for addresses, keys, metadata or their own PlutusV3
   transactions. PlutusV4 is additive, so only tools that decode foreign
   transactions break.
2. **Pallas and plutigo pins rarely matter.** Gastronomy and Mumak never use
   `pallas::network`; plutigo below v0.8.0 appears only as an indirect Go
   requirement (txtop, the IBC incubator). cardano-up uses gouroboros only for
   network names.
3. **Haskell pins split in two.** Pins below the target cardano-api break
   tools that follow the node or submit transactions (Marlowe, Marconi,
   sc-tools, Midgard). Plutus pins below 1.71 do not break existing scripts,
   and offline emulators and local clusters (CLB, Plutip) keep running but
   cannot exercise Dijkstra.

Scanner corrections from this pass: auxiliary scope (Chrysalis's gouroboros
benchmark, Catalyst Voices's wallet tester and Hyperledger Identus's workshops
no longer count as shipped), the plutus-ledger-api rule is limited to Haskell
manifests (Plutip's Rust crate of the same name was misattributed), and
upstream Haskell pins are compared with the component set.

**16 boundary components have a confirmed gap through another component:**
Evolution SDK, Lucid Evolution, Mesh and yaci-store through Scalus
evaluation; Blaze (re-exports the serialization) and Mesh (governance
proposals) through cardano-js-sdk; Whisky and Cquisitor through CSL
transaction decoding; Adder and Scrolls through node-to-client libraries
without V23 (gouroboros v0.209.0, Pallas 0.30.1); cf-ledger-sync through
yaci 0.3.4.1 on its optional node-socket path; and Ogmios, Kupo, Kuber, Atlas,
Hydra and cardano-wallet through Haskell pins below the 11.2 component set.
Amaru's Pallas pin is not reached (node-to-node only), and consensus 3.0.1 and
4.2.1.0 already offer node-to-client V23.

Version gaps are judged against `firstReleases` in `boundary.json`: the earliest
tag on each release line whose source contains every cited quote (yaci has V23
from v0.3.10 and v0.4.2, Pallas from v0.35.1 and v1.0.0, gouroboros's
target-identical CDDL from v0.213.0, plutigo's V4 context from v0.8.0). Judging
pins against the release R2 happened to observe flagged Dingo, yaci-devkit,
Apollo and several plutigo pins that already had the support, and produced a
wrong cardano-node-api lead (it evaluates PlutusV4 at line 1233 of
`internal/utxorpc/submit.go`). After a boundary edit, `classify-surfaces
--reclassify` recomputes at the recorded revisions, reusing cached scans and
rescanning at the same revision when the rules changed.

### Service-layer reading (2026-10-20, Maestro 2026-10-22)

Moving Ogmios, Kupo, db-sync, Koios and Blockfrost to `gap` added 221
inherited links across 117 tools; every one is now decided (`leads.json` has
393 entries, 913 tool/dependency/surface decisions, all quotes re-read with
`--verify-sources`). Service links are decided per capability the tool uses:

| Service | Reached when shipped code… | Tools confirmed |
| --- | --- | --- |
| Ogmios | follows the chain (block, transaction, era), submits (transaction, era), evaluates (Plutus, transaction) or reads parameters | 37 |
| Kupo | reads any indexed data; Kupo cannot index Dijkstra blocks, so matches stop at the fork | 21 |
| db-sync | reads chain tables (block, transaction, era); parameters and pools only through `epoch_param` and pool tables | 13 |
| Koios | reads era fields (`/tip`, block and epoch info) or `/epoch_params` / `/cli_protocol_params` | 22 |
| Blockfrost | calls `/network/eras` (throws on protocol 12) or the epoch parameter endpoints; hosted and self-hosted alike | 41 |
| Maestro (deprecated) | calls Maestro at all: it will not gain Dijkstra support, so every provider surface is reached | 10 |

After this pass 97 tools had a confirmed gap. Maestro was added on
2026-10-22: ten tools ship a Maestro provider or client call (Evolution SDK,
Whisky, Blaze, Lucid, NMKR Studio, Sutra, Minswap SDK, rum, cardano-cli-guru,
CardanoKit); GovTool names it only in published proposal text and Cardano MCP
defines a client nothing imports. Typical not-reached cases: tools that implement these APIs
themselves (Dingo, Dolos, Yaci Store, Yano, Gerolamo), providers used only for
UTxOs and submission, and services named only in comments, fixtures or
deployment examples. Undetermined: CAB and CTL relay through code outside the
repository, and koios-python exposes a generic Ogmios passthrough. Atlas also
parses provider era histories as exactly seven eras, so its Ogmios and
Blockfrost providers fail once the history includes Dijkstra.

### Library and compiler reading (2026-10-20)

Assessing the 35 components that had no evidence added 85 inherited links
across 62 tools, all decided with the same precedent as CSL and Plutarch:
compiling one's own V1–V3 validators or building one's own Conway-shaped
transactions is not reached (existing Plutus versions stay valid; removed
encodings are for R4 to test), while decoding transactions, blocks or scripts
one did not build, and reading era data, is confirmed. Hardware-wallet
libraries are reached by tools that sign transactions built elsewhere
(cardano-hw-cli, Lace, Yoroi, Nami, Bursa, cardano-js-sdk's Ledger agent);
Mithril only by tools that use its chain reader, not snapshot download.
After this pass 101 tools had a confirmed gap.

### Pallas reading (2026-10-22)

The devnet made Pallas a gap on era identity and block encoding. Its 22 new
links were read: 9 confirmed (Mithril, cncli, Dolos, Oura, Scrolls, Boros,
Cardaminal, lace-anatomy, Mumak decode blocks or headers from a chain, or
foreign transaction bytes through `MultiEraTx::decode`) and 13 not reached
(tools that name the era themselves or use Pallas for primitives, addresses
and hashing).

## Unlock report (`unlocks.json`)

`unlocks` turns the three registers into the dependency view: what a fix in
one component unlocks. Each confirmed gap is one of three blockers:
`upstream-fix` (the component behind it has no release with the support),
`own-bump` (a release exists; the tool only raises its pin) or `own-gap` (a
boundary component's own R2 gap, or a confirmed own-code decision). A tool is unlocked when all its upstream
blockers come through fixed components and it has no gap of its own; an
unlocked boundary component then counts as fixed for its own consumers, so
chains such as Scalus → Mesh → dApps are followed. `downstream` lists tools
with an unconfirmed shipped link to anything unlocked.

Most SDKs wait on several services or libraries at once, so single fixes
understate the effect. A fixed component that itself waits on another one
(Koios reads db-sync; Kupo can follow the chain through Ogmios)
only becomes usable once that one is fixed too. `fixOrder` adds, at each step,
the fix that unlocks the most tools on top of the earlier steps. A fix that
cannot take effect yet is scored with the fixes it waits on, per component,
and listed after them. The Maestro and Blockfrost steps are migrations, not
fixes: their consumers move to another provider. Until 2026-10-26 the order treated a fix as usable
on its own and put Blockfrost first, which it cannot be without db-sync.

| Step | Fix | Tools unlocked (running total) |
| --- | --- | --- |
| 1 | Move off Blockfrost | 23 |
| 2 | koios | 35 |
| 3 | Move off Maestro | 41 |
| 4 | pallas | 46 |
| 5 | cardano-serialization-lib-csl | 50 |
| 6 | gouroboros | 54 |
| 7 | ledgerjs-hw-app-cardano | 58 |
| 8 | aiken | 61 |
| 9 | bloxbean-cardano-client-library | 63 |
| 10 | cardano-wallet | 65 |
| 11 | cquisitor-lib | 66 |
| 12 | whisky | 67 |
| 13 | buildooor | 68 |
| 14 | cardano-hw-interop-lib | 69 |
| 15 | cardano-multiplatform-lib-cml | 71 |
| 16 | scalus | 72 |
| 17 | julc | 73 |

On 2026-11-23 Blockfrost's step grew, because its 49 consumers that read transaction data or submit through it now count
(the gap was recorded on 2026-11-11 but its consumers were first read in this refresh). Yaci left the order: its
consumers wait on their own pins and on cardano-client-lib. On 2026-11-24 Blaze's record was corrected (own PlutusV4 and
protocol-parameter gaps), so cardano-js-sdk no longer unlocks it and the order unlocks 78 tools instead of 79. On 2026-11-24 Ogmios and Kupo
left the order (both in progress); the remaining 19 steps unlock 73 tools. Earlier steps grew because tools that had
waited on Ogmios or Kupo as well are now unlocked by their other fixes. On 2026-11-25 cardano-js-sdk left the order (in
progress as @laceio/cardano, see above): Lace and cardano-js-sdk itself now wait only on ledgerjs among the fixes, which moves
up a step, and the remaining 18 steps unlock 74 tools. On 2026-12-01 db-sync left the order (released in dijkstra-0-0):
the 4 tools it unlocked on its own no longer count as blocked, Blockfrost and Koios become the first steps, and the
remaining 17 steps unlock 70 tools. The critical path on `/map/dijkstra` keeps its frozen boxes; only their colors change.
On 2026-12-02 Blockfrost became a migration like Maestro: any shipped call to it is now a gap on era identity,
transactions and protocol parameters, so its consumers were re-decided per tool rather than per endpoint (56 confirmed,
7 not reached because they serve a Blockfrost-compatible API or only mention it, 1 undetermined). Tools that only read
UTxOs or submitted through it, and so were clear before, now have to move too. Moving off Blockfrost is the first step,
and the 17 steps unlock 73 tools; its critical-path box has a dashed border like Maestro's.

Tools that are boundary components with a gap of their own (Mesh, Lucid
Evolution, Evolution SDK, Blaze, yaci-store, Adder, Hydra and others) are never
unlocked by upstream fixes alone.

**5 tools have a released upstream fix**, so the next move is theirs: Marlowe,
Marconi and Midgard on cardano-api (the tagged target contains cardano-api 11.12.0.0; the first-support comparison is not
a new dependency solve), and Ogmios and Kupo on ouroboros-consensus 5.4.0.0. Midgard joined on 2026-11-24, when Ogmios
and Kupo stopped counting as gaps; Ogmios and Kupo themselves count because their IntersectMBO forks have done the port,
which is not upstream or released yet. txtop and cardano-node-api were bump-ready
until the devnet showed gouroboros v0.213.x cannot decode the node's Dijkstra
blocks or place ordinary Dijkstra transactions. From v0.217.0 gouroboros decodes
the blocks, but v0.221.0 (2026-11-23) still reports ordinary Dijkstra transactions as Conway,
so they keep waiting on it.
Bursa now also waits on ledgerjs-hw-app-cardano, and cf-ledger-sync has its own
gap.

Raising the pin is only the minimum. The unlock report derives each step's
distance (`steps`): twelve of the thirteen cross a breaking release (a 0.x minor
under semver, A.B under the Haskell PVP); only cf-ledger-sync stays on its
yaci line. `upgrades.json` records, with quoted lines at the classified
revision, whether the tool's own code handles the new era:

| Own era handling | Tools |
| --- | --- |
| own-work (names eras and stops before Dijkstra) | Atlas, Marconi, Marlowe, sc-tools, Midgard (Conway-typed builders and queries), cf-ledger-sync (era enum and genesis transitions end at Conway), IBC incubator (no Dijkstra block case), cardano-node-api (PlutusV4 gets the V3 context; adder and its own calls break on v0.213.x) |
| prepared (already has Dijkstra cases) | Bursa, Ogmios and Kupo (against the 11.0.1 Dijkstra prototype; the forks did the 11.2 port) |
| generic (only era-generic library entry points) | txtop, Scrolls |


```sh
node --import tsx scripts/readiness/cli.ts check-upgrades [--verify-sources]  # every bump-ready tool read, none stale
```

## Dismissals and issue/PR links (`tracking.yaml`, `tracking-state.json`)

`tracking.yaml` is edited by hand. Keyed by tool id, an entry can dismiss the
tool (`dismissed: { reason, date }`) and list issues, PRs or any other https
links (`links: [{ url, note }]`); the file's header has the exact format. `unreleased: { note, date }` draws a green dot
for Dijkstra work done but not consumable downstream yet. `ready: { note, date }` is a decision that downstream tools can
build on a component now although its support is not in an upstream release (for example a tested fork from a trusted
source): the critical path then draws its box as ready, with a green border, while the boundary register keeps the
evidence-based status. Ogmios and Kupo are marked ready on 2026-12-01 for their IntersectMBO forks. A
dismissed tool shows as *Dismissed* with its reason in place of its computed
state, which stays visible as "Otherwise: …". Dismissing changes only how the
tool is shown, not the unlock report or any other register. An unknown tool id
or field fails the build.

`tracking-state.json` is generated: `sync-tracking` reads the title and
open/merged/closed state of every GitHub issue/PR link through `gh api`
(read-only) and writes them there, so the YAML and its comments are never
rewritten. Work in a fork is tracked against upstream. An issue or PR in a fork
records the repository it was forked from (`forkOf`), and the site shows a
merged one as "merged in fork, not upstream", not as merged. A GitHub compare
link (`https://github.com/<upstream>/compare/<branch>...<owner>:<repo>:<branch>`)
records how many fork commits are not upstream yet and the fork's latest commit.
It reads as merged only once none are left. A link that has not been synced yet shows without a state. A failed
lookup keeps the previous entry and exits non-zero.

## On the site

`/map/dijkstra` opens with the state of every tool touching a changed surface
(Breaks after HF, In progress, Ready for HF, Target component, Not verified, Dismissed), then the
critical path (`lib/readiness/fix-graph.ts`: each blocking component placed one
column right of the furthest component it waits on, implied links dropped, then a
last column of the tools DApps build on (survey usage above 10% and a confirmed
gap, not dismissed), with the longest chains to them marked; selecting a fix
shows the tools it adds, and the fix order is a list toggle) with the tools
unlocked after each fix, then all tools ranked by how many catalog tools reach
them. The history page `/map/dijkstra/history` compares preserved assessments, surface statuses and runtime results matched by tested version. The other sub-pages hold the details: `/map/dijkstra/devnet` (the devnet checks),
`/map/dijkstra/changes` (the cited changes with their devnet outcome, and what was
checked unchanged) and `/map/dijkstra/evidence` (tools whose upstream fix is
released, with upgrade distance and own era handling; inherited gaps not read
yet and links waiting on a component verdict, grouped by component; every lead
decision with its quoted lines, collapsed per tool). Each tool page under `/map/readiness/<id>` has a Dijkstra section with
its state, issue/PR links, exposure, devnet results, blockers, upgrade, what it waits on, what fixing it unlocks (its fix-order step and on its own) and lead decisions. A malformed register fails the build.

The four components of the tagged reference node release (cardano-node,
cardano-cli, cardano-submit-api and cardano-testnet) show **Target component ·
11.2.0**, with a prerelease badge taken from the release metadata. This denotes
membership in the reference release, independently of capability test outcomes
and production hardfork readiness. The version is the node release, not the
individual executable version. Tool pages retain recorded devnet results and
explicitly identify missing component-specific results, linking to the target
checks. Archived untagged assessments retain **In progress**.

## Checking it

```sh
node --import tsx scripts/readiness/cli.ts check-changes                   # structure and vocabulary
node --import tsx scripts/readiness/cli.ts check-changes --verify-sources  # re-read every quote via gh
node --import tsx scripts/readiness/cli.ts check-boundary [--verify-sources] # boundary register, worst status per component
node --import tsx scripts/readiness/cli.ts classify-surfaces                  # rescan every catalog tool (resumable)
node --import tsx scripts/readiness/cli.ts classify-surfaces --reclassify     # recompute after a register edit, no fetching
node --import tsx scripts/readiness/cli.ts check-leads [--verify-sources]     # every shipped gap decided, none stale
node --import tsx scripts/readiness/cli.ts sync-tracking                      # issue/PR titles and states into tracking-state.json
```

Every citation records repository, 40-character revision, path, line and an
exact single-line quote. `--verify-sources` fails if any quote is no longer on
its recorded line.
