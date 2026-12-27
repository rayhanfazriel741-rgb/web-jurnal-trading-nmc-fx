import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight, LogIn } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedTrades';
import { SafeImage } from './MotionPrimitives';

interface HeroPortalSectionProps {
  isAuthenticated: boolean;
  onStartJournal: () => void;
  onOpenAuth: () => void;
}

const CANDLES = [
  { x: 90, open: 280, close: 220, high: 205, low: 298, bull: true },
  { x: 155, open: 225, close: 255, high: 210, low: 272, bull: false },
  { x: 220, open: 252, close: 190, high: 174, low: 266, bull: true },
  { x: 285, open: 194, close: 152, high: 138, low: 208, bull: true },
  { x: 350, open: 154, close: 176, high: 140, low: 194, bull: false },
  { x: 415, open: 176, close: 112, high: 95, low: 186, bull: true },
  { x: 480, open: 115, close: 135, high: 102, low: 155, bull: false },
  { x: 545, open: 132, close: 78, high: 62, low: 148, bull: true },
  { x: 610, open: 80, close: 96, high: 68, low: 114, bull: false },
  { x: 675, open: 94, close: 48, high: 32, low: 108, bull: true },
];

export function HeroPortalSection({
  isAuthenticated,
  onStartJournal,
  onOpenAuth,
}: HeroPortalSectionProps) {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Hero stage (0 -> 0.42): geometric candlestick backdrop scales & glides smoothly
  const gridScale = useTransform(scrollYProgress, [0, 0.55], [1, 1.18]);
  const gridY = useTransform(scrollYProgress, [0, 0.55], ['0%', '-8%']);
  const heroCopyOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);
  const heroCopyY = useTransform(scrollYProgress, [0, 0.28], [0, -70]);

  // Dramatic full-bleed ORANGE portal sweep (0.18 -> 0.94)
  const orangeSweepOpacity = useTransform(
    scrollYProgress,
    [0.18, 0.42, 0.78, 0.98],
    [0, 1, 1, 0]
  );

  // White base canvas fading in at the very end so we land cleanly onto white editorial section
  const exitWhiteOpacity = useTransform(scrollYProgress, [0.82, 1], [0, 1]);

  // Colossal NMC FX portal wordmark + logo zoom
  const portalOpacity = useTransform(
    scrollYProgress,
    [0.24, 0.38, 0.76, 0.92],
    [0, 1, 1, 0]
  );
  const portalScale = useTransform(scrollYProgress, [0.24, 0.62, 0.92], [0.76, 1.04, 1.38]);
  const portalY = useTransform(scrollYProgress, [0.24, 0.64, 0.92], [58, 0, -42]);

  return (
    <section
      id="beranda"
      ref={containerRef}
      className="relative h-[220vh] w-full bg-[#090909]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Stage 1 Background: Bold black canvas + subtle geometric grid & kinetic candlesticks (NO building photos) */}
        <motion.div
          style={{ scale: gridScale, y: gridY }}
          className="absolute inset-0 will-change-transform"
          aria-hidden="true"
        >
          <div
            className="h-full w-full opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '72px 72px',
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(234,88,12,0.22),transparent_58%)]" />

          {/* Bottom panoramic orange/white candlestick artwork */}
          <svg
            viewBox="0 0 760 340"
            className="absolute bottom-[-2%] left-1/2 w-[min(1200px,125vw)] -translate-x-1/2 opacity-35"
            fill="none"
          >
            <motion.path
              d="M 40 310 L 140 265 L 250 220 L 340 198 L 460 135 L 570 105 L 720 42"
              stroke="#F97316"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            />
            {CANDLES.map((c, idx) => (
              <motion.g
                key={idx}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.08 * idx,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <line
                  x1={c.x}
                  y1={c.high}
                  x2={c.x}
                  y2={c.low}
                  stroke={c.bull ? '#F97316' : '#FFFFFF'}
                  strokeWidth="2.5"
                />
                <rect
                  x={c.x - 12}
                  y={Math.min(c.open, c.close)}
                  width="24"
                  height={Math.max(10, Math.abs(c.close - c.open))}
                  rx="2"
                  fill={c.bull ? '#EA580C' : '#FFFFFF'}
                />
              </motion.g>
            ))}
          </svg>

          <div className="absolute inset-0 bg-gradient-to-b from-[#090909] via-transparent to-[#090909]/80" />
        </motion.div>

        {/* Stage 1 Foreground Typography */}
        <motion.div
          style={{ opacity: heroCopyOpacity, y: heroCopyY }}
          className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7 rounded-2xl border border-orange-500/40 bg-black p-2.5 shadow-2xl"
          >
            <SafeImage
              src={ASSET_IMAGES.emblem}
              alt="Logo NMC FX"
              fallbackLabel="NMC FX"
              className="h-16 w-auto sm:h-20 object-contain"
            />
          </motion.div>

          <motion.h1
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.72, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="font-display max-w-4xl text-[clamp(2.6rem,6.5vw,5.6rem)] font-extrabold leading-[1.01] tracking-[-0.035em] text-white [text-wrap:balance]"
          >
            Catat Yang <span className="text-orange-500">Menentukan</span>
          </motion.h1>

          <motion.p
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-xl text-base sm:text-lg font-medium leading-relaxed text-neutral-300"
          >
            Jurnal trading modern member NMC FX — tersinkronisasi cloud Firebase dengan kalkulasi profit, loss, pips, risk-reward, dan winrate otomatis.
          </motion.p>

          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.72, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={isAuthenticated ? onStartJournal : onOpenAuth}
              className="group inline-flex items-center gap-2 rounded-lg bg-orange-600 px-7 py-3.5 text-sm font-bold text-white hover:bg-orange-500 transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              {isAuthenticated ? (
                <>
                  <span>Buka Jurnal Saya</span>
                  <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk Member</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onStartJournal}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white hover:text-[#090909] transition-colors duration-200 whitespace-nowrap"
            >
              <span>Jelajahi Jurnal</span>
            </button>
          </motion.div>
        </motion.div>

        {/* Stage 2 Dramatic Orange Full-Bleed Portal Sweep */}
        <motion.div
          style={{ opacity: orangeSweepOpacity }}
          className="pointer-events-none absolute inset-0 z-20 bg-orange-600 will-change-[opacity]"
          aria-hidden="true"
        >
          <div
            className="h-full w-full opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #090909 1px, transparent 1px), linear-gradient(to bottom, #090909 1px, transparent 1px)',
              backgroundSize: '84px 84px',
            }}
          />
        </motion.div>

        {/* Exit crisp white transition band into EditorialSections */}
        <motion.div
          style={{ opacity: exitWhiteOpacity }}
          className="pointer-events-none absolute inset-0 z-25 bg-white will-change-[opacity]"
          aria-hidden="true"
        />

        {/* Stage 2 Giant NMC FX Black & White Emblem Portal Zoom */}
        <motion.div
          style={{ opacity: portalOpacity, scale: portalScale, y: portalY }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
          aria-hidden="true"
        >
          <div className="mb-5 rounded-2xl bg-black p-3 shadow-2xl border-2 border-black">
            <SafeImage
              src={ASSET_IMAGES.emblem}
              alt="Logo NMC FX"
              className="h-16 w-auto sm:h-24 object-contain"
            />
          </div>
          <span className="font-display select-none text-[clamp(4.4rem,20vw,16rem)] font-extrabold leading-[0.84] tracking-[-0.05em] text-[#090909]">
            NMC <span className="text-white">FX</span>
          </span>
          <span className="font-display mt-3 select-none text-[clamp(1.2rem,3.6vw,2.6rem)] font-bold leading-none tracking-[-0.02em] text-[#090909]">
            Disiplin · Risiko · Konsistensi
          </span>
        </motion.div>

        {/* Scroll cue */}
        <motion.div
          style={{ opacity: heroCopyOpacity }}
          className="pointer-events-none absolute bottom-7 inset-x-0 z-10 flex justify-center"
        >
          <span className="text-xs font-medium tracking-wide text-neutral-400">
            Gulir untuk menjelajahi
          </span>
        </motion.div>
      </div>
    </section>
  );
}
