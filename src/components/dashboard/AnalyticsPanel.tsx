import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  CategorySummary,
  CurrencyCode,
  PairSummary,
  TradeRecord,
} from '../../types/trading';
import { buildMonthlyCalendar, formatAccountMoney } from '../../utils/format';

interface AnalyticsPanelProps {
  trades: TradeRecord[];
  pairBreakdown: PairSummary[];
  strategyBreakdown: CategorySummary[];
  emotionBreakdown: CategorySummary[];
  sessionBreakdown: CategorySummary[];
  currency: CurrencyCode;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function BreakdownList({
  title,
  subtitle,
  items,
  currency,
  emptyText,
}: {
  title: string;
  subtitle: string;
  items: { label: string; trades: number; winrate: number; pnlUsd: number }[];
  currency: CurrencyCode;
  emptyText: string;
}) {
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.pnlUsd)), 1);

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
      <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">{title}</h3>
      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{subtitle}</p>

      {items.length === 0 ? (
        <p className="mt-6 text-center text-xs text-neutral-500 dark:text-neutral-400 py-6">
          {emptyText}
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const pct = Math.min(100, Math.round((Math.abs(item.pnlUsd) / maxAbs) * 100));
            const positive = item.pnlUsd >= 0;
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-neutral-900 dark:text-white truncate block">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {item.trades} trade · WR {item.winrate.toFixed(0)}%
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                      positive ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {formatAccountMoney(item.pnlUsd, currency, true)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <div
                    className={`h-full rounded-full ${positive ? 'bg-emerald-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AnalyticsPanel({
  trades,
  pairBreakdown,
  strategyBreakdown,
  emotionBreakdown,
  sessionBreakdown,
  currency,
}: AnalyticsPanelProps) {
  const initialDate = useMemo(() => {
    const latest = [...trades].sort((a, b) => b.date.localeCompare(a.date))[0]?.date;
    if (latest) {
      const [y, m] = latest.split('-').map(Number);
      if (y && m) return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [trades]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);

  const calendar = useMemo(
    () => buildMonthlyCalendar(trades, viewYear, viewMonth),
    [trades, viewYear, viewMonth]
  );

  // Monday-first offset
  const firstDayOffset = useMemo(() => {
    const jsDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
    return (jsDay + 6) % 7;
  }, [viewYear, viewMonth]);

  const monthWinrate =
    calendar.wins + calendar.losses > 0
      ? ((calendar.wins / (calendar.wins + calendar.losses)) * 100).toFixed(1)
      : '0.0';

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div className="space-y-6">
      {/* Monthly P/L Calendar */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
              Kalender Profit / Loss Bulanan
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {calendar.totalTrades} transaksi · Winrate {monthWinrate}% · Total Bulan:{' '}
              <span
                className={`font-mono font-bold tabular-nums ${
                  calendar.totalPnl >= 0 ? 'text-emerald-500' : 'text-red-500'
                }`}
              >
                {formatAccountMoney(calendar.totalPnl, currency, true)}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] text-center text-xs font-bold text-neutral-900 dark:text-white">
              {MONTHS_ID[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Bulan berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div
              key={`blank-${i}`}
              className="h-16 sm:h-20 rounded-lg border border-transparent bg-neutral-50/40 dark:bg-[#0b0b0d]/40"
            />
          ))}
          {calendar.days.map((day) => {
            const hasTrade = day.trades > 0;
            const winDay = hasTrade && day.pnlUsd > 0;
            const lossDay = hasTrade && day.pnlUsd < 0;
            return (
              <div
                key={day.date}
                className={`flex h-16 sm:h-20 flex-col justify-between rounded-lg border p-2 text-left transition-colors ${
                  winDay
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : lossDay
                    ? 'border-red-500/40 bg-red-500/10'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#090909]'
                }`}
              >
                <span className="font-mono text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {day.day}
                </span>
                {hasTrade && (
                  <div className="min-w-0">
                    <p
                      className={`font-mono text-[10px] sm:text-[11px] font-bold tabular-nums truncate ${
                        winDay
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : lossDay
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-neutral-500'
                      }`}
                    >
                      {formatAccountMoney(day.pnlUsd, currency, true)}
                    </p>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                      {day.trades} trd
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pair & Strategy */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BreakdownList
          title="Grafik Profit / Loss per Pair"
          subtitle="Kontribusi bersih tiap instrumen trading"
          items={pairBreakdown.map((p) => ({
            label: p.pair,
            trades: p.trades,
            winrate: p.winrate,
            pnlUsd: p.pnlUsd,
          }))}
          currency={currency}
          emptyText="Belum ada data transaksi tertutup untuk grafik pair."
        />
        <BreakdownList
          title="Performa per Strategi"
          subtitle="Evaluasi setup yang paling konsisten menghasilkan profit"
          items={strategyBreakdown}
          currency={currency}
          emptyText="Belum ada data strategi yang tercatat."
        />
      </div>

      {/* Psychology & Session */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BreakdownList
          title="Analisis Psikologi & Emosi"
          subtitle="Dampak kondisi emosi terhadap hasil akhir trade"
          items={emotionBreakdown}
          currency={currency}
          emptyText="Belum ada data emosi yang tercatat."
        />
        <BreakdownList
          title="Performa per Sesi Trading"
          subtitle="Perbandingan sesi Asia, London, New York, dan Overlap"
          items={sessionBreakdown}
          currency={currency}
          emptyText="Belum ada data sesi market yang tercatat."
        />
      </div>
    </div>
  );
}
