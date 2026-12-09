/**
 * Relevo fictício para o mapa de demonstração. Um campo de alturas com alguns
 * picos gera curvas de nível (marching squares). Não representa terreno real.
 */
export const MAP_W = 1000;
export const MAP_H = 1400;

const peaks = [
  { x: 620, y: 300, h: 1, s: 270 },
  { x: 280, y: 520, h: 0.72, s: 210 },
  { x: 770, y: 830, h: 0.58, s: 200 },
  { x: 380, y: 1040, h: 0.42, s: 230 },
  { x: 120, y: 200, h: 0.38, s: 180 },
  { x: 880, y: 1250, h: 0.3, s: 220 },
];

export function heightAt(x: number, y: number): number {
  let h = 0;
  for (const p of peaks) {
    const d2 = (x - p.x) ** 2 + (y - p.y) ** 2;
    h += p.h * Math.exp(-d2 / (2 * p.s * p.s));
  }
  h += 0.035 * Math.sin(x / 47) * Math.cos(y / 61) + 0.02 * Math.sin((x + y) / 33);
  return h;
}

/** Altitude em metros para um ponto do mapa. */
export const altitudeAt = (x: number, y: number) => Math.round(170 + heightAt(x, y) * 880);

function contours(x0: number, y0: number, w: number, h: number, step: number) {
  const cols = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  const grid: number[] = new Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grid[j * cols + i] = heightAt(x0 + i * step, y0 + j * step);

  const minor: string[] = [];
  const major: string[] = [];
  let n = 0;
  for (let level = 0.06; level < 1.05; level += 0.045, n++) {
    const out = n % 5 === 0 ? major : minor;
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = grid[j * cols + i], b = grid[j * cols + i + 1];
        const c = grid[(j + 1) * cols + i + 1], d = grid[(j + 1) * cols + i];
        const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x = x0 + i * step, y = y0 + j * step;
        const lerp = (v1: number, v2: number) => (level - v1) / (v2 - v1 || 1e-6);
        const top = [x + step * lerp(a, b), y];
        const right = [x + step, y + step * lerp(b, c)];
        const bottom = [x + step * lerp(d, c), y + step];
        const left = [x, y + step * lerp(a, d)];
        const seg = (p: number[], q: number[]) =>
          out.push(`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`);
        switch (idx) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(left, bottom); seg(top, right); break;
        }
      }
    }
  }
  return { minor: minor.join(""), major: major.join("") };
}

const cache = new Map<string, ReturnType<typeof contours>>();

/** Curvas de nível de uma região do mapa. O passo define o detalhe. */
export function contoursFor(x0: number, y0: number, w: number, h: number, step: number) {
  const key = [x0, y0, w, h, step].map((n) => Math.round(n)).join(":");
  let c = cache.get(key);
  if (!c) {
    c = contours(x0, y0, w, h, step);
    cache.set(key, c);
  }
  return c;
}

export const getContours = () => contoursFor(0, 0, MAP_W, MAP_H, 14);

export const river =
  "M-20 640 C 80 660 140 760 170 860 S 260 1010 300 1120 S 420 1300 520 1420";
export const roads = [
  "M-20 1180 C 160 1150 260 1210 420 1180 S 700 1100 1020 1140",
  "M470 1420 C 480 1300 520 1220 560 1150 S 620 980 610 900",
  "M610 900 C 640 760 560 600 600 420",
];
export const places = [
  { x: 610, y: 280, name: "Trevim", sub: "1204 m", kind: "peak" as const },
  { x: 450, y: 1205, name: "Lousã", sub: "", kind: "town" as const },
  { x: 140, y: 1000, name: "Candal", sub: "", kind: "town" as const },
];
