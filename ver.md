# Version History

## v1.3.0

Date: 2026-12-17

### 변경 내용

* 학술 문헌·시장 미시구조 기반 5대 정량 수급 확장 지표 추가 (`개요` 탭)
  1. 수급 이상치 Z-Score (Chordia et al., 2002, 2004)
  2. 주문흐름 자기상관 및 매도 지속성 ρ₁ (Hasbrouck, 1991; Sias, 2004)
  3. 7대 기관·외국인 주체간 군집도 / 동조화 비율 (Lakonishok et al., 1992; Choe et al., 1999)
  4. 카일 λ 가격충격 민감도 및 비대칭·역행 탄력성 (Kyle, 1985; Amihud, 2002)
  5. 역사적 유사 수급 충격 이후 조건부 선행 수익률 T+1/T+5/T+20 Event Study (Coval & Stafford, 2007)
* Vite 프로덕션 번들 재빌드 및 `streamlit_static` 정적 HTML 동기화

### 수정 파일

* src/utils/analysis.ts
* src/components/LiteratureMetrics.tsx
* src/App.tsx
* dist/index.html
* streamlit_static/index.html
* streamlit_static/index_v110.html
* ver.md

### 비고

* `npm run build`, 번들 문자열/계산 검증, `streamlit_app.py` AppTest 정상 통과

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
