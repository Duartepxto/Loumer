/* "Como funciona" em 3D: o telemóvel entra no bolso das calças, o fecho corre, e a pista é cosida
   no tecido enquanto desces. No fim o bolso abre e o telemóvel sai com os tempos.
   O tecido do bolso é uma simulação: tem peso, tensão e bate no telemóvel (ver "física").
   Os ecrãs são capturas da app (shots/gravar), com os dados de exemplo dela.
   WebGL2 sem bibliotecas. O scroll (0 a 1) comanda tudo, para trás e para a frente.
   Medidas: 1 unidade = 10 cm. A boca do bolso fica em y = 0. */
(() => {
  const $ = (q) => document.getElementById(q), track = $("comoPista"), cena = $("cena"), cv = $("bolso3d"), tags = $("bolsoTags");
  const falas = [...cena.querySelectorAll(".fala")], passos = [...$("passos").children], LIM = [0, .30, .64, 1];
  const F = ["#4FC3F7", "#FF8A3D", "#FF5C8A", "#7B8CFF"], T = ["0:47,3", "0:58,2", "1:00,3", "0:52,5"];
  const seg = (p, a, b) => { const k = clamp((p - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  /* ---- texto e botões: funcionam mesmo sem WebGL ---- */
  function textos(p) {
    falas.forEach((f, k) => {
      const inn = k ? seg(p, LIM[k] - .005, LIM[k] + .04) : 1, out = k < 2 ? seg(p, LIM[k + 1] - .045, LIM[k + 1] - .005) : 0, o = inn * (1 - out);
      f.style.opacity = o; f.style.transform = `translateY(${(1 - inn) * 46 - out * 46}px)`; f.style.visibility = o > .01 ? "visible" : "hidden";
    });
    passos.forEach((b, k) => { b.style.setProperty("--p", clamp((p - LIM[k]) / (LIM[k + 1] - LIM[k])).toFixed(3)); b.classList.toggle("on", p >= LIM[k] && (p < LIM[k + 1] || k === 2)); });
  }
  const alvo = () => { const r = track.getBoundingClientRect(), p = clamp((88 - r.top) / (r.height - cena.clientHeight)); return reduce ? (p < .3 ? 0 : p < .7 ? .57 : 1) : p; };
  passos.forEach((b, k) => b.addEventListener("click", () => { const r = track.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 88 + (r.height - cena.clientHeight) * [0, .47, 1][k], behavior: reduce ? "auto" : "smooth" }); }));

  const g = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });

  /* ---- a pista "Linha do Vale", igual à dos dados de exemplo da app ---- */
  const src = document.createElementNS("http://www.w3.org/2000/svg", "path"); src.setAttribute("d", "M674 646C679.5 653 692.3 678.2 707 688C721.7 697.8 751.5 692 762 705C772.5 718 758.5 752.3 770 766C781.5 779.7 822 773.2 831 787C840 800.8 817.8 831.5 824 849C830.2 866.5 864.8 875.2 868 892C871.2 908.8 842 932 843 950C844 968 868.8 991.7 874 1000");
  const L = src.getTotalLength(), N = 400, ESC = 1.30 / 354, CY = -.90, MAPA = 1.5;
  const pts = Array.from({ length: N + 1 }, (_, i) => { const q = src.getPointAtLength(i / N * L); return [(q.x - 780) * ESC, CY - (q.y - 823) * ESC]; });
  // onde acaba cada setor, em fração do comprimento
  const FIMS = [[762, 705], [831, 787], [868, 892], [874, 1000]].map(([x, y]) => { let b = 1e9, k = 0; pts.forEach((q, i) => { const d = Math.hypot(q[0] - (x - 780) * ESC, q[1] - CY + (y - 823) * ESC); if (d < b) { b = d; k = i; } }); return k / N; });
  const setor = (f) => Math.max(0, FIMS.findIndex((x) => f <= x + 1e-6));
  const em = (f) => { const x = clamp(f) * N, i = Math.min(N - 1, Math.floor(x)), k = x - i; return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)]; };

  /* ---- sombreadores ---- */
  const TEL = [.3575, .748, .04]; // meia largura, meia altura e meia espessura do telemóvel
  const COMUM = `#version 300 es
  precision highp float;
  uniform mat4 vp; uniform vec3 eye, luz, tel, brilho, corLuz; uniform float t, zip, vib, rev, pend;
  uniform sampler2D mapa, malha; uniform vec3 fims;
  int setor(float f) { return f <= fims.x ? 0 : f <= fims.y ? 1 : f <= fims.z ? 2 : 3; }
  const vec2 TL = vec2(${TEL[0]}, ${TEL[1]});
  float hs(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
  float cx(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h*h*k*.25; }
  float R(float y) { return 1.16 + .07 * sin(y * .8 + .5); }
  float bolso(vec2 p) { return cx(p - vec2(0, -.92), vec2(.6, .92), .1); }
  // vincos: cristas largas, esticadas na diagonal
  float vinco(vec2 p) { float a = no(p * vec2(1.0, 1.9) + vec2(p.y * .7, 3. + vib * .6)), b = no(p * vec2(2.3, 1.5) + vec2(7., p.x * 1.7 - vib)); a = 2. * a - 1.; b = 2. * b - 1.; return exp(-a * a * 6.) * .046 + exp(-b * b * 9.) * .012; }
  float perna(vec2 p) { float d = bolso(p); return vinco(p) * mix(.12, 1., smoothstep(-.02, .28, d)) - .02 * exp(-d * d * 900.); }
  // altura do tecido simulado, lida com uma curva suave (B-spline) para não se verem os quadrados da malha
  float alt(vec2 p) {
    vec2 n = vec2(textureSize(malha, 0)), x = clamp((p + vec2(.6, 1.84)) / vec2(1.2, 1.84), 0., 1.) * (n - 1.), i = floor(x), f = x - i, g = 1. - f;
    vec2 w0 = g*g*g/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, s0 = w0 + w1, s1 = w2 + w3, a = (i - .5 + w1 / s0) / n, b = (i + 1.5 + w3 / s1) / n;
    return (texture(malha, a).r * s0.x + texture(malha, vec2(b.x, a.y)).r * s1.x) * s0.y + (texture(malha, vec2(a.x, b.y)).r * s0.x + texture(malha, b).r * s1.x) * s1.y;
  }
  float pano(vec2 p) {
    float sd = cx(p - tel.xy, TL, .12), dentro = smoothstep(.45, .15, tel.z) * smoothstep(.87, .6, tel.y), lado = smoothstep(0., .12, -cx(p - vec2(0, -.42), vec2(.6, 1.42), .1));
    float h = alt(p) + vinco(p * 1.2 + 4.) * mix(.40, .10, dentro * smoothstep(.12, -.05, sd)) * lado;
    // linhas de tensão a sair dos cantos do telemóvel
    h += dentro * .006 * sin(abs(p.x) * 30. + p.y * 19.) * smoothstep(.17, .04, abs(sd - .07)) * smoothstep(-.1, -.4, p.y) * lado;
    vec2 m = texture(mapa, (p - vec2(0, ${CY})) / ${MAPA} + .5).rg;
    return h - .007 * exp(-m.r * m.r * 900.) * step(m.g, rev) + .006 * smoothstep(-.092, -.084, p.y);
  }
  vec3 sup(vec2 p, float h) { float r = R(p.y), a = p.x / r; return vec3((r + h) * sin(a), p.y, (r + h) * cos(a) - r); }
  `;
  const LUZ = `
  vec3 tom(vec3 c) { c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(.4545)); }
  float grao(vec2 p) { return (hs(p + fract(t)) - .5) / 160.; }
  float sombraTel(vec3 P) { float dz = tel.z - P.z; vec2 c = tel.xy - luz.xy / luz.z * dz; float s = .02 + dz * .42; return 1. - .82 * smoothstep(.05, .16, dz) * smoothstep(s, -s, cx(P.xy - c, TL, .12)); }
  // um estúdio simples para o vidro e o metal refletirem
  vec3 amb(vec3 r) { vec3 c = mix(vec3(.012, .017, .018), vec3(.07, .085, .10), smoothstep(-.4, .9, r.y)); c += vec3(1., .82, .55) * 1.5 * smoothstep(.72, .97, dot(r, normalize(vec3(-.75, .5, .42)))); c += vec3(.45, .7, .95) * .8 * smoothstep(.85, .97, dot(r, normalize(vec3(.95, .1, .25)))); return c; }
  `;
  const VP = `gl_Position = vp * vec4(P, 1.);`;
  const S = {
    fundo: [`out vec2 v; void main() { v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(v, .9999, 1.); }`,
      `in vec2 v; out vec4 o; uniform float asp, passo; ${LUZ}
      void main() { vec2 p = vec2(v.x * asp, v.y); vec3 c = mix(vec3(.010, .014, .013), vec3(.026, .037, .037), smoothstep(-1., 1., v.y));
        c += vec3(.12, .062, .024) * exp(-dot(p - vec2(-.1, .55), p - vec2(-.1, .55)) * 1.5) * .5;
        for (int i = 0; i < 3; i++) { float k = float(i), x = p.x * (2.6 - k * .7) + passo * (.5 + k * .7) + p.y * .06 + k * 9.; c *= 1. - (.30 + .14 * k) * smoothstep(.56, .72, no(vec2(x, k * 5.))); }
        vec2 q = p * 2.1 + vec2(passo * .8, 0.); vec2 id = floor(q); float r = hs(id); vec2 f = fract(q) - .3 - .4 * vec2(r, hs(id + 7.)); c += vec3(.9, .55, .2) * .035 * step(.62, r) * smoothstep(.17, .12, length(f)) * smoothstep(-.5, .4, v.y);
        o = vec4(tom(c) + grao(gl_FragCoord.xy), 1.); }`],
    pano: [`layout(location=0) in vec3 a; uniform float qual; out vec2 v; out vec3 P;
      void main() { v = a.xy; float h = qual > .5 ? pano(v) : perna(v); P = sup(v, h - a.z); ${VP} }`,
      `in vec2 v; in vec3 P; out vec4 o; uniform float qual, giz; uniform vec3 cores[4]; ${LUZ}
      float H(vec2 p) { return qual > .5 ? pano(p) : perna(p); }
      float meio(vec2 p, vec2 a, vec2 b, float aa) { vec2 d = normalize(b - a); return smoothstep(-aa, aa, d.x * (p.y - a.y) - d.y * (p.x - a.x)); }
      float quadr(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d, float aa) { return meio(p, a, b, aa) * meio(p, b, c, aa) * meio(p, c, d, aa) * meio(p, d, a, aa); }
      void main() {
        float d = bolso(v); if (qual > .5 && d > .004) discard;
        vec3 A = sup(v, H(v)), X = sup(v + vec2(.004, 0), H(v + vec2(.004, 0))) - A, Y = sup(v + vec2(0, .004), H(v + vec2(0, .004))) - A;
        vec3 n = normalize(cross(X, Y)), e = normalize(eye - P), l = luz; bool avesso = qual > .5 && dot(n, e) < 0. && !gl_FrontFacing;
        // sarja elástica muito fina; desaparece ao longe para não cintilar
        vec2 w = vec2(v.x * 820. + v.y * 820., v.y * 1000. - v.x * 260.), fw = fwidth(w); float nit = 1. - smoothstep(.7, 2.4, max(fw.x, fw.y)), fio = sin(w.x) * (.7 + .3 * sin(w.y));
        n = normalize(n + (normalize(X) + normalize(Y)) * cos(w.x) * .11 * nit);
        float corte = v.x - .80 - .10 * sin(v.y * 1.1 + .6), painel = smoothstep(-.004, .004, corte);
        vec3 cor = (qual > .5 ? vec3(.0118, .0140, .0150) : mix(vec3(.0085, .0102, .0110), vec3(.022, .026, .027), painel)) * (.92 + .16 * no(v * vec2(60., 220.))) * (1. + .16 * fio * nit);
        cor *= .88 + .22 * no(v * 5.);
        if (qual < .5) { // costura colada do painel e furos de ventilação
          cor *= 1. - .7 * smoothstep(.012, .0, abs(corte)); vec2 q = vec2(v.x + v.y * .0, v.y) * 26.; q.x += .5 * mod(floor(q.y), 2.); float zona = smoothstep(-.70, -.74, v.x) * smoothstep(-1.5, -1.3, v.y) * smoothstep(.9, .7, v.y);
          float d2 = length(fract(q) - .5), aa = fwidth(q.x) + .02; cor *= 1. - .9 * zona * smoothstep(.17 + aa, .17 - aa, d2);
        } else { vec2 q = (v - vec2(-.42, -1.44)) * vec2(1., -1.) / .0022; q.y -= 0.; float aa = fwidth(q.x) + .5; cor = mix(cor, vec3(.78, .54, .035), max(quadr(q, vec2(34, 8), vec2(54, 8), vec2(42, 70), vec2(22, 76), aa), quadr(q, vec2(46, 76), vec2(94, 70), vec2(88, 92), vec2(30, 92), aa)) * .92); }
        float ao = 1.;
        if (qual < .5) { ao *= 1. - .62 * exp(-max(d, 0.) * 26.); if (d < 0.) ao *= mix(.12, .7, smoothstep(-.10, .04, v.y)); ao *= 1. - .5 * smoothstep(.14, .0, abs(v.y)) * step(abs(v.x), .6); }
        else { ao *= mix(.55, 1., smoothstep(0., .045, -d)); ao *= 1. - .45 * exp(-pow((v.y + .088) * 90., 2.)); }
        float sm = sombraTel(P), nl = dot(n, l), dif = clamp(nl * .85 + .15, 0., 1.), fr = pow(1. - clamp(dot(n, e), 0., 1.), 3.);
        vec3 c = cor * (corLuz * dif * dif * 7.5 * sm + vec3(.26, .34, .40) * (.5 + .5 * n.y) * .9 + vec3(.30, .22, .14) * .3) * ao;
        c += vec3(.06, .09, .11) * fr * smoothstep(-.1, .9, dot(n, normalize(vec3(.9, .25, .1)))) * ao * 1.0;
        c += corLuz * (cor * 2. + .012) * fr * 1.6 * sm * ao; c += corLuz * .020 * pow(clamp(dot(n, normalize(l + e)), 0., 1.), 14.) * sm * ao;
        if (qual > .5) { // a pista: primeiro a giz, depois a linha bordada ilumina o pano à volta
          vec2 m = texture(mapa, (v - vec2(0, ${CY})) / ${MAPA} + .5).rg; float feito = step(m.g, rev); int k = setor(m.g);
          float risco = smoothstep(.0075, .0035, m.r) * (.55 + .45 * no(v * 300.)) * smoothstep(-.2, .3, sin(m.g * 190.)) * giz * (1. - feito); c = mix(c, vec3(.42, .44, .40) * (.35 + dif), risco * .6);
          c *= 1. - .55 * feito * smoothstep(.032, .008, m.r); c += cores[k] * feito * exp(-m.r * 20.) * .010;
          vec3 D = brilho - P; float dd = dot(D, D); c += cores[setor(max(rev, 0.))] * giz * (cor * 7. * clamp(dot(n, normalize(D)), 0., 1.) / (1. + dd * 60.));
          if (avesso) c *= .25;
        }
        o = vec4(tom(c) + grao(gl_FragCoord.xy), 1.); }`],
    // pontos de linha: costuras do bolso e bordado da pista
    ponto: [`layout(location=0) in vec3 a; layout(location=1) in vec4 i; layout(location=2) in vec4 j; layout(location=3) in vec4 c; out vec3 n, P, cor; out vec2 q; out float tr, tam;
      void main() { float ap = c.a < 0. ? 1. : clamp((rev - c.a) / .016, 0., 1.); tr = c.a < 0. ? 0. : 1.; vec2 o = i.xy; bool b = j.w > .5; float h = b ? pano(o) : perna(o), E = .012; vec3 A = sup(o, h);
        vec3 X = normalize(sup(o + vec2(E, 0), b ? pano(o + vec2(E, 0)) : perna(o + vec2(E, 0))) - A), Y = normalize(sup(o + vec2(0, E), b ? pano(o + vec2(0, E)) : perna(o + vec2(0, E))) - A), Z = normalize(cross(X, Y));
        vec2 dir = vec2(cos(i.z), sin(i.z)); vec3 U = normalize(X * dir.x + Y * dir.y), V = cross(Z, U);
        float g = min(1., ap * 6.); vec3 k = a * vec3(i.w * ap, j.x * g, j.x * j.y * g); k.x -= i.w * (1. - ap); P = A + U * k.x + V * k.y + Z * (k.z + j.z) - Z * pow(abs(a.x), 4.) * j.x * 1.5;
        if (ap <= 0.) P = vec3(9e3); n = normalize(U * a.x * .35 + V * a.y + Z * a.z); tam = i.w / j.x; q = a.xy * vec2(tam, 1.); cor = c.rgb; ${VP} }`,
      `in vec3 n, P, cor; in vec2 q; in float tr, tam; out vec4 o; ${LUZ}
      void main() { vec3 N = normalize(n), e = normalize(eye - P); float f = sin(q.x * 4.2 + q.y * 2.6), fino = sin(q.x * 9. + q.y * 21.); float dif = clamp(dot(N, luz) * .75 + .25, 0., 1.), sm = sombraTel(P); vec3 h = normalize(luz + e);
        vec3 c = cor * (.74 + .22 * f + .07 * fino) * (.55 + .45 * smoothstep(1., .75, abs(q.x / max(tam, 1.)))) * (corLuz * dif * 1.7 * sm + vec3(.15, .18, .20)) * smoothstep(-.5, .6, N.z + .3); c += cor * tr * .10 + corLuz * pow(clamp(dot(N, h), 0., 1.), 22.) * .16 * sm; o = vec4(tom(c), 1.); }`],
    // fecho: dentes, cursor e puxador
    fecho: [`layout(location=0) in vec3 a; layout(location=1) in vec3 na; layout(location=2) in vec3 i; out vec3 n, P; out float m;
      void main() { m = i.z; n = na; if (i.z < 1.5) { vec2 o = vec2(i.x, i.z > .5 ? .0 : .021); float cima = i.z > .5 ? 0. : 1.; vec3 A = i.z > .5 ? sup(o, pano(vec2(i.x, -.001)) + .003) : sup(o, perna(o) + .032), B = sup(vec2(i.x, 0.), pano(vec2(i.x, -.001)) + .003);
          if (cima > .5) A.z = mix(A.z, B.z, smoothstep(zip + .02, zip - .08, i.x)); P = A + a * vec3(.0036, .0105, .006); }
        else { vec2 o = vec2(clamp(zip, -.52, .53), .008); vec3 A = sup(o, pano(vec2(o.x, -.001)) + .016); P = i.z < 2.5 ? A + a * vec3(.030, .027, .014) : A + vec3(0, 0, .022) + mat3(cos(pend), sin(pend), 0, -sin(pend), cos(pend), 0, 0, 0, 1) * (vec3(0, -.098, 0) + a * vec3(.009 + .006 * step(a.y, 0.), .082, .006)); } ${VP} }`,
      `in vec3 n, P; in float m; out vec4 o; ${LUZ}
      void main() { vec3 N = normalize(n), e = normalize(eye - P), r = reflect(-e, N); vec3 b = m > 2.5 ? vec3(.80, .56, .04) : vec3(.035, .037, .038); float d = clamp(dot(N, luz), 0., 1.); vec3 c = b * (corLuz * d * 1.5 + .16) + amb(r) * (m > 2.5 ? .12 : .30); o = vec4(tom(c * (.35 + .65 * sombraTel(P))), 1.); }`],
    // telemóvel, e os cartões dos setores que saem do ecrã
    tel: [`layout(location=0) in vec3 a; layout(location=1) in vec3 na; uniform mat4 M; uniform vec4 pos; out vec3 n, P, q;
      void main() { q = vec3(a.xy + pos.xy, a.z * pos.w + pos.z); n = mat3(M) * na; P = (M * vec4(q, 1.)).xyz; ${VP} }`,
      `in vec3 n, P, q; out vec4 o; uniform sampler2D ecra;  ${LUZ}
      const vec2 E = vec2(.3375, .728);
      void main() { vec3 N = normalize(n), e = normalize(eye - P), r = reflect(-e, N); float fr = .035 + .6 * pow(1. - clamp(dot(N, e), 0., 1.), 5.); vec3 c;
        float bolsoS = P.z < .35 ? mix(.10, 1., smoothstep(-.03, .09, P.y)) : 1.;
        vec2 uv = q.xy / E * .5 + .5; uv.y = 1. - uv.y; vec3 im = texture(ecra, uv).rgb;
        if (q.z > .0385) { float d = cx(q.xy, E, .105); vec3 re = amb(r) * fr; vec3 bz = tom(vec3(.002) + re * 1.6) * bolsoS;
          o = vec4(mix(bz, im * mix(.5, 1., bolsoS) + pow(re, vec3(.55)) * .32 * bolsoS, smoothstep(.0015, -.0015, d)) + grao(gl_FragCoord.xy), 1.); return; }
        float an = smoothstep(.004, .002, abs(abs(q.y) - .56)); c = vec3(.055, .060, .058) * (corLuz * clamp(dot(N, luz), 0., 1.) * 1.6 + .25) + amb(r) * .62 * (.9 + .1 * no(q.yz * vec2(900., 30.))); c *= 1. - .6 * an; o = vec4(tom(c * bolsoS), 1.); }`],
    // agulha e a linha que ela puxa
    agulha: [`layout(location=0) in vec3 a; layout(location=1) in float i; uniform vec3 ponta, cauda, fimL; out vec3 n, P; out float m, u;
      vec3 fio(float s) { vec3 c = mix(cauda, fimL, .5) + vec3(-.10, .05, .16); return mix(mix(cauda, c, s), mix(c, fimL, s), s); }
      void main() { m = i; vec3 A, B; float ra; if (i < 0.) { A = ponta; B = cauda; ra = mix(.0012, .0092, smoothstep(-1., -.1, a.x)); } else { A = fio(i / 22.); B = fio((i + 1.15) / 22.); ra = .0052; }
        vec3 U = normalize(B - A), V = normalize(cross(U, vec3(.3, .2, 1.))), W = cross(U, V); u = a.x; P = mix(A, B, a.x * .5 + .5) + (V * a.y + W * a.z) * ra; n = V * a.y + W * a.z + U * a.x * .1; ${VP} }`,
      `in vec3 n, P; in float m, u; out vec4 o; uniform vec3 cor; ${LUZ}
      void main() { vec3 N = normalize(n), e = normalize(eye - P), r = reflect(-e, N); float d = clamp(dot(N, luz) * .7 + .3, 0., 1.); if (m < 0.) { vec3 c = vec3(.30, .31, .32) * (corLuz * d + .15) + amb(r) * 1.3; c *= 1. - .85 * step(.86, u) * step(u, .95) * step(.3, abs(N.z)); o = vec4(tom(c), 1.); } else o = vec4(tom(cor * (corLuz * d * 1.7 + .2)), 1.); }`],
    // clarão do ponto do GPS
    halo: [`layout(location=0) in vec3 a; uniform vec3 cam[2]; uniform float raio; out vec2 v; void main() { v = a.xy; vec3 P = brilho + (cam[0] * v.x + cam[1] * v.y) * raio; ${VP} }`,
      `in vec2 v; out vec4 o; uniform vec3 cor; uniform float forca; void main() { float d = length(v), w = fract(t * .7), k = exp(-d * d * 26.) * .55 + 0. + smoothstep(.035, 0., abs(d - .16 - w * .7)) * (1. - w) * .6; vec3 c = cor; o = vec4(pow(c, vec3(.4545)) * k * forca, 0.); }`],
  };

  let P = null, M = null, texEcra, papel, on = false, raf = 0, cur = -1, last = 0, W = 0, H = 0, wide = true, quali = 1, lento = 0, mx = 0, my = 0, sx = 0, sy = 0, passo = 0, tG = [], partida;
  const _ = 0; let texMalha, NB = 1, pAnt = -1;

  /* ---- peças ---- */
  function malha(attrs, idx) {
    const v = g.createVertexArray(); g.bindVertexArray(v);
    attrs.forEach(([loc, n, dados, div]) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(dados), g.STATIC_DRAW); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, n, g.FLOAT, false, 0, 0); if (div) g.vertexAttribDivisor(loc, 1); });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), g.STATIC_DRAW); g.bindVertexArray(null);
    const ins = attrs.find((a) => a[3]); return { v, n: idx.length, i: ins ? ins[2].length / ins[1] : 0 };
  }
  const desenha = (m) => { g.bindVertexArray(m.v); m.i ? g.drawElementsInstanced(g.TRIANGLES, m.n, g.UNSIGNED_INT, 0, m.i) : g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_INT, 0); };
  function grelha(xs, ys) { // ys: [y, quanto a bainha dobra para dentro]
    const a = [], idx = [], c = xs.length; ys.forEach(([y, d]) => xs.forEach((x) => a.push(x, y, d)));
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < c - 1; i++) { const k = j * c + i; idx.push(k, k + 1, k + c, k + 1, k + c + 1, k + c); }
    return malha([[0, 3, a]], idx);
  }
  const passosDe = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  // placa de cantos redondos com a aresta arredondada
  function placa(hw, hh, r, bis) {
    const o = [], K = 14; [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([sx, sy, a0]) => { for (let k = 0; k <= K; k++) { const a = (a0 + 90 * k / K) * Math.PI / 180; o.push([sx * (hw - r), sy * (hh - r), Math.cos(a), Math.sin(a)]); } });
    const perf = [[bis, .04, 90], [bis * .45, .037, 62], [bis * .1, .030, 28], [0, .02, 0], [0, -.02, 0], [bis * .1, -.030, -28], [bis * .45, -.037, -62], [bis, -.04, -90]], v = [], n = [], idx = [], c = o.length;
    perf.forEach(([d, z, an]) => { const q = an * Math.PI / 180; o.forEach(([x, y, ux, uy]) => { v.push(x + ux * (r - d), y + uy * (r - d), z); n.push(ux * Math.cos(q), uy * Math.cos(q), Math.sin(q)); }); });
    for (let j = 0; j < perf.length - 1; j++) for (let i = 0; i < c; i++) { const a = j * c + i, b = j * c + (i + 1) % c; idx.push(a, a + c, b, b, a + c, b + c); }
    [0, perf.length - 1].forEach((j) => { const z = j ? -1 : 1, base = v.length / 3; v.push(0, 0, z * .04); n.push(0, 0, z); for (let i = 0; i < c; i++) idx.push(base, j * c + i, j * c + (i + 1) % c); });
    return malha([[0, 3, v], [1, 3, n]], idx);
  }
  function montar() {
    if (!g) return;
    P = {}; for (const k in S) {
      const p = g.createProgram(); [g.VERTEX_SHADER, g.FRAGMENT_SHADER].forEach((tp, i) => { const s = g.createShader(tp); g.shaderSource(s, COMUM + S[k][i]); g.compileShader(s); g.attachShader(p, s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(k, g.getShaderInfoLog(s)); });
      g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const nm = g.getActiveUniform(p, i).name; u[nm.replace("[0]", "")] = g.getUniformLocation(p, nm); } P[k] = { p, u };
    }
    // mapa do bordado: em cada ponto do pano, a distância à pista e a que altura da pista está
    const n = 224, poucos = pts.filter((_, i) => i % 4 === 0);
    const fd = new Float32Array(n * n * 2);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = ((x + .5) / n - .5) * MAPA, Y = ((y + .5) / n - .5) * MAPA + CY; let b = 9, q = 0;
      for (let k = 0; k < poucos.length - 1; k++) { const [ax, ay] = poucos[k], ex = poucos[k + 1][0] - ax, ey = poucos[k + 1][1] - ay, u = clamp(((X - ax) * ex + (Y - ay) * ey) / (ex * ex + ey * ey)), dx = X - ax - ex * u, dy = Y - ay - ey * u, dd = dx * dx + dy * dy; if (dd < b) { b = dd; q = (k + u) / (poucos.length - 1); } }
      fd[(y * n + x) * 2] = Math.sqrt(b); fd[(y * n + x) * 2 + 1] = q;
    }
    const mt = g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, mt); g.texImage2D(g.TEXTURE_2D, 0, g.RG16F, n, n, 0, g.RG, g.FLOAT, fd);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b));
    texMalha = g.createTexture(); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, texMalha);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b));
    // costuras e bordado
    const inst = [], par = [], cor = [], linha = rgb("#59605c"), viva = rgb("#E4BE22"), poe = (x, y, a, c, l, r, alto, z, bolso, t = -1) => { inst.push(x, y, a, l); par.push(r, alto, z, bolso); cor.push(...c, t); };
    [.035, .068].forEach((m) => { // à volta do bolso
      const lx = .6 - m, by = -1.84 + m, r = .1, cam = []; for (let y = -.115; y > by + r; y -= .001) cam.push([-lx, y]); for (let a = 180; a <= 270; a++) cam.push([-lx + r + Math.cos(a * Math.PI / 180) * r, by + r + Math.sin(a * Math.PI / 180) * r]); for (let x = -lx + r; x < lx - r; x += .001) cam.push([x, by]); for (let a = 270; a <= 360; a++) cam.push([lx - r + Math.cos(a * Math.PI / 180) * r, by + r + Math.sin(a * Math.PI / 180) * r]); for (let y = by + r; y < -.115; y += .001) cam.push([lx, y]);
      let s = 0, prox = 0; for (let i = 1; i < cam.length; i++) { const dx = cam[i][0] - cam[i - 1][0], dy = cam[i][1] - cam[i - 1][1]; s += Math.hypot(dx, dy); if (s >= prox) { poe(...cam[i], Math.atan2(dy, dx), linha, .0125, .0042, .8, .001, 1); prox += .034; } } });
    for (let x = -.56; x < .57; x += .034) poe(x, -.075, 0, viva, .0125, .0042, .8, .001, 1);
    [-.022, .022].forEach((m) => { for (let y = -4; y < 2.6; y += .034) poe(.80 + .10 * Math.sin(y * 1.1 + .6) + m, y, Math.PI / 2 - .11 * Math.cos(y * 1.1 + .6), linha, .0125, .0040, .8, .001, 0); });
    // a pista: pontos de linha grossa, um a um, com pequenas irregularidades como numa costura a sério
    const alea = (i) => (Math.sin(i * 127.1) * 43758.5) % 1, COMP = pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0); NB = Math.round(COMP / .043);
    for (let i = 0; i < NB; i++) { const f = (i + .5) / NB, a = em(f - .42 / NB), b = em(f + .42 / NB), q = em(f); poe(q[0] + alea(i) * .0014, q[1] + alea(i + 9) * .0014, Math.atan2(b[1] - a[1], b[0] - a[0]) + alea(i + 5) * .05, rgb(F[setor(f)]), .0195 + alea(i + 3) * .0012, .0078, .95, .0035, 1, i / NB); }
    // no fim de cada setor, um remate como os que reforçam os bolsos
    [0, ...FIMS].forEach((f, k) => { const q = em(f), a = em(f - .01), b = em(f + .01), w = Math.atan2(b[1] - a[1], b[0] - a[0]), c = k ? rgb(F[k - 1]) : rgb("#EEF0E8"); for (let m = -3; m <= 3; m++) poe(q[0] + Math.cos(w) * m * .0066, q[1] + Math.sin(w) * m * .0066, w + Math.PI / 2 + alea(m + 40) * .06, c, .030 + alea(m + k * 9) * .002, .0043, 1, .0125, 1, Math.max(0, f - .022 + (m + 4) * .0004)); });
    const ev = [], ei = [], A = 8, B = 5; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, b = j / B * Math.PI; ev.push(-Math.cos(b), Math.sin(b) ** .6 * Math.cos(a), Math.sin(b) ** .6 * Math.sin(a)); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; ei.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
    // agulha e linha solta: uma corrente de cápsulas
    
    const kv = [], kn = [], ki = []; [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((m) => { const u = [m[1], m[2], m[0]], w = [m[2], m[0], m[1]], b = kv.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => { kv.push(...m.map((x, i) => x + u[i] * a + w[i] * c)); kn.push(...m); }); ki.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const dentes = []; for (let i = 0; i <= 148; i++) dentes.push(-.555 + i * .0075, 0, i % 2); dentes.push(0, 0, 2, 0, 0, 3);
    M = {
      perna: grelha(passosDe(-1.75, 1.75, 150), passosDe(-4.2, 2.8, 210).map((y) => [y, 0])),
      bolso: grelha(passosDe(-.61, .61, 130), [...passosDe(-1.85, -.16, 150).map((y) => [y, 0]), ...passosDe(-.15, 0, 26).map((y) => [y, 0]), [0, .012], [-.012, .022], [-.09, .024]]),
      pontos: malha([[0, 3, ev], [1, 4, inst, 1], [2, 4, par, 1], [3, 4, cor, 1]], ei), fecho: malha([[0, 3, kv], [1, 3, kn], [2, 3, dentes, 1]], ki),
      tel: placa(...TEL.slice(0, 2), .125, .017), botao: placa(.006, .06, .005, .003), quad: malha([[0, 3, [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]]], [0, 1, 2, 0, 2, 3]), agulha: malha([[0, 3, ev], [1, 1, [-1, ...Array.from({ length: 22 }, (_, i) => i)], 1]], ei), tela: malha([[0, 1, [0, 0, 0]]], [0, 1, 2]),
    };
    const c = document.createElement("canvas"); c.width = 720; c.height = 1565; papel = c.getContext("2d");
    texEcra = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, texEcra); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    const af = g.getExtension("EXT_texture_filter_anisotropic"); if (af) g.texParameterf(g.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    fotos();
    tG = F.map((c, k) => { const s = document.createElement("span"); s.className = "tag porta"; s.style.setProperty("--c", c); s.innerHTML = `<b>S${k + 1}</b>${T[k]}`; tags.appendChild(s); return s; });
  }

  /* ---- ecrã do telemóvel: capturas da app numa folha 2D, que só se redesenha quando muda ---- */
  const FOTOS = {}, ALT = 1565; let chave = "";
  const fotos = () => ["pronto", "a-gravar", "a-gravar-2", "fim", "feita", "volta", "barra"].forEach((n) => { const im = new Image(); im.onload = () => { FOTOS[n] = im; chave = ""; }; im.src = `shots/gravar/${n}.webp`; });
  function ecra(e) {
    const k = Object.values(e).map((x) => x.toFixed(3)).join(); if (k === chave) return; chave = k;
    const x = papel, w = 720, SA = 'Inter, "SF Pro Text", -apple-system, "Segoe UI", system-ui, sans-serif';
    const txt = (s, X, Y, f, c, al = "left") => { x.font = f; x.fillStyle = c; x.textAlign = al; x.fillText(s, X, Y); }, cx = (X, Y, a, b, r, c) => { x.beginPath(); x.roundRect(X, Y, a, b, r); x.fillStyle = c; x.fill(); };
    const foto = (n, o, y = 0) => { if (o <= 0 || !FOTOS[n]) return; x.globalAlpha = o; x.drawImage(FOTOS[n], 0, y); x.globalAlpha = 1; };
    const dedo = (X, Y, o) => { if (o <= 0) return; x.globalAlpha = o; x.beginPath(); x.arc(X, Y, 78 - 24 * o, 0, 7); x.fillStyle = "rgba(255,255,255,.45)"; x.fill(); x.lineWidth = 5; x.strokeStyle = "#fff"; x.stroke(); x.globalAlpha = 1; };
    x.globalAlpha = 1; x.fillStyle = "#0A0E0B"; x.fillRect(0, 0, w, ALT);
    if (e.fim < 1) {
      foto("pronto", 1); dedo(360, 1218, e.toque * (1 - e.grava)); foto("a-gravar", e.grava); foto("a-gravar-2", e.conta);
      if (e.bloq > 0) { // ecrã bloqueado, com o aviso que a app põe enquanto grava
        x.globalAlpha = e.bloq; x.fillStyle = "#040605"; x.fillRect(0, 0, w, ALT); txt("15:20", 360, 440, `600 186px ${SA}`, "#EEF0E8", "center");
        cx(40, 540, 640, 178, 46, "#1b211d"); cx(66, 574, 108, 108, 28, "#0B0F0C"); x.save(); x.translate(76, 582); x.scale(.88, .88); x.fillStyle = "#F2D13A"; x.fill(new Path2D("M34 8H54L42 70 22 76ZM46 76 94 70 88 92H30Z")); x.restore();
        txt("Loumer está a gravar", 200, 620, `650 35px ${SA}`, "#EEF0E8"); txt("A tua descida está a ser registada.", 200, 668, `400 27px ${SA}`, "#A4AEA5"); x.globalAlpha = 1;
      }
    }
    foto("fim", e.fim * (e.feita < 1)); dedo(530, 1427, e.termina * (1 - e.feita)); foto("feita", e.feita * (e.volta < 1));
    if (e.volta > 0) { foto("volta", e.volta, -Math.round(e.rola * 640)); if (FOTOS.barra) { const g0 = x.createLinearGradient(0, 1300, 0, 1500); g0.addColorStop(0, "rgba(10,14,11,0)"); g0.addColorStop(1, "#0A0E0B"); x.globalAlpha = e.volta; x.fillStyle = g0; x.fillRect(0, 1300, w, 265); x.save(); x.beginPath(); x.roundRect(28, 1376, 664, 116, 58); x.clip(); x.drawImage(FOTOS.barra, 0, 1370); x.restore(); x.globalAlpha = 1; } }
    if (e.rola > 0) { const g1 = x.createLinearGradient(0, 60, 0, 170); g1.addColorStop(0, "#0A0E0B"); g1.addColorStop(1, "rgba(10,14,11,0)"); x.globalAlpha = clamp(e.rola * 4); x.fillStyle = g1; x.fillRect(0, 0, w, 170); x.globalAlpha = 1; }
    // barra de estado, ilha da câmara e barra de baixo
    txt("15:20", 128, 82, `600 34px ${SA}`, "#fff", "center"); [10, 16, 22, 28].forEach((a, i) => cx(556 + i * 10, 84 - a, 6, a, 2, "#fff")); x.lineWidth = 3; x.strokeStyle = "rgba(255,255,255,.5)"; x.beginPath(); x.roundRect(614, 58, 48, 25, 8); x.stroke(); cx(618, 62, 34, 17, 4, "#fff");
    cx(254, 38, 212, 64, 32, "#000"); x.beginPath(); x.arc(434, 70, 14, 0, 7); x.fillStyle = "#0c1424"; x.fill(); x.beginPath(); x.arc(430, 66, 4, 0, 7); x.fillStyle = "#4b5f86"; x.fill(); cx(241, 1538, 238, 9, 5, "rgba(255,255,255,.75)");
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, texEcra); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel.canvas); g.generateMipmap(g.TEXTURE_2D);
  }

  /* ---- física: o pano do bolso é uma membrana presa aos lados e em baixo ----
     Cada nó tem altura e velocidade. Puxam-no os vizinhos (tensão), a folga e os solavancos; o telemóvel e a perna empurram-no.
     A boca só fica solta onde o fecho está aberto. */
  const NX = 44, NY = 66, DX = 1.2 / (NX - 1), DY = 1.84 / (NY - 1), alturas = new Float32Array(NX * NY).fill(.02), veloc = new Float32Array(NX * NY), preso = new Uint8Array(NX * NY), DT = 1 / 240;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = Math.abs(-.6 + i * DX), y = Math.abs(-1.84 + j * DY + .92), qx = x - .5, qy = (j < NY / 2 ? y : 0) - .82; preso[j * NX + i] = i < 1 || i > NX - 2 || j < 1 || Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) > .095 ? 1 : 0; }
  const fisico = { y: .7, vy: 0, z: .52, pend: 0, vp: 0, zip: 0, resto: 0 };
  function passoPano(zip, ty, tz, golpe) {
    const T = 5.5 / (DX * DX), fren = Math.exp(-4.2 * DT);
    for (let j = 1; j < NY; j++) { const y = -1.84 + j * DY, topo = j === NY - 1; for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i; if (preso[k]) { alturas[k] = .006; continue; } const x = -.6 + i * DX, solto = clamp((x - zip) / .14), h = alturas[k];
      if (topo && solto <= 0) { alturas[k] += (.022 - h) * .12; veloc[k] = 0; continue; }
      const cima = topo ? alturas[k - NX] : alturas[k + NX], lap = alturas[k - 1] + alturas[k + 1] + cima + alturas[k - NX] - 4 * h;
      let a = T * lap + 1.1 + .9 * clamp(-y / 1.6) + golpe * (.6 + clamp(-y)); a += solto * 95 * Math.exp(y / .10) * (1 - (x / .6) ** 4) - Math.max(0, h - .16) * 500 * solto;
      veloc[k] = (veloc[k] + a * DT) * fren;
    } }
    const r1 = .12;
    for (let j = 1; j < NY; j++) { const y = -1.84 + j * DY, ry = 1.16 + .07 * Math.sin(y * .8 + .5); for (let i = 1; i < NX - 1; i++) {
      const k = j * NX + i; if (preso[k]) continue; let h = alturas[k] + veloc[k] * DT; const x = -.6 + i * DX;
      const qx = Math.abs(x) - .3575 + r1, qy = Math.abs(y - ty) - .748 + r1, sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r1;
      let min = .014; if (sd < .12 && tz < .3) min = Math.max(min, tz + .06 - (ry * Math.cos(x / ry) - ry) - Math.max(0, sd) * 1.1);
      if (h < min) { h = Math.min(min, h + .006); if (veloc[k] < 0) veloc[k] *= -.12; else veloc[k] = Math.min(veloc[k], 1); } alturas[k] = h;
    } }
  }
  const altEm = (x, y) => { const a = clamp((x + .6) / DX, 0, NX - 1.001), b = clamp((y + 1.84) / DY, 0, NY - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * NX + i; return mix(mix(alturas[q], alturas[q + 1], u), mix(alturas[q + NX], alturas[q + NX + 1], u), v); };

  /* ---- contas de câmara ---- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const roda = (x, y, z) => { const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]; return [c * e + d * b * f, a * f, -d * e + c * b * f, 0, -c * f + d * b * e, a * e, d * f + c * b * e, 0, d * a, -b, c * a, 0, 0, 0, 0, 1]; };
  const noPano = ([x, y], h = 0) => { const r = 1.16 + .07 * Math.sin(y * .8 + .5), z = altEm(x, y) + h; return [(r + z) * Math.sin(x / r), y, (r + z) * Math.cos(x / r) - r]; };

  function render(p, now, dt) {
    textos(p); if (!P) return;
    const time = reduce ? 0 : now / 1000;
    // 1: gravar e guardar · 2: descer · 3: tirar
    const levanta = seg(p, .125, .17), desce = seg(p, .17, .255), fecha = seg(p, .255, .30), perto = seg(p, .295, .37) * (1 - seg(p, .60, .675)), rev = clamp((p - .335) / .255), abre = seg(p, .635, .68), sobe = seg(p, .675, .755), mostra = seg(p, .745, .80);
    const dentro = desce * (1 - sobe), fora = p < .5 ? 1 - levanta : mostra;
    const andar = seg(p, .29, .36) * (1 - seg(p, .58, .64)), vib = andar * (Math.sin(time * 9.1) + Math.sin(time * 14.3 + 1)) * .5;
    const zip = mix(-.62, .60, fecha * (1 - abre)); passo += dt * (.02 + andar * 1.7);
    // telemóvel: segue o alvo com uma mola, por isso assenta no fundo do bolso com um pequeno salto
    const flut = reduce ? 0 : Math.sin(time * 1.1) * .012 * fora, alvoY = mix(mix(.70, .90, 1 - fora), -.90, dentro) + flut, tz = mix(.078, .52, fora);
    const salto = reduce || pAnt < 0 || Math.abs(p - pAnt) > .06; pAnt = p; fisico.resto = Math.min(.05, fisico.resto + dt);
    const passos_ = salto ? 260 : Math.floor(fisico.resto / DT); fisico.resto = salto ? 0 : fisico.resto - passos_ * DT; if (salto) { fisico.y = alvoY; fisico.vy = 0; }
    const vz = (zip - fisico.zip) / Math.max(dt, .004); fisico.zip = zip;
    for (let i = 0; i < passos_; i++) {
      const solav = andar * (Math.sin(time * 31 + i * .13) * 9 + Math.sin(time * 17.7) * 7);
      if (!salto) { fisico.vy += ((alvoY - fisico.y) * 420 - fisico.vy * 26 + solav * .8) * DT; fisico.y += fisico.vy * DT; if (dentro > .5 && fisico.y < -.925) { fisico.y = -.925; fisico.vy *= -.35; } }
      fisico.vp += (-fisico.pend * 130 - fisico.vp * 5 - vz * 5 + solav * 1.6) * DT; fisico.pend = clamp(fisico.pend + fisico.vp * DT, -1.1, 1.1);
      passoPano(zip, fisico.y, tz, reduce ? 0 : solav * .35);
    }
    g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, texMalha); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, NX, NY, 0, g.RED, g.FLOAT, alturas);
    const ty = fisico.y, giro = mostra * (1 - seg(p, .78, .88)), rx = fora * (-.05 - sy * .10), ry = fora * (mix(.34, .24, p > .5 ? 1 : seg(p, 0, .12)) + giro * .4 + sx * .28 + (reduce ? 0 : Math.sin(time * .7) * .03)), rz = fora * -.035 + clamp(fisico.vy * .012, -.03, .03) * (1 - dentro);
    const Mt = roda(rx, ry, rz); Mt[13] = ty; Mt[14] = tz;
    // câmara
    const hd = em(rev), hdS = [hd[0] * .55, mix(CY, hd[1], .8)], bai = seg(p, .165, .27) * (1 - seg(p, .68, .775));
    const D0 = wide ? 3.95 : 1.52 / (.4987 * Math.min(.66, (H - 270) / H) ), dist = mix(D0 * mix(1, 1.04, bai), wide ? 1.95 : 2.5, perto);
    const tg = [mix(0, hdS[0], perto), mix(mix(.60, -.70, bai), hdS[1], perto), mix(.25 * (1 - bai), .06, perto)];
    const yaw = mix(mix(.10, -.16, bai), mix(-.62, .50, seg(rev, .05, .95)), perto) + sx * .10 * (1 - fora * .6), pit = mix(mix(.02, .10, bai), .52, perto) - sy * .06, rol = mix(0, mix(.10, -.10, rev), perto) + vib * .004;
    const eye = [tg[0] + Math.sin(yaw) * Math.cos(pit) * dist, tg[1] + Math.sin(pit) * dist + vib * .006, tg[2] + Math.cos(yaw) * Math.cos(pit) * dist];
    const f = nrm(tg.map((x, i) => x - eye[i])), r0 = nrm(cruz(f, [Math.sin(rol), Math.cos(rol), 0])), up = cruz(r0, f), V = [r0[0], up[0], -f[0], 0, r0[1], up[1], -f[1], 0, r0[2], up[2], -f[2], 0, -dot(r0, eye), -dot(up, eye), dot(f, eye), 1];
    const fv = 1 / Math.tan(14 * Math.PI / 180), nr = .2, fr = 12, ox = wide ? mix(.44, .34, perto) : 0, oy = wide ? 0 : -.17;
    const vp = mul([fv * H / W, 0, 0, 0, 0, fv, 0, 0, -ox, -oy, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0], V);
    // ecrã
    ecra({ toque: seg(p, .03, .055), grava: seg(p, .06, .078), conta: seg(p, .105, .108), bloq: seg(p, .135, .155), fim: seg(p, .715, .735), termina: seg(p, .805, .825), feita: seg(p, .835, .85), volta: seg(p, .885, .90), rola: seg(p, .925, .985) });

    const luz = nrm([mix(-.55, -.75, perto), mix(.62, .42, perto), mix(.62, .46, perto)]), bri = noPano(hd, .012), cores = F.flatMap(rgb), corAgora = rgb(F[setor(rev)]), giz = seg(p, .305, .345) * (1 - seg(p, .605, .64));
    const use = (o) => { const u = o.u; g.useProgram(o.p); g.uniformMatrix4fv(u.vp, false, vp); g.uniform3fv(u.eye, eye); g.uniform3fv(u.luz, luz); g.uniform3f(u.tel, 0, ty, tz); g.uniform3fv(u.brilho, bri); g.uniform3f(u.corLuz, 1.0, .92, .80); g.uniform1f(u.t, time); g.uniform1f(u.zip, zip); g.uniform1f(u.vib, vib * .05); g.uniform1f(u.rev, rev > 0 ? rev : -1); g.uniform1i(u.mapa, 1); g.uniform1i(u.ecra, 0); g.uniform1i(u.malha, 2); g.uniform1f(u.pend, fisico.pend); g.uniform3f(u.fims, FIMS[0], FIMS[1], FIMS[2]); return u; };
    g.viewport(0, 0, cv.width, cv.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.depthMask(true);
    let u = use(P.tel); g.uniformMatrix4fv(u.M, false, Mt); g.uniform4f(u.pos, 0, 0, 0, 1); desenha(M.tel);
    [[-1, .41, .55], [-1, .27, 1], [-1, .13, 1], [1, .20, 1.5]].forEach(([s, y]) => { g.uniform4f(u.pos, s * .358, y, 0, .45); desenha(M.botao); });
    u = use(P.pano); g.uniform1f(u.giz, giz); g.uniform3fv(u.cores, cores); g.uniform1f(u.qual, 1); desenha(M.bolso); use(P.fecho); desenha(M.fecho); use(P.ponto); desenha(M.pontos); u = use(P.pano); g.uniform1f(u.qual, 0); desenha(M.perna);
    u = use(P.fundo); g.uniform1f(u.asp, W / H); g.uniform1f(u.passo, passo); g.bindVertexArray(M.tela.v); g.drawArrays(g.TRIANGLES, 0, 3);
    if (giz > .5 && rev < 1) { // a agulha sobe e desce a cada ponto
      const x = rev * NB, fr = x - Math.floor(x), so = Math.sin(fr * Math.PI), q = noPano(em(rev), mix(-.03, .035, so)), a = em(rev - .02), b = em(rev + .02), w = Math.atan2(b[1] - a[1], b[0] - a[0]), cd = [q[0] - .19 - Math.cos(w) * .03, q[1] + .13, q[2] + .17];
      u = use(P.agulha); g.uniform3fv(u.ponta, q); g.uniform3fv(u.cauda, cd); g.uniform3fv(u.fimL, noPano(em(Math.floor(x) / NB), .004)); g.uniform3fv(u.cor, corAgora); desenha(M.agulha);
    }
    if (giz > .01) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); g.disable(g.DEPTH_TEST); u = use(P.halo); g.uniform3fv(u.cam, [...r0, ...up]); g.uniform1f(u.raio, .11); g.uniform3fv(u.cor, corAgora); g.uniform1f(u.forca, giz * .8); desenha(M.quad); g.depthMask(true); }
    // tempos de cada setor, junto ao ponto onde o setor acaba
    tG.forEach((el, k) => { const o = giz * clamp((rev - FIMS[k] + .008) * 40), q = noPano(em(FIMS[k]), .06), m = [0, 1, 3].map((r) => vp[r] * q[0] + vp[4 + r] * q[1] + vp[8 + r] * q[2] + vp[12 + r]), x = (m[0] / m[2] + 1) / 2 * W, y = (1 - m[1] / m[2]) / 2 * H; el.style.opacity = o; if (o > 0) el.style.transform = `translate(${Math.min(x + 40, W - 112).toFixed(1)}px, ${(y - 15).toFixed(1)}px) scale(${1 + .25 * Math.sin(Math.PI * clamp((rev - FIMS[k]) * 22))})`; });
  }

  function size() { W = cena.clientWidth; H = cena.clientHeight; wide = innerWidth > 860; const d = Math.min(devicePixelRatio || 1, 1.5) * quali; cv.width = W * d; cv.height = H * d; }
  function loop(now) {
    if (!on) return;
    const bruto = (now - last) / 1000, dt = Math.min(.1, bruto), p = alvo(); last = now;
    // se o aparelho não aguenta, baixa a resolução em vez de engasgar
    lento = clamp(lento + (bruto > .024 && bruto < .2 ? 1 : -1.5), 0, 40); if (lento >= 40 && quali > .5) { quali *= .8; lento = 0; size(); }
    sx += (mx - sx) * (1 - Math.exp(-4 * dt)); sy += (my - sy) * (1 - Math.exp(-4 * dt));
    cur = cur < 0 || reduce ? p : cur + (p - cur) * (1 - Math.exp(-7 * dt)); render(cur, now, dt); raf = requestAnimationFrame(loop);
  }
  if (!reduce) addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
  if (!g) { const im = new Image(); im.src = "shots/track-ios.webp"; im.alt = ""; im.className = "sem3d"; cena.prepend(im); }
  size(); textos(alvo());
  addEventListener("resize", () => { size(); if (on) render(Math.max(0, cur), performance.now(), 0); });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); montar(); } }, { rootMargin: "120% 0px" }).observe(track);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(cena);
})();
