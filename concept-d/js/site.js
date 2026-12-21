/* Puts it together: layout, scrolling, the menu and the form. */
(function () {
  'use strict';
  var KM = window.KM, clamp = KM.clamp, doc = document.documentElement;
  var q = function (s) { return document.querySelector(s); }, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  var heroEl = q('.hero'), whoEl = q('.who'), heroes = [], steps = all('.steps article');
  if (KM.still) {
    /* no pinned scene: the tangle and the two people become two plain pictures, one after the other */
    doc.classList.add('still');
    var one = heroEl.querySelector('.stage'), two = one.cloneNode(true);
    two.querySelector('.copy-a').remove(); one.querySelector('.copy-b').remove(); heroEl.appendChild(two);
    heroes = [new KM.Hero(one), new KM.Hero(two)];
  } else heroes = [new KM.Hero(heroEl.querySelector('.stage'))];
  var hero = heroes[heroes.length - 1];
  var who = new KM.Who(whoEl.querySelector('.stage')), pad = new KM.Pad(q('.pause')), hands = new KM.Hands(q('.art')), line = new KM.Line(q('#line'));
  var head = q('.site-head'), foot = q('.site-foot'), sheet = q('.sheet');
  var state = { p: 0, reveal: KM.still || scrollY > 40 ? 1 : 0, whoT: 0, whoReveal: KM.still ? 1 : 0, mx: 0, my: 0, tx: 0, ty: 0, time: 0 };
  KM.state = state; KM.line = line;

  /* ---------- layout ---------- */

  var size = '';
  function lay() {
    var width = doc.clientWidth;
    KM.layGrounds(width);
    heroes.forEach(function (h) { h.fit(); }); who.fit(); pad.fit(); hands.fit();
    var h = KM.box(hero.s.el), base = KM.still ? h.t : KM.box(heroEl).b - innerHeightNow();
    line.lay({ x: hero.outX, y: base + hero.outY }, { inX: who.inX, outX: who.outX, lean: who.lean, top: who.top });
    line.dotScale = KM.box(q('.i-dot')).w / 14;
    sheet.style.clipPath = 'path("' + KM.sheetPath(sheet.offsetWidth, sheet.offsetHeight) + '")';
    var small = who.s.small;
    /* offsets, not boxes: on a phone these are sticky and a box would report where they are stuck */
    steps.forEach(function (s) { s.style.position = 'static'; });
    who.centres = steps.map(function (s) { var b = KM.box(s); return small ? b.t : b.y; });
    steps.forEach(function (s) { s.style.position = ''; });
    whoBox = KM.box(whoEl); heroBox = KM.box(heroEl); padBox = KM.box(q('.pause')); conBox = KM.box(q('.contact'));
    size = width + 'x' + document.body.offsetHeight; dirty = true;
  }
  var whoBox, heroBox, padBox, conBox, dirty = true, waiting = 0;
  function innerHeightNow() { return hero.s.h; }
  function relay() { clearTimeout(waiting); waiting = setTimeout(function () { if (doc.clientWidth + 'x' + document.body.offsetHeight !== size) lay(); }, 90); }

  /* ---------- every frame ---------- */

  function frame(dt) {
    var y = Math.max(0, scrollY), H = innerHeight, max = document.body.offsetHeight - H;
    state.time += dt;
    state.mx += (state.tx - state.mx) * (1 - Math.exp(-dt * 3)); state.my += (state.ty - state.my) * (1 - Math.exp(-dt * 3));

    /* opening */
    if (KM.still) { if (dirty) { heroes[0].draw(0, 1, 0, 0, 0); heroes[1].draw(1, 1, 0, 0, 0); } }
    else if (y < heroBox.b) {
      state.p += (clamp(y / (heroBox.h - hero.s.h)) - state.p) * (1 - Math.exp(-dt * 8));
      if (state.reveal < 1) state.reveal = Math.min(1, state.reveal + dt / 3.4);
      var r = state.reveal; r = r < 0.5 ? 2 * r * r : 1 - Math.pow(-2 * r + 2, 2) / 2;
      hero.draw(state.p, y > 200 ? 1 : r, state.time, state.mx, state.my);
    }

    /* who I work with */
    if (y + H > whoBox.t - 80 && y < whoBox.b + 80) {
      var c = who.centres, phone = who.s.small, v = y + (phone ? 0 : H * 0.5), t = 0, raw = 0;
      for (var i = 0; i < 3; i++) if (v > c[i]) { var u = clamp((v - c[i]) / (c[i + 1] - c[i])); raw = i + u; t = i + (KM.still ? Math.round(u) : clamp(phone ? (u - 0.4) / 0.45 : (u - 0.2) / 0.56)); }
      state.whoT += (t - state.whoT) * (KM.still ? 1 : 1 - Math.exp(-dt * 7));
      if (y + H * 0.62 > whoBox.t + who.top) state.whoReveal = Math.min(1, state.whoReveal + dt / 2.6);
      if (y > whoBox.t + who.top + H * 0.5) state.whoReveal = 1;
      who.draw(state.whoT, KM.smooth(state.whoReveal), state.time);
      /* on a phone the words hold still under the picture and change over; on a wide screen they simply scroll */
      steps.forEach(function (s, k) {
        var d = raw - k;
        s.style.opacity = !phone ? '' : (d >= 0 ? 1 - KM.smooth((d - 0.42) / 0.2) : KM.smooth((d + 0.4) / 0.24)).toFixed(3);
      });
    }

    if (y + H > padBox.t && y < padBox.b) pad.tick(dt);
    if (y + H > conBox.t && y < conBox.b) hands.tick(dt);

    /* the pen keeps to about two thirds of the way down the screen, and reaches the bottom by the end of the page */
    var limit = y + H * (0.68 + 0.4 * KM.smooth((y - (max - H * 0.75)) / (H * 0.72)));
    if (y >= max - 2) limit = 1e9;
    line.tick(dt, limit, y, H);
    line.pen.classList.toggle('on', line.started && !(line.held && state.whoReveal > 0) && !line.landed);
    if (line.landed) foot.classList.add('landed');

    var g = KM.grounds[KM.groundAt(KM.width / 2, y + 44)];
    head.dataset.on = g.kind === 'ink' ? 'dark' : 'light';
    dirty = false;
  }
  KM.frame = frame; KM.lay = lay;

  var then = 0;
  function loop(now) { if (!KM.paused) frame(Math.min(0.05, (now - then) / 1000 || 0)); then = now; requestAnimationFrame(loop); }

  var lastY = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY;
    if (Math.abs(y - lastY) > 6) { head.classList.toggle('away', y > lastY && y > innerHeight * 0.5); lastY = y; }
  }, { passive: true });
  if (matchMedia('(pointer: fine)').matches && !KM.still) addEventListener('pointermove', function (e) { state.tx = e.clientX / innerWidth * 2 - 1; state.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  lay(); doc.classList.add('ready'); requestAnimationFrame(loop);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lay);
  addEventListener('load', lay);
  if (window.ResizeObserver) new ResizeObserver(relay).observe(document.body); else addEventListener('resize', relay);

  /* thoughts arrive as the line reaches them */
  var seen = new IntersectionObserver(function (list) { list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }); }, { rootMargin: '0px 0px -16% 0px' });
  all('.thoughts li').forEach(function (li) { seen.observe(li); });

  /* ---------- menu ---------- */

  var btn = q('.menu-btn'), nav = q('#nav');
  function menu(open) {
    head.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : ''; q('#main').inert = open; foot.inert = open;
  }
  btn.addEventListener('click', function () { menu(!head.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && head.classList.contains('open')) { menu(false); btn.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', function () { menu(false); });

  /* ---------- form: every answer brings the hands closer ---------- */

  var form = q('#hello'), nameF = q('#f-name'), mail = q('#f-email'), msg = q('#f-msg'), sent = q('.sent');
  var okMail = function () { return /^\S+@\S+\.\S+$/.test(mail.value.trim()); };
  function closer() { hands.goal = (nameF.value.trim() ? 0.24 : 0) + (okMail() ? 0.26 : 0) + (form.querySelector('[name="for"]:checked') ? 0.18 : 0) + (msg.value.trim() ? 0.14 : 0); }
  function mark(field, err, bad) { field.setAttribute('aria-invalid', bad); err.hidden = !bad; if (bad) field.setAttribute('aria-describedby', err.id); else field.removeAttribute('aria-describedby'); return bad; }
  form.addEventListener('input', function (e) {
    if (e.target === nameF && nameF.value.trim()) mark(nameF, q('#e-name'), false);
    if (e.target === mail && okMail()) mark(mail, q('#e-email'), false);
    closer();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var a = mark(nameF, q('#e-name'), !nameF.value.trim()), b = mark(mail, q('#e-email'), !okMail());
    if (a || b) { (a ? nameF : mail).focus(); return; }
    hands.goal = 1; sent.hidden = false; sent.focus({ preventScroll: true });
    form.querySelector('.btn').disabled = true;
  });
})();
