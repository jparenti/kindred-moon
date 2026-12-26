/* The Adjust panel: flip between the sets of pictures, the color harmonies, wide or close small scenes and the headline fonts, and try type sizes, weights,
   spacing, colors, tint and grain on the real page.
   It is only a tool for the design round. To remove it, delete its <script> line in index.html and this
   file. Nothing else depends on it.

   Every control writes a CSS variable from the top of css/site.css onto <html>, so a setting that is
   picked here can be copied into that file as the new default. Changes are kept in this browser. Type
   settings are shared by the themes; colors, tint and grain belong to the theme they were picked in. The
   size, weight and spacing of the headlines belong to the headline font they were picked in, so each font
   can be tuned on its own and the two compared at their best. */
(function () {
  'use strict';
  const KM = window.KM || {}, root = document.documentElement, KEY = 'golden-dot-5b-adjust';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = (v, n) => +v.toFixed(n);

  /* ---------- what can be changed ---------- */
  /* name, where it is used, size on a 1440 px wide screen and on a phone (they set its place on the type scale) */
  const STYLES = {
    h1: ['H1', 'The opening headline and “Let’s talk”', 67, 36.6],
    h2: ['H2', 'Section titles', 53.6, 32.3],
    big: ['Large text', 'The statement and the lines on the drive', 46.8, 27.4],
    h3: ['H3', 'Teens, Women, Families, Why Kindred Moon, Good questions', 36.8, 27.4],
    h4: ['H4', 'Small titles and questions', 23.6, 21.6],
    lead: ['Intro text', 'The first lines of a section', 23.6, 20.2],
    body: ['Body', 'Paragraphs and the form', 16, 16],
    small: ['Small print', 'Notes and the footer', 13.6, 13.6],
    label: ['Labels', 'Menu and buttons', 12.24, 12.24]
  };
  const SCALES = ['h1', 'h2', 'big', 'h3', 'h4', 'lead'];      // these grow and shrink with the scale; the last three follow the body size
  const RATIO = 1.25, BODY = 16, MAIN = 'issey';
  const COLORS = [
    ['--cta', 'Main button'], ['--cta-text', 'Main button text'], ['--cta-2', 'Send button'], ['--cta-2-text', 'Send button text'],
    ['--gold', 'Dot and moon print'], ['--brass', 'Outlines'], ['--ink', 'Dark green'], ['--paper', 'Light sections'], ['--wheat', 'Warm section'], ['--charcoal', 'Dark text'], ['--porcelain', 'Light text']
  ];
  /* the headline fonts to flip between: name, css, and the weights it has. Sentient is a variable font, so every number in between works.
     Issey, the standard one, is only here in one weight, and Hedvig only has one */
  const FACES = {
    issey: { name: 'TWK Issey', css: '"Issey KM", "Hedvig KM", Georgia, serif', from: 400, to: 400, step: 1, weight: 400 },
    hedvig: { name: 'Hedvig', css: '"Hedvig KM", Georgia, serif', from: 400, to: 400, step: 1, weight: 400 },
    season: { name: 'Season Mix', css: '"Season Mix-TRIAL", "Season Mix", "Hedvig KM", Georgia, serif', from: 100, to: 900, step: 10, weight: 400 },
    newsreader: { name: 'Newsreader', css: '"Newsreader KM", Georgia, serif', from: 200, to: 800, step: 1, weight: 460 },
    recoleta: { name: 'Recoleta', css: '"Recoleta DEMO", "Recoleta Regular DEMO", "Recoleta", "Hedvig KM", Georgia, serif', from: 400, to: 400, step: 1, weight: 400 },
    sentient: { name: 'Sentient', css: '"Sentient KM", "Hedvig KM", Georgia, serif', from: 200, to: 700, step: 1, weight: 380 }
  };
  const FONTS = {
    ...Object.fromEntries(Object.values(FACES).map(f => [f.name, f.css])),
    'Geist': '"Geist KM", system-ui, sans-serif'
  };
  const BLENDS = { 'Soft wash': 'soft-light', 'Color': 'color', 'Darken': 'multiply', 'Lighten': 'screen', 'Flat': 'normal' };

  const css = getComputedStyle(root), read = n => css.getPropertyValue(n).trim();
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'; probe.setAttribute('aria-hidden', 'true');
  const asHex = value => { probe.style.color = ''; probe.style.color = value; const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]; return '#' + m.slice(0, 3).map(v => Math.round(+v).toString(16).padStart(2, '0')).join(''); };
  document.body.appendChild(probe);

  /* ---------- the settings: only what differs from the site is stored ---------- */
  const THEMES = { new: 'New pictures', midjourney: 'Previous pictures', dusk: 'Deep rose dusk', pine: 'Muted pine' };
  const themed = k => /^(--|tint|grain)/.test(k), faced = k => k === 'weight' || /^(h1|h2|big|h3|h4|lead)\.(size|weight|line|track)$/.test(k);
  let look = KM.look(), store = { type: {}, ...Object.fromEntries(Object.keys(FACES).map(k => [k, {}])), new: {}, midjourney: {}, dusk: {}, pine: {} };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { /* private window, or storage is off */ }
  const asked = new URLSearchParams(location.search).get('font');      // ?font=sentient in the address opens it with that font
  if (KM.harmony()) store.type.harmony = KM.harmony(); else delete store.type.harmony;      // the ones the page opened with
  if (root.dataset.scenes) store.type.scenes = root.dataset.scenes; else delete store.type.scenes;
  const text = new URLSearchParams(location.search).get('body');       // and ?body=issey with the paragraphs in Issey
  if (text === 'issey') store.type.text = text; else if (text === 'geist') delete store.type.text;
  if (asked in FACES) { if (asked === MAIN) delete store.type.face; else store.type.face = asked; }
  const together = () => ({ ...store.type, ...store[store.type.face || MAIN], ...store[look] });
  let set = together();
  const face = () => get('face', MAIN);
  const remember = () => {
    const part = f => Object.fromEntries(Object.entries(set).filter(([k]) => f(k)));
    store.type = part(k => !themed(k) && !faced(k)); store[face()] = part(faced); store[look] = part(themed);
    try { localStorage.setItem(KEY, JSON.stringify(store)); localStorage.setItem('golden-dot-5b-look', look); } catch (e) { /* fine without it */ }
  };
  const get = (k, d) => (k in set ? set[k] : d);
  const written = new Set();
  const write = (n, v) => { if (v === undefined || v === null) root.style.removeProperty(n); else { root.style.setProperty(n, v); written.add(n); } };
  const ratio = () => get('ratio', RATIO), body = () => get('body', BODY);
  const place = (px, k) => (SCALES.includes(k) ? Math.log(px / BODY) / Math.log(RATIO) : 0);      // how many steps above the body size

  let timer = 0;
  function apply(quiet) {
    written.forEach(n => root.style.removeProperty(n)); written.clear();
    if (face() === 'hedvig') delete root.dataset.face; else root.dataset.face = face();
    if (set.text) root.dataset.body = set.text; else delete root.dataset.body;
    Object.keys(STYLES).forEach(k => {
      const [, , desk, phone] = STYLES[k], own = get(k + '.size', 1), grow = ratio() / RATIO, b = body() / BODY;
      const big = own * b * Math.pow(grow, place(desk, k)), small = own * b * Math.pow(grow, place(phone, k));
      if (Math.abs(big - 1) > .0005) write(`--${k}-k`, round(big, 4));
      if (Math.abs(small - 1) > .0005) write(`--${k}-s`, round(small, 4));
      write(`--${k}-f`, set[k + '.font'] && (FONTS[set[k + '.font']] || `"${set[k + '.font'].replace(/"/g, '')}", ${k === 'body' || k === 'small' || k === 'label' ? '"Geist KM", sans-serif' : '"Hedvig KM", serif'}`));
      write(`--${k}-w`, get(k + '.weight', SCALES.includes(k) ? set.weight : undefined)); write(`--${k}-lh`, set[k + '.line']);
      write(`--${k}-ls`, k + '.track' in set ? set[k + '.track'] + 'em' : null);
    });
    write('--label-case', set['label.case']);
    COLORS.forEach(([n]) => write(n, set[n]));
    write('--tint', set.tint); write('--tint-a', set['tint.a']); write('--tint-mode', set['tint.mode']); write('--tint-drive', set['tint.drive']);
    write('--sky-grain', set['grain.sky']); write('--ground-grain', set['grain.dark']); write('--paper-grain', set['grain.light']);
    KM.calm = get('grain.pictures', .7) * -1 + 1; KM.ground = set['--ink'] || null;
    if (KM.moon && KM.moon.ink) KM.moon.ink();
    if (KM.redraw) { clearTimeout(timer); timer = setTimeout(KM.redraw, 60); }
    if (!quiet) remember();
  }
  const change = (k, v, standard) => { if (v === standard || v === undefined || v === '') delete set[k]; else set[k] = v; apply(); draw(); };

  /* what a style looks like now, in this window */
  const size = k => { probe.style.fontSize = `var(--${k})`; return parseFloat(getComputedStyle(probe).fontSize); };
  const standard = {};      // the values in site.css
  const learn = () => { const keep = set; set = { ...(keep.face && { face: keep.face }), ...(keep.text && { text: keep.text }) }; apply(true); Object.keys(STYLES).forEach(k => { standard[k] = { weight: +read(`--${k}-w`), line: +read(`--${k}-lh`), track: parseFloat(read(`--${k}-ls`)) || 0, own: k === 'label' || (!keep.text && (k === 'body' || k === 'small')) ? 'Geist' : k === 'body' || k === 'small' ? 'TWK Issey' : null }; }); COLORS.forEach(([n]) => { standard[n] = asHex(`var(${n})`); }); standard.tint = asHex('var(--tint)'); standard.sky = +read('--sky-grain'); standard.dark = +read('--ground-grain'); standard.light = +read('--paper-grain'); set = keep; apply(true); };
  const hasFont = name => { const x = document.createElement('canvas').getContext('2d'), t = 'Kindred Moon 0123 wgy'; const w = f => { x.font = `72px ${f}`; return x.measureText(t).width; }; return ['monospace', 'serif'].some(f => Math.abs(w(`"${name}", ${f}`) - w(f)) > .5); };

  /* ---------- the panel ---------- */
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;z-index:60;inset:auto;'; document.body.appendChild(host);
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `<style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: "Geist KM", system-ui, sans-serif; }
    [hidden] { display: none !important; }
    .open { position: fixed; left: 20px; bottom: 20px; min-height: 46px; padding: 0 20px 0 16px; border: 0; border-radius: 99px; background: #1b211d; color: #f5f3ee; font-size: 15px; font-weight: 500; display: flex; align-items: center; gap: 10px; cursor: pointer; box-shadow: 0 2px 14px rgb(0 0 0 / .28), 0 0 0 1px rgb(255 255 255 / .14); }
    .open svg { width: 18px; height: 18px; stroke: #e5c17c; fill: none; stroke-width: 1.8; stroke-linecap: round; }
    .panel { position: fixed; top: 16px; bottom: 16px; right: 16px; width: 336px; display: flex; flex-direction: column; background: #1b211d; color: #f1eee6; border-radius: 14px; box-shadow: 0 10px 44px rgb(0 0 0 / .38), 0 0 0 1px rgb(255 255 255 / .12); font-size: 13.5px; line-height: 1.4; overflow: hidden; }
    .panel.left { right: auto; left: 16px; }
    header, footer { display: flex; align-items: center; gap: 8px; padding: 12px 14px 12px 18px; }
    header { border-bottom: 1px solid rgb(255 255 255 / .1); }
    header b { font-size: 15px; font-weight: 600; margin-right: auto; }
    footer { border-top: 1px solid rgb(255 255 255 / .1); padding: 12px 14px; }
    .scroll { overflow: auto; flex: 1; padding: 4px 18px 22px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #56605a transparent; }
    button { font-size: 13px; font-weight: 500; color: inherit; background: rgb(255 255 255 / .09); border: 0; border-radius: 8px; min-height: 34px; padding: 0 12px; cursor: pointer; }
    button:hover { background: rgb(255 255 255 / .17); }
    button.main { background: #e5c17c; color: #1c1c1a; flex: 1; }
    button.main:hover { background: #f0d195; }
    button.icon { width: 34px; padding: 0; font-size: 17px; line-height: 1; }
    :focus-visible { outline: 2px solid #e5c17c; outline-offset: 2px; }
    h3 { font-size: 13.5px; font-weight: 600; margin: 22px 0 10px; }
    p { margin: 0 0 10px; color: #b9bfb8; }
    .row { display: grid; grid-template-columns: 92px 1fr 62px; align-items: center; gap: 10px; min-height: 36px; }
    .row.wide { grid-template-columns: 92px 1fr; }
    .row label, .row > span { color: #d9dbd4; }
    input[type=range] { width: 100%; margin: 0; accent-color: #e5c17c; height: 24px; cursor: pointer; }
    input[type=number], input[type=text], select, textarea { width: 100%; min-height: 32px; border-radius: 7px; border: 1px solid rgb(255 255 255 / .18); background: #111613; color: #f5f3ee; font-size: 13.5px; padding: 4px 8px; }
    input[type=number] { appearance: textfield; -moz-appearance: textfield; text-align: right; font-variant-numeric: tabular-nums; }
    input::-webkit-inner-spin-button { display: none; }
    .styles { display: grid; gap: 2px; margin: 0 -8px; }
    .styles button { display: grid; grid-template-columns: 1fr auto 58px; gap: 10px; align-items: center; text-align: left; background: none; border-radius: 8px; padding: 0 8px; min-height: 34px; font-variant-numeric: tabular-nums; }
    .styles button:hover { background: rgb(255 255 255 / .07); }
    .styles button[aria-pressed=true] { background: rgb(229 193 124 / .18); box-shadow: inset 0 0 0 1px rgb(229 193 124 / .55); }
    .styles i { font-style: normal; font-weight: 400; color: #a9b0a8; }
    .styles i:last-child { text-align: right; color: #f1eee6; }
    .one { margin-top: 10px; padding: 12px 12px 8px; border-radius: 10px; background: rgb(255 255 255 / .05); }
    .one > div:first-child { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
    .one b { font-weight: 600; }
    .one .row { grid-template-columns: 80px 1fr 58px; }
    .one .row.wide { grid-template-columns: 80px 1fr; }
    .themes { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 12px; background: #111613; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .12); }
    .themes button { display: grid; align-content: start; justify-items: start; gap: 7px; padding: 6px 6px 8px; background: none; border-radius: 9px; text-align: left; line-height: 1.25; }
    .themes button:hover { background: rgb(255 255 255 / .07); }
    .themes button[aria-checked=true] { background: rgb(229 193 124 / .2); box-shadow: inset 0 0 0 1.5px #e5c17c; }
    .themes i { display: block; width: 100%; height: 44px; border-radius: 5px; }
    .themes [aria-busy=true] { opacity: .55; }
    .themes i.dots { display: flex; align-items: center; justify-content: center; background: linear-gradient(#3b5873, #63717a); }
    .dots u { width: 22px; height: 22px; border-radius: 50%; margin: 0 -3px; }
    .faces { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px; padding: 4px; margin-bottom: 8px; border-radius: 12px; background: #111613; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .12); }
    .faces button { display: grid; justify-items: start; gap: 2px; padding: 8px 9px 9px; background: none; border-radius: 9px; text-align: left; line-height: 1.25; }
    .faces button:hover { background: rgb(255 255 255 / .07); }
    .faces button[aria-checked=true] { background: rgb(229 193 124 / .2); box-shadow: inset 0 0 0 1.5px #e5c17c; }
    .faces i { font-style: normal; font-size: 27px; line-height: 1.15; }
    .link { min-height: 28px; padding: 0 6px; background: none; color: #e5c17c; }
    .note { margin: 8px 0 4px; font-size: 12.5px; }
    .swatches { display: grid; grid-template-columns: 1fr; }
    .sw { display: grid; grid-template-columns: 34px 1fr 86px; gap: 10px; align-items: center; min-height: 40px; }
    input[type=color] { width: 34px; height: 30px; padding: 0; border: 0; border-radius: 7px; background: none; cursor: pointer; }
    input[type=color]::-webkit-color-swatch-wrapper { padding: 0; }
    input[type=color]::-webkit-color-swatch { border: 1px solid rgb(255 255 255 / .3); border-radius: 7px; }
    .out { padding: 0 14px 12px; }
    .out textarea { height: 96px; resize: none; font-size: 12px; }
    @media (max-width: 680px) { .panel, .panel.left { top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; height: min(56vh, 480px); } .side { display: none; } .open { left: 14px; bottom: 14px; } }
  </style>
  <button class="open" type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h7M15 6h2M3 14h2M10 14h7"/><circle cx="12.5" cy="6" r="2.3"/><circle cx="7.5" cy="14" r="2.3"/></svg>Adjust</button>
  <div class="panel" role="dialog" aria-label="Adjust pictures, type and color" hidden>
    <header><b>Adjust</b><button type="button" class="peek" title="Hold to see the page without your changes">Hold to compare</button><button type="button" class="icon side" aria-label="Move the panel to the other side" title="Move to the other side">⇄</button><button type="button" class="icon close" aria-label="Close the panel">×</button></header>
    <div class="scroll"></div>
    <div class="out" hidden><p class="said"></p><textarea readonly aria-label="Your settings"></textarea></div>
    <footer><button type="button" class="main copy">Copy my settings</button><button type="button" class="reset">Reset all</button></footer>
  </div>`;
  const $ = s => ui.querySelector(s), panel = $('.panel'), box = $('.scroll'), out = $('.out');
  const el = (html, parent) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstChild; parent.appendChild(n); return n; };

  const season = hasFont('Season Mix-TRIAL') || hasFont('Season Mix'), recoleta = ['Recoleta DEMO', 'Recoleta Regular DEMO', 'Recoleta'].some(hasFont);
  let picked = 'h1', refresh = [], ids = 0;
  const draw = () => refresh.forEach(f => f());
  /* a slider with a number next to it. at() gives the value now, to(v) sets it */
  function slider(parent, name, min, max, step, unit, at, to) {
    const id = 'c' + ids++, places = (String(step).split('.')[1] || '').length;
    const r = el(`<div class="row"><label for="${id}">${name}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}"><input type="number" step="${step}" aria-label="${name}${unit ? ' in ' + unit : ''}"></div>`, parent);
    const [bar, num] = r.querySelectorAll('input');
    bar.addEventListener('input', () => to(+bar.value));
    num.addEventListener('change', () => { if (num.value !== '' && isFinite(num.value)) to(clamp(+num.value, min * .5 - Math.abs(min) * .5, max * 2)); draw(); });
    const show = () => { const v = at(); bar.value = v; if (ui.activeElement !== num) num.value = v.toFixed(places); };
    refresh.push(show); return r;
  }
  function choice(parent, name, options, at, to) {
    const id = 'c' + ids++, r = el(`<div class="row wide"><label for="${id}">${name}</label><select id="${id}">${options.map(o => `<option>${o}</option>`).join('')}</select></div>`, parent), s = r.querySelector('select');
    s.addEventListener('change', () => to(s.value)); refresh.push(() => { s.value = at(); }); return r;
  }
  function color(parent, name, at, to) {
    const r = el(`<div class="sw"><input type="color" aria-label="${name}"><span>${name}</span><input type="text" spellcheck="false" maxlength="7" aria-label="${name}, as a hex code"></div>`, parent), [well, text] = r.querySelectorAll('input');
    well.addEventListener('input', () => to(well.value));
    text.addEventListener('change', () => { const v = text.value.trim().replace(/^#?/, '#').toLowerCase(); if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(v)) to(asHex(v)); draw(); });
    refresh.push(() => { const v = at(); well.value = v; if (ui.activeElement !== text) text.value = v; });
  }

  /* the arrow keys move through a group of choices */
  const arrows = group => group.addEventListener('keydown', e => {
    if (!/^Arrow/.test(e.key)) return;
    const all = [...group.children], b = all[(all.indexOf(ui.activeElement) + (/Right|Down/.test(e.key) ? 1 : all.length - 1)) % all.length];
    e.preventDefault(); b.focus(); b.click();
  });

  /* theme */
  const PREVIEW = { new: 'radial-gradient(circle at 76% 30%, #f3d3a0 6px, transparent 6.7px), linear-gradient(#ffc987, #ffc987) 84% 82% / 7% 12% no-repeat, linear-gradient(#3b5873, #5b7485 30%, #a68879 48%, #b5736a 58%, #1f3a2c 60%, #17291f)', midjourney: 'linear-gradient(#ffc987, #ffc987) 78% 80% / 9% 13% no-repeat, linear-gradient(#3b5873, #5b7485 30%, #a68879 48%, #b5736a 58%, #1f3a2c 60%, #17291f)', dusk: 'linear-gradient(#3b5873, #5b7485 30%, #a68879 48%, #b5736a 58%, #4a6470 66%, #1f3a2c 67%, #17291f)', pine: 'linear-gradient(#465944, #52664e 42%, #a08a6c 56%, #cf8a68 65%, #3a4a3e 67%, #222e27)' };
  el('<h3 id="theme">Pictures</h3>', box);
  const themes = el('<div class="themes" role="radiogroup" aria-labelledby="theme"></div>', box);
  Object.entries(THEMES).forEach(([k, name]) => {
    const b = el(`<button type="button" role="radio"><i style="background:${PREVIEW[k]}"></i>${name}</button>`, themes);
    b.addEventListener('click', () => turnTo(k));
    refresh.push(() => { b.setAttribute('aria-checked', look === k); b.tabIndex = look === k ? 0 : -1; });
  });
  arrows(themes);
  /* The new pictures are fetched first. Then the page changes in one go, with that theme's own colors. */
  async function turnTo(to) {
    if (to === look && !themes.querySelector('[aria-busy=true]')) return;
    const b = themes.children[Object.keys(THEMES).indexOf(to)];
    [...themes.children].forEach(c => c.removeAttribute('aria-busy')); b.setAttribute('aria-busy', true);
    let done = false; try { done = await KM.setLook(to); } catch (e) { done = null; }
    if (done === false) return;      // another one was picked while this one was loading
    b.removeAttribute('aria-busy'); if (done === null) return;
    remember(); look = to; set = together();
    learn(); apply(); build(); draw();
  }

  /* color harmony: the three dots are a lit window, the moon and the logo */
  const HARMONIES = {
    '': ['As it is', ['#eb9f58', '#f0d9ae', '#e5c17c'], 'Windows are orange, the moon is pale and the logo is a mustard yellow.'],
    logo: ['Logo leads', ['#ddaa4c', '#ecdaad', '#e5c17c'], 'The windows, lamps and the moon turn to the yellow of the logo.'],
    windows: ['Windows lead', ['#eba358', '#f5d7ae', '#eeb773'], 'The logo, circles, buttons and lines turn to the amber of the lit windows, which is the opposite of the dusk blue.'],
    moon: ['Moon leads', ['#eeb97a', '#f3daae', '#f1cc99'], 'The logo, circles, buttons and lines turn to the pale gold of the moon, and the windows get softer.']
  };
  el('<h3 id="harmony">Color harmony</h3>', box);
  const harmonies = el('<div class="themes" role="radiogroup" aria-labelledby="harmony"></div>', box);
  Object.entries(HARMONIES).forEach(([k, [name, dots]]) => {
    const b = el(`<button type="button" role="radio"><i class="dots">${dots.map(c => `<u style="background:${c}"></u>`).join('')}</i>${name}</button>`, harmonies);
    b.addEventListener('click', () => harmonyTo(k));
    refresh.push(() => { const on = get('harmony', '') === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  });
  arrows(harmonies);
  const why = el('<p class="note"></p>', box);
  refresh.push(() => { why.textContent = HARMONIES[get('harmony', '')][2]; });
  async function harmonyTo(to) {
    const b = harmonies.children[Object.keys(HARMONIES).indexOf(to)];
    [...harmonies.children].forEach(c => c.removeAttribute('aria-busy')); b.setAttribute('aria-busy', true);
    let done = false; try { done = await KM.setLook(look, to); } catch (e) { done = null; }
    if (done === false) return;
    b.removeAttribute('aria-busy'); if (done === null) return;
    if (to) set.harmony = to; else delete set.harmony;
    learn(); apply(); build(); draw();
  }

  /* the small scenes under "What you might be carrying": wide, or the same pictures closer. Only the new pictures have both */
  const SCENES = { '': ['Wide', '9px 3px at 50% 74%, #6d8a66 98%', 'The whole landscape, with the subject small in it.'], close: ['Close', '27px 9px at 50% 74%, #6d8a66 98%', 'The same pictures, cropped so that the subject fills more of the frame.'] };
  const small = el('<div><h3 id="scenes">“What you might be carrying” pictures</h3><div class="themes" role="radiogroup" aria-labelledby="scenes"></div><p class="note"></p></div>', box), sizes = small.children[1];
  Object.entries(SCENES).forEach(([k, [name, boat]]) => {
    const b = el(`<button type="button" role="radio"><i style="background:radial-gradient(circle at 50% 28%, #f3d3a0 5px, transparent 5.7px), radial-gradient(${boat}, transparent), linear-gradient(#3b5873, #a68879 46%, #b5736a 54%, #2a4a48 56%, #17302c)"></i>${name}</button>`, sizes);
    b.addEventListener('click', () => scenesTo(k));
    refresh.push(() => { const on = get('scenes', '') === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  });
  arrows(sizes);
  refresh.push(() => { small.hidden = look !== 'new'; small.lastChild.textContent = SCENES[get('scenes', '')][2]; });
  async function scenesTo(to) {
    const b = sizes.children[Object.keys(SCENES).indexOf(to)];
    [...sizes.children].forEach(c => c.removeAttribute('aria-busy')); b.setAttribute('aria-busy', true);
    let done = false; try { done = await KM.setLook(look, KM.harmony(), to); } catch (e) { done = null; }
    if (done === false) return;
    b.removeAttribute('aria-busy'); if (done !== null) change('scenes', to, '');
  }

  /* headline font */
  el('<h3 id="face">Headline font</h3>', box);
  const faces = el('<div class="faces" role="radiogroup" aria-labelledby="face"></div>', box);
  Object.entries(FACES).forEach(([k, f]) => {
    const b = el(`<button type="button" role="radio"><i>Moon</i>${f.name}</button>`, faces); b.firstChild.style.fontFamily = f.css;
    b.addEventListener('click', () => faceTo(k));
    refresh.push(() => { b.setAttribute('aria-checked', face() === k); b.tabIndex = face() === k ? 0 : -1; b.firstChild.style.fontWeight = (face() === k ? set.weight : store[k].weight) || f.weight; });
  });
  arrows(faces);
  /* the font is fetched first, so the words change in one go */
  async function faceTo(to) {
    if (to === face()) return;
    try { await document.fonts.load(`${store[to].weight || FACES[to].weight} 40px ${FACES[to].css}`); } catch (e) { /* then the browser swaps it in by itself */ }
    remember(); if (to === MAIN) delete store.type.face; else store.type.face = to;
    set = together(); learn(); apply(); build(); draw();
  }
  const heavy = slider(box, 'Weight', 100, 900, 1, '', () => +get('weight', FACES[face()].weight), v => change('weight', clamp(Math.round(v), FACES[face()].from, FACES[face()].to), FACES[face()].weight));
  refresh.push(() => { heavy.hidden = FACES[face()].from === FACES[face()].to; });
  heavy.querySelectorAll('input').forEach(i => refresh.unshift(() => { i.min = FACES[face()].from; i.max = FACES[face()].to; i.step = FACES[face()].step; }));
  const about = el('<p class="note"></p>', box);
  refresh.push(() => { about.textContent = face() === 'issey' ? 'TWK Issey is a paid font, here in Regular. It needs a web license before the site goes live.' : face() === 'newsreader' ? 'Newsreader is free. Its weight goes from 200 to 800, and 460 is the one used in the font comparison.' : face() === 'recoleta' ? (recoleta ? 'This is the Recoleta that is installed on this computer. It has one weight.' : 'Recoleta isn’t showing in this browser, so this is Hedvig Letters Serif. Open the page in Chrome on the Mac that has it installed.') : face() === 'sentient' ? '200 is Extralight, 300 Light, 400 Regular, 500 Medium and 700 Bold. Every number in between works too. 380 is about as heavy as Hedvig.' : face() === 'hedvig' ? 'Hedvig Letters Serif only has one weight.' : season ? 'Weight moves every headline.' : 'Season Mix isn’t showing in this browser, so this is Hedvig Letters Serif, which only has one weight. Chrome shows fonts that are installed on your computer. Safari doesn’t.'; });
  el('<p class="note">Each font keeps its own sizes, weights and spacing for the headlines.</p>', box);

  /* the font of the paragraphs */
  el('<h3 id="text">Body text</h3>', box);
  const texts = el('<div class="faces" role="radiogroup" aria-labelledby="text" style="grid-template-columns: 1fr 1fr"></div>', box);
  Object.entries({ '': ['Geist', FONTS.Geist], issey: ['TWK Issey', FACES.issey.css] }).forEach(([k, [name, css]]) => {
    const b = el(`<button type="button" role="radio"><i>Moon</i>${name}</button>`, texts); b.firstChild.style.fontFamily = css;
    b.addEventListener('click', () => { if (k === get('text', '')) return; if (k) set.text = k; else delete set.text; remember(); learn(); apply(); build(); draw(); });
    refresh.push(() => { const on = get('text', '') === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  });
  arrows(texts);

  /* type */
  el('<h3>Type scale</h3>', box);
  slider(box, 'Body size', 14, 24, .5, 'pixels', body, v => change('body', v, BODY));
  slider(box, 'Ratio', 1.1, 1.65, .005, '', ratio, v => change('ratio', v, RATIO));
  slider(box, 'H1 to H2', .8, 2.4, .01, 'times', () => size('h1') / size('h2'), v => change('h1.size', round(get('h1.size', 1) * v * size('h2') / size('h1'), 4), 1));
  el('<p class="note">Ratio makes every headline bigger or smaller together. H1 to H2 only moves the H1.</p>', box);
  el('<h3>Text styles</h3>', box);
  const list = el('<div class="styles"></div>', box);
  Object.entries(STYLES).forEach(([k, [name]], n, all) => {
    const b = el(`<button type="button">${name}<i></i><i></i></button>`, list), [rel, px] = b.querySelectorAll('i'), next = all[n + 1];
    b.addEventListener('click', () => { picked = k; flash(k); build(); draw(); });
    refresh.push(() => { const s = size(k); px.textContent = round(s, 1) + ' px'; rel.textContent = next ? `${(s / size(next[0])).toFixed(2)}× ${next[1][0]}` : ''; b.setAttribute('aria-pressed', picked === k); });
  });
  const one = el('<div class="one"></div>', box), fixed = refresh.length;
  let after = [];
  function build() {
    refresh = refresh.slice(0, fixed); one.innerHTML = '';
    const k = picked, s = standard[k], usual = s.own || FACES[face()].name, custom = () => get(k + '.font', usual);
    const head = el(`<div><span><b>${STYLES[k][0]}</b></span><button type="button" class="link">Reset</button></div>`, one);
    head.querySelector('button').addEventListener('click', () => { Object.keys(set).forEach(n => { if (n.startsWith(k + '.')) delete set[n]; }); apply(); build(); draw(); });
    el(`<p>${STYLES[k][1]}</p>`, one);
    slider(one, 'Size', 8, k === 'h1' ? 220 : k === 'h2' || k === 'big' ? 160 : 90, .5, 'pixels', () => size(k), v => change(k + '.size', round(get(k + '.size', 1) * v / size(k), 4), 1));
    choice(one, 'Font', [...Object.keys(FONTS), 'Another font'], () => (custom() in FONTS ? custom() : 'Another font'), v => { if (v === 'Another font') { typed.hidden = false; typed.querySelector('input').focus(); } else { change(k + '.font', v, usual); build(); draw(); } });
    const typed = el('<div class="row wide"><span></span><input type="text" placeholder="Name of an installed font" aria-label="Name of a font on this computer"></div>', one), t = typed.querySelector('input');
    t.addEventListener('change', () => change(k + '.font', t.value.trim(), usual));
    refresh.push(() => { const own = !(custom() in FONTS); if (own || ui.activeElement !== t) { typed.hidden = !own; if (own && ui.activeElement !== t) t.value = custom(); } });
    const f = Object.values(FACES).find(f => f.name === custom()) || { from: 100, to: 900, step: 10 }, all = () => (s.own ? s.weight : +get('weight', s.weight));
    slider(one, 'Weight', f.from, f.to, f.step, '', () => +get(k + '.weight', all()), v => change(k + '.weight', clamp(v, f.from, f.to), all()));
    slider(one, 'Line height', .8, 2, .01, '', () => +get(k + '.line', s.line), v => change(k + '.line', v, s.line));
    slider(one, 'Tracking', -.08, .3, .002, 'em', () => +get(k + '.track', s.track), v => change(k + '.track', v, s.track));
    if (k === 'label') choice(one, 'Case', ['ALL CAPS', 'As written'], () => (get('label.case', 'uppercase') === 'none' ? 'As written' : 'ALL CAPS'), v => change('label.case', v === 'As written' ? 'none' : 'uppercase', 'uppercase'));
    const note = el('<p class="note"></p>', one);
    refresh.push(() => {
      const f = custom();
      note.textContent = f === 'Season Mix' && !season ? 'Season Mix isn’t showing in this browser, so this is Hedvig Letters Serif, which only has one weight. Chrome shows fonts that are installed on your computer. Safari doesn’t.' : f === FACES.hedvig.name ? 'Hedvig Letters Serif only has one weight.' : !(f in FONTS) && !hasFont(f) ? `“${f}” isn’t showing in this browser. Check the name, and use Chrome.` : '';
      note.hidden = !note.textContent;
    });
    refresh.push(...after);
  }
  /* outline the words that use a style for a moment */
  const USES = { h1: 'h1, .contact h2', h2: 'h2:not(.name h2, .faq h2, .contact h2)', big: '.statement p, .beat', h3: '.row button, .name h2, .faq h2', h4: 'h3:not(.row h3), summary', lead: '.lead, .carry-head p', body: 'main p:not(.lead, .fine, .statement p, .beat, .carry-head p), .field label', small: '.fine, .foot-grid', label: '.bar nav a, .pill' };
  const flash = k => { if (!panel.hidden) document.querySelectorAll(USES[k]).forEach(e => e.animate([{ outline: '2px solid #e5a04c', outlineOffset: '6px' }, { outline: '2px solid #e5a04c', outlineOffset: '6px', offset: .7 }, { outline: '2px solid transparent', outlineOffset: '6px' }], 1100)); };

  learn(); build();
  const from = refresh.length;
  el('<h3>Colors</h3>', box);
  el('<p>These, the tint and the grain are kept for each set of pictures on its own.</p>', box);
  const sw = el('<div class="swatches"></div>', box);
  COLORS.forEach(([n, name]) => color(sw, name, () => get(n, standard[n]), v => change(n, v, standard[n])));

  el('<h3>Tint on the big pictures</h3>', box);
  color(box, 'Tint color', () => get('tint', standard.tint), v => { if (!get('tint.a', 0)) set['tint.a'] = .4; change('tint', v, standard.tint); });
  slider(box, 'Strength', 0, 1, .01, '', () => +get('tint.a', 0), v => change('tint.a', v, 0));
  choice(box, 'Style', Object.keys(BLENDS), () => Object.keys(BLENDS).find(b => BLENDS[b] === get('tint.mode', 'soft-light')), v => change('tint.mode', BLENDS[v], 'soft-light'));
  choice(box, 'Where', ['Opening and drive', 'Opening only'], () => (get('tint.drive', 1) ? 'Opening and drive' : 'Opening only'), v => change('tint.drive', v === 'Opening only' ? 0 : 1, 1));

  el('<h3>Grain</h3>', box);
  slider(box, 'Skies', 0, 1.5, .01, '', () => +get('grain.sky', standard.sky), v => change('grain.sky', Math.min(v, 1.5), standard.sky));
  slider(box, 'Big pictures', 0, 1, .01, '', () => +get('grain.pictures', .7), v => change('grain.pictures', clamp(v, 0, 1), .7));
  slider(box, 'Dark sections', 0, 1, .01, '', () => +get('grain.dark', standard.dark), v => change('grain.dark', v, standard.dark));
  slider(box, 'Light sections', 0, 1, .01, '', () => +get('grain.light', standard.light), v => change('grain.light', v, standard.light));
  el('<p class="note">Big pictures: 1 is the grain Midjourney made in the opening and the street.</p>', box);
  after = refresh.slice(from);      // these stay when another text style is picked

  /* ---------- buttons ---------- */
  const show = on => { panel.hidden = !on; $('.open').hidden = on; if (on) { draw(); $('.close').focus({ preventScroll: true }); } else { out.hidden = true; $('.open').focus({ preventScroll: true }); } };
  $('.open').addEventListener('click', () => show(true));
  $('.close').addEventListener('click', () => show(false));
  $('.side').addEventListener('click', () => panel.classList.toggle('left'));
  ui.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); e.stopPropagation(); });
  const peek = $('.peek'); let kept = null;
  const hide = () => { if (!kept) { kept = set; set = {}; apply(true); if (kept.harmony || kept.scenes) KM.setLook(look, '', ''); } }, back = () => { if (kept) { set = kept; kept = null; apply(true); draw(); if (set.harmony || set.scenes) KM.setLook(look, set.harmony || '', set.scenes || ''); } };
  peek.addEventListener('pointerdown', e => { peek.setPointerCapture(e.pointerId); hide(); });
  ['pointerup', 'pointercancel', 'blur'].forEach(n => peek.addEventListener(n, back));
  peek.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hide(); } }); peek.addEventListener('keyup', back);

  let sure = 0;
  $('.reset').addEventListener('click', e => {
    if (!sure) { e.target.textContent = 'Sure?'; sure = setTimeout(() => { e.target.textContent = 'Reset all'; sure = 0; }, 2600); return; }
    clearTimeout(sure); sure = 0; e.target.textContent = 'Reset all'; Object.keys(FACES).forEach(k => { store[k] = {}; }); set = {}; learn(); apply(); build(); draw(); out.hidden = true;
    if (KM.harmony() || root.dataset.scenes) KM.setLook(look, '', '').then(() => { learn(); apply(); build(); draw(); });
  });
  /* readable first, then the exact values on the last line */
  const words = () => {
    const L = [`Golden Dot settings, picked in a ${innerWidth} px wide window`, `Pictures: ${THEMES[look]}`, `Color harmony: ${HARMONIES[get('harmony', '')][0]}`, `Small scenes: ${SCENES[get('scenes', '')][0]}`, `Headline font: ${FACES[face()].name}, weight ${get('weight', FACES[face()].weight)}`, `Body text: ${get('text', '') ? 'TWK Issey' : 'Geist'}`];
    if ('body' in set || 'ratio' in set) L.push(`Type scale: body ${body()} px, ratio ${ratio()}`);
    Object.keys(STYLES).forEach(k => { const own = Object.keys(set).filter(n => n.startsWith(k + '.')); if (own.length || 'ratio' in set || 'body' in set) L.push(`${STYLES[k][0]}: ${round(size(k), 1)} px` + own.filter(n => !n.endsWith('.size')).map(n => `, ${{ font: 'font', weight: 'weight', line: 'line height', track: 'tracking', case: 'case' }[n.split('.')[1]]} ${set[n]}${n.endsWith('.track') ? 'em' : ''}`).join('')); });
    COLORS.forEach(([n, name]) => { if (n in set) L.push(`${name}: ${set[n]}`); });
    if (get('tint.a', 0)) L.push(`Tint: ${get('tint', standard.tint)}, strength ${set['tint.a']}, ${get('tint.mode', 'soft-light')}, ${get('tint.drive', 1) ? 'opening and drive' : 'opening only'}`);
    ['sky', 'pictures', 'dark', 'light'].forEach(g => { if ('grain.' + g in set) L.push(`Grain, ${g}: ${set['grain.' + g]}`); });
    if (L.length === 6) L.push('Nothing else has been changed.');
    return L.join('\n') + '\n' + JSON.stringify({ theme: look, ...set });
  };
  $('.copy').addEventListener('click', async () => {
    const text = words(), area = out.querySelector('textarea'), said = out.querySelector('.said'); area.value = text; out.hidden = false;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { area.focus(); area.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* the text is selected, so it can be copied by hand */ } }
    said.textContent = ok ? 'Copied. Paste it in our thread, and it can become the default.' : 'Copy this text and paste it in our thread.';
  });
  addEventListener('resize', () => { if (!panel.hidden) draw(); });
  document.fonts.ready.then(() => { apply(true); draw(); });
  KM.adjust = { show };
})();
