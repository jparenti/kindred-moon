/* Page behaviour: one small scene per section, all drawn with the segment engine. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var S = KM.SHAPES, lerp = KM.lerp;
  var calm = root.classList.contains('calm');

  root.style.setProperty('--grain', 'url(' + KM.grain.toDataURL() + ')');

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function span(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { return 1 - Math.pow(1 - t, 4); }
  function soft(t) { return t * t * (3 - 2 * t); }
  function turn(a, b, t) { // shortest way round
    var d = ((b - a) % 360 + 540) % 360 - 180;
    return a + d * t;
  }
  function wave(t, speed, phase) { return Math.sin(t * speed + (phase || 0)); }

  /* ---------- canvases ---------- */
  var scenes = [];
  function Scene(canvas, draw) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.draw = draw;
    this.seen = false;
    this.t0 = null; // first time it came into view
    this.w = this.h = 0;
    var me = this;
    new ResizeObserver(function () { me.size(); me.paint(now); }).observe(canvas);
    new IntersectionObserver(function (e) {
      me.seen = e[e.length - 1].isIntersecting;
      if (me.seen && me.t0 === null) me.t0 = now;
      if (me.seen) me.paint(now);
    }, { rootMargin: '10% 0px' }).observe(canvas);
    scenes.push(this);
  }
  Scene.prototype.size = function () {
    var d = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.c.clientWidth;
    this.h = this.c.clientHeight;
    this.d = d;
    this.c.width = Math.round(this.w * d);
    this.c.height = Math.round(this.h * d);
    this.g._grain = null;
  };
  Scene.prototype.paint = function (t) {
    if (!this.w || !this.h) return;
    this.g.setTransform(this.d, 0, 0, this.d, 0, 0);
    this.g.clearRect(0, 0, this.w, this.h);
    this.draw(this.g, this.w, this.h, calm ? 0 : t, calm || this.t0 === null ? 99 : t - this.t0, this);
  };
  // how far a box has travelled through the viewport: 0 entering, 1 leaving
  function through(el) {
    var r = el.getBoundingClientRect();
    return clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
  }

  /* ---------- 1. opening ---------- */
  var open = $('.open'), stage = $('.open-stage');
  var photos = $$('.hero-photo'), heroCopy = $('.hero-copy'), beats = $$('.beat');
  var kin = $$('.kin li'), heroMotion = $('.open .motion');
  var openP = 0, pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  // six people, each one its own stroke
  var FAMILY = [
    { sh: 'four1', tone: 'clay',  ring: 44, w: 1.0,  r: 0.985, wide: [0.13, 0.27, 0.15, 128, 118], tall: [0.24, 0.15, 0.17, 150, 118] },
    { sh: 'two0',  tone: 'gold',  ring: 74, w: 1.12, r: 1.01,  wide: [0.84, 0.25, 0.24, 268, 190], tall: [0.86, 0.13, 0.22, 262, 180] },
    { sh: 'two1',  tone: 'moss',  ring: 62, w: 1.0,  r: 0.985, wide: [0.89, 0.76, 0.20, 330, 160], tall: [0.84, 0.86, 0.22, 330, 160] },
    { sh: 'four2', tone: 'umber', ring: 50, w: 1.05, r: 1.015, wide: [0.63, 0.90, 0.13, 20, 128],  tall: [0.50, 0.93, 0.15, 24, 128] },
    { sh: 'three0', tone: 'sand', ring: 64, w: 1.05, r: 0.99,  wide: [0.12, 0.80, 0.22, 70, 168],  tall: [0.2, 0.79, 0.22, 60, 168] },
    { sh: 'four0', tone: 'stone', ring: 36, w: 0.98, r: 1.0,   wide: [0.44, 0.15, 0.12, 196, 132], tall: [0.53, 0.235, 0.13, 200, 130] }
  ];
  (function () { // where each one sits in the closed ring; "you" closes the gap at the top right
    var gap = 5, a = -36;
    [5, 1, 2, 3, 4, 0].forEach(function (i) {
      FAMILY[i].at = a + gap / 2;
      a += FAMILY[i].ring + gap;
    });
  })();

  var navLeft = -1e4;
  function measureNav() {
    var r = $('.nav a').getBoundingClientRect();
    navLeft = r.width ? r.left : -1e4;
  }

  function heroBox(w, h) {
    if (w > 820) {
      var pw = h * 1122 / 1402;                       // photo is as tall as the stage
      var left = Math.max(w - pw * 0.74, w * 0.6), line = navLeft - 26;
      if (Math.abs(line - left) < 90) left = line;     // line the picture up with the menu
      return { left: left, pw: pw, ph: h, x: left + pw * 0.02, y: h * 0.47, r: pw * 0.425 };
    }
    var ph = h * 0.56, p2 = ph * 1122 / 1402, l2 = Math.max(w - p2 * 0.8, w * 0.3);
    return { left: l2, pw: p2, ph: ph, x: l2 + p2 * 0.04, y: ph * 0.5, r: p2 * 0.41 };
  }

  function blob(g, x, y, r, seed) {
    g.beginPath();
    for (var k = 0; k <= 28; k++) {
      var a = k / 28 * Math.PI * 2;
      var q = r * (1 + 0.14 * Math.sin(a * 2 + seed) + 0.08 * Math.sin(a * 3 + seed * 2.3) + 0.04 * Math.sin(a * 5 + seed));
      g.lineTo(x + q * Math.cos(a), y + q * 0.86 * Math.sin(a));
    }
    g.closePath();
    g.fill();
  }
  function moon(g, x, y, r, alpha, craters) {
    if (r < 1 || alpha <= 0) return;
    g.save();
    g.globalAlpha = alpha;
    g.beginPath();
    for (var k = 0; k <= 120; k++) {
      var a = k / 120 * Math.PI * 2;
      var q = r * (1 + 0.006 * Math.sin(a * 3 + 1) + 0.004 * Math.sin(a * 7 + 2));
      g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
    }
    g.closePath();
    g.fillStyle = 'rgb(245,243,238)';
    g.fill();
    if (craters > 0) {
      g.clip();
      g.globalAlpha = alpha * craters;
      g.fillStyle = '#e6ddcd';
      [[-0.42, -0.5, 0.25, 1], [0.5, -0.56, 0.17, 4], [0.72, -0.1, 0.12, 2], [-0.76, 0.16, 0.16, 5], [-0.34, 0.68, 0.2, 3], [0.38, 0.66, 0.29, 7]].forEach(function (c) {
        blob(g, x + c[0] * r, y + c[1] * r, c[2] * r, c[3]);
      });
      g.globalAlpha = alpha;
    }
    g.fillStyle = KM.grainFor(g);
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.restore();
  }

  var openScene = new Scene($('.open-canvas'), function (g, w, h, t, age) {
    if (calm) return stillOpening(g, w);
    var P = openP, b = heroBox(w, h), wide = w > 820, m = Math.min(w, h);
    stage.style.setProperty('--px', b.left + 'px');
    if (!wide) stage.style.setProperty('--ph', b.ph + 'px');
    var cx = w / 2, cy = h / 2, R = wide ? Math.min(h * 0.385, w * 0.36) : Math.min(w * 0.445, h * 0.36);
    var grow = inOut(span(P, 0.88, 0.985)), big = Math.hypot(w, h) * 0.56 / R;
    var RR = R * lerp(1, big * 1.1, grow);

    // the moon comes up inside the ring once "you" closes it
    var rise = out(span(P, 0.655, 0.755));
    moon(g, cx, cy, RR * 0.93 * lerp(0.0, 1, rise), span(P, 0.65, 0.68), 1 - span(P, 0.9, 0.97));

    for (var i = 0; i < 6; i++) {
      var f = FAMILY[i], A = wide ? f.wide : f.tall, hero = i === 1 || i === 2, last = i === 5;
      var ap = {
        x: A[0] * w + 7 * wave(t, 0.5, i * 2), y: A[1] * h + 9 * wave(t, 0.42, i * 1.3 + 1),
        r: A[2] * m, a: A[3] + 3 * wave(t, 0.33, i), s: A[4], w: 1.12
      };
      var c0 = last ? 0.47 : 0.385 + i * 0.01, c1 = last ? 0.585 : 0.53 + i * 0.01;
      var close = inOut(span(P, c0, c1));
      var from, enter, shape = S[f.sh];
      if (hero) {
        // on load the two strokes start from one point and reach round, one over, one under
        var intro = i === 1 ? inOut(span(age, 0.15, 1.75)) : inOut(span(age, 0.45, 2.0));
        var sway = 1.3 * wave(t, 0.55, i);
        var hs = i === 1 ? 202 : 165, s = Math.max(1, hs * intro);
        from = {
          x: b.x + pointer.x * 10, y: b.y + pointer.y * 10, r: b.r,
          a: (i === 1 ? 209 : 190 - s) + sway, s: s, w: lerp(0.5, 1, intro)
        };
        enter = inOut(span(P, 0.05, 0.25));
      } else {
        var e0 = 0.1 + i * 0.012;
        enter = out(span(P, e0, e0 + 0.17));
        from = { x: A[0] * w + (A[0] < 0.5 ? -1 : 1) * w * 0.3 * (Math.abs(A[0] - 0.5) > 0.2 ? 1 : 0.1), y: A[1] * h + (A[1] < 0.5 ? -0.5 : 0.5) * h * 0.7, r: A[2] * m, a: A[3] - 70, s: A[4], w: 1.12 };
        if (P < e0) continue;
      }
      var q = {
        x: lerp(from.x, ap.x, enter), y: lerp(from.y, ap.y, enter), r: lerp(from.r, ap.r, enter),
        a: lerp(from.a, ap.a, enter), s: lerp(from.s, ap.s, enter), w: lerp(from.w, ap.w, enter)
      };
      if (close > 0) {
        var side = Math.sin(close * Math.PI) * 0.05 * w * (A[0] < 0.5 ? 1 : -1);
        q.x = lerp(q.x, cx, close) + side;
        q.y = lerp(q.y, cy, close);
        q.r = lerp(q.r, R * f.r, close);
        q.a = turn(q.a, f.at, close);
        q.s = lerp(q.s, f.ring, close);
        q.w = lerp(q.w, f.w * 0.84, close);
      }
      if (grow > 0) q.r = RR * f.r;
      // in the hero both strokes are gold; they take their own colour as they part
      var tone = KM.TONES[f.tone];
      if (hero) tone = KM.mixTone(KM.TONES.gold, tone, span(P, 0.08, 0.24));
      if (last) tone = KM.mixTone(KM.TONES.gold, tone, 0.12);
      q.tone = tone;
      KM.draw(g, shape, q);

      var li = kin[i], lx = clamp(q.x, 74, w - 74);
      li.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)';
      li.style.opacity = (span(P, 0.21 + i * 0.012, 0.25 + i * 0.012) * (1 - span(close, 0.03, 0.22))).toFixed(3);
    }
  });

  // with motion off the opening is a plain column: the open ring, the closed ring, then the moon
  function stillOpening(g, w) {
    var wide = w > 820, b = heroBox(w, wide ? photos[0].clientHeight : photos[0].clientHeight / 0.56);
    stage.style.setProperty('--px', b.left + 'px');
    stage.style.removeProperty('--ph');
    KM.draw(g, 'two0', { x: b.x, y: b.y, r: b.r, a: 209, s: 202, w: 1, tone: 'gold' });
    KM.draw(g, 'two1', { x: b.x, y: b.y, r: b.r, a: 25, s: 165, w: 1, tone: 'gold' });
    var R = Math.min(w * 0.4, 290);
    [1, 2].forEach(function (k) {
      var cy = beats[k].offsetTop + beats[k].offsetHeight / 2;
      if (k === 2) moon(g, w / 2, cy, R * 0.93, 1, 1);
      FAMILY.forEach(function (f) {
        KM.draw(g, f.sh, { x: w / 2, y: cy, r: R * f.r, a: f.at, s: f.ring, w: f.w * 0.84, tone: f.tone });
      });
    });
  }

  function fade(el, o, y) {
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o > 0.004 ? 'visible' : 'hidden';
    el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
  }
  function between(p, a, b, c, d) { return Math.min(soft(span(p, a, b)), 1 - soft(span(p, c, d))); }
  function openDom(P) {
    var leave = soft(span(P, 0.025, 0.1));
    heroCopy.style.opacity = 1 - leave;
    heroCopy.style.visibility = leave > 0.995 ? 'hidden' : 'visible';
    heroCopy.style.transform = 'translateY(' + (-70 * leave).toFixed(1) + 'px)';
    heroMotion.style.opacity = 1 - leave;
    heroMotion.style.visibility = leave > 0.995 ? 'hidden' : 'visible';
    var gone = inOut(span(P, 0.045, 0.2));
    photos.forEach(function (el, i) {
      var px = pointer.x * (i ? -9 : -5), py = pointer.y * (i ? -7 : -4);
      el.style.opacity = 1 - gone;
      el.style.visibility = gone > 0.995 ? 'hidden' : 'visible';
      el.style.transform = 'translate(' + (gone * 16).toFixed(2) + '%,0)';
      el.firstElementChild.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) scale(1.03)';
    });
    fade(beats[0], between(P, 0.17, 0.24, 0.36, 0.41), 24 * (1 - span(P, 0.17, 0.24)) - 24 * span(P, 0.36, 0.41));
    fade(beats[1], between(P, 0.52, 0.575, 0.635, 0.665), 20 * (1 - span(P, 0.52, 0.575)));
    fade(beats[2], between(P, 0.725, 0.775, 0.865, 0.9), 20 * (1 - span(P, 0.725, 0.775)));
  }

  /* ---------- 2. intro: one long arc leaning in from the margin ---------- */
  var intro = $('.intro');
  new Scene($('.intro-arc'), function (g, w, h) {
    var p = calm ? 0.6 : through(intro), wide = w > 820;
    var r = wide ? Math.min(w * 0.36, h * 0.6) : w * 0.62;
    KM.draw(g, 'two0', { x: wide ? -w * 0.2 : -w * 0.42, y: h * lerp(0.62, 0.36, p), r: r, a: lerp(250, 292, p), s: lerp(90, 178, soft(span(p, 0.05, 0.6))), w: 1.05, tone: 'gold' });
  });
  var words = $('[data-words]');
  words.innerHTML = words.textContent.trim().split(/ +/).map(function (x) { return '<span>' + x + '</span>'; }).join(' ');
  var wordEls = $$('span', words);
  function lightWords() {
    var r = words.getBoundingClientRect();
    var p = clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.32), 0, 1) * (wordEls.length + 1);
    wordEls.forEach(function (el, i) { el.classList.toggle('on', i < p); });
  }

  /* ---------- 3. who I see: one ring, rearranged for each group ---------- */
  var RINGS = {
    // the first four arrangements are the category marks from Figma
    teens:    { bg: '#2b3425', s: [['three0', 88.9, 179.9, 1, 1, 0, 0, 'gold'], ['three1', 308.9, 89.5, 1, 1, 0, 0, 'sand']] },
    women:    { bg: '#7a4530', s: [['one0', 200, 338, 1, 0.8, 0, 0, 'stone'], ['two0', 20, 306, 0.69, 0.86, 0, 0, 'sand'], ['three0', 250, 300, 0.39, 1.1, 0, 0, 'gold']] },
    families: { bg: '#1f1a17', s: [['four0', 273.5, 108.7, 1, 1, 0, 0, 'gold'], ['four1', 157.2, 105.7, 1, 1, 0, 0, 'clay'], ['four2', 34.6, 110.2, 1, 1, 0, 0, 'sand']] },
    close:    { bg: '#58422c', s: [['two0', 89.3, 201.8, 1, 1, 0, 0, 'stone'], ['two1', 265.4, 164.7, 1, 1, 0, 0, 'gold']] },
    change:   { bg: '#d8ccb8', s: [['one0', 260.9, 369.4, 1, 1, 0, 0, 'umber']] },
    adhd:     { bg: '#454b32', s: [['four0', 268, 58, 1.03, 0.80, 0, 0, 'gold'], ['four1', 333, 26, 0.93, 0.88, 0, 0, 'stone'], ['four2', 8, 71, 1, 0.76, 0, 0, 'sand'], ['three1', 86, 34, 1.07, 0.80, 0, 0, 'gold'], ['two1', 127, 22, 0.94, 0.88, 0, 0, 'stone'], ['four0', 156, 46, 1.02, 0.84, 0, 0, 'sand'], ['four2', 209, 21, 0.92, 0.88, 0, 0, 'gold'], ['four1', 236, 27, 1.05, 0.80, 0, 0, 'stone']] },
    all:      { bg: '#33261d', s: ['gold', 'clay', 'sand', 'moss', 'stone', 'umber', 'gold', 'clay'].map(function (t, i) { return [['four0', 'four1', 'four2', 'three1'][i % 4], i * 45 - 88, 40, 1, 0.8, 0, 0, t]; }) }
  };
  var whoPanel = $('.who-panel'), articles = $$('.who-list article'), ringNow = 'teens', slots = [];
  for (var n = 0; n < 8; n++) slots.push({ shape: KM.blank(), a: n * 45, s: 8, r: 1, w: 0, tone: [184, 151, 95] });
  function target(name, i) {
    var q = RINGS[name].s[i];
    if (q) return { sh: S[q[0]], a: q[1], s: q[2], r: q[3], w: q[4], tone: KM.TONES[q[7]] };
    // unused strokes tuck in behind a neighbour until they're needed
    var k = RINGS[name].s[i % RINGS[name].s.length];
    return { sh: S[k[0]], a: k[1] + k[2] * 0.5, s: 4, r: k[3], w: 0, tone: KM.TONES[k[7]] };
  }
  function settle(name, k) {
    slots.forEach(function (sl, i) {
      var T = target(name, i);
      KM.mixShape(sl.shape, T.sh, k, sl.shape);
      sl.a = k === 1 ? T.a : turn(sl.a, T.a, k);
      sl.s = lerp(sl.s, T.s, k); sl.r = lerp(sl.r, T.r, k); sl.w = lerp(sl.w, T.w, k);
      sl.tone = KM.mixTone(sl.tone, T.tone, k);
    });
  }
  settle(ringNow, 1);
  new Scene($('canvas', whoPanel), function (g, w, h, t) {
    settle(ringNow, calm ? 1 : 0.075);
    var R = Math.min(w * 0.355, h * 0.345), cx = w / 2, cy = h / 2;
    var pull = calm ? 0 : 1;
    slots.forEach(function (sl, i) {
      var x = 0, y = 0, da = 0, dr = 0;
      if (ringNow === 'teens' && i === 1) { x = 0.09 * (1 + wave(t, 0.7)) * pull; y = -0.05 * (1 + wave(t, 0.7)) * pull; } // goes a little way out, comes back
      if (ringNow === 'close') { da = (i ? -1 : 1) * 4 * wave(t, 0.6) * pull; }
      if (ringNow === 'families') { dr = 0.022 * wave(t, 0.8, i * 2.1) * pull; }
      if (ringNow === 'women') { da = pull * t * [5, -7, 9][i % 3]; }
      if (ringNow === 'change') { da = 6 * wave(t, 0.4) * pull; }
      if (ringNow === 'adhd') { dr = 0.035 * wave(t, 1.1 + i * 0.23, i * 1.7) * pull; da = 3 * wave(t, 0.8 + i * 0.17, i) * pull; }
      if (ringNow === 'all') { da = pull * t * 2.5; }
      KM.draw(g, sl.shape, { x: cx + x * R, y: cy + y * R, r: R * (sl.r + dr), a: sl.a + da, s: sl.s, w: sl.w, tone: sl.tone, alpha: clamp(sl.w * 6, 0, 1) });
    });
  });
  function pickRing() {
    var small = innerWidth <= 820, mid = innerHeight * (small ? 0.68 : 0.5), best = null, d = 1e9;
    articles.forEach(function (el) {
      var r = el.getBoundingClientRect(), q = Math.abs((r.top + r.bottom) / 2 - mid);
      if (q < d) { d = q; best = el; }
    });
    articles.forEach(function (el) { el.classList.toggle('on', el === best); });
    ringNow = best.dataset.ring;
    whoPanel.style.backgroundColor = RINGS[ringNow].bg;
  }

  /* ---------- 4. held: words come to rest in the arc ---------- */
  var held = $('.held-stage'), stones = $$('.stones li'), phys = null;
  function bowl(w, h) {
    var r = w > 820 ? Math.min(w * 0.4, h * 0.6) : Math.min(w * 0.64, h * 0.42);
    return { x: w / 2, y: h - r * 1.18, r: r, a: -8, s: 196 };
  }
  new Scene($('canvas', held), function (g, w, h, t, age) {
    var b = bowl(w, h);
    var k = inOut(span(age, 0, 1.5));
    if (calm) { b.r = Math.min(w * 0.46, 700); b.y = h - b.r * 1.18; b.a = 28; b.s = 124; }
    KM.draw(g, 'two0', { x: b.x, y: b.y, r: b.r, a: 90 - (90 - b.a) * k, s: Math.max(1, b.s * k), w: 1, tone: 'gold' });
  });
  function innerRadius(u) { // inner edge of the bowl stroke at position u
    var U = KM.U, sh = S.two0;
    for (var j = 1; j < U.length; j++) if (U[j] >= u) {
      var f = (u - U[j - 1]) / (U[j] - U[j - 1]);
      return 1 + lerp(sh.m[j - 1] - sh.h[j - 1], sh.m[j] - sh.h[j], f);
    }
    return 1;
  }
  function buildStones() {
    if (phys) { Matter.Composite.clear(phys.world, false); Matter.Engine.clear(phys); phys = null; }
    if (calm || !window.Matter) { stones.forEach(function (el) { el.style.transform = ''; el.style.opacity = ''; }); return; }
    var w = held.clientWidth, h = held.clientHeight, b = bowl(w, h), M = Matter;
    phys = M.Engine.create({ enableSleeping: true });
    phys.gravity.y = 0.55; // things settle here, they don't drop
    var walls = [], seg = 46, thick = 60;
    for (var k = 0; k < seg; k++) {
      var u = (k + 0.5) / seg, th = (b.a + u * b.s) * Math.PI / 180, ri = b.r * innerRadius(u) + thick / 2;
      walls.push(M.Bodies.rectangle(b.x + ri * Math.cos(th), b.y + ri * Math.sin(th), thick, b.r * b.s / seg * Math.PI / 180 * 1.35, { isStatic: true, angle: th, friction: 0.7 }));
    }
    var side = Math.min(b.r + 24, w / 2 + 22);
    walls.push(M.Bodies.rectangle(b.x - side, h / 2, 60, h * 2.4, { isStatic: true }));
    walls.push(M.Bodies.rectangle(b.x + side, h / 2, 60, h * 2.4, { isStatic: true }));
    M.Composite.add(phys.world, walls);
    // they appear just under the words, so nothing crosses the headline
    phys.top = $('.held-copy').offsetTop + $('.held-copy').offsetHeight + 26;
    phys.stones = stones.map(function (el, i) {
      var bw = el.offsetWidth, bh = el.offsetHeight;
      var x = b.x + (((i * 0.382) % 1) - 0.5) * Math.max(0, Math.min(2 * b.r, w) - bw - 90) * 0.72;
      var body = M.Bodies.rectangle(x, phys.top, bw, bh, { chamfer: { radius: bh / 2 - 0.5 }, friction: 0.55, frictionAir: 0.045, restitution: 0.04, density: 0.001, angle: ((i * 37) % 13 - 6) * 0.03, sleepThreshold: 50 });
      body.el = el; body.bw = bw; body.bh = bh; body.start = i * 0.33 + 0.9;
      return body;
    });
    phys.clock = 0; phys.quiet = 0; phys.acc = 0;
  }
  function stepStones(dt) {
    if (!phys) return;
    phys.clock += dt;
    phys.stones.forEach(function (o) {
      if (!o.inWorld && phys.clock >= o.start) { o.inWorld = true; Matter.Composite.add(phys.world, o); }
    });
    phys.acc = Math.min(phys.acc + dt * 1000, 50);
    while (phys.acc >= 16.6) { Matter.Engine.update(phys, 1000 / 60); phys.acc -= 16.6; }
    phys.stones.forEach(function (o) {
      if (!o.inWorld) return;
      o.seen = Math.min(1, (o.seen || 0) + dt * 2.2);
      o.el.style.opacity = o.seen.toFixed(2);
      o.el.style.transform = 'translate(' + (o.position.x - o.bw / 2).toFixed(1) + 'px,' + (o.position.y - o.bh / 2).toFixed(1) + 'px) rotate(' + o.angle.toFixed(4) + 'rad)';
    });
  }
  var heldSeen = false;
  new IntersectionObserver(function (e) { heldSeen = e[e.length - 1].isIntersecting; }, { threshold: 0.25 }).observe(held);

  // stones can be picked up and put down (mouse and pen; touch keeps scrolling the page)
  (function () {
    var grab = null;
    held.addEventListener('pointerdown', function (e) {
      if (!phys || e.pointerType === 'touch') return;
      var o = phys.stones.find(function (s) { return s.el === e.target; });
      if (!o || !o.inWorld) return;
      e.preventDefault();
      var r = held.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
      phys.stones.forEach(function (s) { Matter.Sleeping.set(s, false); });
      grab = Matter.Constraint.create({ pointA: p, bodyB: o, pointB: { x: p.x - o.position.x, y: p.y - o.position.y }, length: 0, stiffness: 0.12, damping: 0.12 });
      Matter.Composite.add(phys.world, grab);
      o.el.classList.add('drag');
      grab.o = o;
      held.setPointerCapture(e.pointerId);
    });
    held.addEventListener('pointermove', function (e) {
      if (!grab) return;
      var r = held.getBoundingClientRect();
      grab.pointA = { x: e.clientX - r.left, y: e.clientY - r.top };
      Matter.Sleeping.set(grab.o, false);
    });
    var drop = function () {
      if (!grab) return;
      if (phys) Matter.Composite.remove(phys.world, grab);
      grab.o.el.classList.remove('drag');
      grab = null;
    };
    held.addEventListener('pointerup', drop);
    held.addEventListener('pointercancel', drop);
  })();

  /* ---------- 5. first session: a ring painted on the wall behind the chair ---------- */
  var firstPhoto = $('.first-photo');
  new Scene($('canvas', firstPhoto), function (g, w, h, t) {
    var p = calm ? 1 : soft(span(through(firstPhoto), 0.16, 0.5));
    // same crop as object-fit: cover at 30% 78%
    var k = Math.max(w / 1122, h / 1402), ox = (w - 1122 * k) * 0.3, oy = (h - 1402 * k) * 0.78;
    var x = ox + 500 * k, y = oy + 770 * k, r = 430 * k, sway = 1.4 * wave(t, 0.4);
    KM.draw(g, 'two0', { x: x, y: y, r: r, a: 150 + sway, s: Math.max(1, 202 * p), w: 1, tone: 'gold' });
    KM.draw(g, 'two1', { x: x, y: y, r: r, a: 336 + sway + (1 - p) * 40, s: Math.max(1, 165 * p), w: 1, tone: 'sand' });
  });

  /* ---------- 6. about: the arc passes over one picture and holds up the other ---------- */
  var pics = $('.about-pics');
  new Scene($('canvas', pics), function (g, w, h) {
    var p = calm ? 0.55 : through(pics), k = soft(span(p, 0.1, 0.5));
    var W = w / 1.24, H = h / 1.24, x0 = w * 0.12 / 1.24, y0 = h * 0.12 / 1.24;
    KM.draw(g, 'two0', { x: x0 + W * 0.5, y: y0 + H * 0.52, r: W * 0.455, a: lerp(180, 262, p), s: Math.max(1, 204 * k), w: 0.94, tone: 'gold' });
    KM.draw(g, 'three1', { x: x0 + W * 0.5, y: y0 + H * 0.52, r: W * 0.455, a: lerp(60, 118, p), s: Math.max(1, 92 * k), w: 0.98, tone: 'clay' });
  });

  /* ---------- 7. approach: eight parts, one ring ---------- */
  var approachRing = $('.approach-ring'), partButtons = $$('.approach li button'), part = 0;
  var partShow = partButtons.map(function (_, i) { return i === 0 ? 1 : 0; });
  var PART_SHAPES = ['four0', 'four1', 'four2', 'three1', 'two1', 'four1', 'four0', 'four2'];
  function setPart(i) {
    part = i;
    partButtons.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
    $('p', approachRing).textContent = $('b', partButtons[i]).textContent.replace(/ \(.*/, '');
    if (calm) approachScene.paint(0);
  }
  var approachScene = new Scene($('canvas', approachRing), function (g, w, h, t) {
    var p = calm ? 1 : soft(span(through(approachRing), 0.12, 0.46)), R = w * 0.43;
    for (var i = 0; i < 8; i++) {
      partShow[i] = calm ? +(i === part) : lerp(partShow[i], +(i === part), 0.12);
      var on = partShow[i], a = i * 45 - 110, mid = (a + 19.5) * Math.PI / 180, far = (1 - p) * w * 0.12 + on * w * 0.022;
      KM.draw(g, PART_SHAPES[i], { x: w / 2 + far * Math.cos(mid), y: h / 2 + far * Math.sin(mid), r: R, a: a - (1 - p) * 26, s: 41, w: 0.8 + on * 0.08, tone: KM.mixTone([201, 186, 162], KM.TONES.clay, on) });
    }
  });
  partButtons.forEach(function (b, i) {
    b.addEventListener('click', function () { setPart(i); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setPart(i); });
    b.addEventListener('focus', function () { setPart(i); });
  });
  setPart(0);

  /* ---------- pictures with a stroke behind the subject ---------- */
  var PICS = { // centre and radius on the full 1122 x 1402 photo, and how far down it is cropped
    mug:   { x: 612, y: 672, r: 375, crop: 0.5, s: [['one0', 262, 368, 'gold']] },
    shoes: { x: 610, y: 1010, r: 330, crop: 0.92, s: [['three0', 118, 178, 'gold'], ['three1', 318, 100, 'clay']] }
  };
  $$('.pic').forEach(function (el) {
    var q = PICS[el.dataset.pic];
    new Scene($('canvas', el), function (g, w, h, t) {
      var W = w / 1.28, H = h / 1.28, k = Math.max(W / 1122, H / 1402);
      var p = calm ? 1 : soft(span(through(el), 0.12, 0.5)), sway = 1.5 * wave(t, 0.45);
      var x = w * 0.14 / 1.28 + q.x * k, y = h * 0.14 / 1.28 + (H - 1402 * k) * q.crop + q.y * k;
      q.s.forEach(function (s, i) {
        KM.draw(g, s[0], { x: x, y: y, r: q.r * k, a: s[1] + (i ? -sway : sway) + (1 - p) * (i ? 60 : -60), s: Math.max(1, s[2] * p), w: 1, tone: s[3] });
      });
    });
  });

  /* ---------- 9. questions: each marker is two halves that close when opened ---------- */
  $$('.faq summary').forEach(function (sum) {
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-17 -17 34 34');
    svg.setAttribute('aria-hidden', 'true');
    var halves = ['two0', 'two1'].map(function (k) {
      var q = document.createElementNS(ns, 'path');
      q.setAttribute('fill', k === 'two0' ? '#B0915B' : '#1f1a17');
      svg.appendChild(q);
      return q;
    });
    sum.appendChild(svg);
    var det = sum.parentNode, body = det.lastElementChild, k = 0, raf = 0;
    function drawHalves(v) {
      var o = lerp(5, 0, v);
      halves[0].setAttribute('d', KM.toSvg(KM.outline(S.two0, { x: -o * 0.55, y: o * 0.2, r: 13, a: lerp(120, 89.3, v), s: lerp(150, 201.8, v), w: 1.35 })));
      halves[1].setAttribute('d', KM.toSvg(KM.outline(S.two1, { x: o * 0.55, y: -o * 0.2, r: 13, a: lerp(300, 265.4, v), s: lerp(112, 164.7, v), w: 1.35 })));
    }
    drawHalves(0);
    sum.addEventListener('click', function (e) {
      e.preventDefault();
      var opening = !det.open || det.dataset.closing;
      delete det.dataset.closing;
      cancelAnimationFrame(raf);
      if (opening) det.open = true; else det.dataset.closing = '1';
      var full = body.scrollHeight, from = k, start = performance.now(), dur = calm ? 1 : 420;
      (function step(ts) {
        var q = clamp((ts - start) / dur, 0, 1);
        k = lerp(from, opening ? 1 : 0, out(q));
        body.style.height = (full * k) + 'px';
        drawHalves(k);
        if (q < 1) raf = requestAnimationFrame(step);
        else {
          body.style.height = '';
          if (!opening) { det.open = false; delete det.dataset.closing; }
        }
      })(start);
    });
  });

  /* ---------- 10. contact: every answer adds a segment ---------- */
  var form = $('.form'), ringBox = $('.contact-ring'), ringText = $('.contact-ring p');
  var fields = $$('[data-seg]', form), got = [0, 0, 0, 0], shown = [0, 0, 0, 0], sent = 0, sentShow = 0;
  var FORM_SEG = [['four0', -88, 'gold'], ['four2', 2, 'sand'], ['four1', 92, 'clay'], ['three1', 182, 'stone']];
  var formScene = new Scene($('canvas', ringBox), function (g, w, h, t) {
    var R = w * 0.41, cx = w / 2, cy = h / 2, done = got.reduce(function (a, b) { return a + b; }, 0);
    sentShow = calm ? sent : lerp(sentShow, sent, 0.05);
    moon(g, cx, cy, R * 0.93 * out(sentShow), clamp(sentShow * 4, 0, 1), 1);
    FORM_SEG.forEach(function (f, i) {
      shown[i] = calm ? got[i] : lerp(shown[i], got[i], 0.085);
      var a = f[1] + (calm ? 0 : 1.2 * wave(t, 0.5, i));
      KM.draw(g, f[0], { x: cx, y: cy, r: R, a: a, s: 85, w: 1, tone: [74, 62, 48] });
      KM.draw(g, f[0], { x: cx, y: cy, r: R, a: a, s: 85 * shown[i], w: lerp(0.6, 1, shown[i]), tone: f[2] });
    });
    return done;
  });
  function filled(el) {
    var radio = $('input[type="radio"]', el);
    if (radio) return !!$('input:checked', el);
    var input = $('input', el);
    return input.value.trim() !== '' && input.validity.valid;
  }
  function count() {
    fields.forEach(function (el) { got[+el.dataset.seg] = filled(el) ? 1 : 0; });
    if (sent) return;
    var left = 4 - got.reduce(function (a, b) { return a + b; }, 0);
    ringText.textContent = ['That’s everything.', 'One more.', 'Halfway round.', 'Nice to meet you.', 'Say hello.'][left];
    if (calm) formScene.paint(0);
  }
  form.addEventListener('input', count);
  form.addEventListener('change', count);
  var email = $('#f-email'), emailErr = $('#f-email-err'), status = $('.form-status');
  function checkEmail(show) {
    var bad = email.value.trim() === '' ? 'I need an email address to write back to you.' : !email.validity.valid ? 'That email address doesn’t look finished. Check for a typo.' : '';
    if (!bad || show) {
      emailErr.textContent = bad;
      emailErr.hidden = !bad;
      email.setAttribute('aria-invalid', !!bad);
      if (bad) email.setAttribute('aria-describedby', 'f-email-err'); else email.removeAttribute('aria-describedby');
    }
    return !bad;
  }
  email.addEventListener('blur', function () { if (email.value) checkEmail(true); });
  email.addEventListener('input', function () { checkEmail(false); });
  $('#f-name').addEventListener('input', function (e) {
    if (e.target.value.trim() && e.target.getAttribute('aria-invalid') === 'true') { e.target.setAttribute('aria-invalid', false); status.textContent = ''; }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent) return;
    var name = $('#f-name'), okName = name.value.trim() !== '', okMail = checkEmail(true);
    name.setAttribute('aria-invalid', !okName);
    if (!okName || !okMail) {
      status.textContent = okName ? '' : 'Add your name so I know what to call you.';
      (okName ? email : name).focus();
      return;
    }
    got = [1, 1, 1, 1];
    sent = 1;
    ringBox.classList.add('full');
    ringText.textContent = 'Thank you, ' + name.value.trim().split(/\s+/)[0] + '.';
    status.textContent = 'This is a design draft, so nothing was sent. On the live site, Francesca would get your note.';
    $('button[type="submit"]', form).disabled = true;
    if (calm) formScene.paint(0);
  });

  /* ---------- footer: a field of small moons that close as you pass ---------- */
  var foot = $('.foot-pattern'), mouse = { x: -999, y: -999 }, rings = [];
  var footScene = new Scene(foot, function (g, w, h, t) {
    var step = w / (w > 820 ? 17 : 7), cols = Math.round(w / step), rows = 3;
    if (rings.length !== cols * rows) {
      rings = [];
      for (var q = 0; q < cols * rows; q++) rings.push({ k: 0, kind: (q * 7 + ((q / cols) | 0) * 5) % 4, a: (q * 97) % 360 });
    }
    var p = calm ? 1 : span(through(foot), 0, 0.5);
    rings.forEach(function (o, i) {
      var cx = (i % cols + 0.5) * step, cy = (((i / cols) | 0) + 0.5) * step;
      var near = clamp(1 - Math.hypot(cx - mouse.x, cy - mouse.y) / (step * 2.4), 0, 1);
      o.k = lerp(o.k, near, near > o.k ? 0.16 : 0.03);
      var set = [['one0'], ['two0', 'two1'], ['three0', 'three1'], ['four0', 'four1', 'four2']][o.kind];
      var a = lerp(o.a + (1 - p) * 120, Math.round(o.a / 360) * 360, soft(o.k));
      set.forEach(function (s) {
        var sh = S[s];
        KM.draw(g, sh, { x: cx, y: cy, r: step * 0.3, a: sh.a + a, s: sh.s, w: 1.12, tone: KM.mixTone([84, 70, 56], KM.TONES.gold, 0.25 + 0.75 * soft(o.k)) });
      });
    });
  });
  foot.addEventListener('pointermove', function (e) { var r = foot.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  foot.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });

  /* ---------- header, menu, anchors ---------- */
  var head = $('.head'), menu = $('.menu'), menuBtn = $('.menu-btn'), toned = $$('[data-head]'), lastY = scrollY;
  function headTone() {
    var line = 44, tone = 'light';
    toned.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) tone = el.dataset.head;
    });
    if (toned[0].getBoundingClientRect().bottom > line && !calm && openP > 0.945) tone = 'light';
    if (tone === 'split') tone = 'light';
    if (!menu.hidden) tone = 'dark';
    head.dataset.tone = tone;
    var y = scrollY, inOpen = !calm && y < open.offsetHeight - innerHeight;
    if (menu.hidden) {
      if (y > lastY + 6 && y > innerHeight * 0.5) head.classList.add('is-away');
      else if (y < lastY - 6 || y < 80) head.classList.remove('is-away');
    }
    head.classList.toggle('is-solid', !inOpen && y > 80 && menu.hidden);
    if (Math.abs(y - lastY) > 6) lastY = y;
  }
  function toggleMenu(show) {
    menu.hidden = !show;
    menuBtn.setAttribute('aria-expanded', show);
    menuBtn.textContent = show ? 'Close' : 'Menu';
    $('#main').inert = show;
    $('.foot').inert = show;
    if (lenis) lenis[show ? 'stop' : 'start']();
    document.body.style.overflow = show ? 'hidden' : '';
    head.classList.remove('is-away');
    headTone();
  }
  menuBtn.addEventListener('click', function () { toggleMenu(menu.hidden); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 1061px)').addEventListener('change', function (e) { if (e.matches && !menu.hidden) toggleMenu(false); });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    var to = $(a.getAttribute('href'));
    if (!to) return;
    e.preventDefault();
    if (!menu.hidden) toggleMenu(false);
    var y = to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY;
    // long trips jump; short ones glide
    var far = Math.abs(y - scrollY) > innerHeight * 3;
    if (lenis && !calm) lenis.scrollTo(y, far ? { immediate: true } : { duration: 1.1 });
    else scrollTo(0, y);
    history.replaceState(null, '', a.getAttribute('href'));
    to.setAttribute('tabindex', '-1');
    to.focus({ preventScroll: true });
    to.style.outline = 'none';
  });

  /* ---------- motion on or off ---------- */
  var motionBtns = $$('button.motion'), lenis = null;
  function applyMotion() {
    root.classList.toggle('calm', calm);
    motionBtns.forEach(function (b) { b.textContent = calm ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-pressed', calm); });
    if (lenis) { lenis.destroy(); lenis = null; }
    if (!calm && window.Lenis && matchMedia('(pointer: fine)').matches) lenis = new Lenis({ lerp: 0.13, wheelMultiplier: 1 });
    [heroCopy, heroMotion].concat(photos, beats, kin).forEach(function (el) { el.style.opacity = el.style.transform = el.style.visibility = ''; });
    buildStones();
    scenes.forEach(function (s) { s.size(); s.paint(now); });
  }
  motionBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      calm = !calm;
      try { localStorage.setItem('km-motion', calm ? 'off' : 'on'); } catch (e) { /* private mode */ }
      applyMotion();
      if (b === heroMotion) scrollTo(0, 0);
    });
  });

  /* ---------- reveals ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -14% 0px' });
  $$('.held-copy, .first-copy h2, .about-copy h2, .approach h2, .fees h2, .faq h2, .form h2').forEach(function (el) { el.classList.add('rise'); io.observe(el); });
  $$('.ringed, .under').forEach(function (el) { io.observe(el); });

  /* ---------- loop ---------- */
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = e.clientX / innerWidth - 0.5;
    pointer.ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  var now = 0, prev = 0;
  function openTarget() {
    var r = open.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  }
  function frame(ms) {
    if (lenis) lenis.raf(ms);
    now = ms / 1000;
    var dt = Math.min(0.05, now - prev);
    prev = now;
    headTone();
    if (!calm) {
      pointer.x = lerp(pointer.x, pointer.tx, 0.06);
      pointer.y = lerp(pointer.y, pointer.ty, 0.06);
      var tp = openTarget();
      openP = lenis || Math.abs(tp - openP) > 0.3 ? tp : lerp(openP, tp, 0.22);
      if (openScene.seen) openDom(openP);
      lightWords();
      if (heldSeen) stepStones(dt);
    }
    pickRing();
    scenes.forEach(function (s) { if (s.seen && (!calm || s.c.parentNode === whoPanel)) s.paint(now); });
    requestAnimationFrame(frame);
  }

  var rw = innerWidth;
  addEventListener('resize', function () { if (innerWidth !== rw) { rw = innerWidth; measureNav(); buildStones(); } });
  // stones are measured in the real typeface
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    measureNav();
    applyMotion();
    count();
    requestAnimationFrame(frame);
  });
})();
