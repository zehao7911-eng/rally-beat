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

// 1. Museum-Grade Satin Emerald-Teal Championship Table Surface + Subtle Gold Corner Crests
function createTableTopTextures() {
  const w = 1024;
  const h = 1600;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Rich sunlit tournament emerald-teal satin lacquer gradient
  const g = ctx.createRadialGradient(w * 0.5, h * 0.48, 50, w * 0.5, h * 0.5, h * 0.68);
  g.addColorStop(0, '#168a74');
  g.addColorStop(0.55, '#0f6e5c');
  g.addColorStop(1, '#084e42');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Soft warm sunlit sheen pool across center court
  const pool = ctx.createRadialGradient(w * 0.46, h * 0.46, 20, w * 0.5, h * 0.5, w * 0.56);
  pool.addColorStop(0, 'rgba(255, 250, 224, 0.11)');
  pool.addColorStop(1, 'rgba(255, 250, 224, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, w, h);

  // Ultra-fine matte anti-glare micro-stipple (zero vertical streaks!)
  const rng = createNoise(1978);
  for (let i = 0; i < 3600; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 252, 240, 0.019)' : 'rgba(4, 24, 20, 0.022)';
    ctx.fillRect(x, y, 2.5, 2.5);
  }

  // Delicate brushed-gold vintage pinstripe framing inside perimeter
  ctx.strokeStyle = 'rgba(248, 218, 138, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  // Small vintage gold corner diamond ornaments
  ctx.fillStyle = 'rgba(248, 218, 138, 0.36)';
  [[66, 66], [w - 66, 66], [66, h - 66], [w - 66, h - 66]].forEach(([dx, dy]) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  });

  // Razor-sharp Official Tournament Ivory Perimeter Lines
  ctx.strokeStyle = '#fdfbf2';
  ctx.lineWidth = 22;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Crisp Center Doubles Service Line
  ctx.fillStyle = 'rgba(253, 251, 242, 0.92)';
  ctx.fillRect(w * 0.5 - 5, 24, 10, h - 48);

  // Realistic soft contact shadow underneath the braided center net
  const netGrad = ctx.createLinearGradient(0, h * 0.5 - 30, 0, h * 0.5 + 30);
  netGrad.addColorStop(0, 'rgba(4, 24, 20, 0)');
  netGrad.addColorStop(0.5, 'rgba(4, 24, 20, 0.38)');
  netGrad.addColorStop(1, 'rgba(4, 24, 20, 0)');
  ctx.fillStyle = netGrad;
  ctx.fillRect(24, h * 0.5 - 30, w - 48, 60);

  // Tasteful vintage athletic club watermark typography
  ctx.save();
  ctx.fillStyle = 'rgba(252, 244, 218, 0.17)';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOKYO CLUB · 1978', w * 0.5, h * 0.895);
  ctx.fillText('CHAMPIONSHIP COURT', w * 0.5, h * 0.125);
  ctx.restore();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  // Satin roughness map
  const rc = makeCanvas(512, 512);
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#5a5a5a';
  rctx.fillRect(0, 0, 512, 512);
  rctx.strokeStyle = '#363636';
  rctx.lineWidth = 12;
  rctx.strokeRect(12, 12, 488, 488);
  rctx.fillStyle = '#444444';
  rctx.fillRect(253, 12, 6, 488);
  const rough = new THREE.CanvasTexture(rc);

  return { map, rough };
}

// 2. Sunlit Honey-Maple Gymnasium Hardwood Floor
function createParquetTextures() {
  const size = 512;
  const diff = makeCanvas(size, size);
  const ctx = diff.getContext('2d');
  const rng = createNoise(4211);

  ctx.fillStyle = '#d69c5a';
  ctx.fillRect(0, 0, size, size);

  const strips = 16;
  const sw = size / strips;
  for (let i = 0; i < strips; i++) {
    let y = -(rng() * 80);
    while (y < size) {
      const len = 96 + rng() * 110;
      const shade = 0.88 + rng() * 0.22;
      const r = Math.min(255, Math.floor(212 * shade));
      const g = Math.min(255, Math.floor(150 * shade));
      const b = Math.min(255, Math.floor(86 * shade));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(i * sw, y, sw, len);

      ctx.fillStyle = 'rgba(130, 74, 28, 0.11)';
      ctx.fillRect(i * sw + rng() * (sw - 4), y, 3, len);

      ctx.strokeStyle = 'rgba(104, 58, 22, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(i * sw, y, sw, len);
      y += len;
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

// 3. Warm Honey-Cedar Vertical Acoustic Gym Wall Slats
function createWoodSlatsTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const rng = createNoise(7819);
  ctx.fillStyle = '#5c3318';
  ctx.fillRect(0, 0, 512, 256);

  const slats = 24;
  const w = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const shade = 0.88 + rng() * 0.22;
    ctx.fillStyle = `rgb(${Math.floor(194 * shade)}, ${Math.floor(124 * shade)}, ${Math.floor(66 * shade)})`;
    ctx.fillRect(i * w + 2, 0, w - 4, 256);
    ctx.fillStyle = 'rgba(255, 232, 186, 0.16)';
    ctx.fillRect(i * w + 2, 0, 2.5, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Glowing Golden-Hour Coastal Sunset Sky & Sunlit Clerestory Window Mullions
function createSunWindowTexture() {
  const c = makeCanvas(256, 384);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#6a96cc');
  g.addColorStop(0.32, '#f2a878');
  g.addColorStop(0.68, '#ffdc96');
  g.addColorStop(1, '#fff8dc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = 'rgba(255, 250, 232, 0.45)';
  ctx.beginPath();
  ctx.ellipse(76, 175, 68, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(178, 215, 76, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  const sun = ctx.createRadialGradient(130, 285, 10, 130, 285, 120);
  sun.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 226, 146, 0.55)');
  sun.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#5e341a';
  ctx.fillRect(122, 0, 12, 384);
  ctx.fillRect(0, 122, 256, 12);
  ctx.fillRect(0, 250, 256, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Retro 1978 Tokyo Table-Tennis Club Graphic Art Posters
function createClubPosterTexture(variant = 0) {
  const c = makeCanvas(256, 340);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbf2dc';
  ctx.fillRect(0, 0, 256, 340);

  if (variant === 0) {
    ctx.fillStyle = '#0e6a59';
    ctx.fillRect(16, 16, 224, 210);
    ctx.fillStyle = '#d92c34';
    ctx.beginPath();
    ctx.arc(128, 124, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9ea';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(28, 195);
    ctx.quadraticCurveTo(128, 52, 228, 178);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(168, 96, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#241a16';
    ctx.font = '900 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOKYO 78', 128, 266);
    ctx.fillStyle = '#b8242c';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('RALLY CHAMPIONSHIP', 128, 294);
    ctx.fillStyle = '#0e6a59';
    ctx.fillRect(46, 308, 164, 6);
  } else {
    ctx.fillStyle = '#184e8c';
    ctx.fillRect(16, 16, 224, 210);
    ctx.fillStyle = '#f2bf48';
    ctx.beginPath();
    ctx.moveTo(16, 226);
    ctx.lineTo(240, 96);
    ctx.lineTo(240, 226);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d92c34';
    ctx.beginPath();
    ctx.arc(105, 118, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(166, 98, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#184e8c';
    ctx.font = '900 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLUB OPEN', 128, 266);
    ctx.fillStyle = '#382a20';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('SPIN · SMASH · GROOVE', 128, 294);
    ctx.fillStyle = '#d92c34';
    ctx.fillRect(46, 308, 164, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 6. Pro Micro-Pimpled Championship Rubber Sheet + Tactile Bump Map + 5-Ply Wood Edge
function createPaddleRubberTexture(baseHex, deepHex, badgeHex, label) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.45, size * 0.36, 12, size * 0.5, size * 0.5, size * 0.62);
  g.addColorStop(0, baseHex);
  g.addColorStop(1, deepHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 32; row++) {
    const y = 6 + row * 8;
    const off = (row % 2) * 4;
    for (let col = 0; col < 32; col++) {
      const x = 4 + col * 8 + off;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
      ctx.beginPath();
      ctx.arc(x + 0.8, y + 1.0, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Curved Championship Brand Throat Tape & Gold Foil Seal
  ctx.fillStyle = badgeHex;
  ctx.fillRect(28, size - 60, size - 56, 36);
  ctx.fillStyle = '#f8d26e';
  ctx.fillRect(28, size - 60, size - 56, 3);
  ctx.fillRect(28, size - 27, size - 56, 3);

  ctx.fillStyle = '#fff9e6';
  ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size * 0.5, size - 42);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRubberBumpTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < 16; row++) {
    const y = 4 + row * 8;
    const off = (row % 2) * 4;
    for (let col = 0; col < 16; col++) {
      const x = 4 + col * 8 + off;
      const g = ctx.createRadialGradient(x, y, 0.2, x, y, 2.6);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#686868');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// Authentic 5-Ply Laminated Wood Core Rim Texture (cream maple + dark walnut core stripes!)
function createPlywoodEdgeTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f0cc96';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#7a4522';
  ctx.fillRect(0, 12, 64, 8);
  ctx.fillRect(0, 44, 64, 8);
  ctx.fillStyle = '#ffe5b8';
  ctx.fillRect(0, 26, 64, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Knitted Terry-Cloth Athletic Sweatband Texture with Crisp Varsity Red & Navy Stripes!
function createSweatbandTexture() {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(0, 0, 256, 128);
  // Subtle terry rib knit lines
  ctx.fillStyle = 'rgba(180, 165, 142, 0.18)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 2, 128);
  }
  // Twin iconic 70s varsity stripes around tube circumference!
  ctx.fillStyle = '#d82230';
  ctx.fillRect(0, 22, 256, 22);
  ctx.fillStyle = '#184e8c';
  ctx.fillRect(0, 84, 256, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Laminated Maple / Walnut / Cream Racing-Stripe Flared Handle Grip
function createHandleWoodTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8874b';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#4a2412';
  ctx.fillRect(20, 0, 14, 256);
  ctx.fillRect(94, 0, 14, 256);
  ctx.fillStyle = '#fae4b0';
  ctx.fillRect(54, 0, 20, 256);
  ctx.fillStyle = '#c81c28';
  ctx.fillRect(61, 0, 6, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 8. Crisp Transparent Braided White Cotton Net Mesh
function createNetTexture() {
  const w = 512;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(250, 248, 240, 0.86)';
  ctx.lineWidth = 2.4;
  for (let x = 0; x <= w; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 22; y <= h; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#fffef8';
  ctx.fillRect(0, 0, w, 22);
  ctx.fillStyle = '#d4222c';
  ctx.fillRect(0, 18, w, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Cute Crowd Cheer Fan Sign Texture ("GO!" / "★78")
function createCheerSignTexture(text = 'GO!', bg = '#ffe066', fg = '#a81822') {
  const c = makeCanvas(128, 84);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 84);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 76);
  ctx.fillStyle = fg;
  ctx.font = '900 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 10. Live Dynamic 3D Vintage Brass & Ivory Flip-Card Scoreboard (with FEVER gold header!)
export function createScoreboardCanvas() {
  const c = makeCanvas(512, 220);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (playerPts, rivalPts, statusText = 'TOKYO CLUB · 1978', fever = false) => {
    ctx.fillStyle = '#18242b';
    ctx.fillRect(0, 0, 512, 220);
    ctx.strokeStyle = fever ? '#fff08a' : '#f2c966';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 204);

    // Top vintage banner bar (flashes gold in FEVER!)
    ctx.fillStyle = fever ? '#d98a14' : '#b8202c';
    ctx.fillRect(20, 20, 472, 38);
    ctx.fillStyle = fever ? '#1c1206' : '#fff7e0';
    ctx.font = '900 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, 256, 39);

    // Left Flip Card (YOU — Crimson)
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(36, 72, 180, 120);
    ctx.fillStyle = 'rgba(24, 36, 43, 0.22)';
    ctx.fillRect(36, 131, 180, 3);
    ctx.fillStyle = '#c81c28';
    ctx.font = '900 80px Georgia, serif';
    ctx.fillText(String(playerPts).padStart(2, '0'), 126, 136);

    // Brass hinge rings
    ctx.fillStyle = '#d6a43e';
    [76, 176, 336, 436].forEach((hx) => {
      ctx.beginPath();
      ctx.arc(hx, 76, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#f5cf72';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('—', 256, 134);

    // Right Flip Card (ACE 78 — Royal Cobalt)
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(296, 72, 180, 120);
    ctx.fillStyle = 'rgba(24, 36, 43, 0.22)';
    ctx.fillRect(296, 131, 180, 3);
    ctx.fillStyle = '#18549c';
    ctx.font = '900 80px Georgia, serif';
    ctx.fillText(String(rivalPts).padStart(2, '0'), 386, 136);

    tex.needsUpdate = true;
  };

  draw(0, 0, 'TOKYO CLUB · 1978', false);
  return { tex, draw };
}

function createSparkTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,250,1)');
  g.addColorStop(0.32, 'rgba(255,228,132,0.92)');
  g.addColorStop(0.7, 'rgba(255,156,56,0.28)');
  g.addColorStop(1, 'rgba(255,120,25,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArenaEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color('#4a3c32');

  const overhead = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff9e8').multiplyScalar(3.0), side: THREE.DoubleSide })
  );
  overhead.position.set(0, 8, 1.5);
  overhead.lookAt(0, 0, 0);
  s.add(overhead);

  const warmSun = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 9),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc470').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  warmSun.position.set(-7, 4, -2);
  warmSun.lookAt(0, 0, 0);
  s.add(warmSun);

  const skyBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#b6e0ff').multiplyScalar(1.9), side: THREE.DoubleSide })
  );
  skyBounce.position.set(7, 4, 2);
  skyBounce.lookAt(0, 0, 0);
  s.add(skyBounce);

  const emeraldBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#198c72').multiplyScalar(0.9), side: THREE.DoubleSide })
  );
  emeraldBounce.position.set(0, -6, 0);
  emeraldBounce.lookAt(0, 0, 0);
  s.add(emeraldBounce);

  const rt = pmrem.fromScene(s, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createRallyTextures(renderer) {
  const table = createTableTopTextures();
  return {
    tableTop: table.map,
    tableRough: table.rough,
    parquet: createParquetTextures(),
    woodSlats: createWoodSlatsTexture(),
    sunWindow: createSunWindowTexture(),
    posterLeft: createClubPosterTexture(0),
    posterRight: createClubPosterTexture(1),
    rubberRed: createPaddleRubberTexture('#e62b36', '#a8121c', '#6e0d15', 'RALLY PRO'),
    rubberBlue: createPaddleRubberTexture('#2268c4', '#123e7d', '#0b254d', 'ACE · 78'),
    rubberBump: createRubberBumpTexture(),
    plywoodEdge: createPlywoodEdgeTexture(),
    sweatbandTex: createSweatbandTexture(),
    handleWood: createHandleWoodTexture(),
    net: createNetTexture(),
    signGo: createCheerSignTexture('GO!', '#ffe268', '#b81c26'),
    signAce: createCheerSignTexture('★78', '#fff8e8', '#145294'),
    scoreboard: createScoreboardCanvas(),
    spark: createSparkTexture(),
    envMap: createArenaEnvMap(renderer),
  };
}
