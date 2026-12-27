import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { ASSET_IMAGES, EDITORIAL_ARTICLES } from '../data/seedTrades';
import type { EditorialArticle, WorkspaceTab } from '../types/trading';
import { SafeImage } from './MotionPrimitives';

interface EditorialFooterProps {
  onSelectWorkspaceTab: (tab: WorkspaceTab) => void;
}

export function EditorialFooter({ onSelectWorkspaceTab }: EditorialFooterProps) {
  const [selectedArticle, setSelectedArticle] = useState<EditorialArticle | null>(null);
  const [email, setEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [newsletterError, setNewsletterError] = useState('');

  const footerWordRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: footerWordRef,
    offset: ['start end', 'end end'],
  });

  // Monumental wordmark rises smoothly as user reaches the footer
  const wordY = useTransform(scrollYProgress, [0, 1], [68, 0]);
  const wordScale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterError('Masukkan alamat email yang valid.');
      setNewsletterMsg('');
      return;
    }
    setNewsletterError('');
    setNewsletterMsg('Terima kasih. Ringkasan evaluasi mingguan akan dikirim ke email Anda.');
    setEmail('');
  };

  return (
    <>
      {/* 00:11 — Editorial Evaluation Guides Band on #0e0e10 */}
      <section className="bg-[#0e0e10] border-t border-neutral-800 py-24 lg:py-28 text-neutral-100">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-12">
            <h2 className="font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-bold tracking-[-0.03em] text-white">
              Catatan & Panduan Evaluasi
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400">
              Bacaan singkat untuk menjaga konsistensi eksekusi.
            </p>
          </div>

          <div className="divide-y divide-neutral-800 border-t border-b border-neutral-800">
            {EDITORIAL_ARTICLES.map((article) => (
              <article
                key={article.id}
                className="group grid grid-cols-1 gap-8 py-10 md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-7 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                    <span className="text-orange-400">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="font-display text-[clamp(1.4rem,2.5vw,2.1rem)] font-bold leading-[1.15] tracking-[-0.025em] text-white group-hover:text-orange-400 transition-colors">
                    {article.title}
                  </h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-neutral-400">
                    {article.excerpt}
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-orange-400 transition-colors"
                    >
                      <span>Baca Selengkapnya</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedArticle(article)}
                  className="md:col-span-5 aspect-[16/10] w-full overflow-hidden rounded-xl border border-neutral-800 bg-[#141416] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                >
                  <SafeImage
                    src={article.image}
                    alt={article.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 00:12 — Monumental #090909 Footer with Original Logo + Scroll-Rising NMC FX Wordmark */}
      <footer ref={footerWordRef} className="overflow-hidden border-t border-neutral-800 bg-[#090909] text-white pt-20">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 gap-12 pb-16 md:grid-cols-12">
            {/* Left newsletter block */}
            <div className="md:col-span-5">
              <div className="mb-5 flex items-center gap-3">
                <SafeImage
                  src={ASSET_IMAGES.emblem}
                  alt="Logo NMC FX"
                  fallbackLabel="FX"
                  className="h-10 w-10 rounded-lg border border-neutral-800 bg-black object-contain p-0.5"
                />
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  NMC FX
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-white">
                Berlangganan Catatan Mingguan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400 max-w-sm">
                Dapatkan rangkuman disiplin risiko dan evaluasi sesi market langsung dari komunitas NMC FX.
              </p>

              <form onSubmit={handleSubscribe} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  aria-label="Alamat email"
                  className="h-11 flex-1 border-b border-neutral-700 bg-transparent px-1 text-sm text-white placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 rounded-lg bg-orange-600 px-6 text-xs font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap"
                >
                  Daftar
                </button>
              </form>

              {newsletterError && (
                <p role="alert" className="mt-2 text-xs text-red-400">
                  {newsletterError}
                </p>
              )}
              {newsletterMsg && (
                <p role="status" className="mt-2 text-xs text-emerald-400">
                  {newsletterMsg}
                </p>
              )}
            </div>

            {/* Right navigation columns */}
            <div className="md:col-span-7 grid grid-cols-2 gap-8 sm:grid-cols-3 md:justify-items-end">
              <div>
                <h3 className="text-xs font-semibold text-neutral-400">Navigasi</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
                  <li>
                    <a href="#beranda" className="hover:text-orange-400 transition-colors">
                      Beranda
                    </a>
                  </li>
                  <li>
                    <a href="#metodologi" className="hover:text-orange-400 transition-colors">
                      Metodologi
                    </a>
                  </li>
                  <li>
                    <a href="#fitur" className="hover:text-orange-400 transition-colors">
                      Fitur
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-neutral-400">Ruang Kerja</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-neutral-200">
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectWorkspaceTab('overview')}
                      className="hover:text-orange-400 transition-colors"
                    >
                      Ringkasan
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectWorkspaceTab('journal')}
                      className="hover:text-orange-400 transition-colors"
                    >
                      Jurnal Trade
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectWorkspaceTab('calculator')}
                      className="hover:text-orange-400 transition-colors"
                    >
                      Kalkulator Lot
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectWorkspaceTab('probability')}
                      className="hover:text-orange-400 transition-colors"
                    >
                      Probabilitas
                    </button>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h3 className="text-xs font-semibold text-neutral-400">Komunitas</h3>
                <p className="mt-4 text-sm text-neutral-200 leading-relaxed">
                  NMC FX Community
                  <br />
                  <span className="text-neutral-400">No MC Community FX</span>
                  <br />
                  <span className="text-neutral-400">Indonesia · Sejak 2023</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-800 py-5 text-xs text-neutral-500">
            <p>© 2026 NMC FX Jurnal Trading. Seluruh hak cipta dilindungi.</p>
            <p>Trading memiliki risiko. Gunakan manajemen risiko yang disiplin.</p>
          </div>
        </div>

        {/* Giant monumental cropped wordmark rising on scroll in original white + orange */}
        <motion.div
          style={{ y: wordY, scale: wordScale }}
          className="flex w-full justify-center px-4 pt-2 select-none pointer-events-none will-change-transform"
          aria-hidden="true"
        >
          <span className="font-display text-[clamp(4.8rem,23vw,20rem)] font-extrabold leading-[0.76] tracking-[-0.055em]">
            <span className="text-neutral-100">NMC </span>
            <span className="text-orange-500">FX</span>
          </span>
        </motion.div>
      </footer>

      {/* Article Reader Modal */}
      <AnimatePresence>
        {selectedArticle && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedArticle(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-neutral-800 bg-[#111113] p-6 sm:p-8 text-neutral-100 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs text-neutral-400">
                  <span className="text-orange-400">{selectedArticle.category}</span> ·{' '}
                  {selectedArticle.date} · {selectedArticle.readTime}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  aria-label="Tutup artikel"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2
                id="article-modal-title"
                className="mt-3 font-display text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-white"
              >
                {selectedArticle.title}
              </h2>
              <div className="mt-5 aspect-[16/9] w-full overflow-hidden rounded-lg border border-neutral-800 bg-[#090909]">
                <SafeImage
                  src={selectedArticle.image}
                  alt={selectedArticle.imageAlt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-6 space-y-4 text-sm sm:text-base leading-relaxed text-neutral-300">
                {selectedArticle.paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="mt-8 flex justify-end border-t border-neutral-800 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArticle(null);
                    onSelectWorkspaceTab('probability');
                  }}
                  className="rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-orange-500 transition-colors"
                >
                  Coba Simulasi Probabilitas
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
