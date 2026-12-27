import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  SUPPORTED_PAIRS,
  getPipSize,
  getPipValuePerStandardLot,
} from '../data/seedTrades';
import type {
  CurrencyCode,
  EquityPoint,
  MarketSession,
  PairSummary,
  PortfolioStats,
  TradeOutcome,
  TradeRecord,
  TradingStyle,
  WorkspaceTab,
} from '../types/trading';
import { formatMoney, formatPips, formatShortDate } from '../utils/format';

interface MemberInfo {
  displayName: string;
  email: string;
  photoURL: string;
}

interface TradingWorkspaceProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  trades: TradeRecord[];
  stats: PortfolioStats;
  equityCurve: EquityPoint[];
  pairBreakdown: PairSummary[];
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  usdToIdrRate: number;
  member: MemberInfo | null;
  authLoading: boolean;
  seeding: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onAddTrade: () => void;
  onEditTrade: (trade: TradeRecord) => void;
  onDeleteTrade: (id: string) => void;
  onResetSamples: () => void;
}

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'overview', label: 'Ringkasan' },
  { id: 'journal', label: 'Jurnal Trade' },
  { id: 'analytics', label: 'Analitik' },
  { id: 'calculator', label: 'Kalkulator Lot' },
  { id: 'probability', label: 'Probabilitas' },
];

export function TradingWorkspace({
  activeTab,
  onChangeTab,
  trades,
  stats,
  equityCurve,
  pairBreakdown,
  currency,
  onChangeCurrency,
  usdToIdrRate,
  member,
  authLoading,
  seeding,
  onOpenAuth,
  onSignOut,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
  onResetSamples,
}: TradingWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'All' | TradeOutcome>('All');
  const [pairFilter, setPairFilter] = useState<string>('All');
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null);
  const [hoverPointIdx, setHoverPointIdx] = useState<number | null>(null);

  // Calculator state
  const [calcPair, setCalcPair] = useState<string>('XAUUSD');
  const [calcBalance, setCalcBalance] = useState<number>(Math.round(stats.currentBalance));
  const [calcRiskPct, setCalcRiskPct] = useState<number>(1.0);
  const [calcEntry, setCalcEntry] = useState<number>(2730.0);
  const [calcSl, setCalcSl] = useState<number>(2724.0);
  const [calcTp, setCalcTp] = useState<number>(2745.0);

  // Probability simulator state
  const [simWinrate, setSimWinrate] = useState<number>(50);
  const [simRr, setSimRr] = useState<number>(2.2);
  const [simRiskPct, setSimRiskPct] = useState<number>(1.0);
  const [simTradesCount, setSimTradesCount] = useState<number>(50);

  const filteredTrades = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...trades]
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .filter((t) => {
        if (outcomeFilter !== 'All' && t.outcome !== outcomeFilter) return false;
        if (pairFilter !== 'All' && t.pair !== pairFilter) return false;
        if (q) {
          const hay = `${t.pair} ${t.setup} ${t.emotion} ${t.notes} ${t.session} ${t.style}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }, [trades, searchQuery, outcomeFilter, pairFilter]);

  const sessionBreakdown = useMemo(() => {
    const sessions: MarketSession[] = ['Asia', 'London', 'New York'];
    return sessions.map((session) => {
      const subset = trades.filter((t) => t.session === session);
      const wins = subset.filter((t) => t.outcome === 'Profit').length;
      const losses = subset.filter((t) => t.outcome === 'Loss').length;
      const pnlUsd = subset.reduce((acc, t) => acc + t.pnlUsd, 0);
      const decided = wins + losses;
      return {
        label: session,
        trades: subset.length,
        winrate: decided > 0 ? Math.round((wins / decided) * 100) : 0,
        pnlUsd: Math.round(pnlUsd * 100) / 100,
      };
    });
  }, [trades]);

  const styleBreakdown = useMemo(() => {
    const styles: TradingStyle[] = ['Scalping', 'Intraday', 'Swing'];
    return styles.map((style) => {
      const subset = trades.filter((t) => t.style === style);
      const wins = subset.filter((t) => t.outcome === 'Profit').length;
      const losses = subset.filter((t) => t.outcome === 'Loss').length;
      const pnlUsd = subset.reduce((acc, t) => acc + t.pnlUsd, 0);
      const decided = wins + losses;
      return {
        label: style,
        trades: subset.length,
        winrate: decided > 0 ? Math.round((wins / decided) * 100) : 0,
        pnlUsd: Math.round(pnlUsd * 100) / 100,
      };
    });
  }, [trades]);

  const calcResult = useMemo(() => {
    const pipSize = getPipSize(calcPair);
    const pipValue = getPipValuePerStandardLot(calcPair);
    const riskAmountUsd = (Math.max(0, calcBalance) * Math.max(0, calcRiskPct)) / 100;
    const slPips = Math.abs(calcEntry - calcSl) / pipSize;
    const tpPips = Math.abs(calcTp - calcEntry) / pipSize;
    const lotSize =
      slPips > 0 && pipValue > 0 ? riskAmountUsd / (slPips * pipValue) : 0;
    const rr = slPips > 0 ? tpPips / slPips : 0;
    const rewardUsd = riskAmountUsd * rr;

    return {
      riskAmountUsd,
      slPips: Math.round(slPips * 10) / 10,
      tpPips: Math.round(tpPips * 10) / 10,
      lotSize: Math.round(lotSize * 100) / 100,
      rr: Math.round(rr * 100) / 100,
      rewardUsd,
    };
  }, [calcPair, calcBalance, calcRiskPct, calcEntry, calcSl, calcTp]);

  const simulation = useMemo(() => {
    const pWin = simWinrate / 100;
    const expectancyR = pWin * simRr - (1 - pWin);
    const startBal = Math.max(100, stats.currentBalance);

    const expected: number[] = [startBal];
    const optimistic: number[] = [startBal];
    const conservative: number[] = [startBal];

    for (let i = 1; i <= simTradesCount; i += 1) {
      expected.push(expected[i - 1] * (1 + (expectancyR * simRiskPct) / 100));
      optimistic.push(optimistic[i - 1] * (1 + ((expectancyR + 0.25) * simRiskPct) / 100));
      conservative.push(conservative[i - 1] * (1 + ((expectancyR - 0.25) * simRiskPct) / 100));
    }

    const breakevenWinrate = (1 / (1 + simRr)) * 100;
    return {
      expectancyR,
      breakevenWinrate,
      expected,
      optimistic,
      conservative,
      finalExpected: expected[expected.length - 1],
      finalOptimistic: optimistic[optimistic.length - 1],
      finalConservative: conservative[conservative.length - 1],
      roiPct: ((expected[expected.length - 1] - startBal) / startBal) * 100,
    };
  }, [simWinrate, simRr, simRiskPct, simTradesCount, stats.currentBalance]);

  const handleExportCsv = () => {
    const headers = [
      'Tanggal',
      'Pair',
      'Arah',
      'Sesi',
      'Gaya',
      'Lot',
      'Entry',
      'SL',
      'TP',
      'Exit',
      'Pips',
      'RR',
      'PnL_USD',
      'Hasil',
      'Setup',
      'Emosi',
      'Catatan',
    ];
    const rows = filteredTrades.map((t) =>
      [
        t.date,
        t.pair,
        t.direction,
        t.session,
        t.style,
        t.lot,
        t.entryPrice,
        t.stopLoss,
        t.takeProfit,
        t.exitPrice,
        t.pips,
        t.riskReward,
        t.pnlUsd,
        t.outcome,
        `"${t.setup.replace(/"/g, '""')}"`,
        `"${t.emotion.replace(/"/g, '""')}"`,
        `"${t.notes.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nmc-fx-jurnal-trading.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Equity curve SVG geometry
  const chartW = 820;
  const chartH = 260;
  const padX = 50;
  const padY = 24;
  const minBal = Math.min(...equityCurve.map((p) => p.balance), stats.startingBalance);
  const maxBal = Math.max(...equityCurve.map((p) => p.balance), stats.startingBalance + 100);
  const balRange = Math.max(100, maxBal - minBal);
  const eqPoints = equityCurve.map((pt, i) => {
    const x =
      equityCurve.length > 1
        ? padX + (i / (equityCurve.length - 1)) * (chartW - padX * 2)
        : chartW / 2;
    const y =
      padY + (1 - (pt.balance - minBal) / balRange) * (chartH - padY * 2);
    return { ...pt, x, y };
  });
  const eqPath = eqPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const eqAreaPath =
    eqPoints.length > 1
      ? `${eqPath} L ${eqPoints[eqPoints.length - 1].x.toFixed(1)} ${(chartH - padY).toFixed(1)} L ${eqPoints[0].x.toFixed(1)} ${(chartH - padY).toFixed(1)} Z`
      : '';

  const activeHoverPoint =
    hoverPointIdx !== null ? eqPoints[hoverPointIdx] : eqPoints[eqPoints.length - 1];

  return (
    <section
      id="jurnal"
      className="bg-[#090909] text-neutral-100 py-24 lg:py-32 border-t border-neutral-800"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
        {/* Section header */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-neutral-800 pb-8">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Ruang Kerja Interaktif · Data tersimpan otomatis di browser Anda
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.9rem,3.5vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
              Jurnal Trading <span className="text-orange-500">NMC FX</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center rounded-lg border border-neutral-800 bg-[#141416] p-1"
              role="group"
              aria-label="Pilih mata uang"
            >
              {(['USD', 'IDR'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeCurrency(code)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    currency === code
                      ? 'bg-orange-600 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onAddTrade}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Trade</span>
            </button>
          </div>
        </div>

        {/* Member Auth & Firebase Sync Banner */}
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-neutral-800 bg-[#111113] p-4 sm:flex-row sm:items-center sm:justify-between">
          {authLoading ? (
            <p className="text-xs text-neutral-400">Memeriksa sesi member Firebase...</p>
          ) : member ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                {member.photoURL ? (
                  <img
                    src={member.photoURL}
                    alt={member.displayName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full border border-neutral-700 object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 text-xs font-bold text-white shrink-0">
                    {member.displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {member.displayName}
                  </p>
                  <p className="truncate text-xs text-neutral-400">
                    {member.email} · Tersimpan di Firebase Firestore
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {trades.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={onResetSamples}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-600/15 px-3.5 text-xs font-semibold text-orange-400 hover:bg-orange-600 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{seeding ? 'Memuat...' : 'Muat Data Contoh'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-700 bg-[#141416] px-3.5 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="text-xs leading-relaxed text-neutral-300">
                <p className="font-bold text-white">Mode Pratinjau Demo</p>
                <p className="mt-0.5 text-neutral-400">
                  Masuk sebagai member agar seluruh catatan transaksi Anda tersimpan permanen di Firebase Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-4 text-xs font-bold text-[#090909] hover:bg-orange-500 hover:text-white transition-colors whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk dengan Google</span>
              </button>
            </>
          )}
        </div>

        <div id="kalkulator" className="scroll-mt-24" />

        {/* Navigation tabs with animated spring underline */}
        <div
          className="flex items-center gap-1 overflow-x-auto border-b border-neutral-800 pt-2"
          role="tablist"
          aria-label="Tab ruang kerja jurnal"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`relative px-4 py-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-orange-400'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="workspaceTabUnderline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-orange-500"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Animated tab views */}
        <div className="mt-8">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-8"
              >
                {/* 4-column tabular KPI strip */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-5">
                    <p className="text-xs font-medium text-neutral-400">
                      Saldo Berjalan
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                      {formatMoney(stats.currentBalance, currency, usdToIdrRate)}
                    </p>
                    <p
                      className={`mt-1.5 font-mono text-xs tabular-nums font-medium ${
                        stats.netPnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatMoney(stats.netPnl, currency, usdToIdrRate, true)} bersih
                    </p>
                  </div>

                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-5">
                    <p className="text-xs font-medium text-neutral-400">
                      Winrate Eksekusi
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                      {stats.winrate.toFixed(1)}%
                    </p>
                    <p className="mt-1.5 text-xs text-neutral-400 tabular-nums">
                      {stats.wins} Menang · {stats.losses} Rugi · {stats.breakeven} BEP
                    </p>
                  </div>

                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-5">
                    <p className="text-xs font-medium text-neutral-400">
                      Profit Factor
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
                      {stats.profitFactor.toFixed(2)}
                    </p>
                    <p className="mt-1.5 text-xs text-neutral-400 tabular-nums">
                      Max drawdown {stats.maxDrawdownPct.toFixed(2)}%
                    </p>
                  </div>

                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-5">
                    <p className="text-xs font-medium text-neutral-400">
                      Total Pips & Avg RR
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-orange-400">
                      {formatPips(stats.totalPips)}
                    </p>
                    <p className="mt-1.5 font-mono text-xs tabular-nums text-neutral-400">
                      Rata-rata RR 1:{stats.averageRr.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Equity curve + Pair summary split */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6 lg:col-span-8">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-6">
                      <div>
                        <h3 className="font-display text-lg font-bold text-white">
                          Kurva Pertumbuhan Saldo
                        </h3>
                        <p className="text-xs text-neutral-400">
                          Arahkan kursor pada titik transaksi untuk melihat detail hasil.
                        </p>
                      </div>
                      {activeHoverPoint && (
                        <div className="text-left sm:text-right">
                          <p className="font-mono text-sm font-bold tabular-nums text-white">
                            {formatMoney(activeHoverPoint.balance, currency, usdToIdrRate)}
                          </p>
                          <p className="text-xs text-neutral-400 tabular-nums">
                            {activeHoverPoint.label} · {activeHoverPoint.pair} ·{' '}
                            {formatShortDate(activeHoverPoint.date)}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="w-full overflow-x-auto">
                      <svg
                        viewBox={`0 0 ${chartW} ${chartH}`}
                        className="h-[240px] w-full min-w-[460px]"
                        role="img"
                        aria-label="Grafik kurva pertumbuhan saldo akun trading"
                      >
                        <defs>
                          <linearGradient id="eqGradDark" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f97316" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                          const y = padY + t * (chartH - padY * 2);
                          const val = maxBal - t * balRange;
                          return (
                            <g key={t}>
                              <line
                                x1={padX}
                                y1={y}
                                x2={chartW - padX}
                                y2={y}
                                stroke="#262626"
                                strokeWidth="1"
                              />
                              <text
                                x={padX - 8}
                                y={y + 4}
                                textAnchor="end"
                                className="fill-neutral-500 font-mono text-[10px]"
                              >
                                ${Math.round(val)}
                              </text>
                            </g>
                          );
                        })}

                        {eqAreaPath && <path d={eqAreaPath} fill="url(#eqGradDark)" />}

                        {eqPath && (
                          <motion.path
                            d={eqPath}
                            fill="none"
                            stroke="#f97316"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                          />
                        )}

                        {eqPoints.map((pt, idx) => (
                          <g
                            key={pt.index}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoverPointIdx(idx)}
                          >
                            <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={hoverPointIdx === idx ? 5.5 : 3.5}
                              fill={hoverPointIdx === idx ? '#f97316' : '#111113'}
                              stroke="#f97316"
                              strokeWidth="2"
                            />
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>

                  <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6 lg:col-span-4 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        Performa per Pair
                      </h3>
                      <p className="mt-1 text-xs text-neutral-400">
                        Ringkasan akumulasi berdasarkan instrumen
                      </p>

                      <div className="mt-6 space-y-4">
                        {pairBreakdown.slice(0, 5).map((item) => {
                          const maxAbs = Math.max(
                            ...pairBreakdown.map((p) => Math.abs(p.pnlUsd)),
                            1
                          );
                          const pct = Math.min(100, (Math.abs(item.pnlUsd) / maxAbs) * 100);
                          return (
                            <div key={item.pair} className="space-y-1.5">
                              <div className="flex items-baseline justify-between text-xs">
                                <span className="font-mono font-semibold text-white">
                                  {item.pair}
                                </span>
                                <span
                                  className={`font-mono font-semibold tabular-nums ${
                                    item.pnlUsd >= 0
                                      ? 'text-emerald-400'
                                      : 'text-red-400'
                                  }`}
                                >
                                  {formatMoney(item.pnlUsd, currency, usdToIdrRate, true)}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                                <div
                                  className={`h-full rounded-full ${
                                    item.pnlUsd >= 0 ? 'bg-orange-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${Math.max(8, pct)}%` }}
                                />
                              </div>
                              <p className="text-[11px] text-neutral-400 tabular-nums">
                                {item.trades} trade · Winrate {item.winrate}% ·{' '}
                                {formatPips(item.pips)} pips
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChangeTab('journal')}
                      className="mt-6 w-full rounded-lg border border-neutral-700 bg-[#141416] py-2.5 text-xs font-semibold text-white hover:border-orange-500 hover:bg-orange-600 transition-colors"
                    >
                      Lihat Seluruh Riwayat Trade
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'journal' && (
              <motion.div
                key="journal"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-neutral-800 bg-[#111113] overflow-hidden"
              >
                <div className="flex flex-col gap-3 border-b border-neutral-800 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-1 flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari pair, setup, emosi..."
                        aria-label="Cari riwayat trade"
                        className="h-9 w-full rounded-lg border border-neutral-700 bg-[#090909] pl-9 pr-3 text-xs text-white placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-neutral-800 bg-[#090909] p-1">
                      {(['All', 'Profit', 'Loss', 'BEP'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setOutcomeFilter(status)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            outcomeFilter === status
                              ? 'bg-orange-600 text-white'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {status === 'All' ? 'Semua' : status}
                        </button>
                      ))}
                    </div>

                    <select
                      value={pairFilter}
                      onChange={(e) => setPairFilter(e.target.value)}
                      aria-label="Filter pair"
                      className="h-9 rounded-lg border border-neutral-700 bg-[#090909] px-3 text-xs font-medium text-white focus:border-orange-500 focus:outline-none"
                    >
                      <option value="All">Semua Pair</option>
                      {SUPPORTED_PAIRS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onResetSamples}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-700 bg-[#141416] px-3 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Contoh</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-700 bg-[#141416] px-3 text-xs font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Ekspor CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-[#0e0e10] text-neutral-400">
                        <th className="py-3 pl-5 pr-3 font-medium">Tanggal</th>
                        <th className="px-3 py-3 font-medium">Pair & Arah</th>
                        <th className="px-3 py-3 font-medium">Sesi / Gaya</th>
                        <th className="px-3 py-3 font-medium text-right">Lot</th>
                        <th className="px-3 py-3 font-medium text-right">Entry / Exit</th>
                        <th className="px-3 py-3 font-medium text-right">Pips</th>
                        <th className="px-3 py-3 font-medium text-right">RR</th>
                        <th className="px-3 py-3 font-medium text-right">Hasil Bersih</th>
                        <th className="py-3 pl-3 pr-5 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80">
                      {filteredTrades.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-sm text-neutral-400">
                            Belum ada transaksi yang sesuai filter. Klik “Catat Trade” untuk menambahkan.
                          </td>
                        </tr>
                      ) : (
                        filteredTrades.map((trade) => {
                          const isExpanded = expandedTradeId === trade.id;
                          return (
                            <tr
                              key={trade.id}
                              onClick={() =>
                                setExpandedTradeId(isExpanded ? null : trade.id)
                              }
                              className="cursor-pointer hover:bg-[#1a1a1d] transition-colors"
                            >
                              <td className="py-3.5 pl-5 pr-3 font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                                {formatShortDate(trade.date)}
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap">
                                <span className="font-mono font-bold text-white">
                                  {trade.pair}
                                </span>
                                <span className="mx-1.5 text-neutral-600">·</span>
                                <span
                                  className={`font-semibold ${
                                    trade.direction === 'Buy'
                                      ? 'text-emerald-400'
                                      : 'text-red-400'
                                  }`}
                                >
                                  {trade.direction}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 text-neutral-400 whitespace-nowrap">
                                {trade.session} · {trade.style}
                              </td>
                              <td className="px-3 py-3.5 text-right font-mono tabular-nums text-white">
                                {trade.lot.toFixed(2)}
                              </td>
                              <td className="px-3 py-3.5 text-right font-mono tabular-nums text-neutral-300 whitespace-nowrap">
                                {trade.entryPrice} → {trade.exitPrice}
                              </td>
                              <td
                                className={`px-3 py-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                  trade.pips > 0
                                    ? 'text-emerald-400'
                                    : trade.pips < 0
                                    ? 'text-red-400'
                                    : 'text-neutral-400'
                                }`}
                              >
                                {formatPips(trade.pips)}
                              </td>
                              <td className="px-3 py-3.5 text-right font-mono tabular-nums text-neutral-300 whitespace-nowrap">
                                1:{trade.riskReward.toFixed(2)}
                              </td>
                              <td className="px-3 py-3.5 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                                <span
                                  className={
                                    trade.outcome === 'Profit'
                                      ? 'text-emerald-400'
                                      : trade.outcome === 'Loss'
                                      ? 'text-red-400'
                                      : 'text-neutral-300'
                                  }
                                >
                                  {formatMoney(trade.pnlUsd, currency, usdToIdrRate, true)}
                                </span>
                                <span className="ml-2 text-[11px] font-medium text-neutral-500">
                                  {trade.outcome}
                                </span>
                              </td>
                              <td
                                className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onEditTrade(trade)}
                                    aria-label={`Edit trade ${trade.pair}`}
                                    className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTrade(trade.id)}
                                    aria-label={`Hapus trade ${trade.pair}`}
                                    className="rounded-md p-1.5 text-neutral-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {expandedTradeId && (() => {
                  const found = filteredTrades.find((t) => t.id === expandedTradeId);
                  if (!found) return null;
                  return (
                    <div className="border-t border-neutral-800 bg-[#0e0e10] px-5 py-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="font-semibold text-white">
                            Setup: {found.setup} · Kondisi Emosi: {found.emotion}
                          </p>
                          <p className="text-neutral-400 max-w-3xl">
                            {found.notes || 'Tidak ada catatan evaluasi tambahan.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedTradeId(null)}
                          className="text-xs font-semibold text-orange-400 hover:underline"
                        >
                          Tutup Catatan
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-6 lg:grid-cols-2"
              >
                <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6">
                  <h3 className="font-display text-lg font-bold text-white">
                    Performa Berdasarkan Sesi Pasar
                  </h3>
                  <p className="mt-1 text-xs text-neutral-400">
                    Bandingkan disiplin eksekusi di sesi Asia, London, dan New York.
                  </p>

                  <div className="mt-6 divide-y divide-neutral-800">
                    {sessionBreakdown.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="font-display text-base font-bold text-white">
                            Sesi {item.label}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                            {item.trades} transaksi · Winrate {item.winrate}%
                          </p>
                        </div>
                        <p
                          className={`font-mono text-base font-bold tabular-nums ${
                            item.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatMoney(item.pnlUsd, currency, usdToIdrRate, true)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6">
                  <h3 className="font-display text-lg font-bold text-white">
                    Performa Berdasarkan Gaya Trading
                  </h3>
                  <p className="mt-1 text-xs text-neutral-400">
                    Evaluasi kecocokan waktu tahan posisi Anda terhadap hasil akhir.
                  </p>

                  <div className="mt-6 divide-y divide-neutral-800">
                    {styleBreakdown.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="font-display text-base font-bold text-white">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">
                            {item.trades} transaksi · Winrate {item.winrate}%
                          </p>
                        </div>
                        <p
                          className={`font-mono text-base font-bold tabular-nums ${
                            item.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatMoney(item.pnlUsd, currency, usdToIdrRate, true)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'calculator' && (
              <motion.div
                key="calculator"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12"
              >
                <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6 lg:col-span-7">
                  <h3 className="font-display text-lg font-bold text-white">
                    Kalkulator Ukuran Lot & Risiko
                  </h3>
                  <p className="mt-1 text-xs text-neutral-400">
                    Masukkan rencana entry Anda sebelum membuka posisi di MT4 atau MT5.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-neutral-400">
                        Instrumen / Pair
                      </span>
                      <select
                        value={calcPair}
                        onChange={(e) => {
                          const next = e.target.value;
                          setCalcPair(next);
                          if (next === 'XAUUSD') {
                            setCalcEntry(2730);
                            setCalcSl(2724);
                            setCalcTp(2745);
                          } else if (next.includes('JPY')) {
                            setCalcEntry(154.5);
                            setCalcSl(154.1);
                            setCalcTp(155.5);
                          } else {
                            setCalcEntry(1.085);
                            setCalcSl(1.0825);
                            setCalcTp(1.091);
                          }
                        }}
                        className="mt-1.5 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm font-mono font-medium text-white focus:border-orange-500 focus:outline-none"
                      >
                        {SUPPORTED_PAIRS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-neutral-400">
                        Saldo Akun (USD)
                      </span>
                      <input
                        type="number"
                        min={50}
                        step={100}
                        value={calcBalance}
                        onChange={(e) => setCalcBalance(Number(e.target.value) || 0)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm font-mono tabular-nums text-white focus:border-orange-500 focus:outline-none"
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-neutral-400">
                          Batas Risiko per Trade (%)
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-orange-400">
                          {calcRiskPct.toFixed(1)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={5}
                        step={0.25}
                        value={calcRiskPct}
                        onChange={(e) => setCalcRiskPct(Number(e.target.value))}
                        className="mt-2 w-full accent-orange-500"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-neutral-400">
                        Harga Entry
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={calcEntry}
                        onChange={(e) => setCalcEntry(Number(e.target.value) || 0)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm font-mono tabular-nums text-white focus:border-orange-500 focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-neutral-400">
                        Stop Loss (SL)
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={calcSl}
                        onChange={(e) => setCalcSl(Number(e.target.value) || 0)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm font-mono tabular-nums text-white focus:border-orange-500 focus:outline-none"
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="text-xs font-medium text-neutral-400">
                        Take Profit (TP)
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={calcTp}
                        onChange={(e) => setCalcTp(Number(e.target.value) || 0)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm font-mono tabular-nums text-white focus:border-orange-500 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-xl border border-orange-500/30 bg-[#141416] p-6 lg:col-span-5 text-white flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-medium text-neutral-400">
                      Rekomendasi Ukuran Posisi
                    </p>
                    <p className="mt-3 font-mono text-5xl font-bold tabular-nums tracking-tight text-white">
                      {calcResult.lotSize.toFixed(2)}{' '}
                      <span className="text-lg font-medium text-neutral-400">lot</span>
                    </p>
                    <p className="mt-2 font-mono text-xs tabular-nums text-orange-400">
                      Rasio Risk-Reward 1 : {calcResult.rr.toFixed(2)}
                    </p>
                  </div>

                  <div className="mt-8 divide-y divide-neutral-800 border-t border-neutral-800 text-sm">
                    <div className="flex items-center justify-between py-3">
                      <span className="text-neutral-400">Risiko Maksimal</span>
                      <span className="font-mono font-semibold tabular-nums text-red-400">
                        {formatMoney(calcResult.riskAmountUsd, currency, usdToIdrRate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <span className="text-neutral-400">Potensi Profit</span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-400">
                        {formatMoney(calcResult.rewardUsd, currency, usdToIdrRate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <span className="text-neutral-400">Jarak Stop Loss</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {calcResult.slPips.toFixed(1)} pips
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-3">
                      <span className="text-neutral-400">Jarak Take Profit</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {calcResult.tpPips.toFixed(1)} pips
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'probability' && (
              <motion.div
                key="probability"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 gap-6 lg:grid-cols-12"
              >
                <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6 lg:col-span-5 space-y-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Simulasi Probabilitas & Ekspektasi
                    </h3>
                    <p className="mt-1 text-xs text-neutral-400">
                      Uji bagaimana disiplin risk-reward dan winrate menggerakkan kurva saldo.
                    </p>
                  </div>

                  <label className="block">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-neutral-400">Winrate (%)</span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        {simWinrate}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      step={1}
                      value={simWinrate}
                      onChange={(e) => setSimWinrate(Number(e.target.value))}
                      className="mt-2 w-full accent-orange-500"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-neutral-400">Rasio Risk-Reward</span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        1 : {simRr.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={5}
                      step={0.1}
                      value={simRr}
                      onChange={(e) => setSimRr(Number(e.target.value))}
                      className="mt-2 w-full accent-orange-500"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-neutral-400">Risiko per Trade (%)</span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        {simRiskPct.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={4}
                      step={0.25}
                      value={simRiskPct}
                      onChange={(e) => setSimRiskPct(Number(e.target.value))}
                      className="mt-2 w-full accent-orange-500"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-neutral-400">Jumlah Transaksi</span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        {simTradesCount} trade
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={simTradesCount}
                      onChange={(e) => setSimTradesCount(Number(e.target.value))}
                      className="mt-2 w-full accent-orange-500"
                    />
                  </label>

                  <div className="border-t border-neutral-800 pt-4 text-xs space-y-1.5 text-neutral-400">
                    <p className="tabular-nums">
                      Titik impas (BEP winrate):{' '}
                      <strong className="font-mono text-white">
                        {simulation.breakevenWinrate.toFixed(1)}%
                      </strong>
                    </p>
                    <p className="tabular-nums">
                      Ekspektasi rata-rata per trade:{' '}
                      <strong
                        className={`font-mono ${
                          simulation.expectancyR >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {simulation.expectancyR >= 0 ? '+' : ''}
                        {simulation.expectancyR.toFixed(2)}R
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-[#111113] p-6 lg:col-span-7 flex flex-col justify-between">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-neutral-400">
                        Proyeksi Saldo Ekspektasi ({simTradesCount} Trade)
                      </p>
                      <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-white">
                        {formatMoney(simulation.finalExpected, currency, usdToIdrRate)}
                      </p>
                    </div>
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${
                        simulation.roiPct >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {simulation.roiPct >= 0 ? '+' : ''}
                      {simulation.roiPct.toFixed(1)}% proyeksi
                    </p>
                  </div>

                  {(() => {
                    const w = 640;
                    const h = 230;
                    const px = 20;
                    const py = 16;
                    const allVals = [
                      ...simulation.optimistic,
                      ...simulation.conservative,
                      ...simulation.expected,
                    ];
                    const minV = Math.min(...allVals);
                    const maxV = Math.max(...allVals, minV + 100);
                    const range = Math.max(100, maxV - minV);
                    const toPath = (arr: number[]) =>
                      arr
                        .map((v, i) => {
                          const x = px + (i / (arr.length - 1)) * (w - px * 2);
                          const y = py + (1 - (v - minV) / range) * (h - py * 2);
                          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                        })
                        .join(' ');

                    return (
                      <svg
                        viewBox={`0 0 ${w} ${h}`}
                        className="mt-6 h-[220px] w-full"
                        role="img"
                        aria-label="Grafik proyeksi simulasi saldo"
                      >
                        <path
                          d={toPath(simulation.optimistic)}
                          fill="none"
                          stroke="#34d399"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                        />
                        <path
                          d={toPath(simulation.conservative)}
                          fill="none"
                          stroke="#737373"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                        />
                        <path
                          d={toPath(simulation.expected)}
                          fill="none"
                          stroke="#f97316"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    );
                  })()}

                  <div className="mt-4 flex flex-wrap gap-6 text-xs text-neutral-400 tabular-nums">
                    <span>
                      Optimis (+0.25R):{' '}
                      <strong className="font-mono text-emerald-400">
                        {formatMoney(simulation.finalOptimistic, currency, usdToIdrRate)}
                      </strong>
                    </span>
                    <span>
                      Konservatif (-0.25R):{' '}
                      <strong className="font-mono text-neutral-200">
                        {formatMoney(simulation.finalConservative, currency, usdToIdrRate)}
                      </strong>
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
