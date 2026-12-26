/* One moon, all the way down the page.
   Each .slot in the HTML is an empty place for it to rest: the sky, the end of a sentence,
   a picture frame, a day of the week, the dot of the logo. While it rests it is part of the
   page. Between two slots it travels with your scroll.

   data-in / data-out   how far up the window a slot is when the moon lands and leaves
                        (1 = bottom edge, 0 = top edge)
   data-hold="scene"    rest against the window, behind the hills
   data-pin             rest for as long as the pinned section lasts
   data-leave="set"     go down behind the hills it was resting over, and shrink away there
   data-leave="sink"    go down behind the hills of the small picture it is drawn in
   data-leave="scroll"  stay where it is and leave with the page
   data-behind          pass and rest behind this section, and turn on the light in its picture on arrival
   data-late            how much of the way it goes straight down before it turns to the side
   data-moon            1 = the moon itself, 0 = the gold print
   data-print           the page has its own print here, from the start, until the moon lifts it off
   data-drawn           the picture under this slot draws the same moon until it lifts off
   data-wax             come and go in place as a crescent that fills up, instead of growing
   data-slow            the way here from the slot before takes at least this many seconds, however fast the page scrolls */
(function () {
  'use strict';
  const KM = window.KM, root = document.documentElement;
  const el = document.querySelector('.moon'), disc = el.querySelector('.disc'), glow = el.querySelector('.glow');
  KM.moon = { x: 0, y: 0, d: 0, update() {}, measure() {}, wake() {}, ink() {}, light() {}, open: () => 1 };

  /* The lit part of a moon, k = 0 (new) to 1 (full) of its width, as a clip-path: the outer edge on one side, and a line between
     light and dark that starts there, straightens at the half moon, and rounds out the other way. The whole moon leans over, as it
     does in the sky, so the light comes in from the lower right (dir = 1) or the upper left (dir = -1). */
  const LEAN = 27 * Math.PI / 180, lean = [Math.cos(LEAN), Math.sin(LEAN)];
  const phase = KM.phase = (k, dir) => {
    const c = 1 - 2 * k, P = [];
    for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; P.push([dir * 51 * Math.sin(a), -51 * Math.cos(a)]); }
    for (let i = 32; i >= 0; i--) { const a = Math.PI * i / 32; P.push([dir * 51 * c * Math.sin(a), -51 * Math.cos(a)]); }
    return `polygon(${P.map(([x, y]) => (50 + x * lean[0] - y * lean[1]).toFixed(2) + '% ' + (50 + x * lean[1] + y * lean[0]).toFixed(2) + '%').join(',')})`;
  };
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
    const fresh = () => list.forEach(c => { c.width = c.height = i.naturalWidth; c.getContext('2d').drawImage(KM.tone(i), 0, 0); });
    i.onload = () => { if (print) { list.forEach(c => prints.push({ c, i })); ink(); } else fresh(); };
    if (src) i.src = src;
    return Object.assign(list, { change: to => { if (i.getAttribute('src') !== to) i.src = to; else if (i.complete && i.naturalWidth) fresh(); } });
  };
  const [large, medium] = layer('assets/img/stamp.webp', [1400, 460], true), [small] = layer('assets/img/stamp-s.webp', [200], true), sky = layer(KM.art('moon'), [600]), [face] = sky;
  const own = () => KM.own(KM.look()), dawn = layer(own() ? KM.art('moon-day') : '', [600]), [pale] = dawn;      // the new set has a lighter one for the morning. In the others, site.css makes it paler
  const light = () => { const h = KM.halo(), use = (c, name) => c.toBlob(b => root.style.setProperty(name, `url(${URL.createObjectURL(b)})`)); use(h.haze, '--haze'); use(h.specks, '--specks'); const now = KM.look() + KM.harmony(); if (sky.look !== now) { sky.look = now; sky.change(KM.art('moon')); if (own()) dawn.change(KM.art('moon-day')); ink(); } };
  sky.look = KM.look() + KM.harmony(); light();
  const show = (c, o) => { c.style.opacity = o; c.style.visibility = o > .004 ? 'visible' : 'hidden'; };
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  function paint(d, m, turn, day) {
    const s = 1 - clamp((d - 54) / 40, 0, 1), big = band(d * dpr(), 460, 620), print = Math.min(1, (1 - m) * 6);
    show(large, big > 0 ? print : 0); show(medium, s < 1 ? (1 - big) * print : 0); show(small, s * print); show(face, m); show(pale, own() ? m * day : 0);      // the next size waits underneath, so the gold never thins out
    [large, medium, small].forEach(c => { c.style.transform = `rotate(${turn.toFixed(1)}deg)`; });
  }

  const DEEP = 1.75;      // how far down a moon is out of sight behind the hills of a small picture, in moons
  const WAX = 1500;       // how long the crescent takes to fill up, in milliseconds
  let stops = [], max = 1, vh = innerHeight, ss = scrollY, last = 0, risen = 0, grown = 0, comes = -1, was = -1, lastDay = 0, shape = '';

  function measure() {
    vh = innerHeight; max = Math.max(1, root.scrollHeight - vh);
    const S = scrollY;
    stops = [...document.querySelectorAll('.slot')].filter(e => e.offsetParent || e.getClientRects().length).map(e => {
      const d = e.dataset, r = e.getBoundingClientRect(), y = r.top + S + r.height / 2, box = e.closest('section, footer').getBoundingClientRect();
      const o = { e, d: r.width, y, scene: d.hold === 'scene', moon: +d.moon || 0, glow: d.slot === 'dawn' && !KM.own(KM.look()) ? 0 : +d.glow || 0, print: 'print' in d, drawn: 'drawn' in d || 'print' in d, behind: 'behind' in d, wax: 'wax' in d, slow: +d.slow || 0, leave: d.leave, lens: e.parentNode.hasAttribute('data-lens') ? e.parentNode : null, bottom: box.bottom + S, lag: 0, from: 0 };
      if (d.pin) { o.a = box.top + S; o.b = box.bottom + S - vh; }
      else if (o.scene) { o.a = 0; o.b = 0; }
      else { o.a = y - vh * (d.in ? +d.in : .74); o.b = y - vh * (d.out ? +d.out : .42); }
      if (d.keep) o.b = y + r.width * d.keep;      // a picture that stays until it is nearly out of the window
      if (o.wax) o.b = max + 1e5;
      return o;
    });
    /* on small screens the words are under the picture, so the moon stays in it until both have scrolled
       away, and does not pass behind text that someone is reading */
    if (innerWidth <= 1000) stops.forEach((o, i) => {
      if (!o.lens) return;
      const next = stops[i + 1];
      o.a = Math.min(o.a, o.y - vh * .8);
      o.b = o.y + o.d / 2 + 20;
      if (next && next.scene) o.b = Math.max(o.b, next.a - vh * .62);
      if (next && (next.behind || next.lens)) o.leave = 'scroll';      // and to the next picture it does not travel either, because there are words in between
    });
    stops.forEach((o, i) => {
      o.turn = o.moon === 1 ? 0 : i * 47 - 90;      // no two prints sit at the same angle
      if (o.print) o.e.style.setProperty('--turn', o.turn + 'deg');
      o.a = Math.min(o.a, max - (stops.length - i) * 2);
      const p = stops[i - 1];
      if (p) {
        const free = p.leave ? p.gone : p.b + 40;      // the earliest the moon can be here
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
      }
      if (o.leave === 'sink') { o.from = o.b; o.lag = .92; o.gone = o.b + o.d * DEEP / o.lag; }
      if (o.leave === 'scroll') o.gone = o.b + 1;
    });
  }
  const stopTop = o => { const s = o.e.closest('section').getBoundingClientRect(); return clamp(scrollY, s.top + scrollY, s.bottom + scrollY - vh); };      // how far a pinned slot has been carried down the page

  const place = (o, S) => {
    const r = o.e.getBoundingClientRect(), q = Math.max(0, S - o.from);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 + (o.leave === 'set' ? q * o.lag : 0), d: r.width };
  };

  /* ---------- pictures open inside the moon once it has landed, and close again before it goes ----------
     Fast at first and long in slowing down: half of the circle is there after a tenth of a second. */
  const lenses = [...document.querySelectorAll('[data-lens]')].map(e => ({ e, k: 0, clip: '' }));
  function picture(l, on, p, dt, calm) {      // calm = on a way that takes its time, this does too
    let k = l.k + ((on ? 1 : 0) - l.k) * (1 - Math.exp(-dt / (on ? 144 : 80) / (calm ? 1.7 : 1)));
    k = k > .998 && on ? 1 : k < .004 && !on ? 0 : k;
    const moved = k !== l.k;
    l.k = k; if (!k && !moved) return false;
    const r = l.e.getBoundingClientRect(), pad = r.width * .012;                       // the pictures sit this far inside the print
    const clip = k === 1 && on ? 'circle(71% at 50% 50%)' : `circle(${(k * p.d * .51).toFixed(1)}px at ${(p.x - r.left - pad).toFixed(1)}px ${(p.y - r.top - pad).toFixed(1)}px)`;
    if (clip !== l.clip) l.e.style.setProperty('--iris', l.clip = clip);
    return moved;
  }

  function update(now, rise) {
    const S = scrollY, dt = Math.min(120, now - last || 16); last = now;
    if (Math.abs(S - ss) > vh * 4) ss = S;
    else {
      let to = ss + (S - ss) * (1 - Math.exp(-dt / 72));
      stops.forEach((o, n) => {      // a way that takes its time, unless the reader is already past the end of it
        const from = stops[n - 1]; if (!o.slow || from.leave || S > o.b || S < from.a || Math.max(ss, to) <= from.b || Math.min(ss, to) >= o.a) return;
        const step = (o.a - from.b) * dt / 1000 / o.slow;
        to = to > ss ? Math.min(to, Math.max(ss, from.b) + step) : Math.max(to, Math.min(ss, o.a) - step);
      });
      ss = to;
    }
    if (Math.abs(S - ss) < .4) ss = S;
    if (rise !== undefined) risen = rise;

    let i = 0; while (i < stops.length - 1 && ss >= stops[i + 1].a) i++;
    const A = stops[i], B = stops[i + 1], a = place(A, S);
    let p = a, m = A.moon, g = A.glow, turn = A.turn, z = A.scene ? 0 : 2, want = 1, away = B && ss > A.b;

    if (away && A.leave) {
      z = 0;
      if (ss >= A.gone || A.leave === 'sink') want = 0;
      else if (A.leave === 'set') { const k = 1 - soft(band(ss, A.shrink, A.gone)); p = { ...a, d: a.d * k }; }
    } else if (away) {
      const t = band(ss, A.b, B.a), b = place(B, S), q = ease(t), hold = +B.e.dataset.late || 0, late = ease(band(t, hold, 1));
      p = { x: mix(a.x, b.x, hold ? late : ease(clamp(t * 1.12, 0, 1))), y: mix(a.y, b.y, q), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), hold ? late : q)) };
      m = A.moon > B.moon ? 1 - soft(band(t, .1, .5)) : mix(A.moon, B.moon, soft(band(t, Math.max(.3, hold), .8)));
      g = A.glow ? A.glow * (1 - band(t, 0, .3)) : B.glow * band(t, .62, 1);
      turn = mix(A.turn, B.turn, q); z = B.scene || B.behind ? 0 : 2;
    }
    if (i === 0 && risen < 1) p.y += (1 - risen) * vh * .52;

    /* coming and going in place, where it does not travel */
    const pops = (o, before) => o && before && before.leave && !o.drawn && !o.behind;
    const inPlace = pops(A, stops[i - 1]), leaving = !want && pops(B, A), wax = leaving ? B.wax : inPlace && A.wax;
    let cut = '';
    const which = inPlace ? i : leaving ? i + 1 : -1;      // the slot that this is about
    if (which !== comes) { comes = which; grown = was > which ? 1 : 0; }      // from below it is already there, from above it has yet to come
    was = i;
    if (which >= 0) {
      if (wax) grown = clamp(grown + (want ? dt : -dt) / WAX, 0, 1);
      else {
        grown += ((want ? 1 : 0) - grown) * (1 - Math.exp(-dt / 95));      // most of the way in the first tenth of a second, and long in slowing down
        grown = grown > .996 ? 1 : grown < .01 ? 0 : grown;
      }
      if (leaving && grown) { p = place(B, S); m = B.moon; g = 0; z = 2; turn = B.turn; want = 1; }
      if (wax) cut = grown < 1 ? phase(1 - (1 - grown) ** 2, 1) : '';
      else p = { ...p, d: p.d * grown };
    }

    const held = !away && !leaving, fixed = !held || A.scene, s = el.style, off = fixed ? 0 : S, here = want && p.d > .4 && !(held && A.behind);
    s.position = fixed ? 'fixed' : 'absolute';
    s.zIndex = z;                                                        // 0 is behind hills and behind the room, 2 is in front of the page and under its words
    s.display = here && !(held && A.drawn) ? '' : 'none';
    if (here) {
      s.width = s.height = p.d.toFixed(2) + 'px';
      if (cut !== shape) disc.style.clipPath = shape = cut;
      s.transform = `translate3d(${(p.x - p.d / 2).toFixed(2)}px,${(p.y - p.d / 2 + off).toFixed(2)}px,0)`;
      const ends = o => o && o.e.dataset.slot === 'dawn', day = ends(A) ? 1 : !leaving && away && ends(B) ? soft(band(ss, mix(A.b, B.a, .45), B.a)) : 0;
      paint(p.d, m, turn, day);
      if (day !== lastDay) { disc.style.setProperty('--day', (lastDay = day).toFixed(3)); el.classList.toggle('is-dawn', day > 0); }
      glow.style.opacity = g; glow.style.display = g ? 'block' : 'none';
    }

    /* what the page draws itself until the moon lifts off: a full stop, or the moon of a small scene until it has set. And the light in the room */
    stops.forEach((o, n) => {
      const sinks = n === i && away && o.leave === 'sink' && ss < o.gone, its = n > i || (n === i && held) || sinks;
      if (o.print) o.e.classList.toggle('is-away', !its);
      else if (o.drawn && KM.scenes) KM.scenes.moon(o.e, its, sinks ? (ss - o.from) * o.lag / o.d : 0);
      if (o.behind) o.e.parentNode.classList.toggle('is-lit', i >= n);
    });

    let busy = which >= 0 && grown > 0 && grown < 1;
    lenses.forEach(l => {
      if (A.lens === l.e || (B && B.lens === l.e)) { const on = A.lens === l.e && ss < A.b - (B && B.behind ? vh * .06 : 0); busy = picture(l, on, p, dt, on ? A.slow : B && B.slow) || busy; }
      else if (l.k) { l.k = 0; l.e.style.setProperty('--iris', l.clip = 'circle(0 at 50% 50%)'); }
    });

    KM.moon.x = p.x; KM.moon.y = p.y; KM.moon.d = p.d;
    return busy || ss !== S;            // still catching up
  }

  Object.assign(KM.moon, { update, measure, ink, light, stops: () => stops, open: e => { const l = lenses.find(l => l.e === e); return l ? l.k : 1; } });
})();
