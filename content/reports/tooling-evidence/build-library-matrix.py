"""Rebuild the Cardano library matrix offline with the Python standard library."""

import argparse
import csv
import io
import math
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
INPUT = HERE / "library-inputs.csv"
OUTPUT = HERE / "library-matrix.csv"
FIELDS = ["id", "name", "category", "status", "community_usage_percent", "stars", "degree"]
DERIVED = [
    "usage_points", "stars_points", "connectivity_points", "score", "score_low",
    "score_high", "rank_within_category", "missing_inputs", "review_state",
    "ranked_tools_in_category", "shortlist_rank_limit",
]


def read_inputs():
    with INPUT.open(encoding="utf-8", newline="") as source:
        reader = csv.DictReader(source)
        if reader.fieldnames != FIELDS:
            raise ValueError(f"Expected columns {FIELDS}")
        rows = list(reader)
    seen = set()
    for row in rows:
        key = row["id"]
        if None in row or None in row.values() or not all(row[k] for k in FIELDS[:4]):
            raise ValueError(f"Incomplete or malformed row for {key!r}")
        if key in seen:
            raise ValueError(f"Repeated project ID {key}")
        seen.add(key)
        for field in FIELDS[4:]:
            value = row[field]
            if value and not value.isdecimal():
                raise ValueError(f"Expected a nonnegative integer for {key} {field}")
        if int(row["community_usage_percent"] or 0) > 100:
            raise ValueError(f"Usage exceeds 100 percent for {key}")
    if not rows:
        raise ValueError("Empty input")
    return rows


def score(rows):
    max_stars = max(1, max(int(r["stars"] or 0) for r in rows))
    max_degree = max(1, max(int(r["degree"] or 0) for r in rows))
    groups = defaultdict(list)
    for row in rows:
        usage, stars, degree = (row[k] for k in FIELDS[4:])
        parts = [
            ("communityUsage", 60, int(usage) / 100 if usage else None),
            ("starsNum", 10, math.sqrt(int(stars)) / math.sqrt(max_stars) if stars else None),
            ("degree", 30, int(degree) / max_degree if degree else None),
        ]
        points = [weight * value if value is not None else None for _, weight, value in parts]
        missing = [name for name, _, value in parts if value is None]
        low = sum(p for p in points if p is not None)
        high = low + sum(weight for _, weight, value in parts if value is None)
        for name, value in zip(DERIVED[:3], points):
            row[name] = "" if value is None else f"{value:.6f}"
        row.update(score_low=f"{low:.6f}", score_high=f"{high:.6f}",
                   missing_inputs=";".join(missing), review_state="unranked-missing-inputs")
        group = groups[row["category"]]
        if not missing:
            row["score"] = row["score_low"]
            group.append((low, row["id"], row))

    for group in groups.values():
        anchor = None
        limit = math.ceil(len(group) / 4)
        for position, (value, _, row) in enumerate(sorted(group, key=lambda x: (-x[0], x[1])), 1):
            # Compare with the first member of the tie before rounding for display.
            if anchor is None or abs(anchor - value) > 1e-12:
                anchor, rank = value, position
            row["rank_within_category"] = rank
            row["review_state"] = "outside-candidate-cut"
            if rank <= limit and int(row["community_usage_percent"]) > 0:
                held = row["status"] in {"archived", "abandoned"}
                row["review_state"] = "held-for-human-review" if held else "candidate"

    for row in rows:
        size = len(groups[row["category"]])
        row.update(ranked_tools_in_category=size, shortlist_rank_limit=math.ceil(size / 4))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare without writing the matrix")
    args = parser.parse_args()
    rows = read_inputs()
    score(rows)
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=FIELDS + DERIVED, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    result = buffer.getvalue().encode("utf-8")
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_bytes() != result:
            raise SystemExit("Matrix missing or out of date. Rebuild and review the diff.")
    else:
        OUTPUT.write_bytes(result)
    counts = Counter(row["review_state"] for row in rows)
    print(f"{'Verified' if args.check else 'Wrote'} {len(rows)} rows in {OUTPUT.name}")
    for state, count in sorted(counts.items()):
        print(f"{state}: {count}")


if __name__ == "__main__":
    main()
