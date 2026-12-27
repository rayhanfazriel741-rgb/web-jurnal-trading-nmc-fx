import { Fragment, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { CurrencyCode, TradeRecord, TradingAccount } from '../../types/trading';
import {
  computePortfolioStats,
  exportRowsToCsv,
  exportRowsToXlsx,
  formatAccountMoney,
  formatPips,
  formatShortDate,
} from '../../utils/format';

interface JournalPanelProps {
  account: TradingAccount;
  trades: TradeRecord[];
  currency: CurrencyCode;
  accountApproved: boolean;
  onAddTrade: () => void;
  onEditTrade: (trade: TradeRecord) => void;
  onDeleteTrade: (id: string) => void;
}

type StatusFilter = 'ALL' | 'WIN' | 'LOSS' | 'BE' | 'OPEN';

export function JournalPanel({
  account,
  trades,
  currency,
  accountApproved,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
}: JournalPanelProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [pairFilter, setPairFilter] = useState('ALL');
  const [dirFilter, setDirFilter] = useState<'ALL' | 'Buy' | 'Sell'>('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const uniquePairs = useMemo(
    () => Array.from(new Set(trades.map((t) => t.pair))).sort(),
    [trades]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...trades]
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .filter((t) => {
        if (statusFilter === 'WIN' && t.outcome !== 'Profit') return false;
        if (statusFilter === 'LOSS' && t.outcome !== 'Loss') return false;
        if (statusFilter === 'BE' && t.outcome !== 'BEP') return false;
        if (statusFilter === 'OPEN' && t.outcome !== 'Open') return false;
        if (pairFilter !== 'ALL' && t.pair !== pairFilter) return false;
        if (dirFilter !== 'ALL' && t.direction !== dirFilter) return false;
        if (q) {
          const hay = `${t.pair} ${t.setup} ${t.emotion} ${t.notes} ${t.session}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [trades, statusFilter, pairFilter, dirFilter, search]);

  const filterStats = useMemo(
    () => computePortfolioStats(filtered, account.startingBalance).stats,
    [filtered, account.startingBalance]
  );

  const toExportRows = () =>
    filtered.map((t) => ({
      Tanggal: t.date,
      Akun: account.name,
      Pair: t.pair,
      Arah: t.direction,
      Sesi: t.session,
      Gaya: t.style,
      Lot: t.lot,
      Entry: t.entryPrice,
      SL: t.stopLoss,
      TP: t.takeProfit,
      Exit: t.outcome === 'Open' ? 'OPEN' : t.exitPrice,
      Pips: t.pips,
      RR: t.riskReward,
      Status: t.outcome,
      [`Net_PL_${currency}`]: t.pnlUsd,
      Strategi: t.setup,
      Emosi: t.emotion,
      Catatan: t.notes,
    }));

  return (
    <div className="space-y-4">
      {/* Active Account Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-500/30 bg-orange-500/5 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold tracking-wide text-orange-500 uppercase">
            AKUN {account.tradingStyle}
          </span>
          <span className="text-neutral-500">·</span>
          <span className="font-semibold text-neutral-900 dark:text-white">
            {account.name} ({currency})
          </span>
          {account.mtAccountId && (
            <>
              <span className="text-neutral-500">·</span>
              <span className="font-mono text-neutral-500 dark:text-neutral-400">
                ID {account.mtAccountId} ({account.brokerName})
              </span>
            </>
          )}
        </div>
        <span className="font-mono font-bold tabular-nums text-neutral-700 dark:text-neutral-200">
          Modal: {formatAccountMoney(account.startingBalance, currency)}
        </span>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status segmented buttons */}
          <div className="flex items-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#090909] p-1">
            {(['ALL', 'WIN', 'LOSS', 'BE', 'OPEN'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  statusFilter === s
                    ? 'bg-orange-600 text-white'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {s === 'ALL' ? 'Semua' : s}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pair, setup, emosi, catatan..."
              className="h-9 w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] pl-8 pr-3 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Pair select */}
          <select
            value={pairFilter}
            onChange={(e) => setPairFilter(e.target.value)}
            className="h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
          >
            <option value="ALL">Semua Pair</option>
            {uniquePairs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Direction select */}
          <select
            value={dirFilter}
            onChange={(e) => setDirFilter(e.target.value as 'ALL' | 'Buy' | 'Sell')}
            className="h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
          >
            <option value="ALL">Buy &amp; Sell</option>
            <option value="Buy">Buy saja</option>
            <option value="Sell">Sell saja</option>
          </select>

          {/* Export buttons */}
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportRowsToXlsx(
                toExportRows(),
                account.name,
                `nmc-fx-jurnal-${account.name.toLowerCase().replace(/\s+/g, '-')}`
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-600/10 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600/20 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportRowsToCsv(
                toExportRows(),
                `nmc-fx-jurnal-${account.name.toLowerCase().replace(/\s+/g, '-')}`
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>

        {/* Summary line */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-neutral-200 dark:border-neutral-800 pt-3 text-xs text-neutral-500 dark:text-neutral-400">
          <span>
            Menampilkan <strong className="text-neutral-900 dark:text-white">{filtered.length}</strong> transaksi
          </span>
          <span>
            Net P/L Filter:{' '}
            <strong
              className={`font-mono tabular-nums ${
                filterStats.netPnl >= 0 ? 'text-emerald-500' : 'text-red-500'
              }`}
            >
              {formatAccountMoney(filterStats.netPnl, currency, true)}
            </strong>
          </span>
          <span>
            Winrate Filter:{' '}
            <strong className="font-mono tabular-nums text-orange-500">
              {filterStats.winrate.toFixed(1)}%
            </strong>{' '}
            ({filterStats.wins}W / {filterStats.losses}L / {filterStats.breakeven}BE)
          </span>
          <span>
            Total Pips:{' '}
            <strong className="font-mono tabular-nums text-neutral-900 dark:text-white">
              {formatPips(filterStats.totalPips)}
            </strong>
          </span>
          <span>
            Max Beruntun:{' '}
            <strong className="font-mono tabular-nums text-emerald-500">
              {filterStats.maxWinStreak}W
            </strong>{' '}
            /{' '}
            <strong className="font-mono tabular-nums text-red-500">
              {filterStats.maxLossStreak}L
            </strong>
          </span>
        </div>
      </div>

      {/* Table / Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] px-6 py-16 text-center">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Tidak ada transaksi yang cocok dengan filter.
          </p>
          <button
            type="button"
            disabled={!accountApproved}
            onClick={onAddTrade}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Catat Trade Baru</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0d0d0f] text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Pair</th>
                  <th className="px-4 py-3 font-medium">Arah</th>
                  <th className="px-4 py-3 font-medium">Sesi</th>
                  <th className="px-4 py-3 font-medium">Lot</th>
                  <th className="px-4 py-3 font-medium">Entry / Exit</th>
                  <th className="px-4 py-3 font-medium">Pips</th>
                  <th className="px-4 py-3 font-medium">RR</th>
                  <th className="px-4 py-3 font-medium">Strategi / Emosi</th>
                  <th className="px-4 py-3 text-right font-medium">Net P/L</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/70">
                {filtered.map((t) => {
                  const isOpen = t.outcome === 'Open';
                  const expanded = expandedId === t.id;
                  return (
                    <Fragment key={t.id}>
                      <tr
                        onClick={() => setExpandedId(expanded ? null : t.id)}
                        className="cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-neutral-600 dark:text-neutral-300">
                          {formatShortDate(t.date)}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-neutral-900 dark:text-white">
                          {t.pair}
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold ${
                            t.direction === 'Buy' ? 'text-emerald-500' : 'text-red-500'
                          }`}
                        >
                          {t.direction}
                        </td>
                        <td className="px-4 py-3 text-neutral-500 dark:text-neutral-400">
                          {t.session}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                          {t.lot.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap text-neutral-600 dark:text-neutral-300">
                          {t.entryPrice} → {isOpen ? 'OPEN' : t.exitPrice}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                          {isOpen ? '—' : formatPips(t.pips)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-orange-500">
                          1:{t.riskReward.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 max-w-[180px] truncate text-neutral-600 dark:text-neutral-300">
                          {t.setup}
                          <span className="ml-1.5 text-neutral-400">· {t.emotion}</span>
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                            isOpen
                              ? 'text-sky-500'
                              : t.pnlUsd > 0
                              ? 'text-emerald-500'
                              : t.pnlUsd < 0
                              ? 'text-red-500'
                              : 'text-neutral-400'
                          }`}
                        >
                          {isOpen ? 'OPEN' : formatAccountMoney(t.pnlUsd, currency, true)}
                        </td>
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Edit trade"
                              onClick={() => onEditTrade(t)}
                              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-orange-500"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Hapus trade"
                              onClick={() => onDeleteTrade(t.id)}
                              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-red-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr key={`${t.id}-notes`} className="bg-neutral-50 dark:bg-[#0b0b0d]">
                          <td colSpan={11} className="px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                            <span className="font-semibold text-orange-500">SL:</span> {t.stopLoss} ·{' '}
                            <span className="font-semibold text-orange-500">TP:</span> {t.takeProfit} ·{' '}
                            <span className="font-semibold text-orange-500">Gaya:</span> {t.style} ·{' '}
                            <span className="font-semibold text-orange-500">Catatan:</span>{' '}
                            {t.notes || 'Tidak ada catatan tambahan.'}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
