import { motion } from 'framer-motion';
import { useState } from 'react';
import type { FeatureState } from '../engine/features';
import { useGame } from '../state/store';
import { Button } from '../ui/Button';
import { sound } from '../audio/sound';

type Royal = Extract<FeatureState, { kind: 'royal' }>;

/** Throne room: pick one of the face-down cards to set the free-spin multiplier. */
export function RoyalCards({ feature, onStart }: { feature: Royal; onStart: () => void }) {
  const pick = useGame((s) => s.pickRoyal);
  const [revealAll, setRevealAll] = useState(feature.picked !== null);
  const picked = feature.picked;

  const choose = (i: number) => {
    if (picked !== null) return;
    sound.reveal(true);
    pick(i);
    setTimeout(() => {
      setRevealAll(true);
      sound.bonus();
    }, 900);
  };

  return (
    <motion.div
      className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-hidden p-5"
      style={{ background: 'radial-gradient(80% 60% at 50% 30%, #4a0614 0%, #16030a 60%, #050104 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* throne-room curtains & pillars */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28" style={{ background: 'repeating-linear-gradient(90deg,#5c0618 0 10px,#3a030e 10px 20px)', boxShadow: 'inset -20px 0 40px #000' }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28" style={{ background: 'repeating-linear-gradient(90deg,#3a030e 0 10px,#5c0618 10px 20px)', boxShadow: 'inset 20px 0 40px #000' }} />
      <div className="pointer-events-none absolute top-0 h-40 w-full" style={{ background: 'radial-gradient(50% 100% at 50% 0%, rgba(255,226,138,.35), transparent)' }} />

      <div className="relative text-center">
        <div className="text-[11px] font-bold tracking-[0.4em] text-[#f5c84c] uppercase">Royal-Bonus</div>
        <h2 className="font-display gold-text mt-1 text-3xl font-black sm:text-4xl">Der Thronsaal</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-white/70">
          {picked === null ? `Wähle eine Karte. Sie bestimmt den Multiplikator für deine ${feature.total} Freispiele.` : `Dein Multiplikator: ×${feature.multiplier}`}
        </p>
      </div>

      <div className="relative mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {feature.cards.map((mult, i) => {
          const open = picked === i || revealAll;
          const mine = picked === i;
          return (
            <motion.button
              key={i}
              onClick={() => choose(i)}
              disabled={picked !== null}
              className="relative h-40 w-28 [perspective:800px]"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: picked !== null && !mine ? 0.55 : 1 }}
              transition={{ delay: i * 0.08 }}
              whileHover={picked === null ? { y: -6 } : undefined}
              aria-label={open ? `Karte ×${mult}` : `Karte ${i + 1} wählen`}
            >
              <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: open ? 180 : 0 }} transition={{ duration: 0.7, ease: [0.3, 0.7, 0.3, 1] }}>
                {/* back */}
                <div
                  className="absolute inset-0 grid place-items-center rounded-2xl [backface-visibility:hidden]"
                  style={{ background: 'linear-gradient(145deg,#7a0a1e,#2a0309)', border: '2px solid #d9a531', boxShadow: '0 10px 30px rgba(0,0,0,.6), inset 0 0 0 5px #2a0309, inset 0 0 0 6px #d9a53199' }}
                >
                  <svg viewBox="0 0 60 60" className="h-16 w-16">
                    <path d="M8 44 L5 18 L19 30 L30 12 L41 30 L55 18 L52 44 Z" fill="#d9a531" stroke="#7a4f0b" strokeWidth="1.5" />
                    <rect x="8" y="44" width="44" height="7" rx="2" fill="#f5c84c" />
                  </svg>
                </div>
                {/* front */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
                  style={{
                    background: 'linear-gradient(160deg,#fff8e1,#f1dfb0)',
                    border: `2px solid ${mine ? '#f5c84c' : '#9b7b3d'}`,
                    boxShadow: mine ? '0 0 30px #f5c84c, 0 10px 30px rgba(0,0,0,.6)' : '0 10px 30px rgba(0,0,0,.6)',
                  }}
                >
                  <span className="font-display text-[9px] font-bold tracking-wide text-[#7a0a1e]">MULTIPLIKATOR</span>
                  <span className="font-display text-5xl font-black text-[#7a0a1e]">×{mult}</span>
                  {mine && <span className="mt-1 rounded-full bg-[#7a0a1e] px-2 py-0.5 text-[10px] font-bold text-[#f5c84c]">DEINE WAHL</span>}
                </div>
              </motion.div>
            </motion.button>
          );
        })}
      </div>

      {revealAll && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-8 w-full max-w-xs text-center">
          <p className="mb-3 text-xs text-white/50">Alle Karten aufgedeckt – die Verteilung war beim Start festgelegt.</p>
          <Button variant="gold" className="w-full py-4 text-base" onClick={onStart}>
            {feature.total} Freispiele mit ×{feature.multiplier} starten
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
