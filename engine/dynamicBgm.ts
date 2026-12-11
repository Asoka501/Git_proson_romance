/**
 * Idea #10 — 100% Self-Contained Offline Multi-Style Interactive WebAudio BGM Engine (`v7.30`)
 * ZERO external GCS/CDN MP3 dependencies! Synthesizes 3 rich original heist soundtracks in real time:
 *   - `noir_5stem`: 5-Layer State-Driven Noir Heist Jazz (Stealth / Tension / Alert / Romance / Climax)
 *   - `cool_stealth`: Smooth Midnight Spy Rhodes & Sub-Bass Groove
 *   - `funk_heist`: Energetic Brass & Clavinet Prison Funk Heist
 */

export type BgmStyleId = 'noir_5stem' | 'cool_stealth' | 'funk_heist';

export interface BgmMixState {
  playing: boolean;
  muted: boolean;
  ducked: boolean;
  /** v8.5 Idea #9: Dynamic Lowpass Muffle when hiding in lockers/ducts or in Bullet-Time camera! */
  muffled?: boolean;
  volume: number; // 0..1
  tempoScale: number; // e.g., 0.85..1.18
  style?: BgmStyleId;
  tension: number; // 0..1
  alert: number; // 0..1
  romance: number; // 0..1
  climax: number; // 0..1
}

// Style 1: D Dorian / D Minor Noir Heist Jazz (16-step bar loop)
const BASS_NOIR = [38, 0, 41, 0, 45, 0, 43, 0, 45, 0, 48, 0, 45, 0, 41, 40];
const SAX_NOIR = [62, 0, 0, 65, 69, 0, 67, 0, 0, 72, 69, 0, 65, 64, 62, 0];
const BRASS_NOIR: Array<number[] | null> = [
  [50, 53, 57, 60], null, null, [50, 53, 57, 60],
  null, null, [52, 55, 59, 62], null,
  [53, 57, 60, 64], null, null, null,
  [55, 58, 62, 65], null, [57, 60, 64, 67], null,
];
const CLIMAX_NOIR = [74, 0, 77, 0, 81, 79, 77, 0, 84, 0, 81, 77, 79, 77, 74, 72];

// Style 2: Cool Spy Stealth Rhodes (A Minor / Fmaj7 cool groove)
const BASS_COOL = [45, 0, 0, 45, 48, 0, 50, 0, 43, 0, 0, 43, 45, 0, 40, 0];
const RHODES_COOL: Array<number[] | null> = [
  [57, 60, 64, 67], null, null, null,
  null, null, [55, 59, 62, 67], null,
  [53, 57, 60, 64], null, null, null,
  null, [52, 55, 59, 62], null, null,
];
const LEAD_COOL = [69, 0, 72, 0, 0, 76, 74, 0, 72, 0, 0, 69, 67, 0, 64, 0];

// Style 3: Upbeat E Minor Funk Heist (Slap Bass + Clavinet + Horn Stabs)
const BASS_FUNK = [40, 40, 0, 43, 45, 0, 47, 45, 40, 0, 47, 0, 52, 0, 47, 45];
const CLAV_FUNK = [64, 0, 67, 64, 0, 71, 0, 67, 64, 67, 0, 74, 71, 0, 67, 64];
const HORN_FUNK: Array<number[] | null> = [
  [64, 67, 71], null, null, [64, 67, 71],
  null, null, null, null,
  [62, 66, 69], null, [64, 67, 71], null,
  null, [67, 71, 74], null, null,
];

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class DynamicNoirBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private stemBase: GainNode | null = null;
  private stemTension: GainNode | null = null;
  private stemAlert: GainNode | null = null;
  private stemRomance: GainNode | null = null;
  private stemClimax: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private timerId: number | null = null;
  private stepIdx = 0;
  private nextNoteTime = 0;
  private unlocked = false;

  private mix: BgmMixState = {
    playing: false,
    muted: false,
    ducked: false,
    volume: 0.4,
    tempoScale: 1.0,
    style: 'noir_5stem',
    tension: 0,
    alert: 0,
    romance: 0,
    climax: 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(18000, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);
    filter.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(filter);

    const mkStem = (initGain: number) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(initGain, ctx.currentTime);
      g.connect(master);
      return g;
    };

    this.ctx = ctx;
    this.masterGain = master;
    this.masterFilter = filter;
    this.stemBase = mkStem(1.0);
    this.stemTension = mkStem(0.0);
    this.stemAlert = mkStem(0.0);
    this.stemRomance = mkStem(0.0);
    this.stemClimax = mkStem(0.0);

    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;

    if (!this.unlocked) {
      this.unlocked = true;
      const unlock = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
      };
      window.addEventListener('pointerdown', unlock, {passive: true});
      window.addEventListener('keydown', unlock, {passive: true});
      window.addEventListener('touchstart', unlock, {passive: true});
    }
    return ctx;
  }

  public update(next: BgmMixState): void {
    this.mix = {...next, style: next.style ?? 'noir_5stem'};
    if (!next.playing || next.muted || next.volume <= 0.005) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      if (!next.playing) {
        this.stopScheduler();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const duckMul = next.ducked ? 0.34 : 1.0;
    const targetMaster = Math.max(0, Math.min(1, next.volume)) * 0.42 * duckMul;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.12);
    if (this.masterFilter) {
      const targetHz = next.muffled ? 560 : 18000;
      this.masterFilter.frequency.setTargetAtTime(targetHz, now, 0.14);
    }

    this.stemBase?.gain.setTargetAtTime(1.0, now, 0.18);
    this.stemTension?.gain.setTargetAtTime(
      Math.max(0, Math.min(1, next.tension)),
      now,
      0.22,
    );
    this.stemAlert?.gain.setTargetAtTime(
      Math.max(0, Math.min(1, next.alert)),
      now,
      0.14,
    );
    this.stemRomance?.gain.setTargetAtTime(
      Math.max(0, Math.min(1, next.romance)),
      now,
      0.25,
    );
    this.stemClimax?.gain.setTargetAtTime(
      Math.max(0, Math.min(1, next.climax)),
      now,
      0.18,
    );

    if (this.timerId === null) {
      this.nextNoteTime = ctx.currentTime + 0.06;
      this.timerId = window.setInterval(() => this.schedulerTick(), 35);
    }
  }

  public stop(): void {
    this.mix.playing = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
    this.stopScheduler();
  }

  private stopScheduler(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private schedulerTick(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.mix.playing) return;

    const style = this.mix.style ?? 'noir_5stem';
    const baseBpm =
      style === 'funk_heist'
        ? 116 + this.mix.alert * 8 + this.mix.climax * 6
        : style === 'cool_stealth'
          ? 96 + this.mix.alert * 10
          : 104 +
            this.mix.alert * 12 +
            this.mix.climax * 10 -
            (this.mix.romance > 0.5 && this.mix.alert < 0.2 ? 4 : 0);
    const effBpm = Math.max(82, Math.min(148, baseBpm * this.mix.tempoScale));
    const stepDur = 60 / effBpm / 4;

    if (this.nextNoteTime < ctx.currentTime - 0.2) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < ctx.currentTime + 0.14) {
      if (style === 'cool_stealth') {
        this.scheduleCoolStealthStep(this.stepIdx, this.nextNoteTime, stepDur);
      } else if (style === 'funk_heist') {
        this.scheduleFunkHeistStep(this.stepIdx, this.nextNoteTime, stepDur);
      } else {
        this.scheduleNoirStep(this.stepIdx, this.nextNoteTime, stepDur);
      }
      this.nextNoteTime += stepDur;
      this.stepIdx = (this.stepIdx + 1) % 16;
    }
  }

  private scheduleCoolStealthStep(step: number, t: number, stepDur: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.stemBase) return;
    const bass = BASS_COOL[step];
    if (bass > 0) {
      this.playSynthNote(ctx, this.stemBase, t, {
        freq: midiToHz(bass),
        dur: stepDur * 2.2,
        type: 'sine',
        gain: 0.36,
        filterHz: 340,
      });
    }
    const chord = RHODES_COOL[step];
    if (chord) {
      for (let i = 0; i < chord.length; i++) {
        this.playSynthNote(ctx, this.stemBase, t, {
          freq: midiToHz(chord[i]),
          dur: stepDur * 3.6,
          type: 'triangle',
          gain: 0.068,
          filterHz: 1100,
          attack: 0.02,
        });
      }
    }
    if (step % 2 === 0) {
      this.playNoisePerc(ctx, this.stemBase, t, {
        dur: 0.036,
        gain: step % 4 === 2 ? 0.095 : 0.05,
        filterType: 'highpass',
        filterHz: 7200,
        q: 1.0,
      });
    }
    const lead = LEAD_COOL[step];
    if (lead > 0 && this.stemRomance) {
      this.playSynthNote(ctx, this.stemBase, t, {
        freq: midiToHz(lead),
        dur: stepDur * 1.9,
        type: 'sine',
        gain: 0.095,
        filterHz: 2400,
        attack: 0.015,
      });
    }
    if (this.stemAlert && this.mix.alert > 0.05 && (step === 0 || step === 8)) {
      this.playKick(ctx, this.stemAlert, t, 0.28);
    }
  }

  private scheduleFunkHeistStep(step: number, t: number, stepDur: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.stemBase) return;
    const bass = BASS_FUNK[step];
    if (bass > 0) {
      this.playSynthNote(ctx, this.stemBase, t, {
        freq: midiToHz(bass),
        dur: stepDur * 1.1,
        type: 'sawtooth',
        gain: 0.16,
        filterHz: 680,
      });
    }
    const clav = CLAV_FUNK[step];
    if (clav > 0) {
      this.playSynthNote(ctx, this.stemBase, t, {
        freq: midiToHz(clav),
        dur: stepDur * 0.85,
        type: 'square',
        gain: 0.065,
        filterHz: 1950,
        attack: 0.005,
      });
    }
    if (step === 0 || step === 6 || step === 8 || step === 10) {
      this.playKick(ctx, this.stemBase, t, 0.3);
    }
    if (step === 4 || step === 12) {
      this.playNoisePerc(ctx, this.stemBase, t, {
        dur: 0.1,
        gain: 0.22,
        filterType: 'bandpass',
        filterHz: 1850,
        q: 1.3,
      });
    }
    if (step % 2 === 1) {
      this.playNoisePerc(ctx, this.stemBase, t, {
        dur: 0.04,
        gain: 0.08,
        filterType: 'highpass',
        filterHz: 7600,
        q: 1.0,
      });
    }
    const horn = HORN_FUNK[step];
    if (horn) {
      for (let i = 0; i < horn.length; i++) {
        this.playSynthNote(ctx, this.stemBase, t, {
          freq: midiToHz(horn[i]),
          dur: stepDur * 1.3,
          type: 'sawtooth',
          gain: 0.055,
          filterHz: 1450,
        });
      }
    }
  }

  private scheduleNoirStep(step: number, t: number, stepDur: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // --- STEM 1 (STEALTH BASE): Warm Upright Walking Double-Bass + Finger Snaps ---
    if (this.stemBase) {
      const bassNote = BASS_NOIR[step];
      if (bassNote > 0) {
        this.playSynthNote(ctx, this.stemBase, t, {
          freq: midiToHz(bassNote),
          dur: stepDur * 1.8,
          type: 'triangle',
          gain: 0.34,
          filterHz: 420,
        });
      }
      if (step === 4 || step === 12) {
        this.playNoisePerc(ctx, this.stemBase, t, {
          dur: 0.042,
          gain: 0.16,
          filterType: 'bandpass',
          filterHz: 2450,
          q: 3.5,
        });
      }
    }

    // --- STEM 2 (TENSION): Brushed Swing Ride Cymbal & Subtle Hi-Hat Pulse ---
    if (this.stemTension && this.mix.tension > 0.03) {
      if (step % 2 === 0 || step === 7 || step === 15) {
        const accent = step % 4 === 2 ? 0.11 : 0.065;
        this.playNoisePerc(ctx, this.stemTension, t, {
          dur: step % 4 === 2 ? 0.085 : 0.038,
          gain: accent,
          filterType: 'highpass',
          filterHz: 6800,
          q: 1.0,
        });
      }
    }

    // --- STEM 3 (ALERT / CHASE): Driving Kick/Snare + Staccato Noir Brass Stabs ---
    if (this.stemAlert && this.mix.alert > 0.03) {
      if (step === 0 || step === 6 || step === 8 || step === 14) {
        this.playKick(ctx, this.stemAlert, t, 0.32);
      }
      if (step === 4 || step === 12) {
        this.playNoisePerc(ctx, this.stemAlert, t, {
          dur: 0.11,
          gain: 0.22,
          filterType: 'bandpass',
          filterHz: 1700,
          q: 1.4,
        });
      }
      const chord = BRASS_NOIR[step];
      if (chord) {
        for (let ci = 0; ci < chord.length; ci++) {
          this.playSynthNote(ctx, this.stemAlert, t, {
            freq: midiToHz(chord[ci]),
            dur: stepDur * 1.4,
            type: 'sawtooth',
            gain: 0.052,
            filterHz: 1180,
          });
        }
      }
    }

    // --- STEM 4 (ROMANCE): Silky Jazz Saxophone Motif + Shimmering Celesta Bells ---
    if (this.stemRomance && this.mix.romance > 0.03) {
      const sax = SAX_NOIR[step];
      if (sax > 0) {
        this.playSynthNote(ctx, this.stemRomance, t, {
          freq: midiToHz(sax),
          dur: stepDur * 2.2,
          type: 'sawtooth',
          gain: 0.085,
          filterHz: 920,
          attack: 0.035,
        });
      }
      if (step === 0 || step === 6 || step === 10) {
        const bellMidi = step === 0 ? 74 : step === 6 ? 79 : 81;
        this.playSynthNote(ctx, this.stemRomance, t, {
          freq: midiToHz(bellMidi),
          dur: stepDur * 2.8,
          type: 'sine',
          gain: 0.095,
          filterHz: 4200,
          attack: 0.008,
        });
      }
    }

    // --- STEM 5 (CLIMAX / POSTBOX UNLOCKED / FEVER): Energetic Full-Band Brass Lead ---
    if (this.stemClimax && this.mix.climax > 0.03) {
      const lead = CLIMAX_NOIR[step];
      if (lead > 0) {
        this.playSynthNote(ctx, this.stemClimax, t, {
          freq: midiToHz(lead),
          dur: stepDur * 1.45,
          type: 'square',
          gain: 0.068,
          filterHz: 1650,
          attack: 0.01,
        });
      }
      if (step % 2 === 1) {
        this.playNoisePerc(ctx, this.stemClimax, t, {
          dur: 0.045,
          gain: 0.095,
          filterType: 'highpass',
          filterHz: 7500,
          q: 1.0,
        });
      }
    }
  }

  private playKick(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    gain: number,
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  private playSynthNote(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    o: {
      freq: number;
      dur: number;
      type: OscillatorType;
      gain: number;
      filterHz: number;
      attack?: number;
    },
  ): void {
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(o.filterHz, t);

    const atk = o.attack ?? 0.012;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.gain, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + o.dur + 0.03);
  }

  private playNoisePerc(
    ctx: AudioContext,
    dest: AudioNode,
    t: number,
    o: {
      dur: number;
      gain: number;
      filterType: BiquadFilterType;
      filterHz: number;
      q: number;
    },
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = o.filterType;
    filt.frequency.setValueAtTime(o.filterHz, t);
    filt.Q.setValueAtTime(o.q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + o.dur + 0.02);
  }
}

export const dynamicNoirBgm = new DynamicNoirBgmEngine();
