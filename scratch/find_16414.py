
import requests
from bs4 import BeautifulSoup

def find_value():
    # 2025-09-26 is quite far back, we need to find the right page.
    # Each page has 6 rows. 
    # Let's try to fetch multiple pages to find the exact date.
    
    for page in range(1, 101):
        url = f"https://finance.naver.com/sise/investorDealTrendDay.nhn?sosok=02&page={page}"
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
                if date == "25.09.26":
                    print(f"Found Date: {date} on Page {page}")
                    data = [c.text.strip().replace(',', '') for c in cols]
                    for i, val in enumerate(data):
                        print(f"  Col [{i}]: {val}")
                    return

if __name__ == "__main__":
    find_value()
