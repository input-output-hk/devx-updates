# patches

Local patches applied by `../tools.sh cardano-node-api`. They let the tool and its adder dependency build against a
newer gouroboros (v0.213.9), so the upgraded tool can be exercised on the devnet.

- `cardano-node-api-gouroboros-v0.213.9.diff`: API changes in cardano-node-api's local-state-query and submit code.
- `adder-v0.45.0-gouroboros-v0.213.9.diff`: no adder release builds against gouroboros v0.213.x, so v0.45.0 is
  patched.

These patches belong to the experiment and aren't upstream fixes. A result obtained with them shows what an upgrade
would need, not that a released version works.
