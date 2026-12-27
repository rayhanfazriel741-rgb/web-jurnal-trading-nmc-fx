import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import type { CurrencyCode, TradingAccount, TradingStyle } from '../../types/trading';

interface AccountModalProps {
  open: boolean;
  editingAccount: TradingAccount | null;
  defaultCurrency: CurrencyCode;
  isAdmin: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    mtAccountId: string;
    brokerName: string;
    tradingStyle: TradingStyle;
    currency: CurrencyCode;
    startingBalance: number;
    notes: string;
  }) => Promise<void>;
  onUpdate: (
    accountId: string,
    payload: {
      name: string;
      tradingStyle: TradingStyle;
      notes: string;
      resubmitVerification?: {
        mtAccountId: string;
        brokerName: string;
        currency: CurrencyCode;
        startingBalance: number;
      };
    }
  ) => Promise<void>;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'IDR', 'IDC', 'CENT'];
const STYLES: TradingStyle[] = ['Scalping', 'Intraday', 'Swing'];

export function AccountModal({
  open,
  editingAccount,
  defaultCurrency,
  isAdmin,
  onClose,
  onCreate,
  onUpdate,
}: AccountModalProps) {
  const [name, setName] = useState('');
  const [mtAccountId, setMtAccountId] = useState('');
  const [brokerName, setBrokerName] = useState('');
  const [tradingStyle, setTradingStyle] = useState<TradingStyle>('Intraday');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [startingBalance, setStartingBalance] = useState('1000');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingAccount) {
      setName(editingAccount.name);
      setMtAccountId(editingAccount.mtAccountId);
      setBrokerName(editingAccount.brokerName);
      setTradingStyle(editingAccount.tradingStyle);
      setCurrency(editingAccount.currency);
      setStartingBalance(String(editingAccount.startingBalance));
      setNotes(editingAccount.notes);
    } else {
      setName('');
      setMtAccountId('');
      setBrokerName('');
      setTradingStyle('Intraday');
      setCurrency(defaultCurrency);
      setStartingBalance(defaultCurrency === 'IDR' || defaultCurrency === 'IDC' ? '1000000' : '1000');
      setNotes('');
    }
  }, [open, editingAccount, defaultCurrency]);

  const identityChanged =
    editingAccount &&
    (mtAccountId.trim() !== editingAccount.mtAccountId ||
      brokerName.trim() !== editingAccount.brokerName ||
      currency !== editingAccount.currency ||
      Number(startingBalance) !== editingAccount.startingBalance ||
      editingAccount.approvalStatus === 'rejected');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const bal = Number(startingBalance);
    if (!name.trim() || !mtAccountId.trim() || !brokerName.trim()) {
      setError('Nama akun, ID MT4/MT5, dan Nama Broker wajib diisi.');
      return;
    }
    if (!Number.isFinite(bal) || bal < 10) {
      setError('Modal awal minimal 10.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (editingAccount) {
        await onUpdate(editingAccount.id, {
          name: name.trim(),
          tradingStyle,
          notes: notes.trim(),
          resubmitVerification: identityChanged
            ? {
                mtAccountId: mtAccountId.trim(),
                brokerName: brokerName.trim(),
                currency,
                startingBalance: bal,
              }
            : undefined,
        });
      } else {
        await onCreate({
          name: name.trim(),
          mtAccountId: mtAccountId.trim(),
          brokerName: brokerName.trim(),
          tradingStyle,
          currency,
          startingBalance: bal,
          notes: notes.trim(),
        });
      }
      onClose();
    } catch {
      setError('Gagal menyimpan akun trading. Silakan coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 text-neutral-900 dark:text-neutral-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div>
                <h2
                  id="account-modal-title"
                  className="font-display text-lg font-bold text-neutral-900 dark:text-white"
                >
                  {editingAccount ? 'Edit Akun Trading' : 'Tambah Akun Trading Baru'}
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  Kelola multi akun (Scalping / Intraday / Swing, USD / IDR / IDC / CENT).
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal akun"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isAdmin && (!editingAccount || identityChanged) && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3.5 py-2.5 text-xs text-orange-600 dark:text-orange-300">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {editingAccount
                    ? 'Mengubah ID MT4/MT5, Broker, Mata Uang, atau Modal akan mengirim ulang akun ini untuk verifikasi admin.'
                    : 'Setiap penambahan akun trading baru akan berstatus MENUNGGU ACC sampai diverifikasi oleh admin NMC FX.'}
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Nama Akun <span className="text-orange-500">*</span>
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Akun Scalping Juno"
                  required
                  maxLength={80}
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    ID MT4 / MT5 <span className="text-orange-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={mtAccountId}
                    onChange={(e) => setMtAccountId(e.target.value)}
                    placeholder="50129384"
                    required
                    maxLength={60}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Nama Broker <span className="text-orange-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={brokerName}
                    onChange={(e) => setBrokerName(e.target.value)}
                    placeholder="Juno / Exness / XM"
                    required
                    maxLength={80}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Gaya Trading
                  </span>
                  <select
                    value={tradingStyle}
                    onChange={(e) => setTradingStyle(e.target.value as TradingStyle)}
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  >
                    {STYLES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Modal Awal
                  </span>
                  <input
                    type="number"
                    min="10"
                    step="any"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(e.target.value)}
                    required
                    className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 font-mono tabular-nums text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Mata Uang Akun
                </span>
                <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#090909] p-1">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={`h-8 rounded-md text-xs font-bold transition-colors ${
                        currency === c
                          ? 'bg-orange-600 text-white'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Catatan Akun (Opsional)
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Server MT5-Live2, fokus XAUUSD sesi New York"
                  className="mt-1 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 py-2 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none resize-none"
                />
              </label>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-500">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60 transition-colors"
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingAccount
                    ? identityChanged
                      ? 'Simpan & Ajukan Ulang'
                      : 'Simpan Perubahan'
                    : 'Ajukan Akun Baru'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
