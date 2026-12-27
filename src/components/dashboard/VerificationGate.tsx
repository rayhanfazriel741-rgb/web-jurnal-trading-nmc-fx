import { useState, type FormEvent } from 'react';
import { Clock, LogOut, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ASSET_IMAGES } from '../../data/seedTrades';
import type { UserProfile } from '../../lib/firestoreService';
import type { CurrencyCode, TradingAccount, TradingStyle } from '../../types/trading';
import { SafeImage } from '../MotionPrimitives';

interface VerificationGateProps {
  profile: UserProfile;
  initialAccount: TradingAccount | null;
  submitting: boolean;
  onSubmitVerification: (payload: {
    displayName: string;
    accountName: string;
    mtAccountId: string;
    brokerName: string;
    tradingStyle: TradingStyle;
    currency: CurrencyCode;
    startingBalance: number;
    notes: string;
  }) => Promise<void>;
  onRefreshStatus: () => void;
  onSignOut: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'IDR', 'IDC', 'CENT'];
const STYLES: TradingStyle[] = ['Scalping', 'Intraday', 'Swing'];

export function VerificationGate({
  profile,
  initialAccount,
  submitting,
  onSubmitVerification,
  onRefreshStatus,
  onSignOut,
}: VerificationGateProps) {
  const hasSubmitted = Boolean(profile.mtAccountId && profile.brokerName) || Boolean(initialAccount);
  const isRejected = profile.approvalStatus === 'rejected' || initialAccount?.approvalStatus === 'rejected';
  const rejectionNote = initialAccount?.approvalNote || profile.approvalNote;

  const [editing, setEditing] = useState(!hasSubmitted || isRejected);
  const [displayName, setDisplayName] = useState(profile.displayName || 'Member NMC FX');
  const [accountName, setAccountName] = useState(initialAccount?.name || 'Akun Utama');
  const [mtAccountId, setMtAccountId] = useState(initialAccount?.mtAccountId || profile.mtAccountId || '');
  const [brokerName, setBrokerName] = useState(initialAccount?.brokerName || profile.brokerName || '');
  const [tradingStyle, setTradingStyle] = useState<TradingStyle>(initialAccount?.tradingStyle || 'Intraday');
  const [currency, setCurrency] = useState<CurrencyCode>(initialAccount?.currency || profile.preferredCurrency || 'USD');
  const [startingBalance, setStartingBalance] = useState(
    String(initialAccount?.startingBalance || profile.startingBalanceUsd || 1000)
  );
  const [notes, setNotes] = useState(initialAccount?.notes || '');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mtAccountId.trim() || !brokerName.trim() || !accountName.trim()) {
      setFormError('ID Akun MT4/MT5, Nama Broker, dan Nama Akun wajib diisi.');
      return;
    }
    const bal = Number(startingBalance);
    if (!Number.isFinite(bal) || bal < 10) {
      setFormError('Modal awal minimal 10 sesuai mata uang yang dipilih.');
      return;
    }
    setFormError('');
    await onSubmitVerification({
      displayName: displayName.trim() || profile.displayName,
      accountName: accountName.trim(),
      mtAccountId: mtAccountId.trim(),
      brokerName: brokerName.trim(),
      tradingStyle,
      currency,
      startingBalance: bal,
      notes: notes.trim(),
    });
    setEditing(false);
  };

  return (
    <div className="min-h-screen bg-[#090909] text-neutral-100 flex flex-col">
      <header className="border-b border-neutral-800/80 bg-[#0d0d0f]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={ASSET_IMAGES.emblem}
              alt="Logo NMC FX"
              fallbackLabel="FX"
              className="h-8 w-8 rounded-lg border border-neutral-800 bg-black object-contain p-0.5"
            />
            <span className="font-display text-base font-extrabold tracking-tight text-white">
              NMC <span className="text-orange-500">FX</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-2xl space-y-6">
          {/* Status Banner */}
          {hasSubmitted && !editing ? (
            <div className="rounded-2xl border border-orange-500/30 bg-[#111113] p-6 sm:p-8 shadow-2xl">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                  {isRejected ? <ShieldAlert className="h-6 w-6 text-red-400" /> : <Clock className="h-6 w-6" />}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-orange-400">
                    {isRejected ? 'Pengajuan Ditolak' : 'Menunggu Verifikasi Admin NMC FX'}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
                    {isRejected
                      ? 'Perbaiki Data Akun Anda'
                      : 'Akun Anda Sedang Dicek Admin'}
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                    {isRejected
                      ? 'Admin belum dapat menyetujui pengajuan Anda. Silakan periksa catatan di bawah dan kirim ulang data akun MT4/MT5 yang valid.'
                      : 'Terima kasih telah mendaftar! Admin NMC FX sedang memverifikasi ID MT4/MT5 dan broker Anda. Dashboard jurnal akan terbuka otomatis begitu admin menekan ACC Jurnal.'}
                  </p>
                  {rejectionNote && (
                    <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                      <span className="font-bold">Catatan Admin:</span> {rejectionNote}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-neutral-800 bg-[#090909] p-4 sm:grid-cols-4 text-xs">
                <div>
                  <span className="text-neutral-500">ID MT4/MT5</span>
                  <p className="mt-1 font-mono font-bold text-white">{mtAccountId}</p>
                </div>
                <div>
                  <span className="text-neutral-500">Broker</span>
                  <p className="mt-1 font-semibold text-white">{brokerName}</p>
                </div>
                <div>
                  <span className="text-neutral-500">Gaya / Mata Uang</span>
                  <p className="mt-1 font-semibold text-orange-400">
                    {tradingStyle} · {currency}
                  </p>
                </div>
                <div>
                  <span className="text-neutral-500">Modal Awal</span>
                  <p className="mt-1 font-mono font-bold tabular-nums text-white">
                    {Number(startingBalance).toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-lg border border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
                >
                  Perbarui Data Akun
                </button>
                <button
                  type="button"
                  onClick={onRefreshStatus}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Muat Ulang Status</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-800 bg-[#111113] p-6 sm:p-8 shadow-2xl">
              <div className="flex items-start gap-4 border-b border-neutral-800 pb-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-orange-400">Verifikasi Member Baru</p>
                  <h1 className="mt-0.5 font-display text-2xl font-extrabold text-white">
                    Daftarkan Akun Trading Awal
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-neutral-400">
                    Masukkan ID MT4/MT5 dan nama broker Anda. Admin akan memverifikasi terlebih dahulu sebelum panel jurnal terbuka penuh.
                  </p>
                </div>
              </div>

              {isRejected && rejectionNote && (
                <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                  <span className="font-bold">Catatan Penolakan Admin:</span> {rejectionNote}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">Nama Tampilan Trader</span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                      maxLength={80}
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">Email Google</span>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-400 cursor-not-allowed"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">
                      ID Akun MT4 / MT5 <span className="text-orange-500">*</span>
                    </span>
                    <input
                      type="text"
                      value={mtAccountId}
                      onChange={(e) => setMtAccountId(e.target.value)}
                      placeholder="Contoh: 50129384"
                      required
                      maxLength={60}
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 font-mono text-sm text-white placeholder:text-neutral-600 focus:border-orange-500 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">
                      Nama Broker <span className="text-orange-500">*</span>
                    </span>
                    <input
                      type="text"
                      value={brokerName}
                      onChange={(e) => setBrokerName(e.target.value)}
                      placeholder="Contoh: Juno, Exness, XM"
                      required
                      maxLength={80}
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm text-white placeholder:text-neutral-600 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">Label Akun</span>
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      placeholder="Akun Utama"
                      required
                      maxLength={80}
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">Gaya Trading</span>
                    <select
                      value={tradingStyle}
                      onChange={(e) => setTradingStyle(e.target.value as TradingStyle)}
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                    >
                      {STYLES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-neutral-400">Modal Awal</span>
                    <input
                      type="number"
                      min="10"
                      step="any"
                      value={startingBalance}
                      onChange={(e) => setStartingBalance(e.target.value)}
                      required
                      className="mt-1 h-10 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 font-mono tabular-nums text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-xs font-medium text-neutral-400">Mata Uang Akun</span>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5 rounded-lg border border-neutral-800 bg-[#090909] p-1">
                    {CURRENCIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCurrency(c)}
                        className={`h-9 rounded-md text-xs font-bold transition-colors ${
                          currency === c
                            ? 'bg-orange-600 text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-neutral-400">Catatan Tambahan (Opsional)</span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Server MT5-Live2 / akun affiliate NMC FX"
                    className="mt-1 w-full rounded-lg border border-neutral-700 bg-[#090909] px-3 py-2 text-xs text-white placeholder:text-neutral-600 focus:border-orange-500 focus:outline-none resize-none"
                  />
                </label>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-400">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  {hasSubmitted && (
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="rounded-lg border border-neutral-700 px-4 py-2.5 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 transition-colors"
                    >
                      Batal
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-orange-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Mengirim pengajuan...' : 'Kirim untuk Verifikasi Admin'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
