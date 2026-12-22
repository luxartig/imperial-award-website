/* Imperial Award · Pokal aus dem Originalvideo (Hintergrund entfernt)
   Die Einzelbilder liegen in assets/frames/. Beim Scrollen dreht sich der Pokal,
   die Kamera fährt dabei sanft von der Spitze über die Gravur bis zum Sockel.
   Der Hintergrund der Website bleibt sichtbar, der Pokal steht frei davor. */
(function () {
  const story = document.getElementById('story');
  const frame = story && story.querySelector('.st-frame');
  if (!frame) return;

  const N = 120, VER = 3,
    // Runde 33: Award dreht langsamer – beim Scrollen nur eine halbe Drehung (Bilder 0–60), dadurch auch nur halb so viele Bilder zu laden
    TURN = 0.5, NF = Math.round((N - 1) * TURN) + 1, SRC = i => 'assets/award360/f-' + String(i).padStart(3, '0') + '.webp?v=' + VER;

  // Gravur: oben im Kristall der Titel, unten auf dem Sockel der Gewinner (Beispielnamen) und darunter 2027 (im Bild)
  const TITLES = [
    ['Beste Apotheke', 'Muster-Apotheke'], ['Bestes Restaurant', 'Restaurant Muster'], ['Beste Fahrschule', 'Fahrschule Muster'],
    ['Bester Beauty-Salon', 'Beauty-Salon Muster'], ['Bester Friseur', 'Friseur Muster'], ['Beste Zahnarztpraxis', 'Zahnarztpraxis Muster']
  ];
  let BOX = null, title = 0, fontOk = false;
  fetch('assets/frames/boxes.json?v=3').then(r => r.json()).then(b => { BOX = b; last = -1; }).catch(() => {});
  (document.fonts ? document.fonts.load('600 40px Cinzel') : Promise.resolve()).then(() => { fontOk = true; last = -1; });
  function fitFont(g, text, maxW, maxH) {
    let size = maxH; g.font = '600 ' + size + 'px Cinzel, Georgia, serif';
    const tw = g.measureText(text).width; if (tw > maxW) size *= maxW / tw;
    return size;
  }
  function goldLine(g, text, cx, cy, size, a) {
    g.font = '600 ' + size + 'px Cinzel, Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const gr = g.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
    gr.addColorStop(0, '#F6DA8A'); gr.addColorStop(0.55, '#D4A03A'); gr.addColorStop(1, '#9C6C1A');
    g.globalAlpha = a;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(text, cx, cy + Math.max(0.6, size * 0.05));
    g.fillStyle = gr; g.fillText(text, cx, cy);
    g.globalAlpha = 1;
  }
  // Gravur auf ein Bild zeichnen: fi = Bildnummer, (ox,oy) Bildecke, sc = Maßstab Bild -> Leinwand
  function engrave(g, fi, ox, oy, sc, ti) {
    return; // Gravur ausgeschaltet (User 2026-12-16)
    if (!BOX || !fontOk) return;
    const b = BOX[fi], [tt, nm] = TITLES[ti];
    const words = tt.toUpperCase().split(' ');
    // Kristall: Titel in zwei Zeilen, darunter eine feine Zierlinie
    let [x, y, w, h] = b; x = ox + x * sc; y = oy + y * sc; w *= sc; h *= sc;
    const cx = x + w / 2;
    const s1 = fitFont(g, words[0], w * 0.6, h * 0.24), s2 = fitFont(g, words.slice(1).join(' '), w * 0.98, h * 0.24);
    goldLine(g, words[0], cx, y + h * 0.22, s1, 0.95);
    goldLine(g, words.slice(1).join(' '), cx, y + h * 0.58, s2, 0.95);
    g.strokeStyle = 'rgba(212,160,58,.85)'; g.lineWidth = Math.max(0.6, h * 0.012);
    g.beginPath(); g.moveTo(cx - w * 0.28, y + h * 1.02); g.lineTo(cx + w * 0.28, y + h * 1.02); g.stroke();
    g.fillStyle = '#D4A03A'; g.beginPath(); const d = h * 0.03;
    g.moveTo(cx, y + h * 1.02 - d); g.lineTo(cx + d, y + h * 1.02); g.lineTo(cx, y + h * 1.02 + d); g.lineTo(cx - d, y + h * 1.02); g.fill();
    // Sockel: Name des Gewinners
    [x, y, w, h] = b.slice(4); x = ox + x * sc; y = oy + y * sc; w *= sc; h *= sc;
    const sn = fitFont(g, nm.toUpperCase(), w * 0.98, h * 0.56);
    goldLine(g, nm.toUpperCase(), x + w / 2, y + h * 0.32, sn, 1);
    const sm = fitFont(g, 'MUSTERSTADT', w * 0.55, h * 0.3);
    goldLine(g, 'MUSTERSTADT', x + w / 2, y + h * 0.82, sm, 1);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imgs = new Array(N);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  frame.appendChild(canvas);

  // Erst das Startbild, dann alle anderen im Hintergrund laden
  function load(i) {
    return new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => {
        // Normales Bild behalten (iPhone verwirft vorab erzeugte Bitmaps bei Speicherknappheit -> Award blinkt)
        const done = () => { imgs[i] = im; res(im); };
        if (im.decode) im.decode().then(done, done); else done();
      };
      im.onerror = () => res(null);
      im.src = SRC(i);
    });
  }

  // [Fortschritt, Zoom, Blickpunkt (0 = oben, 1 = unten im Bild)]
  const K = [
    [0.00, 1.12, 0.40],
    [0.20, 1.16, 0.40],
    [0.38, 1.20, 0.44],
    [0.54, 1.16, 0.48],
    [0.70, 1.10, 0.62],
    [0.85, 1.05, 0.58],
    [1.00, 0.96, 0.50]
  ];
  const ease = t => t * t * (3 - 2 * t);
  function pose(p) {
    let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], t = ease(Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))));
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  let W = 1, H = 1, dpr = 1;
  function resize() {
    W = frame.clientWidth; H = frame.clientHeight; dpr = Math.min(devicePixelRatio || 1, W < 860 ? 1.5 : 2);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    last = -1; if (typeof draw === 'function' && typeof cur === 'number') draw(cur);
  }

  function progress() {
    if (reduce) return 1;
    const r = story.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  }

  function nearest(i) {
    if (imgs[i]) return imgs[i];
    for (let d = 1; d < N; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; }
    return null;
  }

  let cur = progress(), last = -1, lastFrame = -1;
  function draw(p) {
    const fi = Math.round(p * (NF - 1)), im = nearest(fi);
    if (!im) return;
    const key = fi + ':' + p.toFixed(4) + ':' + W + 'x' + H + ':' + title;
    if (key === last && im === lastFrame) return;
    last = key; lastFrame = im;
    const [zoom, fy] = pose(p);
    const narrow = W / H < 0.8, wide = W > 860;
    // Grundgröße: der ganze Pokal passt in die Höhe (Handy: in die Breite)
    let h = H * (narrow ? 0.5 : 0.8);
    if (narrow) h = Math.min(h, W * 1.15 * im.height / im.width);
    h *= zoom;
    let w = h * im.width / im.height;
    // Mittelpunkt: breite Bildschirme rechts neben dem Text, Handy etwas nach oben
    let cx = wide ? W / 2 + 0.24 * Math.min(W, 1320) : W / 2;
    let cy = narrow ? H * 0.33 : H * 0.5;
    let x = cx - w / 2, y = cy - fy * h, alpha = 1;
    // Startseite: Position, Größe und Deckkraft kommen aus der Choreografie (window.IA_pose)
    if (window.IA_pose) {
      const q = window.IA_pose(p, W, H);
      h = q.h; w = h * im.width / im.height; cx = q.cx; cy = q.cy; alpha = q.a;
      x = cx - w / 2; y = cy - h / 2;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = alpha;
    // Weicher Bodenschatten unter dem Sockel
    const by = y + h * 0.97, sg = ctx.createRadialGradient(cx, by, 0, cx, by, w * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(cx, by); ctx.scale(1, 0.16); ctx.translate(-cx, -by);
    ctx.fillStyle = sg; ctx.fillRect(cx - w, by - w, w * 2, w * 2); ctx.restore();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, x, y, w, h);
    ctx.globalAlpha = 1;
    engrave(ctx, imgs.indexOf(im), x, y, w / im.width, title);
  }
  // Im Kopfbereich wechselt die Branche alle paar Sekunden: ein Award, die Gravur sagt wofür
  if (!reduce) setInterval(() => { title = (title + 1) % TITLES.length; }, 3000);

  let prev = performance.now(), visible = true;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) return;
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const target = progress();
    cur += (target - cur) * (reduce ? 1 : 1 - Math.exp(-dt * 4.5));
    if (Math.abs(target - cur) < 0.0002) cur = target;
    draw(cur);
    if (window.IA_tick) window.IA_tick(cur);
  }

  // Standbilder für die anderen Abschnitte (Jury, Gewinner, Pokal): Bild aus dem Video auf passendem Hintergrund
  const MOODS = { nacht: ['#1E3A6C', '#0B1730'], abend: ['#4a3220', '#140c07'], graphit: ['#3a3f4a', '#0d0e11'], buehne: ['#3b2f7a', '#0d0a24'] };
  function still(i, mood, w, h, ti) {
    const im = imgs[i]; if (!im) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), m = MOODS[mood];
    const bg = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.75);
    bg.addColorStop(0, m[0]); bg.addColorStop(1, m[1]);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const th = h * 0.86, tw = th * im.width / im.height;
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (w - tw) / 2, h * 0.07, tw, th);
    engrave(g, i, (w - tw) / 2, h * 0.07, tw / im.width, ti || 0);
    return c.toDataURL('image/jpeg', 0.88);
  }
  function snapshots() {
    const V = { full: [0, 'nacht'], 1: [10, 'nacht'], 2: [25, 'abend'], 3: [40, 'graphit'], 4: [55, 'buehne'] };
    const cache = {};
    const get = k => cache[k] || (cache[k] = still(V[k][0], V[k][1], 800, 1000, shotTitle));
    document.querySelectorAll('[data-pokal-shot]').forEach(img => { const u = get('full'); if (u) { img.src = u; img.style.transform = 'none'; img.style.objectPosition = '50% 50%'; } });
    document.querySelectorAll('[data-shot]').forEach(img => { const k = V[img.dataset.shot] ? img.dataset.shot : 1; const u = get(k); if (u) img.src = u; });
  }

  // Abschnitt „Ihr Vorteil“: Titel-Knöpfe gravieren den Pokal neu
  let shotTitle = 0;
  window.IA_engraveShot = function (ti) {
    shotTitle = ti;
    const u = imgs[0] && still(0, 'nacht', 800, 1000, ti);
    if (u) document.querySelectorAll('[data-pokal-shot]').forEach(img => { img.src = u; });
  };

  load(0).then(first => {
    if (!first) { canvas.remove(); return; } // Bilder fehlen: Foto bleibt sichtbar
    resize();
    new ResizeObserver(resize).observe(frame);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(story);
    frame.classList.add('webgl');
    requestAnimationFrame(loop);
    window.IA_live = true;
    // Restliche Bilder nacheinander, zuerst grob verteilt (sofort drehbar), dann alle
    const order = [];
    for (let s = 16; s >= 1; s = s >> 1) for (let i = 0; i < NF; i += s) if (!order.includes(i)) order.push(i);
    // Runde 33: weitere Bilder erst laden, wenn jemand scrollt/tippt (oder nach 8 s) – erster Aufruf bleibt leicht
    const start = new Promise(res => {
      const go = () => { ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => removeEventListener(e, go)); res(); };
      ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, go, { passive: true }));
      setTimeout(go, 8000);
    });
    (async () => {
      await start;
      const need = [10, 25, 40, 55];
      await Promise.all(need.map(load));
      if (document.fonts) await document.fonts.load('600 40px Cinzel');
      snapshots();
      for (let k = 0; k < order.length; k += 8) await Promise.all(order.slice(k, k + 8).filter(i => !imgs[i]).map(load));
    })();
  });
})();
