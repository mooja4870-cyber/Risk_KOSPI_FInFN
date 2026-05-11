
import requests
from bs4 import BeautifulSoup

def compare_types():
    target_date = "25.09.26"
    # type=0: Amount (금액), type=1: Volume (수량)
    for t in [0, 1]:
        print(f"\n--- Testing Type {t} ({'Amount' if t==0 else 'Volume'}) ---")
        found = False
        for page in range(45, 61):
            url = f"https://finance.naver.com/sise/investorDealTrendDay.nhn?sosok=01&page={page}&type={t}"
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
            response = requests.get(url, headers=headers)
            soup = BeautifulSoup(response.text, 'html.parser')
            rows = soup.find_all('tr')
            for row in rows:
                cols = row.find_all('td')
                if len(cols) >= 11:
                    date = cols[0].text.strip()
                    if date == target_date:
                        data = [c.text.strip().replace(',', '') for c in cols]
                        print(f"Date: {date}")
                        print(f"  Institution: {data[3]}")
                        print(f"  Financial Investment: {data[4]}")
                        found = True
                        break
            if found: break

if __name__ == "__main__":
    compare_types()
