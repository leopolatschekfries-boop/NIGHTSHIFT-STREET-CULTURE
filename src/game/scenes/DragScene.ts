import Phaser from 'phaser';
import { Rng } from '../../core/rng';
import { DragRace, LAUNCH_WINDOW, SHIFT_WINDOW } from '../../racing/DragRace';
import { DRAG_THEMES } from '../../racing/Track';
import { THEMES, lightPool, smokePuff, solid, type ThemePalette } from '../textures';
import type { RaceSceneData } from '../RaceBridge';

function skylineTexture(_theme: ThemePalette, w: number, h: number, seed: number, layer: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rng = new Rng(seed);
  let x = 0;
  while (x < w) {
    const bw = rng.range(40, 120) * (layer === 0 ? 1 : 1.4);
    const bh = rng.range(h * 0.25, h * (layer === 0 ? 0.95 : 0.7));
    ctx.fillStyle = layer === 0 ? '#0c0f14' : '#11151b';
    ctx.fillRect(x, h - bh, bw, bh);
    // windows
    for (let wy = h - bh + 8; wy < h - 8; wy += 9) {
      for (let wx = x + 5; wx < x + bw - 6; wx += 8) {
        if (rng.chance(layer === 0 ? 0.18 : 0.28)) {
          ctx.fillStyle = rng.chance(0.75) ? 'rgba(255,214,150,0.55)' : 'rgba(150,210,255,0.5)';
          ctx.fillRect(wx, wy, 3, 4);
        }
      }
    }
    if (layer === 1 && rng.chance(0.25)) {
      ctx.fillStyle = rng.pick(['#37a5ff', '#49e4e8', '#ff8a42', '#b0246f']);
      ctx.globalAlpha = 0.8;
      ctx.fillRect(x + bw * 0.2, h - bh + 12, bw * 0.6, 6);
      ctx.globalAlpha = 1;
    }
    x += bw + rng.range(0, 14);
  }
  return c;
}

function roadTexture(theme: ThemePalette): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 200;
  const ctx = c.getContext('2d')!;
  // barrier wall
  ctx.fillStyle = theme.barrier;
  ctx.fillRect(0, 0, 256, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 2, 34);
  ctx.fillStyle = theme.barrierAccent;
  ctx.fillRect(0, 26, 256, 4);
  // asphalt
  const g = ctx.createLinearGradient(0, 34, 0, 200);
  g.addColorStop(0, '#1b1e23');
  g.addColorStop(1, '#0f1114');
  ctx.fillStyle = g;
  ctx.fillRect(0, 34, 256, 166);
  // lane divider (dashed)
  ctx.fillStyle = theme.line;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(0, 108, 120, 4);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 44, 256, 2);
  ctx.fillRect(0, 186, 256, 2);
  ctx.globalAlpha = 1;
  return c;
}

/** Side-view drag race (1/4 and 1/2 mile). */
export class DragScene extends Phaser.Scene {
  private cfg!: RaceSceneData;
  private race!: DragRace;
  private pxPerM = 20;
  private layers: { sprite: Phaser.GameObjects.TileSprite; factor: number }[] = [];
  private road!: Phaser.GameObjects.TileSprite;
  private playerCar!: Phaser.GameObjects.Image;
  private oppCar!: Phaser.GameObjects.Image;
  private markers: Phaser.GameObjects.Container[] = [];
  private finishLine!: Phaser.GameObjects.Image;
  private smoke!: Phaser.GameObjects.Particles.ParticleEmitter;
  private flames!: Phaser.GameObjects.Particles.ParticleEmitter;
  private glows: Phaser.GameObjects.Image[] = [];
  private notified = false;
  private finishTimer = -1;
  private lastLight = 4;
  private gas = false;
  private groundY = 0;
  private u = 1;

  constructor() {
    super('drag');
  }

  init(data: RaceSceneData): void {
    this.cfg = data;
    this.layers = [];
    this.markers = [];
    this.glows = [];
    this.notified = false;
    this.finishTimer = -1;
    this.lastLight = 4;
  }

  private tex(key: string, c: HTMLCanvasElement): string {
    const full = `drag_${key}`;
    if (this.textures.exists(full)) this.textures.remove(full);
    this.textures.addCanvas(full, c);
    return full;
  }

  create(): void {
    const ev = this.cfg.event;
    const theme = THEMES[DRAG_THEMES[ev.trackId] ?? 'industrial'];
    const opp = this.cfg.opponents[0];
    this.race = new DragRace(ev.dragDistance ?? 402, this.cfg.player.spec, opp.spec, ev.difficulty, this.cfg.seed);
    this.race.autoShift = !!this.cfg.autoShift;

    const cam = this.cameras.main;
    const dpr = (this.registry.get('dpr') as number) ?? 1;
    cam.setBackgroundColor(theme.sky[0]);
    const W = cam.width;
    const H = cam.height;
    // layout unit: device pixels, shrunk on short (landscape phone) screens
    const u = (this.u = dpr * Math.min(1, H / (dpr * 600)));

    // Sky gradient
    const sky = document.createElement('canvas');
    sky.width = 4;
    sky.height = 256;
    const sctx = sky.getContext('2d')!;
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, theme.sky[0]);
    sg.addColorStop(1, theme.sky[1]);
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 4, 256);
    this.add.image(W / 2, H / 2, this.tex('sky', sky)).setDisplaySize(W * 2, H * 2).setScrollFactor(0);

    this.groundY = H - 210 * u;
    const far = this.add.tileSprite(0, this.groundY - 60 * u, W, 260 * u, this.tex('far', skylineTexture(theme, 1024, 260, this.cfg.seed, 0))).setOrigin(0, 1).setScrollFactor(0).setTileScale(u, u);
    const near = this.add.tileSprite(0, this.groundY - 30 * u, W, 200 * u, this.tex('near', skylineTexture(theme, 1024, 200, this.cfg.seed + 7, 1))).setOrigin(0, 1).setScrollFactor(0).setTileScale(u, u);
    this.layers.push({ sprite: far, factor: 0.05 }, { sprite: near, factor: 0.18 });

    this.road = this.add.tileSprite(0, this.groundY - 34 * u, W, 200 * u, this.tex('road', roadTexture(theme))).setOrigin(0, 0).setScrollFactor(0).setTileScale(u, u);
    this.layers.push({ sprite: this.road, factor: 1 });

    // Street light glows on the barrier
    const glowKey = this.tex('glow', lightPool());
    for (let i = 0; i < 6; i++) {
      this.glows.push(this.add.image(0, this.groundY - 40 * u, glowKey).setBlendMode(Phaser.BlendModes.ADD).setTint(theme.light).setAlpha(0.35).setDisplaySize(220 * u, 160 * u).setScrollFactor(0));
    }

    // Distance markers & finish
    const markerKey = this.tex('marker', solid(6, 46, '#c9ced6'));
    for (let m = 100; m < this.race.distance; m += 100) {
      const ctn = this.add.container(0, this.groundY - 34 * u).setScrollFactor(0);
      ctn.add(this.add.image(0, 0, markerKey).setOrigin(0.5, 1).setScale(u));
      ctn.add(this.add.text(0, -52 * u, `${m} m`, { fontFamily: 'Inter, system-ui, sans-serif', fontSize: `${Math.round(14 * u)}px`, color: '#f5f6f7' }).setOrigin(0.5, 1));
      ctn.setData('m', m);
      this.markers.push(ctn);
    }
    const flag = document.createElement('canvas');
    flag.width = 24;
    flag.height = 200;
    const fctx = flag.getContext('2d')!;
    for (let y = 0; y < 200; y += 12) for (let x = 0; x < 24; x += 12) {
      fctx.fillStyle = ((x + y) / 12) % 2 ? '#f5f6f7' : '#101317';
      fctx.fillRect(x, y, 12, 12);
    }
    this.finishLine = this.add.image(0, this.groundY - 34 * u, this.tex('finish', flag)).setOrigin(0.5, 0).setScrollFactor(0).setScale(u);

    // Cars (opponent in far lane, player in near lane)
    const carW = Math.min(W * 0.42, 380 * u);
    this.pxPerM = carW / 4.6;
    this.oppCar = this.add.image(0, this.groundY + 66 * u, this.tex('opp', opp.side)).setOrigin(0.5, 1).setScrollFactor(0);
    this.oppCar.setDisplaySize(carW * 0.86, (carW * 0.86 * opp.side.height) / opp.side.width).setTint(0xcfd6e0);
    this.playerCar = this.add.image(0, this.groundY + 150 * u, this.tex('player', this.cfg.player.side)).setOrigin(0.5, 1).setScrollFactor(0);
    this.playerCar.setDisplaySize(carW, (carW * this.cfg.player.side.height) / this.cfg.player.side.width);

    const smokeKey = this.tex('smoke', smokePuff(64));
    this.smoke = this.add.particles(0, 0, smokeKey, {
      lifespan: 1600, speedX: { min: -260, max: -80 }, speedY: { min: -40, max: 0 }, scale: { start: 0.8, end: 3 },
      alpha: { start: 0.5, end: 0 }, frequency: -1, maxParticles: 80,
    }).setScrollFactor(0);
    this.flames = this.add.particles(0, 0, glowKey, {
      lifespan: 220, speedX: { min: -320, max: -180 }, speedY: { min: -20, max: 20 }, scale: { start: 0.18, end: 0.02 },
      tint: [0xff8a42, 0xffd25c, 0x37a5ff], blendMode: 'ADD', frequency: -1, maxParticles: 40,
    }).setScrollFactor(0);

    this.cfg.audio.sfx('start');
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResize, this);
      this.cfg.audio.stopEngine();
    });
  }

  private onResize(): void {
    // A drag race is short; restart layout by repositioning anchored elements.
    const cam = this.cameras.main;
    for (const l of this.layers) l.sprite.width = cam.width;
  }

  update(_t: number, deltaMs: number): void {
    const r = this.race;
    if (!r) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    const input = this.cfg.controls.read();
    this.gas = input.throttle > 0.1;
    if (this.cfg.controls.consumeShift()) {
      const q = r.playerShift();
      if (q) {
        this.cfg.audio.sfx(q === 'perfect' ? 'perfect' : 'shift');
        this.cfg.hud.flash(q === 'perfect' ? 'PERFECT SHIFT' : q === 'good' ? 'GOOD SHIFT' : q === 'early' ? 'ZU FRÜH' : 'ZU SPÄT', q === 'perfect' || q === 'good' ? 'good' : 'bad');
        if (q === 'perfect') this.flames.emitParticleAt(this.playerCar.x - this.playerCar.displayWidth * 0.48, this.playerCar.y - 14, 10);
      }
    }
    const wasStaging = r.phase === 'staging';
    const steps = Math.max(1, Math.round(dt * 240));
    for (let i = 0; i < steps; i++) r.step(dt / steps, this.gas);

    // Light tree sounds
    if (r.phase === 'staging') {
      const l = Math.ceil(r.lights);
      if (l < this.lastLight && l > 0) {
        this.cfg.audio.sfx('countdown');
        this.lastLight = l;
      }
    }
    if (wasStaging && r.phase === 'racing') {
      this.cfg.audio.sfx('go');
      if (r.player.perfectLaunch) this.cfg.hud.flash('PERFECT LAUNCH', 'good');
      else if (r.player.launched) this.cfg.hud.flash(r.player.launchFactor > 0.55 ? 'WHEELSPIN' : 'ZU WENIG DREHZAHL', 'bad');
    }

    this.render2(dt);
    this.pushHud();

    const p = r.player;
    this.cfg.audio.engine(r.phase === 'staging' ? r.stagingRpm : p.rpm, this.gas ? 1 : 0, p.v);
    this.cfg.audio.tires(p.launchPenalty > 0 && p.launchFactor > 0.55 ? 0.8 : 0);

    if (r.phase === 'finished' && !this.notified) {
      if (this.finishTimer < 0) {
        this.finishTimer = 1.8;
        const won = r.outcome().position === 1;
        this.cfg.audio.sfx(won ? 'win' : 'lose');
        this.cfg.hud.flash(won ? 'SIEG!' : 'VERLOREN', won ? 'good' : 'bad');
      }
      this.finishTimer -= dt;
      if (this.finishTimer <= 0) {
        this.notified = true;
        this.cfg.audio.stopEngine();
        this.cfg.onFinish(r.outcome());
      }
    }
  }

  private render2(dt: number): void {
    const r = this.race;
    const cam = this.cameras.main;
    const W = cam.width;
    const p = r.player;
    const o = r.opponent;
    const anchorX = W * 0.36;
    const worldPx = p.x * this.pxPerM;
    for (const l of this.layers) l.sprite.tilePositionX = worldPx * l.factor;
    this.glows.forEach((img, i) => {
      const spacing = 30 * this.pxPerM;
      const x = (((i * spacing - worldPx) % (spacing * this.glows.length)) + spacing * this.glows.length) % (spacing * this.glows.length) - spacing;
      img.setX(x);
    });
    for (const m of this.markers) m.setX(anchorX + (m.getData('m') - p.x) * this.pxPerM);
    this.finishLine.setX(anchorX + (r.distance - p.x) * this.pxPerM + this.playerCar.displayWidth * 0.45);

    const shake = r.phase === 'racing' ? Math.min(2.5, p.v / 25) : r.phase === 'staging' && this.gas ? 1.2 : 0;
    const jx = (Math.random() - 0.5) * shake;
    const jy = (Math.random() - 0.5) * shake;
    this.playerCar.setPosition(anchorX + jx * this.u, this.groundY + 150 * this.u + jy * this.u);
    // launch squat
    this.playerCar.setRotation(p.launchPenalty > 0 || (p.v < 15 && this.gas && r.phase === 'racing') ? -0.025 : 0);
    this.oppCar.setPosition(anchorX + (o.x - p.x) * this.pxPerM * 0.86, this.groundY + 66 * this.u);

    if ((p.launchPenalty > 0 && p.launchFactor > 0.55) || (r.phase === 'staging' && this.gas && r.stagingRpm > 0.85)) {
      this.smoke.emitParticleAt(this.playerCar.x - this.playerCar.displayWidth * 0.33, this.playerCar.y - 8, 2);
    }
    if (o.launchPenalty > 0 && o.launchFactor > 0.55) this.smoke.emitParticleAt(this.oppCar.x - this.oppCar.displayWidth * 0.33, this.oppCar.y - 6, 1);
    void dt;
  }

  private pushHud(): void {
    const r = this.race;
    const p = r.player;
    const rpm = r.phase === 'staging' ? r.stagingRpm : p.rpm;
    let shiftLight: 'none' | 'good' | 'perfect' | 'limiter' = 'none';
    if (r.phase === 'racing') {
      if (p.limiterTime > 0) shiftLight = 'limiter';
      else if (rpm >= SHIFT_WINDOW.perfect[0]) shiftLight = 'perfect';
      else if (rpm >= SHIFT_WINDOW.good) shiftLight = 'good';
    }
    this.cfg.hud.update({
      phase: r.phase === 'staging' ? 'countdown' : r.phase,
      countdown: r.lights,
      speedKmh: p.v * 3.6,
      gear: p.gear,
      rpm,
      position: p.x >= r.opponent.x ? 1 : 2,
      total: 2,
      lap: 1,
      laps: 1,
      time: r.phase === 'finished' ? p.finishTime : r.phase === 'racing' ? r.time : 0,
      bestLap: 0,
      progress: Math.min(1, p.x / r.distance),
      drag: {
        distance: r.distance, covered: p.x, oppCovered: r.opponent.x, shiftLight,
        launchZone: [LAUNCH_WINDOW.min, LAUNCH_WINDOW.max], staging: r.phase === 'staging', lights: r.lights,
      },
    });
  }
}
