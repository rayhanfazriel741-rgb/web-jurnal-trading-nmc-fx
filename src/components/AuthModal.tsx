import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedTrades';
import { SafeImage } from './MotionPrimitives';

interface AuthModalProps {
  open: boolean;
  signingIn: boolean;
  error: string | null;
  onClose: () => void;
  onSignInGoogle: () => void;
}

export function AuthModal({
  open,
  signingIn,
  error,
  onClose,
  onSignInGoogle,
}: AuthModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-neutral-800 bg-[#090909] text-white shadow-2xl"
          >
            {/* Top vibrant orange band */}
            <div className="bg-orange-600 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={ASSET_IMAGES.emblem}
                  alt="Logo NMC FX"
                  fallbackLabel="FX"
                  className="h-10 w-10 rounded-lg bg-black object-contain p-0.5 border border-black/40"
                />
                <div>
                  <h2
                    id="auth-modal-title"
                    className="font-display text-lg font-extrabold tracking-tight text-white"
                  >
                    Masuk Member NMC FX
                  </h2>
                  <p className="text-xs font-medium text-white/90">
                    Sinkronisasi cloud via Firebase Firestore
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup jendela login"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/90 hover:bg-black/20 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <p className="text-sm leading-relaxed text-neutral-300">
                Masuk dengan akun Google Anda agar seluruh catatan transaksi, kalkulasi winrate, dan preferensi saldo tersimpan aman di Firebase dan dapat diakses dari perangkat mana pun.
              </p>

              <ul className="mt-5 space-y-2.5 text-xs text-neutral-300">
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-orange-500" />
                  <span>Pendaftaran akun &amp; penambahan akun baru diverifikasi admin terlebih dahulu</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-orange-500" />
                  <span>Akses penuh Jurnal, Analitik, Probabilitas, dan Kalkulator setelah ACC</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-orange-500" />
                  <span>Data tersimpan privat di cloud Firebase Firestore</span>
                </li>
              </ul>

              <button
                type="button"
                disabled={signingIn}
                onClick={onSignInGoogle}
                className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-5 text-sm font-bold text-[#090909] hover:bg-orange-500 hover:text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5 0-.9-.1-1.3H12z"
                  />
                </svg>
                <span>
                  {signingIn ? 'Menghubungkan akun...' : 'Masuk / Daftar dengan Google'}
                </span>
              </button>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={onClose}
                className="mt-4 w-full text-center text-xs font-medium text-neutral-400 hover:text-white transition-colors"
              >
                Kembali ke beranda
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
