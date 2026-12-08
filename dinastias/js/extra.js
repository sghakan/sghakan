'use strict';
// New sprites for the dynasty game: watchtower, church, heraldic banners and shields.
{
const G = window.G, H = G.hash, R = G.ramp;
const lit = f => f === 'L' ? .78 : f === 'R' ? .46 : .95;

G.mkTower = (p, snow) => {
  const w = 1.6, Ht = 40, mid = w * 8;
  return G.vox(w, w, Ht + 5, (u, v, z) => {
    if (u < .05 || v < .05 || u > w - .05 || v > w - .05) return 0;
    if (z <= Ht) return z < 6 ? 2 : 1;
    const eu = u < .3 || u > w - .3, ev = v < .3 || v > w - .3;
    if (!eu && !ev) return 0;
    const a = eu ? v : u;
    return Math.floor(a * 16 / 4) % 2 === 0 && z <= Ht + 4 ? 1 : 0;
  }, (m, f, u, v, z, sx, sy) => {
    if (f === 'T') return snow ? R(p.snow, .82, sx, sy) : R(p.stone, .72, sx, sy);
    const a = (f === 'R' ? v : u) * 16, L = lit(f);
    if (f === 'L' && Math.abs(a - mid) < 2.6 && z < 10) return z > 8.6 || Math.abs(a - mid) > 2 ? R(p.stone, .25, sx, sy) : R(p.trunk, .42 + (sx & 1 ? .06 : 0), sx, sy);
    if (Math.abs(a - mid) < .9 && ((z > 18 && z < 23) || (z > 29 && z < 34))) return z > 30 && f === 'L' ? [255, 196, 110, 'slit', 1] : [30, 28, 36];
    const row = Math.floor(z / 3), off = (row % 2) * 3, mort = z % 3 < 1 || ((a + off) % 6) < 1;
    let c = R(p.stone, L * .82 - (mort ? .18 : 0) + (H(Math.floor((a + off) / 6), row, 7) - .5) * .18 - (m === 2 ? .08 : 0), sx, sy);
    if (!snow && z < 5 && H(sx, sy, 3) < .25) c = R(p.moss, .4, sx, sy);
    return c;
  }, .9);
};

G.mkChurch = (p, snow) => {
  const W = 3, D = 4, Hw = 17, Rr = 13, tw0 = 1.05, tw1 = 1.95, tv0 = 2.85, Ht = 40, Hs = 20, cu = (tw0 + tw1) / 2, cv = (tv0 + D - .1) / 2;
  const roofTop = u => Hw + Rr * (1 - Math.abs(u - W / 2) / (W / 2 - .12));
  return G.vox(W, D, Ht + Hs + 4, (u, v, z) => {
    if (u >= tw0 && u <= tw1 && v >= tv0 && v <= D - .1) {
      if (z <= Ht) return 2;
      const r = (1 - (z - Ht) / Hs) * (tw1 - tw0) / 2 + .03;
      if (z <= Ht + Hs && Math.max(Math.abs(u - cu), Math.abs(v - cv)) <= r) return 4;
      if (z > Ht + Hs && z <= Ht + Hs + 4 && Math.abs(u - cu) < .05 && (Math.abs(v - cv) < .05 || (Math.abs(z - Ht - Hs - 2.5) < .6 && Math.abs(v - cv) < .2))) return 5;
      return 0;
    }
    if (u >= .12 && u <= W - .12 && v >= .05 && v <= tv0 + .25) {
      const top = roofTop(u);
      if (z > Hw - 1.5 && z <= top && z >= top - 2.6) return 3;
    }
    if (u >= .3 && u <= W - .3 && v >= .2 && v <= tv0 + .1 && z <= roofTop(u) - 2.6) return 1;
    if (Math.hypot(u - W / 2, (v - .2) * 1.2) < .9 && v < .2 && z <= Hw - 4) return 1;
    return 0;
  }, (m, f, u, v, z, sx, sy) => {
    const L = lit(f), n = (H(sx, sy, 11) - .5) * .12;
    if (m === 5) return [232, 196, 92];
    if (m === 3 || m === 4) {
      if (snow && (f === 'T' || m === 3 && f !== 'R') && H(sx, sy, 4) < .8) return R(p.snow, .55 + L * .35, sx, sy);
      const row = Math.floor(z / 2);
      return R(p.slate, (m === 4 ? .2 : .35) + L * .55 + (row % 2 ? .06 : -.06) + (H(Math.floor(u * 8 + row), row, 9) - .5) * .2, sx, sy);
    }
    if (m === 2) {
      const a = (f === 'R' ? v : u) * 16, mid = f === 'R' ? cv * 16 : cu * 16;
      if (f === 'L' && Math.abs(a - mid) < 3 && z < 12) { const arch = z > 9 + (1 - Math.abs(a - mid) / 3) * 2.5; return arch ? R(p.stone, .3, sx, sy) : R(p.trunk, .38 + (sx & 1 ? .06 : 0), sx, sy); }
      if (Math.abs(a - mid) < 2.2 && z > Ht - 9 && z < Ht - 2) return z > Ht - 4 && Math.abs(a - mid) < 1 ? [212, 170, 70] : [26, 24, 32];
      if (f === 'L' && Math.abs(a - mid) < 2.5 && Math.abs(z - 24) < 2.5 && Math.hypot(a - mid, z - 24) < 2.5) return Math.hypot(a - mid, z - 24) < 1 ? [250, 210, 120, 'rose', 1] : [110, 60, 140, 'rose', 0];
      const row = Math.floor(z / 3), off = (row % 2) * 3, mort = z % 3 < 1 || ((a + off) % 6) < 1;
      return R(p.stone, L * .84 - (mort ? .17 : 0) + (H(Math.floor((a + off) / 6), row, 7) - .5) * .16, sx, sy);
    }
    if (f === 'R') {
      const wv = [.75, 1.5, 2.25].find(x => Math.abs(v - x) < .1);
      if (wv && z > 6 && z < 13 + (1 - Math.abs(v - wv) / .1) * 1.5) return z < 7 ? R(p.stone, .5, sx, sy) : [90 + (z % 3) * 30, 60, 120 + (sy % 2) * 40, 'w' + wv, z > 10 ? 1 : 0];
    }
    if (z < 4) return R(p.stone, L * .75 + n, sx, sy);
    const buttress = f === 'R' && [.4, 1.1, 1.9, 2.65].some(x => Math.abs(v - x) < .06);
    return R(p.plaster, .22 + L * .62 + n - (buttress ? .2 : 0), sx, sy);
  }, .9);
};

// heraldry
const GLY = [
  ['X.X.X.X', 'XXXXXXX', '.XXXXX.', '.XX.XX.', '.XXXXX.', '.XX.XX.', 'XXXXXXX'],
  ['...X...', '...X...', 'XXXXXXX', '...X...', '...X...', '...X...', '...X...'],
  ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', 'X.....X'],
  ['..XXX..', '.XX....', 'XX.....', 'XX.....', 'XX.....', '.XX....', '..XXX..'],
  ['...X...', '..XXX..', 'X.XXX.X', 'XXXXXXX', '...X...', '.XXXXX.', '..X.X..'],
  ['X.X.X.X', 'XX...XX', '.XXXXX.', '...X...', '..XXX..', '..XXX..', '...X...']
];
const hexc = h => G.hx(h);
G.glyph = (P, x0, y0, em, col) => { const g = GLY[em % 6]; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (g[y][x] === 'X') P(x0 + x, y0 + y, col); };
// contrast: an emblem in the same tincture as its field gets a lighter or darker tone
G.emCol = (col) => { const a = hexc(G.TINCT[col[0]]), b = hexc(G.TINCT[col[1]]); if (col[0] !== col[1]) return b; const l = a[0] * .3 + a[1] * .59 + a[2] * .11; return l > 128 ? [40, 36, 40] : [236, 232, 220]; };
G.mkShield = (col, em) => G.spr(13, 15, P => {
  const f = hexc(G.TINCT[col[0]]), e = G.emCol(col);
  for (let y = 0; y < 15; y++) for (let x = 0; x < 13; x++) {
    const inside = y < 9 ? true : Math.abs(x - 6) <= 6 - (y - 9) * 1.1;
    if (!inside) continue;
    const edge = x === 0 || x === 12 || y === 0 || (y >= 9 && Math.abs(x - 6) > 5.2 - (y - 9) * 1.1);
    P(x, y, edge ? [38, 28, 22] : f.map(v => v * (1 - y * .012)));
  }
  G.glyph(P, 3, 3, em, e);
  P(1, 1, [255, 255, 255], 90); P(2, 1, [255, 255, 255], 60); P(1, 2, [255, 255, 255], 60);
});
G.shieldURL = (col, em) => G.mkShield(col, em).toDataURL();
// banner on a pole, two waving frames; anchor at the pole foot (ax 3, ay 29)
G.mkBanner = (col, em, fr) => {
  const c = G.spr(17, 31, P => {
    const f = hexc(G.TINCT[col[0]]), e = G.emCol(col);
    G.ell(P, 3, 29, 3, 1, [6, 12, 8], 90);
    for (let y = 2; y <= 29; y++) { P(3, y, [92, 64, 38]); P(2, y, [56, 38, 24]); }
    P(2, 1, [232, 196, 92]); P(3, 1, [250, 220, 120]); P(2, 0, [200, 160, 70]);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 13; x++) {
      const wy = Math.round(Math.sin((x + fr * 2) * .7) * (x / 13) * 1.2);
      const shade = 1 - (Math.sin((x + fr * 2) * .7 + 1.2) * .12) * (x / 13);
      const tail = y === 9 && (x % 4 === 3);
      if (tail) continue;
      P(4 + x, 3 + y + wy, (x === 12 || y === 9 || y === 0) ? f.map(v => v * .7 * shade) : f.map(v => v * shade));
    }
    const g = GLY[em % 6];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (g[y][x] === 'X') { const xx = 7 + x, wy = Math.round(Math.sin((xx - 4 + fr * 2) * .7) * ((xx - 4) / 13) * 1.2); P(xx, 4 + y + wy, e); }
  });
  return { c, ax: 3, ay: 29 };
};
}
