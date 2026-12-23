/* Código partilhado por todas as páginas do site */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* Barra de cima ganha vidro depois de sair do topo */
const nav = document.getElementById("nav");
addEventListener("scroll", () => nav.classList.toggle("on", scrollY > 30), { passive: true });

/* Entradas suaves quando os blocos aparecem */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .18 });
document.querySelectorAll(".reveal, #marksCard, #final, #h1").forEach((el) => io.observe(el));

/* Peças do telemóvel: iguais em todos, por isso ficam escritas uma só vez.
   Na meteorologia não há relógio, porque o céu muda entre dia e noite. */
document.querySelectorAll(".phone").forEach((p) => p.insertAdjacentHTML("beforeend", `<span class="hw" aria-hidden="true"><i class="key e acao"></i><i class="key e mais"></i><i class="key e menos"></i><i class="key d lado"></i><i class="camctl"></i><i class="ant a"></i><i class="ant b"></i><i class="ant c"></i><i class="ant f"></i><span class="glass"><i class="glare"></i></span><span class="bar-st">${p.id === "skyPhone" ? "" : "15:20"}<svg viewBox="0 0 66 12" fill="currentColor"><rect y="7.5" width="3" height="4" rx=".8"/><rect x="4.6" y="5.2" width="3" height="6.3" rx=".8"/><rect x="9.2" y="2.8" width="3" height="8.7" rx=".8"/><rect x="13.8" y=".5" width="3" height="11" rx=".8"/><path d="M21 4a10.500 10.500 0 0 1 14.500 0L33.900 5.700a8.200 8.200 0 0 0-11.300 0zM23.800 6.900a6.400 6.400 0 0 1 8.900 0L31 8.600a4 4 0 0 0-5.500 0zM28.250 11.500 26.400 9.600a2.600 2.600 0 0 1 3.700 0z"/><rect x="40.500" y=".9" width="21.500" height="10.600" rx="3.300" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="42" y="2.400" width="16" height="7.600" rx="2"/><path d="M63.400 4.400c1.500.6 1.500 3 0 3.600z" opacity=".45"/></svg></span><i class="ilha"></i><i class="casa"></i></span>`));

/* Fundo de pontos: a malha é fixa e cada ponto cresce ou encolhe com um relevo que se move devagar.
   Uma luz amarela atravessa a malha e o rato acende os pontos à volta. */
function dots(cv, dim = 1) {
  const g = cv.getContext("webgl", { alpha: true, antialias: false });
  if (!g) return; // sem WebGL fica só o fundo escuro
  const make = (type, src) => { const x = g.createShader(type); g.shaderSource(x, src); g.compileShader(x); return x; };
  const prog = g.createProgram();
  g.attachShader(prog, make(g.VERTEX_SHADER, "attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }"));
  g.attachShader(prog, make(g.FRAGMENT_SHADER, `precision highp float;
    uniform vec2 S, M; uniform float D, T, G, H, A;
    void main() {
      vec2 p = vec2(gl_FragCoord.x, S.y * D - gl_FragCoord.y) / D;
      vec2 c = (floor(p / G) + .5) * G;                       // centro do ponto mais perto
      float u = c.x * .0042, v = c.y * .0058;
      float n = sin(u * 1.7 + sin(v * 1.3 + T * .22) * 1.5 + T * .16) + sin(v * 2.1 - T * .2 + cos(u * 1.1 - T * .12) * 1.7);
      float h = pow(clamp((n + 2.) / 4., 0., 1.), 2.1);        // relevo
      float diag = S.x + S.y * .6, sweep = mod(T, 9.) / 9. * (diag + 900.) - 450.;
      float d = (c.x + c.y * .6 - sweep) / 170.;
      float w = clamp(exp(-d * d) * (.15 + h) + H * exp(-dot(c - M, c - M) / 17000.), 0., 1.);
      float r = .7 + h * 3. + w * 1.5;
      float a = (1. - smoothstep(r - .6, r + .6, distance(p, c))) * min(1., (.1 + h * .42 + w * .5) * A);
      gl_FragColor = vec4(mix(vec3(.745, .8, .745), vec3(.949, .82, .227), w) * a, a);
    }`));
  g.linkProgram(prog); g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const at = g.getAttribLocation(prog, "a"); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
  const U = {}; for (const k of "SMDTGHA") U[k] = g.getUniformLocation(prog, k);
  let on = false, raf = 0, mx = -999, my = -999, heat = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.viewport(0, 0, cv.width, cv.height);
    g.uniform2f(U.S, W, H); g.uniform1f(U.D, dpr); g.uniform1f(U.G, W < 700 ? 19 : 23); g.uniform1f(U.A, dim);
    draw(reduce ? 9000 : performance.now());
  };
  function draw(now) {
    heat *= .97;
    g.uniform1f(U.T, now / 1000); g.uniform2f(U.M, mx, my); g.uniform1f(U.H, heat);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  const loop = (now) => { if (!on) return; draw(now); raf = requestAnimationFrame(loop); };
  addEventListener("resize", size); size();
  if (reduce) return;
  addEventListener("pointermove", (e) => { const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; heat = Math.min(.85, heat + .08); }, { passive: true });
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) raf = requestAnimationFrame(loop); }).observe(cv);
}
document.querySelectorAll("[data-pontos]").forEach((c) => dots(c, +c.dataset.pontos));

/* Menu no telemóvel */
(() => {
  const nav = document.getElementById("nav"), b = nav.querySelector(".menu");
  const set = (v) => { nav.classList.toggle("open", v); b.setAttribute("aria-expanded", v); };
  b.addEventListener("click", () => set(!nav.classList.contains("open")));
  nav.querySelectorAll(".links a").forEach((a) => a.addEventListener("click", () => set(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
})();
