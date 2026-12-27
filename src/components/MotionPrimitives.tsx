import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'NMC FX',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-neutral-800 via-neutral-900 to-black text-neutral-400 ${className}`}
      >
        <span className="font-display text-sm font-semibold tracking-tight opacity-70">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface RevealWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  dark?: boolean;
}

function RevealWord({ word, progress, range, dark = true }: RevealWordProps) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  const y = useTransform(progress, range, [6, 0]);

  return (
    <motion.span
      style={{ opacity, y }}
      className={`inline-block mr-[0.26em] will-change-[transform,opacity] ${
        dark ? 'text-neutral-100' : 'text-[#0B0D10]'
      }`}
    >
      {word}
    </motion.span>
  );
}

interface ScrollWordRevealProps {
  text: string;
  className?: string;
  dark?: boolean;
}

export function ScrollWordReveal({
  text,
  className = '',
  dark = true,
}: ScrollWordRevealProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.85', 'end 0.45'],
  });

  const words = text.split(' ');

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, index) => {
        const start = index / words.length;
        const end = Math.min(1, start + 1.4 / words.length);
        return (
          <RevealWord
            key={`${word}-${index}`}
            word={word}
            progress={scrollYProgress}
            range={[start * 0.85, end * 0.92]}
            dark={dark}
          />
        );
      })}
    </p>
  );
}

interface ParallaxFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  distance?: number;
}

export function ParallaxFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  distance = 40,
}: ParallaxFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-distance, distance]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.08, 1.03, 1.08]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y, scale }}
        className="h-full w-full will-change-transform"
      >
        <SafeImage
          src={src}
          alt={alt}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      </motion.div>
    </div>
  );
}
