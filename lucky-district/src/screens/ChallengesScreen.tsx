import { motion } from 'framer-motion';
import { Check, CalendarDays, CalendarRange } from 'lucide-react';
import { useEffect } from 'react';
import { useGame, unlockedMachines } from '../state/store';
import { challengesFor, type ChallengeDef, type ChallengeProgress } from '../state/challenges';
import { ScreenHeader } from '../ui/ScreenHeader';
import { Button } from '../ui/Button';
import { ACHIEVEMENTS } from '../state/achievements';

export function ChallengesScreen() {
  const s = useGame();
  useEffect(() => {
    s.refreshChallenges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const unlocked = unlockedMachines(s);
  const daily = s.challenges.day ? challengesFor(s.challenges.day, false, unlocked) : [];
  const weekly = s.challenges.week ? challengesFor(s.challenges.week, true, unlocked) : [];
  return (
    <div className="scroll-y no-scrollbar h-full">
      <div className="pt-safe mx-auto max-w-xl px-4 pb-8">
        <ScreenHeader title="Ziele" subtitle="Freiwillige Herausforderungen – keine Login-Pflicht, keine Serien, keine Strafen." />
        <Section icon={<CalendarDays size={16} />} title="Heute" defs={daily} book={s.challenges.daily} onClaim={(id) => s.claimChallenge(false, id)} />
        <Section icon={<CalendarRange size={16} />} title="Diese Woche" defs={weekly} book={s.challenges.weekly} onClaim={(id) => s.claimChallenge(true, id)} />

        <h2 className="font-display gold-text mt-6 mb-3 text-lg font-bold">Auszeichnungen</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ACHIEVEMENTS.map((a) => {
            const got = !!s.achievements[a.id];
            const tierColor = { bronze: '#d08b4f', silver: '#c9d1de', gold: '#f5c84c', diamond: '#7fe7ff' }[a.tier];
            return (
              <div key={a.id} className={`glass flex items-center gap-3 rounded-2xl p-3 ${got ? '' : 'opacity-45'}`}>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: got ? `radial-gradient(circle at 35% 30%, #fff, ${tierColor} 55%, #000 140%)` : 'rgba(255,255,255,.08)' }}>
                  {got ? <Check size={18} className="text-black/70" /> : <span className="text-xs text-white/40">?</span>}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{a.name}</div>
                  <div className="truncate text-[11px] text-white/55">{a.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, defs, book, onClaim }: { icon: React.ReactNode; title: string; defs: ChallengeDef[]; book: Record<string, ChallengeProgress>; onClaim: (id: string) => void }) {
  return (
    <section className="mb-4">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-white/80">
        {icon} {title}
      </h2>
      <div className="space-y-2">
        {defs.map((d, i) => {
          const p = book[d.id] ?? { value: 0, machines: [], claimed: false };
          const done = p.value >= d.target;
          return (
            <motion.div key={d.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="glass rounded-2xl p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{d.text}</div>
                  <div className="text-[11px] text-white/45">Belohnung: {d.xp} XP</div>
                </div>
                {p.claimed ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-emerald-300">
                    <Check size={14} /> Erledigt
                  </span>
                ) : done ? (
                  <Button variant="gold" className="px-3 py-2 text-xs" onClick={() => onClaim(d.id)}>
                    Abholen
                  </Button>
                ) : (
                  <span className="tabular text-xs font-bold text-white/60">
                    {p.value} / {d.target}
                  </span>
                )}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-200" style={{ width: `${Math.min(100, (p.value / d.target) * 100)}%` }} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
