/* Evening and morning landscapes.
   Every hill is a small grayscale "light map" plus a cut-out edge. The color and a light
   printed grain are added here, on the visitor's screen, so the grain stays crisp at any
   size, the hills can move apart as you scroll, and one set of hills can be lit for evening
   or for morning. A layer marked `color: true` is an ordinary picture and keeps its own
   colors. If WebGL is missing, the section keeps its still image. */
(function () {
  'use strict';

  const VERT = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D uTex, uNoise, uEmb;
  uniform vec2 uRes;
  uniform vec4 uRect;
  uniform float uRepeat, uAmp, uStroke, uGrain, uFire, uHasEmb, uGain, uEmbGain, uColor;
  uniform vec3 uC[4];
  uniform vec4 uMoon;
  uniform vec4 uEmbRect;
  uniform vec3 uE[3];
  uniform vec3 uGround;
  uniform vec2 uFade;
  out vec4 o;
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
      c = t.rgb * (1. + (iso - .5) * uAmp * .5);
    } else if (uHasEmb > .5) {
      vec2 eu = (uv - uEmbRect.xy) / uEmbRect.zw;
      if (all(greaterThan(eu, vec2(0.))) && all(lessThan(eu, vec2(1.)))) {
        vec2 em = texture(uEmb, eu).rg;                               // red: light, green: the people beside it
        c = mix(c, uC[0] * .84, em.g);
        float raw = em.r; raw = raw < .7 ? min(raw * uEmbGain, .7) : raw;
        float e = raw * mix(uFire, 1., smoothstep(.7, .85, raw));
        float en = clamp(e * (1. + (iso - .5) * .35), 0., 1.);        // firelight falls off softly across the grass
        c = mix(c, uE[0], smoothstep(.0, .5, en) * .6);
        c = mix(c, uE[1], smoothstep(.12, .7, en) * .8);
        c = mix(c, uE[2], smoothstep(.7, .86, e));
      }
    }

    float f = smoothstep(uFade.x, uFade.y, p.y);
    c = mix(c, uGround, smoothstep(.12, .88, f + (iso - .5) * .9 * f * (1. - f) * 4. * .5));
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
      this.fire = 1;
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
      gl.uniform1i(this.u.uTex, 0); gl.uniform1i(this.u.uNoise, 1); gl.uniform1i(this.u.uEmb, 2);
    }

    tex(img, repeat) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, img ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    }

    async load() {
      const L = this.opts.layers;
      await Promise.all(L.map(async l => {
        const img = await load(l.src);
        l._tex = this.tex(img, l.repeat); l._w = img.width; l._h = img.height;
        if (l.ember) l._emb = this.tex(await load(l.ember.src), false);
        l._c = l.colors && new Float32Array(l.colors.flatMap(hex));
      }));
      this.ready = true;
      this.resize();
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

    /* state: {scroll, progress, moonX}  clip: only redraw this css-pixel box */
    draw(state, clip) {
      if (!this.ready || !this.w) return;
      const gl = this.gl, u = this.u, r = this.r, o = this.opts, W = this.canvas.width, H = this.canvas.height;
      if (clip) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(clip[0] * r), Math.floor(H - (clip[1] + clip[3]) * r), Math.ceil(clip[2] * r), Math.ceil(clip[3] * r));
      } else gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uGrain, r > 1.4 ? Math.max(1, Math.round(r * .7)) : 1);
      gl.uniform1f(u.uFire, this.fire);
      gl.uniform3fv(u.uGround, hex(o.ground));
      gl.uniform2f(u.uFade, (this.h - (o.fade || 0)) * r, this.h * r + 1);
      gl.uniform4f(u.uMoon, (state.moonX || 0) * r, 0, W * (this.w < 700 ? .8 : .42), o.moonlight || 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
      for (const l of o.layers) {
        const [x, y, s] = l.place(this.w, this.h, state);  // css px, and css px per source px
        const lw = l._w * s, lh = l._h * s;
        gl.uniform4f(u.uRect, Math.round(x * r), Math.round(y * r), lw * r, lh * r);
        gl.uniform1f(u.uRepeat, l.repeat ? 1 : 0);
        gl.uniform1f(u.uAmp, l.grain); gl.uniform1f(u.uStroke, l.stroke || 0); gl.uniform1f(u.uGain, l.gain || 1);
        gl.uniform1f(u.uColor, l.color ? 1 : 0); if (l._c) gl.uniform3fv(u['uC[0]'], l._c);
        gl.uniform1f(u.uHasEmb, l._emb && !o.noFire ? 1 : 0);
        if (l._emb) {
          gl.uniform4f(u.uEmbRect, ...l.ember.rect); gl.uniform1f(u.uEmbGain, l.ember.gain || 1); gl.uniform3fv(u['uE[0]'], l.ember.colors.flatMap(hex));
          gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, l._emb);
        }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, l._tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
  }

  /* ---------- the hills from the brand illustration (2632 x 1475 art pixels) ---------- */
  const ART = { w: 2632, h: 1475 };
  const IMG = 'assets/img/';
  const artScale = w => Math.max(w / ART.w, .00067 * innerHeight);
  const focus = w => (w < 700 ? .762 : .72);
  const hill = (name, y0, res, lag, rest) => ({
    src: IMG + 'h_' + name + '.webp',
    place(w, h, st) {
      const s = artScale(w), x = (w - ART.w * s) * focus(w);
      return [x, h - ART.h * s + y0 * s + (st.scroll || 0) * lag, s / res];
    }, ...rest
  });

  /* evening light: each hill goes from shadow to light, and distance makes it paler and warmer */
  const EVENING = {
    far: ['#a8915f', '#bd9f69', '#d9b57b', '#f6d6a0'],
    mid: ['#6a6f49', '#87834f', '#b99a5f', '#f2c98b'],
    right: ['#3a4f40', '#586845', '#9b8f52', '#f0c480'],
    front: ['#273d31', '#3b5341', '#7c7e47', '#f4c87d']
  };
  const front = { x: 0, y: 904, h: 1475 - 904 };
  const EMBER = { src: IMG + 'h_ember.webp', rect: [(1700 - 12) / 2632, (1040 - 904) / front.h, 500 / 2632, 290 / front.h], gain: 1.3, colors: ['#7d4a26', '#e39a4c', '#ffe6b0'] };

  const heroLayers = () => [
    hill('far', 431, .5, .26, { colors: EVENING.far, grain: .17 }),
    hill('mid', 593, .6, .17, { colors: EVENING.mid, grain: .2 }),
    hill('right', 711, .5, .1, { colors: EVENING.right, grain: .24, stroke: .5 }),
    hill('front', 904, 1, 0, { colors: EVENING.front, grain: .12, stroke: .3, ember: EMBER })
  ];
  const morningLayers = () => [
    hill('far', 431, .5, .05, { colors: ['#a7ad8c', '#bdbd98', '#d6cfa8', '#f3e6c2'], grain: .16, gain: 1.15 }),
    hill('mid', 593, .6, .02, { colors: ['#7d8c67', '#949c71', '#b9b582', '#ecdcaa'], grain: .2, gain: 1.2 }),
    hill('right', 711, .5, .005, { colors: ['#4c6349', '#66794f', '#97995f', '#e0ca8c'], grain: .24, stroke: .5, gain: 1.1 }),
    hill('front', 904, 1, 0, { colors: ['#273d31', '#3d5640', '#78844f', '#dcc682'], grain: .12, stroke: .3 })
  ];

  /* ---------- the drive home: tiling layers that pass at different speeds ---------- */
  const road = (name, res, size, bottom, speed, rest) => ({
    src: IMG + 'd_' + name + '.webp', repeat: true,
    place(w, h, st) {
      const k = Math.max(h / 900, .72), s = size * k / res, lh = this._h * s;
      return [-(st.progress * speed * 1000 * k + (st.drift || 0) * speed * k) - (rest.start || 0) * k, h - bottom * k - lh, s];
    }, ...rest
  });
  const driveLayers = () => [
    road('far', .6, .95, 210, .22, { colors: EVENING.far, grain: .17, gain: 1.35 }),
    road('mid', .6, .92, 70, .62, { colors: ['#4f6045', '#6f7849', '#ab9558', '#efc686'], grain: .22, stroke: .25, gain: 1.1 }),
    road('street', 1, .8, -28, 1.7, { color: true, grain: .22, start: 60 }),
    road('road', 1, 1, -70, 5.2, { colors: ['#22342a', '#33493a', '#68713f', '#d3ae68'], grain: .2, stroke: .6, start: 120 })
  ];

  window.KM = Object.assign(window.KM || {}, { Scene, noise, artScale, ART, focus, heroLayers, morningLayers, driveLayers });
})();
