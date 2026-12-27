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
import { TradingWorkspace } from './components/TradingWorkspace';
import { TradeModal } from './components/TradeModal';
import { EditorialFooter } from './components/EditorialFooter';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  DEFAULT_USD_TO_IDR,
  INITIAL_TRADES,
  STARTING_BALANCE_USD,
} from './data/seedTrades';
import { auth, googleProvider } from './lib/firebase';
import {
  createTradeDoc,
  deleteTradeDoc,
  ensureUserProfile,
  seedSampleTradesForUser,
  subscribeUserTrades,
  updateNewsletterPreference,
  updateTradeDoc,
  updateUserPreferences,
  type UserProfile,
} from './lib/firestoreService';
import type { CurrencyCode, TradeRecord, WorkspaceTab } from './types/trading';
import { computePortfolioStats } from './utils/format';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [trades, setTrades] = useState<TradeRecord[]>(INITIAL_TRADES);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [startingBalanceUsd, setStartingBalanceUsd] = useState<number>(STARTING_BALANCE_USD);
  const [usdToIdrRate, setUsdToIdrRate] = useState<number>(DEFAULT_USD_TO_IDR);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const profile = await ensureUserProfile(user);
          setUserProfile(profile);
          setCurrency(profile.preferredCurrency);
          setStartingBalanceUsd(profile.startingBalanceUsd);
          setUsdToIdrRate(profile.usdToIdrRate);
        } catch (err) {
          console.error('Gagal memuat profil member:', err);
          setToast('Profil belum tersinkronisasi. Coba muat ulang halaman.');
        }
      } else {
        setUserProfile(null);
        setTrades(INITIAL_TRADES);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to Firestore trades strictly when authReady & signed in
  useEffect(() => {
    if (!authReady || !authUser) return;
    const unsub = subscribeUserTrades(
      authUser.uid,
      (cloudTrades) => {
        setTrades(cloudTrades);
      },
      () => {
        setToast('Gagal memuat data trade dari Firebase.');
      }
    );
    return unsub;
  }, [authReady, authUser]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#kalkulator') {
        setActiveTab('calculator');
      }
    };
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const { stats, equityCurve, pairBreakdown } = useMemo(
    () => computePortfolioStats(trades, startingBalanceUsd),
    [trades, startingBalanceUsd]
  );

  const scrollToWorkspace = (tab?: WorkspaceTab) => {
    if (tab) setActiveTab(tab);
    const el = document.getElementById('jurnal');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSignInGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      setToast('Berhasil masuk sebagai member NMC FX.');
      scrollToWorkspace('overview');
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
    await signOut(auth);
    setToast('Anda telah keluar dari akun member.');
  };

  const handleChangeCurrency = async (next: CurrencyCode) => {
    setCurrency(next);
    if (authUser) {
      try {
        await updateUserPreferences(authUser.uid, { preferredCurrency: next });
      } catch {
        setToast('Preferensi mata uang gagal disimpan ke cloud.');
      }
    }
  };

  const handleOpenNewTrade = () => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    setEditingTrade(null);
    setModalOpen(true);
  };

  const handleEditTrade = (trade: TradeRecord) => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    setEditingTrade(trade);
    setModalOpen(true);
  };

  const handleSaveTrade = async (saved: TradeRecord) => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      if (editingTrade) {
        await updateTradeDoc(authUser.uid, saved);
        setToast(`Perubahan trade ${saved.pair} tersimpan di Firebase.`);
      } else {
        await createTradeDoc(authUser.uid, saved);
        setToast(`Trade ${saved.pair} ditambahkan ke Firebase.`);
      }
    } catch {
      setToast('Gagal menyimpan transaksi ke Firebase.');
    }
  };

  const handleDeleteTrade = async (id: string) => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await deleteTradeDoc(authUser.uid, id);
      setToast('Transaksi dihapus dari Firebase.');
    } catch {
      setToast('Gagal menghapus transaksi.');
    }
  };

  const handleResetSamples = async () => {
    if (!authUser) {
      setTrades(INITIAL_TRADES);
      setToast('Data contoh demo dipulihkan.');
      return;
    }
    setSeeding(true);
    try {
      await seedSampleTradesForUser(authUser.uid);
      setToast('Data contoh NMC FX berhasil disimpan ke Firebase.');
    } catch {
      setToast('Gagal memuat data contoh ke Firebase.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSubscribeNewsletter = async () => {
    if (authUser) {
      try {
        await updateNewsletterPreference(authUser.uid, true);
        setUserProfile((prev) =>
          prev ? { ...prev, newsletterOptIn: true } : prev
        );
      } catch {
        setToast('Gagal menyimpan preferensi langganan.');
      }
    }
  };

  const memberInfo = authUser
    ? {
        displayName: userProfile?.displayName || authUser.displayName || 'Member NMC FX',
        email: userProfile?.email || authUser.email || '',
        photoURL: userProfile?.photoURL || authUser.photoURL || '',
      }
    : null;

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#090909] text-neutral-100">
          <Header
            isAuthenticated={Boolean(authUser)}
            onPrimaryAction={authUser ? handleOpenNewTrade : () => setAuthModalOpen(true)}
          />

          <main>
            <HeroPortalSection
              isAuthenticated={Boolean(authUser)}
              onStartJournal={() => scrollToWorkspace('overview')}
              onOpenAuth={() => setAuthModalOpen(true)}
            />

            <EditorialSections />

            <DarkFeatureStack
              stats={stats}
              usdToIdrRate={usdToIdrRate}
              onSelectWorkspaceTab={(tab) => scrollToWorkspace(tab)}
            />

            <TradingWorkspace
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              trades={trades}
              stats={stats}
              equityCurve={equityCurve}
              pairBreakdown={pairBreakdown}
              currency={currency}
              onChangeCurrency={handleChangeCurrency}
              usdToIdrRate={usdToIdrRate}
              member={memberInfo}
              authLoading={!authReady}
              seeding={seeding}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSignOut={handleSignOut}
              onAddTrade={handleOpenNewTrade}
              onEditTrade={handleEditTrade}
              onDeleteTrade={handleDeleteTrade}
              onResetSamples={handleResetSamples}
            />
          </main>

          <EditorialFooter
            newsletterSubscribed={Boolean(userProfile?.newsletterOptIn)}
            onSubscribeNewsletter={handleSubscribeNewsletter}
            onSelectWorkspaceTab={(tab) => scrollToWorkspace(tab)}
          />

          <AuthModal
            open={authModalOpen}
            signingIn={signingIn}
            error={authError}
            onClose={() => setAuthModalOpen(false)}
            onSignInGoogle={handleSignInGoogle}
          />

          <TradeModal
            open={modalOpen}
            editingTrade={editingTrade}
            currency={currency}
            usdToIdrRate={usdToIdrRate}
            onClose={() => setModalOpen(false)}
            onSave={handleSaveTrade}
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
