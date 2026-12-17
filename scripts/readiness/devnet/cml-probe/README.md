# cml-probe

Decodes devnet blocks and transactions with cardano-multiplatform-lib (CML). CML has no node client, so its input
comes from `pallas-probe blocks`. Build it against a crates.io release with `../build-cml-probe.sh VERSION OUTPUT`.

- `cml-probe blocks < blocks-hfc.txt`: tries a multi-era decode and a Conway decode of each HFC-wrapped block, and
  counts the results per era.
- `cml-probe decode < labeled`: decodes each labeled transaction.

It expects HFC-wrapped `[era-tag, block]` bytes, so don't feed it the unwrapped `blocks.txt`.
