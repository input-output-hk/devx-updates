# platform-probe

Repeats blockfrost-platform's `/tx/submit` pre-check. Before forwarding a transaction to the node, the platform
decodes it as a Conway transaction with Pallas, so a Dijkstra transaction that fails that decode never reaches the
node. This probe does the same decode with the Pallas revision the platform pins (see `Cargo.toml`). It prints
`accepted` or `rejected, HTTP 400` for each labeled transaction.

    CARGO_TARGET_DIR=$DEVNET_DIR/platform-build cargo build --release --manifest-path Cargo.toml
    platform-probe < labeled

See step 14 in `../README.md`.
