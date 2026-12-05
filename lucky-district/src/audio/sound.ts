/**
 * Procedural sound engine built on the Web Audio API. Every effect and the
 * background music are synthesised in real time, so the game needs no audio
 * files and works fully offline. Sounds are deliberately soft and short.
 */
import { THEMES } from '../machines/themes';
import type { MachineId } from '../engine/types';

type Timbre = 'bell' | 'saw' | 'pluck' | 'organ' | 'pad';
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private vol = { master: 0.8, music: 0.45, sfx: 0.8, musicOn: true, sfxOn: true };
  private musicTrack: MachineId | 'menu' | null = null;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private suspendedByVisibility = false;

  /** Must be called from a user gesture (browsers block audio before). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) { this.suspendedByVisibility = true; void this.ctx.suspend(); }
        else if (this.suspendedByVisibility) { this.suspendedByVisibility = false; void this.ctx.resume(); }
      });
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
    if (this.musicTrack && this.musicTimer === null) this.startScheduler();
  }

  setVolumes(v: { master: number; music: number; sfx: number; musicOn: boolean; sfxOn: boolean }) {
    this.vol = v;
    this.applyVolumes();
    if (!v.musicOn) this.stopScheduler();
    else if (this.musicTrack && this.ctx && this.musicTimer === null) this.startScheduler();
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfxOn ? this.vol.sfx : 0, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.vol.musicOn ? this.vol.music * 0.5 : 0, t, 0.3);
  }

  private get ok() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /* ---------------- building blocks ---------------- */
  private tone(freq: number, t: number, dur: number, opt: { type?: OscillatorType; gain?: number; attack?: number; bus?: AudioNode; detune?: number; glide?: number; filter?: number } = {}) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opt.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opt.glide) o.frequency.exponentialRampToValueAtTime(opt.glide, t + dur);
    if (opt.detune) o.detune.value = opt.detune;
    const peak = opt.gain ?? 0.2;
    const a = opt.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node: AudioNode = o;
    if (opt.filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opt.filter;
      o.connect(f);
      node = f;
    }
    node.connect(g).connect(opt.bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseBurst(t: number, dur: number, opt: { gain?: number; freq?: number; q?: number; type?: BiquadFilterType; sweepTo?: number; bus?: AudioNode } = {}) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = opt.type ?? 'bandpass';
    f.frequency.setValueAtTime(opt.freq ?? 1000, t);
    if (opt.sweepTo) f.frequency.exponentialRampToValueAtTime(opt.sweepTo, t + dur);
    f.Q.value = opt.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opt.gain ?? 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(opt.bus ?? this.sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  private voice(timbre: Timbre, freq: number, t: number, dur: number, gain: number, bus: AudioNode) {
    switch (timbre) {
      case 'bell':
        this.tone(freq, t, dur * 1.6, { gain, bus });
        this.tone(freq * 2.01, t, dur, { gain: gain * 0.35, bus });
        this.tone(freq * 3.02, t, dur * 0.5, { gain: gain * 0.15, bus });
        break;
      case 'saw':
        this.tone(freq, t, dur, { type: 'sawtooth', gain: gain * 0.5, bus, filter: 1800, detune: -6 });
        this.tone(freq, t, dur, { type: 'sawtooth', gain: gain * 0.5, bus, filter: 1800, detune: 6 });
        break;
      case 'pluck':
        this.tone(freq, t, dur * 0.8, { type: 'triangle', gain, bus });
        this.tone(freq * 2, t, dur * 0.3, { type: 'triangle', gain: gain * 0.3, bus });
        break;
      case 'organ':
        this.tone(freq, t, dur, { gain: gain * 0.6, bus, attack: 0.02 });
        this.tone(freq * 2, t, dur, { gain: gain * 0.3, bus, attack: 0.02 });
        this.tone(freq * 3, t, dur, { gain: gain * 0.15, bus, attack: 0.02 });
        break;
      case 'pad':
        this.tone(freq, t, dur * 1.4, { type: 'triangle', gain: gain * 0.7, bus, attack: 0.08, detune: -8 });
        this.tone(freq * 1.5, t, dur * 1.4, { type: 'sine', gain: gain * 0.3, bus, attack: 0.1, detune: 8 });
        break;
    }
  }

  /* ---------------- effects ---------------- */
  click() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(1800, t, 0.05, { type: 'triangle', gain: 0.08, glide: 1200 });
  }
  menu() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.noiseBurst(t, 0.28, { gain: 0.05, freq: 600, sweepTo: 3000, q: 0.8 });
    this.tone(660, t + 0.02, 0.18, { gain: 0.05 });
  }
  reelStart() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.noiseBurst(t, 0.35, { gain: 0.08, freq: 300, sweepTo: 1400, q: 0.7 });
    this.tone(180, t, 0.2, { type: 'triangle', gain: 0.08, glide: 320 });
  }
  reelStop(index: number) {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(120 - index * 6, t, 0.12, { type: 'sine', gain: 0.25, glide: 60 });
    this.noiseBurst(t, 0.06, { gain: 0.1, freq: 2500, q: 2 });
  }
  scatter(n: number) {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(mtof(76 + n * 3), t, 0.5, { gain: 0.1 });
    this.tone(mtof(83 + n * 3), t + 0.06, 0.45, { gain: 0.06 });
  }
  expand() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.noiseBurst(t, 0.5, { gain: 0.12, freq: 400, sweepTo: 6000, q: 3 });
    this.tone(220, t, 0.45, { type: 'sawtooth', gain: 0.05, glide: 880, filter: 3000 });
  }
  /** level: 1 small … 4 epic */
  win(level: number, timbre: Timbre = 'bell') {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    const notes = [72, 76, 79, 84, 88, 91];
    const n = Math.min(notes.length, 2 + level);
    notes.slice(0, n).forEach((m, i) => this.voice(timbre, mtof(m), t + i * 0.08, 0.35, 0.09, this.sfxBus));
  }
  coin() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(mtof(96), t, 0.08, { type: 'square', gain: 0.025, filter: 5000 });
    this.tone(mtof(103), t + 0.05, 0.12, { type: 'square', gain: 0.025, filter: 5000 });
  }
  lose() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    this.tone(mtof(60), t, 0.25, { type: 'triangle', gain: 0.035, glide: mtof(55) });
  }
  bigWin() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => {
      this.voice('bell', mtof(m), t + i * 0.09, 0.5, 0.08, this.sfxBus);
    });
    [48, 55, 60].forEach((m) => this.tone(mtof(m), t + 0.6, 1.4, { type: 'triangle', gain: 0.07, attack: 0.05 }));
  }
  bonus() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    [67, 72, 76, 79, 84].forEach((m, i) => this.voice('bell', mtof(m), t + i * 0.12, 0.6, 0.09, this.sfxBus));
    [55, 60, 64].forEach((m) => this.tone(mtof(m), t + 0.6, 1.8, { type: 'sawtooth', gain: 0.03, attack: 0.1, filter: 1500 }));
    this.noiseBurst(t, 1.2, { gain: 0.05, freq: 800, sweepTo: 8000, q: 0.5 });
  }
  reveal(good: boolean) {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    if (good) {
      this.tone(mtof(84), t, 0.3, { gain: 0.09 });
      this.tone(mtof(91), t + 0.07, 0.35, { gain: 0.07 });
    } else {
      this.tone(mtof(52), t, 0.35, { type: 'sawtooth', gain: 0.05, glide: mtof(40), filter: 900 });
    }
  }
  levelUp() {
    if (!this.ok) return;
    const t = this.ctx!.currentTime;
    [72, 76, 79, 84].forEach((m, i) => this.tone(mtof(m), t + i * 0.1, 0.6, { type: 'triangle', gain: 0.08 }));
    this.tone(mtof(96), t + 0.45, 0.9, { gain: 0.05 });
  }

  /* ---------------- music ---------------- */
  playMusic(track: MachineId | 'menu' | null) {
    if (this.musicTrack === track) return;
    this.musicTrack = track;
    this.stopScheduler();
    if (track && this.ctx && this.vol.musicOn) this.startScheduler();
  }

  private startScheduler() {
    if (!this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.musicTimer = window.setInterval(() => this.schedule(), 50);
  }
  private stopScheduler() {
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.musicTrack || ctx.state !== 'running') return;
    const theme =
      this.musicTrack === 'menu'
        ? { scale: [57, 60, 62, 64, 67, 69], tempo: 78, timbre: 'pad' as Timbre }
        : THEMES[this.musicTrack];
    const eighth = 60 / theme.tempo / 2;
    // simple I–VI–IV–V style progression on scale degrees
    const prog = [0, 5, 3, 4];
    while (this.nextNoteTime < ctx.currentTime + 0.25) {
      const t = this.nextNoteTime;
      const bar = Math.floor(this.step / 8) % prog.length;
      const inBar = this.step % 8;
      const rootDeg = prog[bar];
      const sc = theme.scale;
      const note = (deg: number, oct = 0) => sc[((deg % sc.length) + sc.length) % sc.length] + 12 * (oct + Math.floor(deg / sc.length));
      if (inBar === 0) {
        // chord pad
        [0, 2, 4].forEach((d) => this.tone(mtof(note(rootDeg + d, -1)), t, eighth * 8, { type: 'triangle', gain: 0.03, attack: 0.25, bus: this.musicBus, filter: 1400 }));
        this.tone(mtof(note(rootDeg, -2)), t, eighth * 3, { type: 'sine', gain: 0.09, attack: 0.02, bus: this.musicBus });
      }
      if (inBar === 4) this.tone(mtof(note(rootDeg + 4, -2)), t, eighth * 3, { type: 'sine', gain: 0.07, attack: 0.02, bus: this.musicBus });
      // light arpeggio with deterministic variation
      const pattern = [0, 2, 4, 2, 5, 4, 2, 4];
      if ((this.step * 7) % 5 !== 3) {
        this.voice(theme.timbre, mtof(note(rootDeg + pattern[inBar], 0)), t, eighth * 1.6, 0.035, this.musicBus);
      }
      // soft hat
      if (inBar % 2 === 1) this.noiseBurst(t, 0.04, { gain: 0.012, freq: 8000, q: 1, type: 'highpass', bus: this.musicBus });
      this.nextNoteTime += eighth;
      this.step++;
    }
  }
}

export const sound = new SoundEngine();
