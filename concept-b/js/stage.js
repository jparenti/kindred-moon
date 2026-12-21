/*
 * The opening. One canvas behind the hero and the story of the name.
 *
 *   0      two moons rise from the bottom of the page; the fire is lit where they overlap
 *   0.7    they have grown past the edges of the screen and we are standing in the scene ("Kindred")
 *   1.75   the view has lifted to the moon ("Moon")
 *   2.85   both rings glide together and become the mark
 *
 * Scroll is measured in screens. frame() paints any moment, so the still version uses the same code.
 */
(() => {
  const { lerp, seg, ease, soft, FIRE, MOON, GAP, MARK } = KM;
  const PARCHMENT = '#ede6d8', PARCHMENT_RGB = [237, 230, 216], INK = [17, 29, 43];
  const STOPS = { grow: [0, 0.72], kindred: [0.62, 0.98], lift: [1.3, 1.85], moon: [1.72, 2.02], join: [2.35, 3.0] };
  /* How far each person moves from the fire so they sit inside their own O, in world units. */
  const APART = 312;
  const glyph = { left: new Path2D(MARK.paths.left), right: new Path2D(MARK.paths.right) };

  /* ---------- cameras and circles for a given screen ---------- */
  function layout(v) {
    const { w, h } = v, narrow = w < 860, L = { narrow };
    const at = (wx, wy, sx, sy, s) => ({ x: wx - sx / s, y: wy - sy / s, s });

    const R = narrow ? Math.max(w * 0.6, h * 0.27) : Math.min(w * 0.36, h * 0.585);
    const top = h * (narrow ? 0.615 : h < 740 ? 0.58 : 0.535);
    L.hero = { r: R, x: w / 2, y: top + R, d: R * GAP, top };
    const s0 = R * (narrow ? 0.00145 : 0.00105);
    L.camHero = at(FIRE.x, FIRE.y, w / 2, h - Math.max(58, h * (narrow ? 0.085 : 0.105)), s0);

    const diag = Math.hypot(w, h);
    L.cover = { r: diag * 0.62, x: w / 2, y: h / 2, d: diag * 0.16 };

    const kx = narrow ? 0.5 : 0.69, ky = narrow ? 0.7 : 0.68;
    /* Large enough to fill the screen, small enough for the ring to stay on it. */
    const room = w * (1 - kx) - 24;
    const s1 = narrow ? Math.min(w * 0.00125, h * 0.00072) : Math.max(Math.min(h * 0.00092, room / 345), (w * kx) / 1500);
    L.camKindred = at(FIRE.x, 1405, w * kx, h * ky - 60 * s1, s1);
    L.ringKindred = { x: FIRE.x, y: 1405, r: narrow ? 330 : 345 };

    const s2 = narrow ? Math.min(w * 0.0019, h * 0.00125) : Math.max(Math.min(h * 0.00104, room / 235), (w * (1 - kx)) / 760);
    L.camMoon = at(MOON.x, MOON.y, w * kx, h * (narrow ? 0.66 : 0.47), s2);
    L.ringMoon = { x: MOON.x, y: MOON.y, r: 235 };

    const RM = Math.min(h * (narrow ? 0.2 : 0.285), w * 0.275);
    L.mark = { r: RM, x: w / 2, y: Math.max(h * (narrow ? 0.4 : 0.395), RM + 88), d: RM * GAP };
    const s3 = RM * 0.0016;
    L.camMark = at(FIRE.x, FIRE.y, w / 2, L.mark.y + RM * 0.35, s3);
    const right = { x: L.mark.x + (RM * GAP) / 2, y: L.mark.y };
    L.moonMark = { x: L.camMark.x + (right.x + RM * 0.14) / s3, y: L.camMark.y + (right.y - RM * 0.47) / s3, r: (RM * 0.185) / s3 };
    return L;
  }

  const pair = (c) => [{ x: c.x - c.d / 2, y: c.y, r: c.r }, { x: c.x + c.d / 2, y: c.y, r: c.r }];
  const mixPair = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), r: lerp(a.r, b.r, t), d: lerp(a.d, b.d, t) });

  function centreCam(cam, v) { return { cx: cam.x + v.w / 2 / cam.s, cy: cam.y + v.h / 2 / cam.s, s: cam.s }; }
  function fromCentre(c, v) { return { x: c.cx - v.w / 2 / c.s, y: c.cy - v.h / 2 / c.s, s: c.s }; }
  function glide(a, b, t, v) {
    if (t <= 0) return a; if (t >= 1) return b;
    const p = centreCam(a, v), q = centreCam(b, v), s = Math.exp(lerp(Math.log(p.s), Math.log(q.s), t));
    /* Weight the pan by scale so the move feels level while zooming. */
    const u = Math.abs(p.s - q.s) < 1e-6 ? t : (1 / p.s - 1 / s) / (1 / p.s - 1 / q.s);
    return fromCentre({ cx: lerp(p.cx, q.cx, u), cy: lerp(p.cy, q.cy, u), s }, v);
  }

  function stroke(ctx, c, from, to, width, alpha) {
    if (to <= from || alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = PARCHMENT; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, from, to); ctx.stroke(); ctx.restore();
  }
  /* weight: how much of the stroke shows, growing in from the outside edge. */
  function drawGlyph(ctx, side, c, turn, alpha, colour, weight = 1) {
    if (alpha <= 0 || weight <= 0) return;
    const k = c.r / MARK.r, o = MARK[side];
    ctx.save(); ctx.globalAlpha = alpha;
    if (weight < 1) { const band = new Path2D(); band.arc(c.x, c.y, c.r + 3, 0, 6.2832); band.moveTo(c.x + c.r * (1 - 0.34 * weight), c.y); band.arc(c.x, c.y, c.r * (1 - 0.34 * weight), 0, 6.2832); ctx.clip(band, 'evenodd'); }
    ctx.translate(c.x, c.y); ctx.rotate(turn); ctx.scale(k, k); ctx.translate(-o.x, -o.y);
    ctx.fillStyle = colour; ctx.fill(glyph[side], 'evenodd'); ctx.restore();
  }

  /* Two moons with the lit scene where they overlap. */
  function moons(ctx, v, cam, [a, b], { lit, dim, edge, reveal = 1, t, moon, drift }) {
    const shared = KM.lens(a, b);
    ctx.save();
    KM.clipTo(ctx, [a, b]);
    ctx.globalAlpha = 1;
    KM.paint(ctx, v, cam, { t, moon, drift });
    if (dim > 0) {
      const outside = new Path2D(); outside.rect(-10, -10, v.w + 20, v.h + 20); outside.addPath(shared);
      ctx.fillStyle = `rgba(1,12,38,${dim})`; ctx.fill(outside, 'evenodd');
    }
    if (reveal < 1) { ctx.fillStyle = PARCHMENT; ctx.globalAlpha = 1 - reveal; ctx.fillRect(0, 0, v.w, v.h); ctx.globalAlpha = 1; }
    ctx.restore();
    ctx.save(); ctx.clip(shared); KM.paintFire(ctx, v, cam, lit * reveal, t); ctx.restore();
    if (edge > 0) {
      ctx.save(); ctx.globalAlpha = edge; ctx.strokeStyle = PARCHMENT; ctx.lineWidth = 1.5; ctx.stroke(shared); ctx.restore();
    }
  }

  /* Plain night sky for outside the mark. */
  function emptySky(ctx, v, cam, t, alpha, outside) {
    ctx.save();
    if (outside) ctx.clip(outside, 'evenodd');
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(0, 0, 0, v.h);
    g.addColorStop(0, '#010e2a'); g.addColorStop(1, '#02143a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, v.w, v.h);
    KM.paintStars(ctx, v, cam, null, t, alpha * 0.75);
    ctx.restore();
  }

  /* p: scroll in screens. t: seconds. o.lit and o.drift are the ignition and pointer drift. */
  function frame(ctx, v, L, p, t, o = {}) {
    const lit = o.lit === undefined ? 1 : o.lit, drift = o.drift || 0;
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.clearRect(0, 0, v.w, v.h);
    const grow = ease(seg(p, ...STOPS.grow)), lift = ease(seg(p, ...STOPS.lift)), j = seg(p, ...STOPS.join), join = ease(j);

    if (join <= 0) {
      const cam = glide(glide(L.camHero, L.camKindred, grow, v), L.camMoon, lift, v);
      if (grow < 1) moons(ctx, v, cam, pair(mixPair(L.hero, L.cover, Math.pow(grow, 1.25))), { lit, dim: 0.3 * (1 - grow), edge: 0.55 * (1 - seg(grow, 0.3, 0.8)), t, drift });
      else { KM.paint(ctx, v, cam, { t, drift }); KM.paintFire(ctx, v, cam, lit, t); }
      const ring = (w, k, on) => stroke(ctx, { x: (w.x - cam.x) * cam.s, y: (w.y - cam.y) * cam.s, r: w.r * cam.s }, -Math.PI / 2 - 0.35, -Math.PI / 2 - 0.35 + 6.2832 * ease(k), 1.5, on);
      ring(L.ringKindred, seg(p, ...STOPS.kindred), 0.9);
      ring(L.ringMoon, seg(p, ...STOPS.moon), 0.9);
      return;
    }

    /* Both rings leave their places in the world and settle into the proportions of the logotype. */
    const m = L.mark, C = L.camMoon, target = pair(m);
    const start = [L.ringKindred, L.ringMoon].map((w) => ({ x: (w.x - C.x) * C.s, y: (w.y - C.y) * C.s, r: w.r * C.s }));
    if (start[0].y - start[0].r < v.h) start[0].y = v.h + start[0].r + 10;
    const move = ease(seg(j, 0, 0.92)), now = start.map((c, i) => ({ x: lerp(c.x, target[i].x, move), y: lerp(c.y, target[i].y, move), r: lerp(c.r, target[i].r, move) }));
    const cam = glide(L.camMoon, L.camMark, ease(seg(j, 0.06, 0.94)), v);
    const moon = { x: lerp(MOON.x, L.moonMark.x, move), y: lerp(MOON.y, L.moonMark.y, move), r: lerp(MOON.r, L.moonMark.r, move) };
    const away = soft(seg(j, 0, 0.4));
    /* Each person moves over into their own O, with the fire between them where the O's cross. */
    const apart = APART * soft(seg(j, 0.1, 0.8)), glow = lit * soft(seg(j, 0.62, 1));
    KM.paint(ctx, v, cam, { t, moon, apart });
    const shared = KM.lens(now[0], now[1]);
    const settled = seg(j, 0.62, 1);
    const veil = new Path2D(); veil.rect(-10, -10, v.w + 20, v.h + 20); veil.addPath(shared);
    /* Darken the land outside the overlap but leave the sky, and the moon in it, alone. */
    const ridge = (1090 - cam.y) * cam.s, shade = ctx.createLinearGradient(0, ridge, 0, ridge + 260 * cam.s);
    shade.addColorStop(0, 'rgba(1,12,38,0)'); shade.addColorStop(1, `rgba(1,12,38,${0.34 * settled})`);
    ctx.fillStyle = shade; ctx.fill(veil, 'evenodd');
    ctx.save(); ctx.clip(veil, 'evenodd'); KM.paintFire(ctx, v, cam, glow * 0.72, t, { apart, flames: false }); ctx.restore();
    ctx.save(); ctx.clip(shared); KM.paintFire(ctx, v, cam, glow, t, { apart }); ctx.restore();
    const both = new Path2D(); both.rect(-10, -10, v.w + 20, v.h + 20);
    ctx.save();
    /* Everything outside both moons falls away to plain sky. Clip out one circle, then the other. */
    for (const c of now) { const out = new Path2D(both); out.moveTo(c.x + c.r, c.y); out.arc(c.x, c.y, c.r, 0, 6.2832); ctx.clip(out, 'evenodd'); }
    emptySky(ctx, v, { x: C.x + (cam.x - C.x) * 0.12, y: C.y + (cam.y - C.y) * 0.12, s: C.s }, t, away);
    ctx.restore();
    const ink = seg(j, 0.58, 0.98);
    now.forEach((c, i) => {
      stroke(ctx, c, 0, 6.2832, 1.5, 0.9 * (1 - seg(j, 0.6, 0.72)));
      drawGlyph(ctx, i ? 'right' : 'left', c, 0, seg(j, 0.56, 0.68), PARCHMENT, ease(ink));
    });
  }

  /* The O's of the wordmark open up into the two moons. k runs from 0 to 1. from: { x, y, r } of the pair on screen. */
  function opening(ctx, v, L, from, k, t, lit) {
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.clearRect(0, 0, v.w, v.h);
    const g = ease(k), now = pair({ x: lerp(from.x, L.hero.x, g), y: lerp(from.y, L.hero.y, g), r: Math.exp(lerp(Math.log(from.r), Math.log(L.hero.r), g)), d: 0 });
    const d = (now[0].r * GAP) / 2; now[0].x -= d; now[1].x += d;
    const reveal = soft(seg(k, 0.18, 0.62));
    const s = L.camHero.s * lerp(0.62, 1, g), settle = { x: FIRE.x - (now[0].x + d) / s, s };
    settle.y = FIRE.y - lerp(now[0].y + now[0].r * 0.35, (FIRE.y - L.camHero.y) * L.camHero.s, g) / s;
    if (reveal > 0) moons(ctx, v, settle, now, { lit, dim: 0.3, edge: 0.55 * seg(k, 0.6, 1), reveal, t });
    const line = 1 - soft(seg(k, 0.34, 0.8));
    const u = soft(seg(k, 0.2, 0.42)), colour = `rgb(${INK.map((c, i) => Math.round(lerp(c, PARCHMENT_RGB[i], u)))})`;
    drawGlyph(ctx, 'left', now[0], 0, line, colour);
    drawGlyph(ctx, 'right', now[1], 0, line, colour);
  }

  KM.stage = { layout, frame, opening, moons, pair, STOPS };
})();
