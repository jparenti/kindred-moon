/*
 * Night landscape artwork for Concept B, drawn in code.
 * Runs in a browser page; render.js opens it headless and saves each scene as WebP.
 * Every scene comes from the same few helpers so the hills, light and grain stay one world.
 */
(() => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mixHex = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t)))})`; };
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function noise2(seed) {
    const r = random(seed);
    const size = 256;
    const grid = Float32Array.from({ length: size * size }, () => r());
    const at = (x, y) => grid[((y & 255) << 8) | (x & 255)];
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
    };
  }

  const fbm = (n, x, y, octaves = 4) => {
    let sum = 0, amp = 0.5, total = 0;
    for (let i = 0; i < octaves; i++) {
      sum += n(x, y) * amp; total += amp;
      x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; amp *= 0.5;
    }
    return sum / total;
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  }

  /* Smooth ridge line through control points (Catmull-Rom), one height per pixel column. */
  function ridge(w, points, wobble = 0, seed = 1) {
    const n = noise2(seed);
    const out = new Float32Array(w);
    let k = 0;
    for (let x = 0; x < w; x++) {
      while (k < points.length - 2 && x > points[k + 1][0]) k++;
      const p1 = points[k], p2 = points[k + 1];
      const p0 = points[k - 1] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
      const p3 = points[k + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
      const span = p2[0] - p1[0];
      const t = clamp((x - p1[0]) / span);
      const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * span;
      const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * span;
      const t2 = t * t, t3 = t2 * t;
      out[x] = (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2
        + (n(x / 60, 3.3) - 0.5) * wobble;
    }
    return out;
  }

  /* One hill: dark along the crest, hazier toward its base, with a soft brushed texture. */
  function hill(ctx, line, { crest, base, depth = 300, texture = 0.16, seed = 5, until = Infinity }) {
    const { width: w, height: h } = ctx.canvas;
    const [c, cx] = makeCanvas(w, h);
    const img = cx.createImageData(w, h);
    const a = rgb(crest), b = rgb(base);
    const n = noise2(seed);
    for (let x = 0; x < w; x++) {
      const top = line[x];
      for (let y = Math.max(0, Math.floor(top) - 1); y < h; y++) {
        const d = y - top;
        const i = (y * w + x) * 4;
        const mist = smooth(0, depth, d);
        let shade = 1;
        if (d < until) {
          const brush = fbm(n, x / 210 + y / 620, y / 34 - x / 260, 3) - 0.5;
          const fleck = n(x / 3.1, y / 2.2) - 0.5;
          shade += texture * (brush * 1.5 + fleck * 0.32);
        }
        const rim = 1 + 0.16 * Math.exp(-d / 5);
        for (let k = 0; k < 3; k++) img.data[i + k] = lerp(a[k], b[k], mist) * shade * rim;
        img.data[i + 3] = 255 * clamp(d + 0.5);
      }
    }
    cx.putImageData(img, 0, 0);
    ctx.drawImage(c, 0, 0);
  }

  function conifer(ctx, x, y, height, r, colour) {
    const width = height * (0.3 + r() * 0.1);
    const tiers = 6 + Math.floor(r() * 4);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y - height);
    const side = (dir) => {
      const pts = [];
      for (let i = 1; i <= tiers; i++) {
        const t = i / tiers;
        const reach = width * 0.5 * Math.pow(t, 0.85) * (0.82 + r() * 0.36);
        pts.push([x + dir * reach, y - height * (1 - t) + height * 0.012]);
        pts.push([x + dir * reach * 0.52, y - height * (1 - t) - height * 0.018]);
      }
      return pts;
    };
    side(1).forEach((p) => ctx.lineTo(...p));
    ctx.lineTo(x + width * 0.05, y + height * 0.06);
    ctx.lineTo(x - width * 0.05, y + height * 0.06);
    side(-1).reverse().forEach((p) => ctx.lineTo(...p));
    ctx.closePath();
    ctx.fill();
  }

  function treeline(ctx, line, { from, to, min, max, step, colour, seed, shape = () => 1 }) {
    const r = random(seed);
    for (let x = from; x < to; x += step * (0.35 + r() * 1.2)) {
      const t = (x - from) / (to - from);
      const size = lerp(min, max, Math.pow(r(), 1.6)) * shape(t);
      if (size < 5) continue;
      conifer(ctx, x, line[Math.round(clamp(x, 0, line.length - 1))] + size * 0.05, size, r, colour);
    }
  }

  /* Blades along the crest and thinning strokes over the face of the foreground hill. */
  function grass(ctx, line, { count, colour, seed, reach = 420, blade = 17, light }) {
    const r = random(seed);
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = r() * w;
      const onCrest = r() < 0.16;
      const depth = onCrest ? r() * 14 : Math.pow(r(), 1.7) * reach;
      const y = line[Math.floor(x)] + depth;
      if (y > h) continue;
      const near = 1 + (depth / reach) * 1.1;
      const len = blade * (0.45 + r() * 0.85) * near;
      const lean = (r() - 0.42) * len * 0.7;
      let alpha = onCrest ? 0.9 : lerp(0.5, 0.08, depth / reach) * r();
      let stroke = colour(r, depth);
      if (light) {
        const dx = (x - light.x) / light.spread, dy = depth / light.fall;
        const lit = Math.exp(-Math.abs(dx) * 2.6) * Math.exp(-dy * 1.7);
        const near2 = Math.exp(-dx * dx * 40) * Math.exp(-dy * 2);
        alpha = (light.strength || 0.62) * lit * (0.25 + r() * 0.75);
        if (alpha < 0.02) continue;
        const heat = clamp(lit * 0.55 + near2 * 0.45) * (0.55 + r() * 0.5);
        const cold = [92, 54, 22], mid = [196, 112, 36], hot = [250, 186, 92];
        const c = heat < 0.5 ? cold.map((v, k) => lerp(v, mid[k], heat * 2)) : mid.map((v, k) => lerp(v, hot[k], clamp((heat - 0.5) * 2)));
        stroke = `rgb(${c.map(Math.round)})`;
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.9 + r() * 1.1 * near;
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.quadraticCurveTo(x + lean * 0.2, y - len * 0.6, x + lean, y - len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function sky(ctx, stops, h = ctx.canvas.height) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  function stars(ctx, { count, until, seed, avoid }) {
    const r = random(seed);
    const w = ctx.canvas.width;
    for (let i = 0; i < count; i++) {
      const x = r() * w, y = Math.pow(r(), 1.25) * until;
      if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < avoid.r) { r(); r(); continue; }
      const big = r() < 0.045;
      const size = big ? 1.7 + r() * 1.5 : 0.5 + r() * 0.8;
      ctx.globalAlpha = (big ? 0.75 + r() * 0.25 : 0.12 + r() * 0.42) * (1 - 0.6 * (y / until));
      ctx.fillStyle = big ? '#f3ecdc' : '#a9c1ea';
      ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* Flat-bottomed cloud with a scalloped top that thins to a point. */
  function cloud(ctx, x, y, length, height, dir, seed, colour = '#1a55a6', alpha = 0.55) {
    const r = random(seed);
    const [c, cx] = makeCanvas(Math.ceil(length), Math.ceil(height * 2));
    const base = height * 1.55;
    cx.beginPath();
    cx.moveTo(0, base - height * 0.12);
    let px = 0;
    while (px < length) {
      const t = px / length;
      const puff = Math.min(length - px, length * (0.09 + r() * 0.13));
      const lift = height * Math.pow(1 - t, 1.15) * (0.72 + r() * 0.38);
      cx.bezierCurveTo(px + puff * 0.2, base - lift * 1.15, px + puff * 0.75, base - lift * 1.1, px + puff, base - lift * 0.72);
      px += puff;
    }
    cx.lineTo(length, base + height * 0.1);
    cx.quadraticCurveTo(length * 0.4, base + height * 0.12, 0, base);
    cx.closePath();
    const g = cx.createLinearGradient(0, 0, length, 0);
    g.addColorStop(0, colour); g.addColorStop(0.7, colour); g.addColorStop(1, colour + '00');
    cx.fillStyle = g; cx.fill();
    cx.globalCompositeOperation = 'destination-in';
    const v = cx.createLinearGradient(0, base - height * 1.1, 0, base + height * 0.15);
    v.addColorStop(0, 'rgba(0,0,0,.95)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
    cx.fillStyle = v; cx.fillRect(0, 0, length, height * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y - base);
    if (dir < 0) { ctx.translate(length, 0); ctx.scale(-1, 1); }
    ctx.drawImage(c, 0, 0);
    ctx.restore();
  }

  /* The full moon: cream disc with the real seas in roughly their real places. */
  function moon(size) {
    const [c, ctx] = makeCanvas(size, size);
    const img = ctx.createImageData(size, size);
    const n = noise2(41), n2 = noise2(77);
    const seas = [
      [-0.30, 0.50, 0.31, 0.28], [0.26, 0.42, 0.20, 0.18], [0.44, 0.12, 0.25, 0.20], [0.78, 0.29, 0.10, 0.12],
      [0.71, -0.10, 0.13, 0.19], [0.50, -0.27, 0.10, 0.10], [-0.66, 0.24, 0.22, 0.40], [-0.60, -0.40, 0.12, 0.12],
      [-0.24, -0.36, 0.22, 0.16], [-0.42, -0.12, 0.20, 0.15], [0.02, 0.80, 0.42, 0.055], [0.05, 0.20, 0.11, 0.08],
    ];
    const light = [246, 233, 205], sea = [203, 188, 158], pale = [255, 247, 226];
    const spots = [[-0.14, -0.66, 0.05, 1], [-0.33, 0.16, 0.04, 0.8], [-0.62, 0.13, 0.028, 0.8], [0.2, -0.5, 0.03, 0.4], [-0.02, -0.52, 0.03, 0.3], [0.34, -0.62, 0.035, 0.35], [0.12, -0.78, 0.03, 0.4]];
    const R = size / 2 - 2;
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - size / 2) / R, y = -(py + 0.5 - size / 2) / R;
      const rad = Math.hypot(x, y);
      const i = (py * size + px) * 4;
      if (rad > 1.01) continue;
      const wx = x + (fbm(n, x * 5 + 9, y * 5 + 4, 4) - 0.5) * 0.24;
      const wy = y + (fbm(n2, x * 5 + 2, y * 5 + 8, 4) - 0.5) * 0.24;
      let dark = 0;
      for (const [sx, sy, rx, ry] of seas) {
        const d = Math.hypot((wx - sx) / rx, (wy - sy) / ry);
        dark = Math.max(dark, 1 - smooth(0.62, 1.22, d));
      }
      const patch = fbm(n, x * 9, y * 9, 4);
      let m = dark * (0.4 + 0.85 * smooth(0.3, 0.68, patch)) + smooth(0.52, 0.74, patch) * 0.2;
      let glow = 0;
      for (const [sx, sy, sr, s] of spots) {
        const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy);
        const ray = Math.pow(n2(Math.atan2(dy, dx) * 5 + 40, sx * 10), 3) * Math.exp(-d / (sr * 5)) * 0.9;
        glow += s * (Math.exp(-(d * d) / (sr * sr)) * 0.8 + ray);
      }
      m = clamp(m - glow * 0.7);
      const limb = 1 - 0.16 * Math.pow(rad, 5);
      const tone = 1 + (n(px / 2.4, py / 2.4) - 0.5) * 0.035;
      for (let k = 0; k < 3; k++) img.data[i + k] = lerp(lerp(light[k], pale[k], clamp(glow * 0.6)), sea[k], m) * limb * tone;
      img.data[i + 3] = 255 * clamp((1 - rad) * R + 0.5);
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function glow(ctx, x, y, r, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Tapered limb between two points: the figures are built from these. */
  function limb(ctx, ax, ay, ar, bx, by, br) {
    const ang = Math.atan2(by - ay, bx - ax);
    const d = Math.max(1e-6, Math.hypot(bx - ax, by - ay));
    const off = Math.acos(clamp((ar - br) / d, -1, 1));
    ctx.beginPath();
    ctx.arc(ax, ay, ar, ang + off, ang - off + Math.PI * 2);
    ctx.arc(bx, by, br, ang - off, ang + off);
    ctx.closePath();
    ctx.fill();
  }

  /*
   * Seated people, facing right, in a 200-unit box with the ground at y=190.
   * Each is a stack of parts (far leg, trousers, top, head, hair, arm) so clothing reads as shapes, not a cut-out.
   * `lit` is the colour nearest the fire, `dark` the colour falling away from it, `night` the unlit version.
   */
  const path = (d) => (c) => { c.fill(new Path2D(d)); };
  const PEOPLE = {
    knees: [
      { draw: (c) => { limb(c, 66, 174, 15, 114, 126, 12); limb(c, 114, 126, 12, 126, 178, 8); }, lit: '#5a3a2c', dark: '#070d22', night: ['#0a2150', '#051233'] },
      { draw: path('M118 181 q4 -8 14 -5 q12 2 20 7 q6 3 4 8 h-38 z'), lit: '#a8642c', dark: '#120d18', night: ['#0c2654', '#06153a'] },
      { draw: path('M43 190 C34 172 31 146 38 122 C43 104 54 92 68 88 L86 90 C96 98 100 114 97 134 C95 154 96 172 100 190 Z'), lit: '#b7672a', dark: '#141430', night: ['#12336d', '#071a42'] },
      { draw: (c) => { limb(c, 64, 174, 17, 122, 120, 13); limb(c, 122, 120, 13, 137, 177, 8.5); }, lit: '#7d5138', dark: '#0a1230', night: ['#0d2a5e', '#06163c'] },
      { draw: path('M128 181 q4 -9 15 -5 q12 2 20 7 q6 3 4 8 h-39 z'), lit: '#c4742f', dark: '#1a1118', night: ['#0e2b5c', '#071941'] },
      { draw: (c) => limb(c, 74, 96, 11, 84, 78, 9), lit: '#c98147', dark: '#3a2020', night: ['#12336b', '#0a2350'] },
      { draw: path('M80 48 C92 44 103 49 105 58 L106 63 L111.5 70 C112 72 109 73 107.5 73 L107.6 78 C108 80 106 81 106 82 C106 87 103 89 98 88 L88 90 C78 86 74 74 74 64 Z'), lit: '#f4b872', dark: '#6b3c26', night: ['#1c4585', '#0f2c60'] },
      { draw: path('M104 57 C104 42 90 34 76 38 C61 42 55 56 56 71 C56 84 61 95 72 97 C80 98 86 93 87 86 C88 79 88 73 91 68 C95 62 100 60 104 57 Z'), lit: '#8f4d20', dark: '#120d1c', night: ['#0b2455', '#06163c'] },
      { draw: (c) => { limb(c, 68, 112, 14, 98, 146, 11); limb(c, 98, 146, 11, 130, 142, 7.5); }, lit: '#cf7a33', dark: '#1a1834', night: ['#163a78', '#0a2150'] },
      { draw: (c) => limb(c, 130, 142, 6.5, 139, 141, 5), lit: '#f0b06a', dark: '#7a4429', night: ['#1c4585', '#12336b'] },
    ],
    mug: [
      { draw: path('M44 190 C40 176 50 164 68 163 L116 160 C134 160 146 170 145 180 C144 188 138 190 130 190 Z'), lit: '#6f4a3a', dark: '#080f28', night: ['#0b2455', '#06163c'] },
      { draw: path('M84 182 q10 -9 28 -5 q12 2 13 8 q0 5 -6 5 h-34 z'), lit: '#b0692f', dark: '#140e18', night: ['#0e2b5c', '#071941'] },
      { draw: path('M40 188 C31 168 29 142 37 118 C43 100 55 92 70 90 L90 92 C101 100 106 116 104 136 C102 156 100 170 104 180 L100 188 Z'), lit: '#5d6a52', dark: '#0b142a', night: ['#10305f', '#071a42'] },
      { draw: (c) => limb(c, 78, 98, 11, 88, 80, 9), lit: '#c98147', dark: '#3a2020', night: ['#12336b', '#0a2350'] },
      { draw: path('M86 50 C98 46 108 52 110 61 L111 66 L116.5 73 C117 75 114 76 112.5 76 L112.4 81 C113 83 111 84 111 85 C111 90 107 92 102 91 L92 92 C82 88 79 76 79 66 Z'), lit: '#f4b872', dark: '#6b3c26', night: ['#1c4585', '#0f2c60'] },
      { draw: path('M110 60 C112 46 100 37 86 38 C72 39 64 50 65 62 C65 73 70 82 78 86 C83 84 84 78 84 73 C87 70 88 66 88 62 C96 63 104 62 110 60 Z'), lit: '#6d3c1d', dark: '#0f0b18', night: ['#0b2455', '#06163c'] },
      { draw: path('M50 98 C44 88 54 80 66 84 C78 88 90 94 94 100 C90 108 74 110 62 107 C56 106 52 103 50 98 Z'), lit: '#6c7a5e', dark: '#0d1830', night: ['#163a72', '#0a2150'] },
      { draw: (c) => { limb(c, 72, 120, 14, 96, 152, 11.5); limb(c, 96, 152, 11.5, 122, 136, 8); }, lit: '#75856a', dark: '#101b34', night: ['#163a78', '#0a2150'] },
      { draw: path('M120 118 h15 v13 q0 6 -7.5 6 q-7.5 0 -7.5 -6 z'), lit: '#ffe9bf', dark: '#c98a4a', night: ['#5b86c4', '#2f5c9e'] },
      { draw: (c) => limb(c, 121, 134, 6.4, 129, 130, 5), lit: '#f0b06a', dark: '#7a4429', night: ['#1c4585', '#12336b'] },
    ],
  };

  /* Same seat as `mug`, with a bob and a plain jumper in place of the short hair and hood. */
  PEOPLE.bob = PEOPLE.mug
    .filter((_, i) => i !== 6)
    .map((part, i) => (i === 5
      ? { ...PEOPLE.knees[7], draw: (c) => { c.save(); c.translate(5.5, 3); PEOPLE.knees[7].draw(c); c.restore(); } }
      : i === 2 || i === 6 ? { ...part, lit: '#b7672a', dark: '#141430' } : part));

  function figure(ctx, { x, ground, scale, pose, flip, warm }) {
    const S = 4, size = 200 * S;
    const [body, bx] = makeCanvas(size, size);
    for (const part of PEOPLE[pose]) {
      const [mask, mx] = makeCanvas(size, size);
      mx.scale(S, S); mx.fillStyle = '#fff';
      part.draw(mx);
      const [p, px] = makeCanvas(size, size);
      px.drawImage(mask, 0, 0);
      px.globalCompositeOperation = 'source-atop';
      const g = warm ? px.createLinearGradient(142 * S, 120 * S, 42 * S, 96 * S) : px.createLinearGradient(120 * S, 40 * S, 60 * S, 190 * S);
      if (warm) { g.addColorStop(0, part.lit); g.addColorStop(0.42, mixHex(part.lit, part.dark, 0.62)); g.addColorStop(0.8, part.dark); }
      else { g.addColorStop(0, mixHex(part.night[0], '#020b22', 0.45)); g.addColorStop(1, mixHex(part.night[1], '#010818', 0.55)); }
      px.fillStyle = g; px.fillRect(0, 0, size, size);
      const rim = (dx, dy, blur, colour, alpha) => {
        const [e, ex] = makeCanvas(size, size);
        ex.drawImage(mask, 0, 0);
        ex.globalCompositeOperation = 'destination-out';
        ex.drawImage(mask, -dx * S, -dy * S);
        const [e2, ex2] = makeCanvas(size, size);
        ex2.filter = `blur(${blur * S}px)`; ex2.drawImage(e, 0, 0); ex2.filter = 'none';
        ex2.globalCompositeOperation = 'source-in';
        ex2.fillStyle = colour; ex2.fillRect(0, 0, size, size);
        px.globalAlpha = alpha; px.drawImage(e2, 0, 0); px.globalAlpha = 1;
      };
      if (warm) { rim(4.5, -0.6, 1.6, '#f0933a', 0.55); rim(1.7, -0.3, 0.45, '#ffd892', 0.72); }
      else rim(1.5, -1.8, 0.6, '#5b8ed8', 0.42);
      bx.drawImage(p, 0, 0);
    }
    ctx.save();
    ctx.translate(x, ground - 190 * scale);
    if (flip) ctx.scale(-1, 1);
    ctx.scale(scale / S, scale / S);
    ctx.translate(-100 * S, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(body, 0, 0);
    ctx.restore();
  }

  /* A fringe of blades in front of whatever is standing on the hill, so it sits in the grass. */
  function fringe(ctx, x1, x2, y, { warm, fire, seed = 3, blade = 15 }) {
    const r = random(seed);
    ctx.lineCap = 'round';
    for (let i = 0; i < (x2 - x1) * 1.5; i++) {
      const x = lerp(x1, x2, r());
      const edge = Math.min(1, Math.min(x - x1, x2 - x) / 40);
      const len = blade * (0.4 + r() * 0.8), lean = (r() - 0.45) * len * 0.7;
      const heat = warm ? Math.exp(-Math.abs(x - fire) / 190) : 0;
      const c = warm ? [lerp(70, 232, heat), lerp(46, 150, heat), lerp(44, 62, heat)] : [8 + r() * 10, 34 + r() * 24, 84 + r() * 40];
      ctx.globalAlpha = edge * (0.3 + r() * 0.5) * (warm ? 0.85 : 0.9);
      ctx.strokeStyle = `rgb(${c.map((v) => Math.round(v * (0.6 + r() * 0.4)))})`;
      ctx.lineWidth = 1 + r() * 1.1;
      ctx.beginPath(); ctx.moveTo(x, y + 2 + r() * 16); ctx.quadraticCurveTo(x + lean * 0.2, y - len * 0.4, x + lean, y + 4 - len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* Logs and a ring of stones; lit logs get embers, the flames themselves are animated on the page. */
  function firepit(ctx, x, y, s, lit) {
    const stone = (dx, dy, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, 7); ctx.fill(); };
    const log = (x1, y1, x2, y2, t, c) => { ctx.strokeStyle = c; ctx.lineWidth = t * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + x1 * s, y + y1 * s); ctx.lineTo(x + x2 * s, y + y2 * s); ctx.stroke(); };
    const dark = lit ? '#1a1210' : '#04102a', mid = lit ? '#3a2114' : '#081a3e';
    [[-46, 3], [-31, 8], [-12, 11], [10, 11], [30, 8], [45, 3]].forEach(([dx, dy], i) => stone(dx, dy, 10 + (i % 2) * 2, 7, i % 2 ? dark : mid));
    log(-34, 3, 14, -9, 9, dark); log(34, 3, -14, -9, 9, mid); log(-18, 6, 20, 5, 9, dark);
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      log(-20, -1, 10, -8, 2.4, '#c9591c'); log(20, -1, -8, -8, 2.4, '#e0822c'); log(-10, 3, 12, 2.5, 2.2, '#b34a14');
      ctx.globalCompositeOperation = 'source-over';
      [[-46, 3], [-31, 8], [30, 8], [45, 3]].forEach(([dx, dy]) => { ctx.globalAlpha = 0.6; stone(dx * 0.93, dy - 4, 5, 1.6, '#e39a47'); ctx.globalAlpha = 1; });
    }
  }

  /* ---------- the hero world: 3000 x 1900, fire at (1500, 1478) ---------- */
  const W = 3000, H = 1900, FIRE = { x: 1500, y: 1478 };
  /* x, y, width, height in world units. js/world.js places the layers with the same numbers. */
  const CROPS = { back: [0, 760, 3000, 1140], front: [0, 1150, 3000, 750], light: [320, 1456, 2360, 264] };
  const lines = {
    rangeA: () => ridge(W, [[-200, 1130], [200, 1098], [620, 1122], [1000, 1092], [1380, 1118], [1800, 1086], [2200, 1108], [2600, 1070], [3200, 1100]], 5, 11),
    rangeB: () => ridge(W, [[-200, 1160], [180, 1132], [520, 1166], [860, 1140], [1240, 1188], [1640, 1172], [2020, 1128], [2380, 1146], [2760, 1108], [3200, 1140]], 5, 12),
    midL: () => ridge(W, [[-300, 1130], [200, 1168], [800, 1236], [1350, 1292], [1900, 1330], [2600, 1350], [3300, 1350]], 5, 13),
    midR: () => ridge(W, [[-300, 1420], [700, 1372], [1300, 1318], [1900, 1236], [2500, 1168], [3300, 1112]], 5, 14),
    nearL: () => ridge(W, [[-300, 1278], [250, 1316], [800, 1398], [1300, 1470], [1800, 1530], [3300, 1600]], 5, 15),
    nearR: () => ridge(W, [[-300, 1640], [1100, 1540], [1700, 1440], [2300, 1356], [3300, 1290]], 5, 16),
    front: () => ridge(W, [[-300, 1690], [300, 1604], [800, 1532], [1200, 1491], [1500, 1480], [1850, 1486], [2300, 1520], [2800, 1582], [3300, 1650]], 4, 17),
  };

  const layers = {
    far() {
      const [c, x] = makeCanvas(W, H);
      cloud(x, -120, 830, 1000, 92, 1, 3, '#1d59ab', 0.5);
      cloud(x, -160, 985, 1180, 74, 1, 9, '#1f5fb4', 0.5);
      cloud(x, 2080, 900, 1080, 96, -1, 21, '#1d59ab', 0.5);
      cloud(x, 2330, 1010, 800, 52, -1, 27, '#2164ba', 0.42);
      hill(x, lines.rangeA(), { crest: '#0a4290', base: '#1457a8', depth: 150, seed: 21, until: 160 });
      hill(x, lines.rangeB(), { crest: '#052f78', base: '#0d4a9a', depth: 190, seed: 22, until: 260 });
      const lake = (cx, cy, rx, ry, a) => { x.save(); x.globalAlpha = a; x.fillStyle = '#2f73c6'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.restore(); };
      lake(1560, 1262, 420, 9, 0.75); lake(1500, 1280, 320, 12, 0.5);
      return c;
    },
    mid() {
      const [c, x] = makeCanvas(W, H);
      const l = lines.midL(), r = lines.midR();
      treeline(x, l, { from: 900, to: 1500, min: 8, max: 20, step: 8, colour: '#031f59', seed: 4, shape: (t) => Math.sin(t * Math.PI) });
      hill(x, l, { crest: '#03225f', base: '#083581', depth: 240, seed: 23, until: 300 });
      treeline(x, r, { from: 1260, to: 1800, min: 8, max: 24, step: 8, colour: '#021a4f', seed: 5, shape: (t) => Math.sin(t * Math.PI) });
      hill(x, r, { crest: '#021c53', base: '#062b70', depth: 260, seed: 24, until: 340 });
      return c;
    },
    near() {
      const [c, x] = makeCanvas(W, H);
      const l = lines.nearL(), r = lines.nearR();
      treeline(x, r, { from: 2080, to: 3000, min: 34, max: 150, step: 22, colour: '#01133d', seed: 8, shape: (t) => 0.35 + 0.75 * t });
      hill(x, r, { crest: '#01153f', base: '#042056', depth: 260, seed: 26, until: 320 });
      treeline(x, l, { from: 0, to: 1060, min: 36, max: 170, step: 22, colour: '#010f33', seed: 7, shape: (t) => 1.05 - 0.85 * t });
      hill(x, l, { crest: '#011238', base: '#031c4e', depth: 260, seed: 25, until: 380 });
      return c;
    },
    front() {
      const [c, x] = makeCanvas(W, H);
      const f = lines.front();
      hill(x, f, { crest: '#02163f', base: '#010b22', depth: 260, texture: 0.2, seed: 27 });
      grass(x, f, { count: 52000, seed: 31, blade: 15, colour: (r) => ['#0a2a62', '#06204f', '#031538', '#123a7c'][Math.floor(r() * 4)] });
      return c;
    },
    light() {
      const [c, x] = makeCanvas(W, H);
      const f = lines.front();
      x.save();
      x.beginPath(); x.moveTo(0, f[0]);
      for (let i = 0; i < W; i += 4) x.lineTo(i, f[i]);
      x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.clip();
      x.translate(FIRE.x, FIRE.y + 8); x.scale(1, 0.24);
      glow(x, 0, 0, 620, [[0, 'rgba(222,126,40,.55)'], [0.22, 'rgba(170,88,28,.32)'], [0.55, 'rgba(100,50,20,.12)'], [1, 'rgba(50,26,14,0)']]);
      x.restore();
      grass(x, f, { count: 90000, seed: 32, reach: 280, blade: 15, colour: () => '#fff', light: { x: FIRE.x, spread: 900, fall: 120 } });
      return c;
    },
  };

  /* Stack some layers and keep only the part of the world they cover, so the page loads and decodes less. */
  function stack(names, [x, y, w, h]) {
    const [c, ctx] = makeCanvas(w, h);
    for (const name of names) ctx.drawImage(layers[name](), -x, -y);
    return c;
  }

  const scenes = {
    'land-back': () => stack(['far', 'mid'], CROPS.back),
    'land-front': () => stack(['near', 'front'], CROPS.front),
    'land-light': () => stack(['light'], CROPS.light),
    'people-alone'() {
      const [c, x] = makeCanvas(900, 420);
      const k = 1.18;
      figure(x, { x: 450 - 176, ground: 374, scale: k, pose: 'knees', flip: false });
      figure(x, { x: 450 + 178, ground: 374, scale: k, pose: 'mug', flip: true });
      firepit(x, 450, 362, 1.05, false);
      fringe(x, 150, 750, 372, { warm: false });
      return c;
    },
    'people-lit'() {
      const [c, x] = makeCanvas(900, 420);
      const k = 1.18;
      figure(x, { x: 450 - 176, ground: 374, scale: k, pose: 'knees', flip: false, warm: true });
      figure(x, { x: 450 + 178, ground: 374, scale: k, pose: 'mug', flip: true, warm: true });
      firepit(x, 450, 362, 1.05, true);
      fringe(x, 150, 750, 372, { warm: true, fire: 450 });
      return c;
    },
    moon() { return moon(1100); },
  };

  window.kmArt = { scenes, helpers: { rgb, lerp, clamp, smooth, random, noise2, fbm, makeCanvas, ridge, hill, treeline, conifer, grass, sky, stars, cloud, moon, glow, limb, figure, firepit, fringe, mixHex } };
})();
