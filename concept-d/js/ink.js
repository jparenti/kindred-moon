/* Ink: the brush, the noise and the bleeding edges that everything else is drawn with. */
(function () {
  'use strict';
  var KM = window.KM = {};

  KM.INK = '#091321';
  KM.BONE = '#ede6d8';
  KM.GOLD = '#e5c17c';
  KM.CEDAR = '#85522f';
  KM.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var clamp = KM.clamp = function (v, a, b) { return v < (a || 0) ? (a || 0) : v > (b === undefined ? 1 : b) ? (b === undefined ? 1 : b) : v; };
  KM.lerp = function (a, b, t) { return a + (b - a) * t; };
  KM.smooth = function (t) { t = clamp(t); return t * t * (3 - 2 * t); };
  KM.span = function (t, a, b) { return KM.smooth((t - a) / (b - a)); };

  function hash(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  KM.hash = hash;
  /* smooth 1D noise, -1 to 1 */
  var noise = KM.noise = function (x, seed) {
    var i = Math.floor(x), f = x - i, k = (seed || 0) * 57.3;
    f = f * f * (3 - 2 * f);
    return (hash(i + k) * (1 - f) + hash(i + 1 + k) * f) * 2 - 1;
  };

  /* A brush stroke is one long outline: each point pushed out to both sides by half its width.
     x, y, w are arrays; the result can be filled more than once in different colours. */
  KM.stroke = function (x, y, w, from, to, piece) {
    /* piece: this is the middle of a longer stroke, so look past its ends and leave them square */
    var path = new Path2D(), CH = 26, a, b, i, lo = piece ? 0 : from, hi = piece ? x.length - 1 : to - 1;
    if (to - from < 2) return path;
    var nx = new Float32Array(to - from), ny = new Float32Array(to - from);
    for (i = from; i < to; i++) {
      var p = Math.max(lo, i - 1), q = Math.min(hi, i + 1);
      var dx = x[q] - x[p], dy = y[q] - y[p], l = Math.hypot(dx, dy) || 1;
      nx[i - from] = -dy / l; ny[i - from] = dx / l;
    }
    for (a = from; a < to - 1; a = b) {
      b = Math.min(to - 1, a + CH);
      path.moveTo(x[a] + nx[a - from] * w[a], y[a] + ny[a - from] * w[a]);
      for (i = a + 1; i <= b; i++) path.lineTo(x[i] + nx[i - from] * w[i], y[i] + ny[i - from] * w[i]);
      for (i = b; i >= a; i--) path.lineTo(x[i] - nx[i - from] * w[i], y[i] - ny[i - from] * w[i]);
      path.closePath();
    }
    if (piece) return path;
    cap(path, x[from], y[from], w[from]);
    cap(path, x[to - 1], y[to - 1], w[to - 1]);
    return path;
  };
  function cap(path, x, y, r) { path.moveTo(x + r, y); path.arc(x, y, Math.max(0.01, r), 0, 6.2832, true); }

  /* Where one ground bleeds into the one above it. Returns the height of the edge at x. */
  KM.edgeAt = function (x, seed, width, arc) {
    var k = Math.min(1, 0.55 + width / 3200);
    var y = noise(x / (250 * k), seed) * 20 * k + noise(x / (74 * k), seed + 1) * 8 * k + noise(x / 17, seed + 2) * 3.2 + noise(x / 5.2, seed + 3) * 1.7;
    if (arc) {
      var u = (x - width / 2) / (width / 2);
      y = y * 0.45 + arc * u * u;
    }
    return y;
  };

  /* The outline of a ground, as an SVG path string that CSS and canvas both understand. */
  KM.groundPath = function (width, height, top, seed, arc) {
    var d = 'M-2 ' + (height + 2), x, y, i, step = 3;
    for (x = -2; x <= width + step; x += step) d += 'L' + x + ' ' + (top + KM.edgeAt(x, seed, width, arc)).toFixed(1);
    d += 'L' + (width + 4) + ' ' + (height + 2) + 'Z';
    /* flecks thrown off the brush, and pinholes it missed */
    var n = Math.round(width / 46);
    for (i = 0; i < n; i++) {
      var h1 = hash(seed * 31 + i * 3.7), h2 = hash(seed * 17 + i * 9.1), h3 = hash(seed * 7 + i * 5.3);
      x = h1 * width;
      var out = i % 3 !== 0, r = 0.7 + h3 * h3 * h3 * 4.6;
      y = top + KM.edgeAt(x, seed, width, arc) + (out ? -1 : 1) * (r + 5 + h2 * h2 * 34);
      d += 'M' + (x + r).toFixed(1) + ' ' + y.toFixed(1);
      for (var a = 1; a < 9; a++) {
        var t = a / 9 * 6.2832, rr = r * (0.8 + 0.45 * hash(i * 13 + a));
        d += 'L' + (x + Math.cos(t) * rr).toFixed(1) + ' ' + (y + Math.sin(t) * rr * 0.86).toFixed(1);
      }
      d += 'Z';
    }
    return d;
  };

  /* Torn edge for the form sheet */
  KM.sheetPath = function (w, h) {
    var d = '', s = 5, i;
    function e(t, k) { return 4 + noise(t / 60, k) * 2.4 + noise(t / 11, k + 1) * 1.3 + noise(t / 4, k + 2) * 0.7; }
    for (i = 6; i < w - 6; i += s) d += (d ? 'L' : 'M') + i + ' ' + e(i, 41).toFixed(1);
    for (i = 6; i < h - 6; i += s) d += 'L' + (w - e(i, 47)).toFixed(1) + ' ' + i;
    for (i = w - 6; i > 6; i -= s) d += 'L' + i.toFixed(1) + ' ' + (h - e(i, 53)).toFixed(1);
    for (i = h - 6; i > 6; i -= s) d += 'L' + e(i, 59).toFixed(1) + ' ' + i.toFixed(1);
    return d + 'Z';
  };

  /* A canvas that fills its box and knows where its moon is */
  KM.Stage = function (el) {
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.img = el.querySelector('.moon');
    this.fit();
  };
  KM.Stage.prototype.fit = function () {
    this.w = this.el.clientWidth; this.h = this.el.clientHeight;
    var d = this.dpr = Math.min(window.devicePixelRatio || 1, this.w > 1500 ? 1.6 : 2);
    var cw = Math.round(this.w * d), ch = Math.round(this.h * d);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.cx = this.img.offsetLeft; this.cy = this.img.offsetTop; this.r = this.img.offsetWidth / 2.03;
    this.small = innerWidth <= 860; this.wide = this.w > this.h * 1.15;
  };
  KM.Stage.prototype.clear = function () {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.w, this.h);
  };
  KM.disc = function (x, y, r) { var p = new Path2D(); p.arc(x, y, Math.max(0, r), 0, 6.2832); return p; };

  /* The rule of the whole site: bone on the night, ink on the moon. */
  KM.twoTone = function (ctx, path, moon, onMoon) {
    ctx.fillStyle = KM.BONE; ctx.fill(path);
    ctx.save(); ctx.clip(moon); ctx.fillStyle = onMoon || KM.INK; ctx.fill(path); ctx.restore();
  };

  /* A loose curve between two points that leaves and arrives in the given directions */
  KM.tail = function (X, Y, W, at, n, x0, y0, dx0, dy0, x1, y1, dx1, dy1, w0, w1, seed) {
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1), t2 = t * t, t3 = t2 * t;
      var a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
      var env = Math.sin(t * Math.PI);
      X[at + i] = a * x0 + b * dx0 + c * x1 + d * dx1 + noise(t * 5, seed) * 7 * env;
      Y[at + i] = a * y0 + b * dy0 + c * y1 + d * dy1 + noise(t * 5, seed + 9) * 7 * env;
      W[at + i] = KM.lerp(w0, w1, t) * (1 + 0.3 * noise(t * 9, seed + 4));
    }
  };
})();
