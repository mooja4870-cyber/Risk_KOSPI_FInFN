import type { DailyTradeData } from '../data/mockData';
export type CandleResolution = 'day' | 'week' | 'month';

// Extended entity key that supports composite 'combined' option
export type EntityKey = 'financialInvestment' | 'foreign' | 'combined' | 'individual';

/** Returns the net-buy value for a row based on the selected entity key */
function getEntityValue(d: DailyTradeData, entityKey: EntityKey): number {
  if (entityKey === 'combined') return d.financialInvestment + d.foreign;
  return d[entityKey] as number;
}

export interface StatsSummary {
  totalNetBuy: number;
  averageDailyNetBuy: number;
  financialBuySharePct: number;
  totalBuyAmount: number;
  individualBuyAmount: number;
  foreignBuyAmount: number;
  institutionBuyAmount: number;
  financialInvestmentBuyAmount: number;
  insuranceBuyAmount: number;
  investmentTrustBuyAmount: number;
  pensionBuyAmount: number;
  otherCorporationBuyAmount: number;
  netBuyDays: number;
  netSellDays: number;
  maxNetBuy: number;
  maxNetSell: number;
  standardDeviation: number;
  tradingDays: number;
}

export interface ConsecutiveSellInfo {
  maxStreak: number;
  streaks: { startDate: string; endDate: string; days: number; totalAmount: number }[];
  currentStreak: number;
  structuralStreakCount: number;
  highRiskStreakCount: number;
  repeatStrength: number;
  structuralCoveragePct: number;
  currentStreakAmount: number;
}

export interface RiskAssessment {
  score: number;
  level: 'normal' | 'caution' | 'warning' | 'danger';
  label: string;
  factors: string[];
}

export interface MovingAveragePoint {
  date: string;
  value: number;
  ma5: number | null;
  ma20: number | null;
  cumulative: number;
  foreign: number;
  financialInvestment: number;
  isSell: boolean;
  kospiClose: number | null;
}

function getWeekStart(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = (d.getDay() + 6) % 7; // Monday=0
  d.setDate(d.getDate() - day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dayStr = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dayStr}`;
}

function getPeriodKey(dateStr: string, resolution: CandleResolution): string {
  if (resolution === 'month') return dateStr.slice(0, 7);
  if (resolution === 'week') return getWeekStart(dateStr);
  return dateStr;
}

// Filter data by date range
export function filterByDateRange(
  data: DailyTradeData[],
  startDate: string,
  endDate: string
): DailyTradeData[] {
  return data.filter((d) => d.date >= startDate && d.date <= endDate);
}

// Calculate statistics
export function calculateStats(data: DailyTradeData[], entityKey: EntityKey = 'financialInvestment'): StatsSummary {
  if (data.length === 0) {
    return {
      totalNetBuy: 0,
      averageDailyNetBuy: 0,
      financialBuySharePct: 0,
      totalBuyAmount: 0,
      individualBuyAmount: 0,
      foreignBuyAmount: 0,
      institutionBuyAmount: 0,
      financialInvestmentBuyAmount: 0,
      insuranceBuyAmount: 0,
      investmentTrustBuyAmount: 0,
      pensionBuyAmount: 0,
      otherCorporationBuyAmount: 0,
      netBuyDays: 0,
      netSellDays: 0,
      maxNetBuy: 0,
      maxNetSell: 0,
      standardDeviation: 0,
      tradingDays: 0,
    };
  }

  const values = data.map((d) => getEntityValue(d, entityKey));
  const total = values.reduce((a, b) => a + b, 0);
  const mean = total / values.length;
  const individualBuyAmount = data.reduce((sum, d) => sum + Math.max(0, d.individual), 0);
  const foreignBuyAmount = data.reduce((sum, d) => sum + Math.max(0, d.foreign), 0);
  const institutionBuyAmount = data.reduce((sum, d) => sum + Math.max(0, d.institution), 0);
  const financialInvestmentBuyAmount = data.reduce(
    (sum, d) => sum + Math.max(0, d.financialInvestment),
    0
  );
  const insuranceBuyAmount = data.reduce((sum, d) => sum + Math.max(0, d.insurance), 0);
  const investmentTrustBuyAmount = data.reduce(
    (sum, d) => sum + Math.max(0, d.investmentTrust),
    0
  );
  const pensionBuyAmount = data.reduce((sum, d) => sum + Math.max(0, d.pension), 0);
  const otherCorporationBuyAmount = data.reduce(
    (sum, d) => sum + Math.max(0, d.otherCorporation),
    0
  );

  const totalBuyAmount = data.reduce(
    (sum, d) =>
      sum +
      Math.max(0, d.individual) +
      Math.max(0, d.foreign) +
      Math.max(0, d.institution) +
      Math.max(0, d.otherCorporation),
    0
  );
  const currentEntityBuyAmount = data.reduce((sum, d) => sum + Math.max(0, getEntityValue(d, entityKey)), 0);
  const financialBuySharePct =
    totalBuyAmount > 0 ? (currentEntityBuyAmount / totalBuyAmount) * 100 : 0;

  const netBuyDays = values.filter((v) => v > 0).length;
  const netSellDays = values.filter((v) => v < 0).length;

  const maxNetBuy = Math.max(...values);
  const maxNetSell = Math.min(...values);

  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const standardDeviation = Math.sqrt(variance);

  return {
    totalNetBuy: total,
    averageDailyNetBuy: mean,
    financialBuySharePct,
    totalBuyAmount,
    individualBuyAmount,
    foreignBuyAmount,
    institutionBuyAmount,
    financialInvestmentBuyAmount,
    insuranceBuyAmount,
    investmentTrustBuyAmount,
    pensionBuyAmount,
    otherCorporationBuyAmount,
    netBuyDays,
    netSellDays,
    maxNetBuy,
    maxNetSell,
    standardDeviation,
    tradingDays: data.length,
  };
}

// Detect consecutive sell streaks
export function detectConsecutiveSells(
  data: DailyTradeData[],
  entityKey: EntityKey = 'financialInvestment'
): ConsecutiveSellInfo {
  const allStreaks: ConsecutiveSellInfo['streaks'] = [];
  let maxStreak = 0;
  let currentStreak = 0;
  let streakStart = '';
  let streakAmount = 0;

  const sorted = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (let i = 0; i < sorted.length; i++) {
    const val = getEntityValue(sorted[i], entityKey);
    if (val < 0) {
      if (currentStreak === 0) {
        streakStart = sorted[i].date;
        streakAmount = 0;
      }
      currentStreak++;
      streakAmount += val;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      if (currentStreak > 0) {
        allStreaks.push({
          startDate: streakStart,
          endDate: sorted[i - 1].date,
          days: currentStreak,
          totalAmount: streakAmount,
        });
      }
      currentStreak = 0;
      streakAmount = 0;
    }
  }

  // Handle streak at end of data
  if (currentStreak > 0) {
    allStreaks.push({
      startDate: streakStart,
      endDate: sorted[sorted.length - 1].date,
      days: currentStreak,
      totalAmount: streakAmount,
    });
  }

  const structuralStreaks = allStreaks.filter((streak) => streak.days >= 3);
  const highRiskStreakCount = structuralStreaks.filter((streak) => streak.days >= 5).length;
  const repeatStrength = structuralStreaks.reduce((sum, streak) => sum + (streak.days - 2), 0);
  const structuralDays = structuralStreaks.reduce((sum, streak) => sum + streak.days, 0);
  const structuralCoveragePct = sorted.length > 0 ? (structuralDays / sorted.length) * 100 : 0;

  return {
    maxStreak,
    streaks: structuralStreaks.sort((a, b) => b.days - a.days),
    currentStreak:
      sorted.length > 0 &&
        getEntityValue(sorted[sorted.length - 1], entityKey) < 0
        ? currentStreak
        : 0,
    structuralStreakCount: structuralStreaks.length,
    highRiskStreakCount,
    repeatStrength,
    structuralCoveragePct,
    currentStreakAmount:
      sorted.length > 0 &&
        getEntityValue(sorted[sorted.length - 1], entityKey) < 0
        ? streakAmount
        : 0,
  };
}

// Calculate risk score
export function calculateRiskScore(
  consecutiveInfo: ConsecutiveSellInfo
): RiskAssessment {
  const streak = consecutiveInfo.currentStreak;
  const streakAmount = consecutiveInfo.currentStreakAmount;
  let score = 0;
  const factors: string[] = [];

  // Risk score is linked only to end-date consecutive sell detection.
  if (streak <= 0) {
    score = 0;
    factors.push('종료일 기준 연속 순매도 없음');
  } else if (streak === 1) {
    score = 1;
    factors.push('종료일 기준 1일 연속 순매도');
  } else if (streak === 2) {
    score = 2;
    factors.push('종료일 기준 2일 연속 순매도 (경계)');
  } else if (streak <= 4) {
    score = 4;
    factors.push(`종료일 기준 ${streak}일 연속 순매도 (구조적 약세 시작)`);
  } else if (streak <= 6) {
    score = 7;
    factors.push(`종료일 기준 ${streak}일 연속 순매도 (위험)`);
  } else {
    score = 10;
    factors.push(`종료일 기준 ${streak}일 연속 순매도 (고위험)`);
  }

  if (streak >= 2) {
    factors.push(`종료일 기준 연속 구간 누적 ${formatNumber(Math.round(streakAmount))}억`);
  }

  let level: RiskAssessment['level'];
  let label: string;

  if (score <= 1) {
    level = 'normal';
    label = '정상';
  } else if (score <= 3) {
    level = 'caution';
    label = '경계';
  } else if (score <= 5) {
    level = 'warning';
    label = '위험';
  } else {
    level = 'danger';
    label = '고위험';
  }

  if (factors.length === 0) {
    factors.push('종료일 기준 연속 하락/순매도 구조 신호 없음');
  }

  return { score, level, label, factors };
}

// Calculate moving averages
export function calculateMovingAverages(
  data: DailyTradeData[],
  entityKey: EntityKey = 'financialInvestment'
): MovingAveragePoint[] {
  const sorted = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  let cumSum = 0;

  return sorted.map((d, i) => {
    const val = getEntityValue(d, entityKey);
    cumSum += val;

    let ma5: number | null = null;
    let ma20: number | null = null;

    if (i >= 4) {
      const slice5 = sorted.slice(i - 4, i + 1);
      ma5 = slice5.reduce((s, x) => s + getEntityValue(x, entityKey), 0) / 5;
    }

    if (i >= 19) {
      const slice20 = sorted.slice(i - 19, i + 1);
      ma20 = slice20.reduce((s, x) => s + getEntityValue(x, entityKey), 0) / 20;
    }

    return {
      date: d.date,
      value: val,
      ma5,
      ma20,
      cumulative: cumSum,
      foreign: d.foreign,
      financialInvestment: d.financialInvestment,
      isSell: val < 0,
      kospiClose: typeof d.kospiClose === 'number' ? d.kospiClose : null,
    };
  });
}

export function aggregateMovingAverageSeries(
  data: MovingAveragePoint[],
  resolution: CandleResolution
): MovingAveragePoint[] {
  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
  if (resolution === 'day') return sorted;

  const grouped = new Map<string, MovingAveragePoint>();
  for (const row of sorted) {
    const key = getPeriodKey(row.date, resolution);
    const prev = grouped.get(key);
    if (!prev) {
      grouped.set(key, {
        ...row,
        ma5: null,
        ma20: null,
      });
      continue;
    }

    prev.date = row.date; // use last trading day in period
    prev.value += row.value;
    prev.foreign += row.foreign;
    prev.financialInvestment += row.financialInvestment;
    prev.kospiClose = row.kospiClose ?? prev.kospiClose;
  }

  const rows = [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
  let cumulative = 0;
  for (let i = 0; i < rows.length; i++) {
    cumulative += rows[i].value;
    rows[i].cumulative = cumulative;
    rows[i].isSell = rows[i].value < 0;

    if (i >= 4) {
      const slice5 = rows.slice(i - 4, i + 1);
      rows[i].ma5 = slice5.reduce((sum, x) => sum + x.value, 0) / 5;
    } else {
      rows[i].ma5 = null;
    }

    if (i >= 19) {
      const slice20 = rows.slice(i - 19, i + 1);
      rows[i].ma20 = slice20.reduce((sum, x) => sum + x.value, 0) / 20;
    } else {
      rows[i].ma20 = null;
    }
  }

  return rows;
}

export function aggregateTradeData(
  data: DailyTradeData[],
  resolution: CandleResolution
): DailyTradeData[] {
  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
  if (resolution === 'day') return sorted;

  const grouped = new Map<string, DailyTradeData>();
  for (const row of sorted) {
    const key = getPeriodKey(row.date, resolution);
    const prev = grouped.get(key);
    if (!prev) {
      grouped.set(key, { ...row, kospiClose: row.kospiClose ?? null });
      continue;
    }

    prev.date = row.date;
    prev.individual += row.individual;
    prev.foreign += row.foreign;
    prev.institution += row.institution;
    prev.financialInvestment += row.financialInvestment;
    prev.insurance += row.insurance;
    prev.investmentTrust += row.investmentTrust;
    prev.bank += row.bank;
    prev.otherFinancial += row.otherFinancial;
    prev.pension += row.pension;
    prev.otherCorporation += row.otherCorporation;
    prev.kospiClose = row.kospiClose ?? prev.kospiClose;
  }

  return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
}


// Format number with commas and sign
export function formatNumber(num: number): string {
  const sign = num > 0 ? '+' : '';
  return sign + num.toLocaleString('ko-KR');
}

// Format date to Korean style
export function formatDateKR(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export interface CorrelationPoint {
  date: string;
  directionalAgreement: number | null; // 방향 일치율 0~100 (%)
  rollingCorrelation: number | null;   // 피어슨 상관계수 -1 ~ +1
}

/**
 * 거래주체 순매수 방향과 코스피 방향 간의 "방향 일치율"과 "롤링 피어슨 상관계수"를 계산.
 * @param data 날짜별 거래 데이터
 * @param entityKey 분석 대상 주체 키
 * @param window 이동 창 크기 (3, 5, 10, 20, 60, 200일)
 */
export function calculateCorrelationSeries(
  data: DailyTradeData[],
  entityKey: EntityKey,
  window: number
): CorrelationPoint[] {
  if (data.length < 2) return [];

  const sorted = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // 피어슨 상관계수 헬퍼
  function pearsonR(xs: number[], ys: number[]): number {
    const n = xs.length;
    if (n < 2) return 0;
    const meanX = xs.reduce((a, b) => a + b, 0) / n;
    const meanY = ys.reduce((a, b) => a + b, 0) / n;
    const num = xs.reduce((sum, x, i) => sum + (x - meanX) * (ys[i] - meanY), 0);
    const denX = Math.sqrt(xs.reduce((sum, x) => sum + Math.pow(x - meanX, 2), 0));
    const denY = Math.sqrt(ys.reduce((sum, y) => sum + Math.pow(y - meanY, 2), 0));
    if (denX === 0 || denY === 0) return 0;
    return num / (denX * denY);
  }

  return sorted.map((_, i) => {
    if (i < window) {
      return { date: sorted[i].date, directionalAgreement: null, rollingCorrelation: null };
    }

    const slice = sorted.slice(i - window, i);
    const entityVals = slice.map(d => getEntityValue(d, entityKey));
    const kospiVals = slice.map(d => d.kospiClose ?? 0);

    // 방향 일치율: 전일 대비 방향이 같으면 1, 다르면 0
    let matchCount = 0;
    let validDays = 0;
    for (let j = 1; j < slice.length; j++) {
      const entityDir = entityVals[j] - entityVals[j - 1];
      const kospiDir = kospiVals[j] - kospiVals[j - 1];
      if (entityDir !== 0 && kospiDir !== 0) {
        validDays++;
        if ((entityDir > 0) === (kospiDir > 0)) matchCount++;
      }
    }
    const directionalAgreement = validDays > 0
      ? Math.round((matchCount / validDays) * 100)
      : null;

    // 롤링 피어슨 상관계수: 순매수 값과 코스피 종가 간의 상관
    const rollingCorrelation = kospiVals.some(v => v !== 0)
      ? Math.round(pearsonR(entityVals, kospiVals) * 100) / 100
      : null;

    return {
      date: sorted[i].date,
      directionalAgreement,
      rollingCorrelation,
    };
  });
}

export interface EventHorizonStat {
  horizonDays: 1 | 5 | 20;
  avgReturnPct: number | null;
  positiveRatePct: number | null;
}

export interface LiteratureMetricsSummary {
  /** 1. Order Flow Z-Score (Chordia, Roll, & Subrahmanyam, 2002; 2004) */
  flowZScore: {
    latestZ: number;
    fiveDayZ: number;
    latestFlow: number;
    mean20: number;
    std20: number;
    windowCount: number;
    status: 'danger' | 'warning' | 'positive' | 'normal';
    interpretation: string;
  };
  /** 2. Order Flow Autocorrelation & Persistence (Hasbrouck, 1991; Sias, 2004) */
  autocorrelation: {
    lag1Rho: number | null;
    sellContinuationPct: number | null;
    baseSellPct: number;
    samplePairs: number;
    status: 'warning' | 'caution' | 'positive' | 'normal';
    interpretation: string;
  };
  /** 3. Cross-Investor Herding / Synchronization (Lakonishok et al., 1992; Choe et al., 1999) */
  herding: {
    sellGroupCount: number;
    totalGroups: number;
    sellHerdingPct: number;
    avg5dSellHerdingPct: number;
    sellingGroups: string[];
    coSellWithForeign: boolean;
    status: 'danger' | 'warning' | 'positive' | 'normal';
    interpretation: string;
  };
  /** 4. Kyle's Lambda / Asymmetric Price Impact (Kyle, 1985; Amihud, 2002) */
  kyleLambda: {
    lambdaPctPerTrillion: number | null;
    sellLambdaPctPerTrillion: number | null;
    buyLambdaPctPerTrillion: number | null;
    sellDayAvgReturnPct: number | null;
    buyDayAvgReturnPct: number | null;
    validPairs: number;
    isDownsideAmplified: boolean;
    interpretation: string;
  };
  /** 5. Event-Study Conditional Forward Returns (Coval & Stafford, 2007; Hendershott & Seasholes, 2007) */
  eventStudy: {
    conditionLabel: string;
    sampleCount: number;
    horizons: EventHorizonStat[];
    interpretation: string;
  };
}

const MAJOR_FLOW_GROUPS: { key: keyof DailyTradeData; label: string }[] = [
  { key: 'financialInvestment', label: '금융투자' },
  { key: 'foreign', label: '외국인' },
  { key: 'investmentTrust', label: '투신' },
  { key: 'pension', label: '연기금' },
  { key: 'insurance', label: '보험' },
  { key: 'bank', label: '은행' },
  { key: 'otherFinancial', label: '기타금융' },
];

function computeMeanAndStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

function computePearson(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  const { mean: mx } = computeMeanAndStd(xs.slice(0, n));
  const { mean: my } = computeMeanAndStd(ys.slice(0, n));
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const ax = xs[i] - mx;
    const ay = ys[i] - my;
    num += ax * ay;
    dx += ax * ax;
    dy += ay * ay;
  }
  const denom = Math.sqrt(dx * dy);
  if (denom === 0) return null;
  return num / denom;
}

function computeOlsSlope(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  const { mean: mx } = computeMeanAndStd(xs.slice(0, n));
  const { mean: my } = computeMeanAndStd(ys.slice(0, n));
  let cov = 0;
  let varX = 0;
  for (let i = 0; i < n; i++) {
    const ax = xs[i] - mx;
    cov += ax * (ys[i] - my);
    varX += ax * ax;
  }
  if (varX === 0) return null;
  return cov / varX;
}

/**
 * Computes 5 market-microstructure & behavioral-finance indicators grounded in academic literature:
 * 1. Order Flow Z-Score (Chordia, Roll, & Subrahmanyam, 2002, 2004)
 * 2. Lag-1 Autocorrelation & Sell Persistence (Hasbrouck, 1991; Sias, 2004)
 * 3. Cross-Investor Herding Ratio (Lakonishok, Shleifer, & Vishny, 1992; Choe, Kho, & Stulz, 1999)
 * 4. Kyle's Lambda & Asymmetric Price Impact (Kyle, 1985; Amihud, 2002)
 * 5. Historical Event-Study Conditional Forward Returns (Coval & Stafford, 2007; Hendershott & Seasholes, 2007)
 */
export function calculateLiteratureMetrics(
  filteredData: DailyTradeData[],
  allData: DailyTradeData[],
  entityKey: EntityKey,
  endDate: string
): LiteratureMetricsSummary {
  const sortedFiltered = [...filteredData].sort((a, b) => a.date.localeCompare(b.date));
  const historyUpToEnd = [...allData]
    .filter((d) => d.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Trim pre-2005 zero rows so historical baselines reflect active investor flow records
  const firstActiveIdx = historyUpToEnd.findIndex(
    (d) =>
      d.financialInvestment !== 0 ||
      d.foreign !== 0 ||
      d.individual !== 0 ||
      d.institution !== 0
  );
  const activeHistory = firstActiveIdx > 0 ? historyUpToEnd.slice(firstActiveIdx) : historyUpToEnd;

  // 1. Order Flow Z-Score (20-day rolling baseline up to endDate)
  const baselineSlice = activeHistory.slice(-20);
  const baselineVals = baselineSlice.map((d) => getEntityValue(d, entityKey));
  const { mean: mean20, std: std20 } = computeMeanAndStd(baselineVals);
  const latestFlow = baselineVals.length > 0 ? baselineVals[baselineVals.length - 1] : 0;
  const recent5Vals = baselineVals.slice(-5);
  const latestZ = std20 > 0 ? (latestFlow - mean20) / std20 : 0;
  const fiveDaySumDelta = recent5Vals.reduce((s, v) => s + (v - mean20), 0);
  const fiveDayZ =
    std20 > 0 && recent5Vals.length > 0
      ? fiveDaySumDelta / (std20 * Math.sqrt(recent5Vals.length))
      : 0;

  let zStatus: LiteratureMetricsSummary['flowZScore']['status'] = 'normal';
  let zInterp = '최근 20일 수급 분포의 정상 범위(±1σ~2σ 이내)입니다.';
  if (latestZ <= -2.0 || fiveDayZ <= -2.0) {
    zStatus = 'danger';
    zInterp = '통계적 투매 이상치(-2σ 이하)로 급격한 매도 충격 구간입니다.';
  } else if (latestZ <= -1.0 || fiveDayZ <= -1.2) {
    zStatus = 'warning';
    zInterp = '최근 20일 평균 대비 매도 압력이 유의미하게 확대되었습니다.';
  } else if (latestZ >= 2.0) {
    zStatus = 'positive';
    zInterp = '20일 분포 상위 +2σ 이상의 이례적 순매수 유입이 포착되었습니다.';
  }

  // 2. Lag-1 Autocorrelation & Conditional Sell Persistence (within filtered period)
  const filteredVals = sortedFiltered.map((d) => getEntityValue(d, entityKey));
  const prevSeries = filteredVals.slice(0, -1);
  const currSeries = filteredVals.slice(1);
  const lag1Rho = computePearson(prevSeries, currSeries);

  let sellAfterSell = 0;
  let prevSellCount = 0;
  for (let i = 1; i < filteredVals.length; i++) {
    if (filteredVals[i - 1] < 0) {
      prevSellCount++;
      if (filteredVals[i] < 0) sellAfterSell++;
    }
  }
  const sellContinuationPct = prevSellCount > 0 ? (sellAfterSell / prevSellCount) * 100 : null;
  const totalSellDays = filteredVals.filter((v) => v < 0).length;
  const baseSellPct = filteredVals.length > 0 ? (totalSellDays / filteredVals.length) * 100 : 0;

  let autoStatus: LiteratureMetricsSummary['autocorrelation']['status'] = 'normal';
  let autoInterp = '일간 수급이 독립적·비지속적으로 교차하고 있습니다.';
  if (lag1Rho !== null) {
    if (lag1Rho >= 0.3) {
      autoStatus = 'warning';
      autoInterp = '강한 분할매매 지속성(ρ₁≥0.3): 당일 수급 방향이 익일로 이어질 확률이 높습니다.';
    } else if (lag1Rho >= 0.1) {
      autoStatus = 'caution';
      autoInterp = '완만한 양(+)의 자기상관으로 단기 주문 분할 추세가 관찰됩니다.';
    } else if (lag1Rho <= -0.15) {
      autoStatus = 'positive';
      autoInterp = '음(-)의 자기상관으로 전일 순매도 후 단기 반전·되돌림 경향이 나타납니다.';
    }
  }

  // 3. Cross-Investor Herding / Synchronization
  const latestRow = sortedFiltered[sortedFiltered.length - 1];
  const recent5Rows = sortedFiltered.slice(-5);
  const sellingGroups = latestRow
    ? MAJOR_FLOW_GROUPS.filter((g) => Number(latestRow[g.key] ?? 0) < 0).map((g) => g.label)
    : [];
  const sellGroupCount = sellingGroups.length;
  const totalGroups = MAJOR_FLOW_GROUPS.length;
  const sellHerdingPct = (sellGroupCount / totalGroups) * 100;
  const avg5dSellHerdingPct =
    recent5Rows.length > 0
      ? (recent5Rows.reduce(
          (sum, row) =>
            sum +
            MAJOR_FLOW_GROUPS.filter((g) => Number(row[g.key] ?? 0) < 0).length / totalGroups,
          0
        ) /
          recent5Rows.length) *
        100
      : 0;
  const coSellWithForeign = Boolean(
    latestRow && latestRow.financialInvestment < 0 && latestRow.foreign < 0
  );

  let herdStatus: LiteratureMetricsSummary['herding']['status'] = 'normal';
  let herdInterp = '기관 세부 주체 및 외국인 간 수급 방향이 분산된 혼조 국면입니다.';
  if (sellGroupCount >= 5) {
    herdStatus = 'danger';
    herdInterp = `7대 주요 주체 중 ${sellGroupCount}곳이 동반 순매도하는 매도 군집화(Herding) 경보 상태입니다.`;
  } else if (sellGroupCount >= 4) {
    herdStatus = 'warning';
    herdInterp = `과반 주체(${sellGroupCount}/7)가 동반 순매도 중이며 매도 압력이 확산되고 있습니다.`;
  } else if (sellGroupCount <= 2) {
    herdStatus = 'positive';
    herdInterp = '매도 주체가 소수에 그쳐 다수 주체의 수급 지지 또는 순매수 우위 상태입니다.';
  }

  // 4. Kyle's Lambda (Price Impact per 1조 원) & Asymmetric Sensitivity
  const flowTrillion: number[] = [];
  const kospiReturnsPct: number[] = [];
  const sellReturns: number[] = [];
  const buyReturns: number[] = [];
  const sellFlows: number[] = [];
  const buyFlows: number[] = [];

  for (let i = 1; i < sortedFiltered.length; i++) {
    const prevClose = sortedFiltered[i - 1].kospiClose;
    const currClose = sortedFiltered[i].kospiClose;
    if (
      typeof prevClose !== 'number' ||
      typeof currClose !== 'number' ||
      prevClose <= 0 ||
      currClose <= 0
    ) {
      continue;
    }
    const retPct = ((currClose - prevClose) / prevClose) * 100;
    const flowTril = getEntityValue(sortedFiltered[i], entityKey) / 10_000;
    flowTrillion.push(flowTril);
    kospiReturnsPct.push(retPct);
    if (flowTril < 0) {
      sellFlows.push(flowTril);
      sellReturns.push(retPct);
    } else if (flowTril > 0) {
      buyFlows.push(flowTril);
      buyReturns.push(retPct);
    }
  }

  const lambdaPctPerTrillion = computeOlsSlope(flowTrillion, kospiReturnsPct);
  const sellLambdaPctPerTrillion =
    sellFlows.length >= 3 ? computeOlsSlope(sellFlows, sellReturns) : null;
  const buyLambdaPctPerTrillion =
    buyFlows.length >= 3 ? computeOlsSlope(buyFlows, buyReturns) : null;
  const sellDayAvgReturnPct =
    sellReturns.length > 0 ? computeMeanAndStd(sellReturns).mean : null;
  const buyDayAvgReturnPct =
    buyReturns.length > 0 ? computeMeanAndStd(buyReturns).mean : null;
  const isDownsideAmplified =
    lambdaPctPerTrillion !== null &&
    lambdaPctPerTrillion > 0 &&
    sellLambdaPctPerTrillion !== null &&
    buyLambdaPctPerTrillion !== null &&
    sellLambdaPctPerTrillion > buyLambdaPctPerTrillion &&
    (sellDayAvgReturnPct ?? 0) < 0;

  let kyleInterp = '유효 코스피 종가 표본이 부족하여 가격충격 민감도를 계산할 수 없습니다.';
  if (lambdaPctPerTrillion !== null) {
    const signedLambda = `${lambdaPctPerTrillion >= 0 ? '+' : ''}${lambdaPctPerTrillion.toFixed(2)}%`;
    if (isDownsideAmplified) {
      kyleInterp = `1조원 순유입당 코스피 평균 ${signedLambda} 반응하며, 순매도 시 하락 충격이 매수 상승폭보다 비대칭적으로 큽니다.`;
    } else if (lambdaPctPerTrillion < 0) {
      kyleInterp = `1조원 순매수당 코스피 ${signedLambda}로 역행 탄력성(하락장 저가매수·차익거래 비중 우위)을 보입니다.`;
    } else {
      kyleInterp = `1조원 순매수(도)당 코스피 지수가 평균 ${signedLambda} 반응하는 선형 가격충격 탄력성을 보입니다.`;
    }
  }

  // 5. Historical Event-Study Conditional Forward Returns (non-overlapping >=5 trading days apart)
  const historyFlows = activeHistory.map((d) => getEntityValue(d, entityKey));
  let trailingSellStreak = 0;
  for (let i = historyFlows.length - 1; i >= 0; i--) {
    if (historyFlows[i] < 0) trailingSellStreak++;
    else break;
  }

  type EventMode = 'streak' | 'z_sell' | 'z_buy' | 'baseline_streak';
  let eventMode: EventMode = 'baseline_streak';
  let conditionLabel = '3일 이상 연속 순매도 발생일 (역사적 베이스라인)';
  const targetStreak = Math.max(3, trailingSellStreak);

  if (trailingSellStreak >= 3) {
    eventMode = 'streak';
    conditionLabel = `${targetStreak}일 연속 순매도 도달일 (현재 상태 동일)`;
  } else if (latestZ <= -1.5) {
    eventMode = 'z_sell';
    conditionLabel = '20일 Z-Score ≤ -1.5 급격 순매도일';
  } else if (latestZ >= 1.5) {
    eventMode = 'z_buy';
    conditionLabel = '20일 Z-Score ≥ +1.5 대규모 순매수일';
  }

  const triggerIndices: number[] = [];
  let runningSellStreak = 0;
  let lastTriggerIdx = -99;

  for (let i = 0; i < activeHistory.length - 20; i++) {
    const val = historyFlows[i];
    if (val < 0) runningSellStreak++;
    else runningSellStreak = 0;

    let matched = false;
    if (eventMode === 'streak') {
      matched = runningSellStreak === targetStreak;
    } else if (eventMode === 'baseline_streak') {
      matched = runningSellStreak === 3;
    } else if (i >= 20) {
      const win = historyFlows.slice(i - 19, i + 1);
      const { mean, std } = computeMeanAndStd(win);
      const z = std > 0 ? (val - mean) / std : 0;
      matched = eventMode === 'z_sell' ? z <= -1.5 : z >= 1.5;
    }

    if (matched && i - lastTriggerIdx >= 5) {
      triggerIndices.push(i);
      lastTriggerIdx = i;
    }
  }

  const horizons: EventHorizonStat[] = ([1, 5, 20] as const).map((h) => {
    const rets: number[] = [];
    for (const idx of triggerIndices) {
      const baseClose = activeHistory[idx].kospiClose;
      const fwdClose = activeHistory[idx + h]?.kospiClose;
      if (
        typeof baseClose === 'number' &&
        typeof fwdClose === 'number' &&
        baseClose > 0 &&
        fwdClose > 0
      ) {
        rets.push(((fwdClose - baseClose) / baseClose) * 100);
      }
    }
    if (rets.length === 0) {
      return { horizonDays: h, avgReturnPct: null, positiveRatePct: null };
    }
    const avg = rets.reduce((a, b) => a + b, 0) / rets.length;
    const posRate = (rets.filter((r) => r > 0).length / rets.length) * 100;
    return { horizonDays: h, avgReturnPct: avg, positiveRatePct: posRate };
  });

  const t5 = horizons.find((h) => h.horizonDays === 5)?.avgReturnPct ?? null;
  const t20 = horizons.find((h) => h.horizonDays === 20)?.avgReturnPct ?? null;
  let eventInterp = '역사적 유사 수급 이벤트 표본이 충분하지 않습니다.';
  if (triggerIndices.length > 0 && t5 !== null && t20 !== null) {
    if (t5 > 0 && t20 > 0) {
      eventInterp = `과거 ${triggerIndices.length}회 유사 구간 이후 T+5(${t5 >= 0 ? '+' : ''}${t5.toFixed(2)}%)·T+20(${t20 >= 0 ? '+' : ''}${t20.toFixed(2)}%) 모두 반등(단기 유동성 충격 후 평균회귀) 우위였습니다.`;
    } else if (t5 < 0 && t20 < 0) {
      eventInterp = `과거 ${triggerIndices.length}회 유사 구간 이후 T+5(${t5.toFixed(2)}%)·T+20(${t20.toFixed(2)}%) 모두 추가 약세가 이어져 추세적 하방 압력 경계가 필요합니다.`;
    } else {
      eventInterp = `과거 ${triggerIndices.length}회 기준 단기(T+5 ${t5 >= 0 ? '+' : ''}${t5.toFixed(2)}%)와 중기(T+20 ${t20 >= 0 ? '+' : ''}${t20.toFixed(2)}%) 흐름이 엇갈려 분할 대응이 유리합니다.`;
    }
  }

  return {
    flowZScore: {
      latestZ,
      fiveDayZ,
      latestFlow,
      mean20,
      std20,
      windowCount: baselineVals.length,
      status: zStatus,
      interpretation: zInterp,
    },
    autocorrelation: {
      lag1Rho,
      sellContinuationPct,
      baseSellPct,
      samplePairs: currSeries.length,
      status: autoStatus,
      interpretation: autoInterp,
    },
    herding: {
      sellGroupCount,
      totalGroups,
      sellHerdingPct,
      avg5dSellHerdingPct,
      sellingGroups,
      coSellWithForeign,
      status: herdStatus,
      interpretation: herdInterp,
    },
    kyleLambda: {
      lambdaPctPerTrillion,
      sellLambdaPctPerTrillion,
      buyLambdaPctPerTrillion,
      sellDayAvgReturnPct,
      buyDayAvgReturnPct,
      validPairs: flowTrillion.length,
      isDownsideAmplified,
      interpretation: kyleInterp,
    },
    eventStudy: {
      conditionLabel,
      sampleCount: triggerIndices.length,
      horizons,
      interpretation: eventInterp,
    },
  };
}
