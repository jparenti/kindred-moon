(() => {
  const root = document.documentElement;
  const all = (sel, from = document) => [...from.querySelectorAll(sel)];

  /* The lamp: one state, any number of switches. */
  const switches = all('[data-lamp]');
  const label = document.querySelector('[data-lamp-label]');
  const showLamp = () => {
    const on = root.classList.contains('lamp');
    switches.forEach((s) => s.setAttribute('aria-pressed', on));
    if (label) label.textContent = on ? 'Turn the lamp off' : 'Turn the lamp on';
    document.querySelector('meta[name="theme-color"]').content = on ? '#101b14' : '#28412f';
  };
  switches.forEach((s) => s.addEventListener('click', () => {
    const on = root.classList.toggle('lamp');
    try { localStorage.setItem('kindred-lamp', on ? 'on' : 'off'); } catch (e) { /* private window */ }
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
    say.setAttribute('role', 'paragraph');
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

  /* Evening falls at the end of the page, and the lamp comes on. */
  once(all('[data-evening]'), { threshold: 0.45 }, (el) => setTimeout(() => el.classList.add('is-lit'), 350));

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
