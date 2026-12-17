# ogmios-probe

Node clients for Ogmios's JSON-RPC WebSocket API, run against Ogmios (or its fork) on the devnet. `../forks.sh` runs
both.

- `probe.mjs URL transaction-ids.json [out.json]`: syncs every block from origin, counts blocks per era, checks that
  each named test transaction is present and which fields Ogmios gives it, then runs the ledger queries consumers use.
- `api.mjs URL payment.hex [guard.hex]`: the calls a wallet or dApp backend makes. It evaluates the transactions,
  submits the payment, watches for it in the mempool and submits it again, which the node must reject.

See step 13 in `../README.md`.
