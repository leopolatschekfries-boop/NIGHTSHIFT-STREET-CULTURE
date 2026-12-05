import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Info, Minus, Pause, Plus, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LineWin, MachineId, ScatterWin, SpinOutcome } from '../engine/types';
import { windowAt } from '../engine/evaluate';
import { MACHINE_MATH } from '../machines/math';
import { THEMES } from '../machines/themes';
import { useGame } from '../state/store';
import { useUi } from '../state/ui';
import { SKINS, levelInfo } from '../state/progression';
import { XPBar } from '../ui/XPBar';
import { sound } from '../audio/sound';
import { Reels, type ReelsHandle } from '../machine/Reels';
import { WinLayer } from '../machine/WinLayer';
import { InfoModal } from '../machine/InfoModal';
import { BigWin, winTier } from '../machine/BigWin';
import { FeatureLayer } from '../bonus/FeatureLayer';
import { IconButton, Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';
import { fmt } from '../lib/format';

type Phase = 'idle' | 'spinning' | 'presenting' | 'feature';

interface View {
  grid: string[][];
  wins: LineWin[];
  scatter: ScatterWin | null;
  expanded: number[];
  active: number;
  visible: boolean;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function MachineScreen({ id }: { id: MachineId }) {
  const m = MACHINE_MATH[id];
  const theme = THEMES[id];
  const game = useGame();
  const { go, setPaused, trackRound } = useUi();
  const lineBet = game.lineBet[id];
  const totalBet = lineBet * m.lines;
  const reduced = game.settings.reducedMotion;
  const skin = SKINS.find((s) => s.id === game.profile.skins[id]) ?? SKINS.find((s) => s.id === `${id}-default`)!;

  const reelsRef = useRef<ReelsHandle>(null);
  const alive = useRef(true);
  const [initialStops] = useState(() => m.reels.map((s) => Math.floor(Math.random() * s.length)));
  const [phase, setPhase] = useState<Phase>('idle');
  const [view, setView] = useState<View>(() => ({
    grid: initialStops.map((st, r) => windowAt(m.reels[r], st)),
    wins: [],
    scatter: null,
    expanded: [],
    active: -1,
    visible: false,
  }));
  const [message, setMessage] = useState<{ text: string; win?: number }>({ text: 'Viel Spaß!' });
  const [shownCredits, setShownCredits] = useState<number | null>(null);
  const [bigWin, setBigWin] = useState<{ amount: number; x: number } | null>(null);
  const bigWinDone = useRef<(() => void) | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(!game.seenHints.includes(id));
  const [creditsHelp, setCreditsHelp] = useState(false);

  const pending = game.pending;
  const myPending = pending?.machine === id ? pending : null;
  const otherPending = pending && pending.machine !== id ? pending : null;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /* ---------- layout: compute the cell size from available space ---------- */
  const stageRef = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState(64);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth - 28;
      const h = el.clientHeight - 180;
      setCell(Math.max(44, Math.min(160, Math.floor(Math.min(w / 5, h / 3)))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---------- win line cycling ---------- */
  useEffect(() => {
    if (!view.visible) return;
    const count = view.wins.length + (view.scatter && view.scatter.count >= 3 ? 1 : 0);
    if (count <= 1 && view.active === -1) return;
    const t = setTimeout(
      () => setView((v) => ({ ...v, active: v.active + 1 >= count ? (count > 1 ? 0 : -1) : v.active + 1 })),
      view.active === -1 ? 1500 : 1150,
    );
    return () => clearTimeout(t);
  }, [view]);

  const showBigWin = useCallback((amount: number, x: number) => {
    return new Promise<void>((resolve) => {
      sound.bigWin();
      bigWinDone.current = resolve;
      setBigWin({ amount, x });
    });
  }, []);

  /** Animates the reels to an outcome and presents its wins. */
  const playOutcome = useCallback(
    async (outcome: SpinOutcome, win: number, bet: number, inFeature: boolean) => {
      setView((v) => ({ ...v, visible: false, expanded: [], wins: [], scatter: null, active: -1 }));
      sound.reelStart();
      let scatters = 0;
      await reelsRef.current?.spin(outcome.stops, {
        reduced,
        onReelStop: (r) => {
          sound.reelStop(r);
          if (outcome.landed[r].includes(m.scatter.id)) sound.scatter(++scatters);
        },
      });
      if (!alive.current) return;
      setView({ grid: outcome.grid, wins: [], scatter: null, expanded: outcome.expandedReels, active: -1, visible: false });
      if (outcome.expandedReels.length) {
        sound.expand();
        await wait(reduced ? 150 : 520);
      }
      const hasScatter = !!outcome.scatter && outcome.scatter.count >= 3;
      if (win > 0 || hasScatter) {
        setView({ grid: outcome.grid, wins: outcome.lineWins, scatter: outcome.scatter, expanded: outcome.expandedReels, active: -1, visible: true });
      }
      const x = win / bet;
      if (win > 0) {
        setMessage({ text: inFeature ? 'Bonusgewinn' : 'Gewinn', win });
        const tier = winTier(x);
        if (tier && !inFeature) {
          await wait(400);
          await showBigWin(win, x);
        } else {
          sound.win(x >= 5 ? 3 : x >= 1 ? 2 : 1, theme.timbre);
        }
      } else {
        setMessage({ text: inFeature ? 'Kein Gewinn in diesem Freispiel' : 'Kein Gewinn' });
        if (!hasScatter) sound.lose();
      }
    },
    [m, reduced, showBigWin, theme.timbre],
  );

  const doSpin = useCallback(async () => {
    if (phase !== 'idle') return;
    const st = useGame.getState();
    if (st.pending) return;
    if (st.credits < totalBet) {
      setCreditsHelp(true);
      return;
    }
    const before = st.credits;
    const res = st.spin(id, lineBet);
    if (!res) return;
    setPhase('spinning');
    setShownCredits(before - res.bet);
    setMessage({ text: 'Viel Glück!' });
    await playOutcome(res.outcome, res.outcome.baseWin, res.bet, false);
    if (!alive.current) return;
    setShownCredits(null);
    trackRound(res.credited - res.bet);
    if (useGame.getState().pending) {
      sound.bonus();
      await wait(reduced ? 200 : 900);
      setPhase('feature');
    } else setPhase('idle');
  }, [phase, totalBet, id, lineBet, playOutcome, trackRound, reduced]);

  // resume an interrupted bonus when entering the machine
  useEffect(() => {
    if (myPending && phase === 'idle') setPhase('feature');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** One free spin of a spin-based feature (called by the feature layer). */
  const featureSpin = useCallback(async () => {
    const st = useGame.getState();
    const p = st.pending;
    if (!p) return;
    const res = st.featureSpin();
    if (!res) return;
    await playOutcome(res.outcome, res.win, p.bet, true);
  }, [playOutcome]);

  const collectFeature = useCallback(async () => {
    const p = useGame.getState().pending;
    if (!p) return;
    const won = useGame.getState().finishFeature();
    trackRound(won);
    setView((v) => ({ ...v, visible: false, expanded: [] }));
    setMessage(won > 0 ? { text: `${theme.bonusName}`, win: won } : { text: 'Bonus beendet' });
    setPhase('idle');
    const x = won / p.bet;
    if (winTier(x)) await showBigWin(won, x);
    else if (won > 0) sound.win(3, theme.timbre);
  }, [showBigWin, theme, trackRound]);

  // keyboard: space / enter spins
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !infoOpen && !hintOpen && !bigWin) {
        e.preventDefault();
        void doSpin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doSpin, infoOpen, hintOpen, bigWin]);

  const changeBet = (dir: 1 | -1) => {
    const i = m.lineBets.indexOf(lineBet);
    const n = m.lineBets[i + dir];
    if (n) {
      sound.click();
      game.setLineBet(id, n);
    }
  };

  const credits = shownCredits ?? game.credits;
  const busy = phase !== 'idle';
  const fontClass = theme.titleFont === 'cinzel' ? 'font-display' : theme.titleFont === 'orbitron' ? 'font-tech' : '';
  const soundOn = game.settings.music || game.settings.sfx;

  return (
    <div className="flex h-full flex-col" style={{ background: theme.background }}>
      {/* header */}
      <header className="pt-safe relative z-10 mx-auto flex w-full max-w-3xl items-center gap-2 px-3">
        <IconButton label="Zurück zur Lobby" onClick={() => go({ name: 'lobby' })} disabled={phase === 'spinning'}>
          <ChevronLeft size={20} />
        </IconButton>
        <div className="mx-auto min-w-0 max-w-40 flex-1">
          <div className="mb-1 text-center text-[10px] font-bold tracking-widest text-white/55">LEVEL {levelInfo(game.xp).level}</div>
          <XPBar xp={game.xp} compact />
        </div>
        <IconButton
          label={soundOn ? 'Ton aus' : 'Ton an'}
          onClick={() => game.updateSettings(soundOn ? { music: false, sfx: false } : { music: true, sfx: true })}
        >
          {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </IconButton>
        <IconButton label="Spielinformationen" onClick={() => setInfoOpen(true)}>
          <Info size={18} />
        </IconButton>
        <IconButton label="Pause" onClick={() => setPaused(true)}>
          <Pause size={18} />
        </IconButton>
      </header>

      {/* cabinet */}
      <main ref={stageRef} className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        <div className="relative rounded-[26px] p-[5px] shadow-[0_30px_80px_rgba(0,0,0,.7)]" style={{ background: skin.frame }}>
          <div className="rounded-[22px] p-2.5" style={{ background: 'linear-gradient(180deg,#0d0a12,#050408)' }}>
            {/* illuminated marquee */}
            <div className="relative mb-2.5 flex h-12 items-center justify-center overflow-hidden rounded-xl" style={{ background: `radial-gradient(80% 140% at 50% 0%, ${theme.accent}40, transparent 70%), #0a0710`, boxShadow: `inset 0 0 0 1px ${theme.accent}55` }}>
              <Bulbs accent={theme.accent} reduced={reduced} />
              <div className={`${fontClass} relative truncate px-6 text-xl font-black tracking-[0.12em] uppercase`} style={{ color: '#fff', textShadow: `0 0 10px ${theme.accent}, 0 0 24px ${theme.accent}, 0 2px 0 rgba(0,0,0,.6)` }}>
                {theme.name}
              </div>
            </div>
            {/* reels */}
            <div className="relative overflow-hidden rounded-2xl" style={{ width: cell * 5, height: cell * 3, background: theme.reelBg, boxShadow: 'inset 0 0 30px rgba(0,0,0,.8)' }}>
              <Reels ref={reelsRef} machine={m} initialStops={initialStops} cell={cell} />
              <div className="reel-shade" />
              <WinLayer
                cell={cell}
                grid={view.grid}
                wins={view.wins}
                scatter={view.scatter}
                active={view.active}
                visible={view.visible}
                expandedReels={view.expanded}
                wildId={m.wild.id}
                accent={theme.accent}
              />
            </div>
            {/* message bar */}
            <div className="mt-2.5 flex h-11 items-center justify-center rounded-xl bg-black/50 px-3" style={{ boxShadow: `inset 0 0 0 1px ${theme.accent}33` }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={message.text + (message.win ?? '')}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex items-center gap-2 text-sm font-bold tracking-wide"
                >
                  <span className={message.win ? 'text-white' : 'text-white/55'}>{message.text}</span>
                  {message.win ? (
                    <span className="gold-text flex items-center gap-1 text-lg font-black">
                      <Coin size={16} />
                      <CountUp value={message.win} duration={900} />
                    </span>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* controls */}
      <footer className="glass pb-safe relative z-10 mx-auto w-full max-w-3xl rounded-t-3xl px-4 pt-3">
        {otherPending && (
          <button onClick={() => go({ name: 'machine', id: otherPending.machine })} className="mb-2 w-full rounded-xl bg-neon-pink/15 py-2 text-xs font-semibold text-pink-200">
            Offenes Bonusspiel an {THEMES[otherPending.machine].name} – hier fortsetzen
          </button>
        )}
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold tracking-widest text-white/45 uppercase">Credits</div>
            <div className="flex items-center gap-1 text-base font-bold sm:text-lg">
              <Coin size={16} />
              <CountUp value={credits} className="gold-text truncate" />
            </div>
          </div>
          <SpinButton onClick={doSpin} disabled={busy || !!otherPending} spinning={phase === 'spinning'} accent={theme.accent} />
          <div className="min-w-0 flex-1 text-right">
            <div className="text-[10px] font-semibold tracking-widest text-white/45 uppercase">Einsatz</div>
            <div className="flex items-center justify-end gap-1.5">
              <button aria-label="Einsatz verringern" disabled={busy || m.lineBets.indexOf(lineBet) === 0} onClick={() => changeBet(-1)} className="btn-glass grid h-7 w-7 place-items-center rounded-full disabled:opacity-30">
                <Minus size={14} />
              </button>
              <span className="tabular min-w-12 text-center text-base font-bold sm:text-lg">{fmt(totalBet)}</span>
              <button aria-label="Einsatz erhöhen" disabled={busy || m.lineBets.indexOf(lineBet) === m.lineBets.length - 1} onClick={() => changeBet(1)} className="btn-glass grid h-7 w-7 place-items-center rounded-full disabled:opacity-30">
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>
        <div className="mt-2 mb-1 text-center text-[10px] text-white/35">
          {m.lines} Linien × {fmt(lineBet)} · Virtuelle Credits · Kein Echtgeld
        </div>
      </footer>

      {/* bonus games & overlays */}
      {phase === 'feature' && myPending && (
        <FeatureLayer machine={m} theme={theme} pending={myPending} onFeatureSpin={featureSpin} onCollect={collectFeature} reduced={reduced} />
      )}
      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} m={m} theme={theme} lineBet={lineBet} />
      <Modal
        open={hintOpen}
        onClose={() => {
          setHintOpen(false);
          game.seeHint(id);
        }}
        title={theme.name}
      >
        <p className="text-sm leading-relaxed text-white/75">{theme.description}</p>
        <p className="mt-3 text-xs text-white/50">
          Tippe auf <Info size={12} className="inline" /> für Gewinntabelle, Gewinnlinien, Bonus-Regeln und die exakten Wahrscheinlichkeiten. Am Desktop startet die
          Leertaste einen Spin.
        </p>
        <Button
          variant="gold"
          className="mt-5 w-full"
          onClick={() => {
            setHintOpen(false);
            game.seeHint(id);
          }}
        >
          Verstanden
        </Button>
      </Modal>
      <Modal open={creditsHelp} onClose={() => setCreditsHelp(false)} title="Nicht genügend Credits">
        <p className="text-sm leading-relaxed text-white/75">
          Für einen Einsatz von {fmt(totalBet)} reichen deine {fmt(game.credits)} virtuellen Credits nicht aus.
          {game.credits >= m.lineBets[0] * m.lines ? ' Du kannst einen niedrigeren Einsatz wählen.' : ' Über den Trainings-Reset in den Optionen kannst du deine virtuellen Credits jederzeit auf 10.000 zurücksetzen.'}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button onClick={() => setCreditsHelp(false)}>Schließen</Button>
          {game.credits >= m.lineBets[0] * m.lines ? (
            <Button
              variant="gold"
              onClick={() => {
                const fit = [...m.lineBets].reverse().find((lb) => lb * m.lines <= game.credits)!;
                game.setLineBet(id, fit);
                setCreditsHelp(false);
              }}
            >
              Einsatz anpassen
            </Button>
          ) : (
            <Button variant="gold" onClick={() => go({ name: 'settings' })}>
              Zu den Optionen
            </Button>
          )}
        </div>
      </Modal>
      <AnimatePresence>
        {bigWin && (
          <BigWin
            amount={bigWin.amount}
            x={bigWin.x}
            accent={theme.accent}
            reduced={reduced}
            onDone={() => {
              setBigWin(null);
              bigWinDone.current?.();
              bigWinDone.current = null;
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SpinButton({ onClick, disabled, spinning, accent }: { onClick: () => void; disabled: boolean; spinning: boolean; accent: string }) {
  return (
    <motion.button
      aria-label="Spin"
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      className={`relative grid h-20 w-20 shrink-0 place-items-center rounded-full ${disabled ? '' : 'pulse-glow'}`}
      style={{
        background: 'radial-gradient(circle at 50% 35%, #fff6c7 0%, #f5c84c 38%, #b8801c 75%, #6b4508 100%)',
        boxShadow: `0 0 0 4px rgba(0,0,0,.5), 0 0 0 6px ${accent}66, 0 10px 30px rgba(0,0,0,.6)`,
        opacity: disabled && !spinning ? 0.55 : 1,
      }}
    >
      <motion.svg
        width="58"
        height="58"
        viewBox="0 0 58 58"
        className="absolute"
        animate={spinning ? { rotate: 360 } : { rotate: 0 }}
        transition={spinning ? { repeat: Infinity, duration: 0.8, ease: 'linear' } : { duration: 0.3 }}
      >
        <circle cx="29" cy="29" r="26" fill="none" stroke="#5a3a08" strokeOpacity=".45" strokeWidth="2.5" strokeDasharray="10 7" />
      </motion.svg>
      <span className="font-tech relative text-sm font-black tracking-widest text-[#3a2400]">SPIN</span>
    </motion.button>
  );
}

function Bulbs({ accent, reduced }: { accent: string; reduced: boolean }) {
  return (
    <>
      {(['top', 'bottom'] as const).map((side) => (
        <div key={side} className="absolute inset-x-2 flex justify-between" style={{ [side]: 3 }}>
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: i % 2 ? '#fff6c7' : accent,
                boxShadow: `0 0 6px ${i % 2 ? '#ffe28a' : accent}`,
                animation: reduced ? undefined : `bulb 1.2s ${((i + (side === 'bottom' ? 1 : 0)) % 2) * 0.6}s infinite`,
              }}
            />
          ))}
        </div>
      ))}
    </>
  );
}
