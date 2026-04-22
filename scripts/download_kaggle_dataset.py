from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import zipfile
from dataclasses import dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW_DIR = ROOT / "data" / "raw"


@dataclass(frozen=True)
class DownloadConfig:
    dataset: str
    raw_dir: Path
    force: bool


def parse_args() -> DownloadConfig:
    parser = argparse.ArgumentParser(description="Download a real Kaggle dataset into data/raw using Kaggle CLI.")
    parser.add_argument(
        "--dataset",
        default=os.environ.get("KAGGLE_DATASET", ""),
        help="Kaggle dataset slug, e.g. owner/dataset-name. Can also be set with KAGGLE_DATASET.",
    )
    parser.add_argument("--raw-dir", type=Path, default=DEFAULT_RAW_DIR, help="Output directory for downloaded raw files.")
    parser.add_argument("--force", action="store_true", help="Overwrite an existing downloaded zip if present.")
    args = parser.parse_args()

    dataset = args.dataset.strip()
    if not dataset:
        raise SystemExit(
            "Missing Kaggle dataset slug. Run with --dataset owner/dataset-name or set KAGGLE_DATASET=owner/dataset-name."
        )

    return DownloadConfig(dataset=dataset, raw_dir=args.raw_dir.resolve(), force=args.force)


def ensure_kaggle_cli() -> None:
    if shutil.which("kaggle") is None:
        raise SystemExit(
            "Kaggle CLI is not installed. Install it with: python3 -m pip install kaggle"
        )


def ensure_auth_hint() -> None:
    credentials_path = Path.home() / ".kaggle" / "kaggle.json"
    if not credentials_path.exists():
        print(
            "Kaggle credentials were not found at ~/.kaggle/kaggle.json.\n"
            "Create an API token from Kaggle Account settings, then place kaggle.json there with chmod 600.",
            file=sys.stderr,
        )


def download_dataset(config: DownloadConfig) -> Path:
    config.raw_dir.mkdir(parents=True, exist_ok=True)
    command = [
        "kaggle",
        "datasets",
        "download",
        "-d",
        config.dataset,
        "-p",
        str(config.raw_dir),
    ]
    if config.force:
        command.append("--force")

    result = subprocess.run(command, cwd=ROOT, text=True, capture_output=True)
    if result.returncode != 0:
        raise RuntimeError(
            "Kaggle download failed.\n"
            f"Command: {' '.join(command)}\n"
            f"stdout:\n{result.stdout}\n"
            f"stderr:\n{result.stderr}\n"
            "Check Kaggle authentication, dataset slug, and dataset access permissions."
        )

    print(result.stdout.strip())
    zip_files = sorted(config.raw_dir.glob("*.zip"), key=lambda path: path.stat().st_mtime, reverse=True)
    if not zip_files:
        raise RuntimeError(f"Kaggle command completed but no zip file was found in {config.raw_dir}.")
    return zip_files[0]


def unzip_dataset(zip_path: Path, raw_dir: Path) -> None:
    with zipfile.ZipFile(zip_path) as archive:
        archive.extractall(raw_dir)
    print(f"Unzipped {zip_path.name} into {raw_dir.relative_to(ROOT)}")


def main() -> None:
    try:
        config = parse_args()
        ensure_kaggle_cli()
        ensure_auth_hint()
        zip_path = download_dataset(config)
        unzip_dataset(zip_path, config.raw_dir)
    except (RuntimeError, zipfile.BadZipFile) as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(1) from exc


if __name__ == "__main__":
    main()
