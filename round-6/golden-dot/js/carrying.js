/* The nine scenes of "What you might be carrying" in the new set of pictures. Each one is a picture from Midjourney with one
   thing lifted out of it by source/carrying.py, so that it can move: the leaves, the cloud, the car, the boat, the birds, the
   kite, the tree, the meadow. js/scenes.js has the same scenes for the other sets, draws these, and explains the pen (d).

   Every scene can also come closer: `close` is the part of its picture that is left then. The pieces are the same ones, only
   sharper (source/closer.py). make() is told if it is the close one, because some things also grow or move less there.

   Places are in pixels of the pictures (1344 x 896), and px() turns them into the units of js/scenes.js. */
(function () {
  'use strict';
  const KM = window.KM, TAU = Math.PI * 2, K = 330 / 1344, { sin, cos } = Math;
  const px = (x, y) => [(x - 672) * K, (y - 448) * K];
  const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const KINDS = 12;      // leaves.webp is a row of twelve leaves
  /* where the pieces were cut from their pictures: for the wide scenes, and for the close ones */
  const CUT = {
    cloud: [[520, 548, 834, 664], [512, 540, 842, 672]], car: [[872, 758, 968, 808], [864, 750, 976, 816]], beam: [[590, 660, 1090, 832], [590, 660, 1090, 832]],
    boat: [[494, 640, 822, 804], [486, 632, 830, 812]], bird_a: [[338, 592, 386, 646], [330, 584, 394, 668]], bird_b: [[952, 545, 996, 590], [944, 538, 1004, 614]],
    kite: [[400, 242, 482, 298], [392, 234, 490, 306]], tree: [[806, 384, 1140, 672], [806, 384, 1140, 672]]
  };
  /* a piece, put back `dx, dy` pixels away from its old place. It turns, grows and flips around the point `on` */
  const put = (d, name, on, dx = 0, dy = 0, o = {}) => {
    const box = CUT[name][d.near ? 1 : 0], w = box[2] - box[0], h = box[3] - box[1], s = o.size || 1, [x, y] = px(on[0] + dx, on[1] + dy);
    d.pic(name, x, y, w * K * s, { ...o, ax: (on[0] - box[0]) / w, ay: (on[1] - box[1]) / h });
  };
  const leaf = (d, kind, x, y, w, o) => d.pic('leaves', x, y, w, { ...o, cut: [kind / KINDS, 0, 1 / KINDS, 1] });
  const part = (x0, y0, x1, y1) => { const [x, y] = px((x0 + x1) / 2, (y0 + y1) / 2); return { zoom: 896 / (y1 - y0), x, y }; };

  KM.carrying = {

    /* leaves blown off the hill, around and around the moon */
    anxiety: {
      say: 'Fall leaves blowing off a hill and whirling around a full moon.',
      needs: ['leaves'],
      close: part(100, 280, 940, 840),
      make(near) {
        const wide = near ? .66 : 1, big = near ? 1.5 : 1;
        const r = seeded(7), L = Array.from({ length: near ? 44 : 64 }, (_, i) => ({
          n: i % KINDS, a: r() * TAU, d: (26 + Math.pow(r(), .8) * 92) * wide, v: .5 + r() * .55, w: (5.2 + r() * r() * 8.5) * big,
          f: 2.2 + r() * 3, p: r() * TAU, spin: (r() - .5) * 3, fl: 1.2 + r() * 2.2
        }));
        return (d, t) => {
          const at = L.map(l => {
            const surge = 1 - .16 * Math.pow(Math.max(0, sin(t * .8 + l.p * .15)), 4), a = l.a + t * l.v + .5 * sin(t * .8 + l.p * .1), z = sin(a);
            const x = cos(a) * l.d * 1.24 * surge;
            return { l, z, x: d.m.x + x - 12 * wide + sin(t * l.f + l.p) * 4, y: d.m.y + 26 * wide + z * l.d * .4 * surge + x * .22 + cos(t * l.f * .8 + l.p) * 4 };      // it leans the way the hill does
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
      close: part(372, 370, 983, 777),
      make(near) {
        const size = near ? 1 : 1.2;
        const r = seeded(3), rain = Array.from({ length: 40 }, () => ({ x: (r() - .5) * 54, p: r(), v: .55 + r() * .3, l: 4 + r() * 6, o: .2 + r() * .3, end: r() }));
        return (d, t) => {
          const k = .5 - .5 * cos(t * .42), low = k * k * (3 - 2 * k), dx = sin(t * .17) * (near ? 22 : 34), dy = mix(near ? -16 : -34, 14, low), c = d.c;
          d.moon(.7);
          const [gx, gy] = px(735 + dx * 1.1, 704), [x, y] = px(677 + dx, 650 + dy);
          if (near) { c.save(); c.translate(gx - 8, gy); c.scale(mix(52, 46, low), mix(6, 5, low)); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1), a = mix(.4, .72, low); [[0, 1], [.55, .8], [.8, .3], [1, 0]].forEach(([at, o]) => g.addColorStop(at, `rgb(12 24 17 / ${a * o})`)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
          else { c.fillStyle = `rgb(12 24 17 / ${mix(.34, .66, low)})`; c.beginPath(); c.ellipse(gx, gy, mix(50, 44, low), mix(3.1, 2.5, low), 0, 0, TAU); c.fill(); }
          c.lineCap = 'round'; c.lineWidth = .45; c.strokeStyle = '#e9dcc6';
          rain.forEach(p => {
            const q = (p.p + t * p.v) % 1, to = mix(gy - 4, gy + 3, p.end), yy = mix(y - 3, to, q);
            c.globalAlpha = p.o * ss(0, .1, q) * (1 - ss(.85, 1, q)); c.beginPath(); c.moveTo(x + p.x, yy); c.lineTo(x + p.x, Math.min(to, yy + p.l)); c.stroke();
          });
          c.globalAlpha = 1;
          put(d, 'cloud', [677, 655], dx, dy, { size, sy: mix(1.02, .97, low) });
        };
      }
    },

    /* a brain that takes the scenic route */
    adhd: {
      say: 'A car with its headlights on, taking the long way around the hills at night.',
      needs: ['car', 'beam'],
      close: part(312, 299, 1208, 896),
      make(near) {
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
          const o = { size: s * (near ? mix(1.1, 1.6, ss(500, 900, x)) : 1), alpha: ss(0, .6, far) }, lean = mix(.05, 0, ss(900, 1200, x));
          d.c.globalCompositeOperation = 'lighter';
          put(d, 'beam', [920, 801], x - 920, y - 801, { ...o, alpha: far * (.94 + .06 * sin(t * 23)) });
          d.c.globalCompositeOperation = 'source-over';
          put(d, 'car', [920, 801], x - 920, y - 801 - hop, { ...o, rot: lean * (1 - far) });
        };
      }
    },

    /* between one shore and the next */
    transition: {
      say: 'A small rowing boat with a lit lantern, drifting between two shores.',
      needs: ['boat'],
      close: part(306, 296, 1074, 808),
      make(near) {
        const size = near ? 1.28 : 1, far = near ? 34 : 82, on = near ? 717 : 731;      // on = how high up it lies in the picture
        const r = seeded(9), W = Array.from({ length: 46 }, () => { const q = r(); return { x: mix(-1, 1, r()) * mix(52, 100, q) - 8, y: mix(38, 106, q), w: 3 + r() * 5 + q * 8, p: r() * TAU, f: .8 + r() * 1.3 }; });
        return (d, t) => {
          d.moon();
          const c = d.c, x = sin(t * TAU / 46) * far - 6, y = sin(t * 1.05) * 1.7, roll = sin(t * .8) * .012, [bx, by] = px(680 + x, on);
          c.lineCap = 'round'; c.strokeStyle = '#a9c0c2';
          W.forEach(w => { const o = .5 + .5 * sin(t * w.f + w.p); c.globalAlpha = .2 * o * o; c.lineWidth = .5; const u = w.x + sin(t * .3 + w.p) * 4; c.beginPath(); c.moveTo(u - w.w / 2 * o, w.y); c.lineTo(u + w.w / 2 * o, w.y); c.stroke(); });
          /* the water it pushes aside */
          const way = Math.sign(cos(t * TAU / 46)), go = Math.abs(cos(t * TAU / 46));
          for (let i = 0; i < 4; i++) { const q = (t * .22 + i / 4) % 1; c.globalAlpha = .34 * go * (1 - q) * ss(0, .15, q); c.lineWidth = .55; c.beginPath(); c.moveTo(bx - way * (34 + q * 16) * size, by + 1 + q * 5); c.lineTo(bx - way * (42 + q * 24) * size, by + 1.6 + q * 6); c.stroke(); }
          c.globalAlpha = 1;
          put(d, 'boat', [680, 731], x, on - 731 + y, { rot: roll, size });
          const [lx, ly] = px(680 - 64 * size + x, on - 62 * size + y); d.glow(lx, ly - roll * 16, 15 * size, .5 + .07 * sin(t * 7) + .05 * sin(t * 11.3));
          const [mx, my] = px(680 - 64 * size + x, on + 51 * size); d.glow(mx, my, 8 * size, .22 + .08 * sin(t * 2.3));
        };
      }
    },

    /* two birds who keep looking at the wrong moment */
    relationships: {
      say: 'Two birds on a wire who keep looking over just as the other one turns away.',
      needs: ['bird_a', 'bird_b'],
      close: part(336, 336, 1008, 784),
      make(near) {
        const wire = x => 676.1 - .0941 * x, size = near ? 2.6 : 1;
        /* 1 = looking across, -1 = looking away. They each look over, just after the other one has turned. */
        const A = [[0, 1], [2.3, -1], [6.2, 1], [8.4, -1], [11.5, 1]], B = [[0, -1], [2.7, 1], [5.7, -1], [8.8, 1], [11.1, -1]], LOOP = 12.4;
        const look = (S, t) => { t = ((t % LOOP) + LOOP) % LOOP; let v = S[S.length - 1][1]; for (const [at, to] of S) { if (t < at) break; v = mix(v, to, ss(at, at + .22, t)); } return v; };
        return (d, t) => {
          d.moon();
          const bird = (name, on, v, x, to) => {      // to = its place on the wire in the close scene, where the two sit side by side
            const turn = 1 - Math.abs(v), dx = near ? to - on[0] : 0, dy = near ? wire(to) + 1 - on[1] : 0;
            put(d, name, on, dx, dy + turn * -3, { size: size * (near && x ? 1.14 : 1), sx: Math.sign(v || 1) * Math.max(.5, Math.abs(v)), sy: 1 + sin(t * 2.1 + x) * .014 + turn * .04 });
            if (near) d.over(c => [[-16, -.4], [16, -.4], [16, 6], [-16, 6]].forEach(([u, w], i) => c[i ? 'lineTo' : 'moveTo'](...px(to + u, wire(to + u) + w))));      // the tail hangs down behind the wire
          };
          bird('bird_a', near ? [361, 642.5] : [361, 640], look(A, t), 0, 556); bird('bird_b', near ? [973, 586] : [973, 585], look(B, t), 2, 794);
        };
      }
    },

    /* a ripple from something that happened a long time ago */
    trauma: {
      say: 'Ripples spreading across a pond long after something was dropped in.',
      needs: [],
      close: part(295, 362, 1085, 889),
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
      close: part(12, 232, 1007, 896),
      make(near) {
        const size = near ? 2.4 : 1, [mx, my, wide, high] = near ? [-76, 14, 14, 30] : [-58, -26, 17, 36];
        const at = t => { const s = sin(t * .62) + .22 * sin(t * 1.24 + .6); return [mx + wide * cos(t * .62 + .5) + 3.5 * sin(t * 1.9), my - s * high + sin(t * 2.3) * 1.6]; };
        const END = px(1096, 731);
        return (d, t) => {
          const [x, y] = at(t), [x1, y1] = at(t + .12), c = d.c, rot = clamp((y1 - y) * .1 + (x1 - x) * .04, -.5, .85), turn = (u, v) => [x + (u * cos(rot) - v * sin(rot)), y + (u * sin(rot) + v * cos(rot))];
          d.moon();
          c.lineCap = c.lineJoin = 'round';
          const sag = 8 + 7 * ss(-50, 10, y);
          c.strokeStyle = 'rgb(247 222 190 / .5)'; c.lineWidth = near ? .6 : .42; c.beginPath(); c.moveTo(x + 2, y + 1); c.quadraticCurveTo(mix(x, END[0], .5), mix(y, END[1], .5) + sag, END[0], END[1]); c.stroke();
          /* the tail follows where the kite has just been */
          const foot = turn(-7.1 * size, 4.4 * size), tail = [foot];
          for (let i = 1; i <= 26; i++) { const [ox, oy] = at(t - i * .05), k = i / 26; tail.push([foot[0] + (ox - x) * .7 - k * 21 * (near ? 1.7 : 1), foot[1] + (oy - y) * .6 + k * 5 * (near ? 3 : 1) + sin(t * 3 - i * .4) * 2.6 * k * (near ? 1.6 : 1)]); }
          for (let i = 1; i < tail.length; i++) { c.strokeStyle = sin(t * 3 - i * .4) > .2 ? '#e2654f' : '#bd4a3c'; c.lineWidth = mix(1.5, .7, i / 26) * (near ? 1.9 : 1); c.beginPath(); c.moveTo(...tail[i - 1]); c.lineTo(...tail[i]); c.stroke(); }
          put(d, 'kite', [441, 270], x / K - (441 - 672), y / K - (270 - 448), { rot, size });
        };
      }
    },

    /* one tree, in spring and in fall at once */
    hormones: {
      say: 'One tree on a hill, half in spring blossom and half in fall colors, losing its leaves to the wind.',
      needs: ['tree', 'leaves'],
      close: part(516, 250, 1223, 722),
      make(near) {
        const r = seeded(5), drop = Array.from({ length: 34 }, (_, i) => ({ fall: i % 3 > 0, x: r(), y: r(), p: r(), n: (r() * KINDS) | 0, s: (2 + r() * 1.9) * (near ? 1.25 : 1), f: 1 + r() * 2, far: r() }));
        return (d, t) => {
          d.moon();
          const c = d.c;
          put(d, 'tree', [956, 657], 0, 0, { skew: sin(t * .9) * .011 + sin(t * 2.1) * .003 });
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
      close: part(377, 278, 1304, 896),
      make(near) {
        const skyline = [[0, 495], [96, 494], [144, 507], [192, 506], [288, 495], [384, 503], [480, 506], [528, 498], [624, 498], [672, 487], [864, 486], [960, 477], [1104, 454], [1200, 450], [1344, 457], [1344, 896], [0, 896]].map(p => px(...p));
        const N = 48, [x0, x1, big] = near ? [520, 1160, 1.45] : [0, 1344, 1], w = (x1 - x0) / N, [mid, foot] = px((x0 + x1) / 2, 896);
        return (d, t) => {
          d.moon(); d.over(c => skyline.forEach(p => c.lineTo(...p)));      // the last moon of the nine goes down behind these hills
          for (let i = 0; i < N; i++) {      // narrow strips that lean with the wind, the tips the most
            const x = mid + (i - N / 2) * w * K * big, wind = sin(t * .85 - x * .021) * .013 + sin(t * 1.7 - x * .05 + 1) * .004, more = Math.min(1 + 1.5 / w, N - i);
            d.pic('meadow', x, foot, w * more * K * big, { cut: [i / N, 0, more / N, 1], ax: 0, ay: 1, skew: wind });
          }
        };
      }
    }
  };
})();
