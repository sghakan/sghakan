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
G.paintGround = (W, p, x0 = 0, y0 = 0, x1 = N * 32, y1 = N * 16) => {
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(N * 32, Math.ceil(x1)); y1 = Math.min(N * 16, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
  const cx = W.ground.getContext('2d'), im = cx.createImageData(w, h), d = im.data, s = p.s, win = p.winter, sd = W.seed;
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
    const X = px - N * 16, fi = (X / 16 + py / 8) / 2, fj = (py / 8 - X / 16) / 2;
    const wi = fi + (G.vnoise(px / 5, py / 4, 1) - .5) * .42, wj = fj + (G.vnoise(px / 5, py / 4, 2) - .5) * .42;
    const ti = Math.floor(wi), tj = Math.floor(wj), t = W.tile(ti, tj);
    const hh = H(px, py, 3);
    let c;
    if (t === T.GRASS || t === T.PAST || t === T.FOREST) {
      const n1 = G.fbm(px / 40, py / 26, sd + 11), n2 = G.vnoise(px / 6, py / 4, 12);
      if (t === T.FOREST) {
        c = R(p.floor, .12 + n1 * .65 + (n2 - .5) * .35, px, py);
        if (!win && hh < .03) c = p.dirt[2 + (hh * 100 | 0) % 2];
        else if (!win && hh < .04) c = p.grass[4];
        else if (win && hh < .01) c = p.pine[2];
      } else {
        c = R(p.grass, .2 + n1 * .75 + (n2 - .5) * .35 + (t === T.PAST ? .08 : 0), px, py);
        if (hh < .012) c = p.grass[6];
        else if (!win && hh < .02 && s < 2) c = p.flower[(H(px, py, 9) * 5) | 0];
        else if (!win && H(px, py + 1, 4) < .03) c = p.grass[1];
        else if (win && hh < .012) c = p.pine[3];
      }
    } else if (t === T.FIELD) {
      const st = W.fs[ti * N + tj], k = W.fid[ti * N + tj] | 0;
      const q = (k % 2 ? fi : fj) * 3.2 + (G.vnoise(px / 9, py / 9, 21) - .5) * .3, f = q - Math.floor(q);
      if (win) c = hh < .06 ? p.furrow[3] : R(p.snow, f < .5 ? .75 : .42, px, py);
      else if (st === 0 || st === 5) {
        c = R(p.furrow, .45 + (G.vnoise(px / 4, py / 3, 22) - .5) * .5, px, py);
        if (st === 5 && f < .45 && hh < .5) c = p.gold[(hh * 6 | 0) % 3 + 1];
        else if (st === 0 && G.vnoise(px / 3, py / 3, 23) > .72) c = R(s === 2 ? p.gold : p.grass, .3 + hh * .4, px, py);
      } else if (st === 4) c = R(p.gold, f < .55 ? .55 + hh * .45 : .2 + hh * .3, px, py);
      else if (st === 3) c = f < .55 ? R(p.crop, .45 + (hh - .5) * .8 - f * .5, px, py) : R(p.crop, .1 + hh * .2, px, py);
      else {
        c = f < .48 ? R(p.furrow, f < .18 ? .92 : .68, px, py) : R(p.furrow, f > .82 ? .05 : .2, px, py);
        if (hh < .02) c = p.furrow[1];
        if (st === 2 && f < .4 && H(px >> 1, py, 24) < .07) c = p.crop[2 + (hh * 40 | 0) % 2];
      }
    } else if (t === T.ROAD || t === T.PLAZA) {
      const ex = px / 5.5, ey = py / 3.6, gx = Math.floor(ex), gy = Math.floor(ey);
      let d1 = 9, d2 = 9, cid = 0, fx = 0, fy = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const hx2 = gx + ox, hy2 = gy + oy, qx = hx2 + .1 + H(hx2, hy2, 31) * .8, qy = hy2 + .1 + H(hx2, hy2, 32) * .8;
        const dx = ex - qx, dy = ey - qy, dd = dx * dx + dy * dy;
        if (dd < d1) { d2 = d1; d1 = dd; cid = H(hx2, hy2, 33); fx = dx; fy = dy; } else if (dd < d2) d2 = dd;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      if (win && G.vnoise(px / 8, py / 6, 41) > .32) c = R(p.snow, .3 + G.vnoise(px / 4, py / 3, 42) * .45, px, py);
      else if (edge < .12) c = t === T.PLAZA ? p.stone[1] : p.dirt[2];
      else c = R(p.stone, .38 + cid * .45 + (fx + fy < -.22 ? .16 : fx + fy > .3 ? -.14 : 0), px, py);
    } else if (t === T.DIRT) {
      c = win ? R(p.snow, .35 + G.vnoise(px / 5, py / 4, 43) * .4, px, py) : R(p.dirt, .4 + (G.vnoise(px / 7, py / 5, 44) - .5) * .55, px, py);
      if (!win && hh < .025) c = p.stone[4];
    } else {
      let shore = false;
      for (const [ox, oy] of [[5, 0], [-5, 0], [0, 3], [0, -3]]) {
        const X2 = X + ox, py2 = py + oy, a = (X2 / 16 + py2 / 8) / 2, b = (py2 / 8 - X2 / 16) / 2;
        if (W.tile(Math.floor(a + wi - fi), Math.floor(b + wj - fj)) !== T.WATER) shore = true;
      }
      if (win) c = shore ? p.water[1] : R(p.water, .45 + G.vnoise(px / 9, py / 4, 45) * .4, px, py);
      else if (shore) c = hh < .5 ? p.dirt[2] : p.moss[1];
      else {
        c = R(p.water, .3 + G.fbm(px / 20, py / 10, 46) * .35, px, py);
        if (((py + Math.floor(G.vnoise(px / 14, py / 4, 47) * 8)) % 6 === 0) && H(px >> 2, py, 48) < .5) c = p.water[4];
      }
    }
    const k = ((py - y0) * w + (px - x0)) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  cx.putImageData(im, x0, y0);
  // fences on top
  const P = (x, y, c) => { if (x >= x0 - 2 && x < x1 + 2 && y >= y0 - 8 && y < y1 + 2) { cx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; cx.fillRect(x, y, 1, 1); } };
  for (const f of W.fence) {
    const [ax, ay] = G.iso(f[0], f[1]), [bx, by] = G.iso(f[2], f[3]);
    if (Math.max(ax, bx) < x0 - 4 || Math.min(ax, bx) > x1 + 4 || Math.max(ay, by) < y0 - 2 || Math.min(ay, by) > y1 + 8) continue;
    G.line((x, y) => P(x, y, p.trunk[3]), ax, ay - 4, bx, by - 4, p.trunk[3]);
    G.line((x, y) => P(x, y, p.trunk[2]), ax, ay - 2, bx, by - 2, p.trunk[2]);
    for (let y = -5; y <= 0; y++) P(Math.round(ax), Math.round(ay) + y, y === -5 ? (win ? p.snow[6] : p.trunk[4]) : p.trunk[1]);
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
