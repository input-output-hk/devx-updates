# jvm-probe

Decodes devnet data with the two main JVM libraries, at any version released on Maven Central.

    ./run.sh ccl VERSION < labeled       # cardano-client-lib: transaction decode, re-encode and ID (CclProbe.java)
    ./run.sh yaci VERSION < blocks.txt   # Yaci: block decode with BlockSerializer (YaciProbe.java)

`run.sh` resolves the version with Maven, compiles the probe and prints the resolved classpath, so the exact
dependency set is kept as evidence. It needs Maven and Java 21, or Java 25 for Yaci 0.5.x.

`ccl-e2e/` goes further: it builds and submits transactions with cardano-client-lib. See step 12 in `../README.md`.
