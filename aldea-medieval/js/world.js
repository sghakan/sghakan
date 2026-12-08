'use strict';
{
const G = window.G, H = G.hash, R = G.ramp, N = G.N;
const T = G.T = { GRASS: 0, FOREST: 1, FIELD: 2, ROAD: 3, DIRT: 4, WATER: 5, PLAZA: 6, PAST: 7 };
G.iso = (i, j) => [(i - j) * 16 + N * 16, (i + j) * 8];

G.makeWorld = seed => {
  const r = G.rng(seed);
  const W = { seed, t: new Uint8Array(N * N), blk: new Uint8Array(N * N), fs: new Uint8Array(N * N), fid: new Int8Array(N * N).fill(-1), occ: new Uint8Array(N * N) };
  const id = (i, j) => i * N + j, inb = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  W.id = id; W.inb = inb;
  W.tile = (i, j) => inb(i, j) ? W.t[id(i, j)] : T.FOREST;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const f = (Math.hypot(i - 24, j - 24) - 14) / 5 + (G.fbm(i / 8, j / 8, seed) - .5) * 2.4;
    W.t[id(i, j)] = f > 0 ? T.FOREST : T.GRASS;
  }
  const rect = (i0, j0, w, d, t, occ = 1) => { for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + d; j++) if (inb(i, j)) { W.t[id(i, j)] = t; if (occ) W.occ[id(i, j)] = 1; } };
  const clear = (i0, j0, w, d, m) => { for (let i = i0 - m; i < i0 + w + m; i++) for (let j = j0 - m; j < j0 + d + m; j++) if (inb(i, j) && W.t[id(i, j)] === T.FOREST) W.t[id(i, j)] = T.GRASS; };
  W.fields = [[3, 4, 7, 6], [11, 4, 7, 6], [3, 12, 7, 6], [11, 12, 7, 6], [29, 30, 7, 6], [37, 30, 7, 6], [29, 37, 7, 5]];
  W.fields.forEach((f, k) => { clear(f[0], f[1], f[2], f[3], 2); rect(f[0], f[1], f[2], f[3], T.FIELD); for (let i = f[0]; i < f[0] + f[2]; i++) for (let j = f[1]; j < f[1] + f[3]; j++) W.fid[id(i, j)] = k; });
  W.past = [30, 3, 10, 8]; clear(30, 3, 10, 8, 2); rect(30, 3, 10, 8, T.PAST);
  clear(38, 12, 7, 7, 1);
  for (let i = 38; i < 46; i++) for (let j = 12; j < 20; j++) if (Math.hypot(i + .5 - 41.5, (j + .5 - 15.5) * 1.15) < 2.9) { W.t[id(i, j)] = T.WATER; W.occ[id(i, j)] = 1; W.blk[id(i, j)] = 1; }
  rect(10, 3, 1, 20, T.DIRT, 0); rect(2, 10, 17, 1, T.DIRT, 0);
  rect(36, 25, 1, 17, T.DIRT, 0); rect(25, 36, 19, 1, T.DIRT, 0); rect(25, 12, 16, 1, T.DIRT, 0); rect(35, 11, 1, 2, T.DIRT, 0);
  rect(2, 23, 44, 2, T.ROAD); rect(23, 2, 2, 44, T.ROAD); rect(21, 21, 6, 6, T.PLAZA);
  clear(11, 25, 6, 5, 1); rect(12, 26, 4, 3, T.DIRT);
  // windmill on the rise north of the fields
  W.mill = [19, 4]; clear(19, 4, 2, 2, 1);
  for (let i = 19; i < 21; i++) for (let j = 4; j < 6; j++) { W.occ[id(i, j)] = 1; W.blk[id(i, j)] = 1; }
  rect(20, 6, 1, 4, T.DIRT, 0); rect(19, 10, 2, 1, T.DIRT, 0);
  W.yard = [13, 25];
  // house lots along the roads, nearest first
  const lots = [];
  const tryLot = (i0, j0, w, d) => {
    for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + d; j++) if (!inb(i, j) || W.occ[id(i, j)] || W.t[id(i, j)] > T.FOREST) return 0;
    for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + d; j++) W.occ[id(i, j)] = 1;
    lots.push({ i0, j0, w, d, dist: Math.hypot(i0 + w / 2 - 24, j0 + d / 2 - 24) });
    return 1;
  };
  for (const dir of [1, -1]) {
    let a = dir > 0 ? 28 : 19;
    while (a > 2 && a < 45) { const w = r() < .7 ? 3 : 2, d = r() < .6 ? 2 : 3, i0 = dir > 0 ? a : a - w + 1; tryLot(i0, 23 - d, w, d); a += dir * (w + (r() < .5 ? 1 : 0)); }
    a = dir > 0 ? 28 : 19;
    while (a > 2 && a < 45) { const w = r() < .7 ? 3 : 2, d = 2, i0 = dir > 0 ? a : a - w + 1; tryLot(i0, 25, w, d); a += dir * (w + (r() < .5 ? 1 : 0)); }
    a = dir > 0 ? 28 : 19;
    while (a > 2 && a < 45) { const d = r() < .7 ? 3 : 2, w = r() < .6 ? 2 : 3, j0 = dir > 0 ? a : a - d + 1; tryLot(23 - w, j0, w, d); a += dir * (d + (r() < .5 ? 1 : 0)); }
    a = dir > 0 ? 28 : 19;
    while (a > 2 && a < 45) { const d = r() < .7 ? 3 : 2, w = 2, j0 = dir > 0 ? a : a - d + 1; tryLot(25, j0, w, d); a += dir * (d + (r() < .5 ? 1 : 0)); }
  }
  lots.sort((a, b) => a.dist - b.dist);
  W.lots = lots.slice(0, 30);
  W.lots.forEach((l, k) => {
    const lr = G.rng(seed + k * 31);
    const ru = l.w >= l.d, B = ru ? l.d : l.w;
    l.hs = {
      w: l.w, d: l.d, ru, seed: seed + k * 17, Hw: 14 + Math.floor(lr() * 6), Rr: Math.round(B * (5 + lr() * 2.2)),
      roof: lr() < .62 ? 'thatch' : 'slate', wall: lr() < .72 ? 'plaster' : 'wood', base: lr() < .4,
      chim: lr() < .8 ? (ru ? [l.w * .68, l.d * .16] : [l.w * .16, l.d * .66]) : null
    };
    let di = l.i0 + Math.floor(l.w / 2), dj = l.j0 + l.d;
    if (!inb(di, dj) || W.t[id(di, dj)] === T.WATER) { di = l.i0 + l.w; dj = l.j0 + Math.floor(l.d / 2); }
    l.door = [di, dj];
    l.k = k;
  });
  for (let k = W.lots.length; k < lots.length; k++) { const l = lots[k]; for (let i = l.i0; i < l.i0 + l.w; i++) for (let j = l.j0; j < l.j0 + l.d; j++) W.occ[id(i, j)] = 0; }
  // objects
  W.obj = [];
  const add = (k, i, j, v, blk) => { const [X, Y] = G.iso(i, j); W.obj.push({ k, i, j, v, X, Y, dp: i + j }); if (blk && inb(i | 0, j | 0)) W.blk[id(i | 0, j | 0)] = 1; };
  add('well', 26.5, 21.5, 0, 1); W.occ[id(26, 21)] = 1;
  add('logs', 12.9, 27.2, 0, 1); add('logs', 14.8, 26.9, 0, 1);
  W.lamps = [];
  for (const i of [7, 13, 31, 37, 43]) { add('lamp', i + .5, 22.95, 0, 0); W.lamps.push([i + .5, 22.95]); }
  for (const j of [7, 13, 31, 37, 43]) { add('lamp', 22.95, j + .5, 0, 0); W.lamps.push([22.95, j + .5]); }
  for (const [i, j] of [[21.2, 21.2], [21.2, 26.8], [26.8, 26.8]]) { add('lamp', i, j, 0, 0); W.lamps.push([i, j]); }
  // windmill, market and street props (vox props anchor at their back corner)
  const addV = (k, i, j, w, d, v = 0, of = null) => { const [X, Y] = G.iso(i, j); const o = { k, i, j, v, X, Y, dp: i + j + (w + d) / 2, of }; W.obj.push(o); return o; };
  const free = (i, j) => inb(i, j) && !W.occ[id(i, j)] && !W.blk[id(i, j)] && (W.t[id(i, j)] === T.GRASS || W.t[id(i, j)] === T.FOREST || W.t[id(i, j)] === T.DIRT);
  const take = (i, j, b = 1) => { W.occ[id(i, j)] = 1; if (b) W.blk[id(i, j)] = 1; if (W.t[id(i, j)] === T.FOREST) W.t[id(i, j)] = T.GRASS; };
  addV('mill', 19, 4, 2, 2);
  addV('stall', 21.1, 25.1, 1, .8, 0); take(21, 25);
  addV('stall', 25.1, 25.1, 1, .8, 1); take(25, 25);
  addV('stall', 21.1, 21.9, 1, .8, 2); take(21, 22);
  addV('cart', 25.0, 22.35, 1.1, .55); take(25, 22);
  add('sacks', 22.55, 25.55, 0, 0); add('sacks', 26.1, 22.6, 1, 0);
  if (free(27, 25)) { add('sign', 27.35, 25.3, 0, 0); take(27, 25, 0); }
  W.lots.forEach(l => {
    const q = H(l.k, 3, seed), door = (i, j) => i === l.door[0] && j === l.door[1];
    const ri = l.i0 + l.w, fj = l.j0 + l.d;
    // right-hand wall: woodpile or barrel + crates
    if (l.d >= 2 && free(ri, l.j0) && free(ri, l.j0 + 1) && !door(ri, l.j0) && !door(ri, l.j0 + 1) && q < .55) { addV('woodpile', ri + .05, l.j0 + .3, .32, 1.2, 0, l); take(ri, l.j0); take(ri, l.j0 + 1); }
    else if (free(ri, l.j0) && !door(ri, l.j0)) { addV('barrel', ri + .08, l.j0 + .12, .42, .42, 0, l); if (q > .3) addV('crates', ri + .1, l.j0 + .5, .5, .5, 0, l); take(ri, l.j0); }
    // front wall: bench, flower pots or sacks (away from the door)
    for (let i = l.i0; i < l.i0 + l.w; i++) {
      if (!free(i, fj) || door(i, fj) || Math.abs(i - l.door[0]) < 1) continue;
      const r = H(l.k, i, seed + 9);
      if (r < .4) { addV('bench', i + .15, fj + .04, .7, .25, 0, l); take(i, fj); }
      else if (r < .75) { add('pots', i + .5, fj + .3, l.k, 0); W.obj[W.obj.length - 1].of = l; take(i, fj, 0); }
      else if (r < .9) { add('sacks', i + .45, fj + .35, l.k, 0); W.obj[W.obj.length - 1].of = l; take(i, fj, 0); }
      break;
    }
  });
  for (const f of W.fields) { const i = f[0] + f[2] + .45, j = f[1] + f[3] + .45; if (inb(i | 0, j | 0) && W.t[id(i | 0, j | 0)] <= T.FOREST && !W.occ[id(i | 0, j | 0)]) { add('hay', i, j, f[0], 1); W.occ[id(i | 0, j | 0)] = 1; } }
  const gw = N * 32, gh = N * 16;
  W.trees = [];
  for (let i = -26; i < N + 26; i++) for (let j = -26; j < N + 26; j++) {
    const X = (i - j) * 16 + N * 16, Y = (i + j) * 8;
    if (X < -30 || X > gw + 30 || Y < -20 || Y > gh + 70) continue;
    const ins = inb(i, j), t = ins ? W.t[id(i, j)] : T.FOREST;
    if (ins && (W.occ[id(i, j)] || W.blk[id(i, j)])) continue;
    if (t !== T.FOREST && t !== T.GRASS) continue;
    const h = H(i, j, seed + 77), dens = t === T.FOREST ? .8 : (Math.abs(i - 23.5) < 4 || Math.abs(j - 23.5) < 4 ? 0 : .05);
    const ji = (H(i, j, 81) - .5) * .55, jj = (H(i, j, 82) - .5) * .55, v = Math.floor(H(i, j, 83) * 64);
    if (h < dens) {
      const kn = G.vnoise(i / 6, j / 6, seed + 5), q = H(i, j, 84);
      const k = t === T.GRASS ? (q < .45 ? 'oak' : q < .75 ? 'birch' : 'bush') : kn < .52 ? (q < .9 ? 'pine' : 'birch') : kn < .78 ? (q < .7 ? 'oak' : 'pine') : (q < .6 ? 'birch' : 'oak');
      add(k, i + .5 + ji, j + .5 + jj, v, ins);
      if (ins && t === T.FOREST && k !== 'bush') W.trees.push(W.obj[W.obj.length - 1]);
    } else if (h < dens + .05) add(H(i, j, 85) < .5 ? 'rock' : 'bush', i + .5 + ji, j + .5 + jj, v, ins);
  }
  // fences
  W.fence = [];
  const fenceRect = (i0, j0, w, d, gate) => {
    const pts = [[i0, j0], [i0 + w, j0], [i0 + w, j0 + d], [i0, j0 + d], [i0, j0]];
    for (let s = 0; s < 4; s++) {
      const [a, b] = [pts[s], pts[s + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len * 2);
      for (let k = 0; k < n; k++) {
        if (s === gate && Math.abs(k - n / 2) < 1.5) continue;
        W.fence.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]);
      }
    }
  };
  W.fields.forEach((f, k) => fenceRect(f[0], f[1], f[2], f[3], k % 2 ? 3 : 1));
  fenceRect(30, 3, 10, 8, 2);
  // initial field stages (spring: part sown, part tilled)
  W.ftiles = [];
  W.fields.forEach(f => { for (let j = f[1]; j < f[1] + f[3]; j++) for (let i = f[0]; i < f[0] + f[2]; i++) W.ftiles.push(id(i, j)); });
  W.ftiles.forEach((t, k) => { W.fs[t] = k < 70 ? 2 : k < 120 ? 1 : 0; });
  W.ground = document.createElement('canvas'); W.ground.width = gw; W.ground.height = gh;
  return W;
};

// paint ground pixels in a rect of the ground canvas
const LAND = t => t === T.GRASS || t === T.PAST || t === T.FOREST;
G.paintGround = (W, p, x0 = 0, y0 = 0, x1 = N * 32, y1 = N * 16) => {
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(N * 32, Math.ceil(x1)); y1 = Math.min(N * 16, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  const cx = W.ground.getContext('2d'), im = cx.createImageData(w, h), d = im.data, s = p.s, win = p.winter, sd = W.seed;
  const TIP = [104, 110, 84], LEAVES = [[196, 96, 40], [222, 150, 54], [170, 70, 34]];
  // anchored decal: is pixel (px,py) part of a decal whose anchor lives in a cell of size cw x ch with probability pr?
  let AX = 0, AY = 0, AH = 0;
  const anchor = (px, py, cw, ch, pr, salt, rx, ryUp, ryDn) => {
    const gx = Math.floor(px / cw), gy = Math.floor(py / ch);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const hx = gx + ox, hy = gy + oy, hv = H(hx, hy, salt);
      if (hv >= pr) continue;
      const ax = hx * cw + Math.floor(H(hx, hy, salt + 1) * cw), ay = hy * ch + Math.floor(H(hx, hy, salt + 2) * ch);
      const dx = px - ax, dy = py - ay;
      if (dx >= -rx && dx <= rx && dy >= -ryUp && dy <= ryDn) { AX = dx; AY = dy; AH = hv / pr; return true; }
    }
    return false;
  };
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
    const X = px - N * 16, fi = (X / 16 + py / 8) / 2, fj = (py / 8 - X / 16) / 2;
    const oi = (G.vnoise(px / 5, py / 4, 1) - .5) * .42, oj = (G.vnoise(px / 5, py / 4, 2) - .5) * .42;
    const wi = fi + oi, wj = fj + oj, ti = Math.floor(wi), tj = Math.floor(wj), t = W.tile(ti, tj);
    const hh = H(px, py, 3);
    let c;
    if (LAND(t)) {
      const nb = [W.tile(Math.floor(wi + .2), tj), W.tile(Math.floor(wi - .2), tj), W.tile(ti, Math.floor(wj + .2)), W.tile(ti, Math.floor(wj - .2))];
      const edge = nb.some(q => !LAND(q)), edgeRoad = nb.some(q => q === T.ROAD || q === T.PLAZA || q === T.DIRT);
      const n1 = G.fbm(px / 40, py / 26, sd + 11), n2 = G.vnoise(px / 6, py / 4, 12);
      if (t === T.FOREST) {
        c = R(p.floor, .12 + n1 * .65 + (n2 - .5) * .35 - (edge ? .12 : 0), px, py);
        if (!win && anchor(px, py, 8, 5, .22, 61, 2, 2, 0)) {
          const fern = (AY === 0 && Math.abs(AX) === 2) || (AY === -1 && Math.abs(AX) <= 1) || (AY === -2 && AX === 0);
          if (fern) c = AY === -2 ? p.grass[5] : AY === -1 ? p.grass[AX < 0 ? 4 : 3] : p.grass[2];
        } else if (!win && anchor(px, py, 11, 7, .05, 64, 1, 1, 1)) {
          if (AY === -1 && AX >= -1 && AX <= 0) c = AX === -1 ? [208, 66, 50] : [170, 44, 36];
          else if (AY === 0 && AX === -1) c = [232, 220, 200]; else if (AY === -1 && AX === 1) c = null;
          if (AY === -1 && AX === -1 && AH < .5) c = [246, 236, 226];
        }
        if (!c) c = R(p.floor, .3, px, py);
        if (!win && hh < .025) c = p.dirt[2 + (hh * 100 | 0) % 2];
        else if (s === 2 && hh < .05) c = LEAVES[(hh * 100 | 0) % 3];
        else if (win && hh < .01) c = p.pine[2];
      } else {
        c = R(p.grass, .2 + n1 * .75 + (n2 - .5) * .35 + (t === T.PAST ? .08 : 0) - (edge ? .14 : 0), px, py);
        if (edgeRoad && !win && hh < .12) c = p.grass[1];
        if (anchor(px, py, 6, 4, win ? .12 : .34, 51, 1, 2, 0)) {
          const tall = AH < .4;
          if (win) { if (AY <= -1 && AX === 0) c = TIP; }
          else if (AY === 0) c = AX === 0 ? p.grass[1] : null || c;
          else if (AY === -1) c = p.grass[AX === 0 ? 5 : 4];
          else if (AY === -2 && (AX === 0 || (tall && AX === 1))) c = p.grass[6];
        } else if (!win && s < 2 && anchor(px, py, 9, 6, .1, 56, 1, 1, 1)) {
          const col = p.flower[(AH * 13 | 0) % 5];
          if ((AX === 0 && AY === 0) || (AX === 1 && AY === -1) || (AX === -1 && AY === 1 && AH < .6)) c = AX === 0 ? col : [col[0] * .85, col[1] * .85, col[2] * .85];
          else if (AX === 0 && AY === 1) c = p.grass[2];
        } else if (hh < .01) c = win ? p.pine[3] : p.grass[6];
        if (s === 2 && hh > .985) c = LEAVES[(hh * 1000 | 0) % 3];
      }
    } else if (t === T.FIELD) {
      const st = W.fs[ti * N + tj], k = W.fid[ti * N + tj] | 0;
      const q = (k % 2 ? fi : fj) * 3.2 + (G.vnoise(px / 9, py / 9, 21) - .5) * .3, f = q - Math.floor(q);
      const a = (k % 2 ? fj : fi) * 9, fa = a - Math.floor(a);
      if (win) c = f < .3 && hh < .22 ? p.furrow[2] : R(p.snow, f < .48 ? .78 - f * .3 : .4, px, py);
      else if (st === 0) {
        c = R(p.furrow, .5 + (f < .5 ? .08 : -.08) + (G.vnoise(px / 4, py / 3, 22) - .5) * .35, px, py);
        if (hh < .1) c = s === 2 ? p.gold[2] : p.grass[2 + (hh * 30 | 0) % 3];
      } else if (st === 5) {
        c = R(p.furrow, f < .5 ? .62 : .32, px, py);
        if (f < .42 && fa < .35) c = f < .22 ? p.gold[4] : p.gold[2];
        else if (hh < .06) c = p.gold[3];
      } else if (st === 4) {
        c = R(p.gold, f > .78 ? .12 : f < .26 ? .78 + hh * .3 : .45 + (px % 2 ? .1 : -.04) + (hh - .5) * .3, px, py);
        if (f < .3 && hh < .18) c = p.gold[5];
        if (hh > .996) c = [196, 40, 36];
      } else if (st === 3) {
        if (f < .62 && fa < .82) {
          const l = .7 - f * .7 + (H(px, py >> 1, 26) - .5) * .35 - (fa > .66 ? .2 : 0);
          c = R(p.crop, l, px, py);
        } else c = f > .8 ? p.furrow[0] : R(p.furrow, .25, px, py);
      } else {
        c = f < .48 ? R(p.furrow, f < .12 ? .95 : .68 + (hh - .5) * .15, px, py) : R(p.furrow, f > .82 ? .03 : .2, px, py);
        if (f < .45 && f > .12 && hh < .05) c = p.furrow[1];
        if (st === 2 && fa < .14) { if (f > .1 && f < .3) c = p.crop[3]; else if (f >= .3 && f < .42) c = p.crop[1]; }
      }
    } else if (t === T.ROAD || t === T.PLAZA) {
      const ex = px / 6, ey = py / 4, gx = Math.floor(ex), gy = Math.floor(ey);
      let d1 = 9, d2 = 9, cid = 0, fx = 0, fy = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const hx2 = gx + ox, hy2 = gy + oy, qx = hx2 + .12 + H(hx2, hy2, 31) * .76, qy = hy2 + .12 + H(hx2, hy2, 32) * .76;
        const dx = ex - qx, dy = ey - qy, dd = dx * dx + dy * dy;
        if (dd < d1) { d2 = d1; d1 = dd; cid = H(hx2, hy2, 33); fx = dx; fy = dy; } else if (dd < d2) d2 = dd;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const grassy = W.tile(Math.floor(wi + .16), tj) <= T.FOREST || W.tile(Math.floor(wi - .16), tj) <= T.FOREST || W.tile(ti, Math.floor(wj + .16)) <= T.FOREST || W.tile(ti, Math.floor(wj - .16)) <= T.FOREST;
      if (win && G.vnoise(px / 8, py / 6, 41) > .32) c = R(p.snow, .3 + G.vnoise(px / 4, py / 3, 42) * .45 + (edge < .12 ? -.12 : 0), px, py);
      else if (edge < .11) c = !win && hh < .18 ? p.moss[0] : t === T.PLAZA ? p.stone[1] : p.dirt[2];
      else {
        let l = .3 + cid * .44 + (H(px, py, 34) - .5) * .08 - (grassy ? .1 : 0);
        if (edge < .24) l += fx + fy * 1.4 < 0 ? .2 : -.16;
        c = R(p.stone, l, px, py);
        if (cid > .9) c = [c[0] * 1.06, c[1] * .98, c[2] * .9];
      }
      if (grassy && !win && hh < .1) c = p.grass[3 + (hh * 40 | 0) % 2];
    } else if (t === T.DIRT) {
      c = win ? R(p.snow, .35 + G.vnoise(px / 5, py / 4, 43) * .4, px, py) : R(p.dirt, .42 + (G.vnoise(px / 7, py / 5, 44) - .5) * .55, px, py);
      if (!win) {
        const rut = (Math.abs(((wi + wj) * 2.2) % 1 - .5) < .06) && G.vnoise(px / 6, py / 6, 46) > .4;
        if (rut) c = p.dirt[1];
        if (hh < .02) c = p.stone[4]; else if (hh < .03) c = p.stone[2];
      }
    } else {
      let near = false, mid = false;
      for (const [ox, oy, r2] of [[4, 0, 1], [-4, 0, 1], [0, 2, 1], [0, -2, 1], [9, 0, 2], [-9, 0, 2], [0, 5, 2], [0, -5, 2]]) {
        const X2 = X + ox, py2 = py + oy, a = (X2 / 16 + py2 / 8) / 2 + oi, b = (py2 / 8 - X2 / 16) / 2 + oj;
        if (W.tile(Math.floor(a), Math.floor(b)) !== T.WATER) { if (r2 === 1) near = true; else mid = true; }
      }
      if (win) {
        c = near ? R(p.snow, .6, px, py) : R(p.water, .45 + G.vnoise(px / 9, py / 4, 45) * .4, px, py);
        if (!near && Math.abs(G.vnoise(px / 7, py / 4, 47) - .5) < .03) c = p.water[1];
      } else if (near) {
        c = hh < .45 ? p.dirt[2] : hh < .7 ? p.moss[1] : p.dirt[3];
        if (H(px, 0, 61) < .22) c = (py + px) % 3 ? [58, 92, 40] : [92, 124, 52];
        if (H(px, py >> 2, 62) < .06) c = [110, 70, 40];
      } else {
        c = R(p.water, (mid ? .58 : .28) + G.fbm(px / 20, py / 10, 46) * .3, px, py);
        if (((py + Math.floor(G.vnoise(px / 14, py / 4, 47) * 8)) % 6 === 0) && H(px >> 2, py, 48) < .5) c = p.water[mid ? 5 : 4];
        if (!mid && anchor(px, py, 8, 5, .09, 66, 2, 1, 1)) {
          const pad = Math.abs(AX) + Math.abs(AY) * 2 <= 3 && !(AX === 1 && AY === 0);
          if (pad) c = AY < 0 ? [96, 146, 70] : [62, 112, 54];
          if (AX === 0 && AY === 0 && AH < .35 && s < 2) c = [236, 150, 186];
        }
      }
    }
    const k = ((py - y0) * w + (px - x0)) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  cx.putImageData(im, x0, y0);
  // fences on top
  const P = (x, y, c) => { if (x >= x0 - 2 && x < x1 + 2 && y >= y0 - 8 && y < y1 + 2) { cx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; cx.fillRect(x, y, 1, 1); } };
  for (const f of W.fence) {
    const [ax, ay] = G.iso(f[0], f[1]), [bx, by] = G.iso(f[2], f[3]);
    if (Math.max(ax, bx) < x0 - 4 || Math.min(ax, bx) > x1 + 4 || Math.max(ay, by) < y0 - 2 || Math.min(ay, by) > y1 + 8) continue;
    G.line((x, y) => P(x, y, [0, 0, 0].map((v, i) => p.grass[1][i] * .8)), ax + 1, ay + 1, bx + 1, by + 1, 0);
    G.line((x, y) => P(x, y, p.trunk[4]), ax, ay - 5, bx, by - 5, 0);
    G.line((x, y) => P(x, y, p.trunk[1]), ax, ay - 4, bx, by - 4, 0);
    G.line((x, y) => P(x, y, p.trunk[3]), ax, ay - 2, bx, by - 2, 0);
    for (let y = -6; y <= 0; y++) P(Math.round(ax), Math.round(ay) + y, y === -6 ? (win ? p.snow[6] : p.trunk[4]) : y < -3 ? p.trunk[2] : p.trunk[1]);
    P(Math.round(ax) + 1, Math.round(ay) - 1, p.trunk[0]);
    if (win) G.line((x, y) => { if (H(x, y, 9) < .6) P(x, y, p.snow[5]); }, ax, ay - 6, bx, by - 6, 0);
  }
};

// BFS path on the tile grid (8-way, no corner cutting)
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
G.path = (W, si, sj, ti, tj) => {
  if (!W.inb(si, sj) || !W.inb(ti, tj)) return null;
  const s = si * N + sj, g = ti * N + tj;
  if (s === g) return [[ti, tj]];
  const prev = W._prev || (W._prev = new Int32Array(N * N)), q = W._q || (W._q = new Int32Array(N * N)), B = W.blk;
  prev.fill(-1);
  let hd = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (hd < tl) {
    const c = q[hd++]; if (c === g) break;
    const ci = (c / N) | 0, cj = c % N;
    for (let k = 0; k < 8; k++) {
      const ni = ci + DI[k], nj = cj + DJ[k];
      if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const n = ni * N + nj;
      if (prev[n] !== -1 || (B[n] && n !== g)) continue;
      if (k >= 4 && (B[ci * N + nj] || B[ni * N + cj])) continue;
      prev[n] = c; q[tl++] = n;
    }
  }
  if (prev[g] === -1) return null;
  const out = [];
  for (let c = g; c !== s; c = prev[c]) out.push([(c / N) | 0, c % N]);
  return out.reverse();
};
}
