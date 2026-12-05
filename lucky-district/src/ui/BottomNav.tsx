import { BarChart3, Gem, Settings, Target, LayoutGrid } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUi, type Screen } from '../state/ui';
import { sound } from '../audio/sound';
import { useGame } from '../state/store';
import { challengesFor } from '../state/challenges';
import { unlockedMachines } from '../state/store';

const ITEMS: { name: Screen['name']; label: string; icon: typeof Gem }[] = [
  { name: 'lobby', label: 'Lobby', icon: LayoutGrid },
  { name: 'challenges', label: 'Ziele', icon: Target },
  { name: 'collection', label: 'Sammlung', icon: Gem },
  { name: 'stats', label: 'Statistik', icon: BarChart3 },
  { name: 'settings', label: 'Optionen', icon: Settings },
];

export function BottomNav() {
  const screen = useUi((s) => s.screen);
  const go = useUi((s) => s.go);
  const claimable = useGame((s) => {
    let n = 0;
    for (const weekly of [false, true]) {
      const key = weekly ? s.challenges.week : s.challenges.day;
      if (!key) continue;
      const book = weekly ? s.challenges.weekly : s.challenges.daily;
      for (const d of challengesFor(key, weekly, unlockedMachines(s))) {
        const p = book[d.id];
        if (p && !p.claimed && p.value >= d.target) n++;
      }
    }
    return n;
  });
  return (
    <nav className="glass pb-safe relative z-20 mx-auto flex w-full max-w-xl justify-around rounded-t-3xl px-2 pt-2">
      {ITEMS.map(({ name, label, icon: Icon }) => {
        const active = screen.name === name;
        return (
          <button
            key={name}
            onClick={() => {
              if (!active) sound.menu();
              go({ name } as Screen);
            }}
            className="relative flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-1.5"
            aria-current={active ? 'page' : undefined}
          >
            {active && (
              <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-white/8" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
            )}
            <Icon size={21} className={active ? 'text-gold-400' : 'text-white/55'} strokeWidth={active ? 2.4 : 1.8} />
            <span className={`relative text-[10px] font-semibold tracking-wide ${active ? 'gold-text' : 'text-white/50'}`}>{label}</span>
            {name === 'challenges' && claimable > 0 && (
              <span className="absolute top-0 right-2 grid h-4 min-w-4 place-items-center rounded-full bg-neon-pink px-1 text-[9px] font-bold text-white">{claimable}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
