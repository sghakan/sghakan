'use strict';
{
const G = window.G, N = G.N, $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const buf = document.createElement('canvas'), bx = buf.getContext('2d');
const lm = document.createElement('canvas'), lx = lm.getContext('2d');
let W, S, season = -1, pal, SP = {}, scale = 3, dpr = 1, speed = 1, paused = false, sel = null, follow = false;
const cam = { x: 0, y: 0 };
const GW = N * 32, GH = N * 16;
const glowWin = G.glow(11, [255, 186, 104]), glowLamp = G.glow(24, [255, 196, 118]), glowHand = G.glow(18, [255, 200, 130]);

const sprites = s => {
  if (SP[s]) return SP[s];
  const p = G.pal(s), o = { pine: [], oak: [], birch: [], bush: [], rock: [] };
  for (let v = 0; v < 10; v++) o.pine.push(G.mkPine(p, v + 1, s === 3));
  for (let v = 0; v < 8; v++) o.oak.push(G.mkOak(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.birch.push(G.mkBirch(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.bush.push(G.mkBush(p, v + 1, s));
  for (let v = 0; v < 6; v++) o.rock.push(G.mkRock(p, v + 1, s));
  o.hay = [1, 2, 3].map(v => G.mkHay(p, v, s === 3)); o.logs = G.mkLogs(p, s === 3); o.well = G.mkWell(p, s === 3); o.lamp = G.mkLantern(p, s === 3);
  return (SP[s] = o);
};
const objSpr = o => {
  const sp = sprites(season), l = sp[o.k];
  return Array.isArray(l) ? l[o.v % l.length] : o.k === 'lamp' ? sp.lamp : l;
};
const houseSpr = h => { const k = season === 3 ? 's' : 'n'; h.sp = h.sp || {}; return h.sp[k] || (h.sp[k] = G.mkHouse(pal, h.lot.hs, season === 3)); };
const siteSpr = s => {
  const st = s.prog < .22 ? 0 : s.prog < .48 ? 1 : s.prog < .78 ? 2 : 3, k = st + (season === 3 ? 's' : 'n');
  s.sp = s.sp || {}; return s.sp[k] || (s.sp[k] = G.mkSite(pal, s.lot.hs, st, season === 3));
};
const npcSpr = n => {
  const k = n.pose + n.fr + (n.dir > 0 ? 'r' : 'l'); n._c = n._c || {};
  if (!n._c[k]) { const c = G.mkPerson(n.L, n.pose, n.fr); n._c[k] = n.dir > 0 ? c : G.flip(c); }
  return n._c[k];
};
const aniSpr = a => {
  const graze = a.st === 'idle' && a.k !== 'hen' && Math.floor(a.anim) % 3 !== 0, fr = a.st === 'walk' ? Math.floor(a.anim) % 2 : 0;
  const k = a.k + fr + (graze ? 'g' : '') + (a.dir > 0 ? 'r' : 'l'); a._c = a._c || {};
  if (!a._c[k]) { const c = a.k === 'cow' ? G.mkCow(a.L, fr, graze) : a.k === 'deer' ? G.mkDeer(fr, graze, a.stag) : G.mkHen(fr); a._c[k] = a.dir > 0 ? c : G.flip(c); }
  return a._c[k];
};

const setSeason = s => {
  season = s; pal = G.pal(s);
  G.paintGround(W, pal);
  const I = G.icons(pal);
  $('iCal').src = I.cal; $('iPop').src = I.pop; $('iFood').src = I.food; $('iWood').src = I.wood;
  $('iSeason').src = I['s' + s]; $('iNext').src = I['s' + ((s + 1) % 4)];
  ICONS = I;
};
let ICONS = {};
const repaintTile = c => {
  const i = (c / N) | 0, j = c % N, [X, Y] = G.iso(i, j);
  G.paintGround(W, pal, X - 22, Y - 8, X + 22, Y + 26);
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
const clampCam = () => {
  const hw = buf.width / 2, hh = buf.height / 2;
  cam.x = GW > buf.width ? G.clamp(cam.x, hw, GW - hw) : GW / 2;
  cam.y = GH > buf.height ? G.clamp(cam.y, hh, GH - hh) : GH / 2;
};
const setScale = (ns, ax = cv.width / 2, ay = cv.height / 2) => {
  ns = G.clamp(Math.round(ns), Math.max(1, Math.round(1.4 * dpr)), Math.round(7 * dpr));
  if (ns === scale) return;
  const wx = cam.x + (ax - cv.width / 2) / scale, wy = cam.y + (ay - cv.height / 2) / scale;
  scale = ns; resize();
  cam.x = wx - (ax - cv.width / 2) / scale; cam.y = wy - (ay - cv.height / 2) / scale; clampCam();
};

// ---- lighting
const AMB = [[0, [44, 54, 112]], [5, [52, 60, 120]], [6, [150, 118, 140]], [7.2, [238, 206, 178]], [8.5, [255, 255, 255]], [16.8, [255, 250, 240]], [18.3, [244, 176, 128]], [19.4, [126, 104, 152]], [20.6, [50, 58, 118]], [24, [44, 54, 112]]];
const TINT = { sun: [255, 255, 255], cloud: [222, 226, 234], rain: [184, 192, 208], snow: [214, 220, 238] };
const ambient = h => {
  let c = [255, 255, 255];
  for (let k = 0; k < AMB.length - 1; k++) if (h >= AMB[k][0] && h <= AMB[k + 1][0]) { const t = (h - AMB[k][0]) / (AMB[k + 1][0] - AMB[k][0]); c = AMB[k][1].map((v, q) => v + (AMB[k + 1][1][q] - v) * t); break; }
  const tn = TINT[S.weather] || TINT.sun;
  return c.map((v, q) => v * tn[q] / 255 * (season === 3 && q < 2 ? .96 : 1));
};

// ---- particles
const smoke = [], wx = [];
let smokeAcc = 0;
const updParticles = (dt, vx, vy) => {
  const bw = buf.width, bh = buf.height, m = S.minute();
  smokeAcc += dt;
  if (smokeAcc > .12) {
    smokeAcc = 0;
    const warm = season === 3 || m < 600 || m > 1020;
    for (const h of S.houses) {
      const hs = h.lot.hs; if (!hs.chim || h.lot.k % 3 === 2 && !warm) continue;
      const x = h.X + (hs.chim[0] - hs.chim[1]) * 16 + 2, y = h.Y + (hs.chim[0] + hs.chim[1]) * 8 - (hs.Hw + hs.Rr + 5) + 2;
      if (x < vx - 20 || x > vx + bw + 20 || y < vy - 40 || y > vy + bh + 60) continue;
      if (Math.random() < (warm ? .55 : .2)) smoke.push({ x, y, t: 0, life: 3.5 + Math.random() * 2.5, s: Math.random() * 6 });
    }
  }
  for (let k = smoke.length - 1; k >= 0; k--) { const p = smoke[k]; p.t += dt; p.y -= dt * 6.5; p.x += dt * (1.6 + Math.sin(p.t * 1.7 + p.s) * 2.2); if (p.t > p.life) smoke.splice(k, 1); }
  const want = S.weather === 'snow' ? (bw * bh / 260) | 0 : S.weather === 'rain' ? (bw * bh / 220) | 0 : 0;
  while (wx.length < want) wx.push({ x: Math.random() * bw, y: Math.random() * bh, z: Math.random() });
  if (wx.length > want) wx.length = want;
  for (const p of wx) {
    if (S.weather === 'snow') { p.y += dt * (9 + p.z * 12) * Math.min(4, speed ** .3); p.x += dt * (Math.sin(p.y * .05 + p.z * 9) * 6 + 3); }
    else { p.y += dt * (150 + p.z * 60); p.x -= dt * 30; }
    if (p.y > bh) { p.y -= bh + 4; p.x = Math.random() * bw; } if (p.x > bw) p.x -= bw; if (p.x < 0) p.x += bw;
  }
};

// ---- draw
let lights = [];
const draw = dt => {
  if (follow && sel && !sel.inside) {
    const [X, Y] = G.iso(sel.i, sel.j);
    cam.x += (X - cam.x) * Math.min(1, dt * 4); cam.y += (Y - 8 - cam.y) * Math.min(1, dt * 4); clampCam();
  }
  const bw = buf.width, bh = buf.height, vx = Math.round(cam.x - bw / 2), vy = Math.round(cam.y - bh / 2);
  bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  bx.fillStyle = '#15241a'; bx.fillRect(0, 0, bw, bh);
  bx.drawImage(W.ground, vx, vy, bw, bh, 0, 0, bw, bh);
  const m = S.minute(), hr = m / 60, hour = G.clamp(hr < 12 ? hr + [0, .8, -.3, -1.1][season] : hr + [0, -.9, .5, 1.8][season], 0, 24), A = ambient(hour);
  const lum = .3 * A[0] + .59 * A[1] + .11 * A[2], LI = G.clamp((215 - lum) / 120, 0, 1);
  const list = [];
  const inView = (X, Y, pad = 70) => X > vx - pad && X < vx + bw + pad && Y > vy - 20 && Y < vy + bh + pad + 30;
  for (const o of W.obj) if (inView(o.X, o.Y)) list.push(o);
  for (const h of S.houses) if (inView(h.X, h.Y, 130)) list.push(h);
  for (const s of S.sites) if (inView(s.X, s.Y, 130)) list.push(s);
  for (const n of S.npcs) if (!n.inside) { const [X, Y] = G.iso(n.i, n.j); n.X = X; n.Y = Y; n.dp = n.i + n.j; if (inView(X, Y, 20)) list.push(n); }
  for (const a of S.animals) { const [X, Y] = G.iso(a.i, a.j); a.X = X; a.Y = Y; a.dp = a.i + a.j; if (inView(X, Y, 20)) list.push(a); }
  list.sort((a, b) => a.dp - b.dp);
  lights = [];
  for (const o of list) {
    if (o.lot) {
      const sp = o.res ? houseSpr(o) : siteSpr(o), x = Math.round(o.X - sp.ax - vx), y = Math.round(o.Y - sp.ay - vy);
      bx.drawImage(sp.c, x, y);
      if (o.res && sp.g && LI > 0 && o.lit) { bx.globalAlpha = LI; bx.drawImage(sp.g, x, y); bx.globalAlpha = 1; for (const l of sp.lights) lights.push([o.X + l[0] - vx, o.Y + l[1] - vy + 3, glowWin]); }
    } else if (o.L && o.job) {
      const c = npcSpr(o); bx.drawImage(c, Math.round(o.X - 7 - vx), Math.round(o.Y - 16 - vy));
      if (o.job === 'guard' && LI > .2) lights.push([o.X - vx + 3, o.Y - vy - 7, glowHand]);
    } else if (o.area) {
      const c = aniSpr(o); bx.drawImage(c, Math.round(o.X - c.width / 2 - vx), Math.round(o.Y - c.height + 2 - vy));
    } else {
      const sp = objSpr(o); bx.drawImage(sp.c, Math.round(o.X - sp.ax - vx), Math.round(o.Y - sp.ay - vy));
      if (o.k === 'lamp' && LI > .15) { const lx0 = o.X - sp.ax + sp.lx - vx, ly0 = o.Y - sp.ay + sp.ly - vy; lights.push([lx0, ly0 + 6, glowLamp]); bx.fillStyle = '#ffe9a6'; bx.fillRect(Math.round(lx0), Math.round(ly0) - 1, 1, 2); }
    }
  }
  for (const p of smoke) {
    const a = (1 - p.t / p.life) * .7; if (a <= 0) continue;
    bx.globalAlpha = a; bx.fillStyle = season === 3 ? '#dfe5f0' : '#c9ccd2';
    const sz = p.t < .8 ? 2 : 1; bx.fillRect(Math.round(p.x - vx), Math.round(p.y - vy), sz, sz);
  }
  bx.globalAlpha = 1;
  if (lum < 252) {
    lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1;
    lx.fillStyle = `rgb(${A[0] | 0},${A[1] | 0},${A[2] | 0})`; lx.fillRect(0, 0, bw, bh);
    if (LI > .02) {
      lx.globalCompositeOperation = 'lighter';
      for (const [x, y, g] of lights) { lx.globalAlpha = LI * (.85 + Math.sin(performance.now() / 180 + x) * .06); lx.drawImage(g, Math.round(x - g.width / 2), Math.round(y - g.height / 2 + 4)); }
    }
    bx.globalCompositeOperation = 'multiply'; bx.drawImage(lm, 0, 0); bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  }
  if (wx.length) {
    const night = lum < 140;
    for (const p of wx) {
      if (S.weather === 'snow') { bx.fillStyle = night ? (p.z > .6 ? '#b7c0f0' : '#8f98d6') : (p.z > .6 ? '#ffffff' : '#dfe6f2'); bx.fillRect(p.x | 0, p.y | 0, p.z > .85 ? 2 : 1, p.z > .85 ? 2 : 1); }
      else { bx.fillStyle = night ? 'rgba(140,160,210,.5)' : 'rgba(200,215,235,.55)'; bx.fillRect(p.x | 0, p.y | 0, 1, 3); }
    }
  }
  if (sel && !sel.inside && sel.X != null) {
    const x = Math.round(sel.X - vx), y = Math.round(sel.Y - vy - (sel.job ? 21 : 16) + Math.sin(performance.now() / 160) * 1.2);
    bx.fillStyle = '#fff6d8'; bx.fillRect(x - 2, y, 5, 1); bx.fillRect(x - 1, y + 1, 3, 1); bx.fillRect(x, y + 2, 1, 1);
  }
  ctx.drawImage(buf, 0, 0, bw * scale, bh * scale);
  return [vx, vy];
};

// ---- HUD
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const caps = () => {
  const c = S.counts(), s = S.season(), m = S.minute(), out = [];
  if (m >= 1290 || m < 330) { const lit = S.houses.filter(h => h.lit).length; out.push(lit ? `La aldea duerme · ${pl(lit, 'ventana encendida', 'hogares con luz')}` : 'La aldea duerme'); if (S.npcs.some(n => n.job === 'guard')) out.push('La guardia hace la ronda nocturna'); return out; }
  if (m > 1110) out.push(`Cae la tarde: ${pl(c.out, 'vecino', 'vecinos')} en la calle`);
  if (s === 3) out.push('Sigue en marcha en pleno invierno');
  if (c.builder) out.push(`${pl(c.builder, 'constructor', 'constructores')} en ${pl(S.sites.length, 'casa nueva', 'casas nuevas')}`);
  if (c.farmer) out.push(`${pl(c.farmer, 'campesino', 'campesinos')} ${['arando y sembrando', 'cuidando el trigo', 'segando el trigo', ''][s]}`);
  if (c.woodcutter) out.push(`${pl(c.woodcutter, 'leñador talando', 'leñadores talando')} el bosque`);
  out.push(`${S.npcs.length} vecinos en ${S.houses.length} casas`);
  return out;
};
let capK = 0, capT = 99;
const capEl = $('cap');
const setCap = txt => { if (capEl.textContent === txt) return; capEl.classList.remove('in'); void capEl.offsetWidth; capEl.textContent = txt; capEl.classList.add('in'); };
const hud = dt => {
  capT += dt;
  if (S.events.length) { setCap(S.events.shift().txt); capT = -3; }
  else if (capT > 6) { const o = caps(); setCap(o[capK++ % o.length]); capT = 0; }
  const d = S.dayOf(), s = S.season(), m = S.minute(), ds = d % G.SEASON_DAYS;
  $('yr').textContent = `Año ${Math.floor(d / (G.SEASON_DAYS * 4)) + 1} · `; $('date').textContent = `${G.SEASONS[s]} · día ${ds + 1}`;
  $('clock').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  $('temp').textContent = (S.temp() < 0 ? '−' + Math.abs(S.temp()) : S.temp()) + ' °C';
  $('next').textContent = 'en ' + (G.SEASON_DAYS - ds) + ' d';
  const wx2 = S.weather === 'sun' ? (m < 390 || m > 1200 ? 'moon' : 'sun') : S.weather;
  if ($('iWx').dataset.k !== wx2) { $('iWx').src = ICONS[wx2]; $('iWx').dataset.k = wx2; }
  $('pop').textContent = S.npcs.length;
  $('food').textContent = Math.round(S.food);
  $('foodD').textContent = Math.floor(S.food / Math.max(1, S.npcs.length * 2)) + ' d';
  $('wood').textContent = Math.round(S.wood);
  if (sel) cardFill();
};

// ---- selection card
const card = $('card');
const cardFill = () => {
  if (sel.job) { $('cT').textContent = sel.name; $('cS').textContent = sel.role + ' · ' + (sel.inside ? 'Durmiendo en casa' : sel.act); }
  else if (sel.res) { $('cT').textContent = sel.name; $('cS').textContent = `${pl(sel.res.length, 'vecino', 'vecinos')} · ${sel.res.filter(n => n.inside).length} en casa`; }
  else if (sel.prog != null) { $('cT').textContent = 'Obra en marcha'; $('cS').textContent = `${Math.floor(sel.prog * 100)} % construida · ${pl(sel.crew || 0, 'constructor', 'constructores')}`; }
  else { $('cT').textContent = sel.k === 'cow' ? 'Vaca' : sel.k === 'deer' ? (sel.stag ? 'Ciervo' : 'Cierva') : 'Gallina'; $('cS').textContent = sel.st === 'walk' ? 'Paseando' : 'Pastando tranquila'; }
};
const select = o => { sel = o; follow = !!(o && (o.job || o.area)); card.hidden = !o; if (o) cardFill(); };
$('cX').onclick = () => select(null);
const tap = (cx, cy) => {
  const bw = buf.width, bh = buf.height, vx = Math.round(cam.x - bw / 2), vy = Math.round(cam.y - bh / 2);
  const px = vx + cx * dpr / scale, py = vy + cy * dpr / scale;
  let best = null, bd = 9;
  for (const o of [...S.npcs.filter(n => !n.inside), ...S.animals]) {
    if (o.X == null) continue;
    const dx = px - o.X, dy = py - (o.Y - 7), d = Math.hypot(dx, dy * .8);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) {
    let dp = -1;
    for (const h of [...S.houses, ...S.sites]) {
      const sp = h.res ? houseSpr(h) : siteSpr(h), x0 = h.X - sp.ax, y0 = h.Y - sp.ay;
      if (px < x0 || py < y0 || px > x0 + sp.c.width || py > y0 + sp.c.height) continue;
      const a = sp.c.getContext('2d').getImageData(Math.floor(px - x0), Math.floor(py - y0), 1, 1).data[3];
      if (a > 200 && h.dp > dp) { dp = h.dp; best = h; }
    }
  }
  select(best);
};

// ---- input
const pts = new Map();
let moved = 0, pinch = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale }; } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 1) { cam.x -= dx * dpr / scale; cam.y -= dy * dpr / scale; moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) follow = false; clampCam(); }
  else if (pinch) { const [a, b] = [...pts.values()]; moved = 99; setScale(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 * dpr, (a.y + b.y) / 2 * dpr); }
});
const up = e => { if (pts.size === 1 && moved < 8 && e.type === 'pointerup') tap(e.clientX, e.clientY); pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); setScale(scale + (e.deltaY < 0 ? 1 : -1), e.clientX * dpr, e.clientY * dpr); }, { passive: false });
addEventListener('keydown', e => {
  const k = e.key, st = 24;
  if (k === 'ArrowLeft' || k === 'a') cam.x -= st; else if (k === 'ArrowRight' || k === 'd') cam.x += st;
  else if (k === 'ArrowUp' || k === 'w') cam.y -= st; else if (k === 'ArrowDown' || k === 's') cam.y += st;
  else if (k === '+' || k === '=') setScale(scale + 1); else if (k === '-') setScale(scale - 1);
  else if (k === ' ') { e.preventDefault(); togglePlay(); } else return;
  follow = false; clampCam();
});
const togglePlay = () => { paused = !paused; $('bPlay').classList.toggle('paused', paused); $('bPlay').setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar'); };
$('bPlay').onclick = togglePlay;
for (const b of document.querySelectorAll('[data-sp]')) b.onclick = () => { speed = +b.dataset.sp; for (const o of document.querySelectorAll('[data-sp]')) o.setAttribute('aria-pressed', o === b); };
$('bSeason').onclick = () => { S.skipSeason(); };
addEventListener('resize', resize);

// ---- boot
let last = 0;
const loop = now => {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (!paused) S.update(dt * speed / G.MIN_REAL);
  if (S.season() !== season) setSeason(S.season());
  const [vx, vy] = draw(dt);
  updParticles(paused ? 0 : dt, vx, vy);
  hudT += dt; if (hudT > .15) { hud(hudT); hudT = 0; }
  requestAnimationFrame(loop);
};
let hudT = 0;
const start = data => {
  data = data || {};
  setTimeout(() => {
    W = G.makeWorld(1207);
    S = G.makeSim(W, data);
    G.S = S; G.cam = cam;
    S.onField = c => repaintTile(c);
    S.onDay = (newSeason, changed) => { if (changed && S.season() === season) G.paintGround(W, pal); };
    const [X, Y] = G.iso(19.5, 19.5); cam.x = data.cx ?? X; cam.y = data.cy ?? Y;
    resize();
    setSeason(S.season());
    window.claude?.hot?.snapshot?.(() => Object.assign(S.save(), { cx: cam.x, cy: cam.y }));
    $('load').remove();
    requestAnimationFrame(loop);
  }, 30);
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
