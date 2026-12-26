(function () {
  'use strict';
  const KM = window.KM, root = document.documentElement, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const still = root.classList.contains('still'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), band = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

  /* the grain of the skies, about as strong as the grain in the pictures */
  {
    const c = document.createElement('canvas'), x = c.getContext('2d'), n = KM.noise(); c.width = c.height = 512;
    const im = x.createImageData(512, 512);
    const paper = (name, light, dark, a, b) => {
      for (let i = 0; i < 512 * 512; i++) {
        const g = n[i * 4] / 255 - .5, rgb = g > 0 ? light : dark;
        for (let k = 0; k < 3; k++) im.data[i * 4 + k] = rgb[k];
        im.data[i * 4 + 3] = Math.min(255, Math.abs(g) * (g > 0 ? a : b));
      }
      x.putImageData(im, 0, 0);
      c.toBlob(b => root.style.setProperty(name, `url(${URL.createObjectURL(b)})`));
    };
    paper('--grain', [255, 244, 222], [22, 34, 26], devicePixelRatio > 1.4 ? 80 : 52, devicePixelRatio > 1.4 ? 112 : 76);
    root.style.setProperty('--grain-size', 512 / Math.min(2, devicePixelRatio || 1) * (devicePixelRatio > 1.4 ? 1.1 : 1) + 'px');
  }

  /* ---------- landscapes ---------- */
  const scenes = {};
  const setup = (name, opts) => {      // resolves when the landscape is on the page, or has given up
    const canvas = $(`canvas[data-scene="${name}"]`), host = canvas.parentNode;
    const fallback = () => host.classList.add('no-gl');      // shows the still picture from site.css
    try {
      const s = scenes[name] = new KM.Scene(canvas, { ...opts, lost: fallback });
      new IntersectionObserver(e => { s.seen = e[e.length - 1].isIntersecting; s.dirty = true; wake(); }, { rootMargin: '120px' }).observe(canvas);
      const load = () => { const L = s.opts.layers; return s.load(L).then(show => { if (s.opts.layers !== L) return load(); show(); s.dirty = true; wake(); }); };      // again, if the theme changed meanwhile
      return load().catch(fallback);
    } catch (e) { fallback(); return Promise.resolve(); }
  };
  let t0 = 0, risen = still ? 1 : 0;
  const rise = () => { if (!t0) { t0 = performance.now(); wake(); } };

  /* ---------- one frame loop for the moon, the hills and the words on the drive ---------- */
  const bar = $('.bar'), drive = $('.drive'), beats = $$('.beat'), themed = $$('[data-theme]').filter(e => e !== bar);
  const marks = [[-.2, -.1, .17, .22], [.27, .32, .45, .50], [.55, .60, .69, .74], [.79, .84, 2, 3]];
  /* The lamps in the house at the top. Slow waves that never line up, and now and then a short dip: 0 is as painted, -.1 a tenth darker.
     The porch moves the most, and the others less. */
  let lit = 0, flame = 0, lamps = null;
  const flicker = (t, i) => {
    const w = (f, p) => Math.sin(t * f + p + i * 2.4), slow = .5 * w(1.7, 0) + .3 * w(3.9, 1.3) + .2 * w(8.3, 4.1), dip = Math.pow(Math.max(0, w(.43, .7) * w(1.13, 2.2)), 6) * (.6 + .4 * w(13, 0));
    return [1, .6, .75, .6][i] * ((slow - .7) * .052 - dip * .09);
  };
  let tops = [], raf = 0, prev = 0, drift = 0, lastS = -1, redraw = true;

  /* The header scrolls away with the page and comes back with the page, one pixel for one pixel. If you
     stop halfway it finishes the way it was going, slowly. */
  let slid = 0, tall = 0, rest = 0, way = 0;
  function slide(S, dt) {
    const d = lastS < 0 ? 0 : S - lastS, focus = document.activeElement;
    if (S <= 0 || root.classList.contains('menu-open') || (bar.contains(focus) && focus.matches(':focus-visible'))) slid = 0;
    else if (d) { slid = clamp(slid + d, 0, tall); rest = 0; way = d; }
    else if (slid > 0 && slid < tall && (rest += dt) > 260) {
      const to = way > 0 && S > tall ? tall : 0;
      slid += (to - slid) * (1 - Math.exp(-dt / 170)); if (Math.abs(to - slid) < .3) slid = to;
    }
    bar.style.transform = slid ? `translate3d(0,${-slid.toFixed(1)}px,0)` : '';
    bar.style.visibility = slid >= tall ? 'hidden' : '';
    bar.style.setProperty('--veil', band(S, 8, 170).toFixed(3));
    return slid > 0 && slid < tall;
  }
  function layout() {
    const S = scrollY; tall = bar.offsetHeight + 46;
    tops = themed.map(e => [e.getBoundingClientRect().top + S, e.dataset.theme]);
    Object.values(scenes).forEach(s => { if (s.ready) { s.resize(); s.dirty = true; } });
    KM.moon.measure(); redraw = true; wake();
  }
  function tick(now) {
    raf = 0;
    const S = scrollY, vh = innerHeight, dt = Math.min(60, now - prev); prev = now;
    if (t0 && risen < 1) { const k = clamp((now - t0) / 2400, 0, 1); risen = 1 - Math.pow(1 - k, 3.4); }
    let busy = KM.moon.update(now, risen) || (t0 && risen < 1) || now < awake;
    busy = slide(S, dt) || busy;

    if (S !== lastS || redraw) {
      let th = tops[0][1]; for (const [y, n] of tops) if (y <= S + 38) th = n;
      if (bar.dataset.theme !== th) bar.dataset.theme = th;
    }
    const H = scenes.hero, D = scenes.drive, M = scenes.morning;
    if (H && H.ready && H.seen) {
      const all = S !== lastS || redraw || H.dirty, due = !still && now - lit > 45;
      if (due) { lit = now; lamps = [0, 1, 2, 3].map(i => flicker(now / 1000, i)); }
      if (all || due) { H.draw({ scroll: still ? 0 : S, lamps, only: !all }); H.dirty = false; }
      if (!still && !flame) flame = setTimeout(() => { flame = 0; wake(); }, 50);      // the lamps go on when nothing else moves
    }
    if (D && D.ready && D.seen) {
      const r = drive.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      if (!still) { drift += dt * .034; busy = true; }
      D.draw({ progress: still ? .62 : p + (r.top > 0 ? -r.top / vh * .04 : 0), drift, moonX: KM.moon.x || innerWidth * .8 }); D.dirty = false;
    }
    if (!still && (S !== lastS || redraw || (D && D.seen))) {      // the words keep going even if the landscape could not be drawn
      const r = drive.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      beats.forEach((b, i) => { const m = marks[i], o = band(p, m[0], m[1]) * (1 - band(p, m[2], m[3])); b.style.opacity = o; b.style.visibility = o ? 'visible' : 'hidden'; });
    }
    if (M && M.ready && M.seen && (M.dirty || redraw || S !== lastS)) { M.draw({ scroll: still ? 0 : vh - M.canvas.getBoundingClientRect().bottom }); M.dirty = false; }
    lastS = S; redraw = false;
    if (busy) wake();
  }
  let awake = 0;
  function wake(ms) { if (ms) awake = performance.now() + ms; if (!raf) raf = requestAnimationFrame(tick); }
  KM.moon.wake = wake;
  KM.redraw = layout;

  /* the opening first, and the other two once it is there */
  const LAYERS = { hero: KM.heroLayers, drive: KM.driveLayers, morning: KM.morningLayers };
  const ink = () => getComputedStyle(root).getPropertyValue('--ink').trim();
  setup('hero', { layers: KM.heroLayers(), ground: ink(), fade: 170 }).then(() => {
    rise();
    setup('drive', { layers: KM.driveLayers(), ground: ink(), fade: 130, moonlight: .25 });
    setup('morning', { layers: KM.morningLayers(), ground: ink(), fade: 200 });
    if (KM.harmony()) shift(KM.look(), KM.harmony()).then(() => pictures(KM.look())).catch(() => {});
  });

  /* ---------- the theme ----------
     Everything that comes in two versions is fetched first, and then the whole page changes at once. */
  const both = $$('img[src*="/dusk/"], source[srcset*="/dusk/"]').map(e => { const k = e.srcset ? 'srcset' : 'src'; return { e, k, name: e.getAttribute(k).match(/dusk\/(.+)\.webp/)[1] }; });
  const toned = {};      // the same pictures in another color harmony
  const pictures = look => both.forEach(({ e, k, name }) => { const src = KM.art(name, look), to = toned[KM.harmony() + src] || src; if (e.getAttribute(k) !== to) e.setAttribute(k, to); });
  const small = matchMedia('(max-width: 1000px)');
  const shift = async (look, harmony) => {      // only the ones this window shows, and not the dark room
    if (!harmony) return;
    const need = both.map(({ name }) => name).filter(n => !n.includes('dark') && (n === 'room' ? !small.matches : n === 'room-s' ? small.matches : true));
    const from = await Promise.all(need.map(async name => { const i = new Image(); i.src = KM.art(name, look); await i.decode(); return i; }));
    await Promise.all(from.map(i => { const key = harmony + i.getAttribute('src'); return toned[key] || new Promise(ok => KM.tone(i, harmony).toBlob(b => { toned[key] = URL.createObjectURL(b); ok(); }, 'image/webp', .92)); }));
  };
  const paint = () => { $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--dusk').trim(); };
  pictures(KM.look()); paint();
  let turn = 0;
  KM.setLook = async (look, harmony = KM.harmony(), far = root.dataset.scenes || '') => {      // far = '' (the wide small scenes) or 'close'
    const me = ++turn, ready = Object.entries(scenes).filter(([, s]) => s.ready);
    const names = both.filter(({ e }) => e.complete && e.naturalWidth).map(({ name }) => name).concat(look === 'pine' ? 'o_sky' : KM.own(look) ? 'glow' : []);      // the other skies are gradients
    const near = names.map(name => { const i = new Image(); i.src = KM.art(name, look); return i.decode().catch(() => {}); });
    const show = await Promise.all([...ready.map(([n, s]) => s.load(LAYERS[n](look))), KM.scenes.change(look, far), ...near, shift(look, harmony).catch(() => {})]);
    if (me !== turn) return false;
    root.dataset.look = look; if (harmony) root.dataset.harmony = harmony; else delete root.dataset.harmony;
    if (far) root.dataset.scenes = far; else delete root.dataset.scenes;
    pictures(look); paint();
    Object.entries(scenes).forEach(([n, s]) => { s.opts.ground = ink(); if (!s.ready) s.opts.layers = LAYERS[n](look); });
    show.forEach(f => f && f()); KM.moon.light(); KM.moon.measure(); wake();
    return true;
  };

  addEventListener('scroll', () => wake(), { passive: true });
  let rz; const relayout = () => { clearTimeout(rz); rz = setTimeout(() => { KM.scenes.resize(); layout(); }, 80); };
  addEventListener('resize', relayout);
  let bodyH = 0; new ResizeObserver(() => { const h = document.body.offsetHeight; if (h !== bodyH) { bodyH = h; KM.moon.measure(); layout(); } }).observe(document.body);
  document.fonts.ready.then(layout);
  addEventListener('load', layout);
  layout();

  /* ---------- the menu on small screens ---------- */
  const menu = $('.menu-button'), behind = $$('main, .foot');
  const setMenu = on => {
    root.classList.toggle('menu-open', on); wake();
    menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu';
    behind.forEach(e => { e.inert = on; });
  };
  menu.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('.bar a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width: 681px)').addEventListener('change', () => setMenu(false));

  /* ---------- who I work with ---------- */
  const rows = $$('.row'), lens = $('.services .lens');
  /* The lit part of a moon, k = 0 (new) to 1 (full) of its width: the outer edge on one side, and a line between
     light and dark that starts there, straightens at the half moon, and rounds out the other way. The whole moon
     leans over, as it does in the sky, so the light comes in from the lower right or the upper left. */
  const LEAN = 27 * Math.PI / 180, lean = [Math.cos(LEAN), Math.sin(LEAN)];
  const phase = (k, dir) => {
    const c = 1 - 2 * k, P = [];
    for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; P.push([dir * 51 * Math.sin(a), -51 * Math.cos(a)]); }
    for (let i = 32; i >= 0; i--) { const a = Math.PI * i / 32; P.push([dir * 51 * c * Math.sin(a), -51 * Math.cos(a)]); }
    return `polygon(${P.map(([x, y]) => (50 + x * lean[0] - y * lean[1]).toFixed(2) + '% ' + (50 + x * lean[1] + y * lean[0]).toFixed(2) + '%').join(',')})`;
  };
  /* Two wipes with the same shape, speed and easing. The first one takes the picture off the gold moon that is under it, until the moon is all
     gold, and the second one brings in the next picture. Fast at first and long in slowing down, just like the circle in js/moon.js. */
  const WIPE = 950, FULL = .66 * WIPE, wipe = ms => Math.min(1, 1.011 * (1 - Math.pow(2, -10 * clamp(ms / WIPE, 0, 1))));      // at FULL it has reached the edge
  let turning = null;
  const turnTo = (name, dir) => {
    const next = $(`img[data-view="${name}"]`, lens);
    const take = me => { me.next = next; me.ready = false; const ok = () => { if (me.next === next) me.ready = true; }; next.loading = 'eager'; next.decode().then(ok, ok); };
    if (turning) {      // someone is quicker than the moon: before the second wipe the other picture just takes its place, and after that it waits for its turn
      if (!turning.second && next !== turning.was) { turning.then = null; take(turning); } else turning.then = [name, dir];
      return;
    }
    const was = $('img.is-on', lens), me = { was, first: 0, second: 0, then: null };
    if (next === was) return;
    const end = () => {
      was.classList.remove('is-on'); me.next.classList.remove('is-next'); me.next.classList.add('is-on'); was.style.clipPath = me.next.style.clipPath = ''; turning = null;
      if (me.then) turnTo(...me.then);
    };
    const step = now => {
      me.first = me.first || now;
      if (!me.second && me.ready && now - me.first >= FULL) { me.second = now; me.next.classList.add('is-next'); }
      const k = me.second ? wipe(now - me.second) : 0;
      if (k > (me.then ? .985 : .9999) || KM.moon.open(lens) < 1) return end();
      was.style.clipPath = phase(1 - wipe(now - me.first), -dir);
      if (me.second) me.next.style.clipPath = phase(k, dir);
      requestAnimationFrame(step);
    };
    take(me);
    if (still || KM.moon.open(lens) < 1) return end();
    turning = me; requestAnimationFrame(step);
  };
  const open = row => {
    if (row.classList.contains('is-open')) return;
    const dir = rows.indexOf(row) > rows.findIndex(r => r.classList.contains('is-open')) ? 1 : -1;      // down the list it waxes from the right, back up from the left
    rows.forEach(r => { const on = r === row; r.classList.toggle('is-open', on); $('button', r).setAttribute('aria-expanded', on); });
    turnTo(row.dataset.view, dir);
  };
  rows.forEach(r => $('button', r).addEventListener('click', () => open(r)));

  /* ---------- booking ----------
     Francesca's booking page on Sessions Health: her portal address (in Sessions Health: Account Settings > Portal) with /request at the
     end, which takes new clients straight to picking a time. Once it is filled in here, every "Book a free call" button goes there. */
  const BOOKING = '';
  $$('[data-book]').forEach(a => {
    if (BOOKING) a.href = BOOKING;
    else if (a.closest('.contact')) a.addEventListener('click', e => { e.preventDefault(); $('#booking').textContent = 'This is a design preview. On the live site, this opens Francesca’s booking page on Sessions Health.'; });
  });

  /* ---------- the consult form ---------- */
  const form = $('#consult'), sent = $('#sent');
  const check = f => { const ok = f.checkValidity(); f.closest('.field').classList.toggle('bad', !ok); $('#e-' + f.name).hidden = ok; f.setAttribute('aria-invalid', !ok); if (!ok) f.setAttribute('aria-describedby', 'e-' + f.name); return ok; };
  const need = [form.elements.name, form.elements.email];
  need.forEach(f => f.addEventListener('input', () => { if (f.closest('.field').classList.contains('bad')) check(f); }));
  form.addEventListener('submit', e => {
    e.preventDefault(); sent.textContent = '';
    const bad = need.filter(f => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    /* Connect this to the practice's booking or email service before launch. */
    sent.textContent = 'This is a design preview, so nothing was sent. On the live site, your note goes to Francesca.';
  });
})();
