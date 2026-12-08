'use strict';
{
const G = window.G, H = G.hash, R = G.ramp;

// Isometric voxel ray-march: turns a solid(u,v,z) function into a pixel sprite.
G.vox = (w, d, zTop, solid, shade, shL = .7) => {
  const ox = 16 * d + 2, oy = zTop + 3, st = 1 / 16;
  const cw = Math.ceil(16 * (w + d) + 4 + shL * 16), ch = Math.ceil(8 * (w + d) + zTop + 8);
  const em = new Map();
  const c = G.spr(cw, ch, P => {
    for (let sy = 0; sy < ch; sy++) for (let sx = 0; sx < cw; sx++) {
      const X = sx - ox + .5, Y = sy - oy + .5, t = X / 16;
      let hit = false;
      for (let z = zTop; z >= 0; z--) {
        const s = (Y + z) / 8, u = (s + t) / 2, v = (s - t) / 2;
        if (s < -1) break;
        if (u < -.5 || v < -.5 || u > w + .5 || v > d + .5) continue;
        const m = solid(u, v, z);
        if (!m) continue;
        let f = 'T';
        if (solid(u, v, z + 1)) f = !solid(u, v + st, z) ? 'L' : !solid(u + st, v, z) ? 'R' : 'T';
        const col = shade(m, f, u, v, z, sx, sy);
        P(sx, sy, col);
        if (col[3]) {
          let e = em.get(col[3]);
          if (!e) em.set(col[3], e = { x: 0, y: 0, n: 0, px: [] });
          e.x += sx; e.y += sy; e.n++; e.px.push(sx, sy, col[4] || 0);
        }
        hit = true; break;
      }
      if (!hit) {
        const s = Y / 8, u = (s + t) / 2, v = (s - t) / 2;
        for (let q = .1; q <= shL; q += .15) if (solid(u - q, v + q * .15, 1)) { P(sx, sy, [6, 12, 8], 90); break; }
      }
    }
  });
  let g = null; const lights = [];
  if (em.size) {
    g = G.spr(cw, ch, P => {
      for (const e of em.values()) for (let k = 0; k < e.px.length; k += 3) P(e.px[k], e.px[k + 1], e.px[k + 2] ? [255, 238, 172] : [242, 170, 80]);
    });
    for (const e of em.values()) lights.push([e.x / e.n - ox, e.y / e.n - oy]);
  }
  return { c, g, ax: ox, ay: oy, lights };
};

G.mkHouse = (p, hs, snow) => {
  const { w, d, Hw, Rr, ru, roof, wall, base, seed, chim } = hs;
  const e = .22, B = ru ? d : w, half = B / 2 + e, ctop = Hw + Rr + 5, mid = Math.floor(Hw * .5);
  const door = Math.max(0, Math.floor(w * 16 / 12 / 2) - (w > 2 ? 0 : 1));
  const rt = (u, v) => Hw + Rr * (1 - Math.abs((ru ? v : u) - B / 2) / half);
  const solid = (u, v, z) => {
    if (chim && u >= chim[0] && u <= chim[0] + .26 && v >= chim[1] && v <= chim[1] + .26 && z <= ctop) return 3;
    const top = rt(u, v);
    if (u >= 0 && u <= w && v >= 0 && v <= d && z <= top - 2) return 1;
    if (u >= -e && u <= w + e && v >= -e && v <= d + e && z <= top && z >= top - 3 && z >= Hw - 3) return 2;
    return 0;
  };
  const glass = (id, edge, sx, sy) => {
    const c = edge ? [30, 34, 44] : (H(sx, sy, 1) < .2 ? [88, 102, 126] : [40, 46, 60]);
    return [c[0], c[1], c[2], id, edge ? 0 : 1];
  };
  const shade = (m, f, u, v, z, sx, sy) => {
    const n = (H(sx, sy, seed) - .5) * .12;
    if (m === 3) {
      const row = Math.floor(z / 2), a = (f === 'R' ? v : u) * 16;
      const mort = z % 2 === 0 || Math.floor(a + row * 2) % 4 === 0;
      return R(p.stone, (f === 'L' ? .74 : f === 'R' ? .44 : .3) - (mort ? .22 : 0) + n, sx, sy);
    }
    if (m === 2) {
      const a = (ru ? u : v) * 16, b = ru ? v : u, q = Math.abs(b - B / 2) * 16 * 1.2;
      if (f !== 'T') return R(p.timber, f === 'L' ? .75 : .4, sx, sy);
      const fac = ru ? (b > B / 2 ? .74 : .4) : (b > B / 2 ? .5 : .68);
      if (snow) {
        const gap = G.vnoise(a / 5, q / 2.4, seed) > .72 || q > half * 19.2 - 2;
        if (!gap) return R(p.snow, fac + .1 + n, sx, sy);
      }
      if (roof === 'thatch') {
        const row = Math.floor(q / 4.5), fr = q / 4.5 - row;
        let l = fac + (H(Math.floor(a / 1.5), row, seed) - .5) * .3 + (G.vnoise(a / 7, q / 7, seed + 2) - .5) * .25 - (fr > .76 ? .22 : 0);
        if (q < 2.2) l -= .18;
        return R(p.thatch, l, sx, sy);
      }
      const row = Math.floor(q / 3), off = row % 2 ? 2 : 0;
      let l = fac + (H(Math.floor((a + off) / 4), row, seed) - .5) * .25 - ((q % 3) > 2.1 || ((a + off) % 4) < .9 ? .26 : 0);
      if (q < 2.2) l -= .12;
      return R(p.slate, l, sx, sy);
    }
    const lit = f === 'L' ? 1 : f === 'R' ? .55 : .8;
    const pa = (f === 'R' ? v : u) * 16, len = (f === 'R' ? d : w) * 16, pz = z;
    const tim = () => R(p.timber, .15 + lit * .6 + n, sx, sy);
    const wood = () => (pz % 3) < 1 ? R(p.trunk, lit * .3, sx, sy) : R(p.trunk, .25 + lit * .5 + (H(Math.floor(pa / 5), Math.floor(pz / 3), seed) - .5) * .2 + n, sx, sy);
    const plaster = () => R(p.plaster, .28 + lit * .6 + (G.vnoise(pa / 3, pz / 3, seed) - .5) * .16 + n, sx, sy);
    if (f === 'T') return tim();
    if (pz > Hw - .5) {
      if (pz < Hw + 1.5 || Math.abs(pa - len / 2) < 1) return tim();
      if (wall === 'wood') return (pa % 3) < 1 ? R(p.trunk, lit * .25, sx, sy) : R(p.trunk, .3 + lit * .45 + n, sx, sy);
      return plaster();
    }
    const pi = Math.floor(pa / 12), pr = pa - pi * 12, np = Math.floor(len / 12);
    if (f === 'L' && pi === door && pr >= 3 && pr < 9 && pz < mid) {
      if (pr < 4 || pr >= 8 || pz >= mid - 1) return tim();
      if (pr >= 6.5 && pr < 7.5 && Math.floor(pz) === Math.floor(mid / 2)) return [196, 160, 90];
      return R(p.trunk, .25 + lit * .4 + (Math.floor(pr) % 2 ? .1 : 0) + n, sx, sy);
    }
    const fid = f === 'L' ? 100 : 200;
    if (pi < np && pr >= 4 && pr < 9) {
      const up = Hw - mid >= 8 ? [mid + 2, mid + 7] : [mid + 2, Hw - 1];
      if (H(pi, fid, seed) > .22 && pz >= up[0] && pz < up[1]) {
        if (pr < 5 || pr >= 8 || pz < up[0] + 1 || pz >= up[1] - 1 || (pr >= 6 && pr < 7)) return tim();
        return glass(fid + pi * 2 + 1, pz < up[0] + 2 || pz >= up[1] - 2, sx, sy);
      }
      if (!(f === 'L' && pi === door) && H(pi, fid + 3, seed) > .5 && pz >= 2 && pz < mid - 1) {
        if (pr < 5 || pr >= 8 || pz < 3 || pz >= mid - 2) return tim();
        return glass(fid + pi * 2 + 2, pz < 4, sx, sy);
      }
    }
    if (base && pz < 5) {
      const row = Math.floor(pz / 2.5), mort = (pz % 2.5) < 1 || Math.floor((pa + row * 3) / 5) !== Math.floor((pa + row * 3 + 1) / 5);
      return R(p.stone, .25 + lit * .5 - (mort ? .2 : 0) + (H(Math.floor((pa + row * 3) / 5), row, seed) - .5) * .25, sx, sy);
    }
    if (pr < 1.5 || pa > len - 1.5 || pz < 1.5 || (pz >= mid - 1 && pz < mid + .5) || pz > Hw - 1.5) return tim();
    if (pz < mid - 1 && pi % 2 === 0) {
      const k = pi % 4 === 0 ? pr - 1.5 : 10.5 - pr;
      if (Math.abs(k - (pz - 1.5) * (9 / Math.max(2, mid - 2.5))) < 1.1) return tim();
    }
    return wall === 'wood' ? wood() : plaster();
  };
  return G.vox(w, d, ctop + 3, solid, shade, .75);
};

G.mkSite = (p, hs, stage, snow) => {
  const { w, d, Hw, Rr, ru, seed } = hs;
  const B = ru ? d : w, e = .1, half = B / 2 + e, mid = Math.floor(Hw * .5), k = .06;
  const rt = (u, v) => Hw + Rr * (1 - Math.abs((ru ? v : u) - B / 2) / half);
  const bx = [];
  const box = (u0, u1, v0, v1, z0, z1, m) => bx.push([u0, u1, v0, v1, z0, z1, m]);
  for (const [cu, cv] of [[0, 0], [w, 0], [0, d], [w, d]]) box(cu - k, cu + k, cv - k, cv + k, 0, stage >= 2 ? Hw : 6, 5);
  box(w * .08, w * .55, d + .2, d + .52, 0, 3 + stage, 6);
  box(w * .64, w * .84, d + .22, d + .44, 0, 2, 8);
  if (stage >= 1) {
    box(0, w, 0, k * 2, 0, 2, 5); box(0, w, d - k * 2, d, 0, 2, 5); box(0, k * 2, 0, d, 0, 2, 5); box(w - k * 2, w, 0, d, 0, 2, 5);
    for (let a = .5; a < (ru ? w : d) - .1; a += .5) ru ? box(a - k, a + k, 0, d, 0, 1.5, 5) : box(0, w, a - k, a + k, 0, 1.5, 5);
  }
  if (stage >= 2) {
    box(0, w * (stage >= 3 ? 1 : .5), 0, d, 0, 1, 6);
    for (let a = 1; a < w; a++) { box(a - k, a + k, -k, k, 0, Hw, 5); box(a - k, a + k, d - k, d + k, 0, Hw, 5); }
    for (let a = 1; a < d; a++) { box(-k, k, a - k, a + k, 0, Hw, 5); box(w - k, w + k, a - k, a + k, 0, Hw, 5); }
    box(0, w, -k, k, Hw - 1.5, Hw, 5); box(0, w, d - k, d + k, Hw - 1.5, Hw, 5);
    box(-k, k, 0, d, Hw - 1.5, Hw, 5); box(w - k, w + k, 0, d, Hw - 1.5, Hw, 5);
  }
  if (stage >= 3) { box(0, w, d - k, d, 0, mid, 9); box(w - k, w, 0, d, 0, mid, 9); }
  const solid = (u, v, z) => {
    for (const b of bx) if (u >= b[0] && u <= b[1] && v >= b[2] && v <= b[3] && z >= b[4] && z <= b[5]) return b[6];
    if (stage >= 3 && u >= -e && u <= w + e && v >= -e && v <= d + e) {
      const top = rt(u, v), a = ru ? u : v, b = ru ? v : u;
      if (z <= top && z >= top - 2 && z >= Hw - 2 && (Math.abs(a * 2 - Math.round(a * 2)) < .07 || Math.abs(b - B / 2) < .07)) return 5;
    }
    if (u >= -.1 && u <= w + .1 && v >= -.1 && v <= d + .1 && z <= 0) return 7;
    return 0;
  };
  const shade = (m, f, u, v, z, sx, sy) => {
    const n = (H(sx, sy, seed) - .5) * .15, lit = f === 'L' ? .78 : f === 'R' ? .45 : .95;
    if (m === 5) return R(p.trunk, lit * .85 + n, sx, sy);
    if (m === 6) return R(p.plank, lit * .9 + n - (f !== 'T' && Math.floor(z) % 2 ? .15 : 0) - (f === 'T' && Math.floor(u * 16) % 3 === 0 ? .12 : 0), sx, sy);
    if (m === 8) return R(p.rock, lit * .75 + (H(Math.floor(u * 5), Math.floor(v * 5) + z, 5) - .5) * .4, sx, sy);
    if (m === 9) return R(p.plaster, .28 + lit * .6 + n, sx, sy);
    if (snow && H(sx, sy, 4) < .55) return R(p.snow, .45 + n, sx, sy);
    return R(p.dirt, .48 + (G.vnoise(u * 9, v * 9, seed) - .5) * .5 + n, sx, sy);
  };
  return G.vox(w, d, Hw + Rr + 4, solid, shade, .5);
};
}
