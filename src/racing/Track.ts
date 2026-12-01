import type { DistrictId } from '../types';

/**
 * Tracks are defined as waypoint polylines (metres) with a fillet radius per corner.
 * The builder turns them into a uniformly sampled centre line with tangent and curvature,
 * which is used by rendering, AI, collision and progress tracking.
 */

export type Waypoint = [x: number, y: number, radius?: number];

export interface TrackDef {
  id: string;
  name: string;
  theme: DistrictId;
  closed: boolean;
  width: number;
  waypoints: Waypoint[];
  /** optional decorative water polygon (metres) */
  water?: [number, number][];
}

export interface TrackSample {
  x: number;
  y: number;
  /** heading of the tangent (radians, 0 = +x) */
  a: number;
  /** signed curvature (1/m); positive = turning right (clockwise on screen) */
  k: number;
  s: number;
}

export interface Track {
  def: TrackDef;
  samples: TrackSample[];
  length: number;
  spacing: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export const TRACKS: TrackDef[] = [
  {
    id: 'docks_sprint', name: 'Harbor Docks', theme: 'industrial', closed: false, width: 13,
    waypoints: [[0, 0], [0, -260, 35], [200, -260, 30], [200, -420, 40], [40, -420, 30], [40, -640, 35], [320, -640, 55], [320, -900]],
    water: [[400, -1000], [700, -1000], [700, 100], [400, 100]],
  },
  {
    id: 'warehouse_loop', name: 'Container Loop', theme: 'industrial', closed: true, width: 13,
    waypoints: [[0, 0, 28], [360, 0, 30], [360, -120, 22], [240, -120, 22], [240, -240, 30], [0, -240, 30]],
  },
  {
    id: 'lot_drift', name: 'Industrial Lot', theme: 'industrial', closed: true, width: 20,
    waypoints: [[0, 0, 32], [150, 0, 32], [150, -95, 32], [0, -95, 32]],
  },
  {
    id: 'downtown_sprint', name: 'Neon Avenue', theme: 'downtown', closed: false, width: 14,
    waypoints: [[0, 0], [0, -200, 28], [240, -200, 28], [240, -360, 28], [480, -360, 30], [480, -140, 35], [700, -140, 28], [700, -480, 40], [900, -480]],
  },
  {
    id: 'plaza_circuit', name: 'Plaza Circuit', theme: 'downtown', closed: true, width: 14,
    waypoints: [[0, 0, 30], [420, 0, 35], [420, -180, 25], [320, -180, 25], [320, -340, 35], [80, -340, 30], [80, -200, 25], [0, -160, 25]],
  },
  {
    id: 'expressway_sprint', name: 'Metro Expressway', theme: 'downtown', closed: false, width: 16,
    waypoints: [[0, 0], [0, -500, 180], [350, -850, 220], [1000, -850, 200], [1300, -550, 230], [1300, -150, 200], [1700, -150]],
  },
  {
    id: 'deck_drift', name: 'Parking Deck', theme: 'downtown', closed: true, width: 16,
    waypoints: [[0, 0, 20], [130, 0, 20], [130, -75, 20], [65, -75, 18], [65, -140, 20], [0, -140, 20]],
  },
  {
    id: 'kurogane_pass', name: 'Kurogane Pass', theme: 'mountain', closed: false, width: 10,
    waypoints: [[0, 0], [0, -120, 60], [160, -220, 20], [20, -300, 22], [180, -400, 60], [180, -520, 18], [10, -560, 25], [60, -700, 70], [260, -760, 20], [100, -860, 30], [140, -1000]],
  },
  {
    id: 'ridge_drift', name: 'Ridge Line', theme: 'mountain', closed: false, width: 13,
    waypoints: [[0, 0], [0, -150, 45], [150, -250, 40], [40, -380, 45], [200, -470, 50], [120, -620, 40], [260, -700]],
  },
  {
    id: 'lake_ring', name: 'Lake Ring', theme: 'mountain', closed: true, width: 13,
    waypoints: [[0, 0, 60], [300, -40, 80], [480, -200, 50], [420, -420, 70], [200, -480, 40], [60, -360, 55], [-60, -200, 60]],
    water: [[90, -110], [300, -130], [370, -230], [330, -360], [200, -390], [110, -300], [50, -200]],
  },
  {
    id: 'boulevard_sprint', name: 'Boulevard Royale', theme: 'luxury', closed: false, width: 16,
    waypoints: [[0, 0], [0, -300, 80], [300, -450, 90], [600, -450, 60], [700, -700, 90], [1000, -760, 70], [1100, -1000]],
  },
  {
    id: 'marina_circuit', name: 'Marina Circuit', theme: 'luxury', closed: true, width: 15,
    waypoints: [[0, 0, 35], [500, 0, 60], [560, -150, 30], [440, -260, 40], [300, -200, 30], [160, -300, 35], [0, -260, 40]],
    water: [[-200, 60], [760, 60], [760, 400], [-200, 400]],
  },
  {
    id: 'villa_drift', name: 'Villa Courtyard', theme: 'luxury', closed: true, width: 18,
    waypoints: [[0, 0, 30], [160, 0, 30], [200, -80, 25], [120, -150, 30], [0, -120, 30]],
  },
];

/** Drag strips have no geometry; they only provide a theme for the drag scene. */
export const DRAG_THEMES: Record<string, DistrictId> = {
  drag_industrial: 'industrial',
  drag_downtown: 'downtown',
  drag_runway: 'luxury',
};

/* ------------------------------------------------------------------ */

interface Pt { x: number; y: number }
const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const len = (a: Pt) => Math.hypot(a.x, a.y);
const norm = (a: Pt): Pt => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };

/** Expands the filleted polyline into a dense list of points (~1 m apart). */
function densify(def: TrackDef): Pt[] {
  let wps = def.waypoints.map(([x, y, r]) => ({ x, y, r: r ?? 0 }));
  if (def.closed) {
    // start on the middle of the first straight
    const mid = { x: (wps[0].x + wps[1].x) / 2, y: (wps[0].y + wps[1].y) / 2, r: 0 };
    wps = [mid, ...wps.slice(1), wps[0], mid];
  }
  const out: Pt[] = [];
  const pushLine = (a: Pt, b: Pt) => {
    const d = len(sub(b, a));
    const n = Math.max(1, Math.ceil(d));
    for (let i = 0; i < n; i++) out.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
  };
  let cursor: Pt = wps[0];
  for (let i = 1; i < wps.length - 1; i++) {
    const p = wps[i];
    const prev = wps[i - 1];
    const next = wps[i + 1];
    const d1 = norm(sub(p, prev));
    const d2 = norm(sub(next, p));
    const cross = d1.x * d2.y - d1.y * d2.x;
    const dot = Math.max(-1, Math.min(1, d1.x * d2.x + d1.y * d2.y));
    const phi = Math.acos(dot);
    if (p.r <= 0 || phi < 1e-3) {
      pushLine(cursor, p);
      cursor = p;
      continue;
    }
    const maxT = Math.min(len(sub(p, prev)), len(sub(next, p))) * 0.49;
    let r = p.r;
    let t = r * Math.tan(phi / 2);
    if (t > maxT) {
      t = maxT;
      r = t / Math.tan(phi / 2);
    }
    const A = { x: p.x - d1.x * t, y: p.y - d1.y * t };
    const B = { x: p.x + d2.x * t, y: p.y + d2.y * t };
    pushLine(cursor, A);
    const side = cross > 0 ? 1 : -1; // +1: turning right (screen, y down)
    const nrm = { x: -d1.y * side, y: d1.x * side };
    const C = { x: A.x + nrm.x * r, y: A.y + nrm.y * r };
    const a0 = Math.atan2(A.y - C.y, A.x - C.x);
    const steps = Math.max(2, Math.ceil(r * phi));
    for (let k = 0; k < steps; k++) {
      const a = a0 + side * phi * (k / steps);
      out.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r });
    }
    cursor = B;
  }
  pushLine(cursor, wps[wps.length - 1]);
  out.push(wps[wps.length - 1]);
  return out;
}

function angleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildTrack(def: TrackDef, spacing = 2): Track {
  const dense = densify(def);
  // cumulative distance
  const cum: number[] = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + len(sub(dense[i], dense[i - 1])));
  const total = cum[cum.length - 1];
  const count = Math.max(4, Math.floor(total / spacing));
  const step = total / count;
  const pts: Pt[] = [];
  let j = 0;
  for (let i = 0; i <= count; i++) {
    const s = i * step;
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const seg = cum[j + 1] - cum[j] || 1;
    const t = (s - cum[j]) / seg;
    pts.push({ x: dense[j].x + (dense[j + 1].x - dense[j].x) * t, y: dense[j].y + (dense[j + 1].y - dense[j].y) * t });
  }
  if (def.closed) pts.pop(); // last equals first
  const n = pts.length;
  const samples: TrackSample[] = pts.map((p, i) => {
    const prev = pts[def.closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const next = pts[def.closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    return { x: p.x, y: p.y, a: Math.atan2(next.y - prev.y, next.x - prev.x), k: 0, s: i * step };
  });
  // curvature from heading change, smoothed
  const raw = samples.map((_smp, i) => {
    const prev = samples[def.closed ? (i - 2 + n) % n : Math.max(0, i - 2)];
    const next = samples[def.closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
    const ds = 4 * step;
    return angleDiff(prev.a, next.a) / ds;
  });
  for (let i = 0; i < n; i++) {
    let acc = 0;
    let c = 0;
    for (let o = -2; o <= 2; o++) {
      const idx = def.closed ? (i + o + n) % n : i + o;
      if (idx < 0 || idx >= n) continue;
      acc += raw[idx];
      c++;
    }
    samples[i].k = acc / c;
  }
  const xs = samples.map((p) => p.x);
  const ys = samples.map((p) => p.y);
  return {
    def, samples, length: def.closed ? n * step : (n - 1) * step, spacing: step,
    bounds: { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) },
  };
}

const cache = new Map<string, Track>();
export function getTrack(id: string): Track {
  let t = cache.get(id);
  if (!t) {
    const def = TRACKS.find((d) => d.id === id);
    if (!def) throw new Error(`Unknown track ${id}`);
    t = buildTrack(def);
    cache.set(id, t);
  }
  return t;
}

/* ------------------------------ QUERIES ------------------------------ */

export interface TrackPos {
  index: number;
  /** distance along the track (m) */
  s: number;
  /** signed lateral offset (m), positive = right of travel direction */
  lateral: number;
}

/** Nearest centre-line sample. Searches around `hint` first, falls back to a full scan. */
export function locate(track: Track, x: number, y: number, hint = -1): TrackPos {
  const n = track.samples.length;
  let best = -1;
  let bestD = Infinity;
  const scan = (from: number, to: number) => {
    for (let i = from; i <= to; i++) {
      const idx = track.def.closed ? ((i % n) + n) % n : i;
      if (idx < 0 || idx >= n) continue;
      const p = track.samples[idx];
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bestD) { bestD = d; best = idx; }
    }
  };
  if (hint >= 0) scan(hint - 25, hint + 25);
  if (best < 0 || bestD > (track.def.width * 1.5) ** 2) scan(0, n - 1);
  const p = track.samples[best];
  // project onto tangent to refine s and lateral
  const tx = Math.cos(p.a);
  const ty = Math.sin(p.a);
  const dx = x - p.x;
  const dy = y - p.y;
  const along = dx * tx + dy * ty;
  const lateral = -dx * ty + dy * tx;
  let s = p.s + along;
  if (track.def.closed) s = ((s % track.length) + track.length) % track.length;
  else s = Math.max(0, Math.min(track.length, s));
  return { index: best, s, lateral };
}

/** Interpolated centre-line sample at distance s. */
export function sampleAt(track: Track, s: number): TrackSample {
  const n = track.samples.length;
  let ss = s;
  if (track.def.closed) ss = ((s % track.length) + track.length) % track.length;
  else ss = Math.max(0, Math.min(track.length, s));
  const f = ss / track.spacing;
  const i0 = Math.floor(f);
  const t = f - i0;
  const a = track.samples[track.def.closed ? i0 % n : Math.min(n - 1, i0)];
  const b = track.samples[track.def.closed ? (i0 + 1) % n : Math.min(n - 1, i0 + 1)];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    a: a.a + angleDiff(a.a, b.a) * t,
    k: a.k + (b.k - a.k) * t,
    s: ss,
  };
}

/** World position for (s, lateral). */
export function pointAt(track: Track, s: number, lateral: number): { x: number; y: number; a: number } {
  const p = sampleAt(track, s);
  return { x: p.x - Math.sin(p.a) * lateral, y: p.y + Math.cos(p.a) * lateral, a: p.a };
}

/** Minimum distance from a point to the centre line (brute force, used for scenery placement). */
export function distanceToTrack(track: Track, x: number, y: number): number {
  let best = Infinity;
  for (const p of track.samples) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

/** Checks that no two distant parts of the track come closer than `minGap` (used in tests). */
export function selfClearance(track: Track): number {
  let min = Infinity;
  const n = track.samples.length;
  const skip = Math.ceil((track.def.width * 4) / track.spacing);
  for (let i = 0; i < n; i += 2) {
    for (let j = i + skip; j < n; j += 2) {
      if (track.def.closed && n - (j - i) < skip) continue;
      const a = track.samples[i];
      const b = track.samples[j];
      // ignore pairs that are close along the track (around hairpins)
      const along = Math.abs(a.s - b.s);
      if (along < track.def.width * 6) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < min) min = d;
    }
  }
  return min;
}
