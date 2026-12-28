# Cardano library matrix

[Browse the matrix](library-matrix.csv) · [Read the method](matrix-methodology.md) · [Inspect the inputs](library-inputs.csv)

The 22 November 2026 snapshot covers **305 projects in 13 categories**.
Of the 72 projects with enough data to rank, 24 qualify for further review,
47 fall outside the cutoff and one is held for human review. The other 233
have score ranges because their survey usage is unknown.

## How to read a row

Filter by `category` and compare `rank_within_category` with `shortlist_rank_limit`.
For example, 23 SDKs have complete inputs. The top quarter rounds up to six.
Pallas ranks sixth with 18.103296 points and qualifies. Cardano Multiplatform Lib
ranks seventh with 17.734499 points and falls just below the cutoff.

Look at `missing_inputs` before interpreting a blank rank. CQuisitor has four
recorded links and 38 stars, but no usage figure. Its range of 4.166648 to 64.166648
shows how much the missing survey input could change its score.

## Reproduce

Run from the repository root with Python 3.9 or newer. No downloads or third-party
packages are needed.

```sh
python3 content/reports/tooling-evidence/build-library-matrix.py --check
```

The [builder](build-library-matrix.py) recalculates the scores, ranks, cutoffs and
review states from the seven input columns and compares every byte with the
published CSV. Omit `--check` to regenerate the matrix. The input order is preserved.

## Scope and disclosure

The shortlist identifies projects for closer examination. Its scores describe
survey reach, GitHub interest and recorded dependencies as of the snapshot.
Check current maintenance and project needs separately.

Delta Lab maintains Mesh, Whisky and Vodka. All three use the same calculation.
Mesh ranks first among the 23 ranked SDKs. Whisky and Vodka both lack survey
usage, so each has a range and no rank. No manual adjustments were applied.
