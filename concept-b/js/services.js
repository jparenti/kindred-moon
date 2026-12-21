/*
 * The three service pictures. Each is a different set of circles over one square scene:
 * a small moon leaning on a large one, a moon and its reflection, and a household of moons.
 * The scene is unlit in each circle and lit where circles overlap. They drift together on scroll.
 */
(() => {
  const { clamp, lerp, seg, soft, easeOut } = KM;

  /* view: the part of the 1500 x 1500 scene shown. from: where each circle starts, relative to where it ends. */
  const SETS = {
    teens: {
      view: [10, 270, 1250, 1230],
      circles: [{ x: 540, y: 800, r: 520, from: [-200, -90] }, { x: 930, y: 1165, r: 320, from: [330, 10] }],
    },
    women: {
      view: [320, 160, 860, 1330],
      circles: [{ x: 750, y: 580, r: 408, from: [0, -190] }, { x: 750, y: 1072, r: 408, from: [0, 15] }],
    },
    families: {
      view: [215, 580, 1020, 810],
      circles: [
        { x: 560, y: 920, r: 330, from: [-260, -60] }, { x: 915, y: 945, r: 305, from: [260, -50] },
        { x: 672, y: 1190, r: 200, from: [-190, 90] }, { x: 893, y: 1210, r: 165, from: [220, 90] },
      ],
    },
  };
  /* The canvas is this much larger than the figure on every side, so circles can start further out. */
  const PAD = 0.22;

  function start(figure) {
    const canvas = figure.querySelector('canvas'), name = figure.dataset.moons, set = SETS[name];
    const [vx, vy, vw, vh] = set.view, ctx = canvas.getContext('2d');
    let alone, lit, at = KM.still ? 1 : 0;

    const target = () => {
      const b = figure.getBoundingClientRect(), h = window.innerHeight;
      return clamp((h * 0.98 - b.top) / (h * 0.5 + b.height * 0.42));
    };

    /* The scene with its mirror image on either side, for circles that drift past the edge. */
    function scene(img) {
      ctx.drawImage(img, 0, 0, 1500, 1500);
      ctx.save(); ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, 1500, 1500); ctx.drawImage(img, -3000, 0, 1500, 1500);
      ctx.restore();
    }

    function draw(t) {
      if (!lit) return;
      const v = KM.fit(canvas), s = v.w / (vw * (1 + PAD * 2));
      at = KM.still ? 1 : lerp(at, target(), 0.09);
      const move = easeOut(at), glow = soft(seg(at, 0.62, 1));
      const now = set.circles.map((c, i) => {
        const sway = KM.still ? 0 : 5;
        return { x: c.x + c.from[0] * (1 - move) + Math.sin(t * 0.5 + i * 2) * sway, y: c.y + c.from[1] * (1 - move) + Math.cos(t * 0.42 + i * 2.6) * sway, r: c.r };
      });
      ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
      ctx.clearRect(0, 0, v.w, v.h);
      ctx.scale(s, s); ctx.translate(vw * PAD - vx, vh * PAD - vy);
      ctx.save(); KM.clipTo(ctx, now); scene(alone); ctx.restore();
      const shared = new Path2D();
      now.forEach((a, i) => now.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) shared.addPath(KM.lens(a, b)); }));
      const flicker = KM.still ? 1 : 0.95 + Math.sin(t * 2.1) * 0.025 + Math.sin(t * 5.3) * 0.02;
      ctx.save(); ctx.clip(shared); ctx.globalAlpha = glow * flicker; scene(lit); ctx.restore();
      ctx.save(); KM.clipTo(ctx, now); ctx.strokeStyle = '#ede6d8'; ctx.lineWidth = 1.5 / s; ctx.globalAlpha = 0.6; ctx.stroke(shared); ctx.restore();
      KM.grain(ctx, v.W, v.H);
    }

    Promise.all([KM.image(`${name}-alone`), KM.image(`${name}-lit`)]).then(([a, b]) => {
      alone = a; lit = b; figure.classList.add('is-ready');
      if (KM.still) { draw(0); window.addEventListener('resize', () => draw(0)); }
      else { draw(0); KM.whileVisible(figure, draw); }
    }).catch(() => figure.classList.add('is-missing'));
  }

  /* Hold the artwork back until the visitor is getting close to it. */
  const near = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target); start(e.target);
  }), { rootMargin: '120% 0px' });
  document.querySelectorAll('[data-moons]').forEach((f) => near.observe(f));
})();
