/* One moon, all the way down the page.
   Each .slot in the HTML is an empty place for it to rest: the sky, the end of a sentence,
   a picture frame, a day of the week, the dot of the logo. While it rests it is part of the
   page. Between two slots it travels with your scroll.

   data-in / data-out   how far up the window a slot is when the moon lands and leaves
                        (1 = bottom edge, 0 = top edge)
   data-hold="scene"    rest against the window, behind the hills
   data-pin             rest for as long as the pinned section lasts
   data-leave="set"     go down behind the hills it was resting over, and shrink away there
   data-leave="fall"    drop behind the next section
   data-arrive="edge"   after it has set, grow back just under the edge of that picture and travel here.
                        Without this it simply appears in place
   data-moon            1 = the moon itself, 0 = the gold print
   data-drawn           the picture under this slot draws the same moon until it lifts off
   data-last            land exactly at the end of the page                              */
(function () {
  'use strict';
  const KM = window.KM, root = document.documentElement;
  const el = document.querySelector('.moon'), disc = el.querySelector('.disc'), glow = el.querySelector('.glow');
  KM.moon = { x: 0, y: 0, d: 0, update() {}, measure() {}, wake() {}, ink() {}, light() {}, open: () => 1 };
  if (root.classList.contains('still')) return;

  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), band = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10), soft = t => t * t * (3 - 2 * t);

  /* What the moon is made of. In the sky it is a painted moon. Everywhere else it is a gold print,
     inked and pressed onto the page, so its edge is rough and the paper shows through.
     There are three sizes of the print: a full one, the same one made smaller so it stays
     crisp, and a coarser one for dots, where fine specks would disappear. */
  const prints = [];
  const ink = () => {      // prints take their color from --gold
    const gold = getComputedStyle(root).getPropertyValue('--gold').trim();
    prints.forEach(({ c, i }) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = gold; x.fillRect(0, 0, c.width, c.height); });
  };
  const layer = (src, sizes, print) => {      // hands back its canvases, and a function that puts another picture on them
    const list = sizes.map(n => { const c = document.createElement('canvas'); c.width = c.height = n; disc.appendChild(c); return c; }), i = new Image();
    i.onload = () => { if (print) { list.forEach(c => prints.push({ c, i })); ink(); } else list.forEach(c => { const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); }); };
    i.src = src;
    return Object.assign(list, { change: to => { i.src = to; } });
  };
  const [large, medium] = layer('assets/img/stamp.webp', [1400, 460], true), [small] = layer('assets/img/stamp-s.webp', [200], true), sky = layer(KM.art('moon'), [600]), [face] = sky;
  const light = () => { const h = KM.halo(), use = (c, name) => c.toBlob(b => root.style.setProperty(name, `url(${URL.createObjectURL(b)})`)); use(h.haze, '--haze'); use(h.specks, '--specks'); if (sky.look !== KM.look()) { sky.look = KM.look(); sky.change(KM.art('moon')); } };
  sky.look = KM.look(); light();
  const show = (c, o) => { c.style.opacity = o; c.style.visibility = o > .004 ? 'visible' : 'hidden'; };
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  function paint(d, m, turn) {
    const s = 1 - clamp((d - 54) / 40, 0, 1), big = band(d * dpr(), 460, 620), print = Math.min(1, (1 - m) * 6);
    show(large, big > 0 ? print : 0); show(medium, s < 1 ? (1 - big) * print : 0); show(small, s * print); show(face, m);      // the next size waits underneath, so the gold never thins out
    [large, medium, small].forEach(c => { c.style.transform = `rotate(${turn.toFixed(1)}deg)`; });
  }

  let stops = [], max = 1, vh = innerHeight, ss = scrollY, last = 0, risen = 0, grown = 1, lastDay = 0;

  function measure() {
    vh = innerHeight; max = Math.max(1, root.scrollHeight - vh);
    const S = scrollY;
    stops = [...document.querySelectorAll('.slot')].filter(e => e.offsetParent || e.getClientRects().length).map(e => {
      const d = e.dataset, r = e.getBoundingClientRect(), y = r.top + S + r.height / 2, box = e.closest('section, footer').getBoundingClientRect();
      const o = { e, d: r.width, y, scene: d.hold === 'scene', moon: +d.moon || 0, glow: +d.glow || 0, drawn: 'drawn' in d, leave: d.leave, arrive: d.arrive, lens: e.parentNode.hasAttribute('data-lens') ? e.parentNode : null, bottom: box.bottom + S, lag: 0, from: 0 };
      if (d.pin) { o.a = box.top + S; o.b = box.bottom + S - vh; }
      else if (o.scene) { o.a = 0; o.b = 0; }
      else { o.a = y - vh * (d.in ? +d.in : .74); o.b = y - vh * (d.out ? +d.out : .42); }
      if (d.last) { o.a = max - 24; o.b = max + 1e5; }
      return o;
    });
    /* on small screens the words are under the picture, so the moon stays in it until both have scrolled
       away, and does not pass behind text that someone is reading */
    if (innerWidth <= 1000) stops.forEach((o, i) => {
      if (!o.lens) return;
      const next = stops[i + 1];
      o.b = o.y + o.d / 2 + 20;
      if (next && next.scene) o.b = Math.max(o.b, next.a - vh * .62);
      if (o.leave === 'fall') o.leave = 'scroll';
    });
    stops.forEach((o, i) => {
      o.turn = o.moon === 1 ? 0 : i * 47 - 90;      // no two prints sit at the same angle
      o.a = Math.min(o.a, max - (stops.length - i) * 2);
      const p = stops[i - 1];
      if (p) {
        const free = p.leave === 'set' ? (o.arrive === 'edge' ? p.back + vh * .3 : p.gone) : p.leave ? p.gone : p.b + 40;      // the earliest the moon can be here
        if (p.leave) o.a = Math.max(o.a, Math.min(free, max - (stops.length - i) * 2));
        else if (o.a < free) { const m = (Math.max(p.a, o.a) + p.b) / 2; p.b = Math.max(p.a, m - 20); o.a = p.b + 40; }
      }
      o.b = Math.max(o.b, o.a);
      /* Leaving a sky: the moon stays almost where it is in the window while the hills come up in front of
         it. It is gone before the bottom of the picture gets there, and can only come back below it. */
      if (o.leave === 'set') {
        o.from = o.b; o.lag = .92;
        const y = o.y - (o.e.dataset.pin ? stopTop(o) : o.b);                 // where it is in the window as it starts to go
        o.gone = o.b + (o.bottom - o.b - y - o.d * .62) / o.lag;
        o.shrink = o.gone - Math.max(vh * .26, o.d);
        o.back = o.b + (o.bottom - o.b - y + 34) / o.lag;
      }
      if (o.leave === 'scroll') o.gone = o.b + 1;
      if (o.leave === 'fall') { o.from = o.b; o.gone = o.b + vh; for (let q = 0; q < vh * 1.6; q += 8) if (o.y - o.b - q + drop(q) - o.d / 2 > o.bottom - o.b - q) { o.gone = o.b + q; break; } }
    });
  }
  const stopTop = o => { const s = o.e.closest('section').getBoundingClientRect(); return clamp(scrollY, s.top + scrollY, s.bottom + scrollY - vh); };      // how far a pinned slot has been carried down the page
  const drop = q => q * 1.25 + q * q / vh * 1.1;      // falls a little faster the further it gets

  const place = (o, S) => {
    const r = o.e.getBoundingClientRect(), q = Math.max(0, S - o.from);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 + (o.leave === 'set' ? q * o.lag : o.leave === 'fall' && q ? drop(q) : 0), d: r.width };
  };

  /* ---------- pictures open inside the moon once it has landed, and close again before it goes ---------- */
  const lenses = [...document.querySelectorAll('[data-lens]')].map(e => ({ e, k: 0, clip: '' }));
  function picture(l, on, p, dt) {
    const k = clamp(l.k + (on ? dt / 1150 : -dt / 520), 0, 1), moved = k !== l.k;
    l.k = k; if (!k && !moved) return false;
    const r = l.e.getBoundingClientRect(), pad = r.width * .012;                       // the pictures sit this far inside the print
    const clip = k === 1 && on ? 'circle(71% at 50% 50%)' : `circle(${(ease(k) * p.d * .51).toFixed(1)}px at ${(p.x - r.left - pad).toFixed(1)}px ${(p.y - r.top - pad).toFixed(1)}px)`;
    if (clip !== l.clip) l.e.style.setProperty('--iris', l.clip = clip);
    return moved;
  }

  function update(now, rise) {
    const S = scrollY, dt = Math.min(120, now - last || 16); last = now;
    ss = Math.abs(S - ss) > vh * 4 ? S : ss + (S - ss) * (1 - Math.exp(-dt / 72));
    if (Math.abs(S - ss) < .4) ss = S;
    if (rise !== undefined) risen = rise;

    let i = 0; while (i < stops.length - 1 && ss >= stops[i + 1].a) i++;
    const A = stops[i], B = stops[i + 1], a = place(A, S);
    let p = a, m = A.moon, g = A.glow, turn = A.turn, z = A.scene ? 0 : 2, want = 1, away = B && ss > A.b;

    if (away && A.leave) {
      z = 0;
      if (A.leave === 'set' && B.arrive === 'edge' && ss > A.back) {      // out again under the edge of the picture, as a gold dot
        const t = band(ss, A.back, B.a), b = place(B, S), q = ease(t), big = clamp(innerWidth * .034, 30, 58);
        const y0 = B.e.closest('section').getBoundingClientRect().top + 34;
        p = { x: mix(a.x, b.x, ease(band(t, .42, 1))) + Math.sin(Math.PI * Math.pow(t, .7)) * innerWidth * .115 /* around the ends of the lines */, y: mix(Math.max(y0, y0 + (ss - A.back) * .92), b.y, q), d: mix(big, b.d, soft(t)) * soft(band(t, 0, .3)) };
        m = 0; g = 0; z = 2; turn = mix(B.turn - 60, B.turn, q);
      } else if (ss >= A.gone) want = 0;
      else if (A.leave === 'set') { const k = 1 - soft(band(ss, A.shrink, A.gone)); p = { ...a, d: a.d * k }; }
    } else if (away) {
      const t = band(ss, A.b, B.a), b = place(B, S), q = ease(t), hold = +B.e.dataset.late || 0, late = ease(band(t, hold, 1));
      p = { x: mix(a.x, b.x, hold ? late : ease(clamp(t * 1.12, 0, 1))), y: mix(a.y, b.y, q), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), hold ? late : q)) };
      m = A.moon > B.moon ? 1 - soft(band(t, .1, .5)) : mix(A.moon, B.moon, soft(band(t, Math.max(.3, hold), .8)));
      g = A.glow ? A.glow * (1 - band(t, 0, .3)) : B.glow * band(t, .62, 1);
      turn = mix(A.turn, B.turn, q); z = B.scene ? 0 : 2;
    }
    if (i === 0 && risen < 1) p.y += (1 - risen) * vh * .52;

    /* popping in and out, where it does not travel */
    const pops = (o, before) => o && before && before.leave && o.arrive !== 'edge' && !o.drawn;
    const inPlace = pops(A, stops[i - 1]), leaving = !want && pops(B, A);
    if (inPlace || leaving) {
      grown += ((want ? 1 : 0) - grown) * (1 - Math.exp(-dt / 95));
      grown = grown > .996 ? 1 : grown < .01 ? 0 : grown;
      if (leaving && grown) { p = place(B, S); m = B.moon; g = 0; z = 2; turn = B.turn; want = 1; }
      p = { ...p, d: p.d * grown };
    } else grown = want;

    const held = !away && !leaving, fixed = !held || A.scene, s = el.style, off = fixed ? 0 : S, here = want && p.d > .4;
    s.position = fixed ? 'fixed' : 'absolute';
    s.zIndex = z;                                                        // 0 is behind hills and behind the room, 2 is in front of the page and under its words
    s.display = here && !(held && A.drawn) ? '' : 'none';
    if (here) {
      s.width = s.height = p.d.toFixed(2) + 'px';
      s.transform = `translate3d(${(p.x - p.d / 2).toFixed(2)}px,${(p.y - p.d / 2 + off).toFixed(2)}px,0)`;
      paint(p.d, m, turn);
      const day = A.e.dataset.slot === 'dawn' ? 1 : !leaving && away && B.e.dataset.slot === 'dawn' ? soft(band(ss, mix(A.b, B.a, .45), B.a)) : 0;
      if (day !== lastDay) disc.style.setProperty('--day', (lastDay = day).toFixed(3));
      glow.style.opacity = g; glow.style.display = g ? 'block' : 'none';
    }

    /* the small scene that this moon belongs to draws it, until it lifts off */
    stops.forEach((o, n) => { if (o.drawn && KM.scenes) KM.scenes.moon(o.e, n > i || (n === i && held)); });

    let busy = grown > 0 && grown < 1;
    lenses.forEach(l => {
      if (A.lens === l.e || (B && B.lens === l.e)) busy = picture(l, A.lens === l.e && ss < A.b - (A.leave === 'fall' ? vh * .1 : 0), p, dt) || busy;
      else if (l.k) { l.k = 0; l.e.style.setProperty('--iris', l.clip = 'circle(0 at 50% 50%)'); }
    });

    KM.moon.x = p.x; KM.moon.y = p.y; KM.moon.d = p.d;
    return busy || ss !== S;            // still catching up
  }

  Object.assign(KM.moon, { update, measure, ink, light, stops: () => stops, open: e => { const l = lenses.find(l => l.e === e); return l ? l.k : 1; } });
})();
