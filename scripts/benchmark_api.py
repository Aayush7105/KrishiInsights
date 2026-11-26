"""
Repeatable Stage 5 endpoint benchmark.

Runs every public API endpoint through the in-process FastAPI TestClient,
after a warm-up pass, and reports latency percentiles. Results are printed as
Markdown so they can be pasted into docs/API_DOCUMENTATION.md.

Usage (from the repository root, with PostgreSQL running):

    .venv/bin/python scripts/benchmark_api.py
    .venv/bin/python scripts/benchmark_api.py --iterations 20

The benchmark is read-only. It measures full HTTP handling (routing, query
validation, SQL execution, Pydantic serialisation) in-process; a network
deployment will add transport latency on top of these figures.
"""

import argparse
import os
import statistics
import sys
import time
from typing import Callable, List, Tuple

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
for path in (ROOT_DIR, BACKEND_DIR):
    if path not in sys.path:
        sys.path.insert(0, path)

from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.main import app  # noqa: E402

API = f"{settings.API_PREFIX}/v1"


def percentile(values: List[float], fraction: float) -> float:
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, int(round(fraction * (len(ordered) - 1)))))
    return ordered[index]


def build_cases() -> List[Tuple[str, str, dict]]:
    with TestClient(app) as client:
        filters = client.get(f"{API}/metadata/filters").json()
        rice_id = next(c["id"] for c in filters["crops"] if c["name"] == "Rice")
        punjab_id = next(s["id"] for s in filters["states"] if s["name"] == "Punjab")

    return [
        ("GET", f"{API}/analytics/overview", {}),
        ("GET", f"{API}/analytics/trends/annual", {}),
        ("GET", f"{API}/analytics/trends/annual", {"crop_id": rice_id, "state_id": punjab_id, "start_year": 2000, "end_year": 2015}),
        ("GET", f"{API}/analytics/seasons", {}),
        ("GET", f"{API}/analytics/crops/rankings", {"metric": "production", "limit": 10}),
        ("GET", f"{API}/analytics/crops/{rice_id}/performance", {}),
        ("GET", f"{API}/analytics/regions/states", {"sort_by": "production"}),
        ("GET", f"{API}/analytics/regions/states/{punjab_id}", {}),
        ("GET", f"{API}/analytics/regions/districts", {"page": 1, "page_size": 50}),
        ("GET", f"{API}/analytics/regions/districts", {"state_id": punjab_id, "crop_id": rice_id}),
        ("GET", f"{API}/analytics/regions/diversity", {}),
        ("GET", f"{API}/analytics/rainfall/trends", {}),
        ("GET", f"{API}/analytics/rainfall/regions", {}),
        ("GET", f"{API}/analytics/rainfall/correlations", {"scope": "all"}),
        ("GET", f"{API}/agriculture/records", {"page": 1, "page_size": 50, "sort_by": "production"}),
        ("GET", f"{API}/agriculture/records", {"state_id": punjab_id, "crop_id": rice_id, "page_size": 50}),
        ("GET", f"{API}/metadata/filters", {}),
        ("GET", f"{settings.API_PREFIX}/health", {}),
    ]


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark KrishiInsights Stage 5 endpoints.")
    parser.add_argument("--iterations", type=int, default=10, help="Measured requests per endpoint.")
    parser.add_argument("--warmup", type=int, default=1, help="Unmeasured warm-up requests per endpoint.")
    args = parser.parse_args()

    cases = build_cases()
    rows = []

    with TestClient(app) as client:
        for method, path, params in cases:
            request: Callable = getattr(client, method.lower())
            for _ in range(args.warmup):
                response = request(path, params=params)
                if response.status_code != 200:
                    raise SystemExit(f"Warm-up failed: {method} {path} {params} -> {response.status_code} {response.text[:300]}")

            timings: List[float] = []
            for _ in range(args.iterations):
                start = time.perf_counter()
                response = request(path, params=params)
                timings.append((time.perf_counter() - start) * 1000)
                if response.status_code != 200:
                    raise SystemExit(f"Request failed: {method} {path} {params} -> {response.status_code} {response.text[:300]}")

            rows.append({
                "endpoint": path.replace(API, ""),
                "params": ", ".join(f"{key}={value}" for key, value in params.items()) or "-",
                "median": statistics.median(timings),
                "mean": statistics.fmean(timings),
                "p95": percentile(timings, 0.95),
                "max": max(timings),
            })

    print(f"\nBenchmark: {args.iterations} measured iterations per endpoint "
          f"({args.warmup} warm-up), in-process TestClient, local PostgreSQL 17.\n")
    print("| Endpoint | Params | Median (ms) | Mean (ms) | p95 (ms) | Max (ms) |")
    print("| :--- | :--- | ---: | ---: | ---: | ---: |")
    for row in rows:
        print(
            f"| `{row['endpoint']}` | {row['params']} | {row['median']:.1f} | "
            f"{row['mean']:.1f} | {row['p95']:.1f} | {row['max']:.1f} |"
        )

    medians = [row["median"] for row in rows]
    slowest = max(rows, key=lambda row: row["median"])
    print(
        f"\nSummary: median of medians {statistics.median(medians):.1f} ms; "
        f"slowest endpoint `{slowest['endpoint']}` at {slowest['median']:.1f} ms median."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
