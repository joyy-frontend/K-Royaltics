from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RAW_DIR = ROOT / "data" / "raw"
DEFAULT_PROCESSED_DIR = ROOT / "data" / "processed"
DEFAULT_PUBLIC_DIR = ROOT / "public" / "data" / "processed"
DEFAULT_START_DATE = "2025-01-01"
DEFAULT_COUNTRY = "KR"

KPOP_ARTIST_ALLOWLIST = {
    "10CM",
    "aespa",
    "ATEEZ",
    "BABYMONSTER",
    "BLACKPINK",
    "BTS",
    "ENHYPEN",
    "HUNTR/X",
    "ILLIT",
    "IVE",
    "JENNIE",
    "Jimin",
    "Jin",
    "JISOO",
    "Jung Kook",
    "LE SSERAFIM",
    "Lim Young Woong",
    "NewJeans",
    "NCT",
    "RIIZE",
    "ROSÉ",
    "SEVENTEEN",
    "Stray Kids",
    "TWICE",
    "V",
    "WOODZ",
    "(G)I-DLE",
    "데이먼스 이어 Damons year",
}

PLATFORM_PAYOUT_USD = {
    "Spotify": 0.004,
    "Apple Music": 0.008,
    "YouTube": 0.0015,
}

COLUMN_ALIASES = {
    "track_id": "track_id",
    "trackid": "track_id",
    "song_id": "track_id",
    "spotify_id": "track_id",
    "isrc": "track_id",
    "track_name": "track_name",
    "track_title": "track_name",
    "track": "track_name",
    "song": "track_name",
    "song_name": "track_name",
    "title": "track_name",
    "name": "track_name",
    "artist_name": "artist_name",
    "artist": "artist_name",
    "artists": "artist_name",
    "main_artist": "artist_name",
    "album_name": "album_name",
    "single_album_name": "album_name",
    "compilation_name": "album_name",
    "album": "album_name",
    "release": "album_name",
    "release_date": "release_date",
    "released": "release_date",
    "date_released": "release_date",
    "date": "date",
    "chart_date": "date",
    "snapshot_date": "date",
    "day": "date",
    "platform": "platform",
    "service": "platform",
    "source_platform": "platform",
    "country": "country",
    "market": "country",
    "region": "country",
    "streams": "streams",
    "stream_count": "streams",
    "plays": "streams",
    "play_count": "streams",
    "rank": "rank",
    "position": "rank",
    "chart_position": "rank",
    "daily_rank": "rank",
    "youtube_views": "youtube_views",
    "views": "youtube_views",
    "video_views": "youtube_views",
    "album_art_url": "album_art_url",
    "cover_url": "album_art_url",
    "image_url": "album_art_url",
}

REQUIRED_BASE_FIELDS = {"track_name", "artist_name"}
OUTPUT_COLUMNS = [
    "track_id",
    "track_name",
    "artist_name",
    "album_name",
    "release_date",
    "date",
    "platform",
    "country",
    "streams_or_rank",
    "metric_source",
    "streams",
    "rank",
    "youtube_views",
    "estimated_revenue",
    "composer_share",
    "lyricist_share",
    "arranger_share",
    "album_art_url",
    "source_name",
    "source_url",
]


@dataclass(frozen=True)
class PrepareConfig:
    raw_dir: Path
    processed_dir: Path
    public_dir: Path
    input_file: Path | None
    start_date: str
    country: str


def parse_args() -> PrepareConfig:
    parser = argparse.ArgumentParser(description="Prepare real Kaggle CSV data for the K-ROYALTICS React app.")
    parser.add_argument("--raw-dir", type=Path, default=DEFAULT_RAW_DIR)
    parser.add_argument("--input", type=Path, default=None, help="Optional CSV file to use as the main dataset.")
    parser.add_argument("--processed-dir", type=Path, default=DEFAULT_PROCESSED_DIR)
    parser.add_argument("--public-dir", type=Path, default=DEFAULT_PUBLIC_DIR)
    parser.add_argument("--start-date", default=DEFAULT_START_DATE, help="Keep rows on or after this date.")
    parser.add_argument("--country", default=DEFAULT_COUNTRY, help="Primary market country code to retain.")
    args = parser.parse_args()

    return PrepareConfig(
        raw_dir=args.raw_dir.resolve(),
        processed_dir=args.processed_dir.resolve(),
        public_dir=args.public_dir.resolve(),
        input_file=args.input.resolve() if args.input else None,
        start_date=args.start_date,
        country=args.country.upper(),
    )


def discover_csv_files(config: PrepareConfig) -> list[Path]:
    if config.input_file:
        if not config.input_file.exists() or config.input_file.suffix.lower() != ".csv":
            raise FileNotFoundError(f"Input CSV does not exist: {config.input_file}")
        return [config.input_file]

    if not config.raw_dir.exists():
        raise FileNotFoundError(f"Raw directory does not exist: {config.raw_dir}")

    return sorted(path for path in config.raw_dir.glob("*.csv") if path.is_file())


def choose_main_dataset(csv_files: list[Path]) -> Path:
    if not csv_files:
        raise FileNotFoundError("No CSV files found in data/raw. Add a real Kaggle CSV before running prepare_dataset.py.")

    scored: list[tuple[int, int, Path]] = []
    for path in csv_files:
        sample = pd.read_csv(path, nrows=1000, low_memory=False)
        normalized_columns = {canonical_column_name(column) for column in sample.columns}
        has_streams = int("streams" in normalized_columns)
        has_rank = int("rank" in normalized_columns)
        has_identity = len(REQUIRED_BASE_FIELDS & normalized_columns)
        has_track_id = int("track_id" in normalized_columns)
        has_snapshot_date = int("date" in normalized_columns)
        is_top_spotify_daily = int(path.name == "universal_top_spotify_songs.csv")
        score = is_top_spotify_daily * 1000 + has_streams * 100 + has_rank * 70 + has_snapshot_date * 50 + has_identity * 20 + has_track_id * 10
        scored.append((score, len(sample.columns), path))

    return sorted(scored, key=lambda item: (item[0], item[1]), reverse=True)[0][2]


def canonical_column_name(column: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", column.strip().lower()).strip("_")
    return COLUMN_ALIASES.get(cleaned, cleaned)


def read_and_normalize(path: Path, config: PrepareConfig) -> pd.DataFrame:
    frame = pd.read_csv(path, low_memory=False)
    renamed = frame.rename(columns={column: canonical_column_name(column) for column in frame.columns})
    duplicated = renamed.columns[renamed.columns.duplicated()].tolist()
    if duplicated:
        raise ValueError(f"{path.name} has duplicate normalized columns: {sorted(set(duplicated))}")

    missing_base = REQUIRED_BASE_FIELDS - set(renamed.columns)
    if missing_base:
        raise ValueError(
            f"{path.name} is missing required identity columns: {sorted(missing_base)}. "
            f"Available normalized columns: {renamed.columns.tolist()}"
        )

    if "streams" not in renamed.columns and "rank" not in renamed.columns:
        print(
            f"[warn] {path.name}: no streams or rank column found. "
            "Using metadata row order as a rank_surrogate proxy for dashboard interaction.",
            file=sys.stderr,
        )
        renamed["rank"] = range(1, len(renamed) + 1)

    normalized = add_missing_columns(renamed)
    normalized = normalize_identity_fields(normalized, path)
    normalized = normalize_dates(normalized, path)
    normalized = normalize_metric_fields(normalized)
    normalized = filter_latest_korea_or_kpop(normalized, config)
    normalized = calculate_revenue_and_splits(normalized)
    normalized["source_name"] = path.name
    normalized["source_url"] = ""
    normalized = normalized.drop_duplicates(subset=["track_id", "platform", "country", "date"], keep="last")
    return normalized[OUTPUT_COLUMNS]


def filter_latest_korea_or_kpop(frame: pd.DataFrame, config: PrepareConfig) -> pd.DataFrame:
    normalized = frame.copy()
    dates = pd.to_datetime(normalized["date"], errors="coerce")
    start = pd.Timestamp(config.start_date)
    latest = normalized.loc[dates >= start].copy()

    country_mask = latest["country"].astype(str).str.upper().eq(config.country)
    country_filtered = latest.loc[country_mask].copy()
    if not country_filtered.empty:
        return country_filtered

    allowlist_pattern = "|".join(re.escape(artist.lower()) for artist in sorted(KPOP_ARTIST_ALLOWLIST, key=len, reverse=True))
    artist_mask = latest["artist_name"].astype(str).str.lower().str.contains(allowlist_pattern, regex=True, na=False)

    filtered = latest.loc[artist_mask].copy()
    if filtered.empty:
        raise ValueError(
            f"No rows remain after latest real data filters: date >= {config.start_date}, "
            f"country == {config.country}, or K-pop artist allowlist."
        )

    return filtered


def add_missing_columns(frame: pd.DataFrame) -> pd.DataFrame:
    normalized = frame.copy()
    defaults: dict[str, Any] = {
        "track_id": "",
        "album_name": "Unknown Album",
        "release_date": "",
        "date": "",
        "platform": "Spotify",
        "country": "GLOBAL",
        "streams": pd.NA,
        "rank": pd.NA,
        "youtube_views": 0,
        "album_art_url": "",
    }

    for column, default in defaults.items():
        if column not in normalized.columns:
            normalized[column] = default

    return normalized


def normalize_identity_fields(frame: pd.DataFrame, path: Path) -> pd.DataFrame:
    normalized = frame.copy()
    for column in ["track_id", "track_name", "artist_name", "album_name", "platform", "country", "album_art_url"]:
        normalized[column] = normalized[column].fillna("").astype(str).str.strip()

    normalized["track_name"] = normalized["track_name"].replace("", pd.NA)
    normalized["artist_name"] = normalized["artist_name"].replace("", pd.NA)
    before = len(normalized)
    normalized = normalized.dropna(subset=["track_name", "artist_name"]).copy()
    dropped = before - len(normalized)
    if dropped:
        print(f"[warn] {path.name}: dropped {dropped} rows missing track_name or artist_name.", file=sys.stderr)

    normalized["track_id"] = normalized["track_id"].where(
        normalized["track_id"].ne(""),
        normalized["artist_name"].str.lower().str.replace(r"[^a-z0-9]+", "-", regex=True).str.strip("-")
        + "-"
        + normalized["track_name"].str.lower().str.replace(r"[^a-z0-9]+", "-", regex=True).str.strip("-"),
    )
    normalized["album_name"] = normalized["album_name"].replace("", "Unknown Album")
    normalized["country"] = normalized["country"].replace("", "GLOBAL").str.upper()
    normalized["platform"] = normalized["platform"].map(canonicalize_platform)
    return normalized


def normalize_dates(frame: pd.DataFrame, path: Path) -> pd.DataFrame:
    normalized = frame.copy()
    if normalized["date"].astype(str).str.strip().eq("").all():
        normalized["date"] = normalized["release_date"]
    if normalized["date"].astype(str).str.strip().eq("").all():
        # Some Kaggle discography datasets are metadata snapshots without release dates.
        # Use the raw file modified date as a stable snapshot date and keep release_date empty.
        normalized["date"] = pd.Timestamp(path.stat().st_mtime, unit="s", tz="UTC").strftime("%Y-%m-%d")

    parsed_dates = pd.to_datetime(normalized["date"], errors="coerce", utc=True)
    bad_dates = int(parsed_dates.isna().sum())
    if bad_dates:
        print(f"[warn] {path.name}: dropped {bad_dates} rows with invalid date values.", file=sys.stderr)

    normalized = normalized.loc[parsed_dates.notna()].copy()
    normalized["date"] = parsed_dates.loc[parsed_dates.notna()].dt.strftime("%Y-%m-%d")
    parsed_release_dates = pd.to_datetime(normalized["release_date"], errors="coerce", utc=True)
    normalized["release_date"] = parsed_release_dates.dt.strftime("%Y-%m-%d").fillna("")
    return normalized


def normalize_metric_fields(frame: pd.DataFrame) -> pd.DataFrame:
    normalized = frame.copy()
    normalized["streams"] = parse_number_series(normalized["streams"])
    normalized["rank"] = parse_number_series(normalized["rank"])
    normalized["youtube_views"] = parse_number_series(normalized["youtube_views"])

    has_streams = normalized["streams"].gt(0)
    normalized["metric_source"] = has_streams.map(lambda value: "streams" if value else "rank_surrogate")
    normalized["streams_or_rank"] = normalized["streams"].where(has_streams, normalized["rank"])

    # Rank-only datasets cannot produce real stream counts. This surrogate supports UI exploration only.
    rank_surrogate = (101 - normalized["rank"].clip(lower=1, upper=100)).clip(lower=0) * 1000
    normalized["streams"] = normalized["streams"].where(has_streams, rank_surrogate).fillna(0).round().astype(int)
    normalized["streams_or_rank"] = normalized["streams_or_rank"].fillna(0).round().astype(int)
    normalized["rank"] = normalized["rank"].fillna(0).round().astype(int)
    return normalized


def calculate_revenue_and_splits(frame: pd.DataFrame) -> pd.DataFrame:
    normalized = frame.copy()
    payout = normalized["platform"].map(PLATFORM_PAYOUT_USD).fillna(PLATFORM_PAYOUT_USD["Spotify"])
    normalized["estimated_revenue"] = (normalized["streams"] * payout).round(4)
    normalized["composer_share"] = (normalized["estimated_revenue"] * 0.4).round(4)
    normalized["lyricist_share"] = (normalized["estimated_revenue"] * 0.4).round(4)
    normalized["arranger_share"] = (normalized["estimated_revenue"] * 0.2).round(4)
    return normalized


def parse_number_series(series: pd.Series) -> pd.Series:
    cleaned = series.fillna("").astype(str).str.replace(",", "", regex=False).str.replace("$", "", regex=False).str.strip()
    return pd.to_numeric(cleaned, errors="coerce").fillna(0).clip(lower=0)


def canonicalize_platform(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", " ", str(value).strip().lower()).strip()
    if "apple" in cleaned:
        return "Apple Music"
    if "youtube" in cleaned or cleaned == "yt":
        return "YouTube"
    return "Spotify"


def build_summary(facts: pd.DataFrame, main_path: Path, config: PrepareConfig) -> dict[str, Any]:
    return {
        "main_dataset": str(main_path.relative_to(ROOT) if main_path.is_relative_to(ROOT) else main_path),
        "row_count": int(len(facts)),
        "track_count": int(facts["track_id"].nunique()),
        "date_min": str(facts["date"].min()) if len(facts) else "",
        "date_max": str(facts["date"].max()) if len(facts) else "",
        "latest_filter": {
            "start_date": config.start_date,
            "primary_country": config.country,
            "kpop_artist_allowlist_size": len(KPOP_ARTIST_ALLOWLIST),
        },
        "metric_sources": facts["metric_source"].value_counts().to_dict(),
        "rank_surrogate_used": bool(facts["metric_source"].eq("rank_surrogate").any()),
        "metadata_join_plan": {
            "join_keys": ["track_id", "track_name", "artist_name"],
            "notes": "Additional Kaggle metadata CSVs can be normalized separately and left-joined on track_id when present, otherwise track_name + artist_name.",
        },
    }


def write_outputs(facts: pd.DataFrame, config: PrepareConfig, main_path: Path) -> None:
    config.processed_dir.mkdir(parents=True, exist_ok=True)
    config.public_dir.mkdir(parents=True, exist_ok=True)

    csv_path = config.processed_dir / "royalty_facts.csv"
    json_path = config.processed_dir / "royalty_facts.json"
    summary_path = config.processed_dir / "dataset_summary.json"

    facts.to_csv(csv_path, index=False)
    json_path.write_text(json.dumps(facts.to_dict(orient="records"), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    summary_path.write_text(json.dumps(build_summary(facts, main_path, config), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    shutil.copy2(csv_path, config.public_dir / csv_path.name)
    shutil.copy2(json_path, config.public_dir / json_path.name)
    shutil.copy2(summary_path, config.public_dir / summary_path.name)

    print(f"Wrote {len(facts):,} rows to {csv_path.relative_to(ROOT)}")
    print(f"Mirrored frontend JSON to {(config.public_dir / json_path.name).relative_to(ROOT)}")


def main() -> None:
    try:
        config = parse_args()
        csv_files = discover_csv_files(config)
        main_path = choose_main_dataset(csv_files)
        print(f"Selected main dataset: {main_path.relative_to(ROOT) if main_path.is_relative_to(ROOT) else main_path}")
        facts = read_and_normalize(main_path, config)
        write_outputs(facts, config, main_path)
    except (FileNotFoundError, ValueError, pd.errors.ParserError) as exc:
        print(f"Dataset preparation failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc


if __name__ == "__main__":
    main()
