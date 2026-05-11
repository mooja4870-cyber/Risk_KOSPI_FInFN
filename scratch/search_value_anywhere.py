
import requests
from bs4 import BeautifulSoup

def find_anywhere():
    target_value = "16414"
    for page in range(1, 101): # Search 100 pages
        url = f"https://finance.naver.com/sise/investorDealTrendDay.nhn?sosok=02&page={page}&type=0"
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
                data = [c.text.strip().replace(',', '') for c in cols]
                if target_value in data:
                    idx = data.index(target_value)
                    print(f"FOUND {target_value} on Page {page}, Date {date}, Column [{idx}]")
                    return

if __name__ == "__main__":
    find_anywhere()
