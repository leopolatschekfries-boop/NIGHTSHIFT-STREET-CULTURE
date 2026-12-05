import { AnimatePresence, motion } from 'framer-motion';
import { symbolUrl } from '../art/symbols';
import { linesFor } from '../engine/paylines';
import type { Cell, LineWin, ScatterWin } from '../engine/types';
import { fmt } from '../lib/format';

export const LINE_COLORS = [
  '#ffe28a', '#2ef2ff', '#ff2fd6', '#7dff8a', '#ff8a3d', '#b78bff', '#ff5a73', '#5ec8ff', '#f5ff6b', '#3dffc5',
  '#ffa6e8', '#9dffea', '#ffc36b', '#c2a3ff', '#ff7aa8', '#8affc8', '#6bb6ff', '#ffd36b', '#e38aff', '#a8ff6b',
  '#ff9e9e', '#7af7ff', '#ffe06b', '#d1b3ff', '#b3ffb3',
];

interface Props {
  cell: number;
  grid: string[][];
  wins: LineWin[];
  scatter: ScatterWin | null;
  /** index into wins to spotlight, or -1 for all */
  active: number;
  visible: boolean;
  expandedReels: number[];
  wildId: string;
  accent: string;
}

export function WinLayer({ cell, grid, wins, scatter, active, visible, expandedReels, wildId, accent }: Props) {
  const showScatter = !!scatter && scatter.count >= 3 && (active === -1 || active === wins.length);
  const shown = active === -1 ? wins : active < wins.length ? [wins[active]] : [];
  const winCells = new Map<string, string>();
  shown.forEach((w) => w.cells.forEach(([r, row]) => winCells.set(`${r}:${row}`, LINE_COLORS[w.line % LINE_COLORS.length])));
  if (showScatter) scatter!.cells.forEach(([r, row]) => winCells.set(`${r}:${row}`, '#fff6c7'));
  const lines = linesFor(25);
  const anyWin = visible && (shown.length > 0 || showScatter);
  const cx = (r: number) => r * cell + cell / 2;
  const cy = (row: number) => row * cell + cell / 2;
  const spotlight = active >= 0 && active < wins.length ? wins[active] : null;

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* expanded wilds */}
      <AnimatePresence>
        {expandedReels.map((r) => (
          <motion.div
            key={`exp-${r}`}
            className="absolute top-0 flex flex-col items-center justify-center overflow-hidden rounded-xl"
            style={{
              left: r * cell + 2,
              width: cell - 4,
              height: cell * 3,
              background: 'linear-gradient(180deg, rgba(138,91,255,.55), rgba(255,47,214,.45), rgba(46,242,255,.55))',
              boxShadow: '0 0 24px #ff2fd6, inset 0 0 30px rgba(255,255,255,.35)',
            }}
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          >
            {[0, 1, 2].map((k) => (
              <img key={k} src={symbolUrl(wildId)} alt="" style={{ width: cell * 0.86, height: cell * 0.86 }} />
            ))}
          </motion.div>
        ))}
      </AnimatePresence>

      {anyWin && (
        <>
          {/* dim non-winning cells */}
          {grid.map((col, r) =>
            col.map((_, row) =>
              winCells.has(`${r}:${row}`) ? null : (
                <div key={`d${r}${row}`} className="absolute bg-black/55 transition-opacity" style={{ left: r * cell, top: row * cell, width: cell, height: cell }} />
              ),
            ),
          )}
          {/* lines */}
          <svg className="absolute inset-0 overflow-visible" width={cell * 5} height={cell * 3}>
            {shown.map((w) => {
              const pts = lines[w.line].map((row, r) => `${cx(r)},${cy(row)}`).join(' ');
              const col = LINE_COLORS[w.line % LINE_COLORS.length];
              return (
                <g key={w.line}>
                  <polyline points={pts} fill="none" stroke={col} strokeOpacity=".35" strokeWidth={cell * 0.16} strokeLinejoin="round" strokeLinecap="round" />
                  <motion.polyline
                    points={pts}
                    fill="none"
                    stroke={col}
                    strokeWidth={cell * 0.045}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    style={{ filter: `drop-shadow(0 0 4px ${col})` }}
                  />
                </g>
              );
            })}
          </svg>
          {/* winning cells */}
          {[...winCells.entries()].map(([k, col]) => {
            const [r, row] = k.split(':').map(Number);
            return (
              <div key={`w${k}`} className="absolute" style={{ left: r * cell, top: row * cell, width: cell, height: cell, ['--win-glow' as string]: col }}>
                <div className="win-frame" style={{ inset: 3 }} />
                <div className="cell-win flex h-full w-full items-center justify-center">
                  <img src={symbolUrl(grid[r][row])} alt="" style={{ width: '86%', height: '86%' }} />
                </div>
              </div>
            );
          })}
          {/* amount badge for a spotlighted line */}
          {spotlight && <LineBadge cell={cell} cellPos={spotlight.cells[Math.floor((spotlight.cells.length - 1) / 2)]} amount={spotlight.amount} color={LINE_COLORS[spotlight.line % LINE_COLORS.length]} />}
          {active === wins.length && showScatter && (
            <LineBadge cell={cell} cellPos={scatter!.cells[0]} amount={scatter!.amount} color={accent} label="SCATTER" />
          )}
        </>
      )}
    </div>
  );
}

function LineBadge({ cell, cellPos, amount, color, label }: { cell: number; cellPos: Cell; amount: number; color: string; label?: string }) {
  const [r, row] = cellPos;
  return (
    <motion.div
      key={`${r}-${row}-${amount}`}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-0.5 text-xs font-black whitespace-nowrap text-black shadow-lg"
      style={{ left: r * cell + cell / 2, top: row * cell + cell * 0.88, background: color, boxShadow: `0 0 12px ${color}` }}
    >
      {label ? `${label} ` : ''}
      {amount > 0 ? `+${fmt(amount)}` : ''}
    </motion.div>
  );
}
