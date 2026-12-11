/**
 * Mapa real dos montes de Braga (Bom Jesus, Sameiro, Monte Frio).
 *
 * O mapa da app é uma folha de MAP_W × MAP_H unidades. Cada unidade é um píxel
 * do mapa-mundo em Web Mercator ao zoom TILE_Z, a contar de ORIGIN. Assim, as
 * imagens do mapa (tiles de 256 × 256) encaixam diretamente na folha e as pistas
 * continuam a ser pontos simples [x, y].
 *
 * As pistas são de demonstração: o fundo é real, os traçados não.
 */
export const MAP_W = 1000;
export const MAP_H = 1400;

/** Zoom dos tiles. A 41,5° N, cada unidade da folha mede cerca de 3,6 m. */
export const TILE_Z = 15;
export const TILE = 256;
export const METERS_PER_UNIT = 3.57;

/** Canto superior esquerdo da folha, em píxeis do mapa-mundo ao zoom 15. */
const ORIGIN = { x: 3998632.83, y: 3127748.72 };

const WORLD = TILE * 2 ** TILE_Z;

export function toLatLon(x: number, y: number) {
  const mx = (x + ORIGIN.x) / WORLD;
  const my = (y + ORIGIN.y) / WORLD;
  return {
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180) / Math.PI,
    lon: mx * 360 - 180,
  };
}

export function fromLatLon(lat: number, lon: number) {
  const s = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lon + 180) / 360) * WORLD - ORIGIN.x,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD - ORIGIN.y,
  };
}

/**
 * Camadas do mapa (servidores públicos da Esri, sem chave):
 *  - ruas: cinzento-escuro com estradas e caminhos, e uma camada transparente com os nomes;
 *  - satélite: fotografia aérea, com as estradas e os nomes dos lugares por cima.
 */
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const esri = (layer: string) => (tx: number, ty: number, z: number = TILE_Z) => `${ESRI}/${layer}/MapServer/tile/${z}/${ty}/${tx}`;
export const mapLayers = {
  ruas: { base: esri("Canvas/World_Dark_Gray_Base"), over: [esri("Canvas/World_Dark_Gray_Reference")], veil: true, maxZ: 16, attribution: "Mapa © Esri, HERE, Garmin, OpenStreetMap" },
  satelite: { base: esri("World_Imagery"), over: [esri("Reference/World_Transportation"), esri("Reference/World_Boundaries_and_Places")], veil: false, maxZ: 18, attribution: "Imagens © Esri, Maxar, Earthstar Geographics" },
};
export const ATTRIBUTION = mapLayers.ruas.attribution;

/** Tiles que cobrem uma região da folha, com a posição de cada um em unidades da folha. */
export function tilesFor(x0: number, y0: number, w: number, h: number, dz = 0) {
  // Com dz > 0 os tiles são de um zoom maior (mais detalhe): cada um cobre menos unidades.
  const size = TILE / 2 ** dz;
  const ox = ORIGIN.x / size;
  const oy = ORIGIN.y / size;
  const tx0 = Math.floor(x0 / size + ox);
  const ty0 = Math.floor(y0 / size + oy);
  const tx1 = Math.floor((x0 + w) / size + ox);
  const ty1 = Math.floor((y0 + h) / size + oy);
  const z = TILE_Z + dz;
  const out: { key: string; tx: number; ty: number; x: number; y: number; z: number; size: number }[] = [];
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      out.push({ key: `${z}/${tx}/${ty}`, tx, ty, x: tx * size - ORIGIN.x, y: ty * size - ORIGIN.y, z, size });
    }
  }
  return out;
}

/**
 * Altitudes conhecidas [x, y, metros], lidas das curvas de nível do OpenTopoMap
 * (cumes do Sameiro e do Monte Frio, vales de Longos e Tenões, e os pontos das pistas).
 * São aproximadas: erro típico de 10 a 20 m.
 */
const spots: [number, number, number][] = [[674, 646, 555], [718, 676, 541], [751, 717, 504], [784, 758, 467], [819, 798, 432], [840, 846, 411], [853, 897, 389], [859, 949, 367], [874, 1000, 345], [686, 571, 555], [700, 542, 547], [715, 513, 535], [733, 486, 516], [750, 458, 498], [764, 429, 480], [781, 401, 462], [800, 374, 445], [471, 857, 540], [512, 890, 506], [550, 926, 471], [577, 970, 433], [603, 1015, 403], [631, 1060, 378], [664, 1100, 350], [429, 843, 545], [389, 900, 517], [352, 959, 489], [319, 1020, 461], [287, 1082, 432], [256, 1144, 410], [214, 1200, 395], [500, 157, 390], [476, 189, 356], [449, 217, 322], [411, 230, 288], [377, 251, 259], [343, 271, 230], [640, 560, 572], [459, 163, 385], [430, 850, 548], [771, 1229, 330], [343, 271, 220], [843, 374, 440], [100, 300, 190], [150, 1250, 370], [900, 700, 420], [560, 420, 500], [540, 1000, 420], [300, 450, 380], [880, 1100, 330], [200, 900, 420]];

/** Altitude aproximada de qualquer ponto, por média pesada pela distância às altitudes conhecidas. */
export function altitudeAt(x: number, y: number): number {
  let num = 0;
  let den = 0;
  for (const [sx, sy, h] of spots) {
    const d2 = (x - sx) ** 2 + (y - sy) ** 2;
    if (d2 < 1) return h;
    const w = 1 / d2;
    num += w * h;
    den += w;
  }
  return Math.round(num / den);
}

/** Posição do rider na demonstração: o parque de estacionamento do Sameiro. */
export const ME = { x: 650, y: 610 };

/** Distância em linha reta, em metros, entre dois pontos da folha. */
export const distanceM = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y) * METERS_PER_UNIT;

/** Sítios com nome, em unidades da folha. */
export const places = [
  { ...fromLatLon(41.54184, -8.36983), name: "Sameiro", sub: "572 m" },
  { ...fromLatLon(41.5546, -8.3776), name: "Bom Jesus", sub: "" },
  { x: 430, y: 850, name: "Monte Frio", sub: "548 m" },
];
