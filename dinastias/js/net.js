'use strict';
// Network layer. Shared world through the artifact's db (one document per player: dyn/<id>,
// everyone reads, each writes only their own) plus live presence through room.
// Falls back to a local single-player world when no shared store is available.
{
const G = window.G;
const N = G.net = { mode: 'connecting', uid: null, mine: null, old: null, mineReady: false, others: new Map(), hall: [], peers: [], err: '', readOnly: false };
let db = null, room = null, user = null, writing = false, pend = null;
const subs = [];
N.on = f => subs.push(f);
const fire = w => { for (const f of subs) try { f(w); } catch (e) { console.error(e); } };
const LK = 'dinastias:v1:me', LU = 'dinastias:v1:uid';
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
const cache = new WeakMap();
const unpackSnap = s => { const raw = s.data(); let u = cache.get(raw); if (!u) { u = G.unpack(s.id, raw); cache.set(raw, u || 0); } return u || null; };

N.init = async () => {
  const W = G.WK, cl = window.claude;
  if (cl && typeof cl.use === 'function') {
    const t = new Promise(r => setTimeout(() => r(null), 12000));
    try { const r = await Promise.race([Promise.all([cl.use('db'), cl.use('user')]), t]); if (r) [db, user] = r; } catch (e) { db = null; }
    if (db && user) { try { N.uid = await user.id(); } catch (e) { N.uid = null; } }
    if (user) { try { const c = await user.can('data.write'); if (c === false) N.readOnly = true; } catch (e) { /* unknown */ } }
  }
  if (!db || !N.uid) return local();
  N.mode = 'db';
  fire('mode');
  const loadT = setTimeout(() => { if (!N.mineReady) { N.err = 'slow'; fire('error'); } }, 10000);
  db.doc('dyn/' + N.uid).onSnapshot(s => {
    if (s.metadata.fromCache && !s.exists) return;
    if (!s.metadata.fromCache) { N.mineReady = true; clearTimeout(loadT); if (N.err === 'slow') N.err = ''; }
    const raw = s.exists ? s.data() : null;
    if (raw && raw.wk === W) {
      const u = G.unpack(N.uid, raw);
      if (u && (!N.mine || u.t >= N.mine.t - 1)) N.mine = u;
      N.old = null;
    } else { N.old = raw; if (!pend && !writing) N.mine = null; }
    fire('mine');
  }, e => { N.err = e.code; clearTimeout(loadT); fire('error'); });
  db.collection('dyn').where('wk', '==', W).onSnapshot(s => {
    const m = new Map();
    for (const d of s.docs) if (d.id !== N.uid) { const u = unpackSnap(d); if (u && u.wk === W) m.set(d.id, u); }
    N.others = m; fire('others');
  }, e => { N.err = e.code; fire('error'); });
  db.collection('dyn').where('wk', '==', W - 1).limit(200).get().then(s => {
    N.hall = s.docs.map(d => d.data()).filter(x => x && x.n).map(x => ({ n: String(x.n).slice(0, 32), sc: +x.sc || 0, col: x.col, em: x.em }));
    fire('hall');
  }).catch(() => {});
  cl.use('room').then(r => {
    room = r; if (!r) return;
    r.onPeers(ch => { N.peers = ch.peers; fire('peers'); }, () => {});
  }).catch(() => {});
};

const local = () => {
  N.mode = 'local';
  N.uid = ls.get(LU) || ('yo' + Math.random().toString(36).slice(2, 9));
  ls.set(LU, N.uid);
  let raw = null; try { raw = JSON.parse(ls.get(LK) || 'null'); } catch (e) { raw = null; }
  if (raw && raw.wk === G.WK) N.mine = G.unpack(N.uid, raw); else N.old = raw;
  N.mineReady = true;
  fire('mode'); fire('mine'); fire('others');
};

const flush = async () => {
  if (writing || !pend) return;
  writing = true; const x = pend; pend = null;
  try { await db.doc('dyn/' + N.uid).set(x); if (N.err && N.err !== 'slow') { N.err = ''; fire('error'); } }
  catch (e) {
    if (e && ['not_permitted', 'permission_denied', 'not_granted', 'revoked'].includes(e.code)) N.readOnly = true;
    N.err = (e && e.code) || 'error'; fire('error');
  }
  writing = false;
  if (pend) flush();
};
N.save = d => {
  const pk = G.pack(d);
  if (N.mode === 'db') { pend = pk; flush(); } else ls.set(LK, JSON.stringify(pk));
};
N.presence = o => { if (room) room.presence(o).catch(() => {}); };
N.onlineUids = () => { const s = new Set(); for (const p of N.peers) if (p.by && !p.isMe) s.add(p.by); return s; };
}
