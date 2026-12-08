'use strict';
// Dynasty rules: buildings, real-time economy, territory, founding, caravans and AI lordships.
// Pure functions over plain objects, so a dedicated server can reuse them as they are.
{
const G = window.G, H = G.hash, T = G.T;
const BT = G.BT = {
  manor: { n: 'Casa solariega', w: 3, d: 3, c: { w: 200, s: 160, g: 40 }, t: 120, pop: 12, pr: 20, max: 10, info: 'El corazón de tu linaje: vecinos, almacén y territorio.' },
  house: { n: 'Casa', w: 2, d: 2, c: { w: 50, s: 10 }, t: 60, pop: 6, pr: 4, max: 10, info: '+6 vecinos por nivel.' },
  field: { n: 'Campo de trigo', w: 4, d: 4, c: { w: 30 }, t: 45, p: { f: 40 }, wk: 2, pr: 3, max: 10, info: 'Produce comida. Cada vecino come.' },
  lumber: { n: 'Leñador', w: 2, d: 2, c: { w: 30, s: 10 }, t: 60, p: { w: 26 }, wk: 2, pr: 3, max: 10, near: [T.FOREST, .02, .8], info: 'Produce madera. Cuanto más bosque cerca, mejor.' },
  quarry: { n: 'Cantera', w: 2, d: 2, c: { w: 60, f: 20 }, t: 90, p: { s: 12 }, wk: 3, pr: 3, max: 10, near: [T.ROCK, .06, 2], info: 'Produce piedra. Rinde mucho más junto a la montaña.' },
  market: { n: 'Mercado', w: 3, d: 3, c: { w: 120, s: 60 }, t: 240, p: { g: 12 }, wk: 3, pr: 6, max: 10, info: 'Produce oro y permite enviar caravanas.' },
  mill: { n: 'Molino', w: 2, d: 2, c: { w: 160, s: 90 }, t: 300, bonus: .15, wk: 1, pr: 8, max: 5, info: '+15 % de comida por nivel.' },
  well: { n: 'Pozo', w: 1, d: 1, c: { s: 40 }, t: 40, grow: .25, pr: 2, max: 3, info: 'Los vecinos llegan más rápido.' },
  tower: { n: 'Torre de vigía', w: 2, d: 2, c: { w: 120, s: 220 }, t: 600, terr: 5, pr: 10, max: 5, info: 'Amplía tu territorio 5 casillas por nivel.' },
  church: { n: 'Iglesia', w: 3, d: 4, c: { w: 300, s: 450, g: 120 }, t: 900, pr: 40, max: 5, info: 'Enorme prestigio para tu dinastía.' }
};
G.BUILDABLE = ['house', 'field', 'lumber', 'quarry', 'market', 'mill', 'well', 'tower', 'church'];
G.RES = ['f', 'w', 's', 'g'];
G.RES_N = { f: 'Comida', w: 'Madera', s: 'Piedra', g: 'Oro' };
G.TINCT = ['#b3312c', '#2d5aa8', '#3d7d3a', '#2a2a30', '#7a3d8f', '#e0b23a', '#ebe8de', '#d9772b'];
G.TINCT_N = ['Gules', 'Azur', 'Sinople', 'Sable', 'Púrpura', 'Oro', 'Plata', 'Naranja'];
G.EMBLEM_N = ['Torre', 'Cruz', 'Estrella', 'Luna', 'Flor de lis', 'Ciervo'];
G.cost = (k, lv) => { const c = BT[k].c, m = 1.6 ** (lv - 1), o = {}; for (const r in c) o[r] = Math.round(c[r] * m); return o; };
G.btime = (k, lv) => Math.round(BT[k].t * 1.5 ** (lv - 1)) * 1000;
G.lvAt = (b, t) => b.done <= t ? b.lv : b.lv - 1;
G.queueMax = d => { const m = d.b.find(b => b.k === 'manor'); return m && G.lvAt(m, Date.now()) >= 5 ? 3 : 2; };
G.building = (d, t) => d.b.filter(b => b.done > t);

// bonus from nearby terrain (deterministic from the world seed)
const NBC = new Map();
G.nearBonus = (k, i, j) => {
  const nr = BT[k].near; if (!nr) return 0;
  const key = k + i * 7 + ',' + j + ',' + G.SEED; if (NBC.has(key)) return NBC.get(key);
  let n = 0; const B = BT[k];
  for (let a = i - 6; a < i + B.w + 6; a++) for (let b = j - 6; b < j + B.d + 6; b++) { const t = G.natAt(a, b); if (t === nr[0] || (nr[0] === T.ROCK && t === T.PEAK)) n++; }
  const v = Math.min(nr[2], n * nr[1]); NBC.set(key, v); return v;
};

G.stats = (d, t) => {
  const s = { cap: 0, store: 300, prod: { f: 0, w: 0, s: 0, g: 0 }, work: 0, bf: 0, gr: 0, terr: 0, manor: 0, market: 0, sc: 0 };
  for (const b of d.b) {
    const L = G.lvAt(b, t); if (L <= 0) continue;
    const B = BT[b.k];
    if (B.pop) s.cap += B.pop * L;
    if (B.p) { const nb = 1 + G.nearBonus(b.k, b.i, b.j); for (const r in B.p) s.prod[r] += B.p[r] * L * (1 + .08 * (L - 1)) * nb; }
    if (B.wk) s.work += B.wk * L;
    if (B.bonus) s.bf += B.bonus * L;
    if (B.grow) s.gr += B.grow * L;
    if (B.terr) s.terr += B.terr * L;
    if (b.k === 'manor') { s.manor = L; s.store = 1200 * L + 300; }
    if (b.k === 'market') s.market += L;
    s.sc += B.pr * L;
  }
  s.R = 10 + 2 * Math.max(1, s.manor) + s.terr;
  return s;
};
// per-hour rates at the current population
G.rates = (d, s) => {
  const eff = s.work ? Math.min(1, d.pop / s.work) : 1;
  return { eff, f: s.prod.f * eff * (1 + s.bf) - d.pop * .5, w: s.prod.w * eff, s: s.prod.s * eff, g: s.prod.g * eff + d.pop * .12 };
};
// advance a dynasty from d.t to now (deterministic: everyone gets the same numbers from the same document)
G.settle = (d, now) => {
  if (!(now > d.t)) return d;
  let t = d.t;
  while (t < now) {
    let next = now; for (const b of d.b) if (b.done > t && b.done < next) next = b.done;
    const s = G.stats(d, t);
    while (t < next) {
      const dt = Math.min(next - t, 300000), h = dt / 3.6e6, rt = G.rates(d, s);
      for (const r of G.RES) d.r[r] = G.clamp(d.r[r] + rt[r] * h, 0, s.store);
      if (d.r.f > 0 && d.pop < s.cap) d.pop = Math.min(s.cap, d.pop + 8 * (1 + s.gr) * h);
      else if (d.r.f <= 0 && d.pop > 2) d.pop = Math.max(2, d.pop - 4 * h);
      if (d.pop > s.cap) d.pop = Math.max(s.cap, d.pop - 6 * h);
      t += dt;
    }
  }
  d.t = now;
  return d;
};
G.score = (d, t) => Math.round(G.stats(d, t).sc + Math.floor(d.pop));
G.manorOf = d => d.b.find(b => b.k === 'manor');

// ---- placement
const cheb = (a, b, c, e) => Math.max(Math.abs(a - c), Math.abs(b - e));
G.footprint = (k, i, j) => { const B = BT[k], out = []; for (let a = i; a < i + B.w; a++) for (let b = j; b < j + B.d; b++) out.push([a, b]); return out; };
G.inTerritory = (d, i, j, R) => cheb(i, j, d.ci, d.cj) <= R;
// all = every dynasty (players and AI) currently known; returns '' when allowed or the reason
const overlaps = (d, i, j, w, h, m) => {
  for (const b of d.b) {
    const B = BT[b.k]; let x0 = b.i, y0 = b.j, x1 = b.i + B.w, y1 = b.j + B.d;
    if (b.k === 'manor') { x0--; y0--; x1++; y1++; }
    if (i - m < x1 && i + w + m > x0 && j - m < y1 && j + h + m > y0) return true;
  }
  return false;
};
G.canPlace = (d, k, i, j, all, now = Date.now(), margin = 0) => {
  const B = BT[k], R = G.stats(d, now).R;
  if (overlaps(d, i, j, B.w, B.d, 0)) return 'Ya hay algo ahí';
  if (margin && overlaps(d, i, j, B.w, B.d, margin)) return 'Deja una casilla de paso';
  for (let a = i; a < i + B.w; a++) for (let b = j; b < j + B.d; b++) {
    const t = G.natAt(a, b);
    if (t === T.WATER) return 'No se puede construir sobre el agua';
    if (t === T.ROCK || t === T.PEAK) return 'Roca: busca terreno llano';
    if (t === T.SAND) return 'La arena no sostiene cimientos';
    if (!G.inTerritory(d, a, b, R)) return 'Fuera de tu territorio';
  }
  for (const o2 of all) if (o2.uid !== d.uid && cheb(i + B.w / 2, j + B.d / 2, o2.ci, o2.cj) <= (o2._R || 14) + B.w / 2 + 1) return 'Tierras de ' + (o2.n || 'otra dinastía');
  return '';
};
G.canFound = (i, j, all) => {
  if (i < 60 || j < 60 || i > G.WN - 60 || j > G.WN - 60) return 'Demasiado cerca del fin del mundo';
  if (!G.habitable(i, j, 3)) return 'Necesitas tierra firme y llana';
  for (const o of all) if (cheb(i, j, o.ci, o.cj) < (o._R || 14) + 30) return 'Demasiado cerca de ' + (o.n || 'otra dinastía');
  return '';
};
// spiral search for a valid spot (used for starting villages and AI lords)
G.autoPlace = (d, k, all, now, salt = 0) => {
  const R = G.stats(d, now).R, B = BT[k], nr = B.near;
  let best = null, bs = -1e9;
  for (let r = 3; r <= R; r++) {
    for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) {
      const i = d.ci + di - (B.w >> 1), j = d.cj + dj - (B.d >> 1);
      if (G.canPlace(d, k, i, j, all, now, 1)) continue;
      let sc = -Math.hypot(di, dj) + H(i, j, salt) * 2;
      if (nr) sc += G.nearBonus(k, i, j) * 12;
      if (k === 'field') sc += Math.hypot(di, dj) * .6;
      if (sc > bs) { bs = sc; best = [i, j]; }
    }
    if (best && !nr && r > 4) break;
    if (best && nr && r > 8) break;
  }
  return best;
};

// ---- actions (mutate a settled copy; caller saves)
let idc = 0;
G.newId = () => (Date.now() % 1e9).toString(36) + (idc++ % 1296).toString(36) + Math.floor(Math.random() * 1296).toString(36);
G.afford = (d, c) => G.RES.every(r => (d.r[r] || 0) >= (c[r] || 0));
G.pay = (d, c) => { for (const r in c) d.r[r] -= c[r]; };
G.doBuild = (d, k, i, j, all, now) => {
  G.settle(d, now);
  if (G.building(d, now).length >= G.queueMax(d)) return 'Tus constructores están ocupados';
  const why = G.canPlace(d, k, i, j, all, now); if (why) return why;
  const c = G.cost(k, 1); if (!G.afford(d, c)) return 'Faltan recursos';
  G.pay(d, c); d.b.push({ id: G.newId(), k, i, j, lv: 1, done: now + G.btime(k, 1) });
  return '';
};
G.doUpgrade = (d, id, now) => {
  G.settle(d, now);
  const b = d.b.find(x => x.id === id); if (!b) return 'No existe';
  if (b.done > now) return 'Ya está en obras';
  if (b.lv >= BT[b.k].max) return 'Nivel máximo';
  if (b.k !== 'manor' && b.lv >= Math.max(3, G.lvAt(G.manorOf(d), now) + 2)) return 'Mejora antes la casa solariega';
  if (G.building(d, now).length >= G.queueMax(d)) return 'Tus constructores están ocupados';
  const c = G.cost(b.k, b.lv + 1); if (!G.afford(d, c)) return 'Faltan recursos';
  G.pay(d, c); b.lv++; b.done = now + G.btime(b.k, b.lv);
  return '';
};
G.caravanMs = (a, b) => Math.max(60000, Math.hypot(a.ci - b.ci, a.cj - b.cj) * G.TILE_M / 11 * 1000);
G.doCaravan = (d, to, res, now) => {
  G.settle(d, now);
  const s = G.stats(d, now); if (!s.market) return 'Necesitas un mercado';
  const tot = G.RES.reduce((a, r) => a + (res[r] || 0), 0), cap = 150 * s.market;
  if (tot <= 0) return 'Elige qué enviar';
  if (tot > cap) return 'Tus carretas llevan como mucho ' + cap;
  if (!G.afford(d, res)) return 'Faltan recursos';
  G.pay(d, res);
  d.out = (d.out || []).filter(o => now - o.ta < 6 * 864e5).slice(-30);
  d.out.push({ id: G.newId(), to: to.uid, r: res, t0: now, ta: now + G.caravanMs(d, to) });
  return '';
};
// collect caravans that reached me
G.collect = (me, all, now) => {
  const got = new Set(me.got || []), add = [];
  for (const o of all) for (const c of (o.out || [])) if (c.to === me.uid && c.ta <= now && !got.has(c.id)) add.push([o, c]);
  if (!add.length) return null;
  G.settle(me, now);
  const st = G.stats(me, now).store;
  for (const [, c] of add) { for (const r of G.RES) me.r[r] = Math.min(st, me.r[r] + (+c.r[r] || 0)); got.add(c.id); }
  me.got = [...got].slice(-200);
  return add;
};

// ---- founding
G.found = (uid, name, col, em, i, j, all, now) => {
  const d = { uid, wk: G.WK, n: name, col, em, ci: i, cj: j, t: now, r: { f: 260, w: 320, s: 140, g: 40 }, pop: 6, b: [], out: [], got: [], msg: [] };
  d.b.push({ id: G.newId(), k: 'manor', i: i - 1, j: j - 1, lv: 1, done: now });
  d._R = 12;
  for (const k of ['house', 'field']) { const p = G.autoPlace(d, k, all, now, 3); if (p) d.b.push({ id: G.newId(), k, i: p[0], j: p[1], lv: 1, done: now }); }
  return d;
};

// ---- serialisation (compact arrays in the shared document)
G.pack = d => ({
  v: 1, wk: d.wk, n: String(d.n).slice(0, 32), col: d.col, em: d.em, ci: d.ci, cj: d.cj, t: d.t,
  r: G.RES.map(r => Math.round(d.r[r] * 10) / 10), pop: Math.round(d.pop * 100) / 100,
  b: d.b.map(b => [b.id, b.k, b.i, b.j, b.lv, b.done]),
  out: (d.out || []).map(o => [o.id, o.to, G.RES.map(r => o.r[r] || 0), o.t0, o.ta]),
  got: d.got || [], msg: (d.msg || []).slice(-6), hist: (d.hist || []).slice(-12), sc: G.score(d, d.t)
});
const num = (x, a = 0) => Number.isFinite(+x) ? +x : a;
G.unpack = (uid, o) => {
  if (!o || !Array.isArray(o.b)) return null;
  const d = {
    uid, wk: num(o.wk), n: String(o.n || 'Casa sin nombre').slice(0, 32), col: Array.isArray(o.col) ? o.col.map(x => num(x) & 7).slice(0, 2) : [0, 6], em: num(o.em) % 6,
    ci: num(o.ci), cj: num(o.cj), t: num(o.t), pop: num(o.pop, 2),
    r: { f: num(o.r?.[0]), w: num(o.r?.[1]), s: num(o.r?.[2]), g: num(o.r?.[3]) },
    b: o.b.filter(b => Array.isArray(b) && BT[b[1]]).slice(0, 400).map(b => ({ id: String(b[0]), k: b[1], i: num(b[2]), j: num(b[3]), lv: G.clamp(num(b[4], 1), 1, BT[b[1]].max), done: num(b[5]) })),
    out: (o.out || []).filter(Array.isArray).map(c => ({ id: String(c[0]), to: String(c[1]), r: { f: num(c[2]?.[0]), w: num(c[2]?.[1]), s: num(c[2]?.[2]), g: num(c[2]?.[3]) }, t0: num(c[3]), ta: num(c[4]) })),
    got: Array.isArray(o.got) ? o.got.map(String) : [], msg: Array.isArray(o.msg) ? o.msg.filter(Array.isArray).map(m => [num(m[0]), String(m[1] || '').slice(0, 160)]) : [],
    hist: Array.isArray(o.hist) ? o.hist.filter(x => x && typeof x === 'object').map(h => ({ wk: num(h.wk), n: String(h.n || '').slice(0, 32), sc: num(h.sc) })) : []
  };
  if (!G.manorOf(d)) return null;
  return d;
};

// ---- AI lordships: deterministic villages that grow during the week so the world never feels empty
const LIN = ['Lara', 'Haro', 'Castro', 'Mendoza', 'Guzmán', 'Vivar', 'Osorio', 'Quiñones', 'Toledo', 'Ayala', 'Velasco', 'Manrique', 'Cabrera', 'Ponce', 'Luna', 'Aragón', 'Benavides', 'Zúñiga', 'Pimentel', 'Enríquez', 'Sotomayor', 'Ulloa', 'Moscoso', 'Andrade', 'Lemos', 'Trastámara', 'Girón', 'Tovar', 'Cerda', 'Padilla', 'Albornoz', 'Bazán', 'Carrillo', 'Fajardo', 'Coronel', 'Meneses', 'Villena', 'Rojas', 'Sarmiento', 'Saavedra'];
const PLAN = ['house', 'field', 'lumber', 'field', 'house', 'quarry', 'house', 'field', 'market', 'well', 'house', 'field', 'mill', 'lumber', 'house', 'tower', 'field', 'house', 'church', 'house', 'field', 'quarry', 'house', 'market', 'field', 'house'];
G.makeBots = (n, wk) => {
  const r = G.rng(wk * 7919 + 17), out = [];
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const i = 400 + Math.floor(r() * (G.WN - 800)), j = 400 + Math.floor(r() * (G.WN - 800));
    if (!G.habitable(i, j, 4)) continue;
    if (out.some(o => cheb(i, j, o.ci, o.cj) < 900)) continue;
    const id = out.length;
    out.push({ uid: 'ia' + id, bot: true, n: 'Casa de ' + LIN[(id * 7 + wk) % LIN.length], col: [Math.floor(r() * 8), Math.floor(r() * 8)], em: Math.floor(r() * 6), ci: i, cj: j, pace: .55 + r() * .9, _plan: null });
  }
  return out;
};
G.botState = (bot, now) => {
  const w = G.week(now), p = G.clamp((now - w.start) / G.WEEK_MS, 0, 1), start = w.start;
  const nb = Math.min(PLAN.length, 2 + Math.floor(p * PLAN.length * bot.pace)), lvl = 1 + Math.floor(p * 7 * bot.pace);
  if (!bot._d || bot._nb !== nb) {
    const d = bot._d || { uid: bot.uid, bot: true, wk: G.WK, n: bot.n, col: bot.col, em: bot.em, ci: bot.ci, cj: bot.cj, t: now, r: { f: 500, w: 500, s: 300, g: 100 }, pop: 8, b: [{ id: bot.uid + 'm', k: 'manor', i: bot.ci - 1, j: bot.cj - 1, lv: 1, done: start }], out: [], got: [], msg: [] };
    d._R = 30;
    for (let q = d.b.length - 1; q < nb; q++) {
      const k = PLAN[q], at = G.autoPlace(d, k, [], start + 1, bot.ci + q);
      if (at) d.b.push({ id: bot.uid + 'b' + q, k, i: at[0], j: at[1], lv: 1, done: start + Math.max(0, q - 1) / (PLAN.length * bot.pace) * G.WEEK_MS + G.btime(k, 1) });
    }
    bot._d = d; bot._nb = nb;
  }
  const d = bot._d;
  for (const b of d.b) { b.lv = Math.min(BT[b.k].max, b.k === 'manor' ? Math.min(10, 1 + Math.floor(lvl * .8)) : Math.max(1, lvl - (H(b.i, b.j, 5) * 2 | 0))); }
  const s = G.stats(d, now); d.pop = s.cap * .85; d._R = s.R; d.t = now;
  return d;
};
}
