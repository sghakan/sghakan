'use strict';
{
const G = window.G, hx = G.hx;
const dk = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const SK = ['#f1c9a5', '#e0ac85', '#c68a64', '#a86d4c'].map(hx);
const HR = ['#2b1d14', '#4a2f1d', '#7a4a26', '#b07a3a', '#d8b46a', '#1d1a18', '#8e8a86'].map(hx);
const SH = ['#3f6aa0', '#a84a3a', '#d9d2bf', '#5f7f3a', '#8a5a9a', '#c9a44a', '#7a5a3a', '#3d4f6e', '#b86a3a', '#e6e0cf'].map(hx);
const PA = ['#3a2f28', '#4a4a52', '#5c4630', '#2e3a4e', '#6b5a44'].map(hx);
const pick = (a, r) => a[Math.floor(r() * a.length)], H = G.hash;
G.mkLook = (r, job) => {
  const fem = job !== 'guard' && r() < .42;
  return {
    fem, skin: pick(SK, r), hair: pick(HR, r), pants: pick(PA, r),
    shirt: job === 'guard' ? hx(r() < .5 ? '#9c3a30' : '#3c5a8c') : pick(SH, r),
    hat: job === 'guard' ? 'helm' : job === 'farmer' && r() < .6 ? 'straw' : fem && r() < .3 ? 'coif' : r() < .14 ? 'hood' : r() < .18 ? 'cap' : null,
    capc: pick(SH, r), beard: r() < .35, apron: r() < .6,
    tool: job === 'woodcutter' ? 'axe' : job === 'builder' ? 'hammer' : job === 'guard' ? 'spear' : 'hoe'
  };
};
const WOOD = [128, 90, 52], WOODD = [92, 62, 36], IRON = [178, 182, 188], IROND = [110, 114, 122];
G.mkPerson = (L, pose, fr) => G.spr(15, 18, P => {
  G.ell(P, 7, 16, 3.8, 1.25, [0, 0, 0], 80);
  const walk = pose === 'walk' || pose === 'carry', pass = walk && fr % 2 === 1, bob = pass ? -1 : 0;
  const bend = pose === 'work' && fr === 1 ? 1 : 0, bx = 5 + bend, hy = 3 + bend + bob, sy0 = hy + 4;
  const sh = L.shirt, pa = L.pants, paD = dk(pa, .68), shoe = [40, 28, 20], toe = [70, 50, 34];
  const legTop = L.fem ? 14 : sy0 + 5;
  const leg = (x0, x1, col) => { for (let y = legTop; y <= 14; y++) { const t = (y - legTop) / Math.max(1, 14 - legTop); P(Math.round(x0 + (x1 - x0) * t), y, col); } };
  if (walk && !pass) {
    const swap = fr === 2;
    leg(6, 5, swap ? pa : paD); leg(7, 8, swap ? paD : pa);
    P(4, 15, shoe); P(5, 15, shoe); P(8, 15, shoe); P(9, 15, toe);
  } else {
    const wide = pose === 'work' ? 1 : 0;
    leg(6 - wide, 6 - wide, paD); leg(7 + wide, 7 + wide, pa);
    P(6 - wide, 15, shoe); P(7 + wide, 15, shoe); P(8 + wide, 15, toe);
  }
  for (let y = sy0; y <= sy0 + 4; y++) for (let x = bx; x <= bx + 3; x++)
    P(x, y, dk(sh, (x === bx ? 1.12 : x === bx + 3 ? .7 : 1) * (y === sy0 + 4 ? .86 : 1)));
  P(bx + 2, sy0, dk(L.skin, .8));
  if (L.tool === 'spear') { for (let y = sy0; y <= sy0 + 4; y++) { P(bx, y, IROND); } P(bx + 2, sy0 + 2, [220, 190, 80]); }
  if (L.fem) {
    for (let y = sy0 + 4; y <= 14; y++) { const ww = y > sy0 + 6 ? 1 : 0; for (let x = bx - ww; x <= bx + 3 + ww; x++) P(x, y, dk(sh, (x >= bx + 3 ? .62 : .84) * (y === 14 ? .8 : 1))); }
    if (L.apron) for (let y = sy0 + 2; y <= 13; y++) for (let x = bx + 2; x <= bx + 3 + (y > sy0 + 6 ? 1 : 0); x++) P(x, y, x >= bx + 3 ? [196, 186, 162] : [232, 224, 202]);
  } else if (L.tool !== 'spear') {
    for (let x = bx; x <= bx + 3; x++) P(x, sy0 + 3, dk(L.pants, .5));
    P(bx + 2, sy0 + 3, [204, 172, 84]);
  }
  // head
  for (let y = hy; y <= hy + 3; y++) for (let x = bx; x <= bx + 3; x++) P(x, y, L.skin);
  P(bx + 1, hy + 3, dk(L.skin, .86)); P(bx + 2, hy + 3, dk(L.skin, .86)); P(bx + 3, hy + 3, dk(L.skin, .8));
  P(bx + 3, hy + 1, [34, 24, 20]); P(bx + 2, hy + 2, dk(L.skin, 1.06));
  const hair = L.hat === 'hood' ? dk(sh, .62) : L.hat === 'coif' ? [234, 228, 214] : L.hair;
  for (let x = bx; x <= bx + 3; x++) P(x, hy, hair);
  P(bx, hy + 1, hair); P(bx, hy + 2, dk(hair, .85)); P(bx + 1, hy, dk(hair, 1.3)); P(bx + 1, hy + 1, hair);
  if (L.beard && !L.fem) { P(bx + 2, hy + 3, L.hair); P(bx + 3, hy + 3, L.hair); P(bx + 1, hy + 3, dk(L.hair, .8)); }
  if (L.fem || L.hat === 'hood' || L.hat === 'coif') { P(bx, hy + 3, hair); P(bx - 1, hy + 1, dk(hair, .9)); P(bx - 1, hy + 2, hair); P(bx - 1, hy + 3, dk(hair, .8)); if (L.fem && L.hat !== 'coif') P(bx - 1, hy + 4, dk(hair, .7)); }
  if (L.hat === 'straw') { for (let x = bx - 1; x <= bx + 4; x++) P(x, hy, x === bx + 4 ? [190, 160, 84] : [226, 196, 112]); for (let x = bx; x <= bx + 3; x++) { P(x, hy - 1, [196, 166, 86]); } P(bx + 1, hy - 1, [130, 60, 40]); P(bx + 2, hy - 1, [130, 60, 40]); P(bx, hy - 2, [210, 180, 96]); P(bx + 1, hy - 2, [210, 180, 96]); P(bx + 2, hy - 2, [196, 166, 86]); }
  if (L.hat === 'cap') { for (let x = bx - 1; x <= bx + 3; x++) P(x, hy, L.capc); for (let x = bx; x <= bx + 2; x++) P(x, hy - 1, dk(L.capc, 1.15)); }
  if (L.hat === 'helm') { for (let x = bx - 1; x <= bx + 3; x++) P(x, hy, IROND); for (let x = bx; x <= bx + 3; x++) P(x, hy - 1, IRON); P(bx + 1, hy - 1, [220, 224, 230]); P(bx, hy + 1, IROND); P(bx + 3, hy + 2, IROND); }
  // arms & tools
  const hand = (x, y) => P(x, y, L.skin), slv = dk(sh, L.tool === 'spear' ? .6 : .82);
  if (pose === 'carry') {
    for (let x = bx - 3; x <= bx + 6; x++) { P(x, sy0 - 1, [154, 108, 62]); P(x, sy0, [112, 76, 42]); if (H(x, 0, 3) < .3) P(x, sy0 - 1, [128, 88, 50]); }
    P(bx + 6, sy0 - 1, [222, 184, 124]); P(bx + 6, sy0, [190, 146, 90]); P(bx + 7, sy0 - 1, [150, 108, 64]); P(bx + 7, sy0, [128, 88, 50]);
    P(bx + 1, sy0 + 1, slv); hand(bx + 2, sy0);
  } else if (pose === 'work') {
    const up = fr === 0, T = L.tool;
    const tool = (x0, y0, x1, y1) => { G.line(P, x0, y0, x1, y1, WOOD); };
    if (T === 'hoe') {
      if (up) { tool(bx + 3, sy0 + 2, bx + 6, sy0 - 3); P(bx + 7, sy0 - 3, IRON); P(bx + 7, sy0 - 2, IROND); P(bx + 2, sy0 + 1, slv); hand(bx + 3, sy0 + 2); }
      else { tool(bx + 3, sy0 + 3, bx + 7, 14); P(bx + 8, 15, IRON); P(bx + 7, 15, IROND); P(bx + 2, sy0 + 2, slv); hand(bx + 3, sy0 + 3); }
    } else if (T === 'axe') {
      if (up) { tool(bx + 2, sy0 + 1, bx + 4, sy0 - 4); P(bx + 4, sy0 - 4, IRON); P(bx + 5, sy0 - 4, IRON); P(bx + 5, sy0 - 3, IROND); P(bx + 1, sy0 + 1, slv); hand(bx + 2, sy0 + 1); }
      else { tool(bx + 3, sy0 + 3, bx + 7, sy0 + 4); P(bx + 8, sy0 + 3, IRON); P(bx + 8, sy0 + 4, IRON); P(bx + 8, sy0 + 5, IROND); P(bx + 2, sy0 + 2, slv); hand(bx + 3, sy0 + 3); }
    } else {
      if (up) { tool(bx + 3, sy0 + 2, bx + 4, sy0 - 1); P(bx + 3, sy0 - 2, IROND); P(bx + 4, sy0 - 2, IRON); P(bx + 5, sy0 - 2, IRON); P(bx + 2, sy0 + 1, slv); hand(bx + 3, sy0 + 2); }
      else { tool(bx + 3, sy0 + 3, bx + 6, sy0 + 5); P(bx + 7, sy0 + 4, IRON); P(bx + 7, sy0 + 5, IRON); P(bx + 7, sy0 + 6, IROND); P(bx + 2, sy0 + 2, slv); hand(bx + 3, sy0 + 3); }
    }
  } else {
    const sw = walk ? (fr === 0 ? 1 : fr === 2 ? -1 : 0) : 0;
    P(bx + 1, sy0 + 1, slv); P(bx + 1 + (sw > 0 ? 1 : sw < 0 ? -1 : 0), sy0 + 2, slv);
    hand(bx + 1 + sw * 2 - (sw > 0 ? 0 : 0), sy0 + 3 + (sw ? 0 : 1));
  }
  if (L.tool === 'spear') { G.line(P, 11, 0, 11, 15, WOODD); P(11, 0, IRON); P(11, 1, IRON); P(10, 1, IROND); P(12, 1, IROND); hand(10, sy0 + 2); }
});

G.mkCow = (L, fr, graze) => G.spr(20, 15, P => {
  G.ell(P, 9.5, 13.5, 7, 1.7, [0, 0, 0], 85);
  const c1 = L.c1, c2 = L.c2, lo = fr ? 1 : 0;
  for (const [x, o, back] of [[4, lo, 1], [5, -lo, 0], [11, -lo, 1], [12, lo, 0]]) {
    const col = dk(c1, back ? .55 : .75); P(x + o, 10, col); P(x + o, 11, col); P(x + o, 12, [36, 28, 22]);
  }
  for (let y = 5; y <= 10; y++) for (let x = 3; x <= 13; x++) {
    if ((y === 5 || y === 10) && (x === 3 || x === 13)) continue;
    const c = G.vnoise(x / 2.5, y / 2, L.seed) > .58 ? c2 : c1;
    P(x, y, dk(c, y === 5 ? 1.1 : y >= 9 ? .74 : x === 3 ? .9 : 1));
  }
  if (!L.bull) { P(9, 11, [222, 160, 156]); P(10, 11, [200, 140, 136]); }
  P(2, 5, dk(c1, .6)); P(2, 6, dk(c1, .6)); P(2, 7, dk(c1, .6)); P(2, 8, [40, 30, 24]); P(1, 9, [40, 30, 24]);
  const hy = graze ? 9 : 4;
  for (let y = hy; y <= hy + 3; y++) for (let x = 13; x <= 15; x++) P(x, y, dk(c1, y === hy ? 1.08 : x === 15 ? .9 : 1));
  P(16, hy + 2, [216, 160, 150]); P(16, hy + 3, [192, 132, 122]); P(16, hy + 1, dk(c1, .9)); P(15, hy + 1, [26, 20, 18]);
  P(13, hy - 1, [236, 226, 206]); P(12, hy - 1, [210, 200, 180]); P(15, hy - 1, [236, 226, 206]); P(12, hy, dk(c1, .7));
});

G.mkSheep = (fr, graze, seed) => G.spr(17, 13, P => {
  G.ell(P, 8.5, 11.5, 6, 1.5, [0, 0, 0], 85);
  const lo = fr ? 1 : 0, lg = [52, 44, 40];
  for (const [x, o] of [[5, lo], [6, -lo], [10, -lo], [11, lo]]) { P(x + o, 9, lg); P(x + o, 10, lg); }
  for (let y = 3; y <= 9; y++) for (let x = 2; x <= 13; x++) {
    const dx = (x + .5 - 7.5) / 5.6, dy = (y + .5 - 6) / 3.4;
    if (dx * dx + dy * dy > 1 + (H(x, y, seed) - .5) * .5) continue;
    const bump = ((x + (y % 2) * 2) % 3 === 0 && y % 2 === 0) ? -.16 : 0;
    const l = .78 - dx * .14 - dy * .2 + bump + (H(x, y, seed + 1) - .5) * .1;
    P(x, y, l > .78 ? [244, 240, 228] : l > .62 ? [222, 216, 200] : l > .48 ? [190, 182, 166] : [156, 148, 134]);
  }
  const hy = graze ? 7 : 3;
  for (let y = hy; y <= hy + 2; y++) for (let x = 13; x <= 15; x++) P(x, y, x === 15 && y === hy ? null : [58, 50, 46]);
  P(14, hy, [74, 66, 60]); P(15, hy + 1, [30, 24, 22]); P(12, hy, [44, 38, 34]); P(14, hy + 1, [230, 230, 220]);
});

G.mkDeer = (fr, graze, stag) => G.spr(17, 16, P => {
  G.ell(P, 8.5, 14.5, 5.2, 1.3, [0, 0, 0], 80);
  const c = [156, 102, 58], cd = [112, 72, 40], cl = [210, 178, 136], lo = fr ? 1 : 0;
  for (const [x, o] of [[5, lo], [6, -lo], [10, -lo], [11, lo]]) { for (let y = 10; y <= 12; y++) P(x + (y > 11 ? o : 0), y, cd); P(x + o, 13, [44, 32, 24]); }
  for (let y = 7; y <= 9; y++) for (let x = 4; x <= 11; x++) P(x, y, y === 9 ? cl : y === 7 ? dk(c, 1.12) : x > 9 ? dk(c, .9) : c);
  for (const x of [6, 8]) if (fr === 0) P(x, 8, dk(c, 1.2));
  P(3, 7, [244, 240, 230]); P(3, 8, [244, 240, 230]); P(4, 7, [244, 240, 230]);
  if (graze) { for (let y = 8; y <= 11; y++) P(12, y, c); P(13, 11, c); P(14, 11, cd); P(12, 7, cd); P(13, 10, [30, 22, 16]); }
  else {
    for (let y = 4; y <= 7; y++) { P(11, y, c); P(12, y, cd); }
    P(12, 3, c); P(13, 3, c); P(14, 4, cd); P(13, 4, cl); P(11, 2, cd); P(13, 3, [30, 22, 16]);
    if (stag) for (const [x, y] of [[11, 1], [11, 0], [10, -0], [12, 0], [9, 1], [13, 1]]) P(x, y, [206, 182, 140]);
  }
});

G.mkHen = fr => G.spr(7, 7, P => {
  P(1, 6, [0, 0, 0], 70); P(2, 6, [0, 0, 0], 70); P(3, 6, [0, 0, 0], 70); P(4, 6, [0, 0, 0], 70);
  for (const [x, y] of [[1, 3], [2, 3], [3, 3], [1, 4], [2, 4], [3, 4], [4, 4], [0, 2]]) P(x, y, y === 4 ? [206, 198, 182] : [244, 240, 230]);
  P(2, 3, [222, 216, 202]);
  P(4, 2 + fr, [244, 240, 230]); P(4, 1 + fr, [204, 46, 40]); P(5, 2 + fr, [232, 172, 52]); P(4, 3, [244, 240, 230]);
  P(2, 5, [214, 162, 58]); P(3, 5, [214, 162, 58]);
});

// HUD icons as small pixel art images
G.icons = p => {
  const I = {}, s = (w, h, f) => G.spr(w, h, f).toDataURL();
  I.cal = s(12, 12, P => {
    for (let y = 1; y < 12; y++) for (let x = 0; x < 12; x++) {
      const edge = x === 0 || x === 11 || y === 11;
      P(x, y, edge ? [110, 92, 74] : y < 4 ? [178, 74, 58] : [236, 226, 204]);
    }
    for (const x of [3, 8]) { P(x, 0, [70, 60, 52]); P(x, 1, [70, 60, 52]); }
    for (const y of [5, 7, 9]) for (const x of [2, 4, 6, 8]) if (!(y === 9 && x > 4)) P(x, y, [150, 126, 104]);
  });
  const sun = (P, cx, cy, r) => {
    G.ell(P, cx, cy, r, r, [248, 196, 60]); G.ell(P, cx - .5, cy - .5, r - 1.3, r - 1.3, [255, 226, 110]);
    for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; P(cx + Math.cos(t) * (r + 2) - .5, cy + Math.sin(t) * (r + 2) - .5, [240, 170, 50]); }
  };
  I.sun = s(13, 13, P => sun(P, 6.5, 6.5, 3.5));
  const cloud = (P, dark) => {
    const c = dark ? [150, 160, 176] : [222, 228, 236], c2 = dark ? [112, 120, 136] : [176, 186, 200];
    G.ell(P, 5, 6, 3.4, 3); G.ell(P, 5, 6, 3.4, 3, c); G.ell(P, 9, 5, 3.6, 3.4, c); G.ell(P, 7, 7.5, 5.6, 2.2, c);
    for (let x = 2; x <= 12; x++) P(x, 9, c2);
  };
  I.cloud = s(14, 13, P => { sun(P, 4, 4, 2.5); cloud(P, false); });
  I.moon = s(12, 12, P => { for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const a = Math.hypot(x + .5 - 6, y + .5 - 6), b = Math.hypot(x + .5 - 8.5, y + .5 - 4.5); if (a < 5 && b > 4) P(x, y, a > 4 || b < 5 ? [214, 206, 160] : [246, 238, 196]); } });
  I.rain = s(14, 14, P => { cloud(P, true); for (const x of [4, 7, 10]) { P(x, 11, [120, 170, 230]); P(x - 1, 12, [120, 170, 230]); } });
  I.snow = s(14, 14, P => { cloud(P, false); for (const [x, y] of [[4, 11], [7, 13], [10, 11], [9, 13]]) P(x, y, [255, 255, 255]); });
  I.s0 = s(12, 13, P => {
    G.line(P, 6, 7, 6, 12, [90, 150, 70]); P(7, 10, [90, 150, 70]); P(8, 9, [110, 170, 80]);
    for (const [x, y] of [[6, 2.5], [3.5, 4.5], [8.5, 4.5], [4.5, 7], [7.5, 7]]) G.ell(P, x, y, 2, 2, [232, 128, 166]);
    G.ell(P, 6, 5, 1.6, 1.6, [250, 214, 90]);
  });
  I.s1 = s(12, 13, P => {
    for (const x of [3, 6, 9]) { G.line(P, x, 5, x, 12, [176, 140, 50]); for (let y = 1; y < 6; y++) { P(x - 1, y, [226, 190, 80]); P(x, y, [244, 214, 110]); } }
  });
  I.s2 = s(12, 13, P => {
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const u = (x - y) / 1.414, v = (x + y - 11) / 1.414;
      if ((u * u) / 4 + (v * v) / 30 <= 1) P(x, y, u < 0 ? [222, 110, 40] : [196, 80, 30]);
    }
    G.line(P, 2, 10, 9, 3, [140, 60, 24]); P(1, 11, [110, 70, 40]);
  });
  I.s3 = s(12, 14, P => {
    for (let k = 0; k < 3; k++) for (let y = 0; y < 4; y++) {
      const yy = 1 + k * 3 + y, hw = 1 + y + k;
      for (let x = 6 - hw; x <= 6 + hw - 1; x++) P(x, yy, y === 0 || (x < 6 && y === 1) ? [236, 242, 250] : [40, 96, 66]);
    }
    P(5, 13, [96, 64, 40]); P(6, 13, [96, 64, 40]);
  });
  I.pop = s(16, 14, P => {
    const fig = (x0, shirt, hair) => {
      for (let y = 1; y <= 4; y++) for (let x = x0; x < x0 + 4; x++) P(x, y, y === 1 || x === x0 ? hair : [232, 190, 150]);
      for (let y = 5; y <= 10; y++) for (let x = x0; x < x0 + 4; x++) P(x, y, x === x0 + 3 ? dk(shirt, .7) : shirt);
      for (let y = 11; y <= 13; y++) { P(x0 + 1, y, [60, 48, 40]); P(x0 + 2, y, [80, 64, 52]); }
    };
    fig(2, [170, 74, 58], [60, 40, 28]); fig(9, [70, 106, 160], [180, 130, 60]);
  });
  I.food = s(16, 13, P => {
    for (const [x, y, c] of [[4, 3, [200, 50, 40]], [8, 2, [220, 70, 44]], [11, 4, [180, 40, 34]], [6, 5, [214, 150, 60]]]) { G.ell(P, x, y + 1, 2.2, 2.2, c); P(x - 1, y, [255, 200, 180]); }
    for (let y = 6; y < 13; y++) for (let x = 1 + (y - 6) * .4; x < 15 - (y - 6) * .4; x++) P(x, y, (x + y) % 3 === 0 ? [120, 78, 36] : y % 2 ? [176, 122, 58] : [150, 100, 46]);
  });
  I.wood = s(16, 13, P => {
    for (let r = 0; r < 4; r++) for (let x = 1 + r; x < 15 - r; x++) for (let y = 0; y < 2; y++) {
      const yy = 11 - r * 3 + y;
      P(x, yy, y === 0 ? [226, 196, 128] : [176, 140, 80]);
    }
    for (let r = 0; r < 4; r++) { P(1 + r, 11 - r * 3, [140, 100, 56]); P(14 - r, 12 - r * 3, [120, 84, 44]); }
  });
  return I;
};
}
