
import requests
from bs4 import BeautifulSoup

def debug_page():
    page = 1
    url = f"https://finance.naver.com/sise/investorDealTrendDay.nhn?sosok=01&page={page}"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    response = requests.get(url, headers=headers)
    print(f"Status Code: {response.status_code}")
    print(f"Content Length: {len(response.text)}")
    print(response.text[:1000])

if __name__ == "__main__":
    debug_page()
