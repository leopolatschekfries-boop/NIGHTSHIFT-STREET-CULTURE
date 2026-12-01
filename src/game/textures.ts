import { Rng } from '../core/rng';
import type { DistrictId } from '../types';

/** Pixels per metre in race scenes. */
export const PPM = 8;

export interface ThemePalette {
  ground: string;
  groundDetail: string;
  road: string;
  roadDetail: string;
  line: string;
  centerLine: string;
  barrier: string;
  barrierAccent: string;
  sidewalk: string;
  light: number;
  lightCss: string;
  neon: number[];
  building: string[];
  sky: [string, string];
}

export const THEMES: Record<DistrictId, ThemePalette> = {
  industrial: {
    ground: '#121417', groundDetail: '#1b1e22', road: '#23262b', roadDetail: '#2b2f35', line: '#d9d3c4', centerLine: '#e8c35a',
    barrier: '#5e636a', barrierAccent: '#e3b81e', sidewalk: '#30343a', light: 0xffb35c, lightCss: '#ffb35c',
    neon: [0xff8a42, 0xffb35c], building: ['#2a2e34', '#33373e', '#3b3530', '#2c3238'], sky: ['#0d0f12', '#1d1813'],
  },
  downtown: {
    ground: '#0f1115', groundDetail: '#171a20', road: '#1e2127', roadDetail: '#262a31', line: '#e9edf2', centerLine: '#e9edf2',
    barrier: '#3b4048', barrierAccent: '#37a5ff', sidewalk: '#2a2e35', light: 0xcfe6ff, lightCss: '#cfe6ff',
    neon: [0x37a5ff, 0x49e4e8, 0xb0246f, 0xff8a42], building: ['#1c2027', '#232831', '#181b21', '#272c35'], sky: ['#070a10', '#121b2b'],
  },
  mountain: {
    ground: '#0c120e', groundDetail: '#142017', road: '#24262a', roadDetail: '#2d3034', line: '#f2f2f2', centerLine: '#e8c35a',
    barrier: '#9aa1ab', barrierAccent: '#c9ced6', sidewalk: '#1f2a21', light: 0xffd9a8, lightCss: '#ffd9a8',
    neon: [0x49e4e8], building: ['#2a2e34', '#3a3530'], sky: ['#05080a', '#0e1a17'],
  },
  luxury: {
    ground: '#101513', groundDetail: '#16201b', road: '#222528', roadDetail: '#2a2e32', line: '#f5f6f7', centerLine: '#f5f6f7',
    barrier: '#d8dade', barrierAccent: '#c41e2a', sidewalk: '#3a3d40', light: 0xfff1d6, lightCss: '#fff1d6',
    neon: [0xf5f6f7, 0xffb35c], building: ['#d9d4c8', '#c8c2b4', '#e6e1d6', '#b9b3a6'], sky: ['#06080c', '#101820'],
  },
};

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

/**
 * Cross-section texture for the road rope. Height = full width incl. barriers; the texture is stretched
 * along the track, so only the cross-section matters.
 */
export function roadCrossSection(theme: ThemePalette, roadWidthM: number): HTMLCanvasElement {
  const barrier = 0.6 * PPM;
  const h = Math.round(roadWidthM * PPM + barrier * 2);
  const [c, ctx] = canvas(8, h);
  ctx.fillStyle = theme.barrier;
  ctx.fillRect(0, 0, 8, h);
  ctx.fillStyle = theme.barrierAccent;
  ctx.fillRect(0, barrier * 0.35, 8, barrier * 0.3);
  ctx.fillRect(0, h - barrier * 0.65, 8, barrier * 0.3);
  // asphalt with subtle lanes of different wear
  const grad = ctx.createLinearGradient(0, barrier, 0, h - barrier);
  grad.addColorStop(0, theme.roadDetail);
  grad.addColorStop(0.12, theme.road);
  grad.addColorStop(0.3, theme.roadDetail);
  grad.addColorStop(0.5, theme.road);
  grad.addColorStop(0.7, theme.roadDetail);
  grad.addColorStop(0.88, theme.road);
  grad.addColorStop(1, theme.roadDetail);
  ctx.fillStyle = grad;
  ctx.fillRect(0, barrier, 8, h - barrier * 2);
  // edge lines
  ctx.fillStyle = theme.line;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, barrier + 0.5 * PPM, 8, 0.18 * PPM);
  ctx.fillRect(0, h - barrier - 0.68 * PPM, 8, 0.18 * PPM);
  ctx.globalAlpha = 1;
  return c;
}

export function groundTexture(theme: ThemePalette, seed: number): HTMLCanvasElement {
  const size = 256;
  const [c, ctx] = canvas(size, size);
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, size, size);
  const rng = new Rng(seed);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = theme.groundDetail;
    ctx.globalAlpha = rng.range(0.15, 0.6);
    const r = rng.range(2, 14);
    ctx.beginPath();
    ctx.arc(rng.range(0, size), rng.range(0, size), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = theme.groundDetail;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(rng.range(0, size), 0);
    ctx.lineTo(rng.range(0, size), size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return c;
}

/** Soft radial light pool (white; tinted in Phaser). */
export function lightPool(size = 128): HTMLCanvasElement {
  const [c, ctx] = canvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/** Headlight cone pointing up (towards y=0). */
export function headlightCone(w = 96, h = 160): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, 'rgba(235,245,255,0.55)');
  g.addColorStop(1, 'rgba(235,245,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.4, h);
  ctx.lineTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w * 0.6, h);
  ctx.closePath();
  ctx.fill();
  return c;
}

export function smokePuff(size = 48): HTMLCanvasElement {
  const [c, ctx] = canvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(220,224,230,0.55)');
  g.addColorStop(1, 'rgba(220,224,230,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function solid(w: number, h: number, color: string): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  return c;
}

/** Rooftop seen from above, with parapet, AC units and skylights. */
export function rooftop(theme: ThemePalette, w: number, h: number, seed: number, district: DistrictId): HTMLCanvasElement {
  const rng = new Rng(seed);
  const [c, ctx] = canvas(w, h);
  const base = rng.pick(theme.building);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // parapet
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  if (district === 'industrial' && rng.chance(0.6)) {
    // corrugated warehouse roof
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = 8; x < w - 8; x += 8) ctx.fillRect(x, 8, 3, h - 16);
  }
  if (district === 'luxury') {
    // pool & terrace
    if (rng.chance(0.6)) {
      const pw = w * rng.range(0.3, 0.5);
      const ph = h * rng.range(0.25, 0.4);
      ctx.fillStyle = '#2aa7c9';
      ctx.fillRect(w * 0.15, h * 0.5, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(w * 0.15, h * 0.5, pw, 3);
    }
  }
  const units = rng.int(2, 6);
  for (let i = 0; i < units; i++) {
    const uw = rng.range(10, 26);
    const uh = rng.range(10, 22);
    const ux = rng.range(10, w - uw - 10);
    const uy = rng.range(10, h - uh - 10);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(ux + 3, uy + 3, uw, uh);
    ctx.fillStyle = district === 'luxury' ? '#9c968a' : '#4a5059';
    ctx.fillRect(ux, uy, uw, uh);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(ux + uw / 2, uy + uh / 2, Math.min(uw, uh) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (district === 'downtown' && rng.chance(0.3)) {
    // helipad
    const r = Math.min(w, h) * 0.22;
    ctx.strokeStyle = 'rgba(245,246,247,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `bold ${Math.round(r)}px sans-serif`;
    ctx.fillStyle = 'rgba(245,246,247,0.6)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', w / 2, h / 2);
  }
  return c;
}

export function container(color: string): HTMLCanvasElement {
  const [c, ctx] = canvas(98, 20);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 98, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 4; x < 96; x += 6) ctx.fillRect(x, 1, 2, 18);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.strokeRect(0.5, 0.5, 97, 19);
  return c;
}

export function tree(seed: number, size = 64, palm = false): HTMLCanvasElement {
  const rng = new Rng(seed);
  const [c, ctx] = canvas(size, size);
  const cx = size / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(cx + 4, cx + 5, size * 0.4, 0, Math.PI * 2);
  ctx.fill();
  if (palm) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rng.range(-0.2, 0.2);
      ctx.strokeStyle = i % 2 ? '#2f5e3a' : '#3c7448';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cx);
      ctx.quadraticCurveTo(cx + Math.cos(a + 0.4) * size * 0.25, cx + Math.sin(a + 0.4) * size * 0.25, cx + Math.cos(a) * size * 0.45, cx + Math.sin(a) * size * 0.45);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a4630';
    ctx.beginPath();
    ctx.arc(cx, cx, 4, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }
  const blobs = rng.int(5, 8);
  for (let i = 0; i < blobs; i++) {
    const a = rng.range(0, Math.PI * 2);
    const d = rng.range(0, size * 0.18);
    const r = rng.range(size * 0.16, size * 0.26);
    ctx.fillStyle = rng.pick(['#13261a', '#183020', '#1d3a26', '#0f2015']);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,200,150,0.08)';
  ctx.beginPath();
  ctx.arc(cx - size * 0.08, cx - size * 0.08, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function startGrid(widthM: number): HTMLCanvasElement {
  const w = Math.round(widthM * PPM);
  const h = Math.round(1.6 * PPM);
  const [c, ctx] = canvas(w, h);
  const sq = h / 2;
  for (let x = 0; x < w; x += sq) {
    for (let y = 0; y < 2; y++) {
      ctx.fillStyle = (Math.floor(x / sq) + y) % 2 ? '#f5f6f7' : '#101317';
      ctx.fillRect(x, y * sq, sq, sq);
    }
  }
  return c;
}
