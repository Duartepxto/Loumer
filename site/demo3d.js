/* Demonstração em 3D: o scroll (0 a 1) leva-te pela pista, contra a Inês. WebGL2 puro, sem bibliotecas.
   0–0,1 a câmara desce até ti; 0,07–0,85 a descida; 0,85–1 a câmara sobe e mostra a pista toda.
   Tudo é desenhado em código: monte, árvores, saltos, bicicletas e riders. Pista e tempos são de exemplo. */
(() => {
  const $ = (q) => document.getElementById(q), track = $("demoPista"), cena = $("demoCena"), cv = $("demo3d"), painel = $("demoPainel"), tags = $("demoTags");
  const ME = [38.42, 44.10, 41.95, 36.61], HER = [38.73, 43.88, 41.54, 37.33];
  const F1 = ["#B26BFF", "#3DDC84", "#FF5A5A", "#B26BFF"], NAMES = ["Mais rápido", "O teu melhor", "Perdeste aqui", "Mais rápido"], YEL = "#F2D13A";
  const cum = (a) => a.reduce((o, v) => (o.push((o.at(-1) || 0) + v), o), []), cMe = cum(ME), cHer = cum(HER), TOTAL = cMe[3];
  const fmt = (s) => { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(2).padStart(5, "0")}`; };
  const sgn = (d) => (d < 0 ? "−" : "+") + Math.abs(d).toFixed(2).replace(".", ",");
  // percentagem do percurso num certo tempo (cada setor é um quarto da pista)
  const frac = (t, c) => { for (let k = 0; k < 4; k++) if (t <= c[k]) { const a = k ? c[k - 1] : 0; return (k + (t - a) / (c[k] - a)) / 4; } return 1; };
  const seg = (p, a, b) => { const k = clamp((p - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  /* ---------- Painel ---------- */
  const tEl = $("dTime"), dEl = $("dDelta"), list = $("dList");
  list.innerHTML = ME.map((_, k) => `<li style="--c:${YEL}"><b>S${k + 1}</b><span class="nm"></span><span class="tm"></span><span class="dl"></span><i></i></li>`).join("");
  const rows = [...list.children].map((r) => ({ r, nm: r.querySelector(".nm"), tm: r.querySelector(".tm"), dl: r.querySelector(".dl"), bar: r.querySelector("i") }));
  function panel(p, rt) {
    const e = reduce ? 1 : seg(p, .05, .13), done = cMe.filter((c) => rt >= c - 1e-6).length;
    painel.style.opacity = e; painel.style.setProperty("--e", (1 - e).toFixed(3));
    tEl.textContent = fmt(rt);
    const d = done ? cMe[done - 1] - cHer[done - 1] : 0;
    dEl.textContent = done ? `${sgn(d)} s vs. Inês` : "contra a Inês"; dEl.className = "demo-delta " + (done ? (d < 0 ? "bom" : "mau") : "");
    rows.forEach((o, k) => {
      const a = k ? cMe[k - 1] : 0, on = rt > a, ok = k < done, dk = ME[k] - HER[k];
      o.r.classList.toggle("in", on); o.r.classList.toggle("done", ok); o.r.style.setProperty("--c", ok ? F1[k] : YEL);
      o.nm.textContent = ok ? NAMES[k] : "A descer"; o.tm.textContent = (ok ? ME[k] : Math.max(0, rt - a)).toFixed(2);
      o.dl.textContent = ok ? sgn(dk) : ""; o.dl.className = "dl " + (dk < 0 ? "bom" : "mau");
      o.bar.style.transform = `scaleX(${clamp((rt - a) / ME[k])})`;
    });
  }

  /* ---------- Pista ---------- */
  const N = 1000, src = $("dPath"), L = src.getTotalLength(), COMP = L / 10;
  const T = Array.from({ length: N + 1 }, (_, i) => { const q = src.getPointAtLength((i / N) * L), s = i / N; return [(q.x - 300) / 10, 10 - 20 * s, (q.y - 264) / 10]; });
  // ponto da pista em s; antes da partida e depois da meta segue em frente
  const at = (s) => {
    const f = clamp(s) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = T[i], b = T[i + 1], o = [0, 1, 2].map((j) => mix(a[j], b[j], k));
    const ex = s < 0 ? s : s > 1 ? s - 1 : 0; if (ex) { const u = ex < 0 ? T[0] : T[N - 12], v = ex < 0 ? T[12] : T[N]; for (let j = 0; j < 3; j++) o[j] += (v[j] - u[j]) * ex * N / 12; }
    return o;
  };
  const soft = (s, w) => { const o = [0, 0, 0]; for (let i = -4; i <= 4; i++) at(s + i * w / 4).forEach((v, j) => { o[j] += v / 9; }); return o; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], esc = (a, k) => a.map((v) => v * k);
  const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const frente = (s) => nrm(sub(at(s + .008), at(s - .008))), lado = (s) => { const f = frente(s); return nrm([f[2], 0, -f[0]]); };
  // curva: positiva para o lado de lado(s)
  const curva = (s) => dot(sub(frente(s + .012), frente(s - .012)), lado(s)) / (.024 * COMP);
  // saltos: [começo da rampa, lábio, aterragem, fim, altura do lábio, altura da aterragem, subida no ar, madeira]
  const SALTOS = [[.065, .1, .15, .185, .95, .75, .75, 0], [.345, .42, .458, .46, 1.15, 0, .3, 1], [.503, .545, .608, .65, 1.35, 1, 1.05, 0], [.733, .76, .797, .825, .8, .6, .6, 0], [.852, .884, .928, .955, 1.15, .7, .85, 0]];
  // altura da pista por cima do chão
  const salto = (s) => {
    for (const [a, l, b, c, h, h2, , mad] of SALTOS) if (s >= a && s <= c) {
      if (s <= l) { const k = (s - a) / (l - a); return h * (mad ? Math.min(1, k * 1.5) ** 1.3 : k * k * (1.35 - .35 * k)); }
      if (s < b) return 0;
      const k = (s - b) / (c - b); return h2 * (1 - k * k * (3 - 2 * k));
    }
    if (s > .2 && s < .248) return .17 * (1 - Math.cos((s - .2) / .016 * 6.2832));
    return 0;
  };
  // altura das rodas: no ar é um arco do lábio até à aterragem
  const voo = (s) => { for (const [, l, b, , h, h2, up] of SALTOS) if (s > l && s < b) { const u = (s - l) / (b - l); return [at(s)[1] + mix(h, h2, u) + up * 4 * u * (1 - u), Math.sin(u * Math.PI)]; } return [at(s)[1] + salto(s), 0]; };

  /* ---------- Monte ---------- */
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const G = 220, S = 88, W1 = G + 1, H = new Float32Array(W1 * W1), D = new Float32Array(W1 * W1), LARG = .82;
  function relevo() {
    const plane = (z) => -.45 * z;
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const x = (i / G - .5) * S, z = (j / G - .5) * S; let sw = 0, sh = 0, best = 1e9, bi = 0;
      for (let k = 0; k <= N; k += 10) { const t = T[k], dx = x - t[0], dz = z - t[2], d2 = dx * dx + dz * dz, q = 1 / (d2 + 1), w = q * q; sw += w; sh += w * (t[1] - plane(t[2])); if (d2 < best) { best = d2; bi = k; } }
      if (best < 16) for (let k = Math.max(0, bi - 10); k <= Math.min(N, bi + 10); k++) { const t = T[k], d2 = (x - t[0]) ** 2 + (z - t[2]) ** 2; if (d2 < best) { best = d2; bi = k; } }
      const d = Math.sqrt(best), n = noise(x * .16 + 9, z * .16 + 4) - .5, m = noise(x * .5 + 30, z * .5) - .5, far = noise(x * .07 + 2, z * .07 + 7);
      const field = plane(z) + sh / sw + (n * 4.2 + m * 1.1) * seg(d, 1.2, 7) + far * 9 * seg(d, 9, 26);
      H[j * W1 + i] = mix(T[bi][1] - .1, field, seg(d, 1.1, 3)) + .2 * Math.exp(-(((d - 1.75) / .45) ** 2)); D[j * W1 + i] = d;
    }
  }
  const chao = (x, z, A = H) => { const u = clamp((x / S + .5) * G, 0, G - 1e-3), v = clamp((z / S + .5) * G, 0, G - 1e-3), i = Math.floor(u), j = Math.floor(v), a = j * W1 + i; return mix(mix(A[a], A[a + 1], u - i), mix(A[a + W1], A[a + W1 + 1], u - i), v - j); };

  /* ---------- WebGL: luz, céu e sombras partilhados por tudo ---------- */
  const g = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  const HEAD = "#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n", SOL = nrm([-.62, .56, .55]);
  const LUZ = `uniform vec3 eye; uniform vec2 fog; uniform float longe, t, dia; uniform vec3 eu, ela; uniform mat4 sol; uniform sampler2DShadow sombra;
    const vec3 SOL = normalize(vec3(-.62, .56, .55));
    float ha(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float no(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }
    vec3 ceu(vec3 d) { float q = max(0., dot(normalize(d.xz + 1e-4), normalize(SOL.xz)) * .5 + .5), h = max(0., d.y);
      vec3 b = mix(vec3(.30, .37, .42), vec3(1.0, .56, .27), q * q * q); vec3 c = mix(b, vec3(.20, .33, .46), smoothstep(0., .32, h)); return mix(c, vec3(.05, .12, .26), smoothstep(.2, .85, h)) * mix(.22, .82, smoothstep(.5, 1., dia)); }
    vec3 cor(vec3 c) { c *= dia; c = c * (2.3 * c + .06) / (c * (2.1 * c + .55) + .12); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
    float som(vec3 w) { vec3 q = (sol * vec4(w, 1.)).xyz * .5 + .5; if (any(greaterThan(abs(q - .5), vec3(.495)))) return 1.; q.z -= .0012; float e = .00055;
      return (texture(sombra, q + vec3(e, e, 0)) + texture(sombra, q + vec3(-e, e, 0)) + texture(sombra, q + vec3(e, -e, 0)) + texture(sombra, q - vec3(e, e, 0))) * .25; }
    // sombra redonda por baixo de cada bicicleta: afasta-se quando ela salta
    float pe(vec3 w, vec3 b) { vec2 d = w.xz - b.xz; float a = max(0., b.y - w.y); return 1. - .62 * exp(-dot(d, d) * 3.6 / (1. + a)) / (1. + a * .7) * step(w.y, b.y + .25); }
    vec3 ilumina(vec3 a, vec3 n, vec3 w, float s) { float l = max(0., dot(n, SOL)); return a * (vec3(2.35, 1.62, .92) * l * s + mix(vec3(.13, .125, .10), vec3(.25, .33, .45), n.y * .5 + .5)); }
    vec4 sai(vec3 c, vec3 w) { vec3 d = w - eye; float r = length(d), k = 1. - (1. - smoothstep(fog.x, fog.y, r)) * (1. - smoothstep(29., 42., length(w.xz))); k = max(k, (1. - exp(-r * .0075)) * (1. - longe)); return vec4(cor(mix(c, ceu(d / r), k)), 1.); }`;
  const prog = (vs, fs) => {
    const p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const o = g.createShader(t); g.shaderSource(o, HEAD + s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); g.attachShader(p, o); });
    ["pos", "nor", "tinta", "sitio", "tom"].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) console.error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = g.getUniformLocation(p, n); }
    return { p, u };
  };
  const vao = (attrs, idx) => {
    const v = g.createVertexArray(); g.bindVertexArray(v);
    attrs.forEach(([loc, size, data, div]) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, size, g.FLOAT, false, 0, 0); if (div) g.vertexAttribDivisor(loc, 1); });
    if (idx) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.STATIC_DRAW); }
    g.bindVertexArray(null); return { v, n: idx ? idx.length : attrs[0][2].length / attrs[0][1], idx: !!idx };
  };
  const desenha = (m) => { g.bindVertexArray(m.v); if (m.k) g.drawArraysInstanced(g.TRIANGLES, 0, m.n, m.k); else if (m.idx) g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); else g.drawArrays(g.TRIANGLES, 0, m.n); };

  /* ---------- Formas: listas de triângulos [a, b, c, cor] ---------- */
  const faces = (tris, lisa) => { const p = [], n = [], q = []; tris.forEach(([a, b, c, k = [1, 1, 1, 1]]) => { const m = nrm(cross(sub(b, a), sub(c, a))); [a, b, c].forEach((v) => { p.push(...v); n.push(...(lisa ? lisa(v) : m)); q.push(...k); }); }); return [[0, 3, p], [1, 3, n], [2, 4, q]]; };
  const box = (x0, y0, z0, x1, y1, z1) => { const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; return [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]].flatMap(([a, b, c, d]) => [[v(a), v(b), v(c)], [v(a), v(c), v(d)]]); };
  const cone = (y0, y1, r0, r1, k, c, tor = 0) => Array.from({ length: k }, (_, i) => { const q = (j, y, r) => [Math.cos((j + tor) / k * 6.2832) * r, y, Math.sin((j + tor) / k * 6.2832) * r]; const a = q(i, y0, r0), b = q(i + 1, y0, r0), d = q(i, y1, r1), e = q(i + 1, y1, r1); return r1 ? [[a, d, e, c], [a, e, b, c]] : [[a, d, b, c]]; }).flat();
  const bola = (nu, nv, f, c) => { const q = (i, j) => { const a = i / nu * 6.2832, b = j / nv * Math.PI; return f([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); }, o = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (j) o.push([q(i, j), q(i + 1, j), q(i, j + 1), c]); if (j < nv - 1) o.push([q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), c]); } return o; };
  const toro = (R, r, nu, nv, c) => { const q = (i, j) => { const a = i / nu * 6.2832, b = j / nv * 6.2832, k = R + r * Math.cos(b); return [r * Math.sin(b), k * Math.cos(a), k * Math.sin(a)]; }, o = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) o.push([q(i, j), q(i, j + 1), q(i + 1, j), c], [q(i + 1, j), q(i, j + 1), q(i + 1, j + 1), c]); return o; };
  const RODA = .37;

  let P = null, M = null, mapaSombra = null, solM = null, po = null;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  const olha = (eye, F, cima = [0, 1, 0]) => { const R = nrm(cross(F, cima)), U = cross(R, F); return { R, U, V: new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1]) }; };

  function montar() {
    relevo(); if (!g) return;
    // tudo o que é monte, árvores, erva e pedras passa por aqui; sitio = onde está cada cópia, tom = cor e rotação
    const VS = `uniform mat4 vp; uniform float vento; uniform float t; in vec3 pos; in vec3 nor; in vec4 tinta; in vec4 sitio; in vec4 tom; out vec3 w; out vec3 n; out vec3 c; out float y;
      void main() { float a = cos(tom.w), b = sin(tom.w); mat3 r = mat3(a, 0, -b, 0, 1, 0, b, 0, a); w = r * pos * sitio.w; w.x += vento * pos.y * pos.y * sin(t * 1.7 + sitio.x * .7 + sitio.z * .5); w.z += vento * pos.y * pos.y * .6 * cos(t * 1.3 + sitio.z); w += sitio.xyz; n = r * nor; c = mix(tinta.rgb, tinta.rgb * tom.rgb, tinta.a); y = pos.y; gl_Position = vp * vec4(w, 1.); }`;
    P = {
      ceu: prog(`in vec3 pos; out vec2 q; void main() { q = pos.xy; gl_Position = vec4(pos.xy, .99999, 1.); }`,
        LUZ + `in vec2 q; uniform vec3 R, U, F; uniform vec4 lente; out vec4 o;
        void main() { vec3 d = normalize(F + R * (q.x - lente.z) * lente.x + U * (q.y - lente.w) * lente.y); vec3 c = ceu(d); float s = max(0., dot(d, SOL));
          c += vec3(1., .62, .3) * (pow(s, 900.) * 9. + pow(s, 40.) * .55 + pow(s, 6.) * .16);
          vec2 k = d.xz / max(.06, d.y + .1); float n = no(k * .9 + t * .012) * .6 + no(k * 2.3 - t * .008) * .3 + no(k * 5.) * .1; c = mix(c, vec3(1.15, .82, .62), smoothstep(.52, .85, n) * .55 * smoothstep(.03, .25, d.y));
          float a = atan(d.x, d.z); // serras ao longe, em três camadas de neblina
          for (int i = 0; i < 3; i++) { float f = float(i), m = .115 - f * .042 + (no(vec2(a * (3. + f * 2.) + f * 17. + 40., f)) - .5) * .13 + (no(vec2(a * (13. + f * 5.) + 90., f)) - .5) * .03; c = mix(c, mix(ceu(vec3(d.x, 0., d.z)) * .9, vec3(.10, .17, .19), .28 + f * .22), smoothstep(m + .003, m - .003, d.y) * (1. - longe)); }
          o = vec4(cor(c), 1.); }`),
      chao: prog(VS, LUZ + `in vec3 w; in vec3 n; in vec3 c; out vec4 o;
        void main() { vec3 m = normalize(n); float a = no(w.xz * .35), b = no(w.xz * 1.7 + 9.), d = no(w.xz * 9.), e = no(w.xz * 23.);
          m = normalize(m + vec3(no(w.xz * 5.) - .5, 0., no(w.xz * 5. + 40.) - .5) * .35 * (1. - longe));
          vec3 k = mix(vec3(.105, .150, .038), vec3(.215, .225, .062), a); k = mix(k, vec3(.30, .20, .085), smoothstep(.55, .8, b) * .6); k *= .62 + .45 * d + .3 * e;
          k = mix(k, vec3(.165, .105, .058) * (.6 + .7 * d), 1. - smoothstep(1.0, 2.3, c.r + b * .8)); // terra à beira da pista
          k = mix(k, vec3(.24, .235, .22) * (.5 + .8 * b), smoothstep(.80, .64, n.y));
          float h = w.y * 1.25, f = fwidth(h), l = 1. - smoothstep(f * .6, f * 1.7, abs(fract(h) - .5)); k += vec3(.5, .5, .35) * l * .22 * longe;
          o = sai(ilumina(k, m, w, som(w)) * pe(w, eu) * pe(w, ela), w); }`),
      vivo: prog(VS, LUZ + `in vec3 w; in vec3 n; in vec3 c; in float y; uniform float folha; out vec4 o;
        void main() { float d = distance(eye, w); float pt = folha > .5 ? 3.4 : 1.6; if (d < pt + 1.8 && ha(floor(gl_FragCoord.xy)) > smoothstep(pt, pt + 1.8, d)) discard; vec3 m = normalize(gl_FrontFacing || folha < .5 ? n : -n); if (folha > .5) m = normalize(m + vec3(0, 1.6, 0));
          float s = som(w + m * .06); vec3 k = c * (.72 + .5 * ha(floor(w.xz * 3.) + floor(w.y * 3.))); vec3 v = ilumina(k, m, w, s); v += k * vec3(1.5, 1.1, .5) * pow(max(0., dot(normalize(w - eye), SOL)), 3.) * s * .8; // luz que atravessa as folhas
          o = sai(v, w); }`),
      pista: prog(`uniform mat4 vp; uniform float larg, halo; in vec3 pos; in vec3 nor; in vec4 tinta; out vec3 w; out vec4 k; void main() { w = pos + nor * tinta.y * larg; k = tinta; gl_Position = vp * vec4(w, 1.); gl_Position.z -= (halo > .5 ? .02 : .003) * gl_Position.w / max(1., gl_Position.w * .12); }`,
        LUZ + `in vec3 w; in vec4 k; uniform float f, halo; uniform vec3 cores[4]; out vec4 o;
        void main() { float s = k.x, e = k.y, feito = step(s, f); vec3 c = pow(cores[int(min(3., floor(s * 4.)))], vec3(2.2));
          if (halo > .5) { if (k.w > .5) discard; o = vec4(c * pow(1. - abs(e), 2.2) * feito * mix(.05, .5, longe), 0.); return; }
          vec3 m = normalize(cross(dFdx(w), dFdy(w))); if (dot(m, eye - w) < 0.) m = -m;
          float a = no(w.xz * 3.), b = no(w.xz * 13.), d = no(w.xz * 34.); vec3 q = mix(vec3(.150, .088, .046), vec3(.245, .150, .083), a) * (.62 + .38 * b + .32 * d);
          q *= 1. - .28 * exp(-pow((abs(e) - .42) * 7., 2.)); q = mix(q, vec3(.27, .24, .20), smoothstep(.80, .86, no(w.xz * 11. + 50.)) * .7); q *= 1. - .3 * smoothstep(.7, 1., abs(e)) * a;
          m = normalize(m + vec3(b - .5, 0., d - .5) * .5 * (1. - longe));
          if (k.z > .5) { float t2 = s * 330., tb = floor(t2); q = vec3(.42, .27, .14) * (.65 + .5 * ha(vec2(tb, 3.))) * (.8 + .3 * no(vec2(t2 * .7, e * 14.))); q *= smoothstep(0., .09, fract(t2)) * smoothstep(1., .91, fract(t2)); }
          if (k.w > .5) q *= .55;
          vec3 v = ilumina(q, m, w, som(w)) * pe(w, eu) * pe(w, ela);
          float r = mix(smoothstep(.86, .90, abs(e)) * (1. - smoothstep(.95, .99, abs(e))) * .85, 1. - smoothstep(.45, .6, abs(e)), longe) * feito * (1. - k.w); v = mix(v, c * 1.7, r);
          float x = abs(fract(s * 4. + .5) - .5) / 4., z = 1. - step(.0024, x); v = mix(v, mix(vec3(.9), vec3(.03), step(.5, fract((floor(e * 4.) + floor((s * 4. - floor(s * 4. + .5)) / .0096 + 8.)) * .5))) * (.4 + .6 * som(w)), z * (1. - k.w) * (1. - longe));
          o = sai(v, w); }`),
      fita: prog(`uniform mat4 vp; uniform float t; in vec3 pos; in vec3 nor; out vec3 w; out vec2 k; void main() { w = pos; k = nor.xy; float m = sin(k.x * 3.14159); w.y += -.07 * m + sin(t * 5. + pos.x * 3. + pos.z * 2.) * .025 * m; w.x += sin(t * 4. + pos.z * 3.) * .05 * m; gl_Position = vp * vec4(w, 1.); }`,
        LUZ + `in vec3 w; in vec2 k; out vec4 o; void main() { vec3 c = mix(vec3(.90, .62, .04), vec3(.05), step(.62, fract(k.x * 5. + k.y * .25))); o = sai(c * (.55 + 1.1 * som(w)), w); }`),
      obj: prog(`uniform mat4 vp; uniform vec3 bx, by, bz, o0; in vec3 pos; in vec3 nor; in vec4 tinta; out vec3 w; out vec3 n; out vec4 k; void main() { w = o0 + bx * pos.x + by * pos.y + bz * pos.z; n = bx * nor.x / dot(bx, bx) + by * nor.y / dot(by, by) + bz * nor.z / dot(bz, bz); k = tinta; gl_Position = vp * vec4(w, 1.); }`,
        LUZ + `in vec3 w; in vec3 n; in vec4 k; uniform vec4 pele; out vec4 o; void main() { vec3 m = normalize(n), d = normalize(eye - w), a = mix(k.rgb, pele.rgb, k.a); if (dot(m, d) < 0.) m = -m; float s = som(w + SOL * .25); vec3 v = ilumina(a, m, w, s);
          v += ceu(d) * pow(1. - max(0., dot(m, d)), 4.) * .16 + vec3(2.6, 1.8, 1.) * pow(max(0., dot(m, normalize(SOL + d))), 40.) * pele.a * s; o = sai(v, w); }`),
      po: prog(`uniform mat4 vp; uniform float px; in vec3 pos; in vec4 tinta; out vec4 k; void main() { gl_Position = vp * vec4(pos, 1.); gl_PointSize = min(220., tinta.a * px / gl_Position.w); k = tinta; }`,
        LUZ + `in vec4 k; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, r) * k.g; vec3 c = k.b > .5 ? vec3(1.6, 1.15, .5) : vec3(.62, .45, .30) * 1.1; o = vec4(cor(c) * a, a); }`),
      sombra: prog(VS, `out vec4 o; void main() { o = vec4(1.); }`),
      sombraP: prog(`uniform mat4 vp; uniform float larg; in vec3 pos; in vec3 nor; in vec4 tinta; void main() { gl_Position = vp * vec4(pos + nor * tinta.y * larg, 1.); }`, `out vec4 o; void main() { o = vec4(1.); }`),
    };

    // monte
    const pos = [], nor = [], tin = [], idx = [], c = S / G;
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const a = j * W1 + i, hx = H[j * W1 + Math.min(G, i + 1)] - H[j * W1 + Math.max(0, i - 1)], hz = H[Math.min(G, j + 1) * W1 + i] - H[Math.max(0, j - 1) * W1 + i], l = Math.hypot(hx, 2 * c, hz);
      pos.push((i / G - .5) * S, H[a], (j / G - .5) * S); nor.push(-hx / l, 2 * c / l, -hz / l); tin.push(D[a], 0, 0, 0);
      if (i < G && j < G) idx.push(a, a + W1, a + 1, a + 1, a + W1, a + W1 + 1);
    }
    // pista: cinco pontos à largura, mais as paredes de terra dos saltos. Nas curvas o lado de fora sobe
    const rp = [], rn = [], rt = [], rx = [], COL = [-1, -1, -.5, 0, .5, 1, 1];
    for (let i = 0; i <= N; i++) {
      const s = i / N, t = T[i], d = lado(s), h = salto(s), k = curva(s), mad = SALTOS.some((q) => q[7] && s >= q[0] && s <= q[1] + .001) ? 1 : 0;
      COL.forEach((e, j) => { const pa = j === 0 || j === 6, fora = Math.max(0, -e * Math.sign(k)) ** 2 * Math.min(.5, Math.abs(k) * 1.7); rp.push(t[0], t[1] + (pa ? -.35 : .03 + h + fora), t[2]); rn.push(...d); rt.push(s, e, mad, pa ? 1 : 0); });
      if (i < N) for (let j = 0; j < 6; j++) { const a = i * 7 + j; rx.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
    }

    // vegetação e pedras
    const copias = (n, semente, f) => { const a = [], b = []; for (let i = 0; i < n; i++) { const r = (k) => hash(i + semente, k + semente * .37), q = f(r, i); if (q) { a.push(...q[0]); b.push(...q[1]); } } return [[3, 4, a, 1], [4, 4, b, 1]]; };
    const monte = (r) => { const x = (r(1) - .5) * 80, z = (r(2) - .5) * 80; return [x, z, chao(x, z, D)]; };
    const junto = (r, a, b) => { const s = r(1), t = at(s), l = lado(s), o = (r(2) < .5 ? -1 : 1) * mix(a, b, r(3) ** 1.6), x = t[0] + l[0] * o, z = t[2] + l[2] * o; return [x, z, chao(x, z, D)]; };
    const inst = (tris, extra, lisa) => { const v = vao([...faces(tris, lisa), ...extra]); v.k = extra[0][2].length / 4; return v; };
    const tronco = [.13, .085, .05, 0], bosque = (x, z) => noise(x * .15 + 50, z * .15);
    const pinheiro = [...cone(-.3, 1, .11, .07, 5, tronco), ...cone(.55, 1.7, .82, .16, 8, [1, 1, 1, 1]), ...cone(1.2, 2.35, .66, .12, 8, [1.1, 1.1, 1.05, 1], .5), ...cone(1.9, 3, .49, .07, 8, [1.2, 1.2, 1.1, 1]), ...cone(2.6, 3.65, .32, 0, 8, [1.35, 1.35, 1.2, 1], .5)];
    const torta = (k, r) => (v) => { const q = 1 + (noise(v[0] * 2 + k, v[1] * 2 + v[2] * 2) - .5) * .5; return [v[0] * r * q, v[1] * r * .85 * q, v[2] * r * q]; };
    const copa = (k, r, x, y, z, m) => bola(8, 5, (v) => add(torta(k, r)(v), [x, y, z]), [m, m, m, 1]);
    const folhosa = [...cone(-.3, 1.7, .12, .06, 5, tronco), ...copa(1, .85, 0, 2.1, 0, 1), ...copa(5, .6, .55, 1.75, .2, .85), ...copa(9, .55, -.45, 2.65, -.2, 1.2)];
    const folha = (x, l, h, cor, q = 0) => [[[x - l, 0, 0], [x + l, 0, 0], [x + q, h, q * .6], cor]], tufo = [0, 1.05, 2.1].flatMap((a, i) => [-.09, 0, .1].flatMap((x, j) => folha(x, .028, .22 + ((i * 3 + j) % 4) * .06, [1, 1, 1, 1], (j - 1) * .09)).map((f) => f.map((v, k) => (k < 3 ? [v[0] * Math.cos(a), v[1], v[0] * Math.sin(a) + v[2]] : v))));
    const feto = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28, d = [Math.cos(a), 0, Math.sin(a)], l = [-d[2] * .09, 0, d[0] * .09], m = add(esc(d, .3), [0, .26, 0]), f = add(esc(d, .62), [0, .12, 0]); return [[[0, 0, 0], add(m, l), add(m, l, -1), [.8, .8, .8, 1]], [add(m, l), f, add(m, l, -1), [1.15, 1.15, 1.1, 1]]]; }).flat();
    const verdes = [[.045, .10, .040], [.060, .125, .045], [.035, .085, .045], [.085, .13, .035]], outono = [[.50, .22, .035], [.58, .33, .045], [.38, .11, .03], [.22, .26, .05]];
    const estacas = [], fp = [], fn = [];
    for (const [a, b] of [[.27, .37], [.645, .725], [.945, .995]]) { let ant = null; for (let s = a; s <= b; s += .021) { const l = lado(s), t = at(s), o = -Math.sign(curva((a + b) / 2)) * 1.55, x = t[0] + l[0] * o, z = t[2] + l[2] * o, q = [x, chao(x, z), z]; estacas.push(q);
      if (ant) for (let i = 0; i < 6; i++) { const u = i / 6, v = (i + 1) / 6, A = ant.map((c, j) => mix(c, q[j], u)), B = ant.map((c, j) => mix(c, q[j], v)); [[A, u, 0], [B, v, 0], [B, v, 1], [A, u, 0], [B, v, 1], [A, u, 1]].forEach(([p, k, y]) => { fp.push(p[0], p[1] + .62 + y * .1, p[2]); fn.push(k, y, 0); }); } ant = q; } }
    const ondeEst = [[], []]; estacas.forEach((q) => { ondeEst[0].push(...q, 1); ondeEst[1].push(1, 1, 1, 0); });
    const liso = (v) => nrm([v[0], 0, v[2]]);
    M = {
      tela: vao([[0, 3, [-1, -1, 0, 3, -1, 0, -1, 3, 0]]]), chao: vao([[0, 3, pos], [1, 3, nor], [2, 4, tin]], idx), pista: vao([[0, 3, rp], [1, 3, rn], [2, 4, rt]], rx),
      pinheiros: inst(pinheiro, copias(4200, 1, (r, i) => { const [x, z, d] = monte(r); return d > 2.9 && Math.hypot(x, z) < 37 && bosque(x, z) > .46 - .2 * clamp((d - 14) / 14) && i % 3 && [[x, chao(x, z) - .1, z, .7 + r(3) * .75], [...verdes[Math.floor(r(4) * 4)], r(5) * 6]]; })),
      folhosas: inst(folhosa, copias(1500, 2, (r) => { const [x, z, d] = monte(r); return d > 2.8 && Math.hypot(x, z) < 37 && bosque(x + 30, z) > .55 && [[x, chao(x, z) - .1, z, .65 + r(3) * .6], [...outono[Math.floor(r(4) * 4)], r(5) * 6]]; })),
      pedras: inst(bola(7, 4, (v) => { const q = .8 + hash(Math.round(v[0] * 9), Math.round(v[1] * 9 + v[2] * 31)) * .45; return [v[0] * q, v[1] * q * .7, v[2] * q]; }, [1, 1, 1, 1]), copias(520, 3, (r, i) => { const [x, z, d] = i % 2 ? junto(r, 1.3, 5) : monte(r); return d > 1.25 && [[x, chao(x, z), z, .08 + r(4) ** 3 * (d > 2.4 ? .75 : .16)], [.21, .205, .19, r(5) * 6]]; })),
      erva: inst(tufo, copias(9000, 4, (r) => { const [x, z, d] = junto(r, 1.05, 7); return d > 1.05 && [[x, chao(x, z) - .02, z, .75 + r(4) * .9], [...(r(5) < .3 ? [.36, .30, .09] : [.13, .20, .045]), r(6) * 6]]; })),
      fetos: inst(feto, copias(1300, 5, (r) => { const [x, z, d] = junto(r, 1.5, 8); return d > 1.4 && [[x, chao(x, z) - .02, z, .6 + r(4) * .9], [...(r(5) < .25 ? [.34, .20, .05] : [.08, .17, .045]), r(6) * 6]]; })),
      flores: inst([...folha(0, .012, .3, [.1, .2, .05, 0]), ...bola(5, 3, (v) => [v[0] * .05, .31 + v[1] * .035, v[2] * .05], [1, 1, 1, 1])], copias(900, 6, (r) => { const [x, z, d] = junto(r, 1.15, 5); return d > 1.15 && noise(x * .5, z * .5) > .5 && [[x, chao(x, z), z, .8 + r(4) * .6], [...[[.85, .55, .06], [.75, .7, .62], [.5, .2, .6]][Math.floor(r(5) * 3)], 0]]; })),
      estacas: inst([...cone(-.3, .82, .03, .03, 6, [.75, .72, .66, 0], 0), ...cone(.62, .82, .034, .034, 6, [.75, .08, .06, 0])], [[3, 4, ondeEst[0], 1], [4, 4, ondeEst[1], 1]], liso), fita: vao([[0, 3, fp], [1, 3, fn]]),
      // peças das bicicletas
      tubo: vao(faces(cone(0, 1, 1, 1, 10), liso)), afunila: vao(faces(cone(0, 1, 1, .72, 10), liso)), esfera: vao(faces(bola(14, 9, (v) => v), nrm)), caixa: vao(faces(box(-1, -1, -1, 1, 1, 1))),
      roda: vao(faces([...toro(RODA - .042, .042, 26, 7, [.035, .035, .038, 0]), ...toro(RODA - .092, .017, 26, 5, [1, 1, 1, 1]), ...toro(.085, .012, 12, 4, [.5, .5, .52, 0]), ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832, d = [0, Math.cos(a), Math.sin(a)], q = [0, -d[2] * .004, d[1] * .004], e = i % 2 ? .035 : -.035; return [[add([e, 0, 0], q), add([e, 0, 0], q, -1), esc(d, RODA - .09), [.45, .45, .47, 0]]]; }).flat(), ...cone(-.05, .05, .03, .03, 8, [.1, .1, .1, 0]).map(([a, b, c, k]) => [[a[1], a[0], a[2]], [c[1], c[0], c[2]], [b[1], b[0], b[2]], k])])),
    };
    po = { n: 170, d: new Float32Array(170 * 7), v: g.createVertexArray(), b: g.createBuffer(), l: [] };
    g.bindVertexArray(po.v); g.bindBuffer(g.ARRAY_BUFFER, po.b); g.bufferData(g.ARRAY_BUFFER, po.d, g.DYNAMIC_DRAW); [[0, 3, 0], [2, 4, 12]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 28, o); }); g.bindVertexArray(null);

    // sombras: o sol não se mexe, por isso desenham-se uma vez só
    const LADO = 2048, tex = g.createTexture(), fb = g.createFramebuffer(), E = 44;
    g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, LADO, LADO);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b));
    solM = mul(new Float32Array([1 / E, 0, 0, 0, 0, 1 / E, 0, 0, 0, 0, -2 / 160, 0, 0, 0, -1, 1]), olha(esc(SOL, 80), esc(SOL, -1)).V); mapaSombra = tex;
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, tex, 0); g.drawBuffers([g.NONE]);
    g.viewport(0, 0, LADO, LADO); g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 4); neutro();
    g.useProgram(P.sombra.p); g.uniformMatrix4fv(P.sombra.u.vp, false, solM); ["chao", "pinheiros", "folhosas", "pedras", "fetos", "estacas"].forEach((k) => desenha(M[k]));
    g.useProgram(P.sombraP.p); g.uniformMatrix4fv(P.sombraP.u.vp, false, solM); g.uniform1f(P.sombraP.u.larg, LARG); desenha(M.pista);
    g.disable(g.POLYGON_OFFSET_FILL); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  // valores para malhas sem copias: no sítio, tamanho 1, sem rotação
  const neutro = () => { g.vertexAttrib4f(3, 0, 0, 0, 1); g.vertexAttrib4f(4, 1, 1, 1, 0); };

  /* ---------- Bicicleta e rider ---------- */
  // cotovelo ou joelho: o ponto que liga a e b com dois ossos, dobrado para o lado de "polo"
  const dobra = (a, b, l1, l2, polo) => { const d = sub(b, a), r = Math.min(Math.hypot(...d), l1 + l2 - .002), u = nrm(d), x = (r * r + l1 * l1 - l2 * l2) / (2 * r), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = nrm(add(polo, u, -dot(polo, u))); return add(add(a, u, x), p, y); };
  const PRETO = [.03, .032, .036], METAL = [.45, .46, .48];
  const EU = { quadro: [.80, .50, .02], camisola: [.82, .53, .025], capa: [.80, .52, .02], calca: [.05, .055, .065], aro: [.05, .05, .055] }, ELA = { quadro: [.62, .64, .62], camisola: [.70, .72, .70], capa: [.75, .76, .74], calca: [.16, .10, .30], aro: [.34, .16, .62] };
  // onde está e como vai o rider em s: posição, eixos, compressão (0 esticado, 1 agachado) e ar
  function corpo(s, off, tam) {
    const [y, ar] = voo(s), y1 = voo(s + .0075)[0], y0 = voo(s - .0075)[0], a = lado(s), p = at(s), k = curva(s), fh = frente(s), ch = nrm([fh[0], 0, fh[2]]);
    const inc = clamp((y1 - y0) / (.015 * COMP), -.75, .6) * (ar ? .8 : 1), f = nrm([ch[0], inc, ch[2]]), th = clamp(k * 1.9, -.6, .6) * (1 - ar * .5), up0 = cross(f, a), up = nrm(add(esc(up0, Math.cos(th)), a, Math.sin(th))), x = cross(up, f);
    const acel = (voo(s + .012)[0] + voo(s - .012)[0] - 2 * y) / (.012 * COMP) ** 2, banco = Math.max(0, -off * Math.sign(k) / LARG) ** 2 * Math.min(.5, Math.abs(k) * 1.7);
    return { o: [p[0] + a[0] * off, y + banco * (1 - ar) + .03, p[2] + a[2] * off], x: esc(x, tam), u: esc(up, tam), f: esc(f, tam), c: clamp(.42 + acel * .75 + Math.abs(th) * .35 - ar * .1, 0, 1), th, k, ar, s, tam };
  }
  function rider(u, q, C, now) {
    const { c, th } = q, W = (p) => add(add(add(q.o, q.x, p[0]), q.u, p[1]), q.f, p[2]), V = (p) => add(add(esc(q.x, p[0]), q.u, p[1]), q.f, p[2]);
    const peca = (m, o, x, y, z, cor, br = .15) => { g.uniform3fv(u.o0, W(o)); g.uniform3fv(u.bx, V(x)); g.uniform3fv(u.by, V(y)); g.uniform3fv(u.bz, V(z)); g.uniform4f(u.pele, ...cor, br); desenha(m); };
    const osso = (a, b, r, cor, br, m = M.tubo, larg = 1) => { const d = sub(b, a), z = nrm(cross(Math.abs(d[0]) > Math.abs(d[2]) * 3 ? [0, 0, 1] : [1, 0, 0], d)), x = nrm(cross(d, z)); peca(m, a, esc(x, r * larg), d, esc(z, r), cor, br); };
    const bola3 = (o, r, cor, br) => peca(M.esfera, o, [r, 0, 0], [0, r, 0], [0, 0, r], cor, br);
    const treme = q.ar || reduce ? 0 : Math.sin(now / 37 + q.s * 900) * .006, b = -.075 * c + treme, B = (x, y, z) => [x, y + b, z];
    // rodas: giram com o caminho feito; a da frente vira na curva
    const giro = q.s * COMP / (RODA * q.tam), cs = Math.cos(giro), sn = Math.sin(giro), vira = clamp(q.k * .7, -.3, .3), cv2 = Math.cos(vira), sv = Math.sin(vira);
    const tras = [0, RODA, -.62], fr = [0, RODA, .66];
    peca(M.roda, tras, [1, 0, 0], [0, cs, -sn], [0, sn, cs], C.aro, .6); peca(M.roda, fr, [cv2, 0, -sv], [sn * -sv, cs, -sn * cv2], [cs * sv, sn, cs * cv2], C.aro, .6);
    // quadro
    const bb = B(0, .37, -.12), hb = B(0, .76, .37), ht = B(0, .93, .30), selim = B(0, .74, -.27), Q = C.quadro;
    osso(bb, hb, .042, Q, .9); osso(selim, ht, .032, Q, .9); osso(bb, selim, .032, Q, .9); osso(hb, ht, .036, Q, .9); osso(selim, B(0, .87, -.33), .016, PRETO, .5);
    peca(M.caixa, B(0, .89, -.36), [.055, 0, 0], [0, .018, .006], [0, -.02, .13], PRETO); osso(B(0, .47, -.08), B(0, .67, .06), .03, [.75, .12, .05], .8); osso(B(0, .5, -.05), B(0, .72, .1), .014, METAL, 1);
    for (const e of [-1, 1]) { osso([e * .045, .37 + b, -.14], [e * .065, RODA, -.62], .016, Q, .9); osso([e * .04, .64 + b, -.2], [e * .065, RODA, -.62], .013, Q, .9); osso(B(e * .068, .80, .385), [e * .068 * cv2, .55, .585], .024, METAL, 1); osso([e * .068, .62, .54], [e * .07, RODA, .66], .032, PRETO, .7); }
    osso(B(-.085, .79, .385), B(.085, .79, .385), .028, PRETO); osso(ht, B(0, 1.0, .29), .024, PRETO); peca(M.caixa, [0, .78, .60], [.05, 0, 0], [0, .008, -.004], [0, -.05, .14], PRETO);
    // guiador, que roda com a direção
    const gui = (x, y, z) => B(x * cv2 + z * sv, y, .29 - x * sv + z * cv2), mao = (e) => gui(e * .35, 1.055, -.06);
    for (const e of [-1, 1]) { osso(gui(0, 1.0, .02), gui(e * .13, 1.045, .01), .015, METAL, 1); osso(gui(e * .13, 1.045, .01), gui(e * .39, 1.06, -.07), .014, METAL, 1); osso(gui(e * .28, 1.055, -.045), gui(e * .4, 1.062, -.072), .021, PRETO); }
    peca(M.caixa, gui(0, 1.0, .09), [.085, 0, 0], [0, .075, .03], [0, -.004, .006], [.8, .8, .77]);
    // pedais ao nível, pés, pernas
    const pes = [[-.13, .42, .06], [.13, .42, -.29]].map(([x, y, z]) => B(x, y, z)); osso(B(-.06, .37, -.12), B(.06, .37, -.12), .05, METAL, 1);
    pes.forEach((p, i) => { const e = i ? 1 : -1; osso(B(e * .065, .37, -.12), add(p, [-e * .06, -.05, 0]), .017, PRETO, .8); peca(M.caixa, add(p, [0, -.05, 0]), [.055, 0, 0], [0, .012, 0], [0, 0, .05], METAL, 1); });
    // o corpo fica mais direito do que a bicicleta na curva, agacha antes do salto e estica no ar
    const inc = -th * .22, anca = [inc * .8, 1.13 - .25 * c, -.50 - .06 * c], omb = [inc, 1.42 - .25 * c, .02 + .05 * c], cab = [inc * 1.05, 1.60 - .27 * c, .17 + .05 * c];
    pes.forEach((p, i) => {
      const e = i ? 1 : -1, h = add(anca, [e * .095, -.02, 0]), t = add(p, [0, .06, -.03]), j = dobra(h, t, .45, .44, [e * .55, .1, 1]);
      osso(h, j, .088, C.calca, .1, M.afunila); bola3(j, .068, PRETO, .4); osso(j, t, .064, C.calca, .1, M.afunila); peca(M.esfera, add(p, [0, .015, .02]), [.05, 0, 0], [0, .05, 0], [0, 0, .135], [.09, .09, .1]);
      const o = add(omb, [e * .175, 0, 0]), m = mao(e), co = dobra(o, m, .31, .29, [e, .45, -.25]);
      osso(o, co, .062, C.camisola, .1, M.afunila); bola3(co, .05, PRETO, .4); osso(co, m, .046, C.camisola, .1, M.afunila); peca(M.esfera, m, [.05, 0, 0], [0, .042, 0], [0, 0, .055], PRETO); bola3(o, .078, C.camisola);
    });
    const eixo = nrm(sub(omb, anca)), costas = nrm(cross(eixo, [1, 0, 0]));
    peca(M.esfera, anca, [.15, 0, 0], [0, .125, 0], [0, 0, .135], C.calca); peca(M.afunila, omb, [.20, 0, 0], sub(anca, omb), esc(costas, .125), C.camisola, .1); peca(M.esfera, omb, [.20, 0, 0], esc(eixo, .10), esc(costas, .125), C.camisola, .1);
    peca(M.caixa, add(add(mixV(anca, omb, .58), costas, costas[1] > 0 ? .118 : -.118), [0, 0, 0]), [.075, 0, 0], esc(eixo, .10), esc(costas, .012), PRETO); // número
    osso(omb, cab, .055, PRETO);
    // capacete integral: casca, queixo, pala e óculos
    peca(M.esfera, cab, [.125, 0, 0], [0, .145, 0], [0, 0, .16], C.capa, 1.2); peca(M.esfera, add(cab, [0, -.075, .075]), [.095, 0, 0], [0, .06, 0], [0, 0, .125], C.capa, 1.2); peca(M.esfera, add(cab, [0, .012, .075]), [.105, 0, 0], [0, .05, 0], [0, 0, .095], PRETO, 2);
    peca(M.caixa, add(cab, [0, .115, .17]), [.09, 0, 0], [0, .008, .002], [0, .03, .10], PRETO, .4); peca(M.esfera, add(cab, [0, .01, -.012]), [.129, 0, 0], [0, .024, 0], [0, 0, .152], PRETO, .3);
    return W(add(cab, [0, .28, 0]));
  }
  const mixV = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

  /* ---------- Pó das rodas e luzinhas no ar ---------- */
  function poeira(dt, qs, vel, eye, F, now) {
    qs.forEach((q, i) => { const chaoAgora = !q.ar, cai = chaoAgora && po["ar" + i]; po["ar" + i] = q.ar > 0; if (reduce || !chaoAgora) return; po["r" + i] = (po["r" + i] || 0) + Math.min(6, vel * 900) * dt * 10 + (cai ? 14 : 0);
      while (po["r" + i] > 1) { po["r" + i]--; if (po.l.length > 110) po.l.shift(); const r = () => Math.random() - .5, b = add(q.o, q.f, -.55); po.l.push({ p: [b[0] + r() * .25, b[1] + .08, b[2] + r() * .25], v: [r() * .9 - q.f[0] * .5, .35 + Math.random() * .7, r() * .9 - q.f[2] * .5], i: 0, d: .7 + Math.random() * .8 }); } });
    po.l = po.l.filter((a) => (a.i += dt / a.d) < 1); let n = 0; const mete = (p, a, luz, tam) => { po.d.set([...p, 0, a, luz, tam], n++ * 7); };
    po.l.forEach((a) => { a.p = add(a.p, a.v, dt); a.v = [a.v[0] * (1 - dt * 1.5), a.v[1] - dt * .7, a.v[2] * (1 - dt * 1.5)]; mete(a.p, .30 * (1 - a.i) * Math.min(1, a.i * 8), 0, .22 + a.i * .75); });
    for (let i = 0; i < 55; i++) { const c = add(eye, F, 6), m = (v, k, r) => ((v * r + k * 37.7) % r + r) % r - r / 2, q = [m(hash(i, 1), -c[0] / 37.7 + now * 4e-6 * (1 + hash(i, 4)), 12), m(hash(i, 2), -c[1] / 37.7 + now * 2e-6, 6), m(hash(i, 3), -c[2] / 37.7, 12)]; mete(add(c, q), .75 * (.5 + .5 * Math.sin(now / 700 + i)), 1, .035); }
    g.bindBuffer(g.ARRAY_BUFFER, po.b); g.bufferSubData(g.ARRAY_BUFFER, 0, po.d.subarray(0, n * 7)); return n;
  }

  /* ---------- Etiquetas e mapa pequeno ---------- */
  const tag = (cls, html) => { const e = document.createElement("div"); e.className = "tag " + cls; e.innerHTML = html; tags.append(e); return e; };
  const tG = ME.map((v, k) => { const e = tag("porta", `<b>S${k + 1}</b>${sgn(v - HER[k])} s`); e.style.setProperty("--c", F1[k]); return e; }), tMe = tag("eu", "Tu"), tHer = tag("ela", "Inês");
  const mini = $("demoMini"), mS = [...mini.querySelectorAll(".s")], mP = [...mini.querySelectorAll("circle")];
  mS.forEach((e) => e.setAttribute("d", src.getAttribute("d")));

  let w = 0, h = 0, wide = true, dpr = 1, cur = -1, on = false, raf = 0, last = 0, quali = 1, lento = 0, fAnt = 0, vel = 0;
  function size() { w = cena.clientWidth; h = cena.clientHeight; wide = innerWidth > 860; dpr = Math.min(devicePixelRatio || 1, 1.5) * quali; cv.width = w * dpr; cv.height = h * dpr; }

  function render(p, now, dt = 0) {
    const rt = TOTAL * (reduce ? 1 : clamp((p - .07) / .78)), f = frac(rt, cMe);
    panel(p, rt); if (!M) return;
    // a diferença real são centímetros nesta escala; aumenta-se 14 vezes para se ver quem vai à frente
    const fh = clamp(f + (frac(rt, cHer) - f) * 14 * (1 - seg(f, .985, 1))), ini = reduce ? 0 : 1 - seg(p, .01, .13), fim = reduce ? 1 : seg(p, .86, .98), longe = Math.max(ini, fim);
    vel = mix(vel, dt ? Math.abs(f - fAnt) / dt : 0, .2); fAnt = f;
    const tam = mix(.86, 2.3, longe), qe = corpo(f, -.42 * mix(1, 1.6, longe), tam), qh = corpo(fh, .42 * mix(1, 1.6, longe), tam);
    // câmara: atrás de ti na descida, a balançar devagar para os lados; de longe no princípio e no fim
    const [alt, ar] = voo(f), alvo = soft(f + .016, .02), tras = soft(f - .062, .03); alvo[1] += .75 + (alt - at(f)[1]) * .55; tras[1] = Math.max(at(f)[1] + 2.15, chao(tras[0], tras[2]) + 1.35);
    const v = sub(tras, alvo), dd = Math.hypot(...v); let az = Math.atan2(v[0], v[2]) + Math.sin(f * 21 + .6) * .42, el = Math.asin(v[1] / dd) - ar * .05, dist = dd * (wide ? 1 : 1.2), tg = alvo;
    const para = (a2, e2, d2, t2, k) => { let q = a2 - az; q = Math.atan2(Math.sin(q), Math.cos(q)); az += q * k; el = mix(el, e2, k); dist = mix(dist, d2, k); tg = mixV(tg, t2, k); };
    const L0 = wide ? 60 : 94, gira = reduce ? 0 : Math.sin(now / 5000) * .06;
    if (ini > 0) para(Math.PI - .4 + gira, .86, L0 * .9, [-4, 0, -1], ini);
    if (fim > 0) para(.42 + gira, .74, L0, [wide ? 0 : 3, -1, 2.5], fim);
    const eye = [tg[0] + Math.sin(az) * Math.cos(el) * dist, tg[1] + Math.sin(el) * dist, tg[2] + Math.cos(az) * Math.cos(el) * dist]; eye[1] = Math.max(eye[1], chao(eye[0], eye[2]) + 1);
    // o centro da imagem fica fora do painel: à esquerda no computador, em cima no telemóvel
    const e = reduce ? 1 : seg(p, .05, .13), sx = wide ? -.3 * e : 0, sy = wide ? -.06 * (1 - longe) : .36 * e, tl = Math.tan(((wide ? 48 : 56) + Math.min(9, vel * 60) * (1 - longe)) * Math.PI / 360), fv = 1 / tl, nr = .25, fr = 220;
    const F = nrm(sub(tg, eye)), { R, U, V } = olha(eye, F), vp = mul(new Float32Array([fv * h / w, 0, 0, 0, 0, fv, 0, 0, -sx, -sy, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0]), V);
    const fog = [mix(26, 150, longe), mix(75, 190, longe)];
    const use = (o) => { const u = o.u; g.useProgram(o.p); if (u.vp) g.uniformMatrix4fv(u.vp, false, vp); if (u.eye) g.uniform3fv(u.eye, eye); if (u.fog) g.uniform2fv(u.fog, fog); if (u.longe) g.uniform1f(u.longe, longe); if (u.t) g.uniform1f(u.t, reduce ? 0 : now / 1000); if (u.dia) g.uniform1f(u.dia, mix(1, .5, fim)); if (u.eu) { g.uniform3fv(u.eu, qe.o); g.uniform3fv(u.ela, qh.o); } if (u.sol) { g.uniformMatrix4fv(u.sol, false, solM); g.uniform1i(u.sombra, 0); } return u; };
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, mapaSombra); g.viewport(0, 0, cv.width, cv.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true); neutro();
    // primeiro o que está perto, no fim o céu: assim não se pinta duas vezes o mesmo ponto
    let u = use(P.obj); const tE = rider(u, qe, EU, now), tH = rider(u, qh, ELA, now);
    u = use(P.pista); g.uniform1f(u.f, f); g.uniform3fv(u.cores, F1.flatMap((c, k) => rgb(rt >= cMe[k] - 1e-6 ? c : YEL))); g.uniform1f(u.larg, mix(LARG, 1, longe)); g.uniform1f(u.halo, 0); desenha(M.pista); neutro();
    u = use(P.vivo); g.uniform1f(u.folha, 0); g.uniform1f(u.vento, .012); desenha(M.pinheiros); desenha(M.folhosas); g.uniform1f(u.vento, 0); desenha(M.pedras); desenha(M.estacas);
    if (longe < .6) { g.uniform1f(u.folha, 1); g.uniform1f(u.vento, .22); desenha(M.erva); desenha(M.fetos); desenha(M.flores); }
    use(P.fita); desenha(M.fita); neutro(); use(P.chao); desenha(M.chao);
    u = use(P.ceu); g.depthFunc(g.LEQUAL); g.uniform3fv(u.R, R); g.uniform3fv(u.U, U); g.uniform3fv(u.F, F); g.uniform4f(u.lente, tl * w / h, tl, sx, sy); desenha(M.tela);
    g.enable(g.BLEND); g.depthMask(false);
    if (longe > .02) { g.blendFunc(g.ONE, g.ONE); u = use(P.pista); g.uniform1f(u.larg, 2.4); g.uniform1f(u.halo, 1); desenha(M.pista); }
    if (longe < .9) { const n = poeira(dt, [qe, qh], vel, eye, F, now); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); u = use(P.po); g.uniform1f(u.px, cv.height * fv / 2); g.bindVertexArray(po.v); g.drawArrays(g.POINTS, 0, n); }
    g.depthMask(true);
    // etiquetas
    const put = (el, q, dy, o) => { const c = [0, 1, 2, 3].map((r) => vp[r] * q[0] + vp[4 + r] * (q[1] + dy) + vp[8 + r] * q[2] + vp[12 + r]), ok = c[3] > 2 && o > .01; el.style.opacity = ok ? o : 0; if (ok) el.style.transform = `translate(${((c[0] / c[3] + 1) / 2 * w).toFixed(1)}px, ${Math.max(34, (1 - c[1] / c[3]) / 2 * h).toFixed(1)}px) translate(-50%, -100%)`; };
    put(tMe, tE, 0, 1 - fim); put(tHer, tH, 0, (1 - fim) * (1 - ini)); tG.forEach((el, k) => put(el, at((k + 1) / 4), 1.6, rt >= cMe[k] - 1e-6 ? fim : 0));
    // mapa pequeno
    mini.style.opacity = e * (1 - fim); mS.forEach((x, k) => { const a = k / 4 * L, b = Math.max(0, Math.min((k + 1) / 4, f) * L - a); x.style.stroke = rt >= cMe[k] - 1e-6 ? F1[k] : YEL; x.style.strokeDasharray = b ? `0 ${a} ${b} ${L}` : `0 ${L * 2}`; });
    [fh, f].forEach((s, i) => { const q = src.getPointAtLength(s * L); mP[i].setAttribute("cx", q.x); mP[i].setAttribute("cy", q.y); });
  }

  const alvo = () => { if (reduce) return 1; const r = track.getBoundingClientRect(); return clamp((88 - r.top) / (r.height - h)); };
  function loop(now) {
    if (!on) return;
    const p = alvo(), bruto = (now - last) / 1000, dt = Math.min(.1, bruto); last = now;
    // se o aparelho não aguenta, baixa a resolução em vez de engasgar
    lento = clamp(lento + (bruto > .024 && bruto < .2 ? 1 : -1.5), 0, 40); if (lento >= 40 && quali > .55) { quali *= .8; lento = 0; size(); }
    cur = cur < 0 ? p : cur + (p - cur) * (1 - Math.exp(-7 * dt)); render(cur, now, dt); if (!reduce) raf = requestAnimationFrame(loop);
  }
  size(); panel(alvo(), reduce ? TOTAL : 0);
  addEventListener("resize", () => { size(); if (on) render(Math.max(0, cur), performance.now()); });
  // o monte só é calculado quando a secção está a chegar
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); montar(); if (on) render(alvo(), 0); } }, { rootMargin: "120% 0px" }).observe(track);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(cena);
})();
