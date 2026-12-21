/* Page behaviour: the opening, scroll story, header, menu, and the contact form. */
(() => {
  const { clamp, lerp, seg, soft, easeOut } = KM;
  const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- opening and story ---------- */
  const stage = $('.stage'), canvas = $('.stage__canvas'), ctx = canvas.getContext('2d');
  const beats = $$('.beat'), hero = $('.hero');
  let view, L, intro = root.classList.contains('intro') ? 0 : null, lit = 0, eased = 0, pointer = 0, drift = 0, last = 0, ready = false, hurry = 1;

  /* Measured against the pinned view, not the window, so a phone's address bar cannot shift it. */
  const progress = () => clamp(-stage.getBoundingClientRect().top / canvas.clientHeight, 0, 9);
  function measure() {
    view = KM.fit(canvas); L = KM.stage.layout(view);
    stage.style.setProperty('--mark-bottom', `${Math.round(L.mark.y + L.mark.r)}px`);
    stage.style.setProperty('--dome-top', `${Math.round(L.hero.top)}px`);
  }

  /* When each block of copy is on screen, in screens scrolled: [starts in, fully in, starts out, gone]. */
  const TIMES = [[0.62, 0.86, 1.28, 1.5], [1.7, 1.95, 2.32, 2.55], [2.78, 3.05, 9, 10]];
  function copy(p) {
    const gone = seg(p, 0.02, 0.3);
    hero.style.opacity = 1 - gone; hero.style.transform = `translate3d(0,${-gone * 60}px,0)`; hero.style.visibility = gone === 1 ? 'hidden' : '';
    beats.forEach((b, i) => {
      const [a, z, y, x] = TIMES[i], on = soft(seg(p, a, z)), off = soft(seg(p, y, x));
      b.style.opacity = on * (1 - off); b.style.transform = `translate3d(0,${(1 - on) * 34 - off * 34}px,0)`;
    });
  }

  function endIntro() {
    if (intro === null) return;
    intro = null; root.classList.remove('intro'); root.classList.add('intro-done');
    try { sessionStorage.setItem('km-b-intro', '1'); } catch (e) { /* private mode */ }
  }

  const INTRO = { hold: 1.05, open: 1.55, light: 0.9 };
  function paintStage(now) {
    if (!ready) return;
    const dt = Math.min(0.05, now - last || 0.016); last = now;
    const size = KM.fit(canvas);
    if (size.w !== view.w || size.h !== view.h || size.k !== view.k) measure();
    const p = progress();
    if (intro !== null) {
      intro += dt * hurry;
      if (p > 0.02) { lit = 1; endIntro(); }
      else {
        const k = seg(intro, INTRO.hold, INTRO.hold + INTRO.open);
        if (intro >= INTRO.hold) root.classList.add('intro-open');
        const box = $('.intro__mark svg').getBoundingClientRect(), u = box.width / 1240;
        lit = seg(intro, INTRO.hold + INTRO.open * 0.78, INTRO.hold + INTRO.open + INTRO.light);
        if (k > 0) { KM.stage.opening(ctx, view, L, { x: box.left + 1024.5 * u, y: box.top + 62.95 * u, r: 61.58 * u }, k, now, soft(lit)); KM.grain(ctx, view.W, view.H); }
        if (k >= 0.62) root.classList.add('intro-copy');
        if (k >= 1) endIntro();
        return;
      }
    }
    lit = Math.min(1, lit + dt / INTRO.light);
    eased = Math.abs(p - eased) > 1.6 ? p : lerp(eased, p, 1 - Math.exp(-dt * 9));
    drift = lerp(drift, pointer, 0.05);
    KM.stage.frame(ctx, view, L, eased, now, { lit: soft(lit), drift });
    KM.grain(ctx, view.W, view.H);
    copy(eased);
  }

  if (KM.still) {
    /* Reduced motion: the hero is one still picture and the finished mark is another; the copy is plain text. */
    root.classList.add('is-still');
    const mark = $('.stage__still'), mctx = mark.getContext('2d');
    const drawStill = () => {
      measure(); KM.stage.frame(ctx, view, L, 0, 1.2);
      const v = KM.fit(mark), l = KM.stage.layout({ ...v, h: v.h * 1.25 });
      KM.stage.frame(mctx, v, l, 9, 1.2);
    };
    KM.load().then(drawStill).catch(() => root.classList.add('no-art'));
    window.addEventListener('resize', () => KM.load().then(drawStill));
  } else {
    measure();
    eased = progress();
    if (eased > 0.02) { endIntro(); lit = 1; }
    copy(eased);
    KM.load().then(() => { ready = true; }).catch(() => { root.classList.add('no-art'); endIntro(); });
    setTimeout(() => { if (!ready) endIntro(); }, 4500);
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pointer = (0.5 - e.clientX / window.innerWidth) * 16; }, { passive: true });
    KM.whileVisible(stage, paintStage);
    /* Any sign of impatience plays the rest of the opening quickly. */
    ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach((n) => window.addEventListener(n, () => { hurry = 5; }, { once: true, passive: true }));
  }

  /* ---------- header ---------- */
  const header = $('.header');
  const setHeader = () => header.classList.toggle('is-compact', window.scrollY > window.innerHeight * 0.12);
  setHeader(); window.addEventListener('scroll', setHeader, { passive: true });

  const menu = $('.menu'), toggle = $('.header__toggle');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open); toggle.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menu.inert = !open;
    $$('main, .footer').forEach((el) => { el.inert = open; });
    if (open) $('a', menu).focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); toggle.focus(); } });
  window.matchMedia('(min-width: 860px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    const link = $(`.header__nav a[href="#${e.target.id}"]`);
    if (link) { if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main [id]').forEach((s) => spy.observe(s));

  /* ---------- two circles that meet as you scroll ---------- */
  const venn = $('.venn');
  if (venn && !KM.still) {
    let open = 1;
    KM.whileVisible(venn, () => {
      const b = venn.getBoundingClientRect(), h = window.innerHeight;
      open = lerp(open, 1 - easeOut(clamp((h * 0.95 - b.top) / (h * 0.45 + b.height * 0.45))), 0.1);
      venn.style.setProperty('--open', open.toFixed(4));
      venn.style.setProperty('--warm', soft(seg(1 - open, 0.55, 1)).toFixed(3));
    });
  }

  /* ---------- quiet entrances ---------- */
  if (!KM.still) {
    root.classList.add('can-enter');
    const enter = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); enter.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $$('[data-enter]').forEach((el) => enter.observe(el));
  }

  /* ---------- contact ---------- */
  const form = $('.form'), meet = $('.meet canvas'), done = $('.form__done');
  const filled = () => {
    const email = form.elements.email;
    return [form.elements.name.value.trim() !== '', email.value !== '' && email.validity.valid, !!form.elements.who.value, !!form.elements.where.value].filter(Boolean).length / 4;
  };
  let near = 0, nearTo = 0, fire = 0, sent = false;
  const update = () => { nearTo = sent ? 1 : filled() * 0.8; };
  form.addEventListener('input', () => { update(); $$('[aria-invalid]', form).forEach((el) => { if (el.validity.valid) clearError(el); }); });

  const errorFor = (el) => $(`#${el.id}-error`);
  function clearError(el) { el.removeAttribute('aria-invalid'); errorFor(el).textContent = ''; }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [form.elements.name, form.elements.email].filter((el) => {
      clearError(el);
      if (el.validity.valid && el.value.trim()) return false;
      el.setAttribute('aria-invalid', 'true');
      errorFor(el).textContent = el.name === 'name' ? 'Add a name so I know what to call you.' : 'Add an email like name@example.com so I can write back.';
      return true;
    });
    if (bad.length) { bad[0].focus(); return; }
    sent = true; update();
    const box = form.parentElement;
    if (window.innerWidth >= 860) box.style.minHeight = `${box.offsetHeight}px`;
    form.hidden = true; done.hidden = false; $('h3', done).focus({ preventScroll: true });
    /* On a phone the moons sit above the form, so bring them back into view for the moment they meet. */
    if (window.innerWidth < 860) $('.contact h2').scrollIntoView({ behavior: KM.still ? 'auto' : 'smooth', block: 'start' });
  });
  $$('[data-who]').forEach((a) => a.addEventListener('click', () => {
    const option = $(`input[name="who"][value="${a.dataset.who}"]`);
    if (option) { option.checked = true; update(); }
  }));

  const mx = meet.getContext('2d');
  function paintMeet(t) {
    if (!KM.stage || !paintMeet.ready) return;
    const v = KM.fit(meet);
    near = KM.still ? nearTo : lerp(near, nearTo, 0.045);
    fire = KM.still ? (sent ? 1 : 0) : clamp(fire + (sent && near > 0.93 ? 0.02 : -0.02));
    /* The right moon waits. The left one comes in from the edge of the page as the form fills. */
    const bleed = parseFloat(getComputedStyle(meet).getPropertyValue('--bleed')) || 0;
    const r = Math.min((v.w - bleed) / 3.24, v.h / 2.06), final = r * KM.GAP, d = lerp(r * 2.2, final, near), away = d - final;
    const s = r * 0.00132, right = v.w - r * (v.w < 860 ? 1.12 : 1.02), mid = right - final / 2, moons = [{ x: right - d, y: v.h / 2, r }, { x: right, y: v.h / 2, r }];
    const moon = { x: KM.FIRE.x + (r * 0.95) / s, y: KM.FIRE.y - (r * 0.88) / s, r: (r * 0.14) / s };
    const cam = (shift) => ({ x: KM.FIRE.x - (mid + shift) / s, y: KM.FIRE.y - (v.h / 2 + r * 0.38) / s, s });
    mx.setTransform(v.k, 0, 0, v.k, 0, 0); mx.clearRect(0, 0, v.w, v.h);
    /* Each moon carries its own piece of the same hillside, with one person in it. Where the moons
       overlap, each side keeps its own half, so the two pieces only line up once the moons have met. */
    const piece = (half, clip) => { mx.save(); clip(); KM.paint(mx, v, cam(half === 'left' ? -away : 0), { t, moon, only: half }); mx.restore(); };
    piece('left', () => KM.clipTo(mx, [moons[0]]));
    piece('right', () => KM.clipTo(mx, [moons[1]]));
    if (d < r * 2) {
      const shared = KM.lens(moons[0], moons[1]);
      piece('left', () => { mx.clip(shared); mx.beginPath(); mx.rect(0, 0, mid - away / 2, v.h); mx.clip(); });
      mx.save(); mx.clip(shared); KM.paintFire(mx, v, cam(0), soft(fire), t); mx.restore();
    }
    mx.save(); mx.strokeStyle = '#ede6d8'; mx.lineWidth = 1.25; mx.globalAlpha = 0.55;
    moons.forEach((c) => { mx.beginPath(); mx.arc(c.x, c.y, c.r - 0.6, 0, 6.2832); mx.stroke(); }); mx.restore();
  }
  /* The same hillside once more, behind the footer. */
  const land = $('.footer__land'), fx = land.getContext('2d');
  function paintLand(t) {
    const v = KM.fit(land), w = $('.footer__word svg').getBoundingClientRect();
    /* The fire burns right above the two O's of the wordmark. */
    const x = v.w < 860 ? v.w / 2 : w.left + w.width * 0.826, s = Math.max(v.w / 2300, x / 1480, 0.42);
    const word = $('.footer__word').getBoundingClientRect(), box = land.getBoundingClientRect();
    const cam = { x: KM.FIRE.x - x / s, y: KM.FIRE.y - (word.top - box.top - 70 * s - 16) / s, s };
    fx.setTransform(v.k, 0, 0, v.k, 0, 0);
    KM.paint(fx, v, cam, { t, moon: { x: -9000, y: 0, r: 1 } }); KM.paintFire(fx, v, cam, 1, t); KM.grain(fx, v.W, v.H);
  }

  KM.load().then(() => {
    if (KM.still) { paintLand(1.2); window.addEventListener('resize', () => paintLand(1.2)); } else KM.whileVisible(land, paintLand);
    paintMeet.ready = true;
    if (KM.still) { const again = () => { update(); paintMeet(1.2); }; again(); form.addEventListener('input', again); form.addEventListener('submit', again); window.addEventListener('resize', again); }
    else KM.whileVisible(meet, paintMeet);
  }).catch(() => {});
  update();
})();
