import { getModel } from '../data/vehicles';
import type { BodyShape, OwnedVehicle, UpgradePartId, VisualConfig, WheelStyle } from '../types';

/* ------------------------------------------------------------------ */
/*  Color helpers                                                      */
/* ------------------------------------------------------------------ */

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (c: number) => Math.round(Math.max(0, Math.min(255, amount >= 0 ? c + (255 - c) * amount : c * (1 + amount))));
  return `#${[f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

let idCounter = 0;
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ */
/*  Side view (SVG)                                                    */
/* ------------------------------------------------------------------ */

export interface RenderInput {
  body: BodyShape;
  visual: VisualConfig;
  upgrades?: Partial<Record<UpgradePartId, number>>;
  /** 0..1 dirt/wear overlay strength */
  wear?: number;
}

export interface SideViewOptions {
  width?: number;
  shadow?: boolean;
  headlights?: boolean;
  className?: string;
}

const VIEW_W = 400;
const VIEW_H = 170;
const GROUND = 152;

function wheelSvg(cx: number, cy: number, r: number, style: WheelStyle, color: string, caliper: string | null, id: string): string {
  const rim = style === 'deepdish' ? r * 0.74 : r * 0.68;
  const hub = rim * 0.18;
  const spokeColor = color;
  const dark = shade(color, -0.45);
  let spokes = '';
  const spoke = (count: number, width: number, inner = hub, outer = rim * 0.92, offset = 0) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + offset;
      const x1 = cx + Math.cos(a) * inner;
      const y1 = cy + Math.sin(a) * inner;
      const x2 = cx + Math.cos(a) * outer;
      const y2 = cy + Math.sin(a) * outer;
      spokes += `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${spokeColor}" stroke-width="${r1(width)}" stroke-linecap="round"/>`;
    }
  };
  switch (style) {
    case 'stock':
      spokes = `<circle cx="${cx}" cy="${cy}" r="${r1(rim * 0.88)}" fill="${shade(color, -0.25)}"/>`;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        spokes += `<circle cx="${r1(cx + Math.cos(a) * rim * 0.58)}" cy="${r1(cy + Math.sin(a) * rim * 0.58)}" r="${r1(rim * 0.12)}" fill="${dark}"/>`;
      }
      break;
    case 'fivespoke': spoke(5, rim * 0.26); break;
    case 'sixspoke': spoke(6, rim * 0.16); spoke(6, rim * 0.08, hub, rim * 0.92, Math.PI / 6); break;
    case 'mesh': spoke(10, rim * 0.06, hub, rim * 0.92); spoke(10, rim * 0.06, hub * 1.5, rim * 0.92, Math.PI / 10); break;
    case 'deepdish': spoke(4, rim * 0.18, hub, rim * 0.7); break;
    case 'split':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        spoke(1, rim * 0.09, hub, rim * 0.92, a - 0.12);
        spoke(1, rim * 0.09, hub, rim * 0.92, a + 0.12);
      }
      break;
    case 'turbine':
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const a2 = a + 0.45;
        spokes += `<path d="M${r1(cx + Math.cos(a) * hub)} ${r1(cy + Math.sin(a) * hub)} Q${r1(cx + Math.cos(a + 0.1) * rim * 0.6)} ${r1(cy + Math.sin(a + 0.1) * rim * 0.6)} ${r1(cx + Math.cos(a2) * rim * 0.92)} ${r1(cy + Math.sin(a2) * rim * 0.92)}" stroke="${spokeColor}" stroke-width="${r1(rim * 0.09)}" fill="none" stroke-linecap="round"/>`;
      }
      break;
  }
  const lip = style === 'deepdish'
    ? `<circle cx="${cx}" cy="${cy}" r="${r1(rim)}" fill="none" stroke="${shade(color, 0.35)}" stroke-width="${r1(r * 0.09)}"/>`
    : '';
  const caliperSvg = caliper
    ? `<path d="M${r1(cx + rim * 0.35)} ${r1(cy - rim * 0.72)} A${r1(rim * 0.8)} ${r1(rim * 0.8)} 0 0 1 ${r1(cx + rim * 0.8)} ${r1(cy - rim * 0.2)}" stroke="${caliper}" stroke-width="${r1(rim * 0.22)}" fill="none" stroke-linecap="round"/>`
    : '';
  return `<g class="wheel">
    <circle cx="${cx}" cy="${cy}" r="${r1(r)}" fill="url(#tire${id})"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.97)}" fill="none" stroke="#2b2f36" stroke-width="${r1(r * 0.04)}"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(rim)}" fill="#1a1d22"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(rim * 0.86)}" fill="#3a3f47"/>
    ${caliperSvg}
    ${spokes}
    ${lip}
    <circle cx="${cx}" cy="${cy}" r="${r1(hub)}" fill="${shade(color, -0.2)}" stroke="${dark}" stroke-width="1"/>
    <circle cx="${cx}" cy="${cy}" r="${r1(rim)}" fill="url(#rimShine${id})"/>
  </g>`;
}

interface Geometry {
  L: number; x0: number; x1: number; totalH: number; r: number; sillY: number; roofY: number; beltY: number;
  frontAxleX: number; rearAxleX: number; wcY: number; cowl: { x: number; y: number }; roofFront: { x: number; y: number };
  roofBack: { x: number; y: number }; glassBack: { x: number; y: number }; deckY: number; noseTopY: number;
}

export function sideGeometry(body: BodyShape, rideHeight: number): Geometry {
  const L = Math.min(360, Math.max(250, (body.length / 5.3) * 360));
  const x0 = (VIEW_W - L) / 2;
  const x1 = x0 + L;
  const totalH = body.height * 0.85 * L * 0.98;
  const r = Math.min(totalH * body.wheelSize * 1.02, 31);
  const wcY = GROUND - r;
  const sillY = GROUND - r * 0.62 + rideHeight * r * 0.11;
  const roofY = sillY - totalH;
  const beltY = Math.min(sillY - totalH * body.hoodHeight * 0.98, wcY - r * 1.13 - 3);
  const noseTopY = beltY + (sillY - beltY) * (0.1 + (1 - body.hoodHeight) * 0.3);
  const cowl = { x: x1 - L * body.cabinStart, y: beltY };
  const wsLen = L * (0.07 + body.rake * 0.14);
  const roofFront = { x: cowl.x - wsLen, y: roofY };
  const hatch = body.tail >= 0.8;
  const glassBackX = hatch ? x0 + 5 : x1 - L * body.cabinEnd;
  const rearGlassLen = hatch ? L * 0.03 : L * (0.05 + (1 - body.tail) * 0.13);
  const roofBackX = Math.min(glassBackX + rearGlassLen + (hatch ? 4 : 0), roofFront.x - L * 0.08);
  const roofBack = { x: roofBackX, y: roofY + 1 };
  const deckY = hatch ? beltY - totalH * 0.06 : beltY + (1 - body.tail) * (sillY - beltY) * 0.22;
  const glassBack = { x: glassBackX, y: hatch ? deckY : beltY + (1 - body.tail) * (sillY - beltY) * 0.04 };
  return {
    L, x0, x1, totalH, r, sillY, roofY, beltY,
    frontAxleX: x1 - L * body.frontAxle, rearAxleX: x1 - L * body.rearAxle, wcY,
    cowl, roofFront, roofBack, glassBack, deckY, noseTopY,
  };
}

/** Builds a complete SVG string for the side view of a configured car. Car faces right. */
export function renderSideView(input: RenderInput, opts: SideViewOptions = {}): string {
  const id = `c${++idCounter}`;
  const { body, visual } = input;
  const g = sideGeometry(body, visual.rideHeight);
  const { x0, x1, L, r, sillY, beltY, roofY, wcY, cowl, roofFront, roofBack, glassBack, deckY, noseTopY } = g;
  const paint = visual.paint;
  const isMatte = visual.paintFinish === 'matte';
  const isMetal = visual.paintFinish === 'metallic';
  const light = shade(paint, isMatte ? 0.1 : 0.28);
  const mid = paint;
  const dark = shade(paint, isMatte ? -0.35 : -0.55);
  const lineColor = luminance(paint) > 0.6 ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)';

  // Wheel arches
  const archR = r * 1.13;
  const arch = (ax: number, dir: 1 | -1) => {
    const dy = Math.min(archR - 0.5, Math.abs(sillY - wcY));
    const hc = Math.sqrt(archR * archR - dy * dy);
    return dir === -1
      ? `L${r1(ax + hc)} ${r1(sillY)} A${r1(archR)} ${r1(archR)} 0 1 0 ${r1(ax - hc)} ${r1(sillY)}`
      : `L${r1(ax - hc)} ${r1(sillY)} A${r1(archR)} ${r1(archR)} 0 1 1 ${r1(ax + hc)} ${r1(sillY)}`;
  };

  const rearTopX = body.tail >= 0.8 ? x0 + 3 : x0 + L * 0.012;
  const rearTopY = deckY;
  const tailBumperY = rearTopY + (sillY - rearTopY) * 0.55;
  const frontBumperY = noseTopY + (sillY - noseTopY) * 0.45;

  // Main body path – start at front bottom, run backwards along the sill, up the tail, over the roof, down the hood.
  const bodyPath = [
    `M${r1(x1 - 6)} ${r1(sillY)}`,
    arch(g.frontAxleX, -1),
    arch(g.rearAxleX, -1),
    `L${r1(x0 + 6)} ${r1(sillY)}`,
    `Q${r1(x0)} ${r1(sillY)} ${r1(x0)} ${r1(tailBumperY)}`,
    `Q${r1(x0)} ${r1(rearTopY)} ${r1(rearTopX)} ${r1(rearTopY)}`,
    body.tail >= 0.8
      ? `Q${r1(x0 + 2)} ${r1(roofY + 2)} ${r1(roofBack.x)} ${r1(roofY)}`
      : `Q${r1(glassBack.x - (glassBack.x - rearTopX) * 0.4)} ${r1(glassBack.y)} ${r1(glassBack.x)} ${r1(glassBack.y)} Q${r1(roofBack.x - (roofBack.x - glassBack.x) * 0.35)} ${r1(roofY + 1)} ${r1(roofBack.x)} ${r1(roofY)}`,
    `Q${r1((roofBack.x + roofFront.x) / 2)} ${r1(roofY - 2)} ${r1(roofFront.x)} ${r1(roofY)}`,
    `Q${r1(roofFront.x + 6)} ${r1(roofY)} ${r1(cowl.x)} ${r1(beltY)}`,
    `Q${r1(x1 - L * 0.2)} ${r1(beltY + (noseTopY - beltY) * 0.2)} ${r1(x1 - L * 0.03)} ${r1(noseTopY)}`,
    `Q${r1(x1)} ${r1(noseTopY + 2)} ${r1(x1)} ${r1(frontBumperY)}`,
    `Q${r1(x1)} ${r1(sillY)} ${r1(x1 - 6)} ${r1(sillY)}`,
    'Z',
  ].join(' ');

  // Windows (greenhouse)
  const inset = 4;
  const bPillarX = roofBack.x + (roofFront.x - roofBack.x) * 0.48;
  const glassTop = roofY + inset + 1;
  const glassBottom = beltY - 2;
  const windowPath = body.style === 'roadster'
    ? `M${r1(cowl.x - 3)} ${r1(glassBottom)} L${r1(roofFront.x + 4)} ${r1(roofY + (beltY - roofY) * 0.45)} L${r1(roofFront.x - 2)} ${r1(roofY + (beltY - roofY) * 0.45)} L${r1(roofFront.x - 6)} ${r1(glassBottom)} Z`
    : `M${r1(cowl.x - inset * 1.6)} ${r1(glassBottom)} L${r1(roofFront.x - 1)} ${r1(glassTop)} L${r1(roofBack.x + 2)} ${r1(glassTop)} ${body.tail >= 0.8
      ? `L${r1(x0 + 8)} ${r1(glassTop + 3)} L${r1(x0 + 9)} ${r1(glassBottom)}`
      : `Q${r1(roofBack.x - (roofBack.x - glassBack.x) * 0.3)} ${r1(glassTop)} ${r1(glassBack.x + 5)} ${r1(Math.min(glassBottom, glassBack.y - 2))}`} Z`;
  const tintAlpha = [0.55, 0.72, 0.86, 0.95][visual.tint] ?? 0.55;
  const glassColor = `rgba(12,18,26,${tintAlpha})`;

  // Roadster: low windscreen frame + driver headrest instead of a roof
  const roadsterExtras = body.style === 'roadster'
    ? `<path d="M${r1(roofFront.x - 14)} ${r1(beltY)} q 4 -14 14 -14 l 4 0 l 0 14 z" fill="#15181d"/>`
    : '';

  // Lights
  const headY = noseTopY + 3;
  const headlight = body.popups
    ? `<rect x="${r1(x1 - L * 0.13)}" y="${r1(noseTopY - 2)}" width="${r1(L * 0.07)}" height="2.2" rx="1" fill="${dark}"/>
       <rect x="${r1(x1 - 9)}" y="${r1(frontBumperY - 3)}" width="7" height="3" rx="1.5" fill="#ffb347" opacity="0.9"/>`
    : `<path d="M${r1(x1 - L * 0.09)} ${r1(headY)} L${r1(x1 - 2)} ${r1(headY + 1)} L${r1(x1 - 3)} ${r1(headY + 6)} L${r1(x1 - L * 0.085)} ${r1(headY + 5)} Z" fill="url(#head${id})" stroke="rgba(0,0,0,0.4)" stroke-width="0.8"/>`;
  const beam = opts.headlights
    ? `<path d="M${r1(x1 - 2)} ${r1(headY + 2)} L${VIEW_W} ${r1(headY - 12)} L${VIEW_W} ${r1(headY + 26)} Z" fill="url(#beam${id})"/>`
    : '';
  const tailY = rearTopY + 3;
  const taillight = `<path d="M${r1(x0 + 0.5)} ${r1(tailY)} L${r1(x0 + L * 0.05)} ${r1(tailY)} L${r1(x0 + L * 0.045)} ${r1(tailY + 6)} L${r1(x0 + 1)} ${r1(tailY + 6)} Z" fill="#d1162b"/>
    <path d="M${r1(x0 + 0.5)} ${r1(tailY)} L${r1(x0 + L * 0.05)} ${r1(tailY)} L${r1(x0 + L * 0.045)} ${r1(tailY + 2)} L${r1(x0 + 1)} ${r1(tailY + 2)} Z" fill="#ff5a6a" opacity="0.8"/>`;

  // Door lines & details
  const doorFrontX = cowl.x - 4;
  const doorRearX = body.style === 'sedan' || body.style === 'wagon' || body.style === 'rally'
    ? bPillarX - (bPillarX - glassBack.x) * 0.55
    : bPillarX - 10;
  const details: string[] = [
    `<path d="M${r1(doorFrontX)} ${r1(beltY + 1)} L${r1(doorFrontX + 2)} ${r1(sillY - 3)}" stroke="${lineColor}" stroke-width="1"/>`,
    `<path d="M${r1(bPillarX)} ${r1(glassTop)} L${r1(bPillarX)} ${r1(sillY - 3)}" stroke="${lineColor}" stroke-width="1"/>`,
    `<rect x="${r1(bPillarX + 6)}" y="${r1(beltY + 6)}" width="9" height="2" rx="1" fill="${lineColor}"/>`,
  ];
  if (doorRearX > glassBack.x + 6 && (body.style === 'sedan' || body.style === 'wagon' || body.style === 'rally')) {
    details.push(`<path d="M${r1(doorRearX)} ${r1(beltY + 1)} L${r1(doorRearX)} ${r1(sillY - 3)}" stroke="${lineColor}" stroke-width="1"/>`);
  }
  // Mirror
  details.push(`<path d="M${r1(cowl.x - 8)} ${r1(beltY - 3)} l -7 -5 l 6 -1 z" fill="${dark}"/>`);
  if (body.hoodScoop) {
    details.push(`<path d="M${r1(cowl.x + L * 0.07)} ${r1(beltY + 1)} l 4 -6 l ${r1(L * 0.09)} 0 l 2 ${r1(noseTopY > beltY ? 3 : 1)} z" fill="${dark}"/>`);
  }
  if (body.sideVent) {
    details.push(`<path d="M${r1(g.rearAxleX + archR + 4)} ${r1(beltY + 6)} l ${r1(L * 0.08)} -2 l -4 ${r1((sillY - beltY) * 0.45)} l ${r1(-L * 0.06)} 0 z" fill="#0b0d10" opacity="0.85"/>`);
  }
  if (body.stripe) {
    details.push(`<path d="M${r1(x0 + 6)} ${r1(beltY + (sillY - beltY) * 0.45)} L${r1(x1 - 8)} ${r1(beltY + (sillY - beltY) * 0.45)}" stroke="${luminance(paint) > 0.6 ? '#1d3f8f' : '#f5f6f7'}" stroke-width="3" opacity="0.85"/>`);
  }
  if (body.fenderFlares) {
    for (const ax of [g.frontAxleX, g.rearAxleX]) {
      const fr = archR + 2.5;
      const dy = Math.min(fr - 0.5, Math.abs(sillY - wcY));
      const hc = Math.sqrt(fr * fr - dy * dy);
      details.push(`<path d="M${r1(ax - hc - 3)} ${r1(sillY)} L${r1(ax - hc)} ${r1(sillY)} A${r1(fr)} ${r1(fr)} 0 1 1 ${r1(ax + hc)} ${r1(sillY)} L${r1(ax + hc + 3)} ${r1(sillY)}" fill="none" stroke="${light}" stroke-width="2" opacity="0.55"/>`);
    }
  }
  if (body.roofLight) {
    details.push(`<rect x="${r1(roofFront.x - 22)}" y="${r1(roofY - 5)}" width="18" height="5" rx="2" fill="#15181d"/><circle cx="${r1(roofFront.x - 17)}" cy="${r1(roofY - 2.5)}" r="1.8" fill="#fff3c4"/><circle cx="${r1(roofFront.x - 9)}" cy="${r1(roofY - 2.5)}" r="1.8" fill="#fff3c4"/>`);
  }

  // Aero parts
  const aero: string[] = [];
  const carbon = '#16191e';
  if (visual.frontLip) {
    aero.push(`<path d="M${r1(x1 - L * 0.16)} ${r1(sillY)} L${r1(x1 + 2)} ${r1(sillY - 1)} L${r1(x1 + 3)} ${r1(sillY + 2.5)} L${r1(x1 - L * 0.16)} ${r1(sillY + 2.5)} Z" fill="${carbon}"/>`);
  }
  if (visual.sideSkirts) {
    aero.push(`<rect x="${r1(g.rearAxleX + archR)}" y="${r1(sillY - 2)}" width="${r1(g.frontAxleX - archR - (g.rearAxleX + archR))}" height="5" rx="1.5" fill="${carbon}"/>`);
  }
  if (visual.diffuser) {
    for (let i = 0; i < 4; i++) aero.push(`<path d="M${r1(x0 + 6 + i * 6)} ${r1(sillY)} l 3 5 l 2 0 l -1 -5 z" fill="${carbon}"/>`);
    aero.push(`<rect x="${r1(x0 + 4)}" y="${r1(sillY)}" width="${r1(L * 0.12)}" height="2.5" fill="${carbon}"/>`);
  }
  const deckEndX = rearTopX + 4;
  switch (visual.spoiler) {
    case 'lip':
      aero.push(`<path d="M${r1(deckEndX)} ${r1(rearTopY)} l 12 0 l -10 -3 z" fill="${dark}"/>`);
      break;
    case 'ducktail':
      aero.push(`<path d="M${r1(x0 - 1)} ${r1(rearTopY + 1)} q 2 -8 18 -6 l 6 5 z" fill="${mid}" stroke="${dark}" stroke-width="0.8"/>`);
      break;
    case 'gtwing': {
      const wy = Math.min(rearTopY, beltY) - 16;
      aero.push(`<rect x="${r1(x0 + 10)}" y="${r1(wy + 3)}" width="2.5" height="${r1(rearTopY - wy - 3)}" fill="${carbon}"/>
        <rect x="${r1(x0 + 26)}" y="${r1(wy + 3)}" width="2.5" height="${r1(rearTopY - wy - 3)}" fill="${carbon}"/>
        <path d="M${r1(x0 - 4)} ${r1(wy)} L${r1(x0 + 40)} ${r1(wy - 2)} L${r1(x0 + 40)} ${r1(wy + 3)} L${r1(x0 - 4)} ${r1(wy + 5)} Z" fill="${carbon}"/>
        <path d="M${r1(x0 - 5)} ${r1(wy - 4)} l 0 10 l 3 0 l 0 -10 z" fill="${carbon}"/>`);
      break;
    }
    case 'swan': {
      const wy = Math.min(rearTopY, beltY) - 20;
      aero.push(`<path d="M${r1(x0 + 12)} ${r1(rearTopY)} C ${r1(x0 + 6)} ${r1(rearTopY - 10)}, ${r1(x0 + 20)} ${r1(wy - 6)}, ${r1(x0 + 16)} ${r1(wy)}" stroke="${carbon}" stroke-width="2.5" fill="none"/>
        <path d="M${r1(x0 + 28)} ${r1(rearTopY)} C ${r1(x0 + 22)} ${r1(rearTopY - 10)}, ${r1(x0 + 36)} ${r1(wy - 6)}, ${r1(x0 + 32)} ${r1(wy)}" stroke="${carbon}" stroke-width="2.5" fill="none"/>
        <path d="M${r1(x0 - 6)} ${r1(wy + 2)} Q${r1(x0 + 20)} ${r1(wy - 6)} ${r1(x0 + 46)} ${r1(wy + 1)} L${r1(x0 + 46)} ${r1(wy + 4)} Q${r1(x0 + 20)} ${r1(wy)} ${r1(x0 - 6)} ${r1(wy + 6)} Z" fill="${carbon}"/>`);
      break;
    }
  }

  // Exhaust tips
  const tipY = sillY - 1;
  const tip = (x: number, w = 7) => `<rect x="${r1(x)}" y="${r1(tipY)}" width="${w}" height="4.5" rx="2.2" fill="#9aa1ab" stroke="#3a3f47" stroke-width="0.8"/><rect x="${r1(x + 1.5)}" y="${r1(tipY + 1)}" width="${w - 3}" height="2.5" rx="1.2" fill="#0b0d10"/>`;
  let tips = '';
  if (visual.exhaustTips === 'dual') tips = tip(x0 - 3);
  else if (visual.exhaustTips === 'quad') tips = tip(x0 - 3) + tip(x0 + 4);
  else if (visual.exhaustTips === 'center') tips = `<circle cx="${r1(x0 - 1)}" cy="${r1(tipY + 1)}" r="4.5" fill="#9aa1ab" stroke="#3a3f47"/><circle cx="${r1(x0 - 1)}" cy="${r1(tipY + 1)}" r="2.6" fill="#0b0d10"/>`;
  else tips = `<rect x="${r1(x0 + 6)}" y="${r1(sillY + 1)}" width="6" height="3" rx="1.5" fill="#4a5059"/>`;

  const brakeLvl = input.upgrades?.brakes ?? 0;
  const caliper = brakeLvl >= 3 ? '#ff8a42' : brakeLvl >= 2 ? '#d1162b' : brakeLvl >= 1 ? '#c9a23a' : null;

  const wear = input.wear ?? 0;
  const dirt = wear > 0.05
    ? `<path d="${bodyPath}" fill="url(#dirt${id})" opacity="${r1(Math.min(0.75, wear))}"/>`
    : '';

  const shadow = opts.shadow === false
    ? ''
    : `<ellipse cx="${r1((x0 + x1) / 2)}" cy="${GROUND + 1}" rx="${r1(L * 0.54)}" ry="7" fill="url(#shadow${id})"/>`;

  return `<svg class="${opts.className ?? 'car-svg'}" viewBox="0 0 ${VIEW_W} ${VIEW_H}" ${opts.width ? `width="${opts.width}"` : ''} xmlns="http://www.w3.org/2000/svg" role="img">
  <defs>
    <linearGradient id="paint${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="${isMetal ? 0.32 : 0.4}" stop-color="${mid}"/>
      ${isMetal ? `<stop offset="0.36" stop-color="${shade(paint, 0.4)}"/><stop offset="0.42" stop-color="${mid}"/>` : ''}
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <linearGradient id="glass${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6c7f95" stop-opacity="${r1(0.55 - visual.tint * 0.14)}"/>
      <stop offset="0.5" stop-color="${glassColor}"/>
      <stop offset="1" stop-color="#0b0f14"/>
    </linearGradient>
    <radialGradient id="tire${id}"><stop offset="0.7" stop-color="#16181c"/><stop offset="1" stop-color="#0a0b0d"/></radialGradient>
    <radialGradient id="rimShine${id}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="head${id}" x1="0" x2="1"><stop offset="0" stop-color="#cfd8e3"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="beam${id}" gradientUnits="userSpaceOnUse" x1="${r1(x1)}" y1="0" x2="${VIEW_W}" y2="0"><stop offset="0" stop-color="#e9f6ff" stop-opacity="0.32"/><stop offset="1" stop-color="#e9f6ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="shadow${id}"><stop offset="0" stop-color="#000" stop-opacity="0.75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="dirt${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.4" stop-color="#4a3c2a" stop-opacity="0"/><stop offset="1" stop-color="#3b2f22" stop-opacity="0.9"/></linearGradient>
  </defs>
  ${beam}
  ${shadow}
  <circle cx="${r1(g.rearAxleX)}" cy="${r1(wcY)}" r="${r1(archR - 0.5)}" fill="#07080a"/>
  <circle cx="${r1(g.frontAxleX)}" cy="${r1(wcY)}" r="${r1(archR - 0.5)}" fill="#07080a"/>
  ${wheelSvg(g.rearAxleX, wcY, r, visual.wheelStyle, visual.wheelColor, caliper, id)}
  ${wheelSvg(g.frontAxleX, wcY, r, visual.wheelStyle, visual.wheelColor, caliper, id)}
  <path d="${bodyPath}" fill="url(#paint${id})" stroke="${shade(paint, -0.6)}" stroke-width="0.8"/>
  ${dirt}
  <path d="M${r1(x0 + 4)} ${r1(beltY + 1)} L${r1(cowl.x)} ${r1(beltY + 1)} Q${r1(x1 - L * 0.2)} ${r1(beltY + 1 + (noseTopY - beltY) * 0.2)} ${r1(x1 - L * 0.04)} ${r1(noseTopY + 1)}" stroke="${shade(paint, isMatte ? 0.15 : 0.5)}" stroke-width="${isMatte ? 0.6 : 1.1}" fill="none" opacity="0.7"/>
  <path d="${windowPath}" fill="url(#glass${id})" stroke="#0b0d10" stroke-width="1.2"/>
  ${roadsterExtras}
  ${details.join('')}
  ${headlight}
  ${taillight}
  ${aero.join('')}
  ${tips}
</svg>`;
}

export function renderOwnedSide(v: OwnedVehicle, opts: SideViewOptions = {}): string {
  const model = getModel(v.modelId);
  const wear = v.condition < 60 ? (60 - v.condition) / 60 : 0;
  return renderSideView({ body: model.body, visual: v.visual, upgrades: v.upgrades, wear }, opts);
}

/* ------------------------------------------------------------------ */
/*  Top-down view (Canvas) – used for race sprites and the garage      */
/* ------------------------------------------------------------------ */

/**
 * Draws a top-down car facing UP (front at y=0) into the given 2D context.
 * Dimensions are in pixels (length along y, width along x).
 */
export function drawTopDown(ctx: CanvasRenderingContext2D, body: BodyShape, visual: VisualConfig, w: number, h: number, pad = 0): void {
  const paint = visual.paint;
  const x = pad;
  const y = pad;
  const radius = Math.min(w, h) * (body.style === 'supercar' || body.style === 'sports' ? 0.42 : 0.3);

  // Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x + 2, y + 3, w, h, radius);
  ctx.fill();
  ctx.restore();

  // Wheels
  ctx.fillStyle = '#0c0d10';
  const ww = w * 0.16;
  const wl = h * 0.15;
  for (const fy of [body.frontAxle, body.rearAxle]) {
    const cy = y + h * fy - wl / 2;
    ctx.fillRect(x - ww * 0.35, cy, ww, wl);
    ctx.fillRect(x + w - ww * 0.65, cy, ww, wl);
  }

  // Body
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, shade(paint, -0.45));
  grad.addColorStop(0.25, shade(paint, 0.05));
  grad.addColorStop(0.5, shade(paint, visual.paintFinish === 'matte' ? 0.05 : 0.25));
  grad.addColorStop(0.75, shade(paint, 0.05));
  grad.addColorStop(1, shade(paint, -0.45));
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = shade(paint, -0.6);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Cabin / glass
  const cs = y + h * body.cabinStart;
  const ce = y + h * Math.min(0.97, body.cabinEnd);
  const inset = w * 0.12;
  const tint = [0.75, 0.85, 0.92, 0.97][visual.tint] ?? 0.75;
  ctx.fillStyle = `rgba(10,14,20,${tint})`;
  roundRect(ctx, x + inset, cs, w - inset * 2, ce - cs, w * 0.18);
  ctx.fill();
  if (body.style !== 'roadster') {
    // roof panel
    const rs = cs + (ce - cs) * 0.22;
    const re = ce - (ce - cs) * (body.tail >= 0.8 ? 0.08 : 0.3);
    const roofGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    roofGrad.addColorStop(0, shade(paint, -0.25));
    roofGrad.addColorStop(0.5, shade(paint, 0.15));
    roofGrad.addColorStop(1, shade(paint, -0.25));
    ctx.fillStyle = roofGrad;
    roundRect(ctx, x + inset * 1.25, rs, w - inset * 2.5, re - rs, w * 0.12);
    ctx.fill();
  }

  // Stripe
  if (body.stripe) {
    ctx.fillStyle = 'rgba(245,246,247,0.75)';
    ctx.fillRect(x + w / 2 - w * 0.07, y + 2, w * 0.14, h - 4);
  }
  if (body.hoodScoop) {
    ctx.fillStyle = shade(paint, -0.5);
    roundRect(ctx, x + w * 0.38, y + h * 0.12, w * 0.24, h * 0.08, 2);
    ctx.fill();
  }

  // Lights
  ctx.fillStyle = '#eef6ff';
  ctx.fillRect(x + w * 0.1, y + 1, w * 0.22, 2.5);
  ctx.fillRect(x + w * 0.68, y + 1, w * 0.22, 2.5);
  ctx.fillStyle = '#e01a35';
  ctx.fillRect(x + w * 0.08, y + h - 3, w * 0.24, 2.5);
  ctx.fillRect(x + w * 0.68, y + h - 3, w * 0.24, 2.5);

  // Spoiler
  if (visual.spoiler === 'gtwing' || visual.spoiler === 'swan') {
    ctx.fillStyle = '#16191e';
    ctx.fillRect(x - 1, y + h - h * 0.09, w + 2, h * 0.05);
  } else if (visual.spoiler !== 'none') {
    ctx.fillStyle = shade(paint, -0.35);
    ctx.fillRect(x + w * 0.1, y + h - h * 0.07, w * 0.8, h * 0.025);
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Renders a top-down sprite into a new canvas. pxPerMeter scales the real dimensions. */
export function topDownCanvas(body: BodyShape, visual: VisualConfig, pxPerMeter: number): HTMLCanvasElement {
  const pad = 4;
  const w = Math.round(body.width * pxPerMeter);
  const h = Math.round(body.length * pxPerMeter);
  const canvas = document.createElement('canvas');
  canvas.width = w + pad * 2;
  canvas.height = h + pad * 2;
  const ctx = canvas.getContext('2d')!;
  drawTopDown(ctx, body, visual, w, h, pad);
  return canvas;
}
