import { motion } from 'framer-motion';
import { useEffect, useMemo } from 'react';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';

export function winTier(x: number): { label: string; level: number } | null {
  if (x >= 100) return { label: 'LEGENDÄR', level: 4 };
  if (x >= 50) return { label: 'EPIC WIN', level: 3 };
  if (x >= 25) return { label: 'MEGA WIN', level: 2 };
  if (x >= 10) return { label: 'BIG WIN', level: 1 };
  return null;
}

export function BigWin({ amount, x, accent, onDone, reduced }: { amount: number; x: number; accent: string; onDone: () => void; reduced: boolean }) {
  const tier = winTier(x)!;
  const coins = useMemo(
    () =>
      Array.from({ length: reduced ? 0 : 26 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.4,
        dur: 1.6 + Math.random() * 1.2,
        size: 16 + Math.random() * 18,
        rot: Math.random() * 720 - 360,
        key: i,
      })),
    [reduced],
  );
  useEffect(() => {
    const t = setTimeout(onDone, 3600 + tier.level * 400);
    return () => clearTimeout(t);
  }, [onDone, tier.level]);
  return (
    <motion.div
      className="fixed inset-0 z-40 flex cursor-pointer items-center justify-center overflow-hidden bg-black/60"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onDone}
    >
      <motion.div
        className="spin-slow absolute h-[140vmax] w-[140vmax]"
        style={{ background: `repeating-conic-gradient(from 0deg, ${accent}33 0deg 8deg, transparent 8deg 22deg)` }}
      />
      {coins.map((c) => (
        <motion.div
          key={c.key}
          className="absolute top-0"
          style={{ left: `${c.left}%` }}
          initial={{ y: '-10vh', rotate: 0 }}
          animate={{ y: '110vh', rotate: c.rot }}
          transition={{ duration: c.dur, delay: c.delay, repeat: Infinity, ease: 'easeIn' }}
        >
          <Coin size={c.size} />
        </motion.div>
      ))}
      <motion.div
        className="relative text-center"
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
      >
        <div
          className="font-display gold-text text-5xl font-black tracking-wider sm:text-7xl"
          style={{ filter: `drop-shadow(0 4px 0 #5a3a08) drop-shadow(0 0 30px ${accent})` }}
        >
          {tier.label}
        </div>
        <div className="mt-4 flex items-center justify-center gap-2 text-4xl font-black sm:text-5xl">
          <Coin size={40} />
          <CountUp value={amount} duration={2200} className="text-white drop-shadow-[0_0_14px_rgba(255,226,138,.8)]" />
        </div>
        <div className="mt-2 text-sm font-semibold text-white/60">{x.toFixed(1).replace('.', ',')}× Einsatz · virtuelle Credits</div>
        <div className="mt-8 text-[11px] tracking-widest text-white/40 uppercase">Tippen zum Fortfahren</div>
      </motion.div>
    </motion.div>
  );
}
