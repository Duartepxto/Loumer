/* Demonstração em 3D: o scroll (0 a 1) leva-te pela pista, contra a Inês. WebGL2 puro, sem bibliotecas.
   0–0,1 a câmara desce até ti; 0,07–0,85 a descida; 0,85–1 a câmara sobe e mostra a pista toda.
   Pista, tempos e monte são de exemplo. */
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

  /* ---------- Pista e monte ---------- */
  const N = 400, src = $("dPath"), L = src.getTotalLength();
  const T = Array.from({ length: N + 1 }, (_, i) => { const q = src.getPointAtLength((i / N) * L), s = i / N; return [(q.x - 300) / 10, 10 - 20 * s + Math.sin(s * 55) * .22, (q.y - 264) / 10]; });
  // ponto da pista em s; antes da partida e depois da meta segue em frente
  const at = (s) => {
    const f = clamp(s) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = T[i], b = T[i + 1], o = [0, 1, 2].map((j) => mix(a[j], b[j], k));
    const ex = s < 0 ? s : s > 1 ? s - 1 : 0; if (ex) { const u = ex < 0 ? T[0] : T[N - 6], v = ex < 0 ? T[6] : T[N]; for (let j = 0; j < 3; j++) o[j] += (v[j] - u[j]) * ex * N / 6; }
    return o;
  };
  const soft = (s, w) => { const o = [0, 0, 0]; for (let i = -4; i <= 4; i++) at(s + i * w / 4).forEach((v, j) => { o[j] += v / 9; }); return o; };
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const G = 220, S = 88, W1 = G + 1, H = new Float32Array(W1 * W1), D = new Float32Array(W1 * W1);
  function relevo() {
    const plane = (z) => -.45 * z;
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const x = (i / G - .5) * S, z = (j / G - .5) * S; let sw = 0, sh = 0, best = 1e9, bi = 0;
      for (let k = 0; k <= N; k += 4) { const t = T[k], dx = x - t[0], dz = z - t[2], d2 = dx * dx + dz * dz, q = 1 / (d2 + 1), w = q * q; sw += w; sh += w * (t[1] - plane(t[2])); if (d2 < best) { best = d2; bi = k; } }
      if (best < 16) for (let k = Math.max(0, bi - 4); k <= Math.min(N, bi + 4); k++) { const t = T[k], d2 = (x - t[0]) ** 2 + (z - t[2]) ** 2; if (d2 < best) { best = d2; bi = k; } }
      const d = Math.sqrt(best), n = noise(x * .16 + 9, z * .16 + 4) - .5, m = noise(x * .5 + 30, z * .5) - .5, far = noise(x * .07 + 2, z * .07 + 7);
      const field = plane(z) + sh / sw + (n * 4.2 + m * 1.1) * seg(d, 1, 7) + far * 9 * seg(d, 9, 26);
      H[j * W1 + i] = mix(T[bi][1] - .06, field, seg(d, .8, 2.6)) + .3 * Math.exp(-(((d - 1.45) / .42) ** 2)); D[j * W1 + i] = d;
    }
  }
  const chao = (x, z, A = H) => { const u = clamp((x / S + .5) * G, 0, G - 1e-3), v = clamp((z / S + .5) * G, 0, G - 1e-3), i = Math.floor(u), j = Math.floor(v), a = j * W1 + i; return mix(mix(A[a], A[a + 1], u - i), mix(A[a + W1], A[a + W1 + 1], u - i), v - j); };

  /* ---------- WebGL ---------- */
  const g = cv.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
  // névoa: em vez de pintar uma cor, a cena fica transparente e deixa ver o céu da página
  const FOG = `uniform vec3 eye; uniform vec2 fog; vec4 sai(vec3 c, vec3 w) { float a = (1. - smoothstep(fog.x, fog.y, distance(eye, w))) * (1. - smoothstep(29., 42., length(w.xz))); return vec4(c * a, a); }`;
  const HEAD = "#version 300 es\nprecision highp float;\n";
  const prog = (vs, fs) => {
    const p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const o = g.createShader(t); g.shaderSource(o, HEAD + s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); g.attachShader(p, o); });
    ["pos", "nor", "inst"].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p);
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = g.getUniformLocation(p, n); }
    return { p, u };
  };
  const vao = (attrs, idx) => {
    const v = g.createVertexArray(); g.bindVertexArray(v);
    attrs.forEach(([loc, size, data, div]) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, size, g.FLOAT, false, 0, 0); if (div) g.vertexAttribDivisor(loc, 1); });
    if (idx) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.STATIC_DRAW); }
    g.bindVertexArray(null); return { v, n: idx ? idx.length : attrs[0][2].length / attrs[0][1] };
  };
  // triângulos soltos com a normal de cada face
  const faces = (tris) => { const p = [], n = []; tris.forEach(([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1; [a, b, c].forEach((q) => { p.push(...q); n.push(...m.map((v) => v / l)); }); }); return [[0, 3, p], [1, 3, n]]; };
  const box = (x0, y0, z0, x1, y1, z1) => { const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; return [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]].flatMap(([a, b, c, d]) => [[v(a), v(b), v(c)], [v(a), v(c), v(d)]]); };
  let P = null, M = null;
  function montar() {
    relevo(); if (!g) return;
    const VP = "uniform mat4 vp; ";
    P = {
      chao: prog(VP + `in vec3 pos; in vec3 nor; out vec3 w; out vec3 n; void main() { w = pos; n = nor; gl_Position = vp * vec4(pos, 1.); }`,
        FOG + `in vec3 w; in vec3 n; uniform vec3 eu; uniform float luz; out vec4 o;
        void main() { vec3 m = normalize(n); float s = max(0., dot(m, normalize(vec3(-.75, .42, -.35))));
          vec3 c = mix(vec3(.040, .055, .048), vec3(.20, .25, .21), s) * (.75 + .25 * m.y);
          c = mix(c, c * vec3(1.15, 1.05, .9), smoothstep(.75, .55, m.y));
          float h = w.y * 1.25, f = fwidth(h), l = 1. - smoothstep(f * .6, f * 1.7, abs(fract(h) - .5)), k = 1. - smoothstep(f * .8, f * 2.2, abs(fract(h / 5.) - .5) * 5.);
          c += vec3(.55, .62, .55) * (l * .13 + k * .16) * (1. - smoothstep(.25, .8, f));
          float d = distance(w, eu); c += vec3(.95, .80, .20) * luz * (.30 * exp(-d * d * .16) + .05 * exp(-d * d * .02));
          o = sai(c, w); }`),
      pista: prog(VP + `uniform float larg; uniform float halo; in vec3 pos; in vec3 nor; in vec2 inst; out vec3 w; out float s; out float e; void main() { w = pos + nor * inst.y * larg; s = inst.x; e = inst.y; gl_Position = vp * vec4(w, 1.); gl_Position.z -= (halo > .5 ? .03 : .004) * gl_Position.w / max(1., gl_Position.w * .12); }`,
        FOG + `in vec3 w; in float s; in float e; uniform float f; uniform float halo; uniform vec3 cor[4]; out vec4 o;
        void main() { int k = int(min(3., floor(s * 4.))); float feito = step(s, f); vec3 c = cor[k];
          if (halo > .5) { float a = pow(1. - abs(e), 2.2) * .24 * feito; o = vec4(sai(c * a, w).rgb, 0.); return; }
          float g = fract(sin(dot(floor(w.xz * 9.), vec2(12.9, 78.2))) * 43758.5); vec3 t = vec3(.27, .235, .185) * (.8 + .28 * g) * (1. - .45 * smoothstep(.55, 1., abs(e)));
          float r = 1. - smoothstep(.30, .42, abs(e)); o = sai(mix(t, c * 1.05, r * feito), w); }`),
      arv: prog(VP + `in vec3 pos; in vec3 nor; in vec4 inst; out vec3 w; out vec3 n; out float y; void main() { w = inst.xyz + pos * inst.w; n = nor; y = pos.y; gl_Position = vp * vec4(w, 1.); }`,
        FOG + `in vec3 w; in vec3 n; in float y; uniform vec3 eu; uniform float luz; out vec4 o;
        void main() { float d = distance(eye, w); if (d < 5.5 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9, 78.2))) * 43758.5) > smoothstep(1.5, 5.5, d)) discard;
          float s = max(0., dot(n, normalize(vec3(-.75, .42, -.35)))); vec3 c = mix(vec3(.026, .045, .035), vec3(.13, .215, .15), s) * (.55 + .3 * y);
          float q = distance(w, eu); c += vec3(.95, .8, .2) * luz * .13 * exp(-q * q * .06); o = sai(c, w); }`),
      obj: prog(VP + `uniform vec3 bx, by, bz, o0; in vec3 pos; in vec3 nor; out vec3 w; out vec3 n; void main() { w = o0 + bx * pos.x + by * pos.y + bz * pos.z; n = normalize(bx * nor.x + by * nor.y + bz * nor.z); gl_Position = vp * vec4(w, 1.); }`,
        FOG + `in vec3 w; in vec3 n; uniform vec3 cor; uniform float brilho; out vec4 o; void main() { o = sai(cor * mix(.42 + .58 * max(0., dot(n, normalize(vec3(-.45, .8, -.4)))), 1., brilho), w); }`),
    };
    const pos = [], nor = [], idx = [], c = S / G;
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const a = j * W1 + i, hx = H[j * W1 + Math.min(G, i + 1)] - H[j * W1 + Math.max(0, i - 1)], hz = H[Math.min(G, j + 1) * W1 + i] - H[Math.max(0, j - 1) * W1 + i], l = Math.hypot(hx, 2 * c, hz);
      pos.push((i / G - .5) * S, H[a], (j / G - .5) * S); nor.push(-hx / l, 2 * c / l, -hz / l);
      if (i < G && j < G) idx.push(a, a + W1, a + 1, a + 1, a + W1, a + W1 + 1);
    }
    const rp = [], rn = [], ri = [], rx = [];
    T.forEach((t, i) => { const d = lado(i / N); for (const e of [-1, 0, 1]) { rp.push(t[0], t[1] + .05, t[2]); rn.push(...d); ri.push(i / N, e); } if (i < N) { const a = i * 3; rx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } });
    const cone = (y0, y1, r) => Array.from({ length: 7 }, (_, i) => { const q = (k) => [Math.cos(k / 7 * 6.2832) * r, y0, Math.sin(k / 7 * 6.2832) * r]; return [[0, y1, 0], q(i + 1), q(i)]; });
    const inst = []; for (let i = 0; i < 5200 && inst.length < 1100 * 4; i++) { const x = (hash(i, 1) - .5) * 78, z = (hash(i, 2) - .5) * 78, d = chao(x, z, D); if (d > 2.5 && noise(x * .17 + 50, z * .17) > .44) inst.push(x, chao(x, z) - .1, z, .75 + hash(i, 3) * .85); }
    M = {
      chao: vao([[0, 3, pos], [1, 3, nor]], idx), pista: vao([[0, 3, rp], [1, 3, rn], [2, 2, ri]], rx),
      arv: { ...vao([...faces([...cone(.25, 1.35, .62), ...cone(.95, 1.95, .48), ...cone(1.6, 2.5, .32)]), [2, 4, inst, 1]]), k: inst.length / 4 },
      porta: vao(faces([...box(-1.2, -.3, -.06, -1.08, 2, .06), ...box(1.08, -.3, -.06, 1.2, 2, .06), ...box(-1.2, 1.88, -.06, 1.2, 2, .06)])),
      seta: vao(faces((() => { const n = [0, 0, 1.1], l = [-.72, 0, -.8], r = [.72, 0, -.8], e = [0, .06, -.42], t = [0, .5, -.3], b = [0, -.16, -.2]; return [[n, t, l], [n, r, t], [l, t, e], [r, e, t], [n, l, b], [n, b, r], [l, e, b], [r, b, e]]; })())),
    };
  }
  const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]);
  const frente = (s) => nrm(sub(at(s + .008), at(s - .008))), lado = (s) => { const f = frente(s); return nrm([f[2], 0, -f[0]]); };
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };

  /* ---------- Etiquetas por cima do 3D ---------- */
  const tag = (cls, html) => { const e = document.createElement("div"); e.className = "tag " + cls; e.innerHTML = html; tags.append(e); return e; };
  const tG = ME.map((v, k) => { const e = tag("porta", `<b>S${k + 1}</b>${sgn(v - HER[k])} s`); e.style.setProperty("--c", F1[k]); return e; }), tMe = tag("eu", "Tu"), tHer = tag("ela", "Inês");

  let w = 0, h = 0, wide = true, dpr = 1, cur = -1, on = false, raf = 0, last = 0;
  function size() { w = cena.clientWidth; h = cena.clientHeight; wide = innerWidth > 860; dpr = Math.min(devicePixelRatio || 1, 1.75); cv.width = w * dpr; cv.height = h * dpr; }

  function render(p, now) {
    const rt = TOTAL * (reduce ? 1 : clamp((p - .07) / .78)), f = frac(rt, cMe);
    panel(p, rt); if (!M) return;
    // a diferença real são centímetros nesta escala; aumenta-se 14 vezes para se ver quem vai à frente
    const fh = clamp(f + (frac(rt, cHer) - f) * 14 * (1 - seg(f, .985, 1)));
    const eu = at(f), ini = reduce ? 0 : 1 - seg(p, .01, .13), fim = reduce ? 1 : seg(p, .86, .98);
    // câmara: atrás de ti na descida; de longe no princípio e no fim. Alvo + direção + inclinação + distância
    const alvo = soft(f + .03, .03), tras = soft(f - .1, .045); tras[1] = Math.max(eu[1] + 3.9, chao(tras[0], tras[2]) + 1.7);
    const v = sub(tras, alvo), dd = Math.hypot(...v); let az = Math.atan2(v[0], v[2]), el = Math.asin(v[1] / dd), dist = dd * (wide ? 1 : 1.25), tg = alvo;
    const para = (a2, e2, d2, t2, k) => { let q = a2 - az; q = Math.atan2(Math.sin(q), Math.cos(q)); az += q * k; el = mix(el, e2, k); dist = mix(dist, d2, k); tg = tg.map((c, i) => mix(c, t2[i], k)); };
    const longe = wide ? 60 : 94, gira = reduce ? 0 : Math.sin(now / 5000) * .06;
    if (ini > 0) para(Math.PI - .4 + gira, .8, longe * .86, [-6, 0, -1], ini);
    if (fim > 0) para(.42 + gira, .74, longe, [wide ? 0 : 3, -1, 2.5], fim);
    const eye = [tg[0] + Math.sin(az) * Math.cos(el) * dist, tg[1] + Math.sin(el) * dist, tg[2] + Math.cos(az) * Math.cos(el) * dist];
    eye[1] = Math.max(eye[1], chao(eye[0], eye[2]) + 1.4);
    // o centro da imagem fica fora do painel: à esquerda no computador, em cima no telemóvel
    const e = reduce ? 1 : seg(p, .05, .13), sx = wide ? -.3 * e : 0, sy = wide ? 0 : .36 * e, fv = 1 / Math.tan((wide ? 48 : 56) * Math.PI / 360), nr = .3, fr = 220;
    const F = nrm(sub(tg, eye)), R = nrm(cross(F, [0, 1, 0])), U = cross(R, F);
    const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1]);
    const vp = mul(new Float32Array([fv * h / w, 0, 0, 0, 0, fv, 0, 0, -sx, -sy, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0]), V);
    const longeK = Math.max(ini, fim), fog = [mix(22, 150, longeK), mix(50, 190, longeK)], luz = 1 - fim * .6;
    const use = (o) => { g.useProgram(o.p); g.uniformMatrix4fv(o.u.vp, false, vp); g.uniform3fv(o.u.eye, eye); g.uniform2fv(o.u.fog, fog); if (o.u.eu) { g.uniform3fv(o.u.eu, eu); g.uniform1f(o.u.luz, luz); } return o.u; };
    g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.BLEND);
    use(P.chao); g.bindVertexArray(M.chao.v); g.drawElements(g.TRIANGLES, M.chao.n, g.UNSIGNED_SHORT, 0);
    let u = use(P.pista); g.uniform1f(u.f, f); g.uniform3fv(u.cor, F1.flatMap((c, k) => rgb(rt >= cMe[k] - 1e-6 ? c : YEL))); g.uniform1f(u.larg, mix(.62, .95, longeK)); g.uniform1f(u.halo, 0);
    g.bindVertexArray(M.pista.v); g.drawElements(g.TRIANGLES, M.pista.n, g.UNSIGNED_SHORT, 0);
    use(P.arv); g.bindVertexArray(M.arv.v); g.drawArraysInstanced(g.TRIANGLES, 0, M.arv.n, M.arv.k);
    u = use(P.obj);
    const obj = (m, o, a, b, c, cor, br) => { g.uniform3fv(u.bx, a); g.uniform3fv(u.by, b); g.uniform3fv(u.bz, c); g.uniform3fv(u.o0, o); g.uniform3fv(u.cor, cor); g.uniform1f(u.brilho, br); g.bindVertexArray(m.v); g.drawArrays(g.TRIANGLES, 0, m.n); };
    for (let k = 0; k <= 4; k++) { const s = k / 4, ok = k ? rt >= cMe[k - 1] - 1e-6 : rt > 0, a = lado(s); obj(M.porta, at(s), a, [0, 1, 0], [-a[2], 0, a[0]], ok ? rgb(k ? F1[k - 1] : "#EEF0E8") : [.42, .45, .42], .8); }
    const seta = (s, off, cor, esc) => {
      const q = at(s), a = lado(s), fz = frente(s), b = lado(s + .02), vira = clamp((a[0] * b[2] - a[2] * b[0]) * 2.2, -.6, .6), up = cross(fz, a);
      const o = [q[0] + a[0] * off, q[1] + .5 + (reduce ? 0 : Math.sin(now / 420 + off * 9) * .05), q[2] + a[2] * off], cs = Math.cos(vira), sn = Math.sin(vira);
      obj(M.seta, o, a.map((x, i) => (x * cs + up[i] * sn) * esc), up.map((x, i) => (x * cs - a[i] * sn) * esc), fz.map((x) => x * esc), cor, .15); return o;
    };
    const esc = mix(.52, 1.5, longeK), pm = seta(f, fh !== f ? -.3 : 0, rgb(YEL), esc), ph = seta(fh, .34, [.86, .88, .84], esc * .86);
    // brilho da pista feita, somado por cima
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); u = use(P.pista); g.uniform1f(u.larg, 2.3); g.uniform1f(u.halo, 1); g.bindVertexArray(M.pista.v); g.drawElements(g.TRIANGLES, M.pista.n, g.UNSIGNED_SHORT, 0); g.depthMask(true);
    // etiquetas
    const put = (el, q, dy, o) => { const c = [0, 1, 2, 3].map((r) => vp[r] * q[0] + vp[4 + r] * (q[1] + dy) + vp[8 + r] * q[2] + vp[12 + r]), ok = c[3] > 2 && o > .01; el.style.opacity = ok ? o : 0; if (ok) el.style.transform = `translate(${((c[0] / c[3] + 1) / 2 * w).toFixed(1)}px, ${((1 - c[1] / c[3]) / 2 * h).toFixed(1)}px) translate(-50%, ${el === tHer ? 60 : -100}%)`; };
    put(tMe, pm, esc * .8, 1 - fim); put(tHer, ph, 0, (1 - fim) * (1 - ini) * seg(Math.abs(fh - f), .004, .012));
    tG.forEach((el, k) => put(el, at((k + 1) / 4), 2.3, clamp((rt - cMe[k]) / 1.5 + (rt >= TOTAL ? 1 : 0))));
  }

  const alvo = () => { if (reduce) return 1; const r = track.getBoundingClientRect(); return clamp((88 - r.top) / (r.height - h)); };
  function loop(now) {
    if (!on) return;
    const p = alvo(), dt = Math.min(.1, (now - last) / 1000); last = now;
    cur = cur < 0 ? p : cur + (p - cur) * (1 - Math.exp(-7 * dt)); render(cur, now); if (!reduce) raf = requestAnimationFrame(loop);
  }
  size(); panel(alvo(), reduce ? TOTAL : 0);
  addEventListener("resize", () => { size(); if (on) render(Math.max(0, cur), performance.now()); });
  // o monte só é calculado quando a secção está a chegar
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); montar(); if (on) render(alvo(), 0); } }, { rootMargin: "120% 0px" }).observe(track);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(cena);
})();
