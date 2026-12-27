import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ASSET_IMAGES } from '../data/seedTrades';
import { SafeImage } from './MotionPrimitives';

interface HeaderProps {
  isAuthenticated: boolean;
  onPrimaryAction: () => void;
}

export function Header({ isAuthenticated, onPrimaryAction }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled
          ? 'bg-[#090909]/92 backdrop-blur-md border-b border-white/10'
          : 'bg-[#090909]/40 backdrop-blur-xs border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Original NMC FX emblem + wordmark */}
        <a
          href="#beranda"
          className="flex items-center gap-2.5 font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-md"
        >
          <SafeImage
            src={ASSET_IMAGES.emblem}
            alt="Logo NMC FX"
            fallbackLabel="FX"
            className="h-8 w-8 rounded-lg bg-black object-contain p-0.5 border border-neutral-800 shrink-0"
          />
          <span>
            NMC <span className="text-orange-500">FX</span>
          </span>
        </a>

        {/* Zone 2: 4 single-line nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-300"
        >
          <a
            href="#metodologi"
            className="hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Metodologi
          </a>
          <a
            href="#fitur"
            className="hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Fitur
          </a>
          <a
            href="#panduan"
            className="hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Panduan
          </a>
          <button
            type="button"
            onClick={onPrimaryAction}
            className="hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
          >
            Area Member
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="rounded-lg bg-orange-600 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-500 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {isAuthenticated ? 'Buka Dashboard' : 'Masuk Member'}
          </button>
        </div>
      </div>
    </motion.header>
  );
}
