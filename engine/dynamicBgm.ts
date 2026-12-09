/**
 * Milestone 5 / Sprint 5.1 — State-Driven Multi-Layer Interactive Web Audio BGM Engine.
 *
 * Synthesizes an original 5-stem Midnight Noir Heist Jazz soundtrack in real time using
 * Web Audio lookahead scheduling, smoothly crossfading instrument stems to match gameplay:
 *   1. `stealth` (Base): Walking upright double-bass + crisp rhythmic finger snaps
 *   2. `tension` (Near NPCs / sneaking / wanted): Brushed jazz hi-hats & ride pulse
 *   3. `alert`   (Guard alert / chase): Punchy snare/kick drums + noir brass stabs
 *   4. `romance` (Charmed / rendezvous / secret spot): Silky sax melody + celesta bells
 *   5. `climax`  (Postbox unlocked / Fever / Carnival): Driving full-band heist brass + tempo lift!
 */

export interface BgmMixState {
  playing: boolean;
  muted: boolean;
  ducked: boolean;
  volume: number; // 0..1
  tempoScale: number; // e.g., 0.85..1.18
  tension: number; // 0..1
  alert: number; // 0..1
  romance: number; // 0..1
  climax: number; // 0..1
}

// D Dorian / D Minor Noir Heist Jazz 16-step bar loop (MIDI notes)
const BASS_LINE = [
  38, 0, 41, 0, 45, 0, 43, 0, // Dm7 walk
  45, 0, 48, 0, 45, 0, 41, 40, // walk back to D
];

const SAX_MELODY = [
  62, 0, 0, 65, 69, 0, 67, 0, // D4 -> F4 -> A4 -> G4
  0, 72, 69, 0, 65, 64, 62, 0, // C5 -> A4 -> F4 -> E4 -> D4
];

const BRASS_CHORDS: Array<number[] | null> = [
  [50, 53, 57, 60], null, null, [50, 53, 57, 60],
  null, null, [52, 55, 59, 62], null,
  [53, 57, 60, 64], null, null, null,
  [55, 58, 62, 65], null, [57, 60, 64, 67], null,
];

const CLIMAX_LEAD = [
  74, 0, 77, 0, 81, 79, 77, 0,
  84, 0, 81, 77, 79, 77, 74, 72,
];

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class DynamicNoirBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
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
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(ctx.destination);

    const mkStem = (initGain: number) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(initGain, ctx.currentTime);
      g.connect(master);
      return g;
    };

    this.ctx = ctx;
    this.masterGain = master;
    this.stemBase = mkStem(1.0);
    this.stemTension = mkStem(0.0);
    this.stemAlert = mkStem(0.0);
    this.stemRomance = mkStem(0.0);
    this.stemClimax = mkStem(0.0);

    // Pre-generate 0.25s reusable noise buffer for finger snaps, brushed hi-hats & snares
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
    this.mix = {...next};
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

    // Smoothly crossfade all 5 interactive instrument stems!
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

    const baseBpm =
      104 +
      this.mix.alert * 12 +
      this.mix.climax * 10 -
      (this.mix.romance > 0.5 && this.mix.alert < 0.2 ? 4 : 0);
    const effBpm = Math.max(82, Math.min(144, baseBpm * this.mix.tempoScale));
    const stepDur = 60 / effBpm / 4; // 16th-note step duration

    // Prevent catch-up burst after tab sleep
    if (this.nextNoteTime < ctx.currentTime - 0.2) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < ctx.currentTime + 0.14) {
      this.scheduleStep(this.stepIdx, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.stepIdx = (this.stepIdx + 1) % 16;
    }
  }

  private scheduleStep(step: number, t: number, stepDur: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // --- STEM 1 (STEALTH BASE): Warm Upright Walking Double-Bass + Finger Snaps ---
    if (this.stemBase) {
      const bassNote = BASS_LINE[step];
      if (bassNote > 0) {
        this.playSynthNote(ctx, this.stemBase, t, {
          freq: midiToHz(bassNote),
          dur: stepDur * 1.8,
          type: 'triangle',
          gain: 0.34,
          filterHz: 420,
        });
      }
      // Noir finger-snap on beats 2 & 4 (steps 4 and 12)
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
        // Punchy acoustic kick
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(g);
        g.connect(this.stemAlert);
        osc.start(t);
        osc.stop(t + 0.14);
      }
      if (step === 4 || step === 12) {
        // Crisp snare crack
        this.playNoisePerc(ctx, this.stemAlert, t, {
          dur: 0.11,
          gain: 0.22,
          filterType: 'bandpass',
          filterHz: 1700,
          q: 1.4,
        });
      }
      const chord = BRASS_CHORDS[step];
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
      const sax = SAX_MELODY[step];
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
      const lead = CLIMAX_LEAD[step];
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
