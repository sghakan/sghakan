'use strict';
// Renderer, world state and input for Dinastías.
{
const G = window.G, $ = id => document.getElementById(id), T = G.T, WN = G.WN, H = G.hash, FX = G.fx;
const cv = $('cv'), ctx = cv.getContext('2d');
const buf = document.createElement('canvas'), bx = buf.getContext('2d');
const lm = document.createElement('canvas'), lx = lm.getContext('2d');
let scale = 3, dpr = 1, season = -1, pal = null, SP = null, frame = 0;
const cam = G.cam = { x: 0, y: 0, tx: null, ty: null };
const glowWin = G.glow(11, [255, 186, 104]), glowLamp = G.glow(24, [255, 196, 118]), glowHand = G.glow(18, [255, 200, 130]), glowSmall = G.glow(8, [255, 196, 118]);
const GM = G.game = { me: null, others: [], bots: [], sel: null, place: null, now: Date.now(), clk: null, wx: 'sun', drawnB: [], vis: [], ready: false };
G.all = () => { const a = []; if (GM.me) a.push(GM.me); for (const d of GM.others) a.push(d); for (const b of GM.bots) if (b._d) a.push(b._d); return a; };
G.byUid = u => G.all().find(d => d.uid === u) || null;
const sid = G.sid = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); return h >>> 0; };

// ---- sprites
const SPC = {};
const sprites = s => {
  if (SPC[s]) return SPC[s];
  const p = G.pal(s), sn = s === 3, o = { pine: [], oak: [], birch: [], bush: [], rock: [] };
  for (let v = 0; v < 10; v++) o.pine.push(G.mkPine(p, v + 1, sn));
  for (let v = 0; v < 8; v++) o.oak.push(G.mkOak(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.birch.push(G.mkBirch(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.bush.push(G.mkBush(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.rock.push(G.mkRock(p, v + 1, s));
  o.hay = [1, 2, 3].map(v => G.mkHay(p, v, sn)); o.logs = G.mkLogs(p, sn); o.well = G.mkWell(p, sn); o.lamp = G.mkLantern(p, sn);
  o.barrel = G.mkBarrel(p, sn); o.crates = G.mkCrates(p, sn); o.cart = G.mkCart(p, sn); o.cartL = { ...o.cart, c: G.flip(o.cart.c), ax: o.cart.c.width - o.cart.ax };
  o.stall = [0, 1, 2].map(k => G.mkStall(p, sn, k)); o.sacks = G.mkSacks(p, sn);
  o.mill = G.mkMill(p, sn); o.tower = G.mkTower(p, sn); o.church = G.mkChurch(p, sn);
  return (SPC[s] = o);
};
G.sprites = () => SP;
const SAILS = G.millSails();
const BC = new Map();
const cached = (key, fn) => { let v = BC.get(key); if (!v) { v = fn(); BC.set(key, v); if (BC.size > 800) BC.delete(BC.keys().next().value); } return v; };
G.cached = cached;
const banner = (col, em, fr) => cached('ban' + col[0] + col[1] + em + fr, () => G.mkBanner(col, em, fr));
const hsFor = (b, L) => {
  const r = G.rng(sid(b.id)), seed = sid(b.id) % 997;
  if (b.k === 'manor') { const big = L >= 6 ? 2 : L >= 3 ? 1 : 0; return { bucket: big, w: 3, d: 3, ru: true, seed, Hw: 18 + big * 3, Rr: 15 + big, roof: 'slate', wall: 'plaster', base: true, chim: [2.2, .45] }; }
  if (b.k === 'lumber') return { bucket: 0, w: 2, d: 1, ru: true, seed, Hw: 12, Rr: 8, roof: 'thatch', wall: 'wood', base: false, chim: null };
  const ru = r() < .5, big = L >= 6 ? 2 : L >= 3 ? 1 : 0;
  return { bucket: big, w: 2, d: 2, ru, seed, Hw: 13 + big * 2, Rr: 10 + big, roof: r() < .6 ? 'thatch' : 'slate', wall: r() < .7 ? 'plaster' : 'wood', base: r() < .4 || big > 1, chim: r() < .85 ? (ru ? [1.36, .32] : [.32, 1.32]) : null };
};

// draw items for one building
const pushB = (d, b, list, now) => {
  const B = G.BT[b.k], L = G.lvAt(b, now), sn = season === 3, S = SP;
  const V = (sp, i, j, w, dd, extra) => { const [X, Y] = G.iso(i, j); const it = { X, Y, dp: i + j + (w + dd) / 2, sp, d, b, ...extra }; list.push(it); return it; };
  const F = (sp, i, j, extra) => { const [X, Y] = G.iso(i, j); const it = { X, Y, dp: i + j, sp, d, b, ...extra }; list.push(it); return it; };
  if (L <= 0) {
    if (b.k === 'field') return;
    const prog = G.clamp(1 - (b.done - now) / G.btime(b.k, 1), 0, 1), st = prog < .25 ? 0 : prog < .5 ? 1 : prog < .78 ? 2 : 3;
    const sp = cached('site' + b.k + st + sn, () => G.mkSite(pal, { w: B.w, d: B.d, ru: B.w >= B.d, Hw: 14, Rr: 8, roof: 'thatch', wall: 'plaster', seed: 3, chim: null }, st, sn));
    V(sp, b.i, b.j, B.w, B.d, { prog, pick: 1 });
    return;
  }
  const up = b.done > now ? G.clamp(1 - (b.done - now) / G.btime(b.k, b.lv), 0, 1) : null;
  switch (b.k) {
    case 'manor': case 'house': {
      const hs = hsFor(b, L), sp = cached(b.k + b.id + hs.bucket + sn, () => G.mkHouse(pal, hs, sn));
      V(sp, b.i, b.j, B.w, B.d, { hs, prog: up, pick: 1, win: 1 });
      if (b.k === 'manor') {
        const fr = Math.floor(performance.now() / 420 + (sid(d.uid) % 7)) % 2, bn = banner(d.col, d.em, fr);
        F(bn, b.i + 3.55, b.j + 3.55, { ban: 1 });
        if (L >= 3) F(bn, b.i - .55, b.j + 3.55, { ban: 1 });
        F(S.lamp, b.i + 3.6, b.j - .6, { lamp: 1 }); F(S.lamp, b.i - .6, b.j - .6, { lamp: 1 });
      }
      break;
    }
    case 'lumber': {
      const hs = hsFor(b, L), sp = cached('lum' + b.id + sn, () => G.mkHouse(pal, hs, sn));
      V(sp, b.i, b.j, 2, 1, { hs, prog: up, pick: 1, win: 1 });
      F(S.logs, b.i + 1, b.j + 1.55, { pick: 1 });
      break;
    }
    case 'quarry': {
      const q = sid(b.id);
      F(S.rock[q % 6], b.i + .55, b.j + .55, { pick: 1, prog: up }); F(S.rock[(q >>> 3) % 6], b.i + 1.45, b.j + .7, { pick: 1 }); F(S.rock[(q >>> 6) % 6], b.i + .7, b.j + 1.45, { pick: 1 });
      V(S.crates, b.i + 1.25, b.j + 1.25, .5, .5, { pick: 1 }); F(S.sacks, b.i + 1.75, b.j + 1.15, {});
      break;
    }
    case 'market':
      V(S.stall[0], b.i + .1, b.j + .1, 1, .8, { pick: 1, prog: up }); V(S.stall[1], b.i + 1.95, b.j + .15, 1, .8, { pick: 1 }); V(S.stall[2], b.i + .15, b.j + 1.95, 1, .8, { pick: 1 });
      F(S.sacks, b.i + 2.45, b.j + 2.4, {}); V(S.barrel, b.i + 2.3, b.j + 1.25, .46, .46, {}); V(S.crates, b.i + 1.25, b.j + 2.3, .5, .5, {});
      break;
    case 'mill': V(S.mill, b.i, b.j, 2, 2, { sails: 1, pick: 1, prog: up }); break;
    case 'well': F(S.well, b.i + .5, b.j + .5, { pick: 1, prog: up }); break;
    case 'tower': {
      const it = V(S.tower, b.i + .2, b.j + .2, 1.6, 1.6, { pick: 1, prog: up });
      const [X, Y] = G.iso(b.i + 1, b.j + 1), fr = Math.floor(performance.now() / 420 + (sid(b.id) % 5)) % 2;
      list.push({ X, Y: Y - 44, dp: it.dp + .01, sp: banner(d.col, d.em, fr), d, b });
      break;
    }
    case 'church': V(S.church, b.i, b.j, 3, 4, { pick: 1, prog: up, win: 1 }); break;
    case 'field':
      if (season === 2) { F(S.hay[sid(b.id) % 3], b.i + 1.3, b.j + 1.6, { pick: 1 }); F(S.hay[(sid(b.id) >>> 2) % 3], b.i + 2.8, b.j + 2.5, { pick: 1 }); }
      if (up != null) F(S.sacks, b.i + .5, b.j + B.d - .4, { prog: up });
      break;
  }
};

// ---- layout & camera
const resize = () => {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = innerWidth, h = innerHeight;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  if (!resize.done) { scale = Math.max(2, Math.round((w < 700 ? 1.8 : 2.6) * dpr)); resize.done = 1; }
  buf.width = lm.width = Math.ceil(cv.width / scale); buf.height = lm.height = Math.ceil(cv.height / scale);
  bx.imageSmoothingEnabled = false; ctx.imageSmoothingEnabled = false;
  clampCam();
};
const clampCam = () => { cam.x = G.clamp(cam.x, -WN * 16 + 200, WN * 16 - 200); cam.y = G.clamp(cam.y, 200, WN * 16 - 200); };
const setScale = (ns, ax = cv.width / 2, ay = cv.height / 2) => {
  ns = G.clamp(Math.round(ns), Math.max(1, Math.round(1.4 * dpr)), Math.round(7 * dpr));
  if (ns === scale) return;
  const wx = cam.x + (ax - cv.width / 2) / scale, wy = cam.y + (ay - cv.height / 2) / scale;
  scale = ns; resize();
  cam.x = wx - (ax - cv.width / 2) / scale; cam.y = wy - (ay - cv.height / 2) / scale; clampCam();
};
G.zoom = d => setScale(scale + d);
G.goTo = (i, j, instant) => {
  const [X, Y] = G.iso(i, j);
  if (instant || Math.hypot(X - cam.x, Y - cam.y) > 2600) { cam.x = X; cam.y = Y - 10; cam.tx = null; clampCam(); return; }
  cam.tx = X; cam.ty = Y - 10;
};
G.camTile = () => { const [fi, fj] = G.unIso(cam.x, cam.y + 10); return [Math.floor(fi), Math.floor(fj)]; };

const setSeason = s => {
  season = s; pal = G.pal(s); SP = sprites(s);
  G.dirtyAll();
  G.ui && G.ui.season && G.ui.season(s, pal);
};

// ---- state refresh (once a second)
let lastBots = 0, lastPres = 0, presKey = '';
G.refresh = (force) => {
  const now = GM.now = Date.now(), clk = GM.clk = G.clock(now);
  if (force || now - lastBots > 30000) { lastBots = now; for (const b of GM.bots) G.botState(b, now); }
  if (GM.me) G.settle(GM.me, now);
  const all = G.all();
  for (const d of all) if (!d.bot) d._R = G.stats(d, now).R;
  const { dirty, changed } = G.updateOverlay(all, now, clk);
  if (dirty.size) G.dirtyTiles(dirty);
  for (const d of changed) G.dirtyArea(d.ci, d.cj, (d._R || 14) + 6);
  if (GM.me && GM.me.wk === G.WK) {
    const got = G.collect(GM.me, all, now);
    if (got) { G.net.mine = GM.me; G.net.save(GM.me); for (const [o, c] of got) G.ui.toast('Llega una caravana de ' + o.n + ': ' + G.resText(c.r)); }
  }
  if (G.net.mode === 'db' && now - lastPres > 2500) {
    const [i, j] = G.camTile(), k = (i >> 4) + ',' + (j >> 4);
    if (k !== presKey) { presKey = k; lastPres = now; G.net.presence({ i, j }); }
  }
};
G.resText = r => G.RES.filter(x => r[x] > 0).map(x => Math.round(r[x]) + ' ' + G.RES_N[x].toLowerCase()).join(', ');

// ---- actions
const commit = () => { G.net.mine = GM.me; G.net.save(GM.me); G.refresh(); G.ui.update(true); };
G.act = {
  build(k, i, j) { const d = GM.me; if (!d) return 'Funda antes tu dinastía'; const e = G.doBuild(d, k, i, j, G.all(), Date.now()); if (!e) commit(); return e; },
  upgrade(id) { const d = GM.me; const e = G.doUpgrade(d, id, Date.now()); if (!e) commit(); return e; },
  caravan(to, res) { const e = G.doCaravan(GM.me, to, res, Date.now()); if (!e) commit(); return e; },
  say(txt) { const d = GM.me; if (!d) return 'Funda antes tu dinastía'; txt = String(txt).replace(/\s+/g, ' ').trim().slice(0, 140); if (!txt) return 'Escribe algo'; G.settle(d, Date.now()); d.msg = (d.msg || []).concat([[Date.now(), txt]]).slice(-6); commit(); return ''; },
  found(name, col, em, i, j) {
    const old = G.net.old, now = Date.now();
    const e = G.canFound(i, j, G.all()); if (e) return e;
    const d = G.found(G.net.uid, name, col, em, i, j, G.all(), now);
    d.hist = (old && Array.isArray(old.hist) ? old.hist.slice(-11) : []);
    if (old && old.wk && old.wk < G.WK && old.n) d.hist.push({ wk: old.wk, n: String(old.n).slice(0, 32), sc: +old.sc || 0 });
    GM.me = d; G.net.old = null; commit(); G.goTo(i, j, true);
    return '';
  }
};

// ---- placement ghost
G.startPlace = k => {
  const [i, j] = G.camTile(), B = G.BT[k], d = GM.me;
  GM.place = { k, i: i - (B.w >> 1), j: j - (B.d >> 1) };
  if (d && G.placeWhy()) { const at = G.autoPlace(d, k, G.all(), Date.now(), d.b.length * 13); if (at) { GM.place.i = at[0]; GM.place.j = at[1]; G.goTo(at[0] + (B.w >> 1), at[1] + (B.d >> 1)); } }
  GM.sel = null; G.ui.update(true);
};
G.placeAt = (i, j) => { const p = GM.place; if (!p) return; const B = G.BT[p.k]; p.i = i - (B.w >> 1); p.j = j - (B.d >> 1); };
G.placeWhy = () => { const p = GM.place; if (!p || !GM.me) return 'Funda antes tu dinastía'; return G.canPlace(GM.me, p.k, p.i, p.j, G.all(), Date.now()) || (G.afford(GM.me, G.cost(p.k, 1)) ? '' : 'Faltan recursos'); };

// ---- draw
const iso = G.iso;
const dash = (a, b, c, e, col, ph = 0) => {
  const [x0, y0] = a, [x1, y1] = b, n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  bx.fillStyle = col;
  for (let k = 0; k <= n; k++) if (((k + ph) >> 2) % 2 === 0) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); if (x >= -1 && y >= -1 && x <= c && y <= e) bx.fillRect(x, y, 1, 1); }
};
const diamond = (i, j, w, d, vx, vy) => { const p = [iso(i, j), iso(i + w, j), iso(i + w, j + d), iso(i, j + d)]; bx.beginPath(); p.forEach(([x, y], k) => k ? bx.lineTo(x - vx, y - vy) : bx.moveTo(x - vx, y - vy)); bx.closePath(); };
let lastPaint = 0;
const draw = dt => {
  const now = GM.now = Date.now(), clk = GM.clk = G.clock(now);
  if (clk.s !== season) setSeason(clk.s);
  const gv = G.groundVariant(clk); if (G.GV !== gv) { G.GV = gv; G.dirtyAll(); }
  GM.wx = G.weather(clk);
  if (cam.tx != null) { cam.x += (cam.tx - cam.x) * Math.min(1, dt * 5); cam.y += (cam.ty - cam.y) * Math.min(1, dt * 5); if (Math.hypot(cam.tx - cam.x, cam.ty - cam.y) < 1) cam.tx = null; clampCam(); }
  const bw = buf.width, bh = buf.height, vx = Math.round(cam.x - bw / 2), vy = Math.round(cam.y - bh / 2);
  bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  const gc = pal.grass[2]; bx.fillStyle = `rgb(${gc[0]},${gc[1]},${gc[2]})`; bx.fillRect(0, 0, bw, bh);
  // visible chunks
  const cs = [[vx, vy - 20], [vx + bw, vy - 20], [vx, vy + bh + 90], [vx + bw, vy + bh + 90]].map(([X, Y]) => G.unIso(X, Y));
  const imin = Math.min(...cs.map(c => c[0])), imax = Math.max(...cs.map(c => c[0])), jmin = Math.min(...cs.map(c => c[1])), jmax = Math.max(...cs.map(c => c[1]));
  const vis = [], C = G.CH;
  for (let a = Math.floor(imin / C) - 1; a <= Math.floor(imax / C) + 1; a++) for (let b = Math.floor(jmin / C) - 1; b <= Math.floor(jmax / C) + 1; b++) {
    if (a < 0 || b < 0 || a * C >= WN || b * C >= WN) continue;
    const X0 = (a - b - 1) * C * 16, Y0 = (a + b) * C * 8 - 8;
    if (X0 > vx + bw || X0 + C * 32 < vx || Y0 > vy + bh + 90 || Y0 + C * 16 + 8 < vy - 20) continue;
    const c = G.getChunk(a, b); c.used = frame; c.X0 = X0; c.Y0 = Y0; vis.push(c);
  }
  // paint ground within a time budget, nearest first
  const need = vis.filter(c => c.gv !== G.GV);
  if (need.length) {
    need.sort((p, q) => Math.hypot(p.X0 + 128 - cam.x, p.Y0 + 64 - cam.y) - Math.hypot(q.X0 + 128 - cam.x, q.Y0 + 64 - cam.y));
    const t0 = performance.now(), budget = GM.ready ? 9 : 1e9;
    for (const c of need) { if (performance.now() - t0 > budget && c.g) break; if (performance.now() - t0 > budget * 2.5) break; G.paintChunk(c, pal); c.gv = G.GV; }
  }
  vis.sort((p, q) => (p.a + p.b) - (q.a + q.b));
  for (const c of vis) if (c.g && c.Y0 < vy + bh + 8 && c.Y0 + 136 > vy) bx.drawImage(c.g, c.X0 - vx, c.Y0 - vy);
  FX.drawGround(bx, vx, vy);
  // territories of visible dynasties
  const all = G.all(), vd = GM.vis = all.filter(d => d.ci + (d._R || 14) + 6 > imin && d.ci - (d._R || 14) - 6 < imax && d.cj + (d._R || 14) + 6 > jmin && d.cj - (d._R || 14) - 6 < jmax);
  const ph = Math.floor(performance.now() / 160);
  for (const d of vd) {
    const R = d._R || 14, c0 = iso(d.ci - R, d.cj - R), c1 = iso(d.ci + R + 1, d.cj - R), c2 = iso(d.ci + R + 1, d.cj + R + 1), c3 = iso(d.ci - R, d.cj + R + 1);
    const col = G.TINCT[d.col[0]], P = q => [q[0] - vx, q[1] - vy];
    for (const [a, b] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]]) { dash(P(a).map((v, k) => v + (k ? 1 : 0)), P(b).map((v, k) => v + (k ? 1 : 0)), bw, bh, 'rgba(0,0,0,.35)', d === GM.me ? ph : 0); dash(P(a), P(b), bw, bh, col, d === GM.me ? ph : 0); }
  }
  // placement ghost (drawn over everything, after the light map)
  const ghost = () => {
  if (GM.place && GM.me) {
    const p = GM.place, B = G.BT[p.k], R = G.stats(GM.me, now).R;
    const ghostOk = !G.placeWhy();
    const t0 = iso(GM.me.ci - R, GM.me.cj - R), t1 = iso(GM.me.ci + R + 1, GM.me.cj - R), t2 = iso(GM.me.ci + R + 1, GM.me.cj + R + 1), t3 = iso(GM.me.ci - R, GM.me.cj + R + 1);
    bx.fillStyle = 'rgba(255,240,200,.08)'; bx.beginPath(); [t0, t1, t2, t3].forEach(([x, y], k) => k ? bx.lineTo(x - vx, y - vy) : bx.moveTo(x - vx, y - vy)); bx.closePath(); bx.fill();
    diamond(p.i, p.j, B.w, B.d, vx, vy); bx.fillStyle = ghostOk ? 'rgba(120,230,120,.38)' : 'rgba(240,90,70,.42)'; bx.fill();
    bx.strokeStyle = ghostOk ? '#c8ffb8' : '#ffb0a0'; bx.lineWidth = 1; bx.stroke();
    const [gx, gy] = iso(p.i + B.w / 2, p.j + B.d / 2), gs = Math.round(gx - vx), gt = Math.round(gy - vy - 2 - Math.abs(Math.sin(performance.now() / 260)) * 3);
    bx.fillStyle = ghostOk ? '#c8ffb8' : '#ffb0a0'; for (let r = 0; r < 4; r++) bx.fillRect(gs - 3 + r, gt - 8 + r, 7 - r * 2, 1);
  }
  };
  // objects
  const list = [];
  const inView = (X, Y, pad = 80) => X > vx - pad && X < vx + bw + pad && Y > vy - 20 && Y < vy + bh + pad + 40;
  for (const c of vis) { if (!c.objs) G.chunkObjs(c, all); for (const o of c.objs) if (inView(o.X, o.Y)) list.push(o); }
  for (const d of vd) for (const b of d.b) { const [X, Y] = iso(b.i, b.j); if (inView(X, Y, 160)) pushB(d, b, list, now); }
  G.life.items(list, inView, now);
  list.sort((a, b) => a.dp - b.dp);
  const A = G.ambient(clk, GM.wx), lum = .3 * A[0] + .59 * A[1] + .11 * A[2], LI = G.clamp((215 - lum) / 120, 0, 1);
  GM.LI = LI; GM.lum = lum;
  const lights = [], drawnB = [];
  const warm = season === 3 || clk.minute < 600 || clk.minute > 1020;
  const smokeTick = (FX._sa = (FX._sa || 0) + dt) > .12; if (smokeTick) FX._sa = 0;
  for (const o of list) {
    if (o.k) { // nature
      const l = SP[o.k], sp = l[o.v % l.length];
      bx.drawImage(sp.c, Math.round(o.X - sp.ax - vx), Math.round(o.Y - sp.ay - vy));
      if (o.k === 'oak' && season === 2 && Math.random() < dt * .35) FX.leaf(o.X - sp.ax + sp.c.width * (.2 + Math.random() * .6), o.Y - sp.ay + sp.c.height * (.15 + Math.random() * .35), o.Y + 2 + Math.random() * 6, pal.leaf[3 + ((Math.random() * 4) | 0)]);
      continue;
    }
    if (!o.sp) continue;
    const sp = o.sp, x = Math.round(o.X - sp.ax - vx), y = Math.round(o.Y - sp.ay - vy);
    if (o.npc) { bx.drawImage(sp.c, x, y); if (o.light && LI > .2) lights.push([o.X - vx + 3, o.Y - vy - 7, glowHand]); continue; }
    bx.drawImage(sp.c, x, y);
    if (o.pick) drawnB.push(o);
    if (o.sails) bx.drawImage(SAILS[Math.floor(FX.millRot) % 8], Math.round(o.X + sp.hx - vx - 33), Math.round(o.Y + sp.hy - vy - 33));
    if (o.win && sp.g && LI > 0) {
      const hh = H(sid(o.b.id), 1, 2), m = clk.minute, lit = (m > 1050 + hh * 90 && m < 1350 + hh * 70) || (m > 300 + hh * 40 && m < 430);
      if (lit) { bx.globalAlpha = LI; bx.drawImage(sp.g, x, y); bx.globalAlpha = 1; for (const l of sp.lights) lights.push([o.X + l[0] - vx, o.Y + l[1] - vy + 3, o.b.k === 'church' ? glowLamp : glowWin]); }
    }
    if (o.lamp && LI > .15) { const lx0 = o.X - sp.ax + sp.lx - vx, ly0 = o.Y - sp.ay + sp.ly - vy; lights.push([lx0, ly0 + 6, glowLamp]); bx.fillStyle = '#ffe9a6'; bx.fillRect(Math.round(lx0), Math.round(ly0) - 1, 1, 2); }
    if (o.hs && o.hs.chim && smokeTick) { const hs = o.hs; FX.chimney(o.X + (hs.chim[0] - hs.chim[1]) * 16 + 2, o.Y + (hs.chim[0] + hs.chim[1]) * 8 - (hs.Hw + hs.Rr + 5) + 2, warm); }
  }
  GM.drawnB = drawnB;
  FX.drawAir(bx, vx, vy, bw, bh, season);
  // progress bars for works in progress
  for (const o of drawnB) if (o.prog != null && o.d === GM.me) {
    const x = Math.round(o.X - vx - 9), y = Math.round(o.Y - o.sp.ay - vy - 6);
    bx.fillStyle = 'rgba(20,14,10,.8)'; bx.fillRect(x - 1, y - 1, 20, 4); bx.fillStyle = '#5a4630'; bx.fillRect(x, y, 18, 2); bx.fillStyle = '#f2c96b'; bx.fillRect(x, y, Math.round(18 * o.prog), 2);
  }
  // light map: night, dusk and cloud shadows
  const cloudA = (GM.wx === 'sun' || GM.wx === 'cloud') ? G.clamp((lum - 150) / 70, 0, 1) * (GM.wx === 'cloud' ? .9 : .7) : 0;
  if (lum < 252 || cloudA > .02) {
    lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1;
    lx.fillStyle = `rgb(${A[0] | 0},${A[1] | 0},${A[2] | 0})`; lx.fillRect(0, 0, bw, bh);
    if (cloudA > .02) FX.clouds(lx, vx, vy, bw, bh, GM.wx, cloudA);
    if (LI > .02) {
      lx.globalCompositeOperation = 'lighter';
      for (const [x, y, g] of lights) { lx.globalAlpha = LI * (.85 + Math.sin(performance.now() / 180 + x) * .06); lx.drawImage(g, Math.round(x - g.width / 2), Math.round(y - g.height / 2 + 4)); }
    }
    bx.globalCompositeOperation = 'multiply'; bx.drawImage(lm, 0, 0); bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  }
  FX.drawNight(bx, vx, vy, bw, bh, LI, lum, GM.wx);
  ghost();
  // selection marker
  const sel = GM.sel;
  if (sel && sel.type === 'npc' && sel.n.X != null) {
    const x = Math.round(sel.n.X - vx), y = Math.round(sel.n.Y - vy - 21 + Math.sin(performance.now() / 160) * 1.2);
    bx.fillStyle = '#fff6d8'; bx.fillRect(x - 2, y, 5, 1); bx.fillRect(x - 1, y + 1, 3, 1); bx.fillRect(x, y + 2, 1, 1);
  } else if (sel && sel.type === 'b') {
    const d = G.byUid(sel.uid), b = d && d.b.find(x => x.id === sel.id);
    if (b) { const B = G.BT[b.k]; diamond(b.i, b.j, B.w, B.d, vx, vy); bx.strokeStyle = 'rgba(255,246,216,' + (.55 + Math.sin(performance.now() / 200) * .3) + ')'; bx.stroke(); }
  }
  ctx.drawImage(buf, 0, 0, bw * scale, bh * scale);
  // crisp labels: dynasty names over their manors
  const fs = Math.round(12 * dpr);
  ctx.font = `800 ${fs}px Nunito, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for (const d of vd) {
    const [X, Y] = iso(d.ci + .5, d.cj + .5), sx = (X - vx) * scale, sy = (Y - vy - 62) * scale;
    if (sx < -200 || sx > cv.width + 200 || sy < -40 || sy > cv.height + 40) continue;
    const t = d.n + (d === GM.me ? ' · tú' : d.bot ? '' : ''), w = ctx.measureText(t).width + fs * 1.9;
    ctx.fillStyle = d === GM.me ? 'rgba(242,201,107,.92)' : 'rgba(38,28,20,.78)';
    const h = fs * 1.6; ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - h, w, h, h / 2); ctx.fill();
    const sh = cached('shield' + d.col + d.em, () => G.mkShield(d.col, d.em));
    ctx.drawImage(sh, Math.round(sx - w / 2 + fs * .35), Math.round(sy - h + (h - fs * 1.15) / 2), Math.round(fs * 1.0), Math.round(fs * 1.15));
    ctx.fillStyle = d === GM.me ? '#2a1d12' : '#f4ead6'; ctx.fillText(t, sx + fs * .45, sy - fs * .22);
  }
  GM.view = { vx, vy, bw, bh, imin, imax, jmin, jmax };
  if (frame % 120 === 0) G.evictChunks(frame);
  return { vx, vy, bw, bh, LUM: lum, LI };
};

// ---- picking
const alphaAt = (c, x, y) => c.getContext('2d').getImageData(Math.floor(x), Math.floor(y), 1, 1).data[3];
const pick = (wx, wy) => {
  const n = G.life.pick(wx, wy); if (n) return { type: 'npc', n };
  for (let k = GM.drawnB.length - 1; k >= 0; k--) {
    const it = GM.drawnB[k], sp = it.sp, x0 = it.X - sp.ax, y0 = it.Y - sp.ay;
    if (wx < x0 || wy < y0 || wx >= x0 + sp.c.width || wy >= y0 + sp.c.height) continue;
    if (alphaAt(sp.c, wx - x0, wy - y0) > 200) return { type: 'b', uid: it.d.uid, id: it.b.id };
  }
  const [fi, fj] = G.unIso(wx, wy), o = G.OV.get(Math.floor(fi) * WN + Math.floor(fj));
  if (o && o.b) return { type: 'b', uid: o.u, id: o.b.id };
  if (o && o.plaza) { const d = G.byUid(o.u), m = d && G.manorOf(d); if (m) return { type: 'b', uid: o.u, id: m.id }; }
  return null;
};
const tap = (cx, cy) => {
  const bw = buf.width, bh = buf.height, vx = Math.round(cam.x - bw / 2), vy = Math.round(cam.y - bh / 2);
  const wx = vx + cx * dpr / scale, wy = vy + cy * dpr / scale;
  if (GM.place) { const [fi, fj] = G.unIso(wx, wy); G.placeAt(Math.floor(fi), Math.floor(fj)); G.ui.update(true); return; }
  GM.sel = pick(wx, wy);
  G.ui.select(GM.sel);
};

// ---- input
const pts = new Map();
let moved = 0, pinch = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; cam.tx = null; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale }; } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 1) {
    cam.x -= dx * dpr / scale; cam.y -= dy * dpr / scale; moved += Math.abs(dx) + Math.abs(dy); clampCam();
    if (GM.place && moved > 8) { const [i, j] = G.camTile(); G.placeAt(i, j); }
  } else if (pinch) { const [a, b] = [...pts.values()]; moved = 99; setScale(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 * dpr, (a.y + b.y) / 2 * dpr); }
});
const up = e => { if (pts.size === 1 && moved < 8 && e.type === 'pointerup') tap(e.clientX, e.clientY); pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); setScale(scale + (e.deltaY < 0 ? 1 : -1), e.clientX * dpr, e.clientY * dpr); }, { passive: false });
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key, st = 40 / (scale / dpr);
  if (k === '+' || k === '=') setScale(scale + 1); else if (k === '-') setScale(scale - 1);
  else if (k === 'ArrowLeft' || k === 'a') cam.x -= st; else if (k === 'ArrowRight' || k === 'd') cam.x += st;
  else if (k === 'ArrowUp' || k === 'w') cam.y -= st; else if (k === 'ArrowDown' || k === 's') cam.y += st;
  else if (k === 'Escape') { GM.place = null; GM.sel = null; G.ui.select(null); }
  else return;
  clampCam();
});
addEventListener('resize', resize);

// ---- main loop
let last = performance.now(), acc = 1, lastSt = null;
const loop = t => {
  const dt = Math.min(.1, (t - last) / 1000); last = t; frame++;
  acc += dt; if (acc > 1) { acc = 0; G.refresh(); }
  const st = G.map.open && lastSt ? lastSt : (lastSt = draw(dt));
  G.life.update(dt, st);
  FX.update(dt, { ...st, season, wx: GM.wx });
  G.ui.frame(dt);
  requestAnimationFrame(loop);
};

// ---- boot
const boot = async () => {
  const W = G.week();
  G.setWorld(W.id);
  $('loadT').textContent = 'Generando el mundo de la semana ' + (W.id % 52 + 1) + '…';
  await new Promise(r => setTimeout(r, 30));
  GM.bots = G.makeBots(40, G.WK);
  for (const b of GM.bots) G.botState(b, Date.now());
  resize();
  const c0 = GM.bots[Math.floor(H(G.WK, 3, 4) * GM.bots.length)];
  G.goTo(c0.ci + 4, c0.cj + 10, true);
  GM.now = Date.now(); GM.clk = G.clock(GM.now); setSeason(GM.clk.s);
  G.net.on(w => {
    if (w === 'mine') { const hadMe = !!GM.me; GM.me = G.net.mine; if (GM.me && !hadMe) G.goTo(GM.me.ci, GM.me.cj, true); }
    if (w === 'others') GM.others = [...G.net.others.values()];
    G.refresh(); G.ui.net(w);
  });
  G.ui.init();
  G.refresh(true);
  draw(0);
  GM.ready = true;
  $('load').remove();
  requestAnimationFrame(loop);
  G.net.init();
  window.claude?.hot?.ready?.();
};
G.boot = boot;
}
