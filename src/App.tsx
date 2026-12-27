/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Header } from './components/Header';
import { HeroPortalSection } from './components/HeroPortalSection';
import { EditorialSections } from './components/EditorialSections';
import { DarkFeatureStack } from './components/DarkFeatureStack';
import { EditorialFooter } from './components/EditorialFooter';
import { AuthModal } from './components/AuthModal';
import { TradeModal } from './components/TradeModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardShell } from './components/dashboard/DashboardShell';
import { VerificationGate } from './components/dashboard/VerificationGate';
import { OverviewPanel } from './components/dashboard/OverviewPanel';
import { JournalPanel } from './components/dashboard/JournalPanel';
import { AnalyticsPanel } from './components/dashboard/AnalyticsPanel';
import { ProbabilityPanel } from './components/dashboard/ProbabilityPanel';
import { CalculatorPanel } from './components/dashboard/CalculatorPanel';
import { SettingsPanel } from './components/dashboard/SettingsPanel';
import { AccountModal } from './components/dashboard/AccountModal';
import { AdminPanel } from './components/dashboard/AdminPanel';
import { DEFAULT_USD_TO_IDR, INITIAL_TRADES, STARTING_BALANCE_USD } from './data/seedTrades';
import { auth, googleProvider } from './lib/firebase';
import {
  createTradeDoc,
  createTradingAccount,
  deleteTradeDoc,
  deleteTradingAccountDoc,
  ensureUserProfile,
  isAdminEmail,
  seedSampleTradesForAccount,
  submitInitialVerification,
  subscribeUserAccounts,
  subscribeUserProfile,
  subscribeUserTrades,
  updateNewsletterPreference,
  updateTradeDoc,
  updateTradingAccountDetails,
  updateUserPreferences,
  type UserProfile,
} from './lib/firestoreService';
import type {
  CurrencyCode,
  DashboardTab,
  TradeRecord,
  TradingAccount,
  TradingStyle,
} from './types/trading';
import { computePortfolioStats } from './utils/format';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [accountsLoaded, setAccountsLoaded] = useState(false);
  const [activeAccountId, setActiveAccountId] = useState<string>('');
  const [allTrades, setAllTrades] = useState<TradeRecord[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nmc-fx-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeRecord | null>(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TradingAccount | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  // Sync Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('nmc-fx-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota
    }
  }, [darkMode]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAdminUnlocked(false);
      if (user) {
        try {
          const loaded = await ensureUserProfile(user);
          setProfile(loaded);
        } catch (err) {
          console.error('Gagal memuat profil member:', err);
          setToast('Profil belum tersinkronisasi. Coba muat ulang halaman.');
        }
      } else {
        setProfile(null);
        setAccounts([]);
        setAccountsLoaded(false);
        setActiveAccountId('');
        setAllTrades([]);
        setDashboardTab('overview');
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to live profile, accounts, and trades when signed in
  useEffect(() => {
    if (!authReady || !authUser) return;
    const unsubProfile = subscribeUserProfile(authUser.uid, (p) => {
      if (p) setProfile(p);
    });
    const unsubAccounts = subscribeUserAccounts(
      authUser.uid,
      (list) => {
        setAccounts(list);
        setAccountsLoaded(true);
      },
      () => {
        setAccountsLoaded(true);
        setToast('Gagal memuat daftar akun trading.');
      }
    );
    const unsubTrades = subscribeUserTrades(
      authUser.uid,
      (cloudTrades) => setAllTrades(cloudTrades),
      () => setToast('Gagal memuat log jurnal dari Firebase.')
    );
    return () => {
      unsubProfile();
      unsubAccounts();
      unsubTrades();
    };
  }, [authReady, authUser]);

  const userIsAdmin = isAdminEmail(authUser?.email);

  // Ensure admin always has a primary approved trading account so dashboard opens seamlessly
  useEffect(() => {
    if (!authUser || !profile || !accountsLoaded || !userIsAdmin) return;
    if (accounts.length === 0) {
      void createTradingAccount({
        ownerId: authUser.uid,
        ownerName: profile.displayName,
        ownerEmail: profile.email,
        name: 'Akun Utama',
        mtAccountId: 'ADMIN-MASTER',
        brokerName: 'NMC FX',
        tradingStyle: 'Intraday',
        currency: profile.preferredCurrency || 'USD',
        startingBalance: 1000,
        notes: 'Akun utama admin NMC FX.',
      }).catch(() => {
        // ignore duplicate race
      });
    }
  }, [authUser, profile, accountsLoaded, userIsAdmin, accounts.length]);

  // Keep valid activeAccountId selected
  useEffect(() => {
    if (accounts.length === 0) {
      setActiveAccountId('');
      return;
    }
    const stillExists = accounts.some((a) => a.id === activeAccountId);
    if (!stillExists) {
      const preferred = accounts.find((a) => a.approvalStatus === 'approved') ?? accounts[0];
      setActiveAccountId(preferred.id);
    }
  }, [accounts, activeAccountId]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? null,
    [accounts, activeAccountId]
  );

  // Scope trades to the active account (include legacy trades without matching account on primary)
  const scopedTrades = useMemo(() => {
    if (!activeAccount) return [];
    const isPrimary = accounts[0]?.id === activeAccount.id;
    return allTrades.filter(
      (t) => t.accountId === activeAccount.id || (isPrimary && t.accountId === 'legacy')
    );
  }, [allTrades, activeAccount, accounts]);

  const analytics = useMemo(
    () => computePortfolioStats(scopedTrades, activeAccount?.startingBalance ?? STARTING_BALANCE_USD),
    [scopedTrades, activeAccount]
  );

  const landingStats = useMemo(
    () => computePortfolioStats(INITIAL_TRADES, STARTING_BALANCE_USD).stats,
    []
  );

  const handleSignInGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      setToast('Berhasil masuk sebagai member NMC FX.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login dibatalkan sebelum selesai.');
      } else {
        setAuthError('Gagal masuk dengan Google. Pastikan popup diizinkan dan coba lagi.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAdminUnlocked(false);
    await signOut(auth);
    setToast('Anda telah keluar dari akun member.');
  };

  const handleSubmitVerification = async (payload: {
    displayName: string;
    accountName: string;
    mtAccountId: string;
    brokerName: string;
    tradingStyle: TradingStyle;
    currency: CurrencyCode;
    startingBalance: number;
    notes: string;
  }) => {
    if (!authUser || !profile) return;
    setSubmittingVerification(true);
    try {
      const created = await submitInitialVerification({
        uid: authUser.uid,
        displayName: payload.displayName,
        email: profile.email,
        accountName: payload.accountName,
        mtAccountId: payload.mtAccountId,
        brokerName: payload.brokerName,
        tradingStyle: payload.tradingStyle,
        currency: payload.currency,
        startingBalance: payload.startingBalance,
        notes: payload.notes,
        existingAccountId: accounts[0]?.id,
      });
      setActiveAccountId(created.id);
      setToast('Data akun terkirim! Menunggu verifikasi admin NMC FX.');
    } catch {
      setToast('Gagal mengirim data verifikasi. Silakan coba lagi.');
    } finally {
      setSubmittingVerification(false);
    }
  };

  const handleCreateAccount = async (payload: {
    name: string;
    mtAccountId: string;
    brokerName: string;
    tradingStyle: TradingStyle;
    currency: CurrencyCode;
    startingBalance: number;
    notes: string;
  }) => {
    if (!authUser || !profile) return;
    const acc = await createTradingAccount({
      ownerId: authUser.uid,
      ownerName: profile.displayName,
      ownerEmail: profile.email,
      ...payload,
    });
    setActiveAccountId(acc.id);
    setToast(
      userIsAdmin
        ? `Akun ${acc.name} berhasil ditambahkan.`
        : `Akun ${acc.name} diajukan. Menunggu ACC admin NMC FX.`
    );
  };

  const handleUpdateAccount = async (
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
  ) => {
    await updateTradingAccountDetails(accountId, payload);
    setToast(
      payload.resubmitVerification
        ? 'Perubahan disimpan dan dikirim ulang untuk ACC admin.'
        : 'Detail akun trading diperbarui.'
    );
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (accounts.length <= 1) {
      setToast('Minimal satu akun trading harus tetap ada.');
      return;
    }
    try {
      await deleteTradingAccountDoc(accountId);
      setToast('Akun trading dihapus.');
    } catch {
      setToast('Gagal menghapus akun trading.');
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    preferredCurrency: CurrencyCode;
  }) => {
    if (!authUser) return;
    try {
      await updateUserPreferences(authUser.uid, updates);
      setToast('Pengaturan profil member berhasil disimpan.');
    } catch {
      setToast('Gagal menyimpan pengaturan profil.');
    }
  };

  const handleOpenNewTrade = () => {
    if (!activeAccount) return;
    if (!userIsAdmin && activeAccount.approvalStatus !== 'approved') {
      setToast('Akun ini masih menunggu ACC admin sebelum dapat mencatat trade.');
      return;
    }
    setEditingTrade(null);
    setTradeModalOpen(true);
  };

  const handleSaveTrade = async (saved: TradeRecord) => {
    if (!authUser || !activeAccount) return;
    try {
      if (editingTrade) {
        await updateTradeDoc(authUser.uid, saved);
        setToast(`Perubahan trade ${saved.pair} tersimpan.`);
      } else {
        await createTradeDoc(authUser.uid, { ...saved, accountId: activeAccount.id });
        setToast(`Trade ${saved.pair} berhasil dicatat.`);
      }
    } catch {
      setToast('Gagal menyimpan transaksi ke Firebase.');
    }
  };

  const handleDeleteTrade = async (id: string) => {
    if (!authUser) return;
    try {
      await deleteTradeDoc(authUser.uid, id);
      setToast('Transaksi dihapus.');
    } catch {
      setToast('Gagal menghapus transaksi.');
    }
  };

  const handleLoadSamples = async () => {
    if (!authUser || !activeAccount) return;
    setSeeding(true);
    try {
      await seedSampleTradesForAccount(authUser.uid, activeAccount.id);
      setToast('8 data contoh berhasil dimuat ke akun ini.');
    } catch {
      setToast('Gagal memuat data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSubscribeNewsletter = async () => {
    if (authUser) {
      try {
        await updateNewsletterPreference(authUser.uid, true);
      } catch {
        setToast('Gagal menyimpan preferensi langganan.');
      }
    } else {
      setAuthModalOpen(true);
    }
  };

  // Loading state while verifying Firebase Auth session
  if (!authReady || (authUser && (!profile || !accountsLoaded))) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090909] text-neutral-300 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-800 border-t-orange-500" />
        <p className="text-xs font-medium">Menyiapkan ruang kerja NMC FX...</p>
      </div>
    );
  }

  // LOGGED-OUT EXPERIENCE: Cinematic Scroll-Motion Landing Page ONLY (NO journal or calculator)
  if (!authUser || !profile) {
    return (
      <ErrorBoundary>
        <MotionConfig reducedMotion="user">
          <div className="min-h-screen bg-[#090909] text-neutral-100">
            <Header
              isAuthenticated={false}
              onPrimaryAction={() => setAuthModalOpen(true)}
            />

            <main>
              <HeroPortalSection
                isAuthenticated={false}
                onStartJournal={() => setAuthModalOpen(true)}
                onOpenAuth={() => setAuthModalOpen(true)}
              />

              <EditorialSections />

              <DarkFeatureStack
                stats={landingStats}
                usdToIdrRate={DEFAULT_USD_TO_IDR}
                onSelectWorkspaceTab={() => setAuthModalOpen(true)}
              />
            </main>

            <EditorialFooter
              newsletterSubscribed={false}
              onSubscribeNewsletter={handleSubscribeNewsletter}
              onSelectWorkspaceTab={() => setAuthModalOpen(true)}
            />

            <AuthModal
              open={authModalOpen}
              signingIn={signingIn}
              error={authError}
              onClose={() => setAuthModalOpen(false)}
              onSignInGoogle={handleSignInGoogle}
            />

            <AnimatePresence>
              {toast && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.2 }}
                  className="fixed bottom-5 right-5 z-50 rounded-xl border border-orange-500/50 bg-[#141416] px-4 py-3 text-xs font-medium text-white shadow-xl"
                >
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MotionConfig>
      </ErrorBoundary>
    );
  }

  // VERIFICATION GATE: Non-admin members must be approved before accessing panels
  const hasAnyApprovedAccess =
    userIsAdmin ||
    profile.approvalStatus === 'approved' ||
    accounts.some((a) => a.approvalStatus === 'approved');

  if (!hasAnyApprovedAccess || !activeAccount) {
    return (
      <ErrorBoundary>
        <MotionConfig reducedMotion="user">
          <VerificationGate
            profile={profile}
            initialAccount={accounts[0] ?? null}
            submitting={submittingVerification}
            onSubmitVerification={handleSubmitVerification}
            onRefreshStatus={async () => {
              const refreshed = await ensureUserProfile(authUser);
              setProfile(refreshed);
              setToast('Status verifikasi telah diperbarui.');
            }}
            onSignOut={handleSignOut}
          />
          <AnimatePresence>
            {toast && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="fixed bottom-5 right-5 z-50 rounded-xl border border-orange-500/50 bg-[#141416] px-4 py-3 text-xs font-medium text-white shadow-xl"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </MotionConfig>
      </ErrorBoundary>
    );
  }

  const activeAccountApproved = userIsAdmin || activeAccount.approvalStatus === 'approved';

  // AUTHENTICATED MEMBER DASHBOARD
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <DashboardShell
          activeTab={dashboardTab}
          onChangeTab={setDashboardTab}
          profile={profile}
          accounts={accounts}
          activeAccount={activeAccount}
          currentBalance={analytics.stats.currentBalance}
          isAdmin={userIsAdmin}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onSelectAccount={(id) => setActiveAccountId(id)}
          onAddAccount={() => {
            setEditingAccount(null);
            setAccountModalOpen(true);
          }}
          onAddTrade={handleOpenNewTrade}
        >
          {dashboardTab === 'overview' && (
            <OverviewPanel
              stats={analytics.stats}
              equityCurve={analytics.equityCurve}
              pairBreakdown={analytics.pairBreakdown}
              recentTrades={[...scopedTrades].sort((a, b) => b.date.localeCompare(a.date))}
              currency={activeAccount.currency}
              accountApproved={activeAccountApproved}
              seeding={seeding}
              onAddTrade={handleOpenNewTrade}
              onLoadSamples={handleLoadSamples}
              onOpenJournal={() => setDashboardTab('journal')}
            />
          )}

          {dashboardTab === 'journal' && (
            <JournalPanel
              account={activeAccount}
              trades={scopedTrades}
              currency={activeAccount.currency}
              accountApproved={activeAccountApproved}
              onAddTrade={handleOpenNewTrade}
              onEditTrade={(t) => {
                setEditingTrade(t);
                setTradeModalOpen(true);
              }}
              onDeleteTrade={handleDeleteTrade}
            />
          )}

          {dashboardTab === 'analytics' && (
            <AnalyticsPanel
              trades={scopedTrades}
              pairBreakdown={analytics.pairBreakdown}
              strategyBreakdown={analytics.strategyBreakdown}
              emotionBreakdown={analytics.emotionBreakdown}
              sessionBreakdown={analytics.sessionBreakdown}
              currency={activeAccount.currency}
            />
          )}

          {dashboardTab === 'probability' && (
            <ProbabilityPanel
              stats={analytics.stats}
              pairBreakdown={analytics.pairBreakdown}
              strategyBreakdown={analytics.strategyBreakdown}
              currency={activeAccount.currency}
            />
          )}

          {dashboardTab === 'calculator' && (
            <CalculatorPanel
              startingBalance={activeAccount.startingBalance}
              currency={activeAccount.currency}
            />
          )}

          {dashboardTab === 'settings' && (
            <SettingsPanel
              profile={profile}
              accounts={accounts}
              allTrades={allTrades}
              activeAccountId={activeAccount.id}
              onSelectAccount={(id) => setActiveAccountId(id)}
              onAddAccount={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
              onEditAccount={(acc) => {
                setEditingAccount(acc);
                setAccountModalOpen(true);
              }}
              onDeleteAccount={handleDeleteAccount}
              onSaveProfile={handleSaveProfile}
              onSignOut={handleSignOut}
            />
          )}

          {dashboardTab === 'admin' && userIsAdmin && (
            <AdminPanel
              unlocked={adminUnlocked}
              onSetUnlocked={setAdminUnlocked}
              onToast={setToast}
            />
          )}
        </DashboardShell>

        <TradeModal
          open={tradeModalOpen}
          accountId={activeAccount.id}
          accountName={activeAccount.name}
          defaultStyle={activeAccount.tradingStyle}
          editingTrade={editingTrade}
          currency={activeAccount.currency}
          onClose={() => setTradeModalOpen(false)}
          onSave={handleSaveTrade}
        />

        <AccountModal
          open={accountModalOpen}
          editingAccount={editingAccount}
          defaultCurrency={profile.preferredCurrency}
          isAdmin={userIsAdmin}
          onClose={() => setAccountModalOpen(false)}
          onCreate={handleCreateAccount}
          onUpdate={handleUpdateAccount}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              className="fixed bottom-5 right-5 z-50 rounded-xl border border-orange-500/50 bg-[#141416] px-4 py-3 text-xs font-medium text-white shadow-xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </ErrorBoundary>
  );
}
