/* The line that runs down the page. It is laid out around the words, then drawn as you scroll and never undrawn. */
(function () {
  'use strict';
  var KM = window.KM, clamp = KM.clamp, lerp = KM.lerp, smooth = KM.smooth, noise = KM.noise;
  var TILE = 900, LIFT = 120;

  /* ---------- grounds ---------- */

  KM.layGrounds = function (width) {
    var els = [].slice.call(document.querySelectorAll('main > [data-ground], .site-foot')), list = [];
    els.forEach(function (el, i) {
      var arc = el.dataset.edge === 'arc' ? Math.min(230, width * 0.15) : 0;
      var top = el.getBoundingClientRect().top + scrollY;
      list.push({ el: el, y: top, h: el.offsetHeight, kind: el.dataset.ground, seed: 5 + i * 11, arc: arc, plain: i === 0 || el.classList.contains('site-foot') });
    });
    list.forEach(function (g, i) {
      var under = i < list.length - 1 && !list[i + 1].plain ? 60 + list[i + 1].arc : 0, box = g.el.querySelector('.ground');
      box.style.bottom = -under + 'px';
      if (g.plain) { g.path = new Path2D(); g.path.rect(0, 0, width, g.h + under); g.lift = 0; return; }
      var d = KM.groundPath(width, g.h + LIFT + under, LIFT, g.seed, g.arc);
      box.style.clipPath = 'path(evenodd, "' + d + '")';
      g.path = new Path2D(d); g.lift = LIFT;
    });
    KM.grounds = list; KM.width = width;
  };
  KM.groundAt = function (x, y) {
    for (var i = KM.grounds.length - 1; i > 0; i--) {
      var g = KM.grounds[i];
      if (y >= g.y + (g.plain ? 0 : KM.edgeAt(x, g.seed, KM.width, g.arc))) return i;
    }
    return 0;
  };

  /* ---------- the route ---------- */

  function box(el) {
    var b = el.getBoundingClientRect();
    return { l: b.left, r: b.right, t: b.top + scrollY, b: b.bottom + scrollY, x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 + scrollY, w: b.width, h: b.height };
  }
  function $(q) { return box(document.querySelector(q)); }
  function Route() { this.p = []; }
  Route.prototype.to = function () { for (var i = 0; i < arguments.length; i += 2) this.p.push([arguments[i], arguments[i + 1]]); return this; };
  /* angles in turns: 0 is right, .25 is down, .5 left, .75 up. A negative number of turns goes the other way. */
  Route.prototype.loop = function (x, y, r, from, turns, squash, drift, exact) {
    var n = Math.max(3, Math.round(Math.abs(turns) * 9));
    for (var i = 0; i <= n; i++) {
      var a = (from + turns * i / n) * 6.28319;
      var rr = r * (exact ? 1 + exact * i / n : 1 + 0.09 * Math.sin(a * 0.83 + x) + 0.05 * Math.sin(a * 2.1 + y));
      this.p.push([x + Math.cos(a) * rr + (drift || 0) * (i / n - 0.5), y + Math.sin(a) * rr * (squash || 1)]);
    }
    return this;
  };

  function routes(W, small, hero, who) {
    var pad = $('.sound .wrap h2').l, a = new Route(), b = new Route();
    var sound = $('.sound'), sh = $('.sound h2'), th = [].map.call(document.querySelectorAll('.thoughts p'), box), after = $('.after'), tag = [].map.call(document.querySelectorAll('.thoughts span'), box);
    var whoB = $('.who'), way = $('.way'), wh = $('.way h2'), intro = $('.way .intro'), c = $('.course'), ol = $('.way ol');
    var about = $('.about'), p1 = $('.p1'), p2 = $('.p2'), name = $('.name'), pause = $('.pause'), pm = $('.pause .moon');
    var prac = $('.practical'), facts = $('.facts'), fh = $('.faq h2'), faq = $('.faq'), con = $('.contact'), sheet = $('.sheet'), art = $('.art');
    var foot = $('.site-foot'), dot = $('.i-dot'), m = pad * 0.42, i, x, y, r;

    /* one: out of the opening, down beside the thoughts */
    x = hero.x; y = hero.y;
    a.to(x, y - 90, x, y, x - 4, y + 90);
    if (small) {
      r = Math.min(34, W * 0.085);
      a.to(W * 0.9, sh.t - 60).loop(W * 0.76, sh.t - 62, r, 0.05, 1.5, 0.85, -50).to(W * 0.3, sh.t - 40, 18, sh.t - 6, 13, sh.y, 15, sh.b + 20);
    } else {
      r = Math.min(120, (W - sh.r - pad) * 0.22);
      var kx = lerp(sh.r, W - pad, 0.56), ky = sh.y - 8;
      a.to(W * 0.93, ky - r * 1.5)
        .loop(kx + r * 0.5, ky, r * 1.05, 0.93, 1.35, 0.92, -r * 0.7)
        .loop(kx - r * 0.35, ky + r * 0.12, r * 0.72, 0.3, -1.5, 1.05, -r * 0.4)
        .loop(kx - r * 0.1, ky - r * 0.1, r * 1.2, 0.72, 1.5, 0.7, -r * 0.5);
      y = (sh.b + th[0].t) / 2;
      a.to(sh.r * 0.8, y + 6, lerp(pad, sh.r, 0.4), y + 2, th[0].l - 86, y + 44);
    }
    var gap = small ? 25 : 66;
    th.forEach(function (t, k) {
      /* stay beside the whole line of text, and only cross over in the space between two of them */
      x = t.l - gap; y = tag[k].b;
      if (!small && (k === 2 || k === 6)) a.to(x + 4, t.t + 6).loop(x - 40, t.b + 2, 34, 0.99, 1.06, 1.1, 0).to(x - 6, y + 26);
      else if (small && k === 4) a.to(x + 1, t.t - 6).loop(x - 9, t.y, 9, 0, 1.05, 1.4, 0).to(x, y - 4);
      else a.to(x + 5 * noise(k * 3.1, 7), t.t + t.h * 0.3, x, y - 6);
    });
    a.to(after.l - gap, after.y);
    y = whoB.t + who.top;
    if (small) a.to(W * 0.35, after.b + 36, W * 0.8, after.b + 58, W - 16, whoB.t + 20);
    a.to(who.inX, y - (small ? 30 : 60), who.inX, y + 4, who.inX, y + 90);
    a.cut = 1;

    /* two: from the drawings to the end */
    x = who.outX; y = whoB.b;
    if (small) b.to(x + 3, y - 190, x, y - 90); else b.to(x - 90 * who.lean, y - 90, x, y - 2);
    var h = c.h, cy = c.y, L = c.l, w = c.w;
    if (small) {
      b.to(x - 1, y + 60, W - 26, wh.t - 40, W - 15, wh.y, W - 20, intro.y, W * 0.72, intro.b + 24, W * 0.3, c.t + h * 0.12, 17, cy - h * 0.12, L + w * 0.1, cy)
        .loop(L + w * 0.3, cy - h * 0.02, h * 0.17, 0.55, 1.25, 1.1, w * 0.06)
        .loop(L + w * 0.5, cy + h * 0.1, h * 0.12, 0.75, -1.4, 1, w * 0.1)
        .loop(L + w * 0.6, cy - h * 0.06, h * 0.2, 0.42, 1.2, 1.1, w * 0.1)
        .to(L + w * 0.76, cy + h * 0.2, W - 34, cy + h * 0.17, W - 16, cy + h * 0.27, W * 0.74, c.b - 34, W * 0.34, c.b - 26);
      [].forEach.call(document.querySelectorAll('.way li'), function (li, k) { var q = box(li); b.to(L + (k % 2 ? 26 : 8), q.t + 14, L + (k % 2 ? 4 : 28), q.y + 16); });
      b.to(L + 8, ol.b + 40);
    } else {
      x = Math.max(wh.r + 70, W * 0.62);
      b.to(who.outX + 60 * who.lean + 10, y + 62, lerp(who.outX, x, 0.5), lerp(y, wh.t, 0.66), x, wh.t - 6, x + W * 0.06, wh.y, W * 0.84, wh.b - wh.h * 0.12)
        .to(W * 0.8, c.t + 6, W * 0.52, c.t + h * 0.04, W * 0.2, c.t + h * 0.1, L - m * 0.7, cy - h * 0.14, L + 6, cy)
        .to(L + w * 0.08, cy - h * 0.16)
        .loop(L + w * 0.215, cy - h * 0.03, h * 0.27, 0.7, 1.3, 0.86, w * 0.085)
        .to(L + w * 0.335, cy + h * 0.2)
        .loop(L + w * 0.44, cy + h * 0.02, h * 0.19, 0.55, 1.62, 1.05, w * 0.08)
        .loop(L + w * 0.5, cy - h * 0.05, h * 0.27, 0.2, -0.97, 0.8, w * 0.07)
        .to(L + w * 0.635, cy + h * 0.23, L + w * 0.705, cy + h * 0.08)
        .loop(L + w * 0.785, cy - h * 0.15, h * 0.14, 0.5, 1.12, 1.15, w * 0.045)
        .to(L + w * 0.9, cy + h * 0.1, L + w, cy + 2, W - m, cy + h * 0.3, W - m * 1.1, ol.t + 60, W - m, ol.b, W - m * 1.5, about.t + 20);
    }

    /* round both photographs, the way the two moons link in the name */
    r = p1.w / 2 + (small ? 9 : 17);
    var r2 = p2.w / 2 + (small ? 8 : 15);
    if (small) b.to(L + 26, about.t - 50, W * 0.5, about.t + 24, W * 0.84, about.t + 84, W * 0.8, p1.t - 52);
    else b.to(W * 0.8, about.t + 150, W * 0.52, p1.t - 34);
    b.loop(p1.x, p1.y, r, 0.77, -1.5, 1, 0, 0.035).loop(p2.x, p2.y, r2, 0.68, 1.6, 1, 0, 0.05);
    if (small) {
      b.to(W * 0.6, p2.b + 30, W * 0.22, p2.b + 40, 10, p2.b + 92, 12, lerp(p2.b, name.t, 0.3), 9, lerp(p2.b, name.t, 0.6), 14, name.t, 9, name.y, 14, name.b, W * 0.2, pause.t + 6);
    } else {
      b.to(p2.x - r2 * 0.9, p2.b + 58, pad + 60, lerp(p2.b, name.t, 0.55), m, name.t - 10, m * 1.2, name.y, m, name.b, W * 0.16, pause.t - 10);
    }

    /* once round the moon */
    r = pm.w / 2.03 * 1.05;
    b.to(pm.x - r * 0.72, pm.y - r * 1.1).loop(pm.x, pm.y, r, 0.735, 1.2, 1, 0, 0.02);
    if (small) b.to(W - 15, pm.y + r * 0.75, W - 22, pause.b - 40, W - 13, prac.t + 60, W - 17, facts.t, W - 11, facts.y, W - 15, facts.b, W * 0.7, faq.t - 46, W * 0.36, faq.t - 40).loop(W * 0.24, faq.t - 50, 20, 0.2, 1.2, 0.9, -14).to(12, fh.y, 9, fh.b + 80, 13, faq.y, 9, faq.b - 40, 12, faq.b + 40, W * 0.4, con.t + 16, W * 0.88, con.t + 90, W * 0.93, art.b - 60, W * 0.8, sheet.t + 90, W * 0.5, sheet.y, W * 0.7, sheet.b - 60, W * 0.82, foot.t + 30);
    else {
      var fy = (facts.b + faq.t) / 2;
      b.to(pm.x + r * 1.32, pm.y + r * 0.55, W * 0.88, pause.b - 60, W - m * 1.1, prac.t + 130, W - m, facts.t, W - m * 1.35, facts.y, W - m * 0.95, facts.b - 30, W * 0.84, fy + 6, W * 0.55, fy - 8, W * 0.28, fy + 2, W * 0.09, fy + 10, m * 1.05, fh.t + 14, m * 1.05, fh.b + 6, fh.l + 30, fh.b + 66);
      r = Math.min(74, (faq.b - fh.b) * 0.2);
      b.loop(fh.l + fh.w * 0.42, fh.b + 60 + r * 1.5, r, 0.62, 1.4, 0.92, r * 0.5).loop(fh.l + fh.w * 0.42, fh.b + 60 + r * 1.7, r * 0.62, 0.05, -1.2, 1.1, 0)
        .to(fh.l + 20, lerp(fh.b, faq.b, 0.78), fh.l + fh.w * 0.3, faq.b + 30, W * 0.33, con.t - 30, W * 0.56, con.t + 60, sheet.x + 40, sheet.t - 24, sheet.r - 60, sheet.t + 80, sheet.x, sheet.y, sheet.r - 130, sheet.b - 40, sheet.x, foot.t + 6);
    }

    /* home: the dot on the i */
    if (small) b.to(W * 0.5, foot.t + 46, W * 0.12, foot.t + 40, 9, foot.t + 116, 11, lerp(foot.t, dot.y, 0.6), 9, dot.y - 92, dot.x - 13, dot.y - 56, dot.x, dot.y - 24, dot.x, dot.y);
    else {
      y = foot.t;
      b.to(W * 0.42, y + 52, W * 0.24, y + 84).loop(dot.x + 50, lerp(y, dot.y, 0.5), 46, 0.8, -1.25, 1, -20).to(dot.x - 14, lerp(y, dot.y, 0.74), dot.x, dot.y - 60, dot.x, dot.y);
    }
    return [a, b];
  }

  /* centripetal Catmull-Rom through the waypoints, sampled every few pixels */
  function sample(route, step, rough) {
    var P = route.p, out = [], i, k;
    function kn(t, a, b) { return t + Math.pow(Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1])), 0.5); }
    P = P.filter(function (q, j) { return !j || Math.hypot(q[0] - P[j - 1][0], q[1] - P[j - 1][1]) > 2; });
    for (i = 1; i < P.length - 2 + (route.cut ? 0 : 1); i++) {
      var p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
      var t0 = 0, t1 = kn(t0, p0, p1), t2 = kn(t1, p1, p2), t3 = kn(t2, p2, p3);
      var n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step * 1.15));
      for (k = 0; k < n; k++) {
        var t = lerp(t1, t2, k / n), q = [0, 0];
        for (var d = 0; d < 2; d++) {
          var a1 = (t1 - t) / (t1 - t0) * p0[d] + (t - t0) / (t1 - t0) * p1[d], a2 = (t2 - t) / (t2 - t1) * p1[d] + (t - t1) / (t2 - t1) * p2[d], a3 = (t3 - t) / (t3 - t2) * p2[d] + (t - t2) / (t3 - t2) * p3[d];
          var b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2, b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3;
          q[d] = (t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2;
        }
        out.push(q);
      }
    }
    out.push(P[P.length - (route.cut ? 2 : 1)]);
    return out;
  }

  /* ---------- drawing ---------- */

  function Line(el) { this.el = el; this.pen = el.querySelector('.pen'); this.tiles = {}; this.pool = []; this.at = 0; this.penY = 0; }

  Line.prototype.lay = function (hero, who) {
    this.el.style.height = document.body.offsetHeight + 'px';
    var W = KM.width, small = innerWidth <= 860, sets = routes(W, small, hero, who), pts = [], self = this, i;
    var way = $('.way'), course = $('.course'), sound = $('.sound'), after = $('.after');
    sets.forEach(function (r, k) { if (k) self.split = pts.length; pts = pts.concat(sample(r, 3)); });
    var n = this.n = pts.length, X = this.X = new Float32Array(n), Y = this.Y = new Float32Array(n), Wd = this.W = new Float32Array(n), R = this.R = new Float32Array(n);
    var bw = small ? 1.55 : 2.5, dist = 0;
    for (i = 0; i < n; i++) {
      var y = pts[i][1], x = pts[i][0];
      /* rough where things are rough, smooth where they have settled */
      var rough = y < after.t ? lerp(1, 0.18, smooth((y - sound.t) / (after.t - sound.t))) : y > way.t && y < course.b ? 0.75 : 0.12;
      R[i] = rough;
      var ends = Math.min(i, n - 1 - i, Math.abs(i - this.split)), calm = clamp(ends / 40);
      var j = (small ? 0.55 : 1) * calm;
      X[i] = x + (noise(i / 27, 71) * 3.4 + noise(i / 8, 72) * 0.7) * rough * j; Y[i] = y + (noise(i / 27, 73) * 3.4 + noise(i / 8, 74) * 0.7) * rough * j;
      Wd[i] = bw * (1 + 0.42 * noise(i / 58, 75) + (0.12 + 0.24 * rough) * noise(i / 9, 76));
    }
    /* how far down the page the pen has been by point i, so loops that climb are drawn in passing */
    var far = this.far = new Float32Array(n), top = -1e9;
    for (i = 0; i < n; i++) { top = Math.max(top, Y[i]); far[i] = top; }
    /* which stretches cross which tile */
    this.runs = {};
    var last = {};
    for (i = 0; i < n; i++) {
      var a = Math.floor((Y[i] - 12) / TILE), b = Math.floor((Y[i] + 12) / TILE);
      for (var t = a; t <= b; t++) {
        var run = this.runs[t] || (this.runs[t] = []);
        if (last[t] === i - 1 && i !== this.split) run[run.length - 1][1] = i; else run.push([i, i]);
        last[t] = i;
      }
    }
    Object.keys(this.tiles).forEach(function (t) { self.drop(t); });
    this.at = this.penY ? this.indexAt(this.penY) : 0;
  };
  Line.prototype.indexAt = function (y) {
    var a = 0, b = this.n - 1;
    while (a < b) { var m = (a + b + 1) >> 1; if (this.far[m] <= y) a = m; else b = m - 1; }
    return a;
  };
  Line.prototype.drop = function (t) { var c = this.tiles[t]; this.pool.push(c.canvas); c.canvas.remove(); delete this.tiles[t]; };
  Line.prototype.tile = function (t) {
    if (this.tiles[t]) return this.tiles[t];
    var c = this.pool.pop() || document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, KM.width > 1500 ? 1.5 : 2);
    c.width = Math.round(KM.width * d); c.height = Math.round(TILE * d);
    c.style.width = KM.width + 'px'; c.style.height = TILE + 'px'; c.style.top = t * TILE + 'px';
    this.el.insertBefore(c, this.pen);
    var g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, -t * TILE * d);
    return (this.tiles[t] = { canvas: c, ctx: g, done: -1 });
  };

  /* draw points a..b into a tile, changing colour exactly where the ground changes */
  Line.prototype.ink = function (ctx, a, b) {
    var X = this.X, Y = this.Y, W = this.W, R = this.R, CH = 22, s, e, i;
    for (s = a; s < b; s = e) {
      e = Math.min(b, s + CH);
      var path = KM.stroke(X, Y, W, Math.max(0, s - 1), e + 1, true), lo = 99, hi = -1;
      for (i = s; i <= e; i += 3) { var g = KM.groundAt(X[i], Y[i]); lo = Math.min(lo, g); hi = Math.max(hi, g); }
      g = KM.groundAt(X[e], Y[e]); lo = Math.min(lo, g); hi = Math.max(hi, g);
      for (i = lo; i <= hi; i++) {
        var G = KM.grounds[i];
        ctx.fillStyle = G.kind === 'ink' ? KM.BONE : KM.INK;
        if (lo === hi) { ctx.fill(path); break; }
        ctx.save(); ctx.translate(0, G.y - G.lift); ctx.clip(G.path); ctx.translate(0, G.lift - G.y); ctx.fill(path); ctx.restore();
      }
      if (R[s] > 0.35 && lo === hi) {
        /* the brush runs dry: thin gaps open along the stroke, widen and close again */
        ctx.save(); ctx.globalCompositeOperation = 'destination-out';
        var f = Math.max(0, s - 1), n = e + 1 - f, sx = new Float32Array(n), sy = new Float32Array(n), sw = new Float32Array(n);
        for (var k = -1; k < 2; k++) {
          var any = false;
          for (i = 0; i < n; i++) {
            var j = f + i, q = Math.min(this.n - 1, j + 1), p = Math.max(0, j - 1), dx = X[q] - X[p], dy = Y[q] - Y[p], l = Math.hypot(dx, dy) || 1;
            var o = W[j] * (k * 0.5 + 0.2 * noise(j / 31, 82 + k)), v = noise(j / 47 + k * 40, 81) + 0.35 * noise(j / 9, 85 + k) + R[j] * 0.55 - 0.55;
            sx[i] = X[j] - dy / l * o; sy[i] = Y[j] + dx / l * o; sw[i] = Math.max(0, Math.min(0.62, v * 0.9)); if (sw[i] > 0) any = true;
          }
          if (any) ctx.fill(KM.stroke(sx, sy, sw, 0, n, true));
        }
        ctx.restore();
      }
    }
  };

  /* limit: how far down the page the pen may go */
  Line.prototype.tick = function (dt, limit, top, height) {
    var goal = this.indexAt(limit), d = goal - this.at, self = this, i;
    if (d > 0) {
      var behind = this.far[Math.floor(this.at)] < top - height * 0.5;
      if (KM.still || behind) this.at = behind && !KM.still ? Math.max(this.at, this.indexAt(top - height * 0.2)) : goal;
      else this.at = Math.min(goal, this.at + Math.max(d * (1 - Math.exp(-dt * 4.2)), Math.min(d, dt * 160)));
    }
    var now = Math.floor(this.at), t0 = Math.floor((top - 350) / TILE), t1 = Math.floor((top + height + 350) / TILE);
    Object.keys(this.tiles).forEach(function (t) { if (+t < t0 || +t > t1) self.drop(t); });
    for (var t = t0; t <= t1; t++) {
      if (!this.runs[t]) continue;
      var T = this.tile(t);
      if (T.done >= now) continue;
      for (i = 0; i < this.runs[t].length; i++) {
        var a = Math.max(this.runs[t][i][0], T.done), b = Math.min(this.runs[t][i][1], now);
        if (b > a) this.ink(T.ctx, a, b);
      }
      T.done = now;
    }
    this.penY = this.far[now];
    var x = this.X[now], y = this.Y[now], end = clamp((now - (this.n - 60)) / 59);
    this.pen.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + lerp(1, this.dotScale || 1, end).toFixed(3) + ')';
    this.landed = now >= this.n - 1;
    this.held = now >= this.split - 1 && goal <= this.split;
    this.started = now > 0;
  };

  KM.Line = Line; KM.box = box;
})();
