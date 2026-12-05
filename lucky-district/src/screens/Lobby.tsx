import { motion } from 'framer-motion';
import { Lock, Pause, Sparkles, Info } from 'lucide-react';
import { useGame } from '../state/store';
import { useUi } from '../state/ui';
import { MACHINE_ORDER, THEMES } from '../machines/themes';
import { MACHINE_MATH } from '../machines/math';
import { getReport } from '../engine/math';
import { isMachineUnlocked, levelInfo, TITLES } from '../state/progression';
import { symbolUrl } from '../art/symbols';
import { Avatar } from '../ui/Avatar';
import { Coin } from '../ui/Coin';
import { CountUp } from '../ui/CountUp';
import { Logo } from '../ui/Logo';
import { XPBar } from '../ui/XPBar';
import { IconButton } from '../ui/Button';
import { pct } from '../lib/format';
import { sound } from '../audio/sound';
import type { MachineId } from '../engine/types';
import { ACHIEVEMENTS } from '../state/achievements';

const HERO: Record<MachineId, string[]> = {
  golden: ['cherry', 'seven', 'bell'],
  neon: ['mask', 'n7', 'nwild'],
  treasure: ['ship', 'chest', 'compass'],
  royal: ['queen', 'crown', 'king'],
  space: ['rocket', 'planet', 'astronaut'],
};

export function Lobby() {
  const { credits, xp, profile, pending, achievements } = useGame();
  const go = useUi((s) => s.go);
  const setPaused = useUi((s) => s.setPaused);
  const setTutorial = useUi((s) => s.setTutorial);
  const level = levelInfo(xp).level;
  const title = TITLES.find((t) => t.id === profile.title)?.name;
  const achieved = Object.keys(achievements).length;

  return (
    <div className="scroll-y no-scrollbar h-full">
      <div className="pt-safe mx-auto w-full max-w-xl px-4 pb-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <IconButton label="Anleitung" onClick={() => setTutorial(true)}>
            <Info size={18} />
          </IconButton>
          <Logo size="sm" animate={false} />
          <IconButton label="Pause einlegen" onClick={() => setPaused(true)}>
            <Pause size={18} />
          </IconButton>
        </div>

        {/* Profile card */}
        <motion.div layout className="glass mt-4 rounded-3xl p-4">
          <div className="flex items-center gap-3">
            <button onClick={() => go({ name: 'collection' })} aria-label="Profil anpassen">
              <Avatar id={profile.avatar} size={58} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="truncate text-lg font-bold">{profile.name}</span>
                <span className="gold-text shrink-0 text-xs font-bold">LV {level}</span>
              </div>
              <div className="truncate text-xs text-white/55">{title}</div>
              <div className="mt-2">
                <XPBar xp={xp} />
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-black/30 px-3 py-2.5">
              <div className="text-[10px] font-semibold tracking-widest text-white/45 uppercase">Virtuelle Credits</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xl font-bold">
                <Coin size={20} />
                <CountUp value={credits} className="gold-text" />
              </div>
            </div>
            <button onClick={() => go({ name: 'collection' })} className="rounded-2xl bg-black/30 px-3 py-2.5 text-left">
              <div className="text-[10px] font-semibold tracking-widest text-white/45 uppercase">Auszeichnungen</div>
              <div className="mt-0.5 text-xl font-bold">
                <span className="gold-text">{achieved}</span>
                <span className="text-sm text-white/40"> / {ACHIEVEMENTS.length}</span>
              </div>
            </button>
          </div>
        </motion.div>

        {pending && (
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => go({ name: 'machine', id: pending.machine })}
            className="btn-gold mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm"
          >
            <Sparkles size={16} /> {THEMES[pending.machine].bonusName} fortsetzen
          </motion.button>
        )}

        <h2 className="mt-6 mb-3 flex items-center justify-between px-1">
          <span className="font-display gold-text text-lg font-bold tracking-wider">Spielautomaten</span>
          <span className="text-[11px] text-white/40">Tippen zum Spielen</span>
        </h2>
        <div className="grid gap-4">
          {MACHINE_ORDER.map((id, i) => (
            <MachineCard key={id} id={id} level={level} index={i} />
          ))}
        </div>
        <p className="mt-6 px-2 text-center text-[11px] leading-relaxed text-white/35">
          LUCKY DISTRICT ist eine reine Spielsimulation. Credits haben keinen Geldwert und können weder gekauft noch ausgezahlt werden.
        </p>
      </div>
    </div>
  );
}

function MachineCard({ id, level, index }: { id: MachineId; level: number; index: number }) {
  const t = THEMES[id];
  const go = useUi((s) => s.go);
  const unlocked = isMachineUnlocked(id, level);
  const report = getReport(MACHINE_MATH[id]);
  const fontClass = t.titleFont === 'cinzel' ? 'font-display' : t.titleFont === 'orbitron' ? 'font-tech' : '';
  return (
    <motion.button
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index, type: 'spring', stiffness: 260, damping: 26 }}
      whileTap={unlocked ? { scale: 0.98 } : undefined}
      onClick={() => {
        if (!unlocked) return;
        sound.menu();
        go({ name: 'machine', id });
      }}
      className="relative h-40 w-full overflow-hidden rounded-3xl p-[1.5px] text-left"
      style={{ background: t.frame }}
      aria-label={unlocked ? `${t.name} spielen` : `${t.name} – ab Level ${t.unlockLevel}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[22px]" style={{ background: t.background }}>
        <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(60% 80% at 85% 50%, ${t.accent}, transparent 70%)` }} />
        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-end">
          {HERO[id].map((s, k) => (
            <motion.img
              key={s}
              src={symbolUrl(s)}
              alt=""
              className={k === 1 ? 'z-10 h-24 w-24' : 'h-16 w-16 opacity-90'}
              style={{ marginLeft: k ? -14 : 0, filter: `drop-shadow(0 8px 14px rgba(0,0,0,.6))` }}
              animate={unlocked ? { y: [0, k === 1 ? -6 : -3, 0] } : undefined}
              transition={{ duration: 3 + k * 0.4, repeat: Infinity, ease: 'easeInOut', delay: k * 0.3 }}
            />
          ))}
        </div>
        <div className="relative flex h-full flex-col justify-between p-4 pr-40">
          <div>
            <div className={`${fontClass} text-xl leading-tight font-black tracking-wide`} style={{ color: '#fff', textShadow: `0 0 14px ${t.accent}aa, 0 2px 0 rgba(0,0,0,.6)` }}>
              {t.name}
            </div>
            <div className="mt-1 text-xs text-white/65">{t.tagline}</div>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
            <span className="rounded-full bg-black/40 px-2 py-1 text-white/80">RTP {pct(report.totalRtp, 1)}</span>
            <span className="rounded-full bg-black/40 px-2 py-1" style={{ color: t.accent }}>{t.bonusShort}</span>
          </div>
        </div>
        {!unlocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 backdrop-blur-[2px]">
            <Lock className="text-gold-400" size={26} />
            <span className="text-sm font-bold">Ab Level {t.unlockLevel}</span>
            <span className="text-[11px] text-white/50">Wird durch Spielfortschritt freigeschaltet</span>
          </div>
        )}
      </div>
    </motion.button>
  );
}
