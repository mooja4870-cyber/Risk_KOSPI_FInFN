import json
from pathlib import Path

path = Path(r"d:\AI\project\d_kospi_FI\public\latest-trading-data.json")
data = json.loads(path.read_text(encoding="utf-8"))

print("Searching for 16414 in all rows...")
for row in data["data"]:
    for k, v in row.items():
        if v == 16414 or v == 1641.4 or v == 16.414:
            print(f"Found match! Date: {row['date']}, Field: {k}, Value: {v}")

print("Searching for values near -4892 to see if there's a pattern...")
for row in data["data"]:
    if row.get("financialInvestment") == -4892:
         print(f"Found -4892 in financialInvestment on {row['date']}")
