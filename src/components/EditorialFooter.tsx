import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { ASSET_IMAGES, EDITORIAL_ARTICLES } from '../data/seedTrades';
import type { EditorialArticle, WorkspaceTab } from '../types/trading';
import { SafeImage } from './MotionPrimitives';

interface EditorialFooterProps {
  newsletterSubscribed: boolean;
  onSubscribeNewsletter: (email: string) => Promise<void> | void;
  onSelectWorkspaceTab: (tab: WorkspaceTab) => void;
}

export function EditorialFooter({
  newsletterSubscribed,
  onSubscribeNewsletter,
  onSelectWorkspaceTab,
}: EditorialFooterProps) {
  const [selectedArticle, setSelectedArticle] = useState<EditorialArticle | null>(null);
  const [email, setEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [newsletterError, setNewsletterError] = useState('');

  const footerWordRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: footerWordRef,
    offset: ['start end', 'end end'],
  });

  const wordY = useTransform(scrollYProgress, [0, 1], [68, 0]);
  const wordScale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterError('Masukkan alamat email yang valid.');
      setNewsletterMsg('');
      return;
    }
    setNewsletterError('');
    await onSubscribeNewsletter(trimmed);
    setNewsletterMsg('Terima kasih. Ringkasan evaluasi mingguan berhasil diaktifkan.');
    setEmail('');
  };

  return (
    <>
      {/* 00:11 — Crisp WHITE Editorial Evaluation Guides Band (NO building photos) */}
      <section id="panduan" className="bg-white py-24 lg:py-28 text-[#090909]">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-12">
            <h2 className="font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-extrabold tracking-[-0.03em] text-[#090909]">
              Catatan & Panduan Evaluasi
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600">
              Bacaan singkat untuk menjaga konsistensi eksekusi.
            </p>
          </div>

          <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
            {EDITORIAL_ARTICLES.map((article, idx) => (
              <article
                key={article.id}
                className="group grid grid-cols-1 gap-6 py-10 md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-2">
                  <span className="font-mono text-3xl font-extrabold tabular-nums text-orange-600">
                    0{idx + 1}.
                  </span>
                </div>
                <div className="md:col-span-7 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <span className="font-semibold text-orange-600">{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="font-display text-[clamp(1.35rem,2.4vw,2rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#090909] group-hover:text-orange-600 transition-colors">
                    {article.title}
                  </h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-neutral-600">
                    {article.excerpt}
                  </p>
                </div>
                <div className="md:col-span-3 flex md:justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#090909] px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors whitespace-nowrap"
                  >
                    <span>Baca Panduan</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 00:12 — Monumental #090909 Footer with Original Logo + Scroll-Rising White/Orange Wordmark */}
      <footer ref={footerWordRef} className="overflow-hidden bg-[#090909] text-white pt-20">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 gap-12 pb-16 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="mb-5 flex items-center gap-3">
                <SafeImage
                  src={ASSET_IMAGES.emblem}
                  alt="Logo NMC FX"
                  fallbackLabel="FX"
                  className="h-10 w-10 rounded-lg border border-neutral-800 bg-black object-contain p-0.5"
                />
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  NMC <span className="text-orange-500">FX</span>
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
                  className="h-11 shrink-0 rounded-lg bg-orange-600 px-6 text-xs font-bold text-white hover:bg-orange-500 transition-colors whitespace-nowrap"
                >
                  {newsletterSubscribed ? 'Terdaftar' : 'Daftar'}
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

        <motion.div
          style={{ y: wordY, scale: wordScale }}
          className="flex w-full justify-center px-4 pt-2 select-none pointer-events-none will-change-transform"
          aria-hidden="true"
        >
          <span className="font-display text-[clamp(4.8rem,23vw,20rem)] font-extrabold leading-[0.76] tracking-[-0.055em]">
            <span className="text-white">NMC </span>
            <span className="text-orange-500">FX</span>
          </span>
        </motion.div>
      </footer>

      {/* Article Reader Modal (NO building photo) */}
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
              className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-800 bg-[#090909] p-6 sm:p-8 text-neutral-100 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-neutral-800 pb-4">
                <p className="text-xs text-neutral-400">
                  <span className="font-semibold text-orange-400">{selectedArticle.category}</span> ·{' '}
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
                className="mt-5 font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-white"
              >
                {selectedArticle.title}
              </h2>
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
                  className="rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500 transition-colors"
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
