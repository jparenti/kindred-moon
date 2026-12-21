/*
 * The night world. Loads the artwork and paints it for any camera.
 * World units are 3000 x 1900 with the fire at (1500, 1478); a camera is the world point at the
 * top left of the view plus a scale. Everything on the page that shows the landscape uses paint().
 */
window.KM = window.KM || {};
(() => {
  const FIRE = { x: 1500, y: 1478 };
  const MOON = { x: 2240, y: 470, r: 150 };
  /* Distance between the two O's in the logotype, as a multiple of their radius. Every pair of moons keeps it. */
  const GAP = 1.1765;

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const soft = (t) => t * t * (3 - 2 * t);

  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- artwork ---------- */
  const base = new URL('../assets/img/', document.currentScript.src).href;
  const cache = {};
  function image(name) {
    if (!cache[name]) {
      cache[name] = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => (img.decode ? img.decode().catch(() => {}).then(() => resolve(img)) : resolve(img));
        img.onerror = () => reject(new Error(`Could not load ${name}`));
        img.src = `${base}${name}.webp`;
      });
    }
    return cache[name];
  }

  const art = {};
  let loading;
  const load = () => (loading = loading || Promise.all(
    ['land-back', 'land-front', 'land-light', 'people-alone', 'people-lit', 'moon'].map((n) => image(n).then((img) => { art[n] = img; })),
  ));

  /* A tile of light and dark specks, laid only over what is already painted. It keeps the wide blue gradients from banding. */
  let grainTile;
  function grain(ctx, w, h) {
    if (!grainTile) {
      grainTile = document.createElement('canvas');
      grainTile.width = grainTile.height = 256;
      const x = grainTile.getContext('2d'), img = x.createImageData(256, 256), r = random(99);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = r() + r() - 1;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0 ? 255 : 0;
        img.data[i + 3] = Math.abs(v) * 19;
      }
      x.putImageData(img, 0, 0);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /* ---------- sky ---------- */
  const SKY = [[0, '#02143a'], [0.35, '#031e52'], [0.62, '#052c70'], [0.82, '#0a3f8d'], [1, '#1a5cb0']];
  const stars = (() => {
    const r = random(20270115), list = [];
    for (let i = 0; i < 620; i++) {
      const y = -900 + 1950 * Math.pow(r(), 1.15), big = r() > 0.93;
      list.push({ x: -700 + r() * 4400, y, r: big ? 1.3 + r() * 0.7 : 0.45 + r() * 0.65, a: (big ? 0.95 : 0.35 + r() * 0.45) * clamp((1080 - y) / 420), ph: r() * 6.28, tw: r() > 0.7 });
    }
    return list;
  })();

  function paintStars(ctx, view, cam, moon, t, alpha = 1) {
    ctx.fillStyle = '#f4ecdc';
    for (const st of stars) {
      const x = (st.x - cam.x) * cam.s, y = (st.y - cam.y) * cam.s;
      if (x < -3 || y < -3 || x > view.w + 3 || y > view.h + 3) continue;
      if (moon && Math.hypot(st.x - moon.x, st.y - moon.y) < 215) continue;
      ctx.globalAlpha = alpha * st.a * (st.tw ? 0.7 + 0.3 * Math.sin(t * 1.3 + st.ph) : 1);
      ctx.beginPath(); ctx.arc(x, y, st.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- fire ---------- */
  const wobble = (a) => Math.sin(a) * 0.5 + Math.sin(a * 2.3 + 1.7) * 0.3 + Math.sin(a * 5.1 + 0.4) * 0.2;
  const TONGUES = [
    ['#e2661b', [[-19, 24, 48, 1, 2.6], [18, 24, 56, 4, 2.9], [0, 40, 92, 2, 2.2], [-9, 24, 70, 6, 3.1]]],
    ['#f6a02d', [[-13, 17, 36, 1.4, 2.8], [13, 18, 42, 4.3, 3], [1, 28, 68, 2.2, 2.4]]],
    ['#ffd777', [[1, 19, 45, 2.5, 2.7], [-8, 11, 24, 3, 3], [9, 11, 28, 5, 3.2]]],
    ['#fff4d2', [[1, 10, 24, 2.7, 2.9]]],
  ];
  function flame(ctx, x, y, s, t, size) {
    const f = (0.9 + wobble(t * 3) * 0.1) * size, R = 300 * s, gy = y - 34 * s;
    const g = ctx.createRadialGradient(x, gy, 0, x, gy, R);
    g.addColorStop(0, `rgba(255,170,70,${0.55 * f})`); g.addColorStop(0.18, `rgba(235,120,40,${0.26 * f})`);
    g.addColorStop(0.5, `rgba(160,70,30,${0.09 * f})`); g.addColorStop(1, 'rgba(90,40,20,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - R, gy - R, R * 2, R * 2); ctx.restore();
    const k = s * (0.35 + 0.65 * size);
    for (const [colour, list] of TONGUES) {
      ctx.fillStyle = colour;
      for (const [dx, w, h, ph, sp] of list) {
        const sway = wobble(t * sp + ph) * w * 0.55, H = h * (1 + wobble(t * sp * 1.4 + ph * 2) * 0.16) * size, bx = x + dx * k;
        ctx.beginPath(); ctx.moveTo(bx - w * 0.5 * k, y);
        ctx.bezierCurveTo(bx - w * 0.78 * k, y - H * 0.34 * k, bx + (sway * 0.3 - w * 0.16) * k, y - H * 0.52 * k, bx + sway * k, y - H * k);
        ctx.bezierCurveTo(bx + (w * 0.22 + sway * 0.5) * k, y - H * 0.56 * k, bx + w * 0.82 * k, y - H * 0.32 * k, bx + w * 0.5 * k, y);
        ctx.quadraticCurveTo(bx, y + w * 0.22 * k, bx - w * 0.5 * k, y); ctx.fill();
      }
    }
  }
  /* A few sparks that rise and fade above the flames. */
  function sparks(ctx, x, y, s, t, size) {
    for (let i = 0; i < 9; i++) {
      const life = (t * (0.16 + (i % 4) * 0.035) + i * 0.137) % 1, drift = wobble(t * 0.7 + i * 2.1) * 26 + (i - 4) * 5;
      ctx.globalAlpha = size * Math.sin(life * Math.PI) * 0.8;
      ctx.fillStyle = i % 2 ? '#ffb95c' : '#ff8d3a';
      ctx.beginPath(); ctx.arc(x + drift * life * s, y - (40 + life * 260) * s, (2.1 - life * 1.1) * Math.max(s, 0.45), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- the whole scene ---------- */
  /* only: 'left' or 'right' paints one of the two people, for moons that have not met yet.
     apart: how far each person sits from their usual place, in world units. */
  function paint(ctx, view, cam, { t = 0, moon = MOON, drift = 0, only = null, apart = 0 } = {}) {
    const { s } = cam, X = (x) => (x - cam.x) * s, Y = (y) => (y - cam.y) * s;
    const g = ctx.createLinearGradient(0, Y(0), 0, Y(1200));
    SKY.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
    const mx = X(moon.x), my = Y(moon.y), R = 760 * s;
    const q = ctx.createRadialGradient(mx, my, 0, mx, my, R);
    q.addColorStop(0, 'rgba(120,170,240,.5)'); q.addColorStop(0.3, 'rgba(50,110,200,.28)'); q.addColorStop(1, 'rgba(20,60,140,0)');
    ctx.fillStyle = q; ctx.fillRect(mx - R, my - R, R * 2, R * 2);
    paintStars(ctx, view, cam, moon, t);
    const r = moon.r * s;
    ctx.drawImage(art.moon, mx - r, my - r, r * 2, r * 2);
    if (Y(1900) < view.h) { ctx.fillStyle = '#010b1f'; ctx.fillRect(0, Y(1890), view.w, view.h - Y(1890)); }
    if (Y(760) < view.h) {
      ctx.drawImage(art['land-back'], X(0) + drift * 0.6, Y(760), 3000 * s, 1140 * s);
      ctx.drawImage(art['land-front'], X(0), Y(1150), 3000 * s, 750 * s);
      people(ctx, X, Y, s, 'people-alone', only, apart);
      /* A single figure is small and far from any fire, so give it a little more moonlight. */
      if (only) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65; people(ctx, X, Y, s, 'people-alone', only, apart); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
  }
  /* The sprite holds the left person, the fire ring and the right person, in that order. */
  const PARTS = [['left', 0, 393, -1], ['ring', 393, 114, 0], ['right', 507, 393, 1]];
  function people(ctx, X, Y, s, name, only, apart = 0) {
    const x = FIRE.x - 450, y = Y(FIRE.y - 362);
    if (!only && !apart) { ctx.drawImage(art[name], X(x), y, 900 * s, 420 * s); return; }
    for (const [part, sx, sw, side] of PARTS) {
      if (only && side && part !== only) continue;
      ctx.drawImage(art[name], sx, 0, sw, 420, X(x + sx + side * apart), y + apart * 0.045 * s, sw * s, 420 * s);
    }
  }
  /* Everything the fire adds: light on the grass, warm figures, flames. lit runs from 0 to 1. */
  function paintFire(ctx, view, cam, lit, t, { apart = 0, flames = true } = {}) {
    if (lit <= 0) return;
    const { s } = cam, X = (x) => (x - cam.x) * s, Y = (y) => (y - cam.y) * s;
    if (Y(1100) > view.h || Y(1900) < 0) return;
    ctx.save();
    ctx.globalAlpha = lit * (0.94 + wobble(t * 2.4) * 0.06);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(art['land-light'], X(320), Y(1456), 2360 * s, 264 * s);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = lit;
    people(ctx, X, Y, s, 'people-lit', null, apart);
    ctx.globalAlpha = 1;
    if (flames) flame(ctx, X(FIRE.x), Y(FIRE.y - 2), 1.15 * s, t, lit);
    if (flames) sparks(ctx, X(FIRE.x), Y(FIRE.y), s, t, lit);
    ctx.restore();
  }

  /* ---------- circles ---------- */
  const circle = (path, c) => { path.moveTo(c.x + c.r, c.y); path.arc(c.x, c.y, c.r, 0, 6.2832); };
  function clipTo(ctx, circles) { const p = new Path2D(); circles.forEach((c) => circle(p, c)); ctx.clip(p); }
  function clipLens(ctx, a, b) { clipTo(ctx, [a]); clipTo(ctx, [b]); }
  /* The part of two circles that both share, as one closed path. */
  function lens(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), p = new Path2D();
    if (d >= a.r + b.r) return p;
    if (d <= Math.abs(a.r - b.r)) { circle(p, a.r < b.r ? a : b); return p; }
    const dir = Math.atan2(dy, dx);
    const A = Math.acos((d * d + a.r * a.r - b.r * b.r) / (2 * d * a.r)), B = Math.acos((d * d + b.r * b.r - a.r * a.r) / (2 * d * b.r));
    p.arc(a.x, a.y, a.r, dir - A, dir + A);
    p.arc(b.x, b.y, b.r, dir + Math.PI - B, dir + Math.PI + B);
    p.closePath();
    return p;
  }

  /* Pixel density for every canvas. Starts at 2x at most and steps down on machines that cannot keep up. */
  let density = 2, pace = 16, frames = 0;
  function watchPace(ms) {
    if (ms > 250) return;
    pace += (ms - pace) * 0.08; frames += 1;
    if (frames > 45 && pace > 30 && density > 1) { density -= 0.5; pace = 16; frames = 0; }
  }

  /* Size a canvas to its box. Returns the view in CSS pixels. */
  function fit(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(density, window.devicePixelRatio || 1);
    const W = Math.round(w * k), H = Math.round(h * k);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    return { w, h, k, W, H };
  }

  /* Calls draw(seconds) every frame, but only while the element is on screen and the tab is open. */
  function whileVisible(el, draw, margin = '0px') {
    let id = 0, on = false, before = 0;
    const tick = (ms) => { id = 0; if (!on) { before = 0; return; } if (before) watchPace(ms - before); before = ms; draw(ms / 1000); id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(tick); }, { rootMargin: margin }).observe(el);
  }

  Object.assign(KM, {
    FIRE, MOON, GAP, clamp, lerp, seg, ease, easeOut, soft, image, load, grain, paint, paintFire, paintStars, clipTo, clipLens, lens, fit, whileVisible,
    still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
})();
