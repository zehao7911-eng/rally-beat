import * as THREE from '../vendor/three.module.min.js';

function createPaddleBladeShape(scale = 1.0) {
  const s = new THREE.Shape();
  s.moveTo(-0.072 * scale, -0.33 * scale);
  s.quadraticCurveTo(-0.33 * scale, -0.21 * scale, -0.33 * scale, 0.04 * scale);
  s.quadraticCurveTo(-0.33 * scale, 0.35 * scale, 0, 0.38 * scale);
  s.quadraticCurveTo(0.33 * scale, 0.35 * scale, 0.33 * scale, 0.04 * scale);
  s.quadraticCurveTo(0.33 * scale, -0.21 * scale, 0.072 * scale, -0.33 * scale);
  s.closePath();
  return s;
}

function normalizeShapeUVs(geo) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const dx = Math.max(0.001, bb.max.x - bb.min.x);
  const dy = Math.max(0.001, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / dx, (pos.getY(i) - bb.min.y) / dy);
  }
  uv.needsUpdate = true;
}

function createWoodCoreGeometry() {
  const geo = new THREE.ExtrudeGeometry(createPaddleBladeShape(1.035), {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 28,
  });
  geo.translate(0, 0, -0.018);
  normalizeShapeUVs(geo);
  return geo;
}

function createRubberFaceGeometry() {
  const geo = new THREE.ExtrudeGeometry(createPaddleBladeShape(0.992), {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.translate(0, 0, -0.006);
  normalizeShapeUVs(geo);
  return geo;
}

function createFlaredHandleGeometry() {
  // Authentic sculpted championship flared (FL) ergonomic ping-pong handle!
  const pts = [
    new THREE.Vector2(0.001, -0.38),
    new THREE.Vector2(0.078, -0.38),
    new THREE.Vector2(0.082, -0.35),
    new THREE.Vector2(0.068, -0.26),
    new THREE.Vector2(0.052, -0.14),
    new THREE.Vector2(0.048, -0.04),
    new THREE.Vector2(0.064, 0.03),
    new THREE.Vector2(0.001, 0.04),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(1.0, 1.0, 0.68); // Slight oval cross-section like a real handle!
  return geo;
}

function createHeroTrophyCupGeometry() {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.23, 0.05),
    new THREE.Vector2(0.16, 0.09),
    new THREE.Vector2(0.075, 0.14),
    new THREE.Vector2(0.095, 0.21), // fluted knop ring
    new THREE.Vector2(0.065, 0.28),
    new THREE.Vector2(0.085, 0.36),
    new THREE.Vector2(0.23, 0.48),
    new THREE.Vector2(0.31, 0.68),
    new THREE.Vector2(0.35, 0.90),
    new THREE.Vector2(0.37, 0.94), // rolled lip
    new THREE.Vector2(0.33, 0.96),
    new THREE.Vector2(0.29, 0.90),
    new THREE.Vector2(0.25, 0.66),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.001, 0.46),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

function createStarShape(outerR = 0.14, innerR = 0.062) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export class RallyArenaScene {
  constructor(renderer, textures) {
    this.renderer = renderer;
    this.textures = textures;
    this.scene = new THREE.Scene();
    // Sunlit Golden-Hour Tokyo 1978 Pavilion — bright, crisp, warm, NEVER muddy dark brown!
    this.scene.background = new THREE.Color('#eedec6');
    this.scene.fog = new THREE.FogExp2('#ebd8bd', 0.017);
    this.scene.environment = textures.envMap;

    // 9:16 Vertical Down-the-Line Championship Camera!
    this.baseFov = 41;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 390 / 844, 0.1, 55);
    this.baseCamPos = new THREE.Vector3(0, 2.58, 5.28);
    this.baseLookAt = new THREE.Vector3(0, 0.44, -0.72);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    // State
    this.phase = 1;
    this.comboHeat = 0;
    this.beatPulse = 0;
    this.crowdCheer = 0;
    this.fovPunch = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.camKick = new THREE.Vector3();
    this.endingMode = null; // null | 'victory' | 'defeat'
    this.endingTime = 0;

    // Paddle & Ball Animation State
    this.playerSwing = 0;
    this.playerSwingType = 'normal';
    this.playerTargetX = 0;
    this.rivalSwing = 0;
    this.rivalKnockback = 0;
    this.rivalTargetX = 0;
    this.rivalChargeGlow = 0;
    this.rivalChargeType = 'normal';
    this.netRipple = 0;
    this.ballSquash = 0;

    // Active Ball Position & Trail
    this.ballPos = new THREE.Vector3(0, 0.55, -2.0);
    this.ballTrail = [];
    this.ballMode = 'normal';

    // Pools
    this.tableRipples = [];
    this.particles = [];
    this.confetti = [];
    this.spectators = [];
    this.dustMotes = [];
    this.arcBeads = [];

    this._initMaterials();
    this._initLighting();
    this._buildSunlitGymHall();
    this._buildSpectatorCrowd();
    this._buildPingPongTable();
    this._buildPaddles();
    this._buildBallAndRhythmGuides();
    this._buildScoreboardAndTrophy();
    this._buildParticlesAndConfetti();
  }

  _initMaterials() {
    const t = this.textures;
    this.mats = {
      tableTop: new THREE.MeshPhysicalMaterial({
        map: t.tableTop,
        roughnessMap: t.tableRough,
        roughness: 0.36,
        metalness: 0.04,
        clearcoat: 0.42,
        clearcoatRoughness: 0.26,
      }),
      tableTrim: new THREE.MeshStandardMaterial({
        color: '#faf5e6',
        roughness: 0.34,
        metalness: 0.08,
      }),
      tableApron: new THREE.MeshStandardMaterial({
        color: '#182b38',
        roughness: 0.42,
        metalness: 0.24,
      }),
      steelLeg: new THREE.MeshStandardMaterial({
        color: '#2a3844',
        roughness: 0.28,
        metalness: 0.82,
      }),
      parquet: new THREE.MeshPhysicalMaterial({
        map: t.parquet,
        roughness: 0.34,
        metalness: 0.04,
        clearcoat: 0.32,
        clearcoatRoughness: 0.30,
      }),
      woodSlats: new THREE.MeshStandardMaterial({
        map: t.woodSlats,
        roughness: 0.52,
        metalness: 0.04,
      }),
      walnut: new THREE.MeshStandardMaterial({
        color: '#5a321a',
        roughness: 0.44,
        metalness: 0.06,
      }),
      plywoodEdge: new THREE.MeshStandardMaterial({
        color: '#e5be86',
        roughness: 0.42,
        metalness: 0.04,
      }),
      plasterWall: new THREE.MeshStandardMaterial({
        color: '#f5ead6',
        roughness: 0.86,
      }),
      stripeCoral: new THREE.MeshStandardMaterial({
        color: '#d9483b',
        roughness: 0.62,
      }),
      stripeNavy: new THREE.MeshStandardMaterial({
        color: '#1b4776',
        roughness: 0.62,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#f2c75e',
        roughness: 0.20,
        metalness: 0.94,
      }),
      goldTrophy: new THREE.MeshPhysicalMaterial({
        color: '#ffe57a',
        emissive: '#b5720a',
        emissiveIntensity: 0.22,
        roughness: 0.14,
        metalness: 0.98,
        clearcoat: 0.85,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: '#eef4fa',
        roughness: 0.14,
        metalness: 0.96,
      }),
      rubberRed: new THREE.MeshPhysicalMaterial({
        map: t.rubberRed,
        bumpMap: t.rubberBump,
        bumpScale: 0.012,
        roughness: 0.48,
        metalness: 0.03,
        clearcoat: 0.22,
        clearcoatRoughness: 0.42,
      }),
      rubberBlack: new THREE.MeshPhysicalMaterial({
        color: '#20242c',
        bumpMap: t.rubberBump,
        bumpScale: 0.010,
        roughness: 0.50,
        clearcoat: 0.18,
      }),
      rubberBlue: new THREE.MeshPhysicalMaterial({
        map: t.rubberBlue,
        bumpMap: t.rubberBump,
        bumpScale: 0.012,
        roughness: 0.48,
        metalness: 0.03,
        clearcoat: 0.24,
        emissive: '#102e62',
        emissiveIntensity: 0.06,
      }),
      visorGlass: new THREE.MeshPhysicalMaterial({
        color: '#162436',
        emissive: '#ffa62e',
        emissiveIntensity: 0.12,
        roughness: 0.08,
        metalness: 0.65,
        clearcoat: 1.0,
      }),
      sweatbandCream: new THREE.MeshStandardMaterial({
        color: '#fff8ea',
        roughness: 0.85,
      }),
      sweatbandRed: new THREE.MeshStandardMaterial({
        color: '#dc2632',
        roughness: 0.78,
      }),
      handleWood: new THREE.MeshStandardMaterial({
        map: t.handleWood,
        roughness: 0.36,
      }),
      net: new THREE.MeshStandardMaterial({
        map: t.net,
        transparent: true,
        alphaTest: 0.06,
        side: THREE.DoubleSide,
        roughness: 0.68,
      }),
      ball: new THREE.MeshPhysicalMaterial({
        color: '#fffef8',
        emissive: '#ffdf88',
        emissiveIntensity: 0.28,
        roughness: 0.16,
        clearcoat: 0.95,
      }),
      ballBand: new THREE.MeshBasicMaterial({ color: '#e65a28' }),
      scoreboard: new THREE.MeshStandardMaterial({
        map: t.scoreboard.tex,
        emissiveMap: t.scoreboard.tex,
        emissive: '#fff4dc',
        emissiveIntensity: 0.18,
        roughness: 0.36,
      }),
      lampShade: new THREE.MeshStandardMaterial({
        color: '#13614e',
        roughness: 0.26,
        metalness: 0.38,
        side: THREE.DoubleSide,
      }),
      lampBulb: new THREE.MeshBasicMaterial({ color: '#fff7de' }),
      pennantRed: new THREE.MeshStandardMaterial({ color: '#d82c36', roughness: 0.65, side: THREE.DoubleSide }),
      pennantGold: new THREE.MeshStandardMaterial({ color: '#f5c044', roughness: 0.65, side: THREE.DoubleSide }),
      pennantTeal: new THREE.MeshStandardMaterial({ color: '#14826d', roughness: 0.65, side: THREE.DoubleSide }),
      pennantCream: new THREE.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.65, side: THREE.DoubleSide }),
      terracotta: new THREE.MeshStandardMaterial({ color: '#c45b38', roughness: 0.78 }),
      foliage: new THREE.MeshStandardMaterial({ color: '#277a4d', roughness: 0.56, side: THREE.DoubleSide }),
      sunWindow: new THREE.MeshBasicMaterial({ map: t.sunWindow }),
      posterLeft: new THREE.MeshStandardMaterial({ map: t.posterLeft, roughness: 0.52 }),
      posterRight: new THREE.MeshStandardMaterial({ map: t.posterRight, roughness: 0.52 }),
      beachBall: new THREE.MeshPhysicalMaterial({ color: '#ff4e6a', roughness: 0.24, clearcoat: 0.7 }),
    };
  }

  _initLighting() {
    // Bright sunlit indoor gymnasium ambient sky/wood bounce!
    const hemi = new THREE.HemisphereLight('#fff8ea', '#b88552', 1.28);
    this.scene.add(hemi);

    // Warm Golden-Hour Sun + Championship Overhead Key Light (crisp shadows on emerald court & hardwood!)
    this.keyLight = new THREE.DirectionalLight('#fff0d2', 1.95);
    this.keyLight.position.set(2.2, 7.6, 3.6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1.5;
    this.keyLight.shadow.camera.far = 19;
    this.keyLight.shadow.camera.left = -3.8;
    this.keyLight.shadow.camera.right = 3.8;
    this.keyLight.shadow.camera.top = 4.6;
    this.keyLight.shadow.camera.bottom = -4.6;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.022;
    this.scene.add(this.keyLight);

    // Warm Coastal Golden Sunset Back-Left Fill
    const sunFill = new THREE.DirectionalLight('#ffbe74', 1.05);
    sunFill.position.set(-5.2, 4.4, -3.5);
    this.scene.add(sunFill);

    // Crisp Cool Sky Rim on Right for Sculpted Paddle & Trophy Silhouettes
    const rim = new THREE.DirectionalLight('#b4dcff', 0.85);
    rim.position.set(4.6, 3.8, -2.0);
    this.scene.add(rim);

    // Dynamic Ball Glow Point Light
    this.ballLight = new THREE.PointLight('#ffe688', 1.15, 4.2, 1.5);
    this.ballLight.position.set(0, 0.8, 0);
    this.scene.add(this.ballLight);
  }

  _buildSunlitGymHall() {
    // 1. Polished Honey-Maple Gymnasium Hardwood Floor (y = -1.15)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 22), this.mats.parquet);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.15, -1.0);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Crisp Painted Vintage Athletic Court Floor Boundary Lines around the Ping-Pong Arena!
    const lineMat = new THREE.MeshBasicMaterial({ color: '#fff8ea', transparent: true, opacity: 0.72 });
    const courtRingW = 4.4;
    const courtRingL = 7.4;
    const lineH = -1.142;
    [
      [0, -courtRingL * 0.5, courtRingW, 0.09],
      [0, courtRingL * 0.5, courtRingW, 0.09],
      [-courtRingW * 0.5, 0, 0.09, courtRingL],
      [courtRingW * 0.5, 0, 0.09, courtRingL],
    ].forEach(([lx, lz, w, l]) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, l), lineMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, lineH, lz);
      this.scene.add(strip);
    });

    // 2. Warm Cream-Plaster Architectural Gym Walls (Back + Left + Right!)
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), this.mats.plasterWall);
    backWall.position.set(0, 3.6, -6.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    [-5.6, 5.6].forEach((sx) => {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), this.mats.plasterWall);
      sideWall.position.set(sx, 3.6, -0.5);
      sideWall.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(sideWall);
    });

    // 3. Warm Honey-Cedar Vertical Acoustic Wall Paneling Wainscoting + Racing Stripe!
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(16, 2.35, 0.14), this.mats.woodSlats);
    wainscot.position.set(0, 0.02, -6.12);
    this.scene.add(wainscot);

    const dadoRail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.11, 0.22), this.mats.walnut);
    dadoRail.position.set(0, 1.22, -6.08);
    this.scene.add(dadoRail);

    // Vintage 1978 Athletic Club Dual Racing Stripes along the cream upper wall!
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 0.04), this.mats.stripeNavy);
    stripe1.position.set(0, 1.48, -6.16);
    this.scene.add(stripe1);
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.04), this.mats.stripeCoral);
    stripe2.position.set(0, 1.66, -6.16);
    this.scene.add(stripe2);

    // 4. 3 Tall Glowing Golden-Hour Clerestory Windows + Volumetric Diagonal Sunbeams!
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ffe5a0',
      transparent: true,
      opacity: 0.095,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    [-2.55, 0, 2.55].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.28, 0.18), this.mats.walnut);
      frame.position.set(wx, 3.15, -6.10);
      this.scene.add(frame);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 0.30), this.mats.walnut);
      sill.position.set(wx, 2.00, -6.02);
      this.scene.add(sill);

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.04), this.mats.sunWindow);
      pane.position.set(wx, 3.15, -5.99);
      this.scene.add(pane);

      // Soft warm diagonal sunbeam shaft streaming down toward the emerald court!
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 5.4), beamMat);
      beam.position.set(wx * 0.72 + 0.35, 1.6, -3.6);
      beam.rotation.set(-0.55, 0, -0.18);
      this.scene.add(beam);
    });

    // 5. Two Framed Vintage 1978 Tokyo Club Posters flanking the scoreboard!
    [
      { x: -2.42, mat: this.mats.posterLeft },
      { x: 2.42, mat: this.mats.posterRight },
    ].forEach(({ x, mat }) => {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.38, 0.08), this.mats.walnut);
      fr.position.set(x, 0.85, -6.02);
      this.scene.add(fr);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24), mat);
      art.position.set(x, 0.85, -5.97);
      this.scene.add(art);
    });

    // 6. Sculpted Timber Ceiling Beam + Colorful Championship Pennant Bunting!
    const roofBeam = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 0.34), this.mats.walnut);
    roofBeam.position.set(0, 4.35, -3.6);
    this.scene.add(roofBeam);

    const pMats = [this.mats.pennantRed, this.mats.pennantGold, this.mats.pennantTeal, this.mats.pennantCream];
    const triGeo = new THREE.ConeGeometry(0.16, 0.32, 3);
    for (let i = -7; i <= 7; i++) {
      const px = i * 0.42;
      const sag = Math.pow(i / 7, 2) * 0.36;
      const flag = new THREE.Mesh(triGeo, pMats[Math.abs(i) % 4]);
      flag.rotation.z = Math.PI;
      flag.position.set(px, 2.95 + sag, -4.55);
      this.scene.add(flag);
    }

    // 7. Twin Mid-Century Emerald-Enamel & Brass Overhead Sports Lamps!
    [-1.15, 1.15].forEach((lx) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.6, 8), this.mats.walnut);
      cord.position.set(lx, 4.35, -0.35);
      this.scene.add(cord);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.12, 14), this.mats.brass);
      cap.position.set(lx, 3.62, -0.35);
      this.scene.add(cap);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.26, 22, 1, true), this.mats.lampShade);
      shade.position.set(lx, 3.45, -0.35);
      this.scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 12), this.mats.lampBulb);
      bulb.position.set(lx, 3.35, -0.35);
      this.scene.add(bulb);
    });

    // 8. Lush Potted Monstera / Ficus Club Plants in Terracotta Planters!
    [-3.15, 3.15].forEach((px, idx) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, -1.15, -4.65);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 16), this.mats.terracotta);
      pot.position.y = 0.28;
      pot.castShadow = true;
      pGrp.add(pot);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.34, 0.08, 16), this.mats.terracotta);
      rim.position.y = 0.54;
      pGrp.add(rim);
      const leafGeo = new THREE.SphereGeometry(0.24, 10, 8);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + idx;
        const leaf = new THREE.Mesh(leafGeo, this.mats.foliage);
        leaf.scale.set(0.75, 1.65, 0.28);
        leaf.position.set(Math.cos(a) * 0.22, 0.85 + (k % 2) * 0.22, Math.sin(a) * 0.20);
        leaf.rotation.set(0.32 * Math.sin(a), a, -0.36 * Math.cos(a));
        pGrp.add(leaf);
      }
      this.scene.add(pGrp);
    });

    // 9. Floating Shimmering Golden Dust Motes drifting through the Sunbeams!
    const dustGeo = new THREE.SphereGeometry(0.022, 6, 6);
    const dustMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.65 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(dustGeo, dustMat);
      const d = {
        mesh: m,
        bx: (Math.random() - 0.5) * 4.6,
        by: 0.8 + Math.random() * 2.4,
        bz: -4.2 + Math.random() * 4.8,
        ph: Math.random() * 6.28,
        spd: 0.4 + Math.random() * 0.5,
      };
      m.position.set(d.bx, d.by, d.bz);
      this.scene.add(m);
      this.dustMotes.push(d);
    }
  }

  _buildSpectatorCrowd() {
    // Stepped Wooden Club Bleacher Benches on Far-Left & Far-Right with Stylized Bouncing Toy Spectators!
    const jerseyColors = ['#e84a4a', '#f2be42', '#268a74', '#3876c4', '#f28b52', '#fff4dc'];
    const headMat = new THREE.MeshStandardMaterial({ color: '#fce3c8', roughness: 0.6 });

    [-1, 1].forEach((side) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.55), this.mats.walnut);
      bench.position.set(side * 2.38, -0.58, -3.55);
      bench.rotation.y = -side * 0.24;
      bench.castShadow = true;
      bench.receiveShadow = true;
      this.scene.add(bench);

      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.72), this.mats.walnut);
      benchTop.position.set(side * 2.55, -0.18, -4.18);
      benchTop.rotation.y = -side * 0.24;
      this.scene.add(benchTop);

      // 4 Minimalist Toy-Craft Club Spectators per side (clean geometric Wii-Sports / Rhythm-Heaven charm!)
      for (let i = 0; i < 4; i++) {
        const backRow = i >= 2;
        const colIdx = (i + (side > 0 ? 3 : 0)) % jerseyColors.length;
        const jMat = new THREE.MeshStandardMaterial({ color: jerseyColors[colIdx], roughness: 0.58 });
        const spec = new THREE.Group();

        // Rounded Athletic Jersey Torso
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.22, 6, 12), jMat);
        torso.position.y = 0.22;
        spec.add(torso);

        // Clean Stylized Toy Head + Retro Club Cap/Headband (zero uncanny face!)
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), headMat);
        head.position.y = 0.52;
        spec.add(head);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.142, 0.055, 14), jMat);
        cap.position.y = 0.58;
        spec.add(cap);

        // Cute Cheering Mini-Paddle held aloft!
        const arm = new THREE.Group();
        arm.position.set(-side * 0.18, 0.34, 0.06);
        const miniStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), this.mats.handleWood);
        miniStick.position.y = 0.08;
        arm.add(miniStick);
        const miniDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 12), colIdx % 2 === 0 ? this.mats.pennantRed : this.mats.pennantGold);
        miniDisc.rotation.x = Math.PI / 2;
        miniDisc.position.y = 0.20;
        arm.add(miniDisc);
        spec.add(arm);

        const baseX = side * (1.88 + (i % 2) * 0.62 + (backRow ? 0.18 : 0));
        const baseY = backRow ? -0.10 : -0.50;
        const baseZ = backRow ? -4.15 : -3.45;
        spec.position.set(baseX, baseY, baseZ);
        spec.rotation.y = -side * 0.32;
        this.scene.add(spec);

        this.spectators.push({
          group: spec,
          arm,
          baseY,
          phase: i * 1.1 + (side > 0 ? 0.6 : 0),
          side,
        });
      }
    });
  }

  _buildPingPongTable() {
    // 1. Official Championship Satin Emerald-Teal Tabletop (2.56 wide x 4.64 long, y = 0!)
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.11, 4.64), this.mats.tableTop);
    top.position.set(0, -0.055, 0);
    top.receiveShadow = true;
    top.castShadow = true;
    this.scene.add(top);

    // 2. Crisp Rounded Ivory Perimeter Trim Molding & Brass Corner Guards
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.125, 4.70), this.mats.tableTrim);
    trimL.position.set(-1.295, -0.06, 0);
    const trimR = trimL.clone();
    trimR.position.x = 1.295;
    const trimF = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.125, 0.05), this.mats.tableTrim);
    trimF.position.set(0, -0.06, 2.335);
    const trimB = trimF.clone();
    trimB.position.z = -2.335;
    this.scene.add(trimL, trimR, trimF, trimB);

    [[-1.30, -2.34], [1.30, -2.34], [-1.30, 2.34], [1.30, 2.34]].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.135, 0.09), this.mats.brass);
      cap.position.set(cx, -0.06, cz);
      this.scene.add(cap);
    });

    // 3. Recessed Deep-Navy Championship Apron Frame + Sturdy Tubular Steel Undercarriage!
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 4.46), this.mats.tableApron);
    apron.position.set(0, -0.20, 0);
    apron.castShadow = true;
    this.scene.add(apron);

    // Subtle Brass Side Trim Accent Strip
    const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(2.41, 0.032, 4.49), this.mats.brass);
    brassStrip.position.set(0, -0.22, 0);
    this.scene.add(brassStrip);

    // Angled Championship Steel Legs + Horizontal Cross-Braces + Caster Wheels!
    [[-1.04, -1.86], [1.04, -1.86], [-1.04, 1.86], [1.04, 1.86]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.96, 12), this.mats.steelLeg);
      leg.position.set(lx, -0.68, lz);
      leg.castShadow = true;
      this.scene.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.06, 12), this.mats.brass);
      foot.position.set(lx, -1.12, lz);
      this.scene.add(foot);
    });
    // Cross-bars
    [-1.86, 1.86].forEach((lz) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.08, 10), this.mats.steelLeg);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, -0.82, lz);
      this.scene.add(bar);
    });

    // 4. High-Subdivision Braided Cotton Center Net + Sculpted Chrome Clamp Posts (z = 0!)
    this.netGeo = new THREE.PlaneGeometry(2.74, 0.34, 24, 3);
    this.netBasePos = Float32Array.from(this.netGeo.attributes.position.array);
    this.netMesh = new THREE.Mesh(this.netGeo, this.mats.net);
    this.netMesh.position.set(0, 0.17, 0);
    this.scene.add(this.netMesh);

    [-1.39, 1.39].forEach((nx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.44, 14), this.mats.chrome);
      post.position.set(nx, 0.17, 0);
      post.castShadow = true;
      this.scene.add(post);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), this.mats.brass);
      finial.position.set(nx, 0.39, 0);
      this.scene.add(finial);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.14), this.mats.tableApron);
      clamp.position.set(nx, -0.05, 0);
      this.scene.add(clamp);
    });
  }

  _buildPaddleRig(frontMat, backMat, isRival = false) {
    const grp = new THREE.Group();

    // 1. 5-Ply Laminated Hardwood Core Blade (authentic visible wood rim!)
    const core = new THREE.Mesh(createWoodCoreGeometry(), this.mats.plywoodEdge);
    core.castShadow = true;
    grp.add(core);

    // 2. Front & Back Micro-Pimpled Championship Rubber Sheets
    const front = new THREE.Mesh(createRubberFaceGeometry(), frontMat);
    front.position.z = 0.022;
    front.castShadow = true;
    grp.add(front);

    const back = new THREE.Mesh(createRubberFaceGeometry(), backMat);
    back.position.z = -0.022;
    back.rotation.y = Math.PI;
    grp.add(back);

    // 3. Sculpted Flared Ergonomic Laminated Handle + Brass Butt-Cap Medallion!
    const handle = new THREE.Mesh(createFlaredHandleGeometry(), this.mats.handleWood);
    handle.position.set(0, -0.32, 0);
    handle.castShadow = true;
    grp.add(handle);

    const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 16), this.mats.brass);
    buttCap.scale.set(1.0, 1.0, 0.68);
    buttCap.position.set(0, -0.70, 0);
    grp.add(buttCap);

    if (isRival) {
      // Charismatic "ACE 78" Rival Styling: Flush Striped Athletic Sweatband + Sleek 1978 Wraparound Aviator Shades!
      this.rivalCrown = new THREE.Group();
      const bandPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * (0.14 + (i / 16) * 0.72);
        bandPts.push(new THREE.Vector3(Math.cos(a) * 0.34, Math.sin(a) * 0.365 + 0.035, 0.0));
      }
      const bandCurve = new THREE.CatmullRomCurve3(bandPts);
      const bandMain = new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 24, 0.044, 10, false), this.mats.sweatbandCream);
      bandMain.scale.set(1.0, 1.0, 1.32);
      this.rivalCrown.add(bandMain);

      // Flush crimson racing stripe hugging the exact arc of the white terry-cloth sweatband!
      const stripePts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * (0.16 + (i / 16) * 0.68);
        stripePts.push(new THREE.Vector3(Math.cos(a) * 0.354, Math.sin(a) * 0.378 + 0.035, 0.022));
      }
      const stripeCurve = new THREE.CatmullRomCurve3(stripePts);
      const bandStripe = new THREE.Mesh(new THREE.TubeGeometry(stripeCurve, 22, 0.017, 8, false), this.mats.sweatbandRed);
      this.rivalCrown.add(bandStripe);

      // Twin Physics-Fluttering Crimson & Gold Ribbon Tails!
      this.rivalTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.044, 0.016), this.mats.sweatbandRed);
      this.rivalTail1.position.set(0.37, 0.25, -0.02);
      this.rivalTail1.rotation.z = -0.32;
      this.rivalCrown.add(this.rivalTail1);

      this.rivalTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.038, 0.016), this.mats.goldTrophy);
      this.rivalTail2.position.set(0.34, 0.18, -0.03);
      this.rivalTail2.rotation.z = -0.62;
      this.rivalCrown.add(this.rivalTail2);

      // Sleek 1978 Retro Twin-Lens Aviator Sports Shades (distinct lenses + chrome bridge + lens glint!)
      this.rivalVisor = new THREE.Group();
      this.rivalVisor.position.set(0, 0.13, 0.042);

      const lensGeo = new THREE.BoxGeometry(0.165, 0.105, 0.026);
      const frameGeo = new THREE.BoxGeometry(0.182, 0.122, 0.018);
      const glintMat = new THREE.MeshBasicMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.72 });
      [-0.105, 0.105].forEach((lx) => {
        const rim = new THREE.Mesh(frameGeo, this.mats.goldTrophy);
        rim.position.set(lx, 0, -0.004);
        rim.rotation.z = lx < 0 ? -0.06 : 0.06;
        this.rivalVisor.add(rim);

        const lens = new THREE.Mesh(lensGeo, this.mats.visorGlass);
        lens.position.set(lx, 0, 0.004);
        lens.rotation.z = lx < 0 ? -0.06 : 0.06;
        this.rivalVisor.add(lens);

        const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.016), glintMat);
        glint.position.set(lx - 0.025, 0.022, 0.019);
        glint.rotation.z = 0.42;
        this.rivalVisor.add(glint);
      });
      // Sleek top brow bridge bar connecting both lenses
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.022), this.mats.goldTrophy);
      bridge.position.set(0, 0.038, 0.004);
      this.rivalVisor.add(bridge);

      this.rivalCrown.add(this.rivalVisor);
      grp.add(this.rivalCrown);
    }

    return grp;
  }

  _buildPaddles() {
    // Player Crimson Pro Paddle — Sleek scale & ergonomic ready angle so the emerald court stays crystal-clear!
    this.playerPaddle = this._buildPaddleRig(this.mats.rubberRed, this.mats.rubberBlack, false);
    this.playerPaddle.scale.setScalar(0.84);
    this.playerPaddle.position.set(0.54, 0.42, 2.46);
    this.playerPaddle.rotation.set(-0.26, -0.28, -0.18);
    this.scene.add(this.playerPaddle);

    // Rival "ACE 78" Cobalt Champion Paddle
    this.rivalPaddle = this._buildPaddleRig(this.mats.rubberBlue, this.mats.rubberRed, true);
    this.rivalPaddle.scale.setScalar(0.96);
    this.rivalPaddle.position.set(0, 0.64, -2.40);
    this.rivalPaddle.rotation.set(0.14, 0, 0.06);
    this.scene.add(this.rivalPaddle);
  }

  _buildBallAndRhythmGuides() {
    // 1. Gleaming Sculpted 3D Celluloid Ping-Pong Ball with Authentic Rotating Star-Stripe Band!
    this.ballGroup = new THREE.Group();
    this.ballGroup.position.copy(this.ballPos);
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 20), this.mats.ball);
    this.ballMesh.castShadow = true;
    this.ballGroup.add(this.ballMesh);

    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.111, 0.008, 6, 24), this.mats.ballBand);
    this.ballGroup.add(seam);
    this.scene.add(this.ballGroup);

    // Crisp Ground Contact Shadow Disc
    this.ballShadowMat = new THREE.MeshBasicMaterial({
      color: '#04221c',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 22), this.ballShadowMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.008, 0);
    this.scene.add(this.ballShadow);

    // 2. 3D ON-TABLE LANDING TARGET BULLSEYE & CONTRACTING BEAT RING! (True 3D spatial rhythm clarity!)
    this.targetGroup = new THREE.Group();
    this.targetGroup.position.set(0, 0.014, 1.15);
    this.targetGroup.visible = false;

    this.targetCoreMat = new THREE.MeshBasicMaterial({
      color: '#ffe47a',
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coreDisc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 28), this.targetCoreMat);
    coreDisc.rotation.x = -Math.PI / 2;
    this.targetGroup.add(coreDisc);

    this.targetFixedMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const fixedRing = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.255, 32), this.targetFixedMat);
    fixedRing.rotation.x = -Math.PI / 2;
    this.targetGroup.add(fixedRing);

    this.targetShrinkMat = new THREE.MeshBasicMaterial({
      color: '#ffe47a',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.targetShrinkRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.285, 32), this.targetShrinkMat);
    this.targetShrinkRing.rotation.x = -Math.PI / 2;
    this.targetShrinkRing.position.y = 0.004;
    this.targetGroup.add(this.targetShrinkRing);
    this.scene.add(this.targetGroup);

    // 3. 3D Luminous Trajectory Arc Beads (shows exact 3D parabola / cyan banana curve / sky-lob path!)
    const beadGeo = new THREE.SphereGeometry(0.032, 10, 8);
    for (let i = 0; i < 12; i++) {
      const bm = new THREE.MeshBasicMaterial({
        color: '#ffe88a',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bead = new THREE.Mesh(beadGeo, bm);
      bead.visible = false;
      this.scene.add(bead);
      this.arcBeads.push({ mesh: bead, mat: bm });
    }

    // 4. Dramatic Volumetric Sky-Lob Spotlight Cone (descends onto court during Meteor Spike!)
    this.lobSpotMat = new THREE.MeshBasicMaterial({
      color: '#ffe878',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.lobSpotCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8, 22, 1, true), this.lobSpotMat);
    this.lobSpotCone.position.set(0, 1.9, 1.75);
    this.lobSpotCone.visible = false;
    this.scene.add(this.lobSpotCone);

    // 5. 3D Acoustic Table-Bounce Expanding Shockwave Rings Pool!
    for (let i = 0; i < 8; i++) {
      const m = new THREE.MeshBasicMaterial({
        color: '#ffe47a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.175, 32), m);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.016;
      ring.visible = false;
      this.scene.add(ring);
      this.tableRipples.push({ mesh: ring, mat: m, life: 0 });
    }
  }

  _buildScoreboardAndTrophy() {
    // Live Dynamic 3D Vintage Flip-Card Scoreboard with Brass Frame!
    const sbGroup = new THREE.Group();
    sbGroup.position.set(0, 1.48, -3.65);
    this.scene.add(sbGroup);

    const frameBack = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.86, 0.12), this.mats.walnut);
    frameBack.position.z = -0.02;
    frameBack.castShadow = true;
    sbGroup.add(frameBack);

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.10), this.mats.scoreboard);
    sbGroup.add(board);

    [-0.68, 0.68].forEach((lx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.55, 12), this.mats.brass);
      stand.position.set(lx, -1.16, 0);
      sbGroup.add(stand);
    });
    this.scoreboardGroup = sbGroup;

    // HERO VICTORY CHAMPIONSHIP TROPHY (Multi-tiered walnut & brass plinth + S-curve golden handles + floating star!)
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 0.01, -0.42);
    this.trophyGroup.scale.setScalar(0.01);
    this.trophyGroup.visible = false;

    const plinthBot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 24), this.mats.walnut);
    plinthBot.position.y = 0.06;
    plinthBot.castShadow = true;
    this.trophyGroup.add(plinthBot);

    const plinthRing = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.06, 24), this.mats.brass);
    plinthRing.position.y = 0.15;
    this.trophyGroup.add(plinthRing);

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.02), this.mats.goldTrophy);
    plaque.position.set(0, 0.065, 0.36);
    this.trophyGroup.add(plaque);

    const cup = new THREE.Mesh(createHeroTrophyCupGeometry(), this.mats.goldTrophy);
    cup.position.y = 0.18;
    cup.castShadow = true;
    this.trophyGroup.add(cup);

    // Symmetric Sculpted S-Curve Golden Ribbon Handles!
    [-1, 1].forEach((s) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.31, 0.96, 0),
        new THREE.Vector3(s * 0.48, 0.94, 0),
        new THREE.Vector3(s * 0.50, 0.78, 0),
        new THREE.Vector3(s * 0.39, 0.65, 0),
        new THREE.Vector3(s * 0.25, 0.62, 0),
      ]);
      const hdl = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 22, 0.026, 10, false), this.mats.goldTrophy);
      hdl.castShadow = true;
      this.trophyGroup.add(hdl);
    });

    // Floating Rotating 3D Golden Star Crest above the Trophy!
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.15, 0.065), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    starGeo.translate(0, 0, -0.02);
    this.trophyStar = new THREE.Mesh(starGeo, this.mats.goldTrophy);
    this.trophyStar.position.y = 1.38;
    this.trophyGroup.add(this.trophyStar);

    // Subtle Warm Golden Victory Halo Beam BEHIND Trophy (never washes out the CHAMPION! scoreboard!)
    const vBeamMat = new THREE.MeshBasicMaterial({
      color: '#ffdf78',
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.victoryBeam = new THREE.Mesh(new THREE.ConeGeometry(0.76, 3.4, 24, 1, true), vBeamMat);
    this.victoryBeam.position.set(0, 1.72, -0.10);
    this.trophyGroup.add(this.victoryBeam);

    this.scene.add(this.trophyGroup);

    // Comical Defeat Giant Beach Ball!
    this.beachBall = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), this.mats.beachBall);
    this.beachBall.position.set(0, 2.8, 1.4);
    this.beachBall.visible = false;
    this.scene.add(this.beachBall);
  }

  _buildParticlesAndConfetti() {
    const maxP = 120;
    this.pPos = new Float32Array(maxP * 3);
    this.pCol = new Float32Array(maxP * 3);
    for (let i = 0; i < maxP; i++) {
      this.pPos[i * 3 + 1] = -999;
      this.particles.push({
        active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1, r: 1, g: 0.85, b: 0.4,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    const mat = new THREE.PointsMaterial({
      map: this.textures.spark,
      size: 0.30,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstPoints.renderOrder = 25;
    this.scene.add(this.burstPoints);

    // Celebratory Gold, Crimson, Teal & Ivory Confetti!
    const cGeo = new THREE.PlaneGeometry(0.11, 0.065);
    const cMats = [this.mats.goldTrophy, this.mats.pennantRed, this.mats.pennantTeal, this.mats.pennantCream];
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(cGeo, cMats[i % 4]);
      m.visible = false;
      this.scene.add(m);
      this.confetti.push({
        mesh: m,
        x: (Math.random() - 0.5) * 3.8,
        y: 1.0 + Math.random() * 2.8,
        z: -2.6 + Math.random() * 4.6,
        vy: 0.52 + Math.random() * 0.48,
        ph: Math.random() * 6.28,
      });
    }
  }

  spawnTableRipple(x, z, hex = '#ffe47a') {
    for (let i = 0; i < this.tableRipples.length; i++) {
      const r = this.tableRipples[i];
      if (r.life <= 0) {
        r.life = 1.0;
        r.mesh.visible = true;
        r.mesh.position.set(x, 0.016, z);
        r.mesh.scale.setScalar(0.55);
        r.mat.color.set(hex);
        break;
      }
    }
  }

  spawnSparks(pos, count = 24, hex = '#ffe278', spdMul = 2.8) {
    const c = new THREE.Color(hex);
    let n = 0;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = pos.x; p.y = pos.y; p.z = pos.z;
        const a = Math.random() * Math.PI * 2;
        const spd = 1.0 + Math.random() * spdMul;
        p.vx = Math.cos(a) * spd;
        p.vy = 1.3 + Math.random() * spdMul * 0.9;
        p.vz = Math.sin(a) * spd;
        p.life = 0;
        p.maxLife = 0.38 + Math.random() * 0.34;
        p.r = c.r; p.g = c.g; p.b = c.b;
        n++;
      }
    }
  }

  updateScoreboard(playerPts, rivalPts, statusText) {
    this.textures.scoreboard.draw(playerPts, rivalPts, statusText);
  }

  updateCameraAspect(aspect) {
    this.camera.aspect = aspect;
    const zoom = THREE.MathUtils.clamp(1.20 - (aspect - 0.46) * 0.86, 0.88, 1.22);
    this.baseCamPos.set(0, 2.52 * zoom, 5.20 * zoom);
    this.baseLookAt.set(0, 0.48, -0.78);
    this.camera.updateProjectionMatrix();
  }

  projectToScreen(pos) {
    const v = pos.clone();
    v.project(this.camera);
    return { nx: v.x * 0.5 + 0.5, ny: -v.y * 0.5 + 0.5 };
  }

  resetForTrack() {
    this.phase = 1;
    this.comboHeat = 0;
    this.crowdCheer = 0;
    this.fovPunch = 0;
    this.endingMode = null;
    this.endingTime = 0;
    this.playerSwing = 0;
    this.rivalSwing = 0;
    this.rivalKnockback = 0;
    this.rivalChargeGlow = 0;
    this.rivalChargeType = 'normal';
    this.netRipple = 0;
    this.ballSquash = 0;
    this.ballTrail = [];
    this.trophyGroup.visible = false;
    this.beachBall.visible = false;
    this.targetGroup.visible = false;
    this.lobSpotCone.visible = false;
    this.arcBeads.forEach((b) => { b.mesh.visible = false; });
    this.rivalCrown.position.set(0, 0, 0);
    this.rivalCrown.rotation.set(0, 0, 0);
    this.rivalVisor.position.set(0, 0.12, 0.042);
    this.rivalVisor.rotation.set(0, 0, 0);
    this.updateScoreboard(0, 0, 'TOKYO CLUB · LIVE');
  }

  setPhase(p) {
    if (p > this.phase) {
      this.phase = p;
      this.crowdCheer = Math.max(this.crowdCheer, 1.2);
      this.triggerShake(0.065, 0.22);
      this.spawnSparks(new THREE.Vector3(0, 0.85, 0), 26, '#ffe478', 3.2);
    }
  }

  triggerPulse(s = 1) {
    this.beatPulse = Math.max(this.beatPulse, s);
  }

  triggerShake(amp = 0.06, dur = 0.18) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  triggerRivalServe(ev) {
    this.rivalSwing = 1.0;
    this.rivalTargetX = (ev.side || 0) * 0.52;
    this.ballMode = ev.type;
    this.ballSquash = 1.0;
    this.netRipple = 0.55;
    const col = ev.type === 'fast' ? '#ff6242' : (ev.type === 'curve' ? '#48e6ff' : (ev.type === 'lob' ? '#ffe672' : '#fff7dc'));
    this.spawnSparks(new THREE.Vector3(this.rivalTargetX, 0.64, -2.22), 16, col, 2.5);
  }

  triggerPlayerBounce(ev) {
    const bx = (ev.side || 0) * 0.66;
    const col = ev.type === 'fast' ? '#ff6842' : (ev.type === 'curve' ? '#48e6ff' : '#ffe478');
    this.ballSquash = 1.0;
    this.spawnTableRipple(bx, 1.15, col);
    this.spawnSparks(new THREE.Vector3(bx, 0.08, 1.15), 14, col, 1.9);
  }

  triggerPlayerSmash(ev, perfect = true) {
    this.playerSwing = 1.0;
    this.playerSwingType = ev.type;
    this.ballSquash = 1.2;
    this.netRipple = ev.type === 'lob' ? 1.4 : 0.85;
    this.fovPunch = ev.type === 'lob' ? 4.8 : (perfect ? 2.6 : 1.2);
    this.crowdCheer = Math.min(1.6, this.crowdCheer + (ev.type === 'lob' ? 1.4 : (perfect ? 0.85 : 0.35)));
    this.camKick.set((ev.side || 0) * 0.10, -0.06, -0.20);
    this.triggerShake(ev.type === 'lob' ? 0.15 : (perfect ? 0.078 : 0.04), ev.type === 'lob' ? 0.34 : 0.17);

    const col = ev.type === 'lob' ? '#fff088' : (ev.type === 'curve' ? '#58eaff' : (ev.type === 'fast' ? '#ff8248' : '#ffe278'));
    this.spawnSparks(this.ballPos, ev.type === 'lob' ? 42 : (perfect ? 28 : 16), col, ev.type === 'lob' ? 4.6 : 3.2);
    if (ev.type === 'lob') {
      this.rivalKnockback = 1.15;
    }
  }

  triggerMiss() {
    this.triggerShake(0.085, 0.22);
    this.spawnSparks(this.ballPos, 14, '#ff5c4a', 1.8);
  }

  startEnding(victory = true) {
    this.endingMode = victory ? 'victory' : 'defeat';
    this.endingTime = 0;
    this.targetGroup.visible = false;
    this.lobSpotCone.visible = false;
    this.arcBeads.forEach((b) => { b.mesh.visible = false; });
    if (victory) {
      this.rivalKnockback = 1.3;
      this.crowdCheer = 2.0;
      this.trophyGroup.visible = true;
      this.updateScoreboard(11, 0, 'CHAMPION!');
      this.spawnSparks(new THREE.Vector3(0, 0.95, -0.42), 40, '#ffe880', 4.4);
    } else {
      this.beachBall.visible = true;
      this.beachBall.position.set(0, 3.0, 1.50);
      this.updateScoreboard(0, 11, 'REMATCH?');
    }
  }

  _evalServePoint(ev, u) {
    const side = ev.side || 0;
    const serveX = side * 0.42;
    const bounceX = side * 0.66;
    const curveArc = ev.type === 'curve' ? Math.sin(u * Math.PI) * side * 0.56 : 0;
    const apexH = ev.type === 'lob' ? 2.45 : (ev.type === 'fast' ? 0.52 : 0.92);
    return {
      x: THREE.MathUtils.lerp(serveX, bounceX, u) + curveArc,
      y: THREE.MathUtils.lerp(0.62, 0.12, u) + Math.sin(u * Math.PI) * apexH,
      z: THREE.MathUtils.lerp(-2.22, 1.15, u),
    };
  }

  // Exact Beat-Locked 3D Parabolic Ball Trajectory + 3D Table Target & Luminous Arc Ribbon!
  updateBallForBeat(beat, activeEv, prevReturn) {
    if (this.endingMode) {
      this.ballGroup.visible = false;
      this.ballShadow.visible = false;
      this.targetGroup.visible = false;
      this.lobSpotCone.visible = false;
      this.arcBeads.forEach((b) => { b.mesh.visible = false; });
      return;
    }
    this.ballGroup.visible = true;
    this.ballShadow.visible = true;

    let x = 0;
    let y = 0.45;
    let z = -2.2;
    let showGuides = false;

    if (activeEv && beat >= activeEv.serveBeat && beat <= activeEv.hitBeat + 0.52) {
      showGuides = true;
      this.ballMode = activeEv.type;
      const side = activeEv.side || 0;
      const serveX = side * 0.42;
      const bounceX = side * 0.66;
      const hitX = side * 0.74;
      this.playerTargetX = hitX;
      this.rivalTargetX = serveX;

      if (beat <= activeEv.bounceBeat) {
        const u = THREE.MathUtils.clamp((beat - activeEv.serveBeat) / Math.max(0.1, activeEv.bounceBeat - activeEv.serveBeat), 0, 1);
        const pt = this._evalServePoint(activeEv, u);
        x = pt.x; y = pt.y; z = pt.z;
      } else {
        const u = THREE.MathUtils.clamp((beat - activeEv.bounceBeat) / Math.max(0.1, activeEv.hitBeat - activeEv.bounceBeat), 0, 1.35);
        const apexH = activeEv.type === 'lob' ? 1.48 : (activeEv.type === 'fast' ? 0.34 : 0.54);
        x = THREE.MathUtils.lerp(bounceX, hitX, Math.min(1.2, u));
        z = THREE.MathUtils.lerp(1.15, 2.38, u);
        y = Math.max(0.12, THREE.MathUtils.lerp(0.12, activeEv.type === 'lob' ? 0.92 : 0.56, Math.min(1, u)) + Math.sin(Math.min(1, u) * Math.PI) * apexH);
      }

      // Update 3D On-Table Landing Target Bullseye & Contracting Beat Ring!
      const totalDur = Math.max(0.4, activeEv.hitBeat - activeEv.serveBeat);
      const approach = THREE.MathUtils.clamp((activeEv.hitBeat - beat) / totalDur, 0, 1);
      const inStrike = (activeEv.hitBeat - beat) <= (activeEv.type === 'fast' ? 0.54 : 0.70);
      const guideCol = activeEv.type === 'curve' ? '#48eaff' : (activeEv.type === 'fast' ? '#ff6e3a' : (activeEv.type === 'lob' ? '#fff080' : '#ffe278'));

      this.targetGroup.visible = true;
      this.targetGroup.position.set(bounceX, 0.015, 1.15);
      this.targetCoreMat.color.set(guideCol);
      this.targetCoreMat.opacity = inStrike ? 0.56 : 0.28;
      this.targetShrinkMat.color.set(inStrike ? '#ffffff' : guideCol);
      this.targetShrinkRing.scale.setScalar(1.0 + approach * 1.95);

      // Update 3D Luminous Trajectory Arc Beads (shows path right in 3D space!)
      for (let i = 0; i < this.arcBeads.length; i++) {
        const b = this.arcBeads[i];
        const bu = (i + 1) / (this.arcBeads.length + 1);
        const bp = this._evalServePoint(activeEv, bu);
        b.mesh.visible = true;
        b.mesh.position.set(bp.x, bp.y, bp.z);
        b.mat.color.set(guideCol);
        b.mat.opacity = 0.26 + Math.sin(bu * Math.PI) * 0.42;
        const bs = (activeEv.type === 'curve' || activeEv.type === 'lob') ? 1.15 : 0.85;
        b.mesh.scale.setScalar(bs);
      }

      // Dramatic Golden Sky-Lob Spotlight Beam!
      if (activeEv.type === 'lob') {
        this.lobSpotCone.visible = true;
        this.lobSpotCone.position.set(hitX, 1.9, 1.85);
        this.lobSpotMat.opacity = inStrike ? 0.26 : 0.14;
      } else {
        this.lobSpotCone.visible = false;
      }
    } else if (prevReturn && beat >= prevReturn.startBeat && beat <= prevReturn.endBeat) {
      const u = THREE.MathUtils.clamp((beat - prevReturn.startBeat) / Math.max(0.15, prevReturn.endBeat - prevReturn.startBeat), 0, 1);
      const midU = 0.56;
      if (u < midU) {
        const k = u / midU;
        const retCurve = prevReturn.type === 'curve' ? Math.sin(k * Math.PI) * -0.45 : 0;
        x = THREE.MathUtils.lerp(prevReturn.startX, prevReturn.targetX * 0.7, k) + retCurve;
        z = THREE.MathUtils.lerp(2.35, -1.25, k);
        y = THREE.MathUtils.lerp(0.56, 0.12, k) + Math.sin(k * Math.PI) * (prevReturn.type === 'lob' ? 0.50 : 0.72);
      } else {
        const k = (u - midU) / (1 - midU);
        if (!prevReturn.bouncedRival) {
          prevReturn.bouncedRival = true;
          this.ballSquash = 0.9;
          this.spawnTableRipple(prevReturn.targetX * 0.7, -1.25, '#fff4cc');
        }
        x = THREE.MathUtils.lerp(prevReturn.targetX * 0.7, prevReturn.targetX, k);
        z = THREE.MathUtils.lerp(-1.25, -2.22, k);
        y = THREE.MathUtils.lerp(0.12, 0.64, k) + Math.sin(k * Math.PI) * 0.30;
      }
      this.rivalTargetX = prevReturn.targetX;
    } else {
      // Lively Warm-Up Rally on Ready Screen!
      const t = performance.now() / 1000;
      const cyc = (t * 1.25) % 2;
      const toPlayer = cyc < 1;
      const u = toPlayer ? cyc : cyc - 1;
      z = toPlayer ? THREE.MathUtils.lerp(-2.1, 2.1, u) : THREE.MathUtils.lerp(2.1, -2.1, u);
      x = Math.sin(t * 1.6) * 0.44;
      y = 0.14 + Math.abs(Math.sin(u * Math.PI * 2)) * 0.70;
      this.playerTargetX = x * 0.8;
      this.rivalTargetX = x * 0.7;
    }

    if (!showGuides) {
      this.targetGroup.visible = false;
      this.lobSpotCone.visible = false;
      for (let i = 0; i < this.arcBeads.length; i++) this.arcBeads[i].mesh.visible = false;
    }

    this.ballPos.set(x, y, z);
    this.ballGroup.position.copy(this.ballPos);
    this.ballLight.position.set(x, y + 0.35, z);

    // Ball visual energy color-coding
    if (this.ballMode === 'fast') {
      this.mats.ball.color.set('#ff9248');
      this.mats.ball.emissive.set('#ff3614');
      this.mats.ball.emissiveIntensity = 0.92;
      this.ballLight.color.set('#ff642e');
    } else if (this.ballMode === 'curve') {
      this.mats.ball.color.set('#d8fdff');
      this.mats.ball.emissive.set('#28dcff');
      this.mats.ball.emissiveIntensity = 0.84;
      this.ballLight.color.set('#48e6ff');
    } else if (this.ballMode === 'lob') {
      this.mats.ball.color.set('#fff9c4');
      this.mats.ball.emissive.set('#ffc224');
      this.mats.ball.emissiveIntensity = 0.96;
      this.ballLight.color.set('#ffe05e');
    } else {
      this.mats.ball.color.set('#fffef8');
      this.mats.ball.emissive.set('#ffe088');
      this.mats.ball.emissiveIntensity = 0.30;
      this.ballLight.color.set('#ffe486');
    }

    // Contact shadow right on the emerald table
    const onTable = Math.abs(x) < 1.28 && Math.abs(z) < 2.32;
    this.ballShadow.visible = onTable;
    if (onTable) {
      this.ballShadow.position.set(x, 0.008, z);
      const s = THREE.MathUtils.clamp(1.22 - y * 0.30, 0.35, 1.15);
      this.ballShadow.scale.setScalar(s);
      this.ballShadowMat.opacity = THREE.MathUtils.clamp(0.54 - y * 0.22, 0.12, 0.54);
    }

    this.ballTrail.push({ pos: this.ballPos.clone(), mode: this.ballMode });
    if (this.ballTrail.length > 16) this.ballTrail.shift();
  }

  update(dt, time, playing, comboHeat = 0, upcomingType = 'normal') {
    this.comboHeat = THREE.MathUtils.lerp(this.comboHeat, comboHeat, Math.min(1, dt * 6));
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);
    this.crowdCheer = Math.max(0, this.crowdCheer - dt * 1.4);
    this.fovPunch = THREE.MathUtils.lerp(this.fovPunch, 0, Math.min(1, dt * 8));
    this.camKick.lerp(new THREE.Vector3(), Math.min(1, dt * 10));

    // Elastic Ball Squash & Spin!
    this.ballSquash = Math.max(0, this.ballSquash - dt * 7.5);
    const sq = this.ballSquash * 0.28;
    this.ballGroup.scale.set(1 + sq, 1 - sq * 0.8, 1 + sq);
    this.ballGroup.rotation.x += dt * (this.ballMode === 'fast' ? 22 : 12);
    this.ballGroup.rotation.z += dt * (this.ballMode === 'curve' ? 28 : 6);

    // 1. Player Crimson Championship Paddle Animation!
    const restX = playing ? this.playerTargetX + 0.14 : 0.42 + Math.sin(time * 1.6) * 0.22;
    const restY = playing ? 0.42 : 0.54;
    const restZ = playing ? 2.46 : 2.18;
    const px = THREE.MathUtils.lerp(this.playerPaddle.position.x, restX, Math.min(1, dt * 13));
    if (this.playerSwing > 0) {
      this.playerSwing = Math.max(0, this.playerSwing - dt * 5.8);
      const p = 1 - this.playerSwing;
      const arc = Math.sin(p * Math.PI);
      const stretch = 0.84 * (1 + arc * 0.14);
      this.playerPaddle.scale.set(stretch, 0.84 * (1 - arc * 0.06), 0.84);
      if (this.playerSwingType === 'lob') {
        this.playerPaddle.position.set(px, 0.54 + arc * 0.72, 2.46 - arc * 0.82);
        this.playerPaddle.rotation.set(-0.2 - arc * 1.25, 0, -0.1);
      } else if (this.playerSwingType === 'curve') {
        this.playerPaddle.position.set(px + (p - 0.5) * 0.78, 0.48 + arc * 0.26, 2.46 - arc * 0.62);
        this.playerPaddle.rotation.set(-0.26, -0.68 + p * 1.36, -0.40);
      } else {
        this.playerPaddle.position.set(px, 0.46 + arc * 0.28, 2.46 - arc * 0.66);
        this.playerPaddle.rotation.set(-0.24 - arc * 0.78, -0.22 + arc * 0.44, -0.14);
      }
    } else if (this.endingMode === 'victory') {
      this.playerPaddle.scale.setScalar(0.84);
      this.playerPaddle.position.lerp(new THREE.Vector3(0.45, -1.1, 3.0), Math.min(1, dt * 8));
    } else if (this.endingMode === 'defeat') {
      this.playerPaddle.scale.setScalar(0.84);
      this.playerPaddle.position.lerp(new THREE.Vector3(0.4, 0.08, 2.1), Math.min(1, dt * 8));
      this.playerPaddle.rotation.x = THREE.MathUtils.lerp(this.playerPaddle.rotation.x, -Math.PI / 2, Math.min(1, dt * 8));
    } else {
      this.playerPaddle.scale.setScalar(0.84);
      const hover = Math.sin(time * 3.2) * 0.025 + this.beatPulse * 0.04;
      this.playerPaddle.position.set(px, restY + hover, restZ);
      this.playerPaddle.rotation.x = THREE.MathUtils.lerp(this.playerPaddle.rotation.x, -0.26, Math.min(1, dt * 11));
      this.playerPaddle.rotation.y = THREE.MathUtils.lerp(this.playerPaddle.rotation.y, -px * 0.30, Math.min(1, dt * 11));
      this.playerPaddle.rotation.z = THREE.MathUtils.lerp(this.playerPaddle.rotation.z, -0.18 - px * 0.22, Math.min(1, dt * 11));
    }

    // 2. Rival "ACE 78" Cobalt Paddle + Expressive Visor & Fluttering Ribbon Tails!
    const isSpecial = upcomingType === 'fast' || upcomingType === 'curve';
    this.rivalChargeGlow = THREE.MathUtils.lerp(this.rivalChargeGlow, isSpecial ? 1 : 0, Math.min(1, dt * 8));
    if (upcomingType === 'fast') {
      this.mats.rubberBlue.emissive.set('#e83c18');
      this.mats.visorGlass.emissive.set('#ff6422');
      this.mats.visorGlass.emissiveIntensity = 0.25 + this.rivalChargeGlow * 1.1;
    } else if (upcomingType === 'curve') {
      this.mats.rubberBlue.emissive.set('#18a4d8');
      this.mats.visorGlass.emissive.set('#38e8ff');
      this.mats.visorGlass.emissiveIntensity = 0.25 + this.rivalChargeGlow * 0.95;
    } else {
      this.mats.rubberBlue.emissive.set('#102e62');
      this.mats.visorGlass.emissive.set('#ffb848');
      this.mats.visorGlass.emissiveIntensity = 0.14;
    }
    this.mats.rubberBlue.emissiveIntensity = 0.06 + this.rivalChargeGlow * 0.55;

    // Physics ribbon tail flutter!
    this.rivalTail1.rotation.z = -0.32 + Math.sin(time * 9.5) * 0.18;
    this.rivalTail2.rotation.z = -0.62 + Math.cos(time * 8.2) * 0.22;

    if (this.endingMode === 'victory') {
      // Rival steps politely off to the far-right court edge bowing so Golden Trophy stands completely unobstructed!
      this.rivalPaddle.position.lerp(new THREE.Vector3(1.18, 0.52, -2.28), Math.min(1, dt * 5));
      this.rivalPaddle.rotation.x = THREE.MathUtils.lerp(this.rivalPaddle.rotation.x, 0.58, Math.min(1, dt * 5));
      this.rivalPaddle.rotation.y = THREE.MathUtils.lerp(this.rivalPaddle.rotation.y, -0.45, Math.min(1, dt * 5));
      this.rivalPaddle.rotation.z = THREE.MathUtils.lerp(this.rivalPaddle.rotation.z, -0.14, Math.min(1, dt * 5));
      this.rivalVisor.position.y = THREE.MathUtils.lerp(this.rivalVisor.position.y, 0.18, Math.min(1, dt * 6));
    } else if (this.rivalKnockback > 0) {
      this.rivalKnockback = Math.max(0, this.rivalKnockback - dt * 1.7);
      const kb = this.rivalKnockback;
      const rx = THREE.MathUtils.lerp(this.rivalPaddle.position.x, this.rivalTargetX, Math.min(1, dt * 10));
      this.rivalPaddle.position.set(rx, 0.64 + kb * 0.48, -2.40 - kb * 1.05);
      this.rivalPaddle.rotation.x = 0.14 - kb * 1.35;
      // Cartoon shock visor pop!
      this.rivalVisor.position.y = 0.12 + kb * 0.22;
      this.rivalVisor.rotation.z = Math.sin(time * 24) * 0.25 * kb;
    } else if (this.rivalSwing > 0) {
      this.rivalSwing = Math.max(0, this.rivalSwing - dt * 5.6);
      const arc = Math.sin((1 - this.rivalSwing) * Math.PI);
      const rx = THREE.MathUtils.lerp(this.rivalPaddle.position.x, this.rivalTargetX, Math.min(1, dt * 12));
      this.rivalPaddle.position.set(rx, 0.64 + arc * 0.24, -2.40 + arc * 0.52);
      this.rivalPaddle.rotation.set(0.14 + arc * 0.68, 0, 0.06);
      this.rivalVisor.position.y = THREE.MathUtils.lerp(this.rivalVisor.position.y, 0.12, Math.min(1, dt * 10));
      this.rivalVisor.rotation.z = THREE.MathUtils.lerp(this.rivalVisor.rotation.z, 0, Math.min(1, dt * 10));
    } else {
      const rx = THREE.MathUtils.lerp(this.rivalPaddle.position.x, this.rivalTargetX, Math.min(1, dt * 10));
      const hop = this.beatPulse * 0.10;
      const squashY = 0.96 * (1 + this.beatPulse * 0.07);
      const squashX = 0.96 * (1 - this.beatPulse * 0.05);
      this.rivalPaddle.scale.set(squashX, squashY, 0.96);
      this.rivalPaddle.position.set(rx, 0.64 + hop, -2.40);
      this.rivalPaddle.rotation.set(0.14, 0, Math.sin(time * 2.8) * 0.09);
      this.rivalVisor.position.y = THREE.MathUtils.lerp(this.rivalVisor.position.y, 0.12, Math.min(1, dt * 10));
      this.rivalVisor.rotation.z = THREE.MathUtils.lerp(this.rivalVisor.rotation.z, upcomingType === 'curve' ? 0.16 : 0, Math.min(1, dt * 10));
    }

    // 3. Cheering Bleacher Spectators Bouncing in Sync with Beat & Smashes!
    for (let i = 0; i < this.spectators.length; i++) {
      const sp = this.spectators[i];
      const cheerHop = this.crowdCheer > 0.05 ? Math.abs(Math.sin(time * 12 + sp.phase)) * 0.22 * Math.min(1.2, this.crowdCheer) : 0;
      const beatHop = this.beatPulse * 0.065 * (0.6 + 0.4 * Math.sin(sp.phase));
      sp.group.position.y = sp.baseY + beatHop + cheerHop;
      sp.arm.rotation.z = -sp.side * (0.25 + Math.sin(time * (4.5 + this.crowdCheer * 8) + sp.phase) * (0.28 + this.crowdCheer * 0.45));
    }

    // 4. Floating Sunlit Dust Motes
    for (let i = 0; i < this.dustMotes.length; i++) {
      const d = this.dustMotes[i];
      d.mesh.position.x = d.bx + Math.sin(time * d.spd + d.ph) * 0.26;
      d.mesh.position.y = d.by + Math.cos(time * d.spd * 0.8 + d.ph) * 0.18;
    }

    // 5. Real Vertex-Wave Center Net Ripple!
    if (this.netRipple > 0.005) {
      this.netRipple = Math.max(0, this.netRipple - dt * 3.6);
      const pos = this.netGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = this.netBasePos[i * 3];
        const by = this.netBasePos[i * 3 + 1];
        const edgeMask = 1 - Math.pow(bx / 1.38, 2);
        const wave = Math.sin(bx * 4.5 + time * 36) * 0.065 * this.netRipple * Math.max(0, edgeMask) * (by + 0.20);
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    }

    // 6. Expanding Acoustic Table Ripples
    for (let i = 0; i < this.tableRipples.length; i++) {
      const r = this.tableRipples[i];
      if (r.life <= 0) continue;
      r.life -= dt * 2.5;
      if (r.life <= 0) {
        r.mesh.visible = false;
        continue;
      }
      const u = 1 - r.life;
      r.mesh.scale.setScalar(0.55 + u * 3.5);
      r.mat.opacity = r.life * 0.90;
    }

    // 7. Victory Trophy + Star Spin / Defeat Beach Ball
    if (this.endingMode) {
      this.endingTime += dt;
      if (this.endingMode === 'victory') {
        const pop = Math.min(1, this.endingTime * 3.6);
        const bounce = 1 + Math.sin(pop * Math.PI) * 0.16;
        this.trophyGroup.scale.setScalar(pop * bounce);
        this.trophyGroup.rotation.y = Math.sin(time * 0.9) * 0.45;
        this.trophyStar.rotation.y = time * 2.4;
        this.trophyStar.position.y = 1.38 + Math.sin(time * 3.2) * 0.06;
      } else {
        const drop = Math.min(1, this.endingTime * 2.6);
        this.beachBall.position.y = THREE.MathUtils.lerp(3.0, 0.52, drop * drop);
        this.beachBall.rotation.x += dt * 1.4;
      }
    }

    // Celebratory Confetti in High Streak or Victory!
    const showConfetti = this.comboHeat > 0.42 || this.endingMode === 'victory';
    for (let i = 0; i < this.confetti.length; i++) {
      const c = this.confetti[i];
      c.mesh.visible = showConfetti;
      if (!showConfetti) continue;
      c.y -= c.vy * dt;
      if (c.y < 0.02) c.y = 3.4 + Math.random() * 0.8;
      c.mesh.position.set(c.x + Math.sin(time * 2.2 + c.ph) * 0.28, c.y, c.z);
      c.mesh.rotation.set(time * 2.4 + c.ph, time * 1.7, c.ph);
    }

    // 8. Dynamic Camera Motion, Impact Kick & Crisp FOV Punch!
    const targetFov = this.baseFov + this.fovPunch;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 12));
      this.camera.updateProjectionMatrix();
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const f = this.shakeAmp * (this.shakeTime / 0.22);
      sx = (Math.random() - 0.5) * f;
      sy = (Math.random() - 0.5) * f;
    }
    const targetCam = this.endingMode === 'victory'
      ? new THREE.Vector3(0, this.baseCamPos.y * 0.72, this.baseCamPos.z * 0.74 - 0.65)
      : this.baseCamPos;
    const targetLook = this.endingMode === 'victory'
      ? new THREE.Vector3(0, 0.62, -0.78)
      : this.baseLookAt;
    const sway = Math.sin(time * 0.65) * 0.07;
    this.camera.position.lerp(
      new THREE.Vector3(
        targetCam.x + sway + sx + this.camKick.x,
        targetCam.y + sy + this.camKick.y,
        targetCam.z - this.beatPulse * 0.06 + this.camKick.z
      ),
      Math.min(1, dt * 7)
    );
    this.camera.lookAt(targetLook);

    // 9. Sparks Physics
    let pDirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      pDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.pPos[i * 3 + 1] = -999;
        continue;
      }
      p.vy -= 4.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      this.pPos[i * 3] = p.x;
      this.pPos[i * 3 + 1] = p.y;
      this.pPos[i * 3 + 2] = p.z;
      this.pCol[i * 3] = p.r * fade;
      this.pCol[i * 3 + 1] = p.g * fade;
      this.pCol[i * 3 + 2] = p.b * fade;
    }
    if (pDirty) {
      this.burstPoints.geometry.attributes.position.needsUpdate = true;
      this.burstPoints.geometry.attributes.color.needsUpdate = true;
    }
  }
}
