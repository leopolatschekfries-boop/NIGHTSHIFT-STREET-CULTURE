import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { MachineMath } from '../engine/types';
import type { MachineTheme } from '../machines/themes';
import { galaxyCollectionAward, isFeatureDone, type FeatureState } from '../engine/features';
import type { PendingFeature } from '../state/store';
import { useGame } from '../state/store';
import { symbolUrl } from '../art/symbols';
import { Button } from '../ui/Button';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';
import { fmt } from '../lib/format';
import { sound } from '../audio/sound';
import { TreasureHunt } from './TreasureHunt';
import { NeonGrid } from './NeonGrid';
import { RoyalCards } from './RoyalCards';

interface Props {
  machine: MachineMath;
  theme: MachineTheme;
  pending: PendingFeature;
  onFeatureSpin: () => Promise<void>;
  onCollect: () => void;
  reduced: boolean;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function FeatureLayer({ machine, theme, pending, onFeatureSpin, onCollect, reduced }: Props) {
  const f = pending.feature;
  const [royalAck, setRoyalAck] = useState(f.kind === 'royal' && f.phase === 'spins');

  if (f.kind === 'treasure') return <TreasureHunt machine={machine} feature={f} onCollect={onCollect} />;
  if (f.kind === 'neonGrid') return <NeonGrid feature={f} onCollect={onCollect} />;
  if (f.kind === 'royal' && !royalAck) return <RoyalCards feature={f} onStart={() => setRoyalAck(true)} />;
  return <SpinFeature machine={machine} theme={theme} feature={f} onFeatureSpin={onFeatureSpin} onCollect={onCollect} reduced={reduced} skipIntro={f.kind === 'royal'} />;
}

function SpinFeature({
  machine,
  theme,
  feature,
  onFeatureSpin,
  onCollect,
  reduced,
  skipIntro,
}: {
  machine: MachineMath;
  theme: MachineTheme;
  feature: FeatureState;
  onFeatureSpin: () => Promise<void>;
  onCollect: () => void;
  reduced: boolean;
  skipIntro: boolean;
}) {
  const [started, setStarted] = useState(skipIntro);
  const [snap, setSnap] = useState(feature);
  const [spinning, setSpinning] = useState(false);
  const running = useRef(false);
  const done = isFeatureDone(snap);
  const resumed = 'remaining' in feature && 'total' in feature && feature.remaining < feature.total;

  useEffect(() => {
    if (!started) return;
    let cancelled = false;
    (async () => {
      await wait(reduced ? 150 : 600);
      if (cancelled || running.current) return;
      running.current = true;
      while (!cancelled) {
        const p = useGame.getState().pending;
        if (!p || isFeatureDone(p.feature)) break;
        setSpinning(true);
        await onFeatureSpin();
        setSpinning(false);
        const after = useGame.getState().pending?.feature;
        if (after) setSnap(after);
        await wait(reduced ? 350 : 1100);
      }
      running.current = false;
    })();
    return () => {
      cancelled = true;
    };
  }, [started, onFeatureSpin, reduced]);

  if (!('remaining' in snap)) return null;
  const n = snap.total - snap.remaining + (spinning ? 1 : 0);
  const mult = snap.kind === 'galaxy' ? 1 : snap.multiplier;
  const galaxy = machine.scatter.feature.kind === 'galaxy' ? machine.scatter.feature : null;

  return (
    <>
      {/* HUD over the cabinet */}
      {started && (
        <motion.div
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="pointer-events-none fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),10px)+50px)] z-20 flex justify-center px-3"
        >
          <div className="glass-solid flex w-full max-w-md items-center justify-between gap-3 rounded-2xl px-4 py-2" style={{ boxShadow: `0 0 0 1px ${theme.accent}66, 0 0 24px ${theme.accent}44` }}>
            <div>
              <div className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: theme.accent }}>{theme.bonusName}</div>
              <div className="text-sm font-bold">
                Freispiel <span className="tabular">{Math.min(n, snap.total)}</span> / {snap.total}
              </div>
            </div>
            {mult > 1 && <div className="gold-text font-display text-2xl font-black">×{mult}</div>}
            {snap.kind === 'galaxy' && galaxy && <PlanetMeter collected={snap.collected} milestones={galaxy.milestones} />}
            <div className="text-right">
              <div className="text-[10px] font-semibold tracking-widest text-white/50 uppercase">Bonusgewinn</div>
              <div className="gold-text flex items-center justify-end gap-1 text-base font-black">
                <Coin size={14} />
                <CountUp value={snap.kind === 'galaxy' ? snap.spinWon : snap.won} />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {!started && (
          <Intro key="intro" theme={theme} onStart={() => { sound.click(); setStarted(true); }} resumed={resumed}>
            {snap.kind === 'galaxy' ? (
              <>
                <div className="text-5xl font-black text-white">{snap.remaining}</div>
                <div className="font-tech text-sm tracking-[0.3em] text-sky-200 uppercase">Freispiele</div>
                <div className="mt-4 flex items-center justify-center gap-2 text-sm text-white/75">
                  <img src={symbolUrl(galaxy!.collectSymbol)} alt="" className="h-10 w-10" /> Jeder Planet wird gesammelt und am Ende ausgezahlt.
                </div>
              </>
            ) : (
              <>
                <div className="gold-text font-display text-6xl font-black">{snap.remaining}</div>
                <div className="font-display text-sm tracking-[0.3em] text-white/80 uppercase">Freispiele</div>
                <div className="mt-3 text-sm text-white/75">
                  Alle Gewinne <b className="gold-text text-lg">×{mult}</b>
                </div>
              </>
            )}
          </Intro>
        )}
        {started && done && !spinning && (
          <Summary key="sum" theme={theme} total={snap.won} onCollect={onCollect}>
            {snap.kind === 'galaxy' && galaxy && (
              <div className="mt-3 space-y-1 text-sm text-white/70">
                <div className="flex justify-between gap-6"><span>Liniengewinne</span><span className="tabular">{fmt(snap.spinWon)}</span></div>
                <div className="flex justify-between gap-6">
                  <span>{snap.collected} Planeten gesammelt</span>
                  <span className="tabular">{fmt(galaxyCollectionAward(machine, snap.collected) * snap.lineBet)}</span>
                </div>
              </div>
            )}
          </Summary>
        )}
      </AnimatePresence>
    </>
  );
}

function PlanetMeter({ collected, milestones }: { collected: number; milestones: { at: number; award: number }[] }) {
  const max = milestones[milestones.length - 1].at;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div className="flex items-center gap-1 text-sm font-bold">
        <img src={symbolUrl('planet')} alt="" className="h-6 w-6" />
        <motion.span key={collected} initial={{ scale: 1.6, color: '#ffe28a' }} animate={{ scale: 1, color: '#ffffff' }} className="tabular">
          {collected}
        </motion.span>
      </div>
      <div className="relative mt-1 h-1.5 w-full max-w-28 rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400" style={{ width: `${Math.min(100, (collected / max) * 100)}%` }} />
        {milestones.map((ms) => (
          <span key={ms.at} className={`absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 ${collected >= ms.at ? 'bg-gold-200' : 'bg-white/40'}`} style={{ left: `${(ms.at / max) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

export function Intro({ theme, children, onStart, resumed }: { theme: MachineTheme; children: React.ReactNode; onStart: () => void; resumed?: boolean }) {
  return (
    <motion.div className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-black/75 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="spin-slow absolute h-[150vmax] w-[150vmax]" style={{ background: `repeating-conic-gradient(from 0deg, ${theme.accent}26 0deg 6deg, transparent 6deg 18deg)` }} />
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        className="glass-solid relative w-full max-w-sm rounded-3xl p-7 text-center"
        style={{ boxShadow: `0 0 0 1.5px ${theme.accent}, 0 0 60px ${theme.accent}66` }}
      >
        <div className="text-[11px] font-bold tracking-[0.35em] uppercase" style={{ color: theme.accent }}>
          {resumed ? 'Bonus fortsetzen' : 'Bonus ausgelöst'}
        </div>
        <div className="font-display gold-text mt-1 mb-4 text-3xl font-black">{theme.bonusName}</div>
        {children}
        <Button variant="gold" className="mt-6 w-full py-4 text-base" onClick={onStart} silent>
          {resumed ? 'Fortsetzen' : 'Start'}
        </Button>
      </motion.div>
    </motion.div>
  );
}

export function Summary({ theme, total, onCollect, children }: { theme: MachineTheme; total: number; onCollect: () => void; children?: React.ReactNode }) {
  useEffect(() => {
    sound.bonus();
  }, []);
  return (
    <motion.div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="glass-solid w-full max-w-sm rounded-3xl p-7 text-center"
        style={{ boxShadow: `0 0 0 1.5px ${theme.accent}, 0 0 60px ${theme.accent}55` }}
      >
        <div className="text-[11px] font-bold tracking-[0.35em] uppercase" style={{ color: theme.accent }}>{theme.bonusName} beendet</div>
        <div className="mt-4 text-sm text-white/60">Gesamtgewinn</div>
        <div className="mt-1 flex items-center justify-center gap-2 text-4xl font-black">
          <Coin size={32} />
          <CountUp value={total} duration={1400} className="gold-text" />
        </div>
        {children}
        <Button variant="gold" className="mt-6 w-full py-4 text-base" onClick={onCollect}>
          Einsammeln
        </Button>
      </motion.div>
    </motion.div>
  );
}
