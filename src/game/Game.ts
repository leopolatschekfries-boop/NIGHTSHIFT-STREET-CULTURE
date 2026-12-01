import Phaser from 'phaser';
import { AmbientScene, type AmbientMode } from './scenes/AmbientScene';
import { RaceScene } from './scenes/RaceScene';
import { DragScene } from './scenes/DragScene';
import type { RaceSceneData } from './RaceBridge';
import type { DistrictId } from '../types';

/**
 * Owns the Phaser instance. Phaser draws the living background and the race scenes;
 * all menus are DOM (see ui/). The canvas is rendered at device-pixel resolution (capped)
 * so it stays crisp on iPhones.
 */
export class GameController {
  readonly game: Phaser.Game;
  private dpr: number;
  private parent: HTMLElement;

  constructor(parent: HTMLElement, quality: 'high' | 'low') {
    this.parent = parent;
    this.dpr = this.computeDpr(quality);
    const { w, h } = this.size();
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: w * this.dpr,
      height: h * this.dpr,
      backgroundColor: '#090B0E',
      banner: false,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / this.dpr },
      render: { antialias: true, powerPreference: 'high-performance', roundPixels: false },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      fps: { target: 60, smoothStep: true },
      audio: { noAudio: true },
      scene: [AmbientScene, RaceScene, DragScene],
    });
    this.game.registry.set('dpr', this.dpr);
    this.game.registry.set('quality', quality);
    window.addEventListener('resize', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
  }

  private computeDpr(quality: 'high' | 'low'): number {
    return Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25);
  }

  private size() {
    const r = this.parent.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width || window.innerWidth)), h: Math.max(1, Math.round(r.height || window.innerHeight)) };
  }

  private onResize = (): void => {
    const { w, h } = this.size();
    this.game.scale.setZoom(1 / this.dpr);
    this.game.scale.resize(w * this.dpr, h * this.dpr);
  };

  setQuality(q: 'high' | 'low'): void {
    this.dpr = this.computeDpr(q);
    this.game.registry.set('dpr', this.dpr);
    this.game.registry.set('quality', q);
    this.onResize();
  }

  setAmbient(district: DistrictId, mode: AmbientMode): void {
    this.game.registry.set('ambientDistrict', district);
    this.game.registry.set('ambientMode', mode);
  }

  startRace(data: RaceSceneData): void {
    const key = data.event.mode === 'drag' ? 'drag' : 'race';
    this.game.scene.stop('ambient');
    this.game.scene.start(key, data);
  }

  endRace(): void {
    this.game.scene.stop('race');
    this.game.scene.stop('drag');
    this.game.scene.start('ambient');
  }

  pauseRace(paused: boolean): void {
    for (const k of ['race', 'drag']) {
      if (!this.game.scene.isActive(k) && !this.game.scene.isPaused(k)) continue;
      if (paused) this.game.scene.pause(k);
      else this.game.scene.resume(k);
    }
  }
}
