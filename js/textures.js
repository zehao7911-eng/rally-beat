import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createNoise(seed = 1978) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Hand-Lacquered Emerald-Teal Vintage Championship Table-Tennis Court (1024x1600)
function createTableTopTexture() {
  const w = 1024;
  const h = 1600;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Rich championship deep teal-emerald satin finish
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, h * 0.65);
  g.addColorStop(0, '#136b5b');
  g.addColorStop(0.55, '#0d5347');
  g.addColorStop(1, '#083b33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle satin matte micro-grain
  const rng = createNoise(1978);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 250, 235, 0.018)' : 'rgba(0, 14, 12, 0.032)';
    ctx.fillRect(rng() * w, 0, 2 + rng() * 6, h);
  }

  // Crisp Official White Championship Border Lines
  ctx.strokeStyle = '#f8f5ea';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Official Center Service Line
  ctx.fillStyle = 'rgba(248, 245, 234, 0.85)';
  ctx.fillRect(w * 0.5 - 6, 24, 12, h - 48);

  // Delicate Vintage Gold Center Net Line Shadow & Club Emblem Stamp
  ctx.fillStyle = 'rgba(6, 24, 20, 0.35)';
  ctx.fillRect(24, h * 0.5 - 10, w - 48, 20);

  // Subtle retro cream watermark stamp on player & rival halves
  ctx.save();
  ctx.fillStyle = 'rgba(248, 236, 202, 0.14)';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLUB RALLY · 1978', w * 0.5, h * 0.88);
  ctx.fillText('CHAMPIONSHIP COURT', w * 0.5, h * 0.14);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 2. Warm Sunlit Honey-Maple Gymnasium Parquet Floor
function createParquetTextures() {
  const size = 512;
  const diff = makeCanvas(size, size);
  const ctx = diff.getContext('2d');
  const rng = createNoise(3321);

  const cols = 8;
  const rows = 4;
  const pw = size / cols;
  const ph = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 0.85 + rng() * 0.24;
      ctx.fillStyle = `rgb(${Math.floor(172 * shade)}, ${Math.floor(114 * shade)}, ${Math.floor(62 * shade)})`;
      ctx.fillRect(c * pw, r * ph, pw, ph);
      ctx.strokeStyle = 'rgba(54, 28, 12, 0.40)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * pw, r * ph, pw, ph);
    }
  }

  const map = new THREE.CanvasTexture(diff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 6);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// 3. Authentic Micro-Pimpled Championship Ping-Pong Rubber Sheet!
function createPaddleRubberTexture(baseHex, accentHex, label) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle grippy micro-pimple dot matrix
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 8; y < size; y += 10) {
    for (let x = 8; x < size; x += 10) {
      ctx.beginPath();
      ctx.arc(x, y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vintage curved gold rubber brand badge near handle throat
  ctx.fillStyle = accentHex;
  ctx.fillRect(36, size - 54, size - 72, 30);
  ctx.fillStyle = '#fff8e2';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size * 0.5, size - 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Laminated Walnut & Cream Striped Paddle Handle Wood
function createHandleWoodTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a86b3a';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#3a1d10';
  ctx.fillRect(18, 0, 16, 256);
  ctx.fillRect(94, 0, 16, 256);
  ctx.fillStyle = '#f2d08c';
  ctx.fillRect(54, 0, 20, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Crisp Transparent Braided White Table-Tennis Net Mesh!
function createNetTexture() {
  const w = 512;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Fine woven white cotton cord grid
  ctx.strokeStyle = 'rgba(244, 240, 228, 0.78)';
  ctx.lineWidth = 2.2;
  for (let x = 0; x <= w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 20; y <= h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Thick crisp ivory cotton top tape band!
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(0, 0, w, 20);
  ctx.fillStyle = '#c81c28';
  ctx.fillRect(0, 17, w, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 6. Live Dynamic 3D Vintage Flip-Card Scoreboard Canvas!
export function createScoreboardCanvas() {
  const c = makeCanvas(512, 220);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (playerPts, rivalPts, statusText = 'RALLY LIVE') => {
    // Classic dark vintage walnut/enamel board frame
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, 512, 220);
    ctx.strokeStyle = '#e5be62';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 204);

    // Top vintage header bar
    ctx.fillStyle = '#8f1a24';
    ctx.fillRect(20, 20, 472, 38);
    ctx.fillStyle = '#fff4d4';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, 256, 39);

    // Left Flip Card (YOU — Crimson)
    ctx.fillStyle = '#fcf6e8';
    ctx.fillRect(36, 72, 180, 118);
    ctx.fillStyle = '#181412';
    ctx.fillRect(36, 130, 180, 3); // flip crease!
    ctx.fillStyle = '#b51826';
    ctx.font = '900 76px Georgia, serif';
    ctx.fillText(String(playerPts).padStart(2, '0'), 126, 134);

    // Center colon / VS badge
    ctx.fillStyle = '#f2cc6e';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('—', 256, 134);

    // Right Flip Card (RIVAL — Navy)
    ctx.fillStyle = '#fcf6e8';
    ctx.fillRect(296, 72, 180, 118);
    ctx.fillStyle = '#181412';
    ctx.fillRect(296, 130, 180, 3);
    ctx.fillStyle = '#194d8c';
    ctx.font = '900 76px Georgia, serif';
    ctx.fillText(String(rivalPts).padStart(2, '0'), 386, 134);

    tex.needsUpdate = true;
  };

  draw(0, 0, 'CLUB RALLY · 1978');
  return { tex, draw };
}

function createSparkTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,248,1)');
  g.addColorStop(0.32, 'rgba(255,222,126,0.90)');
  g.addColorStop(0.7, 'rgba(255,152,52,0.26)');
  g.addColorStop(1, 'rgba(255,120,25,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Warm Golden-Hour Retro Sports Hall PMREM Environment (Crisp specular reflections on ball & lacquered table!)
function createArenaEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color('#1c1412');

  const overhead = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff5dc').multiplyScalar(2.8), side: THREE.DoubleSide })
  );
  overhead.position.set(0, 8, 1.5);
  overhead.lookAt(0, 0, 0);
  s.add(overhead);

  const warmSun = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffaa54').multiplyScalar(2.2), side: THREE.DoubleSide })
  );
  warmSun.position.set(-7, 4, -2);
  warmSun.lookAt(0, 0, 0);
  s.add(warmSun);

  const skyRim = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ad0ff').multiplyScalar(1.6), side: THREE.DoubleSide })
  );
  skyRim.position.set(7, 4, 2);
  skyRim.lookAt(0, 0, 0);
  s.add(skyRim);

  const rt = pmrem.fromScene(s, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createRallyTextures(renderer) {
  return {
    tableTop: createTableTopTexture(),
    parquet: createParquetTextures(),
    rubberRed: createPaddleRubberTexture('#c81c28', '#8a1019', 'RALLY PRO'),
    rubberBlue: createPaddleRubberTexture('#194e8c', '#103460', 'CHAMP 78'),
    handleWood: createHandleWoodTexture(),
    net: createNetTexture(),
    scoreboard: createScoreboardCanvas(),
    spark: createSparkTexture(),
    envMap: createArenaEnvMap(renderer),
  };
}
