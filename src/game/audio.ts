import type { SimEvent } from './types';

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private pitchJitter(base: number): number {
    return base * (0.93 + Math.random() * 0.14);
  }

  public playEvents(events: readonly SimEvent[]): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    for (let i = 0; i < events.length; i++) {
      this.playOne(events[i]);
    }
  }

  private playOne(ev: SimEvent): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (ev.type) {
      case 'hook_cast': {
        // Velvet rope whoosh + brass clip snap
        this.playNoiseSweep(ctx, now, 1100, 320, 0.14, 0.14);
        this.playTone(ctx, now, 'triangle', this.pitchJitter(520), 260, 0.09, 0.11);
        break;
      }
      case 'hook_ricochet': {
        // Crisp metallic gold carabiner bank-shot clink!
        this.playTone(ctx, now, 'sine', this.pitchJitter(1480), 1920, 0.13, 0.18);
        this.playTone(ctx, now + 0.015, 'triangle', this.pitchJitter(2400), 1650, 0.1, 0.1);
        break;
      }
      case 'hook_hit': {
        // Heavy VIP carabiner snag + thump
        this.playTone(ctx, now, 'sawtooth', 165, 58, 0.16, 0.22);
        this.playTone(ctx, now, 'sine', this.pitchJitter(880), 440, 0.12, 0.16);
        break;
      }
      case 'smoke_toggle': {
        // Fizzy pastel crown cloud hiss
        const startF = ev.active ? 320 : 620;
        const endF = ev.active ? 740 : 240;
        this.playNoiseSweep(ctx, now, startF, endF, 0.18, 0.12);
        this.playTone(ctx, now, 'sine', ev.active ? 520 : 380, ev.active ? 780 : 250, 0.15, 0.09);
        break;
      }
      case 'ult_start': {
        // Hotel service bell DING! + shark bite growl
        this.playTone(ctx, now, 'sine', 1568, 1550, 0.36, 0.18);
        this.playTone(ctx, now, 'sine', 3136, 3100, 0.22, 0.07);
        this.playTone(ctx, now + 0.03, 'sawtooth', 140, 72, 0.18, 0.16);
        break;
      }
      case 'ult_bite': {
        this.playTone(ctx, now, 'sawtooth', this.pitchJitter(210), 82, 0.09, 0.14);
        this.playTone(ctx, now + 0.02, 'sine', this.pitchJitter(660), 880, 0.08, 0.07);
        break;
      }
      case 'enemy_kill': {
        // Dragee sprinkle chime into Samy's crown
        this.playTone(ctx, now, 'triangle', 180, 65, 0.18, 0.18);
        this.playTone(ctx, now + 0.04, 'sine', 587, 880, 0.16, 0.13);
        this.playTone(ctx, now + 0.1, 'sine', 880, 1175, 0.2, 0.13);
        break;
      }
      case 'sami_hurt': {
        this.playTone(ctx, now, 'sawtooth', this.pitchJitter(150), 68, 0.13, 0.17);
        break;
      }
      case 'sniper_windup': {
        this.playTone(ctx, now, 'sine', 540, 920, 0.24, 0.06);
        break;
      }
      case 'sniper_fire': {
        this.playNoiseSweep(ctx, now, 2200, 400, 0.11, 0.14);
        this.playTone(ctx, now, 'square', 460, 120, 0.09, 0.1);
        break;
      }
      case 'bruiser_charge': {
        this.playTone(ctx, now, 'sawtooth', 120, 185, 0.18, 0.13);
        break;
      }
      case 'bruiser_slam': {
        this.playTone(ctx, now, 'sine', 110, 42, 0.2, 0.2);
        this.playNoiseSweep(ctx, now, 500, 120, 0.15, 0.12);
        break;
      }
      case 'mine_place': {
        this.playTone(ctx, now, 'triangle', 320, 460, 0.1, 0.09);
        break;
      }
      case 'mine_explode': {
        this.playNoiseSweep(ctx, now, 800, 90, 0.24, 0.22);
        this.playTone(ctx, now, 'sawtooth', 130, 38, 0.24, 0.18);
        break;
      }
      case 'wave_clear': {
        this.playTone(ctx, now, 'sine', 523.25, 523.25, 0.18, 0.13);
        this.playTone(ctx, now + 0.1, 'sine', 659.25, 659.25, 0.18, 0.13);
        this.playTone(ctx, now + 0.2, 'sine', 783.99, 783.99, 0.3, 0.15);
        break;
      }
      case 'victory': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          this.playTone(ctx, now + idx * 0.11, 'triangle', n, n * 1.005, 0.34, 0.15);
        });
        break;
      }
      case 'defeat': {
        const notes = [392, 349.23, 311.13, 261.63];
        notes.forEach((n, idx) => {
          this.playTone(ctx, now + idx * 0.14, 'sawtooth', n, n * 0.96, 0.28, 0.12);
        });
        break;
      }
      case 'artifact_use': {
        this.playTone(ctx, now, 'sine', 680, 1480, 0.16, 0.15);
        this.playNoiseSweep(ctx, now, 1800, 520, 0.12, 0.1);
        break;
      }
      case 'rune_pickup': {
        this.playTone(ctx, now, 'triangle', 523, 784, 0.14, 0.15);
        this.playTone(ctx, now + 0.07, 'sine', 784, 1318, 0.22, 0.16);
        break;
      }
      case 'talent_ready': {
        this.playTone(ctx, now, 'sine', 440, 660, 0.15, 0.12);
        this.playTone(ctx, now + 0.08, 'sine', 660, 880, 0.22, 0.14);
        break;
      }
      case 'ren_dash': {
        this.playNoiseSweep(ctx, now, 2600, 600, 0.13, 0.15);
        this.playTone(ctx, now, 'sawtooth', this.pitchJitter(420), 190, 0.11, 0.12);
        break;
      }
      case 'lora_cast': {
        this.playTone(ctx, now, 'sine', this.pitchJitter(740), 1120, 0.14, 0.11);
        this.playTone(ctx, now + 0.03, 'triangle', this.pitchJitter(980), 620, 0.12, 0.08);
        break;
      }
    }
  }

  private playTone(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoiseSweep(
    ctx: AudioContext,
    startTime: number,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), startTime + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
}

export const gameAudio = new GameAudioEngine();
