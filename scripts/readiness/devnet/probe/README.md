# probe (gouroboros)

A small Go program that uses gouroboros the way its consumers (txtop, cardano-node-api, adder) do. Build it against
a chosen gouroboros version with `../build-probe.sh VERSION OUTPUT`.

Subcommands: `handshake` (node-to-client connection), `mempool` (record new mempool transactions as hex), `decode`
(era detection and decode of labeled transactions), `chain` (sync from origin and count decodes per era),
`first-blocks` and `blocks` (dump raw blocks for codecs that have no node client).

Its block dumps feed the CSL, CML and Yaci probes. See step 3 onwards in `../README.md`.
