import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { PortfolioStats, WorkspaceTab } from '../types/trading';
import { formatMoney, formatPips } from '../utils/format';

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
        'Rekam setiap transaksi dengan cepat beserta setup, sesi pasar, dan catatan emosi agar seluruh riwayat trading tersimpan aman di Firebase.',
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
    num: string;
    title: string;
    description: string;
    action: string;
    tab: WorkspaceTab;
    theme: 'orange' | 'white' | 'charcoal';
    graphic: 'bars' | 'grid' | 'curve';
  }[] = [
    {
      num: '01.',
      title: 'Analitik Performa Pair',
      description:
        'Temukan pair, sesi market, dan gaya trading mana yang paling konsisten menyumbang profit bersih.',
      action: 'Buka Analitik',
      tab: 'analytics',
      theme: 'charcoal',
      graphic: 'bars',
    },
    {
      num: '02.',
      title: 'Kalkulator Lot & Risiko',
      description:
        'Konversi otomatis persen risiko saldo menjadi ukuran lot presisi dalam satuan USD maupun Rupiah.',
      action: 'Hitung Lot',
      tab: 'calculator',
      theme: 'orange',
      graphic: 'grid',
    },
    {
      num: '03.',
      title: 'Simulasi Probabilitas',
      description:
        'Uji skenario winrate dan risk-reward Anda pada 50 transaksi ke depan sebelum menerapkannya di akun live.',
      action: 'Uji Skenario',
      tab: 'probability',
      theme: 'white',
      graphic: 'curve',
    },
  ];

  return (
    <section id="fitur" className="bg-[#090909] text-white">
      {/* 00:07–00:09 — Colossal Interactive Typography Stack */}
      <div className="mx-auto max-w-[1400px] px-5 pt-24 pb-20 sm:px-8 lg:px-10 lg:pt-32">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-white/15 pb-12">
          <p className="text-xs font-bold text-orange-500">Alur Kerja Terpadu</p>
          <h2 className="font-display max-w-md text-[clamp(2rem,4vw,3.35rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-white md:text-right [text-wrap:balance]">
            Bagaimana NMC FX Membantu Anda
          </h2>
        </div>

        <div className="divide-y divide-white/15 border-b border-white/15">
          {rows.map((row) => {
            const isActive = hoveredId === row.id;
            return (
              <button
                key={row.id}
                type="button"
                onMouseEnter={() => setHoveredId(row.id)}
                onFocus={() => setHoveredId(row.id)}
                onClick={() => onSelectWorkspaceTab(row.tab)}
                className="group relative flex w-full flex-col gap-6 py-10 text-left transition-colors duration-300 md:flex-row md:items-center md:justify-between md:py-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <div className="max-w-sm shrink-0">
                  <p className="text-sm leading-relaxed text-neutral-400 group-hover:text-neutral-200 transition-colors">
                    {row.description}
                  </p>
                  <p className="mt-4 font-mono text-xs tabular-nums text-orange-400">
                    {row.metricLabel}: {row.metricValue}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-6 md:flex-1 md:justify-end md:gap-12">
                  <motion.span
                    animate={{ x: isActive ? 14 : 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`font-display text-[clamp(3.25rem,8vw,6.75rem)] font-extrabold leading-[0.9] tracking-[-0.04em] transition-colors duration-300 ${
                      isActive ? 'text-white' : 'text-neutral-500'
                    }`}
                  >
                    {row.title}
                  </motion.span>
                  <motion.span
                    animate={{
                      x: isActive ? 10 : 0,
                      color: isActive ? '#EA580C' : '#737373',
                    }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center md:h-16 md:w-16"
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-9 w-9 md:h-12 md:w-12 stroke-[1.75]" />
                  </motion.span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 00:10 — Bold Orange / Black / White Geometric Feature Cards (NO building photos) */}
      <div className="mx-auto max-w-[1400px] px-5 pt-10 pb-28 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-12">
          <h2 className="font-display max-w-md text-[clamp(1.9rem,3.4vw,2.9rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
            Melampaui Jurnal Biasa
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
            Seluruh instrumen evaluasi risiko dan probabilitas terintegrasi dalam satu ruang kerja cepat berbasis cloud.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {capabilityCards.map((card, idx) => {
            const isWhite = card.theme === 'white';
            const isOrange = card.theme === 'orange';
            const containerClass = isOrange
              ? 'bg-orange-600 text-white'
              : isWhite
              ? 'bg-white text-[#090909]'
              : 'bg-[#141416] text-white border border-neutral-800';
            const descClass = isOrange
              ? 'text-white/90'
              : isWhite
              ? 'text-neutral-600'
              : 'text-neutral-400';
            const numClass = isOrange
              ? 'text-[#090909]'
              : isWhite
              ? 'text-orange-600'
              : 'text-orange-500';
            const strokeColor = isOrange ? '#090909' : isWhite ? '#EA580C' : '#F97316';

            return (
              <motion.button
                key={card.title}
                type="button"
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: 0.55,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -6 }}
                onClick={() => onSelectWorkspaceTab(card.tab)}
                className={`group relative flex min-h-[380px] w-full flex-col justify-between overflow-hidden rounded-2xl p-7 text-left transition-shadow ${containerClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500`}
              >
                <div className="flex items-start justify-between">
                  <span className={`font-mono text-sm font-bold tabular-nums ${numClass}`}>
                    {card.num}
                  </span>

                  {/* Clean vector data art */}
                  {card.graphic === 'bars' && (
                    <svg viewBox="0 0 120 72" className="h-16 w-28" fill="none" aria-hidden="true">
                      {[12, 34, 56, 78, 100].map((x, i) => {
                        const h = [26, 44, 34, 58, 66][i];
                        return (
                          <rect
                            key={x}
                            x={x}
                            y={70 - h}
                            width="12"
                            height={h}
                            rx="2"
                            fill={i === 4 ? '#FFFFFF' : strokeColor}
                            opacity={0.45 + i * 0.13}
                          />
                        );
                      })}
                    </svg>
                  )}
                  {card.graphic === 'grid' && (
                    <svg viewBox="0 0 120 72" className="h-16 w-28" fill="none" aria-hidden="true">
                      <rect x="8" y="8" width="104" height="56" rx="6" stroke={strokeColor} strokeWidth="2" opacity="0.4" />
                      <line x1="8" y1="36" x2="112" y2="36" stroke={strokeColor} strokeWidth="2" strokeDasharray="4 4" />
                      <circle cx="60" cy="36" r="10" fill={strokeColor} />
                      <circle cx="60" cy="36" r="4" fill="#FFFFFF" />
                    </svg>
                  )}
                  {card.graphic === 'curve' && (
                    <svg viewBox="0 0 120 72" className="h-16 w-28" fill="none" aria-hidden="true">
                      <path
                        d="M 8 60 Q 45 58 64 34 T 112 10"
                        stroke={strokeColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      <circle cx="112" cy="10" r="5" fill="#090909" stroke={strokeColor} strokeWidth="2.5" />
                    </svg>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-2xl font-extrabold tracking-tight">
                    {card.title}
                  </h3>
                  <p className={`mt-2.5 text-sm leading-relaxed ${descClass}`}>
                    {card.description}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold">
                    <span>{card.action}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
