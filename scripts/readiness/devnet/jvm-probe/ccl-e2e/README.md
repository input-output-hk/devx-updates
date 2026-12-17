# ccl-e2e

End-to-end cardano-client-lib (CCL) tests on a live devnet at protocol version 12. They build, sign and submit real
transactions instead of only decoding them.

- `E2E.java`: uses a released CCL's QuickTx API. UTxOs and protocol parameters come from `cardano-cli`, and
  transactions are submitted through `cardano-submit-api`, the path Blockfrost's `/tx/submit` uses. Cases include
  payments, metadata, old and new stake registration, and Plutus V3 lock and spend.
- `BranchProbe.java`: tests an unreleased CCL branch that models Dijkstra. `decode` reads the devnet corpus and
  compares IDs and fields. `build` creates Dijkstra-only transactions, such as direct deposits, guards, PlutusV4 and
  sub-transactions, and submits them.
- `cp.sh VERSION OUTFILE`: resolves a CCL version's classpath from Maven Central.
- `wits.py`: prints a transaction's body keys and raw witness entries, for debugging rejected transactions.

Both programs read `DEVNET_DIR` (default `/tmp/dj-ccl`). The results are in
`content/readiness/dijkstra-runs/2026-11-11-ccl/` and `docs/CCL-DIJKSTRA-DIAGNOSTIC.md`.
