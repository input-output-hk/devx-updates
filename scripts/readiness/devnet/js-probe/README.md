# js-probe

Decodes devnet transactions with cardano-js-sdk the way wallets and providers do: `fromCbor`, `toCore()`, a
byte-exact re-encode and the transaction ID. It also reports what the typed reader sees in the Dijkstra-only fields,
so that preserved bytes aren't mistaken for support.

    node probe.cjs SDK_DIR [@cardano-sdk/core | @laceio/cardano] < labeled

The SDK has no block codec, so only transactions are probed. See step 9 in `../README.md`.
