import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SUPPORTED_PAIRS, calculateTradeMetrics } from '../data/seedTrades';
import type {
  CurrencyCode,
  MarketSession,
  TradeDirection,
  TradeRecord,
  TradingStyle,
} from '../types/trading';
import { formatAccountMoney, formatPips } from '../utils/format';

interface TradeModalProps {
  open: boolean;
  accountId: string;
  accountName: string;
  defaultStyle: TradingStyle;
  editingTrade: TradeRecord | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (trade: TradeRecord) => void;
}

export function TradeModal({
  open,
  accountId,
  accountName,
  defaultStyle,
  editingTrade,
  currency,
  onClose,
  onSave,
}: TradeModalProps) {
  const [date, setDate] = useState('2026-12-26');
  const [pair, setPair] = useState('XAUUSD');
  const [direction, setDirection] = useState<TradeDirection>('Buy');
  const [session, setSession] = useState<MarketSession>('New York');
  const [style, setStyle] = useState<TradingStyle>(defaultStyle);
  const [statusMode, setStatusMode] = useState<'Closed' | 'Open'>('Closed');
  const [lot, setLot] = useState('0.10');
  const [entryPrice, setEntryPrice] = useState('2730.0');
  const [stopLoss, setStopLoss] = useState('2724.0');
  const [takeProfit, setTakeProfit] = useState('2745.0');
  const [exitPrice, setExitPrice] = useState('2742.0');
  const [manualPnl, setManualPnl] = useState('');
  const [setup, setSetup] = useState('Break of Structure + Retest');
  const [emotion, setEmotion] = useState('Tenang');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTrade) {
      setDate(editingTrade.date);
      setPair(editingTrade.pair);
      setDirection(editingTrade.direction);
      setSession(editingTrade.session);
      setStyle(editingTrade.style);
      setStatusMode(editingTrade.outcome === 'Open' ? 'Open' : 'Closed');
      setLot(String(editingTrade.lot));
      setEntryPrice(String(editingTrade.entryPrice));
      setStopLoss(String(editingTrade.stopLoss));
      setTakeProfit(String(editingTrade.takeProfit));
      setExitPrice(editingTrade.outcome === 'Open' ? '' : String(editingTrade.exitPrice));
      setManualPnl(editingTrade.outcome === 'Open' ? '' : String(editingTrade.pnlUsd));
      setSetup(editingTrade.setup);
      setEmotion(editingTrade.emotion);
      setNotes(editingTrade.notes);
    } else {
      setDate(new Date().toISOString().slice(0, 10));
      setPair('XAUUSD');
      setDirection('Buy');
      setSession('New York');
      setStyle(defaultStyle);
      setStatusMode('Closed');
      setLot('0.10');
      setEntryPrice('2730.0');
      setStopLoss('2724.0');
      setTakeProfit('2745.0');
      setExitPrice('2742.0');
      setManualPnl('');
      setSetup('Break of Structure + Retest');
      setEmotion('Tenang');
      setNotes('');
    }
  }, [open, editingTrade, defaultStyle]);

  const preview = useMemo(() => {
    const calc = calculateTradeMetrics({
      pair,
      direction,
      lot: Number(lot) || 0,
      entryPrice: Number(entryPrice) || 0,
      stopLoss: Number(stopLoss) || 0,
      takeProfit: Number(takeProfit) || 0,
      exitPrice: Number(exitPrice) || 0,
      isOpen: statusMode === 'Open',
    });

    if (statusMode !== 'Open' && manualPnl.trim() !== '' && Number.isFinite(Number(manualPnl))) {
      const override = Math.round(Number(manualPnl) * 100) / 100;
      return {
        ...calc,
        pnlUsd: override,
        outcome: (override > 0.01 ? 'Profit' : override < -0.01 ? 'Loss' : 'BEP') as
          | 'Profit'
          | 'Loss'
          | 'BEP'
          | 'Open',
      };
    }

    return calc;
  }, [pair, direction, lot, entryPrice, stopLoss, takeProfit, exitPrice, statusMode, manualPnl]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numLot = Number(lot);
    const numEntry = Number(entryPrice);
    const numSl = Number(stopLoss);
    const numTp = Number(takeProfit);
    const numExit = statusMode === 'Open' ? 0 : Number(exitPrice);

    if (!numLot || numLot <= 0 || !numEntry) {
      setError('Pastikan lot dan harga entry terisi dengan benar.');
      return;
    }
    if (statusMode === 'Closed' && !numExit) {
      setError('Masukkan harga exit atau ubah status posisi menjadi OPEN.');
      return;
    }

    onSave({
      id: editingTrade?.id ?? `nmc-${Date.now()}`,
      accountId: editingTrade?.accountId || accountId,
      date,
      pair,
      direction,
      session,
      style,
      lot: numLot,
      entryPrice: numEntry,
      stopLoss: numSl || 0,
      takeProfit: numTp || 0,
      exitPrice: numExit,
      pips: preview.pips,
      riskReward: preview.riskReward,
      pnlUsd: preview.pnlUsd,
      outcome: preview.outcome,
      setup: setup.trim() || 'Setup Manual',
      emotion: emotion.trim() || 'Netral',
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trade-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 sm:p-7 text-neutral-900 dark:text-neutral-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div>
                <h2
                  id="trade-modal-title"
                  className="font-display text-xl font-bold text-neutral-900 dark:text-white"
                >
                  {editingTrade ? 'Edit Transaksi' : 'Catat Trade Baru'}
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  Akun: <span className="font-semibold text-orange-500">{accountName}</span> ({currency})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Closed vs Open toggle */}
              <div className="flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#090909] p-1 w-fit">
                {(['Closed', 'Open'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setStatusMode(mode)}
                    className={`rounded-md px-4 py-1.5 text-xs font-bold transition-colors ${
                      statusMode === mode
                        ? mode === 'Open'
                          ? 'bg-sky-600 text-white'
                          : 'bg-orange-600 text-white'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {mode === 'Closed' ? 'Sudah Close (WIN/LOSS/BE)' : 'Posisi OPEN (Floating)'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Tanggal</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Pair</span>
                  <select
                    value={pair}
                    onChange={(e) => setPair(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono font-semibold text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  >
                    {SUPPORTED_PAIRS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block col-span-2 sm:col-span-1">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Arah</span>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#090909] p-1">
                    {(['Buy', 'Sell'] as TradeDirection[]).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setDirection(dir)}
                        className={`h-7 rounded-md text-xs font-semibold transition-colors ${
                          direction === dir
                            ? dir === 'Buy'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-red-600 text-white'
                            : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Sesi Pasar</span>
                  <select
                    value={session}
                    onChange={(e) => setSession(e.target.value as MarketSession)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Asia">Asia</option>
                    <option value="London">London</option>
                    <option value="New York">New York</option>
                    <option value="Overlap">Overlap (LDN–NY)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Gaya Trading</span>
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value as TradingStyle)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Scalping">Scalping</option>
                    <option value="Intraday">Intraday</option>
                    <option value="Swing">Swing</option>
                  </select>
                </label>

                <label className="block col-span-2 sm:col-span-1">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Ukuran Lot</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={lot}
                    onChange={(e) => setLot(e.target.value)}
                    required
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Harga Entry</span>
                  <input
                    type="number"
                    step="any"
                    value={entryPrice}
                    onChange={(e) => setEntryPrice(e.target.value)}
                    required
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Stop Loss</span>
                  <input
                    type="number"
                    step="any"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Take Profit</span>
                  <input
                    type="number"
                    step="any"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Harga Exit {statusMode === 'Open' ? '(Opsional)' : ''}
                  </span>
                  <input
                    type="number"
                    step="any"
                    disabled={statusMode === 'Open'}
                    value={exitPrice}
                    onChange={(e) => setExitPrice(e.target.value)}
                    required={statusMode === 'Closed'}
                    placeholder={statusMode === 'Open' ? 'Masih Open' : ''}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white disabled:opacity-50 focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              {statusMode === 'Closed' && (
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Override Net P/L ({currency}) — opsional, kosongkan untuk hitung otomatis
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={manualPnl}
                    onChange={(e) => setManualPnl(e.target.value)}
                    placeholder={`Otomatis berdasarkan pips (${currency})`}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs font-mono tabular-nums text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#090909] px-4 py-3">
                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400">Pips</span>
                    <p className="font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                      {statusMode === 'Open' ? '—' : formatPips(preview.pips)}
                    </p>
                  </div>
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400">Risk-Reward</span>
                    <p className="font-mono font-bold tabular-nums text-orange-500">
                      1:{preview.riskReward.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Status ({preview.outcome})
                  </span>
                  <p
                    className={`font-mono text-base font-bold tabular-nums ${
                      preview.outcome === 'Profit'
                        ? 'text-emerald-500'
                        : preview.outcome === 'Loss'
                        ? 'text-red-500'
                        : preview.outcome === 'Open'
                        ? 'text-sky-500'
                        : 'text-neutral-600 dark:text-neutral-200'
                    }`}
                  >
                    {preview.outcome === 'Open'
                      ? 'OPEN'
                      : formatAccountMoney(preview.pnlUsd, currency, true)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Setup / Strategi
                  </span>
                  <input
                    type="text"
                    value={setup}
                    onChange={(e) => setSetup(e.target.value)}
                    placeholder="Contoh: Liquidity Sweep + MSS"
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Kondisi Emosi
                  </span>
                  <select
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Tenang">Tenang</option>
                    <option value="Fokus">Fokus</option>
                    <option value="Disiplin">Disiplin</option>
                    <option value="Sabar">Sabar</option>
                    <option value="Netral">Netral</option>
                    <option value="Terburu-buru">Terburu-buru</option>
                    <option value="FOMO">FOMO</option>
                    <option value="Revenge">Revenge</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Catatan Evaluasi
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Apa yang sudah berjalan sesuai rencana dan apa yang perlu diperbaiki?"
                  className="mt-1 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 py-2 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:border-orange-500 focus:outline-none resize-none"
                />
              </label>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-500">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange-600 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition-colors"
                >
                  {editingTrade ? 'Simpan Perubahan' : 'Simpan Trade'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
