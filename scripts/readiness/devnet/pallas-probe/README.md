# pallas-probe

A Rust program that uses Pallas the way Oura, Dolos and cncli do: node-to-client chain-sync, then a block and
transaction decode for each era. Build it with `../build-pallas-probe.sh REVISION OUTPUT [dijkstra]`. The optional
`dijkstra` argument turns on Pallas's unstable Dijkstra feature.

Subcommands: `chain` (count decodes per era), `blocks` (print each HFC-wrapped raw block for CML and other codecs)
and `decode` (decode labeled transactions). See step 9 in `../README.md`.
