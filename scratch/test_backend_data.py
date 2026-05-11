
import json
from pathlib import Path

def test_data():
    project_root = Path("d:/AI/project/d_kospi_FI")
    latest_json = project_root / "public" / "latest-trading-data.json"
    
    if not latest_json.exists():
        print("JSON file not found")
        return
        
    try:
        payload = json.loads(latest_json.read_text(encoding="utf-8"))
        data = payload.get("data", [])
        
        target_date = "2025-09-26"
        sample = next((d for d in data if d.get("date") == target_date), None)
        
        if sample:
            print(f"Date: {target_date}")
            print(f"  Financial Investment (FI): {sample.get('financialInvestment')}")
            print(f"  Institution (Inst): {sample.get('institution')}")
        else:
            print(f"Date {target_date} not found in data")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_data()
