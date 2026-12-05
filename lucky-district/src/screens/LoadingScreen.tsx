import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Logo } from '../ui/Logo';
import { preloadSymbols } from '../art/symbols';
import { MACHINE_ORDER } from '../machines/themes';
import { MACHINE_MATH } from '../machines/math';
import { getReport } from '../engine/math';

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let alive = true;
    const start = performance.now();
    const steps: (() => Promise<unknown> | unknown)[] = [
      () => preloadSymbols(),
      ...MACHINE_ORDER.map((m) => () => getReport(MACHINE_MATH[m])), // exact math tables used by the info screens
      () => document.fonts?.ready,
    ];
    (async () => {
      for (let i = 0; i < steps.length; i++) {
        await steps[i]();
        await new Promise((r) => setTimeout(r, 0));
        if (!alive) return;
        setProgress((i + 1) / steps.length);
      }
      const minTime = 1900;
      const wait = Math.max(0, minTime - (performance.now() - start));
      setTimeout(() => alive && onDone(), wait);
    })();
    return () => {
      alive = false;
    };
  }, [onDone]);

  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-10" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.45 }}>
      <motion.div
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full"
        style={{ background: 'conic-gradient(from 0deg, transparent, rgba(245,200,76,.18), transparent 30%, rgba(255,47,214,.14), transparent 60%, rgba(46,242,255,.12), transparent 85%)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>
        <Logo />
      </motion.div>
      <div className="w-56">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg,#ff2fd6,#f5c84c,#2ef2ff)' }}
            animate={{ width: `${Math.max(6, progress * 100)}%` }}
            transition={{ ease: 'easeOut', duration: 0.4 }}
          />
        </div>
        <p className="mt-3 text-center text-[11px] tracking-[0.3em] text-white/40 uppercase">Slot Arcade wird geladen</p>
      </div>
      <p className="absolute bottom-8 px-8 text-center text-[11px] leading-relaxed text-white/35">
        Reine Spielsimulation mit virtuellen Credits · Kein Echtgeld · Keine Käufe · Keine Auszahlungen
      </p>
    </motion.div>
  );
}
