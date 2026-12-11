import type { GameEvent, Settings } from '../core/Types';
/** C minör pentatonik, yarım ton aralıkları. */
const SCALE = [0, 3, 5, 7, 10];
const STEP_SECONDS = 60 / 112 / 4; // 16'lık nota

const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const pentatonic = (root: number, degree: number): number =>
  midiToHz(root + 12 * Math.floor(degree / SCALE.length) + (SCALE[degree % SCALE.length] ?? 0));

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private layers!: GainNode;
  private nextPadAt = 0;
  private noise!: AudioBuffer;
  private nextStepAt = 0;
  private step = 0;

  constructor(private readonly settings: Readonly<Settings>) {}

  /** Tarayıcı kuralı gereği ilk kullanıcı etkileşiminde çağrılmalı. */
  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();
      this.sfx.connect(this.master);
      this.music = this.ctx.createGain();
      this.music.connect(this.master);
      this.layers = this.ctx.createGain();
      this.layers.connect(this.music);
      this.applyVolumes();
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  applyVolumes(): void {
    if (!this.ctx) return;
    const { master, music, sfx, muted } = this.settings;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(muted ? 0 : master * 0.75, now, 0.02);
    this.music.gain.setTargetAtTime(music, now, 0.02);
    this.sfx.gain.setTargetAtTime(sfx, now, 0.02);
  }

  /** Menü düğmeleri: üzerine gelme ve basma. */
  ui(kind: 'hover' | 'click'): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (kind === 'hover') this.tone(pentatonic(72, 2), now, 0.07, 0.035, 'sine');
    else {
      this.tone(pentatonic(60, 0), now, 0.1, 0.14, 'triangle');
      this.burst(now, 0.05, 0.1, 'lowpass', 900);
    }
  }

  handle(event: GameEvent): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    switch (event.type) {
      case 'keyHit':
        this.tone(pentatonic(60, Math.min(event.combo - 1, 19)), now, 0.12, 0.18, 'triangle');
        break;
      case 'wordComplete':
        for (const midi of [48, 55, 60, 63]) this.tone(midiToHz(midi), now, 0.4, 0.07, 'sine');
        this.burst(now, 0.18, 0.12, 'lowpass', 1400);
        break;
      case 'keyMiss':
        this.burst(now, 0.12, 0.25, 'bandpass', 900);
        this.tone(110, now, 0.14, 0.12, 'sawtooth');
        this.tone(117, now, 0.14, 0.12, 'sawtooth');
        this.duckLayers(now);
        break;
      case 'damage':
        this.tone(event.shielded ? 330 : 90, now, 0.35, 0.35, event.shielded ? 'sine' : 'square', 40);
        this.burst(now, 0.25, 0.2, 'lowpass', 500);
        break;
      case 'waveStart':
        (event.kind !== 'normal' ? [36, 42, 48] : [60, 67, 72]).forEach((midi, i) =>
          this.tone(midiToHz(midi), now + i * 0.12, 0.35, 0.14, event.kind !== 'normal' ? 'sawtooth' : 'triangle'));
        break;
      case 'bossIntro':
        [36, 36, 43, 31].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + 0.2 + i * 0.35, 0.6, 0.18, 'sawtooth'));
        this.burst(now, 0.8, 0.18, 'lowpass', 300);
        break;
      case 'bossWindup':
        [67, 66].forEach((midi, i) => this.tone(midiToHz(midi), now + i * 0.18, 0.22, 0.14, 'square'));
        break;
      case 'bossGuard':
        this.tone(event.broken ? 220 : 440, now, event.broken ? 0.5 : 0.18, 0.16, 'square', event.broken ? 60 : 330);
        if (event.broken) this.burst(now, 0.4, 0.2, 'highpass', 2500);
        break;
      case 'actStart':
        [48, 55, 60, 67].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + 0.4 + i * 0.22, 1.4, 0.12, 'triangle'));
        break;
      case 'bossPhase':
        [48, 47, 42, 36].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + i * 0.1, 0.5, 0.16, 'sawtooth'));
        break;
      case 'bossDefeated':
        [60, 63, 67, 72, 75, 79].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + i * 0.08, 0.7, 0.12, 'triangle'));
        this.burst(now, 0.9, 0.3, 'lowpass', 900);
        break;
      case 'synergy':
        [67, 70, 74, 79].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + 0.25 + i * 0.07, 0.4, 0.1, 'triangle'));
        break;
      case 'gameOver':
        [60, 55, 51, 48].forEach((midi, i) =>
          this.tone(midiToHz(midi), now + i * 0.22, 0.5, 0.18, 'sawtooth'));
        break;
    }
  }

  /** Her karede çağrılır; komboya bağlı ritim katmanlarını biraz ileriden planlar. */
  update(combo: number, active: boolean, boss: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Menüde ve oyunda süren, ağır tempolu bir minör ortam.
    if (now >= this.nextPadAt) {
      const chords = [[36, 43, 51], [32, 39, 48], [34, 41, 50], [31, 38, 46]];
      const chord = chords[Math.floor(now / 4.8) % chords.length] ?? [];
      for (const midi of chord) this.tone(midiToHz(midi), now + 0.05, 5.2, 0.09, 'sine', undefined, this.music, 1.6);
      this.tone(pentatonic(72, Math.floor(Math.random() * 6)), now + 2.2, 1.8, 0.035, 'triangle', undefined, this.music);
      this.nextPadAt = now + 4.8;
    }
    if (!active || combo < 10) {
      this.nextStepAt = 0;
      this.step = 0;
      return;
    }
    if (this.nextStepAt < now) this.nextStepAt = now + 0.02;
    while (this.nextStepAt < now + 0.1) {
      this.playStep(this.nextStepAt, combo, boss);
      this.nextStepAt += STEP_SECONDS * (boss ? 0.85 : 1);
      this.step = (this.step + 1) % 16;
    }
  }

  private playStep(at: number, combo: number, boss: boolean): void {
    if (this.step % 4 === 0) {
      this.tone(midiToHz(boss ? 33 : 36), at, 0.22, 0.35, 'sine', undefined, this.layers);
    }
    if (combo < 25) return;
    if (this.step % 2 === 1) this.burst(at, 0.04, 0.07, 'highpass', 7000, this.layers);
    const arp = [0, 2, 3, 5, 3, 2];
    this.tone(pentatonic(72, arp[this.step % arp.length] ?? 0), at, 0.08, 0.04, 'square', undefined, this.layers);
  }

  private duckLayers(now: number): void {
    this.layers.gain.cancelScheduledValues(now);
    this.layers.gain.setValueAtTime(0, now);
    this.layers.gain.linearRampToValueAtTime(1, now + 0.8);
  }

  private tone(
    freq: number, at: number, duration: number, volume: number,
    type: OscillatorType, slideTo?: number, out: AudioNode = this.sfx, attack = 0.008,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + duration);
    osc.connect(this.envelope(at, duration, volume, out, attack));
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  private burst(
    at: number, duration: number, volume: number,
    type: BiquadFilterType, freq: number, out: AudioNode = this.sfx,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    source.connect(filter).connect(this.envelope(at, duration, volume, out));
    source.start(at, Math.random() * 0.5);
    source.stop(at + duration + 0.02);
  }

  private envelope(
    at: number, duration: number, volume: number, out: AudioNode, attack = 0.008,
  ): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(out);
    return gain;
  }
}
