// Upbeat Tokyo City-Pop Funk, Brass Stabs & Authentic Hollow Celluloid Ping-Pong Rhythm Audio Engine!

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// 3 Joyful Escalating Ping-Pong Rhythm Matches (~40–44s each):
// Shot Types (each event defines exact physical 3D ball trajectory timing!):
//  - 'normal': Classic 1-2-SMACK! (Rival hits on serveBeat, bounces on +1, YOU smash on +2!)
//  - 'fast':   Blistering Speedball! (Whistle warning! Rival fires on serveBeat, bounces on +0.5, YOU counter on +1!)
//  - 'curve':  Banana-Curve Spin Shot! (side: -1 left | +1 right -> curves wide, SWIPE to return top-spin!)
//  - 'lob':    Sky-High Spotlight Lob -> METEOR SPIKE! (soars high for 3 beats -> SLAM DOWN for giant knockout!)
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

export const RALLY_TRACKS = [
  {
    id: 'club',
    name: 'CLUB RALLY',
    shortName: 'CLUB',
    bpm: 116,
    rootMidi: 57, // A City-Pop Funk (Am7 - Dm9 - G13 - Cmaj9!)
    totalBeats: 80,
    phase2Beat: 28,
    phase3Beat: 54,
    events: buildMatchEvents([
      // PHASE 1: CLASSIC 1-2-SMACK! WARMUP
      { serve: 4, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 8, type: 'normal', side: 0 },
      { serve: 12, type: 'normal', side: -0.6 },
      { serve: 16, type: 'normal', side: 0.6 },
      { serve: 20, type: 'curve', side: -1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 24, type: 'normal', side: 0 },
      // PHASE 2: FAST FIREBALLS & BANANA SPIN DUEL!
      { serve: 29, type: 'fast', side: 0, label: 'FAST BALL · COUNTER!' },
      { serve: 32, type: 'normal', side: 0.5 },
      { serve: 36, type: 'curve', side: 1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 40, type: 'fast', side: -0.5 },
      { serve: 43, type: 'normal', side: 0 },
      { serve: 47, type: 'lob', side: 0, label: 'SKY LOB · METEOR SPIKE!' },
      // PHASE 3: CHAMPIONSHIP FEVER RALLY!
      { serve: 54, type: 'normal', side: -0.5 },
      { serve: 58, type: 'fast', side: 0.5 },
      { serve: 61, type: 'curve', side: -1 },
      { serve: 65, type: 'fast', side: 0 },
      { serve: 68, type: 'curve', side: 1 },
      { serve: 73, type: 'lob', side: 0, label: 'FINAL METEOR SPIKE!' },
    ]),
  },
  {
    id: 'tokyo',
    name: 'TOKYO SPIN',
    shortName: 'SPIN',
    bpm: 124,
    rootMidi: 55, // G Funk
    totalBeats: 88,
    phase2Beat: 30,
    phase3Beat: 58,
    events: buildMatchEvents([
      { serve: 4, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 8, type: 'normal', side: 0.6 },
      { serve: 12, type: 'curve', side: -1, label: 'SWIPE · CURVE SPIN!' },
      { serve: 16, type: 'normal', side: 0 },
      { serve: 20, type: 'fast', side: 0, label: 'FAST BALL · COUNTER!' },
      { serve: 23, type: 'curve', side: 1 },
      { serve: 27, type: 'normal', side: -0.5 },
      // PHASE 2
      { serve: 31, type: 'fast', side: 0.5 },
      { serve: 34, type: 'fast', side: -0.5 },
      { serve: 38, type: 'curve', side: -1 },
      { serve: 42, type: 'normal', side: 0.4 },
      { serve: 46, type: 'lob', side: 0, label: 'SKY LOB · METEOR SPIKE!' },
      { serve: 52, type: 'curve', side: 1 },
      // PHASE 3
      { serve: 58, type: 'fast', side: 0 },
      { serve: 61, type: 'curve', side: -1 },
      { serve: 65, type: 'fast', side: 0.6 },
      { serve: 68, type: 'fast', side: -0.6 },
      { serve: 72, type: 'curve', side: 1 },
      { serve: 76, type: 'normal', side: 0 },
      { serve: 81, type: 'lob', side: 0, label: 'FINAL METEOR SPIKE!' },
    ]),
  },
  {
    id: 'final',
    name: 'GRAND FINAL',
    shortName: 'FINAL',
    bpm: 132,
    rootMidi: 60, // C City-Pop
    totalBeats: 96,
    phase2Beat: 32,
    phase3Beat: 64,
    events: buildMatchEvents([
      { serve: 4, type: 'normal', side: 0, label: 'TAP · SMASH!' },
      { serve: 8, type: 'fast', side: 0.5, label: 'FAST BALL!' },
      { serve: 11, type: 'curve', side: -1, label: 'SWIPE · CURVE!' },
      { serve: 15, type: 'normal', side: 0 },
      { serve: 19, type: 'fast', side: -0.5 },
      { serve: 22, type: 'curve', side: 1 },
      { serve: 26, type: 'lob', side: 0, label: 'METEOR SPIKE!' },
      // PHASE 2
      { serve: 33, type: 'fast', side: 0 },
      { serve: 36, type: 'fast', side: 0.6 },
      { serve: 39, type: 'curve', side: -1 },
      { serve: 43, type: 'normal', side: 0 },
      { serve: 47, type: 'fast', side: -0.5 },
      { serve: 50, type: 'curve', side: 1 },
      { serve: 54, type: 'lob', side: 0 },
      { serve: 60, type: 'fast', side: 0 },
      // PHASE 3
      { serve: 64, type: 'curve', side: -1 },
      { serve: 68, type: 'fast', side: 0.5 },
      { serve: 71, type: 'fast', side: -0.5 },
      { serve: 74, type: 'curve', side: 1 },
      { serve: 78, type: 'fast', side: 0 },
      { serve: 81, type: 'curve', side: -1 },
      { serve: 85, type: 'normal', side: 0 },
      { serve: 89, type: 'lob', side: 0, label: 'CHAMPIONSHIP SPIKE!' },
    ]),
  },
];

// Iconic Tokyo City-Pop "Royal Road" Progression (IVmaj7 - V7 - iii7 - vi7!)
const CITYPOP_CHORDS = [
  [5, 9, 12, 16], // Fmaj7
  [7, 11, 14, 17], // G7
  [4, 7, 11, 14], // Em7
  [9, 12, 16, 19], // Am7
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
      this.master.gain.value = this.muted ? 0 : 0.90;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4.0;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.68;
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1.0;

      this.musicBus.connect(comp);
      this.sfxBus.connect(comp);
      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.2);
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
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.90, this.ctx.currentTime, 0.02);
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
    this.startTime = this.ctx.currentTime + 0.06;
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
        this._scheduleCityPopStep(beatWhole, isOffbeat, stepTime, spb);
      }
      this.nextStepIndex++;
    }
  }

  _scheduleCityPopStep(beat, isOffbeat, time, spb) {
    const t = this.track;
    const barBeat = beat % 4;
    const barIdx = Math.floor(beat / 4);
    const root = t.rootMidi;
    const chord = CITYPOP_CHORDS[barIdx % CITYPOP_CHORDS.length];
    const inPhase2 = beat >= t.phase2Beat;
    const inPhase3 = beat >= t.phase3Beat;

    // 1. Punchy 70s Disco-Funk Kick (Four-on-the-floor!)
    if (!isOffbeat) {
      this._playKick(time, barBeat === 0 ? 0.38 : 0.30);
    }

    // 2. Crisp Funk Hand-Clap + Snare on 2 & 4
    if (!isOffbeat && (barBeat === 1 || barBeat === 3)) {
      this._playSnareClap(time, 0.22);
    }

    // 3. Silky Hi-Hat Offbeat Chick
    if (isOffbeat) {
      this._playHiHat(time, inPhase3 ? 0.12 : 0.08);
    }

    // 4. Bouncy Octave Slap Bass Line!
    const bNote = isOffbeat ? chord[0] + 12 : chord[0];
    if (!isOffbeat || barBeat === 1 || barBeat === 3 || inPhase2) {
      this._playSlapBass(time, midiToFreq(root - 12 + bNote), spb * 0.45, isOffbeat ? 0.20 : 0.28);
    }

    // 5. Lush Warm Rhodes Electric Piano Chords
    if ((!isOffbeat && barBeat === 0) || (isOffbeat && barBeat === 2 && inPhase2)) {
      chord.forEach((semi, idx) => {
        this._playRhodes(time + idx * 0.01, midiToFreq(root + semi), spb * 1.1, 0.075 + this.comboHeat * 0.02);
      });
    }

    // 6. Joyful Brass Funk Accent on Phase 3!
    if (inPhase3 && !isOffbeat && barBeat === 0) {
      [0, 4, 7].forEach((semi) => {
        this._playBrassStab(time, midiToFreq(root + 12 + chord[0] + semi), spb * 0.45, 0.055, this.musicBus);
      });
    }
  }

  _playKick(time, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.13);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.20);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  _playSnareClap(time, vol) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.14);
  }

  _playHiHat(time, vol) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.065);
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
    flt.frequency.setValueAtTime(1400, time);
    flt.frequency.exponentialRampToValueAtTime(380, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playRhodes(time, freq, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.03);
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
    flt.frequency.exponentialRampToValueAtTime(900, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(bus || this.sfxBus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  // ---- SIGNATURE AUTHENTIC HOLLOW PING-PONG ASMR FOLEY! ----

  // Authentic Dry Hollow Celluloid Ping-Pong "POCK!" (Rival Paddle Serve + Cue Signifier!)
  playRivalHit(type = 'normal') {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Crisp hollow ping-pong paddle knock
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.36, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.075);

    if (type === 'fast') {
      // Dramatic referee/anime high-speed zip warning!
      const zip = ctx.createOscillator();
      const zg = ctx.createGain();
      zip.type = 'triangle';
      zip.frequency.setValueAtTime(920, t);
      zip.frequency.exponentialRampToValueAtTime(2100, t + 0.14);
      zg.gain.setValueAtTime(0.24, t);
      zg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      zip.connect(zg);
      zg.connect(this.sfxBus);
      zip.start(t);
      zip.stop(t + 0.18);
    } else if (type === 'curve') {
      // Spinning air-slice swoosh!
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, t);
      bp.frequency.exponentialRampToValueAtTime(3400, t + 0.18);
      bp.Q.value = 3.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.24);
    } else if (type === 'lob') {
      // Ascending golden spotlight harp shimmer!
      [0, 4, 7, 12, 16].forEach((semi, i) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(midiToFreq(this.track.rootMidi + 12 + semi), t + i * 0.045);
        og.gain.setValueAtTime(0.16, t + i * 0.045);
        og.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.26);
        o.connect(og);
        og.connect(this.sfxBus);
        o.start(t + i * 0.045);
        o.stop(t + i * 0.045 + 0.28);
      });
    }
  }

  // Crisp Hollow Celluloid Table Bounce "TINK!" (Exact 1:1 rhythmic cue!)
  playTableBounce(playerSide = true) {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const f = playerSide ? 1480 : 1220;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.032);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(playerSide ? 0.34 : 0.24, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  // Player Return "SMACK!!" + Funk Brass Chord Accent!
  playPlayerSmash(type = 'normal', perfect = true) {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 1. Crisp wooden paddle SMACK!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(type === 'lob' ? 1150 : 960, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.065);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(perfect ? 0.42 : 0.28, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.11);

    // 2. Joyful City-Pop Brass Power Chord on Perfect / Curve / Meteor Spike!
    const root = this.track.rootMidi + 12;
    if (type === 'lob') {
      // MASSIVE METEOR SPIKE BOOM + GOLDEN BRASS FANFARE!
      this._playKick(t, 0.55);
      [0, 4, 7, 12, 16].forEach((semi, idx) => {
        this._playBrassStab(t + idx * 0.025, midiToFreq(root + semi), 0.55, 0.14, this.sfxBus);
      });
    } else if (perfect) {
      this._playBrassStab(t, midiToFreq(root + 12), 0.24, 0.12, this.sfxBus);
      this._playBrassStab(t + 0.015, midiToFreq(root + 16), 0.24, 0.10, this.sfxBus);
    }
  }

  playPhaseHorn() {
    this.ensureContext();
    const t = this.ctx.currentTime;
    const root = this.track.rootMidi + 12;
    [0, 4, 7, 12].forEach((semi, i) => {
      this._playBrassStab(t + i * 0.05, midiToFreq(root + semi), 0.38, 0.12, this.sfxBus);
    });
  }

  playMiss() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    // Comical net-cord thud + descending trombone slide
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, t);
    osc.frequency.exponentialRampToValueAtTime(145, t + 0.22);
    g.gain.setValueAtTime(0.20, t);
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
        this._playBrassStab(t + i * 0.065, midiToFreq(root + semi), 0.72, 0.14, this.sfxBus);
      });
    } else {
      this.playMiss();
    }
  }
}
