import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedTrades';
import type { PortfolioStats, WorkspaceTab } from '../types/trading';
import { formatMoney, formatPips } from '../utils/format';
import { SafeImage } from './MotionPrimitives';

interface DarkFeatureStackProps {
  stats: PortfolioStats;
  usdToIdrRate: number;
  onSelectWorkspaceTab: (tab: WorkspaceTab) => void;
}

export function DarkFeatureStack({
  stats,
  usdToIdrRate,
  onSelectWorkspaceTab,
}: DarkFeatureStackProps) {
  const [hoveredId, setHoveredId] = useState<string>('catat');

  const rows: {
    id: string;
    title: string;
    tab: WorkspaceTab;
    description: string;
    metricLabel: string;
    metricValue: string;
  }[] = [
    {
      id: 'catat',
      title: 'Catat',
      tab: 'journal',
      description:
        'Rekam setiap transaksi dengan cepat beserta setup, sesi pasar, dan catatan emosi agar seluruh riwayat trading tersimpan rapi.',
      metricLabel: 'Total transaksi tersimpan',
      metricValue: `${stats.totalTrades} trade`,
    },
    {
      id: 'ukur',
      title: 'Ukur',
      tab: 'calculator',
      description:
        'Hitung ukuran lot ideal, jarak stop loss, potensi profit, dan rasio risk-reward secara otomatis untuk XAUUSD dan major pairs.',
      metricLabel: 'Rata-rata Risk-Reward',
      metricValue: `1 : ${stats.averageRr.toFixed(2)}`,
    },
    {
      id: 'evaluasi',
      title: 'Evaluasi',
      tab: 'analytics',
      description:
        'Pantau kurva pertumbuhan saldo, akurasi tiap pair, dan profit factor secara jernih untuk memperbaiki disiplin eksekusi Anda.',
      metricLabel: 'Performa bersih saat ini',
      metricValue: `${formatMoney(stats.netPnl, 'USD', usdToIdrRate, true)} (${formatPips(stats.totalPips)} pips)`,
    },
  ];

  const capabilityCards: {
    title: string;
    description: string;
    action: string;
    tab: WorkspaceTab;
    image: string;
    alt: string;
  }[] = [
    {
      title: 'Analitik Performa Pair',
      description:
        'Temukan pair, sesi market, dan gaya trading mana yang paling konsisten menyumbang profit bersih.',
      action: 'Buka Analitik',
      tab: 'analytics',
      image: ASSET_IMAGES.portalCity,
      alt: 'Arsitektur kaca gedung finansial di waktu pagi',
    },
    {
      title: 'Kalkulator Lot & Risiko',
      description:
        'Konversi otomatis persen risiko saldo menjadi ukuran lot presisi dalam satuan USD maupun Rupiah.',
      action: 'Hitung Lot',
      tab: 'calculator',
      image: ASSET_IMAGES.darkTower,
      alt: 'Fasad menara kaca gelap dengan pantulan warna jingga tipis',
    },
    {
      title: 'Simulasi Probabilitas',
      description:
        'Uji skenario winrate dan risk-reward Anda pada 50 transaksi ke depan sebelum menerapkannya di akun live.',
      action: 'Uji Skenario',
      tab: 'probability',
      image: ASSET_IMAGES.chevronAtrium,
      alt: 'Interior koridor kaca modern dengan pencahayaan geometris',
    },
  ];

  return (
    <section id="fitur" className="bg-[#0e0e10] border-t border-neutral-800 text-white">
      {/* 00:07–00:09 — Giant Inverted Interactive Typography Stack */}
      <div className="mx-auto max-w-[1400px] px-5 pt-24 pb-20 sm:px-8 lg:px-10 lg:pt-32">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-neutral-800 pb-12">
          <p className="text-xs font-medium text-orange-400">
            Alur Kerja Terpadu
          </p>
          <h2 className="font-display max-w-md text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white md:text-right [text-wrap:balance]">
            Bagaimana NMC FX Membantu Anda
          </h2>
        </div>

        <div className="divide-y divide-neutral-800 border-b border-neutral-800">
          {rows.map((row) => {
            const isActive = hoveredId === row.id;
            return (
              <button
                key={row.id}
                type="button"
                onMouseEnter={() => setHoveredId(row.id)}
                onFocus={() => setHoveredId(row.id)}
                onClick={() => onSelectWorkspaceTab(row.tab)}
                className="group relative flex w-full flex-col gap-6 py-10 text-left transition-colors duration-300 md:flex-row md:items-center md:justify-between md:py-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <div className="max-w-sm shrink-0">
                  <p className="text-sm leading-relaxed text-neutral-400 group-hover:text-neutral-200 transition-colors">
                    {row.description}
                  </p>
                  <p className="mt-4 font-mono text-xs tabular-nums text-[#F97316]">
                    {row.metricLabel}: {row.metricValue}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-6 md:flex-1 md:justify-end md:gap-12">
                  <motion.span
                    animate={{ x: isActive ? 14 : 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`font-display text-[clamp(3.25rem,8vw,6.75rem)] font-bold leading-[0.9] tracking-[-0.04em] transition-colors duration-300 ${
                      isActive ? 'text-white' : 'text-neutral-400'
                    }`}
                  >
                    {row.title}
                  </motion.span>
                  <motion.span
                    animate={{
                      x: isActive ? 10 : 0,
                      color: isActive ? '#EA580C' : '#A3A3A3',
                    }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center md:h-16 md:w-16"
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-9 w-9 md:h-12 md:w-12 stroke-[1.5]" />
                  </motion.span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 00:10 — Multi-Column Media Card Grid ("Melampaui Jurnal Biasa") */}
      <div className="mx-auto max-w-[1400px] px-5 pt-10 pb-28 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-12">
          <h2 className="font-display max-w-md text-[clamp(1.9rem,3.4vw,2.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
            Melampaui Jurnal Biasa
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
            Seluruh instrumen evaluasi risiko dan probabilitas terintegrasi dalam satu ruang kerja yang cepat dan ringan.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {capabilityCards.map((card, idx) => (
            <motion.button
              key={card.title}
              type="button"
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: 0.6,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => onSelectWorkspaceTab(card.tab)}
              className="group relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-neutral-900 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
            >
              <SafeImage
                src={card.image}
                alt={card.alt}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

              <div className="absolute inset-x-0 bottom-0 p-7 flex flex-col justify-end">
                <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">
                  {card.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white group-hover:text-[#F97316] transition-colors">
                  <span>{card.action}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
