/* One moon, all the way down the page.
   Each .slot in the HTML is an empty place for it to rest: the sky, the end of a sentence,
   a picture frame, a rug, a button, the last letter of the wordmark. While it rests it is
   part of the page. Between two slots it travels with your scroll.

   data-in / data-out   how far up the window a slot is when the moon lands and leaves
                        (1 = bottom edge, 0 = top edge)
   data-hold="scene"    rest against the window, behind the hills
   data-pin             rest for as long as the pinned section lasts
   data-jump            appear here instead of travelling (used between two gold dots that
                        are already drawn, so the swap cannot be seen)
   data-last            land exactly at the end of the page                              */
(function () {
  'use strict';
  const KM = window.KM, root = document.documentElement;
  const el = document.querySelector('.moon'), disc = el.querySelector('.disc'), glow = el.querySelector('.glow');
  KM.moon = { x: 0, y: 0, d: 0, update() {}, measure() {}, wake() {} };
  if (root.classList.contains('still')) return;

  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

  /* the moon's face: the brand gold with a stippled shadow, faded in when there is sky behind it */
  const face = document.createElement('canvas');
  {
    const N = 640, x = face.getContext('2d'), n = KM.noise(); face.width = face.height = N;
    const im = x.createImageData(N, N), soft = (d, r, w) => clamp((r + w - d) / (2 * w), 0, 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N, v = j / N, d = Math.hypot(u - .44, v - .41);
      let k = soft(d, .30, .11) * (.62 - .5 * Math.hypot(u - .30, v - .24));                       // one wide, quiet shadow
      k += .16 * soft(Math.hypot(u - .36, (v - .34) * 1.2), .12, .09) + .12 * soft(Math.hypot((u - .55) * 1.1, v - .5), .10, .08);
      const g = n[(((j & 511) << 9) | (i & 511)) * 4] / 255, m = clamp((k + (g - .5) * 1.1 * Math.min(1, k * 3) - .16) * 1.25, 0, 1) * .72, o = (j * N + i) * 4;
      im.data[o] = mix(239, 201, m); im.data[o + 1] = mix(208, 157, m); im.data[o + 2] = mix(144, 90, m); im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); disc.appendChild(face);
  }

  let stops = [], max = 1, vh = innerHeight, ss = scrollY, lit = null, risen = 0, frame = 0;

  function measure() {
    vh = innerHeight; max = Math.max(1, root.scrollHeight - vh);
    const S = scrollY;
    stops = [...document.querySelectorAll('.slot')].filter(e => e.offsetParent || e.getClientRects().length).map(e => {
      const d = e.dataset, r = e.getBoundingClientRect(), y = r.top + S + r.height / 2, o = { e, scene: d.hold === 'scene', moon: +d.moon || 0, glow: +d.glow || 0, jump: 'jump' in d, lag: 0 };
      if (d.pin) { const s = e.closest('section').getBoundingClientRect(); o.a = s.top + S; o.b = s.bottom + S - vh; }
      else if (o.scene) { o.a = 0; o.b = vh * .32; o.lag = innerWidth < 700 ? .3 : .46; }
      else { o.a = y - vh * (d.in ? +d.in : .74); o.b = y - vh * (d.out ? +d.out : .42); }
      if (d.last) { o.a = max - 2; o.b = max + 1e5; }
      return o;
    });
    stops.forEach((o, i) => {
      o.a = Math.min(o.a, max - (stops.length - i) * 2);
      if (!i) return;
      const p = stops[i - 1];
      if (o.jump) { p.b = Math.max(p.a, Math.min(p.b, o.b - 1)); o.a = p.b; o.b = Math.max(o.b, o.a + 1); }
      else if (o.a < p.b + 40) { const m = (Math.max(p.a, o.a) + p.b) / 2; p.b = Math.max(p.a, m - 20); o.a = p.b + 40; }
      o.b = Math.max(o.b, o.a);
    });
  }

  const place = (o, S) => { const r = o.e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + S * o.lag, d: r.width }; };

  function update(now, rise) {
    const S = scrollY;
    ss = Math.abs(S - ss) > vh * 4 ? S : ss + (S - ss) * .2;
    if (Math.abs(S - ss) < .4) ss = S;
    if (rise !== undefined) risen = rise;

    let i = 0; while (i < stops.length - 1 && ss >= stops[i + 1].a) i++;
    const A = stops[i], B = stops[i + 1], a = place(A, S);
    let t = B && ss > A.b ? clamp((ss - A.b) / Math.max(1, B.a - A.b), 0, 1) : 0, p = a, m = A.moon, g = A.glow;
    if (t) {
      const b = place(B, S), q = ease(t);
      p = { x: mix(a.x, b.x, ease(clamp(t * 1.12, 0, 1))), y: mix(a.y, b.y, q), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), q)) };
      m = mix(A.moon, B.moon, clamp(t * 2 - .5, 0, 1)); g = mix(A.glow, B.glow, clamp(t * 2.4 - (A.glow ? 0 : 1.4), 0, 1));
    }
    if (i === 0 && risen < 1) p.y += (1 - risen) * vh * .52;

    const held = !t, fixed = !held || A.scene, s = el.style, off = fixed ? 0 : S;
    s.position = fixed ? 'fixed' : 'absolute';
    s.zIndex = (held ? A.scene : B.scene) ? 0 : 2;     // a scene's hills, and what passes on the road, go in front
    s.width = s.height = p.d.toFixed(2) + 'px';
    s.transform = `translate3d(${(p.x - p.d / 2).toFixed(2)}px,${(p.y - p.d / 2 + off).toFixed(2)}px,0)`;
    face.style.opacity = m; face.style.visibility = m ? 'visible' : 'hidden';
    glow.style.opacity = g; glow.style.display = g ? 'block' : 'none';

    const on = held && !A.scene ? A.e : null;
    if (on !== lit) {
      if (lit) lit.parentNode.classList.remove('is-lit');
      if (on) on.parentNode.classList.add('is-lit');
      lit = on;
    }
    KM.moon.x = p.x; KM.moon.y = p.y; KM.moon.d = p.d;
    return ss !== S;            // still catching up
  }

  Object.assign(KM.moon, { update, measure, stops: () => stops });
})();
