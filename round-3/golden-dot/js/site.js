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
      return s.load().then(() => { s.dirty = true; wake(); }).catch(fallback);
    } catch (e) { fallback(); return Promise.resolve(); }
  };
  let t0 = 0, risen = still ? 1 : 0;
  const rise = () => { if (!t0) { t0 = performance.now(); wake(); } };

  /* ---------- one frame loop for the moon, the hills and the words on the drive ---------- */
  const bar = $('.bar'), drive = $('.drive'), beats = $$('.beat'), themed = $$('[data-theme]').filter(e => e !== bar);
  const marks = [[-.2, -.1, .17, .22], [.27, .32, .45, .50], [.55, .60, .69, .74], [.79, .84, 2, 3]];
  let tops = [], raf = 0, prev = 0, drift = 0, lastS = -1;
  /* the big wordmark fills the width of the page, whichever of the two fonts is showing */
  const mega = $('.mega span');
  function fit() {
    mega.style.fontSize = '';
    const room = mega.parentNode.clientWidth - 2 * parseFloat(getComputedStyle(mega.parentNode).paddingLeft), size = parseFloat(getComputedStyle(mega).fontSize);
    mega.style.fontSize = (size * room / (mega.offsetWidth + size * .19)).toFixed(2) + 'px';      // .19 leaves room for the dot
  }
  function layout() {
    const S = scrollY; fit();
    tops = themed.map(e => [e.getBoundingClientRect().top + S, e.dataset.theme]);
    Object.values(scenes).forEach(s => { if (s.ready) { s.resize(); s.dirty = true; } });
    KM.moon.measure(); lastS = -1; wake();
  }
  function tick(now) {
    raf = 0;
    const S = scrollY, vh = innerHeight, dt = Math.min(60, now - prev); prev = now;
    if (t0 && risen < 1) { const k = clamp((now - t0) / 2400, 0, 1); risen = 1 - Math.pow(1 - k, 3.4); }
    let busy = (t0 && risen < 1) || KM.moon.update(now, risen) || now < awake;

    if (S !== lastS) {
      let th = tops[0][1]; for (const [y, n] of tops) if (y <= S + 38) th = n;
      if (bar.dataset.theme !== th) bar.dataset.theme = th;
      bar.classList.toggle('is-scrolled', S > 12);
      const leaving = th === 'sky' && drive.getBoundingClientRect().bottom < vh - 60;      // the houses are passing under the header
      bar.classList.toggle('is-away', !root.classList.contains('menu-open') && (leaving || (th === 'night' && S > 90 && S > lastS && S < tops[1][0])));
    }
    const H = scenes.hero, D = scenes.drive, M = scenes.morning;
    if (H && H.ready && H.seen) {
      if (S !== lastS || H.dirty) { H.draw({ scroll: still ? 0 : S }); H.dirty = false; }
    }
    if (D && D.ready && D.seen) {
      const r = drive.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      if (!still) { drift += dt * .034; busy = true; }
      D.draw({ progress: still ? .62 : p + (r.top > 0 ? -r.top / vh * .04 : 0), drift, moonX: KM.moon.x || innerWidth * .8 }); D.dirty = false;
    }
    if (!still && (S !== lastS || (D && D.seen))) {      // the words keep going even if the landscape could not be drawn
      const r = drive.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      beats.forEach((b, i) => { const m = marks[i], o = band(p, m[0], m[1]) * (1 - band(p, m[2], m[3])); b.style.opacity = o; b.style.visibility = o ? 'visible' : 'hidden'; });
    }
    if (M && M.ready && M.seen && (M.dirty || S !== lastS)) { M.draw({ scroll: still ? 0 : vh - M.canvas.getBoundingClientRect().bottom }); M.dirty = false; }
    lastS = S;
    if (busy) wake();
  }
  let awake = 0;
  function wake(ms) { if (ms) awake = performance.now() + ms; if (!raf) raf = requestAnimationFrame(tick); }
  KM.moon.wake = wake;

  /* the opening first, and the other two once it is there */
  const INK = '#222e27';
  setup('hero', { layers: KM.heroLayers(), ground: INK, fade: 170 }).then(() => {
    rise();
    setup('drive', { layers: KM.driveLayers(), ground: INK, fade: 130, moonlight: .25 });
    setup('morning', { layers: KM.morningLayers(), ground: INK, fade: 200 });
  });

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
    root.classList.toggle('menu-open', on);
    menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu';
    behind.forEach(e => { e.inert = on; });
  };
  menu.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('.bar a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width: 681px)').addEventListener('change', () => setMenu(false));

  /* ---------- who I work with ---------- */
  const rows = $$('.row'), lens = $('.services .lens');
  const open = row => {
    if (row.classList.contains('is-open')) return;
    rows.forEach(r => { const on = r === row; r.classList.toggle('is-open', on); $('button', r).setAttribute('aria-expanded', on); });
    /* the picture closes down to the gold dot, then opens on the next one */
    $$('img', lens).forEach(i => i.classList.remove('is-on'));
    clearTimeout(lens._t); lens._t = setTimeout(() => $(`img[data-view="${row.dataset.view}"]`, lens).classList.add('is-on'), still ? 0 : 420);
  };
  rows.forEach(r => $('button', r).addEventListener('click', () => open(r)));

  /* ---------- the consult form ---------- */
  const form = $('#consult'), sent = $('#sent'), button = $('.send button');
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
  ['mouseenter', 'mouseleave', 'mousedown', 'mouseup'].forEach(n => button.addEventListener(n, () => wake(500)));
})();
