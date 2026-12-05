import { motion } from 'framer-motion';
import { levelInfo } from '../state/progression';
import { fmt } from '../lib/format';

export function XPBar({ xp, compact }: { xp: number; compact?: boolean }) {
  const li = levelInfo(xp);
  return (
    <div className="w-full">
      {!compact && (
        <div className="mb-1 flex justify-between text-[11px] font-medium text-white/60">
          <span>Level {li.level}</span>
          <span className="tabular">{li.xpForLevel ? `${fmt(li.xpInLevel)} / ${fmt(li.xpForLevel)} XP` : 'MAX'}</span>
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-white/10 shadow-inner">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg,#b8801c,#f5c84c,#fff6c7)', boxShadow: '0 0 10px rgba(245,200,76,.6)' }}
          initial={false}
          animate={{ width: `${Math.max(3, li.progress * 100)}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}
