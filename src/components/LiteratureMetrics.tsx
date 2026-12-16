import { useId } from 'react';
import {
  Activity,
  BookOpen,
  Gauge,
  GitCommitHorizontal,
  History,
  Layers,
  Users,
} from 'lucide-react';
import { formatNumber, type LiteratureMetricsSummary } from '../utils/analysis';

interface LiteratureMetricsProps {
  metrics: LiteratureMetricsSummary;
  entityLabel: string;
}

type BadgeTone = 'danger' | 'warning' | 'caution' | 'positive' | 'normal';

function badgeStyle(tone: BadgeTone): string {
  switch (tone) {
    case 'danger':
      return 'bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/35';
    case 'warning':
      return 'bg-[var(--warning)]/15 text-[var(--warning)] border-[var(--warning)]/35';
    case 'caution':
      return 'bg-[var(--warning)]/10 text-[var(--warning)] border-[var(--warning)]/25';
    case 'positive':
      return 'bg-[var(--success)]/15 text-[var(--success)] border-[var(--success)]/35';
    default:
      return 'bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] border-[var(--accent-primary)]/30';
  }
}

function zBadgeLabel(status: LiteratureMetricsSummary['flowZScore']['status']): string {
  if (status === 'danger') return '투매 이상치 (-2σ)';
  if (status === 'warning') return '매도 압력 확대';
  if (status === 'positive') return '강한 유입 (+2σ)';
  return '정상 분포';
}

function autoBadgeLabel(status: LiteratureMetricsSummary['autocorrelation']['status']): string {
  if (status === 'warning') return '고지속성';
  if (status === 'caution') return '분할추세';
  if (status === 'positive') return '단기역전';
  return '독립적';
}

function herdBadgeLabel(status: LiteratureMetricsSummary['herding']['status']): string {
  if (status === 'danger') return '매도 군집 경보';
  if (status === 'warning') return '동반 매도 확산';
  if (status === 'positive') return '분산/매수 우위';
  return '혼조세';
}

function formatSignedPct(val: number | null, decimals = 2): string {
  if (val === null || Number.isNaN(val)) return '-';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(decimals)}%`;
}

export default function LiteratureMetrics({ metrics, entityLabel }: LiteratureMetricsProps) {
  const headingId = useId();
  const { flowZScore, autocorrelation, herding, kyleLambda, eventStudy } = metrics;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel)] backdrop-blur-sm p-4 sm:p-5 shadow-sm space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-border)]/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[var(--accent-secondary)]/12 border border-[var(--accent-secondary)]/25">
            <BookOpen className="w-4 h-4 text-[var(--accent-secondary)]" />
          </div>
          <div>
            <h3 id={headingId} className="text-[var(--text)] font-bold text-sm sm:text-base">
              문헌 기반 정량 수급 확장 지표 (5대 미시구조·행태 리스크)
            </h3>
            <p className="text-[var(--text-dim)] text-[11px] font-medium">
              시장 미시구조·기관 군집행동 학술 문헌 기반 · 현재 선택 주체: {entityLabel}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full border border-[var(--panel-border)] bg-[var(--bg-elev)] text-[var(--text-muted)]">
          Z-Score · 자기상관 · 군집도 · Kyle λ · Event Study
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* 1. Order Flow Z-Score */}
        <article className="rounded-xl border border-[var(--panel-border)] bg-[var(--bg-elev)]/70 p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-[var(--text)]">1. 수급 이상치 Z-Score</h4>
                <p className="text-[10px] text-[var(--text-dim)]">20거래일 분포 대비 표준화 충격</p>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeStyle(flowZScore.status)}`}>
              {zBadgeLabel(flowZScore.status)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">당일 Z-Score</div>
              <div
                className={`text-lg font-black font-mono ${
                  flowZScore.latestZ <= -1.5
                    ? 'text-[var(--danger)]'
                    : flowZScore.latestZ >= 1.5
                      ? 'text-[var(--success)]'
                      : 'text-[var(--text)]'
                }`}
              >
                {flowZScore.latestZ >= 0 ? '+' : ''}
                {flowZScore.latestZ.toFixed(2)}σ
              </div>
              <div className="text-[10px] text-[var(--text-muted)] font-mono">
                {formatNumber(Math.round(flowZScore.latestFlow))}억
              </div>
            </div>
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">5일 누적 Z-Score</div>
              <div
                className={`text-lg font-black font-mono ${
                  flowZScore.fiveDayZ <= -1.5
                    ? 'text-[var(--danger)]'
                    : flowZScore.fiveDayZ >= 1.5
                      ? 'text-[var(--success)]'
                      : 'text-[var(--text)]'
                }`}
              >
                {flowZScore.fiveDayZ >= 0 ? '+' : ''}
                {flowZScore.fiveDayZ.toFixed(2)}σ
              </div>
              <div className="text-[10px] text-[var(--text-muted)] font-mono">
                μ₂₀ {formatNumber(Math.round(flowZScore.mean20))}억
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">{flowZScore.interpretation}</p>

          <details className="mt-auto text-[11px] text-[var(--text-dim)] border-t border-[var(--panel-border)]/50 pt-2">
            <summary className="cursor-pointer select-none font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              산식 및 문헌 근거 보기
            </summary>
            <div className="mt-1.5 space-y-1 leading-relaxed">
              <p>산식: Zₜ = (Fₜ - μ₂₀) / σ₂₀, 5일 누적 충격 Z₅ = Σ(F - μ₂₀) / (σ₂₀√5). 시가총액·거래대금 규모 변화와 무관하게 극단 수급 충격을 탐지합니다.</p>
              <p className="text-[10px] opacity-85">참고: Chordia, Roll, &amp; Subrahmanyam (2002, JFE); Chordia &amp; Subrahmanyam (2004, JFE).</p>
            </div>
          </details>
        </article>

        {/* 2. Order Flow Autocorrelation */}
        <article className="rounded-xl border border-[var(--panel-border)] bg-[var(--bg-elev)]/70 p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-[var(--text)]">2. 주문흐름 자기상관 · 지속성</h4>
                <p className="text-[10px] text-[var(--text-dim)]">분할매매(Order-Splitting) 연속 강도</p>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeStyle(autocorrelation.status)}`}>
              {autoBadgeLabel(autocorrelation.status)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">시차-1 자기상관 (ρ₁)</div>
              <div className="text-lg font-black font-mono text-[var(--text)]">
                {autocorrelation.lag1Rho !== null
                  ? `${autocorrelation.lag1Rho >= 0 ? '+' : ''}${autocorrelation.lag1Rho.toFixed(2)}`
                  : '-'}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">표본 {autocorrelation.samplePairs}쌍</div>
            </div>
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">매도 익일 재매도율</div>
              <div className="text-lg font-black font-mono text-[var(--warning)]">
                {autocorrelation.sellContinuationPct !== null
                  ? `${autocorrelation.sellContinuationPct.toFixed(1)}%`
                  : '-'}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                기본 매도빈도 {autocorrelation.baseSellPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">{autocorrelation.interpretation}</p>

          <details className="mt-auto text-[11px] text-[var(--text-dim)] border-t border-[var(--panel-border)]/50 pt-2">
            <summary className="cursor-pointer select-none font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              산식 및 문헌 근거 보기
            </summary>
            <div className="mt-1.5 space-y-1 leading-relaxed">
              <p>산식: ρ₁ = Corr(Fₜ, Fₜ₋₁) 및 조건부 확률 P(Fₜ&lt;0 | Fₜ₋₁&lt;0). 기관·프로그램 바스켓의 분할 집행이 강할수록 ρ₁이 양(+)으로 커지며, 매도세 지속 위험이 높아집니다.</p>
              <p className="text-[10px] opacity-85">참고: Hasbrouck (1991, JF); Barclay &amp; Warner (1993, JFE); Sias (2004, RFS).</p>
            </div>
          </details>
        </article>

        {/* 3. Cross-Investor Herding */}
        <article className="rounded-xl border border-[var(--panel-border)] bg-[var(--bg-elev)]/70 p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--warning)] shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-[var(--text)]">3. 주체간 군집도 (Herding)</h4>
                <p className="text-[10px] text-[var(--text-dim)]">7대 기관·외국인 동반 순매도 비율</p>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeStyle(herding.status)}`}>
              {herdBadgeLabel(herding.status)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">종료일 매도 동조</div>
              <div
                className={`text-lg font-black font-mono ${
                  herding.sellGroupCount >= 5
                    ? 'text-[var(--danger)]'
                    : herding.sellGroupCount >= 4
                      ? 'text-[var(--warning)]'
                      : 'text-[var(--success)]'
                }`}
              >
                {herding.sellGroupCount} / {herding.totalGroups}주체
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                비율 {herding.sellHerdingPct.toFixed(0)}%
              </div>
            </div>
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">최근 5일 평균 동조</div>
              <div className="text-lg font-black font-mono text-[var(--text)]">
                {herding.avg5dSellHerdingPct.toFixed(0)}%
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                금투·외국인 동반매도: {herding.coSellWithForeign ? '예' : '아니오'}
              </div>
            </div>
          </div>

          <div className="text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
            <p>{herding.interpretation}</p>
            {herding.sellingGroups.length > 0 && (
              <p className="text-[11px] text-[var(--text-dim)]">
                종료일 순매도 주체: {herding.sellingGroups.join(', ')}
              </p>
            )}
          </div>

          <details className="mt-auto text-[11px] text-[var(--text-dim)] border-t border-[var(--panel-border)]/50 pt-2">
            <summary className="cursor-pointer select-none font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              산식 및 문헌 근거 보기
            </summary>
            <div className="mt-1.5 space-y-1 leading-relaxed">
              <p>대상: 금융투자·외국인·투신·연기금·보험·은행·기타금융(7주체). 다수 주체가 동일 방향 순매도로 쏠릴수록 호가 흡수 주체가 사라져 급락 전이가 가속됩니다.</p>
              <p className="text-[10px] opacity-85">참고: Lakonishok, Shleifer, &amp; Vishny (1992, JFE); Choe, Kho, &amp; Stulz (1999, JFE · KRX).</p>
            </div>
          </details>
        </article>

        {/* 4. Kyle's Lambda / Asymmetric Price Impact */}
        <article className="rounded-xl border border-[var(--panel-border)] bg-[var(--bg-elev)]/70 p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[var(--danger)] shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-[var(--text)]">4. 카일 λ 가격충격 민감도</h4>
                <p className="text-[10px] text-[var(--text-dim)]">1조원 순매수(도)당 지수 탄력성</p>
              </div>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badgeStyle(
                kyleLambda.isDownsideAmplified ? 'warning' : 'normal'
              )}`}
            >
              {kyleLambda.isDownsideAmplified
                ? '하방 비대칭'
                : (kyleLambda.lambdaPctPerTrillion ?? 0) < 0
                  ? '역행 탄력'
                  : '선형 탄력'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">전체 민감도 (λ)</div>
              <div className="text-lg font-black font-mono text-[var(--text)]">
                {kyleLambda.lambdaPctPerTrillion !== null
                  ? `${kyleLambda.lambdaPctPerTrillion >= 0 ? '+' : ''}${kyleLambda.lambdaPctPerTrillion.toFixed(2)}%`
                  : '-'}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">1조원당 코스피 변동</div>
            </div>
            <div className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-2.5">
              <div className="text-[10px] text-[var(--text-dim)]">순매도일 vs 순매수일</div>
              <div className="text-sm font-bold font-mono text-[var(--text)] mt-0.5">
                <span className="text-[var(--danger)]">{formatSignedPct(kyleLambda.sellDayAvgReturnPct)}</span>
                <span className="text-[var(--text-dim)] mx-1">/</span>
                <span className="text-[var(--success)]">{formatSignedPct(kyleLambda.buyDayAvgReturnPct)}</span>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">일평균 코스피 등락률</div>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">{kyleLambda.interpretation}</p>

          <details className="mt-auto text-[11px] text-[var(--text-dim)] border-t border-[var(--panel-border)]/50 pt-2">
            <summary className="cursor-pointer select-none font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              산식 및 문헌 근거 보기
            </summary>
            <div className="mt-1.5 space-y-1 leading-relaxed">
              <p>산식: rₜ = α + λ·(Fₜ/1조원)의 OLS 기울기 λ 및 매도·매수 구간별 조건부 탄력성. 비유동성이 높아질수록 동일 규모 순매도에 대한 지수 하락폭이 비대칭적으로 커집니다.</p>
              <p className="text-[10px] opacity-85">참고: Kyle (1985, Econometrica); Amihud (2002, JFM); Campbell, Grossman, &amp; Wang (1993, QJE).</p>
            </div>
          </details>
        </article>

        {/* 5. Historical Event-Study Forward Returns */}
        <article className="rounded-xl border border-[var(--panel-border)] bg-[var(--bg-elev)]/70 p-4 flex flex-col gap-3 md:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[var(--success)] shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-[var(--text)]">5. 유사 수급 충격 이후 조건부 선행 수익률 (Event Study)</h4>
                <p className="text-[10px] text-[var(--text-dim)]">
                  기준 조건: {eventStudy.conditionLabel} · 2005년 이후 비중복 {eventStudy.sampleCount}회 실측
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] border-[var(--accent-primary)]/30">
              <Layers className="w-3 h-3 inline mr-1" />
              역사적 사후 추적
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {eventStudy.horizons.map((h) => {
              const isPos = (h.avgReturnPct ?? 0) >= 0;
              return (
                <div
                  key={h.horizonDays}
                  className="rounded-lg bg-[var(--panel)] border border-[var(--panel-border)]/70 p-3 text-center"
                >
                  <div className="text-[10px] text-[var(--text-dim)] font-semibold mb-1">
                    T+{h.horizonDays} 거래일 후
                  </div>
                  <div
                    className={`text-lg sm:text-xl font-black font-mono ${
                      h.avgReturnPct === null
                        ? 'text-[var(--text-dim)]'
                        : isPos
                          ? 'text-[var(--success)]'
                          : 'text-[var(--danger)]'
                    }`}
                  >
                    {formatSignedPct(h.avgReturnPct)}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    상승 확률 {h.positiveRatePct !== null ? `${h.positiveRatePct.toFixed(0)}%` : '-'}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">{eventStudy.interpretation}</p>

          <details className="mt-auto text-[11px] text-[var(--text-dim)] border-t border-[var(--panel-border)]/50 pt-2">
            <summary className="cursor-pointer select-none font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              산식 및 문헌 근거 보기
            </summary>
            <div className="mt-1.5 space-y-1 leading-relaxed">
              <p>방법론: 종료일 시그널(연속 순매도 또는 |Z|≥1.5 충격)과 동일한 과거 이벤트를 5거래일 이상 간격으로 비중복 추출한 뒤, T+1·T+5·T+20 코스피 누적수익률과 반등 승률을 집계합니다(일시적 유동성 압력 후 반전 vs 정보성 추세 지속 판별).</p>
              <p className="text-[10px] opacity-85">참고: Coval &amp; Stafford (2007, JFE); Hendershott &amp; Seasholes (2007, JFM); Jin &amp; Myers (2006, JFE).</p>
            </div>
          </details>
        </article>
      </div>
    </section>
  );
}
