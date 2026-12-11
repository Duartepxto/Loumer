/*
 * Shaders do céu da meteorologia (aprovados na página de teste previews/ceu2.html).
 *
 * 1.º passo (SKY_FS): o céu, desenhado a meia resolução numa textura — cor do ar (dispersão da luz),
 *    nuvens volumétricas, sol com bloom e reflexos de lente, lua com brilho. Código do Loumer.
 * 2.º passo (GLASS_FS): o ecrã inteiro — estrelas e lua nítidas; com chuva, o vidro embaciado com gotas.
 *    A chuva é adaptada de "Heartfelt", de Martijn Steinrucken (BigWings), 2017,
 *    https://www.shadertoy.com/view/ltffzl — licença Creative Commons BY-NC-SA 3.0.
 *    Por isso esse shader fica com a mesma licença (o Loumer é um projeto de portfólio, não comercial).
 */

export const VS = `attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

export const SKY_FS = `precision highp float;
uniform vec2 uRes;
uniform float uTime, uSunH, uSunX, uCover, uRain, uWind, uAspect;

const vec3 BETA = vec3(0.10, 0.30, 0.90);
const float HORIZON = 0.42;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm4(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise3(p); p = p * 2.02 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return v; }
float fbm2(vec3 p) { return noise3(p) * 0.66 + noise3(p * 2.02 + 1.7) * 0.34; }

vec3 sunlightAt(vec3 s) { return exp(-BETA * (1.0 / (max(s.y, 0.0) + 0.05)) * 0.45); }

vec3 skyColor(vec3 v, vec3 s) {
  vec3 sunLight = sunlightAt(s);
  float e = max(v.y, 0.0);
  float viewAir = 1.0 / (e + 0.06);
  float day = smoothstep(-0.22, 0.08, s.y);
  float golden = smoothstep(0.28, 0.0, s.y) * smoothstep(-0.18, 0.0, s.y);
  float mu = dot(v, s);
  float g = 0.76;
  float mie = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) * 0.045 * (1.0 + golden * 2.5);
  vec3 c = sunLight * ((1.0 - exp(-BETA * viewAir * 0.3)) * 0.75 * (1.0 + mu * mu) * 2.1 + mie) * day;
  c += golden * vec3(0.04, 0.05, 0.16) * (0.35 + e * 1.2);
  c += golden * vec3(0.28, 0.09, 0.10) * exp(-e * 6.0) * (0.4 + 0.6 * smoothstep(-0.4, 1.0, mu));
  float twilight = smoothstep(-0.25, 0.0, s.y) * (1.0 - smoothstep(0.0, 0.1, s.y));
  c += twilight * vec3(0.16, 0.08, 0.17) * exp(-e * 4.0);
  float nightK = 1.0 - smoothstep(-0.2, 0.0, s.y);
  vec3 m = normalize(vec3(0.14, 0.48, 1.0));
  float mm = dot(v, m);
  vec3 moonSky = (1.0 - exp(-BETA * viewAir * 0.3)) * (1.0 + mm * mm) * 0.12
               + (1.0 - 0.6) / pow(1.0 + 0.36 - 1.2 * mm, 1.5) * 0.012;
  moonSky = mix(vec3(dot(moonSky, vec3(0.33))), moonSky, 0.6) * vec3(0.6, 0.78, 1.15);   // tom azul da noite
  vec3 base = mix(vec3(0.035, 0.045, 0.075), vec3(0.008, 0.012, 0.03), sqrt(e));
  vec3 horizonGlow = vec3(0.07, 0.07, 0.08) * exp(-e * 7.0);
  return c + (moonSky + base + horizonGlow) * nightK;
}

// Camada de nuvens entre duas alturas.
float BASE() { return uRain > 0.5 ? 0.7 : 1.0; }
float TOP() { return uRain > 0.5 ? 2.3 : 2.2; }

float density(vec3 p, bool fine) {
  float h = (p.y - BASE()) / (TOP() - BASE());
  if (h < 0.0 || h > 1.0) return 0.0;
  // Céu nublado (estratos): uma camada contínua e quase lisa. Pouco nublado (cúmulos): base plana e topo redondo.
  float overcast = smoothstep(0.7, 0.95, uCover) * 0.5;
  float shape = smoothstep(0.0, 0.12, h) * smoothstep(1.0, mix(0.35, 0.85, uCover), h);
  vec3 q = p * mix(0.55, 0.35, overcast) + vec3(uTime * uWind, 0.0, uTime * uWind * 0.35);
  float n = fine ? fbm4(q) : fbm2(q);
  float cov = uCover > 0.9 ? 0.42 : mix(0.64, 0.3, uCover) + (uCover < 0.01 ? 0.4 : 0.0);
  float d = (n - cov) * mix(3.2, 2.2, overcast) * shape;
  // Os bordos ficam mais rasgados com o detalhe fino.
  if (fine && d > 0.0) d -= (1.0 - d) * 0.35 * noise3(q * 5.0 + uTime * 0.05);
  return clamp(d, 0.0, 1.0);
}

float hg(float mu, float g) { float g2 = g * g; return (1.0 - g2) / (4.0 * 3.14159 * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uAspect;
  vec3 v = normalize(vec3((uv.x - 0.5) * aspect * 1.2, (uv.y - HORIZON) * 1.2, 1.0));
  vec3 s = normalize(vec3(uSunX, uSunH, 1.0));
  vec3 sunLight = sunlightAt(s);
  float day = smoothstep(-0.22, 0.08, s.y);
  float night = 1.0 - smoothstep(-0.2, 0.0, s.y);
  vec3 col = skyColor(v, s);


  // Uma lua para a noite: disco com manchas e halo frio.
  vec3 mDir = normalize(vec3(0.14, 0.48, 1.0));
  vec2 mq = (v - mDir * dot(v, mDir)).xy / 0.04;
  float md = length(mq);
  if (night > 0.0) {
    float maria = 0.74 + 0.26 * fbm2(vec3(mq * 2.2, 3.0));
    col += night * vec3(0.55, 0.65, 0.85) * (exp(-max(md - 1.0, 0.0) * 0.3) * 0.2 + exp(-max(md - 1.0, 0.0) * 0.05) * 0.06);
  }

  // Sol (fica por trás das nuvens).
  float sd = acos(clamp(dot(v, s), -1.0, 1.0));
  vec3 disc = exp(-BETA * (1.0 / (max(s.y, 0.0) + 0.05)) * 0.12);
  float above = smoothstep(-0.03, 0.01, s.y);
  col += above * (1.0 - smoothstep(0.6, 0.9, uCover)) * disc * smoothstep(0.026, 0.019, sd) * mix(2.2, 9.0, smoothstep(0.0, 0.3, s.y));

  // Nuvens volumétricas: andar pelo raio dentro da camada e somar luz e sombra.
  vec3 lightDir = day > 0.05 ? s : mDir;
  vec3 lightCol = sunLight * day * 2.6 + night * vec3(0.22, 0.25, 0.32);
  vec3 ambUp = skyColor(vec3(0.0, 1.0, 0.0), s) * 1.4 + vec3(0.02, 0.025, 0.035);
  float albedo = uRain > 0.5 ? 0.42 : (uCover > 0.9 ? 0.36 : mix(1.0, 0.6, uCover * uCover));
  float T = 1.0;
  vec3 cloud = vec3(0.0);
  if (v.y > 0.01) {
    float t0 = BASE() / v.y, t1 = TOP() / v.y;
    float far = 28.0;
    if (t0 < far) {
      t1 = min(t1, far);
      const int STEPS = 36;
      float dt = (t1 - t0) / float(STEPS);
      float t = t0 + dt * hash(gl_FragCoord.xy + fract(uTime));
      float mu = dot(v, lightDir);
      float phase = mix(hg(mu, 0.55), hg(mu, -0.25), 0.3) * 4.0 * 3.14159;
      for (int i = 0; i < STEPS; i++) {
        vec3 p = v * t;
        float d = density(p, true);
        if (d > 0.002) {
          // Luz que chega a este ponto: atravessa a nuvem na direção do sol (ou da lua).
          float ld = 0.0;
          for (int j = 1; j <= 4; j++) ld += density(p + lightDir * (0.12 * float(j)), false);
          float Tl = exp(-ld * 0.12 * 7.0);
          float powder = 1.0 - exp(-d * 4.0);
          float h = (p.y - BASE()) / (TOP() - BASE());
          vec3 L = lightCol * Tl * phase * mix(0.5, 1.0, powder) + ambUp * (0.15 + 0.6 * h)
               + night * uCover * vec3(0.42, 0.32, 0.25) * (1.0 - h) * (1.0 - h);  // luz das cidades por baixo
          float a = 1.0 - exp(-d * dt * 7.0);
          cloud += T * a * L * albedo;
          T *= 1.0 - a;
          if (T < 0.02) break;
        }
        t += dt;
      }
      // Ao longe, as nuvens desaparecem na névoa do horizonte.
      float haze = exp(-t0 * 0.09);
      cloud = mix(col * (1.0 - T), cloud, haze);
      T = mix(1.0, T, haze);
    }
  }
  col += night * uCover * vec3(0.18, 0.13, 0.1) * exp(-max(v.y, 0.0) * 4.0);  // brilho no horizonte
  col = col * T + cloud;
  if (night > 0.0) {
    float sm = acos(clamp(dot(v, mDir), -1.0, 1.0));
    float clear = T;                       // quanto céu limpo há entre nós e a lua
    vec3 moonC = vec3(0.75, 0.82, 1.0);
    float aureole = 1.0 / (1.0 + pow(sm * 28.0, 2.0)) * 0.55 + exp(-sm * 9.0) * 0.12 + exp(-sm * 2.5) * 0.03;
    float diffuse = exp(-sm * 4.0) * 0.35 + exp(-sm * 1.4) * 0.08;   // a lua atrás das nuvens: clarão largo
    col += night * moonC * mix(diffuse * 1.4, aureole, clear);
    float ghost = smoothstep(1.6, 0.7, md) * (1.0 - clear);           // o disco através das nuvens
    col += night * vec3(0.9, 0.92, 0.98) * ghost * 0.9;
    col += night * moonC * aureole * uRain * 0.9;                       // na chuva, o mesmo brilho da noite limpa
    // Coroa: anéis coloridos fracos quando há nuvem fina à frente da lua.
    float thin = clear * (1.0 - clear) * 4.0;
    vec3 ring = 0.5 + 0.5 * cos(sm * 95.0 + vec3(0.0, 2.1, 4.2));
    col += night * thin * ring * exp(-sm * 10.0) * 0.06;
  }
  col *= mix(0.35, 1.0, smoothstep(-0.12, 0.02, v.y));
  // Com o céu coberto a luz fica difusa e cinzenta.
  float lum = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, vec3(lum) * vec3(0.94, 0.99, 1.08) * (uRain > 0.5 ? 1.0 : 0.82), smoothstep(0.6, 1.0, uCover) * 0.55);
  if (uRain > 0.5) col = col * 0.85 + vec3(0.02, 0.025, 0.03);
  if (uRain < 0.5 && uCover > 0.9) col *= mix(1.0, 0.72, smoothstep(0.0, 0.3, v.y));  // nublado: nuvens mais escuras

  // Visibilidade do sol para os reflexos de lente: quanta nuvem há entre nós e o sol.
  float sunVis = above * day;
  if (s.y > 0.0 && sunVis > 0.0) {
    float t0 = BASE() / max(s.y, 0.02), t1 = TOP() / max(s.y, 0.02);
    t1 = min(t1, t0 + 6.0);
    float acc = 0.0;
    for (int i = 0; i < 8; i++) acc += density(s * mix(t0, t1, (float(i) + 0.5) / 8.0), false);
    sunVis *= exp(-acc * (t1 - t0) / 8.0 * 7.0);
  }

  // Bloom: o brilho largo à volta do sol, como numa câmara.
  col += sunLight * sunVis * (exp(-sd * 16.0) * 1.2 + exp(-sd * 5.0) * 0.25 + exp(-sd * 1.6) * 0.06);

  // Reflexos de lente: círculos coloridos na linha que vai do sol ao centro do ecrã, e raios à volta do sol.
  vec2 sp = vec2(s.x / s.z / (aspect * 1.2) + 0.5, s.y / s.z / 1.2 + HORIZON);
  vec2 c = vec2(0.5, 0.5);
  vec2 dir = c - sp;
  vec2 a2 = vec2(aspect, 1.0);
  vec3 flare = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float k = 0.45 + float(i) * 0.38;
    float r = 0.02 + 0.03 * fract(float(i) * 0.618 + 0.3);
    vec2 gp = sp + dir * k;
    float d = length((uv - gp) * a2);
    vec3 tint = mix(vec3(0.6, 0.8, 1.0), vec3(1.0, 0.75, 0.5), fract(float(i) * 0.37));
    flare += tint * smoothstep(r, r * 0.6, d) * 0.05 + tint * smoothstep(r * 3.0, 0.0, d) * 0.012;
  }
  float ringD = length((uv - (sp + dir * 2.0)) * a2);
  flare += vec3(0.5, 0.7, 1.0) * smoothstep(0.02, 0.0, abs(ringD - 0.16)) * 0.035;
  vec2 rel = (uv - sp) * a2;
  float ang = atan(rel.y, rel.x);
  float rays = pow(abs(sin(ang * 6.0 + 0.4)), 24.0) + pow(abs(sin(ang * 9.0 + 1.3)), 40.0) * 0.6;
  flare += sunLight * rays * exp(-length(rel) * 14.0) * 0.14;
  col += flare * sunVis * smoothstep(0.05, 0.3, s.y);

  // Exposição como numa fotografia, e o tom escuro da app.
  col = 1.0 - exp(-col * 1.25);
  col = pow(col, vec3(1.08)) * 0.84;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
  // Canal alfa = onde se veem estrelas: de noite, sem nuvens à frente, longe da lua (a lua apaga as estrelas à volta) e do horizonte.
  float smA = acos(clamp(dot(v, mDir), -1.0, 1.0));
  float starVis = night * T * smoothstep(0.02, 0.25, v.y) * smoothstep(0.06, 0.5, smA);
  gl_FragColor = vec4(col, starVis);
}`;

export const GLASS_FS = `// Chuva no vidro adaptada de "Heartfelt" - by Martijn Steinrucken aka BigWings - 2017
// https://www.shadertoy.com/view/ltffzl
// License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
// Alterações para o Loumer: sem coração, relâmpagos, rato nem zoom; o fundo é o céu do Loumer;
// a quantidade de chuva vem da previsão (uRain).
#extension GL_EXT_shader_texture_lod : enable
precision highp float;
uniform sampler2D uSky;
uniform vec2 uRes, uSkyRes;
uniform float uTime, uRain, uMoonVis;
uniform vec2 uMoon;

#define S(a, b, t) smoothstep(a, b, t)

vec3 N13(float p) {
   vec3 p3 = fract(vec3(p) * vec3(.1031,.11369,.13787));
   p3 += dot(p3, p3.yzx + 19.19);
   return fract(vec3((p3.x + p3.y)*p3.z, (p3.x+p3.z)*p3.y, (p3.y+p3.z)*p3.x));
}
float N(float t) { return fract(sin(t*12345.564)*7658.76); }
float Saw(float b, float t) { return S(0., b, t)*S(1., b, t); }

vec2 DropLayer2(vec2 uv, float t) {
    vec2 UV = uv;
    uv.y += t*0.75;
    vec2 a = vec2(6., 1.);
    vec2 grid = a*2.;
    vec2 id = floor(uv*grid);
    float colShift = N(id.x);
    uv.y += colShift;
    id = floor(uv*grid);
    vec3 n = N13(id.x*35.2+id.y*2376.1);
    vec2 st = fract(uv*grid)-vec2(.5, 0);
    float x = n.x-.5;
    float y = UV.y*20.;
    float wiggle = sin(y+sin(y));
    x += wiggle*(.5-abs(x))*(n.z-.5);
    x *= .7;
    float ti = fract(t+n.z);
    y = (Saw(.85, ti)-.5)*.9+.5;
    vec2 p = vec2(x, y);
    float d = length((st-p)*a.yx);
    float mainDrop = S(.4, .0, d);
    float r = sqrt(S(1., y, st.y));
    float cd = abs(st.x-x);
    float trail = S(.23*r, .15*r*r, cd);
    float trailFront = S(-.02, .02, st.y-y);
    trail *= trailFront*r*r;
    y = UV.y;
    y = fract(y*10.)+(st.y-.5);
    float dd = length(st-vec2(x, y));
    float droplets = S(.3, 0., dd);
    float m = mainDrop+droplets*r*trailFront;
    return vec2(m, trail);
}

float StaticDrops(vec2 uv, float t) {
    uv *= 40.;
    vec2 id = floor(uv);
    uv = fract(uv)-.5;
    vec3 n = N13(id.x*107.45+id.y*3543.654);
    vec2 p = (n.xy-.5)*.7;
    float d = length(uv-p);
    float fade = Saw(.025, fract(t+n.z));
    return S(.3, 0., d)*fract(n.z*10.)*fade;
}

vec2 Drops(vec2 uv, float t, float l0, float l1, float l2) {
    float s = StaticDrops(uv, t)*l0;
    vec2 m1 = DropLayer2(uv, t)*l1;
    vec2 m2 = DropLayer2(uv*1.85, t)*l2;
    float c = s+m1.x+m2.x;
    c = S(.3, 1., c);
    return vec2(c, max(m1.y*l0, m2.y*l1));
}

// Estrelas (código do Loumer): muitas fracas e poucas mais fortes, cada uma a cintilar ao seu ritmo.
float sh(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec3 starLayer(vec2 px, float cell, float chance, float bright, float size) {
    vec2 id = floor(px / cell);
    float h = sh(id);
    if (h > chance) return vec3(0.0);
    vec2 pos = (id + 0.15 + 0.7 * vec2(sh(id + 3.1), sh(id + 7.7))) * cell;
    float b = bright * (0.35 + 0.65 * sh(id + 1.9));
    b *= 0.75 + 0.25 * sin(uTime * (1.5 + 3.0 * sh(id + 5.3)) + h * 60.0);
    float d = length(px - pos);
    vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.78), sh(id + 9.4));
    return tint * b * exp(-d * d / (size * size));
}
// Lua (código do Loumer): disco redondo e nítido, com mares escuros, crateras claras e borda suave.
float mh(vec2 p) { return sh(floor(p)); }
float mnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mh(i), mh(i + vec2(1, 0)), f.x), mix(mh(i + vec2(0, 1)), mh(i + vec2(1, 1)), f.x), f.y); }
vec4 moon(vec2 px) {
    float R = uRes.y * 0.032;
    vec2 c = uMoon * uRes;
    vec2 q = (px - c) / R;
    float r = length(q);
    if (r > 1.02) return vec4(0.0);
    float n = mnoise(q * 1.8 + 3.0) * 0.75 + mnoise(q * 3.6 + 9.0) * 0.25;
    float maria = smoothstep(0.4, 0.7, n);                      // mares (zonas escuras)
    vec3 albedo = mix(vec3(1.0, 0.99, 0.95), vec3(0.8, 0.81, 0.82), maria * 0.6);
        float limb = mix(0.9, 1.0, sqrt(max(1.0 - r * r, 0.0)));     // a borda um pouco mais escura
    float edge = 1.0 - smoothstep(1.0 - 1.5 / R, 1.0, r);          // contorno nítido sem serrilhado
    return vec4(albedo * limb * 1.05, edge);
}

vec3 stars(vec2 px) {
    float k = uRes.y / 1440.0 * 2.0;   // tamanho igual em qualquer ecrã
    return starLayer(px, 16.0 * k, 0.012, 0.9, 0.7 * k) + starLayer(px, 52.0 * k, 0.07, 2.4, 0.85 * k);
}

// O nosso céu tem menos pixels do que o vídeo original, por isso o desfoque é ajustado.
vec3 sky(vec2 uv, float lod) {
#ifdef GL_EXT_shader_texture_lod
    return texture2DLodEXT(uSky, uv, lod).rgb;
#else
    return texture2D(uSky, uv, lod - 1.5).rgb;
#endif
}

void main() {
    vec2 UV = gl_FragCoord.xy / uRes;
    if (uRain < 0.5) {
        vec4 skyPx = texture2D(uSky, UV);
        vec3 col = skyPx.rgb + stars(gl_FragCoord.xy) * skyPx.a;
        if (uMoonVis > 0.5) { vec4 m = moon(gl_FragCoord.xy); col = mix(col, m.rgb, m.a); }
        gl_FragColor = vec4(col, 1.0);
        return;
    }
    vec2 uv = (gl_FragCoord.xy - .5*uRes) / uRes.y;
    float T = uTime;
    float t = T*.2;

    float rainAmount = 0.75;
    float maxBlur = mix(3., 6., rainAmount);
    float minBlur = 2.;
    uv *= .8;

    float staticDrops = S(-.5, 1., rainAmount)*2.;
    float layer1 = S(.25, .75, rainAmount);
    float layer2 = S(.0, .5, rainAmount);

    vec2 c = Drops(uv, t, staticDrops, layer1, layer2);
    vec2 e = vec2(.001, 0.);
    float cx = Drops(uv+e, t, staticDrops, layer1, layer2).x;
    float cy = Drops(uv+e.yx, t, staticDrops, layer1, layer2).x;
    vec2 n = vec2(cx-c.x, cy-c.x);

    float focus = mix(maxBlur-c.y, minBlur, S(.1, .2, c.x));
    // 256 px de céu contra ~1280 px do original: cerca de 2 níveis a menos de desfoque.
    vec3 col = sky(UV+n, max(focus - 2.0, 0.0));
    col *= 1. - dot(UV - .5, UV - .5) * .6;  // vinheta
    gl_FragColor = vec4(col, 1.);
}`;
