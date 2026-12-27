import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calculator,
  Clock,
  LayoutGrid,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { ASSET_IMAGES } from '../../data/seedTrades';
import type { UserProfile } from '../../lib/firestoreService';
import type { DashboardTab, TradingAccount } from '../../types/trading';
import { formatAccountMoney } from '../../utils/format';
import { SafeImage } from '../MotionPrimitives';

interface DashboardShellProps {
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  profile: UserProfile;
  accounts: TradingAccount[];
  activeAccount: TradingAccount;
  currentBalance: number;
  isAdmin: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSelectAccount: (id: string) => void;
  onAddAccount: () => void;
  onAddTrade: () => void;
  children: ReactNode;
}

const TAB_META: Record<DashboardTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Ringkasan Performa',
    subtitle: 'Pantau saldo terkini, winrate, kurva equity, dan performa pair.',
  },
  journal: {
    title: 'Log Jurnal Trading',
    subtitle: 'Filter hasil trade, tinjau catatan evaluasi, dan ekspor laporan.',
  },
  analytics: {
    title: 'Analitik & Kalender P/L',
    subtitle: 'Analisis profit/loss harian, pair, strategi, emosi, dan sesi market.',
  },
  probability: {
    title: 'Analisis & Simulator Probabilitas',
    subtitle: 'Uji skenario target profit, rentang ±1 SD, serta risiko streak.',
  },
  calculator: {
    title: 'Kalkulator Lot & Simulasi',
    subtitle: 'Hitung ukuran lot ideal dan proyeksi expectancy jangka panjang.',
  },
  settings: {
    title: 'Akun Trading & Pengaturan',
    subtitle: 'Kelola multi akun (Scalping/Swing, USD/IDR/IDC/CENT) dan catatan tiap akun.',
  },
  admin: {
    title: 'Mode Admin NMC FX',
    subtitle: 'Pantau ID akun MT4/MT5, broker, tipe akun, dan modal seluruh member terdaftar.',
  },
};

export function DashboardShell({
  activeTab,
  onChangeTab,
  profile,
  accounts,
  activeAccount,
  currentBalance,
  isAdmin,
  darkMode,
  onToggleDarkMode,
  onSelectAccount,
  onAddAccount,
  onAddTrade,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: DashboardTab; label: string; icon: typeof LayoutGrid; adminOnly?: boolean }[] = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutGrid },
    { id: 'journal', label: 'Log Jurnal', icon: BookOpen },
    { id: 'analytics', label: 'Analitik', icon: BarChart3 },
    { id: 'probability', label: 'Probabilitas', icon: Activity },
    { id: 'calculator', label: 'Kalkulator', icon: Calculator },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
    { id: 'admin', label: 'Mode Admin', icon: ShieldCheck, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);
  const meta = TAB_META[activeTab];
  const accountApproved = activeAccount.approvalStatus === 'approved' || isAdmin;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0d0d0f] border-r border-neutral-200 dark:border-neutral-800/90 text-neutral-900 dark:text-neutral-100">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-neutral-200 dark:border-neutral-800/80">
        <div className="flex items-center gap-2.5">
          <SafeImage
            src={ASSET_IMAGES.emblem}
            alt="Logo NMC FX"
            fallbackLabel="FX"
            className="h-8 w-8 rounded-lg border border-neutral-300 dark:border-neutral-800 bg-black object-contain p-0.5"
          />
          <span className="font-display text-base font-extrabold tracking-tight text-neutral-900 dark:text-white">
            NMC <span className="text-orange-500">FX</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu"
          className="lg:hidden rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Active Account Switcher */}
      <div className="border-b border-neutral-200 dark:border-neutral-800/80 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            Akun Trading Aktif
          </span>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onAddAccount();
            }}
            className="text-[11px] font-bold text-orange-500 hover:text-orange-400 transition-colors"
          >
            + Tambah
          </button>
        </div>

        <select
          value={activeAccount.id}
          onChange={(e) => onSelectAccount(e.target.value)}
          aria-label="Pilih akun trading aktif"
          className="h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#141416] px-2.5 text-xs font-semibold text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
        >
          {accounts.map((acc) => {
            const suffix =
              acc.approvalStatus === 'pending'
                ? ' (Menunggu ACC)'
                : acc.approvalStatus === 'rejected'
                ? ' (Ditolak)'
                : '';
            return (
              <option key={acc.id} value={acc.id}>
                {acc.name} · {acc.currency} · {acc.tradingStyle}
                {suffix}
              </option>
            );
          })}
        </select>

        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-orange-500">Akun {activeAccount.tradingStyle}</span>
          <span className="font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
            {formatAccountMoney(currentBalance, activeAccount.currency)}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu dashboard" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onChangeTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border border-orange-500/40 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                  : 'border border-transparent text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom User Card */}
      <div className="border-t border-neutral-200 dark:border-neutral-800/80 p-3.5">
        <button
          type="button"
          onClick={() => {
            onChangeTab('settings');
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
        >
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-neutral-300 dark:border-neutral-700"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-xs font-bold text-white">
              {profile.displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-neutral-900 dark:text-white">
              {profile.displayName}
            </p>
            <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
              {accounts.length} akun · {activeAccount.currency}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50 dark:bg-[#090909] text-neutral-900 dark:text-neutral-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 sm:h-[72px] items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800/80 bg-white/95 dark:bg-[#0d0d0f]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {activeAccount.name} · {activeAccount.currency} · Akun {activeAccount.tradingStyle} ·{' '}
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141416] text-neutral-700 dark:text-neutral-300 hover:border-orange-500/50 transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              disabled={!accountApproved}
              onClick={onAddTrade}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 sm:px-4 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Trade</span>
            </button>
          </div>
        </header>

        {/* Secondary Pending / Rejected Account Notice */}
        {!accountApproved && (
          <div className="mx-4 mt-4 sm:mx-6 lg:mx-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs text-orange-700 dark:text-orange-300">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                Akun <strong>{activeAccount.name}</strong> ({activeAccount.mtAccountId} ·{' '}
                {activeAccount.brokerName}) sedang berstatus{' '}
                <strong>
                  {activeAccount.approvalStatus === 'rejected' ? 'DITOLAK' : 'MENUNGGU ACC ADMIN'}
                </strong>
                . Anda belum bisa mencatat transaksi baru di akun ini.
                {activeAccount.approvalNote ? ` Catatan: ${activeAccount.approvalNote}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab('settings')}
              className="font-bold underline hover:text-orange-500 whitespace-nowrap"
            >
              Kelola Akun
            </button>
          </div>
        )}

        {/* Active Panel Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
