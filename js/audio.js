// Catchy Tokyo City-Pop Funk Synth Band, Authentic Dual-Resonance Celluloid Ping-Pong Foley & Dense Arcade Rally Charts!

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Shot Timing Engine (exact beat-locked physical arcs!):
//  - 'normal': Classic 1-2-SMACK! (serve -> +1 bounce -> +2 hit)
//  - 'fast':   Blistering Speed Volley! (serve -> +0.5 bounce -> +1 hit)
//  - 'curve':  Banana-Curve Spin Shot! (serve -> +1 bounce -> +2 swipe!)
//  - 'lob':    Sky-High Spotlight Lob -> METEOR SPIKE! (serve -> +1.5 bounce -> +3 SLAM!)
function buildMatchEvents(pattern) {
  return pattern.map((p) => {
    const durToBounce = p.type === 'fast' ? 0.5 : (p.type === 'lob' ? 1.5 : 1.0);
    const durToHit = p.type === 'fast' ? 1.0 : (p.type === 'lob' ? 3.0 : 2.0);
    return {
      serveBeat: p.serve,
      bounceBeat: p.serve + durToBounce,
      hitBeat: p.serve + durToHit,
      type: p.type,
      side: p.side || 0,
      label: p.label || '',
    };
  });
}

// Dense, continuous Rhythm-Heaven-style back-and-forth volleys (~36-38s crisp replayable matches, ZERO dead waiting!)
export const RALLY_TRACKS = [
  {
    id: 'club',
    name: 'CLUB RALLY',
    shortName: 'CLUB',
    bpm: 116,
    rootMidi: 57, // A City-Pop Funk
    totalBeats: 72,
    phase2Beat: 24,
    phase3Beat: 48,
    events: buildMatchEvents([
      // SET I: INSTANT GROOVE 1-2-SMACK! (First serve on beat 2 -> zero dead intro!)
      { serve: 2, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 5, type: 'normal', side: 0 },
      { serve: 8, type: 'normal', side: -0.55 },
      { serve: 11, type: 'normal', side: 0.55 },
      { serve: 14, type: 'curve', side: -1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 17, type: 'normal', side: 0.45 },
      { serve: 20, type: 'curve', side: 1 },
      // SET II: FIREBALL VOLLEYS & SKY LOB!
      { serve: 24, type: 'fast', side: 0, label: 'FAST BALL · COUNTER!' },
      { serve: 26, type: 'fast', side: -0.45 },
      { serve: 28, type: 'normal', side: 0.55 },
      { serve: 31, type: 'curve', side: -1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 34, type: 'fast', side: 0.45 },
      { serve: 36, type: 'normal', side: -0.45 },
      { serve: 39, type: 'curve', side: 1 },
      { serve: 42, type: 'lob', side: 0, label: 'SKY LOB · METEOR SPIKE!' },
      // SET III: CHAMPIONSHIP FEVER RALLY!
      { serve: 48, type: 'fast', side: 0 },
      { serve: 50, type: 'fast', side: 0.5 },
      { serve: 52, type: 'curve', side: -1 },
      { serve: 55, type: 'fast', side: -0.5 },
      { serve: 57, type: 'fast', side: 0.5 },
      { serve: 59, type: 'curve', side: 1 },
      { serve: 62, type: 'normal', side: 0 },
      { serve: 65, type: 'lob', side: 0, label: 'FINAL METEOR SPIKE!' },
    ]),
  },
  {
    id: 'tokyo',
    name: 'TOKYO SPIN',
    shortName: 'SPIN',
    bpm: 124,
    rootMidi: 55, // G Funk
    totalBeats: 76,
    phase2Beat: 26,
    phase3Beat: 52,
    events: buildMatchEvents([
      { serve: 2, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 5, type: 'normal', side: 0.55 },
      { serve: 8, type: 'curve', side: -1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 11, type: 'normal', side: 0 },
      { serve: 14, type: 'fast', side: 0.45, label: 'FAST BALL · COUNTER!' },
      { serve: 16, type: 'fast', side: -0.45 },
      { serve: 18, type: 'curve', side: 1 },
      { serve: 21, type: 'normal', side: -0.5 },
      // SET II
      { serve: 26, type: 'fast', side: 0 },
      { serve: 28, type: 'fast', side: 0.5 },
      { serve: 30, type: 'curve', side: -1 },
      { serve: 33, type: 'curve', side: 1 },
      { serve: 36, type: 'fast', side: -0.5 },
      { serve: 38, type: 'fast', side: 0.5 },
      { serve: 40, type: 'normal', side: 0 },
      { serve: 43, type: 'lob', side: 0, label: 'SKY LOB · METEOR SPIKE!' },
      { serve: 48, type: 'curve', side: -1 },
      // SET III
      { serve: 52, type: 'fast', side: 0.5 },
      { serve: 54, type: 'fast', side: -0.5 },
      { serve: 56, type: 'fast', side: 0 },
      { serve: 58, type: 'curve', side: 1 },
      { serve: 61, type: 'curve', side: -1 },
      { serve: 64, type: 'fast', side: 0.45 },
      { serve: 66, type: 'fast', side: -0.45 },
      { serve: 69, type: 'lob', side: 0, label: 'FINAL METEOR SPIKE!' },
    ]),
  },
  {
    id: 'final',
    name: 'GRAND FINAL',
    shortName: 'FINAL',
    bpm: 132,
    rootMidi: 60, // C City-Pop
    totalBeats: 82,
    phase2Beat: 28,
    phase3Beat: 56,
    events: buildMatchEvents([
      { serve: 2, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 5, type: 'fast', side: 0.5, label: 'FAST BALL!' },
      { serve: 7, type: 'fast', side: -0.5 },
      { serve: 9, type: 'curve', side: -1, label: 'SWIPE · CURVE!' },
      { serve: 12, type: 'curve', side: 1 },
      { serve: 15, type: 'fast', side: 0 },
      { serve: 17, type: 'fast', side: 0.5 },
      { serve: 19, type: 'normal', side: -0.5 },
      { serve: 22, type: 'lob', side: 0, label: 'METEOR SPIKE!' },
      // SET II
      { serve: 28, type: 'fast', side: 0 },
      { serve: 30, type: 'fast', side: -0.5 },
      { serve: 32, type: 'fast', side: 0.5 },
      { serve: 34, type: 'curve', side: -1 },
      { serve: 37, type: 'fast', side: 0 },
      { serve: 39, type: 'curve', side: 1 },
      { serve: 42, type: 'fast', side: -0.5 },
      { serve: 44, type: 'fast', side: 0.5 },
      { serve: 46, type: 'normal', side: 0 },
      { serve: 49, type: 'lob', side: 0, label: 'SKY LOB · METEOR SPIKE!' },
      // SET III
      { serve: 56, type: 'curve', side: -1 },
      { serve: 59, type: 'fast', side: 0.5 },
      { serve: 61, type: 'fast', side: -0.5 },
      { serve: 63, type: 'curve', side: 1 },
      { serve: 66, type: 'fast', side: 0 },
      { serve: 68, type: 'fast', side: 0.55 },
      { serve: 70, type: 'fast', side: -0.55 },
      { serve: 72, type: 'curve', side: -1 },
      { serve: 75, type: 'lob', side: 0, label: 'CHAMPIONSHIP SPIKE!' },
    ]),
  },
];

// Iconic Tokyo City-Pop "Royal Road" Progression (IVmaj7 - V7 - iii7 - vi7!)
const CITYPOP_CHORDS = [
  [5, 9, 12, 16],  // Fmaj7
  [7, 11, 14, 17], // G7
  [4, 7, 11, 14],  // Em7
  [9, 12, 16, 19], // Am7
];

// Catchy 32-eighth-note (4-bar) bright City-Pop melody hook (semitones above root + 12, null = rest)
const LEAD_HOOK = [
  16, null, 14, 12, null, 14, 16, null,
  19, null, 17, 14, null, 12, 14, null,
  16, null, 14, 11, null, 12, 14, 16,
  12, null, 9, 12, 16, null, 19, null,
];

export class RallyAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuf = null;
    this.muted = false;

    this.trackIndex = 0;
    this.track = RALLY_TRACKS[0];
    this.playing = false;
    this.startTime = 0;
    this.nextStepIndex = 0;
    this.comboHeat = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -11;
      comp.knee.value = 16;
      comp.ratio.value = 3.8;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.66;
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1.04;

      this.musicBus.connect(comp);
      this.sfxBus.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.4);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  selectTrack(idx) {
    this.trackIndex = ((idx % RALLY_TRACKS.length) + RALLY_TRACKS.length) % RALLY_TRACKS.length;
    this.track = RALLY_TRACKS[this.trackIndex];
  }

  startTrack(idx = this.trackIndex) {
    this.ensureContext();
    this.selectTrack(idx);
    this.playing = true;
    this.startTime = this.ctx.currentTime + 0.05;
    this.nextStepIndex = 0;
    this.comboHeat = 0;
  }

  stopTrack() {
    this.playing = false;
  }

  getBeat() {
    if (!this.playing || !this.ctx) return 0;
    const elapsed = Math.max(0, this.ctx.currentTime - this.startTime);
    return elapsed * (this.track.bpm / 60);
  }

  update(comboHeat = 0) {
    if (!this.playing || !this.ctx) return;
    this.comboHeat = comboHeat;
    const spb = 60 / this.track.bpm;
    const lookahead = 0.14;
    const now = this.ctx.currentTime;

    while (true) {
      const beatWhole = Math.floor(this.nextStepIndex / 2);
      const isOffbeat = this.nextStepIndex % 2 === 1;
      const stepBeat = beatWhole + (isOffbeat ? 0.5 : 0.0);
      if (stepBeat > this.track.totalBeats + 1) break;
      const stepTime = this.startTime + stepBeat * spb;
      if (stepTime > now + lookahead) break;
      if (stepTime >= now - 0.03) {
        this._scheduleCityPopStep(this.nextStepIndex, beatWhole, isOffbeat, stepTime, spb);
      }
      this.nextStepIndex++;
    }
  }

  _scheduleCityPopStep(stepIdx, beat, isOffbeat, time, spb) {
    const t = this.track;
    const barBeat = beat % 4;
    const barIdx = Math.floor(beat / 4);
    const root = t.rootMidi;
    const chord = CITYPOP_CHORDS[barIdx % CITYPOP_CHORDS.length];
    const inPhase2 = beat >= t.phase2Beat;
    const inPhase3 = beat >= t.phase3Beat;

    // 0. Crisp Studio Wood-Block Count-In on Beats 0 & 1 so players lock straight into the exact BPM!
    if (!isOffbeat && beat < 2) {
      this._playWoodTick(time, beat === 0 ? 780 : 1040, 0.24);
    }

    // 1. Punchy 70s Disco-Funk Four-on-the-Floor Kick
    if (!isOffbeat) {
      this._playKick(time, barBeat === 0 ? 0.36 : 0.28);
    }

    // 2. Crisp Hand-Clap + Snare on 2 & 4
    if (!isOffbeat && (barBeat === 1 || barBeat === 3)) {
      this._playSnareClap(time, 0.22);
    }

    // 3. Silky Offbeat Hi-Hat + Open Hat Shimmer in Phase 3
    if (isOffbeat) {
      this._playHiHat(time, inPhase3 ? 0.11 : 0.075, inPhase3 && barBeat === 3);
    }

    // 4. Funky Octave Slap Bass Line!
    const bNote = isOffbeat ? chord[0] + 12 : chord[0];
    if (!isOffbeat || barBeat === 1 || barBeat === 3 || inPhase2) {
      this._playSlapBass(time, midiToFreq(root - 12 + bNote), spb * 0.44, isOffbeat ? 0.18 : 0.26);
    }

    // 5. Lush Detuned Warm Rhodes Chords + Syncopated Wah-Guitar Offbeat Chops!
    if ((!isOffbeat && barBeat === 0) || (isOffbeat && barBeat === 2)) {
      chord.forEach((semi, idx) => {
        this._playRhodes(time + idx * 0.008, midiToFreq(root + semi), spb * 0.98, 0.052 + this.comboHeat * 0.016);
      });
    }
    if (isOffbeat && (barBeat === 1 || barBeat === 3)) {
      this._playFunkGuitarChop(time, midiToFreq(root + chord[2]), spb * 0.22, inPhase2 ? 0.072 : 0.05);
    }

    // 6. Catchy Bright Tokyo City-Pop Twin-Osc Lead Melody Hook!
    const hookSemi = LEAD_HOOK[stepIdx % LEAD_HOOK.length];
    if (hookSemi !== null && beat >= 2) {
      const lift = inPhase3 ? 12 : 0;
      const vol = 0.056 + (inPhase2 ? 0.014 : 0) + this.comboHeat * 0.018;
      this._playSynthLead(time, midiToFreq(root + hookSemi + lift), spb * 0.44, vol);
    }

    // 7. FEVER Sparkling Bell Arpeggio when Rally Streak >= 5!
    if (this.comboHeat >= 0.48 && beat >= 4) {
      const arpSemi = chord[stepIdx % chord.length] + 24;
      this._playRhodes(time, midiToFreq(root + arpSemi), spb * 0.26, 0.032 * this.comboHeat);
    }

    // 8. Joyful Funk Brass Accent Stabs in Phase 2 & 3!
    if ((inPhase3 && !isOffbeat && barBeat === 0) || (inPhase2 && isOffbeat && barBeat === 3)) {
      [0, 4, 7].forEach((semi) => {
        this._playBrassStab(time, midiToFreq(root + 12 + chord[0] + semi), spb * 0.40, 0.050, this.musicBus);
      });
    }
  }

  _playKick(time, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.12);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  _playSnareClap(time, vol) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.13);
  }

  _playHiHat(time, vol, open = false) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = ctx.createGain();
    const dur = open ? 0.14 : 0.052;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _playSlapBass(time, freq, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.03, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.02);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1450, time);
    flt.frequency.exponentialRampToValueAtTime(360, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playWoodTick(time, freq, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.032);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(time);
    osc.stop(time + 0.052);
  }

  playSelectClick() {
    this.ensureContext();
    this._playWoodTick(this.ctx.currentTime, 1180, 0.16);
  }

  _playRhodes(time, freq, dur, vol) {
    const ctx = this.ctx;
    // Lush warm twin-oscillator chorus Rhodes Electric Piano!
    [1.0, 1.003].forEach((det) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * det, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.62, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    });
  }

  _playFunkGuitarChop(time, freq, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, time);
    bp.frequency.exponentialRampToValueAtTime(2400, time + 0.06);
    bp.Q.value = 2.6;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _playSynthLead(time, freq, dur, vol) {
    const ctx = this.ctx;
    [1.0, 1.004].forEach((det) => {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * det, time);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3800, time);
      flt.frequency.exponentialRampToValueAtTime(1450, time + dur);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.62, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + dur + 0.025);
    });
  }

  _playBrassStab(time, freq, dur, vol, bus = null) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2600, time);
    flt.frequency.exponentialRampToValueAtTime(920, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(bus || this.sfxBus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  // ---- AUTHENTIC DUAL-RESONANCE HOLLOW CELLULOID PING-PONG FOLEY & STADIUM CHEER ----

  _playHollowCelluloidPing(time, f1, f2, vol, decay = 0.045) {
    const ctx = this.ctx;
    [
      { f: f1, a: vol },
      { f: f2, a: vol * 0.45 },
    ].forEach(({ f, a }) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, time);
      o.frequency.exponentialRampToValueAtTime(f * 0.78, time + decay);
      g.gain.setValueAtTime(0.0005, time);
      g.gain.linearRampToValueAtTime(a, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, time + decay + 0.015);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start(time);
      o.stop(time + decay + 0.025);
    });
  }

  playCrowdCheer(intensity = 0.22, dur = 0.42) {
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, t);
    bp.frequency.linearRampToValueAtTime(1900, t + dur * 0.5);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(intensity, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.04);
  }

  // Rival Paddle Serve "POCK!" + Distinctive Shot Audio Cue!
  playRivalHit(type = 'normal') {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this._playHollowCelluloidPing(t, 820, 2150, 0.36, 0.055);

    if (type === 'fast') {
      const zip = ctx.createOscillator();
      const zg = ctx.createGain();
      zip.type = 'triangle';
      zip.frequency.setValueAtTime(980, t);
      zip.frequency.exponentialRampToValueAtTime(2350, t + 0.13);
      zg.gain.setValueAtTime(0.24, t);
      zg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      zip.connect(zg);
      zg.connect(this.sfxBus);
      zip.start(t);
      zip.stop(t + 0.17);
    } else if (type === 'curve') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.frequency.exponentialRampToValueAtTime(3600, t + 0.18);
      bp.Q.value = 3.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.25, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.24);
    } else if (type === 'lob') {
      [0, 4, 7, 12, 16, 19].forEach((semi, i) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(midiToFreq(this.track.rootMidi + 12 + semi), t + i * 0.042);
        og.gain.setValueAtTime(0.16, t + i * 0.042);
        og.gain.exponentialRampToValueAtTime(0.001, t + i * 0.042 + 0.28);
        o.connect(og);
        og.connect(this.sfxBus);
        o.start(t + i * 0.042);
        o.stop(t + i * 0.042 + 0.30);
      });
    }
  }

  // Crisp Celluloid Table Bounce "TINK!"
  playTableBounce(playerSide = true) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    this._playHollowCelluloidPing(t, playerSide ? 1480 : 1240, playerSide ? 3120 : 2620, playerSide ? 0.36 : 0.22, 0.036);
  }

  // Player Return "SMACK!!" + Harmonic Sparkle + Crowd Cheer!
  playPlayerSmash(type = 'normal', perfect = true, streak = 1) {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 1. Crisp wooden blade crack + hollow celluloid pop!
    this._playHollowCelluloidPing(t, type === 'lob' ? 1180 : 980, 2550, perfect ? 0.44 : 0.30, 0.062);

    // 2. Joyful City-Pop Brass Power Chord + Rising Streak Sparkle!
    const root = this.track.rootMidi + 12;
    const penta = [0, 2, 4, 7, 9, 12, 14, 16];
    const sparkleSemi = penta[Math.min(penta.length - 1, Math.max(0, streak - 1))];
    if (type === 'lob') {
      this._playKick(t, 0.56);
      [0, 4, 7, 12, 16].forEach((semi, idx) => {
        this._playBrassStab(t + idx * 0.022, midiToFreq(root + semi), 0.56, 0.14, this.sfxBus);
      });
      this.playCrowdCheer(0.28, 0.65);
    } else if (perfect) {
      this._playBrassStab(t, midiToFreq(root + sparkleSemi), 0.22, 0.11, this.sfxBus);
      this._playBrassStab(t + 0.015, midiToFreq(root + sparkleSemi + 4), 0.22, 0.09, this.sfxBus);
      if (streak >= 4 || type === 'fast') {
        this.playCrowdCheer(0.16, 0.34);
      }
    }
  }

  playPhaseHorn() {
    this.ensureContext();
    const t = this.ctx.currentTime;
    const root = this.track.rootMidi + 12;
    [0, 4, 7, 12].forEach((semi, i) => {
      this._playBrassStab(t + i * 0.045, midiToFreq(root + semi), 0.38, 0.12, this.sfxBus);
    });
    this.playCrowdCheer(0.22, 0.55);
  }

  playMiss() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.22);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  playEndingFanfare(victory = true) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    const root = this.track.rootMidi + 12;
    if (victory) {
      [0, 4, 7, 11, 12, 16].forEach((semi, i) => {
        this._playBrassStab(t + i * 0.06, midiToFreq(root + semi), 0.72, 0.14, this.sfxBus);
      });
      this.playCrowdCheer(0.30, 0.95);
    } else {
      this.playMiss();
    }
  }
}
