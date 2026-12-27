import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedTrades';
import { SafeImage } from './MotionPrimitives';

interface HeroPortalSectionProps {
  onStartJournal: () => void;
}

export function HeroPortalSection({ onStartJournal }: HeroPortalSectionProps) {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Hero stage (0.0 -> 0.42): original NMC FX dark architectural scene scales forward smoothly
  const heroBgScale = useTransform(scrollYProgress, [0, 0.55], [1, 1.16]);
  const heroBgY = useTransform(scrollYProgress, [0, 0.55], ['0%', '-6%']);
  const heroCopyOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);
  const heroCopyY = useTransform(scrollYProgress, [0, 0.28], [0, -70]);

  // Obsidian veil sweep (0.2 -> 0.55) recreating the portal transition in NMC FX's dark palette
  const veilOpacity = useTransform(scrollYProgress, [0.18, 0.44, 0.78, 0.96], [0, 0.92, 0.94, 1]);

  // Giant knockout text-mask + original NMC FX emblem zoom (0.22 -> 0.92)
  const portalOpacity = useTransform(scrollYProgress, [0.22, 0.36, 0.76, 0.92], [0, 1, 1, 0]);
  const portalScale = useTransform(scrollYProgress, [0.22, 0.6, 0.92], [0.76, 1.04, 1.38]);
  const portalY = useTransform(scrollYProgress, [0.22, 0.65, 0.92], [60, 0, -45]);

  // Subtle city glow reveal right behind the exit
  const exitCityOpacity = useTransform(scrollYProgress, [0.72, 0.94], [0, 0.16]);

  return (
    <section
      id="beranda"
      ref={containerRef}
      className="relative h-[220vh] w-full bg-[#090909]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Stage 1 Background: Original NMC FX dark architectural abstract */}
        <motion.div
          style={{ scale: heroBgScale, y: heroBgY }}
          className="absolute inset-0 will-change-transform"
        >
          <SafeImage
            src={ASSET_IMAGES.originalAbstract}
            alt="Arsitektur kaca modern NMC FX"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090909]/85 via-[#090909]/60 to-[#090909]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(234,88,12,0.16),transparent_55%)]" />
        </motion.div>

        {/* Stage 1 Hero Typography + original logo emblem */}
        <motion.div
          style={{ opacity: heroCopyOpacity, y: heroCopyY }}
          className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7 overflow-hidden rounded-2xl border border-neutral-800 bg-black p-2 shadow-2xl"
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
            transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="font-display max-w-4xl text-[clamp(2.5rem,6vw,5.25rem)] font-extrabold leading-[1.03] tracking-[-0.03em] text-white [text-wrap:balance]"
          >
            Catat Yang <span className="text-orange-500">Menentukan</span>
          </motion.h1>

          <motion.p
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.75, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-xl text-base sm:text-lg font-medium leading-relaxed text-neutral-300"
          >
            Platform jurnal trading modern untuk member NMC FX dengan kalkulasi profit, loss, pips, risk-reward, dan winrate otomatis.
          </motion.p>

          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.75, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex items-center gap-4"
          >
            <button
              type="button"
              onClick={onStartJournal}
              className="group inline-flex items-center gap-2 rounded-lg bg-orange-600 px-7 py-3 text-sm font-semibold text-white hover:bg-orange-500 transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090909]"
            >
              <span>Mulai Jurnal Trade</span>
              <ArrowDownRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>
          </motion.div>
        </motion.div>

        {/* Stage 2 Obsidian Veil */}
        <motion.div
          style={{ opacity: veilOpacity }}
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-[#090909] via-[#0e0e10] to-[#090909] will-change-[opacity]"
        />

        {/* Subtle tower silhouette wash entering near bottom of portal */}
        <motion.div
          style={{ opacity: exitCityOpacity }}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <SafeImage
            src={ASSET_IMAGES.darkTower}
            alt="Siluet menara finansial gelap"
            className="h-full w-full object-cover"
          />
        </motion.div>

        {/* Stage 2 Giant Knockout Text-Mask + Original NMC FX Emblem Portal */}
        <motion.div
          style={{ opacity: portalOpacity, scale: portalScale, y: portalY }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center will-change-[transform,opacity]"
          aria-hidden="true"
        >
          <div className="mb-4 rounded-2xl border border-orange-500/30 bg-black/90 p-2.5 shadow-2xl">
            <SafeImage
              src={ASSET_IMAGES.emblem}
              alt="Logo NMC FX"
              className="h-16 w-auto sm:h-24 object-contain"
            />
          </div>
          <span
            className="knockout-text-mask font-display select-none text-[clamp(4.2rem,19vw,15.5rem)] font-extrabold leading-[0.86] tracking-[-0.045em]"
            style={{
              backgroundImage: `linear-gradient(120deg, #f5f5f5 0%, #f5f5f5 48%, #f97316 55%, #ea580c 100%)`,
            }}
          >
            NMC FX
          </span>
          <span className="font-display mt-3 select-none text-[clamp(1.25rem,3.6vw,2.6rem)] font-bold leading-none tracking-[-0.02em] text-neutral-300">
            Jurnal Trading
          </span>
        </motion.div>

        {/* Subtle scroll cue */}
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
