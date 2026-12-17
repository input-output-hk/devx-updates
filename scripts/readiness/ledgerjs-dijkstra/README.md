# ledgerjs-dijkstra

Offline diagnostic for `ledgerjs-hw-app-cardano`, the library wallets use to talk to Ledger devices. No device,
emulator or network is involved.

- `dijkstra-host-probe.cjs`: transpiles an unmodified ledgerjs checkout with TypeScript and runs its parsers and
  serializers on Dijkstra inputs. It asserts what is accepted, rejected or silently dropped.
- `dijkstra-ledger-probe.py`: builds synthetic text-envelope fixtures and decodes each one with `cardano-cli` in both
  the Conway and the Dijkstra era. Each transaction ID is compared with an independent Blake2b-256 of the body bytes.
  It uses only Python's standard library.

The retained results and the exact commands are in `content/readiness/dijkstra-runs/2026-11-01-ledgerjs/`. The
interpretation is in `docs/LEDGERJS-DIJKSTRA-DIAGNOSTIC.md`.
