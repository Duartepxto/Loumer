/* Demonstração em 3D: o scroll (0 a 1) leva-te pela pista, contra a Inês. WebGL2 puro, sem bibliotecas.
   0–0,1 a câmara desce até ti; 0,07–0,8 a descida; depois da meta eles seguem e a câmara fica; 0,88–1 a câmara sobe e mostra a pista toda.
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

  /* ---------- Gráficos ao lado: tempo, diferença e setores ---------- */
  const tEl = $("dTime"), dEl = $("dDelta"), fEl = $("dFrase"), list = $("dList"), GW = 400, GY = 56;
  list.innerHTML = ME.map((_, k) => `<li style="--c:${YEL};--k:${k}"><b>S${k + 1}</b><span class="nm"></span><span class="tm"></span><span class="dl"></span><i></i></li>`).join("");
  const rows = [...list.children].map((r) => ({ r, nm: r.querySelector(".nm"), tm: r.querySelector(".tm"), dl: r.querySelector(".dl"), bar: r.querySelector("i") }));
  // diferença para a Inês em cada ponto da pista (negativa: vais à frente)
  const DIF = [0, ...cMe.map((v, k) => v - cHer[k])], dif = (f) => { const k = Math.min(3, Math.floor(f * 4)); return mix(DIF[k], DIF[k + 1], f * 4 - k); }, gy = (d) => GY + d * 108;
  const linha = DIF.map((d, k) => `${k ? "L" : "M"}${k * GW / 4} ${gy(d).toFixed(1)}`).join(" ");
  $("dGraf").innerHTML = `<defs><clipPath id="gF"><rect x="-6" y="-20" width="0" height="160"/></clipPath><clipPath id="gC"><rect x="-6" y="-20" width="420" height="${GY + 20}"/></clipPath><clipPath id="gB"><rect x="-6" y="${GY}" width="420" height="80"/></clipPath></defs><path class="eixo" d="M0 ${GY}H${GW}"/>${[1, 2, 3].map((k) => `<path class="tick" d="M${k * GW / 4} 4V112"/>`).join("")}<path class="futuro" d="${linha}"/><g clip-path="url(#gF)">${[["gC", "bomg"], ["gB", "maug"]].map(([c, q]) => `<g clip-path="url(#${c})" class="${q}"><path class="area" d="${linha} V${GY} H0Z"/><path class="fundo" d="${linha}" transform="translate(3 4)"/><path class="traco" d="${linha}"/></g>`).join("")}</g><circle r="6"/>`;
  const gRect = $("dGraf").querySelector("#gF rect"), gPonto = $("dGraf").querySelector("circle"), hud = painel.firstElementChild; let giraH = 0;
  function panel(p, rt) {
    const e = reduce ? 1 : seg(p, .05, .13), done = cMe.filter((c) => rt >= c - 1e-6).length, f = frac(rt, cMe), d = dif(f);
    painel.style.opacity = e; painel.parentElement.style.setProperty("--e", (1 - e).toFixed(3));
    tEl.textContent = fmt(rt); dEl.textContent = sgn(d); dEl.className = d <= 0 ? "bom" : "mau"; fEl.textContent = Math.abs(d) < .005 ? "a par da Inês" : d < 0 ? "à frente da Inês" : "atrás da Inês";
    gRect.setAttribute("width", f * GW + 6); gPonto.setAttribute("cx", f * GW); gPonto.setAttribute("cy", gy(d));
    rows.forEach((o, k) => {
      const a = k ? cMe[k - 1] : 0, on = rt > a, ok = k < done, dk = ME[k] - HER[k];
      o.r.classList.toggle("in", on); o.r.classList.toggle("done", ok); o.r.style.setProperty("--c", ok ? F1[k] : YEL);
      o.nm.textContent = ok ? NAMES[k] : "A descer"; o.tm.textContent = (ok ? ME[k] : Math.max(0, rt - a)).toFixed(2);
      o.dl.textContent = ok ? sgn(dk) : ""; o.dl.className = "dl " + (dk < 0 ? "bom" : "mau");
      o.bar.style.transform = `scaleX(${clamp((rt - a) / ME[k])})`;
    });
  }
  // os gráficos inclinam com a curva e sobem um pouco nos saltos
  function inclina(k, ar, fim, dt) {
    giraH = mix(giraH, clamp(k * 4.5, -1, 1) * (1 - fim), reduce ? 1 : 1 - Math.exp(-4 * dt)); const y = wide ? mix(-24, -15, fim) + giraH * 13 : giraH * 7;
    hud.style.transform = `translate3d(${(giraH * -14).toFixed(1)}px, ${(-ar * 12).toFixed(1)}px, 0) rotateY(${y.toFixed(2)}deg) rotateX(${(wide ? 3 + ar * 4 : 9).toFixed(2)}deg) rotateZ(${(giraH * -2.6).toFixed(2)}deg)`;
  }

  /* ---------- Pista ---------- */
  const N = 1000, src = $("dPath"), L = src.getTotalLength(), COMP = L / 10;
  const FIM = 1.11, NX = Math.round(N * FIM), T = Array.from({ length: N + 1 }, (_, i) => { const q = src.getPointAtLength((i / N) * L), s = i / N; return [(q.x - 300) / 10, 10 - 20 * s, (q.y - 264) / 10]; });
  // depois da meta a pista segue em frente e fica mais plana
  { const a = T[N - 12], b = T[N], l = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; for (let i = 1; i <= NX - N; i++) { const k = i / N, m = k * COMP; T.push([b[0] + dx * m - dz * m * m * .012, -10 - 20 * k * (1 - k / .3), b[2] + dz * m + dx * m * m * .012]); } }
  const META = T[N];
  // ponto da pista em s; antes da partida e depois da meta segue em frente
  const at = (s) => {
    const f = clamp(s, 0, FIM) * N, i = Math.min(NX - 1, Math.floor(f)), k = f - i, a = T[i], b = T[i + 1], o = [0, 1, 2].map((j) => mix(a[j], b[j], k));
    const ex = s < 0 ? s : s > FIM ? s - FIM : 0; if (ex) { const u = ex < 0 ? T[0] : T[NX - 12], v = ex < 0 ? T[12] : T[NX]; for (let j = 0; j < 3; j++) o[j] += (v[j] - u[j]) * ex * N / 12; }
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
      if (s <= l) { const k = (s - a) / (l - a); return h * (mad ? Math.min(1, k * 1.5) ** 1.3 : k * k * (1.5 - .5 * k)); }
      const q = (s - l) * COMP; if (!mad && q < .75) return h * (1 - q / .75) ** 1.5; if (mad && q < .1) return h * (1 - q / .1);
      const e = (b - s) * COMP; if (e > 0) return e < 1.3 && h2 ? h2 * .96 * (1 - (e / 1.3) ** 2) ** 1.5 : 0;
      const k = (s - b) / (c - b); return h2 * .96 * (1 - k * k * (3 - 2 * k));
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
      for (let k = 0; k <= NX; k += 10) { const t = T[k], dx = x - t[0], dz = z - t[2], d2 = dx * dx + dz * dz, q = 1 / (d2 + 1), w = q * q; sw += w; sh += w * (t[1] - plane(t[2])); if (d2 < best) { best = d2; bi = k; } }
      if (best < 16) for (let k = Math.max(0, bi - 10); k <= Math.min(NX, bi + 10); k++) { const t = T[k], d2 = (x - t[0]) ** 2 + (z - t[2]) ** 2; if (d2 < best) { best = d2; bi = k; } }
      const d = Math.sqrt(best), n = noise(x * .16 + 9, z * .16 + 4) - .5, m = noise(x * .5 + 30, z * .5) - .5, far = noise(x * .07 + 2, z * .07 + 7);
      const largo = seg(Math.hypot(x - META[0], z - META[2]), 3.5, 10); const field = plane(z) + (plane(META[2]) - plane(z)) * .45 * (1 - largo) * seg(d, 1.4, 4) + sh / sw + largo * (n * 4.2 + m * 1.1) * seg(d, 1.2, 7) + largo * far * 9 * seg(d, 9, 26);
      H[j * W1 + i] = mix(T[bi][1] - .1, field, seg(d, 1.1, 3)) + .2 * Math.exp(-(((d - 1.75) / .45) ** 2)); D[j * W1 + i] = d;
    }
  }
  const chao = (x, z, A = H) => { const u = clamp((x / S + .5) * G, 0, G - 1e-3), v = clamp((z / S + .5) * G, 0, G - 1e-3), i = Math.floor(u), j = Math.floor(v), a = j * W1 + i; return mix(mix(A[a], A[a + 1], u - i), mix(A[a + W1], A[a + W1 + 1], u - i), v - j); };

  /* ---------- WebGL: luz, céu e sombras partilhados por tudo ---------- */
  const g = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  const HEAD = "#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n", SOL = nrm([-.66, .44, .60]);
  const LUZ = `uniform vec3 eye; uniform vec2 fog; uniform float longe, t, dia, farol; uniform vec3 eu; uniform mat4 sol; uniform sampler2DShadow sombra; uniform sampler2D ruido, solo; uniform vec3 fp, fd;
    const vec3 SOL = normalize(vec3(-.66, .44, .60));
    float ha(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float no(vec2 p) { return texture(ruido, p / 64.).r; }
    vec3 nog(vec2 p) { vec3 q = texture(ruido, p / 64.).rgb; return vec3(q.r, q.gb * 2. - 1.); } // valor e inclinação
    vec3 ceu(vec3 d) { float q = max(0., dot(normalize(d.xz + 1e-4), normalize(SOL.xz)) * .5 + .5), h = max(0., d.y); q *= q * q;
      vec3 b = mix(vec3(.050, .078, .118), vec3(.60, .205, .075), q); vec3 c = mix(b, mix(vec3(.034, .062, .112), vec3(.17, .105, .13), q), smoothstep(0., .26, h)); return mix(c, vec3(.012, .026, .062), smoothstep(.12, .75, h)); }
    vec3 cor(vec3 c) { c *= dia * 1.35; c = c * (2.35 * c + .05) / (c * (2.2 * c + .58) + .13); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.08); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (ha(gl_FragCoord.xy * .37) - .5) / 170.; }
    float som(vec3 w) { vec3 q = (sol * vec4(w, 1.)).xyz * .5 + .5; if (any(greaterThan(abs(q - .5), vec3(.495)))) return 1.; q.z -= .0011; float e = .00042;
      return (texture(sombra, q + vec3(e, e * .4, 0)) + texture(sombra, q + vec3(-e * .4, e, 0)) + texture(sombra, q - vec3(e * .3, e, 0))) / 3.; }
    // sombra redonda por baixo de cada bicicleta: alarga e desvanece quando ela salta
    float pe(vec3 w, vec3 b) { vec2 d = w.xz - b.xz; float a = max(0., b.y - w.y); return 1. - .72 * exp(-dot(d, d) * 4.2 / (1. + a)) / (1. + a * .7) * step(w.y, b.y + .25); }
    // luzes das bicicletas: um cone para a frente
    vec3 luzes(vec3 w, vec3 n) { vec3 v = w - fp; float r = length(v); v /= r; float c = dot(v, fd); return (smoothstep(.80, .985, c) + smoothstep(.55, .95, c) * .18) * (.25 + .75 * max(0., dot(n, -v))) / (1. + r * r * .040) * vec3(1., .90, .74) * farol; }
    vec3 ilumina(vec3 a, vec3 n, vec3 w, float s) { float l = max(0., dot(n, SOL)); return a * (vec3(1.9, .98, .46) * l * s + mix(vec3(.075, .066, .068), vec3(.135, .19, .30), n.y * .5 + .5) + luzes(w, n)); }
    vec4 sai(vec3 c, vec3 w) { vec3 d = w - eye; float r = length(d), k = 1. - (1. - smoothstep(fog.x, fog.y, r)) * (1. - smoothstep(29., 42., length(w.xz))); k = max(k, (1. - exp(-r * .009)) * (1. - longe)); return vec4(cor(mix(c, ceu(d / r) * (1. - .62 * longe), k)), 1.); }`;
  const prog = (vs, fs) => {
    const p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const o = g.createShader(t); g.shaderSource(o, HEAD + s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); g.attachShader(p, o); });
    ["pos", "nor", "tinta", "sitio", "tom", "uv"].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) console.error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = g.getUniformLocation(p, n); }
    g.useProgram(p); ["sombra", "ruido", "ramos", "letras", "solo"].forEach((n, i) => { if (u[n]) g.uniform1i(u[n], i); });
    return { p, u };
  };
  const vao = (attrs, idx) => {
    const v = g.createVertexArray(), bufs = {}; g.bindVertexArray(v);
    attrs.forEach(([loc, size, data, div]) => { const b = bufs[loc] = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, size, g.FLOAT, false, 0, 0); if (div) g.vertexAttribDivisor(loc, 1); });
    if (idx) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.STATIC_DRAW); }
    g.bindVertexArray(null); return { v, bufs, n: idx ? idx.length : attrs[0][2].length / attrs[0][1], idx: !!idx };
  };
  // a e b: só desenha as cópias entre esses dois pontos da pista (as cópias estão por ordem)
  const desenha = (m, a, b) => {
    g.bindVertexArray(m.v); if (m.k === 0) return; if (!m.k) { if (m.idx) g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); else g.drawArrays(g.TRIANGLES, 0, m.n); return; }
    let i = 0, k = m.k; if (a !== undefined) { i = Math.floor(clamp(a) * m.k); k = Math.ceil(clamp(b) * m.k) - i; [3, 4].forEach((l) => { g.bindBuffer(g.ARRAY_BUFFER, m.bufs[l]); g.vertexAttribPointer(l, 4, g.FLOAT, false, 0, i * 16); }); }
    if (k > 0) g.drawArraysInstanced(g.TRIANGLES, 0, m.n, k);
  };
  const textura = (unid, w, h, dados, repete) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unid); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, dados); g.generateMipmap(g.TEXTURE_2D); const r = repete ? g.REPEAT : g.CLAMP_TO_EDGE; [[g.TEXTURE_WRAP_S, r], [g.TEXTURE_WRAP_T, r], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b)); const x = g.getExtension("EXT_texture_filter_anisotropic"); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  const tela2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); };

  /* ---------- Texturas feitas aqui: ruído, ramos e o dorsal ---------- */
  function texturas() {
    const n = 256, c = 4, q = n / c, v = (x, y) => hash(((x % q) + q) % q + 3, ((y % q) + q) % q + 7), val = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / c), j = Math.floor(y / c), a = x / c - i, b = y / c - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); val[y * n + x] = mix(mix(v(i, j), v(i + 1, j), u), mix(v(i, j + 1), v(i + 1, j + 1), u), w); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, e = (a, b) => val[((y + b + n) % n) * n + (x + a + n) % n]; d[o] = val[y * n + x] * 255; d[o + 1] = clamp(.5 + (e(1, 0) - e(-1, 0)) * .8) * 255; d[o + 2] = clamp(.5 + (e(0, 1) - e(0, -1)) * .8) * 255; d[o + 3] = 255; }
    textura(1, n, n, d, true);
    // solo: terra batida com pedrinhas (R), relevo (G e B) e chão da floresta com agulhas e folhas (A)
    const m = 512, alt = new Float32Array(m * m).fill(.5), chaoF = new Float32Array(m * m).fill(.42), solo = new Uint8Array(m * m * 4), tom = new Float32Array(m * m); let z0 = 0; const rr = () => hash(z0++, 57);
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let v = 0, a = .5; for (const e of [2, 4, 8, 16]) { v += a * val[((y * e / 2 | 0) % n) * n + (x * e / 2 | 0) % n]; a *= .6; } alt[y * m + x] = v * .55; tom[y * m + x] = .30 + v * .42; }
    for (let i = 0; i < 2600; i++) { const cx = rr() * m, cy = rr() * m, R = 1.2 + rr() ** 5 * 13, ac = .6 + rr() * .4, an = rr() * 3.14, l = .42 + rr() * .5, ca = Math.cos(an), sa = Math.sin(an); for (let y = -Math.ceil(R); y <= R; y++) for (let x = -Math.ceil(R); x <= R; x++) { const u = (x * ca + y * sa) / R, w = (y * ca - x * sa) / (R * ac), q = u * u + w * w; if (q < 1) { const o = ((cy + y + m | 0) % m) * m + (cx + x + m | 0) % m, hh = Math.sqrt(1 - q); alt[o] = Math.max(alt[o], .28 + hh * Math.min(.7, R * .07)); tom[o] = mix(tom[o], l * (.55 + .45 * hh), .85); } } }
    for (let i = 0; i < 7000; i++) { const cx = rr() * m, cy = rr() * m, a = rr() * 6.28, folha = rr() < .13, c1 = folha ? 5 + rr() * 6 : 9 + rr() * 22, l = .12 + rr() * .85; for (let k = -c1; k < c1; k += .7) { const wd = folha ? Math.sqrt(Math.max(0, 1 - (k / c1) ** 2)) * c1 * .5 : .6; for (let e = -wd; e <= wd; e += .7) { const o = ((cy + Math.sin(a) * k + Math.cos(a) * e + m * 2 | 0) % m) * m + (cx + Math.cos(a) * k - Math.sin(a) * e + m * 2 | 0) % m; chaoF[o] = l * (folha ? .75 + .35 * Math.abs(e) / (wd + .1) : 1); } } }
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const o = (y * m + x), e = (a, b) => alt[((y + b + m) % m) * m + (x + a + m) % m]; solo[o * 4] = clamp(tom[o]) * 255; solo[o * 4 + 1] = clamp(.5 + (e(1, 0) - e(-1, 0)) * 1.1) * 255; solo[o * 4 + 2] = clamp(.5 + (e(0, 1) - e(0, -1)) * 1.1) * 255; solo[o * 4 + 3] = clamp(chaoF[o]) * 255; }
    textura(4, m, m, solo, true);
    // metade esquerda: ramo de pinheiro com agulhas; metade direita: molho de folhas
    const x = tela2d(1024, 512), cinza = (l, a = 1) => `rgba(${l},${l},${l},${a})`; let k = 0; const r = () => hash(k++, 91);
    const agulhas = (x0, y0, x1, y1, comp) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; x.lineCap = "round"; x.strokeStyle = cinza(70); x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      for (let s = 0; s < l; s += 4) for (const e of [-1, 1]) { const m = comp * (.75 + r() * .5) * (1 - .55 * s / l), a = .75 + r() * .3, px = x0 + ux * s, py = y0 + uy * s; x.strokeStyle = cinza(120 + r() * 125); x.lineWidth = 2.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (ux * Math.cos(a) - uy * e * Math.sin(a)) * m, py + (uy * Math.cos(a) + ux * e * Math.sin(a)) * m); x.stroke(); } };
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const px = 24 + i * 50 + (e > 0 ? 20 : 0), l = (225 - i * 21) * (.65 + r() * .5), a = .85 - i * .035 + (r() - .5) * .15; agulhas(px, 256, Math.min(500, px + Math.cos(a) * l), 256 + e * Math.sin(a) * l, 21); } agulhas(4, 256, 505, 256, 24);
    for (let i = 0; i < 150; i++) { const a = r() * 6.28, m = Math.sqrt(r()) * (125 + 85 * Math.abs(Math.sin(a * 2.5 + 1)) * r()), px = 768 + Math.cos(a) * m, py = 256 + Math.sin(a) * m, t = 22 + r() * 20, l = 95 + 150 * (i / 150) * (.7 + r() * .3); x.save(); x.translate(px, py); x.rotate(r() * 6.28); x.fillStyle = cinza(l); x.beginPath(); x.moveTo(-t, 0); x.quadraticCurveTo(-t * .2, -t * .85, t, 0); x.quadraticCurveTo(-t * .2, t * .85, -t, 0); x.fill(); x.strokeStyle = cinza(l * .7); x.lineWidth = 1.5; x.beginPath(); x.moveTo(-t, 0); x.lineTo(t, 0); x.stroke(); x.restore(); }
    const im = x.getImageData(0, 0, 1024, 512).data; for (let i = 0; i < im.length; i += 4) if (im[i + 3] < 200) { im[i] = im[i + 1] = im[i + 2] = 165; } textura(2, 1024, 512, new Uint8Array(im.buffer));
    // costas da camisola: metade para cada um
    const z = tela2d(1024, 512); [["LOUMER", "27"], ["INÊS", "14"]].forEach(([nome, num], i) => { z.save(); z.translate(256 + i * 512, 0); z.textAlign = "center"; z.fillStyle = "#fff"; z.font = 'italic 700 74px "Chakra", system-ui, sans-serif'; z.fillText(nome, 0, 150); z.font = 'italic 700 250px "Chakra", system-ui, sans-serif'; z.fillText(num, -8, 362); z.restore(); });
    const y = z.getImageData(0, 0, 1024, 512).data; textura(3, 1024, 512, new Uint8Array(y.buffer));
  }

  /* ---------- Formas: listas de triângulos [a, b, c, cor, uvs] ---------- */
  const forma = (tris, modo) => {
    const p = [], n = [], q = [], uv = [], soma = {}, ch = (v) => v.map((a) => Math.round(a * 2e3)).join();
    const ns = tris.map(([a, b, c]) => cross(sub(b, a), sub(c, a)));
    if (modo === "suave") tris.forEach((t, i) => { for (let j = 0; j < 3; j++) { const k = ch(t[j]); soma[k] = soma[k] ? add(soma[k], ns[i]) : ns[i]; } });
    tris.forEach((t, i) => { for (let j = 0; j < 3; j++) { p.push(...t[j]); n.push(...(modo === "suave" ? nrm(soma[ch(t[j])]) : modo ? modo(t[j]) : nrm(ns[i]))); const k = t[3] || [1, 1, 1, 1]; q.push(...(Array.isArray(k[0]) ? k[j] : k)); uv.push(...(t[4] ? t[4][j] : [-1, 0])); } });
    return { p, n, q, uv };
  };
  const attrs = (f) => [[0, 3, f.p], [1, 3, f.n], [2, 4, f.q], [5, 2, f.uv]], malha = (tris, modo) => vao(attrs(forma(tris, modo)));
  const box = (x0, y0, z0, x1, y1, z1) => { const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; return [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]].flatMap(([a, b, c, d]) => [[v(a), v(b), v(c)], [v(a), v(c), v(d)]]); };
  const cone = (y0, y1, r0, r1, k, c) => Array.from({ length: k }, (_, i) => { const q = (j, y, r) => [Math.cos(j / k * 6.2832) * r, y, Math.sin(j / k * 6.2832) * r], a = q(i, y0, r0), b = q(i + 1, y0, r0), d = q(i, y1, r1), e = q(i + 1, y1, r1); return [[a, d, e, c], [a, e, b, c]]; }).flat();
  const bola = (nu, nv, f, cf) => { const q = (i, j) => { const a = (i % nu) / nu * 6.2832, b = j / nv * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }, o = [], mete = (a, b, c) => { const m = nrm(add(add(a, b), c)); o.push([f(a), f(b), f(c), typeof cf === "function" ? cf(m) : cf]); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (j) mete(q(i, j), q(i + 1, j), q(i, j + 1)); if (j < nv - 1) mete(q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } return o; };
  const toro = (R, r, nu, nv, c) => { const q = (i, j) => { const a = (i % nu) / nu * 6.2832, b = (j % nv) / nv * 6.2832, k = R + r * Math.cos(b); return [r * Math.sin(b), k * Math.cos(a), k * Math.sin(a)]; }, o = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) o.push([q(i, j), q(i, j + 1), q(i + 1, j), c], [q(i + 1, j), q(i, j + 1), q(i + 1, j + 1), c]); return o; };
  // tubo com cortes de tamanhos diferentes ao longo de y: [y, raio x, raio z, desvio z]
  const corte = (cs, nu, e = 2, c) => { const q = (i, j) => { const a = (i % nu) / nu * 6.2832, [y, rx, rz, dz = 0] = cs[j], m = (v) => Math.sign(v) * Math.abs(v) ** (2 / e); return [m(Math.cos(a)) * rx, y, m(Math.sin(a)) * rz + dz]; }, o = []; for (let j = 0; j < cs.length - 1; j++) for (let i = 0; i < nu; i++) o.push([q(i, j), q(i, j + 1), q(i + 1, j + 1), c], [q(i, j), q(i + 1, j + 1), q(i + 1, j), c]); return o; };
  const anel = (r0, r1, k, c, furos) => Array.from({ length: k }, (_, i) => { if (furos && i % furos === 0) return []; const q = (j, r) => [0, Math.cos(j / k * 6.2832) * r, Math.sin(j / k * 6.2832) * r]; return [[q(i, r0), q(i, r1), q(i + 1, r1), c], [q(i, r0), q(i + 1, r1), q(i + 1, r0), c]]; }).flat();
  const move = (tris, d) => tris.map(([a, b, c, ...r]) => [add(a, d), add(b, d), add(c, d), ...r]);
  const RODA = .37;

  let bosqueL = [], P = null, M = null, mapaSombra = null, solM = null, po = null;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  const olha = (eye, F, cima = [0, 1, 0]) => { const R = nrm(cross(F, cima)), U = cross(R, F); return { R, U, V: new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1]) }; };

  function montar() {
    relevo(); if (!g) return; texturas();
    // tudo o que é monte, árvores, erva e pedras passa por aqui; sitio = onde está cada cópia, tom = cor e rotação
    const VS = `uniform mat4 vp; uniform float vento; uniform float t; in vec3 pos; in vec3 nor; in vec4 tinta; in vec4 sitio; in vec4 tom; in vec2 uv; out vec3 w; out vec3 n; out vec3 c; out vec2 q;
      void main() { float a = cos(tom.w), b = sin(tom.w); mat3 r = mat3(a, 0, -b, 0, 1, 0, b, 0, a); w = r * pos * sitio.w; w.x += vento * pos.y * pos.y * sin(t * 1.7 + sitio.x * .7 + sitio.z * .5); w.z += vento * pos.y * pos.y * .6 * cos(t * 1.3 + sitio.z); w += sitio.xyz; n = r * nor; c = mix(tinta.rgb, tinta.rgb * tom.rgb, tinta.a); q = uv; gl_Position = vp * vec4(w, 1.); }`;
    const VO = `uniform mat4 vp; uniform vec3 bx, by, bz, o0; in vec3 pos; in vec3 nor; in vec4 tinta; in vec2 uv; out vec3 w; out vec3 n; out vec4 k; out vec3 l; out vec3 lp; out vec2 e; void main() { w = o0 + bx * pos.x + by * pos.y + bz * pos.z; vec3 q = vec3(dot(bx, bx), dot(by, by), dot(bz, bz)); n = bx * nor.x / q.x + by * nor.y / q.y + bz * nor.z / q.z; k = tinta; l = pos * sqrt(q); lp = pos; e = uv; gl_Position = vp * vec4(w, 1.); }`;
    P = {
      ceu: prog(`in vec3 pos; out vec2 q; void main() { q = pos.xy; gl_Position = vec4(pos.xy, .99999, 1.); }`,
        LUZ + `in vec2 q; uniform vec3 R, U, F; uniform vec4 lente; out vec4 o;
        void main() { vec3 d = normalize(F + R * (q.x - lente.z) * lente.x + U * (q.y - lente.w) * lente.y); vec3 c = ceu(d); float s = max(0., dot(d, SOL));
          c += vec3(1., .42, .14) * (pow(s, 30.) * .5 + pow(s, 5.) * .16);
          vec2 e = floor(d.xz / (d.y + .35) * 210.); c += vec3(.8, .9, 1.) * step(.9975, ha(e)) * smoothstep(.22, .6, d.y) * .5 * (.6 + .4 * sin(t * 2. + ha(e + 3.) * 40.));
          vec2 k = d.xz / max(.06, d.y + .1); float n = no(k * 1.3 + t * .012) * .55 + no(k * 3.1 - t * .008) * .3 + no(k * 7.) * .15; c = mix(c, mix(vec3(.10, .11, .16), vec3(1.05, .38, .20), pow(s, 2.)), smoothstep(.50, .78, n) * .7 * smoothstep(.03, .22, d.y));
          float a = atan(d.x, d.z); // serras ao longe, em três camadas de neblina
          for (int i = 0; i < 3; i++) { float f = float(i), m = .105 - f * .04 + (no(vec2(a * (3. + f * 2.) + f * 17. + 40., f * 3. + .5)) - .5) * .13 + (no(vec2(a * (11. + f * 5.) + 90., f * 3. + 9.5)) - .5) * .035 + (no(vec2(a * 47. + f * 9., f + 20.5)) - .5) * .009; c = mix(c, mix(ceu(vec3(d.x, 0., d.z)), vec3(.014, .026, .036), .42 + f * .2), smoothstep(m + .0025, m - .0025, d.y) * (1. - longe)); }
          o = vec4(cor(c * (1. - .62 * longe)), 1.); }`),
      chao: prog(VS, LUZ + `in vec3 w; in vec3 n; in vec3 c; out vec4 o;
        void main() { float a = no(w.xz * .35), b = no(w.xz * 1.7 + 9.); vec4 x = texture(solo, w.xz * .42), y = texture(solo, vec2(w.z, -w.x) * .155 + .3); float tr = 1. - smoothstep(.85, 2.0, c.r + b * .9); // 1 = terra à beira da pista
          vec2 g = (x.gb + y.gb - 1.) * mix(1.0, 1.7, tr); vec3 m = normalize(normalize(n) - vec3(g.x, 0., g.y) * (1. - longe) * 1.1); float fl = x.a * .65 + y.a * .5;
          vec3 k = mix(vec3(.034, .056, .022), vec3(.075, .088, .032), a); k = mix(k, vec3(.115, .070, .036), smoothstep(.42, .75, b + (fl - .5) * .5) * .8) * (.25 + 1.55 * fl); // musgo e caruma
          k = mix(k, vec3(.095, .062, .040) * (.25 + 1.6 * (x.r * .6 + y.r * .4)), tr);
          k = mix(k, vec3(.135, .13, .125) * (.3 + 1.1 * y.r + .4 * b), smoothstep(.80, .66, n.y));
          float h = w.y * 1.25, f = fwidth(h), l = 1. - smoothstep(f * .6, f * 1.7, abs(fract(h) - .5)); k += vec3(.5, .5, .4) * l * .12 * longe;
          o = sai(ilumina(k, m, w, som(w)) * pe(w, eu), w); }`),
      // a luz da vegetação é calculada nos cantos de cada folha e não em cada ponto do ecrã: muito mais leve
      vivo: prog(LUZ.replace("gl_FragCoord.xy", "c.xy") + VS.replace("uniform float t;", "").replace("void main() {", "uniform float folha; out vec3 lz; out vec4 nv; void main() {").replace(/}$/, `vec3 m = normalize(n), d = w - eye; float dl = length(d); d /= dl; if (folha > .5 && uv.x < 0.) m = normalize(m * sign(-dot(m, d)) + vec3(0, 1.4, 0));
          float s = som(w + m * .10); lz = ilumina(vec3(1.), m, w, s); if (folha > .5 || uv.x >= 0.) lz += vec3(2.4, 1.05, .34) * pow(max(0., dot(d, SOL)), 3.) * s; // luz que atravessa as folhas
          float k = 1. - (1. - smoothstep(fog.x, fog.y, dl)) * (1. - smoothstep(29., 42., length(w.xz))); k = max(k, (1. - exp(-dl * .009)) * (1. - longe)); nv = vec4(ceu(d) * (1. - .62 * longe), k); }`),
        LUZ + `in vec3 w; in vec3 c; in vec2 q; in vec3 lz; in vec4 nv; uniform sampler2D ramos; uniform float folha; out vec4 o;
        void main() { float d = distance(eye, w), al = 1.; vec3 k = c;
          if (q.x >= 0.) { vec4 x = texture(ramos, q); vec2 dx = dFdx(q) * vec2(1024., 512.), dy = dFdy(q) * vec2(1024., 512.); float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); al = x.a * (1. + lod * (q.x > .5 ? .18 : .5)); al = clamp((al - .42) / max(fwidth(al), .02) + .5, 0., 1.); k *= x.r * 1.5; }
          float pt = folha > .5 ? 2.4 : 1.8; al *= smoothstep(pt, pt + 1.4, d); if (al < .12) discard;
          if (q.x < 0. && folha < .5) k *= .30 + .9 * texture(solo, w.xz * .55 + w.y * vec2(.31, .43)).r + .5 * no(w.xz * 5. + w.y * 4.);
          o = vec4(cor(mix(k * lz, nv.rgb, nv.a)), al); }`),
      pista: prog(`uniform mat4 vp; uniform float larg, halo, liso; in vec3 pos; in vec3 nor; in vec4 tinta; in vec2 uv; out vec3 w; out vec4 k; void main() { w = pos + nor * tinta.y * larg; w.y += liso * (.12 - uv.x); k = tinta; gl_Position = vp * vec4(w, 1.); gl_Position.z -= (halo > .5 ? .02 : .003 + liso * .012) * gl_Position.w / max(1., gl_Position.w * .12); }`,
        LUZ + `in vec3 w; in vec4 k; uniform float f, halo; uniform vec3 cores[4]; out vec4 o;
        void main() { float s = k.x, e = k.y, ae = abs(e), feito = step(s, f); vec3 c = pow(cores[int(min(3., floor(s * 4.)))], vec3(2.2));
          if (halo > .5) { if (k.w > .5) discard; o = vec4(c * pow(1. - ae, 2.2) * feito * mix(.0, .3, longe), 0.); return; }
          float a = no(w.xz * 2.3); vec2 wp = k.w > .5 ? vec2(s * 85., w.y * 1.3) : w.xz; vec4 x = texture(solo, wp * .62), y = texture(solo, wp.yx * .23 + .4);
          if (k.z < .25 && longe < .5 && ae > .84 + .16 * no(w.xz * 5. + 70.)) discard; // beira irregular
          vec3 m = normalize(cross(dFdx(w), dFdy(w))); if (dot(m, eye - w) < 0.) m = -m; float det = x.r * .6 + y.r * .4, rego = exp(-pow((ae - .30 - .12 * no(vec2(s * 60., 3.))) * 6., 2.)), taco = rego * smoothstep(.35, .65, abs(fract(s * 340. + ae * 3.) - .5) * 2.);
          vec3 q = mix(vec3(.078, .049, .030), vec3(.150, .100, .064), a) * (.18 + 1.65 * det); q = mix(q, vec3(.19, .175, .155) * det * 1.3, smoothstep(.62, .78, x.r) * .7); q *= 1. - .34 * rego - .18 * taco;
          float hum = clamp(rego * .7 + smoothstep(.6, .3, a) * .5, 0., 1.) * (1. - smoothstep(.55, .7, x.r));
          vec2 g = (x.gb - .5) * 1.7 + (y.gb - .5) * 1.4; g.y += taco * .12; m = normalize(m - (k.w > .5 ? vec3(g.x * .6, g.y, g.x * .6) : vec3(g.x, 0., g.y)) * (1. - longe) * 1.25);
          bool frente = k.z > .75 && k.w < .5 && abs(normalize(cross(dFdx(w), dFdy(w))).y) < .5;
          if (k.z > .75 && (k.w > .5 || frente) && longe < .5) { float tb = floor(w.y * 5.5), t2 = fract(w.y * 5.5); q = vec3(.21, .13, .072) * (.45 + .6 * ha(vec2(tb, 5.))) * (.5 + .9 * no(frente ? vec2(e * 3., w.y * 30.) : vec2(s * 260., w.y * 30.))) * smoothstep(0., .12, t2); hum = 0.; }
          else if (k.z > .75 && longe < .5) { float t2 = s * 330., tb = floor(t2); q = vec3(.20, .125, .065) * (.5 + .6 * ha(vec2(tb, 3.))) * (.55 + .7 * no(vec2(t2 * 5., e * 1.2 + tb * 7.))); q *= smoothstep(0., .1, fract(t2)) * smoothstep(1., .9, fract(t2)); hum = .35; }
          if (k.w > .5) q *= .6;
          float sb = som(w), ps = pe(w, eu); vec3 vv = normalize(w - eye), v = ilumina(q, m, w, sb) * ps; v += ceu(reflect(vv, m)) * (.03 + .5 * pow(1. - max(0., dot(-vv, m)), 4.)) * hum * ps;
          v += vec3(2.6, 1.1, .4) * pow(max(0., dot(reflect(vv, m), SOL)), 24.) * hum * sb * .5;
          float r = mix(smoothstep(.775, .785, ae) * (1. - smoothstep(.803, .813, ae)) * .9, 1. - smoothstep(.72, .86, ae), longe) * feito * (1. - k.w); v = mix(v, c * mix(.85, .95, longe) * (longe > .5 ? 1. : .5 + .9 * det), r);
          float lx = abs(fract(s * 4. + .5) - .5) / 4., z = 1. - step(s > .9 ? .0068 : .0022, lx); v = mix(v, mix(vec3(.5), vec3(.02), step(.5, fract((floor(e * 4.) + floor((s * 4. - floor(s * 4. + .5)) / .0096 + 8.)) * .5))) * (.25 + .6 * sb), z * (1. - k.w) * (1. - longe) * .85);
          o = sai(v, w); }`),
      fita: prog(`uniform mat4 vp; uniform float t; in vec3 pos; in vec3 nor; out vec3 w; out vec3 k; void main() { w = pos; k = nor; float m = sin(k.x * 3.14159) * (1. - .7 * nor.z); w.y += -.07 * m + sin(t * 5. + pos.x * 3. + pos.z * 2.) * .025 * m; w.x += sin(t * 4. + pos.z * 3.) * .05 * m; gl_Position = vp * vec4(w, 1.); }`,
        LUZ + `in vec3 w; in vec3 k; out vec4 o; void main() { if (distance(w, eye) < 2.2) discard; vec3 c = mix(vec3(.62, .40, .02), vec3(.025), step(.62, fract(k.x * 5. + k.y * .25)));
          if (k.z > .5) { c = mix(vec3(.60, .39, .02), mix(vec3(.03), vec3(.5), step(.5, fract((floor(k.x * 24.) + floor(k.y * 3.)) * .5))), step(.70, k.x)); c = mix(c, vec3(.03), step(k.x, .16)); } o = sai(ilumina(c, vec3(0, .6, -.8), w, 0.) + c * vec3(1.6, .8, .35) * som(w), w); }`),
      // bicicletas e riders. pele: cor e brilho; pano: 1 tecido, 0 liso; metal pelo atributo uv
      obj: prog(VO,
        LUZ + `in vec3 w; in vec3 n; in vec4 k; in vec3 l; in vec3 lp; in vec2 e; uniform vec4 pele; uniform float pano, estampa; uniform sampler2D letras; out vec4 o;
        void main() { vec3 m = normalize(n), d = normalize(eye - w), a = mix(k.rgb, pele.rgb, k.a); if (dot(m, d) < 0.) m = -m; float br = e.x < 0. ? pele.a : e.x, mt = e.x < 0. ? 0. : e.y;
          if (pano > .5) { vec3 p = nog(vec2(l.x + l.z * .7, l.y * .55) * 21. + 11.), q = nog(vec2(l.x - l.z, l.y) * 52.); m = normalize(m + cross(m, vec3(p.y, q.y * .4, p.z)) * .55); a *= .72 + .38 * p.x + .12 * q.x; // rugas do tecido
            if (estampa > 0.) { a = mix(a, vec3(.03, .032, .036), smoothstep(.20, .19, lp.y + abs(lp.x) * .35)); if (lp.z > .01) a = mix(a, vec3(.02), texture(letras, vec2((estampa - .5 - lp.x * 1.55) * .5, 1.18 - lp.y * 1.08)).a * .92); } }
          else a *= .82 + .3 * no(vec2(l.x + l.y, l.z + l.y) * 40.); // pó e uso
          float s = som(w + SOL * .3), fr = pow(1. - max(0., dot(m, d)), 5.); vec3 v = ilumina(a, m, w, s) * (1. - mt * .7), r = reflect(-d, m), h = normalize(SOL + d);
          vec3 F0 = mix(vec3(.04), a, mt); v += (ceu(r) + vec3(.05, .06, .08)) * (F0 + (1. - F0) * fr) * br + vec3(2.6, 1.2, .5) * (F0 * 6. + fr) * pow(max(0., dot(m, h)), mix(12., 120., clamp(br, 0., 1.))) * br * s;
          v += vec3(1.3, .55, .22) * pow(1. - max(0., dot(m, d)), 4.) * max(0., dot(m, SOL)) * s * .7; // contorno do pôr do sol
          o = sai(v, w); }`),
      // a Inês: um fantasma de luz fria, mais forte nos contornos
      fantasma: prog(VO, LUZ + `in vec3 w; in vec3 n; in vec3 l; out vec4 o; void main() { vec3 d = normalize(eye - w); float a = pow(1. - abs(dot(normalize(n), d)), 1.7), f = .5 + .5 * sin(w.y * 70. - t * 5.); a = (.13 + .85 * a) * (.86 + .14 * f) * smoothstep(2., 4.6, distance(eye, w)); o = vec4(mix(vec3(.42, .78, .95), vec3(.92, .98, 1.), a) * a, a * .72); }`),
      po: prog(`uniform mat4 vp; uniform float px; in vec3 pos; in vec4 tinta; out vec4 k; void main() { gl_Position = vp * vec4(pos, 1.); gl_PointSize = min(240., tinta.a * px / gl_Position.w); k = tinta; }`,
        LUZ + `in vec4 k; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, r) * k.g; vec3 c = k.b > 1.5 ? vec3(2.4, .10, .05) : k.b > .5 ? vec3(1.3, .72, .28) : vec3(.23, .16, .11); if (k.b > 1.5) a = pow(max(0., 1. - r), 2.4) * k.g; o = vec4(cor(c) * a, k.b > .5 ? 0. : a); }`),
      sombra: prog(VS, `in vec2 q; uniform sampler2D ramos; out vec4 o; void main() { if (q.x >= 0. && texture(ramos, q).a < .4) discard; o = vec4(1.); }`),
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
    const rp = [], rn = [], rt = [], ru = [], rx = [], COL = [-1, -1, -.84, -.4, 0, .4, .84, 1, 1];
    for (let i = 0; i <= NX; i++) {
      const s = i / N, t = T[i], d = lado(s), h = salto(s), k = curva(s), mad = SALTOS.some((q) => q[7] && s >= q[0] && s <= q[1] + .001) ? 1 : h > .04 || Math.abs(k) > .13 ? .5 : 0;
      COL.forEach((e, j) => { const pa = j === 0 || j === 8, bx = !pa && Math.abs(e) === 1 && mad < 1 ? h * .10 : 0, fora = Math.max(0, -e * Math.sign(k)) ** 2 * Math.min(.5, Math.abs(k) * 1.7) * (1 - seg(s, .93, .98)); rp.push(t[0], t[1] + (pa ? -.35 : .03 + h + fora - bx), t[2]); rn.push(...esc(d, pa && mad < 1 ? 1 + (h + fora) * .75 : 1)); rt.push(s, e, mad, pa ? 1 : 0); ru.push(pa ? 0 : h + fora - bx, 0); });
      if (i < NX) for (let j = 0; j < 8; j++) { const a = i * 9 + j; rx.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); }
    }

    // vegetação e pedras
    const copias = (n, semente, f) => { const a = [], b = []; for (let i = 0; i < n; i++) { const r = (k) => hash(i + semente, k + semente * .37), q = f(r, i); a.push(...(q ? q[0] : [0, -99, 0, .001])); b.push(...(q ? q[1] : [0, 0, 0, 0])); } return [[3, 4, a, 1], [4, 4, b, 1]]; };
    const limpa = ([[, , a], [, , b]]) => { const x = [], y = []; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > .01) { x.push(...a.slice(i, i + 4)); y.push(...b.slice(i, i + 4)); } return [[3, 4, x, 1], [4, 4, y, 1]]; };
    const monte = (r) => { const x = (r(1) - .5) * 80, z = (r(2) - .5) * 80; return [x, z, chao(x, z, D)]; };
    const junto = (r, s, a, b) => { const t = at(s), l = lado(s), o = (r(2) < .5 ? -1 : 1) * mix(a, b, r(3) ** 1.7), x = t[0] + l[0] * o, z = t[2] + l[2] * o; return [x, z, chao(x, z, D)]; };
    const inst = (f, extra) => { const v = vao([...attrs(f), ...extra]); v.k = extra[0][2].length / 4; return v; };
    const junta = (...fs) => fs.reduce((o, f) => { for (const k in o) for (const v of f[k]) o[k].push(v); return o; }, { p: [], n: [], q: [], uv: [] });
    // ramo: uma folha de papel com o desenho do ramo; as normais apontam para fora para a luz ficar suave
    const carta = (o, dir, comp, larg, roda, uv0, esc0, esc1, cai) => { const d = nrm(dir), l0 = nrm(cross(d, [0, 1, 0])), u0 = cross(l0, d), l = add(esc(l0, Math.cos(roda)), u0, Math.sin(roda)), meio = add(o, d, comp * .55), fim = add(add(o, d, comp), [0, -cai, 0]), q = (p, e) => add(p, l, e * larg / 2), n = nrm(add(d, [0, .8, 0])), A = [q(o, -1), q(o, 1), q(meio, -1), q(meio, 1), q(fim, -1), q(fim, 1)], U = [0, 1, 2, 3, 4, 5].map((i) => [uv0 + [.0, .275, .5][i >> 1], i & 1]), K = [esc0, esc0, mix(esc0, esc1, .6), mix(esc0, esc1, .6), esc1, esc1].map((v) => [v, v, v, 1]), f = { p: [], n: [], q: [], uv: [] }; [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5].forEach((i) => { f.p.push(...A[i]); f.n.push(...n); f.q.push(...K[i]); f.uv.push(...U[i]); }); return f; };
    const casca = [.052, .038, .030, 0], ps = [forma(cone(-.3, 3.7, .085, .012, 6, casca), "suave")];
    for (let i = 0, k = 0; i < 15; i++) { const y = .45 + i * .215, L = mix(1.0, .2, (i / 14) ** .9); for (let j = 0; j < 7; j++, k++) { const a = j / 7 * 6.2832 + i * 1.9 + hash(k, 5) * .5; ps.push(carta([0, y, 0], [Math.cos(a), .10 - .34 * (1 - i / 14), Math.sin(a)], L * (.85 + hash(k, 6) * .3), L * .78, (j % 2 ? 1 : -1) * (.35 + hash(k, 7) * .4), 0, .38, 1.12, L * .16)); } }
    ps.push(carta([0, 3.15, 0], [.05, 1, 0], .85, .42, 0, 0, .8, 1.2, 0), carta([0, 3.15, 0], [0, 1, .05], .85, .42, 1.57, 0, .8, 1.2, 0));
    // pinheiro simples, para longe: cada ramo é só um retângulo (dois triângulos)
    const simples = (c) => { const f = { p: [], n: [], q: [], uv: [] }; for (const o of [0, 2, 7, 7, 2, 11]) { f.p.push(...c.p.slice(o * 3, o * 3 + 3)); f.n.push(...c.n.slice(o * 3, o * 3 + 3)); f.q.push(...c.q.slice(o * 4, o * 4 + 4)); f.uv.push(...c.uv.slice(o * 2, o * 2 + 2)); } return f; };
    const pl = [forma(cone(-.3, 3.6, .08, .012, 4, casca), "suave")];
    for (let i = 0; i < 8; i++) { const y = .5 + i * .38, L = mix(1.02, .26, (i / 7) ** .9); for (let j = 0; j < 5; j++) { const a = j / 5 * 6.2832 + i * 1.7; pl.push(simples(carta([0, y, 0], [Math.cos(a), .06 - .3 * (1 - i / 7), Math.sin(a)], L, L * 1.05, (j % 2 ? 1 : -1) * .6, 0, .45, 1.12, 0))); } }
    pl.push(simples(carta([0, 3.0, 0], [.05, 1, 0], .85, .42, 0, 0, .8, 1.2, 0)), simples(carta([0, 3.0, 0], [0, 1, .05], .85, .42, 1.57, 0, .8, 1.2, 0)));
    const fs = [forma([...cone(-.3, 1.5, .10, .06, 6, casca), ...cone(1.4, 2.7, .06, .015, 5, casca)], "suave")];
    const TUFOS = [[0, 2.75, 0, .5], [.55, 2.3, .15, .46], [-.5, 2.2, .3, .48], [.1, 1.85, -.55, .45], [-.25, 2.45, -.45, .42], [.35, 1.65, .5, .38], [-.6, 1.6, -.15, .34]];
    for (let i = 0; i < 77; i++) { const n = Math.floor(i / 11), [tx, ty, tz, tr] = TUFOS[n], y = 1 - 2 * ((i % 11) + .5) / 11, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], R0 = tr * (.7 + hash(i, 8) * .5), o = [tx + d[0] * R0, ty + d[1] * R0 * .8, tz + d[2] * R0], t = .24 + hash(i, 9) * .16, l = nrm(cross(d, [.1, 1, .2])), u = cross(l, d), g0 = hash(i, 3) * 6, l2 = add(esc(l, Math.cos(g0)), u, Math.sin(g0)), u2 = add(esc(u, Math.cos(g0)), l, -Math.sin(g0)), v = (e, h) => add(add(o, l2, e * t), u2, h * t), k = .55 + .5 * clamp((o[1] - 1.4) / 1.7) + hash(i, 4) * .2 - (y < 0 ? .15 : 0), f = { p: [], n: [], q: [], uv: [] };
      [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(([e, h]) => { f.p.push(...v(e, h)); f.n.push(...nrm(add(d, [0, .35, 0]))); f.q.push(k, k, k, 1); f.uv.push(.75 + e * .245, .5 + h * .49); }); fs.push(f); }
    const fetoF = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.2832 + hash(i, 2) * .4; return carta([0, .02, 0], [Math.cos(a), .75 + hash(i, 1) * .5, Math.sin(a)], .62, .26, 0, 0, .45, 1.15, .26); });
    const lamina = (x, z, l, h, qx, qz) => [[[x - l, 0, z], [x + l, 0, z], [x + qx * .4, h * .6, z + qz * .4], [[.4, .4, .4, 1], [.4, .4, .4, 1], [.95, .95, .95, 1]]], [[x + l, 0, z], [x + qx, h, z + qz], [x + qx * .4, h * .6, z + qz * .4], [[.4, .4, .4, 1], [1.35, 1.35, 1.2, 1], [.95, .95, .95, 1]]]];
    const tufo = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = .03 + hash(i, 1) * .10, q = .06 + hash(i, 2) * .15; return lamina(Math.cos(a) * r, Math.sin(a) * r, .009, .16 + hash(i, 3) * .24, Math.cos(a) * q, Math.sin(a) * q); }).flat();
    const verdes = [[.050, .085, .040], [.060, .098, .038], [.038, .070, .040], [.075, .100, .036]], outono = [[.21, .085, .022], [.25, .135, .030], [.13, .048, .022], [.085, .10, .028], [.065, .09, .028]];
    const estacas = [], fp = [], fn = [];
    for (const [a, b] of [[.27, .37], [.645, .725], [.945, .995]]) { let ant = null; for (let s = a; s <= b; s += .021) { const l = lado(s), t = at(s), o = -Math.sign(curva((a + b) / 2)) * 1.55, x = t[0] + l[0] * o, z = t[2] + l[2] * o, q = [x, chao(x, z), z]; estacas.push(q);
      if (ant) for (let i = 0; i < 6; i++) { const u = i / 6, v = (i + 1) / 6, A = ant.map((c, j) => mix(c, q[j], u)), B = ant.map((c, j) => mix(c, q[j], v)); [[A, u, 0], [B, v, 0], [B, v, 1], [A, u, 0], [B, v, 1], [A, u, 1]].forEach(([p, k, y]) => { fp.push(p[0], p[1] + .62 + y * .07, p[2]); fn.push(k, y, 0); }); } ant = q; } }
    // bandeiras da meta, uma de cada lado
    for (const e of [-1, 1]) { const l = lado(1), fz = frente(1), x = META[0] + l[0] * e * 1.75, z = META[2] + l[2] * e * 1.75, y0 = chao(x, z); for (let i = 0; i < 12; i++) { const q = (k, v) => { const lg = (.10 + .32 * Math.sin(Math.min(1, k * 1.25) * 2.2)) * v; return [x - fz[0] * lg, y0 + .35 + k * 2.6 - .62, z - fz[2] * lg]; }, u = i / 12, v = (i + 1) / 12; [[u, 0], [v, 0], [v, 1], [u, 0], [v, 1], [u, 1]].forEach(([k, b]) => { const p = q(k, b); fp.push(p[0], p[1] + .62, p[2]); fn.push(k * .9 + .05, b, 1); }); } estacas.push([x, y0, z], [x, y0 + .75, z], [x, y0 + 1.5, z], [x, y0 + 2.2, z]); }
    const ondeEst = [[], []]; estacas.forEach((q) => { ondeEst[0].push(...q, 1); ondeEst[1].push(1, 1, 1, 0); });
    const pedra = (v) => { const q = .72 + noise(v[0] * 1.6 + 5, v[1] * 1.6 + v[2] * 2.3 + 9) * .55; return [v[0] * q, v[1] * q * .68, v[2] * q]; };
    // o caminho entre a câmara e os riders fica livre de árvores
    const livre = []; for (let k = 0; k <= 200; k++) { const c = camara(k / 200), o = olho({ ...c, dist: c.dist * 1.15 }); for (const u of [0, .33, .66]) livre.push(mixV(o, c.tg, u)); }
    const largo = (x, z, m) => Math.hypot(x - META[0], z - META[2]) < m || Math.hypot(x - T[NX][0], z - T[NX][2]) < m * .7;
    const tapa = (x, z, d) => livre.some((q) => (q[0] - x) ** 2 + (q[2] - z) ** 2 < d * d), planta = (n, sem, f, quando, tam, cores) => { for (let i = 0; i < n; i++) { const r = (k) => hash(i + sem, k + sem * .37), [x, z, d] = monte(r), t = tam[0] + r(3) * tam[1]; if (d > 2.7 && Math.hypot(x, z) < 38 && !largo(x, z, 8) && quando(x, z, d, i) && !tapa(x, z, 1.0 + t)) bosqueL.push({ f, a: [x, chao(x, z) - .1, z, t], b: [...cores[Math.floor(r(4) * cores.length)], r(5) * 6] }); } };
    planta(4200, 1, false, (x, z, d, i) => bosque(x, z) > .47 - .2 * clamp((d - 14) / 14) && i % 3, [.75, .85], verdes); planta(1300, 2, true, (x, z) => bosque(x + 30, z) > .57, [.8, .7], outono);
    const arv = (f) => { const n = bosqueL.length, v = vao([...attrs(f), [3, 4, new Float32Array(n * 4), 1], [4, 4, new Float32Array(n * 4), 1]]); return { ...v, k: 0, da: new Float32Array(n * 4), db: new Float32Array(n * 4) }; };
    M = {
      tela: vao([[0, 3, [-1, -1, 0, 3, -1, 0, -1, 3, 0]]]), chao: vao([[0, 3, pos], [1, 3, nor], [2, 4, tin]], idx), pista: vao([[0, 3, rp], [1, 3, rn], [2, 4, rt], [5, 2, ru]], rx),
      pinPerto: arv(junta(...ps)), pinLonge: arv(junta(...pl)), folhosas: arv(junta(...fs)),
      pedras: inst(forma(bola(11, 7, pedra, [1, 1, 1, 1]), "suave"), limpa(copias(620, 3, (r, i) => { const [x, z, d] = i % 2 ? junto(r, r(1), 1.2, 5) : monte(r); return d > 1.15 && !largo(x, z, 6) && [[x, chao(x, z), z, .06 + r(4) ** 3 * (d > 2.4 ? .8 : .18)], [.115, .112, .108, r(5) * 6]]; }))),
      erva: inst(forma(tufo), copias(26000, 4, (r, i) => { const [x, z, d] = junto(r, i / 26000 * FIM, .8, 8); return d > .92 && [[x, chao(x, z) - .02, z, (.55 + r(4) * .85) * mix(.55, 1, seg(d, .9, 1.7))], [...(r(5) < .38 ? [.19, .145, .055] : [.065, .095, .028]), r(6) * 6]]; })),
      fetos: inst(junta(...fetoF), copias(2600, 5, (r, i) => { const [x, z, d] = junto(r, i / 2600 * FIM, 1.4, 9); return d > 1.45 && [[x, chao(x, z) - .02, z, .55 + r(4) * .8], [...(r(5) < .3 ? [.17, .095, .025] : [.055, .095, .030]), r(6) * 6]]; })),
      flores: inst(forma([...lamina(0, 0, .005, .3, .02, 0).map((q) => [q[0], q[1], q[2], [.05, .09, .03, 0]]), ...bola(6, 4, (v) => [.02 + v[0] * .028, .31 + v[1] * .022, v[2] * .028], [1, 1, 1, 1])]), copias(1100, 6, (r, i) => { const [x, z, d] = junto(r, i / 1100 * FIM, 1.05, 5); return d > 1.1 && noise(x * .5, z * .5) > .5 && [[x, chao(x, z), z, .7 + r(4) * .6], [...[[.55, .36, .05], [.5, .48, .44], [.26, .10, .36]][Math.floor(r(5) * 3)], 0]]; })),
      estacas: inst(forma([...cone(-.3, .82, .022, .022, 7, [.34, .32, .29, 0]), ...cone(.66, .825, .025, .025, 7, [.42, .03, .025, 0])], "suave"), [[3, 4, ondeEst[0], 1], [4, 4, ondeEst[1], 1]]), fita: vao([[0, 3, fp], [1, 3, fn]]),
      ...pecas(),
    };
    po = { n: 190, d: new Float32Array(190 * 7), v: g.createVertexArray(), b: g.createBuffer(), l: [] };
    g.bindVertexArray(po.v); g.bindBuffer(g.ARRAY_BUFFER, po.b); g.bufferData(g.ARRAY_BUFFER, po.d, g.DYNAMIC_DRAW); [[0, 3, 0], [2, 4, 12]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 28, o); }); g.bindVertexArray(null);

    // sombras: o sol não se mexe, por isso desenham-se uma vez só
    const LADO = 2048, tex = g.createTexture(), fb = g.createFramebuffer(), E = 44;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, LADO, LADO);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b));
    solM = mul(new Float32Array([1 / E, 0, 0, 0, 0, 1 / E, 0, 0, 0, 0, -2 / 160, 0, 0, 0, -1, 1]), olha(esc(SOL, 80), esc(SOL, -1)).V); mapaSombra = tex;
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, tex, 0); g.drawBuffers([g.NONE]);
    g.viewport(0, 0, LADO, LADO); g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 4); neutro();
    g.useProgram(P.sombra.p); g.uniformMatrix4fv(P.sombra.u.vp, false, solM); enche(M.pinPerto, bosqueL.filter((q) => !q.f)); enche(M.folhosas, bosqueL.filter((q) => q.f)); ["chao", "pinPerto", "folhosas", "pedras", "fetos", "estacas"].forEach((k) => desenha(M[k]));
    g.useProgram(P.sombraP.p); g.uniformMatrix4fv(P.sombraP.u.vp, false, solM); g.uniform1f(P.sombraP.u.larg, LARG); desenha(M.pista);
    g.disable(g.POLYGON_OFFSET_FILL); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  const bosque = (x, z) => noise(x * .15 + 50, z * .15);
  // valores para malhas sem cópias: no sítio, tamanho 1, sem rotação, sem textura
  const neutro = () => { g.vertexAttrib4f(3, 0, 0, 0, 1); g.vertexAttrib4f(4, 1, 1, 1, 0); g.vertexAttrib2f(5, -1, 0); };

  /* ---------- Bicicleta e rider ---------- */
  const PRETO = [.018, .019, .021], METAL = [.42, .43, .45], OURO = [.50, .33, .12];
  // peças: as que nunca mudam de forma ficam já coladas umas às outras, para se desenharem de uma vez
  function pecas() {
    const tubo = forma(cone(0, 1, 1, 1, 12), "suave"), esf = forma(bola(14, 9, (v) => v), "suave"), cx = forma(box(-1, -1, -1, 1, 1, 1));
    const cola = () => { const f = { p: [], n: [], q: [], uv: [] };
      const peca = (m, o, x, y, z, cor, br = .3, mt = 0) => { const lx = dot(x, x), ly = dot(y, y), lz = dot(z, z); for (let i = 0; i < m.p.length; i += 3) { f.p.push(...add(add(add(o, x, m.p[i]), y, m.p[i + 1]), z, m.p[i + 2])); f.n.push(...nrm(add(add(esc(x, m.n[i] / lx), y, m.n[i + 1] / ly), z, m.n[i + 2] / lz))); f.q.push(...(cor || [1, 1, 1]), cor ? 0 : 1); f.uv.push(br, mt); } };
      const osso = (a, b, r, cor, br, mt, alto = 1) => { const d = sub(b, a), x = nrm(cross(Math.abs(d[0]) > Math.abs(d[1]) + Math.abs(d[2]) ? [0, 1, 0] : [1, 0, 0], d)), z = nrm(cross(d, x)); peca(tubo, a, esc(x, r * alto), d, esc(z, r), cor, br, mt); };
      return { f, peca, osso, bola: (o, r, cor, br, mt) => peca(esf, o, [r[0] ?? r, 0, 0], [0, r[1] ?? r, 0], [0, 0, r[2] ?? r], cor, br, mt), caixa: (o, x, y, z, cor, br, mt) => peca(cx, o, x, y, z, cor, br, mt), solta: (m, o, cor, br, mt) => peca(m, o, [1, 0, 0], [0, 1, 0], [0, 0, 1], cor, br, mt) };
    };
    // quadro, suspensão de cima, guiador e pedaleira. Cor nula = cor do quadro de cada um
    const Q = cola(), bb = [0, .37, -.12], hb = [0, .75, .375], ht = [0, .92, .31], selim = [0, .70, -.25], pivo = [0, .49, -.17];
    Q.osso(bb, hb, .037, null, .9, 0, 1.45); Q.osso([0, .43, -.05], [0, .77, .34], .03, null, .9, 0, 1.3); Q.osso(selim, ht, .025, null, .9, 0, 1.35); Q.osso(bb, selim, .027, null, .9, 0, 1.2); Q.osso(hb, ht, .036, null, .9); Q.bola(bb, [.05, .055, .06], null, .9); Q.bola(hb, [.036, .045, .05], null, .9); Q.osso([0, .66, .19], [0, .78, .21], .016, null, .9);
    Q.osso(selim, [0, .86, -.315], .014, PRETO, .8, .5); Q.bola([0, .885, -.34], [.058, .02, .13], PRETO, .35); Q.bola([0, .885, -.24], [.026, .018, .10], PRETO, .35);
    Q.osso([0, .475, -.07], [0, .665, .055], .019, METAL, 1, 1); for (let i = 0; i < 7; i++) { const k = i / 6, c = [0, mix(.505, .635, k), mix(-.05, .035, k)]; Q.osso(add(c, [0, -.006, -.004]), add(c, [0, .006, .004]), .034, [.62, .07, .03], .9); } // mola do amortecedor
    for (const e of [-1, 1]) { Q.osso([e * .03, .60, -.20], [e * .035, .665, .055], .012, PRETO, .7, .5); Q.osso([e * .07, .74, .405], [e * .07, 1.0, .315], .019, OURO, 1, 1); Q.osso([e * .07, .74, .405], [e * .07, .56, .465], .018, OURO, 1, 1); }
    for (const y of [[.765, .397], [.965, .327]]) Q.caixa([0, ...y], [.092, 0, 0], [0, .016, -.005], [0, .008, .028], PRETO, .7, .3); // mesas da forqueta
    Q.osso([0, .965, .327], [0, 1.02, .335], .024, PRETO, .7, .4);
    for (const e of [-1, 1]) { Q.osso([0, 1.02, .34], [e * .12, 1.03, .335], .016, PRETO, .8, .4); Q.osso([e * .12, 1.03, .335], [e * .20, 1.075, .315], .014, PRETO, .8, .4); Q.osso([e * .20, 1.075, .315], [e * .40, 1.085, .255], .012, PRETO, .8, .4); Q.osso([e * .27, 1.08, .295], [e * .40, 1.086, .255], .0175, [.03, .03, .033], .15); Q.bola([e * .402, 1.086, .254], .019, METAL, .9, 1); Q.osso([e * .235, 1.07, .32], [e * .33, 1.06, .335], .006, METAL, 1, 1); Q.bola([e * .225, 1.078, .33], [.022, .014, .02], PRETO, .8);
      let ant = [e * .22, 1.075, .33]; for (let i = 1; i <= 7; i++) { const k = i / 7, p = [mix(e * .22, e * -.03, k), mix(1.075, .80, k) + Math.sin(k * 3.14) * .06, mix(.33, .36, k) + Math.sin(k * 3.14) * .15]; Q.osso(ant, p, .0045, PRETO, .4); ant = p; } }
    Q.caixa([0, 1.0, .395], [.085, 0, 0], [0, .078, .02], [0, -.001, .004], [.55, .55, .52], .3); Q.caixa([0, 1.075, .40], [.022, 0, 0], [0, .013, 0], [0, 0, .032], PRETO, .8); // placa e luz
    Q.solta(forma(anel(.055, .083, 30, [1, 1, 1, 1])), [.055, .37, -.12], [.10, .10, .105], .9, 1); Q.osso([-.075, .37, -.12], [.075, .37, -.12], .02, METAL, 1, 1);
    [[-1, .06], [1, -.30]].forEach(([e, z]) => { Q.osso([e * .078, .37, -.12], [e * .078, .37, z], .014, PRETO, .9, .3); Q.caixa([e * .135, .37, z], [.052, 0, 0], [0, .009, 0], [0, 0, .05], METAL, .8, .9); });
    Q.osso([.055, .45, -.12], [.05, .405, -.62], .0055, METAL, .6, .8); Q.osso([.055, .288, -.12], [.05, .30, -.62], .0055, METAL, .6, .8); // corrente
    Q.caixa([0, .845, -.352], [.017, 0, 0], [0, .014, 0], [0, 0, .008], [.75, .02, .012], .9); // luz de trás
    // braço traseiro e pernas da forqueta: seguem as rodas, não o quadro
    const U = cola(); for (const e of [-1, 1]) { U.osso([e * .045, .45, -.16], [e * .07, RODA, -.62], .017, null, .9, 0, 1.3); U.osso([e * .038, .62, -.225], [e * .07, RODA + .01, -.62], .012, null, .9, 0, 1.2); U.osso([e * .045, .46, -.17], [e * .04, .62, -.225], .012, null, .9); U.osso([e * .07, .66, .50], [e * .072, .36, .63], .0275, PRETO, .8, .2); U.bola([e * .072, RODA, .66], [.022, .032, .05], PRETO, .8, .2); U.osso([e * .07, RODA, -.65], [e * .07, RODA, -.60], .03, PRETO, .6, .4); }
    U.osso([-.07, .70, .53], [.07, .70, .53], .013, PRETO, .8); U.osso([-.09, RODA, .66], [.09, RODA, .66], .011, METAL, 1, 1); U.osso([-.085, RODA, -.62], [.085, RODA, -.62], .011, METAL, 1, 1); U.caixa([-.062, .47, .60], [.018, 0, 0], [0, .035, 0], [0, 0, .02], PRETO, .9, .3); U.caixa([-.062, .45, -.55], [.018, 0, 0], [0, .025, 0], [0, 0, .03], PRETO, .9, .3);
    for (let i = 0; i < 6; i++) { const a = .1 + i * .16, b = a + .17, q = (t) => [0, RODA + Math.cos(t) * .415, .66 - Math.sin(t) * .415 + .02]; U.osso(q(a - .35), q(b - .35), .008, PRETO, .4, 0, 5.5); } // guarda-lamas
    U.osso([.05, RODA, -.62], [.022, RODA, -.62], .052, [.16, .16, .165], .8, 1);
    // roda: pneu com tacos, aro, raios, disco de travão
    const W = [...toro(RODA - .048, .043, 34, 9, [.013, .013, .014, 0]), ...toro(RODA - .098, .016, 34, 6, [1, 1, 1, 1]), ...move(anel(.055, .092, 36, [.30, .30, .31, 0], 3), [-.05, 0, 0]), ...move(anel(.02, .05, 12, [.06, .06, .06, 0], 2), [-.05, 0, 0])];
    for (let i = 0; i < 46; i++) for (const [x, r, dx] of i % 2 ? [[.012, RODA - .004, .009], [-.012, RODA - .004, .009]] : [[.034, RODA - .020, .008], [-.034, RODA - .020, .008]]) { const a = i / 46 * 6.2832, c = Math.cos(a), s = Math.sin(a); W.push(...box(x - dx, -.006, -.011, x + dx, .012, .011).map((t) => [...t.map((v) => [v[0], (r + v[1]) * c - v[2] * s, (r + v[1]) * s + v[2] * c]), [.017, .017, .018, 0]])); }
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, e = i % 2 ? .034 : -.034, a2 = a + (i % 4 < 2 ? .35 : -.35), d = [0, Math.cos(a), Math.sin(a)], q = [0, -d[2] * .0022, d[1] * .0022], h = [e, Math.cos(a2) * .028, Math.sin(a2) * .028]; W.push([add(h, q), add(h, q, -1), esc(d, RODA - .105), [.28, .28, .29, 0]], [add(h, [.0022, 0, 0]), add(h, [-.0022, 0, 0]), esc(d, RODA - .105), [.28, .28, .29, 0]]); }
    W.push(...cone(-.055, .055, .024, .024, 10, [.03, .03, .03, 0]).map(([a, b, c, k]) => [[a[1], a[0], a[2]], [c[1], c[0], c[2]], [b[1], b[0], b[2]], k]));
    // capacete integral: casca com queixo, abertura dos olhos e respiros
    const casco = ([x, y, z]) => { const fr = Math.max(0, z), qx = fr ** 1.5 * clamp(.35 - y * 1.6) * .080, olho = z > .38 && y > -.20 && y < .36 ? .90 : 1; return [x * .122 * olho * (1 - .22 * clamp(-y - .35) * fr), Math.max(-.128, y * .142), (z * (z < 0 ? .158 : .138) + qx) * olho]; };
    const tinta = ([x, y, z]) => z > .36 && y > -.19 && y < .35 ? [.02, .02, .022, 0] : y > .30 && Math.abs(Math.abs(x) - .42) < .075 && z > -.75 && z < .55 ? [.012, .012, .013, 0] : Math.abs(x) < .15 && y > -.15 && z < .7 ? [.03, .03, .034, 0] : y < -.86 ? [.015, .015, .016, 0] : [1, 1, 1, 1];
    const pala = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { const q = (a, b) => { const x = a / 5 - 1, z = b / 5; return [x * (.098 - .018 * z), .118 + .030 * (1 - x * x) + z * .004, .045 + z * .185 - .03 * x * x]; }; const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1), k = Math.abs(i - 4.5) < 1 ? [.03, .03, .034, 0] : [1, 1, 1, 1]; pala.push([a, c, b, k], [b, c, d, k]); }
    // sapatilha: sola plana e clara
    const pe = bola(12, 8, ([x, y, z]) => [x * (.043 + .008 * z), Math.max(-.034, y * (z > 0 ? .040 : .062)) + (z < 0 ? .012 : 0), z * .138 + .02], ([, y]) => (y < -.45 ? [.22, .21, .19, 0] : [.028, .028, .031, 0]));
    const punho = bola(14, 8, ([x, y, z]) => [x * .047, y * (.034 + .004 * Math.abs(Math.sin(x * 6.6))), z * .046 + .004], [1, 1, 1, 1]);
    const lisa = (t) => malha(t, "suave");
    return {
      quadro: vao(attrs(Q.f)), bracos: vao(attrs(U.f)), roda: malha(W, "suave"), casco: malha(bola(44, 28, casco, tinta), "suave"), pala: lisa(pala), sapato: lisa(pe), punho: lisa(punho), esfera: vao(attrs(esf)),
      tronco: lisa(corte([[-.05, .135, .105, 0], [-.04, .164, .132, .002], [.06, .168, .136, .002], [.16, .157, .124, .008], [.32, .148, .112, .020], [.5, .159, .115, .032], [.68, .180, .121, .036], [.82, .190, .114, .026], [.92, .172, .097, .008], [1.0, .115, .078, -.010], [1.06, .064, .062, -.022], [1.12, .054, .054, -.028]], 24, 2.35)),
      coxa: lisa(corte([[-.03, .092, .095], [.1, .104, .108], [.3, .098, .102, .004], [.55, .084, .088, .006], [.8, .072, .075, .004], [1.0, .066, .070]], 16)), canela: lisa(corte([[0, .064, .068], [.15, .063, .070, -.006], [.35, .060, .068, -.010], [.6, .052, .056, -.006], [.85, .045, .047], [.93, .047, .049], [.95, .036, .038], [1.02, .034, .036]], 16)),
      braco: lisa(corte([[-.05, .062, .064], [.12, .071, .073], [.35, .064, .066], [.65, .056, .058], [1.0, .051, .053]], 14)), antebraco: lisa(corte([[0, .050, .052], [.2, .052, .054], [.5, .045, .047], [.82, .037, .039], [.84, .032, .033], [1.0, .030, .031]], 14)),
      joelho: lisa(bola(14, 10, ([x, y, z]) => [x * .058, y * .095, z * .040 + (z > 0 ? .012 * (1 - y * y) : 0)], [1, 1, 1, 1])),
    };
  }
  // cotovelo ou joelho: o ponto que liga a e b com dois ossos, dobrado para o lado de "polo"
  const dobra = (a, b, l1, l2, polo) => { const d = sub(b, a), r = Math.min(Math.hypot(...d), l1 + l2 - .002), u = nrm(d), x = (r * r + l1 * l1 - l2 * l2) / (2 * r), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = nrm(add(polo, u, -dot(polo, u))); return add(add(a, u, x), p, y); };
  const EU = { quadro: [.52, .30, .008], camisola: [.56, .33, .012], capa: [.56, .33, .012], calca: [.030, .032, .037], aro: [.03, .03, .033], n: 1 }, ELA = { quadro: [.36, .37, .37], camisola: [.44, .45, .44], capa: [.46, .47, .46], calca: [.065, .045, .11], aro: [.16, .07, .32], n: 2 };
  // onde está e como vai o rider em s: posição, eixos, compressão (0 esticado, 1 agachado) e ar
  function corpo(s, off, tam) {
    const [y, ar] = voo(s), y1 = voo(s + .0075)[0], y0 = voo(s - .0075)[0], a = lado(s), p = at(s), k = curva(s), fh = frente(s), ch = nrm([fh[0], 0, fh[2]]);
    const inc = clamp((y1 - y0) / (.015 * COMP), -.75, .6) * (ar ? .8 : 1), f = nrm([ch[0], inc, ch[2]]), th = clamp(k * 1.9, -.6, .6) * (1 - ar * .5), up0 = cross(f, a), up = nrm(add(esc(up0, Math.cos(th)), a, Math.sin(th))), x = cross(up, f);
    const acel = (voo(s + .012)[0] + voo(s - .012)[0] - 2 * y) / (.012 * COMP) ** 2, banco = Math.max(0, -off * Math.sign(k) / LARG) ** 2 * Math.min(.5, Math.abs(k) * 1.7) * (1 - seg(s, .93, .98));
    return { o: [p[0] + a[0] * off, y + banco * (1 - ar) + .03, p[2] + a[2] * off], x: esc(x, tam), u: esc(up, tam), f: esc(f, tam), c: clamp(.42 + acel * .75 + Math.abs(th) * .35 - ar * .1, 0, 1), th, k, ar, s, tam };
  }
  const noCorpo = (q, p) => add(add(add(q.o, q.x, p[0]), q.u, p[1]), q.f, p[2]);
  function rider(u, q, C, now) {
    const { c, th } = q, W = (p) => noCorpo(q, p), V = (p) => add(add(esc(q.x, p[0]), q.u, p[1]), q.f, p[2]); let panoA = -1;
    const peca = (m, o, x, y, z, cor, br = .15, pano = 0) => { if (pano !== panoA) g.uniform1f(u.pano, panoA = pano); g.uniform3fv(u.o0, W(o)); g.uniform3fv(u.bx, V(x)); g.uniform3fv(u.by, V(y)); g.uniform3fv(u.bz, V(z)); g.uniform4f(u.pele, ...cor, br); desenha(m); };
    // liga a a b; o lado z da peça fica virado para "fr"
    const osso = (m, a, b, fr, cor, br, pano) => { const d = sub(b, a), x = nrm(cross(d, fr)), z = nrm(cross(x, d)); peca(m, a, x, d, z, cor, br, pano); };
    const bola3 = (o, r, cor, br, pano) => peca(M.esfera, o, [r, 0, 0], [0, r, 0], [0, 0, r], cor, br, pano), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
    const treme = q.ar || reduce ? 0 : Math.sin(now / 37 + q.s * 900) * .006, b = -.075 * c + treme, B = (x, y, z) => [x, y + b, z];
    g.uniform1f(u.estampa, 0);
    const giro = q.s * COMP / (RODA * q.tam), roda = (o, a) => { const cs = Math.cos(a), sn = Math.sin(a); peca(M.roda, o, X, [0, cs, -sn], [0, sn, cs], C.aro, .35); };
    roda([0, RODA, -.62], giro); roda([0, RODA, .66], giro + 1); peca(M.bracos, [0, 0, 0], X, Y, Z, C.quadro); peca(M.quadro, [0, b, 0], X, Y, Z, C.quadro);
    // o corpo fica mais direito do que a bicicleta na curva, agacha antes do salto e estica no ar
    const inc = -th * .22, anca = [inc * .8, 1.10 - .25 * c, -.50 - .07 * c], omb = [inc, 1.43 - .27 * c, -.02 + .05 * c], cab = [inc * 1.05, 1.60 - .29 * c, .165 + .05 * c], pes = [B(-.13, .425, .05), B(.13, .425, -.28)];
    pes.forEach((p, i) => {
      const e = i ? 1 : -1, h = add(anca, [e * .085, -.02, .02]), t = add(p, [0, .055, -.045]), j = dobra(h, t, .43, .43, [e * .6, .15, 1]);
      osso(M.coxa, h, j, [0, .3, 1], C.calca, .12, 1); bola3(j, .068, C.calca, .12, 1); osso(M.canela, j, t, [0, .2, 1], C.calca, .12, 1); const dj = nrm(sub(t, h)), fj = nrm(cross(nrm(cross(dj, [0, .2, 1])), dj)); peca(M.joelho, add(j, fj, .042), nrm(cross(dj, fj)), dj, fj, PRETO, .45);
      peca(M.sapato, add(p, [0, .002, 0]), X, Y, Z, PRETO, .25);
      const o = add(omb, [e * .158, -.012, -.005]), m = B(e * .345, 1.085, .275), pulso = add(m, [-e * .012, .012, -.05]), co = dobra(o, pulso, .30, .27, [e, .5, -.2]);
      osso(M.braco, o, co, [0, 1, 0], C.camisola, .12, 1); bola3(o, .068, C.camisola, .12, 1); bola3(co, .052, C.camisola, .12, 1); osso(M.antebraco, co, pulso, [0, 1, 0], C.camisola, .12, 1); osso(M.antebraco, add(pulso, nrm(sub(co, pulso)), .05), pulso, [0, 1, 0], PRETO, .2); peca(M.punho, m, nrm([1, -e * .02, -e * .28]), Y, Z, PRETO, .3, 1);
    });
    peca(M.esfera, add(anca, [0, -.015, .005]), [.158, 0, 0], [0, .118, .045], [0, -.05, .128], C.calca, .12, 1);
    const eixo = sub(omb, anca), costas = nrm(cross(eixo, X)); g.uniform1f(u.estampa, C.n); peca(M.tronco, anca, X, eixo, costas, C.camisola, .12, 1); g.uniform1f(u.estampa, 0);
    peca(M.esfera, mixV(omb, cab, .45), [.052, 0, 0], [0, .075, .02], [0, -.02, .056], PRETO, .1, 1);
    // cabeça levantada, a olhar para a frente
    const ol = -.10 + .10 * c, cz = [0, Math.sin(ol), Math.cos(ol)], cy = [0, Math.cos(ol), -Math.sin(ol)], cc = (x, y, z) => add(add(add(cab, X, x), cy, y), cz, z);
    peca(M.casco, cab, X, cy, cz, C.capa, .85); peca(M.pala, cab, X, cy, cz, C.capa, .7); peca(M.esfera, cc(0, .010, .062), [.094, 0, 0], esc(cy, .043), esc(cz, .078), [.30, .10, .02], 2); peca(M.esfera, cc(0, .004, -.012), [.1245, 0, 0], esc(cy, .017), esc(cz, .1515), PRETO, .15, 1);
    return W(add(cab, [0, .27, 0]));
  }
  const mixV = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

  /* ---------- Pó das rodas e luzinhas no ar ---------- */
  function poeira(dt, qs, vel, eye, F, now) {
    qs.forEach((q, i) => { const chaoAgora = !q.ar, cai = chaoAgora && po["ar" + i]; po["ar" + i] = q.ar > 0; if (reduce || !chaoAgora) return; po["r" + i] = (po["r" + i] || 0) + Math.min(6, vel * 900) * dt * 10 + (cai ? 14 : 0);
      while (po["r" + i] > 1) { po["r" + i]--; if (po.l.length > 110) po.l.shift(); const r = () => Math.random() - .5, b = add(q.o, q.f, -.55); po.l.push({ p: [b[0] + r() * .25, b[1] + .08, b[2] + r() * .25], v: [r() * .9 - q.f[0] * .5, .35 + Math.random() * .7, r() * .9 - q.f[2] * .5], i: 0, d: .7 + Math.random() * .8 }); } });
    po.l = po.l.filter((a) => (a.i += dt / a.d) < 1); let n = 0; const mete = (p, a, luz, tam) => { po.d.set([...p, 0, a, luz, tam], n++ * 7); };
    po.l.forEach((a) => { a.p = add(a.p, a.v, dt); a.v = [a.v[0] * (1 - dt * 1.5), a.v[1] - dt * .7, a.v[2] * (1 - dt * 1.5)]; mete(a.p, .26 * (1 - a.i) * Math.min(1, a.i * 8), 0, .22 + a.i * .75); });
    qs.forEach((q) => mete(noCorpo(q, [0, .845 - .075 * q.c, -.38]), .8 + .2 * Math.sin(now / 90), 2, .34)); // luz de trás
    for (let i = 0; i < 55; i++) { const c = add(eye, F, 6), m = (v, k, r) => ((v * r + k * 37.7) % r + r) % r - r / 2, q = [m(hash(i, 1), -c[0] / 37.7 + now * 4e-6 * (1 + hash(i, 4)), 12), m(hash(i, 2), -c[1] / 37.7 + now * 2e-6, 6), m(hash(i, 3), -c[2] / 37.7, 12)]; mete(add(c, q), .5 * (.5 + .5 * Math.sin(now / 700 + i)), 1, .035); }
    g.bindBuffer(g.ARRAY_BUFFER, po.b); g.bufferSubData(g.ARRAY_BUFFER, 0, po.d.subarray(0, n * 7)); return n;
  }

  /* ---------- Etiquetas e mapa pequeno ---------- */
  const tag = (cls, html) => { const e = document.createElement("div"); e.className = "tag " + cls; e.innerHTML = html; tags.append(e); return e; };
  const tG = ME.map((v, k) => { const e = tag("porta", `<b>S${k + 1}</b>${sgn(v - HER[k])} s`); e.style.setProperty("--c", F1[k]); return e; }), tMe = tag("eu", "Tu"), tHer = tag("ela", "Inês");
  const mini = $("demoMini"), mS = [...mini.querySelectorAll(".s")], mP = [...mini.querySelectorAll("circle")];
  mS.forEach((e) => e.setAttribute("d", src.getAttribute("d")));

  let w = 0, h = 0, wide = true, dpr = 1, cur = -1, on = false, raf = 0, last = 0, quali = 1, lento = 0, fAnt = 0, vel = 0;
  function size() { w = cena.clientWidth; h = cena.clientHeight; wide = innerWidth > 860; dpr = Math.min(devicePixelRatio || 1, 1) * quali; cv.width = w * dpr; cv.height = h * dpr; }

  // câmara na descida: atrás de ti, a balançar devagar para os lados
  function camara(f) {
    const [alt, ar] = voo(f), alvo = soft(f + .016, .02), tras = soft(f - .062, .03); alvo[1] += .75 + (alt - at(f)[1]) * .55; tras[1] = Math.max(at(f)[1] + 2.15, chao(tras[0], tras[2]) + 1.35);
    const v = sub(tras, alvo), dd = Math.hypot(...v); return { az: Math.atan2(v[0], v[2]) + Math.sin(f * 21 + .6) * .42, el: Math.asin(v[1] / dd) - ar * .05, dist: dd * (wide ? 1 : 1.2), tg: alvo };
  }
  const olho = ({ az, el, dist, tg }) => [tg[0] + Math.sin(az) * Math.cos(el) * dist, tg[1] + Math.sin(el) * dist, tg[2] + Math.cos(az) * Math.cos(el) * dist];
  // só vão para a placa gráfica as árvores que se veem: com detalhe ao perto, mais simples ao longe
  function arvores(vp, eye, longe) {
    const pl = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const p = [0, 1, 2, 3].map((k) => vp[k * 4 + 3] + a * vp[k * 4] + b * vp[k * 4 + 1]), l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); });
    const l = [[], [], []]; for (const q of bosqueL) { const [x, y, z, t] = q.a, cy = y + t * 1.8, rr = t * 2.3; if (pl.some((p) => p[0] * x + p[1] * cy + p[2] * z + p[3] < -rr)) continue; q.d = (x - eye[0]) ** 2 + (cy - eye[1]) ** 2 + (z - eye[2]) ** 2; if (longe < .5 && q.d > 5600) continue; l[q.f ? 2 : q.d < 190 ? 0 : 1].push(q); }
    l.forEach((k) => k.sort((a, b) => a.d - b.d)); enche(M.pinPerto, l[0]); enche(M.pinLonge, l[1]); enche(M.folhosas, l[2]);
  }
  const enche = (m, l) => { m.k = l.length; if (!m.k) return; l.forEach((q, i) => { m.da.set(q.a, i * 4); m.db.set(q.b, i * 4); }); [[3, m.da], [4, m.db]].forEach(([k, d]) => { g.bindBuffer(g.ARRAY_BUFFER, m.bufs[k]); g.bufferSubData(g.ARRAY_BUFFER, 0, d.subarray(0, m.k * 4)); }); };

  function render(p, now, dt = 0) {
    const rt = TOTAL * (reduce ? 1 : clamp((p - .07) / .73)), f = frac(rt, cMe), sai = reduce ? 1 : clamp((p - .80) / .125), fc = f + (FIM - 1.004) * sai * (.55 + .45 * sai);
    panel(p, rt); if (!M) return;
    // a diferença real são centímetros nesta escala; aumenta-se 14 vezes para se ver quem vai à frente
    const fh = clamp(fc + (frac(rt, cHer) - f) * 14, 0, FIM), ini = reduce ? 0 : 1 - seg(p, .01, .13), fim = reduce ? 1 : seg(p, .885, .985), longe = Math.max(ini, fim);
    vel = mix(vel, dt ? Math.abs(fc - fAnt) / dt : 0, .2); fAnt = fc;
    const tam = mix(.86, 2.3, ini), qe = corpo(fc, 0, tam), qh = corpo(fh, 0, tam);
    // câmara: atrás de ti na descida, a balançar devagar para os lados; de longe no princípio e no fim
    const ar = voo(f)[1]; let { az, el, dist, tg } = camara(f);
    const para = (a2, e2, d2, t2, k) => { let q = a2 - az; q = Math.atan2(Math.sin(q), Math.cos(q)); az += q * k; el = mix(el, e2, k); dist = mix(dist, d2, k); tg = mixV(tg, t2, k); };
    const L0 = wide ? 60 : 94, gira = reduce ? 0 : Math.sin(now / 5000) * .06;
    if (ini > 0) para(Math.PI - .4 + gira, .86, L0 * .9, [-4, 0, -1], ini);
    if (fim > 0) para(.42 + gira, .74, L0, [wide ? 0 : 3, -1, 2.5], fim);
    const eye = [tg[0] + Math.sin(az) * Math.cos(el) * dist, tg[1] + Math.sin(el) * dist, tg[2] + Math.cos(az) * Math.cos(el) * dist]; eye[1] = Math.max(eye[1], chao(eye[0], eye[2]) + 1);
    // o centro da imagem fica fora do painel: à esquerda no computador, em cima no telemóvel
    const e = reduce ? 1 : seg(p, .05, .13), sx = wide ? -.26 * e : 0, sy = wide ? -.06 * (1 - longe) : (.36 + .07 * longe) * e, tl = Math.tan(((wide ? 48 : 56) + Math.min(9, vel * 60) * (1 - longe)) * Math.PI / 360), fv = 1 / tl, nr = .25, fr = 220;
    const F = nrm(sub(tg, eye)), { R, U, V } = olha(eye, F), vp = mul(new Float32Array([fv * h / w, 0, 0, 0, 0, fv, 0, 0, -sx, -sy, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0]), V);
    arvores(vp, eye, longe);
    const faroisP = noCorpo(qe, [0, 1.05, .5]), faroisD = nrm(add(qe.f, qe.u, -.20));
    const fog = [mix(26, 150, longe), mix(75, 190, longe)];
    const use = (o) => { const u = o.u; g.useProgram(o.p); if (u.vp) g.uniformMatrix4fv(u.vp, false, vp); if (u.eye) g.uniform3fv(u.eye, eye); if (u.fog) g.uniform2fv(u.fog, fog); if (u.longe) g.uniform1f(u.longe, longe); if (u.t) g.uniform1f(u.t, reduce ? 0 : now / 1000); if (u.dia) g.uniform1f(u.dia, mix(mix(.80, .52, seg(p, .1, .85)), .74, fim)); if (u.farol) { g.uniform1f(u.farol, mix(4.5, 8.5, seg(p, .1, .7)) * (1 - longe)); g.uniform3fv(u.fp, faroisP); g.uniform3fv(u.fd, faroisD); } if (u.eu) { g.uniform3fv(u.eu, qe.o); } if (u.sol) { g.uniformMatrix4fv(u.sol, false, solM); g.uniform1i(u.sombra, 0); } return u; };
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, mapaSombra); g.viewport(0, 0, cv.width, cv.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true); neutro();
    // primeiro o que está perto, no fim o céu: assim não se pinta duas vezes o mesmo ponto
    let u = use(P.obj); const tE = rider(u, qe, EU, now);
    u = use(P.pista); g.uniform1f(u.f, f); g.uniform3fv(u.cores, F1.flatMap((c, k) => rgb(rt >= cMe[k] - 1e-6 ? c : YEL))); g.uniform1f(u.larg, mix(LARG, 1, longe)); g.uniform1f(u.halo, 0); g.uniform1f(u.liso, longe); desenha(M.pista); neutro();
    u = use(P.vivo); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.uniform1f(u.folha, 0); g.uniform1f(u.vento, 0); desenha(M.pedras); desenha(M.estacas);
    if (longe < .6) { const a = (fc - .075) / FIM, b = (fc + .18) / FIM; g.uniform1f(u.folha, 1); g.uniform1f(u.vento, .22); desenha(M.erva, a, b); desenha(M.fetos, a, b); desenha(M.flores, a, b); }
    g.uniform1f(u.folha, 0); g.uniform1f(u.vento, .010); desenha(M.pinPerto); desenha(M.folhosas); desenha(M.pinLonge); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    use(P.fita); desenha(M.fita); neutro(); use(P.chao); desenha(M.chao);
    u = use(P.ceu); g.depthFunc(g.LEQUAL); g.uniform3fv(u.R, R); g.uniform3fv(u.U, U); g.uniform3fv(u.F, F); g.uniform4f(u.lente, tl * w / h, tl, sx, sy); desenha(M.tela);
    // fantasma: primeiro só a profundidade, depois a cor, para não se verem as peças por dentro
    neutro(); u = use(P.fantasma); g.colorMask(false, false, false, false); const tH = rider(u, qh, ELA, now); g.colorMask(true, true, true, true); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthFunc(g.LEQUAL); rider(u, qh, ELA, now);
    g.depthMask(false);
    if (longe > .02) { g.blendFunc(g.ONE, g.ONE); u = use(P.pista); g.uniform1f(u.larg, 2.4); g.uniform1f(u.halo, 1); g.uniform1f(u.liso, longe); desenha(M.pista); }
    if (longe < .9) { const n = poeira(dt, [qe], vel, eye, F, now); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); u = use(P.po); g.uniform1f(u.px, cv.height * fv / 2); g.bindVertexArray(po.v); g.drawArrays(g.POINTS, 0, n); }
    g.depthMask(true);
    // etiquetas
    const put = (el, q, dy, o, de) => { const c = [0, 1, 2, 3].map((r) => vp[r] * q[0] + vp[4 + r] * (q[1] + dy) + vp[8 + r] * q[2] + vp[12 + r]), ok = c[3] > 2 && o > .01; el.style.opacity = ok ? o : 0; const x = (c[0] / c[3] + 1) / 2 * w; let y = Math.max(34, (1 - c[1] / c[3]) / 2 * h); if (de && Math.abs(de[0] - x) < 64 && Math.abs(de[1] - y) < 32) y = de[1] - 32; if (ok) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; return [x, y]; };
    const pE = put(tMe, tE, 0, 1 - fim); put(tHer, tH, 0, (1 - fim) * (1 - ini), pE); inclina(curva(f), ar, fim, dt); tG.forEach((el, k) => put(el, at((k + 1) / 4), 1.6, rt >= cMe[k] - 1e-6 ? fim : 0));
    // mapa pequeno
    mini.style.opacity = e * (1 - fim); mS.forEach((x, k) => { const a = k / 4 * L, b = Math.max(0, Math.min((k + 1) / 4, f) * L - a); x.style.stroke = rt >= cMe[k] - 1e-6 ? F1[k] : YEL; x.style.strokeDasharray = b ? `0 ${a} ${b} ${L}` : `0 ${L * 2}`; });
    [Math.min(1, fh), f].forEach((s, i) => { const q = src.getPointAtLength(s * L); mP[i].setAttribute("cx", q.x); mP[i].setAttribute("cy", q.y); });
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
