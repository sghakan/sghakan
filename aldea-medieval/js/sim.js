'use strict';
{
const G = window.G, N = G.N, T = G.T;
const NAMES = ['Aldonza', 'Bermudo', 'Urraca', 'Sancho', 'Elvira', 'Rodrigo', 'Jimena', 'Nuño', 'Mencía', 'Fruela', 'Oria', 'Gonzalo', 'Teresa', 'Pelayo', 'Leonor', 'Fernán', 'Sancha', 'Ordoño', 'Inés', 'Tello', 'Mayor', 'Velasco', 'Constanza', 'Alvar', 'Berenguela', 'Diego', 'Toda', 'Munio', 'Estefanía', 'Garci', 'Lambra', 'Íñigo', 'Godina', 'Martín', 'Juliana', 'Pedro', 'Marina', 'Lope', 'Catalina', 'Ramiro'];
const FAM = ['del Molino', 'Herrero', 'de la Fuente', 'Carretero', 'del Roble', 'Pastor', 'de Robledo', 'Hortelano', 'Cabrero', 'del Pozo', 'Leñador', 'de la Vega', 'Tejedor', 'Ferrán', 'del Prado'];
const JOB = { farmer: 'Campesino', farmerF: 'Campesina', woodcutter: 'Leñador', woodcutterF: 'Leñadora', builder: 'Constructor', builderF: 'Constructora', guard: 'Guardia', villager: 'Aldeano', villagerF: 'Aldeana' };
G.MIN_REAL = .2; // real seconds per game minute at x1
G.SEASON_DAYS = 12;

G.makeSim = (W, data) => {
  const r = G.rng(W.seed + 999);
  const S = { W, t: data.t ?? (3 * 1440 + 8 * 60 + 20), food: data.food ?? 1600, wood: data.wood ?? 430, npcs: [], animals: [], houses: [], sites: [], nextLot: 0, events: [], weather: 'sun', temp0: 0 };
  W.claim = new Uint8Array(N * N);
  const built = data.built ?? 13;
  S.dayOf = () => Math.floor(S.t / 1440);
  S.season = () => Math.floor(S.dayOf() / G.SEASON_DAYS) % 4;
  S.minute = () => S.t % 1440;
  const blockLot = (l, v) => { for (let i = l.i0; i < l.i0 + l.w; i++) for (let j = l.j0; j < l.j0 + l.d; j++) W.blk[W.id(i, j)] = v; };
  const around = l => {
    const out = [];
    for (let i = l.i0 - 1; i <= l.i0 + l.w; i++) for (let j = l.j0 - 1; j <= l.j0 + l.d; j++) {
      if (i >= l.i0 && i < l.i0 + l.w && j >= l.j0 && j < l.j0 + l.d) continue;
      if (W.inb(i, j) && !W.blk[W.id(i, j)]) out.push([i, j]);
    }
    return out;
  };
  const addHouse = l => {
    blockLot(l, 1); l.built = true;
    const [X, Y] = G.iso(l.i0, l.j0);
    const h = { lot: l, X, Y, dp: l.i0 + l.j0 + (l.w + l.d) / 2, res: [], lit: 0, name: l.k === 0 ? 'Taberna del Jabalí' : 'Casa ' + FAM[l.k % FAM.length] };
    S.houses.push(h);
    const ok = W.inb(l.door[0], l.door[1]) && !W.blk[W.id(l.door[0], l.door[1])];
    if (!ok) { const a = around(l); if (a.length) l.door = a[0]; }
    return h;
  };
  const addSite = l => { blockLot(l, 1); const [X, Y] = G.iso(l.i0, l.j0); const s = { lot: l, X, Y, dp: l.i0 + l.j0 + (l.w + l.d) / 2, prog: 0, stage: -1, spots: around(l) }; S.sites.push(s); return s; };
  for (let k = 0; k < Math.min(built, W.lots.length); k++) addHouse(W.lots[k]);
  S.nextLot = Math.min(built, W.lots.length);
  const sp = data.sites || [0.62, 0.3, 0.08];
  for (const pr of sp) if (S.nextLot < W.lots.length) addSite(W.lots[S.nextLot++]).prog = pr;
  let nid = 0;
  const spawn = (h, job) => {
    const L = G.mkLook(r, job), nm = NAMES[(nid * 7 + 3) % NAMES.length];
    const n = {
      id: nid++, job, L, name: nm + ' ' + FAM[h.lot.k % FAM.length], role: JOB[job + (L.fem && JOB[job + 'F'] ? 'F' : '')] || JOB[job],
      home: h, i: h.lot.door[0] + .5, j: h.lot.door[1] + .5, path: null, pi: 0, st: 'idle', timer: r() * 30, dir: 1, anim: 0,
      inside: false, wake: 330 + r() * 90, sleep: 1250 + r() * 100, off: [(r() - .5) * .5, (r() - .5) * .5], spd: .9 + r() * .25, act: 'Paseando', pose: 'idle', fr: 0
    };
    h.res.push(n); S.npcs.push(n); return n;
  };
  const jobsFor = k => ['farmer', 'builder', 'farmer', 'woodcutter', 'villager', 'farmer', 'woodcutter', 'builder', 'villager', 'farmer', 'guard', 'farmer'][k % 12];
  let jk = 0;
  S.houses.forEach((h, k) => { const n = k === 0 ? 2 : 3 + (k % 2); for (let q = 0; q < n; q++) spawn(h, jobsFor(jk++)); });
  // animals
  for (let k = 0; k < 7; k++) S.animals.push({ k: 'sheep', i: 31 + r() * 8, j: 4 + r() * 6, area: [30.4, 3.4, 39.6, 10.6], seed: k, sp: .02, st: 'idle', timer: r() * 60, dir: 1, anim: 0 });
  for (let k = 0; k < 5; k++) S.animals.push({ k: 'cow', i: 31 + r() * 8, j: 4 + r() * 6, area: [30.4, 3.4, 39.6, 10.6], L: { c1: G.hx(k % 3 ? '#e9e3d6' : '#8a4b26'), c2: G.hx(k % 2 ? '#3a2a20' : '#6b3a1e'), seed: k }, sp: .025, st: 'idle', timer: r() * 60, dir: 1, anim: 0 });
  for (const [ci, cj] of [[6, 32], [9, 40], [40, 42], [18, 44], [44, 26]]) for (let k = 0; k < 2; k++) S.animals.push({ k: 'deer', stag: k === 0, i: ci + r() * 2, j: cj + r() * 2, area: [ci - 5, cj - 5, ci + 5, cj + 5], sp: .05, st: 'idle', timer: r() * 60, dir: 1, anim: 0 });
  for (let k = 0; k < 9; k++) S.animals.push({ k: 'hen', i: 21 + r() * 6, j: 18.5 + r() * 2, area: [20.5, 17.5, 27.5, 20.8], sp: .03, st: 'idle', timer: r() * 20, dir: 1, anim: 0 });

  // ---- helpers
  const goTo = (n, ti, tj, after, stopShort) => {
    const p = G.path(W, Math.floor(n.i), Math.floor(n.j), ti, tj);
    if (!p) { n.st = 'idle'; n.timer = 15; return false; }
    if (stopShort && p.length > 1 && W.blk[W.id(ti, tj)]) p.pop();
    n.path = p; n.pi = 0; n.st = 'walk'; n.after = after; n.pose = 'walk';
    return true;
  };
  const near = (n, list, f) => {
    let best = null, bd = 1e9;
    for (let k = 0; k < 40 && list.length; k++) {
      const c = list[(Math.random() * list.length) | 0];
      if (!f(c)) continue;
      const ci = (c / N) | 0, cj = c % N, d = Math.abs(ci - n.i) + Math.abs(cj - n.j) + Math.random() * 3;
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  };
  const roads = []; for (let k = 0; k < N * N; k++) if ((W.t[k] === T.ROAD || W.t[k] === T.PLAZA) && !W.blk[k]) roads.push(k);
  const plaza = roads.filter(k => { const i = (k / N) | 0, j = k % N; return i >= 21 && i < 27 && j >= 21 && j < 27; });
  const chopTrees = W.trees.filter(o => Math.hypot(o.i - W.yard[0], o.j - W.yard[1]) < 12);
  const wander = (n, evening) => {
    const pool = (evening ? Math.random() < .6 : Math.random() < .2) ? plaza : roads;
    const c = pool[(Math.random() * pool.length) | 0];
    const toWell = Math.random() < .15;
    n.act = evening ? 'Charlando en la plaza' : toWell ? 'Sacando agua del pozo' : 'Paseando por la aldea';
    if (toWell) goTo(n, 26, 22, 'idle'); else goTo(n, (c / N) | 0, c % N, 'idle');
  };
  const fieldWork = n => {
    const s = S.season();
    const want = s === 0 ? (W.ftiles.some(k => W.fs[k] === 0) ? 0 : 1) : s === 1 ? 3 : 4;
    let c = near(n, W.ftiles, k => !W.claim[k] && (s === 1 ? W.fs[k] >= 2 : W.fs[k] === want)), tend = false;
    if (c == null) { c = near(n, W.ftiles, k => !W.claim[k]); tend = true; }
    if (c == null) return false;
    W.claim[c] = 1; n.task = { k: 'field', c, from: W.fs[c] };
    n.act = tend ? 'Revisando los surcos' : s === 0 ? (W.fs[c] === 0 ? 'Arando la parcela' : 'Sembrando trigo') : s === 1 ? 'Escardando el trigo' : 'Segando el trigo';
    if (tend) n.task.tend = true;
    return goTo(n, (c / N) | 0, c % N, 'work');
  };
  const pick = n => {
    const m = S.minute(), s = S.season(), evening = m > 1110;
    n.task = null;
    if (evening && n.job !== 'guard') return wander(n, true);
    if (n.job === 'farmer' && s < 3 && fieldWork(n)) return;
    if (n.job === 'woodcutter' && chopTrees.length) {
      const o = chopTrees[(Math.random() * chopTrees.length) | 0];
      n.task = { k: 'chop', o }; n.act = 'Talando ' + (o.k === 'pine' ? 'un pino' : o.k === 'oak' ? 'un roble' : 'un abedul');
      return goTo(n, Math.floor(o.i), Math.floor(o.j), 'work', true);
    }
    if (n.job === 'builder' && S.sites.length) {
      const st = S.sites.reduce((a, b) => (a.crew || 0) <= (b.crew || 0) ? a : b);
      const spot = st.spots[(Math.random() * st.spots.length) | 0];
      if (spot) { n.task = { k: 'build', st }; st.crew = (st.crew || 0) + 1; n.act = 'Levantando una casa nueva'; return goTo(n, spot[0], spot[1], 'work'); }
    }
    if (n.job === 'guard') { const c = roads[(Math.random() * roads.length) | 0]; n.act = 'Haciendo la ronda'; return goTo(n, (c / N) | 0, c % N, 'idle'); }
    wander(n, false);
  };
  const release = n => {
    if (n.task?.k === 'field') W.claim[n.task.c] = 0;
    if (n.task?.k === 'build') n.task.st.crew = Math.max(0, (n.task.st.crew || 1) - 1);
    n.task = null;
  };
  const face = (n, i, j) => { const dx = (i - j) - (n.i - n.j); if (Math.abs(dx) > .05) n.dir = dx > 0 ? 1 : -1; };
  S.onField = null; S.onBuilt = null;

  const finishSite = st => {
    S.sites.splice(S.sites.indexOf(st), 1);
    const h = addHouse(st.lot);
    for (const n of S.npcs) if (n.task?.st === st) { n.task = null; n.st = 'idle'; n.timer = 5; }
    const need = () => S.food / Math.max(1, S.npcs.length * 2) < 10 ? 'farmer' : S.wood < 150 ? 'woodcutter' : ['villager', 'farmer', 'builder', 'woodcutter'][(Math.random() * 4) | 0];
    for (let q = 0; q < 3; q++) { const n = spawn(h, need()); n.st = 'idle'; n.timer = q * 8; }
    S.events.push({ txt: '¡Casa nueva terminada! +3 vecinos', t: 0 });
    if (S.nextLot < W.lots.length) addSite(W.lots[S.nextLot++]);
    S.onBuilt && S.onBuilt(h);
  };

  const step = (n, dm) => {
    const m = S.minute();
    const night = n.job !== 'guard' && (m >= n.sleep || m < n.wake);
    if (night) {
      if (n.inside) return;
      if (n.goal !== 'home') { release(n); n.goal = 'home'; n.act = 'Volviendo a casa'; if (!goTo(n, n.home.lot.door[0], n.home.lot.door[1], 'home')) { n.inside = true; } }
    } else if (n.inside) { n.inside = false; n.goal = null; n.i = n.home.lot.door[0] + .5; n.j = n.home.lot.door[1] + .5; n.st = 'idle'; n.timer = Math.random() * 20; }
    if (n.st === 'walk') {
      let dist = .13 * n.spd * dm;
      while (dist > 0 && n.path && n.pi < n.path.length) {
        const last = n.pi === n.path.length - 1, [pi, pj] = n.path[n.pi];
        const tx = pi + .5 + n.off[0] * (last ? .5 : 1), ty = pj + .5 + n.off[1] * (last ? .5 : 1);
        const dx = tx - n.i, dy = ty - n.j, dd = Math.hypot(dx, dy);
        face(n, tx, ty);
        if (dd <= dist) { n.i = tx; n.j = ty; dist -= dd; n.pi++; } else { n.i += dx / dd * dist; n.j += dy / dd * dist; n.anim += dist * 9; dist = 0; }
      }
      n.fr = Math.floor(n.anim * .9) % 4;
      if (!n.path || n.pi >= n.path.length) {
        n.path = null;
        if (n.after === 'home') { n.inside = true; n.st = 'idle'; n.act = 'Durmiendo en casa'; return; }
        if (n.after === 'work') {
          n.st = 'work'; n.pose = 'work'; n.timer = 35 + Math.random() * 30;
          if (n.task?.k === 'chop') face(n, n.task.o.i, n.task.o.j);
          if (n.task?.k === 'build') face(n, n.task.st.lot.i0 + n.task.st.lot.w / 2, n.task.st.lot.j0 + n.task.st.lot.d / 2);
        } else if (n.after === 'drop') { S.wood += 8; n.carry = false; n.st = 'idle'; n.pose = 'idle'; n.timer = 5; n.act = 'Apilando leña'; }
        else { n.st = 'idle'; n.pose = 'idle'; n.timer = 20 + Math.random() * 50; }
      }
      if (n.carry) n.pose = 'carry';
      return;
    }
    if (n.st === 'work') {
      n.anim += dm * .45; n.fr = Math.floor(n.anim) % 2; n.timer -= dm;
      const tk = n.task;
      if (tk?.k === 'build') {
        const st = tk.st;
        if (!S.sites.includes(st)) { n.task = null; n.st = 'idle'; n.timer = 2; return; }
        if (S.wood > .5) { const dp = dm * .0007; st.prog += dp; S.wood -= dp * 70; n.act = 'Levantando una casa nueva (' + Math.min(99, Math.floor(st.prog * 100)) + ' %)'; }
        else { n.act = 'Esperando madera'; n.fr = 0; }
        if (st.prog >= 1) { finishSite(st); return; }
      }
      if (n.timer > 0) return;
      if (tk?.k === 'field') {
        const s = S.season(), c = tk.c;
        if (tk.tend) { /* just tending */ }
        else if (s === 0 && W.fs[c] <= 1) W.fs[c]++;
        else if (s === 2 && W.fs[c] === 4) { W.fs[c] = 5; S.food += 30; }
        W.claim[c] = 0; S.onField && S.onField(c);
        n.task = null; n.st = 'idle'; n.pose = 'idle'; n.timer = 2; return;
      }
      if (tk?.k === 'chop') { n.carry = true; n.task = null; n.act = 'Llevando troncos al aserradero'; goTo(n, W.yard[0], W.yard[1], 'drop'); n.pose = 'carry'; return; }
      if (tk?.k === 'build') { tk.st.crew = Math.max(0, (tk.st.crew || 1) - 1); n.task = null; }
      n.st = 'idle'; n.pose = 'idle'; n.timer = 3; return;
    }
    n.pose = 'idle';
    n.timer -= dm;
    if (n.timer <= 0) pick(n);
  };

  const stepA = (a, dm) => {
    if (a.st === 'walk') {
      const dx = a.ti - a.i, dy = a.tj - a.j, dd = Math.hypot(dx, dy), dist = a.sp * dm;
      const sx = (dx - dy); if (Math.abs(sx) > .02) a.dir = sx > 0 ? 1 : -1;
      if (dd <= dist) { a.i = a.ti; a.j = a.tj; a.st = 'idle'; a.timer = 20 + Math.random() * (a.k === 'hen' ? 20 : 120); }
      else { a.i += dx / dd * dist; a.j += dy / dd * dist; a.anim += dist * 6; }
      return;
    }
    a.timer -= dm; a.anim += dm * .05;
    if (a.timer <= 0) {
      const [i0, j0, i1, j1] = a.area;
      for (let k = 0; k < 6; k++) {
        const ti = i0 + Math.random() * (i1 - i0), tj = j0 + Math.random() * (j1 - j0);
        const t = W.tile(Math.floor(ti), Math.floor(tj));
        if (a.k === 'deer' && t !== T.FOREST && t !== T.GRASS) continue;
        if (W.inb(ti | 0, tj | 0) && W.t[W.id(ti | 0, tj | 0)] === T.WATER) continue;
        a.ti = ti; a.tj = tj; a.st = 'walk'; break;
      }
      if (a.st !== 'walk') a.timer = 10;
    }
  };

  let lastDay = S.dayOf();
  const newDay = init => {
    const d = S.dayOf(), s = S.season(), ds = d % G.SEASON_DAYS, wr = Math.random();
    S.weather = s === 3 ? (wr < .5 ? 'snow' : wr < .85 ? 'cloud' : 'sun') : s === 1 ? (wr < .75 ? 'sun' : wr < .95 ? 'cloud' : 'rain') : s === 0 ? (wr < .55 ? 'sun' : wr < .82 ? 'cloud' : 'rain') : (wr < .4 ? 'sun' : wr < .72 ? 'cloud' : 'rain');
    S.temp0 = (Math.random() - .5) * 5;
    if (init) return;
    const pop = S.npcs.length;
    S.food = Math.max(0, S.food - pop * 2);
    if (s === 3) S.wood = Math.max(0, S.wood - S.houses.length * 3);
    let changed = false;
    if (ds === 0) {
      changed = true;
      for (const k of W.ftiles) {
        if (s === 1 && W.fs[k] === 2) W.fs[k] = 3;
        if (s === 2 && W.fs[k] === 3) W.fs[k] = 4;
        if (s === 3) W.fs[k] = 0;
      }
      S.events.push({ txt: ['Llega la primavera: a arar los campos', 'Llega el verano: el trigo crece', 'Llega el otoño: tiempo de cosecha', 'Llega el invierno'][s], t: 0 });
    } else if (s === 1 && ds === 6) { changed = true; for (const k of W.ftiles) if (W.fs[k] === 3) W.fs[k] = 4; }
    S.onDay && S.onDay(ds === 0, changed);
  };
  S.update = dm => {
    const steps = Math.ceil(dm / 4), h = dm / steps;
    for (let q = 0; q < steps; q++) {
      S.t += h;
      if (S.dayOf() !== lastDay) { lastDay = S.dayOf(); newDay(); }
      for (const n of S.npcs) step(n, h);
      for (const a of S.animals) stepA(a, h);
    }
    const m = S.minute();
    for (const ho of S.houses) {
      const home = ho.res.filter(n => n.inside).length, lateLit = (ho.lot.k * 37) % 60;
      ho.lit = (m > 1050 || m < 400) && (home > 0 || ho.lot.k === 0 || m < 1290) && !(m > 1320 + lateLit || (m < 300 && m > 30 + lateLit)) ? 1 : 0;
    }
  };
  S.temp = () => {
    const base = [12, 24, 11, -3][S.season()], m = S.minute() / 60;
    return Math.round(base + S.temp0 + 5 * Math.sin((m - 9) / 24 * Math.PI * 2) - (S.weather === 'rain' ? 2 : 0));
  };
  S.skipSeason = () => {
    const d = S.dayOf(), next = (Math.floor(d / G.SEASON_DAYS) + 1) * G.SEASON_DAYS;
    S.t = next * 1440 + 8 * 60;
    for (const n of S.npcs) { release(n); n.inside = false; n.goal = null; n.st = 'idle'; n.timer = Math.random() * 10; n.carry = false; n.path = null; n.i = n.home.lot.door[0] + .5; n.j = n.home.lot.door[1] + .5; }
    lastDay = S.dayOf(); newDay();
  };
  S.save = () => ({ t: S.t, food: Math.round(S.food), wood: Math.round(S.wood), built: S.houses.length, sites: S.sites.map(s => +s.prog.toFixed(3)) });
  S.counts = () => {
    const c = { farmer: 0, woodcutter: 0, builder: 0, out: 0, home: 0 };
    for (const n of S.npcs) { if (n.inside) c.home++; else c.out++; if (n.st === 'work' || (n.st === 'walk' && n.after === 'work') || n.carry) c[n.job] = (c[n.job] || 0) + 1; }
    return c;
  };
  newDay(true);
  if (!data.t) S.weather = 'sun';
  return S;
};
}
