import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { symbolUrl } from '../art/symbols';
import type { MachineMath } from '../engine/types';
import { windowAt, REELS, ROWS } from '../engine/evaluate';

export interface ReelsHandle {
  /** Spins every reel to the given stops. Resolves once all reels have stopped. */
  spin(stops: number[], opts?: { reduced?: boolean; onReelStop?: (reel: number) => void }): Promise<void>;
}

interface Props {
  machine: MachineMath;
  initialStops: number[];
  cell: number;
}

/**
 * The reels show the machine's REAL reel strips scrolling past – what you see
 * while spinning is exactly the sequence of symbols on the strip. Animation is
 * done imperatively with the Web Animations API (transform only), which runs
 * on the compositor and stays smooth on low-end phones.
 */
export const Reels = forwardRef<ReelsHandle, Props>(function Reels({ machine, initialStops, cell }, ref) {
  const stripRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stops = useRef(initialStops.slice());
  const cellRef = useRef(cell);
  const spinning = useRef(false);

  const fill = (el: HTMLDivElement, ids: string[]) => {
    const frag = document.createDocumentFragment();
    for (const id of ids) {
      const d = document.createElement('div');
      d.className = 'reel-cell';
      d.style.height = `${cellRef.current}px`;
      const img = document.createElement('img');
      img.src = symbolUrl(id);
      img.alt = '';
      img.decoding = 'sync';
      img.draggable = false;
      d.appendChild(img);
      frag.appendChild(d);
    }
    el.replaceChildren(frag);
  };

  // (re)render resting reels when the size changes
  useEffect(() => {
    cellRef.current = cell;
    if (spinning.current) return;
    stripRefs.current.forEach((el, r) => {
      if (!el) return;
      fill(el, windowAt(machine.reels[r], stops.current[r]));
      el.style.transform = 'translate3d(0,0,0)';
    });
  }, [cell, machine]);

  useImperativeHandle(ref, () => ({
    spin(target, opts = {}) {
      spinning.current = true;
      const c = cellRef.current;
      const reduced = !!opts.reduced;
      const jobs = machine.reels.map((strip, r) => {
        const el = stripRefs.current[r];
        if (!el) return Promise.resolve();
        const len = strip.length;
        const from = stops.current[r];
        const to = target[r];
        const minDist = reduced ? 6 + r * 2 : 16 + r * 5;
        let dist = (((from - to) % len) + len) % len;
        while (dist < minDist) dist += len;
        const ids: string[] = [];
        for (let i = 0; i < dist + ROWS; i++) ids.push(strip[(to + i) % len]);
        fill(el, ids);
        const startY = -dist * c;
        const duration = reduced ? 420 + r * 90 : 760 + r * 230;
        const kf: Keyframe[] = reduced
          ? [
              { transform: `translate3d(0,${startY}px,0)`, easing: 'cubic-bezier(.2,.6,.3,1)' },
              { transform: 'translate3d(0,0,0)' },
            ]
          : [
              { transform: `translate3d(0,${startY}px,0)`, offset: 0, easing: 'cubic-bezier(.4,0,.6,1)' },
              { transform: `translate3d(0,${startY - c * 0.28}px,0)`, offset: 0.09, easing: 'cubic-bezier(.45,.05,.4,1)' },
              { transform: `translate3d(0,${c * 0.2}px,0)`, offset: 0.9, easing: 'cubic-bezier(.3,0,.4,1.4)' },
              { transform: 'translate3d(0,0,0)', offset: 1 },
            ];
        el.style.transform = `translate3d(0,${startY}px,0)`;
        const anim = el.animate(kf, { duration, fill: 'forwards' });
        // the stop sound should land at the bounce, slightly before the end
        const stopAt = reduced ? duration : duration * 0.9;
        const t = window.setTimeout(() => opts.onReelStop?.(r), stopAt);
        return anim.finished
          .catch(() => undefined)
          .then(() => {
            clearTimeout(t);
            if (reduced) opts.onReelStop?.(r);
            stops.current[r] = to;
            fill(el, ids.slice(0, ROWS));
            el.style.transform = 'translate3d(0,0,0)';
            anim.cancel();
          });
      });
      return Promise.all(jobs).then(() => {
        spinning.current = false;
      });
    },
  }));

  return (
    <div className="grid h-full w-full" style={{ gridTemplateColumns: `repeat(${REELS}, 1fr)` }}>
      {Array.from({ length: REELS }, (_, r) => (
        <div key={r} className="reel-window" style={{ height: cell * ROWS }}>
          <div ref={(el) => { stripRefs.current[r] = el; }} className="reel-strip" />
          {r > 0 && <div className="pointer-events-none absolute inset-y-2 left-0 w-px bg-white/10" />}
        </div>
      ))}
    </div>
  );
});
