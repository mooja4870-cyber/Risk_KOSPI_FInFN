# Version History

## v1.2.7

Date: 2026-12-16

### 변경 내용

* 구형 네이버 금융(`.nhn`) 페이지 종료(HTTP 410)에 대응하여 `stock.naver.com` JSON API(`/api/domestic/market/trend/daily`, `/api/stockSecurity/indices/v2/domestic/KOSPI/daily-prices`)로 데이터 수집 경로 전환
* 기존 헤더 파싱 오류로 손상된 구간(`2025-07-15` ~ `2026-05-11`, `financialInvestment: 0` 등 200건) 자동 복구 및 최신 거래일(`2026-12-16`)까지 데이터 갱신
* `public`, `dist`, `streamlit_static` 내 `latest-trading-data.json` 동기화 및 KST 타임스탬프 고정

### 수정 파일

* scripts/update_latest_data.py
* public/latest-trading-data.json
* dist/latest-trading-data.json
* streamlit_static/latest-trading-data.json
* ver.md

### 비고

* 총 7,396행(`1997-04-14` ~ `2026-12-16`) 검증 및 `streamlit_app.py` AppTest 정상 렌더링 확인 완료

## v1.2.6

Date: 2026-05-11

### 변경 내용

* 금융투자 데이터 매핑 및 동적 헤더 파싱 수정 (`1aa7950`)
