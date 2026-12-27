import type { CurrencyCode, EquityPoint, PairSummary, PortfolioStats, TradeRecord } from '../types/trading';

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode,
  usdToIdrRate: number,
  signed = false
): string {
  const value = currency === 'IDR' ? amountUsd * usdToIdrRate : amountUsd;
  const abs = Math.abs(value);
  const formatted =
    currency === 'IDR'
      ? new Intl.NumberFormat('id-ID', {
          maximumFractionDigits: 0,
        }).format(Math.round(abs))
      : new Intl.NumberFormat('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(abs);

  const prefix = currency === 'IDR' ? 'Rp ' : '$';
  if (value < 0) return `-${prefix}${formatted}`;
  if (signed && value > 0) return `+${prefix}${formatted}`;
  return `${prefix}${formatted}`;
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
} {
  const sorted = [...trades].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  let runningBalance = startingBalance;
  let peak = startingBalance;
  let maxDrawdownPct = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let totalPips = 0;
  let totalRr = 0;

  const equityCurve: EquityPoint[] = [
    {
      index: 0,
      label: 'Awal',
      date: sorted[0]?.date ?? '2026-11-01',
      balance: startingBalance,
      delta: 0,
      pair: 'Modal Awal',
    },
  ];

  const pairMap = new Map<string, { trades: number; wins: number; pnlUsd: number; pips: number }>();

  sorted.forEach((trade, idx) => {
    runningBalance += trade.pnlUsd;
    if (runningBalance > peak) peak = runningBalance;
    if (peak > 0) {
      const dd = ((peak - runningBalance) / peak) * 100;
      if (dd > maxDrawdownPct) maxDrawdownPct = dd;
    }

    if (trade.pnlUsd > 0.5) {
      wins += 1;
      grossProfit += trade.pnlUsd;
    } else if (trade.pnlUsd < -0.5) {
      losses += 1;
      grossLoss += Math.abs(trade.pnlUsd);
    } else {
      breakeven += 1;
    }

    totalPips += trade.pips;
    totalRr += trade.riskReward;

    equityCurve.push({
      index: idx + 1,
      label: `#${idx + 1}`,
      date: trade.date,
      balance: Math.round(runningBalance * 100) / 100,
      delta: trade.pnlUsd,
      pair: trade.pair,
    });

    const current = pairMap.get(trade.pair) ?? { trades: 0, wins: 0, pnlUsd: 0, pips: 0 };
    current.trades += 1;
    if (trade.pnlUsd > 0.5) current.wins += 1;
    current.pnlUsd += trade.pnlUsd;
    current.pips += trade.pips;
    pairMap.set(trade.pair, current);
  });

  const totalTrades = sorted.length;
  const decided = wins + losses;
  const winrate = decided > 0 ? Math.round((wins / decided) * 1000) / 10 : 0;
  const netPnl = Math.round((runningBalance - startingBalance) * 100) / 100;
  const profitFactor =
    grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? 9.99 : 0;
  const averageRr = totalTrades > 0 ? Math.round((totalRr / totalTrades) * 100) / 100 : 0;
  const expectancyUsd = totalTrades > 0 ? Math.round((netPnl / totalTrades) * 100) / 100 : 0;

  const pairBreakdown: PairSummary[] = Array.from(pairMap.entries())
    .map(([pair, data]) => ({
      pair,
      trades: data.trades,
      wins: data.wins,
      winrate: data.trades > 0 ? Math.round((data.wins / data.trades) * 100) : 0,
      pnlUsd: Math.round(data.pnlUsd * 100) / 100,
      pips: Math.round(data.pips * 10) / 10,
    }))
    .sort((a, b) => b.pnlUsd - a.pnlUsd);

  return {
    stats: {
      startingBalance,
      currentBalance: Math.round(runningBalance * 100) / 100,
      netPnl,
      totalTrades,
      wins,
      losses,
      breakeven,
      winrate,
      profitFactor,
      totalPips: Math.round(totalPips * 10) / 10,
      averageRr,
      expectancyUsd,
      maxDrawdownPct: Math.round(maxDrawdownPct * 100) / 100,
    },
    equityCurve,
    pairBreakdown,
  };
}
