/* Square scenes for the three services. Each is drawn twice, unlit and lit, so the page can reveal the light where moons overlap. */
(() => {
  const { scenes, helpers: h } = kmArt;
  const S = 1500;
  const SKY = [[0, '#02143a'], [0.3, '#031e52'], [0.52, '#052c70'], [0.7, '#0a3f8d'], [0.82, '#1a5cb0']];

  function base(seed, moonAt) {
    const [c, x] = h.makeCanvas(S, S);
    h.sky(x, SKY, S * 0.78);
    h.stars(x, { count: 620, until: 820, seed, avoid: moonAt && { ...moonAt, r: moonAt.r * 1.5 } });
    return [c, x];
  }

  /* ---- Teens: a tent of their own, lit from inside ---- */
  function tent(ctx, x, y, w, ht, lit) {
    const P = (dx, dy) => [x + dx * w, y - dy * ht];
    const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...P(...p)) : ctx.moveTo(...P(...p)))); ctx.closePath(); ctx.fill(); };
    const grad = (a, b, stops) => { const g = ctx.createLinearGradient(...P(...a), ...P(...b)); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; h.glow(ctx, x, y - ht * 0.4, w * 1.5, [[0, 'rgba(240,150,60,.42)'], [0.35, 'rgba(200,100,40,.16)'], [1, 'rgba(90,40,20,0)']]); ctx.restore(); }
    poly([[-0.1, 1], [0.44, 0.9], [0.72, 0], [0.24, 0]], lit ? grad([0.0, 0.3], [0.72, 0.4], [[0, '#e8983f'], [0.5, '#b05c24'], [1, '#4b2a26']]) : grad([0, 1], [0.7, 0], [[0, '#174287'], [1, '#082253']]));
    poly([[-0.1, 1], [-0.52, 0], [0.26, 0]], lit ? grad([-0.12, 0.1], [-0.1, 1], [[0, '#ffdf97'], [0.45, '#f2ab4c'], [1, '#c26a28']]) : grad([-0.1, 1], [-0.1, 0], [[0, '#1c4b95'], [1, '#0a2759']]));
    poly([[-0.1, 0.8], [-0.29, 0], [0.05, 0]], lit ? grad([-0.12, 0], [-0.1, 0.8], [[0, '#fff3cf'], [0.6, '#ffd582'], [1, '#eda04a']]) : grad([-0.1, 0.8], [-0.1, 0], [[0, '#051637'], [1, '#030e27']]));
    if (lit) {
      const [f, fx] = h.makeCanvas(400, 400);
      h.figure(fx, { x: 200, ground: 390, scale: 1.7, pose: 'knees', warm: true });
      fx.globalCompositeOperation = 'source-in'; fx.fillStyle = '#7c4219'; fx.fillRect(0, 0, 400, 400);
      ctx.save(); ctx.beginPath(); ctx.moveTo(...P(-0.1, 0.8)); ctx.lineTo(...P(-0.29, 0)); ctx.lineTo(...P(0.05, 0)); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = 0.82; ctx.drawImage(f, x - 0.245 * w, y - 0.44 * ht, 0.44 * ht, 0.45 * ht); ctx.restore();
    }
    poly([[-0.1, 0.8], [-0.29, 0], [-0.36, 0.0], [-0.22, 0.42]], lit ? '#d98435' : '#123a7b');
    poly([[-0.1, 0.8], [0.05, 0], [0.13, 0.0], [0.03, 0.42]], lit ? '#c67429' : '#0f3370');
    ctx.strokeStyle = lit ? '#6a3a1e' : '#2a5ca8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const line = (a, b) => { ctx.beginPath(); ctx.moveTo(...P(...a)); ctx.lineTo(...P(...b)); ctx.stroke(); };
    line([-0.1, 1.07], [-0.1, 0.97]); line([-0.1, 1.0], [-0.72, -0.03]); line([0.44, 0.9], [0.95, 0.0]);
  }

  function teens(lit) {
    const [c, x] = base(61);
    h.cloud(x, 820, 690, 760, 70, -1, 33, '#1d59ab', 0.5);
    h.hill(x, h.ridge(S, [[-200, 900], [250, 868], [700, 902], [1150, 850], [1700, 884]], 5, 61), { crest: '#0a4290', base: '#1457a8', depth: 150, seed: 61 });
    h.hill(x, h.ridge(S, [[-200, 930], [300, 960], [760, 990], [1200, 940], [1700, 900]], 5, 62), { crest: '#052f78', base: '#0b458f', depth: 170, seed: 62 });
    const m = h.ridge(S, [[-200, 980], [300, 1040], [800, 1104], [1700, 1130]], 5, 63);
    h.treeline(x, m, { from: 0, to: 760, min: 40, max: 230, step: 27, colour: '#01133d', seed: 63, shape: (t) => 1.05 - 0.8 * t });
    h.hill(x, m, { crest: '#02194a', base: '#052a68', depth: 240, seed: 63 });
    const n = h.ridge(S, [[-200, 1200], [700, 1120], [1100, 1030], [1700, 960]], 5, 64);
    h.treeline(x, n, { from: 1040, to: 1500, min: 30, max: 150, step: 24, colour: '#010f33', seed: 64, shape: (t) => 0.3 + 0.8 * t });
    h.hill(x, n, { crest: '#011540', base: '#042158', depth: 240, seed: 64 });
    const f = h.ridge(S, [[-200, 1270], [300, 1190], [760, 1142], [1150, 1160], [1700, 1240]], 4, 65);
    h.hill(x, f, { crest: '#02163f', base: '#010b22', depth: 230, texture: 0.2, seed: 65 });
    h.grass(x, f, { count: 26000, seed: 66, blade: 15, colour: (r) => ['#0a2a62', '#06204f', '#031538', '#123a7c'][Math.floor(r() * 4)] });
    if (lit) { x.globalCompositeOperation = 'lighter'; h.grass(x, f, { count: 42000, seed: 67, reach: 240, blade: 15, colour: () => '#fff', light: { x: 735, spread: 620, fall: 120, strength: 0.46 } }); x.globalCompositeOperation = 'source-over'; }
    tent(x, 780, 1156, 360, 232, lit);
    h.fringe(x, 540, 1070, 1154, { warm: lit, fire: 735, seed: 5 });
    return c;
  }

  /* ---- Women: the moon, its reflection, and a lantern between them ---- */
  function lake(lit) {
    const moonAt = { x: 750, y: 400, r: 138 };
    const horizon = 770;
    const [c, x] = base(71, moonAt);
    h.glow(x, moonAt.x, moonAt.y, 620, [[0, 'rgba(130,178,245,.55)'], [0.3, 'rgba(56,116,206,.28)'], [1, 'rgba(20,60,140,0)']]);
    x.drawImage(h.moon(moonAt.r * 4), moonAt.x - moonAt.r, moonAt.y - moonAt.r, moonAt.r * 2, moonAt.r * 2);
    h.cloud(x, -60, 640, 640, 58, 1, 14, '#1d59ab', 0.5);
    h.cloud(x, 960, 600, 640, 54, -1, 15, '#1d59ab', 0.42);
    const [land, lx] = h.makeCanvas(S, S);
    const left = h.ridge(S, [[-200, 610], [120, 660], [420, 740], [640, 772], [900, 790], [1700, 800]], 4, 71);
    const right = h.ridge(S, [[-200, 800], [640, 790], [860, 768], [1120, 720], [1400, 650], [1700, 610]], 4, 72);
    h.hill(lx, h.ridge(S, [[-200, 700], [300, 735], [760, 752], [1200, 728], [1700, 700]], 4, 73), { crest: '#0a4290', base: '#1457a8', depth: 80, seed: 71 });
    h.treeline(lx, right, { from: 1080, to: 1500, min: 16, max: 70, step: 15, colour: '#021a4d', seed: 72, shape: (t) => 0.3 + 0.8 * t });
    h.hill(lx, right, { crest: '#03225c', base: '#07357c', depth: 150, seed: 72 });
    h.treeline(lx, left, { from: 0, to: 420, min: 20, max: 96, step: 16, colour: '#021541', seed: 73, shape: (t) => 1.05 - 0.8 * t });
    h.hill(lx, left, { crest: '#021b50', base: '#052c6c', depth: 150, seed: 74 });
    lx.clearRect(0, horizon, S, S);
    x.drawImage(land, 0, 0);
    const water = x.createLinearGradient(0, horizon, 0, S);
    [[0, '#1c5cae'], [0.12, '#0d4390'], [0.45, '#052863'], [1, '#010f30']].forEach((s) => water.addColorStop(...s));
    x.fillStyle = water; x.fillRect(0, horizon, S, S - horizon);
    const r = h.random(75);
    for (let y = horizon; y < horizon + 190; y++) {
      const d = y - horizon;
      x.globalAlpha = 0.6 * (1 - d / 190);
      x.drawImage(land, 0, horizon - 1 - d, S, 1, Math.sin(d * 0.7) * (1 + d * 0.05), y, S, 1);
    }
    x.globalAlpha = 1;
    const streak = (cx, y, w, t, colour, a) => { x.globalAlpha = a; x.fillStyle = colour; x.beginPath(); x.ellipse(cx, y, w, t, 0, 0, 7); x.fill(); };
    for (let i = 0; i < 700; i++) {
      const d = Math.pow(r(), 1.3), y = horizon + 6 + d * 720;
      streak(r() * S, y, 14 + r() * 60 * (0.4 + d), 0.7 + d * 1.4, r() < 0.5 ? '#2c6cc0' : '#02163f', 0.05 + r() * 0.13);
    }
    for (let i = 0; i < 520; i++) {
      const d = r(), y = horizon + 5 + d * 610;
      const spread = 26 + 125 * Math.sin(Math.min(1, d * 1.15) * Math.PI) + d * 40;
      const off = (r() + r() + r() - 1.5) * spread;
      streak(moonAt.x + off, y, (7 + r() * 34) * (0.5 + d * 0.9), 1 + d * 2.1, r() < 0.7 ? '#f3e2b8' : '#fff6dd', (0.16 + r() * 0.6) * Math.exp(-Math.abs(off) / 95) * (1 - d * 0.55));
    }
    x.globalAlpha = 1;
    boat(x, 770, 972, 1.15, lit, r);
    return c;
  }

  function boat(ctx, bx, by, s, lit, r) {
    const [b, x] = h.makeCanvas(700, 460);
    x.scale(s, s);
    const gy = 250 / s;
    h.figure(x, { x: 330 / s, ground: gy + 6, scale: 0.92, pose: 'bob', warm: lit });
    const hull = new Path2D(`M${170 / s} ${gy - 34} C${230 / s} ${gy - 20} ${470 / s} ${gy - 20} ${545 / s} ${gy - 42} C${535 / s} ${gy + 6} ${500 / s} ${gy + 26} ${460 / s} ${gy + 28} L${250 / s} ${gy + 28} C${212 / s} ${gy + 24} ${182 / s} ${gy + 2} ${170 / s} ${gy - 34} Z`);
    const g = x.createLinearGradient(520 / s, 0, 170 / s, 0);
    if (lit) { g.addColorStop(0, '#8a4d23'); g.addColorStop(0.4, '#3f2a2c'); g.addColorStop(1, '#0a1836'); } else { g.addColorStop(0, '#0a2658'); g.addColorStop(1, '#041335'); }
    x.fillStyle = g; x.fill(hull);
    x.strokeStyle = lit ? '#e8a24d' : '#3a6fbe'; x.lineWidth = 2.6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(170 / s, gy - 34); x.bezierCurveTo(230 / s, gy - 20, 470 / s, gy - 20, 545 / s, gy - 42); x.stroke();
    x.strokeStyle = lit ? '#5d3a26' : '#123a7b'; x.lineWidth = 3.4;
    x.beginPath(); x.moveTo(505 / s, gy - 34); x.lineTo(505 / s, gy - 112); x.quadraticCurveTo(505 / s, gy - 122, 494 / s, gy - 122); x.lineTo(478 / s, gy - 122); x.stroke();
    x.fillStyle = lit ? '#ffe2a0' : '#0f3370'; x.beginPath(); x.roundRect(469 / s, gy - 114, 18, 26, 5); x.fill();
    x.strokeStyle = lit ? '#b8662a' : '#2a5ca8'; x.lineWidth = 2; x.stroke();
    const X = bx - 350, Y = by - 278;
    ctx.save(); ctx.translate(X, Y + 556); ctx.scale(1, -1);
    const [soft, sx] = h.makeCanvas(700, 460); sx.filter = 'blur(3px)'; sx.drawImage(b, 0, 0);
    for (let y = 0; y < 278; y += 2) { ctx.globalAlpha = 0.5 * (y / 278); ctx.drawImage(soft, 0, y, 700, 2, Math.sin(y * 0.33) * 4, y, 700, 2.4); }
    ctx.restore(); ctx.globalAlpha = 1;
    ctx.drawImage(b, X, Y);
    if (lit) {
      const lx = X + 478, ly = Y + 250 - 100 * s;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      h.glow(ctx, lx, ly, 330, [[0, 'rgba(255,190,100,.75)'], [0.1, 'rgba(245,150,60,.38)'], [0.4, 'rgba(180,90,34,.13)'], [1, 'rgba(90,40,20,0)']]);
      for (let i = 0; i < 150; i++) {
        const d = r(), y = by + 14 + d * 330, off = (r() + r() - 1) * (22 + d * 46);
        ctx.globalAlpha = (0.2 + r() * 0.6) * (1 - d); ctx.fillStyle = r() < 0.4 ? '#ffc874' : '#d47f30';
        ctx.beginPath(); ctx.ellipse(lx + off, y, 6 + r() * 26, 1.2 + d * 1.6, 0, 0, 7); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }

  /* ---- Families: one house, every window on ---- */
  function house(ctx, x, y, s, lit) {
    const R = (dx, dy, w, ht, fill) => { ctx.fillStyle = fill; ctx.fillRect(x + dx * s, y - (dy + ht) * s, w * s, ht * s); };
    const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(x + a * s, y - b * s) : ctx.moveTo(x + a * s, y - b * s))); ctx.closePath(); ctx.fill(); };
    const wall = ctx.createLinearGradient(x - 170 * s, 0, x + 210 * s, 0);
    (lit ? [[0, '#1b3260'], [0.5, '#2d3352'], [1, '#14264f']] : [[0, '#123872'], [1, '#0a2657']]).forEach((k) => wall.addColorStop(...k));
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; h.glow(ctx, x, y - 70 * s, 420 * s, [[0, 'rgba(235,145,58,.34)'], [0.4, 'rgba(180,88,36,.12)'], [1, 'rgba(90,40,20,0)']]); ctx.restore(); }
    R(96, 150, 24, 78, lit ? '#23304f' : '#0a2555'); R(92, 224, 32, 8, '#061a42');
    R(-40, 0, 220, 104, wall);
    poly([[-60, 100], [-30, 168], [172, 168], [200, 100]], '#041336');
    poly([[-60, 100], [200, 100], [200, 94], [-60, 94]], lit ? '#513426' : '#1b4a92');
    poly([[-150, 0], [-150, 118], [-72, 206], [6, 118], [6, 0]], wall);
    poly([[-166, 106], [-72, 214], [22, 106], [12, 100], [-72, 196], [-156, 100]], lit ? '#0a1a3c' : '#05173d');
    const pane = (dx, dy, w, ht) => {
      R(dx - 3, dy - 3, w + 6, ht + 6, lit ? '#6d3f22' : '#1b4a92');
      const g = ctx.createLinearGradient(0, y - (dy + ht) * s, 0, y - dy * s);
      (lit ? [[0, '#ffd98c'], [1, '#fff0c4']] : [[0, '#041437'], [1, '#07204e']]).forEach((k) => g.addColorStop(...k));
      R(dx, dy, w, ht, g);
      R(dx + w / 2 - 1.2, dy, 2.4, ht, lit ? '#a8632b' : '#1b4a92'); R(dx, dy + ht / 2 - 1.2, w, 2.4, lit ? '#a8632b' : '#1b4a92');
    };
    pane(-122, 34, 34, 46); pane(-56, 34, 34, 46); pane(-87, 126, 30, 36); pane(36, 36, 32, 42); pane(128, 36, 32, 42);
    R(84, 0, 32, 70, lit ? '#8d4d22' : '#071d4a'); R(89, 34, 22, 28, lit ? '#ffe3a1' : '#0a2a62');
    R(-60, 0, 260, 5, lit ? '#6d4328' : '#0e3069');
    [8, 74, 190].forEach((dx) => R(dx, 0, 5, 98, lit ? '#6b452e' : '#1b4a92'));
    if (lit) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [[-105, 57], [-39, 57], [-72, 144], [52, 57], [144, 57], [100, 46]].forEach(([dx, dy]) => h.glow(ctx, x + dx * s, y - dy * s, 74 * s, [[0, 'rgba(255,184,92,.5)'], [0.35, 'rgba(230,130,50,.2)'], [1, 'rgba(120,60,24,0)']]));
      ctx.restore();
    }
  }

  function oak(ctx, x, y, s, lit, seed) {
    const r = h.random(seed);
    ctx.strokeStyle = lit ? '#1a1a2c' : '#03102f'; ctx.lineCap = 'round';
    const branch = (ax, ay, ang, len, w, depth) => {
      const bx = ax + Math.cos(ang) * len, by = ay + Math.sin(ang) * len;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + Math.cos(ang - 0.15) * len * 0.5, ay + Math.sin(ang - 0.15) * len * 0.5, bx, by); ctx.stroke();
      if (depth) for (let i = 0; i < 3; i++) branch(bx, by, ang + (i - 1) * 0.55 + (r() - 0.5) * 0.4, len * (0.62 + r() * 0.2), w * 0.6, depth - 1);
    };
    branch(x, y, -Math.PI / 2 - 0.05, 92 * s, 17 * s, 3);
    for (let i = 0; i < 900; i++) {
      const a = r() * 7, d = Math.sqrt(r());
      const lobe = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.08 * Math.sin(a * 9);
      const lx = x - 6 * s + Math.cos(a) * d * 150 * s * lobe, ly = y - 226 * s + Math.sin(a) * d * 112 * s * lobe;
      const top = h.clamp((y - 226 * s - ly) / (110 * s));
      const under = lit ? h.clamp((lx - x + 30 * s) / (190 * s)) * h.clamp((ly - y + 290 * s) / (170 * s)) : 0;
      const leaf = h.mixHex('#03143c', '#174488', h.clamp(top * 0.7 + r() * 0.22)).match(/\d+/g).map(Number);
      const lamp = [74, 52, 58];
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = `rgb(${leaf.map((v, k) => Math.round(h.lerp(v, lamp[k], under * 0.6)))})`;
      ctx.beginPath(); ctx.ellipse(lx, ly, (9 + r() * 13) * s, (7 + r() * 9) * s, r() * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function families(lit) {
    const [c, x] = base(81);
    h.cloud(x, -40, 560, 780, 74, 1, 42, '#1d59ab', 0.5);
    h.hill(x, h.ridge(S, [[-200, 850], [300, 822], [760, 860], [1200, 812], [1700, 850]], 5, 81), { crest: '#0a4290', base: '#1457a8', depth: 150, seed: 81 });
    h.hill(x, h.ridge(S, [[-200, 880], [260, 900], [700, 950], [1160, 900], [1700, 860]], 5, 82), { crest: '#052f78', base: '#0b458f', depth: 170, seed: 82 });
    const m = h.ridge(S, [[-200, 1100], [500, 1060], [1000, 1000], [1700, 930]], 5, 83);
    h.treeline(x, m, { from: 980, to: 1500, min: 30, max: 190, step: 26, colour: '#01133d', seed: 83, shape: (t) => 0.25 + 0.85 * t });
    h.hill(x, m, { crest: '#02194a', base: '#052a68', depth: 240, seed: 83 });
    const n = h.ridge(S, [[-200, 1000], [300, 1060], [900, 1150], [1700, 1200]], 5, 84);
    h.treeline(x, n, { from: 0, to: 420, min: 40, max: 170, step: 26, colour: '#010f33', seed: 84, shape: (t) => 1.05 - 0.8 * t });
    h.hill(x, n, { crest: '#011540', base: '#042158', depth: 240, seed: 84 });
    const f = h.ridge(S, [[-200, 1240], [250, 1170], [700, 1118], [1100, 1128], [1700, 1220]], 4, 85);
    h.hill(x, f, { crest: '#02163f', base: '#010b22', depth: 230, texture: 0.2, seed: 85 });
    oak(x, 500, 1142, 1.02, lit, 9);
    house(x, 770, 1128, 1.0, lit);
    h.grass(x, f, { count: 26000, seed: 86, blade: 14, colour: (r) => ['#0a2a62', '#06204f', '#031538', '#123a7c'][Math.floor(r() * 4)] });
    if (lit) { x.globalCompositeOperation = 'lighter'; h.grass(x, f, { count: 46000, seed: 87, reach: 240, blade: 14, colour: () => '#fff', light: { x: 780, spread: 700, fall: 110, strength: 0.42 } }); x.globalCompositeOperation = 'source-over'; }
    h.fringe(x, 420, 1000, 1124, { warm: lit, fire: 780, seed: 6 });
    [[628, 'bob', false, 0.44], [676, 'knees', true, 0.36], [560, 'mug', false, 0.4]].forEach(([px, pose, flip, k]) => h.figure(x, { x: px, ground: 1158, scale: k, pose, flip, warm: lit }));
    h.fringe(x, 510, 730, 1156, { warm: lit, fire: 760, seed: 8, blade: 13 });
    return c;
  }

  Object.assign(scenes, {
    'teens-alone': () => teens(false), 'teens-lit': () => teens(true),
    'women-alone': () => lake(false), 'women-lit': () => lake(true),
    'families-alone': () => families(false), 'families-lit': () => families(true),
  });
})();
