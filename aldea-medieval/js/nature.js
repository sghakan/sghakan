'use strict';
{
const G = window.G, H = G.hash, R = G.ramp, SH = [6, 12, 8];

G.mkPine = (p, seed, snow) => {
  const r = G.rng(seed * 7919 + 3);
  const TH = 30 + Math.floor(r() * 24), W = 18 + Math.floor(r() * 11);
  const w = W + 18, h = TH + 17, cx = Math.floor(W / 2) + 3, by = h - 4;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 7, by - 1, W * .62, W * .24, SH, 85);
    for (let y = by - 10; y <= by; y++) { P(cx - 1, y, p.trunk[3]); P(cx, y, p.trunk[2]); P(cx + 1, y, p.trunk[1]); }
    P(cx - 2, by, p.trunk[2]); P(cx + 2, by, p.trunk[0]);
    const nT = 5 + Math.floor(r() * 3), top = by - 7 - TH;
    for (let k = nT - 1; k >= 0; k--) {
      const t0 = top + (k / nT) * TH * .9, th = TH / nT * 1.8;
      const hw = 2 + (W / 2 - 1.5) * Math.pow((k + 1) / nT, .85);
      for (let y = Math.floor(t0); y < t0 + th; y++) {
        const rel = (y - t0) / th, half = hw * (.12 + .88 * rel);
        for (let x = Math.floor(cx - half - 2); x <= cx + half + 2; x++) {
          const ax = Math.abs(x - cx) + (H(x, y, seed) - .5) * 2.6 * (.3 + rel);
          if (ax > half) continue;
          if (rel > .8 && H(x, y, seed + 9) < (rel - .8) * 3.5) continue;
          const dx = (x - cx) / Math.max(1.5, half);
          let l = .64 - dx * .34 - Math.max(0, .6 - rel) * (k ? .95 : .3) - Math.max(0, rel - .9) * 1.4
            + (H(x >> 1, y, seed + 3) - .5) * .34 - k / nT * .06;
          let col = R(p.pine, l, x, y);
          if (snow && rel < .62 && dx < .75 && H(x, y, seed + 4) > .2 + rel * .35) col = R(p.snow, .5 + l * .55, x, y);
          P(x, y, col);
        }
      }
    }
    O(.5);
  });
  return { c, ax: cx, ay: by };
};

const canopy = (P, A, p, ramp, seed, r, cx, cy, Rc, n, airy) => {
  const bl = [];
  for (let b = 0; b < n; b++) {
    const a = r() * Math.PI * 2, dd = Math.sqrt(r()) * Rc * .62;
    bl.push({ x: cx + Math.cos(a) * dd * 1.2, y: cy + Math.sin(a) * dd * .8, r: Rc * (.34 + r() * .24) });
  }
  bl.push({ x: cx, y: cy - Rc * .1, r: Rc * .56 });
  bl.sort((a, b) => a.y - b.y);
  for (const b of bl) {
    for (let y = Math.floor(b.y - b.r - 2); y <= b.y + b.r + 2; y++) for (let x = Math.floor(b.x - b.r - 2); x <= b.x + b.r + 2; x++) {
      const dx = x + .5 - b.x, dy = y + .5 - b.y, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > b.r + (H(x, y, seed + 7) - .5) * 2.4) continue;
      if (airy && H(x, y, seed + 2) > .9) continue;
      const nx = dx / b.r, ny = dy / b.r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lam = -.5 * nx - .62 * ny + .6 * nz;
      let l = .4 + .42 * lam + (G.vnoise(x / 2.3, y / 2.3, seed) - .5) * .55 - (y - cy) / Rc * .12 - (x - cx) / Rc * .06;
      if (dd > b.r - 1.6) l -= A(x, y) === 255 ? .22 : .1;
      P(x, y, R(ramp, l, x, y));
    }
  }
};

G.mkOak = (p, seed, season) => {
  const r = G.rng(seed * 104729 + 11), bare = season === 3;
  const Rc = 11 + r() * 6, tH = 9 + Math.floor(r() * 6);
  const w = Math.ceil(Rc * 2.5 + 16), h = Math.ceil(Rc * 2 + tH + 10);
  const cx = Math.floor(Rc * 1.25 + 3), by = h - 4, cy = by - tH - Rc * .8;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 8, by - 1, Rc * 1.15, Rc * .4, SH, bare ? 45 : 85);
    for (let y = Math.floor(cy + 2); y <= by; y++) {
      const t = (y - cy) / (by - cy), hw = 1.1 + t * 1.4 + (y > by - 3 ? (y - by + 3) * .9 : 0);
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++)
        P(x, y, R(p.trunk, .6 - (x - cx) / hw * .38 + (H(x, y >> 1, seed) - .5) * .3, x, y));
    }
    const br = (x, y, a, len, th, dep) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      G.line(P, x, y, x2, y2, p.trunk[th > 1 ? 2 : 1]);
      if (th > 1) G.line(P, x + 1, y, x2 + 1, y2, p.trunk[1]);
      if (bare && th < 2) { const mx = (x + x2) / 2, my = Math.min(y, y2); if (H(mx | 0, my | 0, seed) > .4) P(mx, my - 1, p.snow[5]); }
      if (dep > 0) {
        br(x2, y2, a - .3 - r() * .45, len * .7, th - 1, dep - 1);
        br(x2, y2, a + .3 + r() * .45, len * .68, th - 1, dep - 1);
      }
    };
    const nb = bare ? 4 : 3;
    for (let b = 0; b < nb; b++) br(cx, cy + 3, -Math.PI / 2 + (b - (nb - 1) / 2) * .6 + (r() - .5) * .3, Rc * .5, 2, bare ? 3 : 1);
    if (!bare) canopy(P, A, p, p.leaf, seed, r, cx, cy, Rc, 8 + Math.floor(r() * 5), false);
    O(.5);
  });
  return { c, ax: cx, ay: by };
};

G.mkBirch = (p, seed, season) => {
  const r = G.rng(seed * 7727 + 5), bare = season === 3;
  const tH = 30 + Math.floor(r() * 16), w = 34, h = tH + 14, cx = 14, by = h - 4;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 6, by - 1, 8, 2.6, SH, 70);
    const xo = y => cx + Math.round(Math.sin((by - y) * .06 + seed) * 1.3);
    for (let b = 0; b < 6; b++) {
      const y = by - tH * .4 - r() * tH * .55, dir = r() < .5 ? -1 : 1, len = 4 + r() * 6;
      G.line(P, xo(y), y, xo(y) + dir * len, y - len * .75, p.bark[0]);
      if (bare) P(xo(y) + dir * len, y - len * .75 - 1, p.snow[5]);
    }
    for (let y = by - tH; y <= by; y++) {
      const x0 = xo(y), dark = H(0, y, seed) < .2, base = y > by - 3;
      P(x0 - 1, y, base ? p.bark[1] : p.bark[3]); P(x0, y, base ? p.bark[1] : p.bark[2]); P(x0 + 1, y, p.bark[1]);
      if (dark || base && H(1, y, seed) < .5) { P(x0, y, p.bark[0]); if (H(2, y, seed) < .5) P(x0 - 1, y, p.bark[0]); }
    }
    if (!bare) {
      const n = 6 + Math.floor(r() * 4);
      for (let b = 0; b < n; b++) {
        const bx = cx + (r() - .5) * 15, byy = by - tH * .5 - r() * tH * .55, rr = 3.5 + r() * 2.5;
        for (let y = Math.floor(byy - rr); y <= byy + rr; y++) for (let x = Math.floor(bx - rr); x <= bx + rr; x++) {
          const dx = x + .5 - bx, dy = y + .5 - byy, dd = Math.sqrt(dx * dx + dy * dy);
          if (dd > rr + (H(x, y, seed) - .5) * 2 || H(x, y, seed + 1) > .88) continue;
          const l = .55 - dx / rr * .25 - dy / rr * .3 + (H(x, y, seed + 6) - .5) * .4 - (dd > rr - 1.2 ? .18 : 0);
          P(x, y, R(p.bleaf, l, x, y));
        }
      }
    }
    O(.55);
  });
  return { c, ax: cx, ay: by };
};

G.mkBush = (p, seed, season) => {
  const r = G.rng(seed * 331 + 9), Rb = 4.5 + r() * 3, w = Math.ceil(Rb * 3.4 + 8), h = Math.ceil(Rb * 2.2 + 6);
  const cx = Math.floor(Rb * 1.6 + 2), by = h - 3;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 4, by - .5, Rb * 1.4, Rb * .45, SH, 80);
    const n = 3 + Math.floor(r() * 3);
    for (let b = 0; b < n; b++) {
      const bx = cx + (r() - .5) * Rb * 1.6, byy = by - Rb * .7 - r() * Rb * .5, rr = Rb * (.5 + r() * .3);
      for (let y = Math.floor(byy - rr); y <= byy + rr; y++) for (let x = Math.floor(bx - rr); x <= bx + rr; x++) {
        const dx = x + .5 - bx, dy = y + .5 - byy, dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > rr + (H(x, y, seed) - .5) * 1.8 || y > by) continue;
        let l = .45 - dx / rr * .22 - dy / rr * .3 + (G.vnoise(x / 2, y / 2, seed) - .5) * .5 - (dd > rr - 1.2 ? .15 : 0);
        let col = season === 3 ? R(p.snow, l + .25, x, y) : R(p.leaf, l - .06, x, y);
        if (season < 2 && H(x, y, seed + 3) < .035) col = p.flower[Math.floor(H(x, y, 4) * 5)];
        P(x, y, col);
      }
    }
    O(.5);
  });
  return { c, ax: cx, ay: by };
};

G.mkRock = (p, seed, season) => {
  const r = G.rng(seed * 557 + 2), rx = 4.5 + r() * 6, ry = rx * (.55 + r() * .2);
  const w = Math.ceil(rx * 2 + 10), h = Math.ceil(ry * 2.2 + 5), cx = rx + 2, cy = h - 3 - ry * .9;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 3, cy + ry * .7, rx * 1.1, ry * .5, SH, 90);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry;
      if (ny > .7) continue;
      const ang = Math.atan2(ny, nx), rr = 1 + (G.vnoise(ang * 1.6 + 9, seed, 3) - .5) * .4, d = nx * nx + ny * ny;
      if (d > rr * rr) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d / (rr * rr)));
      let lam = Math.round((-.55 * nx - .75 * ny + .4 * nz) * 3) / 3;
      let l = .45 + .38 * lam + (H(x, y, seed) - .5) * .14;
      let col = R(p.rock, l, x, y);
      const top = ny < -.1 + (G.vnoise(x / 2.5, y / 2.5, seed) - .5) * .6;
      if (season === 3 && top) col = R(p.snow, l + .2, x, y);
      else if (season < 3 && ny < -.25 && G.vnoise(x / 2.5, y / 2.5, seed + 1) > .55) col = R(p.moss, l, x, y);
      P(x, y, col);
    }
    O(.5);
  });
  return { c, ax: Math.round(cx), ay: Math.round(cy + ry * .6) };
};

G.mkHay = (p, seed, snow) => {
  const r = G.rng(seed * 97 + 1), W = 16 + r() * 5, Hh = 15 + r() * 5;
  const w = Math.ceil(W + 14), h = Math.ceil(Hh + 6), cx = Math.ceil(W / 2) + 2, by = h - 3, top = by - Hh;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 5, by, W * .7, 3, SH, 85);
    for (let y = Math.floor(top); y <= by; y++) {
      const rel = (y - top) / Hh, half = W / 2 * Math.min(1, Math.sqrt(rel) * 1.15) * (rel > .9 ? 1 - (rel - .9) * 1.2 : 1);
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        const dx = (x + .5 - cx) / Math.max(1, half);
        let l = .72 - dx * .3 - rel * .18 + (H(x, Math.floor(y / 3), seed) - .5) * .3;
        let col = R(p.thatch, l, x, y);
        if (snow && rel < .45 + (H(x, 0, seed) - .5) * .2) col = R(p.snow, l + .1, x, y);
        P(x, y, col);
      }
    }
    O(.55);
  });
  return { c, ax: cx, ay: by };
};

G.mkLogs = (p, snow) => {
  const w = 34, h = 22;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, 17, 18, 15, 4, SH, 80);
    const rows = [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2]];
    for (const [cI, rI] of rows) {
      const ex = 10 + cI * 5, ey = 17 - rI * 4.2;
      for (let t = 13; t >= 0; t--) for (let k = -2; k <= 2; k++) {
        const x = ex + t, y = ey - t / 2 + k;
        P(x, y, k < -1 ? p.trunk[4] : k < 1 ? p.trunk[3] : k < 2 ? p.trunk[2] : p.trunk[1]);
        if (snow && k === -2 && H(x | 0, y | 0, 5) > .3) P(x, y - 1, p.snow[5]);
      }
      G.ell(P, ex, ey + .5, 2.6, 2.6, p.trunk[1]);
      G.ell(P, ex, ey + .5, 1.8, 1.8, [201, 158, 102]);
      P(ex, ey, [150, 108, 64]);
    }
    O(.6);
  });
  return { c, ax: 17, ay: 17 };
};

G.mkWell = (p, snow) => {
  const w = 24, h = 34, cx = 12, ty = 22;
  const c = G.spr(w, h, (P, A, O) => {
    G.ell(P, cx + 4, ty + 9, 10, 3.5, SH, 85);
    for (let x = cx - 8; x <= cx + 8; x++) {
      const dx = (x + .5 - cx) / 8.5, yt = ty + 4 * Math.sqrt(Math.max(0, 1 - dx * dx));
      for (let y = Math.floor(yt); y <= yt + 6; y++) {
        const row = Math.floor((y - yt) / 2), br = Math.floor((x + row * 2) / 3);
        const mortar = (y - Math.floor(yt)) % 2 === 1 || (x + row * 2) % 3 === 0;
        P(x, y, R(p.stone, .62 - dx * .3 + (H(br, row, 3) - .5) * .25 - (mortar ? .25 : 0), x, y));
      }
    }
    G.ell(P, cx, ty, 8.5, 4, p.stone[4]);
    G.ell(P, cx, ty, 6.5, 2.8, [14, 24, 32]);
    if (snow) for (let x = cx - 8; x <= cx + 8; x += 2) P(x, ty - 3 + Math.abs(x - cx) * .2, p.snow[5]);
    for (const px of [cx - 7, cx + 7]) for (let y = ty - 13; y <= ty + 2; y++) { P(px, y, p.timber[3]); P(px + 1, y, p.timber[1]); }
    for (let x = cx - 7; x <= cx + 8; x++) P(x, ty - 11, p.timber[2]);
    for (let y = ty - 10; y <= ty - 4; y++) P(cx, y, p.plank[1]);
    for (let x = cx - 1; x <= cx + 1; x++) { P(x, ty - 4, p.timber[2]); P(x, ty - 3, p.timber[1]); }
    for (let y = ty - 20; y <= ty - 12; y++) {
      const hw = 1.5 + (y - ty + 20) * 1.25;
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        const l = .7 - (x - cx) / hw * .35 + (H(x, y, 9) - .5) * .25;
        P(x, y, snow && y < ty - 15 ? R(p.snow, l, x, y) : R(p.thatch, l, x, y));
      }
    }
    O(.55);
  });
  return { c, ax: cx, ay: ty + 6 };
};

G.mkLantern = (p, snow) => {
  const c = G.spr(9, 22, (P, A, O) => {
    G.ell(P, 5, 20, 3, 1, SH, 80);
    for (let y = 5; y <= 20; y++) { P(3, y, p.timber[3]); P(4, y, p.timber[1]); }
    P(2, 20, p.timber[2]); P(5, 20, p.timber[1]);
    for (let x = 3; x <= 6; x++) P(x, 4, p.timber[2]);
    for (let y = 5; y <= 9; y++) for (let x = 5; x <= 7; x++) P(x, y, (x === 6 && y > 5 && y < 9) ? [246, 200, 96] : p.timber[0]);
    if (snow) { P(5, 3, p.snow[5]); P(6, 3, p.snow[5]); P(3, 3, p.snow[4]); }
  });
  return { c, ax: 3, ay: 20, lx: 6, ly: 7 };
};
}
