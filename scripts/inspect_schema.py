from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW_DIR = ROOT / "data" / "raw"
DEFAULT_OUTPUT = ROOT / "data" / "processed" / "schema_report.json"


@dataclass(frozen=True)
class InspectConfig:
    raw_dir: Path
    output_path: Path
    sample_size: int


def parse_args() -> InspectConfig:
    parser = argparse.ArgumentParser(description="Inspect raw Kaggle CSV schemas for K-ROYALTICS.")
    parser.add_argument("--raw-dir", type=Path, default=DEFAULT_RAW_DIR, help="Directory containing raw CSV files.")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Path to write schema_report.json.")
    parser.add_argument("--sample-size", type=int, default=3, help="Number of sample rows to include per CSV.")
    args = parser.parse_args()

    return InspectConfig(
        raw_dir=args.raw_dir.resolve(),
        output_path=args.output.resolve(),
        sample_size=max(1, args.sample_size),
    )


def discover_csv_files(raw_dir: Path) -> list[Path]:
    if not raw_dir.exists():
        raise FileNotFoundError(f"Raw directory does not exist: {raw_dir}")
    return sorted(path for path in raw_dir.glob("*.csv") if path.is_file())


def inspect_csv(path: Path, sample_size: int) -> dict[str, Any]:
    row_count = 0
    null_counts: pd.Series | None = None
    dtype_sample: dict[str, str] = {}

    for chunk in pd.read_csv(path, chunksize=100_000, low_memory=False):
        row_count += len(chunk)
        chunk_nulls = chunk.isna().sum()
        null_counts = chunk_nulls if null_counts is None else null_counts.add(chunk_nulls, fill_value=0)
        if not dtype_sample:
            dtype_sample = {column: str(dtype) for column, dtype in chunk.dtypes.items()}

    sample_frame = pd.read_csv(path, nrows=sample_size, low_memory=False)
    columns = sample_frame.columns.astype(str).tolist()
    null_ratio = {
        column: round(float((null_counts[column] if null_counts is not None and column in null_counts else 0) / row_count), 4)
        if row_count
        else 0
        for column in columns
    }

    return {
        "file": str(path.relative_to(ROOT) if path.is_relative_to(ROOT) else path),
        "row_count": row_count,
        "column_count": len(columns),
        "columns": columns,
        "dtypes": dtype_sample,
        "null_ratio": null_ratio,
        "sample_rows": sample_frame.fillna("").to_dict(orient="records"),
    }


def build_report(config: InspectConfig) -> dict[str, Any]:
    csv_files = discover_csv_files(config.raw_dir)
    return {
        "raw_dir": str(config.raw_dir.relative_to(ROOT) if config.raw_dir.is_relative_to(ROOT) else config.raw_dir),
        "csv_count": len(csv_files),
        "files": [inspect_csv(path, config.sample_size) for path in csv_files],
    }


def main() -> None:
    try:
      config = parse_args()
      report = build_report(config)
      config.output_path.parent.mkdir(parents=True, exist_ok=True)
      config.output_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
      print(f"Wrote schema report to {config.output_path.relative_to(ROOT)}")
      if report["csv_count"] == 0:
          print("No CSV files found. Add a Kaggle CSV to data/raw before preparing the dataset.", file=sys.stderr)
    except (FileNotFoundError, pd.errors.ParserError) as exc:
      print(f"Schema inspection failed: {exc}", file=sys.stderr)
      raise SystemExit(1) from exc


if __name__ == "__main__":
    main()
