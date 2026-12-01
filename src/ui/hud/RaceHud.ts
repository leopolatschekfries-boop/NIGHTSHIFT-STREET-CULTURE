import { raceTime } from '../../core/format';
import { getTrack } from '../../racing/Track';
import { ICONS } from '../icons';
import type { HudSink, RaceHudData } from '../../game/RaceBridge';
import type { RaceEvent } from '../../types';

/** DOM heads-up display for both race scenes. Updated ~30×/s with cheap textContent writes. */
export class RaceHud implements HudSink {
  readonly root: HTMLElement;
  private els: Record<string, HTMLElement> = {};
  private mini: CanvasRenderingContext2D | null = null;
  private miniTransform: { ox: number; oy: number; sc: number } | null = null;
  private miniBg: HTMLCanvasElement | null = null;
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  private lastCountdown = '';

  constructor(private event: RaceEvent, private units: 'kmh' | 'mph', onPause: () => void) {
    const drag = event.mode === 'drag';
    const drift = event.mode === 'drift';
    const solo = drift || event.mode === 'timeattack';
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <button class="icon-btn" data-pause aria-label="Pause">${ICONS.pause}</button>
          ${solo ? '' : `<div class="hud-box hud-pos"><small>POS</small><strong data-el="pos">1<span>/1</span></strong></div>`}
          ${!drag && event.laps && event.laps > 1 ? `<div class="hud-box"><small>RUNDE</small><strong data-el="lap">1/1</strong></div>` : ''}
        </div>
        <div class="hud-right">
          <div class="hud-box" style="text-align:right"><small>ZEIT</small><strong data-el="time">0:00.000</strong>${!drag && event.laps && event.laps > 1 ? '<small data-el="best" style="margin-top:2px">BEST --</small>' : ''}</div>
          ${drag ? '' : '<canvas class="hud-minimap" width="208" height="208" data-el="mini"></canvas>'}
        </div>
      </div>
      <div class="hud-progress" style="${drag ? '' : 'top:calc(var(--safe-top) + 4px);'}"><i data-el="prog" style="width:0"></i></div>
      ${drift ? '<div class="hud-drift"><div class="total" data-el="dtotal">0</div><div class="cur" data-el="dcur"></div><div class="mult" data-el="dmult"></div></div>' : ''}
      <div class="hud-center" data-el="count"></div>
      <div class="hud-flash" data-el="flash"></div>
      <div class="hud-speed ${drag ? '' : 'top'}" style="${drag ? 'bottom:calc(var(--safe-bottom) + 30px)' : ''}">
        ${drag ? '<div class="drag-tree" data-el="tree"><i></i><i></i><i></i><i></i></div>' : ''}
        <div class="val" data-el="speed">0</div>
        <div class="unit">${units === 'mph' ? 'MPH' : 'KM/H'} · <span class="gear" data-el="gear">1</span></div>
        <div class="rpm"><i data-el="rpm" style="width:0"></i>${drag ? `<span class="zone" style="left:${55}%;width:${20}%" data-el="zone"></span>` : ''}</div>
        ${drag ? '<div class="shift-light" data-el="shift"></div>' : ''}
      </div>
      <div class="rotate-hint ${drag ? '' : 'circuit'}">Tipp: Querformat für mehr Übersicht</div>`;
    this.root.querySelectorAll<HTMLElement>('[data-el]').forEach((e) => { this.els[e.dataset.el!] = e; });
    this.root.querySelector('[data-pause]')!.addEventListener('click', onPause);
    const canvas = this.els.mini as HTMLCanvasElement | undefined;
    if (canvas) this.initMinimap(canvas);
  }

  private initMinimap(canvas: HTMLCanvasElement): void {
    const track = getTrack(this.event.trackId);
    this.mini = canvas.getContext('2d');
    const b = track.bounds;
    const size = canvas.width;
    const pad = 16;
    const sc = (size - pad * 2) / Math.max(b.maxX - b.minX, b.maxY - b.minY);
    const ox = pad - b.minX * sc + ((size - pad * 2) - (b.maxX - b.minX) * sc) / 2;
    const oy = pad - b.minY * sc + ((size - pad * 2) - (b.maxY - b.minY) * sc) / 2;
    this.miniTransform = { ox, oy, sc };
    const bg = document.createElement('canvas');
    bg.width = size;
    bg.height = size;
    const ctx = bg.getContext('2d')!;
    ctx.strokeStyle = 'rgba(245,246,247,0.55)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    track.samples.forEach((p, i) => (i ? ctx.lineTo(p.x * sc + ox, p.y * sc + oy) : ctx.moveTo(p.x * sc + ox, p.y * sc + oy)));
    if (track.def.closed) ctx.closePath();
    ctx.stroke();
    this.miniBg = bg;
  }

  update(d: RaceHudData): void {
    const e = this.els;
    const sp = this.units === 'mph' ? d.speedKmh * 0.621371 : d.speedKmh;
    e.speed.textContent = String(Math.round(sp));
    e.gear.textContent = String(d.gear);
    e.rpm.style.width = `${Math.round(d.rpm * 100)}%`;
    e.time.textContent = raceTime(d.time || 0.0001).replace('--:--.---', '0:00.000');
    if (e.pos) e.pos.innerHTML = `${d.position}<span>/${d.total}</span>`;
    if (e.lap) e.lap.textContent = `${d.lap}/${d.laps}`;
    if (e.best) e.best.textContent = d.bestLap ? `BEST ${raceTime(d.bestLap)}` : 'BEST --';
    e.prog.style.width = `${(d.progress * 100).toFixed(1)}%`;

    // countdown
    let count = '';
    if (d.phase === 'countdown' && !d.drag) count = String(Math.max(1, Math.ceil(d.countdown)));
    if (count !== this.lastCountdown) {
      e.count.textContent = count;
      this.lastCountdown = count;
    }

    if (d.drift && e.dtotal) {
      e.dtotal.textContent = Math.round(d.drift.total).toLocaleString('de-DE');
      e.dcur.textContent = d.drift.current > 0 ? `+${Math.round(d.drift.current).toLocaleString('de-DE')}` : '';
      e.dmult.textContent = d.drift.current > 0 ? `x${d.drift.multiplier}` : '';
    }

    if (d.drag) {
      const lights = e.tree.querySelectorAll('i');
      const l = d.drag.lights;
      lights.forEach((li, i) => {
        li.className = '';
        if (d.drag!.staging) {
          if (i < 3 && l <= 3 - i) li.className = 'amber';
        } else if (i === 3) li.className = 'green';
      });
      e.shift.className = `shift-light ${d.drag.shiftLight}`;
      if (e.zone) e.zone.style.display = d.drag.staging ? 'block' : 'none';
    }

    if (this.mini && this.miniBg && this.miniTransform && d.minimap) {
      const { ox, oy, sc } = this.miniTransform;
      const ctx = this.mini;
      ctx.clearRect(0, 0, 208, 208);
      ctx.drawImage(this.miniBg, 0, 0);
      ctx.fillStyle = '#ff8a42';
      for (const [x, y] of d.minimap.others) {
        ctx.beginPath();
        ctx.arc(x * sc + ox, y * sc + oy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#37a5ff';
      ctx.strokeStyle = '#f5f6f7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(d.minimap.player[0] * sc + ox, d.minimap.player[1] * sc + oy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  flash(text: string, kind: 'good' | 'bad' | 'info' = 'info'): void {
    const f = this.els.flash;
    f.textContent = text;
    f.className = `hud-flash ${kind}`;
    void f.offsetWidth;
    f.classList.add('show');
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => f.classList.remove('show'), 1100);
  }

  destroy(): void {
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.root.remove();
  }
}
