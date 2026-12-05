import { useEffect, useRef, useState } from 'react';
import { fmt } from '../lib/format';

/** Smoothly animates a number towards its target value. */
export function useCountUp(target: number, duration = 700) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  const raf = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    const d = Math.abs(target - a) < 1 ? 0 : duration;
    cancelAnimationFrame(raf.current);
    const tick = (t: number) => {
      const k = d === 0 ? 1 : Math.min(1, (t - start) / d);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (target - a) * e;
      from.current = v;
      setValue(v);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return value;
}

export function CountUp({ value, duration, className }: { value: number; duration?: number; className?: string }) {
  const v = useCountUp(value, duration);
  return <span className={`tabular ${className ?? ''}`}>{fmt(v)}</span>;
}
