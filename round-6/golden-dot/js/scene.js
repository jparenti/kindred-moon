/* The three landscapes: the opening, the drive home, and the morning at the end.
   There are two kinds of layers. A layer marked `color: true` is a piece of one of the
   Midjourney pictures and is shown as it is. The others are small grayscale "light maps" of
   the hills from the brand illustration, and get their color and printed grain here, so one
   set of hills can stand behind the evening drive and also be lit for morning. Either way the
   layers can move apart as you scroll. If WebGL is missing, the section keeps its still image. */
(function () {
  'use strict';

  const VERT = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

  /* Color harmony: turns every warm light in a picture (windows, lamps, leaves, the moon) toward one hue, in OKLCH. The rose of the
     sky, the greens and the blues stay as they are. uWarm = the hue in degrees, how far it goes there, how strong the color
     should be, and how much lighter it gets. */
  const WARM = `
  uniform vec4 uWarm;
  vec3 warm(vec3 c){
    if (uWarm.y <= 0.) return c;
    vec3 r = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
    vec3 q = pow(max(vec3(0.), r * mat3(.4122214708, .5363325363, .0514459929, .2119034982, .6806995451, .1073969566, .0883024619, .2817188376, .6299787005)), vec3(1. / 3.));
    vec3 k = q * mat3(.2104542553, .793617785, -.0040720468, 1.9779984951, -2.428592205, .4505937099, .0259040371, .7827717662, -.808675766);
    float C = length(k.yz), h = degrees(atan(k.z, k.y)), from = mix(47., 27., max(smoothstep(.095, .14, C), 1. - smoothstep(.44, .56, k.x)));
    float w = smoothstep(.014, .075, C) * smoothstep(from, from + 11., h) * (1. - smoothstep(82., 122., h)) * smoothstep(.28, .5, k.x);
    if (w <= 0.) return c;
    h = radians(mix(h, uWarm.x, w * uWarm.y)); C = mix(C, uWarm.z, .42 * w * smoothstep(.04, .13, C)); k.x += uWarm.w * w * (1. - k.x);
    k = vec3(k.x, C * cos(h), C * sin(h));
    q = k * mat3(1., .3963377774, .2158037573, 1., -.1055613458, -.0638541728, 1., -.0894841775, -1.291485548);
    r = max(vec3(0.), (q * q * q) * mat3(4.0767416621, -3.3077115913, .2309699292, -1.2684380046, 2.6097574011, -.3413193965, -.0041960863, -.7034186147, 1.707614701));
    return clamp(mix(r * 12.92, 1.055 * pow(r, vec3(1. / 2.4)) - .055, step(.0031308, r)), 0., 1.);
  }`;

  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D uTex, uNoise;
  uniform vec2 uRes;
  uniform vec4 uRect;
  uniform float uRepeat, uAmp, uStroke, uGrain, uGain, uColor, uCalm;
  uniform vec3 uC[4];
  uniform vec4 uMoon;
  uniform vec3 uGround;
  uniform vec2 uFade;
  uniform float uMelt;
  uniform vec4 uLamps, uHouse;
  out vec4 o;` + WARM + `
  void main(){
    vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    vec2 uv = (p - uRect.xy) / uRect.zw;
    if (uv.y < 0.) discard;
    if (uRepeat < .5 && (uv.x < 0. || uv.x > 1.)) discard;
    vec4 t = texture(uTex, vec2(uv.x, min(uv.y, .996)));
    if (t.a < .004) discard;

    ivec2 g = ivec2(floor((p - floor(uRect.xy)) / uGrain)) & 511;
    vec3 n = texelFetch(uNoise, g, 0).rgb;
    float iso = n.r, grain = mix(n.r, n.g, uStroke);

    float s = t.r * uGain;
    float d = (p.x - uMoon.x) / uMoon.z;
    s *= mix(1., mix(.7, 1.22, exp(-d * d)), uMoon.w);

    float v = s + (grain - .5) * uAmp * (.22 + s) + pow(iso, 9.) * uAmp * .16;
    vec3 c = mix(uC[0], uC[1], smoothstep(0., .27, v));
    c = mix(c, uC[2], smoothstep(.2, .54, v));
    c = mix(c, uC[3], smoothstep(.48, .96, v));

    if (uColor > .5) {
      c = t.rgb;
      if (uCalm > 0.) {      // eases the grain of a picture and keeps its edges: an average of the neighbors that look alike
        vec2 px = vec2(1.) / uRect.zw;
        vec3 sum = c; float w = 1.;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996, r = .7 + sqrt(float(i)) * .62;
          vec4 q = texture(uTex, uv + vec2(cos(a), sin(a)) * r * px * uGrain);
          vec3 e = q.rgb - t.rgb; float k = q.a * exp(-dot(e, e) * 26.);
          sum += q.rgb * k; w += k;
        }
        c = mix(c, sum / w, uCalm);
      }
      c = warm(c);
      if (uHouse.w > 0.) {      // the lamps in the house: what is lit there gets a little brighter or darker, the porch, the window over it, and the windows in the middle and on the right each for themselves
        float lit = smoothstep(.12, .42, c.r - c.b) * smoothstep(.28, .6, c.r);
        float by = mix(mix(uLamps.y, uLamps.x, smoothstep(-.02, .02, uv.y - uHouse.z)), mix(uLamps.z, uLamps.w, smoothstep(-.012, .012, uv.x - uHouse.y)), smoothstep(-.012, .012, uv.x - uHouse.x));
        c *= 1. + lit * by;
      }
    }

    float f = clamp((p.y - uFade.x) / (uFade.y - uFade.x), 0., 1.);      // into the color of the ground under the picture. uMelt: slowly, over all of it
    if (uMelt < .5) f = smoothstep(0., 1., f);
    c = mix(c, uGround, smoothstep(mix(.12, .0, uMelt), mix(.88, .94, uMelt), f + (iso - .5) * .9 * f * (1. - f) * 4. * .5));
    o = vec4(c * t.a, t.a);
  }`;

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* 512px of grain: red is even stipple, green is short strokes that lie along the hill */
  let noiseData;
  function noise() {
    if (noiseData) return noiseData;
    const N = 512, raw = new Float32Array(N * N), a = new Float32Array(N * N), b = new Float32Array(N * N);
    let seed = 20260;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < raw.length; i++) raw[i] = rnd() + rnd() - 1;
    const at = (x, y) => raw[((y & 511) << 9) | (x & 511)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y << 9) | x;
      a[i] = at(x, y) * 1 + (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) * .42;
      let s = 0;
      for (let k = -6; k <= 6; k++) s += at(x + k, y + ((k * .34) | 0)) * (1 - Math.abs(k) / 8);
      b[i] = s;
    }
    const spread = v => { let m = 0; for (const q of v) m += q * q; return Math.sqrt(m / v.length); };
    const sa = spread(a), sb = spread(b), out = new Uint8Array(N * N * 4);
    for (let i = 0; i < a.length; i++) {
      out[i * 4] = Math.max(0, Math.min(255, 127 + a[i] / sa * 58));
      out[i * 4 + 1] = Math.max(0, Math.min(255, 127 + b[i] / sb * 58));
      out[i * 4 + 3] = 255;
    }
    return (noiseData = out);
  }

  /* ---------- the theme ---------- */
  /* "new" and "midjourney" are Deep rose dusk with pictures from Midjourney: the new set and the one before it.
     PAINTED names the pictures each of them has, in the folder with its name. Everything else in those themes still
     comes from Deep rose dusk. */
  const OPENING = ['o_far', 'o_ridge', 'o_pines', 'o_lawn'];
  const CARRYING = ['anxiety', 'depression', 'adhd', 'transition', 'relationships', 'trauma', 'bipolar', 'hormones', 'lgbtq'].map(n => 'small/bg-' + n);
  const PAINTED = { new: [...OPENING, 'moon', 'moon-day', 'glow', 'd_street1', 'd_street2', 'd_street3', 'h_far', 'h_left', 'h_pines', 'h_meadow', ...CARRYING], midjourney: OPENING };
  const look = () => { const l = document.documentElement.dataset.look; return l === 'pine' || l === 'dusk' || l === 'midjourney' ? l : 'new'; };
  const base = l => (l === 'pine' ? 'pine' : 'dusk');
  const art = (name, l = look()) => 'assets/img/' + ((PAINTED[l] || []).includes(name) ? l + '/' : l === 'pine' ? '' : 'dusk/') + name + '.webp';      // the pictures that differ between the themes

  /* The light around the moon: the haze of the sky, a little brighter near the moon. It is wider than it is
     high, with long low wisps, so it never looks like a perfect circle of light, and it is laid down as
     speckles of the same size as the grain of the sky. HALO is its width in moons, as in site.css.
     The moon of the new set has its own painted light, a picture that is GLOW moons wide. It ends too soon for a light in
     the sky, so the haze takes over from it: together they fade as LIGHT says, all the way out, without an edge.
     NEAR is how strong the painted light is at 1.05, 1.15, ... times the radius of the moon; source/moon.py prints it. */
  const HALO = 4.4, GLOW = 2.18, NEAR = [.555, .351, .219, .126, .05, .008, .001, 0];
  const LIGHT = d => .25 * Math.exp((1 - d) / .17) + .19 * Math.exp((1 - d) / .78);
  const near = d => { const i = Math.max(0, (d - 1.05) * 10), k = Math.min(NEAR.length - 2, i | 0); return Math.max(0, NEAR[k] + (NEAR[k + 1] - NEAR[k]) * Math.min(1, i - k)); };
  const sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const SPECKS = { pine: [208, 204, 156], dusk: [236, 212, 186], new: [255, 224, 182] };
  let haze, specks, lit;
  function halo() {
    if (haze && lit === look()) return { haze, specks };
    lit = look();
    const own = (PAINTED[lit] || []).includes('glow'), N = 360, cols = 5, rows = 19, s = t => t * t * (3 - 2 * t); let seed = 41;
    const knots = Array.from({ length: cols * rows }, () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) - .5);
    haze = sheet(N); specks = sheet(512);
    let x = haze.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N * 2 - 1, v = j / N * 2 - 1, far = Math.hypot(u, v), fx = i / N * (cols - 1), fy = j / N * (rows - 1);
      const x0 = Math.min(cols - 2, fx | 0), y0 = Math.min(rows - 2, fy | 0), tx = s(fx - x0), ty = s(fy - y0), k = y0 * cols + x0;
      const wisp = (knots[k] * (1 - tx) + knots[k + 1] * tx) * (1 - ty) + (knots[k + cols] * (1 - tx) + knots[k + cols + 1] * tx) * ty;
      if (own) {      // 2.55 because the specks cover two fifths of it
        const d = far * HALO;
        im.data[(j * N + i) * 4 + 3] = 255 * Math.max(0, Math.min(1, 2.55 * (LIGHT(d) - near(d)) * (1 + wisp * .3) * s(Math.max(0, Math.min(1, (1 - far) / .5)))));
        continue;
      }
      const R = Math.hypot(u * .72, v * 1.16 - .05) * HALO;
      im.data[(j * N + i) * 4 + 3] = 255 * Math.min(1, .62 * Math.exp(-Math.max(0, R - .9) * .74) * (1 + wisp * .95) * s(Math.max(0, Math.min(1, (1 - far) / .55))));
    }
    x.putImageData(im, 0, 0);
    const n = noise(); x = specks.getContext('2d'); im = x.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) { (SPECKS[lit] || SPECKS[base(lit)]).forEach((v, k) => { im.data[i * 4 + k] = v; }); im.data[i * 4 + 3] = Math.max(0, Math.min(255, 100 + (n[i * 4] - 127) * .92)); }
    x.putImageData(im, 0, 0);
    return { haze, specks };
  }
  /* the same light as one picture, for the small scenes. own is the light of the new moon */
  function haloPicture(own) {
    const h = halo(), c = sheet(640), x = c.getContext('2d');
    x.scale(.7, .7); x.fillStyle = x.createPattern(h.specks, 'repeat'); x.fillRect(0, 0, 915, 915); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(h.haze, 0, 0, 640, 640);
    if (!own) return c;
    const both = sheet(1000), n = 1000 * GLOW / HALO, y = both.getContext('2d');
    y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 1000, 1000); y.drawImage(own, (1000 - n) / 2, (1000 - n) / 2, n, n);
    return both;
  }

  /* ---------- color harmony ----------
     data-harmony on <html>: which of the three warm colors the other two follow. site.css has the colors of the page for each. */
  const HARMONIES = { logo: [82, .88, .1, 0], windows: [68, .84, .118, 0], moon: [75, .88, .07, .14] };
  const harmony = () => (document.documentElement.dataset.harmony in HARMONIES ? document.documentElement.dataset.harmony : '');
  const warmth = () => HARMONIES[harmony()] || [0, 0, 0, 0];
  /* the same for a picture outside of the landscapes: hands back a canvas, or the picture itself if there is nothing to do */
  let toner;
  function tone(img, key = harmony()) {
    if (!key || !img) return img;
    try {
      if (!toner) {
        const c = document.createElement('canvas'), gl = c.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }), pr = gl.createProgram();
        [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, `#version 300 es\n  precision highp float; uniform sampler2D uTex; out vec4 o;${WARM}\n  void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 t = texelFetch(uTex, ivec2(p.x, textureSize(uTex, 0).y - 1 - p.y), 0); o = vec4(warm(t.rgb) * t.a, t.a); }`]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); });
        gl.linkProgram(pr); gl.useProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        toner = { c, gl, at: gl.getUniformLocation(pr, 'uWarm'), tex: gl.createTexture() };
      }
      const { c, gl, at, tex } = toner, out = document.createElement('canvas');
      c.width = out.width = img.naturalWidth || img.width; c.height = out.height = img.naturalHeight || img.height;
      gl.viewport(0, 0, c.width, c.height); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.uniform4f(at, ...HARMONIES[key]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      out.getContext('2d').drawImage(c, 0, 0);
      return out;
    } catch (e) { return img; }
  }

  const bitmap = src => fetch(src)
    .then(r => { if (!r.ok) throw new Error(src); return r.blob(); })
    .then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  const cache = {};
  const load = src => cache[src] || (cache[src] = bitmap(src));

  class Scene {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.opts = opts;
      this.ready = false;
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('no webgl2');
      this.gl = gl;
      canvas.addEventListener('webglcontextlost', () => { this.ready = false; opts.lost && opts.lost(); });
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const pr = this.pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.u = new Proxy({}, { get: (o, k) => o[k] || (o[k] = gl.getUniformLocation(pr, k)) });
      this.noiseTex = this.tex(null, true);
      gl.uniform1i(this.u.uTex, 0); gl.uniform1i(this.u.uNoise, 1);
    }

    tex(img, repeat, smooth) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, img ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      if (smooth) gl.generateMipmap(gl.TEXTURE_2D);        // keeps the grain in a picture from shimmering when it is shown smaller
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    }

    /* fetches the pictures, and hands back a function that puts them on the page */
    async load(L = this.opts.layers) {
      await Promise.all(L.map(async l => {
        /* a long strip can come in several files that follow each other */
        const imgs = await Promise.all([].concat(l.src).map(load));
        l._imgs = imgs;
        l._w = imgs.reduce((w, i) => w + i.width, 0); l._h = imgs[0].height;
        l._c = l.colors && new Float32Array(l.colors.flatMap(hex));
      }));
      return () => {
        const old = this.opts.layers;
        old.forEach(l => { (l._tex || []).forEach(t => this.gl.deleteTexture(t)); l._tex = null; });
        L.forEach(l => { l._tex = l._imgs.map(i => this.tex(i, l.repeat && l._imgs.length === 1, l.color)); });
        this.opts.layers = L;
        this.ready = true;
        this.resize();
      };
    }

    resize() {
      const c = this.canvas, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      let r = Math.min(window.devicePixelRatio || 1, 2);
      r = Math.min(r, Math.sqrt(5.6e6 / (w * h)));       // keep very large screens smooth
      this.r = r; this.w = w; this.h = h;
      const W = Math.round(w * r), H = Math.round(h * r);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      this.gl.viewport(0, 0, W, H);
    }

    /* state: {scroll, progress, drift, moonX, lamps, only}. only = draw just the house again */
    draw(state) {
      if (!this.ready || !this.w) return;
      const gl = this.gl, u = this.u, r = this.r, o = this.opts, W = this.canvas.width, H = this.canvas.height, melt = look() === 'new' && o.melt, fade = melt || o.fade || 0;
      const house = o.layers.find(l => l.house), box = state.only && house && house.box(this.w, this.h, state);
      if (state.only) { if (!box) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(box[0] * r), Math.floor(H - box[3] * r), Math.ceil((box[2] - box[0]) * r), Math.ceil((box[3] - box[1]) * r)); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uRes, W, H); gl.uniform4f(u.uLamps, ...(state.lamps || [0, 0, 0, 0]));
      gl.uniform1f(u.uGrain, r > 1.4 ? Math.max(1, Math.round(r * .7)) : 1);
      gl.uniform3fv(u.uGround, hex(KM.ground || o.ground));
      gl.uniform1f(u.uCalm, KM.calm); gl.uniform4f(u.uWarm, ...warmth());
      gl.uniform2f(u.uFade, (this.h - fade) * r, this.h * r + 1); gl.uniform1f(u.uMelt, melt ? 1 : 0);
      gl.uniform4f(u.uMoon, (state.moonX || 0) * r, 0, W * (this.w < 700 ? .8 : .42), o.moonlight || 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
      gl.activeTexture(gl.TEXTURE0);
      for (const l of o.layers) {
        const [x, y, s] = l.place(this.w, this.h, state);  // css px, and css px per source px
        const lw = l._w * s * r, lh = l._h * s * r, n = l._tex.length;
        gl.uniform1f(u.uAmp, l.grain || 0); gl.uniform1f(u.uStroke, l.stroke || 0); gl.uniform1f(u.uGain, l.gain || 1);
        gl.uniform1f(u.uColor, l.color ? 1 : 0); if (l._c) gl.uniform3fv(u['uC[0]'], l._c);
        gl.uniform1f(u.uRepeat, l.repeat && n === 1 ? 1 : 0); gl.uniform4f(u.uHouse, ...(l.house && state.lamps ? l.house : [0, 0, 0]), l.house && state.lamps ? 1 : 0);
        const piece = (tex, from, to) => {
          from = Math.round(from); to = Math.round(to);
          if (to <= 0 || from >= W) return;
          gl.uniform4f(u.uRect, from, Math.round(y * r), to - from, lh);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        if (n === 1) {
          if (l.repeat) { gl.uniform4f(u.uRect, Math.round(x * r), Math.round(y * r), lw, lh); gl.bindTexture(gl.TEXTURE_2D, l._tex[0]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
          else piece(l._tex[0], x * r, x * r + lw);
        } else {
          const first = -((((-x * r) % lw) + lw) % lw);
          for (let at = first; at < W; at += lw) l._tex.forEach((t, i) => piece(t, at + lw * i / n, at + lw * (i + 1) / n));
        }
      }
      gl.disable(gl.SCISSOR_TEST);
    }
  }

  /* ---------- the opening: one picture (2944 x 1648) in three or four layers ---------- */
  const OPEN = { w: 2944, h: 1648, res: { new: 1.1 } }, valley = l => l === 'new' || l === 'midjourney';
  const narrow = matchMedia('(max-width: 1000px)');
  const openScale = (w, l) => Math.max(w / OPEN.w, (valley(l) && narrow.matches ? .00047 : .0006) * innerHeight);        // --open in site.css is the same number
  const openFocus = l => (valley(l) ? (narrow.matches ? .93 : .85) : narrow.matches ? .9 : .6);      // and this is --open-x
  const HOUSE = [1780, 1085, 2960, 1480];      // everything the lamps light up, in the picture
  const opening = l => ([name, x0, y0, lag]) => ({
    src: art('o_' + name, l), color: true,
    place(w, h, st) {
      const s = openScale(w, l);
      return [(w - OPEN.w * s) * openFocus(l) + x0 * s, h - OPEN.h * s + y0 * s + (st.scroll || 0) * lag, s / (OPEN.res[l] || .82)];
    },
    ...(lag ? {} : {      // the front layer has the house: where the porch ends, where the windows on the right begin, and where the upper floor ends, as parts of the layer
      house: valley(l) ? [2405 / 2944, 2600 / 2944, (1172 - y0) / 750] : [2380 / 2944, 2490 / 2944, (1215 - y0) / 648],
      box(w, h, st) {      // in css pixels, and only what is in the window
        const s = openScale(w, l), x = (w - OPEN.w * s) * openFocus(l), y = h - OPEN.h * s, b = [Math.max(0, x + HOUSE[0] * s), Math.max(0, y + HOUSE[1] * s, st.scroll || 0), Math.min(w, x + HOUSE[2] * s), Math.min(h, y + HOUSE[3] * s)];
        return b[2] > b[0] && b[3] > b[1] ? b : null;
      }
    })
  });
  const PIECES = l => (valley(l)      // name, place in the picture, and how much slower it moves than the page
    ? [['far', 200, 950, .1], ['ridge', 650, 1100, .065], ['pines', 1050, 350, .035], ['lawn', 0, 900, 0]]
    : [['far', 0, 856, .11], ['trees', 920, 696, .035], ['front', 0, 1000, 0]]);
  const heroLayers = (l = look()) => PIECES(l).map(opening(l));

  /* ---------- the hills from the brand illustration (2632 x 1475 art pixels) ---------- */
  const ART = { w: 2632, h: 1475 };
  const artScale = w => Math.max(w / ART.w, .00067 * innerHeight);
  const focus = w => (w < 700 ? .762 : .72);
  const hill = (name, y0, res, lag, rest) => ({
    src: `assets/img/h_${name}.webp`,
    place(w, h, st) {
      const s = artScale(w), x = (w - ART.w * s) * focus(w);
      return [x, h - ART.h * s + y0 * s + (st.scroll || 0) * lag, s / res];
    }, ...rest
  });

  /* four colors for each hill, from its shadow to its light */
  const HILLS = {
    pine: {
      morning: [['#a5b09b', '#bbc1a8', '#d7cfb0', '#f5e0c4'], ['#738a73', '#8d9f80', '#b8b792', '#efd3ae'], ['#445c4d', '#5f785b', '#929b70', '#e4c497'], ['#2a3b32', '#405843', '#74855d', '#e0c08e']],
      drive: [['#7c8169', '#9c987a', '#c9ac8a', '#efc19a'], ['#3e5243', '#566850', '#8f8f72', '#e2ae85'], ['#1a2720', '#26362c', '#46543f', '#a08c66']]
    },
    dusk: {
      morning: [['#8fa9aa', '#a9bbb4', '#cfc9ba', '#f1d6c5'], ['#5f7f78', '#7b9585', '#abb196', '#ecc9ae'], ['#335440', '#4c6c50', '#859670', '#e2bf98'], ['#18291f', '#2d4b38', '#5f7d56', '#d8b88a']],
      drive: [['#3d5b61', '#547273', '#7f8b7e', '#ab927e'], ['#1c342b', '#2d4a3b', '#53705a', '#a38f74'], ['#0f1e17', '#173024', '#2f4d39', '#86895f']]
    }
  };
  /* the morning valley of the new set, from source/morning.py. It is painted 1456 px wide and saved 1.6 times as large, and it
     stands a little lower, so that its lit meadow is where the front hill is in the other one. [name, place, how much slower] */
  const VALLEY = [['far', 0, 100, .045], ['left', 0, 270, .02], ['pines', 680, 90, .012], ['meadow', 0, 505, 0]], LOWER = 120;
  const valleyLayers = l => VALLEY.map(([name, x0, y0, lag]) => ({
    src: art('h_' + name, l), color: true,
    place(w, h, st) {
      const s = artScale(w), k = ART.w / 1456 * s;
      return [(w - ART.w * s) * (w < 700 ? .54 : .6) + x0 * k, h - (ART.h - LOWER) * s + y0 * k + (st.scroll || 0) * lag, k / 1.6];
    }
  }));
  const morningLayers = (l = look(), c = HILLS[base(l)].morning) => l === 'new' ? valleyLayers(l) : [    hill('far', 431, .5, .05, { colors: c[0], grain: .16, gain: 1.15 }),
    hill('mid', 593, .6, .02, { colors: c[1], grain: .2, gain: 1.2 }),
    hill('right', 711, .5, .005, { colors: c[2], grain: .24, stroke: .5, gain: 1.1 }),
    hill('front', 904, 1, 0, { colors: c[3], grain: .12, stroke: .3 })
  ];

  /* ---------- the drive home: tiling layers that pass at different speeds ---------- */
  const road = (name, res, size, bottom, speed, rest) => ({
    src: `assets/img/d_${name}.webp`, repeat: true,
    place(w, h, st) {
      const k = Math.max(h / 900, .72), s = size * k / res, lh = this._h * s;
      return [-(st.progress * speed * 1000 * k + (st.drift || 0) * speed * k) - (rest.start || 0) * k, h - bottom * k - lh, s];
    }, ...rest
  });
  const driveLayers = (l = look(), c = HILLS[base(l)].drive) => [
    road('far', .6, .66, 176, .16, { colors: c[0], grain: .3, gain: 1.35 }),
    road('mid', .6, .62, 62, .42, { colors: c[1], grain: .34, stroke: .25, gain: 1.1 }),
    /* one long street joined from four pictures, in three files; the curb is 96 px above the bottom edge */
    { ...road('street1', 1, .45, 38, 1.1, { color: true, start: 60 }), src: [1, 2, 3].map(i => art('d_street' + i, l)) },
    road('road', 1, .62, -34, 3.4, { colors: c[2], grain: .34, start: 120 })
  ];

  /* calm: how much the grain in the big pictures is eased, 0 to 1. js/adjust.js can change it, and the ground color. */
  const KM = window.KM = Object.assign(window.KM || {}, { calm: .3, look, art, harmony, tone, Scene, noise, halo, haloPicture, HALO, own: l => (PAINTED[l] || []).includes('glow'), heroLayers, morningLayers, driveLayers });
})();
