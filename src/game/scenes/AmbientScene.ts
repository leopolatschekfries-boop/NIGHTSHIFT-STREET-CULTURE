import Phaser from 'phaser';
import { Rng } from '../../core/rng';
import { THEMES, lightPool } from '../textures';
import type { DistrictId } from '../../types';

export type AmbientMode = 'city' | 'garage';

function skyline(w: number, h: number, seed: number, layer: number, accent: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rng = new Rng(seed);
  let x = 0;
  while (x < w) {
    const bw = rng.range(50, 140) * (1 + layer * 0.4);
    const bh = rng.range(h * 0.2, h * (layer === 0 ? 0.98 : 0.75));
    const top = h - bh;
    ctx.fillStyle = layer === 0 ? '#0b0e13' : '#10141a';
    ctx.fillRect(x, top, bw, bh);
    if (layer === 0 && rng.chance(0.3)) {
      ctx.fillRect(x + bw * 0.45, top - 30, 3, 30); // antenna
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(x + bw * 0.45 - 1, top - 32, 5, 4);
    }
    for (let wy = top + 10; wy < h - 6; wy += 11) {
      for (let wx = x + 6; wx < x + bw - 6; wx += 9) {
        if (rng.chance(layer === 0 ? 0.16 : 0.24)) {
          ctx.fillStyle = rng.chance(0.8) ? 'rgba(255,205,140,0.5)' : 'rgba(150,210,255,0.45)';
          ctx.fillRect(wx, wy, 4, 5);
        }
      }
    }
    if (layer === 1 && rng.chance(0.3)) {
      ctx.fillStyle = rng.chance(0.5) ? accent : rng.pick(['#37a5ff', '#49e4e8', '#ff8a42']);
      ctx.shadowColor = ctx.fillStyle as string;
      ctx.shadowBlur = 14;
      ctx.fillRect(x + bw * 0.15, top + 16, bw * 0.7, 5);
      ctx.shadowBlur = 0;
    }
    x += bw + rng.range(2, 18);
  }
  return c;
}

/** Living background behind the menus: rainy night city or garage interior. */
export class AmbientScene extends Phaser.Scene {
  private layers: { s: Phaser.GameObjects.TileSprite; speed: number }[] = [];
  private streaks: { img: Phaser.GameObjects.Image; v: number }[] = [];
  private neon: Phaser.GameObjects.Image[] = [];
  private flickerT = 0;
  private built = '';

  constructor() {
    super('ambient');
  }

  create(): void {
    this.build();
    this.registry.events.on('changedata', this.onData, this);
    this.scale.on('resize', () => this.build(true), this);
    this.events.once('shutdown', () => this.registry.events.off('changedata', this.onData, this));
  }

  private onData(_p: unknown, key: string): void {
    if (key === 'ambientDistrict' || key === 'ambientMode' || key === 'quality') this.build();
  }

  private build(force = false): void {
    const district = (this.registry.get('ambientDistrict') as DistrictId) ?? 'industrial';
    const mode = (this.registry.get('ambientMode') as AmbientMode) ?? 'city';
    const quality = (this.registry.get('quality') as string) ?? 'high';
    const sig = `${district}:${mode}:${quality}`;
    if (sig === this.built && !force) return;
    this.built = sig;
    this.children.removeAll(true);
    this.layers = [];
    this.streaks = [];
    this.neon = [];
    const W = this.scale.width;
    const H = this.scale.height;
    const dpr = (this.registry.get('dpr') as number) ?? 1;
    const theme = THEMES[district];
    const accent = '#' + theme.neon[0].toString(16).padStart(6, '0');
    // Textures are generated once per district and cached for the lifetime of the game.
    const key = (k: string, make: () => HTMLCanvasElement) => {
      const full = `amb_${k}`;
      if (!this.textures.exists(full)) this.textures.addCanvas(full, make());
      return full;
    };

    // Sky
    const skyKey = key(`sky_${district}`, () => {
      const sky = document.createElement('canvas');
      sky.width = 2;
      sky.height = 256;
      const sctx = sky.getContext('2d')!;
      const g = sctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#05070a');
      g.addColorStop(0.6, theme.sky[1]);
      g.addColorStop(1, '#090b0e');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 2, 256);
      return sky;
    });
    this.add.image(W / 2, H / 2, skyKey).setDisplaySize(W, H);

    const glow = key('glow', () => lightPool(128));

    if (mode === 'garage') {
      // concrete wall with fluorescent strips
      const wallKey = key('wall', () => {
        const wall = document.createElement('canvas');
        wall.width = 256;
        wall.height = 256;
        const w = wall.getContext('2d')!;
        w.fillStyle = '#15191f';
        w.fillRect(0, 0, 256, 256);
        const rng = new Rng(7);
        for (let i = 0; i < 400; i++) {
          w.fillStyle = `rgba(255,255,255,${rng.range(0.01, 0.04)})`;
          w.fillRect(rng.range(0, 256), rng.range(0, 256), rng.range(1, 4), rng.range(1, 4));
        }
        w.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = 0; y < 256; y += 64) w.fillRect(0, y, 256, 2);
        return wall;
      });
      this.add.tileSprite(0, 0, W, H * 0.7, wallKey).setOrigin(0, 0).setTileScale(dpr, dpr);
      const floor = this.add.rectangle(0, H * 0.7, W, H * 0.3, 0x0d1014).setOrigin(0, 0);
      void floor;
      for (let i = 0; i < 3; i++) {
        const x = W * (0.2 + i * 0.3);
        this.add.rectangle(x, H * 0.08, W * 0.18, 5 * dpr, 0xeaf4ff);
        this.neon.push(this.add.image(x, H * 0.12, glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xdfefff).setAlpha(0.35).setDisplaySize(W * 0.4, H * 0.25));
      }
      // floor reflection & accent stripe
      this.add.image(W / 2, H * 0.78, glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0x37a5ff).setAlpha(0.12).setDisplaySize(W * 1.2, H * 0.3);
      this.add.rectangle(0, H * 0.7, W, 2 * dpr, theme.neon[0], 0.5).setOrigin(0, 0);
      return;
    }

    // City skyline layers
    const groundY = H * 0.72;
    const nearKey = key(`near_${district}`, () => skyline(1024, 230, 23, 1, accent));
    const far = this.add.tileSprite(0, groundY, W, 320 * dpr, key(`far_${district}`, () => skyline(1024, 320, 11, 0, accent))).setOrigin(0, 1).setTileScale(dpr, dpr);
    const near = this.add.tileSprite(0, groundY, W, 230 * dpr, nearKey).setOrigin(0, 1).setTileScale(dpr, dpr);
    this.layers.push({ s: far, speed: 4 * dpr }, { s: near, speed: 11 * dpr });

    // Street + wet reflection
    this.add.rectangle(0, groundY, W, H - groundY, 0x0b0d10).setOrigin(0, 0);
    const refl = this.add.tileSprite(0, groundY, W, 230 * dpr, nearKey).setOrigin(0, 0).setFlipY(true).setAlpha(0.16).setTileScale(dpr, dpr);
    this.layers.push({ s: refl, speed: 11 * dpr });
    this.add.rectangle(0, groundY, W, 2 * dpr, 0x2a2f37).setOrigin(0, 0);
    for (let i = 0; i < 5; i++) {
      this.neon.push(this.add.image((W / 4) * i, groundY + 6 * dpr, glow).setBlendMode(Phaser.BlendModes.ADD).setTint(theme.light).setAlpha(0.18).setDisplaySize(W * 0.35, 60 * dpr));
    }
    // Passing car light streaks
    for (let i = 0; i < 4; i++) {
      const img = this.add.image(-200, groundY + (18 + i * 14) * dpr, glow).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(i % 2 ? 0xff3040 : 0xeaf4ff).setDisplaySize(140 * dpr, 10 * dpr).setAlpha(0.7);
      this.streaks.push({ img, v: (i % 2 ? -1 : 1) * (240 + i * 90) * dpr });
      img.x = Math.random() * W;
    }

    if (quality === 'high') {
      const dropKey = key('drop', () => {
        const drop = document.createElement('canvas');
        drop.width = 2;
        drop.height = 18;
        const d = drop.getContext('2d')!;
        const dg = d.createLinearGradient(0, 0, 0, 18);
        dg.addColorStop(0, 'rgba(200,220,255,0)');
        dg.addColorStop(1, 'rgba(200,220,255,0.55)');
        d.fillStyle = dg;
        d.fillRect(0, 0, 2, 18);
        return drop;
      });
      this.add.particles(0, 0, dropKey, {
        x: { min: -W * 0.2, max: W * 1.1 }, y: -20, lifespan: 1400, speedY: { min: 520 * dpr, max: 760 * dpr },
        speedX: -90 * dpr, scaleY: dpr, scaleX: dpr, rotate: 8, quantity: 2, frequency: 30, alpha: { start: 0.7, end: 0.4 },
        maxParticles: 160,
      });
    }
  }

  update(_t: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (const l of this.layers) l.s.tilePositionX += l.speed * dt;
    const W = this.scale.width;
    for (const s of this.streaks) {
      s.img.x += s.v * dt;
      if (s.v > 0 && s.img.x > W + 200) s.img.x = -200 - Math.random() * W;
      if (s.v < 0 && s.img.x < -200) s.img.x = W + 200 + Math.random() * W;
    }
    this.flickerT -= dt;
    if (this.flickerT <= 0 && this.neon.length) {
      const n = Phaser.Utils.Array.GetRandom(this.neon);
      const a = n.alpha;
      n.setAlpha(a * 0.4);
      this.time.delayedCall(70, () => n.setAlpha(a));
      this.flickerT = 1.5 + Math.random() * 4;
    }
  }
}
