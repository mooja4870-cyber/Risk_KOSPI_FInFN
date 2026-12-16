#!/usr/bin/env python3
import json
import os
import shutil
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import requests

MARKET_TREND_DAILY_URL = "https://stock.naver.com/api/domestic/market/trend/daily"
KOSPI_DAILY_PRICES_URL = "https://stock.naver.com/api/stockSecurity/indices/v2/domestic/KOSPI/daily-prices"
HISTORICAL_START_DATE = "1997-01-01"
KNOWN_EARLIEST_DATA_DATE = "1997-05-01"
KNOWN_EARLIEST_KOSPI_DATE = "1997-06-15"
BOOTSTRAP_MAX_PAGES = 1200
RECENT_LOOKBACK_DAYS = 30
STARTUP_LOOKBACK_DAYS = 7
TREND_PAGE_SIZE = 200
STARTUP_TREND_PAGE_SIZE = 50
KOSPI_PAGE_SIZE = 100
STARTUP_KOSPI_PAGE_SIZE = 50
EOK_WON = 100_000_000

KST = timezone(timedelta(hours=9))

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    ),
    "Referer": "https://stock.naver.com/market/stock/kr/trend/trader",
    "Accept": "application/json, text/plain, */*",
}

DEFAULT_REQUEST_TIMEOUT = 30
DEFAULT_MAX_RETRIES = 3
STARTUP_REQUEST_TIMEOUT = 8
STARTUP_MAX_RETRIES = 1

UPDATE_MODE = os.getenv("UPDATE_LATEST_MODE", "").strip().lower()
IS_STARTUP_MODE = UPDATE_MODE == "startup"
REQUEST_TIMEOUT = STARTUP_REQUEST_TIMEOUT if IS_STARTUP_MODE else DEFAULT_REQUEST_TIMEOUT
MAX_RETRIES = STARTUP_MAX_RETRIES if IS_STARTUP_MODE else DEFAULT_MAX_RETRIES

INVESTOR_FIELDS = [
    "individual",
    "foreign",
    "institution",
    "financialInvestment",
    "insurance",
    "investmentTrust",
    "bank",
    "otherFinancial",
    "pension",
    "otherCorporation",
]

# Maps Naver stock.naver.com investorGubun codes to output fields.
GUBUN_TO_FIELD = {
    "8000": "individual",
    "9000": "foreign",
    "9001": "foreign",
    "1000": "financialInvestment",
    "2000": "insurance",
    "3000": "investmentTrust",
    "3100": "investmentTrust",
    "4000": "bank",
    "5000": "otherFinancial",
    "6000": "pension",
    "7000": "pension",
    "7100": "otherCorporation",
}

INSTITUTION_SUBFIELDS = (
    "financialInvestment",
    "insurance",
    "investmentTrust",
    "bank",
    "otherFinancial",
    "pension",
)


def parse_float(value: Optional[str]) -> Optional[float]:
    if value is None:
        return None
    normalized = str(value).replace(",", "").replace("+", "").strip()
    if normalized == "":
        return None
    try:
        return float(normalized)
    except ValueError:
        return None


def now_kst() -> datetime:
    return datetime.now(KST)


def format_kst_now() -> str:
    return now_kst().strftime("%Y-%m-%d %H:%M:%S")


def normalize_yyyymmdd(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    digits = value.strip()
    if len(digits) == 8 and digits.isdigit():
        return f"{digits[:4]}-{digits[4:6]}-{digits[6:8]}"
    if len(digits) == 10 and digits[4] == "-" and digits[7] == "-":
        return digits
    return None


def request_json(url: str, params: Dict[str, Any], label: str) -> Optional[Any]:
    for attempt in range(MAX_RETRIES):
        try:
            response = requests.get(url, headers=HEADERS, params=params, timeout=REQUEST_TIMEOUT)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError) as exc:
            if attempt < MAX_RETRIES - 1:
                print(f"  [WARN] Retry {attempt + 1}/{MAX_RETRIES} ({label}): {exc}", flush=True)
            else:
                print(f"  [ERROR] Max retries exceeded ({label}): {exc}", flush=True)
                return None
    return None


def parse_trend_item(item: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    date = normalize_yyyymmdd(item.get("bizdate"))
    if not date:
        return None

    raw_sums: Dict[str, int] = {field: 0 for field in INVESTOR_FIELDS}
    for entry in item.get("netAmounts") or []:
        gubun = str(entry.get("investorGubun", "")).strip()
        field = GUBUN_TO_FIELD.get(gubun)
        if not field:
            continue
        try:
            diff_won = int(float(entry.get("diffValue") or 0))
        except (TypeError, ValueError):
            diff_won = 0
        raw_sums[field] += diff_won

    institution_won = sum(raw_sums[field] for field in INSTITUTION_SUBFIELDS)
    row: Dict[str, Any] = {"date": date}
    for field in INVESTOR_FIELDS:
        if field == "institution":
            row[field] = round(institution_won / EOK_WON)
        else:
            row[field] = round(raw_sums[field] / EOK_WON)
    return row


def fetch_detail_trend_map(max_pages: int, min_date: str, page_size: int = TREND_PAGE_SIZE) -> Dict[str, Dict[str, Any]]:
    detail_map: Dict[str, Dict[str, Any]] = {}
    bizdate = now_kst().strftime("%Y%m%d")

    for page_idx in range(max_pages):
        params = {
            "tradeType": "KRX",
            "marketType": "KOSPI",
            "bizdate": bizdate,
            "startIdx": page_idx,
            "pageSize": page_size,
        }
        payload = request_json(MARKET_TREND_DAILY_URL, params, f"trend page {page_idx + 1}")
        if not isinstance(payload, dict):
            break

        content = payload.get("content") or []
        if not content:
            print(f"  [INFO] No trend data found on page {page_idx + 1}. Stopping.", flush=True)
            break

        parsed_rows = [row for row in (parse_trend_item(item) for item in content) if row is not None]
        if not parsed_rows:
            break

        print(f"  [INFO] Fetched trend page {page_idx + 1} ({len(parsed_rows)} rows)", flush=True)
        for row in parsed_rows:
            if row["date"] >= min_date:
                detail_map[row["date"]] = row

        oldest_on_page = min(row["date"] for row in parsed_rows)
        if oldest_on_page < min_date or payload.get("last"):
            break

    return detail_map


def fetch_kospi_close_map(max_pages: int, min_date: str, page_size: int = KOSPI_PAGE_SIZE) -> Dict[str, float]:
    close_map: Dict[str, float] = {}
    cursor: Optional[str] = None

    for page_num in range(1, max_pages + 1):
        params: Dict[str, Any] = {"size": page_size}
        if cursor:
            params["cursor"] = cursor

        payload = request_json(KOSPI_DAILY_PRICES_URL, params, f"KOSPI page {page_num}")
        if not isinstance(payload, dict):
            break

        items = payload.get("items") or []
        if not items:
            print(f"  [INFO] No KOSPI data found on page {page_num}. Stopping.", flush=True)
            break

        parsed: List[Tuple[str, float]] = []
        for item in items:
            date = normalize_yyyymmdd(item.get("tradingDateKst"))
            close = parse_float(item.get("closingPrice"))
            if date and close is not None:
                parsed.append((date, round(close, 2)))

        if not parsed:
            break

        print(f"  [INFO] Fetched KOSPI page {page_num} ({len(parsed)} rows)", flush=True)
        for date, close in parsed:
            if date >= min_date:
                close_map[date] = close

        oldest_on_page = min(date for date, _ in parsed)
        cursor = payload.get("cursor")
        if oldest_on_page < min_date or not payload.get("hasNext") or not cursor:
            break

    return close_map


def is_corrupted_mapping_row(row: Dict[str, Any]) -> bool:
    """Detect rows affected by the legacy 2-row header parsing bug."""
    return (
        int(row.get("individual", 0)) != 0
        and int(row.get("insurance", 0)) == int(row.get("individual", 0))
        and int(row.get("financialInvestment", 0)) == 0
    )


def load_existing_data(
    path: Path,
) -> Tuple[Dict[str, Dict[str, Any]], Optional[str], Optional[str], Optional[str], Optional[str]]:
    if not path.exists():
        return {}, None, None, None, None

    payload = json.loads(path.read_text(encoding="utf-8"))
    rows = payload.get("data", [])
    if not isinstance(rows, list):
        return {}, None, None, None, None

    row_map: Dict[str, Dict[str, Any]] = {}
    earliest_kospi_existing: Optional[str] = None
    earliest_corrupted: Optional[str] = None

    for row in rows:
        date = row.get("date")
        if not isinstance(date, str):
            continue
        kospi_close_raw = row.get("kospiClose")
        kospi_close = parse_float(str(kospi_close_raw)) if kospi_close_raw is not None else None
        if kospi_close is not None and (earliest_kospi_existing is None or date < earliest_kospi_existing):
            earliest_kospi_existing = date

        clean_row: Dict[str, Any] = {
            "date": date,
            **{field: int(row.get(field, 0)) for field in INVESTOR_FIELDS},
            "kospiClose": round(kospi_close, 2) if kospi_close is not None else None,
        }
        if is_corrupted_mapping_row(clean_row) and (earliest_corrupted is None or date < earliest_corrupted):
            earliest_corrupted = date
        row_map[date] = clean_row

    if not row_map:
        return {}, None, None, None, None

    return row_map, min(row_map.keys()), max(row_map.keys()), earliest_kospi_existing, earliest_corrupted


def compute_min_fetch_date(
    latest_existing: Optional[str],
    earliest_corrupted: Optional[str],
    needs_backfill: bool,
) -> str:
    if needs_backfill or not latest_existing:
        return HISTORICAL_START_DATE

    lookback = STARTUP_LOOKBACK_DAYS if IS_STARTUP_MODE else RECENT_LOOKBACK_DAYS
    latest_dt = datetime.strptime(latest_existing, "%Y-%m-%d").date()
    min_date = (latest_dt - timedelta(days=lookback)).strftime("%Y-%m-%d")

    if not IS_STARTUP_MODE and earliest_corrupted and earliest_corrupted < min_date:
        min_date = earliest_corrupted

    return max(min_date, HISTORICAL_START_DATE)


def sync_static_copies(project_root: Path, source_path: Path) -> None:
    for subdir in ("dist", "streamlit_static"):
        target_dir = project_root / subdir
        if target_dir.is_dir():
            shutil.copy2(source_path, target_dir / source_path.name)


def main() -> None:
    project_root = Path(__file__).resolve().parent.parent
    out_path = project_root / "public" / "latest-trading-data.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    existing_map, earliest_existing, latest_existing, earliest_kospi_existing, earliest_corrupted = load_existing_data(
        out_path
    )

    needs_backfill = not bool(existing_map) or earliest_existing is None or earliest_existing > KNOWN_EARLIEST_DATA_DATE
    needs_kospi_backfill = (
        needs_backfill
        or earliest_kospi_existing is None
        or earliest_kospi_existing > KNOWN_EARLIEST_KOSPI_DATE
    )

    min_trend_date = compute_min_fetch_date(latest_existing, earliest_corrupted, needs_backfill)
    min_kospi_date = compute_min_fetch_date(latest_existing, None, needs_kospi_backfill)

    if IS_STARTUP_MODE:
        max_trend_pages = 1
        max_kospi_pages = 1
        trend_page_size = STARTUP_TREND_PAGE_SIZE
        kospi_page_size = STARTUP_KOSPI_PAGE_SIZE
    else:
        max_trend_pages = BOOTSTRAP_MAX_PAGES
        max_kospi_pages = BOOTSTRAP_MAX_PAGES
        trend_page_size = TREND_PAGE_SIZE
        kospi_page_size = KOSPI_PAGE_SIZE

    fetched_map = fetch_detail_trend_map(
        max_pages=max_trend_pages,
        min_date=min_trend_date,
        page_size=trend_page_size,
    )
    kospi_map = fetch_kospi_close_map(
        max_pages=max_kospi_pages,
        min_date=min_kospi_date,
        page_size=kospi_page_size,
    )

    if not fetched_map and not kospi_map:
        if existing_map:
            print("  [WARN] No new data fetched from Naver Stock API; keeping existing data.", flush=True)
            return
        raise RuntimeError("No investor detail data returned")

    all_dates = sorted(set(existing_map.keys()) | set(fetched_map.keys()) | set(kospi_map.keys()))
    merged_map: Dict[str, Dict[str, Any]] = {}
    for date in all_dates:
        if date < HISTORICAL_START_DATE:
            continue

        row = existing_map.get(date, {}).copy()
        row.update(fetched_map.get(date, {}))
        row.setdefault("date", date)
        for field in INVESTOR_FIELDS:
            row.setdefault(field, 0)

        row["kospiClose"] = kospi_map.get(date, row.get("kospiClose"))
        merged_map[date] = row

    if not merged_map:
        raise RuntimeError("No investor detail data returned")

    rows = [merged_map[date] for date in sorted(merged_map.keys())]
    # Fill occasional missing values by nearest known close to keep the line continuous.
    last_known: Optional[float] = None
    for row in rows:
        close = row.get("kospiClose")
        if isinstance(close, (int, float)):
            last_known = float(close)
        elif last_known is not None:
            row["kospiClose"] = round(last_known, 2)

    earliest_date = rows[0]["date"]
    latest_date = rows[-1]["date"]

    payload = {
        "meta": {
            "source": "Naver Stock investor trend + KOSPI close (historical + 24-hour refresh)",
            "updatedAtKst": format_kst_now(),
            "earliestTradingDate": earliest_date,
            "latestTradingDate": latest_date,
            "refreshIntervalHours": 24,
            "historicalStartDate": HISTORICAL_START_DATE,
        },
        "data": rows,
    }

    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    sync_static_copies(project_root, out_path)

    print(f"Updated {out_path} (and synced dist/streamlit_static)")
    print(
        f"Rows: {len(rows)}, range: {earliest_date} ~ {latest_date}, "
        f"mode: {'bootstrap' if needs_backfill else 'incremental'}"
    )


if __name__ == "__main__":
    main()
