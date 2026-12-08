'use strict';
{
const G = window.G, H = G.hash, R = G.ramp, SH = [6, 12, 8];

// bumpy clump lighting: nearest jittered cell centre acts as a little sphere
let CL = 0, CE = 0;
const clump = (x, y, s, sx, sy) => {
  const ex = x / sx, ey = y / sy, gx = Math.floor(ex), gy = Math.floor(ey);
  let d1 = 9, fx = 0, fy = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const hx = gx + ox, hy = gy + oy, qx = hx + .15 + H(hx, hy, s) * .7, qy = hy + .15 + H(hx, hy, s + 1) * .7;
    const dx = ex - qx, dy = ey - qy, dd = dx * dx + dy * dy;
    if (dd < d1) { d1 = dd; fx = dx; fy = dy; }
  }
  CL = -fx * .9 - fy * 1.15; CE = Math.sqrt(d1);
};
// tiny grass tufts around a trunk base
const tufts = (P, p, cx, by, n, seed, snow) => {
  for (let k = 0; k < n; k++) {
    const x = Math.round(cx + (H(k, 1, seed) - .5) * 14), y = Math.round(by + (H(k, 2, seed) - .3) * 3);
    if (snow) { P(x, y, p.snow[4]); P(x + 1, y, p.snow[5]); continue; }
    P(x, y, p.grass[1]); P(x - 1, y - 1, p.grass[5]); P(x + 1, y - 1, p.grass[4]); P(x, y - 2, p.grass[6]);
  }
};

G.mkPine = (p, seed, snow) => {
  const r = G.rng(seed * 7919 + 3);
  const TH = 32 + Math.floor(r() * 24), W = 19 + Math.floor(r() * 11);
  const w = W + 20, h = TH + 18, cx = Math.floor(W / 2) + 4, by = h - 4;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 8, by - 1, W * .66, W * .25, SH, 90);
    G.ell(P, cx + 2, by, 4, 1.4, SH, 120);
    for (let y = by - 11; y <= by; y++) for (let x = -1; x <= 1; x++)
      P(cx + x, y, R(p.trunk, .62 - x * .3 + (H(cx + x, y >> 1, seed) - .5) * .35, cx + x, y));
    P(cx - 2, by, p.trunk[2]); P(cx + 2, by, p.trunk[1]); P(cx - 3, by, p.trunk[1]); P(cx + 3, by, p.trunk[0]);
    const nT = 5 + Math.floor(r() * 3), top = by - 8 - TH;
    for (let k = nT - 1; k >= 0; k--) {
      const t0 = top + (k / nT) * TH * .9, th = TH / nT * 1.8;
      const hw = 2 + (W / 2 - 1.5) * Math.pow((k + 1) / nT, .85);
      for (let y = Math.floor(t0); y < t0 + th; y++) {
        const rel = (y - t0) / th, half = hw * (.12 + .88 * rel);
        for (let x = Math.floor(cx - half - 2); x <= cx + half + 2; x++) {
          const ax = Math.abs(x - cx) + (H(x, y, seed) - .5) * 2.6 * (.3 + rel);
          if (ax > half) continue;
          if (rel > .8 && H(x >> 1, y, seed + 9) < (rel - .8) * 3.6) continue;
          const dx = (x - cx) / Math.max(1.5, half);
          clump(x * .8, y, seed + k * 13, 2.6, 2.1);
          let l = .6 - dx * .34 - Math.max(0, .6 - rel) * (k ? .95 : .3) - Math.max(0, rel - .9) * 1.3
            + CL * .22 - (CE > .62 ? .16 : 0) + (H(x, y, seed + 3) - .5) * .16 - k / nT * .05;
          if (dx < -.15 && rel > .55 && rel < .82 && H(x, y, seed + 5) < .22) l += .2;
          let col = R(p.pine, l, x, y);
          if (!snow && H(x, y, seed + 6) < .0015) col = p.trunk[2];
          if (snow && rel < .64 && dx < .8 && H(x >> 1, y, seed + 4) > .15 + rel * .4) col = R(p.snow, .48 + l * .55 + CL * .1, x, y);
          P(x, y, col);
        }
      }
    }
    Q(.42, .7, 1.12);
    tufts(P, p, cx, by, 3, seed, snow);
  });
  return { c, ax: cx, ay: by };
};

const canopy = (P, A, p, ramp, seed, r, cx, cy, Rc, n, air) => {
  const bl = [];
  for (let b = 0; b < n; b++) {
    const a = r() * Math.PI * 2, dd = Math.sqrt(r()) * Rc * .62;
    bl.push({ x: cx + Math.cos(a) * dd * 1.2, y: cy + Math.sin(a) * dd * .8, r: Rc * (.34 + r() * .24), s: b });
  }
  bl.push({ x: cx, y: cy - Rc * .1, r: Rc * .56, s: 99 });
  bl.sort((a, b) => a.y - b.y);
  for (const b of bl) {
    for (let y = Math.floor(b.y - b.r - 3); y <= b.y + b.r + 2; y++) for (let x = Math.floor(b.x - b.r - 3); x <= b.x + b.r + 3; x++) {
      const dx = x + .5 - b.x, dy = y + .5 - b.y, dd = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx);
      const rr = b.r * (1 + (G.vnoise(ang * 2.2 + 3, b.s, seed) - .5) * .32);
      const fluff = dd > rr && dd < rr + 1.6 && H(x, y, seed + 7) < .3;
      if (dd > rr + (H(x, y, seed + 8) - .5) * 1.4 && !fluff) continue;
      if (air && H(x, y, seed + 2) > .9) continue;
      const nx = dx / rr, ny = dy / rr, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      clump(x, y, seed + 31, 3.1, 2.7);
      let l = .33 + .36 * (-.5 * nx - .62 * ny + .6 * nz) + CL * .24 - (CE > .64 ? .15 : 0)
        - (y - cy) / Rc * .1 - (x - cx) / Rc * .06 + (H(x, y, seed) - .5) * .06;
      if (dd > rr - 1.4) l -= A(x, y) === 255 ? .2 : .08;
      if (l > .74 && H(x, y, seed + 4) < .3) l += .12;
      if (ny > .1 && nz < .85 && G.vnoise(x / 2.4, y / 2.4, seed + 5) < .18 && dd < rr - 2) l = -.2;
      P(x, y, R(ramp, l, x, y));
    }
  }
};
const bark = (P, p, cx, top, by, seed, hw0, moss) => {
  for (let y = Math.floor(top); y <= by; y++) {
    const t = (y - top) / (by - top), hw = hw0 + t * 1.3 + (y > by - 3 ? (y - by + 3) * 1.1 : 0);
    for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
      const u = (x - cx) / hw, streak = H(x, y >> 2, seed) < .3 ? -.16 : 0;
      let col = R(p.trunk, .64 - u * .4 + streak + (H(x, y, seed) - .5) * .14, x, y);
      if (moss && u < -.2 && y > by - 6 && H(x, y, seed + 3) < .5) col = p.moss[H(x, y, 4) < .5 ? 1 : 2];
      P(x, y, col);
    }
  }
  P(cx - 4, by, p.trunk[1]); P(cx - 5, by, p.trunk[0]); P(cx + 4, by, p.trunk[0]); P(cx + 5, by, p.trunk[0]);
};

G.mkOak = (p, seed, season) => {
  const r = G.rng(seed * 104729 + 11), bare = season === 3;
  const Rc = 12 + r() * 6, tH = 9 + Math.floor(r() * 6);
  const w = Math.ceil(Rc * 2.6 + 18), h = Math.ceil(Rc * 2 + tH + 11);
  const cx = Math.floor(Rc * 1.3 + 4), by = h - 4, cy = by - tH - Rc * .8;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 9, by - 1, Rc * 1.2, Rc * .42, SH, bare ? 45 : 90);
    G.ell(P, cx + 2, by, 5, 1.5, SH, 120);
    bark(P, p, cx, cy + 2, by, seed, 1.1, season < 2);
    const br = (x, y, a, len, th, dep) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      G.line(P, x, y, x2, y2, p.trunk[th > 1 ? 3 : 2]);
      if (th > 1) G.line(P, x + 1, y + 1, x2 + 1, y2 + 1, p.trunk[1]);
      if (bare && th < 2) { const mx = (x + x2) / 2, my = Math.min(y, y2); if (H(mx | 0, my | 0, seed) > .35) P(mx, my - 1, p.snow[5]); }
      if (dep > 0) {
        br(x2, y2, a - .3 - r() * .45, len * .7, th - 1, dep - 1);
        br(x2, y2, a + .3 + r() * .45, len * .68, th - 1, dep - 1);
      }
    };
    const nb = bare ? 4 : 3;
    for (let b = 0; b < nb; b++) br(cx, cy + 3, -Math.PI / 2 + (b - (nb - 1) / 2) * .6 + (r() - .5) * .3, Rc * .52, 2, bare ? 4 : 1);
    if (!bare) canopy(P, A, p, p.leaf, seed, r, cx, cy, Rc, 9 + Math.floor(r() * 5), false);
    Q(.44, .72, 1.1);
    tufts(P, p, cx, by, 4, seed, season === 3);
  });
  return { c, ax: cx, ay: by };
};

G.mkBirch = (p, seed, season) => {
  const r = G.rng(seed * 7727 + 5), bare = season === 3;
  const tH = 30 + Math.floor(r() * 16), w = 36, h = tH + 15, cx = 15, by = h - 4;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 6, by - 1, 9, 2.8, SH, 75);
    const xo = y => cx + Math.round(Math.sin((by - y) * .06 + seed) * 1.3);
    for (let b = 0; b < 7; b++) {
      const y = by - tH * .4 - r() * tH * .55, dir = r() < .5 ? -1 : 1, len = 4 + r() * 7;
      G.line(P, xo(y), y, xo(y) + dir * len, y - len * .75, p.bark[0]);
      G.line(P, xo(y) + dir * len, y - len * .75, xo(y) + dir * (len + 2), y - len * .75 - 3, p.bark[1]);
      if (bare) P(xo(y) + dir * len, y - len * .75 - 1, p.snow[5]);
    }
    for (let y = by - tH; y <= by; y++) {
      const x0 = xo(y), base = y > by - 4;
      P(x0 - 1, y, base ? p.bark[1] : p.bark[4]); P(x0, y, base ? p.bark[0] : p.bark[3]); P(x0 + 1, y, base ? p.bark[0] : p.bark[2]);
      if (!base && H(0, y, seed) < .22) { const n = H(1, y, seed) < .5 ? 2 : 3; for (let q = 0; q < n; q++) P(x0 + 1 - q, y, p.bark[0]); }
      if (!base && H(5, y, seed) < .05) { P(x0, y, p.bark[0]); P(x0, y + 1, p.bark[0]); P(x0 - 1, y + 1, p.bark[1]); }
    }
    if (!bare) {
      const n = 7 + Math.floor(r() * 4);
      for (let b = 0; b < n; b++) {
        const bx = cx + (r() - .5) * 17, byy = by - tH * .48 - r() * tH * .55, rr = 3.5 + r() * 2.8;
        for (let y = Math.floor(byy - rr); y <= byy + rr + 2; y++) for (let x = Math.floor(bx - rr); x <= bx + rr; x++) {
          const dx = x + .5 - bx, dy = (y + .5 - byy) * (y > byy ? .75 : 1), dd = Math.sqrt(dx * dx + dy * dy);
          if (dd > rr + (H(x, y, seed) - .5) * 2 || H(x, y, seed + 1) > .86) continue;
          clump(x, y, seed + 17, 2.2, 2);
          const l = .55 - dx / rr * .25 - dy / rr * .3 + CL * .28 - (CE > .62 ? .15 : 0) + (H(x, y, seed + 6) - .5) * .2;
          P(x, y, R(p.bleaf, l, x, y));
        }
      }
    }
    Q(.5, .78, 1.08);
    tufts(P, p, cx, by, 3, seed, season === 3);
  });
  return { c, ax: cx, ay: by };
};

G.mkBush = (p, seed, season) => {
  const r = G.rng(seed * 331 + 9), Rb = 4.5 + r() * 3, w = Math.ceil(Rb * 3.4 + 9), h = Math.ceil(Rb * 2.3 + 6);
  const cx = Math.floor(Rb * 1.6 + 2), by = h - 3;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 4, by - .5, Rb * 1.5, Rb * .48, SH, 90);
    const n = 3 + Math.floor(r() * 3);
    for (let b = 0; b < n; b++) {
      const bx = cx + (r() - .5) * Rb * 1.6, byy = by - Rb * .7 - r() * Rb * .5, rr = Rb * (.5 + r() * .3);
      for (let y = Math.floor(byy - rr - 1); y <= byy + rr; y++) for (let x = Math.floor(bx - rr - 1); x <= bx + rr + 1; x++) {
        const dx = x + .5 - bx, dy = y + .5 - byy, dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > rr + (H(x, y, seed) - .5) * 1.8 || y > by) continue;
        clump(x, y, seed + 3, 2.4, 2.2);
        const l = .45 - dx / rr * .22 - dy / rr * .3 + CL * .3 - (CE > .62 ? .16 : 0) - (dd > rr - 1.2 ? .12 : 0);
        let col = season === 3 ? R(p.snow, l + .25, x, y) : R(p.leaf, l - .04, x, y);
        if (season < 2 && CE < .2 && H(x >> 1, y >> 1, seed + 3) < .3) col = season === 0 ? p.flower[(H(x >> 1, y >> 1, 4) * 5) | 0] : [176, 40, 46];
        P(x, y, col);
      }
    }
    Q(.45, .75, 1.1);
  });
  return { c, ax: cx, ay: by };
};

G.mkRock = (p, seed, season) => {
  const r = G.rng(seed * 557 + 2), rx = 4.5 + r() * 6, ry = rx * (.55 + r() * .2);
  const w = Math.ceil(rx * 2 + 12), h = Math.ceil(ry * 2.2 + 6), cx = rx + 3, cy = h - 4 - ry * .9;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 3, cy + ry * .7, rx * 1.15, ry * .55, SH, 95);
    for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry;
      if (ny > .7) continue;
      const ang = Math.atan2(ny, nx), rr = 1 + (G.vnoise(ang * 1.6 + 9, seed, 3) - .5) * .4, dd = nx * nx + ny * ny;
      if (dd > rr * rr) continue;
      const nz = Math.sqrt(Math.max(0, 1 - dd / (rr * rr)));
      const lam = Math.round((-.55 * nx - .75 * ny + .4 * nz) * 3) / 3;
      let l = .45 + .38 * lam + (H(x, y, seed) - .5) * .12;
      const crack = Math.abs(G.vnoise(x / 3, y / 1.5, seed + 7) - .5) < .035;
      if (crack) l -= .3;
      let col = R(p.rock, l, x, y);
      const top = ny < -.1 + (G.vnoise(x / 2.5, y / 2.5, seed) - .5) * .6;
      if (season === 3 && top) col = R(p.snow, l + .2, x, y);
      else if (season < 3 && ny < -.25 && G.vnoise(x / 2.5, y / 2.5, seed + 1) > .55) col = R(p.moss, l + .1, x, y);
      else if (H(x, y, seed + 9) < .02) col = season === 2 ? [190, 120, 60] : [170, 176, 110];
      P(x, y, col);
    }
    Q(.45, .75, 1.14);
    for (let k = 0; k < 3; k++) { const x = cx + (H(k, 0, seed) - .3) * rx * 2.2, y = cy + ry * .7 + H(k, 1, seed) * 2; P(x, y, p.rock[3]); P(x + 1, y, p.rock[1]); }
  });
  return { c, ax: Math.round(cx), ay: Math.round(cy + ry * .6) };
};

G.mkHay = (p, seed, snow) => {
  const r = G.rng(seed * 97 + 1), W = 17 + r() * 5, Hh = 15 + r() * 5;
  const w = Math.ceil(W + 16), h = Math.ceil(Hh + 7), cx = Math.ceil(W / 2) + 3, by = h - 3, top = by - Hh;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 6, by, W * .75, 3.2, SH, 90);
    for (let y = Math.floor(top); y <= by; y++) {
      const rel = (y - top) / Hh, half = W / 2 * Math.min(1, Math.sqrt(rel) * 1.15) * (rel > .9 ? 1 - (rel - .9) * 1.2 : 1);
      for (let x = Math.floor(cx - half - 1); x <= cx + half + 1; x++) {
        const dx = (x + .5 - cx) / Math.max(1, half);
        if (Math.abs(dx) > 1 && H(x, y, seed) > .25) continue;
        const band = (y + Math.floor(H(x >> 2, 0, seed) * 3)) % 4 === 0 ? -.14 : 0;
        let l = .74 - dx * .32 - rel * .18 + band + (H(x, y >> 1, seed) - .5) * .26;
        let col = R(p.thatch, l, x, y);
        if (snow && rel < .45 + (H(x, 0, seed) - .5) * .2) col = R(p.snow, l + .1, x, y);
        P(x, y, col);
      }
    }
    for (let k = 0; k < 7; k++) { const x = cx + (H(k, 3, seed) - .5) * W, y = top + 3 + H(k, 4, seed) * Hh * .7; P(x, y, p.thatch[6]); P(x + (k % 2 ? 1 : -1), y - 1, p.thatch[5]); }
    Q(.5, .78, 1.08);
  });
  return { c, ax: cx, ay: by };
};

G.mkLogs = (p, snow) => {
  const w = 44, h = 26;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, 22, 21, 18, 4.5, SH, 90);
    const rows = [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2]];
    for (const [cI, rI] of rows) {
      const ex = 14 + cI * 5, ey = 20 - rI * 4.2;
      for (let t = 14; t >= 0; t--) for (let k = -2; k <= 2; k++) {
        const x = ex + t, y = ey - t / 2 + k, st = H(Math.floor(x), k, 7) < .3 ? -.15 : 0;
        P(x, y, R(p.trunk, (k < -1 ? .9 : k < 1 ? .65 : k < 2 ? .4 : .2) + st, x, y));
        if (snow && k === -2 && H(x | 0, y | 0, 5) > .3) P(x, y - 1, p.snow[5]);
      }
      G.ell(P, ex, ey + .5, 2.7, 2.7, p.trunk[1]);
      G.ell(P, ex, ey + .5, 2, 2, [214, 172, 116]);
      P(ex - 1, ey - 1, [236, 200, 146]); P(ex, ey, [160, 116, 70]); P(ex + 1, ey + 1, [186, 140, 88]);
    }
    // chopping stump with an axe
    for (let y = 15; y <= 21; y++) for (let x = 3; x <= 9; x++) P(x, y, y === 15 ? [206, 164, 108] : R(p.trunk, .7 - (x - 3) * .08, x, y));
    G.ell(P, 6, 15.5, 3.5, 1.4, [206, 164, 108]); P(6, 15, [160, 116, 70]);
    G.line(P, 7, 14, 10, 9, [130, 92, 54]); P(6, 14, [172, 176, 182]); P(7, 15, [140, 144, 150]); P(5, 14, [200, 204, 210]);
    Q(.5, .8, 1.06);
  });
  return { c, ax: 22, ay: 20 };
};

G.mkWell = (p, snow) => {
  const w = 26, h = 36, cx = 13, ty = 24;
  const c = G.spr(w, h, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, cx + 4, ty + 9, 11, 3.8, SH, 90);
    for (let x = cx - 8; x <= cx + 8; x++) {
      const dx = (x + .5 - cx) / 8.5, yt = ty + 4 * Math.sqrt(Math.max(0, 1 - dx * dx));
      for (let y = Math.floor(yt); y <= yt + 6; y++) {
        const row = Math.floor((y - yt) / 2), br = Math.floor((x + row * 2) / 3);
        const mortar = (y - Math.floor(yt)) % 2 === 1 || (x + row * 2) % 3 === 0;
        let col = R(p.stone, .64 - dx * .3 + (H(br, row, 3) - .5) * .3 - (mortar ? .25 : 0), x, y);
        if (!snow && mortar && H(x, y, 4) < .2) col = p.moss[1];
        P(x, y, col);
      }
    }
    G.ell(P, cx, ty, 8.5, 4, p.stone[5]); G.ell(P, cx + .5, ty + .5, 7.5, 3.4, p.stone[3]);
    G.ell(P, cx, ty, 6.2, 2.7, [12, 22, 30]); P(cx - 2, ty, [60, 90, 110]); P(cx - 1, ty, [40, 70, 90]);
    if (snow) for (let x = cx - 8; x <= cx + 8; x++) if (H(x, 0, 9) < .6) P(x, ty - 3 + Math.abs(x - cx) * .22, p.snow[5]);
    for (const px of [cx - 7, cx + 7]) for (let y = ty - 14; y <= ty + 2; y++) { P(px, y, p.timber[3]); P(px + 1, y, p.timber[1]); }
    for (let x = cx - 7; x <= cx + 8; x++) { P(x, ty - 11, p.timber[3]); P(x, ty - 10, p.timber[1]); }
    G.ell(P, cx, ty - 10.5, 2, 2, p.timber[2]); P(cx + 9, ty - 10, p.timber[2]); P(cx + 9, ty - 9, p.timber[2]); P(cx + 10, ty - 9, p.timber[3]);
    for (let y = ty - 9; y <= ty - 4; y++) P(cx, y, p.plank[1]);
    for (let x = cx - 2; x <= cx + 2; x++) { P(x, ty - 4, p.timber[3]); P(x, ty - 3, p.timber[2]); P(x, ty - 2, p.timber[1]); }
    P(cx - 2, ty - 3, [150, 150, 156]); P(cx + 2, ty - 3, [110, 110, 116]);
    for (let y = ty - 22; y <= ty - 13; y++) {
      const hw = 1.5 + (y - ty + 22) * 1.25;
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        const row = (y - ty + 22) % 3 === 2, sh = Math.floor((x + (y % 2) * 2) / 3) % 2;
        const l = .72 - (x - cx) / hw * .38 + (row ? -.2 : 0) + (sh ? .06 : 0) + (H(x, y, 9) - .5) * .12;
        P(x, y, snow && y < ty - 16 ? R(p.snow, l, x, y) : R(p.slate, l + .1, x, y));
      }
    }
    Q(.5, .8, 1.08);
  });
  return { c, ax: cx, ay: ty + 6 };
};

G.mkLantern = (p, snow) => {
  const c = G.spr(10, 24, (P, A, O, d, ww, hh, Q) => {
    G.ell(P, 5, 22, 3.5, 1.1, SH, 90);
    for (let y = 6; y <= 22; y++) { P(3, y, p.timber[3]); P(4, y, p.timber[1]); }
    for (const [x, y] of [[2, 22], [5, 22], [2, 21], [5, 21]]) P(x, y, p.timber[2]);
    for (let x = 3; x <= 7; x++) P(x, 5, [60, 60, 66]);
    P(7, 6, [60, 60, 66]);
    for (let y = 7; y <= 11; y++) for (let x = 5; x <= 8; x++) {
      const frame = x === 5 || x === 8 || y === 7 || y === 11;
      P(x, y, frame ? [44, 42, 46] : (x === 6 ? [255, 222, 130] : [238, 176, 80]));
    }
    P(6, 6, [44, 42, 46]); P(7, 6, [44, 42, 46]);
    if (snow) { P(6, 5, p.snow[5]); P(7, 5, p.snow[5]); P(3, 4, p.snow[4]); P(4, 4, p.snow[5]); }
  });
  return { c, ax: 3, ay: 22, lx: 6, ly: 9 };
};
}
