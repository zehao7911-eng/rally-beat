import * as THREE from '../vendor/three.module.min.js';
import { createRallyTextures } from './textures.js';
import { RALLY_TRACKS, RallyAudio } from './audio.js';
import { RallyPostFX } from './postfx.js';
import { RallyArenaScene } from './arena.js';

const IS_MOBILE = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 520;
const MAX_DPR = IS_MOBILE ? 1.25 : 1.5;

const stageEl = document.getElementById('portrait-stage');
const webglCanvas = document.getElementById('webgl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const hudScoreEl = document.getElementById('hud-score');
const hudSetEl = document.getElementById('hud-set');
const hudRallyPtsEl = document.getElementById('hud-rally-pts');
const hudBarFillEl = document.getElementById('hud-bar-fill');
const btnSoundEl = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');

const hudStreakEl = document.getElementById('hud-streak');
const streakNumEl = document.getElementById('streak-num');
const streakMultEl = document.getElementById('streak-mult');

const cueBannerEl = document.getElementById('cue-banner');
const cueIconEl = document.getElementById('cue-icon');
const cueTextEl = document.getElementById('cue-text');
const judgePopEl = document.getElementById('judge-pop');
const phaseToastEl = document.getElementById('phase-toast');

const trackPillEls = Array.from(document.querySelectorAll('.track-pill'));
const btnStartEl = document.getElementById('btn-start');
const padSmashEl = document.getElementById('pad-smash');
const padCurveEl = document.getElementById('pad-curve');
const padSmashFill = padSmashEl.querySelector('.pad-fill');
const padCurveFill = padCurveEl.querySelector('.pad-fill');

const revealRankEl = document.getElementById('reveal-rank');
const revealHeadingEl = document.getElementById('reveal-heading');
const revealSubEl = document.getElementById('reveal-sub');
const statScoreEl = document.getElementById('stat-score');
const statHitsEl = document.getElementById('stat-hits');
const statStreakEl = document.getElementById('stat-streak');
const btnReplayEl = document.getElementById('btn-replay');
const btnNextEl = document.getElementById('btn-next');

// Renderer setup
const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: !IS_MOBILE,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const textures = createRallyTextures(renderer);
const audio = new RallyAudio();
const arena = new RallyArenaScene(renderer, textures);
const postFX = new RallyPostFX(renderer, 390, 844);

// Declare adaptiveReduced BEFORE handleResize()!
let adaptiveReduced = false;
let stageW = 390;
let stageH = 844;
let frameCount = 0;

function handleResize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(280, Math.floor(rect.width));
  stageH = Math.max(440, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, adaptiveReduced ? 1.15 : MAX_DPR);

  renderer.setPixelRatio(dpr);
  renderer.setSize(stageW, stageH, false);
  postFX.resize(Math.floor(stageW * dpr), Math.floor(stageH * dpr));
  arena.updateCameraAspect(stageW / stageH);

  fxCanvas.width = Math.floor(stageW * dpr);
  fxCanvas.height = Math.floor(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', handleResize);
handleResize();

// =========================================================================
// RALLY MATCH STATE & TIMING ENGINE
// =========================================================================
let state = 'ready'; // 'ready' | 'play' | 'reveal'
let trackIndex = 0;
let events = [];
let eventIdx = 0;
let score = 0;
let streak = 0;
let maxStreak = 0;
let hits = 0;
let perfectHits = 0;
let misses = 0;
let currentPhase = 1;
let lastWholeBeat = -1;
let judgeTimer = 0;
let toastTimer = 0;
let streakPopTimer = 0;
let hitstopTimer = 0;
let flashAlpha = 0;
let flashColor = '255, 240, 180';
let prevReturn = null;

// Pointer Swipe & 2D FX
let pointerDown = false;
let pointerStartX = 0;
let pointerStartY = 0;
let swipeConsumed = false;
const slashPoints = [];
const burstRings = [];
const fxSparks = [];
const floatingPts = [];

function setBodyState(next) {
  state = next;
  document.body.className = `state-${next}`;
}

function selectTrack(idx) {
  trackIndex = ((idx % RALLY_TRACKS.length) + RALLY_TRACKS.length) % RALLY_TRACKS.length;
  audio.selectTrack(trackIndex);
  trackPillEls.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.track) === trackIndex);
  });
}

function showJudge(text, kind) {
  judgePopEl.textContent = text;
  judgePopEl.className = `show ${kind}`;
  judgeTimer = 0.58;
}

function showPhaseToast(text) {
  phaseToastEl.textContent = text;
  phaseToastEl.classList.add('show');
  toastTimer = 1.6;
}

function triggerFlash(rgb, alpha) {
  flashColor = rgb;
  flashAlpha = Math.max(flashAlpha, alpha);
}

function updateScoreUI() {
  hudScoreEl.textContent = score.toLocaleString();
  hudRallyPtsEl.textContent = `${hits}-${misses}`;
  arena.updateScoreboard(hits, misses, currentPhase === 3 ? 'MATCH POINT!' : 'CLUB RALLY · LIVE');
  const mult = Math.min(4, 1 + Math.floor(streak / 4));
  if (streak >= 2) {
    streakNumEl.textContent = String(streak);
    streakMultEl.textContent = `x${mult}`;
    hudStreakEl.classList.add('show');
  } else {
    hudStreakEl.classList.remove('show');
  }
}

function getShotLabel(ev) {
  if (ev.label) return ev.label;
  if (ev.type === 'fast') return 'FAST BALL · TAP!';
  if (ev.type === 'curve') return 'SWIPE · CURVE SPIN!';
  if (ev.type === 'lob') return 'TAP · METEOR SPIKE!';
  return 'TAP · SMASH!';
}

function startMatch(idx = trackIndex) {
  selectTrack(idx);
  const track = RALLY_TRACKS[trackIndex];
  events = track.events.map((ev) => ({
    ...ev,
    served: false,
    bounced: false,
    resolved: false,
  }));
  eventIdx = 0;
  score = 0;
  streak = 0;
  maxStreak = 0;
  hits = 0;
  perfectHits = 0;
  misses = 0;
  currentPhase = 1;
  lastWholeBeat = -1;
  judgeTimer = 0;
  toastTimer = 0;
  hitstopTimer = 0;
  prevReturn = null;

  judgePopEl.className = '';
  phaseToastEl.classList.remove('show');
  cueBannerEl.className = '';
  hudSetEl.textContent = 'SET I · WARMUP';
  hudBarFillEl.style.width = '0%';

  arena.resetForTrack();
  audio.startTrack(trackIndex);
  setBodyState('play');
  updateScoreUI();
}

function advanceEventIdx() {
  while (eventIdx < events.length && events[eventIdx].resolved) {
    eventIdx++;
  }
}

function registerHit(ev, quality, beat) {
  ev.resolved = true;
  const isPerfect = quality === 'perfect';
  hits++;
  if (isPerfect) perfectHits++;
  streak++;
  if (streak > maxStreak) maxStreak = streak;
  streakPopTimer = 0.20;
  hudStreakEl.classList.add('pop');

  const mult = Math.min(4, 1 + Math.floor(streak / 4));
  const basePts = ev.type === 'lob' ? 650 : (ev.type === 'fast' ? 420 : (ev.type === 'curve' ? 360 : 280));
  const gained = Math.round((isPerfect ? basePts : basePts * 0.68) * mult);
  score += gained;
  updateScoreUI();

  // Compute blazing return trajectory back to the Rival Paddle right on the next serveBeat!
  const nextEv = events[eventIdx + 1];
  const endBeat = nextEv ? nextEv.serveBeat : beat + 1.5;
  prevReturn = {
    startBeat: beat,
    endBeat: Math.max(beat + 0.5, endBeat),
    startX: (ev.side || 0) * 0.96,
    targetX: nextEv ? (nextEv.side || 0) * 0.45 : 0,
    type: ev.type,
    bouncedRival: false,
  };

  const p = arena.projectToScreen(arena.ballPos);
  const fxX = THREE.MathUtils.clamp(p.nx * stageW, 60, stageW - 60);
  const fxY = THREE.MathUtils.clamp(p.ny * stageH, 120, stageH - 120);

  if (ev.type === 'lob') {
    hitstopTimer = 0.062;
    triggerFlash('255, 244, 172', 0.24);
    showJudge('★ METEOR SPIKE! ★', 'perfect');
    addBurstRing(fxX, fxY, '#fff29c');
    spawn2DSparks(fxX, fxY, 24, '#ffe880');
    spawnFloatingPts(fxX, fxY - 24, `+${gained} ★`, '#fff29c');
  } else if (ev.type === 'fast') {
    hitstopTimer = isPerfect ? 0.042 : 0.02;
    triggerFlash('255, 168, 92', 0.16);
    showJudge(isPerfect ? '⚡ COUNTER SMASH!' : 'GOOD COUNTER', isPerfect ? 'perfect' : 'good');
    addBurstRing(fxX, fxY, '#ff9852');
    spawn2DSparks(fxX, fxY, 18, '#ffae54');
    spawnFloatingPts(fxX, fxY - 22, `+${gained}`, '#ffcf78');
  } else if (ev.type === 'curve') {
    hitstopTimer = isPerfect ? 0.034 : 0.015;
    triggerFlash('126, 232, 255', 0.14);
    showJudge(isPerfect ? '⇄ TOP-SPIN CURVE!' : 'CLEAN SPIN', isPerfect ? 'perfect' : 'good');
    addBurstRing(fxX, fxY, '#7ceeff');
    spawn2DSparks(fxX, fxY, 16, '#8cf2ff');
    spawnFloatingPts(fxX, fxY - 22, `+${gained}`, '#a8f6ff');
  } else {
    if (isPerfect) {
      hitstopTimer = 0.032;
      triggerFlash('255, 242, 198', 0.12);
    }
    showJudge(isPerfect ? 'PERFECT SMASH!' : 'GOOD RETURN', isPerfect ? 'perfect' : 'good');
    addBurstRing(fxX, fxY, '#ffe47a');
    spawn2DSparks(fxX, fxY, isPerfect ? 14 : 8, '#ffe278');
    spawnFloatingPts(fxX, fxY - 20, `+${gained}`, isPerfect ? '#ffe98a' : '#b8f6a8');
  }

  audio.playPlayerSmash(ev.type, isPerfect);
  arena.triggerPlayerSmash(ev, isPerfect);
  advanceEventIdx();
}

function registerMiss(ev, msg = 'OUT!') {
  if (ev) {
    ev.resolved = true;
    advanceEventIdx();
  }
  misses++;
  streak = 0;
  triggerFlash('230, 56, 46', 0.18);
  updateScoreUI();
  showJudge(msg, 'miss');
  audio.playMiss();
  arena.triggerMiss();
}

function finishMatch() {
  audio.stopTrack();
  judgeTimer = 0;
  toastTimer = 0;
  judgePopEl.className = '';
  phaseToastEl.classList.remove('show');
  hudStreakEl.classList.remove('show', 'pop');
  cueBannerEl.className = '';
  padSmashEl.classList.remove('cue-ready', 'cue-hot', 'cue-dim', 'pressed');
  padCurveEl.classList.remove('cue-ready', 'cue-hot', 'cue-dim', 'pressed');
  padSmashFill.style.width = '0%';
  padCurveFill.style.width = '0%';

  const total = Math.max(1, events.length);
  const acc = hits / total;
  const victory = acc >= 0.50;
  let rank = 'C';
  if (acc >= 0.90 && perfectHits >= Math.floor(total * 0.55)) rank = 'S';
  else if (acc >= 0.72) rank = 'A';
  else if (victory) rank = 'B';

  const track = RALLY_TRACKS[trackIndex];
  revealRankEl.textContent = rank;
  revealRankEl.className = victory ? '' : 'defeat';
  revealHeadingEl.textContent = victory ? (rank === 'S' ? 'CHAMPION SMASH!' : 'MATCH WON!') : 'OUTPLAYED!';
  revealSubEl.textContent = `${track.name} · ${track.bpm} BPM`;
  statScoreEl.textContent = score.toLocaleString();
  statHitsEl.textContent = `${hits}/${total}`;
  statStreakEl.textContent = String(maxStreak);
  btnReplayEl.textContent = victory ? 'PLAY AGAIN' : 'REMATCH';

  arena.startEnding(victory);
  audio.playEndingFanfare(victory);
  setBodyState('reveal');
}

// =========================================================================
// PLAYER ACTIONS (Tap Anywhere / Swipe Anywhere + Ergonomic 2-Pad Bar + Keys)
// =========================================================================
function findHittableEvent(beat, allowedTypes) {
  for (let i = eventIdx; i < events.length; i++) {
    const ev = events[i];
    if (ev.resolved) continue;
    const diff = beat - ev.hitBeat;
    const earlyWin = ev.type === 'fast' ? 0.55 : 0.72;
    const lateWin = 0.58;
    if (diff < -earlyWin) break;
    if (diff <= lateWin && allowedTypes.includes(ev.type)) {
      return { ev, diff };
    }
  }
  return null;
}

function drawAutoCurveArc() {
  const yBase = stageH * 0.65;
  for (let i = 0; i <= 7; i++) {
    const u = i / 7;
    slashPoints.push({
      x: stageW * (0.20 + u * 0.60),
      y: yBase - Math.sin(u * Math.PI) * 34,
      life: 1.0,
      color: '#78eaff',
    });
  }
}

function handleSmashTap(fromPad = false) {
  if (state === 'ready') {
    startMatch(trackIndex);
    return;
  }
  if (state !== 'play') return;
  const beat = audio.getBeat();
  const match = findHittableEvent(beat, ['normal', 'fast', 'lob']);
  if (match) {
    registerHit(match.ev, Math.abs(match.diff) <= 0.30 ? 'perfect' : 'good', beat);
  } else if (fromPad) {
    arena.playerSwing = 0.65;
    arena.playerSwingType = 'normal';
  }
}

function handleCurveSwipe(fromPad = false) {
  if (state === 'ready') {
    startMatch(trackIndex);
    return;
  }
  if (state !== 'play') return;
  if (fromPad) drawAutoCurveArc();
  const beat = audio.getBeat();
  // Swiping hits curve spin shots AND can also return normal/lob shots effortlessly!
  const match = findHittableEvent(beat, ['curve', 'normal', 'lob']);
  if (match) {
    registerHit(match.ev, Math.abs(match.diff) <= 0.34 ? 'perfect' : 'good', beat);
  } else if (fromPad) {
    arena.playerSwing = 0.65;
    arena.playerSwingType = 'curve';
  }
}

// Input Listeners
function stageCoords(e) {
  const rect = stageEl.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

webglCanvas.addEventListener('pointerdown', (e) => {
  if (state === 'ready') { startMatch(trackIndex); return; }
  if (state !== 'play') return;
  const pt = stageCoords(e);
  pointerDown = true;
  pointerStartX = pt.x;
  pointerStartY = pt.y;
  swipeConsumed = false;
  slashPoints.push({ x: pt.x, y: pt.y, life: 1, color: '#ffe47a' });
});

webglCanvas.addEventListener('pointermove', (e) => {
  if (!pointerDown || state !== 'play') return;
  const pt = stageCoords(e);
  slashPoints.push({ x: pt.x, y: pt.y, life: 1, color: '#78eaff' });
  if (slashPoints.length > 20) slashPoints.shift();
  if (!swipeConsumed && Math.hypot(pt.x - pointerStartX, pt.y - pointerStartY) > 30) {
    swipeConsumed = true;
    handleCurveSwipe(false);
  }
});

const endCanvasPointer = () => {
  if (!pointerDown) return;
  pointerDown = false;
  if (!swipeConsumed) handleSmashTap(false);
};
webglCanvas.addEventListener('pointerup', endCanvasPointer);
webglCanvas.addEventListener('pointercancel', endCanvasPointer);

padSmashEl.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  padSmashEl.classList.add('pressed');
  handleSmashTap(true);
});
padSmashEl.addEventListener('pointerup', () => padSmashEl.classList.remove('pressed'));
padSmashEl.addEventListener('pointerleave', () => padSmashEl.classList.remove('pressed'));

padCurveEl.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  padCurveEl.classList.add('pressed');
  handleCurveSwipe(true);
});
padCurveEl.addEventListener('pointerup', () => padCurveEl.classList.remove('pressed'));
padCurveEl.addEventListener('pointerleave', () => padCurveEl.classList.remove('pressed'));

trackPillEls.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectTrack(Number(btn.dataset.track));
  });
});

btnStartEl.addEventListener('click', (e) => { e.stopPropagation(); startMatch(trackIndex); });
btnReplayEl.addEventListener('click', () => startMatch(trackIndex));
btnNextEl.addEventListener('click', () => startMatch((trackIndex + 1) % RALLY_TRACKS.length));

btnSoundEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = audio.toggleMute();
  iconSoundOn.style.display = muted ? 'none' : 'block';
  iconSoundOff.style.display = muted ? 'block' : 'none';
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'KeyJ') {
    e.preventDefault();
    padSmashEl.classList.add('pressed');
    handleSmashTap(true);
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyK') {
    e.preventDefault();
    padCurveEl.classList.add('pressed');
    handleCurveSwipe(true);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'KeyJ') padSmashEl.classList.remove('pressed');
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyK') padCurveEl.classList.remove('pressed');
});

// =========================================================================
// 2D RETINA BALL COMET TRAIL, ON-TARGET GESTURE GUIDES & IMPACT FX!
// =========================================================================
function addBurstRing(x, y, color) {
  burstRings.push({ x, y, r: 10, alpha: 0.96, color });
}

function spawn2DSparks(x, y, count = 16, color = '#ffe278') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 120 + Math.random() * 260;
    fxSparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 50, len: 10 + Math.random() * 14, life: 1.0, color });
  }
}

function spawnFloatingPts(x, y, text, color) {
  floatingPts.push({ x, y, text, color, life: 1.0 });
}

function drawOnCourtCueGuide(ev, beat, elapsedSec) {
  if (!ev || state !== 'play' || beat < ev.serveBeat) return;
  const beatsUntil = ev.hitBeat - beat;
  if (beatsUntil < -0.45) return;

  // Anchor crystal-clear Retina guide directly at your Crimson Paddle's exact incoming strike point!
  const hitWorld = new THREE.Vector3((ev.side || 0) * 0.74, ev.type === 'lob' ? 0.92 : 0.58, 2.38);
  const p = arena.projectToScreen(hitWorld);
  const cx = THREE.MathUtils.clamp(p.nx * stageW, 74, stageW - 74);
  const cy = THREE.MathUtils.clamp(p.ny * stageH, 220, stageH - 165);

  const totalDur = Math.max(0.5, ev.hitBeat - ev.serveBeat);
  const approach = THREE.MathUtils.clamp(beatsUntil / totalDur, 0, 1);
  const inStrike = beatsUntil <= (ev.type === 'fast' ? 0.52 : 0.68);
  const baseR = ev.type === 'lob' ? 46 : 36;
  const outerR = baseR + approach * 58;

  fxCtx.save();

  // Animated Gesture Signifier for Curve Spin vs Meteor Spike vs Smash!
  if (ev.type === 'curve') {
    const dir = ev.side < 0 ? 1 : -1;
    fxCtx.strokeStyle = inStrike ? '#e0fcff' : 'rgba(114, 236, 255, 0.85)';
    fxCtx.lineWidth = 3.8;
    fxCtx.setLineDash([10, 7]);
    fxCtx.lineDashOffset = -elapsedSec * 82 * dir;
    fxCtx.beginPath();
    fxCtx.moveTo(cx - 72, cy + 8);
    fxCtx.quadraticCurveTo(cx, cy - 26, cx + 72, cy + 8);
    fxCtx.stroke();
    fxCtx.setLineDash([]);

    for (let i = 0; i < 3; i++) {
      const ph = ((elapsedSec * 2.1 + i * 0.33) % 1) * 2 - 1;
      const ax = cx + ph * 58 * dir;
      const ay = cy - (1 - ph * ph) * 14;
      const a = Math.sin(((ph + 1) * 0.5) * Math.PI);
      fxCtx.strokeStyle = `rgba(220, 254, 255, ${a})`;
      fxCtx.lineWidth = 3.6;
      fxCtx.beginPath();
      fxCtx.moveTo(ax - 7 * dir, ay - 9);
      fxCtx.lineTo(ax + 6 * dir, ay);
      fxCtx.lineTo(ax - 7 * dir, ay + 9);
      fxCtx.stroke();
    }
  } else if (ev.type === 'lob') {
    const bounce = Math.abs(Math.sin(elapsedSec * 10)) * 12;
    fxCtx.strokeStyle = inStrike ? '#fff9cf' : '#ffe066';
    fxCtx.lineWidth = 4.4;
    [0, 14].forEach((off) => {
      const ay = cy - baseR - 26 - bounce + off;
      fxCtx.beginPath();
      fxCtx.moveTo(cx - 14, ay - 8);
      fxCtx.lineTo(cx, ay + 6);
      fxCtx.lineTo(cx + 14, ay - 8);
      fxCtx.stroke();
    });
  }

  // Crisp Contracting Timing Ring + Inner Target Ring!
  const ringCol = ev.type === 'curve' ? '#7ceeff' : (ev.type === 'fast' ? '#ff7842' : '#ffe278');
  fxCtx.strokeStyle = inStrike ? '#ffffff' : 'rgba(255, 250, 232, 0.82)';
  fxCtx.lineWidth = inStrike ? 4.4 : 2.5;
  fxCtx.beginPath();
  fxCtx.arc(cx, cy, baseR, 0, Math.PI * 2);
  fxCtx.stroke();

  fxCtx.strokeStyle = inStrike ? '#fff9d6' : ringCol;
  fxCtx.lineWidth = inStrike ? 5.0 : 3.2;
  fxCtx.beginPath();
  fxCtx.arc(cx, cy, Math.max(baseR, outerR), 0, Math.PI * 2);
  fxCtx.stroke();

  // Floating High-Contrast Action Pill right below the paddle target!
  let badge = inStrike ? '⚡ TAP NOW!' : '⚡ SMASH';
  let bg = 'rgba(154, 24, 34, 0.94)';
  let border = '#ffe078';
  if (ev.type === 'fast') {
    badge = inStrike ? '⚡ COUNTER NOW!' : '⚡ FAST BALL!';
    bg = 'rgba(192, 46, 16, 0.96)';
  } else if (ev.type === 'curve') {
    badge = inStrike ? '⇄ SWIPE NOW!' : '⇄ SWIPE CURVE';
    bg = 'rgba(18, 92, 136, 0.96)';
    border = '#92f0ff';
  } else if (ev.type === 'lob') {
    badge = inStrike ? '★ SPIKE NOW! ★' : '★ SKY LOB!';
    bg = 'rgba(168, 92, 12, 0.96)';
    border = '#fff2a4';
  }

  const py = cy + baseR + 22;
  fxCtx.font = '900 12.5px "Segoe UI", system-ui, sans-serif';
  const pw = fxCtx.measureText(badge).width + 22;
  fxCtx.fillStyle = bg;
  fxCtx.strokeStyle = inStrike ? '#ffffff' : border;
  fxCtx.lineWidth = inStrike ? 2.2 : 1.6;
  fxCtx.beginPath();
  fxCtx.roundRect(cx - pw * 0.5, py - 12, pw, 24, 999);
  fxCtx.fill();
  fxCtx.stroke();
  fxCtx.fillStyle = '#fffdf4';
  fxCtx.textAlign = 'center';
  fxCtx.textBaseline = 'middle';
  fxCtx.fillText(badge, cx, py + 0.5);

  fxCtx.restore();
}

function draw2DFX(dt, activeEv, beat, elapsedSec) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  if (flashAlpha > 0.005) {
    fxCtx.fillStyle = `rgba(${flashColor}, ${flashAlpha})`;
    fxCtx.fillRect(0, 0, stageW, stageH);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.5);
  }

  // Blazing Projected 3D Ball Comet Trail!
  if (arena.ballTrail.length >= 2 && !arena.endingMode) {
    fxCtx.save();
    fxCtx.lineCap = 'round';
    for (let i = 1; i < arena.ballTrail.length; i++) {
      const p0 = arena.projectToScreen(arena.ballTrail[i - 1].pos);
      const p1 = arena.projectToScreen(arena.ballTrail[i].pos);
      const u = i / arena.ballTrail.length;
      const mode = arena.ballTrail[i].mode;
      fxCtx.strokeStyle = mode === 'fast'
        ? `rgba(255, 112, 54, ${u * 0.82})`
        : (mode === 'curve'
            ? `rgba(102, 236, 255, ${u * 0.78})`
            : (mode === 'lob'
                ? `rgba(255, 224, 92, ${u * 0.82})`
                : `rgba(255, 246, 212, ${u * 0.55})`));
      fxCtx.lineWidth = Math.max(1.5, u * (mode === 'fast' || mode === 'lob' ? 12 : 8));
      fxCtx.beginPath();
      fxCtx.moveTo(p0.nx * stageW, p0.ny * stageH);
      fxCtx.lineTo(p1.nx * stageW, p1.ny * stageH);
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  // On-Court Retina Strike Guide
  drawOnCourtCueGuide(activeEv, beat, elapsedSec);

  // Player Swipe Arc Trail
  for (let i = slashPoints.length - 1; i >= 0; i--) {
    slashPoints[i].life -= dt * 4.5;
    if (slashPoints[i].life <= 0) slashPoints.splice(i, 1);
  }
  if (slashPoints.length >= 2) {
    fxCtx.save();
    fxCtx.lineCap = 'round';
    for (let i = 1; i < slashPoints.length; i++) {
      const p0 = slashPoints[i - 1];
      const p1 = slashPoints[i];
      const a = Math.max(0, Math.min(p0.life, p1.life));
      fxCtx.strokeStyle = p1.color || '#ffe47a';
      fxCtx.globalAlpha = a * 0.78;
      fxCtx.lineWidth = Math.max(2, a * 10);
      fxCtx.beginPath();
      fxCtx.moveTo(p0.x, p0.y);
      fxCtx.lineTo(p1.x, p1.y);
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  // Expanding Rings
  for (let i = burstRings.length - 1; i >= 0; i--) {
    const r = burstRings[i];
    r.r += dt * 210;
    r.alpha -= dt * 2.8;
    if (r.alpha <= 0) { burstRings.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = r.alpha;
    fxCtx.strokeStyle = r.color;
    fxCtx.lineWidth = 3.5;
    fxCtx.beginPath();
    fxCtx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  // Velocity Sparks
  for (let i = fxSparks.length - 1; i >= 0; i--) {
    const s = fxSparks[i];
    s.life -= dt * 3.1;
    if (s.life <= 0) { fxSparks.splice(i, 1); continue; }
    s.vy += 420 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const spd = Math.hypot(s.vx, s.vy) || 1;
    fxCtx.save();
    fxCtx.globalAlpha = s.life;
    fxCtx.strokeStyle = s.color;
    fxCtx.lineWidth = 2.6;
    fxCtx.lineCap = 'round';
    fxCtx.beginPath();
    fxCtx.moveTo(s.x, s.y);
    fxCtx.lineTo(s.x - (s.vx / spd) * s.len * s.life, s.y - (s.vy / spd) * s.len * s.life);
    fxCtx.stroke();
    fxCtx.restore();
  }

  // Floating Score Popups
  for (let i = floatingPts.length - 1; i >= 0; i--) {
    const f = floatingPts[i];
    f.life -= dt * 1.6;
    if (f.life <= 0) { floatingPts.splice(i, 1); continue; }
    f.y -= dt * 48;
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(1, f.life * 1.4);
    fxCtx.font = '900 18px "Segoe UI", system-ui, sans-serif';
    fxCtx.textAlign = 'center';
    fxCtx.strokeStyle = 'rgba(18, 10, 8, 0.90)';
    fxCtx.lineWidth = 4;
    fxCtx.strokeText(f.text, f.x, f.y);
    fxCtx.fillStyle = f.color;
    fxCtx.fillText(f.text, f.x, f.y);
    fxCtx.restore();
  }
}

// =========================================================================
// MAIN ANIMATION LOOP
// =========================================================================
let prevNow = performance.now();
let slowFrameCount = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - prevNow) / 1000);
  prevNow = now;
  const elapsedSec = now / 1000;

  if (dt > 0.036) {
    slowFrameCount++;
    if (slowFrameCount > 24 && !adaptiveReduced) {
      adaptiveReduced = true;
      handleResize();
    }
  } else if (slowFrameCount > 0) {
    slowFrameCount--;
  }

  let beat = 0;
  let activeEv = null;
  let upcomingFast = false;
  const comboHeat = THREE.MathUtils.clamp(streak / 10, 0, 1);

  if (state === 'play') {
    const track = RALLY_TRACKS[trackIndex];
    beat = audio.getBeat();
    hudBarFillEl.style.width = `${(THREE.MathUtils.clamp(beat / track.totalBeats, 0, 1) * 100).toFixed(1)}%`;
    audio.update(comboHeat);

    const whole = Math.floor(beat);
    if (whole > lastWholeBeat) {
      lastWholeBeat = whole;
      arena.triggerPulse(whole % 2 === 0 ? 0.9 : 0.48);
    }

    if (currentPhase < 2 && beat >= track.phase2Beat) {
      currentPhase = 2;
      hudSetEl.textContent = 'SET II · FIREBALLS';
      arena.setPhase(2);
      audio.playPhaseHorn();
      showPhaseToast('SET II · FIREBALL DUEL!');
    } else if (currentPhase < 3 && beat >= track.phase3Beat) {
      currentPhase = 3;
      hudSetEl.textContent = 'SET III · MATCH PT';
      arena.setPhase(3);
      audio.playPhaseHorn();
      showPhaseToast('FINAL SET · MATCH POINT!');
    }

    // Trigger exact beat-synced Rival Serves ("POCK!") and Table Bounces ("TINK!")!
    for (let i = eventIdx; i < events.length; i++) {
      const ev = events[i];
      if (ev.resolved) continue;
      if (!ev.served && beat >= ev.serveBeat) {
        ev.served = true;
        audio.playRivalHit(ev.type);
        arena.triggerRivalServe(ev);
      }
      if (!ev.bounced && beat >= ev.bounceBeat) {
        ev.bounced = true;
        audio.playTableBounce(true);
        arena.triggerPlayerBounce(ev);
      }
      if (ev.serveBeat - beat > 2.5) break;
    }

    // Expire missed shots cleanly
    while (eventIdx < events.length) {
      const ev = events[eventIdx];
      if (ev.resolved) { eventIdx++; continue; }
      if (beat > ev.hitBeat + 0.58) {
        registerMiss(ev, 'TOO LATE');
      } else {
        break;
      }
    }

    activeEv = eventIdx < events.length ? events[eventIdx] : null;
    padSmashEl.classList.remove('cue-ready', 'cue-hot', 'cue-dim');
    padCurveEl.classList.remove('cue-ready', 'cue-hot', 'cue-dim');
    padSmashFill.style.width = '0%';
    padCurveFill.style.width = '0%';

    if (activeEv && beat >= activeEv.serveBeat - 0.6) {
      upcomingFast = activeEv.type === 'fast';
      const beatsUntil = activeEv.hitBeat - beat;
      const inStrike = beatsUntil <= (activeEv.type === 'fast' ? 0.52 : 0.68);
      const fillPct = Math.round(THREE.MathUtils.clamp(1 - beatsUntil / Math.max(0.5, activeEv.hitBeat - activeEv.serveBeat), 0, 1) * 100);

      cueTextEl.textContent = inStrike ? `${getShotLabel(activeEv)} · NOW!` : getShotLabel(activeEv);
      cueIconEl.textContent = activeEv.type === 'curve' ? '⇄' : (activeEv.type === 'lob' ? '★' : '⚡');
      cueBannerEl.className = `show cue-${activeEv.type}${inStrike ? ' cue-hot-banner' : ''}`;

      const cls = inStrike ? 'cue-hot' : 'cue-ready';
      if (activeEv.type === 'curve') {
        padCurveEl.classList.add(cls);
        padCurveFill.style.width = `${fillPct}%`;
        padSmashEl.classList.add('cue-dim');
      } else {
        padSmashEl.classList.add(cls);
        padSmashFill.style.width = `${fillPct}%`;
        padCurveEl.classList.add('cue-dim');
      }
    } else {
      cueBannerEl.className = '';
    }

    if (beat >= track.totalBeats) {
      finishMatch();
    }
  }

  if (judgeTimer > 0) {
    judgeTimer -= dt;
    if (judgeTimer <= 0) judgePopEl.className = '';
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) phaseToastEl.classList.remove('show');
  }
  if (streakPopTimer > 0) {
    streakPopTimer -= dt;
    if (streakPopTimer <= 0) hudStreakEl.classList.remove('pop');
  }

  let visualDt = dt;
  if (hitstopTimer > 0) {
    hitstopTimer -= dt;
    visualDt = dt * 0.08;
  }

  arena.updateBallForBeat(beat, activeEv, prevReturn);
  arena.update(visualDt, elapsedSec, state === 'play', comboHeat, upcomingFast);

  frameCount++;
  if (frameCount % 2 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }

  const fever = state === 'play'
    ? THREE.MathUtils.clamp((streak - 3) / 7, 0, 1)
    : (state === 'reveal' && arena.endingMode === 'victory' ? 0.6 : 0);
  postFX.render(arena.scene, arena.camera, fever, adaptiveReduced);
  draw2DFX(dt, activeEv, beat, elapsedSec);
}

requestAnimationFrame(tick);

window.__RALLY_BEAT__ = {
  getState: () => {
    const track = RALLY_TRACKS[trackIndex];
    const nextEv = eventIdx < events.length ? events[eventIdx] : null;
    return {
      state,
      trackName: track.name,
      bpm: track.bpm,
      phase: currentPhase,
      beat: state === 'play' ? Number(audio.getBeat().toFixed(2)) : 0,
      score,
      streak,
      maxStreak,
      hits,
      misses,
      totalEvents: events.length,
      endingMode: arena.endingMode,
      nextEvent: nextEv ? { type: nextEv.type, hitBeat: nextEv.hitBeat } : null,
      stageW,
      stageH,
    };
  },
};
