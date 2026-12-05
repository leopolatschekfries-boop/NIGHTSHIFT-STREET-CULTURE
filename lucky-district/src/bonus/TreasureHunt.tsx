import { AnimatePresence, motion } from 'framer-motion';
import { Shovel } from 'lucide-react';
import { useState } from 'react';
import type { FeatureState } from '../engine/features';
import { treasureSum } from '../engine/features';
import type { MachineMath } from '../engine/types';
import { useGame } from '../state/store';
import { Button } from '../ui/Button';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';
import { fmt } from '../lib/format';
import { sound } from '../audio/sound';
import { symbolUrl } from '../art/symbols';

type Treasure = Extract<FeatureState, { kind: 'treasure' }>;

// dig spots on the island map (percent coordinates)
const SPOTS = [
  [22, 30], [40, 22], [60, 26], [78, 34],
  [16, 52], [34, 46], [55, 48], [74, 56],
  [26, 72], [44, 66], [63, 72], [82, 76],
];

export function TreasureHunt({ machine, feature, onCollect }: { machine: MachineMath; feature: Treasure; onCollect: () => void }) {
  const dig = useGame((s) => s.dig);
  const openChest = useGame((s) => s.openChest);
  const [digging, setDigging] = useState<number | null>(null);
  const lb = feature.lineBet;
  const found = treasureSum(feature) * lb;
  const done = feature.phase === 'done';
  void machine;

  const onDig = (i: number) => {
    if (feature.phase !== 'dig' || digging !== null || feature.revealed.includes(i)) return;
    setDigging(i);
    sound.click();
    setTimeout(() => {
      dig(i);
      sound.reveal(feature.board[i] > 0);
      setDigging(null);
    }, 650);
  };

  const onChest = (i: number) => {
    if (feature.phase !== 'chest') return;
    sound.reveal(true);
    openChest(i);
    setTimeout(() => sound.bonus(), 500);
  };

  return (
    <motion.div className="fixed inset-0 z-30 flex flex-col overflow-hidden" style={{ background: 'linear-gradient(180deg,#0b4a63 0%,#0a6b80 40%,#0c5168 100%)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* HUD */}
      <div className="pt-safe relative z-10 mx-auto flex w-full max-w-xl items-center justify-between px-4">
        <div>
          <div className="text-[10px] font-bold tracking-[0.35em] text-amber-200/80 uppercase">Treasure Island</div>
          <div className="font-display gold-text text-2xl font-black">Schatzsuche</div>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl bg-black/35 px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold tracking-widest text-white/50 uppercase">Schaufeln</div>
            <div className="flex items-center justify-center gap-1 text-lg font-black text-amber-200">
              <Shovel size={16} /> {feature.picksLeft}
            </div>
          </div>
          <div className="rounded-2xl bg-black/35 px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold tracking-widest text-white/50 uppercase">Gefunden</div>
            <div className="gold-text flex items-center justify-center gap-1 text-lg font-black">
              <Coin size={14} />
              <CountUp value={found} />
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="relative mx-auto flex min-h-0 w-full max-w-xl flex-1 items-center justify-center p-3">
        <div className="relative aspect-[4/3.4] w-full max-h-full">
          <svg viewBox="0 0 400 340" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <defs>
              <radialGradient id="sand" cx=".45" cy=".4" r=".7">
                <stop offset="0" stopColor="#f6dfa4" />
                <stop offset=".7" stopColor="#e2b96a" />
                <stop offset="1" stopColor="#b98a3e" />
              </radialGradient>
              <radialGradient id="grass" cx=".5" cy=".5" r=".6">
                <stop offset="0" stopColor="#5fae4a" />
                <stop offset="1" stopColor="#2f7a35" />
              </radialGradient>
            </defs>
            {[0, 1, 2, 3].map((k) => (
              <path key={k} d={`M0 ${30 + k * 90} C60 ${20 + k * 90} 100 ${44 + k * 90} 160 ${32 + k * 90} S280 ${18 + k * 90} 400 ${36 + k * 90}`} stroke="#ffffff" strokeOpacity=".08" strokeWidth="3" fill="none" />
            ))}
            <path d="M40 160 C30 90 110 40 190 46 C280 52 380 80 372 170 C366 250 300 310 200 304 C100 298 50 240 40 160 Z" fill="#e9cf8f" opacity=".45" transform="translate(-6 6) scale(1.03)" />
            <path d="M40 160 C30 90 110 40 190 46 C280 52 380 80 372 170 C366 250 300 310 200 304 C100 298 50 240 40 160 Z" fill="url(#sand)" stroke="#8a6326" strokeWidth="2" />
            <path d="M120 120 C140 90 220 84 250 110 C280 136 250 170 210 172 C160 176 104 150 120 120 Z" fill="url(#grass)" opacity=".85" />
            <path d="M260 200 C276 186 316 190 320 214 C324 236 290 246 272 236 C256 228 248 210 260 200 Z" fill="url(#grass)" opacity=".8" />
            <path d="M70 120 Q 150 200 230 150 T 340 250" fill="none" stroke="#7a3d12" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
            <g transform="translate(330 40)">
              <circle r="24" fill="#f6ecd2" stroke="#7a4f0b" strokeWidth="2" />
              <path d="M0 -20 L5 0 L0 20 L-5 0 Z" fill="#c81d25" />
              <text y="-26" textAnchor="middle" fontSize="11" fill="#f6ecd2" fontWeight="bold">N</text>
            </g>
          </svg>
          {feature.board.map((value, i) => {
            const [x, y] = SPOTS[i];
            const revealed = feature.revealed.includes(i);
            const showAll = done || feature.phase === 'chest';
            const visible = revealed || (done && showAll);
            return (
              <motion.button
                key={i}
                onClick={() => onDig(i)}
                disabled={feature.phase !== 'dig' || revealed}
                className="absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center"
                style={{ left: `${x}%`, top: `${y}%` }}
                whileTap={{ scale: 0.9 }}
                aria-label={visible ? (value ? `${fmt(value * feature.lineBet)} Credits` : 'leer') : `Stelle ${i + 1} umgraben`}
              >
                <AnimatePresence mode="wait">
                  {visible ? (
                    <motion.div
                      key="v"
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0, opacity: revealed ? 1 : 0.45 }}
                      className="flex flex-col items-center"
                    >
                      {value > 0 ? (
                        <>
                          <img src={symbolUrl('coins')} alt="" className="h-9 w-9" />
                          <span className="rounded-full bg-black/60 px-1.5 text-[11px] font-black text-amber-200">{fmt(value * feature.lineBet)}</span>
                        </>
                      ) : (
                        <>
                          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#8a6326]/50 text-lg font-black text-[#5a3a12]">∅</div>
                          <span className="rounded-full bg-black/50 px-1.5 text-[10px] font-bold text-white/70">leer</span>
                        </>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="x"
                      animate={digging === i ? { rotate: [0, -12, 12, -8, 8, 0], scale: [1, 1.15, 1] } : feature.phase === 'dig' ? { scale: [1, 1.08, 1] } : {}}
                      transition={digging === i ? { duration: 0.6 } : { duration: 1.8, repeat: Infinity, delay: i * 0.12 }}
                      className="relative"
                    >
                      <svg width="38" height="38" viewBox="0 0 40 40">
                        <path d="M8 8 L32 32 M32 8 L8 32" stroke="#a3261d" strokeWidth="7" strokeLinecap="round" />
                        <path d="M8 8 L32 32 M32 8 L8 32" stroke="#e04a3a" strokeWidth="3.5" strokeLinecap="round" />
                      </svg>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Footer / chest phase */}
      <div className="pb-safe relative z-10 mx-auto w-full max-w-xl px-4">
        {feature.phase === 'dig' && (
          <p className="pb-3 text-center text-sm text-white/80">
            Tippe auf ein <b className="text-red-300">X</b>, um zu graben. Noch {feature.picksLeft} {feature.picksLeft === 1 ? 'Schaufel' : 'Schaufeln'}.
          </p>
        )}
        {feature.phase !== 'dig' && (
          <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="glass-solid mb-3 rounded-3xl p-4 text-center">
            <div className="text-sm font-bold text-white/80">{done ? 'Truhe geöffnet!' : 'Wähle eine Truhe – sie multipliziert deine Funde'}</div>
            <div className="mt-3 flex justify-center gap-4">
              {feature.chests.map((mult, i) => {
                const open = done;
                const mine = feature.chestPicked === i;
                return (
                  <motion.button
                    key={i}
                    disabled={done}
                    onClick={() => onChest(i)}
                    whileTap={{ scale: 0.92 }}
                    animate={!done ? { y: [0, -4, 0] } : { opacity: mine ? 1 : 0.45 }}
                    transition={!done ? { repeat: Infinity, duration: 1.6, delay: i * 0.2 } : {}}
                    className="relative flex w-20 flex-col items-center"
                    aria-label={open ? `Truhe ×${mult}` : `Truhe ${i + 1} öffnen`}
                  >
                    <img src={symbolUrl('chest')} alt="" className="h-16 w-16" style={mine ? { filter: 'drop-shadow(0 0 14px #f5c84c)' } : undefined} />
                    {open && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="font-display gold-text -mt-1 text-2xl font-black">
                        ×{mult}
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}
            </div>
            {done && (
              <>
                <div className="mt-3 text-xs text-white/60">
                  {fmt(found)} × {feature.chests[feature.chestPicked!]} =
                </div>
                <div className="flex items-center justify-center gap-2 text-3xl font-black">
                  <Coin size={26} />
                  <CountUp value={feature.won} duration={1200} className="gold-text" />
                </div>
                <Button variant="gold" className="mt-4 w-full py-3.5 text-base" onClick={onCollect}>
                  Schatz einsammeln
                </Button>
              </>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
