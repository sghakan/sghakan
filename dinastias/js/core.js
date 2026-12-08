'use strict';
{
const G = window.G = {};
G.N = 48;
G.SEASONS = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.hash = (x, y, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
G.rng = a => () => {
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
G.vnoise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = G.hash(xi, yi, s), b = G.hash(xi + 1, yi, s), c = G.hash(xi, yi + 1, s), d = G.hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
G.fbm = (x, y, s = 0) => G.vnoise(x, y, s) * .55 + G.vnoise(x * 2.07, y * 2.07, s + 7) * .3 + G.vnoise(x * 4.3, y * 4.3, s + 13) * .15;
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
G.dith = (x, y) => (BY[(y & 3) * 4 + (x & 3)] + .5) / 16;
// pick a colour from a ramp with ordered dithering between neighbours
G.ramp = (r, l, x, y) => r[G.clamp(Math.floor(l * r.length + G.dith(x | 0, y | 0) - .5), 0, r.length - 1)];

const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
G.hx = hx;
const BASE = {
  grass: '#22391d #2e4b24 #3c5e2b #4b7231 #5d8638 #749b41 #91b351',
  floor: '#15241a #1c2f1f #243b24 #2e4829 #3a5630',
  flower: '#efe8cf #f1d25e #c9a0d8 #8aaee8 #e88a7c',
  pine: '#0e2018 #163023 #1f412b #2a5434 #3b6b3e #578649',
  leaf: '#1a3019 #284620 #395e26 #4f772c #6b9033 #8fa83f #b8bd52',
  bleaf: '#2a4a21 #3b652a #548434 #74a443 #98c257',
  trunk: '#1f140d #372315 #523521 #6d482b #8a613d',
  bark: '#26231f #7e7b70 #bdbbae #e3e1d5 #f6f5ee',
  rock: '#24282a #3c4245 #565e5e #737a76 #949a92 #b9bdb2',
  moss: '#3c5726 #557530 #6f8f3a #87a645',
  dirt: '#2b1c13 #3c2819 #513622 #67472b #7d5935 #926c42',
  furrow: '#24170f #352214 #4a311d #604127 #775232 #8e653e',
  crop: '#244a1d #346626 #4c8530 #6ca43c #93c150',
  gold: '#6e5119 #8f6c22 #b18d30 #cfac45 #e6cb68 #f3e095',
  stone: '#34383a #4d5254 #666c6c #818682 #9ca09a #b9bcb3',
  water: '#10223a #173250 #20456a #2f5d82 #4f81a0 #8fbccc',
  thatch: '#35291a #4d3d20 #685528 #836e33 #9e8840 #b9a253 #d1bb6c',
  slate: '#1b2030 #262e40 #343e55 #46526b #5d6a84',
  plaster: '#6f6350 #988a70 #bcae8e #d8cba6 #ece2c3',
  timber: '#1d120b #2f1d12 #45301e #5c4129',
  plank: '#6b5530 #8f7442 #b39857 #d2bb76 #e8d6a0',
  snow: '#5d6d91 #7b8bae #9eaccb #bfcadf #dbe3ee #eef3f8 #fbfdff'
};
const OVR = [
  {},
  {
    grass: '#213a17 #2d4d1c #3b6221 #4b7826 #5e8f2c #77a636 #95bd45',
    leaf: '#183019 #24451c #335e22 #477a28 #61942f #82ab3a #a6c049'
  },
  {
    grass: '#2c3519 #3b4620 #4e5726 #63672c #7a7633 #92853d #ab984d',
    floor: '#221d14 #2e2718 #3b331d #4a4123 #5a4f2a',
    leaf: '#33170e #4f2111 #763214 #9e4718 #c4621f #dc862b #ebb043',
    bleaf: '#5c4613 #84661a #ad8a24 #cfae38 #e8cf5c'
  },
  {
    grass: '#5d6d91 #7b8bae #9eaccb #bfcadf #dbe3ee #eef3f8 #fbfdff',
    floor: '#53638a #6c7ca1 #8b9abd #a9b6d2 #c6d0e3',
    water: '#7e98b8 #93aecb #a9c3da #bdd4e6 #d3e4f0 #e8f2f8'
  }
];
const PC = {};
G.pal = s => {
  if (PC[s]) return PC[s];
  const o = Object.assign({}, BASE, OVR[s]), p = { s, winter: s === 3 };
  for (const k in o) p[k] = o[k].split(' ').map(hx);
  return (PC[s] = p);
};

// tiny sprite canvas: P(x,y,col,alpha) A(x,y)->alpha O(f) outline
G.spr = (w, h, fn) => {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const cx = c.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
  const P = (x, y, col, a = 255) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= w || y >= h || !col) return;
    const k = (y * w + x) * 4;
    if (a >= 255 || d[k + 3] === 0) { d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = a; return; }
    const t = a / 255;
    d[k] += (col[0] - d[k]) * t; d[k + 1] += (col[1] - d[k + 1]) * t; d[k + 2] += (col[2] - d[k + 2]) * t;
    if (a > d[k + 3]) d[k + 3] = a;
  };
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  const O = (f = .5) => {
    const m = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (A(x, y) === 255 && (A(x - 1, y) < 255 || A(x + 1, y) < 255 || A(x, y - 1) < 255 || A(x, y + 1) < 255)) m.push((y * w + x) * 4);
    for (const k of m) { d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; }
  };
  // selective outline: dark on bottom/right edges, softer on top/left, rim light just inside top/left
  const Q = (dark = .45, soft = .74, rim = 1.16) => {
    const m = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (A(x, y) !== 255) continue;
      const k = (y * w + x) * 4;
      if (A(x + 1, y) < 255 || A(x, y + 1) < 255) m.push(k, dark);
      else if (A(x - 1, y) < 255 || A(x, y - 1) < 255) m.push(k, soft);
      else if (A(x - 2, y) < 255 || A(x, y - 2) < 255 || A(x - 1, y - 1) < 255) m.push(k, rim);
    }
    for (let i = 0; i < m.length; i += 2) { const k = m[i], f = m[i + 1]; d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; }
  };
  fn(P, A, O, d, w, h, Q);
  cx.putImageData(im, 0, 0);
  return c;
};
G.ell = (P, cx, cy, rx, ry, col, a = 255) => {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
    if (dx * dx + dy * dy <= 1) P(x, y, col, a);
  }
};
G.line = (P, x0, y0, x1, y1, col, a = 255) => {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    P(x0, y0, col, a);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
};
G.flip = c => {
  const f = document.createElement('canvas'); f.width = c.width; f.height = c.height;
  const x = f.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
  return f;
};
// banded, dithered light pool for the night light map
G.glow = (R, col) => {
  const w = R * 2, h = Math.ceil(R * 1.2);
  return G.spr(w, h, P => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + .5 - R) / R, dy = (y + .5 - h / 2) / (h / 2), d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      const v = Math.pow(1 - d, 1.5), q = Math.floor(v * 5 + G.dith(x, y)) / 5;
      if (q > 0) P(x, y, [col[0] * q, col[1] * q, col[2] * q]);
    }
  });
};
}
