import * as THREE from '../vendor/three.module.min.js';

function createPaddleBladeGeometry() {
  // Authentic sculpted championship table-tennis blade silhouette!
  const s = new THREE.Shape();
  s.moveTo(-0.075, -0.34);
  s.quadraticCurveTo(-0.34, -0.22, -0.34, 0.04);
  s.quadraticCurveTo(-0.34, 0.36, 0, 0.39);
  s.quadraticCurveTo(0.34, 0.36, 0.34, 0.04);
  s.quadraticCurveTo(0.34, -0.22, 0.075, -0.34);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 22,
  });
  geo.translate(0, 0, -0.0225);

  // Normalize 0..1 UVs cleanly across the rubber face!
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
  return geo;
}

function createTrophyCupGeometry() {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.09, 0.16),
    new THREE.Vector2(0.08, 0.34),
    new THREE.Vector2(0.26, 0.56),
    new THREE.Vector2(0.32, 0.88),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.22, 0.58),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

export class RallyArenaScene {
  constructor(renderer, textures) {
    this.renderer = renderer;
    this.textures = textures;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a120f');
    this.scene.fog = new THREE.FogExp2('#1a120f', 0.032);
    this.scene.environment = textures.envMap;

    // 9:16 Vertical Down-the-Line Championship Camera!
    this.camera = new THREE.PerspectiveCamera(42, 390 / 844, 0.1, 50);
    this.baseCamPos = new THREE.Vector3(0, 2.75, 5.55);
    this.baseLookAt = new THREE.Vector3(0, 0.42, -0.75);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    // State
    this.phase = 1;
    this.comboHeat = 0;
    this.beatPulse = 0;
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
    this.netRipple = 0;

    // Active Ball Position & Trail
    this.ballPos = new THREE.Vector3(0, 0.55, -2.0);
    this.ballTrail = [];
    this.ballMode = 'normal'; // 'normal' | 'fast' | 'curve' | 'lob'

    // Active Acoustic Table Bounce Ripples + Confetti + Sparks
    this.tableRipples = [];
    this.particles = [];
    this.confetti = [];

    this._initMaterials();
    this._initLighting();
    this._buildGymHall();
    this._buildPingPongTable();
    this._buildPaddles();
    this._buildBallAndSpotlight();
    this._buildScoreboardAndTrophy();
    this._buildParticlesAndConfetti();
  }

  _initMaterials() {
    const t = this.textures;
    this.mats = {
      tableTop: new THREE.MeshPhysicalMaterial({
        map: t.tableTop,
        roughness: 0.30,
        metalness: 0.04,
        clearcoat: 0.72,
        clearcoatRoughness: 0.28,
      }),
      parquet: new THREE.MeshStandardMaterial({
        map: t.parquet,
        roughness: 0.52,
        metalness: 0.04,
      }),
      walnut: new THREE.MeshStandardMaterial({
        color: '#3b2014',
        roughness: 0.46,
        metalness: 0.06,
      }),
      wallCream: new THREE.MeshStandardMaterial({
        color: '#2c1e18',
        roughness: 0.85,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#f2c866',
        roughness: 0.22,
        metalness: 0.92,
      }),
      goldTrophy: new THREE.MeshPhysicalMaterial({
        color: '#ffe37a',
        emissive: '#b57410',
        emissiveIntensity: 0.25,
        roughness: 0.16,
        metalness: 0.96,
        clearcoat: 0.8,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: '#e8eef5',
        roughness: 0.16,
        metalness: 0.96,
      }),
      rubberRed: new THREE.MeshPhysicalMaterial({
        map: t.rubberRed,
        roughness: 0.46,
        metalness: 0.04,
        clearcoat: 0.22,
      }),
      rubberBlue: new THREE.MeshPhysicalMaterial({
        map: t.rubberBlue,
        roughness: 0.46,
        metalness: 0.04,
        clearcoat: 0.22,
        emissive: '#102855',
        emissiveIntensity: 0.08,
      }),
      handleWood: new THREE.MeshStandardMaterial({
        map: t.handleWood,
        roughness: 0.42,
      }),
      net: new THREE.MeshStandardMaterial({
        map: t.net,
        transparent: true,
        alphaTest: 0.08,
        side: THREE.DoubleSide,
        roughness: 0.72,
      }),
      ball: new THREE.MeshPhysicalMaterial({
        color: '#fffbf0',
        emissive: '#ffdf88',
        emissiveIntensity: 0.35,
        roughness: 0.18,
        clearcoat: 0.9,
      }),
      scoreboard: new THREE.MeshStandardMaterial({
        map: t.scoreboard.tex,
        emissiveMap: t.scoreboard.tex,
        emissive: '#fff0d6',
        emissiveIntensity: 0.22,
        roughness: 0.38,
      }),
      lampShade: new THREE.MeshStandardMaterial({
        color: '#1b4f42',
        roughness: 0.32,
        metalness: 0.35,
        side: THREE.DoubleSide,
      }),
      lampBulb: new THREE.MeshBasicMaterial({
        color: '#fff2cc',
      }),
      pennantRed: new THREE.MeshStandardMaterial({ color: '#c8262e', roughness: 0.7, side: THREE.DoubleSide }),
      pennantGold: new THREE.MeshStandardMaterial({ color: '#f0bc46', roughness: 0.7, side: THREE.DoubleSide }),
      pennantCream: new THREE.MeshStandardMaterial({ color: '#f5ead2', roughness: 0.7, side: THREE.DoubleSide }),
      beachBall: new THREE.MeshStandardMaterial({ color: '#ff5270', roughness: 0.28 }),
    };
  }

  _initLighting() {
    const hemi = new THREE.HemisphereLight('#fff0d4', '#2b1b14', 0.94);
    this.scene.add(hemi);

    // Warm Championship Pendant Overhead Key Light (Crisp ball & paddle shadows right onto the emerald table!)
    this.keyLight = new THREE.DirectionalLight('#ffe6be', 2.05);
    this.keyLight.position.set(1.8, 7.2, 3.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1.5;
    this.keyLight.shadow.camera.far = 18;
    this.keyLight.shadow.camera.left = -3.2;
    this.keyLight.shadow.camera.right = 3.2;
    this.keyLight.shadow.camera.top = 4.2;
    this.keyLight.shadow.camera.bottom = -4.2;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Warm Golden Sunbeams from Left Clerestory
    const sunFill = new THREE.PointLight('#ffaa4c', 1.85, 14, 1.4);
    sunFill.position.set(-4.2, 3.5, -1.5);
    this.scene.add(sunFill);

    // Crisp Cool Sky Rim on Right for Sculpted Paddle Silhouettes
    const rim = new THREE.DirectionalLight('#a8d2ff', 0.92);
    rim.position.set(4.0, 3.6, -2.5);
    this.scene.add(rim);

    // Dynamic Ball Spotlight / Glow Light following the Ping-Pong Ball!
    this.ballLight = new THREE.PointLight('#ffe078', 1.4, 4.5, 1.5);
    this.ballLight.position.set(0, 0.8, 0);
    this.scene.add(this.ballLight);
  }

  _buildGymHall() {
    // Warm Honey-Maple Gymnasium Parquet Floor (y = -1.15)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), this.mats.parquet);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.15, -1.0);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Warm Retro Timber Back Wall + Backlit Golden Clerestory Arches
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), this.mats.wallCream);
    backWall.position.set(0, 3.2, -5.8);
    this.scene.add(backWall);

    // Walnut paneling wainscoting band along back wall
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(15, 2.2, 0.14), this.mats.walnut);
    wainscot.position.set(0, 0.0, -5.72);
    this.scene.add(wainscot);

    // 3 Warm Golden Sunlit Gymnasium Clerestory Windows!
    const winMat = new THREE.MeshBasicMaterial({ color: '#f7c572' });
    [-2.4, 0, 2.4].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.55, 0.14), this.mats.walnut);
      frame.position.set(wx, 2.85, -5.70);
      this.scene.add(frame);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.32), winMat);
      pane.position.set(wx, 2.85, -5.62);
      this.scene.add(pane);
    });

    // Vintage Retro Championship Pennant Bunting draped cleanly across upper arena!
    const pMats = [this.mats.pennantRed, this.mats.pennantGold, this.mats.pennantCream];
    const triGeo = new THREE.ConeGeometry(0.18, 0.34, 3);
    for (let i = -5; i <= 5; i++) {
      const px = i * 0.44;
      const sag = Math.pow(i / 5, 2) * 0.32;
      const flag = new THREE.Mesh(triGeo, pMats[Math.abs(i) % 3]);
      flag.rotation.z = Math.PI;
      flag.position.set(px, 2.75 + sag, -4.45);
      this.scene.add(flag);
    }

    // Hanging Retro Green-Enamel & Brass Overhead Pendant Lamp right over center net!
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.8, 8), this.mats.walnut);
    cord.position.set(0, 4.1, -0.3);
    this.scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.34, 20, 1, true), this.mats.lampShade);
    shade.position.set(0, 3.12, -0.3);
    this.scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), this.mats.lampBulb);
    bulb.position.set(0, 2.98, -0.3);
    this.scene.add(bulb);
  }

  _buildPingPongTable() {
    // Official Championship Emerald-Teal Lacquered Table-Tennis Court (2.56 wide x 4.64 long, y = 0!)
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.12, 4.64), this.mats.tableTop);
    top.position.set(0, -0.06, 0);
    top.receiveShadow = true;
    top.castShadow = true;
    this.scene.add(top);

    // Rich dark walnut side apron rails + gleaming brass corner guards
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 4.52), this.mats.walnut);
    apron.position.set(0, -0.18, 0);
    this.scene.add(apron);

    // 4 Tapered Mid-Century Legs resting on the parquet floor
    [[-1.08, -1.98], [1.08, -1.98], [-1.08, 1.98], [1.08, 1.98]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 1.02, 12), this.mats.walnut);
      leg.position.set(lx, -0.66, lz);
      leg.castShadow = true;
      this.scene.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 12), this.mats.brass);
      foot.position.set(lx, -1.11, lz);
      this.scene.add(foot);
    });

    // Crisp Braided Cotton Center Net + Sculpted Chrome Clamp Posts (z = 0!)
    this.netMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 0.34, 14, 2), this.mats.net);
    this.netMesh.position.set(0, 0.17, 0);
    this.scene.add(this.netMesh);

    [-1.38, 1.38].forEach((nx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 12), this.mats.chrome);
      post.position.set(nx, 0.17, 0);
      post.castShadow = true;
      this.scene.add(post);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), this.mats.brass);
      clamp.position.set(nx, -0.04, 0);
      this.scene.add(clamp);
    });
  }

  _buildPaddleRig(rubberMat, isRival = false) {
    const grp = new THREE.Group();
    const blade = new THREE.Mesh(createPaddleBladeGeometry(), rubberMat);
    blade.castShadow = true;
    grp.add(blade);

    // Laminated Wood Handle extending neatly below the blade!
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.42, 12), this.mats.handleWood);
    handle.position.set(0, -0.48, 0);
    handle.castShadow = true;
    grp.add(handle);

    // Subtle brass edge tape band around rim
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.015, 8, 26), this.mats.brass);
    ring.scale.set(1.0, 1.08, 1.0);
    ring.position.y = 0.03;
    grp.add(ring);

    if (isRival) {
      // Cute Expressive Golden Champion Headband Ribbon tied on top of Rival Paddle!
      this.rivalCrown = new THREE.Group();
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 0.08), this.mats.goldTrophy);
      band.position.set(0, 0.28, 0);
      this.rivalCrown.add(band);
      // Floating ribbon tails!
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.03), this.mats.pennantRed);
      tail.position.set(0.32, 0.24, -0.02);
      tail.rotation.z = -0.42;
      this.rivalCrown.add(tail);
      grp.add(this.rivalCrown);
    }

    return grp;
  }

  _buildPaddles() {
    // Player Crimson Championship Paddle (Foreground z = +2.48!)
    this.playerPaddle = this._buildPaddleRig(this.mats.rubberRed, false);
    this.playerPaddle.position.set(0.32, 0.56, 2.48);
    this.playerPaddle.rotation.set(-0.22, -0.20, -0.14);
    this.scene.add(this.playerPaddle);

    // Rival Cobalt Champion Paddle (Far Court z = -2.42!)
    this.rivalPaddle = this._buildPaddleRig(this.mats.rubberBlue, true);
    this.rivalPaddle.position.set(0, 0.62, -2.42);
    this.rivalPaddle.rotation.set(0.18, 0, 0.08);
    this.scene.add(this.rivalPaddle);
  }

  _buildBallAndSpotlight() {
    // Gleaming Sculpted 3D Celluloid Ping-Pong Ball!
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 18), this.mats.ball);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.copy(this.ballPos);
    this.scene.add(this.ballMesh);

    // Ground Contact Shadow Disc tracking directly underneath the ball on the emerald table (crucial 3D depth cue!)
    this.ballShadowMat = new THREE.MeshBasicMaterial({
      color: '#031712',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), this.ballShadowMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.008, 0);
    this.scene.add(this.ballShadow);

    // 3D Acoustic Table-Bounce Expanding Golden Rings Pool!
    for (let i = 0; i < 6; i++) {
      const m = new THREE.MeshBasicMaterial({
        color: '#ffe47a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.18, 32), m);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      ring.visible = false;
      this.scene.add(ring);
      this.tableRipples.push({ mesh: ring, mat: m, life: 0 });
    }
  }

  _buildScoreboardAndTrophy() {
    // Live Dynamic 3D Vintage Flip-Card Scoreboard perched behind far side of table!
    const sbGroup = new THREE.Group();
    sbGroup.position.set(0, 1.38, -3.55);
    this.scene.add(sbGroup);

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.12), this.mats.scoreboard);
    board.castShadow = true;
    sbGroup.add(board);

    // Brass stand legs
    [-0.65, 0.65].forEach((lx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.5, 10), this.mats.brass);
      stand.position.set(lx, -1.1, 0);
      sbGroup.add(stand);
    });
    this.scoreboardGroup = sbGroup;

    // Victory Golden Championship Trophy Cup (pops proudly onto center table on Win!)
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 0.02, -0.55);
    this.trophyGroup.scale.setScalar(0.01);
    this.trophyGroup.visible = false;
    const cup = new THREE.Mesh(createTrophyCupGeometry(), this.mats.goldTrophy);
    cup.castShadow = true;
    this.trophyGroup.add(cup);
    [-0.31, 0.31].forEach((hx) => {
      const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), this.mats.goldTrophy);
      hdl.position.set(hx, 0.70, 0);
      this.trophyGroup.add(hdl);
    });
    this.scene.add(this.trophyGroup);

    // Comical Defeat Giant Beach Ball!
    this.beachBall = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 18), this.mats.beachBall);
    this.beachBall.position.set(0, 2.8, 1.4);
    this.beachBall.visible = false;
    this.scene.add(this.beachBall);
  }

  _buildParticlesAndConfetti() {
    // Spark pool
    const maxP = 110;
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
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstPoints.renderOrder = 25;
    this.scene.add(this.burstPoints);

    // Celebratory Gold & Crimson Championship Confetti
    const cGeo = new THREE.PlaneGeometry(0.11, 0.065);
    const cMats = [this.mats.goldTrophy, this.mats.pennantRed, this.mats.pennantCream];
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(cGeo, cMats[i % 3]);
      m.visible = false;
      this.scene.add(m);
      this.confetti.push({
        mesh: m,
        x: (Math.random() - 0.5) * 3.4,
        y: 1.0 + Math.random() * 2.5,
        z: -2.4 + Math.random() * 4.2,
        vy: 0.55 + Math.random() * 0.45,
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
        r.mesh.position.set(x, 0.015, z);
        r.mesh.scale.setScalar(0.6);
        r.mat.color.set(hex);
        break;
      }
    }
  }

  spawnSparks(pos, count = 22, hex = '#ffe278', spdMul = 2.6) {
    const c = new THREE.Color(hex);
    let n = 0;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = pos.x; p.y = pos.y; p.z = pos.z;
        const a = Math.random() * Math.PI * 2;
        const spd = 0.9 + Math.random() * spdMul;
        p.vx = Math.cos(a) * spd;
        p.vy = 1.2 + Math.random() * spdMul * 0.85;
        p.vz = Math.sin(a) * spd;
        p.life = 0;
        p.maxLife = 0.40 + Math.random() * 0.35;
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
    // Dynamically frame entire championship court + both paddles + live scoreboard cleanly on 390x844 & 360x640!
    const zoom = THREE.MathUtils.clamp(1.22 - (aspect - 0.46) * 0.88, 0.90, 1.24);
    this.baseCamPos.set(0, 2.58 * zoom, 5.25 * zoom);
    this.baseLookAt.set(0, 0.46, -0.78);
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
    this.endingMode = null;
    this.endingTime = 0;
    this.playerSwing = 0;
    this.rivalSwing = 0;
    this.rivalKnockback = 0;
    this.rivalChargeGlow = 0;
    this.netRipple = 0;
    this.ballTrail = [];
    this.trophyGroup.visible = false;
    this.beachBall.visible = false;
    this.rivalCrown.position.set(0, 0, 0);
    this.rivalCrown.rotation.set(0, 0, 0);
    this.updateScoreboard(0, 0, 'CLUB RALLY · LIVE');
  }

  setPhase(p) {
    if (p > this.phase) {
      this.phase = p;
      this.triggerShake(0.065, 0.22);
      this.spawnSparks(new THREE.Vector3(0, 0.8, 0), 22, '#ffe478', 3.2);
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
    this.rivalTargetX = (ev.side || 0) * 0.65;
    this.ballMode = ev.type;
    this.netRipple = 0.45;
    const col = ev.type === 'fast' ? '#ff6248' : (ev.type === 'curve' ? '#58e2ff' : (ev.type === 'lob' ? '#ffe678' : '#fff6d8'));
    this.spawnSparks(new THREE.Vector3(this.rivalTargetX, 0.62, -2.25), 14, col, 2.4);
  }

  triggerPlayerBounce(ev) {
    const bx = (ev.side || 0) * 0.82;
    const col = ev.type === 'fast' ? '#ff684a' : (ev.type === 'curve' ? '#5ce4ff' : '#ffe47a');
    this.spawnTableRipple(bx, 1.15, col);
    this.spawnSparks(new THREE.Vector3(bx, 0.08, 1.15), 12, col, 1.8);
  }

  triggerPlayerSmash(ev, perfect = true) {
    this.playerSwing = 1.0;
    this.playerSwingType = ev.type;
    this.netRipple = ev.type === 'lob' ? 1.2 : 0.75;
    this.camKick.set((ev.side || 0) * 0.10, -0.06, -0.18);
    this.triggerShake(ev.type === 'lob' ? 0.14 : (perfect ? 0.075 : 0.04), ev.type === 'lob' ? 0.34 : 0.16);

    const col = ev.type === 'lob' ? '#fff088' : (ev.type === 'curve' ? '#62e8ff' : '#ffe278');
    this.spawnSparks(this.ballPos, ev.type === 'lob' ? 38 : (perfect ? 26 : 14), col, ev.type === 'lob' ? 4.4 : 3.0);
    if (ev.type === 'lob') {
      this.rivalKnockback = 1.0;
    }
  }

  triggerMiss() {
    this.triggerShake(0.08, 0.22);
    this.spawnSparks(this.ballPos, 12, '#ff6252', 1.8);
  }

  startEnding(victory = true) {
    this.endingMode = victory ? 'victory' : 'defeat';
    this.endingTime = 0;
    if (victory) {
      this.rivalKnockback = 1.4;
      this.trophyGroup.visible = true;
      this.updateScoreboard(11, 0, 'CHAMPION!');
      this.spawnSparks(new THREE.Vector3(0, 0.9, -0.55), 36, '#ffe880', 4.2);
    } else {
      this.beachBall.visible = true;
      this.beachBall.position.set(0, 3.0, 1.55);
      this.updateScoreboard(0, 11, 'REMATCH?');
    }
  }

  // Exact Beat-Locked 3D Parabolic Ball Trajectory Computation!
  updateBallForBeat(beat, activeEv, prevReturn) {
    if (this.endingMode) {
      this.ballMesh.visible = false;
      this.ballShadow.visible = false;
      return;
    }
    this.ballMesh.visible = true;
    this.ballShadow.visible = true;

    let x = 0;
    let y = 0.45;
    let z = -2.2;

    if (activeEv && beat >= activeEv.serveBeat && beat <= activeEv.hitBeat + 0.55) {
      this.ballMode = activeEv.type;
      const side = activeEv.side || 0;
      const serveX = side * 0.42;
      const bounceX = side * 0.66;
      const hitX = side * 0.74;
      this.playerTargetX = hitX;
      this.rivalTargetX = serveX;

      if (beat <= activeEv.bounceBeat) {
        // Segment 1: Rival Paddle -> Player Table Bounce!
        const u = THREE.MathUtils.clamp((beat - activeEv.serveBeat) / Math.max(0.1, activeEv.bounceBeat - activeEv.serveBeat), 0, 1);
        const curveArc = activeEv.type === 'curve' ? Math.sin(u * Math.PI) * side * 0.56 : 0;
        const apexH = activeEv.type === 'lob' ? 2.55 : (activeEv.type === 'fast' ? 0.55 : 0.95);
        x = THREE.MathUtils.lerp(serveX, bounceX, u) + curveArc;
        z = THREE.MathUtils.lerp(-2.22, 1.15, u);
        y = THREE.MathUtils.lerp(0.62, 0.12, u) + Math.sin(u * Math.PI) * apexH;
      } else {
        // Segment 2: Table Bounce -> Rising cleanly to Player Crimson Paddle Sweet Spot!
        const u = THREE.MathUtils.clamp((beat - activeEv.bounceBeat) / Math.max(0.1, activeEv.hitBeat - activeEv.bounceBeat), 0, 1.35);
        const apexH = activeEv.type === 'lob' ? 1.55 : (activeEv.type === 'fast' ? 0.35 : 0.55);
        x = THREE.MathUtils.lerp(bounceX, hitX, Math.min(1.2, u));
        z = THREE.MathUtils.lerp(1.15, 2.38, u);
        y = Math.max(0.12, THREE.MathUtils.lerp(0.12, activeEv.type === 'lob' ? 0.95 : 0.58, Math.min(1, u)) + Math.sin(Math.min(1, u) * Math.PI) * apexH);
      }
    } else if (prevReturn && beat >= prevReturn.startBeat && beat <= prevReturn.endBeat) {
      // Blazing Player Return Shot flying BACK across the net to the Rival Paddle!
      const u = THREE.MathUtils.clamp((beat - prevReturn.startBeat) / Math.max(0.15, prevReturn.endBeat - prevReturn.startBeat), 0, 1);
      const midU = 0.58;
      if (u < midU) {
        const k = u / midU;
        x = THREE.MathUtils.lerp(prevReturn.startX, prevReturn.targetX * 0.7, k);
        z = THREE.MathUtils.lerp(2.35, -1.25, k);
        y = THREE.MathUtils.lerp(0.58, 0.12, k) + Math.sin(k * Math.PI) * (prevReturn.type === 'lob' ? 0.55 : 0.78);
      } else {
        const k = (u - midU) / (1 - midU);
        if (!prevReturn.bouncedRival) {
          prevReturn.bouncedRival = true;
          this.spawnTableRipple(prevReturn.targetX * 0.7, -1.25, '#fff4cc');
        }
        x = THREE.MathUtils.lerp(prevReturn.targetX * 0.7, prevReturn.targetX, k);
        z = THREE.MathUtils.lerp(-1.25, -2.22, k);
        y = THREE.MathUtils.lerp(0.12, 0.62, k) + Math.sin(k * Math.PI) * 0.32;
      }
      this.rivalTargetX = prevReturn.targetX;
    } else {
      // Idle lively warm-up bounce on the Ready screen!
      const t = performance.now() / 1000;
      const cyc = (t * 1.15) % 2;
      const toPlayer = cyc < 1;
      const u = toPlayer ? cyc : cyc - 1;
      z = toPlayer ? THREE.MathUtils.lerp(-2.1, 2.1, u) : THREE.MathUtils.lerp(2.1, -2.1, u);
      x = Math.sin(t * 1.4) * 0.42;
      y = 0.14 + Math.abs(Math.sin(u * Math.PI * 2)) * 0.72;
      this.playerTargetX = x * 0.8;
      this.rivalTargetX = x * 0.7;
    }

    this.ballPos.set(x, y, z);
    this.ballMesh.position.copy(this.ballPos);
    this.ballLight.position.set(x, y + 0.35, z);

    // Ball color reacts dynamically to shot energy!
    if (this.ballMode === 'fast') {
      this.mats.ball.color.set('#ff8844');
      this.mats.ball.emissive.set('#ff3a18');
      this.mats.ball.emissiveIntensity = 0.85;
      this.ballLight.color.set('#ff6832');
    } else if (this.ballMode === 'curve') {
      this.mats.ball.color.set('#d2fbff');
      this.mats.ball.emissive.set('#38d8ff');
      this.mats.ball.emissiveIntensity = 0.75;
      this.ballLight.color.set('#58e2ff');
    } else if (this.ballMode === 'lob') {
      this.mats.ball.color.set('#fff6c0');
      this.mats.ball.emissive.set('#ffbe28');
      this.mats.ball.emissiveIntensity = 0.92;
      this.ballLight.color.set('#ffdf66');
    } else {
      this.mats.ball.color.set('#fffcf2');
      this.mats.ball.emissive.set('#ffdf88');
      this.mats.ball.emissiveIntensity = 0.38;
      this.ballLight.color.set('#ffe078');
    }

    // Contact shadow right on the emerald table!
    const onTable = Math.abs(x) < 1.28 && Math.abs(z) < 2.32;
    this.ballShadow.visible = onTable;
    if (onTable) {
      this.ballShadow.position.set(x, 0.008, z);
      const s = THREE.MathUtils.clamp(1.25 - y * 0.32, 0.35, 1.15);
      this.ballShadow.scale.setScalar(s);
      this.ballShadowMat.opacity = THREE.MathUtils.clamp(0.55 - y * 0.22, 0.12, 0.55);
    }

    // Record trail for blazing 2D comet ribbon on #fx-canvas!
    this.ballTrail.push({ pos: this.ballPos.clone(), mode: this.ballMode });
    if (this.ballTrail.length > 14) this.ballTrail.shift();
  }

  update(dt, time, playing, comboHeat = 0, upcomingFast = false) {
    this.comboHeat = THREE.MathUtils.lerp(this.comboHeat, comboHeat, Math.min(1, dt * 6));
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);
    this.camKick.lerp(new THREE.Vector3(), Math.min(1, dt * 10));

    // 1. Player Crimson Championship Paddle Animation!
    const px = THREE.MathUtils.lerp(this.playerPaddle.position.x, this.playerTargetX + 0.16, Math.min(1, dt * 11));
    if (this.playerSwing > 0) {
      this.playerSwing = Math.max(0, this.playerSwing - dt * 5.2);
      const p = 1 - this.playerSwing;
      const arc = Math.sin(p * Math.PI);
      if (this.playerSwingType === 'lob') {
        // Dramatic overhead Meteor Spike slam!
        this.playerPaddle.position.set(px, 0.65 + arc * 0.62, 2.48 - arc * 0.72);
        this.playerPaddle.rotation.set(-0.2 - arc * 1.15, 0, -0.1);
      } else if (this.playerSwingType === 'curve') {
        // Sweeping topspin cross-slash!
        this.playerPaddle.position.set(px + (p - 0.5) * 0.65, 0.58 + arc * 0.22, 2.48 - arc * 0.55);
        this.playerPaddle.rotation.set(-0.25, -0.55 + p * 1.1, -0.35);
      } else {
        this.playerPaddle.position.set(px, 0.56 + arc * 0.24, 2.48 - arc * 0.58);
        this.playerPaddle.rotation.set(-0.22 - arc * 0.68, -0.18 + arc * 0.35, -0.12);
      }
    } else if (this.endingMode === 'victory') {
      // Tuck player paddle cleanly out of sight so the Golden Championship Trophy shines unobstructed!
      this.playerPaddle.position.lerp(new THREE.Vector3(0.4, -0.8, 2.9), Math.min(1, dt * 8));
    } else if (this.endingMode === 'defeat') {
      // Bonked flat onto the table!
      this.playerPaddle.position.lerp(new THREE.Vector3(0.4, 0.08, 2.1), Math.min(1, dt * 8));
      this.playerPaddle.rotation.x = THREE.MathUtils.lerp(this.playerPaddle.rotation.x, -Math.PI / 2, Math.min(1, dt * 8));
    } else {
      const hover = Math.sin(time * 3.0) * 0.03 + this.beatPulse * 0.04;
      this.playerPaddle.position.set(px, 0.56 + hover, 2.48);
      this.playerPaddle.rotation.x = THREE.MathUtils.lerp(this.playerPaddle.rotation.x, -0.22, Math.min(1, dt * 10));
      this.playerPaddle.rotation.y = THREE.MathUtils.lerp(this.playerPaddle.rotation.y, -px * 0.25, Math.min(1, dt * 10));
      this.playerPaddle.rotation.z = THREE.MathUtils.lerp(this.playerPaddle.rotation.z, -0.14 - px * 0.18, Math.min(1, dt * 10));
    }

    // 2. Rival Cobalt Champion Paddle + Golden Headband Animation!
    const rx = THREE.MathUtils.lerp(this.rivalPaddle.position.x, this.rivalTargetX, Math.min(1, dt * 10));
    this.rivalChargeGlow = THREE.MathUtils.lerp(this.rivalChargeGlow, upcomingFast ? 1 : 0, Math.min(1, dt * 8));
    this.mats.rubberBlue.emissive.set(upcomingFast ? '#d63218' : '#102855');
    this.mats.rubberBlue.emissiveIntensity = 0.08 + this.rivalChargeGlow * 0.85;

    if (this.rivalKnockback > 0) {
      this.rivalKnockback = Math.max(0, this.rivalKnockback - dt * 1.6);
      const kb = this.rivalKnockback;
      this.rivalPaddle.position.set(rx, 0.62 + kb * 0.45, -2.42 - kb * 1.1);
      this.rivalPaddle.rotation.x = 0.18 - kb * 1.4;
      this.rivalCrown.position.y = kb * 0.65;
      this.rivalCrown.rotation.z = kb * 3.5;
    } else if (this.rivalSwing > 0) {
      this.rivalSwing = Math.max(0, this.rivalSwing - dt * 5.2);
      const arc = Math.sin((1 - this.rivalSwing) * Math.PI);
      this.rivalPaddle.position.set(rx, 0.62 + arc * 0.22, -2.42 + arc * 0.48);
      this.rivalPaddle.rotation.set(0.18 + arc * 0.65, 0, 0.08);
    } else {
      // Bouncy musical idle hop!
      const hop = this.beatPulse * 0.09;
      this.rivalPaddle.position.set(rx, 0.62 + hop, -2.42);
      this.rivalPaddle.rotation.set(0.18, 0, Math.sin(time * 2.5) * 0.08);
    }

    // 3. Center Net Physical Ripple!
    if (this.netRipple > 0) {
      this.netRipple = Math.max(0, this.netRipple - dt * 3.8);
      this.netMesh.position.z = Math.sin(time * 42) * 0.045 * this.netRipple;
    } else {
      this.netMesh.position.z = 0;
    }

    // 4. Expanding Golden Acoustic Table Ripples
    for (let i = 0; i < this.tableRipples.length; i++) {
      const r = this.tableRipples[i];
      if (r.life <= 0) continue;
      r.life -= dt * 2.6;
      if (r.life <= 0) {
        r.mesh.visible = false;
        continue;
      }
      const u = 1 - r.life;
      r.mesh.scale.setScalar(0.6 + u * 3.2);
      r.mat.opacity = r.life * 0.88;
    }

    // 5. Ending Animations (Golden Trophy Cup + Confetti vs Comical Giant Beach Ball!)
    if (this.endingMode) {
      this.endingTime += dt;
      if (this.endingMode === 'victory') {
        const pop = Math.min(1, this.endingTime * 3.8);
        const bounce = 1 + Math.sin(pop * Math.PI) * 0.14;
        this.trophyGroup.scale.setScalar(pop * bounce);
        this.trophyGroup.rotation.y = time * 1.4;
      } else {
        const drop = Math.min(1, this.endingTime * 2.6);
        this.beachBall.position.y = THREE.MathUtils.lerp(3.0, 0.52, drop * drop);
        this.beachBall.rotation.x += dt * 1.4;
      }
    }

    // Confetti in Combo Fever or Victory!
    const showConfetti = this.comboHeat > 0.45 || this.endingMode === 'victory';
    for (let i = 0; i < this.confetti.length; i++) {
      const c = this.confetti[i];
      c.mesh.visible = showConfetti;
      if (!showConfetti) continue;
      c.y -= c.vy * dt;
      if (c.y < 0.02) c.y = 3.2 + Math.random() * 0.8;
      c.mesh.position.set(c.x + Math.sin(time * 2.0 + c.ph) * 0.25, c.y, c.z);
      c.mesh.rotation.set(time * 2.2 + c.ph, time * 1.6, c.ph);
    }

    // 6. Camera Motion & Impact Kick
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const f = this.shakeAmp * (this.shakeTime / 0.22);
      sx = (Math.random() - 0.5) * f;
      sy = (Math.random() - 0.5) * f;
    }
    const targetCam = this.endingMode === 'victory'
      ? new THREE.Vector3(0, this.baseCamPos.y * 0.72, this.baseCamPos.z * 0.74 - 0.8)
      : this.baseCamPos;
    const targetLook = this.endingMode === 'victory'
      ? new THREE.Vector3(0, 0.55, -0.95)
      : this.baseLookAt;
    const sway = Math.sin(time * 0.65) * 0.08;
    this.camera.position.lerp(
      new THREE.Vector3(
        targetCam.x + sway + sx + this.camKick.x,
        targetCam.y + sy + this.camKick.y,
        targetCam.z - this.beatPulse * 0.06 + this.camKick.z
      ),
      Math.min(1, dt * 7)
    );
    this.camera.lookAt(targetLook);

    // 7. Sparks Physics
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
