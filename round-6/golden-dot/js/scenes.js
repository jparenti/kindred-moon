/* Nine small storybook scenes. The rule in all of them: something is going on, and the moon
   stays exactly where it is. It only comes up the last little bit as you get there, one scene after
   the other, and the last one sets when you scroll on to the room with the lamp.

   Every scene is drawn in the same space: 0,0 is the middle, the picture is 220 units tall,
   and it is cropped at the sides on narrow screens (`hw` is half the width that shows).
   Pictures are in assets/img/small/. To change one, replace the file and keep its shape. The
   backgrounds (bg-*) come in both themes, so the ones for Deep rose dusk are in assets/img/dusk/small/.
   The newest set has nine pictures of its own. Its scenes are in js/carrying.js, and their pictures in
   assets/img/new/small/. They also come closer, cropped around what they are about (data-scenes="close" on
   <html>), with pictures in assets/img/new/close/. */
(function () {
  'use strict';
  const KM = window.KM, TAU = Math.PI * 2, SRC = 'assets/img/small/';
  const MOON = { x: 0, y: -34, r: 19 }, HIGH = { x: 0, y: -66, r: 20 };      // HIGH = in the closer pictures
  const RISE = { from: 11, takes: 4200, apart: 240 };      // how far below its place each moon starts (the pictures are 220 high), how long it takes to get there, and how long after the one before, in milliseconds
  const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sin = Math.sin, cos = Math.cos;

  /* ---------- pictures ---------- */
  const pics = {};
  const pic = name => pics[name] || (pics[name] = new Promise((ok, no) => {
    const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no;
    i.src = name.includes('/') ? name : SRC + name + '.webp';
  }));

  /* ---------- the scenes: needs = pictures, make = sets up and returns draw(d, t) ---------- */
  const scenes = {

    /* leaves tearing around the moon */
    anxiety: {
      needs: ['leaf1', 'leaf2', 'leaf3', 'leaf4'],
      make() {
        const r = seeded(7), L = Array.from({ length: 84 }, (_, i) => ({
          n: 'leaf' + (1 + (i % 4)), a: r() * TAU, d: 30 + Math.pow(r(), .9) * 92, v: .6 + r() * .6, tilt: (r() - .5) * .9, w: 11 + r() * r() * 21,
          f: 2.2 + r() * 3.4, p: r() * TAU, spin: (r() - .5) * 3, fl: 1.2 + r() * 2.4
        }));
        return (d, t) => {
          const at = L.map(l => {
            const surge = 1 - .16 * Math.pow(Math.max(0, sin(t * .8 + l.p * .15)), 4), a = l.a + t * l.v + .5 * sin(t * .8 + l.p * .1);
            const x = cos(a) * l.d * 1.28 * surge, z = sin(a);
            return { l, z, x: x + sin(t * l.f + l.p) * 5, y: MOON.y + 12 + z * l.d * .5 * surge + x * l.tilt + cos(t * l.f * .8 + l.p) * 5 };
          }).sort((a, b) => a.z - b.z);
          const leaf = o => d.pic(o.l.n, o.x, o.y, o.l.w * (1 + o.z * .28), { rot: o.l.p + t * o.l.spin, sx: mix(.3, 1, Math.abs(cos(t * o.l.fl + o.l.p))) * (o.z > 0 ? 1 : -1), alpha: o.z < 0 ? .82 : 1 });
          at.filter(o => o.z < 0).forEach(leaf);
          d.moon();
          at.filter(o => o.z >= 0).forEach(leaf);
        };
      }
    },

    /* a cloud that weighs more than a cloud should */
    depression: {
      needs: ['cloud'],
      make() {
        const r = seeded(3), rain = Array.from({ length: 46 }, () => ({ x: (r() - .5) * 178, p: r(), v: .34 + r() * .16, l: 6 + r() * 7, o: .16 + r() * .26 }));
        return (d, t) => {
          const k = .5 - .5 * cos(t * .42), y = mix(1, 19, k * k * (3 - 2 * k)), x = sin(t * .17) * 7;
          d.moon(.5);
          const c = d.c; c.lineCap = 'round'; c.lineWidth = .9; c.strokeStyle = '#f0e2bb';
          rain.forEach(p => {
            const q = (p.p + t * p.v) % 1, yy = mix(y + 26, 104, q), xx = p.x + x - q * 9;
            c.globalAlpha = p.o * ss(0, .12, q) * (1 - ss(.86, 1, q)); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx - p.l * .13, yy + p.l); c.stroke();
          });
          c.globalAlpha = 1;
          d.pic('cloud', x, y, 226);
          d.glow(MOON.x, MOON.y, 58, .3);          // and the light still gets through
        };
      }
    },

    /* a brain that takes the scenic route */
    adhd: {
      needs: ['car'],
      make() {
        /* the same bends are painted in source/plates.py: x, y, size */
        const R = [[-60, 6, .30], [18, 10, .34], [84, 17, .40], [70, 27, .46], [-20, 32, .52], [-104, 40, .60], [-92, 54, .70], [10, 61, .80], [118, 74, .92], [104, 92, 1.05], [-20, 100, 1.2], [-176, 118, 1.4]];
        const P = []; { const p = [R[0], ...R, R[R.length - 1]];
          for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < 40; k++) { const u = k / 40; P.push([0, 1, 2].map(a => .5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * u + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * u * u + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * u * u * u))); } }
        P.reverse();
        /* time along the road: the far bends are smaller, so the car covers them more slowly */
        const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], (P[i][1] - P[i - 1][1]) * 2.4) / P[i][2]);
        const end = T[T.length - 1], where = q => { const s = q * end; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; T[m] <= s ? a = m : b = m; } const u = (s - T[a]) / (T[b] - T[a] || 1); return P[a].map((v, i) => mix(v, P[b][i], u)); };
        return (d, t) => {
          d.moon();
          const T0 = 30, q = ((t + 3) / T0) % 1, dawdle = q + .011 * sin(q * TAU * 9);                          // darts ahead, slows down, darts ahead
          const p = where(clamp(dawdle, 0, 1)), n = where(clamp(dawdle + .012, 0, 1)), dx = (n[0] - p[0]) / p[2], dy = (n[1] - p[1]) / p[2];
          const face = clamp(dx / (Math.abs(dy) * 3.2 + 5), -1, 1), s = p[2] * (1 - ss(.985, 1, q));
          const hop = Math.abs(sin(t * 9)) * .5 * s, sx = Math.sign(face || 1) * Math.max(.34, Math.abs(face));
          const c = d.c; d.shade(p[0], p[1] - 1.2 * s, 28 * s * Math.abs(sx), 5.5 * s, .8);
          d.pic('car', p[0], p[1] - 11.5 * s - hop, 47 * s, { sx, rot: clamp(dy * .012, -.08, .08) * -Math.sign(sx) });
          if (Math.abs(sx) > .5) d.glow(p[0] + 22 * s * sx, p[1] - 9 * s, 13 * s, .75);
        };
      }
    },

    /* between one shore and the next */
    transition: {
      needs: ['boat'],
      make() {
        const r = seeded(9), glint = Array.from({ length: 74 }, () => { const q = Math.pow(r(), 1.3); return { y: 16 + q * 92, x: (r() - .5) * (13 + q * 46), w: 3 + r() * 6 + q * 9, p: r() * TAU, f: 1.2 + r() * 1.8 }; });
        const wave = Array.from({ length: 26 }, () => ({ x: (r() - .5) * 220, y: 22 + r() * 84, w: 8 + r() * 16, p: r() * TAU }));
        return (d, t, hw) => {
          d.moon();
          const c = d.c; c.lineCap = 'round';
          wave.forEach(w => { c.strokeStyle = '#f0d9a2'; c.globalAlpha = .16 * (1 + sin(t * .7 + w.p)) * .5; c.lineWidth = .8; const x = w.x + sin(t * .3 + w.p) * 7; c.beginPath(); c.moveTo(x - w.w / 2, w.y); c.quadraticCurveTo(x, w.y + 1.6, x + w.w / 2, w.y); c.stroke(); });
          glint.forEach(g => { const o = .5 + .5 * sin(t * g.f + g.p); c.strokeStyle = '#fff0c8'; c.globalAlpha = .72 * o * o; c.lineWidth = .7 + (g.y - 14) * .013; const w = g.w * (.5 + .5 * o); c.beginPath(); c.moveTo(g.x - w / 2, g.y); c.lineTo(g.x + w / 2, g.y); c.stroke(); });
          c.globalAlpha = 1;
          const A = Math.min(72, hw - 44), cyc = (t / 34 + .12) % 1, back = cyc > .5, u = (cyc % .5) * 2, m = ss(.06, .9, u) * .5 + clamp((u - .06) / .84, 0, 1) * .5;
          const turn = ss(.94, 1, u), dir = (back ? -1 : 1) * cos(turn * Math.PI), x = mix(-A, A, back ? 1 - m : m), y = 48 + sin(t * 1.1) * .9, roll = sin(t * .9) * .035;
          const moving = 1 - ss(.86, .94, u), sx = Math.sign(dir || 1) * Math.max(.3, Math.abs(dir));
          d.shade(x, y + 6.5, 30 * Math.abs(sx), 7, .8);
          c.strokeStyle = '#f6e3b4'; c.lineWidth = .8;
          for (let i = 0; i < 4; i++) { const q = (t * .35 + i / 4) % 1; c.globalAlpha = .5 * (1 - q) * moving; c.beginPath(); c.moveTo(x - sx * (16 + q * 30), y + 8 + q * 4); c.lineTo(x - sx * (26 + q * 40), y + 9 + q * 5.5); c.stroke(); }
          for (let i = 0; i < 6; i++) { const yy = y + 12 + i * 3.4, w = (9 - i) * (.7 + .3 * sin(t * 2 + i * 1.7)); c.globalAlpha = .42 * (1 - i / 7); c.strokeStyle = '#ffd98c'; c.beginPath(); c.moveTo(x + 14 * sx - w / 2, yy); c.lineTo(x + 14 * sx + w / 2, yy); c.stroke(); }
          c.globalAlpha = 1;
          d.pic('boat', x, y - 5, 50, { sx, rot: roll });
          d.glow(x + 14.6 * sx, y - 13 + roll * 14, 17, .7);
        };
      }
    },

    /* two birds who keep looking at the wrong moment */
    relationships: {
      needs: ['bird_a_body', 'bird_a_head', 'bird_b_body', 'bird_b_head'],
      make() {
        /* 1 = looking across, -1 = looking away. They each look over, just after the other one has turned. */
        const A = [[0, 1], [2.3, -1], [6.2, 1], [8.4, -1], [11.5, 1]], B = [[0, -1], [2.7, 1], [5.7, -1], [8.8, 1], [11.1, -1]], LOOP = 12.4;
        const look = (K, t) => { t = ((t % LOOP) + LOOP) % LOOP; let v = K[K.length - 1][1]; for (const [at, to] of K) { if (t < at) break; v = mix(v, to, ss(at, at + .26, t)); } return v; };
        return (d, t, hw) => {
          d.moon();
          const c = d.c, X = Math.min(50, hw * .5), wire = x => 62 - 10 * (x / 170) ** 2 + sin(t * .8 + x * .01) * .5;
          c.lineCap = 'round'; [[24, 'rgb(74 63 44 / .5)', 1], [0, '#4a3f2c', 1.6]].forEach(([lower, s, w]) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); for (let x = -170; x <= 170; x += 10) c.lineTo(x, wire(x) + lower); c.stroke(); });
          const bird = (k, x, dir, v, hop) => {
            const y = wire(x) - hop, br = 1 + sin(t * 2.1 + x) * .012, nod = Math.sin((1 - Math.abs(v)) * Math.PI / 2);
            d.pic(`bird_${k}_body`, x + dir * -3, y - 18.6 * br, 54, { sx: dir, sy: br });
            d.pic(`bird_${k}_head`, x + dir * 8.4, y - 34.6 * br - nod * 1.2, 33.4, { sx: dir * Math.sign(v || 1) * Math.max(.34, Math.abs(v)), rot: dir * v * sin(t * .9 + x) * .035 });
          };
          const hop = at => { const u = ((t % LOOP) - at) / .5; return u > 0 && u < 1 ? sin(u * Math.PI) * 5 : 0; };
          bird('a', -X, 1, look(A, t), hop(4.3)); bird('b', X, -1, look(B, t), hop(7.3));
        };
      }
    },

    /* a ripple from something that happened a long time ago */
    trauma: {
      needs: ['lily', 'reeds'],
      make() {
        const C = [-3.3, 54.7], RX = 131, RY = 37.5, S = [-34, 58], pads = [[44, 47, 26, 1], [66, 62, 34, -1], [-78, 50, 24, -1], [12, 80, 30, 1]];
        const height = (x, y, t) => { const R = Math.hypot(x - S[0], (y - S[1]) * 3.1); return sin(R * .115 - t * 1.55) * Math.exp(-R / 130); };
        return (d, t) => {
          d.moon();
          const c = d.c;
          c.save(); c.beginPath(); c.ellipse(C[0], C[1], RX, RY, 0, 0, TAU); c.clip();
          /* the moon in the water: the reflection wobbles, the moon does not */
          for (let i = 0; i < 15; i++) { const v = (i + .5) / 15 * 2 - 1, y = 44 + v * 11.5, w = Math.sqrt(1 - v * v) * 19, o = height(0, y, t) * 3 + sin(t * 1.4 + i * 1.9) * 1.1 * (1 + v); c.globalAlpha = .62 - .12 * v; c.fillStyle = i % 2 ? '#fff0cb' : '#f7dfab'; c.beginPath(); c.ellipse(o, y, w, 1.02, 0, 0, TAU); c.fill(); }
          for (let w = 0; w < 6; w++) {
            const q = ((t * .072 + w / 6) % 1), R = 4 + q * 170, o = ss(0, .06, q) * Math.pow(1 - q, 1.1);
            c.lineWidth = 1.3 * (1 - q) + .6; c.globalAlpha = .55 * o; c.strokeStyle = '#fbe8bd'; c.beginPath(); c.ellipse(S[0], S[1], R, R / 3.1, 0, 0, TAU); c.stroke();
            c.globalAlpha = .26 * o; c.lineWidth *= 1.6; c.strokeStyle = '#33452f'; c.beginPath(); c.ellipse(S[0], S[1] + 1.4, R, R / 3.1, 0, 0, TAU); c.stroke();
          }
          c.globalAlpha = 1; c.restore();
          pads.forEach(([x, y, w, f]) => { const h = height(x, y, t), h2 = height(x + 6, y, t); d.pic('lily', x, y - h * 2.6, w, { sx: f, rot: (h - h2) * .5 }); });
          d.pic('reeds', -112, 106, 44, { ay: 1, skew: sin(t * .8) * .03 });
          d.pic('reeds', 120, 112, 54, { ay: 1, sx: -1, skew: sin(t * .8 + 1) * .03 });
        };
      }
    },

    /* a kite that climbs and dives */
    bipolar: {
      needs: ['kite', 'bow'],
      make() {
        const at = t => { const s = sin(t * .62) + .22 * sin(t * 1.24 + .6); return [66 + 19 * cos(t * .62 + .5) + 4 * sin(t * 1.9), -26 - s * 48 + sin(t * 2.3) * 2.2]; };
        return (d, t) => {
          const [x, y] = at(t), [x1, y1] = at(t + .12), c = d.c, vx = x1 - x, vy = y1 - y, rot = .32 + clamp(vx * .05 + vy * .06, -.6, 1.15);
          const post = [-74, 62];
          d.moon();
          /* post, and the string running up to the kite */
          c.lineCap = 'round'; c.strokeStyle = '#6f5231'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(post[0], post[1]); c.lineTo(post[0] - 1.4, 95); c.stroke();
          c.strokeStyle = '#a57d4b'; c.lineWidth = 1; c.beginPath(); c.moveTo(post[0] + 1.1, post[1]); c.lineTo(post[0] - .2, 93); c.stroke();
          const sag = 16 + 10 * ss(-60, 30, y);
          c.strokeStyle = 'rgb(255 244 214 / .85)'; c.lineWidth = .7; c.beginPath(); c.moveTo(post[0], post[1] + 3); c.quadraticCurveTo((post[0] + x) / 2 + 6, (post[1] + y) / 2 + sag, x - 2, y + 3); c.stroke();
          /* the tail follows where the kite has just been */
          const foot = [x - sin(rot) * 21, y + cos(rot) * 21], tail = [foot];
          for (let i = 1; i <= 26; i++) { const [px, py] = at(t - i * .055), k = i / 26; tail.push([foot[0] + (px - x) * .8 + sin(t * 3 - i * .42) * 4.4 * k - k * 13, foot[1] + (py - y) * .55 + k * 37 + cos(t * 2.6 - i * .4) * 2 * k]); }
          c.strokeStyle = '#a34d30'; c.lineWidth = 1.1; c.beginPath(); tail.forEach(p => c.lineTo(p[0], p[1])); c.stroke();
          [7, 13, 19, 25].forEach((i, n) => { const p = tail[i], q = tail[i - 1]; d.pic('bow', p[0], p[1], 10 - n * .8, { rot: Math.atan2(p[1] - q[1], p[0] - q[0]) + Math.PI / 2 }); });
          d.pic('kite', x, y, 31, { rot });
        };
      }
    },

    /* one tree, going through all of it */
    hormones: {
      needs: ['tree_summer', 'tree_fall', 'tree_bare', 'tree_spring', 'leaf1', 'leaf2'],
      make() {
        const r = seeded(5), N = ['tree_summer', 'tree_fall', 'tree_bare', 'tree_spring'], LOOP = 22;
        const drop = Array.from({ length: 30 }, (_, i) => ({ x: (r() - .5) * 84, y: r() * 52, p: r(), n: i % 2 ? 'leaf1' : 'leaf2', s: 5 + r() * 4, f: 1 + r() * 2 }));
        return (d, t, hw) => {
          d.moon();
          const u = ((t + 1) / LOOP) % 1, X = -Math.min(76, hw - 40), Y = 78, c = d.c;
          const near = (at, w) => { let q = Math.abs(u - at); q = Math.min(q, 1 - q); return 1 - ss(w * .5, w, q); };
          d.shade(X + 5, Y + 1, 46, 9, .75);
          const sway = { ay: .955, skew: sin(t * .9) * .012 };
          const full = [[0, 0, .2], [1, .27, .19], [3, .77, .2]].map(([i, at, w]) => [i, near(at, w)]), bare = clamp(2 - 2 * Math.max(...full.map(f => f[1])), 0, 1);
          if (bare) d.pic('tree_bare', X, Y, 128, { ...sway, alpha: bare });
          full.forEach(([i, o]) => { if (o > .003) d.pic(N[i], X, Y, 128, { ...sway, alpha: o }); });
          const fall = near(.38, .17), spring = near(.86, .13);
          drop.forEach(l => {
            const q = (l.p + t * .16) % 1, x = X + l.x + sin(t * l.f + l.p * 9) * 7 + q * 16, y = mix(Y - 100 + l.y, Y + 1, q * q * .4 + q * .6);
            if (fall > .01) d.pic(l.n, x, y, l.s, { rot: t * l.f + l.p * 9, sx: Math.max(.3, Math.abs(cos(t * l.f))), alpha: fall * ss(0, .1, q) * (1 - ss(.92, 1, q)) });
            else if (spring > .01) { c.globalAlpha = spring * .9 * ss(0, .1, q) * (1 - ss(.9, 1, q)); c.fillStyle = '#fbe3c4'; c.beginPath(); c.ellipse(x, y, 1.3, .9, t * l.f, 0, TAU); c.fill(); c.globalAlpha = 1; }
          });
        };
      }
    },

    /* a field where nobody has to match */
    lgbtq: {
      needs: [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'flower' + i),
      make() {
        const r = seeded(21), F = [], skyline = [[-160, 17], [-137, 21.7], [-92, 14.7], [-69, 16], [-35, 14.7], [-11, 12.3], [21, 7], [44, 8], [67, 7.3], [89, 0], [112, 1], [135, 5.3], [160, 8], [160, 110], [-160, 110]];
        /* two rows at the back, then the eight big ones; the middle of the field stays low so the moon has room */
        const row = (n, y, w, spread, jitter) => { for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * spread + (r() - .5) * jitter; F.push({ i: 1 + ((i * 3 + n) % 8), x, y: y + r() * 6, w: w * (.86 + r() * .28), p: r(), f: r() < .5 ? -1 : 1 }); } };
        row(19, 84, 22, 150, 9); row(13, 100, 33, 150, 9);
        [[-124, 3, 58], [-88, 1, 54], [-58, 6, 47], [-27, 4, 42], [8, 2, 40], [38, 5, 45], [70, 8, 54], [103, 7, 56], [136, 1, 58]].forEach(([x, i, w]) => F.push({ i, x, y: 124, w, p: r(), f: 1 }));
        return (d, t) => {
          d.moon(); d.over(c => skyline.forEach(p => c.lineTo(...p)));      // it goes down behind the hills at the end
          F.forEach(f => { const wind = sin(t * .85 - f.x * .018 + f.p * .8) * .055 + sin(t * 1.9 + f.p * 9) * .014; d.pic('flower' + f.i, f.x, f.y, f.w, { ay: .97, skew: wind, sx: f.f }); });
        };
      }
    }
  };

  /* ---------- drawing ---------- */
  const root = document.documentElement, still = root.classList.contains('still');
  let glow, shade, face, halo, shown;
  const light = l => (KM.own(l) ? pic(KM.art('glow', l)) : null);      // the new moon brings its own light
  const prepare = (moon, own) => {
    moon = KM.tone(moon); own = own && KM.tone(own);
    halo = KM.haloPicture(own);
    face = document.createElement('canvas'); face.width = face.height = 300; const x = face.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(moon, 0, 0, 300, 300);
    if (glow) return;
    glow = document.createElement('canvas'); glow.width = glow.height = 128; const g = glow.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, .95], [.2, .52], [.45, .2], [.72, .06], [1, 0]].forEach(([a, o]) => q.addColorStop(a, `rgb(255 238 196 / ${o})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    shade = document.createElement('canvas'); shade.width = shade.height = 64; const h = shade.getContext('2d'), p = h.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, .8], [.45, .6], [1, 0]].forEach(([a, o]) => p.addColorStop(a, `rgb(34 46 32 / ${o})`)); h.fillStyle = p; h.fillRect(0, 0, 64, 64);
  };

  const tiles = [...document.querySelectorAll('canvas[data-story]')].map(c => ({ c, x: c.getContext('2d', { alpha: false }), name: c.dataset.story, on: false, ready: false, away: false, up: 1 }));
  const size = tile => {
    const M = tile.near ? HIGH : MOON;
    const r = Math.min(devicePixelRatio || 1, 2), w = tile.c.clientWidth, h = tile.c.clientHeight, W = Math.round(w * r), H = Math.round(h * r);
    if (tile.c.width !== W || tile.c.height !== H) { tile.c.width = W; tile.c.height = H; }
    tile.k = h * r / 220; tile.hw = Math.min(160, w / h * 110);
    const s = tile.c.parentNode.querySelector('.slot-tile');
    if (s) { s.style.width = 2 * M.r * h / 220 + 'px'; s.style.left = tile.c.offsetLeft + w / 2 + M.x * h / 220 + 'px'; s.style.top = tile.c.offsetTop + h / 2 + M.y * h / 220 + 'px'; }
  };
  const pen = tile => {
    const c = tile.x, get = tile.pics, near = tile.near, M = near ? HIGH : MOON;
    return {
      c, near,
      /* where the moon is, in the units of the scene */
      m: near ? { x: near.x + M.x / near.zoom, y: near.y + M.y / near.zoom, r: M.r / near.zoom } : M,
      /* a picture, `w` units wide, standing on x,y at the point ax,ay (0 to 1). cut = only this part of it: x, y, width and height, each from 0 to 1 */
      pic(name, x, y, w, o = {}) {
        const i = get[name], [cx, cy, cw, ch] = (o.cut || [0, 0, 1, 1]).map((v, k) => v * (k % 2 ? i.height : i.width)), h = w * ch / cw, { ax = .5, ay = .5, rot = 0, sx = 1, sy = 1, skew = 0, alpha = 1 } = o;
        c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (skew) c.transform(1, 0, -skew, 1, 0, 0); if (sx !== 1 || sy !== 1) c.scale(sx, sy);
        if (alpha !== 1) c.globalAlpha = alpha;
        c.drawImage(i, cx, cy, cw, ch, -w * ax, -h * ay, w, h); c.restore();
      },
      glow(x, y, r, a) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a; c.drawImage(glow, x - r, y - r, r * 2, r * 2); c.restore(); },
      shade(x, y, rx, ry, a) { c.globalAlpha = a; c.drawImage(shade, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; },
      moon(g = .9) {
        if (tile.away) return;                 // it has set
        const R = M.r * KM.HALO, y = M.y + (tile.low || 0) * M.r * 2 + RISE.from * (1 - tile.up);
        c.save(); tile.stand(false);
        c.globalAlpha = g; c.drawImage(halo, M.x - R, y - R, R * 2, R * 2); c.globalAlpha = 1;
        c.drawImage(face, M.x - M.r, y - M.r, M.r * 2, M.r * 2); c.restore();
      },
      /* the background once more, in front of what is drawn already, but only inside this path */
      over(path) { c.save(); c.beginPath(); path(c); c.clip(); tile.stand(false); tile.back(); c.restore(); }
    };
  };
  const draw = (tile, t) => {
    if (!tile.ready) return;
    const { x, c, k, near } = tile;
    tile.stand = close => { x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); if (close && near) { x.scale(near.zoom, near.zoom); x.translate(-near.x, -near.y); } };
    tile.back = () => { const wide = 110 * tile.pics.bg.width / tile.pics.bg.height; x.drawImage(tile.pics.bg, -wide, -110, wide * 2, 220); };
    tile.stand(false); tile.back(); tile.stand(true);
    tile.f(tile.d, t, tile.hw);
  };
  const START = { adhd: 13, transition: 5, relationships: 3.6, hormones: 5.4, bipolar: 2, anxiety: 4 }, OWN = { adhd: 6.4, bipolar: .6 };
  const fresh = l => (l === 'new' ? KM.carrying : null);
  const clock = tile => ((fresh(shown) && OWN[tile.name]) || START[tile.name] || 4) + (tile.now || 0);
  /* everything one scene needs in one set of pictures. Hands back a function that puts it in the tile */
  const which = () => root.dataset.scenes || '';      // '' (wide) or 'close'
  const fetchFor = (tile, look, far) => {
    const S = (fresh(look) || scenes)[tile.name], near = fresh(look) && far === 'close' ? S.close : null;
    const from = n => (near ? `assets/img/new/close/${n}.webp` : fresh(look) ? `assets/img/new/small/${n}.webp` : n);
    const names = [near ? from('bg-' + tile.name) : KM.art('small/bg-' + tile.name, look), ...S.needs.map(from)];
    return Promise.all(names.map(pic)).then(([bg, ...rest]) => () => {
      tile.pics = { bg: KM.tone(bg) }; S.needs.forEach((n, i) => { tile.pics[n] = KM.tone(rest[i]); });
      tile.near = near; tile.f = S.make(near); tile.d = pen(tile); tile.ready = true;
      tile.said = tile.said || tile.c.getAttribute('aria-label'); tile.c.setAttribute('aria-label', S.say || tile.said);
    });
  };
  const load = tile => {
    if (tile.loading) return; tile.loading = true;
    const look = KM.look(), far = which();
    Promise.all([pic(KM.art('moon', look)), light(look), fetchFor(tile, look, far)]).then(([moon, own, put]) => {
      if (look !== KM.look() || far !== which()) { tile.loading = false; return load(tile); }      // another set was picked meanwhile
      if (!face || shown !== look) { prepare(moon, own); shown = look; }
      put(); size(tile); draw(tile, clock(tile)); tile.c.classList.add('is-in');
    }).catch(() => tile.c.classList.add('is-in'));
  };

  const all = () => tiles.forEach(t => { size(t); draw(t, clock(t)); });
  let raf = 0, last = 0, turn = 0;      // turn = when the next moon may start to come up
  const loop = now => {
    raf = 0;
    if (now - last > 30) {
      const dt = Math.min(80, now - last) / 1000; last = now;
      tiles.forEach(t => {
        if (!t.on) return;
        t.now = (t.now || 0) + dt;
        if (t.start) { const k = clamp((now - t.start) / RISE.takes, 0, 1); t.up = 1 - Math.pow(1 - k, 3); if (k === 1) t.start = 0; }
        draw(t, clock(t));
      });
    }
    if (tiles.some(t => t.on)) raf = requestAnimationFrame(loop);
  };
  /* the last moon goes down behind the hills of its picture: js/moon.js says how far, in moons */
  const moon = (slot, here, low = 0) => { const t = tiles.find(t => t.c.parentNode === slot.parentNode); if (t && (t.away === here || (t.low || 0) !== low)) { t.away = !here; t.low = low; draw(t, clock(t)); } };
  /* another set of pictures: fetches the ones for the scenes that are on the page, and hands back a function that shows them */
  const change = (look, far = which()) => {
    const on = tiles.filter(t => t.ready);
    return Promise.all([pic(KM.art('moon', look)), light(look), ...on.map(t => fetchFor(t, look, far))]).then(([moon, own, ...puts]) => () => { prepare(moon, own); shown = look; puts.forEach(f => f()); all(); });
  };
  KM.scenes = { resize: all, tiles, draw, moon, change };
  all();

  /* fetch the pictures a little before they are needed */
  const soon = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { load(tiles.find(t => t.c === e.target)); soon.unobserve(e.target); } }), { rootMargin: '1400px 0px' });
  tiles.forEach(t => soon.observe(t.c));
  if (still) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => { tiles.find(t => t.c === e.target).on = e.isIntersecting; });
    if (!raf && tiles.some(t => t.on)) raf = requestAnimationFrame(loop);
  });
  tiles.forEach(t => io.observe(t.c));
  /* each moon waits a little lower until half of its picture is in the window, and again when the picture has gone back down out of it */
  tiles.forEach(t => { t.up = 0; });
  const half = new IntersectionObserver(es => es.forEach(e => {
    const t = tiles.find(t => t.c === e.target), now = performance.now();
    if (e.intersectionRatio >= .5) { if (!t.up && !t.start) { t.start = Math.max(now, turn); turn = t.start + RISE.apart; } }
    else if (!e.isIntersecting && e.boundingClientRect.top > 0) t.up = t.start = 0;
  }), { threshold: [0, .5] });
  tiles.forEach(t => half.observe(t.c));
})();
