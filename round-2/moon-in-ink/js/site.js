(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);

  const head = document.querySelector('.head'), menu = document.querySelector('.menu');
  const setMenu = (open) => { head.classList.toggle('is-open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(!head.classList.contains('is-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && head.classList.contains('is-open')) { setMenu(false); menu.focus(); } });
  matchMedia('(min-width: 1081px)').addEventListener('change', () => setMenu(false));

  /* The hands start a little apart and drift toward each other. They never quite touch. */
  const hands = document.querySelector('[data-reach]');
  if (hands && !calm) {
    const t0 = performance.now();
    const tick = (now) => {
      const p = clamp((now - t0) / 2600);
      hands.style.setProperty('--apart', (5 * (1 - (1 - (1 - p) ** 3))).toFixed(3));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* The turning line. Every stroke is Josh's, pushed forward or back in space. Seen from the side it is a tangle;
     turned to face you it is exactly the original drawing. */
  const turn = document.querySelector('[data-turn]');
  if (turn) {
    const canvas = turn.querySelector('canvas'), g = canvas.getContext('2d'), stage = turn.querySelector('.stage');
    const { strokes, moon: [mx, my, mr] } = window.ART.flight;
    /* Depth depends only on where a point sits, so strokes that touch in the drawing stay joined in space. */
    const depth = (x, y) => 230 * Math.sin(x / 74 + 1.3) + 190 * Math.sin(y / 58 + x / 160) + 90 * Math.sin((x - y) / 37);
    const line = strokes.map((s) => s.map(([x, y, w]) => [x - mx, y - my, depth(x, y), Math.max(w, 2.2)]));
    let W, H, scale, cx, cy, last = -1;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = stage.clientWidth; H = stage.clientHeight;
      canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      const narrow = W < 760;
      scale = narrow ? Math.min(W / 900, H * .62 / 1000) : Math.min(H * .96 / 1010, W / 1500);
      cx = W * (narrow ? .5 : .64); cy = H * (narrow ? .4 : .5);
      stage.style.setProperty('--mx', `${cx}px`); stage.style.setProperty('--my', `${cy}px`); stage.style.setProperty('--md', `${mr * 2 * scale}px`);
      last = -1; frame();
    };
    const draw = (p) => {
      const q = 1 - ease(clamp((p - .1) / .62)), a = q * 1.75, b = q * -.62, spin = q * .5;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cs = Math.cos(spin), ss = Math.sin(spin);
      g.clearRect(0, 0, W, H);
      g.lineCap = g.lineJoin = 'round';
      for (const s of line) {
        let px, py;
        for (let k = 0; k < s.length; k++) {
          const [x, y, z, w] = s[k];
          const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
          const f = (1 + q * z2 / 2600) * (1 - q * .22), X = cx + (x1 * cs - y1 * ss) * f * scale, Y = cy + (x1 * ss + y1 * cs) * f * scale;
          if (k) {
            const over = q > .001 && (X - cx) ** 2 + (Y - cy) ** 2 < (mr * scale - 1) ** 2;
            g.strokeStyle = over ? '#091321' : '#f2d4b4';
            g.lineWidth = Math.max(w * scale * f, 1.1);
            g.beginPath(); g.moveTo(px, py); g.lineTo(X, Y); g.stroke();
          }
          px = X; py = Y;
        }
      }
    };
    const frame = () => {
      const r = turn.getBoundingClientRect();
      const p = calm ? 1 : clamp(-r.top / (r.height - H));
      if (Math.abs(p - last) < .0004) return;
      last = p; draw(p);
      stage.style.setProperty('--a', clamp(1 - (p - .28) / .12)); stage.style.setProperty('--b', clamp((p - .66) / .1));
    };
    addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
    addEventListener('resize', size);
    size();
  }

  const form = document.getElementById('hello');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [['name', (v) => v.trim(), 'I’d love to know what to call you.'], ['email', (v) => /^\S+@\S+\.\S+$/.test(v.trim()), 'I need an email like name@example.com to write back.']].filter(([id, ok, msg]) => {
      const input = form.elements[id], fine = ok(input.value);
      document.getElementById(`e-${id}`).textContent = fine ? '' : msg; input.setAttribute('aria-invalid', !fine);
      return !fine;
    });
    if (bad.length) { form.elements[bad[0][0]].focus(); return; }
    form.hidden = true; const sent = document.querySelector('.sent'); sent.hidden = false; sent.focus();
  });
})();
