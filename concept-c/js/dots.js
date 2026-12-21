/* Nine small moving diagrams. The rule in all of them: the pale dots are what you are
   dealing with, and the gold dot in the middle never moves. */
(function () {
  'use strict';
  const PALE = '#f5f3ee', SLATE = '#6f93a6', GOLD = '#e5c17c', TAU = Math.PI * 2;
  const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

  /* every drawing works in the same space: the middle is 0,0 and the tile is 220 units tall */
  const make = {
    anxiety() {
      const r = seeded(7), pts = Array.from({ length: 58 }, () => {
        const a = r() * TAU, d = 30 + Math.pow(r(), .8) * 78;
        return { x: Math.cos(a) * d * 1.18, y: Math.sin(a) * d * .92, s: 1.8 + r() * r() * 5.4, f: 7 + r() * 8, p: r() * TAU, q: r() * TAU };
      });
      return (dot, t) => pts.forEach(p => {
        const surge = 1 - .16 * Math.pow(Math.max(0, Math.sin(t * .9 + p.p * .12)), 6);
        dot(p.x * surge + Math.sin(t * p.f + p.p) * 3.1, p.y * surge + Math.cos(t * p.f * .83 + p.q) * 3.1, p.s);
      });
    },
    depression() {
      const r = seeded(3), fall = Array.from({ length: 22 }, () => ({ x: (r() - .5) * 2, y: r(), s: 1.4 + r() * 2, v: .018 + r() * .02 }));
      return (dot, t, hw) => {
        fall.forEach(p => { const y = -104 + ((p.y + t * p.v) % 1) * 214; if (Math.hypot(p.x * hw, y) > 22) dot(p.x * hw * .92, y, p.s, SLATE); });
        dot(0, 98 + Math.sin(t * .55) * 5, 66);
      };
    },
    adhd() {
      const at = t => {
        let x = Math.sin(t * 1.7) * .62 + Math.sin(t * 2.9 + 1) * .34, y = Math.cos(t * 2.3 + .4) * .58 + Math.sin(t * 1.3) * .32;
        return [x, y];
      };
      return (dot, t, hw) => {
        for (let i = 54; i >= 0; i--) {
          let [x, y] = at(t - i * .042); x *= hw * .9; y *= 92;
          const d = Math.hypot(x, y); if (d < 25) { const k = 25 / (d || 1); x *= k; y *= k; }
          dot(x, y, i ? 3.4 * (1 - i / 58) : 9, i ? SLATE : PALE);
        }
      };
    },
    transition() {
      return (dot, t, hw) => {
        const cyc = (t * .115) % 1, e = cyc < .5 ? cyc * 2 : 2 - cyc * 2, k = Math.max(0, Math.min(1, (e - .12) / .76)), m = k * k * (3 - 2 * k);
        const X = hw - 26;
        for (let c = 0; c < 3; c++) for (let j = -3; j <= 3; j++) { dot(-X + c * 15, j * 15, 3.4, SLATE); dot(X - c * 15, j * 15, 3.4, SLATE); }
        for (let i = 1; i < 12; i++) { const u = i / 12; dot(-X + 46 + (2 * X - 92) * u, 44 * Math.sin(u * Math.PI), 1.3, SLATE); }
        dot(-X + 46 + (2 * X - 92) * m, 44 * Math.sin(m * Math.PI), 9.5);
      };
    },
    relationships() {
      return (dot, t, hw) => {
        const A = hw * .74;
        for (let i = -9; i <= 9; i++) { dot(A * i / 9, -40, 1.3, SLATE); dot(A * i / 9, 40, 1.3, SLATE); }
        dot(Math.sin(t * .62) * A, -40, 17); dot(Math.sin(t * .62 + 2.5) * A, 40, 17);
      };
    },
    trauma() {
      return (dot, t, hw) => {
        const cx = -hw * .56, cy = 46;
        for (let w = 0; w < 4; w++) {
          const q = ((t * .13 + w / 4) % 1), R = 14 + q * 230, n = Math.round(R * TAU / 15);
          for (let i = 0; i < n; i++) {
            const a = i / n * TAU + w * .4, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
            if (Math.abs(x) < hw - 6 && Math.abs(y) < 104 && Math.hypot(x, y) > 24) dot(x, y, 3.6 * Math.pow(1 - q, .8) + .5, SLATE);
          }
        }
        dot(cx, cy, 8.5 + Math.sin(t * 1.6) * .7);
      };
    },
    bipolar() {
      return (dot, t, hw) => {
        const n = Math.round(hw / 8.6);
        for (let i = -n; i <= n; i++) {
          const x = i / n * (hw - 16), v = Math.sin(x * .034 - t * .85); if (Math.abs(x) < 19 && Math.abs(v) < .42) continue;
          dot(x, -v * 68, 3 + (v + 1) * 3.1, v > 0 ? PALE : SLATE);
        }
      };
    },
    hormones() {
      return (dot, t) => {
        for (let i = 0; i < 28; i++) {
          const a = i / 28 * TAU - Math.PI / 2, k = Math.pow((1 + Math.cos(a - t * .5)) / 2, 2.4);
          dot(Math.cos(a) * 76, Math.sin(a) * 76, 2.6 + k * 6.4, k > .12 ? PALE : SLATE);
        }
      };
    },
    lgbtq() {
      const r = seeded(21), pts = [{ x: 0, y: 0, s: 17, fixed: true }];
      for (let i = 0; i < 27; i++) { const a = r() * TAU; pts.push({ x: Math.cos(a) * 60, y: Math.sin(a) * 50, s: 5 + r() * r() * 17, p: r() * TAU }); }
      for (let k = 0; k < 420; k++) {
        pts.forEach(p => { if (!p.fixed) { p.x *= .994; p.y *= .991; } });
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.s + b.s + 4 - d;
          if (o > 0) { const ux = dx / d * o / 2, uy = dy / d * o / 2; if (a.fixed) { b.x += ux * 2; b.y += uy * 2; } else { a.x -= ux; a.y -= uy; b.x += ux; b.y += uy; } }
        }
      }
      return (dot, t) => pts.forEach((p, i) => { if (!p.fixed) dot(p.x + Math.sin(t * .7 + p.p) * 1.1, p.y + Math.cos(t * .6 + p.p) * 1.1, p.s, i % 4 === 0 ? SLATE : PALE); });
    }
  };

  const still = document.documentElement.classList.contains('still');
  const tiles = [...document.querySelectorAll('canvas[data-dots]')].map(c => ({ c, x: c.getContext('2d'), f: make[c.dataset.dots](), on: false }));
  const size = tile => {
    const r = Math.min(devicePixelRatio || 1, 2), w = tile.c.clientWidth, h = tile.c.clientHeight;
    tile.c.width = Math.round(w * r); tile.c.height = Math.round(h * r); tile.k = h * r / 220; tile.hw = w / h * 110;
    const s = tile.c.parentNode.querySelector('.slot-tile');
    if (s) { s.style.width = 21 * h / 220 + 'px'; s.style.left = w / 2 + 'px'; s.style.top = tile.c.offsetTop + h / 2 + 'px'; }
  };
  const draw = (tile, t) => {
    const { x, c, k } = tile;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);
    const dot = (a, b, s, col) => { x.fillStyle = col || PALE; x.beginPath(); x.arc(a, b, Math.max(.2, s), 0, TAU); x.fill(); };
    tile.f(dot, t, tile.hw);
    dot(0, 0, 10.5, GOLD);
  };
  const all = () => tiles.forEach(t => { size(t); draw(t, 4.2); });
  window.KM.dots = { resize: all };
  all();
  if (still) return;
  let raf = 0, last = 0;
  const loop = now => {
    raf = 0;
    if (now - last > 30) { last = now; tiles.forEach(t => t.on && draw(t, 4.2 + now / 1000)); }
    if (tiles.some(t => t.on)) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(es => {
    es.forEach(e => { tiles.find(t => t.c === e.target).on = e.isIntersecting; });
    if (!raf && tiles.some(t => t.on)) raf = requestAnimationFrame(loop);
  });
  tiles.forEach(t => io.observe(t.c));
})();
