# How the library matrix is calculated

The [matrix](library-matrix.csv) applies the [evaluation methodology](https://github.com/deltadefi-protocol/devx-updates/blob/c3e4b4641cb65224ad310016c8604370bbed2c46/content/reports/tooling-evidence/methodology.md)
to the 22 November 2026 snapshot. The [input file](library-inputs.csv) freezes
the project ID, display name, category, status and three numerical inputs.
Join records by `id`. An empty input means unknown. A recorded zero contributes zero.

## Score

| Input | Points | Interpretation |
| --- | --- | --- |
| `community_usage_percent` | `0.6 × usage` | Percentage of respondents reporting use in the [2025 developer survey](https://cardano-foundation.github.io/state-of-the-developer-ecosystem/2025/) |
| `stars` | `10 × sqrt(stars / 3200)` | GitHub stars, with a square root to limit the influence of very large projects |
| `degree` | `30 × degree / 39` | Number of incoming and outgoing links in the dependency map |

The builder derives both maxima across the whole input file. Cardano Node has
3,200 stars and 39 links. Scores sum the three contributions. The calculation
uses full precision and displays six decimal places.

For incomplete rows, `score_low` sums the known contributions and `score_high`
adds the maximum possible points for each missing input. `score` and rank stay
blank. The missing field names `communityUsage` and `starsNum` correspond to
the usage and star columns. All 233 incomplete rows lack usage, and 33 of those
also lack a star count. The bounds express missing information, not probabilities.

## Rank and shortlist

1. Group by category and count complete rows in `ranked_tools_in_category`.
   Order those rows by descending score. Scores within `1e-12` of the first
   score in a tie share the same rank. Two projects tied for first are followed
   by rank three.
2. Set `shortlist_rank_limit` to the count divided by four, rounded up. A category
   with no complete rows has a limit of zero. Include all ties at the cutoff.
3. A project within the limit with positive recorded usage is a `candidate`.
   If its status is `archived` or `abandoned`, assign `held-for-human-review`
   instead. No lower-ranked project moves up to replace it.
4. Other complete rows are `outside-candidate-cut`. Incomplete rows are
   `unranked-missing-inputs`.

For example, Charli3 and Orcfax tie at 3.000000 points in the oracle category.
The hold for Charli3 applies to the [operator-run services](https://charli3.io/#status).
Orcfax retains the base map status for this snapshot. Verify service availability
independently before relying on historic status labels.

## Input provenance

The [base map](https://github.com/deltadefi-protocol/devx-updates/blob/743b345d630a07861109e5c4f50ab5df48ea9352/data/cardano-graph.json)
contains 301 projects and 294 links. The snapshot adds Aiken Design Patterns,
Aiken Fuzz, UPLC WASM and Cardano Governance Voting Tool. It also updates the
Merkle Patricia Forestry star count to 43, records the Charli3 service status
and preserves missing star counts where the map viewer used zero for display.

The table lists all 18 added links. Each link adds one to the degree at each end,
giving a degree sum of 624 across 312 links. The builder takes these degrees as
inputs. It does not fetch repositories or infer dependencies from package names.

| Source evidence | Added targets |
| --- | --- |
| [Aiken Design Patterns](https://github.com/Anastasia-Labs/aiken-design-patterns/blob/0594253ccc9c4f12e986c90105376b34f9ab1270/aiken.toml) | Aiken, Aiken Standard Library, Aiken Fuzz |
| [Aiken Fuzz](https://github.com/aiken-lang/fuzz/blob/4624a796376b78a8b84257e2eded0cd313220a0e/aiken.toml) | Aiken, Aiken Standard Library |
| [Merkle Patricia Forestry](https://github.com/aiken-lang/merkle-patricia-forestry/blob/540dfdbf61f8697c548db460dee1beff78cadb19/on-chain/aiken.toml) | Aiken Standard Library, Aiken Fuzz |
| [Midgard](https://github.com/Anastasia-Labs/midgard/blob/41284d8974568f47ef35cb96e23acbf1b56894c2/onchain/aiken/aiken.toml) | Aiken Design Patterns |
| [Elm Cardano CLI](https://github.com/elm-cardano/elm-cardano/blob/530385f4db18b60b3914b73824ce56f28d8cff58/README.md) | UPLC WASM |
| [UPLC WASM](https://github.com/mpizenberg/uplc-wasm/blob/18455417b73d2a5ce6b1484bc0f6d7beedd65249/Cargo.toml) | Aiken |
| [Cardano Governance Voting Tool](https://github.com/cardano-foundation/cardano-governance-voting-tool/blob/8f23aba87f4db176959cf57d924bd8fa80be423f/.gitmodules) | Elm Cardano |
| [Amaru](https://github.com/pragma-org/amaru/blob/58cf6feb6afcc67062f4a6af93f4199543d6afec/crates/amaru-mithril/Cargo.toml) | Mithril |
| [CQuisitor](https://github.com/cardananium/cquisitor/blob/99346c2742c1b6c45b84f5f081f5e822833180ff/README.md) | Koios, Blockfrost |
| [cquisitor-lib](https://github.com/cardananium/cquisitor-lib/blob/f92d4b801115ec65fa1208917cebd54ea4adc62f/Cargo.toml) | Cardano Serialization Lib, Pallas, Aiken |
| [UVerify](https://github.com/UVerify-io/uverify-backend/blob/251e5e09d08d73d6c86679e33d4609b9584d93fa/pom.xml) | Scalus |

The map includes configurable backends and development dependencies. A link
records a technical relationship and does not establish production adoption.
The survey represents its respondents. Projects absent from its questions can
still be widely used.
