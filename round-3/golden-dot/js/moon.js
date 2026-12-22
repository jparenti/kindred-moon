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
   data-moon            1 = the moon itself, 0 = the gold print
   data-drawn           the picture under this slot draws its own moon
   data-last            land exactly at the end of the page                              */
(function () {
  'use strict';
  const KM = window.KM, root = document.documentElement;
  const el = document.querySelector('.moon'), disc = el.querySelector('.disc'), glow = el.querySelector('.glow');
  KM.moon = { x: 0, y: 0, d: 0, update() {}, measure() {}, wake() {} };
  if (root.classList.contains('still')) return;

  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

  /* What the moon is made of. In the sky it is a moon. Everywhere else it is a gold print,
     inked and pressed onto the page, so its edge is rough and the paper shows through.
     There are three sizes of the print: a full one, the same one made smaller so it stays
     crisp, and a coarser one for dots, where fine specks would disappear. */
  const layer = (src, sizes, cls) => {
    const list = sizes.map(n => { const c = document.createElement('canvas'); c.width = c.height = n; c.className = cls; disc.appendChild(c); return c; });
    const i = new Image(); i.onload = () => list.forEach(c => { const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); }); i.src = 'assets/img/' + src;
    return list;
  };
  const [large, medium] = layer('stamp.webp', [1400, 460], 'ink'), [small] = layer('stamp-s.webp', [200], 'ink'), [face] = layer('moon.webp', [640], 'face');
  const show = (c, o) => { c.style.opacity = o; c.style.visibility = o > .004 ? 'visible' : 'hidden'; };
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  function paint(d, m, turn, o) {
    const s = 1 - clamp((d - 54) / 40, 0, 1), big = d * dpr() > 520, ink = Math.min(1, (1 - m) * 6) * o;
    show(small, s * ink); show(large, big ? (1 - s) * ink : 0); show(medium, big ? 0 : (1 - s) * ink); show(face, m * o);
    [large, medium, small].forEach(c => { c.style.transform = `rotate(${turn.toFixed(1)}deg)`; });
  }
  /* one small push when it lands, the way a stamp gives before it lifts */
  const press = () => disc.animate([{ transform: 'scale(1.09)' }, { transform: 'scale(.975)', offset: .42 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });

  let stops = [], max = 1, vh = innerHeight, ss = scrollY, lit = null, risen = 0, ready = false;

  function measure() {
    vh = innerHeight; max = Math.max(1, root.scrollHeight - vh);
    const S = scrollY;
    stops = [...document.querySelectorAll('.slot')].filter(e => e.offsetParent || e.getClientRects().length).map(e => {
      const d = e.dataset, r = e.getBoundingClientRect(), y = r.top + S + r.height / 2, o = { e, scene: d.hold === 'scene', moon: +d.moon || 0, glow: +d.glow || 0, drawn: 'drawn' in d, jump: 'jump' in d, lag: 0 };
      if (d.pin) { const s = e.closest('section').getBoundingClientRect(); o.a = s.top + S; o.b = s.bottom + S - vh; }
      else if (o.scene) { o.a = 0; o.b = vh * .32; o.lag = innerWidth < 700 ? .3 : .46; }
      else { o.a = y - vh * (d.in ? +d.in : .74); o.b = y - vh * (d.out ? +d.out : .42); }
      if (d.last) { o.a = max - 2; o.b = max + 1e5; }
      return o;
    });
    stops.forEach((o, i) => {
      o.turn = o.moon === 1 && !o.drawn ? 0 : i * 47 - 90;      // no two prints sit at the same angle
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
    let t = B && ss > A.b ? clamp((ss - A.b) / Math.max(1, B.a - A.b), 0, 1) : 0, p = a, m = A.moon, g = A.glow, turn = A.turn, o = 1;
    if (t) {
      const b = place(B, S), q = ease(t);
      p = { x: mix(a.x, b.x, ease(clamp(t * 1.12, 0, 1))), y: mix(a.y, b.y, q), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), q)) };
      m = A.drawn ? 0 : mix(A.moon, B.moon, clamp(t * 2 - .5, 0, 1)); if (A.drawn) o = clamp(t / .1, 0, 1);      // a fresh gold print lifts off the picture, and the picture keeps its moon
      g = mix(A.glow, B.glow, clamp(t * 2.4 - (A.glow ? 0 : 1.4), 0, 1)); turn = mix(A.turn, B.turn, q);
    }
    if (i === 0 && risen < 1) p.y += (1 - risen) * vh * .52;

    const held = !t, fixed = !held || A.scene, s = el.style, off = fixed ? 0 : S;
    s.position = fixed ? 'fixed' : 'absolute';
    s.zIndex = (held ? A.scene : B.scene || !i) ? 0 : 2;     // a scene's hills, and what passes on the road, go in front; the first moon sets behind the trees
    s.width = s.height = p.d.toFixed(2) + 'px';
    s.transform = `translate3d(${(p.x - p.d / 2).toFixed(2)}px,${(p.y - p.d / 2 + off).toFixed(2)}px,0)`;
    paint(p.d, m, turn, o);
    el.style.visibility = held && A.drawn ? 'hidden' : 'visible';     // the small scenes draw their own moon
    glow.style.opacity = g; glow.style.display = g ? 'block' : 'none';

    const on = held && !A.scene ? A.e : null;
    if (on !== lit) {
      if (lit) lit.parentNode.classList.remove('is-lit');
      if (on) { on.parentNode.classList.add('is-lit'); if (!A.moon && ready) press(); }
      ready = true;
      lit = on;
    }
    KM.moon.x = p.x; KM.moon.y = p.y; KM.moon.d = p.d;
    return ss !== S;            // still catching up
  }

  /* has the moon not reached this slot yet? */
  const before = name => { const o = stops.find(s => s.e.dataset.slot === name); return !!o && ss < o.a; };
  Object.assign(KM.moon, { update, measure, before, stops: () => stops });
})();
