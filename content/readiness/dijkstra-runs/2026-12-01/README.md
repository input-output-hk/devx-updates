# Dijkstra assessment run: 2026-12-01

Target: official node **11.2.1**, commit `90bc1cd9380a78a63091ff673f8c5693152c8f60` (tagged prerelease, 2026-11-10), CLI
11.7.0.0, the same binaries as the 2026-11-23 run (SHA256 in `build-inputs/binary-sha256.txt`). The node repository has
signed tags 11.2.2 and 11.2.3, but their GitHub releases are drafts without published binaries, so the target is
unchanged. The previous assessment (2026-11-23 to 2026-11-27) is archived in
`../../dijkstra-history/2026-11-27-node-11.2.1/`.

Every check in `devnet.json` was rerun on a fresh chain with the same 32 transaction encodings as 2026-11-23; nothing is
carried over. Each component ran at its newest release, plus the newest commits of the IntersectMBO Ogmios and Kupo
forks and db-sync's dijkstra-0-0 release. See `provenance.json` for recipe hashes and limits.

## What changed since 2026-11-23

| Component | Tested | Result |
| --- | --- | --- |
| cardano-db-sync | dijkstra-0-0 `8b548af1` | **Indexes every Dijkstra feature from genesis** (sub-transactions and their spends, direct deposits, guards, balance intervals, PlutusV4, pool BLS keys, the 24 new parameters), as on 2026-11-27. Guard redeemers have no script hash, and every Dijkstra-era redeemer is stored with fee 0 although prices are not 0 (`db-sync-dijkstra-0-0-redeemer-fees.log`). |
| Ogmios (IntersectMBO fork) | master `a29c0502` | Same results as `20c383a2`, and **now reads the node's versioned configuration**. Protocol parameters carry every node value. |
| Kupo (IntersectMBO fork) | master `52a9bfd5` | Indexes the whole chain from the node as before, and **now also through the Ogmios fork**, with either configuration; the sub-transaction's own output and its spend are indexed both ways. |
| Pallas | v1.5.1 `2b111ca8` (stable) | Same as v1.5.0-rc.3: every transaction with the era named, no Dijkstra block. |
| gouroboros | v0.224.1 | Same as v0.221.0, line for line: blocks decode, ordinary Dijkstra transactions are reported as Conway. |
| txtop | v0.17.0, raised to gouroboros v0.221.0 | The raised build **lists a Dijkstra payment** (twice); the release does not. v0.17.0 does not build with gouroboros v0.222.0 or later (`txtop-gouroboros-raise-build.log`). |
| ledgerjs | v8.2.0 (offline host probe) | Transactions with Dijkstra-only fields are now rejected ("unknown transaction field") instead of signed without them; a pool BLS key is still dropped (`ledgerjs-8.2.0-host-results.json`). |
| CSL, CML, PyCardano, cardano-client-lib, Yaci, @cardano-sdk/core, @laceio/cardano, db-sync 13.8.0.0, Blockfrost RYO, blockfrost-platform, Ogmios and Kupo releases, Aiken | unchanged versions | Same semantic results. Block counts (192 Dijkstra blocks here, 336 then), hashes and slots differ. |

## Files

- `transactions-labeled.txt`, `transaction-ids.json`: 32 envelope and mempool encodings; every mempool id matches its
  envelope's. `first-blocks.txt`, `blocks.txt.gz` (unwrapped) and `blocks-hfc.txt.gz` (HFC-wrapped, with one Conway
  control): the fixtures for the block decoders.
- `transactions.log`, `advanced.log`, `hardfork-*.log`, `protocol-parameters.json`: the chain and the node's verdicts.
- One log per check and tool, named after the tool and version; `ogmios-fork-*.json` keep the fork's full answers.
- `db-sync*.log.gz`: complete db-sync logs (13.8.0.0, resumed with the enum workaround, and dijkstra-0-0).
- `aiken/results.json`: the offline Aiken runner against v1.1.24; identical to 2026-11-23 apart from the timestamp.
- `build-inputs/`: binary checksums, lockfiles, classpaths, Go module list, Python freeze, container digests, toolchain.
  CML 6.2.0's probe binary was reused from the 2026-11-23 run; its lockfile is the same.
- No signing keys, mnemonics or credentials are retained.
