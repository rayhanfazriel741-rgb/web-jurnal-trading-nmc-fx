import * as XLSX from 'xlsx';
import type {
  CategorySummary,
  CurrencyCode,
  EquityPoint,
  MonthlyCalendarDay,
  PairSummary,
  PortfolioStats,
  TradeRecord,
} from '../types/trading';

export const CURRENCY_META: Record<
  CurrencyCode,
  { label: string; symbol: string; decimals: number; hint: string }
> = {
  USD: { label: 'USD', symbol: '$', decimals: 2, hint: 'Dolar AS' },
  IDR: { label: 'IDR', symbol: 'Rp ', decimals: 0, hint: 'Rupiah Indonesia' },
  IDC: { label: 'IDC', symbol: 'Rp ', decimals: 0, hint: 'IDR Cent' },
  CENT: { label: 'CENT', symbol: '¢', decimals: 2, hint: 'US Cent' },
};

/**
 * Formats an account-native monetary amount according to CurrencyCode.
 * For landing/legacy callers that hold USD values and pass usdToIdrRate != 1,
 * pass `convertFromUsd = true` only when converting USD -> IDR.
 */
export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  usdToIdrRate = 16200,
  signed = false,
  convertFromUsd = false
): string {
  const isIdr = currency === 'IDR' || currency === 'IDC';
  const value = convertFromUsd && isIdr ? amount * usdToIdrRate : amount;
  const abs = Math.abs(value);
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.USD;

  const formatted = isIdr
    ? new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 0,
      }).format(Math.round(abs))
    : new Intl.NumberFormat('en-US', {
        minimumFractionDigits: meta.decimals,
        maximumFractionDigits: meta.decimals,
      }).format(abs);

  const prefix = currency === 'CENT' ? '' : meta.symbol;
  const suffix = currency === 'CENT' ? ' ¢' : '';
  if (value < 0) return `-${prefix}${formatted}${suffix}`;
  if (signed && value > 0) return `+${prefix}${formatted}${suffix}`;
  return `${prefix}${formatted}${suffix}`;
}

export function formatAccountMoney(
  amount: number,
  currency: CurrencyCode,
  signed = false
): string {
  return formatMoney(amount, currency, 16200, signed, false);
}

export function formatPips(pips: number, signed = true): string {
  const rounded = Math.round(pips * 10) / 10;
  if (signed && rounded > 0) return `+${rounded.toFixed(1)}`;
  return rounded.toFixed(1);
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function computePortfolioStats(
  trades: TradeRecord[],
  startingBalance: number
): {
  stats: PortfolioStats;
  equityCurve: EquityPoint[];
  pairBreakdown: PairSummary[];
  strategyBreakdown: CategorySummary[];
  emotionBreakdown: CategorySummary[];
  sessionBreakdown: CategorySummary[];
} {
  const sorted = [...trades].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
  );

  let runningBalance = startingBalance;
  let peak = startingBalance;
  let maxDrawdownPct = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let openTrades = 0;
  let totalPips = 0;
  let totalRr = 0;
  let rrCount = 0;
  let curWinStreak = 0;
  let maxWinStreak = 0;
  let curLossStreak = 0;
  let maxLossStreak = 0;

  const equityCurve: EquityPoint[] = [
    {
      index: 0,
      label: 'Awal',
      date: sorted[0]?.date ?? new Date().toISOString().slice(0, 10),
      balance: startingBalance,
      delta: 0,
      pair: 'Modal Awal',
    },
  ];

  const pairMap = new Map<
    string,
    { trades: number; wins: number; losses: number; pnlUsd: number; pips: number }
  >();
  const stratMap = new Map<
    string,
    { trades: number; wins: number; losses: number; pnlUsd: number }
  >();
  const emotionMap = new Map<
    string,
    { trades: number; wins: number; losses: number; pnlUsd: number }
  >();
  const sessionMap = new Map<
    string,
    { trades: number; wins: number; losses: number; pnlUsd: number }
  >();

  sorted.forEach((trade) => {
    const isOpen = trade.outcome === 'Open';
    if (isOpen) {
      openTrades += 1;
      return;
    }

    runningBalance += trade.pnlUsd;
    if (runningBalance > peak) peak = runningBalance;
    if (peak > 0) {
      const dd = ((peak - runningBalance) / peak) * 100;
      if (dd > maxDrawdownPct) maxDrawdownPct = dd;
    }

    const isWin = trade.outcome === 'Profit' || trade.pnlUsd > 0.01;
    const isLoss = trade.outcome === 'Loss' || trade.pnlUsd < -0.01;

    if (isWin) {
      wins += 1;
      grossProfit += Math.abs(trade.pnlUsd);
      curWinStreak += 1;
      curLossStreak = 0;
      if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
    } else if (isLoss) {
      losses += 1;
      grossLoss += Math.abs(trade.pnlUsd);
      curLossStreak += 1;
      curWinStreak = 0;
      if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
    } else {
      breakeven += 1;
      curWinStreak = 0;
      curLossStreak = 0;
    }

    totalPips += trade.pips;
    if (trade.riskReward > 0) {
      totalRr += trade.riskReward;
      rrCount += 1;
    }

    equityCurve.push({
      index: equityCurve.length,
      label: `#${equityCurve.length}`,
      date: trade.date,
      balance: Math.round(runningBalance * 100) / 100,
      delta: trade.pnlUsd,
      pair: trade.pair,
    });

    const pCur = pairMap.get(trade.pair) ?? {
      trades: 0,
      wins: 0,
      losses: 0,
      pnlUsd: 0,
      pips: 0,
    };
    pCur.trades += 1;
    if (isWin) pCur.wins += 1;
    if (isLoss) pCur.losses += 1;
    pCur.pnlUsd += trade.pnlUsd;
    pCur.pips += trade.pips;
    pairMap.set(trade.pair, pCur);

    const stratKey = (trade.setup || 'Tanpa Label').trim();
    const sCur = stratMap.get(stratKey) ?? { trades: 0, wins: 0, losses: 0, pnlUsd: 0 };
    sCur.trades += 1;
    if (isWin) sCur.wins += 1;
    if (isLoss) sCur.losses += 1;
    sCur.pnlUsd += trade.pnlUsd;
    stratMap.set(stratKey, sCur);

    const emoKey = (trade.emotion || 'Netral').trim();
    const eCur = emotionMap.get(emoKey) ?? { trades: 0, wins: 0, losses: 0, pnlUsd: 0 };
    eCur.trades += 1;
    if (isWin) eCur.wins += 1;
    if (isLoss) eCur.losses += 1;
    eCur.pnlUsd += trade.pnlUsd;
    emotionMap.set(emoKey, eCur);

    const sessKey = trade.session || 'New York';
    const ssCur = sessionMap.get(sessKey) ?? { trades: 0, wins: 0, losses: 0, pnlUsd: 0 };
    ssCur.trades += 1;
    if (isWin) ssCur.wins += 1;
    if (isLoss) ssCur.losses += 1;
    ssCur.pnlUsd += trade.pnlUsd;
    sessionMap.set(sessKey, ssCur);
  });

  const closedTrades = wins + losses + breakeven;
  const decided = wins + losses;
  const winrate = decided > 0 ? Math.round((wins / decided) * 1000) / 10 : 0;
  const netPnl = Math.round((runningBalance - startingBalance) * 100) / 100;
  const profitFactor =
    grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? 9.99 : 0;
  const averageRr = rrCount > 0 ? Math.round((totalRr / rrCount) * 100) / 100 : 0;
  const avgWin = wins > 0 ? Math.round((grossProfit / wins) * 100) / 100 : 0;
  const avgLoss = losses > 0 ? Math.round((grossLoss / losses) * 100) / 100 : 0;
  const expectancyUsd =
    closedTrades > 0 ? Math.round((netPnl / closedTrades) * 100) / 100 : 0;

  const pairBreakdown: PairSummary[] = Array.from(pairMap.entries())
    .map(([pair, d]) => {
      const dec = d.wins + d.losses;
      return {
        pair,
        trades: d.trades,
        wins: d.wins,
        losses: d.losses,
        winrate: dec > 0 ? Math.round((d.wins / dec) * 1000) / 10 : 0,
        pnlUsd: Math.round(d.pnlUsd * 100) / 100,
        pips: Math.round(d.pips * 10) / 10,
        expectancy: d.trades > 0 ? Math.round((d.pnlUsd / d.trades) * 100) / 100 : 0,
      };
    })
    .sort((a, b) => b.pnlUsd - a.pnlUsd);

  const toCategory = (
    map: Map<string, { trades: number; wins: number; losses: number; pnlUsd: number }>
  ): CategorySummary[] =>
    Array.from(map.entries())
      .map(([label, d]) => {
        const dec = d.wins + d.losses;
        return {
          label,
          trades: d.trades,
          wins: d.wins,
          losses: d.losses,
          winrate: dec > 0 ? Math.round((d.wins / dec) * 1000) / 10 : 0,
          pnlUsd: Math.round(d.pnlUsd * 100) / 100,
          expectancy: d.trades > 0 ? Math.round((d.pnlUsd / d.trades) * 100) / 100 : 0,
        };
      })
      .sort((a, b) => b.pnlUsd - a.pnlUsd);

  return {
    stats: {
      startingBalance,
      currentBalance: Math.round(runningBalance * 100) / 100,
      netPnl,
      totalTrades: sorted.length,
      closedTrades,
      openTrades,
      wins,
      losses,
      breakeven,
      winrate,
      profitFactor,
      totalPips: Math.round(totalPips * 10) / 10,
      averageRr,
      avgWin,
      avgLoss,
      expectancyUsd,
      maxDrawdownPct: Math.round(maxDrawdownPct * 100) / 100,
      maxWinStreak,
      maxLossStreak,
    },
    equityCurve,
    pairBreakdown,
    strategyBreakdown: toCategory(stratMap),
    emotionBreakdown: toCategory(emotionMap),
    sessionBreakdown: toCategory(sessionMap),
  };
}

export function buildMonthlyCalendar(
  trades: TradeRecord[],
  year: number,
  monthIndex: number
): {
  days: MonthlyCalendarDay[];
  totalPnl: number;
  totalTrades: number;
  wins: number;
  losses: number;
} {
  const map = new Map<string, { trades: number; wins: number; losses: number; pnlUsd: number }>();
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  let totalPnl = 0;
  let totalTrades = 0;
  let wins = 0;
  let losses = 0;

  trades.forEach((t) => {
    if (!t.date.startsWith(prefix) || t.outcome === 'Open') return;
    const cur = map.get(t.date) ?? { trades: 0, wins: 0, losses: 0, pnlUsd: 0 };
    cur.trades += 1;
    totalTrades += 1;
    if (t.outcome === 'Profit' || t.pnlUsd > 0.01) {
      cur.wins += 1;
      wins += 1;
    } else if (t.outcome === 'Loss' || t.pnlUsd < -0.01) {
      cur.losses += 1;
      losses += 1;
    }
    cur.pnlUsd += t.pnlUsd;
    totalPnl += t.pnlUsd;
    map.set(t.date, cur);
  });

  const numDays = new Date(year, monthIndex + 1, 0).getDate();
  const days: MonthlyCalendarDay[] = [];
  for (let d = 1; d <= numDays; d += 1) {
    const iso = `${prefix}-${String(d).padStart(2, '0')}`;
    const found = map.get(iso);
    days.push({
      date: iso,
      day: d,
      trades: found?.trades ?? 0,
      wins: found?.wins ?? 0,
      pnlUsd: found ? Math.round(found.pnlUsd * 100) / 100 : 0,
    });
  }

  return {
    days,
    totalPnl: Math.round(totalPnl * 100) / 100,
    totalTrades,
    wins,
    losses,
  };
}

/**
 * Standard normal CDF approximation (Abramowitz & Stegun) for probability analysis.
 */
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export function streakProbability(singleOutcomeProb: number, streakLen: number, numTrades: number): number {
  // Exact-ish Markov probability of seeing at least one streak of length k in N trials
  if (streakLen <= 0 || numTrades < streakLen) return 0;
  const p = Math.min(0.999, Math.max(0.001, singleOutcomeProb));
  const dp = new Array<number>(streakLen + 1).fill(0);
  dp[0] = 1;
  for (let t = 0; t < numTrades; t += 1) {
    const next = new Array<number>(streakLen + 1).fill(0);
    next[streakLen] = dp[streakLen];
    for (let s = 0; s < streakLen; s += 1) {
      next[s + 1] += dp[s] * p;
      next[0] += dp[s] * (1 - p);
    }
    for (let i = 0; i <= streakLen; i += 1) dp[i] = next[i];
  }
  return Math.min(100, Math.max(0, dp[streakLen] * 100));
}

export function exportRowsToXlsx(
  rows: Record<string, string | number>[],
  sheetName: string,
  filename: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportRowsToCsv(
  rows: Record<string, string | number>[],
  filename: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
