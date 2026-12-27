import { useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ASSET_IMAGES, MEMBER_TESTIMONIALS } from '../data/seedTrades';
import { SafeImage, ScrollWordReveal } from './MotionPrimitives';

export function EditorialSections() {
  const chevronRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: chevronProgress } = useScroll({
    target: chevronRef,
    offset: ['start end', 'end start'],
  });

  // Staggered horizontal glide on the three giant chevron frames
  const chevronX1 = useTransform(chevronProgress, [0, 1], [-55, 30]);
  const chevronX2 = useTransform(chevronProgress, [0, 1], [-22, 52]);
  const chevronX3 = useTransform(chevronProgress, [0, 1], [12, 82]);

  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const activeTestimonial = MEMBER_TESTIMONIALS[testimonialIndex];

  const handlePrev = () => {
    setTestimonialIndex((prev) =>
      prev === 0 ? MEMBER_TESTIMONIALS.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setTestimonialIndex((prev) =>
      prev === MEMBER_TESTIMONIALS.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <div id="metodologi" className="bg-white text-[#090909]">
      {/* 00:03 — Crisp WHITE Manifesto Split + Custom Animated Orange/Black/White Chart Artwork */}
      <section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-16">
          <div className="lg:col-span-6">
            <div className="relative flex h-full min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl bg-[#090909] p-7 sm:p-9 text-white">
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.08]"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">
                  Ilustrasi Kurva Disiplin · XAUUSD & Majors
                </span>
                <span className="font-mono text-xs font-bold text-orange-500">
                  RR 1:2.5
                </span>
              </div>

              <svg
                viewBox="0 0 560 220"
                className="relative z-10 my-6 h-[190px] w-full"
                fill="none"
                role="img"
                aria-label="Ilustrasi kurva pertumbuhan ekuitas yang disiplin"
              >
                <defs>
                  <linearGradient id="manifestoArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EA580C" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[40, 90, 140, 190].map((y) => (
                  <line
                    key={y}
                    x1="12"
                    y1={y}
                    x2="548"
                    y2={y}
                    stroke="#262626"
                    strokeDasharray="4 6"
                  />
                ))}
                <motion.path
                  d="M 16 184 L 78 164 L 130 172 L 194 134 L 252 146 L 320 96 L 378 106 L 448 56 L 502 68 L 544 26 L 544 205 L 16 205 Z"
                  fill="url(#manifestoArea)"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.9 }}
                />
                <motion.path
                  d="M 16 184 L 78 164 L 130 172 L 194 134 L 252 146 L 320 96 L 378 106 L 448 56 L 502 68 L 544 26"
                  stroke="#F97316"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
                />
                {[
                  [194, 134],
                  [320, 96],
                  [448, 56],
                  [544, 26],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="5.5"
                    fill="#FFFFFF"
                    stroke="#EA580C"
                    strokeWidth="2.5"
                  />
                ))}
              </svg>

              <div className="relative z-10 flex items-end justify-between border-t border-white/10 pt-5">
                <div>
                  <p className="text-xs text-neutral-400">Prinsip Utama</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    Lindungi Modal, Ulangi Edge
                  </p>
                </div>
                <span className="font-mono text-2xl font-extrabold tabular-nums text-orange-500">
                  +28.4%
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-6 py-2">
            <div>
              <p className="text-xs font-bold text-orange-600 mb-6">
                Filosofi NMC FX · Disiplin Berbasis Data
              </p>
              <ScrollWordReveal
                dark={false}
                text="Trading bukan soal tebakan. Bukan soal satu sinyal beruntung. Kami membantu Anda melangkah dengan jelas lewat catatan rapi, perhitungan risiko terukur, dan evaluasi objektif di setiap sesi pasar."
                className="font-display text-[clamp(1.7rem,3vw,2.65rem)] font-bold leading-[1.18] tracking-[-0.025em]"
              />
            </div>

            <div className="mt-12 grid grid-cols-2 gap-8 border-t border-neutral-200 pt-8 sm:grid-cols-3">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-[#090909]">
                  1–1.5%
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  Batas risiko sehat per posisi
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-orange-600">
                  1:2.0+
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  Target rasio risk-reward ideal
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-mono text-2xl font-bold tabular-nums text-[#090909]">
                  3 Sesi
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  Asia, London, dan New York
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 00:04 — Bold Full-Bleed ORANGE Chevron Filmstrip (NO building photos) */}
      <section
        ref={chevronRef}
        className="overflow-hidden bg-orange-600 py-24 lg:py-32 text-white"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display max-w-2xl text-[clamp(2rem,4vw,3.35rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#090909] [text-wrap:balance]">
              Ini bukan sekadar catatan transaksi.
            </h2>
            <p className="max-w-sm text-sm font-medium leading-relaxed text-white/95">
              Tiga fase yang terus bergerak seirama pada setiap eksekusi member NMC FX.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-4">
            {[
              {
                num: '01.',
                label: 'Analisis',
                sub: 'Struktur pasar & batas risiko',
                bg: 'bg-[#090909] text-white',
                numClass: 'text-orange-500',
                subClass: 'text-neutral-300',
                accentLine: '#F97316',
                x: chevronX1,
              },
              {
                num: '02.',
                label: 'Eksekusi',
                sub: 'Lot presisi & harga masuk disiplin',
                bg: 'bg-white text-[#090909]',
                numClass: 'text-orange-600',
                subClass: 'text-neutral-600',
                accentLine: '#090909',
                x: chevronX2,
              },
              {
                num: '03.',
                label: 'Evaluasi',
                sub: 'Audit psikologi & pola menang',
                bg: 'bg-[#141416] text-white',
                numClass: 'text-orange-500',
                subClass: 'text-neutral-300',
                accentLine: '#FFFFFF',
                x: chevronX3,
              },
            ].map((item) => (
              <motion.div
                key={item.label}
                style={{ x: item.x }}
                className="relative will-change-transform"
              >
                <div
                  className={`group relative aspect-[4/3] w-full overflow-hidden ${item.bg}`}
                  style={{
                    clipPath: 'polygon(0% 0%, 78% 0%, 100% 50%, 78% 100%, 0% 100%, 20% 50%)',
                  }}
                >
                  <svg
                    viewBox="0 0 320 240"
                    className="absolute inset-0 h-full w-full opacity-20"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 20 190 L 90 150 L 145 165 L 220 90 L 300 40"
                      stroke={item.accentLine}
                      strokeWidth="3"
                    />
                    <circle cx="220" cy="90" r="6" fill={item.accentLine} />
                  </svg>
                  <div className="relative z-10 flex h-full flex-col justify-center pl-[24%] pr-10">
                    <span className={`font-mono text-xs font-bold tabular-nums ${item.numClass}`}>
                      {item.num}
                    </span>
                    <span className="font-display mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                      {item.label}
                    </span>
                    <span className={`mt-1.5 text-xs sm:text-sm font-medium ${item.subClass}`}>
                      {item.sub}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <p className="mt-12 max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-[#090909]">
            Saat Anda merekam setiap alasan entry dan hasil akhirnya, Anda berhenti mengulang kesalahan yang sama — dan mulai memperkuat kebiasaan yang terbukti menguntungkan.
          </p>
        </div>
      </section>

      {/* 00:05–00:06 — Crisp WHITE Discipline Pillars + Bold Black/Orange Member Story Card */}
      <section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
        <div className="grid grid-cols-1 gap-10 border-b border-neutral-200 pb-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#090909] [text-wrap:balance]">
              Jangan menebak arah. Kelola probabilitas.
            </h2>
          </div>

          <div className="lg:col-span-8 divide-y divide-neutral-200">
            {[
              {
                num: '01.',
                title: 'Catat Setiap Posisi Secara Konsisten',
                desc: 'Simpan pair, arah Buy atau Sell, sesi market, harga entry, stop loss, take profit, serta alasan psikologis Anda hanya dalam hitungan detik.',
              },
              {
                num: '02.',
                title: 'Ukur Risiko Sebelum Tekan Order',
                desc: 'Hitung ukuran lot ideal untuk XAUUSD maupun major pairs berdasarkan persentase risiko saldo Anda dalam USD atau Rupiah.',
              },
              {
                num: '03.',
                title: 'Baca Pola Kemenangan dari Angka Nyata',
                desc: 'Pantau kurva equity, profit factor, dan performa tiap sesi agar Anda tahu persis kapan harus agresif dan kapan harus menahan diri.',
              },
            ].map((step) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-3 py-7 first:pt-0 sm:flex-row sm:items-baseline sm:gap-10"
              >
                <span className="font-mono text-sm font-bold tabular-nums text-orange-600 shrink-0">
                  {step.num}
                </span>
                <div className="max-w-xl">
                  <h3 className="font-display text-xl font-bold tracking-tight text-[#090909]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-neutral-600">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Member Story Split (NO building photos — bold NMC FX typographic showcase block) */}
        <div className="mt-20 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#090909] p-8 sm:p-10 text-white">
            <div className="flex items-center justify-between">
              <SafeImage
                src={ASSET_IMAGES.emblem}
                alt="Logo NMC FX"
                fallbackLabel="FX"
                className="h-10 w-10 rounded-lg border border-neutral-800 bg-black object-contain p-0.5"
              />
              <span className="font-mono text-xs text-orange-500">
                Suara Member
              </span>
            </div>

            <div className="my-10">
              <h2 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-white [text-wrap:balance]">
                Jangan Cuma Percaya Kata Kami.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                Hasil nyata dari member NMC FX yang membiasakan pencatatan dan evaluasi objektif setiap pekan.
              </p>
            </div>

            <div className="border-t border-white/10 pt-5">
              <p className="font-mono text-xs tabular-nums text-neutral-400">
                Cerita 0{testimonialIndex + 1} dari 0{MEMBER_TESTIMONIALS.length}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-[#F5F5F5] p-8 sm:p-10 flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTestimonial.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-2xl"
              >
                <p className="text-xs font-semibold text-neutral-500">
                  {activeTestimonial.style} · {activeTestimonial.city}
                </p>
                <blockquote className="mt-6 font-display text-[clamp(1.35rem,2.4vw,1.95rem)] font-bold leading-[1.32] tracking-[-0.02em] text-[#090909]">
                  “{activeTestimonial.quote}”
                </blockquote>
                <p className="mt-6 font-mono text-sm font-bold text-orange-600">
                  {activeTestimonial.metric}
                </p>
                <div className="mt-8">
                  <p className="text-sm font-bold text-[#090909]">
                    {activeTestimonial.name}
                  </p>
                  <p className="text-xs text-neutral-600">
                    {activeTestimonial.role}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-10 flex items-center justify-end gap-2 border-t border-neutral-300 pt-6">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Cerita member sebelumnya"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-400 text-[#090909] hover:border-orange-600 hover:bg-orange-600 hover:text-white transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Cerita member berikutnya"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-400 text-[#090909] hover:border-orange-600 hover:bg-orange-600 hover:text-white transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
