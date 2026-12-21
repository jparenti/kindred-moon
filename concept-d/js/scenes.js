/* The four pictures the line gets held in: the opening, who I work with, putting it down, and the form. */
(function () {
  'use strict';
  var KM = window.KM, INK = window.INK;
  var clamp = KM.clamp, lerp = KM.lerp, span = KM.span, smooth = KM.smooth, noise = KM.noise;
  var N = 1500, TAIL = 90;

  /* ---------- opening: a tangle that turns into two people ---------- */

  function Hero(el) {
    this.s = new KM.Stage(el);
    this.X = new Float32Array(N + TAIL * 2); this.Y = new Float32Array(N + TAIL * 2); this.W = new Float32Array(N + TAIL * 2);
    this.a = el.querySelector('.copy-a'); this.b = el.querySelector('.copy-b');
    this.grain = new Float32Array(N);
    for (var i = 0; i < N; i++) this.grain[i] = 0.82 + 0.34 * noise(i / 13, 3) + 0.14 * noise(i / 3.1, 5);
  }
  Hero.prototype.fit = function () {
    this.s.fit();
    var s = this.s, W = s.w, H = s.h;
    this.A = { x: s.cx, y: s.cy, r: s.r };
    this.B = s.small && !s.wide ? { x: W * 0.5, y: H * 0.2, r: Math.min(H * 0.1, W / 5.15) } : { x: W * 0.635, y: H * 0.315, r: Math.min(H * 0.185, W * 0.128) };
    this.outX = s.small ? W - 15 : W * 0.94;
    /* the line comes in above the headline, however short the window is */
    var h1 = this.a && this.a.querySelector('h1');
    this.sky = h1 ? Math.min(H * 0.17, this.a.offsetTop + h1.offsetTop - H * 0.05 - 12) : H * 0.17;
    this.outY = H - 56;
  };
  /* p: how far through the scroll. reveal: how much of the line has been drawn. */
  Hero.prototype.draw = function (p, reveal, time, mx, my) {
    var s = this.s, ctx = s.ctx, X = this.X, Y = this.Y, W = this.W, i, j;
    var go = span(p, 0.02, 0.7), m = clamp((p - 0.05) / 0.62);
    var x = lerp(this.A.x, this.B.x, go), y = lerp(this.A.y, this.B.y, go), r = lerp(this.A.r, this.B.r, go);
    var bw = s.small ? lerp(1.75, 1.45, go) : lerp(2.75, 2.3, go);
    var F = INK.faces, T = INK.tangle;
    var th = 0.16 * Math.sin(time * 0.21) + mx * 0.3 + p * 1.5, ph = 0.1 * Math.sin(time * 0.17 + 1) + my * 0.22;
    var ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
    for (i = 0; i < N; i++) {
      var tx = T[i * 3] / 1000, ty = T[i * 3 + 1] / 1000, tz = T[i * 3 + 2] / 1000;
      var x1 = tx * ct + tz * st, z1 = -tx * st + tz * ct, y1 = ty * cp - z1 * sp, z2 = ty * sp + z1 * cp;
      var f = 1 / (1 - z2 * 0.16);
      var k = smooth(clamp(m * 1.55 - (i / N) * 0.55));
      j = TAIL + i;
      X[j] = x + r * lerp(x1 * f, F[i * 2] / 1000, k);
      Y[j] = y + r * lerp(y1 * f, F[i * 2 + 1] / 1000, k);
      W[j] = bw * this.grain[i] * lerp(clamp(0.95 + z2 * 0.5, 0.42, 1.5), 1, k);
    }
    /* in from the left edge, out to the bottom of the screen */
    var a = TAIL, z = TAIL + N - 1, half = TAIL / 2, H = s.h, V = s.w;
    /* the way in passes over the headline first, and drops below it as the words change */
    var tall = s.small && !s.wide, ax = tall ? V * 0.3 : V * 0.34, ay = lerp(tall ? H * 0.115 : this.sky, tall ? H * 0.5 : H * 0.86, go), slope = lerp(0.02, -0.07, go) * H;
    KM.tail(X, Y, W, 0, half, -30, ay + H * lerp(0.05, 0.07, go), V * 0.3, lerp(-0.06, -0.02, go) * H, ax * lerp(1, 0.62, go), ay, V * 0.3, slope, bw * 0.6, bw * 0.8, 11);
    KM.tail(X, Y, W, half, half, ax * lerp(1, 0.62, go), ay, V * lerp(0.42, 0.12, go), slope, X[a], Y[a], (X[a + 6] - X[a]) * 9, (Y[a + 6] - Y[a]) * 9, bw * 0.8, W[a], 13);
    if (tall) {
      /* on a phone it goes out to the edge first, so it never crosses the words */
      KM.tail(X, Y, W, z + 1, 60, X[z], Y[z], (X[z] - X[z - 6]) * 9, (Y[z] - Y[z - 6]) * 9, V - 13, H * 0.62, 0, H * 0.16, W[z], bw, 12);
      KM.tail(X, Y, W, z + 61, TAIL - 60, V - 13, H * 0.62, 0, H * 0.3, this.outX, this.outY, 0, H * 0.3, bw, bw, 14);
    } else KM.tail(X, Y, W, z + 1, TAIL, X[z], Y[z], (X[z] - X[z - 6]) * 9, (Y[z] - Y[z - 6]) * 9, this.outX, this.outY, 0, H * lerp(0.7, 0.1, go), W[z], bw, 12);

    s.img.style.transform = 'translate(-50%,-50%) translate(' + (x - this.A.x).toFixed(2) + 'px,' + (y - this.A.y).toFixed(2) + 'px) scale(' + (r / this.A.r).toFixed(5) + ')';

    var total = N + TAIL * 2, n = Math.max(2, Math.round(total * reveal));
    var path = KM.stroke(X, Y, W, 0, n), moon = KM.disc(x, y, r * 0.985), hold = span(p, 0.6, 0.78);
    s.clear();
    KM.twoTone(ctx, path, moon);
    if (hold > 0) {
      /* the two people come forward: each head becomes solid night in front of the moon */
      ctx.save(); ctx.clip(KM.disc(x, y, r * 1.02)); ctx.globalAlpha = hold;
      var heads = new Path2D();
      [INK.headA, INK.headB].forEach(function (h) {
        heads.moveTo(X[a + h[0]], Y[a + h[0]]);
        for (i = h[0] + 1; i <= h[1]; i++) heads.lineTo(X[a + i], Y[a + i]);
        heads.closePath();
      });
      ctx.fillStyle = KM.INK; ctx.fill(heads);
      ctx.fillStyle = KM.BONE; ctx.fill(path);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = span(p, 0.66, 0.84); ctx.strokeStyle = KM.BONE; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = bw * 1.5;
      INK.faceDetails.forEach(function (d) {
        ctx.beginPath();
        for (i = 0; i < d.length; i += 2) ctx.lineTo(x + r * d[i] / 1000, y + r * d[i + 1] / 1000);
        ctx.stroke();
      });
      ctx.restore();
    }
    this.tip = { x: X[n - 1], y: Y[n - 1] };
    ctx.fillStyle = KM.GOLD; ctx.beginPath(); ctx.arc(this.tip.x, this.tip.y, 7, 0, 6.2832); ctx.fill();

    var off = span(p, 0.03, 0.2), on = span(p, 0.6, 0.76);
    if (KM.still) return;
    this.a.style.opacity = 1 - off; this.a.style.visibility = off > 0.98 ? 'hidden' : '';
    this.a.style.transform = 'translateY(' + (-46 * off).toFixed(1) + 'px)';
    this.b.style.opacity = on; this.b.style.transform = 'translateY(' + (30 * (1 - on)).toFixed(1) + 'px)';
  };

  /* ---------- who I work with: one line, four drawings ---------- */

  /* in / out: where the line from the page joins the drawing. The face and the stems rise from below the screen, so nothing joins them from above. */
  var SET = ['swallow', 'face', 'ring', 'stems'], M = 1000, JOIN = [{ i: 114, a: 1, b: 1 }, { i: 0, a: 0, b: 0 }, { i: 0, a: 1, b: 1 }, { i: 0, a: 0, b: 0 }];

  function Who(el, steps) {
    this.s = new KM.Stage(el); this.steps = steps;
    this.X = new Float32Array(M + TAIL * 2); this.Y = new Float32Array(M + TAIL * 2); this.W = new Float32Array(M + TAIL * 2);
  }
  Who.prototype.fit = function () {
    this.s.fit();
    var s = this.s, P = INK.set.stems.p, i = 0;
    this.inX = s.small && !s.wide ? s.w - 22 : s.w * 0.49; this.top = parseFloat(getComputedStyle(s.el.parentNode).paddingTop) || 0;
    /* the page picks the line up again from the right-hand stem, where it leaves the screen */
    while (i < 420 && s.cy + P[i * 2 + 1] / 1000 * s.r < s.h) i++;
    this.outX = s.small && !s.wide ? s.w - 22 : s.cx + P[i * 2] / 1000 * s.r; this.lean = s.small && !s.wide ? 0 : (P[i * 2 + 2] - P[i * 2 - 2]) / Math.max(1, P[i * 2 + 3] - P[i * 2 - 1]);
  };
  Who.prototype.draw = function (t, reveal, time) {
    var s = this.s, ctx = s.ctx, X = this.X, Y = this.Y, W = this.W, i;
    var k0 = clamp(Math.floor(t), 0, 3), k1 = Math.min(3, k0 + 1), u = t - k0;
    var A = INK.set[SET[k0]], B = INK.set[SET[k1]], bw = s.small ? 1.45 : 2.35, r = s.r;
    var sway = KM.still ? 0 : Math.sin(time * 0.6) * 0.008;
    for (i = 0; i < M; i++) {
      var k = smooth(clamp(u * 1.5 - (i / M) * 0.5));
      var px = lerp(A.p[i * 2], B.p[i * 2], k) / 1000, py = lerp(A.p[i * 2 + 1], B.p[i * 2 + 1], k) / 1000;
      var mid = Math.sin(k * Math.PI) * 0.12;
      px += noise(i / 60, 8) * mid + py * sway; py += noise(i / 60, 9) * mid;
      X[TAIL + i] = s.cx + px * r; Y[TAIL + i] = s.cy + py * r;
      /* where one drawing lifts the pen and the other doesn't, keep the join hidden until it is nearly closed */
      var va = +A.v[i], vb = +B.v[i], see = va === vb ? va : va ? Math.pow(1 - k, 6) : Math.pow(k, 6);
      W[TAIL + i] = bw * (0.85 + 0.35 * noise(i / 12, 6)) * see;
    }
    var z = TAIL + M - 1, ja = JOIN[k0], jb = JOIN[k1], e = smooth(clamp(u * 1.4)), pa = lerp(ja.a, jb.a, e), pb = lerp(ja.b, jb.b, e);
    var h = lerp(ja.i, jb.i, e), q = TAIL + Math.round(h);
    var push = r * 2.6, d0 = r * 1.7 / (Math.hypot(X[q + 8] - X[q], Y[q + 8] - Y[q]) || 1), d1 = push / (Math.hypot(X[z] - X[z - 8], Y[z] - Y[z - 8]) || 1);
    KM.tail(X, Y, W, 0, TAIL, this.inX, -14, 0, s.h * 0.3, X[q], Y[q], (X[q + 8] - X[q]) * d0, (Y[q + 8] - Y[q]) * d0, bw, bw * 0.85, 21);
    KM.tail(X, Y, W, z + 1, TAIL, X[z], Y[z], (X[z] - X[z - 8]) * d1, (Y[z] - Y[z - 8]) * d1, this.outX, s.h + 14, s.h * 0.3 * this.lean, s.h * 0.3, bw * 0.85, bw, 22);
    for (i = 0; i < TAIL; i++) { W[i] *= clamp((pa * 1.1 - i / TAIL) * 10); W[z + 1 + i] *= clamp((pb * 1.1 - 1 + i / TAIL) * 10); }
    var n = Math.max(2, Math.round((M + TAIL * 2) * reveal));
    s.clear();
    KM.twoTone(ctx, KM.stroke(X, Y, W, 0, n), KM.disc(s.cx, s.cy, r * 0.985));
    if (reveal > 0.01 && reveal < 1) { ctx.fillStyle = KM.GOLD; ctx.beginPath(); ctx.arc(X[n - 1], Y[n - 1], 7, 0, 6.2832); ctx.fill(); }
  };

  /* ---------- put it down: scribble on the moon ---------- */

  function Pad(section) {
    var self = this, el = section.querySelector('.stage');
    this.section = section; this.s = new KM.Stage(el); this.rings = []; this.live = null; this.t = 0;
    this.say = section.querySelector('[role="status"]');
    this.startBtn = section.querySelector('[data-pad="start"]'); this.clearBtn = section.querySelector('[data-pad="clear"]');
    var c = this.s.canvas;
    c.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen' && !section.classList.contains('drawing')) return;
      if (e.button) return;
      e.preventDefault(); c.setPointerCapture(e.pointerId); self.begin(self.at(e));
    });
    c.addEventListener('pointermove', function (e) {
      if (!self.live || self.live.auto) return;
      (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { self.add(self.at(q)); });
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { c.addEventListener(n, function () { if (self.live && !self.live.auto) self.end(); }); });
    this.startBtn.addEventListener('click', function () {
      var on = section.classList.toggle('drawing');
      self.startBtn.textContent = on ? 'Done scribbling' : 'Scribble on the moon';
      section.classList.toggle('busy', on || self.rings.length > 0);
    });
    section.querySelector('[data-pad="auto"]').addEventListener('click', function () { self.auto(); });
    this.clearBtn.addEventListener('click', function () {
      self.rings = []; self.live = null; self.clearBtn.hidden = true; self.dirty = true;
      section.classList.toggle('busy', section.classList.contains('drawing'));
      self.say.textContent = 'The moon is clear.';
    });
  }
  Pad.prototype.fit = function () { this.s.fit(); this.dirty = true; };
  /* points are kept in moon units so they survive a resize */
  Pad.prototype.at = function (e) { var b = this.s.canvas.getBoundingClientRect(); return [(e.clientX - b.left - this.s.cx) / this.s.r, (e.clientY - b.top - this.s.cy) / this.s.r]; };
  Pad.prototype.begin = function (p) { this.live = { p: [p] }; this.section.classList.add('busy'); this.dirty = true; };
  Pad.prototype.add = function (p) {
    var l = this.live.p, q = l[l.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.008) { l.push(p); this.dirty = true; }
  };
  /* round off the corners a mouse leaves behind */
  function soften(P) {
    for (var pass = 0; pass < 2; pass++) {
      var Q = [P[0]];
      for (var i = 0; i < P.length - 1; i++) {
        var a = P[i], b = P[i + 1];
        Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      Q.push(P[P.length - 1]); P = Q;
    }
    return P;
  }
  Pad.prototype.end = function () {
    var l = this.live; this.live = null;
    if (!l || l.p.length < 8) { if (!this.rings.length && !this.section.classList.contains('drawing')) this.section.classList.remove('busy'); this.dirty = true; return; }
    /* even the scribble out to 420 points, then let it go slack into a ring around the moon */
    var P = l.auto ? l.p : soften(l.p), d = [0], i, n = 420, from = [], to = [], k = this.rings.length;
    for (i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (var j = 0, q = 0; j < n; j++) {
      var want = d[d.length - 1] * j / (n - 1);
      while (q < P.length - 2 && d[q + 1] < want) q++;
      var f = clamp((want - d[q]) / ((d[q + 1] - d[q]) || 1));
      from.push(lerp(P[q][0], P[q + 1][0], f), lerp(P[q][1], P[q + 1][1], f));
    }
    var a0 = Math.atan2(P[0][1], P[0][0]), dir = k % 2 ? -1 : 1, R = 1.095 + (k % 9) * 0.034;
    for (j = 0; j < n; j++) {
      var a = a0 + dir * (j / (n - 1)) * 6.36, rr = R + 0.011 * noise(j / 48, 60 + k) + 0.012 * (j / n);
      to.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    this.rings.push({ from: from, to: to, t: KM.still ? 1 : 0, wait: 0.45 });
    this.clearBtn.hidden = false; this.dirty = true;
    this.say.textContent = this.rings.length === 1 ? 'Your scribble settled into a ring around the moon.' : this.rings.length + ' rings around the moon.';
  };
  Pad.prototype.auto = function () {
    if (this.live) return;
    var k = this.rings.length + KM.hash(this.t + 1) * 40, pts = [], n = 520;
    for (var i = 0; i < n; i++) {
      var t = i / n, a = t * 58 + k + noise(t * 22, k) * 1.4, R = 0.3 + 0.17 * noise(t * 15, k + 2);
      pts.push([0.44 * noise(t * 5, k + 4) + Math.cos(a) * R * 1.25, 0.4 * noise(t * 5, k + 5) + Math.sin(a) * R]);
    }
    this.live = { p: [pts[0]], auto: pts, i: 1 }; this.section.classList.add('busy'); this.dirty = true;
    if (KM.still) { this.live.p = pts; this.end(); }
  };
  Pad.prototype.tick = function (dt) {
    this.t += dt;
    if (this.live && this.live.auto) {
      var l = this.live, to = Math.min(l.auto.length, l.i + Math.max(1, Math.round(dt * 300)));
      while (l.i < to) l.p.push(l.auto[l.i++]);
      this.dirty = true;
      if (l.i >= l.auto.length) this.end();
    }
    var self = this;
    this.rings.forEach(function (r) { if (r.t < 1) { if (r.wait > 0) r.wait -= dt; else r.t = Math.min(1, r.t + dt / 1.9); self.dirty = true; } });
    if (this.dirty) { this.dirty = false; this.draw(); }
  };
  Pad.prototype.draw = function () {
    var s = this.s, ctx = s.ctx, moon = KM.disc(s.cx, s.cy, s.r * 0.985), bw = s.small ? 1.7 : 2.5;
    s.clear();
    function put(get, n, seed, thin) {
      var X = new Float32Array(n), Y = new Float32Array(n), W = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var p = get(i); X[i] = s.cx + p[0] * s.r; Y[i] = s.cy + p[1] * s.r;
        W[i] = bw * (0.85 + 0.4 * noise(i / 9, seed)) * thin * clamp(Math.min(i, n - 1 - i) / 9, 0.25, 1);
      }
      KM.twoTone(ctx, KM.stroke(X, Y, W, 0, n), moon);
    }
    this.rings.forEach(function (r, q) {
      put(function (i) {
        var k = smooth(clamp(r.t * 1.45 - (i / 420) * 0.45));
        return [lerp(r.from[i * 2], r.to[i * 2], k), lerp(r.from[i * 2 + 1], r.to[i * 2 + 1], k)];
      }, 420, 70 + q, lerp(1, 0.66, r.t));
    });
    if (this.live && this.live.p.length > 1) { var P = this.live.auto ? this.live.p : soften(this.live.p); put(function (i) { return P[i]; }, P.length, 90, 1); }
  };

  /* ---------- the form: two hands that close the gap ---------- */

  function Hands(el) { this.s = new KM.Stage(el); this.near = 0; this.goal = 0; }
  Hands.prototype.fit = function () { this.s.fit(); this.dirty = true; };
  Hands.prototype.tick = function (dt) {
    if (Math.abs(this.goal - this.near) > 0.001) { this.near += (this.goal - this.near) * (KM.still ? 1 : 1 - Math.exp(-dt * 2.6)); this.dirty = true; }
    if (this.dirty) { this.dirty = false; this.draw(); }
  };
  Hands.prototype.draw = function () {
    var s = this.s, ctx = s.ctx, bw = s.small ? 1.4 : 2.1, gap = (1 - Math.min(1, this.near / 0.82)) * 0.42, touch = smooth((this.near - 0.82) / 0.18), moon = KM.disc(s.cx, s.cy, s.r * 0.985);
    s.clear();
    [[INK.handL, -1, 0], [INK.handR, 1, s.w]].forEach(function (h, q) {
      h[0].forEach(function (st, k) {
        var n = st.length / 2, X = [], Y = [], W = [];
        for (var i = 0; i < n; i++) {
          X.push(s.cx + s.r * (st[i * 2] / 1000 + h[1] * gap)); Y.push(s.cy + s.r * (st[i * 2 + 1] / 1000 - gap * 0.16 * h[1] + touch * (q ? 0.13 : -0.3)));
        }
        /* carry the wrists on past the edge of the picture */
        [0, n - 1].forEach(function (e) {
          var far = st[e * 2] / 1000 * h[1] > 1.95;
          if (!far) return;
          var x = h[2] + h[1] * 40, y = e ? Y[Y.length - 1] : Y[0], from = e ? X[X.length - 1] : X[0], extra = [];
          for (var t = 1; t <= 24; t++) extra.push([lerp(from, x, t / 24), y + Math.sin(t / 24 * 2.2) * s.r * 0.09]);
          extra.forEach(function (v) { if (e) { X.push(v[0]); Y.push(v[1]); } else { X.unshift(v[0]); Y.unshift(v[1]); } });
        });
        for (i = 0; i < X.length; i++) W.push(bw * (0.86 + 0.36 * noise(i / 8, 30 + k + q * 9)) * clamp(Math.min(i, X.length - 1 - i) / 7, 0.4, 1));
        KM.twoTone(ctx, KM.stroke(X, Y, W, 0, X.length), moon);
      });
    });
  };

  KM.Hero = Hero; KM.Who = Who; KM.Pad = Pad; KM.Hands = Hands;
})();
