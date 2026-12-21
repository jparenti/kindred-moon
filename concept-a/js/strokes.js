/*
 * The segment engine.
 *
 * Every arc on this site is one of the eight brush strokes from the Segmented
 * Circle page in Figma. Each stroke is stored in polar form (inner and outer
 * edge along the sweep, in thousandths of the circle's radius), so the same
 * hand-drawn edge can be opened, closed, thinned, stretched or morphed into
 * another stroke without losing its character.
 *
 * Angles are in degrees, clockwise, with 0 pointing right.
 */
(function () {
  'use strict';

  var RAW = {"one0":{"a":260.9,"s":369.4,"o":[-103,-97,-86,-76,-68,-62,-53,-42,-29,-15,1,18,37,58,81,104,128,152,174,194,211,225,237,245,248,246,241,233,225,217,210,203,195,185,173,162,153,144,135,127,122,118,115,113,112,112,113,116,121,127,134,142,148,153,155,155,155,153,147,137,131],"i":[-103,-122,-127,-131,-135,-137,-137,-135,-129,-121,-113,-105,-95,-85,-73,-59,-45,-31,-18,-7,-1,-1,-2,-3,-1,1,-2,-6,-12,-17,-23,-31,-41,-50,-58,-67,-77,-86,-92,-94,-91,-83,-74,-65,-56,-49,-40,-29,-16,-1,13,28,41,53,66,78,90,101,113,125,131]},"two0":{"a":89.3,"s":201.8,"o":[27,33,48,59,67,69,70,70,70,69,67,64,59,50,35,17,1,-10,-13,-9,-2,-1,-1,3,9,19,30,40,43,44,47,52,56,58,55,55,70,87,97,100,99,99,104,113,129,138,144,150,156,165,176,186,192,196,198,198,195,189,182,173,169],"i":[27,23,14,5,-5,-16,-26,-36,-45,-54,-62,-68,-76,-90,-108,-128,-147,-160,-170,-179,-188,-196,-202,-207,-209,-207,-203,-197,-196,-197,-196,-191,-183,-174,-170,-163,-153,-138,-118,-102,-92,-83,-72,-58,-39,-23,-11,-1,10,22,35,50,67,82,94,106,118,131,145,158,169]},"two1":{"a":265.4,"s":164.7,"o":[-196,-187,-176,-166,-156,-149,-143,-136,-129,-120,-110,-99,-85,-71,-58,-43,-28,-12,5,24,44,65,87,111,134,155,174,186,195,203,213,223,230,230,221,208,193,177,161,145,130,117,105,95,85,74,63,54,45,37,30,22,14,5,-5,-16,-28,-41,-54,-65,-69],"i":[-197,-206,-214,-220,-222,-224,-225,-224,-223,-219,-214,-208,-201,-195,-187,-177,-165,-154,-143,-133,-121,-108,-93,-76,-58,-40,-27,-23,-17,-11,-4,2,6,8,7,4,0,-5,-11,-18,-27,-36,-45,-54,-62,-68,-74,-78,-81,-84,-88,-91,-95,-98,-101,-103,-103,-95,-83,-73,-69]},"three0":{"a":88.9,"s":179.9,"o":[34,38,44,51,57,62,67,72,81,90,96,99,100,97,91,83,72,61,49,37,26,20,17,13,4,-12,-20,-19,-13,-4,3,-2,-7,-8,-3,4,13,21,28,33,35,31,24,18,14,13,15,18,24,28,27,25,24,24,23,23,20,16,11,7,1],"i":[34,29,20,12,3,-5,-13,-20,-26,-31,-35,-38,-44,-54,-66,-79,-93,-107,-121,-134,-147,-160,-172,-184,-197,-213,-223,-230,-231,-228,-223,-222,-221,-219,-214,-206,-196,-184,-171,-159,-150,-146,-143,-140,-135,-129,-122,-113,-102,-89,-75,-67,-61,-54,-46,-39,-31,-23,-15,-7,1]},"three1":{"a":308.9,"s":89.5,"o":[-184,-176,-169,-160,-151,-143,-134,-122,-109,-93,-76,-57,-37,-17,1,15,28,42,56,70,85,101,118,136,154,173,190,202,209,213,215,215,212,204,188,171,155,142,129,116,104,91,77,63,47,30,11,-11,-31,-48,-63,-76,-90,-103,-115,-126,-136,-146,-155,-162,-168],"i":[-185,-196,-198,-201,-203,-204,-203,-202,-198,-193,-185,-176,-165,-152,-139,-126,-113,-99,-85,-70,-55,-40,-26,-12,1,14,24,33,39,43,43,41,36,29,20,10,0,-10,-20,-30,-39,-48,-56,-63,-79,-95,-111,-125,-137,-147,-156,-162,-167,-171,-173,-173,-173,-172,-170,-168,-168]},"four0":{"a":273.5,"s":108.7,"o":[22,31,36,42,49,54,59,63,68,72,76,79,83,87,92,97,102,105,106,104,100,94,87,82,78,80,82,81,72,55,47,48,52,58,62,63,62,60,56,52,47,41,34,25,14,2,-12,-27,-40,-51,-59,-64,-67,-69,-69,-69,-69,-71,-74,-76,-84],"i":[21,16,13,10,6,1,-5,-10,-16,-21,-26,-30,-34,-38,-41,-45,-49,-55,-64,-74,-84,-94,-102,-106,-106,-103,-102,-105,-115,-127,-139,-138,-132,-129,-131,-131,-130,-129,-127,-126,-124,-124,-124,-125,-129,-134,-139,-142,-143,-144,-143,-141,-137,-133,-128,-122,-116,-109,-101,-92,-84]},"four1":{"a":157.2,"s":105.7,"o":[-27,-15,-10,-4,1,8,15,23,32,41,49,57,64,70,75,80,83,85,87,88,89,89,88,84,77,70,65,68,80,99,110,114,117,121,123,122,120,115,108,100,90,81,72,63,55,52,52,53,53,52,48,42,36,30,24,19,12,6,-1,-8,-14],"i":[-28,-30,-32,-34,-37,-40,-43,-45,-47,-49,-50,-51,-52,-53,-55,-59,-64,-69,-74,-80,-85,-90,-96,-100,-104,-107,-111,-113,-108,-99,-87,-78,-72,-68,-67,-67,-70,-73,-76,-80,-83,-86,-87,-88,-87,-85,-80,-72,-64,-56,-49,-45,-42,-39,-36,-33,-28,-24,-19,-15,-14]},"four2":{"a":34.6,"s":110.2,"o":[3,6,12,20,27,34,38,41,43,43,41,39,32,27,24,23,24,26,29,34,40,48,56,65,72,79,86,96,101,98,87,73,67,67,70,66,57,50,44,40,37,35,35,35,36,37,39,40,38,34,31,28,25,22,18,14,10,2,-9,-27,-35],"i":[3,-6,-18,-25,-30,-36,-42,-49,-56,-64,-71,-78,-84,-90,-95,-99,-103,-105,-107,-108,-109,-109,-109,-109,-109,-110,-111,-112,-114,-115,-117,-119,-121,-122,-123,-123,-123,-123,-121,-119,-116,-112,-108,-103,-97,-91,-85,-81,-79,-76,-73,-70,-66,-62,-57,-52,-48,-43,-39,-36,-35]}};

  var N = 60;
  var RAD = Math.PI / 180;
  var U = [];
  for (var k = 0; k <= N; k++) U.push((1 - Math.cos(Math.PI * k / N)) / 2);

  /* m: centre line, h: half the thickness, e: the same thickness with its bumps
     evened out, used when a long stroke is squeezed into a short one. */
  function even(h) {
    var cur = h, next;
    for (var pass = 0; pass < 14; pass++) {
      next = new Float32Array(N + 1);
      for (var j = 0; j <= N; j++) next[j] = j < 2 || j > N - 2 ? h[j] : (cur[j - 1] + cur[j] * 2 + cur[j + 1]) / 4;
      cur = next;
    }
    var top = Math.max.apply(null, cur);
    return cur.map(function (v, j) { return lerp(v, top * 0.94 * Math.pow(Math.sin(Math.PI * U[j]), 0.6), 0.6); });
  }

  var SHAPES = {};
  Object.keys(RAW).forEach(function (key) {
    var r = RAW[key];
    var h = Float32Array.from(r.o, function (v, j) { return (v - r.i[j]) / 2000; });
    SHAPES[key] = {
      a: r.a,
      s: r.s,
      m: Float32Array.from(r.o, function (v, j) { return (v + r.i[j]) / 2000; }),
      h: h,
      e: even(h)
    };
  });

  var TONES = {
    gold: [184, 151, 95],
    clay: [168, 98, 70],
    moss: [122, 130, 92],
    sand: [214, 192, 156],
    stone: [233, 224, 206],
    umber: [132, 98, 66],
    bark: [92, 66, 46],
    ink: [31, 26, 23]
  };

  var SHADE = [92, 70, 28]; // strokes fall off into warm brown, never grey

  function lerp(a, b, t) { return a + (b - a) * t; }

  function mixTone(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  function rgb(c, k) {
    // k lightens towards warm white
    return 'rgb(' + Math.round(lerp(c[0], 255, k)) + ',' + Math.round(lerp(c[1], 240, k)) + ',' + Math.round(lerp(c[2], 212, k)) + ')';
  }

  /* Outline points for a stroke: outer edge out, inner edge back. */
  function outline(shape, p) {
    var pts = new Array((N + 1) * 2);
    var a = p.a * RAD, s = p.s * RAD, w = p.w === undefined ? 1 : p.w;
    // squeezed below its drawn length, a stroke sits closer to a true circle
    var full = Math.min(1, p.s / shape.s), bend = Math.pow(full, 1.8);
    for (var j = 0; j <= N; j++) {
      var th = a + U[j] * s, c = Math.cos(th), n = Math.sin(th);
      var mid = shape.m[j] * bend, half = lerp(shape.e[j], shape.h[j], full) * w;
      var ro = p.r * (1 + mid + half), ri = p.r * (1 + mid - half);
      pts[j] = [p.x + ro * c, p.y + ro * n];
      pts[2 * N + 1 - j] = [p.x + ri * c, p.y + ri * n];
    }
    return pts;
  }

  /* Smooth closed curve through the midpoints of the outline. */
  function toPath(pts) {
    var path = new Path2D(), n = pts.length, prev = pts[n - 1], cur = pts[0];
    path.moveTo((prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2);
    for (var j = 0; j < n; j++) {
      cur = pts[j];
      var next = pts[(j + 1) % n];
      path.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
    }
    path.closePath();
    return path;
  }

  function toSvg(pts) {
    var f = function (v) { return v.toFixed(2); };
    var n = pts.length, prev = pts[n - 1], cur = pts[0];
    var d = 'M' + f((prev[0] + cur[0]) / 2) + ' ' + f((prev[1] + cur[1]) / 2);
    for (var j = 0; j < n; j++) {
      cur = pts[j];
      var next = pts[(j + 1) % n];
      d += 'Q' + f(cur[0]) + ' ' + f(cur[1]) + ' ' + f((cur[0] + next[0]) / 2) + ' ' + f((cur[1] + next[1]) / 2);
    }
    return d + 'Z';
  }

  function blank() {
    return { s: 90, m: new Float32Array(N + 1), h: new Float32Array(N + 1), e: new Float32Array(N + 1) };
  }

  function mixShape(a, b, t, out) {
    out = out || blank();
    out.s = lerp(a.s, b.s, t);
    for (var j = 0; j <= N; j++) {
      out.m[j] = lerp(a.m[j], b.m[j], t);
      out.h[j] = lerp(a.h[j], b.h[j], t);
      out.e[j] = lerp(a.e[j], b.e[j], t);
    }
    return out;
  }

  /* Paper grain: a small seamless tile of soft noise and flecks, made once and
     shared by the page background (as a CSS variable) and every canvas. */
  var grain = (function () {
    var n = 256, c = document.createElement('canvas');
    c.width = c.height = n;
    var g = c.getContext('2d'), im = g.createImageData(n, n), seed = 11;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var a = new Float32Array(n * n);
    for (var j = 0; j < a.length; j++) a[j] = rnd() - 0.5;
    var at = function (x, y) { return a[((y + n) % n) * n + ((x + n) % n)]; };
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var v = at(x, y) * 0.5 + (at(x + 1, y) + at(x, y + 1) + at(x - 1, y) + at(x, y - 1)) * 0.32;
        var q = (y * n + x) * 4, dark = v < 0;
        im.data[q] = im.data[q + 1] = im.data[q + 2] = dark ? 0 : 255;
        im.data[q + 3] = Math.min(22, Math.abs(v) * (dark ? 24 : 34));
      }
    }
    g.putImageData(im, 0, 0);
    for (var f = 0; f < 26; f++) {
      var fx = rnd() * n, fy = rnd() * n, l = 1 + rnd() * 5, th = rnd() * 6.28;
      g.strokeStyle = 'rgba(0,0,0,' + (0.05 + rnd() * 0.13).toFixed(3) + ')';
      g.lineWidth = rnd() < 0.8 ? 0.7 : 1.3;
      g.beginPath();
      g.moveTo(fx, fy);
      g.lineTo(fx + l * Math.cos(th), fy + l * Math.sin(th));
      g.stroke();
    }
    return c;
  })();

  function grainFor(ctx) {
    if (!ctx._grain) ctx._grain = ctx.createPattern(grain, 'repeat');
    return ctx._grain;
  }

  /*
   * p: { x, y, r, a, s, w, tone, alpha }
   * shape: a key of SHAPES or a mixed shape
   */
  function draw(ctx, shape, p) {
    if (typeof shape === 'string') shape = SHAPES[shape];
    var alpha = p.alpha === undefined ? 1 : p.alpha;
    if (alpha <= 0.003 || p.s < 0.6 || (p.w !== undefined && p.w <= 0.01) || p.r < 1) return;
    var path = toPath(outline(shape, p));
    var tone = typeof p.tone === 'string' ? TONES[p.tone] : (p.tone || TONES.gold);
    var g = ctx.createLinearGradient(p.x - p.r * 0.8, p.y + p.r * 0.6, p.x + p.r * 0.7, p.y - p.r * 0.8);
    g.addColorStop(0, rgb(mixTone(tone, SHADE, 0.18), 0));
    g.addColorStop(0.5, rgb(tone, 0));
    g.addColorStop(1, rgb(tone, 0.13));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.fillStyle = grainFor(ctx);
    ctx.fill(path);
    ctx.globalAlpha = 1;
  }

  window.KM = {
    SHAPES: SHAPES, TONES: TONES, grain: grain, grainFor: grainFor, U: U,
    draw: draw, outline: outline, toPath: toPath, toSvg: toSvg,
    mixShape: mixShape, blank: blank, mixTone: mixTone, lerp: lerp, rgb: rgb
  };
})();
