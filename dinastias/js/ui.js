'use strict';
// Interface: HUD, bottom bar, building and villager cards, build menu, placement, caravans,
// founding a dynasty, ranking, chronicle, toasts and the weekly wipe.
{
const G = window.G, BT = G.BT, $ = id => document.getElementById(id);
const U = G.ui = {};
const GM = () => G.game;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SEASON = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
const fmtT = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return s + ' s';
  const m = Math.ceil(s / 60); if (m < 60) return m + ' min';
  const h = Math.floor(m / 60); if (h < 24) return h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
  return Math.floor(h / 24) + ' d' + (h % 24 ? ' ' + (h % 24) + ' h' : '');
};
const ago = t => { const ms = Date.now() - t; return ms < 60000 ? 'ahora' : 'hace ' + fmtT(ms); };
const n0 = v => Math.floor(v).toLocaleString('es');
const sgn = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v));

// ---- extra pixel icons
let IC = {};
const mkIcons = p => {
  const I = G.icons(p), s = (w, h, f) => G.spr(w, h, f).toDataURL();
  I.stone = s(16, 13, P => {
    const st = (cx, cy, rx, ry, c) => { G.ell(P, cx, cy, rx, ry, c.map(v => v * .7)); G.ell(P, cx - .4, cy - .5, rx - .8, ry - .8, c); P(Math.round(cx - rx * .4), Math.round(cy - ry * .5), c.map(v => Math.min(255, v * 1.25))); };
    st(5, 8.5, 4, 3.2, [150, 146, 140]); st(11, 9, 4, 3, [128, 124, 120]); st(8, 4.5, 3.6, 3, [170, 166, 160]);
  });
  I.gold = s(15, 14, P => {
    for (let k = 0; k < 4; k++) { const y = 11 - k * 2.2; G.ell(P, 7, y, 5, 1.8, [176, 124, 30]); G.ell(P, 7, y - .5, 4.4, 1.3, [236, 190, 70]); }
    G.ell(P, 7, 3.8, 3, 1, [255, 230, 140]); P(5, 3, [255, 248, 210]);
  });
  I.crown = s(15, 12, P => {
    for (let x = 1; x < 14; x++) for (let y = 6; y < 11; y++) P(x, y, y === 10 ? [170, 116, 30] : [232, 186, 64]);
    for (const [x, h] of [[1, 2], [4, 4], [7, 1], [10, 4], [13, 2]]) for (let y = h; y < 6; y++) P(x, y, [232, 186, 64]);
    for (const x of [2, 3, 5, 6, 8, 9, 11, 12]) P(x, 5, [232, 186, 64]);
    P(7, 0, [255, 236, 150]); P(1, 1, [255, 236, 150]); P(13, 1, [255, 236, 150]);
    P(4, 8, [196, 50, 50]); P(7, 8, [60, 110, 200]); P(10, 8, [196, 50, 50]); for (let x = 1; x < 14; x++) P(x, 6, [255, 222, 120]);
  });
  I.hammer = s(14, 14, P => {
    G.line(P, 3, 12, 9, 6, [140, 96, 52]); G.line(P, 4, 12, 10, 6, [104, 70, 38]);
    for (let y = 1; y <= 5; y++) for (let x = 7; x <= 12; x++) { const on = (x - y) >= 3 && (x - y) <= 9 && x + y >= 9 && x + y <= 15; if (on) P(x, y, x + y < 11 ? [210, 214, 222] : [150, 154, 164]); }
  });
  I.map = s(16, 14, P => {
    for (let x = 1; x < 15; x++) for (let y = 2; y < 13; y++) { const pan = Math.floor((x - 1) / 4.67), off = pan % 2 ? 1 : 0; if (y - off < 1 || y + off > 13) continue; P(x, y - off, pan % 2 ? [214, 196, 150] : [236, 222, 180]); }
    G.line(P, 3, 10, 6, 6, [196, 70, 50]); G.line(P, 6, 6, 9, 8, [196, 70, 50]); G.line(P, 9, 8, 12, 4, [196, 70, 50]);
    P(12, 4, [60, 40, 30]); P(11, 3, [60, 40, 30]); P(13, 5, [60, 40, 30]); P(11, 5, [60, 40, 30]); P(13, 3, [60, 40, 30]);
  });
  I.scroll = s(15, 14, P => {
    for (let y = 2; y < 12; y++) for (let x = 3; x < 12; x++) P(x, y, [238, 224, 186]);
    for (let x = 2; x < 13; x++) { P(x, 1, [200, 176, 128]); P(x, 2, [222, 204, 158]); P(x, 12, [200, 176, 128]); P(x, 11, [222, 204, 158]); }
    for (const y of [4, 6, 8]) for (let x = 5; x < (y === 8 ? 8 : 10); x++) P(x, y, [140, 110, 80]);
    P(1, 1, [176, 150, 104]); P(13, 12, [176, 150, 104]); P(10, 9, [180, 50, 44]); P(11, 9, [200, 64, 54]); P(10, 10, [150, 40, 36]);
  });
  I.castle = s(16, 15, P => {
    for (let x = 2; x < 14; x++) for (let y = 5; y < 14; y++) P(x, y, x < 5 || x > 10 ? [170, 166, 158] : [150, 146, 140]);
    for (let x = 1; x < 15; x += 2) { P(x, 4, [170, 166, 158]); P(x, 3, [190, 186, 178]); }
    for (let y = 9; y < 14; y++) for (let x = 6; x < 10; x++) P(x, y, y === 9 && (x === 6 || x === 9) ? [150, 146, 140] : [86, 58, 34]);
    G.line(P, 8, 0, 8, 3, [92, 64, 38]); P(9, 0, [200, 60, 50]); P(10, 0, [200, 60, 50]); P(9, 1, [200, 60, 50]);
    P(4, 7, [40, 36, 40]); P(11, 7, [40, 36, 40]); for (let x = 2; x < 14; x++) P(x, 13, [120, 116, 110]);
  });
  I.glass = s(12, 15, P => {
    for (let x = 1; x < 11; x++) { P(x, 0, [120, 84, 48]); P(x, 14, [120, 84, 48]); }
    for (let y = 1; y < 14; y++) { const w = Math.round(Math.abs(y - 7) * .62) + 1; P(5 - w, y, [200, 220, 236]); P(6 + w, y, [200, 220, 236]); }
    for (let y = 9; y < 14; y++) { const w = Math.round(Math.abs(y - 7) * .62); for (let x = 6 - w; x <= 5 + w; x++) P(x, y, [228, 190, 100]); }
    for (let y = 3; y < 6; y++) { const w = Math.round(Math.abs(y - 7) * .62) - 1; for (let x = 6 - w; x <= 5 + w; x++) P(x, y, [228, 190, 100]); }
    P(5, 7, [228, 190, 100]); P(6, 8, [228, 190, 100]);
  });
  return I;
};
const RI = { f: 'food', w: 'wood', s: 'stone', g: 'gold' };
const img = (k, cls = 'ic') => `<img class="${cls}" src="${IC[k]}" alt="">`;
const chips = (c, d) => G.RES.filter(r => c[r]).map(r => `<span class="chip${d && (d.r[r] || 0) < c[r] ? ' no' : ''}">${img(RI[r])}${c[r]}</span>`).join('');
const SHC = new Map();
const shield = (d, cls = 'shd') => { const k = d.col + '|' + d.em; if (!SHC.has(k)) SHC.set(k, G.shieldURL(d.col, d.em)); return `<img class="${cls}" src="${SHC.get(k)}" alt="">`; };

// ---- toasts
U.toast = msg => {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('toasts').append(t); while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 4200);
};

// ---- HUD
const hud = () => {
  const g = GM(), clk = g.clk; if (!clk) return;
  const now = g.now, m = Math.floor(clk.minute), night = m < 360 || m > 1230;
  $('date').textContent = SEASON[clk.s] + ' · día ' + (clk.sday + 1);
  $('clock').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const wk = g.wx === 'sun' && night ? 'moon' : g.wx;
  if ($('iWx').dataset.k !== wk) { $('iWx').src = IC[wk]; $('iWx').dataset.k = wk; $('iWx').alt = { sun: 'Soleado', moon: 'Noche despejada', cloud: 'Nublado', rain: 'Lluvia', snow: 'Nieve' }[wk]; }
  $('temp').textContent = G.temp(clk, g.wx) + ' °C';
  $('wipe').textContent = fmtT(clk.left);
  const d = g.me;
  $('resRow').hidden = !d; $('dynRow').classList.toggle('none', !d);
  if (!d) { $('dynN').textContent = 'Sin dinastía'; $('pres').textContent = '—'; return; }
  const st = G.stats(d, now), rt = G.rates(d, st);
  for (const r of G.RES) {
    $('r' + r).textContent = n0(d.r[r]);
    $('r' + r).classList.toggle('full', d.r[r] >= st.store - .5);
    const v = rt[r]; $('d' + r).textContent = Math.abs(v) < .5 ? '' : sgn(v);
    $('d' + r).classList.toggle('neg', v < -.5);
  }
  $('pop').textContent = Math.floor(d.pop); $('cap').textContent = '/' + st.cap;
  if ($('dynN').dataset.k !== d.n + d.col + d.em) { $('dynN').innerHTML = shield(d) + esc(d.n); $('dynN').dataset.k = d.n + d.col + d.em; }
  $('pres').textContent = n0(G.score(d, now));
};

// ---- network pill
U.net = w => {
  const N = G.net, p = $('net');
  let t, cls = '';
  if (N.mode === 'connecting') t = 'Conectando…';
  else if (N.mode === 'local') { t = 'Partida local'; cls = 'warn'; p.title = 'Sin almacén compartido: tu dinastía se guarda en este navegador'; }
  else if (N.err && N.err !== 'slow') { t = 'Sin conexión'; cls = 'bad'; }
  else if (N.err === 'slow') { t = 'Conexión lenta…'; cls = 'warn'; }
  else { const s = new Set(N.peers.filter(x => x.kind !== 'agent').map(x => x.by || x.peer)); t = (s.size || 1) + ' en el reino'; cls = 'ok'; p.title = 'Jugadores conectados ahora mismo'; }
  if (N.readOnly) { t = 'Solo lectura'; cls = 'warn'; p.title = 'Puedes mirar, pero para jugar necesitas acceso de colaborador'; }
  p.textContent = t; p.className = cls;
  if (w === 'error' && N.err && N.err !== 'slow' && !U._errShown) { U._errShown = true; U.toast(N.readOnly ? 'Modo solo lectura: pide acceso de colaborador para jugar.' : 'No se pudo guardar en el reino compartido. Reintentando…'); }
  if (w === 'hall' || w === 'others') liveRefresh();
  if (w === 'mine' || w === 'mode') { U.update(true); welcome(); }
};

// ---- bottom bar
const bar = () => {
  const me = GM().me;
  $('bHome').innerHTML = img(me ? 'castle' : 'crown') + '<span>' + (me ? 'Mi casa' : 'Fundar') + '</span>';
  $('bHome').classList.toggle('cta', !me);
};

// ---- sheet panels
let sheet = null;
const open = (kind, arg) => { sheet = { kind, arg }; GM().sel = null; $('sheet').hidden = false; render(); $('card').hidden = true; };
const close = () => { sheet = null; $('sheet').hidden = true; };
U.open = open; U.close = close;
const render = () => {
  if (!sheet) return;
  const f = P[sheet.kind]; if (!f) return close();
  const [title, body, after] = f(sheet.arg);
  $('shT').innerHTML = title; $('shB').innerHTML = body;
  if (after) after();
};
const liveRefresh = () => { if (sheet && LIVE[sheet.kind]) { const sc = $('shB').scrollTop; LIVE[sheet.kind](); $('shB').scrollTop = sc; } };
const LIVE = {
  build: () => render(),
  rank: () => render(),
  chron: () => { const l = $('chL'); if (l) l.innerHTML = chronHTML(); }
};

const ART = { manor: 'su casa solariega', house: 'una casa', field: 'un campo de trigo', lumber: 'una cabaña de leñador', quarry: 'una cantera', market: 'un mercado', mill: 'un molino', well: 'un pozo', tower: 'una torre de vigía', church: 'una iglesia' };
const chronHTML = () => {
  const now = Date.now(), ev = [], win = 12 * 3600e3;
  for (const d of G.all()) {
    if (!d.bot) for (const [t, txt] of d.msg || []) if (now - t < 6 * 864e5) ev.push({ t, d, txt, say: 1 });
    for (const b of d.b) if (b.done <= now && now - b.done < win) ev.push({ t: b.done, d, txt: b.k === 'manor' && b.lv === 1 ? 'funda su linaje en ' + G.region(d.ci, d.cj).name : d.bot || b.lv === 1 ? 'levanta ' + ART[b.k] : 'mejora ' + BT[b.k].n.toLowerCase() + ' a nivel ' + b.lv });
    for (const c of d.out || []) { const r = G.byUid(c.to); if (r && now - c.t0 < win) ev.push({ t: c.t0, d, txt: 'envía una caravana a ' + r.n }); }
  }
  ev.sort((a, b) => b.t - a.t);
  if (!ev.length) return '<p class="mut">Aún no ha pasado nada digno de contarse.</p>';
  return ev.slice(0, 70).map(e => `<div class="ev${e.say ? ' say' : ''}${e.d === GM().me ? ' mine' : ''}">${shield(e.d)}<div><b>${esc(e.d.n)}</b> ${e.say ? '<q>' + esc(e.txt) + '</q>' : esc(e.txt)}<small>${ago(e.t)}</small></div></div>`).join('');
};

const whyUp = (d, b, now) => {
  if (b.done > now) return 'En obras';
  if (b.lv >= BT[b.k].max) return 'Nivel máximo';
  if (b.k !== 'manor' && b.lv >= Math.max(3, G.lvAt(G.manorOf(d), now) + 2)) return 'Mejora antes la casa solariega';
  if (G.building(d, now).length >= G.queueMax(d)) return 'Tus constructores están ocupados';
  if (!G.afford(d, G.cost(b.k, b.lv + 1))) return 'Faltan recursos';
  return '';
};

const SURN = ['Alvar', 'Montes', 'Valdés', 'Robles', 'Quintana', 'Salcedo', 'Villena', 'Ocampo', 'Rivas', 'Arce', 'Bazán', 'Carvajal', 'Figueroa', 'Medina', 'Navarra', 'Olmedo', 'Peralta', 'Sandoval', 'Tovar', 'Valverde', 'Lozano', 'Saavedra', 'Cisneros', 'Montoya'];
const FD = { name: '', col: [0, 5], em: 0, spot: null };
const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);

const P = {
  build: () => {
    const g = GM(), d = g.me, now = Date.now();
    if (!d) return ['Construir', '<p class="mut">Primero funda tu dinastía.</p><button class="big" data-a="found">Fundar dinastía</button>'];
    const q = G.building(d, now).length, qm = G.queueMax(d), cnt = k => d.b.filter(b => b.k === k).length;
    let h = `<p class="mut">Obras en marcha: <b>${q}/${qm}</b> · Toca una y colócala dentro de tu territorio.</p><div class="list">`;
    for (const k of G.BUILDABLE) {
      const B = BT[k], c = G.cost(k, 1), ok = G.afford(d, c) && q < qm;
      h += `<button class="opt" data-b="${k}"${ok ? '' : ' aria-disabled="true"'}><div class="ot"><b>${B.n}</b><span class="mut">${cnt(k) ? cnt(k) + ' hecho' + (cnt(k) > 1 ? 's' : '') + ' · ' : ''}${fmtT(G.btime(k, 1))}</span></div><div class="oi">${B.info}</div><div class="oc">${chips(c, d)}</div></button>`;
    }
    return [img('hammer') + 'Construir', h + '</div>', () => {
      $('shB').querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
        const k = b.dataset.b; if (G.building(d, Date.now()).length >= G.queueMax(d)) return U.toast('Tus constructores están ocupados');
        if (!G.afford(d, G.cost(k, 1))) return U.toast('Faltan recursos para ' + BT[k].n.toLowerCase());
        close(); G.startPlace(k);
      });
      const f = $('shB').querySelector('[data-a=found]'); if (f) f.onclick = () => open('found');
    }];
  },
  rank: (tab = 'now') => {
    const g = GM(), now = Date.now(), onl = G.net.onlineUids();
    let h = `<div class="tabs"><button data-t="now" aria-pressed="${tab === 'now'}">Esta semana</button><button data-t="hall" aria-pressed="${tab === 'hall'}">Semana pasada</button></div>`;
    if (tab === 'now') {
      const all = G.all().map(d => ({ d, sc: G.score(d, now) })).sort((a, b) => b.sc - a.sc);
      const mi = all.findIndex(x => x.d === g.me);
      h += '<ol class="rank">' + all.slice(0, 50).map((x, k) => row(k, x.d, x.sc, x.d === g.me, x.d.bot ? 'IA' : onl.has(x.d.uid) ? 'en línea' : '')).join('') + '</ol>';
      if (mi >= 50) h += '<ol class="rank" start="' + (mi + 1) + '">' + row(mi, g.me, all[mi].sc, true, '') + '</ol>';
      h += `<p class="mut">El prestigio sale de tus edificios y tus vecinos. El lunes a las 00:00 UTC el reino se reinicia y la clasificación pasa al salón de la fama.</p>`;
    } else {
      const hall = G.net.hall.slice().sort((a, b) => b.sc - a.sc);
      h += hall.length ? '<ol class="rank">' + hall.slice(0, 50).map((x, k) => row(k, x, x.sc, false, '')).join('') + '</ol>' : '<p class="mut">Nadie jugó la semana pasada en este reino… todavía.</p>';
      const hist = (g.me && g.me.hist) || [];
      if (hist.length) h += '<h4>Tu linaje</h4><ul class="hist">' + hist.slice().reverse().map(x => `<li>Semana ${x.wk % 52 + 1}: <b>${esc(x.n)}</b> · ${n0(x.sc)} de prestigio</li>`).join('') + '</ul>';
    }
    return [img('crown') + 'Clasificación', h, () => $('shB').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sheet.arg = b.dataset.t; render(); })];
  },
  chron: () => {
    const me = GM().me;
    const h = `<div id="chL" class="chron">${chronHTML()}</div>` + (me && !G.net.readOnly ? `<form id="chF" class="say"><input id="chI" maxlength="140" placeholder="Pregona algo al reino…" autocomplete="off" aria-label="Mensaje"><button>Pregonar</button></form>` : `<p class="mut">${me ? 'Modo solo lectura.' : 'Funda tu dinastía para pregonar mensajes.'}</p>`);
    return [img('scroll') + 'Crónica del reino', h, () => {
      const f = $('chF'); if (!f) return;
      f.onsubmit = e => { e.preventDefault(); const e2 = G.act.say($('chI').value); if (e2) U.toast(e2); else { $('chI').value = ''; LIVE.chron(); } };
    }];
  },
  caravan: to => {
    const d = GM().me, now = Date.now(); if (!d) return ['Caravana', '<p class="mut">Funda antes tu dinastía.</p>'];
    G.settle(d, now);
    const s = G.stats(d, now), cap = 150 * s.market;
    if (!cap) return [img('gold') + 'Caravana a ' + esc(to.n), '<p class="mut">Necesitas un mercado para enviar caravanas.</p>'];
    const ms = G.caravanMs(d, to), dist = Math.hypot(d.ci - to.ci, d.cj - to.cj) * G.TILE_M / 1000;
    let h = `<p class="mut">${dist.toFixed(1).replace('.', ',')} km · llegará en ${fmtT(ms)} · tus carretas llevan hasta <b>${cap}</b>.</p><div class="car">`;
    for (const r of G.RES) h += `<label>${img(RI[r])}<span>${G.RES_N[r]}<small>tienes ${n0(d.r[r])}</small></span><button type="button" data-m="${r}" aria-label="Menos ${G.RES_N[r]}">−</button><input type="number" inputmode="numeric" min="0" step="10" value="0" id="cv${r}" aria-label="${G.RES_N[r]}"><button type="button" data-p="${r}" aria-label="Más ${G.RES_N[r]}">+</button></label>`;
    h += `</div><p id="carT" class="mut"></p><button class="big" id="carGo">Enviar caravana</button>`;
    return [img('gold') + 'Caravana a ' + esc(to.n), h, () => {
      const val = r => Math.max(0, Math.floor(+$('cv' + r).value || 0));
      const upd = () => { const t = G.RES.reduce((a, r) => a + val(r), 0); $('carT').textContent = 'Carga: ' + t + ' / ' + cap; $('carT').classList.toggle('bad', t > cap); };
      $('shB').querySelectorAll('[data-m],[data-p]').forEach(b => b.onclick = () => { const r = b.dataset.m || b.dataset.p, el = $('cv' + r); el.value = Math.max(0, Math.min(Math.floor(d.r[r]), val(r) + (b.dataset.p ? 10 : -10))); upd(); });
      G.RES.forEach(r => $('cv' + r).oninput = upd); upd();
      $('carGo').onclick = () => { const res = {}; for (const r of G.RES) res[r] = val(r); const e = G.act.caravan(to, res); if (e) U.toast(e); else { U.toast('La caravana parte hacia ' + to.n + '. Llegará en ' + fmtT(ms) + '.'); close(); } };
    }];
  },
  found: () => {
    const N = G.net, old = N.old;
    if (!FD.name) FD.name = 'Casa de ' + SURN[(Math.random() * SURN.length) | 0];
    let h = '';
    if (old && old.n && old.wk < G.WK) h += `<p class="note">La semana pasada fuiste <b>${esc(String(old.n).slice(0, 32))}</b> con ${n0(+old.sc || 0)} de prestigio. El reino ha renacido: empieza un nuevo linaje.</p>`;
    h += `<label class="fl">Nombre del linaje<input id="fN" maxlength="32" value="${esc(FD.name)}" autocomplete="off"></label>`;
    h += `<div class="her"><div id="fPrev"></div><div class="herc"><div class="fl">Campo</div><div class="sw" id="fC0">${G.TINCT.map((c, k) => `<button type="button" data-c0="${k}" style="--c:${c}" aria-label="${G.TINCT_N[k]}" aria-pressed="${FD.col[0] === k}"></button>`).join('')}</div>
      <div class="fl">Figura</div><div class="sw" id="fC1">${G.TINCT.map((c, k) => `<button type="button" data-c1="${k}" style="--c:${c}" aria-label="${G.TINCT_N[k]}" aria-pressed="${FD.col[1] === k}"></button>`).join('')}</div>
      <div class="ems" id="fE">${G.EMBLEM_N.map((n, k) => `<button type="button" data-e="${k}" aria-label="${n}" aria-pressed="${FD.em === k}"><img src="${G.shieldURL(FD.col, k)}" alt=""></button>`).join('')}</div></div></div>`;
    h += `<div class="fl">Tierras</div><div class="spot"><span id="fS">${FD.spot ? esc(G.region(FD.spot[0], FD.spot[1]).name) : 'Un lugar al azar del reino'}</span><button type="button" id="fMap">${img('map')}Elegir en el mapa</button></div>`;
    const why = N.readOnly ? 'Solo lectura: necesitas acceso de colaborador para fundar.' : N.mode === 'connecting' || (N.mode === 'db' && !N.mineReady) ? 'Conectando con el reino…' : '';
    h += `<p class="mut" id="fW">${why}</p><button class="big" id="fGo"${why ? ' disabled' : ''}>Fundar dinastía</button>`;
    h += `<p class="mut small">Empiezas con una casa solariega, una casa, un campo y algo de recursos. El reino entero renace cada lunes a las 00:00 UTC.</p>`;
    return [img('crown') + 'Funda tu dinastía', h, () => {
      const prev = () => { $('fPrev').innerHTML = `<img src="${G.shieldURL(FD.col, FD.em)}" alt="Escudo">`; $('fE').querySelectorAll('img').forEach((im, k) => im.src = G.shieldURL(FD.col, k)); };
      prev();
      $('fN').oninput = () => FD.name = $('fN').value;
      $('shB').querySelectorAll('[data-c0],[data-c1],[data-e]').forEach(b => b.onclick = () => {
        if (b.dataset.c0) FD.col = [+b.dataset.c0, FD.col[1]]; else if (b.dataset.c1) FD.col = [FD.col[0], +b.dataset.c1]; else FD.em = +b.dataset.e;
        $('shB').querySelectorAll('[data-c0]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.c0 === FD.col[0]));
        $('shB').querySelectorAll('[data-c1]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.c1 === FD.col[1]));
        $('shB').querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.e === FD.em));
        prev();
      });
      $('fMap').onclick = () => { G.map.onClose = s => { if (s) FD.spot = s; open('found'); }; close(); G.map.show('found'); };
      $('fGo').onclick = () => {
        const name = cleanName(FD.name); if (name.length < 3) return U.toast('Ponle un nombre a tu linaje (3 letras o más)');
        let s = FD.spot && !G.canFound(FD.spot[0], FD.spot[1], G.all()) ? FD.spot : null;
        for (let k = 0; !s && k < 60; k++) s = G.findSpot(600 + Math.random() * (G.WN - 1200), 600 + Math.random() * (G.WN - 1200), G.all());
        if (!s) return U.toast('No encuentro tierras libres. Prueba en el mapa.');
        const e = G.act.found(name, FD.col.slice(), FD.em, s[0], s[1]);
        if (e) return U.toast(e);
        close(); FD.spot = null;
        U.toast('Ha nacido la ' + name + ' en ' + G.region(s[0], s[1]).name + '.');
        const m = G.manorOf(GM().me); GM().sel = { type: 'b', uid: GM().me.uid, id: m.id }; U.select(GM().sel);
      };
    }];
  }
};
const row = (k, d, sc, me, tag) => `<li class="${me ? 'me' : ''}"><span class="n">${k + 1}</span>${shield(d)}<span class="nm">${esc(d.n)}${tag ? `<small>${tag}</small>` : ''}</span><b>${n0(sc)}</b></li>`;

// ---- selection card
let selK = '';
U.select = sel => {
  if (sel) close();
  selK = ''; card(sel);
};
const card = sel => {
  const c = $('card');
  if (!sel) { c.hidden = true; return; }
  const g = GM(), now = Date.now();
  if (sel.type === 'npc') {
    const n = sel.n, [t, s] = G.life.info(n);
    const k = 'n' + t + s; if (k === selK) return; selK = k;
    $('cI').innerHTML = n.d ? shield(n.d) : ''; $('cT').textContent = t; $('cS').textContent = s; $('cB').innerHTML = ''; $('cA').innerHTML = ''; c.hidden = false; return;
  }
  const d = G.byUid(sel.uid), b = d && d.b.find(x => x.id === sel.id);
  if (!b) { c.hidden = true; return; }
  const B = BT[b.k], L = G.lvAt(b, now), mine = d === g.me, st = G.stats(d, now);
  let lines = [], act = '';
  if (L <= 0) lines.push(`En construcción · termina en <b>${fmtT(b.done - now)}</b>`);
  else if (b.done > now) lines.push(`Mejorando a nivel ${b.lv} · <b>${fmtT(b.done - now)}</b>`);
  lines.push(esc(B.info));
  if (B.p && L > 0) { const rt = G.rates(d, st), eff = rt.eff, nb = 1 + G.nearBonus(b.k, b.i, b.j); for (const r in B.p) lines.push(`${img(RI[r])} <b>${sgn(B.p[r] * L * (1 + .08 * (L - 1)) * nb * eff)}</b>/h${nb > 1.05 ? ' · terreno +' + Math.round((nb - 1) * 100) + ' %' : ''}${eff < .99 ? ' · faltan brazos (' + Math.round(eff * 100) + ' %)' : ''}`); }
  if (b.k === 'manor') {
    const rt = G.rates(d, st);
    lines.push(`${img('pop')} ${Math.floor(d.pop)}/${st.cap} vecinos · territorio ${st.R * 2 + 1}×${st.R * 2 + 1} · ${img('crown')} ${n0(G.score(d, now))}`);
    if (mine) lines.push(`Almacén ${n0(st.store)} por recurso · comida ${sgn(rt.f)}/h · obras ${G.building(d, now).length}/${G.queueMax(d)}`);
    else lines.push(esc(G.region(d.ci, d.cj).name) + (d.bot ? ' · señorío de la IA' : G.net.onlineUids().has(d.uid) ? ' · en línea' : ''));
  }
  if (mine && b.lv < B.max) {
    const why = whyUp(d, b, now), cst = G.cost(b.k, b.lv + 1);
    act = `<button class="go" id="cUp"${why && why !== 'Faltan recursos' ? ' disabled' : ''}>Mejorar a nivel ${b.lv + 1}<span class="oc">${chips(cst, d)} · ${fmtT(G.btime(b.k, b.lv + 1))}</span></button>` + (why ? `<div class="why">${why}</div>` : '');
  } else if (mine) act = '<div class="why">Nivel máximo</div>';
  if (!mine && b.k === 'manor' && g.me && !G.net.readOnly) act = `<button class="go" id="cCar">${img('gold')}Enviar caravana</button>`;
  const k = [sel.uid, sel.id, L, b.lv, Math.ceil((b.done - now) / 1000), mine && G.RES.map(r => Math.floor(g.me.r[r] / 5)).join(), Math.floor(d.pop)].join('|');
  if (k === selK) return; selK = k;
  $('cI').innerHTML = shield(d);
  $('cT').textContent = B.n + (L > 0 ? ' · nivel ' + L : '');
  $('cS').textContent = d.n + (mine ? ' (tú)' : '');
  $('cB').innerHTML = lines.map(x => `<div>${x}</div>`).join('');
  $('cA').innerHTML = act;
  if ($('cUp')) $('cUp').onclick = () => { const e = G.act.upgrade(b.id); if (e) U.toast(e); else { U.toast('Obras de mejora en ' + B.n.toLowerCase()); selK = ''; card(sel); } };
  if ($('cCar')) $('cCar').onclick = () => open('caravan', d);
  c.hidden = false;
};

// ---- placement bar
const placeBar = () => {
  const p = GM().place, el = $('place');
  if (!p) { el.hidden = true; $('bar').hidden = false; return; }
  el.hidden = false; $('bar').hidden = true;
  const why = G.placeWhy();
  $('pT').innerHTML = `<b>${BT[p.k].n}</b> ${chips(G.cost(p.k, 1), GM().me)}`;
  $('pW').textContent = why || 'Buen sitio. Arrastra o toca para moverla.';
  $('pW').classList.toggle('bad', !!why);
  $('pOk').disabled = !!why;
};

// ---- welcome & wipe
let welcomed = false;
const welcome = () => {
  const N = G.net;
  if (welcomed || GM().me || !N.mineReady || N.mode === 'connecting') return;
  welcomed = true;
  const old = N.old && N.old.n && N.old.wk < G.WK ? N.old : null;
  modal('Dinastías',
    (old ? `<p>Ha comenzado una nueva semana. <b>${esc(String(old.n).slice(0, 32))}</b> terminó con ${n0(+old.sc || 0)} de prestigio y queda en tu linaje.</p>` : '') +
    `<p>Un reino de <b>214 × 214 km</b> que nace de nuevo cada lunes. Funda tu linaje, haz crecer tu aldea, comercia con otras dinastías y gana prestigio antes del próximo reinicio.</p>` +
    (N.readOnly ? '<p class="mut">Estás en modo solo lectura: puedes recorrer el reino, pero para jugar necesitas acceso de colaborador.</p>' : N.mode === 'local' ? '<p class="mut">No hay un reino compartido disponible: jugarás en local, en este navegador.</p>' : ''),
    [[N.readOnly ? 'Recorrer el reino' : 'Fundar mi dinastía', () => { if (!N.readOnly) open('found'); }], ...(N.readOnly ? [] : [['Explorar primero', () => {}]])]);
};
let wiped = false;
const modal = (t, html, btns) => {
  $('moT').textContent = t; $('moB').innerHTML = html; $('moA').innerHTML = '';
  for (const [l, f] of btns) { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { $('modal').hidden = true; f(); }; $('moA').append(b); }
  $('moA').firstChild.classList.add('big');
  $('modal').hidden = false; $('moA').firstChild.focus();
};

// ---- lifecycle
U.init = () => {
  IC = mkIcons(G.pal(GM().clk ? GM().clk.s : 0));
  const set = (id, k) => { $(id).src = IC[k]; };
  if (GM().clk) { $('iSeason').src = IC['s' + GM().clk.s]; $('iSeason').alt = SEASON[GM().clk.s]; }
  set('iPop', 'pop'); set('if', 'food'); set('iw', 'wood'); set('is', 'stone'); set('ig', 'gold'); set('iCrown', 'crown'); set('iGlass', 'glass');
  $('bBuild').innerHTML = img('hammer') + '<span>Construir</span>';
  $('bMap').innerHTML = img('map') + '<span>Mapa</span>';
  $('bRank').innerHTML = img('crown') + '<span>Ranking</span>';
  $('bChron').innerHTML = img('scroll') + '<span>Crónica</span>';
  bar();
  $('bBuild').onclick = () => sheet && sheet.kind === 'build' ? close() : open('build');
  $('bMap').onclick = () => { close(); $('card').hidden = true; G.map.show('view'); };
  $('bRank').onclick = () => sheet && sheet.kind === 'rank' ? close() : open('rank', 'now');
  $('bChron').onclick = () => sheet && sheet.kind === 'chron' ? close() : open('chron');
  $('bHome').onclick = () => {
    const me = GM().me; if (!me) return open('found');
    close(); G.goTo(me.ci, me.cj); const m = G.manorOf(me); GM().sel = { type: 'b', uid: me.uid, id: m.id }; U.select(GM().sel);
  };
  $('shX').onclick = close; $('cX').onclick = () => { GM().sel = null; $('card').hidden = true; };
  $('pOk').onclick = () => { const p = GM().place; if (!p) return; const e = G.act.build(p.k, p.i, p.j); if (e) return U.toast(e); U.toast('Obras iniciadas: ' + BT[p.k].n.toLowerCase()); GM().place = null; placeBar(); };
  $('pNo').onclick = () => { GM().place = null; placeBar(); };
  $('zi').onclick = () => G.zoom(1); $('zo').onclick = () => G.zoom(-1);
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) return; close(); placeBar(); } });
  G.map.init();
  setTimeout(() => G.map.warm(), 2500);
  U.net('mode');
};
U.season = (s, p) => {
  if (!IC.s0) return;
  const I2 = G.icons(p); for (const k in I2) IC[k] = I2[k];
  $('iSeason').src = IC['s' + s]; $('iSeason').alt = SEASON[s];
};
U.update = () => { hud(); bar(); placeBar(); liveRefresh(); card(GM().sel); };
let acc = 0, slow = 0;
U.frame = dt => {
  acc += dt; slow += dt;
  if (acc > .25) { acc = 0; hud(); if (GM().place) placeBar(); if (GM().sel) card(GM().sel); }
  if (slow > 5) { slow = 0; if (sheet && (sheet.kind === 'rank' || sheet.kind === 'chron')) liveRefresh(); U.net(); }
  if (!wiped && G.week().id !== G.WK) {
    wiped = true;
    modal('El reino ha renacido', '<p>Ha terminado la semana. Las dinastías pasan al salón de la fama y un mundo nuevo, con otras tierras, espera a que lo pueblen.</p>', [['Entrar al nuevo mundo', () => location.reload()]]);
  }
};
}
