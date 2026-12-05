import { AnimatePresence, motion } from 'framer-motion';
import { Award, Sparkles, Target, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import { useGame } from '../state/store';
import { sound } from '../audio/sound';

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);
  const first = toasts[0];
  useEffect(() => {
    if (!first) return;
    if (first.kind === 'level') sound.levelUp();
    else sound.coin();
    const t = setTimeout(() => dismiss(first.id), first.kind === 'level' ? 4200 : 3200);
    return () => clearTimeout(t);
  }, [first, dismiss]);
  const Icon = first?.kind === 'level' ? Trophy : first?.kind === 'achievement' ? Award : first?.kind === 'challenge' ? Target : Sparkles;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-safe">
      <AnimatePresence mode="wait">
        {first && (
          <motion.button
            key={first.id}
            onClick={() => dismiss(first.id)}
            className="gold-border pointer-events-auto mt-2 flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-left shadow-2xl"
            initial={{ y: -80, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%,#fff6c7,#f5c84c 50%,#8a5a10)' }}>
              <Icon size={20} className="text-[#3a2400]" />
            </div>
            <div className="min-w-0">
              <div className="gold-text text-sm font-bold">{first.title}</div>
              {first.text && <div className="line-clamp-2 text-xs text-white/70">{first.text}</div>}
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
