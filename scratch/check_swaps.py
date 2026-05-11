
import json
import os

def check_data_swaps():
    json_path = "public/latest-trading-data.json"
    if not os.path.exists(json_path):
        print(f"File not found: {json_path}")
        return
        
    with open(json_path, 'r', encoding='utf-8') as f:
        payload = json.load(f)
        
    if isinstance(payload, dict) and 'data' in payload:
        data = payload['data']
    elif isinstance(payload, list):
        data = payload
    else:
        print("Unknown JSON structure")
        return
        
    total_rows = len(data)
    matching_rows = []
    
    for row in data:
        fi = row.get('financialInvestment')
        inst = row.get('institution')
        if fi is not None and inst is not None and fi == inst and inst != 0:
            matching_rows.append(row)
            
    print(f"Total rows: {total_rows}")
    print(f"Rows where financialInvestment == institution (and not zero): {len(matching_rows)}")
    
    if matching_rows:
        print("\nMatching rows (Sample):")
        for row in matching_rows[:5]:
            print(f"Date: {row['date']}, FI: {row['financialInvestment']}, Inst: {row['institution']}")

if __name__ == "__main__":
    check_data_swaps()
