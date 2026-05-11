
import requests
from bs4 import BeautifulSoup

def check_headers():
    url = "https://finance.naver.com/sise/investorDealTrendDay.nhn?bizdate=20260508&sosok=01&page=1"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    response = requests.get(url, headers=headers)
    soup = BeautifulSoup(response.text, 'html.parser')
    
    # Check table headers
    table = soup.find('table', {'class': 'type_1'})
    if not table:
        print("Table not found")
        return
        
    header_row = table.find('tr')
    headers_text = [th.text.strip() for th in header_row.find_all('th')]
    print(f"Headers: {headers_text}")
    
    rows = soup.find_all('tr')
    for row in rows:
        cols = row.find_all('td')
        if len(cols) >= 11:
            date = cols[0].text.strip()
            if date:
                data = [c.text.strip() for c in cols]
                print(f"Date: {date}")
                for i, h in enumerate(headers_text):
                    if i < len(data):
                        print(f"  [{i}] {h}: {data[i]}")
                break

if __name__ == "__main__":
    check_headers()
