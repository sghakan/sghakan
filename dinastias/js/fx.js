'use strict';
// Atmosphere: weather, smoke, birds, butterflies, fireflies, falling leaves, water glints, cloud shadows.
{
const G = window.G, H = G.hash;
const FX = G.fx = { smoke: [], wx: [], fall: [], birds: [], bugs: [], glint: [], windT: 0, millRot: 0 };
G.weather = clk => {
  const s = clk.s, wr = H(clk.day, G.WK, 91);
  return s === 3 ? (wr < .5 ? 'snow' : wr < .85 ? 'cloud' : 'sun') : s === 1 ? (wr < .72 ? 'sun' : wr < .93 ? 'cloud' : 'rain') : s === 0 ? (wr < .55 ? 'sun' : wr < .82 ? 'cloud' : 'rain') : (wr < .42 ? 'sun' : wr < .74 ? 'cloud' : 'rain');
};
G.temp = (clk, wx) => Math.round([14, 24, 13, -3][clk.s] + 5 * Math.sin((clk.minute / 60 - 9) / 24 * Math.PI * 2) + (H(clk.day, G.WK, 92) - .5) * 6 - (wx === 'rain' ? 2 : 0));
const AMB = [[0, [44, 54, 112]], [5, [52, 60, 120]], [6, [150, 118, 140]], [7.2, [238, 206, 178]], [8.5, [255, 255, 255]], [16.8, [255, 250, 240]], [18.3, [244, 176, 128]], [19.4, [126, 104, 152]], [20.6, [50, 58, 118]], [24, [44, 54, 112]]];
const TINT = { sun: [255, 255, 255], cloud: [222, 226, 234], rain: [184, 192, 208], snow: [214, 220, 238] };
G.ambient = (clk, wx) => {
  const hr = clk.minute / 60, s = clk.s, h = G.clamp(hr < 12 ? hr + [0, .8, -.3, -1.1][s] : hr + [0, -.9, .5, 1.8][s], 0, 24);
  let c = [255, 255, 255];
  for (let k = 0; k < AMB.length - 1; k++) if (h >= AMB[k][0] && h <= AMB[k + 1][0]) { const t = (h - AMB[k][0]) / (AMB[k + 1][0] - AMB[k][0]); c = AMB[k][1].map((v, q) => v + (AMB[k + 1][1][q] - v) * t); break; }
  const tn = TINT[wx] || TINT.sun;
  return c.map((v, q) => v * tn[q] / 255 * (s === 3 && q < 2 ? .96 : 1));
};

const CW = 384, CHh = 192;
const pnoise = (x, y, P, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => G.hash(((a % P) + P) % P, ((b % P) + P) % P, s);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const mkCloud = thr => {
  const c = document.createElement('canvas'); c.width = CW; c.height = CHh;
  const x = c.getContext('2d'), im = x.createImageData(CW, CHh), d = im.data;
  for (let y = 0; y < CHh; y++) for (let X = 0; X < CW; X++) {
    const u = X / CW, w = y * 2 / CW;
    const v = pnoise(u * 4, w * 4, 4, 31) * .58 + pnoise(u * 8, w * 8, 8, 32) * .28 + pnoise(u * 16, w * 16, 16, 33) * .14;
    const q = G.clamp((v - thr) / .07, 0, 1), dt = G.dith(X, y), lv = q > dt ? (q > .55 + dt * .45 ? 2 : 1) : 0;
    const col = lv === 2 ? [196, 204, 226] : lv === 1 ? [224, 229, 240] : [255, 255, 255], k = (y * CW + X) * 4;
    d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
};
let CL_SUN = null, CL_OVC = null;
const BUG_COL = [[246, 244, 232], [246, 214, 84], [232, 140, 64], [150, 190, 246], [222, 150, 214]];

FX.chimney = (x, y, warm) => { if (Math.random() < (warm ? .55 : .2)) FX.smoke.push({ x, y, t: 0, life: 3.5 + Math.random() * 2.5, s: Math.random() * 6 }); };
FX.leaf = (x, y, g, c) => { if (FX.fall.length < 70) FX.fall.push({ x, y, g, t: 0, s: Math.random() * 7, c }); };

// st: {vx, vy, bw, bh, season, wx, LUM, LI}
FX.update = (dt, st) => {
  const { vx, vy, bw, bh, season, wx: weather, LUM, LI } = st, day = LUM > 165, wet = weather === 'rain' || weather === 'snow';
  FX.windT += dt; FX.millRot += dt * (weather === 'rain' ? 7 : weather === 'cloud' ? 5 : 3.2);
  for (let k = FX.smoke.length - 1; k >= 0; k--) { const p = FX.smoke[k]; p.t += dt; p.y -= dt * 6.5; p.x += dt * (1.6 + Math.sin(p.t * 1.7 + p.s) * 2.2); if (p.t > p.life) FX.smoke.splice(k, 1); }
  const want = weather === 'snow' ? (bw * bh / 260) | 0 : weather === 'rain' ? (bw * bh / 220) | 0 : 0, W = FX.wx;
  while (W.length < want) W.push({ x: Math.random() * bw, y: Math.random() * bh, z: Math.random() });
  if (W.length > want) W.length = want;
  for (const p of W) {
    if (weather === 'snow') { p.y += dt * (9 + p.z * 12); p.x += dt * (Math.sin(p.y * .05 + p.z * 9) * 6 + 3); }
    else { p.y += dt * (150 + p.z * 60); p.x -= dt * 30; }
    if (p.y > bh) { p.y -= bh + 4; p.x = Math.random() * bw; } if (p.x > bw) p.x -= bw; if (p.x < 0) p.x += bw;
  }
  FX.birdT = (FX.birdT ?? 3) - dt;
  if (FX.birdT < 0 && day && !wet && FX.birds.length < 12) {
    FX.birdT = 9 + Math.random() * 14;
    const dir = Math.random() < .5 ? 1 : -1, n = 3 + ((Math.random() * 4) | 0), x0 = dir > 0 ? vx - 20 : vx + bw + 20, y0 = vy + bh * (.1 + Math.random() * .6), sp = 20 + Math.random() * 8, vy0 = (Math.random() - .5) * 6;
    for (let k = 0; k < n; k++) FX.birds.push({ x: x0 - dir * (Math.ceil(k / 2) * 7), y: y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 4, vx: dir * sp, vy: vy0, ph: Math.random() * 6 });
  }
  for (let k = FX.birds.length - 1; k >= 0; k--) { const b = FX.birds[k]; b.x += b.vx * dt; b.y += (b.vy + Math.sin(b.ph + b.x * .05) * 3) * dt; b.ph += dt; if (b.x < vx - 80 || b.x > vx + bw + 80 || b.y < vy - 80 || b.y > vy + bh + 80) FX.birds.splice(k, 1); }
  const wantB = day && !wet && season < 2 ? 9 : 0, wantF = LI > .45 && !wet && season < 2 ? (season === 1 ? 26 : 10) : 0;
  let nb = 0, nf = 0; for (const b of FX.bugs) b.ff ? nf++ : nb++;
  for (let tries = 0; tries < 3 && (nb < wantB || nf < wantF); tries++) {
    const x = vx + Math.random() * bw, y = vy + Math.random() * bh, [fi, fj] = G.unIso(x, y), t = G.tileAt(Math.floor(fi), Math.floor(fj));
    const ff = nf < wantF && (nb >= wantB || Math.random() < .5);
    if (ff ? (t === G.T.GRASS || t === G.T.FOREST || t === G.T.FIELD) : t === G.T.GRASS) { FX.bugs.push({ ff, x, y, tx: x, ty: y, h: ff ? 4 + Math.random() * 10 : 6 + Math.random() * 5, t: 0, life: 14 + Math.random() * 20, ph: Math.random() * 7, c: BUG_COL[(Math.random() * BUG_COL.length) | 0] }); ff ? nf++ : nb++; }
  }
  for (let k = FX.bugs.length - 1; k >= 0; k--) {
    const b = FX.bugs[k]; b.t += dt;
    if (Math.hypot(b.tx - b.x, b.ty - b.y) < 2) { b.tx = b.x + (Math.random() - .5) * (b.ff ? 30 : 46); b.ty = b.y + (Math.random() - .5) * (b.ff ? 16 : 22); }
    const a = Math.atan2(b.ty - b.y, b.tx - b.x), v = b.ff ? 5 : 12;
    b.x += Math.cos(a) * v * dt + Math.sin(b.t * 7 + b.ph) * dt * (b.ff ? 2 : 6); b.y += Math.sin(a) * v * dt;
    if (b.t > b.life || (b.ff ? !wantF : !wantB) && b.t > 1 || b.x < vx - 40 || b.x > vx + bw + 40 || b.y < vy - 40 || b.y > vy + bh + 40) FX.bugs.splice(k, 1);
  }
  for (let k = FX.fall.length - 1; k >= 0; k--) {
    const f = FX.fall[k]; f.t += dt;
    if (f.y < f.g) { f.y += dt * (7 + Math.sin(f.t * 2 + f.s)); f.x += Math.sin(f.t * 2.6 + f.s) * dt * 9 + dt * 2.5; } else f.land = (f.land || 0) + dt;
    if (f.land > 3 || f.t > 20) FX.fall.splice(k, 1);
  }
  // water glints: sample the screen for water
  if (day && season !== 3) for (let k = 0; k < 10 && FX.glint.length < 40; k++) {
    const x = vx + Math.random() * bw, y = vy + Math.random() * bh, [fi, fj] = G.unIso(x, y);
    if (G.tileAt(Math.floor(fi), Math.floor(fj)) === G.T.WATER && G.tileAt(Math.floor(fi + .5), Math.floor(fj + .5)) === G.T.WATER) FX.glint.push({ x: Math.round(x), y: Math.round(y), t: 0, life: .5 + Math.random() * .6 });
  }
  for (let k = FX.glint.length - 1; k >= 0; k--) { const g = FX.glint[k]; g.t += dt; if (g.t > g.life) FX.glint.splice(k, 1); }
};
FX.drawGround = (bx, vx, vy) => {
  for (const g of FX.glint) {
    const f = g.t / g.life, x = g.x - vx, y = g.y - vy;
    bx.fillStyle = f < .5 ? 'rgba(255,255,255,.9)' : 'rgba(220,240,255,.55)';
    if (f > .3 && f < .65) { bx.fillRect(x - 1, y, 3, 1); bx.fillRect(x, y - 1, 1, 3); } else bx.fillRect(x, y, f < .3 ? 2 : 1, 1);
  }
};
const puff = (bx, x, y, r) => {
  if (r <= 1) bx.fillRect(x, y, 1, 1);
  else if (r === 2) bx.fillRect(x, y, 2, 2);
  else if (r === 3) { bx.fillRect(x - 1, y, 3, 1); bx.fillRect(x, y - 1, 1, 3); }
  else { bx.fillRect(x - 1, y - 2, 3, 5); bx.fillRect(x - 2, y - 1, 5, 3); }
};
FX.drawAir = (bx, vx, vy, bw, bh, season) => {
  for (const p of FX.smoke) {
    const u = p.t / p.life, a = (1 - u) * (u < .08 ? u / .08 : 1) * .62; if (a <= 0) continue;
    bx.globalAlpha = a; bx.fillStyle = u < .25 ? (season === 3 ? '#c4cad8' : '#a9acb4') : (season === 3 ? '#e4e9f2' : '#cfd2d8');
    puff(bx, Math.round(p.x - vx), Math.round(p.y - vy), 1 + Math.min(3, Math.floor(u * 5)));
  }
  bx.globalAlpha = 1;
  for (const f of FX.fall) {
    const x = Math.round(f.x - vx), y = Math.round(f.y - vy); if (x < -2 || y < -2 || x > bw + 2 || y > bh + 2) continue;
    bx.globalAlpha = f.land ? Math.max(0, 1 - f.land / 3) : 1;
    bx.fillStyle = `rgb(${f.c[0]},${f.c[1]},${f.c[2]})`; bx.fillRect(x, y, (f.land || Math.floor(f.t * 3 + f.s) % 2) ? 2 : 1, 1);
  }
  bx.globalAlpha = 1;
  for (const b of FX.bugs) {
    if (b.ff) continue;
    const x = Math.round(b.x - vx), y = Math.round(b.y - vy), hy = Math.round(y - b.h - Math.abs(Math.sin(b.t * 3 + b.ph)) * 3), open = Math.floor(b.t * 9 + b.ph) % 2;
    bx.fillStyle = 'rgba(10,20,10,.25)'; bx.fillRect(x, y, 1, 1);
    bx.fillStyle = `rgb(${b.c[0]},${b.c[1]},${b.c[2]})`;
    if (open) { bx.fillRect(x - 1, hy, 1, 1); bx.fillRect(x + 1, hy, 1, 1); bx.fillRect(x - 1, hy - 1, 1, 1); bx.fillRect(x + 1, hy - 1, 1, 1); } else bx.fillRect(x, hy - 1, 1, 1);
    bx.fillStyle = '#2a2420'; bx.fillRect(x, hy, 1, 1);
  }
  for (const b of FX.birds) {
    const x = Math.round(b.x - vx), y = Math.round(b.y - vy), f = Math.floor(b.ph * 7) % 4, d = b.vx > 0 ? 1 : -1;
    bx.fillStyle = 'rgba(8,16,12,.16)'; bx.fillRect(x + 7, y + 22, 3, 1);
    bx.fillStyle = '#2c2a30'; bx.fillRect(x, y, 2, 1); bx.fillRect(x + (d > 0 ? 2 : -1), y - 1, 1, 1);
    const wy = f === 0 ? -2 : f === 1 || f === 3 ? -1 : 1;
    bx.fillRect(x - 1, y + Math.sign(wy), 1, 1); bx.fillRect(x + 2, y + Math.sign(wy), 1, 1);
    if (wy === -2) { bx.fillRect(x - 2, y - 2, 1, 1); bx.fillRect(x + 3, y - 2, 1, 1); } else if (wy === -1) { bx.fillRect(x - 2, y - 1, 1, 1); bx.fillRect(x + 3, y - 1, 1, 1); }
  }
};
FX.clouds = (lx, vx, vy, bw, bh, weather, a) => {
  if (!CL_SUN) { CL_SUN = mkCloud(.6); CL_OVC = mkCloud(.5); }
  const cm = weather === 'cloud' ? CL_OVC : CL_SUN, ox = (((vx + FX.windT * 5) % CW) + CW) % CW, oy = (((vy + FX.windT * 1.6) % CHh) + CHh) % CHh;
  lx.globalCompositeOperation = 'multiply'; lx.globalAlpha = a;
  for (let y = -oy; y < bh; y += CHh) for (let x = -ox; x < bw; x += CW) lx.drawImage(cm, Math.round(x), Math.round(y));
  lx.globalAlpha = 1;
};
FX.drawNight = (bx, vx, vy, bw, bh, LI, lum, weather) => {
  if (LI > .3) for (const b of FX.bugs) {
    if (!b.ff) continue;
    const a = Math.max(0, Math.sin(b.t * 1.7 + b.ph)) ** 2 * Math.min(1, b.t, b.life - b.t) * LI; if (a < .05) continue;
    const x = Math.round(b.x - vx), y = Math.round(b.y - vy - b.h);
    bx.globalAlpha = a * .35; bx.fillStyle = '#b8e060'; bx.fillRect(x - 1, y, 3, 1); bx.fillRect(x, y - 1, 1, 3);
    bx.globalAlpha = a; bx.fillStyle = '#f2ffb0'; bx.fillRect(x, y, 1, 1);
  }
  bx.globalAlpha = 1;
  const night = lum < 140;
  for (const p of FX.wx) {
    if (weather === 'snow') { bx.fillStyle = night ? (p.z > .6 ? '#b7c0f0' : '#8f98d6') : (p.z > .6 ? '#ffffff' : '#dfe6f2'); bx.fillRect(p.x | 0, p.y | 0, p.z > .85 ? 2 : 1, p.z > .85 ? 2 : 1); }
    else { bx.fillStyle = night ? 'rgba(140,160,210,.5)' : 'rgba(200,215,235,.55)'; bx.fillRect(p.x | 0, p.y | 0, 1, 3); }
  }
};
}
