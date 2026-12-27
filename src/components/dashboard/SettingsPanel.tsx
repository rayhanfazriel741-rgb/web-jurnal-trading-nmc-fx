import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import type { UserProfile } from '../../lib/firestoreService';
import type { CurrencyCode, TradeRecord, TradingAccount } from '../../types/trading';
import { computePortfolioStats, formatAccountMoney } from '../../utils/format';

interface SettingsPanelProps {
  profile: UserProfile;
  accounts: TradingAccount[];
  allTrades: TradeRecord[];
  activeAccountId: string;
  onSelectAccount: (id: string) => void;
  onAddAccount: () => void;
  onEditAccount: (account: TradingAccount) => void;
  onDeleteAccount: (accountId: string) => void;
  onSaveProfile: (updates: {
    displayName: string;
    preferredCurrency: CurrencyCode;
  }) => Promise<void>;
  onSignOut: () => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'IDR', 'IDC', 'CENT'];

export function SettingsPanel({
  profile,
  accounts,
  allTrades,
  activeAccountId,
  onSelectAccount,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onSaveProfile,
  onSignOut,
}: SettingsPanelProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(profile.preferredCurrency);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setDefaultCurrency(profile.preferredCurrency);
  }, [profile.displayName, profile.preferredCurrency]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || profile.displayName,
        preferredCurrency: defaultCurrency,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Account List */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
              Daftar Akun Trading ({accounts.length})
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Setiap penambahan akun trading baru wajib melewati verifikasi admin.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Akun Trading</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {accounts.map((acc) => {
            const accTrades = allTrades.filter((t) => t.accountId === acc.id);
            const accStats = computePortfolioStats(accTrades, acc.startingBalance).stats;
            const isActive = acc.id === activeAccountId;
            const statusText =
              acc.approvalStatus === 'approved'
                ? 'SUDAH ACC'
                : acc.approvalStatus === 'rejected'
                ? 'DITOLAK'
                : 'MENUNGGU ACC';
            const statusClass =
              acc.approvalStatus === 'approved'
                ? 'text-emerald-500'
                : acc.approvalStatus === 'rejected'
                ? 'text-red-500'
                : 'text-orange-500';

            return (
              <div
                key={acc.id}
                onClick={() => onSelectAccount(acc.id)}
                className={`cursor-pointer rounded-xl border p-5 transition-colors ${
                  isActive
                    ? 'border-orange-500 bg-orange-500/5'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#090909] hover:border-neutral-400 dark:hover:border-neutral-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-neutral-900 dark:text-white">
                        {acc.name}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-orange-500">
                        {acc.currency}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      • Akun {acc.tradingStyle} · {acc.brokerName} ({acc.mtAccountId})
                    </p>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      aria-label="Edit akun"
                      onClick={() => onEditAccount(acc)}
                      className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 hover:text-orange-500"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        aria-label="Hapus akun"
                        onClick={() => onDeleteAccount(acc.id)}
                        className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className={`mt-3 font-mono text-[11px] font-bold tracking-wide ${statusClass}`}>
                  {statusText}
                </p>
                {acc.approvalNote && (
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Catatan Admin: {acc.approvalNote}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-neutral-200 dark:border-neutral-800 pt-3 text-xs">
                  <div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Modal Awal</p>
                    <p className="font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                      {formatAccountMoney(acc.startingBalance, acc.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Net P/L · WR {accStats.winrate.toFixed(0)}%
                    </p>
                    <p
                      className={`font-mono font-bold tabular-nums ${
                        accStats.netPnl >= 0 ? 'text-emerald-500' : 'text-red-500'
                      }`}
                    >
                      {formatAccountMoney(accStats.netPnl, acc.currency, true)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Member Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 space-y-5"
      >
        <div>
          <h3 className="font-display text-base font-bold text-neutral-900 dark:text-white">
            Profil Member
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Atur nama tampilan dan mata uang default saat membuat akun trading baru.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Nama Tampilan Trader
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              required
              className="mt-1.5 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Email Akun (Pribadi)
            </span>
            <input
              type="email"
              value={profile.email}
              disabled
              className="mt-1.5 h-10 w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 px-3 text-sm text-neutral-500 cursor-not-allowed"
            />
          </label>
        </div>

        <div>
          <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Mata Uang Default Akun Baru
          </span>
          <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#090909] p-1">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDefaultCurrency(c)}
                className={`h-9 rounded-md text-xs font-bold transition-colors ${
                  defaultCurrency === c
                    ? 'bg-orange-600 text-white'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* Session / Sign out */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6">
        <div>
          <h3 className="font-display text-sm font-bold text-neutral-900 dark:text-white">
            Sesi Akun Member
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Keluar dari perangkat ini. Semua akun dan jurnal Anda tetap tersimpan di cloud.
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );
}
