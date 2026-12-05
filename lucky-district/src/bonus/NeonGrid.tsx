import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import type { FeatureState } from '../engine/features';
import { useGame } from '../state/store';
import { Button } from '../ui/Button';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';
import { fmt } from '../lib/format';
import { sound } from '../audio/sound';

type Grid = Extract<FeatureState, { kind: 'neonGrid' }>;

/** Neon Grid: hack nodes until a short circuit ends the run. */
export function NeonGrid({ feature, onCollect }: { feature: Grid; onCollect: () => void }) {
  const reveal = useGame((s) => s.revealTile);
  const onTap = (i: number) => {
    if (feature.ended || feature.revealed.includes(i)) return;
    const v = feature.tiles[i];
    reveal(i);
    sound.reveal(v >= 0);
    if (v < 0) setTimeout(() => sound.expand(), 150);
  };
  const shorted = feature.ended && feature.revealed.some((i) => feature.tiles[i] < 0);

  return (
    <motion.div
      className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-hidden p-4"
      style={{ background: 'radial-gradient(70% 50% at 50% 30%, #2a0a4a 0%, #0a0418 60%, #030108 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* perspective grid floor */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-40"
        style={{
          background: 'linear-gradient(transparent 0 calc(100% - 1px), #ff2fd6 calc(100% - 1px)) 0 0 / 100% 36px, linear-gradient(90deg, transparent 0 calc(100% - 1px), #2ef2ff calc(100% - 1px)) 0 0 / 48px 100%',
          transform: 'perspective(300px) rotateX(60deg)',
          transformOrigin: 'bottom',
          maskImage: 'linear-gradient(transparent, #000)',
        }}
      />
      <div className="relative text-center">
        <div className="font-tech text-[11px] tracking-[0.5em] text-cyan-300 uppercase">Neon City · Zufalls-Bonus</div>
        <h2 className="font-tech mt-1 text-3xl font-black text-white" style={{ textShadow: '0 0 10px #ff2fd6, 0 0 30px #ff2fd6' }}>
          NEON GRID
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-white/70">
          {feature.ended ? (shorted ? 'Kurzschluss! Das System fährt herunter.' : 'Alle Knoten geknackt!') : 'Hacke Knoten und sammle Credits – bis ein Kurzschluss auftritt.'}
        </p>
      </div>

      <div className="relative mt-6 grid grid-cols-5 gap-2 sm:gap-3">
        {feature.tiles.map((v, i) => {
          const open = feature.revealed.includes(i);
          const show = open || feature.ended;
          const bad = v < 0;
          return (
            <motion.button
              key={i}
              onClick={() => onTap(i)}
              disabled={feature.ended || open}
              whileTap={{ scale: 0.88 }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: show && !open ? 0.4 : 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
              className="relative grid h-16 w-14 place-items-center rounded-xl sm:h-20 sm:w-[4.5rem]"
              style={{
                background: show ? (bad ? 'linear-gradient(160deg,#4a0a14,#1a0208)' : 'linear-gradient(160deg,#0d3a4a,#071420)') : 'linear-gradient(160deg,#25104a,#0d0620)',
                border: `1.5px solid ${show ? (bad ? '#ff3b5c' : '#2ef2ff') : '#8a5bff'}`,
                boxShadow: open ? `0 0 18px ${bad ? '#ff3b5c' : '#2ef2ff'}` : '0 0 8px rgba(138,91,255,.45)',
              }}
              aria-label={show ? (bad ? 'Kurzschluss' : `${fmt(v * feature.lineBet)} Credits`) : `Knoten ${i + 1}`}
            >
              {show ? (
                bad ? (
                  <Zap className="text-rose-400" size={26} />
                ) : (
                  <span className="font-tech text-xs font-black text-cyan-200 sm:text-sm">{fmt(v * feature.lineBet)}</span>
                )
              ) : (
                <motion.span
                  className="h-3 w-3 rounded-full bg-fuchsia-400"
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  transition={{ repeat: Infinity, duration: 1.4, delay: (i % 5) * 0.15 }}
                  style={{ boxShadow: '0 0 10px #ff2fd6' }}
                />
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="relative mt-6 w-full max-w-xs text-center">
        <div className="text-[10px] font-bold tracking-widest text-white/50 uppercase">Gesammelt</div>
        <div className="flex items-center justify-center gap-2 text-3xl font-black">
          <Coin size={24} />
          <CountUp value={feature.won} className="font-tech text-white" />
        </div>
        {feature.ended ? (
          <>
            <p className="mt-2 text-[11px] text-white/45">Alle Felder aufgedeckt – die Verteilung wurde beim Start festgelegt.</p>
            <Button variant="gold" className="mt-4 w-full py-3.5 text-base" onClick={onCollect}>
              Credits einsammeln
            </Button>
          </>
        ) : (
          <p className="mt-2 text-[11px] text-white/45">{feature.tiles.filter((t) => t < 0).length} Kurzschluss-Felder sind versteckt.</p>
        )}
      </div>
    </motion.div>
  );
}
