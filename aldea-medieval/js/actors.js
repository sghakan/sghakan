'use strict';
{
const G = window.G, hx = G.hx;
const dk = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const SK = ['#f1c9a5', '#e0ac85', '#c68a64', '#a86d4c'].map(hx);
const HR = ['#2b1d14', '#4a2f1d', '#7a4a26', '#b07a3a', '#d8b46a', '#1d1a18', '#8e8a86'].map(hx);
const SH = ['#3f6aa0', '#a84a3a', '#d9d2bf', '#5f7f3a', '#8a5a9a', '#c9a44a', '#7a5a3a', '#3d4f6e', '#b86a3a', '#e6e0cf'].map(hx);
const PA = ['#3a2f28', '#4a4a52', '#5c4630', '#2e3a4e', '#6b5a44'].map(hx);
const pick = (a, r) => a[Math.floor(r() * a.length)];
G.mkLook = (r, job) => {
  const fem = job !== 'guard' && r() < .42;
  return {
    fem, skin: pick(SK, r), hair: pick(HR, r), pants: pick(PA, r),
    shirt: job === 'guard' ? hx(r() < .5 ? '#9c3a30' : '#3c5a8c') : pick(SH, r),
    hat: job === 'guard' ? 'helm' : job === 'farmer' && r() < .65 ? 'straw' : r() < .14 ? 'hood' : null,
    tool: job === 'woodcutter' ? 'axe' : job === 'builder' ? 'hammer' : job === 'guard' ? 'spear' : 'hoe'
  };
};
const WOOD = [120, 84, 48], IRON = [168, 172, 176];
G.mkPerson = (L, pose, fr) => G.spr(15, 18, P => {
  G.ell(P, 7, 16, 3.6, 1.2, [0, 0, 0], 75);
  const bend = pose === 'work' && fr === 1 ? 1 : 0, bx = 5 + bend, hy = 3 + bend, sy0 = hy + 4;
  const shoe = [42, 30, 22], legTop = L.fem ? 14 : 12;
  if ((pose === 'walk' || pose === 'carry') && fr % 2) {
    for (let y = legTop; y <= 15; y++) { const t = (y - legTop) / Math.max(1, 15 - legTop); P(Math.round(6 - t * 1.6), y, dk(L.pants, .7)); P(Math.round(7 + t * 1.6), y, L.pants); }
    P(4, 15, shoe); P(9, 15, shoe);
  } else {
    for (let y = legTop; y <= 15; y++) { P(6, y, dk(L.pants, .7)); P(7, y, L.pants); }
    P(6, 15, shoe); P(7, 15, shoe); P(8, 15, shoe);
  }
  const sh = L.shirt;
  for (let y = sy0; y <= sy0 + 4; y++) for (let x = bx; x <= bx + 3; x++) P(x, y, x === bx + 3 ? dk(sh, .7) : x === bx ? dk(sh, .88) : sh);
  if (L.fem) for (let y = sy0 + 3; y <= 14; y++) { const ww = y > sy0 + 5 ? 1 : 0; for (let x = bx - ww; x <= bx + 3 + ww; x++) P(x, y, x >= bx + 3 ? dk(sh, .62) : dk(sh, .82)); }
  else P(bx + 1, sy0 + 3, dk(L.pants, .55)), P(bx + 2, sy0 + 3, dk(L.pants, .55));
  // head
  for (let y = hy; y <= hy + 3; y++) for (let x = bx; x <= bx + 3; x++) P(x, y, L.skin);
  P(bx + 3, hy + 3, dk(L.skin, .85)); P(bx + 3, hy + 1, [36, 24, 20]);
  const hair = L.hat === 'hood' ? dk(sh, .65) : L.hair;
  for (let x = bx; x <= bx + 3; x++) P(x, hy, hair);
  P(bx, hy + 1, hair); P(bx, hy + 2, hair); P(bx + 1, hy, hair);
  if (L.fem || L.hat === 'hood') { P(bx, hy + 3, hair); P(bx - 1, hy + 2, hair); P(bx - 1, hy + 3, dk(hair, .8)); if (L.fem) P(bx - 1, hy + 4, dk(hair, .8)); }
  if (L.hat === 'straw') { for (let x = bx - 1; x <= bx + 4; x++) P(x, hy, [218, 188, 104]); for (let x = bx; x <= bx + 3; x++) P(x, hy - 1, [186, 156, 78]); }
  if (L.hat === 'helm') { for (let x = bx - 1; x <= bx + 3; x++) P(x, hy, [104, 108, 114]); for (let x = bx; x <= bx + 3; x++) P(x, hy - 1, [164, 168, 174]); P(bx, hy + 1, [124, 128, 134]); }
  // arm + tools
  const hand = (x, y) => P(x, y, L.skin);
  if (pose === 'carry') {
    for (let x = bx - 3; x <= bx + 6; x++) { P(x, sy0 - 1, [150, 104, 60]); P(x, sy0, [108, 72, 40]); }
    P(bx + 6, sy0 - 1, [210, 170, 112]); P(bx + 6, sy0, [180, 138, 86]);
    hand(bx + 2, sy0 + 1);
  } else if (pose === 'work') {
    const up = fr === 0, T = L.tool;
    if (T === 'hoe') {
      if (up) { G.line(P, bx + 3, sy0 + 2, bx + 6, sy0 - 3, WOOD); P(bx + 7, sy0 - 3, IRON); P(bx + 7, sy0 - 2, IRON); hand(bx + 3, sy0 + 2); }
      else { G.line(P, bx + 3, sy0 + 3, bx + 7, 14, WOOD); P(bx + 8, 15, IRON); P(bx + 7, 15, IRON); hand(bx + 3, sy0 + 3); }
    } else if (T === 'axe') {
      if (up) { G.line(P, bx + 2, sy0 + 1, bx + 4, sy0 - 4, WOOD); P(bx + 4, sy0 - 4, IRON); P(bx + 5, sy0 - 4, IRON); P(bx + 5, sy0 - 3, IRON); hand(bx + 2, sy0 + 1); }
      else { G.line(P, bx + 3, sy0 + 3, bx + 7, sy0 + 4, WOOD); P(bx + 8, sy0 + 3, IRON); P(bx + 8, sy0 + 4, IRON); P(bx + 8, sy0 + 5, IRON); hand(bx + 3, sy0 + 3); }
    } else {
      if (up) { G.line(P, bx + 3, sy0 + 2, bx + 4, sy0 - 1, WOOD); P(bx + 3, sy0 - 2, IRON); P(bx + 4, sy0 - 2, IRON); P(bx + 5, sy0 - 2, IRON); hand(bx + 3, sy0 + 2); }
      else { G.line(P, bx + 3, sy0 + 3, bx + 6, sy0 + 5, WOOD); P(bx + 7, sy0 + 4, IRON); P(bx + 7, sy0 + 5, IRON); P(bx + 7, sy0 + 6, IRON); hand(bx + 3, sy0 + 3); }
    }
  } else {
    const sw = pose === 'walk' && fr % 2;
    P(bx + 1, sy0 + 1, dk(sh, .78)); P(bx + 1 + (sw ? 1 : 0), sy0 + 2, dk(sh, .78)); hand(bx + 1 + (sw ? 1 : 0), sy0 + 3 + (sw ? 0 : 1));
  }
  if (L.tool === 'spear') { G.line(P, 11, 0, 11, 15, WOOD); P(11, 0, IRON); P(11, 1, IRON); hand(10, sy0 + 2); }
});

G.mkCow = (L, fr, graze) => G.spr(19, 14, P => {
  G.ell(P, 9, 12.5, 6.5, 1.6, [0, 0, 0], 80);
  const c1 = L.c1, c2 = L.c2, leg = dk(c1, .6);
  const lo = fr ? 1 : 0;
  for (const [x, o] of [[4, lo], [5, -lo], [11, -lo], [12, lo]]) { P(x + o, 10, leg); P(x + o, 11, dk(leg, .7)); }
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 13; x++) {
    if ((y === 5 || y === 9) && (x === 3 || x === 13)) continue;
    let c = G.vnoise(x / 2.5, y / 2, L.seed) > .58 ? c2 : c1;
    P(x, y, y === 5 ? dk(c, 1.08) : y >= 8 ? dk(c, .78) : c);
  }
  P(2, 5, dk(c1, .6)); P(2, 6, dk(c1, .6)); P(2, 7, [40, 30, 24]);
  const hy = graze ? 8 : 4;
  for (let y = hy; y <= hy + 3; y++) for (let x = 13; x <= 15; x++) P(x, y, y === hy ? dk(c1, 1.05) : c1);
  P(16, hy + 2, [212, 156, 146]); P(16, hy + 3, [190, 130, 120]); P(15, hy + 1, [30, 24, 20]);
  P(13, hy - 1, [232, 222, 200]); P(14, hy - 1, dk(c1, .7));
});

G.mkDeer = (fr, graze, stag) => G.spr(17, 16, P => {
  G.ell(P, 8.5, 14.5, 5, 1.3, [0, 0, 0], 75);
  const c = [150, 100, 56], cd = [112, 72, 40], cl = [206, 172, 128], lo = fr ? 1 : 0;
  for (const [x, o] of [[5, lo], [6, -lo], [10, -lo], [11, lo]]) for (let y = 10; y <= 13; y++) P(x + (y > 11 ? o : 0), y, cd);
  for (let y = 7; y <= 9; y++) for (let x = 4; x <= 11; x++) P(x, y, y === 9 ? cl : y === 7 ? dk(c, 1.1) : c);
  P(3, 7, [240, 236, 226]); P(3, 8, [240, 236, 226]);
  if (graze) { for (let y = 8; y <= 11; y++) P(12, y, c); P(13, 11, c); P(14, 11, cd); P(12, 7, cd); }
  else {
    for (let y = 4; y <= 7; y++) { P(11, y, c); P(12, y, cd); }
    P(12, 3, c); P(13, 3, c); P(14, 4, cd); P(13, 4, c); P(12, 2, cd); P(13, 3, [30, 22, 16]);
    if (stag) { P(11, 1, [196, 170, 130]); P(11, 0, [196, 170, 130]); P(12, 0, [196, 170, 130]); P(10, 0, [196, 170, 130]); }
  }
});

G.mkHen = fr => G.spr(6, 6, P => {
  P(1, 5, [0, 0, 0], 60); P(2, 5, [0, 0, 0], 60); P(3, 5, [0, 0, 0], 60);
  for (const [x, y] of [[1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3]]) P(x, y, y === 3 ? [208, 202, 188] : [240, 236, 224]);
  P(4, 1 + fr, [240, 236, 224]); P(4, fr, [200, 50, 40]); P(5, 1 + fr, [230, 170, 50]);
  P(2, 4, [210, 160, 60]); P(3, 4, [210, 160, 60]);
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
