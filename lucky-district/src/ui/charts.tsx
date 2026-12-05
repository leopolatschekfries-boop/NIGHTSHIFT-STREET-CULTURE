/**
 * Small SVG chart kit for the statistics page. Single-series marks use the
 * brand gold; polarity (gain vs. loss) uses a validated blue/orange diverging
 * pair and always carries a +/− sign, so meaning never depends on colour alone.
 */
import { useRef, useState } from 'react';
import { fmt } from '../lib/format';

export const CHART = {
  series: '#f5c84c',
  positive: '#3d9be0',
  negative: '#d9782e',
  grid: 'rgba(255,255,255,.08)',
  axis: 'rgba(255,255,255,.45)',
};

function niceTicks(min: number, max: number, count = 4) {
  if (max === min) max = min + 1;
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
  return ticks;
}

export function LineChart({ values, height = 180, label }: { values: number[]; height?: number; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 600, H = height, padL = 52, padR = 12, padT = 12, padB = 22;
  const data = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const ticks = niceTicks(Math.min(...data), Math.max(...data));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const x = (i: number) => padL + (i / (data.length - 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const path = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = `${path}L${x(data.length - 1)},${H - padB}L${x(0)},${H - padB}Z`;
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - padL) / (W - padL - padR)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none"
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={CHART.series} stopOpacity=".28" />
            <stop offset="1" stopColor={CHART.series} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={CHART.grid} />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={CHART.axis}>
              {fmt(t)}
            </text>
          </g>
        ))}
        <text x={padL} y={H - 5} fontSize="11" fill={CHART.axis}>älter</text>
        <text x={W - padR} y={H - 5} fontSize="11" fill={CHART.axis} textAnchor="end">aktuell</text>
        <path d={area} fill="url(#lc-fill)" />
        <path d={path} fill="none" stroke={CHART.series} strokeWidth="2" strokeLinejoin="round" />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="rgba(255,255,255,.5)" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(data[hover])} r="5" fill={CHART.series} stroke="#15111c" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-lg bg-black/85 px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? '-105%' : '5%'})` }}
        >
          <div className="tabular font-bold text-white">{fmt(data[hover])} Credits</div>
          <div className="text-white/55">Runde {hover + 1} von {data.length}</div>
        </div>
      )}
    </div>
  );
}

export interface BarDatum { label: string; value: number; display?: string }

/** Horizontal bars; diverging mode colours by sign around a zero line. */
export function BarChart({ data, diverging, label }: { data: BarDatum[]; diverging?: boolean; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const maxAbs = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  const hasNeg = diverging && data.some((d) => d.value < 0);
  const zero = hasNeg ? 50 : 0;
  return (
    <div role="img" aria-label={label} className="space-y-2">
      {data.map((d, i) => {
        const w = (Math.abs(d.value) / maxAbs) * (hasNeg ? 50 : 100);
        const color = diverging ? (d.value >= 0 ? CHART.positive : CHART.negative) : CHART.series;
        const left = d.value >= 0 ? zero : zero - w;
        const text = d.display ?? (diverging ? `${d.value > 0 ? '+' : d.value < 0 ? '−' : ''}${fmt(Math.abs(d.value))}` : fmt(d.value));
        return (
          <div
            key={d.label}
            className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 rounded-lg py-0.5 text-xs"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            tabIndex={0}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            style={{ background: hover === i ? 'rgba(255,255,255,.05)' : undefined }}
          >
            <span className="truncate text-white/70">{d.label}</span>
            <div className="relative h-4">
              {hasNeg && <div className="absolute inset-y-0 left-1/2 w-px bg-white/25" />}
              <div
                className="absolute inset-y-0.5 transition-all"
                style={{
                  left: `${left}%`,
                  width: `${Math.max(w, d.value ? 0.8 : 0)}%`,
                  background: color,
                  borderRadius: d.value >= 0 ? '0 4px 4px 0' : '4px 0 0 4px',
                  filter: hover === i ? 'brightness(1.2)' : undefined,
                }}
              />
            </div>
            <span className="tabular min-w-14 text-right font-semibold text-white">{text}</span>
          </div>
        );
      })}
    </div>
  );
}
