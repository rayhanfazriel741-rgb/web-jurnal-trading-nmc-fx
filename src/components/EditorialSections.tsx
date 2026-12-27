import { useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ASSET_IMAGES, MEMBER_TESTIMONIALS } from '../data/seedTrades';
import { ParallaxFrame, SafeImage, ScrollWordReveal } from './MotionPrimitives';

export function EditorialSections() {
  const chevronRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: chevronProgress } = useScroll({
    target: chevronRef,
    offset: ['start end', 'end start'],
  });

  // Opposite/staggered horizontal glide on the three giant chevron-clipped frames
  const chevronX1 = useTransform(chevronProgress, [0, 1], [-55, 35]);
  const chevronX2 = useTransform(chevronProgress, [0, 1], [-25, 55]);
  const chevronX3 = useTransform(chevronProgress, [0, 1], [15, 85]);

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
    <div id="metodologi" className="bg-[#090909] text-neutral-100">
      {/* 00:03 — Editorial Kinetic Split with Scroll Word-by-Word Reveal */}
      <section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-16">
          <div className="lg:col-span-6">
            <ParallaxFrame
              src={ASSET_IMAGES.editorialDesk}
              alt="Meja analisis trader minimalis dengan pemandangan gedung berkabut"
              className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[460px] rounded-xl border border-neutral-800 bg-[#111113]"
              distance={32}
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-6 py-2">
            <div>
              <p className="text-xs font-medium text-orange-400 mb-6">
                Filosofi NMC FX · Disiplin Berbasis Data
              </p>
              <ScrollWordReveal
                dark
                text="Trading bukan soal tebakan. Bukan soal satu sinyal beruntung. Kami membantu Anda melangkah dengan jelas lewat catatan rapi, perhitungan risiko terukur, dan evaluasi objektif di setiap sesi pasar."
                className="font-display text-[clamp(1.7rem,3vw,2.65rem)] font-semibold leading-[1.2] tracking-[-0.025em]"
              />
            </div>

            <div className="mt-12 grid grid-cols-2 gap-8 border-t border-neutral-800 pt-8 sm:grid-cols-3">
              <div>
                <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                  1–1.5%
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Batas risiko sehat per posisi
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold tabular-nums text-orange-400">
                  1:2.0+
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Target rasio risk-reward ideal
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-mono text-2xl font-semibold tabular-nums text-white">
                  3 Sesi
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Asia, London, dan New York
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 00:04 — Kinetic Horizontal Chevron / Arrow-Mask Filmstrip on #0e0e10 */}
      <section
        ref={chevronRef}
        className="overflow-hidden border-y border-neutral-800 bg-[#0e0e10] py-24 lg:py-32"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display max-w-2xl text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
              Ini bukan sekadar catatan transaksi.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
              Tiga fase yang terus bergerak seirama pada setiap eksekusi member NMC FX.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-4">
            {[
              {
                label: 'Analisis',
                sub: 'Struktur pasar & batas risiko',
                image: ASSET_IMAGES.originalAbstract,
                alt: 'Arsitektur kaca modern NMC FX',
                x: chevronX1,
              },
              {
                label: 'Eksekusi',
                sub: 'Lot presisi & harga masuk disiplin',
                image: ASSET_IMAGES.chevronAtrium,
                alt: 'Atrium arsitektur modern dengan cahaya diagonal tegas',
                x: chevronX2,
              },
              {
                label: 'Evaluasi',
                sub: 'Audit psikologi & pola menang',
                image: ASSET_IMAGES.darkTower,
                alt: 'Fasad menara gelap dengan garis cahaya jingga',
                x: chevronX3,
              },
            ].map((item, idx) => (
              <motion.div
                key={item.label}
                style={{ x: item.x }}
                className="relative will-change-transform"
              >
                <div
                  className="group relative aspect-[4/3] w-full overflow-hidden bg-[#141416]"
                  style={{
                    clipPath: 'polygon(0% 0%, 78% 0%, 100% 50%, 78% 100%, 0% 100%, 20% 50%)',
                  }}
                >
                  <SafeImage
                    src={item.image}
                    alt={item.alt}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#090909]/88 via-[#090909]/55 to-[#090909]/25" />
                  <div className="absolute inset-0 flex flex-col justify-center pl-[24%] pr-10 text-white">
                    <span className="font-mono text-xs tabular-nums text-orange-400">
                      0{idx + 1}.
                    </span>
                    <span className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
                      {item.label}
                    </span>
                    <span className="mt-1.5 text-xs sm:text-sm text-neutral-300">
                      {item.sub}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <p className="mt-12 max-w-2xl text-sm sm:text-base leading-relaxed text-neutral-400">
            Saat Anda merekam setiap alasan entry dan hasil akhirnya, Anda berhenti mengulang kesalahan yang sama — dan mulai memperkuat kebiasaan yang terbukti menguntungkan.
          </p>
        </div>
      </section>

      {/* 00:05–00:06 — Numbered Discipline Pillars + Interactive Member Story Split */}
      <section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
        {/* Clean staggered 3-step editorial index */}
        <div className="grid grid-cols-1 gap-10 border-b border-neutral-800 pb-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.025em] text-white [text-wrap:balance]">
              Jangan menebak arah. Kelola probabilitas.
            </h2>
          </div>

          <div className="lg:col-span-8 divide-y divide-neutral-800">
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
                <span className="font-mono text-sm font-semibold tabular-nums text-orange-500 shrink-0">
                  {step.num}
                </span>
                <div className="max-w-xl">
                  <h3 className="font-display text-xl font-bold tracking-tight text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-neutral-400">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 00:06 — Member Story Split */}
        <div className="mt-20 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-14">
          <div className="lg:col-span-5">
            <h2 className="font-display mb-8 text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
              Jangan Cuma Percaya Kata Kami.
            </h2>
            <ParallaxFrame
              src={ASSET_IMAGES.storyTrader}
              alt="Member NMC FX memeriksa buku catatan jurnal trading di ruang kerja"
              className="aspect-[3/4] max-h-[500px] w-full rounded-xl border border-neutral-800 bg-[#111113]"
              distance={26}
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-7 lg:pt-20">
            <div className="rounded-xl border border-neutral-800 bg-[#111113] p-8 sm:p-10 flex flex-col justify-between h-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTestimonial.id}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="max-w-2xl"
                >
                  <p className="text-xs font-medium text-neutral-400">
                    {activeTestimonial.style} · {activeTestimonial.city}
                  </p>
                  <blockquote className="mt-6 font-display text-[clamp(1.35rem,2.4vw,1.95rem)] font-medium leading-[1.35] tracking-[-0.02em] text-neutral-100">
                    “{activeTestimonial.quote}”
                  </blockquote>
                  <p className="mt-6 font-mono text-sm font-medium text-orange-400">
                    {activeTestimonial.metric}
                  </p>
                  <div className="mt-8">
                    <p className="text-sm font-semibold text-white">
                      {activeTestimonial.name}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {activeTestimonial.role}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-10 flex items-center justify-between border-t border-neutral-800 pt-6">
                <span className="font-mono text-xs tabular-nums text-neutral-500">
                  0{testimonialIndex + 1} / 0{MEMBER_TESTIMONIALS.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Cerita member sebelumnya"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-700 text-neutral-200 hover:border-orange-500 hover:bg-orange-600 hover:text-white transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Cerita member berikutnya"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-700 text-neutral-200 hover:border-orange-500 hover:bg-orange-600 hover:text-white transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
