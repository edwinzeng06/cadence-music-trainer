export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
    this.compressor = null;
    this.timbre = 'piano';
    this.volume = 0.78;
    this.soundCues = true;
    this.token = 0;
    this.activeVoices = new Set();
    this.timers = new Set();
  }

  init() {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, ctx.currentTime);
      this.masterGain.connect(ctx.destination);

      let busTarget = this.masterGain;
      try {
        this.compressor = ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, ctx.currentTime);
        this.compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, ctx.currentTime);
        this.compressor.release.setValueAtTime(0.18, ctx.currentTime);
        this.compressor.connect(this.masterGain);
        busTarget = this.compressor;
      } catch (_) {
        this.compressor = null;
      }

      this.dryGain = ctx.createGain();
      this.dryGain.gain.setValueAtTime(0.84, ctx.currentTime);
      this.dryGain.connect(busTarget);

      try {
        this.wetGain = ctx.createGain();
        this.wetGain.gain.setValueAtTime(0.18, ctx.currentTime);
        this.convolver = ctx.createConvolver();
        this.convolver.buffer = this._createRoomImpulse(ctx, 1.15);
        this.convolver.connect(this.wetGain);
        this.wetGain.connect(busTarget);
      } catch (_) {
        this.convolver = null;
        this.wetGain = null;
      }

      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (_) {
      this.ctx = null;
      return null;
    }
  }

  _createRoomImpulse(ctx, durationSec) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8) * Math.exp(-t * 3.5);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    } catch (_) {}
  }

  setTimbre(t) {
    if (['piano', 'rhodes', 'guitar'].includes(t)) {
      this.timbre = t;
    }
  }

  setSoundCues(enabled) {
    this.soundCues = Boolean(enabled);
  }

  stopAll() {
    try {
      this.token++;
      for (const id of this.timers) {
        clearTimeout(id);
      }
      this.timers.clear();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      for (const voice of this.activeVoices) {
        try {
          voice.gain.gain.cancelScheduledValues(now);
          voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
          voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
          for (const osc of voice.oscs) {
            osc.stop(now + 0.045);
          }
        } catch (_) {}
      }
      this.activeVoices.clear();
    } catch (_) {}
  }

  _scheduleTimeout(fn, ms, token) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (token === this.token) {
        try { fn(); } catch (_) {}
      }
    }, ms);
    this.timers.add(id);
    return id;
  }

  playNote(midi, opts = {}) {
    try {
      const ctx = this.init();
      if (!ctx) return null;
      const {
        duration = 1.25,
        velocity = 0.72,
        delay = 0,
        timbre = this.timbre,
        token = this.token
      } = opts;
      if (token !== this.token) return null;

      const startTime = ctx.currentTime + Math.max(0, delay);
      const freq = midiToFreq(midi);
      const regFactor = Math.max(0.45, Math.min(1.4, (72 - midi) / 28 + 0.85));
      const decayTime = duration * regFactor;

      const voiceGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const oscs = [];

      if (timbre === 'rhodes') {
        filter.frequency.setValueAtTime(Math.min(4800, freq * 5.2), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2.1), startTime + 0.25);

        const g1 = ctx.createGain();
        g1.gain.value = 0.78;
        const o1 = ctx.createOscillator();
        o1.type = 'sine';
        o1.frequency.setValueAtTime(freq, startTime);
        o1.connect(g1);
        g1.connect(filter);

        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.24 * velocity, startTime);
        g2.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
        const o2 = ctx.createOscillator();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(freq * 4, startTime);
        o2.connect(g2);
        g2.connect(filter);

        const tremGain = ctx.createGain();
        tremGain.gain.value = 0.92;
        const lfo = ctx.createOscillator();
        const lfoDepth = ctx.createGain();
        lfo.frequency.value = 4.5;
        lfoDepth.gain.value = 0.08;
        lfo.connect(lfoDepth);
        lfoDepth.connect(tremGain.gain);

        filter.connect(tremGain);
        tremGain.connect(voiceGain);
        oscs.push(o1, o2, lfo);

        voiceGain.gain.setValueAtTime(0.0001, startTime);
        voiceGain.gain.linearRampToValueAtTime(0.32 * velocity, startTime + 0.008);
        voiceGain.gain.exponentialRampToValueAtTime(0.14 * velocity, startTime + 0.25);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + decayTime + 0.2);
      } else if (timbre === 'guitar') {
        filter.frequency.setValueAtTime(Math.min(5400, freq * 6.5), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.0), startTime + 0.35);

        const o1 = ctx.createOscillator();
        o1.type = 'triangle';
        o1.frequency.setValueAtTime(freq, startTime);
        const g1 = ctx.createGain();
        g1.gain.value = 0.72;
        o1.connect(g1);
        g1.connect(filter);

        const o2 = ctx.createOscillator();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(freq * 2, startTime);
        const g2 = ctx.createGain();
        g2.gain.value = 0.28;
        o2.connect(g2);
        g2.connect(filter);

        const o3 = ctx.createOscillator();
        o3.type = 'sine';
        o3.frequency.setValueAtTime(freq * 3, startTime);
        const g3 = ctx.createGain();
        g3.gain.setValueAtTime(0.14, startTime);
        g3.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);
        o3.connect(g3);
        g3.connect(filter);

        filter.connect(voiceGain);
        oscs.push(o1, o2, o3);

        voiceGain.gain.setValueAtTime(0.0001, startTime);
        voiceGain.gain.linearRampToValueAtTime(0.36 * velocity, startTime + 0.005);
        voiceGain.gain.exponentialRampToValueAtTime(0.12 * velocity, startTime + 0.28);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + decayTime + 0.15);
      } else {
        const brightness = Math.min(4400, freq * (3.2 + velocity * 3.0));
        filter.frequency.setValueAtTime(brightness, startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.65), startTime + Math.min(0.9, decayTime * 0.6));

        const harmonics = [
          { type: 'triangle', ratio: 1, detune: -2.2, gain: 0.62 },
          { type: 'sine', ratio: 1, detune: 2.2, gain: 0.44 },
          { type: 'sine', ratio: 2, detune: 0.8, gain: 0.22 },
          { type: 'sine', ratio: 3, detune: -1.1, gain: 0.08 }
        ];
        for (const h of harmonics) {
          const osc = ctx.createOscillator();
          const hg = ctx.createGain();
          osc.type = h.type;
          osc.frequency.setValueAtTime(freq * h.ratio, startTime);
          osc.detune.setValueAtTime(h.detune, startTime);
          hg.gain.value = h.gain;
          osc.connect(hg);
          hg.connect(filter);
          oscs.push(osc);
        }

        const thumpOsc = ctx.createOscillator();
        const thumpGain = ctx.createGain();
        thumpOsc.type = 'sine';
        thumpOsc.frequency.setValueAtTime(Math.min(260, freq * 0.5), startTime);
        thumpGain.gain.setValueAtTime(0.07 * velocity, startTime);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.032);
        thumpOsc.connect(thumpGain);
        thumpGain.connect(voiceGain);
        oscs.push(thumpOsc);

        filter.connect(voiceGain);

        voiceGain.gain.setValueAtTime(0.0001, startTime);
        voiceGain.gain.linearRampToValueAtTime(0.32 * velocity, startTime + 0.009);
        voiceGain.gain.exponentialRampToValueAtTime(0.16 * velocity, startTime + 0.14);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + decayTime + 0.25);
      }

      voiceGain.connect(this.dryGain || this.masterGain);
      if (this.convolver) {
        voiceGain.connect(this.convolver);
      }

      const stopAt = startTime + decayTime + 0.3;
      const voiceRecord = { gain: voiceGain, oscs };
      this.activeVoices.add(voiceRecord);

      for (const osc of oscs) {
        osc.start(startTime);
        osc.stop(stopAt);
      }

      const cleanupMs = Math.max(50, (stopAt - ctx.currentTime) * 1000 + 60);
      const cleanId = setTimeout(() => {
        this.activeVoices.delete(voiceRecord);
        this.timers.delete(cleanId);
      }, cleanupMs);
      this.timers.add(cleanId);

      return voiceRecord;
    } catch (_) {
      return null;
    }
  }

  playInterval(midi1, midi2, direction = 'ascending', opts = {}) {
    try {
      this.stopAll();
      const token = this.token;
      const { tempoGap = 0.56, onNote = null } = opts;

      if (direction === 'harmonic') {
        this.playNote(midi1, { duration: 1.5, velocity: 0.72, delay: 0, token });
        this.playNote(midi2, { duration: 1.5, velocity: 0.72, delay: 0.012, token });
        if (onNote) {
          onNote(midi1, 0);
          onNote(midi2, 0);
        }
        return;
      }

      this.playNote(midi1, { duration: 0.9, velocity: 0.74, delay: 0, token });
      if (onNote) onNote(midi1, 0);
      this.playNote(midi2, { duration: 1.25, velocity: 0.76, delay: tempoGap, token });
      if (onNote) {
        this._scheduleTimeout(() => onNote(midi2, 1), tempoGap * 1000, token);
      }
    } catch (_) {}
  }

  playChord(midis, opts = {}) {
    try {
      const {
        style = 'block',
        duration = 1.45,
        stopPrevious = true,
        onNote = null
      } = opts;
      if (stopPrevious) this.stopAll();
      const token = this.token;

      const sorted = midis.slice().sort((a, b) => a - b);
      const playBlock = (delayOffset = 0) => {
        sorted.forEach((m, i) => {
          const vel = i === 0 ? 0.68 : 0.62;
          this.playNote(m, { duration, velocity: vel, delay: delayOffset + i * 0.014, token });
        });
        if (onNote) {
          this._scheduleTimeout(() => onNote(sorted), delayOffset * 1000, token);
        }
      };

      const playArp = (delayOffset = 0) => {
        sorted.forEach((m, i) => {
          const d = delayOffset + i * 0.14;
          this.playNote(m, { duration: 1.05, velocity: 0.68, delay: d, token });
          if (onNote) {
            this._scheduleTimeout(() => onNote([m], i), d * 1000, token);
          }
        });
      };

      if (style === 'arpeggio') {
        playArp(0);
      } else if (style === 'both') {
        playBlock(0);
        playArp(0.95);
      } else {
        playBlock(0);
      }
    } catch (_) {}
  }

  playScaleCadenceAndTarget(cadenceChords, targetMidi, opts = {}) {
    try {
      this.stopAll();
      const token = this.token;
      const { onStep = null } = opts;

      const stepSec = 0.42;
      cadenceChords.forEach((chord, idx) => {
        const delay = idx * stepSec;
        const dur = idx === cadenceChords.length - 1 ? 0.85 : 0.45;
        chord.forEach((m, vi) => {
          this.playNote(m, { duration: dur, velocity: vi === 0 ? 0.62 : 0.52, delay, token });
        });
        if (onStep) {
          this._scheduleTimeout(() => onStep('cadence', idx), delay * 1000, token);
        }
      });

      const targetDelay = cadenceChords.length * stepSec + 0.45;
      this.playNote(targetMidi, { duration: 1.45, velocity: 0.82, delay: targetDelay, token });
      if (onStep) {
        this._scheduleTimeout(() => onStep('target', targetMidi), targetDelay * 1000, token);
      }
    } catch (_) {}
  }

  playResolution(pitches, opts = {}) {
    try {
      this.stopAll();
      const token = this.token;
      const { onNote = null } = opts;
      pitches.forEach((p, idx) => {
        const delay = idx * 0.34;
        const isLast = idx === pitches.length - 1;
        this.playNote(p.midi, { duration: isLast ? 1.2 : 0.48, velocity: isLast ? 0.76 : 0.68, delay, token });
        if (onNote) {
          this._scheduleTimeout(() => onNote(p, idx), delay * 1000, token);
        }
      });
    } catch (_) {}
  }

  playProgression(voicedChords, opts = {}) {
    try {
      this.stopAll();
      const token = this.token;
      const {
        bpm = 88,
        playTonicIntro = false,
        tonicMidis = null,
        loop = false,
        onChordStart = null,
        onComplete = null
      } = opts;

      const beatSec = 60 / Math.max(50, Math.min(160, bpm));
      const barSec = beatSec * 2;

      const schedulePass = (startDelay) => {
        let cursor = startDelay;
        if (playTonicIntro && voicedChords.length > 0) {
          const introMidis = tonicMidis || voicedChords[0].midis;
          introMidis.forEach((m, vi) => {
            this.playNote(m, { duration: barSec * 0.85, velocity: vi === 0 ? 0.62 : 0.52, delay: cursor, token });
          });
          if (onChordStart) {
            this._scheduleTimeout(() => onChordStart(-1), cursor * 1000, token);
          }
          cursor += barSec * 1.1;
        }

        voicedChords.forEach((ch, idx) => {
          const delay = cursor + idx * barSec;
          ch.midis.forEach((m, vi) => {
            const vel = vi === 0 ? 0.68 : 0.58;
            this.playNote(m, { duration: barSec * 0.95, velocity: vel, delay: delay + vi * 0.012, token });
          });
          if (onChordStart) {
            this._scheduleTimeout(() => onChordStart(idx, ch), delay * 1000, token);
          }
        });

        const endDelay = cursor + voicedChords.length * barSec;
        this._scheduleTimeout(() => {
          if (loop && token === this.token) {
            schedulePass(0.15);
          } else if (onComplete) {
            onComplete();
          }
        }, endDelay * 1000, token);
      };

      schedulePass(0);
    } catch (_) {}
  }

  playFeedbackTone(isCorrect) {
    try {
      if (!this.soundCues) return;
      const ctx = this.init();
      if (!ctx) return;
      const token = this.token;
      if (isCorrect) {
        this.playNote(76, { duration: 0.22, velocity: 0.26, delay: 0.01, timbre: 'rhodes', token });
        this.playNote(83, { duration: 0.34, velocity: 0.28, delay: 0.08, timbre: 'rhodes', token });
      } else {
        this.playNote(55, { duration: 0.28, velocity: 0.24, delay: 0.01, timbre: 'rhodes', token });
        this.playNote(54, { duration: 0.34, velocity: 0.22, delay: 0.1, timbre: 'rhodes', token });
      }
    } catch (_) {}
  }
}
