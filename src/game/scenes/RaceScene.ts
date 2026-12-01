import Phaser from 'phaser';
import { Rng } from '../../core/rng';
import { RaceManager } from '../../racing/RaceManager';
import { distanceToTrack, getTrack, pointAt, type Track } from '../../racing/Track';
import {
  PPM, THEMES, container, groundTexture, headlightCone, lightPool, roadCrossSection, rooftop, smokePuff, solid, startGrid, tree,
  type ThemePalette,
} from '../textures';
import type { RaceSceneData } from '../RaceBridge';

interface Decor {
  obj: Phaser.GameObjects.Image;
  x: number;
  y: number;
  r: number;
}

/**
 * Top-down race scene (sprint, circuit, touge, drift, time attack).
 * All simulation lives in RaceManager; this scene only renders and forwards input.
 */
export class RaceScene extends Phaser.Scene {
  private cfg!: RaceSceneData;
  private manager!: RaceManager;
  private track!: Track;
  private theme!: ThemePalette;
  private keys: string[] = [];
  private playerSprite!: Phaser.GameObjects.Image;
  private aiSprites: Phaser.GameObjects.Image[] = [];
  private cones: Phaser.GameObjects.Image[] = [];
  private brakeGlow!: Phaser.GameObjects.Image;
  private skids: Phaser.GameObjects.Image[] = [];
  private skidIndex = 0;
  private skidTimer = 0;
  private smoke: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private decor: Decor[] = [];
  private cullTimer = 0;
  private acc = 0;
  private camHeading = 0;
  private finishTimer = -1;
  private notified = false;
  private lastCount = 4;
  private lastWallHits = 0;
  private lastGear = 1;
  private lastDriftEvent = 0;
  private lastLap = 1;
  private hudTimer = 0;
  private wasRacing = false;

  constructor() {
    super('race');
  }

  init(data: RaceSceneData): void {
    this.cfg = data;
    this.aiSprites = [];
    this.cones = [];
    this.skids = [];
    this.decor = [];
    this.keys = [];
    this.acc = 0;
    this.finishTimer = -1;
    this.notified = false;
    this.lastCount = 4;
    this.lastWallHits = 0;
    this.lastGear = 1;
    this.lastDriftEvent = 0;
    this.lastLap = 1;
    this.wasRacing = false;
  }

  private tex(key: string, c: HTMLCanvasElement): string {
    const full = `race_${key}`;
    if (this.textures.exists(full)) this.textures.remove(full);
    this.textures.addCanvas(full, c);
    this.keys.push(full);
    return full;
  }

  create(): void {
    const { event } = this.cfg;
    this.track = getTrack(event.trackId);
    this.theme = THEMES[this.track.def.theme];
    const t = this.track;
    const high = this.cfg.quality === 'high';
    const rng = new Rng(this.cfg.seed ^ 0x9e3779b9);
    this.cameras.main.setBackgroundColor(this.theme.ground);

    // Ground
    const margin = 220 * PPM;
    const b = t.bounds;
    const gw = (b.maxX - b.minX) * PPM + margin * 2;
    const gh = (b.maxY - b.minY) * PPM + margin * 2;
    this.add.tileSprite(b.minX * PPM - margin + gw / 2, b.minY * PPM - margin + gh / 2, gw, gh, this.tex('ground', groundTexture(this.theme, this.cfg.seed)));

    // Water (marina / lake)
    if (t.def.water) {
      const g = this.add.graphics();
      g.fillStyle(0x0b2a3a, 1);
      g.fillPoints(t.def.water.map(([x, y]) => new Phaser.Math.Vector2(x * PPM, y * PPM)), true);
      g.lineStyle(3, 0x2aa7c9, 0.35);
      g.strokePoints(t.def.water.map(([x, y]) => new Phaser.Math.Vector2(x * PPM, y * PPM)), true);
    }

    // Road (shoulder + asphalt ropes)
    const pts = t.samples.map((p) => new Phaser.Math.Vector2(p.x * PPM, p.y * PPM));
    if (t.def.closed) pts.push(pts[0].clone(), pts[1].clone());
    const shoulder = this.tex('shoulder', solid(8, Math.round((t.def.width + 7) * PPM), this.theme.sidewalk));
    this.add.rope(0, 0, shoulder, undefined, pts, true);
    this.add.rope(0, 0, this.tex('road', roadCrossSection(this.theme, t.def.width)), undefined, pts, true);

    // Centre dashes
    const dashKey = this.tex('dash', solid(Math.round(3 * PPM), Math.max(2, Math.round(0.16 * PPM)), this.theme.centerLine));
    const isDrift = event.mode === 'drift';
    if (!isDrift) {
      for (let s = 4; s < t.length - 2; s += 9) {
        const p = pointAt(t, s, 0);
        this.addDecor(this.add.image(p.x * PPM, p.y * PPM, dashKey).setRotation(p.a).setAlpha(0.7), p.x, p.y, 3);
      }
    }

    // Curbs on the inside of tighter corners
    const curbR = this.tex('curbR', solid(Math.round(4 * PPM), Math.round(0.7 * PPM), '#c41e2a'));
    const curbW = this.tex('curbW', solid(Math.round(4 * PPM), Math.round(0.7 * PPM), '#f5f6f7'));
    let curbToggle = false;
    for (let i = 0; i < t.samples.length; i += 2) {
      const smp = t.samples[i];
      if (Math.abs(smp.k) < 1 / 70) continue;
      const p = pointAt(t, smp.s, Math.sign(smp.k) * (t.def.width / 2 - 0.35));
      curbToggle = !curbToggle;
      this.addDecor(this.add.image(p.x * PPM, p.y * PPM, curbToggle ? curbR : curbW).setRotation(p.a), p.x, p.y, 3);
    }

    // Start / finish
    const grid = this.tex('grid', startGrid(t.def.width));
    const startS = t.def.closed ? 0 : 10 + Math.ceil((this.cfg.opponents.length + 1) / 2) * 9 + 2;
    for (const s of t.def.closed ? [0] : [startS, t.length - 8]) {
      const p = pointAt(t, s, 0);
      this.add.image(p.x * PPM, p.y * PPM, grid).setRotation(p.a + Math.PI / 2);
    }

    this.buildScenery(rng, high);

    // Skid marks pool
    const skidKey = this.tex('skid', solid(Math.round(0.25 * PPM), Math.round(0.7 * PPM), '#050506'));
    const poolSize = high ? 600 : 250;
    for (let i = 0; i < poolSize; i++) this.skids.push(this.add.image(0, 0, skidKey).setAlpha(0.4).setVisible(false));

    // Cars
    const coneKey = this.tex('cone', headlightCone());
    const glowKey = this.tex('glow', lightPool(64));
    this.cfg.opponents.forEach((o, i) => {
      const key = this.tex(`ai${i}`, o.sprite);
      this.cones.push(this.add.image(0, 0, coneKey).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 1).setAlpha(0.5));
      this.aiSprites.push(this.add.image(0, 0, key));
    });
    this.cones.push(this.add.image(0, 0, coneKey).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 1).setAlpha(0.6));
    this.brakeGlow = this.add.image(0, 0, glowKey).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff2030).setAlpha(0);
    this.playerSprite = this.add.image(0, 0, this.tex('player', this.cfg.player.sprite));

    if (high) {
      this.smoke = this.add.particles(0, 0, this.tex('smoke', smokePuff()), {
        lifespan: 1400, speed: { min: 5, max: 30 }, scale: { start: 0.6, end: 2.6 }, alpha: { start: 0.35, end: 0 },
        frequency: -1, maxParticles: 120,
      });
    }

    // Simulation
    const opps = this.cfg.opponents.map((o) => o.def);
    this.manager = new RaceManager(event, t, { name: 'Du', spec: this.cfg.player.spec }, opps, this.cfg.seed);
    this.camHeading = this.manager.player.heading;
    this.syncSprites();
    this.updateCamera(1);
    this.cfg.audio.sfx('start');

    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', this.cleanup, this);
  }

  private addDecor(obj: Phaser.GameObjects.Image, xM: number, yM: number, rM: number): void {
    this.decor.push({ obj, x: xM, y: yM, r: rM });
  }

  /** Buildings, containers, trees and street lights placed along both sides of the track. */
  private buildScenery(rng: Rng, high: boolean): void {
    const t = this.track;
    const district = t.def.theme;
    const hw = t.def.width / 2;
    const poolKey = this.tex('pool', lightPool());
    const poleKey = this.tex('pole', solid(6, 6, '#0b0d10'));
    const roofKeys: string[] = [];
    for (let i = 0; i < 6; i++) roofKeys.push(this.tex(`roof${i}`, rooftop(this.theme, 160, 120, this.cfg.seed + i * 17, district)));
    const containerKeys = ['#b8212e', '#2a5fb4', '#1f5b3a', '#ff7a2a', '#8b939e'].map((c, i) => this.tex(`cont${i}`, container(c)));
    const treeKeys = [0, 1, 2].map((i) => this.tex(`tree${i}`, tree(this.cfg.seed + i * 31, 72, district === 'luxury')));
    const neonKeys = this.theme.neon;

    // Street lights
    const lightSpacing = district === 'mountain' ? 70 : 34;
    let side = 1;
    for (let s = 6; s < t.length; s += lightSpacing) {
      side = -side;
      const p = pointAt(t, s, side * (hw - 1.5));
      const pool = this.add.image(p.x * PPM, p.y * PPM, poolKey).setBlendMode(Phaser.BlendModes.ADD).setTint(this.theme.light)
        .setAlpha(0.28).setDisplaySize(15 * PPM, 15 * PPM);
      this.addDecor(pool, p.x, p.y, 8);
      const pole = pointAt(t, s, side * (hw + 1.2));
      this.addDecor(this.add.image(pole.x * PPM, pole.y * PPM, poleKey), pole.x, pole.y, 1);
    }

    // Side objects
    const density = high ? 1 : 0.55;
    for (let s = 0; s < t.length; s += rng.range(14, 26) / density) {
      for (const sd of [-1, 1]) {
        if (rng.chance(0.25)) continue;
        let w: number;
        let h: number;
        let key: string;
        let tint: number | null = null;
        if (district === 'mountain' || (district === 'luxury' && rng.chance(0.45))) {
          w = h = rng.range(6, 10);
          key = rng.pick(treeKeys);
        } else if (district === 'industrial' && rng.chance(0.45)) {
          w = 12.2;
          h = 2.5;
          key = rng.pick(containerKeys);
        } else {
          w = rng.range(18, 34);
          h = rng.range(14, 26);
          key = rng.pick(roofKeys);
        }
        const off = hw + 4 + Math.max(w, h) / 2 + rng.range(0, 10);
        const p = pointAt(t, s, sd * off);
        if (distanceToTrack(t, p.x, p.y) < hw + Math.max(w, h) / 2 + 3) continue;
        const img = this.add.image(p.x * PPM, p.y * PPM, key).setDisplaySize(w * PPM, h * PPM).setRotation(p.a);
        if (tint !== null) img.setTint(tint);
        this.addDecor(img, p.x, p.y, Math.max(w, h));
        // neon signs on downtown buildings facing the road
        if (district === 'downtown' && key.includes('roof') && rng.chance(0.45)) {
          const n = pointAt(t, s, sd * (off - h / 2 + 0.6));
          const glow = this.add.image(n.x * PPM, n.y * PPM, poolKey).setBlendMode(Phaser.BlendModes.ADD)
            .setTint(rng.pick(neonKeys)).setAlpha(0.45).setDisplaySize(w * PPM * 0.8, 5 * PPM).setRotation(n.a);
          this.addDecor(glow, n.x, n.y, w);
        }
      }
    }
  }

  private onResize(): void {
    this.updateCamera(1);
  }

  private zoomFor(speed: number): number {
    const cam = this.cameras.main;
    const base = Phaser.Math.Clamp(Math.min(cam.width, cam.height) / (PPM * 30), 1.0, 2.6);
    return base * (1 - Math.min(0.28, (speed / 80) * 0.28));
  }

  private updateCamera(lerp: number): void {
    const cam = this.cameras.main;
    const p = this.manager.player;
    let d = p.heading - this.camHeading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.camHeading += d * lerp;
    const look = 4 + p.speed * 0.22;
    const cx = p.x + Math.cos(this.camHeading) * look;
    const cy = p.y + Math.sin(this.camHeading) * look;
    cam.setRotation(-this.camHeading - Math.PI / 2);
    const z = this.zoomFor(p.speed);
    cam.setZoom(cam.zoom + (z - cam.zoom) * Math.min(1, lerp * 2));
    cam.centerOn(cx * PPM, cy * PPM);
  }

  private syncSprites(): void {
    const m = this.manager;
    const p = m.player;
    this.playerSprite.setPosition(p.x * PPM, p.y * PPM).setRotation(p.heading + Math.PI / 2);
    const fwdX = Math.cos(p.heading);
    const fwdY = Math.sin(p.heading);
    const pc = this.cones[this.cones.length - 1];
    const half = (p.spec.length / 2) * PPM;
    pc.setPosition(p.x * PPM + fwdX * half, p.y * PPM + fwdY * half).setRotation(p.heading + Math.PI / 2);
    m.ai.forEach((a, i) => {
      this.aiSprites[i].setPosition(a.x * PPM, a.y * PPM).setRotation(a.heading + Math.PI / 2);
      const ah = (a.spec.length / 2) * PPM;
      this.cones[i].setPosition(a.x * PPM + Math.cos(a.heading) * ah, a.y * PPM + Math.sin(a.heading) * ah).setRotation(a.heading + Math.PI / 2);
    });
    const input = this.cfg.controls.read();
    this.brakeGlow.setPosition(p.x * PPM - fwdX * half, p.y * PPM - fwdY * half).setDisplaySize(5 * PPM, 3 * PPM)
      .setRotation(p.heading + Math.PI / 2).setAlpha(input.brake > 0 ? 0.8 : 0.25);
  }

  private stampSkids(): void {
    const p = this.manager.player;
    const fx = Math.cos(p.heading);
    const fy = Math.sin(p.heading);
    const rear = p.spec.length * 0.32;
    const side = p.spec.width * 0.38;
    for (const sd of [-1, 1]) {
      const x = p.x - fx * rear - fy * side * sd;
      const y = p.y - fy * rear + fx * side * sd;
      const img = this.skids[this.skidIndex];
      this.skidIndex = (this.skidIndex + 1) % this.skids.length;
      img.setPosition(x * PPM, y * PPM).setRotation(p.heading + Math.PI / 2).setVisible(true);
      if (this.smoke && p.drifting && sd === 1) this.smoke.emitParticleAt(x * PPM, y * PPM, 1);
    }
  }

  private cull(): void {
    const cam = this.cameras.main;
    const cx = cam.midPoint.x / PPM;
    const cy = cam.midPoint.y / PPM;
    const radius = Math.hypot(cam.width, cam.height) / cam.zoom / PPM / 2 + 12;
    for (const d of this.decor) {
      const vis = Math.abs(d.x - cx) < radius + d.r && Math.abs(d.y - cy) < radius + d.r;
      if (d.obj.visible !== vis) d.obj.setVisible(vis);
    }
  }

  update(_time: number, deltaMs: number): void {
    const m = this.manager;
    if (!m) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    const input = this.cfg.controls.read();
    this.acc += dt;
    const step = 1 / 120;
    while (this.acc >= step) {
      m.step(step, input);
      this.acc -= step;
    }

    this.syncSprites();
    this.updateCamera(Math.min(1, dt * 4));

    // Skid marks & smoke
    const p = m.player;
    this.skidTimer -= dt;
    if (this.skidTimer <= 0 && (p.drifting || p.sliding || (input.brake > 0.5 && p.speed > 14) || (input.throttle > 0.9 && p.speed < 8 && p.speed > 0.5))) {
      this.stampSkids();
      this.skidTimer = 0.035;
    }

    this.cullTimer -= dt;
    if (this.cullTimer <= 0) {
      this.cull();
      this.cullTimer = 0.2;
    }

    this.handleEvents(input.throttle);
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.pushHud();
      this.hudTimer = 1 / 30;
    }

    if (m.phase === 'finished' && !this.notified) {
      if (this.finishTimer < 0) {
        this.finishTimer = 1.6;
        const out = m.outcome();
        const won = m.solo ? true : out.position === 1;
        this.cfg.audio.sfx(won ? 'win' : 'lose');
        this.cfg.hud.flash(m.solo ? 'FINISH' : out.position === 1 ? 'SIEG!' : `PLATZ ${out.position}`, won ? 'good' : 'info');
      }
      this.finishTimer -= dt;
      if (this.finishTimer <= 0) {
        this.notified = true;
        this.cfg.audio.stopEngine();
        this.cfg.onFinish(m.outcome());
      }
    }
  }

  private handleEvents(throttle: number): void {
    const m = this.manager;
    const audio = this.cfg.audio;
    if (m.phase === 'countdown') {
      const c = Math.ceil(m.countdown);
      if (c < this.lastCount && c > 0) {
        audio.sfx('countdown');
        this.lastCount = c;
      }
    } else if (!this.wasRacing && m.phase === 'racing') {
      this.wasRacing = true;
      audio.sfx('go');
      this.cfg.hud.flash('GO!', 'good');
    }
    if (m.wallHits > this.lastWallHits) {
      this.lastWallHits = m.wallHits;
      audio.sfx('wall');
      this.cameras.main.shake(180, Math.min(0.012, m.lastImpact * 0.0012));
      if (navigator.vibrate) navigator.vibrate(30);
    }
    if (m.player.gear > this.lastGear) audio.sfx('shift');
    this.lastGear = m.player.gear;
    if (m.lap > this.lastLap) {
      this.lastLap = m.lap;
      this.cfg.hud.flash(m.lap === m.laps ? 'LETZTE RUNDE' : `RUNDE ${m.lap}`, 'info');
    }
    const de = m.drift?.lastEvent;
    if (de && de.at !== this.lastDriftEvent) {
      this.lastDriftEvent = de.at;
      this.cfg.hud.flash(de.text, de.text.startsWith('+') ? 'good' : 'bad');
    }
    audio.engine(m.player.rpm, m.phase === 'racing' ? throttle : throttle * 0.6, m.player.speed);
    audio.tires(m.player.drifting || m.player.sliding ? Math.min(1, Math.abs(m.player.slip) * 2.2) : 0);
  }

  private pushHud(): void {
    const m = this.manager;
    const p = m.player;
    const d = m.drift;
    this.cfg.hud.update({
      phase: m.phase,
      countdown: m.countdown,
      speedKmh: p.speed * 3.6,
      gear: p.gear,
      rpm: p.rpm,
      position: m.currentPosition(),
      total: m.ai.length + 1,
      lap: m.lap,
      laps: m.laps,
      time: m.phase === 'finished' ? m.playerFinishTime : m.time,
      bestLap: m.bestLap,
      progress: Math.max(0, Math.min(1, m.playerProgress / m.finishProgress)),
      drift: d ? { total: d.total, current: d.current, multiplier: d.multiplier, event: d.lastEvent?.text ?? null } : undefined,
      minimap: { player: [p.x, p.y], others: m.ai.map((a) => [a.x, a.y] as [number, number]) },
    });
  }

  private cleanup(): void {
    this.scale.off('resize', this.onResize, this);
    this.cfg?.audio.stopEngine();
    // textures are replaced (not leaked) on the next race via tex()
  }
}
