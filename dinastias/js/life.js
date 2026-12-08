'use strict';
// Living villages: cosmetic villagers per visible dynasty (farmers, woodcutters, masons, merchants, guards),
// hens, wild deer and the caravans that travel between dynasties.
{
const G = window.G, H = G.hash, T = G.T, WN = G.WN;
const L = G.life = {};
const VIL = new Map();
let drawn = [], deer = [], deerT = 0;
const FN = ['Martín', 'Lucía', 'Rodrigo', 'Elvira', 'Sancho', 'Urraca', 'Diego', 'Jimena', 'Pedro', 'Teresa', 'Álvaro', 'Mencía', 'Gonzalo', 'Inés', 'Fernando', 'Leonor', 'Nuño', 'Aldonza', 'García', 'Sancha', 'Bermudo', 'Oria', 'Pelayo', 'Toda', 'Velasco', 'Elo', 'Munio', 'Goto'];
const ROLE = { farmer: 'Campesino', woodcutter: 'Leñador', mason: 'Cantero', merchant: 'Mercader', guard: 'Guardia', villager: 'Vecino' };
const walkable = (i, j) => { const o = G.OV.get(i * WN + j); if (o) return !o.b || !!o.walk; return G.WALK(G.natAt(i, j)); };
const door = b => { const B = G.BT[b.k]; return [b.i + (B.w >> 1), b.j + B.d]; };

const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
const path = (v, si, sj, ti, tj) => {
  const S = v.gs, i0 = v.gi0, j0 = v.gj0, a = si - i0, b = sj - j0, c = ti - i0, e = tj - j0;
  if ((a >>> 0) >= S || (b >>> 0) >= S || (c >>> 0) >= S || (e >>> 0) >= S) return null;
  const s = a * S + b, g = c * S + e; if (s === g) return [[ti, tj]];
  const prev = v.prev, q = v.q, B = v.blk; prev.fill(-1);
  let hd = 0, tl = 0; q[tl++] = s; prev[s] = s;
  while (hd < tl) {
    const cur = q[hd++]; if (cur === g) break;
    const ci = (cur / S) | 0, cj = cur % S;
    for (let k = 0; k < 8; k++) {
      const ni = ci + DI[k], nj = cj + DJ[k];
      if (ni < 0 || nj < 0 || ni >= S || nj >= S) continue;
      const n = ni * S + nj;
      if (prev[n] !== -1 || (B[n] && n !== g)) continue;
      if (k >= 4 && (B[ci * S + nj] || B[ni * S + cj])) continue;
      prev[n] = cur; q[tl++] = n;
    }
  }
  if (prev[g] === -1) return null;
  const out = [];
  for (let cur = g; cur !== s; cur = prev[cur]) out.push([((cur / S) | 0) + i0, (cur % S) + j0]);
  return out.reverse();
};

const build = (v, d, now) => {
  const R = (d._R || 14) + 6;
  v.gi0 = d.ci - R; v.gj0 = d.cj - R; v.gs = R * 2 + 1;
  const S = v.gs; v.blk = new Uint8Array(S * S); v.prev = new Int32Array(S * S); v.q = new Int32Array(S * S);
  for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) v.blk[a * S + b] = walkable(v.gi0 + a, v.gj0 + b) ? 0 : 1;
  const act = d.b.filter(b => G.lvAt(b, now) > 0);
  v.act = act; v.houses = act.filter(b => b.k === 'house' || b.k === 'manor');
  v.forest = [];
  for (const b of act.filter(x => x.k === 'lumber')) for (let r = 2; r < 14 && v.forest.length < 40; r++) for (let k = 0; k < 16; k++) {
    const a = Math.round(b.i + Math.cos(k / 16 * 6.283) * r), c = Math.round(b.j + Math.sin(k / 16 * 6.283) * r);
    if (G.natAt(a, c) === T.FOREST && walkable(a, c)) v.forest.push([a, c]);
  }
  const m = G.manorOf(d); v.plaza = [];
  for (let a = m.i - 1; a <= m.i + 3; a++) for (let c = m.j - 1; c <= m.j + 3; c++) if (walkable(a, c)) v.plaza.push([a, c]);
  // villagers
  const want = G.clamp(Math.floor(d.pop / 2) + 1, 2, 16);
  const jobs = [];
  for (const b of act) { if (b.k === 'field' && jobs.filter(j => j[0] === 'farmer').length < 5) jobs.push(['farmer', b]); else if (b.k === 'lumber') jobs.push(['woodcutter', b]); else if (b.k === 'quarry') jobs.push(['mason', b]); else if (b.k === 'market') jobs.push(['merchant', b]); else if (b.k === 'tower') jobs.push(['guard', b]); }
  while (v.npcs.length > want) v.npcs.pop();
  for (let k = v.npcs.length; k < want; k++) {
    const [job, wb] = jobs[k] || ['villager', null], r = G.rng(G.sid(d.uid) + k * 977), home = v.houses[k % Math.max(1, v.houses.length)] || m;
    const lk = G.mkLook(r, job === 'mason' ? 'builder' : job === 'merchant' ? 'villager' : job);
    const [i, j] = door(home);
    v.npcs.push({ job, wb, home, L: lk, name: FN[(G.sid(d.uid) + k * 7) % FN.length], i: i + .5, j: j + .5, path: [], st: 'idle', timer: k * .7, dir: 1, anim: 0, pose: 'stand', fr: 0, act: 'Paseando', d, _c: {} });
  }
  for (const n of v.npcs) { if (n.wb && !act.includes(n.wb)) { n.wb = act.find(b => b.id === n.wb.id) || null; if (!n.wb) n.job = 'villager'; } n.home = v.houses.find(b => b.id === n.home.id) || n.home; n.d = d; }
  v.hens = v.hens || [];
  const hn = Math.min(4, v.houses.length);
  while (v.hens.length < hn) { const h = v.houses[v.hens.length], [i, j] = door(h); v.hens.push({ i: i + .3, j: j + .4, ti: i + .3, tj: j + .4, timer: 0, dir: 1, anim: 0, _c: {} }); }
};

const night = clk => clk.minute > 1290 || clk.minute < 330;
const goal = (v, n, clk) => {
  const r = Math.random();
  if (night(clk) && n.job !== 'guard') { const [i, j] = door(n.home); n.act = 'Vuelve a casa'; return [i, j, 'home']; }
  const pickIn = b => { const B = G.BT[b.k]; return [b.i + Math.floor(Math.random() * B.w), b.j + Math.floor(Math.random() * B.d)]; };
  if (n.job === 'farmer' && n.wb && clk.s !== 3 && r < .8) { n.act = ['Sembrando', 'Cuidando el trigo', 'Segando', 'Paseando'][clk.s]; return [...pickIn(n.wb), 'work']; }
  if (n.job === 'woodcutter' && n.wb && v.forest.length && r < .8) { n.act = 'Talando árboles'; const f = v.forest[(Math.random() * v.forest.length) | 0]; return [f[0], f[1], 'chop']; }
  if (n.job === 'mason' && n.wb && r < .8) { const [i, j] = door(n.wb); n.act = 'Labrando piedra'; return [i, j - 1 + (Math.random() < .5 ? 0 : 1), 'work']; }
  if (n.job === 'merchant' && n.wb && r < .85) { n.act = 'Vendiendo en el mercado'; return [...pickIn(n.wb), 'stand']; }
  if (n.job === 'guard') { const t = Math.random() < .5 && n.wb ? door(n.wb) : v.plaza[(Math.random() * v.plaza.length) | 0]; n.act = night(clk) ? 'Ronda nocturna' : 'Vigilando'; return [t[0], t[1], 'stand']; }
  const opts = v.act.length ? v.act : [G.manorOf(n.d)];
  const b = opts[(Math.random() * opts.length) | 0];
  n.act = 'Paseando';
  if (Math.random() < .4 && v.plaza.length) { const p = v.plaza[(Math.random() * v.plaza.length) | 0]; return [p[0], p[1], 'stand']; }
  const [i, j] = b.k === 'field' || b.k === 'market' ? pickIn(b) : door(b); return [i, j, 'stand'];
};

const stepNpc = (v, n, dt, clk) => {
  n.anim += dt;
  if (n.inside) { if (!night(clk)) { n.inside = false; n.timer = Math.random() * 3; const [i, j] = door(n.home); n.i = i + .5; n.j = j + .5; } else return; }
  if (n.st === 'walk') {
    const wp = n.path[0];
    if (!wp) { n.st = n.after || 'idle'; n.timer = n.st === 'work' || n.st === 'chop' ? 6 + Math.random() * 7 : 2 + Math.random() * 5; if (n.st === 'home') { n.inside = true; } return; }
    const ti = wp[0] + .5, tj = wp[1] + .5, dx = ti - n.i, dy = tj - n.j, dd = Math.hypot(dx, dy), sp = 1.25 * dt;
    const sx = dx - dy; if (Math.abs(sx) > .05) n.dir = sx > 0 ? 1 : -1;
    if (dd <= sp) { n.i = ti; n.j = tj; n.path.shift(); } else { n.i += dx / dd * sp; n.j += dy / dd * sp; }
    n.pose = n.carry ? 'carry' : 'walk'; n.fr = Math.floor(n.anim * 6) % 4;
    return;
  }
  n.timer -= dt;
  n.pose = n.st === 'work' || n.st === 'chop' ? 'work' : 'stand'; n.fr = n.pose === 'work' ? Math.floor(n.anim * 3) % 2 : 0;
  if (n.timer > 0) return;
  if (n.st === 'chop') { n.carry = true; const [i, j] = door(n.wb); const p = path(v, Math.floor(n.i), Math.floor(n.j), i, j); if (p) { n.path = p; n.st = 'walk'; n.after = 'idle'; n.act = 'Lleva leña'; return; } }
  n.carry = false;
  const [ti, tj, what] = goal(v, n, clk);
  const p = path(v, Math.floor(n.i), Math.floor(n.j), ti, tj);
  if (p) { n.path = p; n.st = 'walk'; n.after = what; } else { n.st = 'idle'; n.timer = 2 + Math.random() * 3; }
};

const sprP = n => {
  const k = n.pose + n.fr + (n.dir > 0 ? 'r' : 'l');
  if (!n._c[k]) { const c = G.mkPerson(n.L, n.pose, n.fr); n._c[k] = { c: n.dir > 0 ? c : G.flip(c), ax: 7, ay: 16 }; }
  return n._c[k];
};
const sprHen = h => { const fr = h.moving ? Math.floor(h.anim * 6) % 2 : 0, k = fr + (h.dir > 0 ? 'r' : 'l'); if (!h._c[k]) { const c = G.mkHen(fr); h._c[k] = { c: h.dir > 0 ? c : G.flip(c), ax: 3, ay: 6 }; } return h._c[k]; };
const sprDeer = a => { const graze = a.st === 'idle' && Math.floor(a.anim) % 3 !== 0, fr = a.st === 'walk' ? Math.floor(a.anim * 4) % 2 : 0, k = fr + (graze ? 'g' : '') + (a.dir > 0 ? 'r' : 'l'); if (!a._c[k]) { const c = G.mkDeer(fr, graze, a.stag); a._c[k] = { c: a.dir > 0 ? c : G.flip(c), ax: 8, ay: 14 }; } return a._c[k]; };

L.update = (dt, st) => {
  const GM = G.game, now = GM.now, clk = GM.clk;
  if (!clk) return;
  const keep = new Set();
  for (const d of GM.vis) {
    keep.add(d.uid);
    let v = VIL.get(d.uid);
    const sig = d.b.map(b => b.id + (G.lvAt(b, now) > 0 ? 1 : 0)).join() + Math.floor(d.pop / 2) + '|' + (d._R || 0);
    if (!v) { v = { npcs: [], seen: now }; VIL.set(d.uid, v); }
    if (v.sig !== sig || v.d !== d) { v.sig = sig; v.d = d; build(v, d, now); }
    v.seen = now;
    for (const n of v.npcs) stepNpc(v, n, dt, clk);
    for (const h of v.hens) {
      h.anim += dt; h.timer -= dt;
      const dx = h.ti - h.i, dy = h.tj - h.j, dd = Math.hypot(dx, dy);
      h.moving = dd > .05;
      if (h.moving) { const sp = Math.min(dd, .6 * dt); h.i += dx / dd * sp; h.j += dy / dd * sp; if (Math.abs(dx - dy) > .02) h.dir = dx - dy > 0 ? 1 : -1; }
      else if (h.timer < 0) { h.timer = 1 + Math.random() * 4; const ni = h.i + (Math.random() - .5) * 2, nj = h.j + (Math.random() - .5) * 2; if (walkable(Math.floor(ni), Math.floor(nj))) { h.ti = ni; h.tj = nj; } }
    }
  }
  for (const [u, v] of VIL) if (!keep.has(u) && now - v.seen > 15000) VIL.delete(u);
  // wild deer near the camera, away from villages
  deerT -= dt;
  const vw = GM.view;
  if (vw && deerT < 0 && deer.length < 5 && clk.s !== 3 || vw && deerT < 0 && deer.length < 2) {
    deerT = 4 + Math.random() * 6;
    const fi = vw.imin + Math.random() * (vw.imax - vw.imin), fj = vw.jmin + Math.random() * (vw.jmax - vw.jmin), i = Math.floor(fi), j = Math.floor(fj);
    const t = G.tileAt(i, j);
    if ((t === T.GRASS || t === T.FOREST) && !GM.vis.some(d => Math.max(Math.abs(d.ci - i), Math.abs(d.cj - j)) < (d._R || 14) + 4)) {
      const n = 1 + (Math.random() * 3 | 0);
      for (let k = 0; k < n; k++) deer.push({ i: i + .5 + k * .6, j: j + .5 + k * .3, ti: i, tj: j, st: 'idle', timer: Math.random() * 3, anim: Math.random() * 3, dir: Math.random() < .5 ? 1 : -1, stag: k === 0 && Math.random() < .5, _c: {} });
    }
  }
  for (let k = deer.length - 1; k >= 0; k--) {
    const a = deer[k]; a.anim += dt; a.timer -= dt;
    if (vw && (a.i < vw.imin - 30 || a.i > vw.imax + 30 || a.j < vw.jmin - 30 || a.j > vw.jmax + 30)) { deer.splice(k, 1); continue; }
    if (a.st === 'walk') {
      const dx = a.ti - a.i, dy = a.tj - a.j, dd = Math.hypot(dx, dy), sp = .9 * dt;
      if (dd < sp) { a.st = 'idle'; a.timer = 3 + Math.random() * 6; } else { a.i += dx / dd * sp; a.j += dy / dd * sp; if (Math.abs(dx - dy) > .02) a.dir = dx - dy > 0 ? 1 : -1; }
    } else if (a.timer < 0) {
      const ni = a.i + (Math.random() - .5) * 6, nj = a.j + (Math.random() - .5) * 6, t = G.tileAt(Math.floor(ni), Math.floor(nj));
      if (t === T.GRASS || t === T.FOREST) { a.ti = ni; a.tj = nj; a.st = 'walk'; } else a.timer = 1;
    }
  }
};

L.items = (list, inView, now) => {
  const GM = G.game, clk = GM.clk, SP = G.sprites();
  drawn = [];
  for (const v of VIL.values()) {
    for (const n of v.npcs) {
      if (n.inside) continue;
      const [X, Y] = G.iso(n.i, n.j); n.X = X; n.Y = Y;
      if (!inView(X, Y, 20)) continue;
      const it = { npc: 1, X, Y, dp: n.i + n.j, sp: sprP(n), light: n.job === 'guard' && night(clk), n };
      list.push(it); drawn.push(it);
    }
    for (const h of v.hens) { const [X, Y] = G.iso(h.i, h.j); if (inView(X, Y, 10)) list.push({ npc: 1, X, Y, dp: h.i + h.j, sp: sprHen(h) }); }
  }
  for (const a of deer) { const [X, Y] = G.iso(a.i, a.j); if (inView(X, Y, 20)) list.push({ npc: 1, X, Y, dp: a.i + a.j, sp: sprDeer(a) }); }
  // caravans on the road
  if (!SP) return;
  for (const d of G.all()) for (const c of (d.out || [])) {
    if (now < c.t0 || now >= c.ta) continue;
    const r = G.byUid(c.to); if (!r) continue;
    const p = (now - c.t0) / (c.ta - c.t0), i = d.ci + 2 + (r.ci - d.ci) * p, j = d.cj + 4 + (r.cj - d.cj) * p;
    const [X, Y] = G.iso(i, j); if (!inView(X, Y, 60)) continue;
    const dir = (r.ci - r.cj) - (d.ci - d.cj) >= 0 ? 1 : -1, cart = dir > 0 ? SP.cart : SP.cartL;
    list.push({ npc: 1, X, Y, dp: i + j, sp: cart });
    const lk = G.cached('carL' + c.id, () => G.mkLook(G.rng(G.sid(c.id)), 'villager')), fr = Math.floor(now / 160) % 4;
    const ps = G.cached('carP' + c.id + fr + dir, () => { const cc = G.mkPerson(lk, 'walk', fr); return { c: dir > 0 ? cc : G.flip(cc), ax: 7, ay: 16 }; });
    const [X2, Y2] = G.iso(i + dir * .9, j - dir * .2);
    list.push({ npc: 1, X: X2, Y: Y2, dp: i + j + .2, sp: ps, n: { name: 'Caravana de ' + d.n, role: 'Hacia ' + r.n, X: X2, Y: Y2, car: 1 } });
  }
};
L.pick = (wx, wy) => {
  let best = null, bd = 9;
  for (const it of drawn) { const dd = Math.hypot(wx - it.X, (wy - (it.Y - 7)) * .8); if (dd < bd) { bd = dd; best = it.n; } }
  return best;
};
L.info = n => n.car ? [n.name, n.role] : [n.name + ' · ' + ROLE[n.job], n.d.n + ' · ' + (n.inside ? 'Durmiendo en casa' : n.act)];
}
