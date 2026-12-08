'use strict';
{
const G = window.G, H = G.hash, R = G.ramp;
const dk = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const lit = f => f === 'L' ? .78 : f === 'R' ? .46 : .95;
const IRON = [58, 58, 64];

// flat (undithered) ramp pick: small props read cleaner without checker dithering
const F = (r, l) => r[G.clamp(Math.round(l * (r.length - 1)), 0, r.length - 1)];
const OAK = [[52, 34, 20], [78, 52, 30], [106, 72, 42], [136, 96, 56], [166, 122, 74], [196, 152, 98], [222, 184, 128]];
const PINEW = [[88, 62, 36], [128, 92, 54], [164, 124, 76], [196, 156, 102], [222, 188, 134], [240, 214, 166]];

G.mkBarrel = (p, snow) => G.vox(.46, .46, 14, (u, v, z) => {
  const r = .2 + .03 * (1 - Math.abs(z - 6) / 6);
  return (u - .23) ** 2 + (v - .23) ** 2 <= r * r && z <= 12 ? 1 : 0;
}, (m, f, u, v, z, sx, sy) => {
  const rr = Math.hypot(u - .23, v - .23);
  if (f === 'T' || z >= 12) return snow ? F(p.snow, rr > .15 ? .7 : .9) : rr > .16 ? F(OAK, .55) : F(OAK, (Math.floor(v * 30) % 2 ? .5 : .42));
  const nx = (u - .23) / .22, ny = (v - .23) / .22, l = .5 + ny * .3 - nx * .14;
  if (z === 2 || z === 3 || z === 9 || z === 10) return dk(IRON, .75 + l * .7 + (z === 3 || z === 10 ? -.15 : 0));
  const stave = Math.floor(Math.atan2(v - .23, u - .23) * 4) % 2;
  return F(OAK, l + (stave ? .07 : -.04) + (z === 6 ? .08 : 0));
}, .3);

G.mkCrates = (p, snow) => {
  const bx = [[0, .48, 0, .48, 0, 8], [.08, .42, .1, .44, 9, 14]];
  return G.vox(.5, .5, 16, (u, v, z) => { for (const b of bx) if (u >= b[0] && u <= b[1] && v >= b[2] && v <= b[3] && z >= b[4] && z <= b[5]) return b === bx[0] ? 1 : 2; return 0; },
    (m, f, u, v, z, sx, sy) => {
      const b = bx[m - 1];
      if (f === 'T') { if (snow) return F(p.snow, .85); const e = u - b[0] < .05 || b[1] - u < .05 || v - b[2] < .05 || b[3] - v < .05; return F(PINEW, e ? .3 : (Math.floor((v - b[2]) * 30) % 3 === 0 ? .55 : .8)); }
      const a = f === 'R' ? v : u, a0 = f === 'R' ? b[2] : b[0], a1 = f === 'R' ? b[3] : b[1], L = f === 'L' ? .85 : .55;
      const frame = a - a0 < .06 || a1 - a < .06 || z - b[4] < 1 || b[5] - z < 1;
      const diag = Math.abs((a - a0) / (a1 - a0) - (z - b[4]) / (b[5] - b[4])) < .1;
      return F(PINEW, (frame || diag ? L * .5 : L * .85) + ((z - b[4]) % 3 === 1 && !frame && !diag ? -.12 : 0));
    }, .35);
};

G.mkWoodpile = (p, snow) => {
  const lg = (v, z) => { const row = Math.floor(z / 4), off = row % 2 ? .125 : 0, cv = Math.floor((v - off) / .25) * .25 + .125 + off; return [row, cv, Math.hypot((v - cv) * 16, z - row * 4 - 2)]; };
  return G.vox(.34, 1.25, 13, (u, v, z) => {
    if (u < 0 || u > .32 || v < 0 || v > 1.25 || z > 12) return 0;
    const [row, cv, d] = lg(v, z);
    if (cv < .1 || cv > 1.15 || row > 2 - Math.floor(Math.abs(cv - .625) * 2.2)) return 0;
    return d < 2.15 ? 1 : 0;
  }, (m, f, u, v, z, sx, sy) => {
    const [, , d] = lg(v, z);
    if (snow && f === 'T') return F(p.snow, .85);
    if (f === 'R') return d > 1.45 ? F(OAK, .25) : d < .6 ? F(PINEW, .35) : F(PINEW, .75 + (H(sx, sy, 2) < .2 ? -.12 : 0));
    return F(OAK, (f === 'L' ? .5 : .62) - (d > 1.6 ? .16 : 0) + (H(sx >> 1, sy, 2) - .5) * .12);
  }, .4);
};

G.mkBench = (p, snow) => G.vox(.72, .26, 8, (u, v, z) => {
  if (u < 0 || u > .72 || v < 0 || v > .26) return 0;
  if (z >= 4 && z <= 5) return 1;
  if (z < 4 && (u < .08 || u > .64) && v > .05 && v < .21) return 2;
  return 0;
}, (m, f, u, v, z, sx, sy) => m === 1 ? (snow && f === 'T' ? F(p.snow, .85) : F(OAK, f === 'T' ? (Math.floor(v * 24) % 2 ? .72 : .62) : f === 'L' ? .45 : .32)) : F(OAK, .2), .3);

G.mkCart = (p, snow) => G.vox(1.1, .55, 16, (u, v, z) => {
  const wh = (vw) => { if (Math.abs(v - vw) >= .05) return false; const r = Math.hypot((u - .55) * 16, z - 5); return r < 5.2 && (r > 4.2 || r < 1.2 || Math.abs(Math.atan2(z - 5, (u - .55) * 16) % (Math.PI / 3)) < .3); };
  if (wh(-.02) || wh(.57)) return 3;
  if (u >= .1 && u <= 1 && v >= .02 && v <= .53 && z >= 5 && z <= 10) {
    if (z <= 6 || u < .16 || u > .94 || v < .08 || v > .47) return 1;
    return z <= 8 && H(Math.floor(u * 20), Math.floor(v * 20), 3) < .7 ? 2 : 0;
  }
  if (u > 1 && u < 1.1 && Math.abs(v - .27) < .2 && Math.abs(z - (6 - (u - 1) * 30)) < 1.2) return 1;
  return 0;
}, (m, f, u, v, z, sx, sy) => {
  if (m === 3) { const r = Math.hypot((u - .55) * 16, z - 5); return r > 4.2 ? R(p.trunk, r > 4.7 ? .2 : .45, sx, sy) : r < 1.2 ? R(p.timber, .4, sx, sy) : R(p.trunk, .55, sx, sy); }
  if (m === 2) return snow ? R(p.snow, .8, sx, sy) : R(p.thatch, .65 + (H(sx, sy, 3) - .5) * .4, sx, sy);
  return R(p.plank, lit(f) * .7 + ((z | 0) % 2 ? .05 : -.05), sx, sy);
}, .4);

G.mkStall = (p, snow, kind) => {
  const A = [[178, 52, 44], [52, 92, 150], [64, 120, 70]][kind % 3];
  const GOODS = [[[198, 50, 40], [222, 84, 60], [120, 160, 60]], [[214, 176, 104], [190, 140, 70], [236, 206, 140]], [[96, 150, 70], [150, 186, 90], [230, 210, 120]]][kind % 3];
  return G.vox(1, .8, 24, (u, v, z) => {
    if (u < 0 || u > 1 || v < -.05 || v > .85) return 0;
    const post = (u < .06 || u > .94) && (v < .06 || (v > .69 && v < .75));
    const top = 20 - (v - .0) * 7;
    if (z >= top - 2 && z <= top && v <= .85) return 3;
    if (v > .8 && v <= .85 && z >= top - 4.5 + (Math.floor(u * 10) % 2) && z < top - 2) return 3;
    if (post && z <= top) return 1;
    if (v > .1 && v < .72 && z >= 7 && z <= 8) return 1;
    if (v > .14 && v < .68 && u > .06 && u < .94 && z >= 9 && z <= 10 && H(Math.floor(u * 10), Math.floor(v * 8), kind) < .75) return 2;
    if (v > .1 && v < .72 && z < 7 && (u < .06 || u > .94)) return 1;
    return 0;
  }, (m, f, u, v, z, sx, sy) => {
    if (m === 3) {
      const k = f === 'R' ? .64 : f === 'L' ? (v > .79 ? .82 : .93) : 1, top = 20 - v * 7;
      if (snow && f === 'T' && z > top - 1.5) return F(p.snow, .85);
      return dk(Math.floor(u * 5) % 2 ? A : [238, 230, 210], k * (1 - v * .12));
    }
    if (m === 2) return GOODS[(H(Math.floor(u * 10), Math.floor(v * 8), kind + 9) * 3) | 0].map(c => c * (f === 'T' ? 1 : .75));
    return F(OAK, f === 'T' ? .6 : f === 'L' ? ((z | 0) % 3 === 0 ? .32 : .48) : ((z | 0) % 3 === 0 ? .2 : .3));
  }, .5);
};

G.mkSacks = (p, snow) => {
  const c = G.spr(16, 12, (P, A, O, d, w, h, Q) => {
    G.ell(P, 9, 10, 7, 2, [6, 12, 8], 90);
    for (const [cx, cy, r] of [[5, 7, 3.6], [10, 7.5, 3.8], [7.5, 4, 3.2]]) for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x + .5 - cx) / r, dy = (y + .5 - cy) / (r * .9); if (dx * dx + dy * dy > 1) continue;
      P(x, y, snow && dy < -.4 ? p.snow[5] : R(p.plank, .75 - dx * .3 - dy * .3 + (H(x, y, 1) - .5) * .15, x, y));
    }
    P(7, 1, [120, 90, 50]); P(8, 1, [120, 90, 50]);
    Q(.5, .8, 1.06);
  });
  return { c, ax: 8, ay: 9 };
};

G.mkPots = (p, season) => {
  const c = G.spr(14, 12, (P, A, O, d, w, h, Q) => {
    for (const [cx, by] of [[4, 10], [10, 11]]) {
      for (let y = by - 4; y <= by; y++) for (let x = cx - 2 + (y > by - 2 ? 0 : -0); x <= cx + 2; x++) P(x, y, R([[110, 50, 30], [150, 74, 44], [184, 102, 64], [206, 132, 86]], .75 - (x - cx) * .2, x, y));
      for (let x = cx - 2; x <= cx + 2; x++) P(x, by - 4, [206, 132, 86]);
      if (season < 3) for (let k = 0; k < 9; k++) { const x = cx + (H(k, cx, 2) - .5) * 6, y = by - 5 - H(k, cx, 3) * 4; P(x, y, H(k, cx, 4) < .45 ? p.flower[(H(k, cx, 5) * 5) | 0] : p.leaf[3]); }
      else { P(cx, by - 5, p.snow[5]); P(cx - 1, by - 5, p.snow[4]); }
    }
    Q(.55, .8, 1.06);
  });
  return { c, ax: 7, ay: 10 };
};

G.mkSign = (p, snow) => {
  const c = G.spr(18, 22, (P, A, O, d, w, h, Q) => {
    G.ell(P, 9, 20, 3, 1, [6, 12, 8], 90);
    for (let y = 4; y <= 20; y++) { P(8, y, p.trunk[3]); P(9, y, p.trunk[1]); }
    const board = (y0, dir) => { for (let y = y0; y < y0 + 3; y++) for (let x = 2; x <= 15; x++) { const tip = dir > 0 ? x > 13 && Math.abs(y - y0 - 1) > (15 - x) : x < 4 && Math.abs(y - y0 - 1) > (x - 2); if (!tip) P(x, y, R(p.plank, y === y0 ? .8 : .5, x, y)); } for (let x = 4; x <= 13; x += 2) P(x, y0 + 1, [70, 50, 30]); };
    board(5, 1); board(10, -1);
    if (snow) for (let x = 3; x <= 14; x++) { P(x, 4, p.snow[5]); P(x, 9, p.snow[5]); }
    Q(.55, .8, 1.06);
  });
  return { c, ax: 9, ay: 20 };
};

// windmill: round tapered tower mill with stone footing and a domed thatch cap; sails come from G.millSails
G.mkMill = (p, snow) => {
  const Hm = 40, top = 13;
  const rad = z => .66 - Math.min(z, Hm) / Hm * .26, rc = rad(Hm) + .12;
  const spr = G.vox(2, 2, Hm + top + 5, (u, v, z) => {
    const dr = Math.hypot(u - 1, v - 1);
    if (z <= Hm) return dr <= rad(z) + (z < 7 ? .06 : 0) ? (z < 7 ? 2 : 1) : 0;
    if (z <= Hm + 1.5) return dr <= rc + .04 ? 4 : 0;
    const q = (z - Hm - 1.5) / top;
    if (q > 1) return dr < .05 && z < Hm + top + 4.5 ? 4 : 0;
    return dr <= rc * Math.sqrt(1 - q * q) ? 3 : 0;
  }, (m, f, u, v, z, sx, sy) => {
    const r = Math.max(.01, Math.hypot(u - 1, v - 1)), nx = (u - 1) / r, ny = (v - 1) / r;
    const L = G.clamp(.6 + ny * .3 - nx * .12, .2, 1), ang = Math.atan2(v - 1, u - 1);
    if (m === 4) return R(p.timber, .25 + L * .55, sx, sy);
    if (m === 3) {
      const q = (z - Hm - 1.5) / top, tl = f === 'T' ? .55 + (ny - nx) * .2 + (1 - q) * .1 : L * .8;
      if (snow && (f === 'T' || q > .45) && H(sx, sy, 3) < .85) return R(p.snow, .62 + tl * .35, sx, sy);
      const row = Math.floor(z / 2.4);
      return R(p.thatch, tl - (z % 2.4 < .8 ? .14 : 0) + (H(Math.floor(ang * 9), row, 7) - .5) * .2, sx, sy);
    }
    if (m === 2) {
      const row = Math.floor(z / 2.3), col = Math.floor(ang * 7 + (row % 2) * .5), mort = z % 2.3 < .8 || Math.abs(ang * 7 + (row % 2) * .5 - col - .5) > .43;
      return R(p.stone, L * .78 - (mort ? .2 : 0) + (H(col, row, 4) - .5) * .22, sx, sy);
    }
    const fu = Math.abs(u - 1) < .17 && v > 1, fr = Math.abs(v - 1) < .14 && u > 1;
    if (fu && z < 15) return z > 13.5 || Math.abs(u - 1) > .12 ? R(p.timber, .5, sx, sy) : R(p.trunk, .35 + ((sx & 1) ? .06 : 0), sx, sy);
    if ((fu && (Math.abs(z - 24) < 2.2 || Math.abs(z - 33) < 2)) || (fr && Math.abs(z - 28) < 2.2)) return (Math.abs(z - 24) < 2.2 && Math.abs(u - 1) < .05) ? R(p.timber, .4, sx, sy) : [36, 34, 44];
    if ((fu && (Math.abs(z - 21.4) < .6 || Math.abs(z - 30.6) < .6)) || (fr && Math.abs(z - 25.4) < .6)) return R(p.timber, .55, sx, sy);
    if (Math.abs(z - Hm + .5) < 1 || Math.abs(z - 7.5) < .8) return R(p.timber, L * .7, sx, sy);
    const brace = Math.abs(((ang * 3 + z / 9) % 1 + 1) % 1 - .5) < .03 && z > 9 && z < Hm - 2;
    return R(p.plaster, .2 + L * .64 - (brace ? .3 : 0) + (G.vnoise(ang * 6, z / 4, 5) - .5) * .14 - (z < 10 ? .05 : 0), sx, sy);
  }, 1.1);
  const hu = 1, hz = Hm - 5, hv = 1 + rad(hz) + .14;
  spr.hx = (hu - hv) * 16; spr.hy = (hu + hv) * 8 - hz;
  return spr;
};
G.millSails = () => {
  const Ls = 30, S = Ls * 2 + 6, frames = [];
  for (let k = 0; k < 8; k++) frames.push(G.spr(S, S, P => {
    const c = S / 2;
    for (let b = 0; b < 4; b++) {
      const th = b * Math.PI / 2 + k * Math.PI / 16, cs = Math.cos(th), sn = Math.sin(th);
      for (let s = 2; s <= Ls; s += .5) for (let t = -1; t <= 7; t += .5) {
        const a = s * cs - t * sn, z = s * sn + t * cs;
        const x = c + a, y = c + a / 2 - z;
        const spar = t < .5;
        if (!spar && s < 7) continue;
        const lat = Math.abs(s % 4) < .5 || t > 6.5 || Math.abs(t - 3.5) < .4;
        P(x, y, spar ? [70, 46, 28] : lat ? [120, 88, 56] : (t > 3.5 ? [214, 204, 180] : [236, 228, 208]));
      }
    }
    G.ell(P, c, c, 2, 2, [52, 36, 24]); P(c - 1, c - 1, [110, 80, 50]);
  }));
  return frames;
};
}
