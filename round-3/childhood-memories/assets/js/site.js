(() => {
  const root = document.documentElement;
  const all = (sel, from = document) => [...from.querySelectorAll(sel)];

  /* The lamp: one state, any number of switches. */
  const switches = all('[data-lamp]');
  const globe = document.querySelector('.globe-button');
  const showLamp = () => {
    const on = root.classList.contains('lamp');
    all('.switch').forEach((s) => s.setAttribute('aria-pressed', on));
    if (globe) globe.firstElementChild.textContent = on ? 'Turn the lamp off' : 'Turn the lamp on';
  };
  const learned = () => globe && globe.classList.add('is-known'); // they've used it, so it stops pulsing
  if (!('arc' in root.dataset)) learned();
  switches.forEach((s) => s.addEventListener('click', () => {
    const on = root.classList.toggle('lamp');
    delete root.dataset.arc; // from here on the visitor decides
    learned();
    try { sessionStorage.setItem('kindred-lamp', on ? 'on' : 'off'); } catch (e) { /* private window */ }
    showLamp();
  }));
  showLamp();

  /* Header: steps aside on the way down, comes back on the way up. */
  const bar = document.querySelector('.bar');
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    bar.classList.toggle('is-solid', y > 80);
    if (Math.abs(y - last) > 6) {
      bar.classList.toggle('is-away', y > last && y > 240 && !bar.classList.contains('is-open'));
      last = y;
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menu = document.querySelector('.menu-button');
  const setMenu = (open) => {
    bar.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.addEventListener('click', () => setMenu(!bar.classList.contains('is-open')));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bar.classList.contains('is-open')) { setMenu(false); menu.focus(); }
  });
  matchMedia('(min-width: 1021px)').addEventListener('change', () => setMenu(false));

  /* Things settle in as they come into view. */
  const once = (els, options, fn) => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); }
    }), options);
    els.forEach((el) => io.observe(el));
  };
  once(all('.arrive'), { rootMargin: '0px 0px -12% 0px' }, (el) => el.classList.add('is-in'));

  /* The opening lines light up a word at a time. */
  const say = document.querySelector('.say');
  if (say) {
    const words = say.textContent.trim().split(/\s+/);
    say.setAttribute('aria-label', words.join(' '));
    say.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    const spans = all('.w', say);
    const light = () => {
      const box = say.getBoundingClientRect();
      const p = (innerHeight * 0.86 - box.top) / (box.height + innerHeight * 0.34);
      spans.forEach((s, i) => s.classList.toggle('on', p * spans.length > i));
    };
    addEventListener('scroll', light, { passive: true });
    addEventListener('resize', light);
    light();
  }

  /* On touch screens, the shelf nearest the middle lights itself. */
  const bays = all('.bay');
  if (bays.length && matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      e.target.classList.toggle('is-lit', e.isIntersecting);
    }), { rootMargin: '-34% 0px -34% 0px' });
    bays.forEach((b) => io.observe(b));
  }

  /* The drive home. Scrolling moves the car along and brings the morning; the moon stays where it is. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const speeds = { far: 0.10, mid: 0.26, near: 0.62 };
  const roll = (section, miles) => all('.land', section).forEach((land) => {
    const part = miles * speeds[land.classList[1]] % 1;
    land.style.transform = `translate3d(${-50 * part}%, 0, 0)`; // one tile is half the layer
  });
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const drive = document.querySelector('.drive');
  const beats = all('.beats p');
  const turns = [[0.02, 0.21], [0.25, 0.44], [0.48, 0.63], [0.79, 2]];
  const steer = () => {
    const box = drive.getBoundingClientRect();
    if (calm.matches) return { p: 0, m: box.bottom < innerHeight * 0.4 ? 1 : 0 };
    const p = -box.top / (box.height - innerHeight);
    return { p, m: ease(0.62, 0.82, p) };
  };
  const setDrive = () => {
    const { p, m } = steer();
    if (!calm.matches) {
      drive.style.setProperty('--m', m.toFixed(3));
      drive.style.setProperty('--first', (ease(0.5, 0.7, p)).toFixed(3));
      beats.forEach((b, i) => b.classList.toggle('is-on', p >= turns[i][0] - (i ? 0 : 0.2) && p < turns[i][1]));
    }
    if ('arc' in root.dataset && root.classList.contains('lamp') !== m < 0.5) {
      root.classList.toggle('lamp', m < 0.5);
      showLamp();
    }
    return p;
  };
  const rolling = new Set();
  let frame = 0;
  const go = (now) => {
    frame = 0;
    rolling.forEach((s) => roll(s, now / 26000 + (s === drive ? 1 + setDrive() * 2.4 : 0)));
    if (rolling.size) frame = requestAnimationFrame(go);
  };
  if (drive) {
    addEventListener('scroll', setDrive, { passive: true });
    addEventListener('resize', setDrive);
    setDrive();
  }
  [drive, ...all('[data-near]')].filter(Boolean).forEach((s) => {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) s.classList.add('is-near'); }, { rootMargin: '120% 0px' }).observe(s);
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !calm.matches) rolling.add(s); else rolling.delete(s);
      if (rolling.size && !frame) frame = requestAnimationFrame(go);
    }).observe(s);
  });

  /* Which topic am I reading? */
  const links = all('.index a');
  if (links.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-here', a.hash === `#${e.target.id}`));
    }), { rootMargin: '-30% 0px -60% 0px' });
    all('.topic').forEach((t) => io.observe(t));
  }

  /* The form. A preview: it checks what you typed and sends nothing. */
  const form = document.getElementById('book-form');
  if (form) {
    const problems = {
      name: (v) => (v.trim() ? '' : 'Please add your name, so I know what to call you.'),
      email: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'Please add an email I can write back to, like name@example.com.'),
    };
    const check = (id) => {
      const input = form.elements[id];
      const message = problems[id](input.value);
      document.getElementById(`${id}-error`).textContent = message;
      input.setAttribute('aria-invalid', Boolean(message));
      return !message;
    };
    Object.keys(problems).forEach((id) => form.elements[id].addEventListener('input', () => {
      if (form.elements[id].getAttribute('aria-invalid') === 'true') check(id);
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const wrong = Object.keys(problems).filter((id) => !check(id));
      if (wrong.length) { form.elements[wrong[0]].focus(); return; }
      const sent = document.getElementById('sent');
      form.hidden = true;
      sent.hidden = false;
      sent.focus({ preventScroll: true });
      sent.scrollIntoView({ block: 'center' });
    });
  }
})();
