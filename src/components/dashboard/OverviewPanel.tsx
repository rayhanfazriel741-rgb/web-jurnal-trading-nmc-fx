import { Database, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  CurrencyCode,
  EquityPoint,
  PairSummary,
  PortfolioStats,
  TradeRecord,
} from '../../types/trading';
import { formatAccountMoney, formatPips, formatShortDate } from '../../utils/format';

interface OverviewPanelProps {
  stats: PortfolioStats;
  equityCurve: EquityPoint[];
  pairBreakdown: PairSummary[];
  recentTrades: TradeRecord[];
  currency: CurrencyCode;
  accountApproved: boolean;
  seeding: boolean;
  onAddTrade: () => void;
  onLoadSamples: () => void;
  onOpenJournal: () => void;
}

export function OverviewPanel({
  stats,
  equityCurve,
  pairBreakdown,
  recentTrades,
  currency,
  accountApproved,
  seeding,
  onAddTrade,
  onLoadSamples,
  onOpenJournal,
}: OverviewPanelProps) {
  if (stats.totalTrades === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-6 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10 text-orange-500">
          <TrendingUp className="h-7 w-7" />
        </div>
        <h2 className="mt-5 font-display text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white">
          Jurnal Trading Anda Masih Kosong
        </h2>
        <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
          Mulai catat trade pertama Anda untuk melihat statistik performa, winrate, kurva equity, atau muat 8 data contoh terlebih dahulu untuk mencoba fitur analisis.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={!accountApproved}
            onClick={onAddTrade}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Trade Pertama</span>
          </button>
          <button
            type="button"
            disabled={!accountApproved || seeding}
            onClick={onLoadSamples}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-5 py-2.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Database className="h-4 w-4" />
            <span>{seeding ? 'Memuat...' : 'Muat 8 Data Contoh'}</span>
          </button>
        </div>
        {!accountApproved && (
          <p className="mt-4 text-xs font-medium text-orange-500">
            Menunggu ACC admin untuk mulai mencatat transaksi pada akun ini.
          </p>
        )}
      </div>
    );
  }

  // Equity curve SVG path
  const width = 720;
  const height = 220;
  const padX = 28;
  const padY = 20;
  const values = equityCurve.map((p) => p.balance);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(maxVal - minVal, 1);

  const coords = equityCurve.map((pt, i) => {
    const x =
      equityCurve.length <= 1
        ? width / 2
        : padX + (i / (equityCurve.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (pt.balance - minVal) / span) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const lineD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaD = `${lineD} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Saldo Terkini</p>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-neutral-900 dark:text-white">
            {formatAccountMoney(stats.currentBalance, currency)}
          </p>
          <p className="mt-1 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            Modal awal {formatAccountMoney(stats.startingBalance, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Net Profit / Loss</p>
          <p
            className={`mt-2 font-mono text-2xl font-extrabold tabular-nums flex items-center gap-1.5 ${
              stats.netPnl >= 0 ? 'text-emerald-500' : 'text-red-500'
            }`}
          >
            {stats.netPnl >= 0 ? (
              <TrendingUp className="h-5 w-5 shrink-0" />
            ) : (
              <TrendingDown className="h-5 w-5 shrink-0" />
            )}
            <span>{formatAccountMoney(stats.netPnl, currency, true)}</span>
          </p>
          <p className="mt-1 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            {formatPips(stats.totalPips)} pips · PF {stats.profitFactor.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Winrate</p>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-orange-500">
            {stats.winrate.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            {stats.wins}W / {stats.losses}L / {stats.breakeven}BE
            {stats.openTrades > 0 ? ` · ${stats.openTrades} Open` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Max Drawdown</p>
          <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-neutral-900 dark:text-white">
            {stats.maxDrawdownPct.toFixed(2)}%
          </p>
          <p className="mt-1 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            Avg RR 1:{stats.averageRr.toFixed(2)} · Streak {stats.maxWinStreak}W/{stats.maxLossStreak}L
          </p>
        </div>
      </div>

      {/* Equity Curve + Top Pairs */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
                Kurva Pertumbuhan Equity
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Akumulasi saldo dari {stats.closedTrades} transaksi tertutup
              </p>
            </div>
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                stats.netPnl >= 0 ? 'text-emerald-500' : 'text-red-500'
              }`}
            >
              {stats.startingBalance > 0
                ? `${stats.netPnl >= 0 ? '+' : ''}${((stats.netPnl / stats.startingBalance) * 100).toFixed(2)}%`
                : '0%'}
            </span>
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
            <defs>
              <linearGradient id="eqGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={stats.netPnl >= 0 ? '#10b981' : '#ef4444'} stopOpacity="0.28" />
                <stop offset="100%" stopColor={stats.netPnl >= 0 ? '#10b981' : '#ef4444'} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padY + t * (height - padY * 2);
              return (
                <line
                  key={t}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-neutral-200 dark:text-neutral-800"
                  strokeDasharray="4 4"
                />
              );
            })}
            <path d={areaD} fill="url(#eqGrad)" />
            <path
              d={lineD}
              fill="none"
              stroke={stats.netPnl >= 0 ? '#10b981' : '#ef4444'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {coords.map((c) => (
              <circle
                key={c.index}
                cx={c.x}
                cy={c.y}
                r="3.2"
                fill={c.delta >= 0 ? '#10b981' : '#ef4444'}
              />
            ))}
          </svg>
        </div>

        <div className="xl:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white mb-4">
            Ringkasan Pair
          </h3>
          <div className="space-y-3">
            {pairBreakdown.slice(0, 5).map((p) => (
              <div
                key={p.pair}
                className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800/80 bg-neutral-50 dark:bg-[#090909] px-3.5 py-2.5"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-neutral-900 dark:text-white">{p.pair}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {p.trades} trade · WR {p.winrate.toFixed(0)}%
                  </p>
                </div>
                <p
                  className={`font-mono text-xs font-bold tabular-nums ${
                    p.pnlUsd >= 0 ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  {formatAccountMoney(p.pnlUsd, currency, true)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent trades */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
            Transaksi Terbaru
          </h3>
          <button
            type="button"
            onClick={onOpenJournal}
            className="text-xs font-semibold text-orange-500 hover:text-orange-400 transition-colors"
          >
            Lihat Semua Log →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Tanggal</th>
                <th className="py-2 pr-4 font-medium">Pair</th>
                <th className="py-2 pr-4 font-medium">Arah</th>
                <th className="py-2 pr-4 font-medium">Sesi</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Net P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/70">
              {recentTrades.slice(0, 6).map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-neutral-600 dark:text-neutral-300">
                    {formatShortDate(t.date)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-neutral-900 dark:text-white">
                    {t.pair}
                  </td>
                  <td
                    className={`py-2.5 pr-4 font-semibold ${
                      t.direction === 'Buy' ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {t.direction}
                  </td>
                  <td className="py-2.5 pr-4 text-neutral-500 dark:text-neutral-400">{t.session}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`font-bold ${
                        t.outcome === 'Profit'
                          ? 'text-emerald-500'
                          : t.outcome === 'Loss'
                          ? 'text-red-500'
                          : t.outcome === 'Open'
                          ? 'text-sky-500'
                          : 'text-neutral-400'
                      }`}
                    >
                      {t.outcome === 'Profit'
                        ? 'WIN'
                        : t.outcome === 'Loss'
                        ? 'LOSS'
                        : t.outcome === 'BEP'
                        ? 'BE'
                        : 'OPEN'}
                    </span>
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono font-bold tabular-nums ${
                      t.outcome === 'Open'
                        ? 'text-sky-500'
                        : t.pnlUsd >= 0
                        ? 'text-emerald-500'
                        : 'text-red-500'
                    }`}
                  >
                    {t.outcome === 'Open'
                      ? 'OPEN'
                      : formatAccountMoney(t.pnlUsd, currency, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
