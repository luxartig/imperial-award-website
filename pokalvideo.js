/* Imperial Award · Pokal aus dem Originalvideo (Hintergrund entfernt)
   Die Einzelbilder liegen in assets/frames/. Beim Scrollen dreht sich der Pokal,
   die Kamera fährt dabei sanft von der Spitze über die Gravur bis zum Sockel.
   Der Hintergrund der Website bleibt sichtbar, der Pokal steht frei davor. */
(function () {
  const story = document.getElementById('story');
  const frame = story && story.querySelector('.st-frame');
  if (!frame) return;

  const N = 121, SRC = i => 'assets/frames/f' + String(i + 1).padStart(3, '0') + '.webp';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imgs = new Array(N);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  frame.appendChild(canvas);

  // Erst das Startbild, dann alle anderen im Hintergrund laden
  function load(i) {
    return new Promise(res => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { imgs[i] = im; res(im); }; im.onerror = () => res(null);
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
    W = frame.clientWidth; H = frame.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    last = -1;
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
    const fi = Math.round(p * (N - 1)), im = nearest(fi);
    if (!im) return;
    const key = fi + ':' + p.toFixed(4) + ':' + W + 'x' + H;
    if (key === last && im === lastFrame) return;
    last = key; lastFrame = im;
    const [zoom, fy] = pose(p);
    const narrow = W / H < 0.8, wide = W > 860;
    // Grundgröße: der ganze Pokal passt in die Höhe (Handy: in die Breite)
    let h = H * (narrow ? 0.5 : 0.8);
    if (narrow) h = Math.min(h, W * 1.15 * im.height / im.width);
    h *= zoom;
    const w = h * im.width / im.height;
    // Mittelpunkt: breite Bildschirme rechts neben dem Text, Handy etwas nach oben
    const cx = wide ? W / 2 + 0.24 * Math.min(W, 1320) : W / 2;
    const cy = narrow ? H * 0.33 : H * 0.5;
    const x = cx - w / 2, y = cy - fy * h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // Weicher Bodenschatten unter dem Sockel
    const by = y + h * 0.985, sg = ctx.createRadialGradient(cx, by, 0, cx, by, w * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(cx, by); ctx.scale(1, 0.18); ctx.translate(-cx, -by);
    ctx.fillStyle = sg; ctx.fillRect(cx - w, by - w, w * 2, w * 2); ctx.restore();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, x, y, w, h);
    // Titelschild unter dem Sockel (nur auf breiten Bildschirmen, auf dem Handy liegt dort der Text)
    if (plate) {
      plate.classList.toggle('on', !narrow);
      plate.style.transform = 'translate(' + Math.round(cx) + 'px,' + Math.round(by + 18) + 'px) translateX(-50%)';
    }
  }
  // Branchen-Titel wechseln: ein Award, unten steht wofür
  const plate = frame.querySelector('.st-plate'), plateB = plate && plate.querySelector('b');
  const TITLES = ['Beste Apotheke', 'Bestes Restaurant', 'Beste Fahrschule', 'Bester Beauty-Salon', 'Bester Friseur', 'Beste Zahnarztpraxis'];
  if (plateB && !reduce) {
    let ti = 0;
    setInterval(() => {
      plateB.style.opacity = 0;
      setTimeout(() => { ti = (ti + 1) % TITLES.length; plateB.textContent = TITLES[ti]; plateB.style.opacity = 1; }, 400);
    }, 2600);
  }

  let prev = performance.now(), visible = true;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) return;
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const target = progress();
    cur += (target - cur) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
    if (Math.abs(target - cur) < 0.0002) cur = target;
    draw(cur);
  }

  // Standbilder für die anderen Abschnitte (Jury, Gewinner, Pokal): Bild aus dem Video auf passendem Hintergrund
  const MOODS = { nacht: ['#1E3A6C', '#0B1730'], abend: ['#4a3220', '#140c07'], graphit: ['#3a3f4a', '#0d0e11'], buehne: ['#3b2f7a', '#0d0a24'] };
  function still(i, mood, w, h) {
    const im = imgs[i]; if (!im) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), m = MOODS[mood];
    const bg = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.75);
    bg.addColorStop(0, m[0]); bg.addColorStop(1, m[1]);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const th = h * 0.86, tw = th * im.width / im.height;
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (w - tw) / 2, h * 0.07, tw, th);
    return c.toDataURL('image/jpeg', 0.88);
  }
  function snapshots() {
    const V = { full: [0, 'nacht'], 1: [18, 'nacht'], 2: [42, 'abend'], 3: [72, 'graphit'], 4: [100, 'buehne'] };
    const cache = {};
    const get = k => cache[k] || (cache[k] = still(V[k][0], V[k][1], 800, 1000));
    document.querySelectorAll('[data-pokal-shot]').forEach(img => { const u = get('full'); if (u) { img.src = u; img.style.transform = 'none'; img.style.objectPosition = '50% 50%'; } });
    document.querySelectorAll('[data-shot]').forEach(img => { const k = V[img.dataset.shot] ? img.dataset.shot : 1; const u = get(k); if (u) img.src = u; });
  }

  load(0).then(first => {
    if (!first) { canvas.remove(); return; } // Bilder fehlen: Foto bleibt sichtbar
    resize();
    new ResizeObserver(resize).observe(frame);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(story);
    frame.classList.add('webgl');
    requestAnimationFrame(loop);
    // Restliche Bilder nacheinander, zuerst grob verteilt (sofort drehbar), dann alle
    const order = [];
    for (let s = 16; s >= 1; s = s >> 1) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i);
    (async () => {
      const need = [18, 42, 72, 100];
      await Promise.all(need.map(load));
      snapshots();
      for (const i of order) if (!imgs[i]) await load(i);
    })();
  });
})();
