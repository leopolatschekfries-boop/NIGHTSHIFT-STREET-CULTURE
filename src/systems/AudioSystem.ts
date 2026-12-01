import type { AudioSink } from '../game/RaceBridge';
import type { Settings } from '../types';

type MusicMood = 'off' | 'menu' | 'garage' | 'race';
export type UiSound = 'click' | 'buy' | 'sell' | 'error' | 'levelup' | 'achievement' | 'wrench' | 'reward' | 'start';

/**
 * Fully procedural audio (WebAudio synthesis) – no external sound files, so there are no licensing issues.
 * Respects browser autoplay rules: nothing plays until `unlock()` is called from a user gesture.
 */
export class AudioSystem implements AudioSink {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noise!: AudioBuffer;
  private engineNodes: { oscs: OscillatorNode[]; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private tireNodes: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private mood: MusicMood = 'off';
  private seqTimer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private step = 0;
  private settings: Settings;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  get unlocked(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /** Must be called from a user gesture (tap/click/key). Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.applySettings(this.settings);
      if (this.mood !== 'off') this.startSequencer();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  applySettings(s: Settings): void {
    this.settings = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : 1, t, 0.05);
    this.musicBus.gain.setTargetAtTime(s.musicVolume * 0.55, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.sfxVolume, t, 0.05);
  }

  suspend(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  /* ------------------------------ helpers ------------------------------ */

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, bus = this.sfxBus, slideTo?: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseBurst(dur: number, vol: number, freq: number, q = 1, when = 0, bus = this.sfxBus, type: BiquadFilterType = 'bandpass'): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /* ------------------------------ UI sounds ------------------------------ */

  ui(name: UiSound): void {
    if (!this.ctx) return;
    switch (name) {
      case 'click': this.tone(1400, 0.05, 'square', 0.04); break;
      case 'error': this.tone(180, 0.18, 'sawtooth', 0.08); this.tone(140, 0.2, 'sawtooth', 0.06, 0.08); break;
      case 'buy':
        this.tone(1318, 0.12, 'triangle', 0.12);
        this.tone(1760, 0.25, 'triangle', 0.12, 0.08);
        this.noiseBurst(0.08, 0.1, 6000, 2, 0.02);
        break;
      case 'sell': this.tone(880, 0.1, 'triangle', 0.12); this.tone(1318, 0.2, 'triangle', 0.1, 0.07); break;
      case 'wrench':
        this.noiseBurst(0.06, 0.25, 3500, 8);
        this.noiseBurst(0.06, 0.2, 4200, 8, 0.09);
        this.tone(2600, 0.15, 'sine', 0.05, 0.02);
        break;
      case 'reward': [784, 988, 1175].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, i * 0.07)); break;
      case 'levelup': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.11, i * 0.08)); break;
      case 'achievement': [659, 880, 1318].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.12, i * 0.1)); break;
      case 'start': this.engineStartBurst(); break;
    }
  }

  private engineStartBurst(): void {
    if (!this.ctx) return;
    this.tone(40, 0.7, 'sawtooth', 0.18, 0, this.sfxBus, 90);
    this.noiseBurst(0.5, 0.12, 300, 1, 0.05, this.sfxBus, 'lowpass');
  }

  /* ------------------------------ race (AudioSink) ------------------------------ */

  sfx(name: 'countdown' | 'go' | 'shift' | 'wall' | 'win' | 'lose' | 'perfect' | 'start'): void {
    if (!this.ctx) return;
    switch (name) {
      case 'countdown': this.tone(660, 0.18, 'square', 0.08); break;
      case 'go': this.tone(1320, 0.45, 'square', 0.09); break;
      case 'shift': this.noiseBurst(0.07, 0.18, 900, 2); this.tone(220, 0.06, 'sawtooth', 0.06); break;
      case 'perfect': this.noiseBurst(0.12, 0.25, 700, 1.5); this.tone(1760, 0.2, 'sine', 0.07, 0.02); break;
      case 'wall': this.noiseBurst(0.35, 0.5, 180, 0.8, 0, this.sfxBus, 'lowpass'); this.tone(70, 0.25, 'sine', 0.25); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.12, i * 0.12)); break;
      case 'lose': [440, 392, 330].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.1, i * 0.16)); break;
      case 'start': this.engineStartBurst(); break;
    }
  }

  engine(rpm: number, throttle: number, _speed: number): void {
    if (!this.ctx) return;
    if (!this.engineNodes) {
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 4;
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * 2 - 1;
        curve[i] = Math.tanh(x * 2.2);
      }
      shaper.curve = curve;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const types: OscillatorType[] = ['sawtooth', 'square', 'sine'];
      const oscs = types.map((type) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.connect(shaper);
        o.start();
        return o;
      });
      shaper.connect(filter).connect(gain).connect(this.sfxBus);
      this.engineNodes = { oscs, filter, gain };
    }
    const t = this.ctx.currentTime;
    const base = 32 + rpm * 165;
    const [o1, o2, o3] = this.engineNodes.oscs;
    o1.frequency.setTargetAtTime(base, t, 0.03);
    o2.frequency.setTargetAtTime(base * 0.5 * 1.01, t, 0.03);
    o3.frequency.setTargetAtTime(base * 0.25, t, 0.03);
    this.engineNodes.filter.frequency.setTargetAtTime(260 + throttle * 1300 + rpm * 1400, t, 0.05);
    this.engineNodes.gain.gain.setTargetAtTime(0.05 + throttle * 0.07 + rpm * 0.05, t, 0.05);
  }

  tires(slip: number): void {
    if (!this.ctx) return;
    if (!this.tireNodes) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1700;
      f.Q.value = 6;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(f).connect(gain).connect(this.sfxBus);
      src.start();
      this.tireNodes = { src, gain };
    }
    this.tireNodes.gain.gain.setTargetAtTime(Math.min(1, slip) * 0.16, this.ctx.currentTime, 0.06);
  }

  stopEngine(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.engineNodes) {
      const n = this.engineNodes;
      n.gain.gain.setTargetAtTime(0, t, 0.1);
      setTimeout(() => n.oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }), 600);
      this.engineNodes = null;
    }
    if (this.tireNodes) {
      const n = this.tireNodes;
      n.gain.gain.setTargetAtTime(0, t, 0.05);
      setTimeout(() => { try { n.src.stop(); } catch { /* noop */ } }, 400);
      this.tireNodes = null;
    }
  }

  /* ------------------------------ music ------------------------------ */

  setMusic(mood: MusicMood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    if (mood === 'off') this.stopSequencer();
    else if (this.ctx) this.startSequencer();
  }

  private stopSequencer(): void {
    if (this.seqTimer) clearInterval(this.seqTimer);
    this.seqTimer = null;
  }

  private startSequencer(): void {
    if (!this.ctx) return;
    this.stopSequencer();
    this.nextNote = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.seqTimer = setInterval(() => this.schedule(), 40);
  }

  /** Minor-key progressions per mood (MIDI note numbers of the bass roots). */
  private static PATTERNS: Record<Exclude<MusicMood, 'off'>, { bpm: number; roots: number[]; drums: boolean; hats: boolean }> = {
    menu: { bpm: 92, roots: [45, 41, 43, 40], drums: true, hats: true },
    garage: { bpm: 84, roots: [38, 41, 36, 43], drums: false, hats: true },
    race: { bpm: 128, roots: [45, 45, 41, 43], drums: true, hats: true },
  };

  private schedule(): void {
    if (!this.ctx || this.mood === 'off') return;
    const pat = AudioSystem.PATTERNS[this.mood];
    const sixteenth = 60 / pat.bpm / 4;
    while (this.nextNote < this.ctx.currentTime + 0.15) {
      const when = this.nextNote - this.ctx.currentTime;
      const bar = Math.floor(this.step / 16) % pat.roots.length;
      const s = this.step % 16;
      const root = pat.roots[bar];
      const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
      // bass: syncopated pattern
      if ([0, 3, 6, 8, 11, 14].includes(s)) this.tone(hz(root), sixteenth * 1.6, 'sawtooth', 0.07, when, this.musicBus);
      // pad chord at bar start
      if (s === 0) {
        for (const iv of [12, 15, 19, 22]) this.pad(hz(root + iv), sixteenth * 16, when);
      }
      // arpeggio
      if (this.mood !== 'garage' && s % 2 === 0) {
        const arp = [24, 27, 31, 34, 31, 27, 24, 22][(s / 2) % 8];
        this.tone(hz(root + arp), sixteenth * 0.9, 'triangle', 0.025, when, this.musicBus);
      }
      if (pat.drums) {
        if (s % 4 === 0) this.kick(when);
        if (s === 4 || s === 12) this.noiseBurst(0.12, 0.08, 1800, 0.8, when, this.musicBus);
      }
      if (pat.hats && s % 2 === 1) this.noiseBurst(0.03, 0.035, 8000, 1, when, this.musicBus, 'highpass');
      this.nextNote += sixteenth;
      this.step++;
    }
  }

  private pad(freq: number, dur: number, when: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o2.type = 'sawtooth';
    o.frequency.value = freq;
    o2.frequency.value = freq * 1.006;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.012, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    o2.connect(f);
    f.connect(g).connect(this.musicBus);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  private kick(when: number): void {
    this.tone(120, 0.22, 'sine', 0.22, when, this.musicBus, 40);
  }
}
