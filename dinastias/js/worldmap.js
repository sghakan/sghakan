'use strict';
// World map: the whole 214 km kingdom as a pixel diamond with relief, rivers and every dynasty.
// Drag to pan, pinch or wheel to zoom, tap to pick a spot or a dynasty. Also used to choose where to found.
{
const G = window.G, WN = G.WN, H = G.hash, VN = G.vnoise;
const M = G.map = { open: false, mode: 'view', k: 0, mi: WN / 2, mj: WN / 2, pick: null };
const N = 512, S = WN / N;
let tex = null, tx = null, img = null, row = 0, ev = null, done = false, texWk = -1;
let cv = null, cx = null, dpr = 1, W = 0, Hh = 0, raf = 0;
const $ = id => document.getElementById(id);

// ---- texture, built progressively a few rows per frame
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = { deep: [28, 52, 88], sea: [44, 86, 128], shore: [74, 128, 160], river: [70, 128, 172], sand: [208, 190, 140], grass: [104, 150, 72], grass2: [140, 166, 82], forest: [46, 96, 54], forest2: [34, 74, 46], rock: [128, 118, 104], peak: [226, 226, 230] };
const resetTex = () => {
  tex = document.createElement('canvas'); tex.width = tex.height = N; tx = tex.getContext('2d');
  img = tx.createImageData(N, 1); ev = new Float32Array(N * 2); row = 0; done = false; texWk = G.WK;
  tx.fillStyle = '#1b2a3a'; tx.fillRect(0, 0, N, N);
};
const sample = (i, j) => {
  const f = G.field(i, j), S0 = G.SEED;
  let c, h = f.e + f.mt * .9;
  if (f.e < .315) { c = lerp(C.deep, C.shore, G.clamp((f.e - .12) / .2, 0, 1) ** 1.6); h = .315; }
  else if (f.mt > .62) c = f.mt > .8 ? C.peak : lerp(C.rock, [168, 160, 150], (f.mt - .62) / .18);
  else {
    const rw = .006 + VN(i / 500, j / 500, S0 + 12) * .003;
    if (f.rv < rw && f.e < .64) { c = C.river; h = f.e - .01; }
    else if (f.e < .33) c = C.sand;
    else if (f.mt > .5) c = lerp(C.grass2, C.rock, .55);
    else if (f.mo > .5) c = lerp(C.forest, C.forest2, G.clamp((f.mo - .5) * 4, 0, 1));
    else c = lerp(C.grass, C.grass2, G.clamp((.5 - f.mo) * 3 + (f.e - .45) * 1.5, 0, 1));
  }
  return [c, h];
};
const work = budget => {
  if (done) return;
  if (!tex || texWk !== G.WK) resetTex();
  const t0 = performance.now();
  while (row < N && performance.now() - t0 < budget) {
    const y = row, d = img.data;
    for (let x = 0; x < N; x++) {
      const [c, h] = sample(x * S + S / 2, y * S + S / 2);
      ev[(y & 1) * N + x] = h;
      const hp = y > 0 ? ev[((y - 1) & 1) * N + Math.max(0, x - 1)] : h;
      const sh = h > .315 ? G.clamp(1 + (hp - h) * 7, .62, 1.35) : 1, n = (H(x, y, 5) - .5) * .06;
      d[x * 4] = G.clamp(c[0] * (sh + n), 0, 255); d[x * 4 + 1] = G.clamp(c[1] * (sh + n), 0, 255); d[x * 4 + 2] = G.clamp(c[2] * (sh + n), 0, 255); d[x * 4 + 3] = 255;
    }
    tx.putImageData(img, 0, y);
    row++;
  }
  if (row >= N) done = true;
};
M.warm = () => { // build the texture in idle slices so the map opens instantly later
  const step = () => { if (done) return; work(6); (window.requestIdleCallback || (f => setTimeout(f, 40)))(step); };
  step();
};

// ---- view transform: tile (i,j) -> screen
const fitK = () => Math.min(W * .9 / (2 * WN), Hh * .86 / WN);
const toS = (i, j) => [W / 2 + ((i - M.mi) - (j - M.mj)) * M.k, Hh / 2 + ((i - M.mi) + (j - M.mj)) * M.k / 2];
const toT = (x, y) => { const a = (x - W / 2) / M.k, b = (y - Hh / 2) * 2 / M.k; return [M.mi + (a + b) / 2, M.mj + (b - a) / 2]; };
const clampV = () => { const k0 = fitK(); M.k = G.clamp(M.k, k0, k0 * 60); M.mi = G.clamp(M.mi, 0, WN); M.mj = G.clamp(M.mj, 0, WN); };
M.resize = () => {
  if (!cv) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = cv.clientWidth; Hh = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
  clampV();
};

// ---- markers
const shieldC = d => G.cached('shield' + d.col + d.em, () => G.mkShield(d.col, d.em));
const ago = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.round(m / 60) + ' h'; };
const km = v => (v * G.TILE_M / 1000).toFixed(1).replace('.', ',') + ' km';

const draw = () => {
  raf = 0;
  if (!M.open) return;
  if (!done) { work(10); raf = requestAnimationFrame(draw); }
  const GM = G.game, now = Date.now();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.fillStyle = '#121a22'; cx.fillRect(0, 0, W, Hh);
  // parchment rim + map
  const s = S * M.k, [ox, oy] = toS(0, 0);
  cx.save();
  cx.setTransform(dpr * s, dpr * s / 2, -dpr * s, dpr * s / 2, dpr * ox, dpr * oy);
  cx.fillStyle = '#6b5a40'; cx.fillRect(-3, -3, N + 6, N + 6);
  cx.fillStyle = '#2c2418'; cx.fillRect(-1, -1, N + 2, N + 2);
  cx.imageSmoothingEnabled = M.k < fitK() * 2.5;
  cx.drawImage(tex, 0, 0);
  cx.restore();
  // regions
  const rc = 2250 * M.k;
  if (rc > 64) {
    cx.font = `800 ${Math.min(15, 9 + rc / 40)}px Nunito, system-ui, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (const r of regs()) {
      const [x, y] = toS(r.at[0], r.at[1]); if (x < -80 || x > W + 80 || y < -20 || y > Hh + 20) continue;
      cx.fillStyle = 'rgba(12,10,8,.55)'; cx.fillText(r.name, x + 1, y + 1); cx.fillStyle = 'rgba(250,240,214,.82)'; cx.fillText(r.name, x, y);
    }
  }
  // caravans
  cx.lineWidth = 1.5;
  for (const d of G.all()) for (const c of (d.out || [])) {
    if (now >= c.ta) continue; const r = G.byUid(c.to); if (!r) continue;
    const [x0, y0] = toS(d.ci, d.cj), [x1, y1] = toS(r.ci, r.cj), p = G.clamp((now - c.t0) / (c.ta - c.t0), 0, 1);
    cx.setLineDash([3, 4]); cx.strokeStyle = 'rgba(255,226,150,.55)'; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = '#ffe9a6'; cx.beginPath(); cx.arc(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, 3, 0, 7); cx.fill();
  }
  // territories when zoomed in
  const all = G.all(), onl = G.net.onlineUids();
  if (M.k > fitK() * 6) for (const d of all) {
    const R = d._R || 14, p = [toS(d.ci - R, d.cj - R), toS(d.ci + R, d.cj - R), toS(d.ci + R, d.cj + R), toS(d.ci - R, d.cj + R)];
    cx.fillStyle = G.TINCT[d.col[0]] + '55'; cx.beginPath(); p.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill();
  }
  // dynasties
  const big = M.k > fitK() * 3;
  cx.font = '800 12px Nunito, system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'top';
  const order = all.slice().sort((a, b) => (a === GM.me) - (b === GM.me) || (!a.bot) - (!b.bot));
  for (const d of order) {
    const [x, y] = toS(d.ci, d.cj); if (x < -40 || x > W + 40 || y < -40 || y > Hh + 40) continue;
    const me = d === GM.me;
    if (d.bot && !big) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - 3, y - 3, 6, 6); cx.fillStyle = G.TINCT[d.col[0]]; cx.fillRect(x - 2, y - 2, 4, 4); continue; }
    const sc = me ? 2 : big ? 1.5 : 1.2, sh = shieldC(d), w = 13 * sc, h = 15 * sc;
    if (me) { const pr = 14 + Math.sin(now / 300) * 3; cx.strokeStyle = '#f2c96b'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, pr, 0, 7); cx.stroke(); }
    if (onl.has(d.uid)) { cx.fillStyle = '#7fe07a'; cx.beginPath(); cx.arc(x + w / 2, y - h / 2, 3.5, 0, 7); cx.fill(); }
    cx.imageSmoothingEnabled = false; cx.drawImage(sh, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    if (big || me || !d.bot) {
      const t = me ? 'Tú · ' + d.n : d.n, tw = cx.measureText(t).width + 10;
      cx.fillStyle = me ? 'rgba(242,201,107,.95)' : 'rgba(30,22,16,.78)'; cx.beginPath(); cx.roundRect(x - tw / 2, y + h / 2 + 2, tw, 17, 8); cx.fill();
      cx.fillStyle = me ? '#2a1d12' : '#f4ead6'; cx.fillText(t, x, y + h / 2 + 4);
    }
  }
  // other players' cameras (live presence)
  for (const p of G.net.peers) {
    if (p.isMe || !p.presence || !Number.isFinite(p.presence.i)) continue;
    const [x, y] = toS(p.presence.i, p.presence.j); cx.strokeStyle = '#7fe07a'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.stroke();
  }
  // where the main view is
  const v = GM.view;
  if (v) {
    const [a, b] = G.unIso(v.vx + v.bw / 2, v.vy + v.bh / 2), [x, y] = toS(a, b), r = Math.max(6, v.bw / 32 * M.k / 2);
    cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(x, y - r / 2); cx.lineTo(x + r, y); cx.lineTo(x, y + r / 2); cx.lineTo(x - r, y); cx.closePath(); cx.stroke();
  }
  // picked spot
  if (M.pick) {
    const [x, y] = toS(M.pick.i, M.pick.j), ok = !M.pick.why;
    cx.fillStyle = ok ? '#9cff8a' : '#ff9a86'; cx.strokeStyle = '#1a120c'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 6, y - 12); cx.arc(x, y - 13, 6, Math.PI, 0); cx.lineTo(x, y); cx.closePath(); cx.stroke(); cx.fill();
  }
  // scale bar
  const kmPx = 1000 / G.TILE_M * M.k * 1.414, steps = [1, 2, 5, 10, 20, 50], st = steps.find(q => q * kmPx > 60) || 50;
  cx.fillStyle = 'rgba(250,240,214,.9)'; cx.fillRect(14, Hh - 22, st * kmPx, 3); cx.font = '800 11px Nunito, system-ui, sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'bottom'; cx.fillText(st + ' km', 14, Hh - 25);
  if (!done) { cx.fillStyle = 'rgba(250,240,214,.8)'; cx.textAlign = 'right'; cx.fillText('Cartografiando… ' + Math.round(row / N * 100) + ' %', W - 14, Hh - 25); }
  if (!raf) raf = requestAnimationFrame(draw);
};
let RG = null, RGk = -1;
const regs = () => { if (RGk !== G.WK) { RG = G.REGIONS().filter(r => r.at[0] > 300 && r.at[1] > 300 && r.at[0] < WN - 300 && r.at[1] < WN - 300 && G.WALK(G.natAt(r.at[0] | 0, r.at[1] | 0))); RGk = G.WK; } return RG; };

// spiral search for a valid founding spot near (i, j)
G.findSpot = (i, j, all) => {
  i = Math.round(i); j = Math.round(j);
  for (let r = 0; r <= 600; r += 6) {
    const n = Math.max(1, r / 6 * 8);
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283, x = Math.round(i + Math.cos(a) * r), y = Math.round(j + Math.sin(a) * r);
      if (!G.canFound(x, y, all)) return [x, y];
    }
  }
  return null;
};

// ---- picking
const pickAt = (sx, sy) => {
  const all = G.all(); let best = null, bd = 18;
  for (const d of all) { const [x, y] = toS(d.ci, d.cj), dd = Math.hypot(x - sx, y - sy); if (dd < bd) { bd = dd; best = d; } }
  if (best && M.mode !== 'found') { M.pick = { i: best.ci, j: best.cj, d: best, why: '' }; return; }
  let [i, j] = toT(sx, sy); i = G.clamp(Math.round(i), 0, WN - 1); j = G.clamp(Math.round(j), 0, WN - 1);
  if (M.mode === 'found') {
    const s = G.findSpot(i, j, all);
    M.pick = s ? { i: s[0], j: s[1], why: '' } : { i, j, why: 'No hay buen sitio por aquí' };
  } else M.pick = { i, j, why: '' };
};
const info = () => {
  const p = M.pick, el = $('mBar');
  if (!p) { el.hidden = true; return; }
  el.hidden = false;
  const reg = G.region(p.i, p.j).name, go = $('mGo');
  if (p.d) {
    const d = p.d, me = d === G.game.me, on = G.net.onlineUids().has(d.uid);
    $('mT').innerHTML = '';
    const im = new Image(); im.src = G.shieldURL(d.col, d.em); im.className = 'shd'; $('mT').append(im, document.createTextNode(d.n + (me ? ' (tú)' : '')));
    $('mS').textContent = reg + ' · ' + G.score(d, Date.now()) + ' de prestigio · ' + (d.bot ? 'señorío de la IA' : on ? 'en línea ahora' : 'jugador') + (d.t && !d.bot && !me ? ' · visto hace ' + ago(Date.now() - d.t) : '');
    go.textContent = 'Viajar'; go.disabled = false;
  } else {
    $('mT').textContent = reg;
    const t = G.natAt(p.i, p.j), TN = ['Pradera', 'Bosque', '', '', '', 'Agua', '', '', 'Arena', 'Roca', 'Cumbre'];
    $('mS').textContent = (p.why || TN[t] || 'Tierra') + ' · ' + km(p.i) + ' N, ' + km(p.j) + ' E';
    go.textContent = M.mode === 'found' ? 'Fundar aquí' : 'Viajar'; go.disabled = !!p.why;
  }
};

M.show = (mode = 'view') => {
  M.mode = mode; M.open = true; M.pick = null;
  $('map').hidden = false; $('mHead').textContent = mode === 'found' ? 'Elige dónde fundar tu dinastía' : 'El reino · semana ' + (G.WK % 52 + 1);
  M.resize();
  const k0 = fitK();
  const me = G.game.me;
  if (mode === 'found' || !me) { M.k = k0 * (W < Hh ? 1.8 : 1); M.mi = M.mj = WN / 2; }
  else { M.k = k0 * 6; M.mi = me.ci; M.mj = me.cj; }
  clampV(); info();
  if (!raf) raf = requestAnimationFrame(draw);
};
M.hide = () => { M.open = false; $('map').hidden = true; if (M.onClose) { const f = M.onClose; M.onClose = null; f(null); } };
M.zoom = (f, ax = W / 2, ay = Hh / 2) => { const [i, j] = toT(ax, ay); M.k *= f; clampV(); const [i2, j2] = toT(ax, ay); M.mi += i - i2; M.mj += j - j2; clampV(); };

M.init = () => {
  cv = $('mcv'); cx = cv.getContext('2d');
  const pts = new Map(); let moved = 0, pin = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a.x - b.x, a.y - b.y), k: M.k }; } });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    const r = cv.getBoundingClientRect();
    if (pts.size === 1) { const a = dx / M.k, b = dy * 2 / M.k; M.mi -= (a + b) / 2; M.mj -= (b - a) / 2; moved += Math.abs(dx) + Math.abs(dy); clampV(); }
    else if (pin) { const [a, b] = [...pts.values()]; moved = 99; const nk = pin.k * Math.hypot(a.x - b.x, a.y - b.y) / pin.d; M.zoom(nk / M.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
  });
  const up = e => { if (pts.size === 1 && moved < 8 && e.type === 'pointerup') { const r = cv.getBoundingClientRect(); pickAt(e.clientX - r.left, e.clientY - r.top); info(); } pts.delete(e.pointerId); if (pts.size < 2) pin = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); M.zoom(e.deltaY < 0 ? 1.35 : 1 / 1.35, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('mX').onclick = M.hide;
  $('mZi').onclick = () => M.zoom(1.6); $('mZo').onclick = () => M.zoom(1 / 1.6);
  $('mGo').onclick = () => {
    const p = M.pick; if (!p || p.why) return;
    if (M.mode === 'found') { const f = M.onClose; M.onClose = null; M.hide(); if (f) f([p.i, p.j]); return; }
    M.hide(); G.goTo(p.d ? p.d.ci : p.i, p.d ? p.d.cj : p.j, true);
  };
  addEventListener('resize', () => { if (M.open) M.resize(); });
  addEventListener('keydown', e => { if (M.open && e.key === 'Escape') { e.stopImmediatePropagation(); M.hide(); } }, true);
};
}
