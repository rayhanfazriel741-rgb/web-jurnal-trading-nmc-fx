/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Header } from './components/Header';
import { HeroPortalSection } from './components/HeroPortalSection';
import { EditorialSections } from './components/EditorialSections';
import { DarkFeatureStack } from './components/DarkFeatureStack';
import { TradingWorkspace } from './components/TradingWorkspace';
import { TradeModal } from './components/TradeModal';
import { EditorialFooter } from './components/EditorialFooter';
import {
  DEFAULT_USD_TO_IDR,
  INITIAL_TRADES,
  STARTING_BALANCE_USD,
} from './data/seedTrades';
import type { CurrencyCode, TradeRecord, WorkspaceTab } from './types/trading';
import { computePortfolioStats } from './utils/format';

const STORAGE_KEY_TRADES = 'nmc_fx_journal_trades_v1';
const STORAGE_KEY_CURRENCY = 'nmc_fx_journal_currency_v1';

function loadInitialTrades(): TradeRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TRADES);
    if (!raw) return INITIAL_TRADES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_TRADES;
  } catch {
    return INITIAL_TRADES;
  }
}

function loadInitialCurrency(): CurrencyCode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CURRENCY);
    return raw === 'IDR' ? 'IDR' : 'USD';
  } catch {
    return 'USD';
  }
}

export default function App() {
  const [trades, setTrades] = useState<TradeRecord[]>(loadInitialTrades);
  const [currency, setCurrency] = useState<CurrencyCode>(loadInitialCurrency);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TRADES, JSON.stringify(trades));
    } catch {
      // Ignore storage quota errors
    }
  }, [trades]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CURRENCY, currency);
    } catch {
      // Ignore storage quota errors
    }
  }, [currency]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#kalkulator') {
        setActiveTab('calculator');
      } else if (window.location.hash === '#jurnal') {
        setActiveTab((prev) => prev);
      }
    };
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const { stats, equityCurve, pairBreakdown } = useMemo(
    () => computePortfolioStats(trades, STARTING_BALANCE_USD),
    [trades]
  );

  const scrollToWorkspace = (tab?: WorkspaceTab) => {
    if (tab) setActiveTab(tab);
    const el = document.getElementById('jurnal');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenNewTrade = () => {
    setEditingTrade(null);
    setModalOpen(true);
  };

  const handleEditTrade = (trade: TradeRecord) => {
    setEditingTrade(trade);
    setModalOpen(true);
  };

  const handleSaveTrade = (saved: TradeRecord) => {
    setTrades((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      if (exists) {
        return prev.map((t) => (t.id === saved.id ? saved : t));
      }
      return [saved, ...prev];
    });
    setToast(
      editingTrade
        ? `Perubahan trade ${saved.pair} berhasil disimpan.`
        : `Trade ${saved.pair} berhasil ditambahkan ke jurnal.`
    );
  };

  const handleDeleteTrade = (id: string) => {
    setTrades((prev) => prev.filter((t) => t.id !== id));
    setToast('Transaksi dihapus dari jurnal.');
  };

  const handleResetSamples = () => {
    setTrades(INITIAL_TRADES);
    setToast('Data contoh NMC FX berhasil dipulihkan.');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#090909] text-neutral-100">
        <Header onOpenNewTrade={handleOpenNewTrade} />

        <main>
          <HeroPortalSection onStartJournal={() => scrollToWorkspace('overview')} />

          <EditorialSections />

          <DarkFeatureStack
            stats={stats}
            usdToIdrRate={DEFAULT_USD_TO_IDR}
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
            onChangeCurrency={setCurrency}
            usdToIdrRate={DEFAULT_USD_TO_IDR}
            onAddTrade={handleOpenNewTrade}
            onEditTrade={handleEditTrade}
            onDeleteTrade={handleDeleteTrade}
            onResetSamples={handleResetSamples}
          />
        </main>

        <EditorialFooter
          onSelectWorkspaceTab={(tab) => scrollToWorkspace(tab)}
        />

        <TradeModal
          open={modalOpen}
          editingTrade={editingTrade}
          currency={currency}
          usdToIdrRate={DEFAULT_USD_TO_IDR}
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
              className="fixed bottom-5 right-5 z-50 rounded-xl border border-orange-500/40 bg-[#141416] px-4 py-3 text-xs font-medium text-white shadow-xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
