/* Imperial Award · Pokal als echtes 3D-Modell (Three.js)
   Alles wird im Code erzeugt: Kristall, Gravur, Goldring, Marmorsockel, Schriftzug.
   Keine Bilddateien nötig, gestochen scharf in jeder Auflösung.
   Die Kamera fährt beim Scrollen von der Kristallspitze über die Gravur bis zum Namen auf dem Sockel. */
import * as THREE from 'three';

const story = document.getElementById('story');
const frame = story && story.querySelector('.st-frame');
if (frame) init().catch(err => { console.warn('3D-Pokal nicht verfügbar, Foto bleibt sichtbar.', err); });

async function init() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Renderer ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x081124, 1);
  frame.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  // Eigenes Fotostudio als Umgebung: helle Lichtleisten erzeugen die typischen Kristall-Reflexe
  const env = pmrem.fromScene(makeEnvScene(), 0.01).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 200);

  // Schrift für die Gravur laden (sonst Georgia)
  try { await Promise.all([document.fonts.load('600 160px "Bodoni Moda"'), document.fonts.load('600 160px "Cinzel"'), document.fonts.load('500 80px "Cinzel"')]); } catch (e) {}

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (canvas, srgb = true) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  // ---------- Materialien ----------
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xE2B457, metalness: 1, roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 1.35
  });

  const crystal = new THREE.MeshPhysicalMaterial({
    // Niedrige Brechung: die Gravur erscheint nur einmal, ohne Spiegelbilder an den Seitenflächen
    // Reflexe der Lichtleisten auf den Facetten lassen ihn als Kristall wirken
    color: 0xffffff, metalness: 0, roughness: 0.0, transmission: 1, thickness: 0.12, ior: 1.08,
    attenuationColor: new THREE.Color(0xf2f5fa), attenuationDistance: 3.5,
    // Spiegelung so stark wie bei echtem Glas (ca. 4 %), obwohl die Brechung niedrig bleibt
    specularIntensity: 1, specularColor: new THREE.Color(30, 30, 30), envMapIntensity: 2.4, flatShading: true,
    clearcoat: 0, clearcoatRoughness: 0.05
  });

  // Marmor: dunkles Lapisblau mit feinen hellen Adern (prozedural)
  const marbleCanvas = makeMarble(2048, 1024);
  const marbleMap = tex(marbleCanvas);
  marbleMap.wrapS = marbleMap.wrapT = THREE.RepeatWrapping;
  marbleMap.repeat.set(0.42, 0.62);
  const marble = new THREE.MeshPhysicalMaterial({
    map: marbleMap, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.55
  });

  // ---------- Geometrie (Pokal 2027: facettierter Kristall, goldenes Spiralband, Marmorsockel) ----------
  const trophy = new THREE.Group();
  scene.add(trophy);

  // Goldene Bodenplatte
  const trim = new THREE.Mesh(extrudeUp(chamferRect(2.36, 1.46, 0.02), 0.05, 0), gold);
  trophy.add(trim);

  // Marmorsockel als Pyramidenstumpf (unten breiter, schräge Seiten)
  const BASE_H = 0.8, BW = 2.24, BD = 1.34, TOPK = 1.74 / 2.24;
  let baseGeo = new THREE.CylinderGeometry(TOPK / Math.SQRT2, 1 / Math.SQRT2, BASE_H, 4, 1);
  baseGeo.rotateY(Math.PI / 4); baseGeo.scale(BW, 1, BD); baseGeo.translate(0, 0.05 + BASE_H / 2, 0);
  baseGeo = baseGeo.toNonIndexed(); baseGeo.computeVertexNormals();
  {
    // Marmor-Textur gleichmäßig auf alle Flächen (Projektion von vorne/seitlich)
    const p = baseGeo.attributes.position, n = baseGeo.attributes.normal, uv = baseGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
      uv.setXY(i, (side ? p.getZ(i) : p.getX(i)) * 0.45 + 0.5, p.getY(i) * 0.45 + (Math.abs(n.getY(i)) > 0.9 ? p.getZ(i) * 0.45 : 0));
    }
  }
  const base = new THREE.Mesh(baseGeo, marble);
  trophy.add(base);
  const BASE_TOP = 0.05 + BASE_H; // 0.85
  const FRONT_BOT = BD / 2, FRONT_TOP = BD * TOPK / 2;
  const BASE_TILT = Math.atan((FRONT_BOT - FRONT_TOP) / BASE_H);

  // Schrift auf der Sockel-Vorderseite: IMPERIAL AWARD / AWARDWINNER / 2027
  const textCanvas = makeBaseText(2048, 720);
  const textMat = new THREE.MeshPhysicalMaterial({
    map: tex(textCanvas), transparent: true, alphaTest: 0.35, metalness: 1, roughness: 0.22,
    color: 0xffffff, envMapIntensity: 1.6, clearcoat: 0.3, emissive: 0x8a6420, emissiveIntensity: 0.6
  });
  textMat.emissiveMap = textMat.map;
  const textMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.56), textMat);
  textMesh.position.set(0, 0.05 + BASE_H / 2, (FRONT_BOT + FRONT_TOP) / 2 + 0.004);
  textMesh.rotation.x = -BASE_TILT;
  trophy.add(textMesh);

  // Doppelter Goldring zwischen Sockel und Kristall
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.07, 96), gold);
  collar.position.y = BASE_TOP + 0.035; trophy.add(collar);
  const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.555, 0.07, 96), gold);
  collar2.position.y = BASE_TOP + 0.105; trophy.add(collar2);
  [[0.61, BASE_TOP + 0.07], [0.55, BASE_TOP + 0.14]].forEach(([r, y]) => {
    const l = new THREE.Mesh(new THREE.TorusGeometry(r, 0.01, 10, 96), gold);
    l.rotation.x = Math.PI / 2; l.position.y = y; trophy.add(l);
  });
  const CRY_BOTTOM = BASE_TOP + 0.14;
  const CRY_H = 2.8, CRY_R = 0.46, CRY_ZK = 0.8, TIP_H = 0.4;

  // Kristall: achteckig, versetzte Ringe ergeben die typischen Dreiecks-Facetten, Spitze geschliffen
  const cryGeo = (() => {
    const N = 8, rings = [];
    // Wenige, lange Schliffe wie beim echten Pokal (lange Rauten über die ganze Höhe)
    const levels = [0, 0.36, 0.7, 1.0];
    levels.forEach((h, i) => rings.push({ h: h * CRY_H, r: CRY_R * (i % 2 ? 0.88 : 1), off: Math.PI / 8 + (i % 2 ? Math.PI / 8 : 0) }));
    rings.push({ h: CRY_H + TIP_H * 0.42, r: CRY_R * 0.6, off: Math.PI / 4, dx: -0.03 });
    const P = (ring, k) => {
      const a = ring.off + k * 2 * Math.PI / N;
      return new THREE.Vector3(Math.cos(a) * ring.r + (ring.dx || 0), ring.h, Math.sin(a) * ring.r * CRY_ZK);
    };
    const v = [];
    const tri = (a, b, c) => v.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1];
      const lead = B.off > A.off || (i === rings.length - 2);
      for (let k = 0; k < N; k++) {
        const a0 = P(A, k), a1 = P(A, k + 1), b0 = P(B, k), b1 = P(B, k + 1);
        if (B.off > A.off) { tri(a0, b0, a1); tri(a1, b0, b1); }
        else if (B.off < A.off) { const bp = P(B, k + 1); tri(a0, b0, bp); tri(a0, bp, a1); }
        else { tri(a0, b0, a1); tri(a1, b0, b1); }
      }
    }
    const last = rings[rings.length - 1], apex = new THREE.Vector3(-0.06, CRY_H + TIP_H, 0.02);
    for (let k = 0; k < N; k++) tri(P(last, k), apex, P(last, k + 1));
    const c0 = new THREE.Vector3(0, 0, 0);
    for (let k = 0; k < N; k++) tri(P(rings[0], k + 1), c0, P(rings[0], k));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    // Alle Dreiecke nach außen ausrichten
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
      const nrm = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const ctr = a.clone().add(b).add(c).divideScalar(3); const out = new THREE.Vector3(ctr.x, ctr.y < 0.01 ? -1 : 0, ctr.z);
      if (ctr.y > CRY_H + 0.01) out.y = 0.6;
      if (nrm.dot(out) < 0) { p.setXYZ(i + 1, c.x, c.y, c.z); p.setXYZ(i + 2, b.x, b.y, b.z); }
    }
    g.computeVertexNormals();
    return g;
  })();
  const cry = new THREE.Mesh(cryGeo, crystal);
  cry.position.y = CRY_BOTTOM;
  trophy.add(cry);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cryGeo, 12),
    new THREE.LineBasicMaterial({ color: 0xfff6e6, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false }));
  edges.position.y = CRY_BOTTOM;
  trophy.add(edges);
  const sheens = [];

  // Goldenes Spiralband: startet am Ring rechts, läuft vorne nach links, hinten herum und endet oben rechts
  const ribbonGeo = (() => {
    const SEG = 300, W = 0.32, T = 0.02, th0 = 0.75, th1 = 2 * Math.PI + 0.35;
    const pts = [], ups = [];
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, th = th0 + (th1 - th0) * u;
      const rx = 0.6 - 0.04 * u, rz = 0.52 - 0.03 * u;
      const y = (CRY_H + 0.08) * Math.pow(u, 0.95) + 0.03;
      pts.push(new THREE.Vector3(Math.cos(th) * rx, y, Math.sin(th) * rz));
    }
    const v = [], idx = [];
    const rows = [];
    for (let i = 0; i <= SEG; i++) {
      const p = pts[i], q = pts[Math.min(SEG, i + 1)], o = pts[Math.max(0, i - 1)];
      const t = new THREE.Vector3().subVectors(q, o).normalize();
      const radial = new THREE.Vector3(p.x, 0, p.z).normalize();
      let across = new THREE.Vector3(0, 1, 0).sub(t.clone().multiplyScalar(t.y)).normalize();
      const u = i / SEG;
      // Unten breit, nach oben schmaler, am Ende weich auslaufend
      const w = W * (1 - 0.28 * u) * Math.min(1, (1 - u) * 7 + 0.45);
      const outer = radial.clone().multiplyScalar(T / 2), inner = radial.clone().multiplyScalar(-T / 2);
      const top = across.clone().multiplyScalar(w / 2), bot = across.clone().multiplyScalar(-w / 2);
      rows.push([p.clone().add(outer).add(top), p.clone().add(outer).add(bot), p.clone().add(inner).add(bot), p.clone().add(inner).add(top)]);
    }
    rows.forEach(r => r.forEach(q => v.push(q.x, q.y, q.z)));
    for (let i = 0; i < SEG; i++) for (let s = 0; s < 4; s++) {
      const a = i * 4 + s, b = i * 4 + (s + 1) % 4, c = (i + 1) * 4 + s, d = (i + 1) * 4 + (s + 1) % 4;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const ribbonMat = gold.clone(); ribbonMat.side = THREE.DoubleSide; ribbonMat.roughness = 0.2;
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.y = CRY_BOTTOM;
  trophy.add(ribbon);

  // Funkeln an den geschliffenen Kanten
  const glintTex = tex(makeGlint(128));
  const glints = [];
  [[0.43, 2.75, 0.16, 1.7], [-0.4, 3.0, 0.14, 3.1], [-0.06, 3.15, 0.02, 4.4],
   [0.45, 1.3, 0.12, 2.2], [-0.44, 0.8, 0.14, 5.3], [0.18, 2.1, 0.34, 0.9], [-0.18, 0.3, 0.34, 3.8], [0.66, -0.06, 0.1, 2.9]]
    .forEach(([x, y, z, ph]) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      sp.position.set(x, CRY_BOTTOM + y, z); sp.scale.setScalar(0.13); sp.userData.ph = ph;
      trophy.add(sp); glints.push(sp);
    });

  // Feiner Goldstaub in der Luft
  const DUST = 240, dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    const r = 0.8 + Math.random() * 2.6, a = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(a) * r; dustPos[i * 3 + 1] = Math.random() * 5.2; dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    size: 0.028, map: tex(makeRadial(64, 'rgba(255,226,150,1)', 'rgba(255,226,150,0)')), color: 0xffe2a0,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7
  }));
  scene.add(dust);

  // Gravur im Kristall: Zeichen, IMPERIAL AWARD, Excellence in Business & Service
  const iconMat = new THREE.MeshPhysicalMaterial({
    map: tex(makeCrystalText(1024, 1536)), transparent: false, alphaTest: 0.3, metalness: 1, roughness: 0.2,
    envMapIntensity: 1.8, side: THREE.DoubleSide, emissive: 0x8a6420, emissiveIntensity: 0.7
  });
  iconMat.emissiveMap = iconMat.map;
  // Später: Logo des Gewinners statt der Gravur, z. B. <div class="st-frame" data-logo="assets/gewinner.png">
  if (frame.dataset.logo) {
    new THREE.TextureLoader().load(frame.dataset.logo, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      iconMat.map = iconMat.emissiveMap = t; iconMat.needsUpdate = true;
    });
  }
  const icon = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.14), iconMat);
  const ICON_Y = CRY_BOTTOM + CRY_H * 0.55;
  icon.position.set(0, ICON_Y, 0.12);
  trophy.add(icon);

  // Hintergrund wie im Fotostudio: Boden und Wand haben am Horizont exakt dieselbe Farbe,
  // dadurch gibt es keine sichtbare Kante. Nur unter dem Pokal ein weicher, heller Lichtkegel.
  const STUDIOS = {
    nacht:   { top: '#070d1d', hor: '#0e1a35', pool: '#1a2c58' },
    abend:   { top: '#0c0806', hor: '#1d130c', pool: '#3a2616' },
    graphit: { top: '#0a0b0d', hor: '#16181d', pool: '#2c3039' },
    buehne:  { top: '#08061a', hor: '#14102e', pool: '#2a2160' }
  };
  const SKIES = {}, FLOORS = {};
  for (const k in STUDIOS) { SKIES[k] = tex(makeSky(STUDIOS[k])); FLOORS[k] = tex(makeFloor(STUDIOS[k])); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 96),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(STUDIOS.nacht.hor) }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 7),
    new THREE.MeshBasicMaterial({ map: FLOORS.nacht, transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.001;
  scene.add(pool);
  const setStudio = k => {
    sky.material.map = SKIES[k]; pool.material.map = FLOORS[k];
    floor.material.color.set(STUDIOS[k].hor);
  };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3),
    new THREE.MeshBasicMaterial({ map: tex(makeRadial(256, 'rgba(0,0,0,0.85)', 'rgba(0,0,0,0)')), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002;
  scene.add(shadow);

  // Wand rundum: ruhiger, gleichmäßiger Verlauf ohne Lichtband
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32),
    new THREE.MeshBasicMaterial({ map: SKIES.nacht, side: THREE.BackSide, depthWrite: false }));
  scene.add(sky);

  // Warmer Lichtschein hinter dem Pokal wie auf dem Foto. Additiv und nicht 'transparent',
  // damit er auch durch den Kristall hindurch leuchtet (das Glas wirkt dadurch hell und golden).
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 8.5),
    new THREE.MeshBasicMaterial({ map: tex(makeRadial(512, 'rgba(255,214,160,0.13)', 'rgba(255,214,160,0)')),
      blending: THREE.AdditiveBlending, transparent: false, depthWrite: false }));
  halo.position.set(0, 2.5, -2.4); halo.renderOrder = 2;
  scene.add(halo);

  // Große Laufschrift IMPERIAL AWARD hinter dem Pokal (wird auch durch den Kristall gebrochen)
  const mqTex = tex(makeMarqueeText());
  mqTex.wrapS = THREE.RepeatWrapping; mqTex.repeat.set(1.4, 1);
  const marqueeTxt = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.6),
    new THREE.MeshBasicMaterial({ map: mqTex, transparent: true, opacity: 0.16, depthWrite: false, fog: false }));
  marqueeTxt.position.set(0, 2.5, -7);
  scene.add(marqueeTxt);

  // ---------- Licht ----------
  const key = new THREE.SpotLight(0xfff1dc, 60, 20, 0.5, 0.6, 1.4);
  key.position.set(1.8, 7.5, 4.5); key.target.position.set(0, 1.8, 0);
  scene.add(key, key.target);
  const rimL = new THREE.PointLight(0x4f7dff, 22, 12, 1.6); rimL.position.set(-2.6, 3.6, -2.4);
  const rimR = new THREE.PointLight(0x7aa2ff, 16, 12, 1.6); rimR.position.set(2.8, 2.4, -2.2);
  const fill = new THREE.DirectionalLight(0xc8d6ff, 0.5); fill.position.set(-3, 2, 5);
  const top = new THREE.PointLight(0xffffff, 10, 6, 1.5); top.position.set(0, 5.4, 0.6);
  rimR.intensity = 8; rimR.position.set(3, 1.2, -2.6);
  scene.add(rimR, fill);

  // ---------- Kamerafahrt ----------
  // Von oben nach unten: Kristallspitze, Gravur in der Mitte (hier kommt später das Logo
  // des Gewinners hin), Name auf dem Sockel, zum Schluss der ganze Pokal.
  // [Fortschritt, Blickhöhe, Abstand, Kamera über Ziel, Winkel um den Pokal in Grad (0 = vorne)]
  const CRY_TOP = CRY_BOTTOM + CRY_H;
  const K = [
    [0.00, CRY_TOP - 0.05, 3.3, 0.45, -50],
    [0.18, CRY_TOP - 0.5, 2.9, 0.25, -22],
    [0.36, ICON_Y, 2.7, 0.05, 0],
    [0.52, ICON_Y - 0.08, 2.5, 0.0, 4],
    [0.68, 0.48, 3.9, 0.35, 0],
    [0.84, 0.55, 4.2, 0.45, 0],
    [1.00, 2.15, 9.8, 1.2, 22]
  ];
  // Weiche Kurve durch alle Punkte (Catmull-Rom): keine Stopps, kein Ruckeln
  function cr(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  function pose(p) {
    let i = 0;
    while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
    const t = Math.min(1, Math.max(0, (p - b[0]) / ((c[0] - b[0]) || 1)));
    // SIZE > 1: Kamera weiter weg, der Pokal wirkt kleiner und hat mehr Luft
    const SIZE = 1.6;
    return b.map((v, j) => j === 0 ? p : cr(a[j], b[j], c[j], d[j], t) * (j === 2 ? SIZE : 1));
  }

  let W = 1, H = 1;
  function resize() {
    W = frame.clientWidth; H = frame.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = W / H;
    // Handy: Text liegt unten, darum Bildmitte nach oben verschieben
    // Handy: Text liegt unten, darum Bildmitte nach oben verschieben.
    // Breiter Bildschirm: Bühne geht über die ganze Breite, der Pokal steht rechts neben dem Text.
    if (W / H < 0.8) camera.setViewOffset(W, H, 0, H * 0.17, W, H);
    else if (W > 860) camera.setViewOffset(W, H, -0.255 * Math.min(W, 1320), 0, W, H);
    else camera.clearViewOffset();
    // Breites Format braucht weniger Abstand, schmales mehr
    camera.updateProjectionMatrix();
    needs = true;
  }

  function progress() {
    if (reduce) return 1;
    const r = story.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }

  let needs = true, visible = true, t0 = performance.now();
  const cur = { p: progress() };
  const tmp = new THREE.Vector3();
  let last = performance.now();
  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!visible) return;
    const target = progress();
    // Sanftes Nachgleiten, unabhängig von der Bildrate des Geräts
    cur.p += (target - cur.p) * (reduce ? 1 : 1 - Math.exp(-dt * 5.5));
    if (Math.abs(target - cur.p) < 0.0002) cur.p = target;

    const [, ty, dist0, lift, azDeg] = pose(cur.p);
    const narrow = W / H < 0.8;
    // Schmale Bildschirme (Handy): Abstand so erhöhen, dass der Pokal auch in der Breite passt
    const dist = dist0 * Math.min(3, Math.max(1, 0.9 / (W / H)) * (narrow ? 1.25 : 1));
    const time = (now - t0) / 1000;
    const az = (azDeg + (reduce ? 0 : Math.sin(time * 0.35) * 2.5)) * Math.PI / 180;

    // Auf dem Handy liegt der Text unten: Pokal im Bild nach oben schieben
    const lookY = ty;
    camera.position.set(Math.sin(az) * dist, ty + lift, Math.cos(az) * dist);
    camera.lookAt(tmp.set(0, lookY, 0));
    halo.position.set(-Math.sin(az) * 2.4, 2.5, -Math.cos(az) * 2.4); halo.quaternion.copy(camera.quaternion);
    animateFx(time, az, dt);
    renderer.render(scene, camera);
  }

  function animateFx(time, az, dt) {
    const still = reduce ? 0 : 1;
    mqTex.offset.x = (time * 0.025 * still + cur.p * 0.5) % 1;
    sheens.forEach(m => { m.material.map.offset.x = ((time * 0.12 * still + cur.p * 1.6 + m.userData.phase) % 1); });
    glints.forEach(g => {
      const view = Math.max(0, Math.cos(az * 2.2 + g.userData.ph));
      const tw = Math.pow(Math.max(0, Math.sin(time * 1.3 * still + g.userData.ph * 2)), 6);
      g.material.opacity = 0.45 * view * tw;
      g.material.rotation = time * 0.3 + g.userData.ph;
    });
    if (still && dt) {
      const a = dust.geometry.attributes.position;
      for (let i = 0; i < DUST; i++) { let y = a.getY(i) + dt * 0.06; if (y > 5.2) y = 0; a.setY(i, y); }
      a.needsUpdate = true; dust.rotation.y += dt * 0.02;
    }
  }

  new ResizeObserver(resize).observe(frame);
  resize();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(story);

  renderer.compile(scene, camera);
  requestAnimationFrame(frameLoop);
  frame.classList.add('webgl');

  // Standbilder aus demselben Modell: ganzer Pokal und vier Varianten an verschiedenen Orten
  requestAnimationFrame(() => setTimeout(snapshots, 350));
  function shot(w, h, o) {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix();
    setStudio(o.sky || 'nacht'); marqueeTxt.visible = false;
    const a = o.az * Math.PI / 180;
    camera.position.set(Math.sin(a) * o.dist, o.ty + o.lift, Math.cos(a) * o.dist);
    camera.lookAt(0, o.ty, 0);
    halo.position.set(-Math.sin(a) * 2.4, 2.5, -Math.cos(a) * 2.4); halo.quaternion.copy(camera.quaternion);
    animateFx(o.t || 2.2, a, 0);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/jpeg', 0.9);
  }
  function snapshots() {
    const full = document.querySelectorAll('[data-pokal-shot]'), vars = document.querySelectorAll('[data-shot]');
    if (!full.length && !vars.length) return;
    const V = {
      full: { az: 18, dist: 10.8, ty: 2.2, lift: 1.0, sky: 'nacht' },
      1: { az: -20, dist: 10.6, ty: 2.2, lift: 1.1, sky: 'nacht', t: 1.1 },
      2: { az: 32, dist: 10.6, ty: 2.2, lift: 0.9, sky: 'abend', t: 2.9 },
      3: { az: -38, dist: 10.6, ty: 2.2, lift: 1.4, sky: 'graphit', t: 4.2 },
      4: { az: 12, dist: 10.6, ty: 2.2, lift: 0.7, sky: 'buehne', t: 5.6 }
    };
    const cache = {};
    try {
      full.forEach(img => { cache.full = cache.full || shot(900, 1125, V.full); img.src = cache.full; img.style.transform = 'none'; img.style.objectPosition = '50% 50%'; });
      vars.forEach(img => { const k = img.dataset.shot; cache[k] = cache[k] || shot(800, 1000, V[k] || V[1]); img.src = cache[k]; });
    } catch (e) { console.warn(e); }
    setStudio('nacht'); marqueeTxt.visible = true;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    resize();
  }
}

/* ---------- Hilfsfunktionen ---------- */

// Rechteck mit abgeschrägten Ecken (Grundriss), zentriert
function chamferRect(w, d, c) {
  const x = w / 2, y = d / 2, s = new THREE.Shape();
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c);
  s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath();
  return s;
}
// Grundriss nach oben extrudieren (y = Höhe), optional mit Fase
function extrudeUp(shape, h, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1
  });
  g.rotateX(-Math.PI / 2);
  return g;
}

function makeMarble(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#0c1734'; g.fillRect(0, 0, w, h);
  // Wolkige Tiefe
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 260;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() > 0.5;
    gr.addColorStop(0, light ? 'rgba(46,72,140,0.22)' : 'rgba(4,10,28,0.30)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Adern
  const vein = (x, y, len, width, alpha) => {
    g.beginPath(); g.moveTo(x, y);
    let a = rnd() * Math.PI * 2;
    for (let i = 0; i < len; i++) {
      a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 14; y += Math.sin(a) * 14;
      g.lineTo(x, y);
      if (rnd() < 0.05) vein(x, y, len * 0.4 | 0, width * 0.6, alpha * 0.8);
    }
    g.strokeStyle = `rgba(214,226,255,${alpha})`; g.lineWidth = width; g.stroke();
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.filter = 'blur(6px)';
  for (let i = 0; i < 22; i++) vein(rnd() * w, rnd() * h, 50 + rnd() * 70, 6 + rnd() * 8, 0.09);
  g.filter = 'blur(1.6px)';
  for (let i = 0; i < 26; i++) vein(rnd() * w, rnd() * h, 40 + rnd() * 60, 1.4 + rnd() * 1.6, 0.22);
  g.filter = 'blur(0.5px)';
  for (let i = 0; i < 22; i++) vein(rnd() * w, rnd() * h, 20 + rnd() * 40, 0.7 + rnd() * 0.8, 0.38);
  // Feine Goldadern
  const goldVein = (x, y, len) => { g.beginPath(); g.moveTo(x, y); let a = rnd() * Math.PI * 2;
    for (let i = 0; i < len; i++) { a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); }
    g.strokeStyle = 'rgba(214,170,90,0.45)'; g.lineWidth = 1 + rnd(); g.stroke(); };
  for (let i = 0; i < 16; i++) goldVein(rnd() * w, rnd() * h, 30 + rnd() * 50);
  g.filter = 'none';
  // Kleine helle Einschlüsse
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(200,215,255,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  return c;
}

function goldGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#FBE7A6'); gr.addColorStop(0.35, '#E3B85C'); gr.addColorStop(0.6, '#C99A3E'); gr.addColorStop(1, '#F1D68C');
  return gr;
}

function makeText(str, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = '600 200px "Bodoni Moda", Georgia, serif';
  try { g.letterSpacing = '22px'; } catch (e) {}
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = goldGrad(g, 0, 40, 0, h - 40);
  g.fillText(str, w / 2, h / 2 + 8);
  return c;
}

function makeIcon(s) {
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), k = s / 120;
  g.strokeStyle = goldGrad(g, 0, 0, s, s); g.fillStyle = goldGrad(g, 0, s * 0.8, s, s);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 5 * k; g.beginPath(); g.arc(56 * k, 48 * k, 33 * k, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 9 * k; g.beginPath(); g.moveTo(80 * k, 72 * k); g.lineTo(98 * k, 90 * k); g.stroke();
  g.lineWidth = 6.5 * k; g.beginPath(); g.moveTo(40 * k, 49 * k); g.lineTo(52 * k, 61 * k); g.lineTo(74 * k, 37 * k); g.stroke();
  const star = (cx, cy, r) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  };
  [[22.5, 105.5], [41.5, 109.5], [60.5, 111.5], [79.5, 109.5], [98.5, 105.5]].forEach(([x, y]) => star(x * k, y * k, 5.6 * k));
  return c;
}

// Schrift auf dem Sockel: drei Zeilen in Gold
function makeBaseText(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const line = (str, size, y, sp) => {
    g.font = `600 ${size}px "Cinzel", "Bodoni Moda", Georgia, serif`;
    try { g.letterSpacing = sp + 'px'; } catch (e) {}
    g.fillStyle = goldGrad(g, 0, y - size / 2, 0, y + size / 2);
    g.fillText(str, w / 2, y);
  };
  line('IMPERIAL AWARD', 215, h * 0.2, 8);
  line('AWARDWINNER', 158, h * 0.52, 6);
  line('2027', 175, h * 0.82, 6);
  return c;
}

// Gravur im Kristall: geschliffener Edelstein, IMPERIAL / AWARD, Excellence in Business & Service
function makeCrystalText(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), m = w / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = goldGrad(g, 0, 0, w, h); g.fillStyle = goldGrad(g, 0, 0, w, h);
  g.lineJoin = 'round'; g.lineCap = 'round';
  // Zeichen: kleine facettierte Kristallsäule (wie der Pokal selbst)
  const cx = m, top = h * 0.07, bot = h * 0.27, hw = w * 0.075;
  g.beginPath();
  g.moveTo(cx - hw, bot); g.lineTo(cx + hw, bot); g.lineTo(cx + hw, top + h * 0.035); g.lineTo(cx + hw * 0.25, top); g.lineTo(cx - hw * 0.7, top + h * 0.025); g.lineTo(cx - hw, top + h * 0.06); g.closePath(); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(cx + hw * 0.25, top); g.lineTo(cx - hw * 0.1, top + h * 0.09); g.lineTo(cx - hw * 0.1, bot);
  g.moveTo(cx - hw, top + h * 0.06); g.lineTo(cx - hw * 0.1, top + h * 0.09); g.lineTo(cx + hw, top + h * 0.035); g.stroke();
  g.globalCompositeOperation = 'source-over';
  g.fillRect(cx - hw * 1.25, bot + h * 0.012, hw * 2.5, h * 0.016);
  const txt = (str, size, y, sp, weight = 600) => {
    g.font = `${weight} ${size}px "Cinzel", "Bodoni Moda", Georgia, serif`;
    try { g.letterSpacing = sp + 'px'; } catch (e) {}
    g.fillText(str, m, y);
  };
  txt('IMPERIAL', 170, h * 0.4, 8);
  txt('AWARD', 78, h * 0.475, 26, 500);
  txt('EXCELLENCE', 84, h * 0.6, 4, 500);
  txt('IN BUSINESS', 84, h * 0.665, 4, 500);
  txt('& SERVICE', 84, h * 0.73, 4, 500);
  g.lineWidth = 6; g.beginPath(); g.moveTo(m - w * 0.16, h * 0.81); g.lineTo(m - 30, h * 0.81); g.moveTo(m + 30, h * 0.81); g.lineTo(m + w * 0.16, h * 0.81); g.stroke();
  g.beginPath(); g.arc(m, h * 0.81, 12, 0, Math.PI * 2); g.fill();
  return c;
}

function makeRadial(s, inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  return c;
}

// Studio-Umgebung mit Lichtleisten (nur für Reflexe, unsichtbar im Bild)
function makeEnvScene() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x1c2640);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const add = (c, i, p, sc) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
    m.position.set(...p); m.scale.set(...sc); s.add(m);
  };
  // Wie ein echtes Produktfoto-Studio: große weiche Softboxen statt dünner Neonleisten
  add(0xffffff, 3, [0, 7, 0], [6, 0.2, 6]);            // Deckenlicht
  // Hohe Streifen-Softboxen mit natürlichem Helligkeitsverlauf (Mitte hell, zu den Enden weicher)
  const grad = document.createElement('canvas'); grad.width = 64; grad.height = 256;
  {
    const g = grad.getContext('2d');
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, '#222'); v.addColorStop(0.25, '#bbb'); v.addColorStop(0.5, '#fff'); v.addColorStop(0.75, '#999'); v.addColorStop(1, '#1a1a1a');
    g.fillStyle = v; g.fillRect(0, 0, 64, 256);
    const h = g.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.3, 'rgba(0,0,0,0)'); h.addColorStop(0.7, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  }
  const gradTex = new THREE.CanvasTexture(grad);
  const strip = (i, p, w, h, c = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: gradTex, color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, p[1], 0); s.add(m);
  };
  strip(2.4, [0, 3.5, 8], 3, 7);       // weiche Front mit Verlauf (keine flächig grauen Facetten)
  strip(9, [-5, 3, 0.5], 1.8, 14);     // links (Reflex auf den Facetten)
  strip(9, [5, 3, -0.5], 1.8, 14);     // rechts
  strip(5, [-3.5, 3, -5], 1.4, 14);    // Kantenlicht hinten links
  strip(5, [3.5, 3, -5], 1.4, 14);     // Kantenlicht hinten rechts
  strip(6, [0, 3, -6], 2.6, 14, 0xffc878); // warmes Gegenlicht wie auf dem Foto (goldene Reflexe im Glas)
  strip(7, [-2.2, 3, 5], 0.9, 14);     // schmaler Glanz vorne links
  strip(8, [2.6, 3, 4.2], 0.8, 14);    // schmaler Glanz vorne rechts
  strip(6, [-4.2, 3, -2.5], 1.0, 14, 0xffd9a0); // warmer Glanz hinten links
  strip(6, [4.2, 3, 2.5], 1.0, 14, 0xffe2b8);   // warmer Glanz seitlich rechts
  add(0x9fb6e8, 0.9, [0, 2.5, -7], [10, 5, 0.2]);      // kühle Rückwand
  add(0x0e1a35, 1, [0, -7, 0], [30, 0.2, 30]);         // Boden (tief, damit die Streifen nicht abbrechen)
  return s;
}

// Wand: oben etwas dunkler, ab dem Horizont abwärts genau die Bodenfarbe
function makeSky(c) {
  const k = document.createElement('canvas'); k.width = 8; k.height = 512;
  const g = k.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, c.top); gr.addColorStop(0.5, c.hor); gr.addColorStop(1, c.hor);
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  return k;
}
// Boden: weicher Lichtkegel in der Mitte, läuft nach außen in die Horizontfarbe aus
function makeFloor(c) {
  const s = 512, k = document.createElement('canvas'); k.width = k.height = s;
  const g = k.getContext('2d'), m = s / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m);
  gr.addColorStop(0, c.pool + 'cc'); gr.addColorStop(0.35, c.pool + '66'); gr.addColorStop(1, c.pool + '00');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  return k;
}

// Weiches, schräges Lichtband (wird über die Flächen geschoben)
function makeSheen(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.translate(w / 2, h / 2); g.rotate(-0.35); g.translate(-w / 2, -h / 2);
  const gr = g.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(220,235,255,0.35)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.55, 'rgba(220,235,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(-w, -h, w * 3, h * 3);
  return c;
}

// Laufschrift: "IMPERIAL AWARD ✦ " nahtlos wiederholbar
function makeMarqueeText() {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 320;
  const g = c.getContext('2d');
  g.font = '600 230px "Bodoni Moda", Georgia, serif';
  try { g.letterSpacing = '18px'; } catch (e) {}
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText('IMPERIAL AWARD  ✦', c.width / 2, c.height / 2 + 10);
  return c;
}

// Sternförmiges Funkeln
function makeGlint(s) {
  const c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), m = s / 2;
  const core = g.createRadialGradient(m, m, 0, m, m, m * 0.14);
  core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core; g.fillRect(0, 0, s, s);
  const ray = (rot, len, wid) => {
    g.save(); g.translate(m, m); g.rotate(rot);
    const gr = g.createLinearGradient(-len, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(-len, -wid / 2, len * 2, wid); g.restore();
  };
  ray(0, m, 2); ray(Math.PI / 2, m, 2); ray(Math.PI / 4, m * 0.45, 1.2); ray(-Math.PI / 4, m * 0.45, 1.2);
  return c;
}
