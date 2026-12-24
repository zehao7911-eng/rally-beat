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
const phaseToastEl = document.getElementById('phase-toast');

const trackPillEls = Array.from(document.querySelectorAll('.track-pill'));
const trackMedalEls = Array.from(document.querySelectorAll('.tp-medal'));
const btnStartEl = document.getElementById('btn-start');
const padSmashEl = document.getElementById('pad-smash');
const padCurveEl = document.getElementById('pad-curve');
const padSmashFill = padSmashEl.querySelector('.pad-fill');
const padCurveFill = padCurveEl.querySelector('.pad-fill');

const revealRankEl = document.getElementById('reveal-rank');
const revealHeadingEl = document.getElementById('reveal-heading');
const revealBestBadgeEl = document.getElementById('reveal-best-badge');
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
  arena.ballTrail.length = 0;
}

window.addEventListener('resize', handleResize);
handleResize();

// =========================================================================
// PERSISTENT PER-TRACK RANK MEDALS & HIGH SCORES (Safe localStorage)
// =========================================================================
const STORAGE_KEY = 'rally_beat_bests_v1';
const RANK_ORDER = { S: 4, A: 3, B: 2, C: 1 };

function loadBests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveTrackResult(trackId, newScore, newRank) {
  const data = loadBests();
  const prev = data[trackId] || { score: 0, rank: '' };
  const isNewBest = newScore > (prev.score || 0);
  const bestScore = Math.max(prev.score || 0, newScore);
  const bestRank = (RANK_ORDER[newRank] || 0) >= (RANK_ORDER[prev.rank] || 0) ? newRank : prev.rank;
  data[trackId] = { score: bestScore, rank: bestRank };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota / privacy mode errors
  }
  refreshMedalBadges();
  return isNewBest;
}

function refreshMedalBadges() {
  const data = loadBests();
  trackMedalEls.forEach((el) => {
    const idx = Number(el.dataset.medal);
    const track = RALLY_TRACKS[idx];
    const rec = track ? data[track.id] : null;
    if (rec && rec.rank) {
      el.textContent = rec.rank;
      el.classList.add('has-rank');
    } else {
      el.textContent = '';
      el.classList.remove('has-rank');
    }
  });
}

refreshMedalBadges();

// =========================================================================
// RALLY MATCH STATE & ZERO-LATENCY TIMING ENGINE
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
let toastTimer = 0;
let streakPopTimer = 0;
let hitstopTimer = 0;
let flashAlpha = 0;
let flashColor = '255, 244, 192';
let speedlineAlpha = 0;
let speedlineColor = '255, 232, 130';
let prevReturn = null;

// Pointer Swipe & 2D Retina FX
let pointerDown = false;
let pointerStartX = 0;
let pointerStartY = 0;
let actionConsumed = false;
const slashPoints = [];
const burstRings = [];
const fxSparks = [];
const floatingJudges = [];

function setBodyState(next) {
  state = next;
  document.body.className = `state-${next}`;
}

function selectTrack(idx, playSound = false) {
  trackIndex = ((idx % RALLY_TRACKS.length) + RALLY_TRACKS.length) % RALLY_TRACKS.length;
  audio.selectTrack(trackIndex);
  if (playSound) audio.playSelectClick();
  trackPillEls.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.track) === trackIndex);
  });
}

function showPhaseToast(text) {
  phaseToastEl.textContent = text;
  phaseToastEl.classList.add('show');
  toastTimer = 1.45;
}

function triggerFlash(rgb, alpha) {
  flashColor = rgb;
  flashAlpha = Math.max(flashAlpha, alpha);
}

function triggerSpeedlines(rgb, alpha = 0.72) {
  speedlineColor = rgb;
  speedlineAlpha = Math.max(speedlineAlpha, alpha);
}

function updateScoreUI() {
  hudScoreEl.textContent = score.toLocaleString();
  hudRallyPtsEl.textContent = `${hits}-${misses}`;
  const isFever = streak >= 5;
  const label = isFever
    ? '★ FEVER RALLY! ★'
    : (currentPhase === 3 ? 'MATCH POINT!' : 'TOKYO CLUB · LIVE');
  arena.updateScoreboard(hits, misses, label, isFever);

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
  selectTrack(idx, false);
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
  toastTimer = 0;
  hitstopTimer = 0;
  speedlineAlpha = 0;
  prevReturn = null;
  floatingJudges.length = 0;
  arena.ballTrail.length = 0;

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

function registerHit(ev, diff, quality, beat, swipeDir = 1) {
  ev.resolved = true;
  const isPerfect = quality === 'perfect';
  hits++;
  if (isPerfect) perfectHits++;
  streak++;
  if (streak > maxStreak) maxStreak = streak;
  streakPopTimer = 0.22;
  hudStreakEl.classList.add('pop');

  const mult = Math.min(4, 1 + Math.floor(streak / 4));
  const basePts = ev.type === 'lob' ? 700 : (ev.type === 'fast' ? 450 : (ev.type === 'curve' ? 380 : 300));
  const gained = Math.round((isPerfect ? basePts : basePts * 0.72) * mult);
  score += gained;
  updateScoreUI();

  // ZERO-TELEPORT continuous physical return trajectory starting from exact live 3D ballPos!
  const nextEv = events[eventIdx + 1];
  const endBeat = nextEv ? nextEv.serveBeat : beat + 1.4;
  prevReturn = {
    startBeat: beat,
    endBeat: Math.max(beat + 0.45, endBeat),
    startX: arena.ballPos.x,
    startY: Math.max(0.24, arena.ballPos.y),
    startZ: arena.ballPos.z,
    targetX: nextEv ? (nextEv.side || 0) * 0.42 : 0,
    type: ev.type,
    swipeDir: swipeDir || (ev.side < 0 ? 1 : -1),
    bouncedRival: false,
  };

  const p = arena.projectToScreen(arena.ballPos);
  const fxX = THREE.MathUtils.clamp(p.nx * stageW, 74, stageW - 74);
  const fxY = THREE.MathUtils.clamp(p.ny * stageH, 160, stageH - 165);
  const timingHint = isPerfect ? `+${gained}` : `${diff < 0 ? 'EARLY' : 'LATE'} · +${gained}`;

  if (ev.type === 'lob') {
    hitstopTimer = 0.064;
    triggerFlash('255, 246, 178', 0.24);
    triggerSpeedlines('255, 234, 118', 0.92);
    addBurstRing(fxX, fxY, '#fff29c');
    spawn2DSparks(fxX, fxY, 28, '#ffe880');
    spawnFloatingJudge(fxX, fxY - 18, '★ METEOR SPIKE! ★', `+${gained}`, '#fff294', 1.25);
  } else if (ev.type === 'fast') {
    hitstopTimer = isPerfect ? 0.044 : 0.02;
    triggerFlash('255, 176, 98', 0.16);
    triggerSpeedlines('255, 152, 72', isPerfect ? 0.78 : 0.48);
    addBurstRing(fxX, fxY, '#ff9852');
    spawn2DSparks(fxX, fxY, 20, '#ffae54');
    spawnFloatingJudge(fxX, fxY - 16, isPerfect ? '⚡ COUNTER!' : 'GOOD COUNTER', timingHint, '#ffd07a', 1.12);
  } else if (ev.type === 'curve') {
    hitstopTimer = isPerfect ? 0.036 : 0.016;
    triggerFlash('126, 236, 255', 0.14);
    triggerSpeedlines('108, 242, 255', isPerfect ? 0.72 : 0.44);
    addBurstRing(fxX, fxY, '#7ceeff');
    spawn2DSparks(fxX, fxY, 18, '#8cf2ff');
    spawnFloatingJudge(fxX, fxY - 16, isPerfect ? '⇄ TOP-SPIN!' : 'CLEAN SPIN', timingHint, '#9ef6ff', 1.1);
  } else {
    if (isPerfect) {
      hitstopTimer = 0.032;
      triggerFlash('255, 244, 202', 0.12);
      triggerSpeedlines('255, 234, 146', 0.50);
    }
    addBurstRing(fxX, fxY, '#ffe47a');
    spawn2DSparks(fxX, fxY, isPerfect ? 16 : 9, '#ffe278');
    spawnFloatingJudge(fxX, fxY - 14, isPerfect ? 'PERFECT!' : 'GOOD!', timingHint, isPerfect ? '#ffec8a' : '#b2f7a8', isPerfect ? 1.08 : 0.96);
  }

  audio.playPlayerSmash(ev.type, isPerfect, streak);
  arena.triggerPlayerSmash(ev, isPerfect, swipeDir);
  advanceEventIdx();
}

function registerMiss(ev, msg = 'OUT!') {
  if (ev) {
    ev.resolved = true;
    advanceEventIdx();
  }
  misses++;
  streak = 0;
  triggerFlash('230, 56, 46', 0.16);
  updateScoreUI();
  spawnFloatingJudge(stageW * 0.5, stageH * 0.62, msg, '', '#ff867c', 1.05);
  audio.playMiss();
  arena.triggerMiss();
}

function finishMatch() {
  audio.stopTrack();
  toastTimer = 0;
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
  if (acc >= 0.90 && perfectHits >= Math.floor(total * 0.52)) rank = 'S';
  else if (acc >= 0.72) rank = 'A';
  else if (victory) rank = 'B';

  const track = RALLY_TRACKS[trackIndex];
  const isNewBest = victory ? saveTrackResult(track.id, score, rank) : false;

  revealRankEl.textContent = rank;
  revealRankEl.className = victory ? '' : 'defeat';
  revealHeadingEl.textContent = victory ? (rank === 'S' ? 'CHAMPION SMASH!' : 'MATCH WON!') : 'OUTPLAYED!';
  revealBestBadgeEl.classList.toggle('hidden', !isNewBest);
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
// ZERO-LATENCY DIRECTIONAL PLAYER CONTROLS
// =========================================================================
function findHittableEvent(beat, allowedTypes) {
  for (let i = eventIdx; i < events.length; i++) {
    const ev = events[i];
    if (ev.resolved) continue;
    const diff = beat - ev.hitBeat;
    const earlyWin = ev.type === 'fast' ? 0.56 : 0.74;
    const lateWin = 0.58;
    if (diff < -earlyWin) break;
    if (diff <= lateWin && allowedTypes.includes(ev.type)) {
      return { ev, diff };
    }
  }
  return null;
}

function drawAutoCurveArc(dir = 1) {
  const yBase = stageH * 0.66;
  for (let i = 0; i <= 7; i++) {
    const u = dir > 0 ? i / 7 : 1 - i / 7;
    slashPoints.push({
      x: stageW * (0.18 + u * 0.64),
      y: yBase - Math.sin((i / 7) * Math.PI) * 36,
      life: 1.0,
      color: '#78eaff',
    });
  }
}

function handleSmashTap(fromPad = false) {
  if (state === 'ready') {
    startMatch(trackIndex);
    return true;
  }
  if (state !== 'play') return false;
  const beat = audio.getBeat();
  const match = findHittableEvent(beat, ['normal', 'fast', 'lob']);
  if (match) {
    const dir = (match.ev.side || 0) < 0 ? -1 : 1;
    registerHit(match.ev, match.diff, Math.abs(match.diff) <= 0.30 ? 'perfect' : 'good', beat, dir);
    return true;
  }
  if (fromPad) {
    arena.playerSwing = 0.65;
    arena.playerSwingType = 'normal';
    arena.playerSwingDir = 1;
  }
  return false;
}

function handleCurveSwipe(fromPad = false, swipeDir = 1) {
  if (state === 'ready') {
    startMatch(trackIndex);
    return true;
  }
  if (state !== 'play') return false;
  if (fromPad) drawAutoCurveArc(swipeDir);
  const beat = audio.getBeat();
  const match = findHittableEvent(beat, ['curve', 'normal', 'lob']);
  if (match) {
    const dir = fromPad ? (match.ev.side < 0 ? 1 : -1) : swipeDir;
    registerHit(match.ev, match.diff, Math.abs(match.diff) <= 0.34 ? 'perfect' : 'good', beat, dir);
    return true;
  }
  if (fromPad) {
    arena.playerSwing = 0.65;
    arena.playerSwingType = 'curve';
    arena.playerSwingDir = swipeDir;
  }
  return false;
}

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
  actionConsumed = false;
  slashPoints.push({ x: pt.x, y: pt.y, life: 1, color: '#ffe47a' });

  const activeEv = eventIdx < events.length ? events[eventIdx] : null;
  if (!activeEv || activeEv.type !== 'curve') {
    if (handleSmashTap(false)) {
      actionConsumed = true;
    }
  }
});

webglCanvas.addEventListener('pointermove', (e) => {
  if (!pointerDown || state !== 'play') return;
  const pt = stageCoords(e);
  slashPoints.push({ x: pt.x, y: pt.y, life: 1, color: '#78eaff' });
  if (slashPoints.length > 20) slashPoints.shift();
  const dx = pt.x - pointerStartX;
  const dy = pt.y - pointerStartY;
  if (!actionConsumed && Math.hypot(dx, dy) > 22) {
    actionConsumed = true;
    handleCurveSwipe(false, dx >= 0 ? 1 : -1);
  }
});

const endCanvasPointer = () => {
  if (!pointerDown) return;
  pointerDown = false;
  if (!actionConsumed) {
    if (!handleSmashTap(false)) {
      arena.playerSwing = 0.55;
      arena.playerSwingType = 'normal';
    }
  }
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
  handleCurveSwipe(true, 1);
});
padCurveEl.addEventListener('pointerup', () => padCurveEl.classList.remove('pressed'));
padCurveEl.addEventListener('pointerleave', () => padCurveEl.classList.remove('pressed'));

trackPillEls.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectTrack(Number(btn.dataset.track), true);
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
    handleCurveSwipe(true, e.code === 'ArrowLeft' ? -1 : 1);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'KeyJ') padSmashEl.classList.remove('pressed');
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyK') padCurveEl.classList.remove('pressed');
});

// =========================================================================
// 2D RETINA TAPERED BALL RIBBON, SPEEDLINES, COUNT-IN & IMPACT FX
// =========================================================================
function addBurstRing(x, y, color) {
  burstRings.push({ x, y, r: 10, alpha: 0.96, color });
}

function spawn2DSparks(x, y, count = 18, color = '#ffe278') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 130 + Math.random() * 270;
    fxSparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 55, len: 11 + Math.random() * 14, life: 1.0, color });
  }
}

function spawnFloatingJudge(x, y, title, sub, color, scale = 1.0) {
  floatingJudges.push({ x, y, title, sub, color, scale, life: 1.0, age: 0 });
}

function drawOnCourtCueGuide(ev, beat, elapsedSec) {
  if (!ev || state !== 'play' || beat < ev.serveBeat) return;
  const beatsUntil = ev.hitBeat - beat;
  if (beatsUntil < -0.42) return;

  const hitWorld = new THREE.Vector3((ev.side || 0) * 0.74, ev.type === 'lob' ? 0.92 : 0.56, 2.38);
  const p = arena.projectToScreen(hitWorld);
  const cx = THREE.MathUtils.clamp(p.nx * stageW, 74, stageW - 74);
  const cy = THREE.MathUtils.clamp(p.ny * stageH, 230, stageH - 168);

  const totalDur = Math.max(0.45, ev.hitBeat - ev.serveBeat);
  const approach = THREE.MathUtils.clamp(beatsUntil / totalDur, 0, 1);
  const inStrike = beatsUntil <= (ev.type === 'fast' ? 0.54 : 0.70);
  const baseR = ev.type === 'lob' ? 46 : 34;
  const outerR = baseR + approach * 54;

  fxCtx.save();

  if (ev.type === 'curve') {
    const dir = ev.side < 0 ? 1 : -1;
    fxCtx.strokeStyle = inStrike ? '#e6fdff' : 'rgba(84, 236, 255, 0.90)';
    fxCtx.lineWidth = 4.0;
    fxCtx.setLineDash([10, 7]);
    fxCtx.lineDashOffset = -elapsedSec * 86 * dir;
    fxCtx.beginPath();
    fxCtx.moveTo(cx - 72, cy + 8);
    fxCtx.quadraticCurveTo(cx, cy - 26, cx + 72, cy + 8);
    fxCtx.stroke();
    fxCtx.setLineDash([]);

    for (let i = 0; i < 3; i++) {
      const ph = ((elapsedSec * 2.2 + i * 0.33) % 1) * 2 - 1;
      const ax = cx + ph * 58 * dir;
      const ay = cy - (1 - ph * ph) * 14;
      const a = Math.sin(((ph + 1) * 0.5) * Math.PI);
      fxCtx.strokeStyle = `rgba(226, 254, 255, ${a})`;
      fxCtx.lineWidth = 3.8;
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
      const ay = cy - baseR - 24 - bounce + off;
      fxCtx.beginPath();
      fxCtx.moveTo(cx - 14, ay - 8);
      fxCtx.lineTo(cx, ay + 6);
      fxCtx.lineTo(cx + 14, ay - 8);
      fxCtx.stroke();
    });
  }

  const ringCol = ev.type === 'curve' ? '#58ecff' : (ev.type === 'fast' ? '#ff6e3a' : '#ffe278');
  fxCtx.strokeStyle = inStrike ? '#ffffff' : 'rgba(255, 252, 240, 0.85)';
  fxCtx.lineWidth = inStrike ? 4.5 : 2.6;
  fxCtx.beginPath();
  fxCtx.arc(cx, cy, baseR, 0, Math.PI * 2);
  fxCtx.stroke();

  fxCtx.strokeStyle = inStrike ? '#fffad6' : ringCol;
  fxCtx.lineWidth = inStrike ? 5.0 : 3.2;
  fxCtx.beginPath();
  fxCtx.arc(cx, cy, Math.max(baseR, outerR), 0, Math.PI * 2);
  fxCtx.stroke();

  let badge = inStrike ? '⚡ TAP NOW!' : '⚡ SMASH';
  let bg = 'rgba(182, 28, 38, 0.94)';
  let border = '#ffe688';
  if (ev.type === 'fast') {
    badge = inStrike ? '⚡ COUNTER!' : '⚡ FAST BALL';
    bg = 'rgba(208, 54, 18, 0.96)';
  } else if (ev.type === 'curve') {
    badge = inStrike ? '⇄ SWIPE NOW!' : '⇄ SWIPE SPIN';
    bg = 'rgba(16, 98, 146, 0.96)';
    border = '#92f4ff';
  } else if (ev.type === 'lob') {
    badge = inStrike ? '★ SPIKE NOW! ★' : '★ SKY LOB';
    bg = 'rgba(176, 98, 12, 0.96)';
    border = '#fff4a4';
  }

  const py = cy + baseR + 20;
  fxCtx.font = '900 12px "Segoe UI", system-ui, sans-serif';
  const pw = fxCtx.measureText(badge).width + 20;
  fxCtx.fillStyle = bg;
  fxCtx.strokeStyle = inStrike ? '#ffffff' : border;
  fxCtx.lineWidth = inStrike ? 2.2 : 1.6;
  fxCtx.beginPath();
  fxCtx.roundRect(cx - pw * 0.5, py - 11.5, pw, 23, 999);
  fxCtx.fill();
  fxCtx.stroke();
  fxCtx.fillStyle = '#fffef8';
  fxCtx.textAlign = 'center';
  fxCtx.textBaseline = 'middle';
  fxCtx.fillText(badge, cx, py + 0.5);

  fxCtx.restore();
}

function draw2DFX(dt, activeEv, beat, elapsedSec) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  // Subtle Radial Anime/Arcade Impact Speedlines around portrait edges on big hits!
  if (speedlineAlpha > 0.01) {
    fxCtx.save();
    const cx = stageW * 0.5;
    const cy = stageH * 0.54;
    const rOuter = Math.hypot(stageW, stageH) * 0.62;
    const rInner = Math.min(stageW, stageH) * 0.42;
    fxCtx.strokeStyle = `rgba(${speedlineColor}, ${speedlineAlpha * 0.48})`;
    fxCtx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.12;
      fxCtx.lineWidth = 2.2 + (i % 3) * 1.4;
      fxCtx.beginPath();
      fxCtx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
      fxCtx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
      fxCtx.stroke();
    }
    fxCtx.restore();
    speedlineAlpha = Math.max(0, speedlineAlpha - dt * 3.8);
  }

  if (flashAlpha > 0.005) {
    fxCtx.fillStyle = `rgba(${flashColor}, ${flashAlpha})`;
    fxCtx.fillRect(0, 0, stageW, stageH);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.6);
  }

  // Crisp 2-Beat Musical Count-In ("READY!" -> "GO!") right before Beat 2 First Serve!
  if (state === 'play' && beat < 1.95) {
    const label = beat < 1.0 ? 'READY...' : 'GET SET!';
    const pulse = 1 + (1 - (beat % 1)) * 0.16;
    fxCtx.save();
    fxCtx.translate(stageW * 0.5, stageH * 0.44);
    fxCtx.scale(pulse, pulse);
    fxCtx.font = '900 28px Georgia, serif';
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.strokeStyle = 'rgba(16, 32, 40, 0.92)';
    fxCtx.lineWidth = 6;
    fxCtx.strokeText(label, 0, 0);
    fxCtx.fillStyle = '#ffec8e';
    fxCtx.fillText(label, 0, 0);
    fxCtx.restore();
  }

  // Blazing Tapered Glowing Ball Ribbon Trail (outer colored aura + crisp bright core!)
  if (state === 'play' && arena.ballTrail.length >= 2 && !arena.endingMode) {
    fxCtx.save();
    fxCtx.lineCap = 'round';
    for (let i = 1; i < arena.ballTrail.length; i++) {
      const prev = arena.ballTrail[i - 1];
      const curr = arena.ballTrail[i];
      if (prev.pos.distanceTo(curr.pos) > 0.95) continue;
      const p0 = arena.projectToScreen(prev.pos);
      const p1 = arena.projectToScreen(curr.pos);
      const u = i / arena.ballTrail.length;
      const mode = curr.mode;
      const x0 = p0.nx * stageW;
      const y0 = p0.ny * stageH;
      const x1 = p1.nx * stageW;
      const y1 = p1.ny * stageH;

      // Outer energy ribbon
      fxCtx.strokeStyle = mode === 'fast'
        ? `rgba(255, 102, 40, ${u * 0.85})`
        : (mode === 'curve'
            ? `rgba(62, 238, 255, ${u * 0.86})`
            : (mode === 'lob'
                ? `rgba(255, 224, 78, ${u * 0.90})`
                : `rgba(255, 246, 206, ${u * 0.60})`));
      fxCtx.lineWidth = Math.max(2.0, u * (mode === 'fast' || mode === 'lob' ? 16 : 11));
      fxCtx.beginPath();
      fxCtx.moveTo(x0, y0);
      fxCtx.lineTo(x1, y1);
      fxCtx.stroke();

      // Inner incandescent white-hot core
      fxCtx.strokeStyle = `rgba(255, 255, 248, ${u * 0.62})`;
      fxCtx.lineWidth = Math.max(1.0, u * 4.5);
      fxCtx.beginPath();
      fxCtx.moveTo(x0, y0);
      fxCtx.lineTo(x1, y1);
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  drawOnCourtCueGuide(activeEv, beat, elapsedSec);

  for (let i = slashPoints.length - 1; i >= 0; i--) {
    slashPoints[i].life -= dt * 4.8;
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
      fxCtx.globalAlpha = a * 0.82;
      fxCtx.lineWidth = Math.max(2, a * 11);
      fxCtx.beginPath();
      fxCtx.moveTo(p0.x, p0.y);
      fxCtx.lineTo(p1.x, p1.y);
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  for (let i = burstRings.length - 1; i >= 0; i--) {
    const r = burstRings[i];
    r.r += dt * 225;
    r.alpha -= dt * 2.9;
    if (r.alpha <= 0) { burstRings.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = r.alpha;
    fxCtx.strokeStyle = r.color;
    fxCtx.lineWidth = 3.8;
    fxCtx.beginPath();
    fxCtx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = fxSparks.length - 1; i >= 0; i--) {
    const s = fxSparks[i];
    s.life -= dt * 3.1;
    if (s.life <= 0) { fxSparks.splice(i, 1); continue; }
    s.vy += 430 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const spd = Math.hypot(s.vx, s.vy) || 1;
    fxCtx.save();
    fxCtx.globalAlpha = s.life;
    fxCtx.strokeStyle = s.color;
    fxCtx.lineWidth = 2.8;
    fxCtx.lineCap = 'round';
    fxCtx.beginPath();
    fxCtx.moveTo(s.x, s.y);
    fxCtx.lineTo(s.x - (s.vx / spd) * s.len * s.life, s.y - (s.vy / spd) * s.len * s.life);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = floatingJudges.length - 1; i >= 0; i--) {
    const f = floatingJudges[i];
    f.age += dt;
    f.life -= dt * 1.45;
    if (f.life <= 0) { floatingJudges.splice(i, 1); continue; }
    f.y -= dt * 44;
    const pop = f.age < 0.12 ? 0.65 + (f.age / 0.12) * 0.55 : Math.max(1.0, 1.2 - (f.age - 0.12) * 1.4);
    fxCtx.save();
    fxCtx.translate(f.x, f.y);
    fxCtx.scale(pop * f.scale, pop * f.scale);
    fxCtx.globalAlpha = Math.min(1, f.life * 1.6);
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';

    fxCtx.font = '900 17px "Segoe UI", system-ui, sans-serif';
    fxCtx.strokeStyle = 'rgba(14, 24, 30, 0.94)';
    fxCtx.lineWidth = 5;
    fxCtx.strokeText(f.title, 0, 0);
    fxCtx.fillStyle = f.color;
    fxCtx.fillText(f.title, 0, 0);

    if (f.sub) {
      fxCtx.font = '900 12.5px "Segoe UI", system-ui, sans-serif';
      fxCtx.lineWidth = 4;
      fxCtx.strokeText(f.sub, 0, 18);
      fxCtx.fillStyle = '#fffef2';
      fxCtx.fillText(f.sub, 0, 18);
    }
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
  let upcomingType = 'normal';
  const comboHeat = THREE.MathUtils.clamp(streak / 9, 0, 1);

  if (state === 'play') {
    const track = RALLY_TRACKS[trackIndex];
    beat = audio.getBeat();
    hudBarFillEl.style.width = `${(THREE.MathUtils.clamp(beat / track.totalBeats, 0, 1) * 100).toFixed(1)}%`;
    audio.update(comboHeat);

    const whole = Math.floor(beat);
    if (whole > lastWholeBeat) {
      lastWholeBeat = whole;
      arena.triggerPulse(whole % 2 === 0 ? 0.95 : 0.52);
    }

    if (currentPhase < 2 && beat >= track.phase2Beat) {
      currentPhase = 2;
      hudSetEl.textContent = 'SET II · FIREBALLS';
      arena.setPhase(2);
      audio.playPhaseHorn();
      showPhaseToast('SET II · FIREBALL VOLLEY!');
    } else if (currentPhase < 3 && beat >= track.phase3Beat) {
      currentPhase = 3;
      hudSetEl.textContent = 'SET III · MATCH PT';
      arena.setPhase(3);
      audio.playPhaseHorn();
      showPhaseToast('FINAL SET · MATCH POINT!');
    }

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

    if (activeEv && beat >= activeEv.serveBeat - 0.65) {
      upcomingType = activeEv.type;
      const beatsUntil = activeEv.hitBeat - beat;
      const inStrike = beatsUntil <= (activeEv.type === 'fast' ? 0.54 : 0.70);
      const fillPct = Math.round(THREE.MathUtils.clamp(1 - beatsUntil / Math.max(0.45, activeEv.hitBeat - activeEv.serveBeat), 0, 1) * 100);

      if (activeEv.type !== 'normal' || eventIdx === 0) {
        cueTextEl.textContent = inStrike ? `${getShotLabel(activeEv)} · NOW!` : getShotLabel(activeEv);
        cueIconEl.textContent = activeEv.type === 'curve' ? '⇄' : (activeEv.type === 'lob' ? '★' : '⚡');
        cueBannerEl.className = `show cue-${activeEv.type}${inStrike ? ' cue-hot-banner' : ''}`;
      } else {
        cueBannerEl.className = '';
      }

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
  arena.update(visualDt, elapsedSec, state === 'play', comboHeat, upcomingType);

  frameCount++;
  if (frameCount % 2 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }

  const fever = state === 'play'
    ? THREE.MathUtils.clamp((streak - 3) / 7, 0, 1)
    : (state === 'reveal' && arena.endingMode === 'victory' ? 0.22 : 0);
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
