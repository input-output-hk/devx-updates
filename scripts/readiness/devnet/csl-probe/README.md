# csl-probe

Decodes devnet transactions and blocks with cardano-serialization-lib (CSL), using both the plain and the
byte-preserving (`Fixed*`) classes.

    node probe.cjs CSL_DIR txs < labeled
    node probe.cjs CSL_DIR blocks < blocks.txt

`CSL_DIR` is a directory where the CSL version under test is installed. Block input is the unwrapped dump from the
gouroboros probe. See step 11 in `../README.md`.
