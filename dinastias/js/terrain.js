'use strict';
// Procedural world: 21 400 x 21 400 tiles of 10 m = 214 x 214 km (45 800 km2), ~32 500 km2 of it walkable land; reborn every week.
{
const G = window.G, H = G.hash, VN = G.vnoise, FB = G.fbm;
const WN = G.WN = 21400;
G.TILE_M = 10;
const T = G.T = { GRASS: 0, FOREST: 1, FIELD: 2, ROAD: 3, DIRT: 4, WATER: 5, PLAZA: 6, PAST: 7, SAND: 8, ROCK: 9, PEAK: 10 };
G.WALK = t => t !== T.WATER && t !== T.ROCK && t !== T.PEAK;
G.iso = (i, j) => [(i - j) * 16, (i + j) * 8];
G.unIso = (X, Y) => [(X / 16 + Y / 8) / 2, (Y / 8 - X / 16) / 2];
G.key = (i, j) => i * WN + j;

// ---- weeks: a new world every Monday 00:00 UTC
const EPOCH = Date.UTC(2024, 0, 1), WEEK = 7 * 864e5;
G.WEEK_MS = WEEK;
G.week = (now = Date.now()) => { const id = Math.floor((now - EPOCH) / WEEK); return { id, start: EPOCH + id * WEEK, end: EPOCH + (id + 1) * WEEK }; };
let S = 1;
G.setWorld = wk => { G.WK = wk; S = G.SEED = (Math.imul(wk + 977, 2654435761) >>> 9) & 0x3fffff; NC.clear(); };

// ---- world clock: 1 game minute = 2 real seconds (a day lasts 48 min); a season is a quarter of the week
G.clock = (now = Date.now()) => {
  const w = G.week(now), el = now - w.start, gm = el / 2000, s = Math.min(3, Math.floor(el / (WEEK / 4)));
  const dayAll = Math.floor(gm / 1440), sd = Math.floor((el - s * WEEK / 4) / 2000 / 1440);
  return { s, minute: gm % 1440, day: dayAll, sday: sd, left: w.end - now, week: w };
};

// ---- terrain fields
const smooth = (a, b, x) => { const t = G.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
G.field = (i, j) => {
  const wx = (VN(i / 1500, j / 1500, S + 1) - .5) * 1100, wy = (VN(i / 1500, j / 1500, S + 2) - .5) * 1100;
  const x = i + wx, y = j + wy;
  let e = FB(x / 3200, y / 3200, S + 3) * .55 + FB(x / 760, y / 760, S + 4) * .3 + VN(x / 150, y / 150, S + 5) * .15;
  const de = Math.min(i, j, WN - 1 - i, WN - 1 - j);
  if (de < 900) e -= (1 - de / 900) ** 2 * .7;
  const rg = 1 - Math.abs(FB(x / 1700, y / 1700, S + 6) * 2 - 1);
  const mt = rg ** 2.4 * smooth(.42, .6, e) * (.75 + VN(x / 400, y / 400, S + 7) * .5);
  const rv = Math.abs(FB(x / 2300, y / 2300, S + 8) - .5), st = Math.abs(FB(x / 640, y / 640, S + 9) - .5);
  const mo = FB(x / 1500, y / 1500, S + 10) * .72 + VN(i / 70, j / 70, S + 11) * .28;
  return { e, mt, rv, st, mo };
};
const nat = (i, j) => {
  if (i < 0 || j < 0 || i >= WN || j >= WN) return T.WATER;
  const f = G.field(i, j);
  if (f.e < .315) return T.WATER;
  if (f.mt > .62) return f.mt > .8 ? T.PEAK : T.ROCK;
  const rw = .0032 + VN(i / 500, j / 500, S + 12) * .0016;
  if (f.rv < rw && f.e < .64) return T.WATER;
  if (f.st < .0024 && f.mo > .5 && f.e < .6 && f.mt < .4) return T.WATER;
  if (f.e < .33 || (f.rv < rw * 1.5 && f.e < .45 && H(i, j, S) < .4)) return T.SAND;
  if (f.mt > .5) return H(i, j, S + 13) < .55 ? T.ROCK : T.GRASS;
  const clear = VN(i / 26, j / 26, S + 14);
  if (f.mo > .53 && clear < .8) return T.FOREST;
  if (f.mo > .47 && clear < .3) return T.FOREST;
  return T.GRASS;
};
G.nat = nat;

// natural tiles cached per 32x32 block
const NB = 32, NC = new Map();
G.natAt = (i, j) => {
  if (i < 0 || j < 0 || i >= WN || j >= WN) return T.WATER;
  const bi = i >> 5, bj = j >> 5, k = bi * 1024 + bj;
  let a = NC.get(k);
  if (!a) {
    a = new Uint8Array(NB * NB);
    for (let x = 0; x < NB; x++) for (let y = 0; y < NB; y++) a[x * NB + y] = nat(bi * NB + x, bj * NB + y);
    if (NC.size > 1600) NC.delete(NC.keys().next().value);
    NC.set(k, a);
  }
  return a[(i & 31) * NB + (j & 31)];
};

// ---- overlay: tiles changed by dynasties (fields, plazas, paths, building footprints)
G.OV = new Map();
G.tileAt = (i, j) => { const o = G.OV.get(i * WN + j); return o ? o.t : G.natAt(i, j); };

// ---- regions: ~64 named lands
const RC = 2250;
const P1 = ['Valle', 'Monte', 'Villa', 'Castro', 'Peña', 'Torre', 'Fuente', 'Puebla', 'Campo', 'Sierra', 'Navas', 'Vega', 'Soto', 'Robledal', 'Ribera', 'Llanos', 'Hoya', 'Cuesta', 'Marca', 'Condado'];
const P2 = ['del Rey', 'de los Lobos', 'de Oro', 'del Cuervo', 'de Robles', 'de San Millán', 'del Ciervo', 'de las Ánimas', 'del Pinar', 'de la Reina', 'del Halcón', 'de Plata', 'del Norte', 'de las Brumas', 'de Hierro', 'de los Sauces', 'del Alba', 'de la Cruz', 'de Ámbar', 'del Olvido', 'de las Grullas', 'del Roble Viejo', 'de Santa Olalla', 'del Lucero'];
G.regionSeed = (gx, gy) => [(gx + .2 + H(gx, gy, S + 20) * .6) * RC, (gy + .2 + H(gx, gy, S + 21) * .6) * RC];
G.regionName = (gx, gy) => P1[(H(gx, gy, S + 22) * P1.length) | 0] + ' ' + P2[(H(gx, gy, S + 23) * P2.length) | 0];
G.region = (i, j) => {
  const gx = Math.floor(i / RC), gy = Math.floor(j / RC);
  let best = 1e18, bx = gx, by = gy;
  for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const [sx, sy] = G.regionSeed(gx + ox, gy + oy), d = (sx - i) ** 2 + (sy - j) ** 2;
    if (d < best) { best = d; bx = gx + ox; by = gy + oy; }
  }
  return { gx: bx, gy: by, name: G.regionName(bx, by) };
};
G.REGIONS = () => { const out = []; for (let gx = 0; gx < WN / RC; gx++) for (let gy = 0; gy < WN / RC; gy++) out.push({ gx, gy, at: G.regionSeed(gx, gy), name: G.regionName(gx, gy) }); return out; };

// is a spot habitable (for founding): every tile of a (2r+1)^2 square walkable land that is not sand
G.habitable = (ci, cj, r = 3) => {
  for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const t = G.natAt(i, j); if (!G.WALK(t) || t === T.SAND) return false; }
  return true;
};
}
