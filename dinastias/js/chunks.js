'use strict';
// Chunked ground for the giant world: 8x8-tile chunks painted on demand, natural objects per chunk,
// and the overlay that dynasties stamp on the land (fields, plazas, paths, fences).
{
const G = window.G, H = G.hash, R = G.ramp, T = G.T, WN = G.WN, C = G.CH = 8;
const SAND = [[118, 98, 66], [148, 126, 86], [178, 156, 110], [204, 184, 136], [224, 208, 160], [238, 226, 186]];
const LAND = t => t === T.GRASS || t === T.PAST || t === T.FOREST;
const TIP = [104, 110, 84], LEAVES = [[196, 96, 40], [222, 150, 54], [170, 70, 34]];
const CS = C + 6;

// paint one chunk's ground into its own canvas (256 x 136: 8 px headroom for fence posts)
G.paintChunk = (ch, p) => {
  const i0 = ch.i0, j0 = ch.j0, ox = (i0 - j0 - C) * 16, oy = (i0 + j0) * 8, w = C * 32, h = C * 16;
  const loc = new Uint8Array(CS * CS);
  for (let a = 0; a < CS; a++) for (let b = 0; b < CS; b++) loc[a * CS + b] = G.tileAt(i0 - 3 + a, j0 - 3 + b);
  const tl = (i, j) => { const a = i - i0 + 3, b = j - j0 + 3; return (a >>> 0) < CS && (b >>> 0) < CS ? loc[a * CS + b] : G.tileAt(i, j); };
  const cv = ch.next || document.createElement('canvas'); cv.width = w; cv.height = h + 8;
  const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data, s = p.s, win = p.winter;
  let AX = 0, AY = 0, AH = 0;
  const anchor = (px, py, cw, chh, pr, salt, rx, ryUp, ryDn) => {
    const gx = Math.floor(px / cw), gy = Math.floor(py / chh);
    for (let oy2 = -1; oy2 <= 1; oy2++) for (let ox2 = -1; ox2 <= 1; ox2++) {
      const hx = gx + ox2, hy = gy + oy2, hv = H(hx, hy, salt);
      if (hv >= pr) continue;
      const ax = hx * cw + Math.floor(H(hx, hy, salt + 1) * cw), ay = hy * chh + Math.floor(H(hx, hy, salt + 2) * chh);
      const dx = px - ax, dy = py - ay;
      if (dx >= -rx && dx <= rx && dy >= -ryUp && dy <= ryDn) { AX = dx; AY = dy; AH = hv / pr; return true; }
    }
    return false;
  };
  const x0 = ox, y0 = oy, x1 = ox + w, y1 = oy + h;
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
    const X = px, fi = (X / 16 + py / 8) / 2, fj = (py / 8 - X / 16) / 2;
    if (((Math.floor(fi) - i0) >>> 0) >= C || ((Math.floor(fj) - j0) >>> 0) >= C) continue;
    const oi = (G.vnoise(px / 5, py / 4, 1) - .5) * .42, oj = (G.vnoise(px / 5, py / 4, 2) - .5) * .42;
    const wi = fi + oi, wj = fj + oj, ti = Math.floor(wi), tj = Math.floor(wj), t = tl(ti, tj);
    const hh = H(px, py, 3);
    let c;
    if (LAND(t)) {
      const nb = [tl(Math.floor(wi + .2), tj), tl(Math.floor(wi - .2), tj), tl(ti, Math.floor(wj + .2)), tl(ti, Math.floor(wj - .2))];
      const edge = nb.some(q => !LAND(q)), edgeRoad = nb.some(q => q === T.ROAD || q === T.PLAZA || q === T.DIRT);
      const n1 = G.fbm(px / 40, py / 26, G.SEED % 9973 + 11), n2 = G.vnoise(px / 6, py / 4, 12);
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
      const fo = G.OV.get(ti * WN + tj), st = fo ? fo.fs | 0 : 1, k = fo ? fo.fid | 0 : 0;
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
      const grassy = tl(Math.floor(wi + .16), tj) <= T.FOREST || tl(Math.floor(wi - .16), tj) <= T.FOREST || tl(ti, Math.floor(wj + .16)) <= T.FOREST || tl(ti, Math.floor(wj - .16)) <= T.FOREST;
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
    } else if (t === T.SAND) {
      const rip = Math.sin((px * .5 + py) * .9 + G.vnoise(px / 9, py / 6, 76) * 6);
      c = R(SAND, .5 + rip * .08 + (G.vnoise(px / 6, py / 4, 77) - .5) * .4, px, py);
      if (win && G.vnoise(px / 8, py / 6, 78) > .4) c = R(p.snow, .6, px, py);
      if (hh < .02) c = p.rock[3]; else if (hh < .028) c = [236, 228, 210];
    } else if (t === T.ROCK || t === T.PEAK) {
      const n1 = G.fbm(px / 18, py / 12, 71), cr = Math.abs(G.vnoise(px / 7, py / 5, 72) - .5);
      let l = .22 + n1 * .6 + (hh - .5) * .12;
      if (cr < .04) l -= .22; else if (cr < .08) l += .1;
      c = R(p.rock, l, px, py);
      if (!win && t === T.ROCK && G.vnoise(px / 10, py / 7, 73) > .66 && hh < .7) c = R(p.moss, .3 + hh * .5, px, py);
      const snowy = t === T.PEAK ? G.vnoise(px / 12, py / 8, 74) > .28 : win && G.vnoise(px / 9, py / 6, 75) > .45;
      if (snowy) c = R(p.snow, .55 + n1 * .4 + (cr < .05 ? -.25 : 0), px, py);
      if (hh < .015) c = p.rock[5];
    } else {
      let near = false, mid = false, sandy = false;
      for (const [ox, oy, r2] of [[4, 0, 1], [-4, 0, 1], [0, 2, 1], [0, -2, 1], [9, 0, 2], [-9, 0, 2], [0, 5, 2], [0, -5, 2]]) {
        const X2 = X + ox, py2 = py + oy, a = (X2 / 16 + py2 / 8) / 2 + oi, b = (py2 / 8 - X2 / 16) / 2 + oj;
        { const q = tl(Math.floor(a), Math.floor(b)); if (q !== T.WATER) { if (r2 === 1) near = true; else mid = true; if (q === T.SAND) sandy = true; } }
      }
      if (win) {
        c = near ? R(p.snow, .6, px, py) : R(p.water, .45 + G.vnoise(px / 9, py / 4, 45) * .4, px, py);
        if (!near && Math.abs(G.vnoise(px / 7, py / 4, 47) - .5) < .03) c = p.water[1];
      } else if (near && sandy) {
        c = R(SAND, .55 + (hh - .5) * .3, px, py);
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
  cx.putImageData(im, 0, 8);
  // fences of fields that touch this chunk
  const P = (x, y, c) => { x -= ox; y -= oy - 8; if (x >= 0 && x < w && y >= 0 && y < h + 8) { cx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; cx.fillRect(x, y, 1, 1); } };
  const sh = p.grass[1].map(v => v * .8);
  for (const f of G.FENCE) {
    if (f[2] < i0 - 1 && f[0] < i0 - 1 || f[0] > i0 + C + 1 && f[2] > i0 + C + 1 || f[3] < j0 - 1 && f[1] < j0 - 1 || f[1] > j0 + C + 1 && f[3] > j0 + C + 1) continue;
    const [ax, ay] = G.iso(f[0], f[1]), [bx, by] = G.iso(f[2], f[3]);
    G.line((x, y) => P(x, y, sh), ax + 1, ay + 1, bx + 1, by + 1, 0);
    G.line((x, y) => P(x, y, p.trunk[4]), ax, ay - 5, bx, by - 5, 0);
    G.line((x, y) => P(x, y, p.trunk[1]), ax, ay - 4, bx, by - 4, 0);
    G.line((x, y) => P(x, y, p.trunk[3]), ax, ay - 2, bx, by - 2, 0);
    for (let y = -6; y <= 0; y++) P(Math.round(ax), Math.round(ay) + y, y === -6 ? (win ? p.snow[6] : p.trunk[4]) : y < -3 ? p.trunk[2] : p.trunk[1]);
    P(Math.round(ax) + 1, Math.round(ay) - 1, p.trunk[0]);
    if (win) G.line((x, y) => { if (H(x, y, 9) < .6) P(x, y, p.snow[5]); }, ax, ay - 6, bx, by - 6, 0);
  }
  ch.g = cv; ch.next = null;
};

// ---- overlay: what each dynasty stamps on the land
G.FENCE = [];
const OVD = new Map();
G.fieldStage = (act, clk) => !act ? 1 : [2, clk.sday < 26 ? 3 : 4, 5, 0][clk.s];
G.groundVariant = clk => clk.s * 2 + (clk.s === 1 && clk.sday >= 26 ? 1 : 0);
G.ovFor = (d, now, clk) => {
  const m = new Map(), fen = [];
  const set = (i, j, e) => m.set(i * WN + j, e);
  const man = G.manorOf(d), ml = G.lvAt(man, now), pt = ml >= 4 ? T.ROAD : T.DIRT;
  const fence = (i0, j0, w, h) => {
    const pts = [[i0, j0], [i0 + w, j0], [i0 + w, j0 + h], [i0, j0 + h], [i0, j0]];
    for (let s = 0; s < 4; s++) {
      const a = pts[s], b = pts[s + 1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
      for (let k = 0; k < n; k++) { if (s === 2 && Math.abs(k + .5 - n / 2) < 1.2) continue; fen.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]); }
    }
  };
  for (const b of d.b) {
    const B = G.BT[b.k], act = G.lvAt(b, now) > 0;
    for (let a = b.i; a < b.i + B.w; a++) for (let c = b.j; c < b.j + B.d; c++) {
      if (b.k === 'field') set(a, c, { t: T.FIELD, b, u: d.uid, walk: 1, fs: G.fieldStage(act, clk), fid: (b.i + b.j) & 1 });
      else set(a, c, { t: b.k === 'market' || b.k === 'manor' || b.k === 'well' ? T.PLAZA : T.DIRT, b, u: d.uid, walk: b.k === 'market' ? 1 : 0 });
    }
    if (b.k === 'field') fence(b.i, b.j, B.w, B.d);
  }
  for (let a = man.i - 1; a <= man.i + 3; a++) for (let c = man.j - 1; c <= man.j + 3; c++) if (!m.has(a * WN + c) && G.WALK(G.natAt(a, c))) set(a, c, { t: T.PLAZA, u: d.uid, walk: 1, plaza: 1 });
  for (const b of d.b) {
    if (b.k === 'manor') continue;
    const B = G.BT[b.k];
    let i = b.i + (B.w >> 1), j = b.j + B.d;
    const tx = G.clamp(i, man.i - 1, man.i + 3), ty = G.clamp(j, man.j - 1, man.j + 3);
    for (let n = 0; n < 160; n++) {
      const e = m.get(i * WN + j);
      if (e && (e.plaza || (e.path && n > 0))) break;
      if (!e && G.WALK(G.natAt(i, j))) set(i, j, { t: pt, u: d.uid, walk: 1, path: 1 });
      if (i === tx && j === ty) break;
      const di = Math.sign(tx - i), dj = Math.sign(ty - j);
      const cand = Math.abs(ty - j) >= Math.abs(tx - i) ? [[0, dj], [di, 0]] : [[di, 0], [0, dj]];
      let moved = false;
      for (const [a, c] of cand) { if (!a && !c) continue; const e2 = m.get((i + a) * WN + j + c); if (e2 && e2.b && !e2.walk) continue; i += a; j += c; moved = true; break; }
      if (!moved) { i += cand[0][0] || cand[1][0]; j += cand[0][1] || cand[1][1]; }
    }
  }
  return { m, fen };
};
// returns tiles whose look changed and the dynasties whose layout changed
G.updateOverlay = (dyns, now, clk) => {
  const dirty = new Set(), changed = [], seen = new Set(), gv = G.groundVariant(clk);
  for (const d of dyns) {
    seen.add(d.uid);
    const man = G.manorOf(d);
    const sig = d.b.map(b => b.k + b.i + ',' + b.j + (G.lvAt(b, now) > 0 ? 'a' : 'c')).join('|') + '/' + (G.lvAt(man, now) >= 4) + '/' + gv;
    const old = OVD.get(d.uid);
    if (old && old.sig === sig) continue;
    const nw = G.ovFor(d, now, clk);
    if (old) for (const [k, e] of old.m) { const e2 = nw.m.get(k); if (!e2 || e2.t !== e.t || e2.fs !== e.fs) dirty.add(k); }
    for (const [k, e] of nw.m) { const e1 = old && old.m.get(k); if (!e1 || e1.t !== e.t || e1.fs !== e.fs) dirty.add(k); }
    OVD.set(d.uid, { sig, m: nw.m, fen: nw.fen });
    changed.push(d);
  }
  for (const [u, o] of OVD) if (!seen.has(u)) { for (const k of o.m.keys()) dirty.add(k); OVD.delete(u); }
  if (changed.length || dirty.size) {
    G.OV.clear(); G.FENCE = [];
    for (const o of OVD.values()) { for (const [k, e] of o.m) G.OV.set(k, e); for (const f of o.fen) G.FENCE.push(f); }
  }
  return { dirty, changed };
};

// ---- chunk cache
const CH = new Map(), ck = (a, b) => a * 4096 + b;
G.chunks = CH;
G.getChunk = (a, b) => { const k = ck(a, b); let c = CH.get(k); if (!c) { c = { a, b, i0: a * C, j0: b * C, g: null, gv: -1, objs: null, used: 0 }; CH.set(k, c); } return c; };
G.dirtyTiles = keys => {
  for (const k of keys) {
    const i = Math.floor(k / WN), j = k - i * WN, a = Math.floor(i / C), b = Math.floor(j / C), li = i - a * C, lj = j - b * C;
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) {
      if ((x === -1 && li > 1) || (x === 1 && li < C - 2) || (y === -1 && lj > 1) || (y === 1 && lj < C - 2)) continue;
      const c = CH.get(ck(a + x, b + y)); if (c) { c.gv = -1; c.objs = null; }
    }
  }
};
G.dirtyArea = (ci, cj, r) => { for (let a = Math.floor((ci - r) / C); a <= Math.floor((ci + r) / C); a++) for (let b = Math.floor((cj - r) / C); b <= Math.floor((cj + r) / C); b++) { const c = CH.get(ck(a, b)); if (c) c.objs = null; } };
G.dirtyAll = () => { for (const c of CH.values()) { c.gv = -1; c.objs = null; } };
G.evictChunks = (frame, max = 380) => {
  if (CH.size <= max) return;
  const arr = [...CH.entries()].filter(([, c]) => c.used < frame - 2).sort((x, y) => x[1].used - y[1].used);
  for (let k = 0; k < arr.length && CH.size > max * .85; k++) CH.delete(arr[k][0]);
};

// natural objects (trees, rocks, bushes) for one chunk; thinner inside a dynasty's territory
// keep villages readable: no trees on or right in front of buildings, plazas, paths and fields
const clearing = (i, j) => {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const o = G.OV.get((i + a) * WN + j + b); if (!o) continue;
    if (o.plaza || (o.b && o.b.k !== 'field')) return true;
    if (Math.abs(a) <= 1 && Math.abs(b) <= 1) return true;
  }
  return false;
};
G.chunkObjs = (c, dyns) => {
  const out = [], S = G.SEED, cx = c.i0 + C / 2, cy = c.j0 + C / 2;
  const near = dyns.filter(d => Math.max(Math.abs(d.ci - cx), Math.abs(d.cj - cy)) <= (d._R || 14) + C);
  for (let i = c.i0; i < c.i0 + C; i++) for (let j = c.j0; j < c.j0 + C; j++) {
    if (G.OV.has(i * WN + j)) continue;
    const t = G.natAt(i, j);
    if (t === T.WATER) continue;
    let inT = false;
    for (const d of near) if (Math.max(Math.abs(i - d.ci), Math.abs(j - d.cj)) <= (d._R || 14)) { inT = true; break; }
    if (inT && clearing(i, j)) continue;
    const h = H(i, j, S + 77), q = H(i, j, 84);
    const dens = t === T.FOREST ? (inT ? .14 : .8) : t === T.GRASS ? (inT ? .02 : .05) : t === T.ROCK ? .32 : t === T.PEAK ? .14 : t === T.SAND ? .03 : 0;
    const ji = (H(i, j, 81) - .5) * .55, jj = (H(i, j, 82) - .5) * .55, v = Math.floor(H(i, j, 83) * 64);
    let k = null;
    if (h < dens) {
      if (t === T.ROCK || t === T.PEAK || t === T.SAND) k = t === T.ROCK && q < .22 ? 'pine' : 'rock';
      else {
        const kn = G.vnoise(i / 6, j / 6, S + 5);
        k = t === T.GRASS ? (q < .45 ? 'oak' : q < .75 ? 'birch' : 'bush') : kn < .52 ? (q < .9 ? 'pine' : 'birch') : kn < .78 ? (q < .7 ? 'oak' : 'pine') : (q < .6 ? 'birch' : 'oak');
      }
    } else if (h < dens + .05 && (t === T.GRASS || t === T.FOREST)) k = H(i, j, 85) < .5 ? 'rock' : 'bush';
    if (!k) continue;
    const [X, Y] = G.iso(i + .5 + ji, j + .5 + jj);
    out.push({ k, v, X, Y, dp: i + j + 1 + ji + jj, i, j });
  }
  c.objs = out;
  return out;
};
}
