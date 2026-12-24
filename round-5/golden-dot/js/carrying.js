/* The nine scenes of "What you might be carrying" in the new set of pictures. Each one is a picture from Midjourney with one
   thing lifted out of it by source/carrying.py, so that it can move: the leaves, the cloud, the car, the boat, the birds, the
   kite, the tree, the meadow. js/scenes.js has the same scenes for the other sets, draws these, and explains the pen (d).

   Places are in pixels of the pictures (1344 x 896), and px() turns them into the units of js/scenes.js. */
(function () {
  'use strict';
  const KM = window.KM, TAU = Math.PI * 2, K = 330 / 1344, { sin, cos } = Math;
  const px = (x, y) => [(x - 672) * K, (y - 448) * K];
  const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LEAF = 44, KINDS = 12;      // leaves.webp is a row of twelve leaves
  /* a piece that was cut from `box` in its picture, put back `dx, dy` pixels away. It turns, grows and flips around the point `on` */
  const put = (d, name, box, on, dx = 0, dy = 0, o = {}) => {
    const w = box[2] - box[0], h = box[3] - box[1], s = o.size || 1, [x, y] = px(on[0] + dx, on[1] + dy);
    d.pic(name, x, y, w * K * s, { ...o, ax: (on[0] - box[0]) / w, ay: (on[1] - box[1]) / h });
  };
  const leaf = (d, kind, x, y, w, o) => d.pic('leaves', x, y, w, { ...o, cut: [kind * LEAF, 0, LEAF, LEAF] });

  KM.carrying = {

    /* leaves blown off the hill, around and around the moon */
    anxiety: {
      say: 'Fall leaves blowing off a hill and whirling around a full moon.',
      needs: ['leaves'],
      make() {
        const r = seeded(7), L = Array.from({ length: 64 }, (_, i) => ({
          n: i % KINDS, a: r() * TAU, d: 26 + Math.pow(r(), .8) * 92, v: .5 + r() * .55, w: 5.2 + r() * r() * 8.5,
          f: 2.2 + r() * 3, p: r() * TAU, spin: (r() - .5) * 3, fl: 1.2 + r() * 2.2
        }));
        return (d, t) => {
          const at = L.map(l => {
            const surge = 1 - .16 * Math.pow(Math.max(0, sin(t * .8 + l.p * .15)), 4), a = l.a + t * l.v + .5 * sin(t * .8 + l.p * .1), z = sin(a);
            const x = cos(a) * l.d * 1.24 * surge;
            return { l, z, x: x - 12 + sin(t * l.f + l.p) * 4, y: -8 + z * l.d * .4 * surge + x * .22 + cos(t * l.f * .8 + l.p) * 4 };      // it leans the way the hill does
          }).sort((a, b) => a.z - b.z);
          const one = o => leaf(d, o.l.n, o.x, o.y, o.l.w * (1 + o.z * .32), { rot: o.l.p + t * o.l.spin, sx: mix(.3, 1, Math.abs(cos(t * o.l.fl + o.l.p))) * (o.z > 0 ? 1 : -1), alpha: o.z < 0 ? .78 : 1 });
          at.filter(o => o.z < 0).forEach(one);
          d.moon();
          at.filter(o => o.z >= 0).forEach(one);
        };
      }
    },

    /* a small cloud that keeps sinking under its own weight */
    depression: {
      say: 'A small, heavy cloud sinking over a hill, with light rain, under a full moon.',
      needs: ['cloud'],
      make() {
        const r = seeded(3), rain = Array.from({ length: 40 }, () => ({ x: (r() - .5) * 54, p: r(), v: .55 + r() * .3, l: 4 + r() * 6, o: .2 + r() * .3, end: r() }));
        return (d, t) => {
          const k = .5 - .5 * cos(t * .42), low = k * k * (3 - 2 * k), dx = sin(t * .17) * 34, dy = mix(-34, 14, low), c = d.c;
          d.moon(.7);
          const [gx, gy] = px(735 + dx * 1.1, 704), [x, y] = px(677 + dx, 650 + dy);
          c.fillStyle = `rgb(12 24 17 / ${mix(.34, .66, low)})`; c.beginPath(); c.ellipse(gx, gy, mix(50, 44, low), mix(3.1, 2.5, low), 0, 0, TAU); c.fill();
          c.lineCap = 'round'; c.lineWidth = .45; c.strokeStyle = '#e9dcc6';
          rain.forEach(p => {
            const q = (p.p + t * p.v) % 1, to = mix(gy - 4, gy + 3, p.end), yy = mix(y - 3, to, q);
            c.globalAlpha = p.o * ss(0, .1, q) * (1 - ss(.85, 1, q)); c.beginPath(); c.moveTo(x + p.x, yy); c.lineTo(x + p.x, Math.min(to, yy + p.l)); c.stroke();
          });
          c.globalAlpha = 1;
          put(d, 'cloud', [520, 548, 834, 664], [677, 655], dx, dy, { size: 1.2, sy: mix(1.02, .97, low) });
        };
      }
    },

    /* a brain that takes the scenic route */
    adhd: {
      say: 'A car with its headlights on, taking the long way around the hills at night.',
      needs: ['car', 'beam'],
      make() {
        /* the road in the picture: x, y, size */
        const R = [[1450, 940, 1.7], [1344, 896, 1.5], [1121, 843, 1.2], [1010, 818, 1.08], [920, 801, 1], [800, 785, .86], [700, 771, .75], [600, 757, .63], [540, 744, .55], [492, 731, .48], [462, 719, .43]];
        const P = []; { const p = [R[0], ...R, R[R.length - 1]];
          for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < 30; k++) { const u = k / 30; P.push([0, 1, 2].map(a => .5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * u + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * u * u + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * u * u * u))); } }
        const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], (P[i][1] - P[i - 1][1]) * 2) / P[i][2]);      // far away the car covers less of the picture
        const end = T[T.length - 1], where = q => { const s = q * end; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; T[m] <= s ? a = m : b = m; } const u = (s - T[a]) / (T[b] - T[a] || 1); return P[a].map((v, i) => mix(v, P[b][i], u)); };
        return (d, t) => {
          d.moon();
          const q = (t / 20) % 1 * 1.14, dawdle = q + .017 * sin(q * TAU * 4);                          // darts ahead, slows down, darts ahead
          if (q > 1.01) return;                                                                          // and then the road is empty for a moment
          const [x, y, s] = where(clamp(dawdle, 0, 1)), far = ss(466, 556, x), hop = Math.abs(sin(t * 9)) * .7 * s;
          const o = { size: s, alpha: ss(0, .6, far) }, lean = mix(.05, 0, ss(900, 1200, x));
          d.c.globalCompositeOperation = 'lighter';
          put(d, 'beam', [590, 660, 1090, 832], [920, 801], x - 920, y - 801, { ...o, alpha: far * (.94 + .06 * sin(t * 23)) });
          d.c.globalCompositeOperation = 'source-over';
          put(d, 'car', [872, 758, 968, 808], [920, 801], x - 920, y - 801 - hop, { ...o, rot: lean * (1 - far) });
        };
      }
    },

    /* between one shore and the next */
    transition: {
      say: 'A small rowing boat with a lit lantern, drifting between two shores.',
      needs: ['boat'],
      make() {
        const r = seeded(9), W = Array.from({ length: 46 }, () => { const q = r(); return { x: mix(-1, 1, r()) * mix(52, 100, q) - 8, y: mix(38, 106, q), w: 3 + r() * 5 + q * 8, p: r() * TAU, f: .8 + r() * 1.3 }; });
        return (d, t) => {
          d.moon();
          const c = d.c, x = sin(t * TAU / 46) * 82 - 6, y = sin(t * 1.05) * 1.7, roll = sin(t * .8) * .012, [bx, by] = px(680 + x, 731);
          c.lineCap = 'round'; c.strokeStyle = '#a9c0c2';
          W.forEach(w => { const o = .5 + .5 * sin(t * w.f + w.p); c.globalAlpha = .2 * o * o; c.lineWidth = .5; const u = w.x + sin(t * .3 + w.p) * 4; c.beginPath(); c.moveTo(u - w.w / 2 * o, w.y); c.lineTo(u + w.w / 2 * o, w.y); c.stroke(); });
          /* the water it pushes aside */
          const way = Math.sign(cos(t * TAU / 46)), go = Math.abs(cos(t * TAU / 46));
          for (let i = 0; i < 4; i++) { const q = (t * .22 + i / 4) % 1; c.globalAlpha = .34 * go * (1 - q) * ss(0, .15, q); c.lineWidth = .55; c.beginPath(); c.moveTo(bx - way * (34 + q * 16), by + 1 + q * 5); c.lineTo(bx - way * (42 + q * 24), by + 1.6 + q * 6); c.stroke(); }
          c.globalAlpha = 1;
          put(d, 'boat', [494, 640, 822, 804], [680, 731], x, y, { rot: roll });
          const [lx, ly] = px(616 + x, 669 + y); d.glow(lx, ly - roll * 16, 15, .5 + .07 * sin(t * 7) + .05 * sin(t * 11.3));
          const [mx, my] = px(616 + x, 782); d.glow(mx, my, 8, .22 + .08 * sin(t * 2.3));
        };
      }
    },

    /* two birds who keep looking at the wrong moment */
    relationships: {
      say: 'Two birds on a wire who keep looking over just as the other one turns away.',
      needs: ['bird_a', 'bird_b'],
      make() {
        /* 1 = looking across, -1 = looking away. They each look over, just after the other one has turned. */
        const A = [[0, 1], [2.3, -1], [6.2, 1], [8.4, -1], [11.5, 1]], B = [[0, -1], [2.7, 1], [5.7, -1], [8.8, 1], [11.1, -1]], LOOP = 12.4;
        const look = (S, t) => { t = ((t % LOOP) + LOOP) % LOOP; let v = S[S.length - 1][1]; for (const [at, to] of S) { if (t < at) break; v = mix(v, to, ss(at, at + .22, t)); } return v; };
        return (d, t) => {
          d.moon();
          const bird = (name, box, on, v, x) => {
            const turn = 1 - Math.abs(v);
            put(d, name, box, on, 0, turn * -3, { sx: Math.sign(v || 1) * Math.max(.5, Math.abs(v)), sy: 1 + sin(t * 2.1 + x) * .014 + turn * .04 });
          };
          bird('bird_a', [338, 592, 386, 646], [361, 640], look(A, t), 0); bird('bird_b', [952, 545, 996, 590], [973, 585], look(B, t), 2);
        };
      }
    },

    /* a ripple from something that happened a long time ago */
    trauma: {
      say: 'Ripples spreading across a pond long after something was dropped in.',
      needs: [],
      make() {
        const r = seeded(5), glint = Array.from({ length: 30 }, () => { const q = r(); return { x: (r() - .5) * mix(90, 150, q) + 4, y: mix(72, 100, q), w: 2 + r() * 5 + q * 5, p: r() * TAU, f: .8 + r() * 1.4 }; });
        return (d, t) => {
          d.moon();
          const c = d.c, [x, y] = px(671, 750), FLAT = .138;
          c.lineCap = 'round'; c.strokeStyle = '#bfe3cd';
          glint.forEach(g => { const o = .5 + .5 * sin(t * g.f + g.p); c.globalAlpha = .22 * o * o; c.lineWidth = .5; c.beginPath(); c.moveTo(g.x - g.w / 2 * o, g.y); c.lineTo(g.x + g.w / 2 * o, g.y); c.stroke(); });
          for (let w = 0; w < 9; w++) {
            const q = (t * .06 + w / 9) % 1, R = 2 + q * 50, o = ss(0, .08, q) * Math.pow(1 - q, .9);
            c.lineWidth = mix(.9, .55, q);
            c.globalAlpha = .7 * o; c.strokeStyle = '#a5dcbd'; c.beginPath(); c.ellipse(x, y, R, R * FLAT, 0, 0, TAU); c.stroke();
            c.globalAlpha = .6 * o; c.strokeStyle = '#123a30'; c.beginPath(); c.ellipse(x, y + .75, R, R * FLAT, 0, 0, TAU); c.stroke();
          }
          c.globalAlpha = 1;
        };
      }
    },

    /* a kite that climbs and dives */
    bipolar: {
      say: 'A red kite climbing and diving on its string, over a hill.',
      needs: ['kite'],
      make() {
        const at = t => { const s = sin(t * .62) + .22 * sin(t * 1.24 + .6); return [-58 + 17 * cos(t * .62 + .5) + 3.5 * sin(t * 1.9), -26 - s * 36 + sin(t * 2.3) * 1.6]; };
        const END = px(1096, 731);
        return (d, t) => {
          const [x, y] = at(t), [x1, y1] = at(t + .12), c = d.c, rot = clamp((y1 - y) * .1 + (x1 - x) * .04, -.5, .85), turn = (u, v) => [x + (u * cos(rot) - v * sin(rot)), y + (u * sin(rot) + v * cos(rot))];
          d.moon();
          c.lineCap = c.lineJoin = 'round';
          const sag = 8 + 7 * ss(-50, 10, y);
          c.strokeStyle = 'rgb(247 222 190 / .5)'; c.lineWidth = .42; c.beginPath(); c.moveTo(x + 2, y + 1); c.quadraticCurveTo(mix(x, END[0], .5), mix(y, END[1], .5) + sag, END[0], END[1]); c.stroke();
          /* the tail follows where the kite has just been */
          const foot = turn(-7.1, 4.4), tail = [foot];
          for (let i = 1; i <= 26; i++) { const [ox, oy] = at(t - i * .05), k = i / 26; tail.push([foot[0] + (ox - x) * .7 - k * 21, foot[1] + (oy - y) * .6 + k * 5 + sin(t * 3 - i * .4) * 2.6 * k]); }
          for (let i = 1; i < tail.length; i++) { c.strokeStyle = sin(t * 3 - i * .4) > .2 ? '#e2654f' : '#bd4a3c'; c.lineWidth = mix(1.5, .7, i / 26); c.beginPath(); c.moveTo(...tail[i - 1]); c.lineTo(...tail[i]); c.stroke(); }
          put(d, 'kite', [400, 242, 482, 298], [441, 270], x / K - (441 - 672), y / K - (270 - 448), { rot });
        };
      }
    },

    /* one tree, in spring and in fall at once */
    hormones: {
      say: 'One tree on a hill, half in spring blossom and half in fall colors, losing its leaves to the wind.',
      needs: ['tree', 'leaves'],
      make() {
        const r = seeded(5), drop = Array.from({ length: 34 }, (_, i) => ({ fall: i % 3 > 0, x: r(), y: r(), p: r(), n: (r() * KINDS) | 0, s: 2 + r() * 1.9, f: 1 + r() * 2, far: r() }));
        return (d, t) => {
          d.moon();
          const c = d.c;
          put(d, 'tree', [806, 384, 1140, 672], [956, 657], 0, 0, { skew: sin(t * .9) * .011 + sin(t * 2.1) * .003 });
          drop.forEach(l => {
            const q = (l.p + t * (.085 + l.far * .04)) % 1, blow = q * q * mix(20, 74, l.far) + sin(t * l.f + l.p * 9) * 2.4 * q;
            const [x, y] = px(l.fall ? mix(955, 1080, l.x) : mix(850, 960, l.x), mix(430, 590, l.y)), to = px(0, mix(664, 716, l.far))[1], yy = mix(y, to, q * q * .5 + q * .5), a = ss(0, .08, q) * (1 - ss(.94, 1, q));
            if (l.fall) leaf(d, l.n, x + blow, yy, l.s, { rot: t * l.f + l.p * 9, sx: Math.max(.3, Math.abs(cos(t * l.f))), alpha: a });
            else { c.globalAlpha = a * .95; c.fillStyle = '#f3b5a9'; c.beginPath(); c.ellipse(x + blow, yy, .85, .55, t * l.f, 0, TAU); c.fill(); c.globalAlpha = 1; }
          });
        };
      }
    },

    /* a field where nobody has to match */
    lgbtq: {
      say: 'A field of many different wildflowers, all moving in the same wind, under a full moon.',
      needs: ['meadow'],
      make() {
        const N = 48, w = 1344 / N, [, foot] = px(0, 896);
        return (d, t) => {
          d.moon();
          for (let i = 0; i < N; i++) {      // narrow strips that lean with the wind, the tips the most
            const x = px(i * w, 0)[0], wind = sin(t * .85 - x * .021) * .013 + sin(t * 1.7 - x * .05 + 1) * .004;
            d.pic('meadow', x, foot, (w + 1.5) * K, { cut: [i * w, 0, Math.min(w + 1.5, 1344 - i * w), 376], ax: 0, ay: 1, skew: wind });
          }
        };
      }
    }
  };
})();
