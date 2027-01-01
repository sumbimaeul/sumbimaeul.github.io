// 다같이 놀래요: 친구 마을 구경, 선물, 같은 마을에서 실시간으로 만나기
(function (root) {
  const D = root.DATA || require('./data.js'), S = root.SIM || require('./sim.js');
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d, int = (v, a, b, d) => Math.round(num(v, a, b, d)), list = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  const T = { home: null, at: null };
  T.cleanName = v => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 10);

  // ---- 마을을 겉모습만 추려 보내고, 받은 것은 아는 값만 골라 다시 짓습니다 ----
  T.pack = s => ({ v: 1, wf: s.wf || 0, guild: s.guild || 0, lvl: s.lvl, h: Math.round(s.h * 100) / 100, land: s.landRows, back: s.back || 0, zones: s.zones.map(z => ({ reef: z.reef, p: z.plots.map(p => p.s) })), divers: s.divers.map(d => d.skin || 'basic'), blds: s.blds.map(b => [b.id, b.k, b.c, b.r]) });
  T.unpack = (o, base) => {
    const f = S.fresh(), kinds = k => has(D.buildings, k) || has(D.decor, k) || f.blds.some(b => b.k === k); o = o && typeof o === 'object' ? o : {};
    f.guide = 99; f.easy = true; f.trashT = 1e9; f.real = base ? base.real : true; f.clock = base ? base.clock : 0; f.lvl = int(o.lvl, 1, 999, 1); f.h = num(o.h, 0, 1, .3); f.landRows = int(o.land, f.landRows, S.MAXROWS, f.landRows); f.back = int(o.back, 0, S.BACKROWS, 0); f.wf = 0; f.guild = int(o.guild, 0, D.guild.length - 1, 0);
    const zs = list(o.zones, 30).map(z => ({ reef: int(z && z.reef, 0, 3, 0), rest: 0, cd: 0, plots: Array.from({ length: 6 }, (_, i) => { const k = list(z && z.p, 6)[i]; return { s: has(D.species, k) ? k : 'miyeok', g: 1, st: 0, x2: 0 }; }) })); if (zs.length) f.zones = zs;
    const ds = list(o.divers, 12).map(k => ({ job: null, skin: has(D.skins, k) ? k : 'basic' })); if (ds.length) f.divers = ds;
    const bs = [], ids = new Set(); for (const b of list(o.blds, 140)) { if (!Array.isArray(b) || typeof b[1] !== 'string' || !kinds(b[1])) continue; const id = int(b[0], 1, 1e6, 0), w = S.width(b[1]); if (!id || ids.has(id)) continue; ids.add(id); bs.push({ id, k: b[1], c: int(b[2], 0, S.COLS - w, 0), r: b[3] >= S.BACK && f.back >= w ? int(b[3], S.BACK, S.BACK + f.back - w, S.BACK) : int(b[3], 0, f.landRows - w, 0), q: [], done: [], g: .5 }); }
    if (bs.some(b => b.k === 'bulteok')) f.blds = bs;
    return f;
  };
  // ---- 선물: 보낸 사람마다 하루 한 번만 받습니다. 양은 받는 쪽에서 정합니다 ----
  T.claim = (s, from, day, today) => { s.got = s.got || {}; if (typeof day !== 'number' || day > today || day < today - 30 || (s.got[from] || 0) >= day) return 0; for (const k in s.got) if (s.got[k] < today - 40) delete s.got[k]; s.got[from] = day; const n = 40 + 20 * s.lvl; s.coins += n; s.pearls += 1; return n; };
  // ---- 함께 키운 점수: town/<내 id>에 내 점수 n과, 저장 권한이 없는 친구의 점수 g를 적습니다. 같은 사람 것은 큰 값 하나만 셉니다 ----
  const CAP = () => D.town.need(S.STEPS.length);
  T.tally = docs => { const M = new Map(), put = (id, v) => { v = int(v, 0, CAP(), 0); if (v > (M.get(id) || 0)) M.set(id, v); }; for (const [id, d] of docs) { put(id, d && d.n); const g = d && d.g; if (g && typeof g === 'object') for (const k of Object.keys(g).slice(0, 300)) put(k, g[k]); } return M; };
  // 접속 중인 친구가 알려 온 점수는 실제로 모을 수 있는 속도까지만 믿습니다
  T.witness = (seen, id, claim, known, now) => { const w = seen.get(id) || { n: known, at: now - 60000 }, n = Math.max(w.n, known, Math.min(int(claim, 0, CAP(), 0), Math.round(Math.max(w.n, known) + (now - w.at) / 1000 * 3 + 5))); seen.set(id, { n, at: now }); return n; };
  if (typeof module !== 'undefined') module.exports = T; if (!root.document) return;

  // ---- 여기부터 화면과 연결 ----
  const $ = id => document.getElementById(id), W = WORLD, esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const SAY = [['안녕하우꽈!', '안녕하세요'], ['마을이 곱닥허우다!', '마을이 예뻐요'], ['고맙수다!', '고마워요'], ['혼저 옵서예!', '어서 오세요'], ['또 놀러 오쿠다!', '또 놀러 올게요']];
  let G, pref, db = null, room = null, me = null, state = 'off', canWrite = true, villages = new Map(), gifts = new Map(), sent = {}, spot = { x: 2, z: -1 }, said = new Map(), bubbles = new Map(), ride = false, wroteSig = '', wroteAt = 0, writing = false, starting = null, seenDb = false;
  const today = () => S.jeju().day, mine = () => T.home || S.state, skinOf = s => (s.divers[0] && s.divers[0].skin) || 'basic';
  const peers = () => room ? room.peers().filter(p => p.kind === 'viewer' && !p.isMe) : [];
  const nameOf = id => { const v = villages.get(id); return (v && v.name) || '이웃'; };
  const online = id => peers().some(p => p.by === id);

  // 함께하는 마을('all')에 있으면 모두 한자리에서 만나고, 이웃 마을에 놀러 가면 그 마을에 있는 사람과 만납니다
  const near = p => { const a = p.presence.at; return T.at ? a === T.at || (p.by === T.at && a === 'all') : a === 'all' || a === me; };
  T.mates = () => pref && pref.multi ? new Set(peers().filter(p => typeof p.presence.at === 'string' && (!p.by || p.by !== me)).map(p => p.by || p.peer)).size : 0;
  const hearOil = () => { if (!pref.multi || T.at) return; for (const p of peers()) S.oilHear(p.peer, T.cleanName(p.presence.name) || '친구', p.presence.oil); };
  let pubSig = '', pubAt = 0, pubWait = 0;
  const publish = (patch, soft) => { // 데이터를 아낍니다: 달라진 것이 있을 때만, 저절로 보내는 것은 5초에 한 번만 보냅니다
    tellLobby(); if (!room || !pref.multi) return; const o = Object.assign({ at: T.at || 'all', era: D.townEra, oil: S.oilShare(mine()), give: int(mine().mine, 0, CAP(), 0), name: pref.name, skin: skinOf(mine()), x: Math.round(spot.x * 10) / 10, z: Math.round(spot.z * 10) / 10, ride: !!T.at && ride }, patch), sig = JSON.stringify(o), now = Date.now(); if (soft && (sig === pubSig || now - pubAt < 5000)) return; pubSig = sig; pubAt = now; room.presence(o).catch(() => {}); };
  // 함께 키우는 마을: 저장된 점수와 접속한 친구의 점수를 합쳐 마을을 엽니다
  let towns = new Map(), townReady = false, seenLive = new Map(), gaveAt = 0, gaveSig = '', giving = false;
  const shared = () => T.home || S.state, others = () => { const M = T.tally(towns), now = Date.now(); for (const p of peers()) { const id = p.by || p.peer; if (id !== me && typeof p.presence.at === 'string' && p.presence.era === D.townEra) M.set(id, T.witness(seenLive, id, p.presence.give, M.get(id) || 0, now)); } for (const p of lobbyPeers()) { const id = p.by || p.peer; if (id !== me && p.presence.era === D.townEra && Number.isFinite(p.presence.give)) M.set(id, T.witness(seenLive, id, p.presence.give, M.get(id) || 0, now)); } /* 다른 방 사람이 보탠 점수 */ for (const [id, w] of seenLive) if (w.n > (M.get(id) || 0)) M.set(id, w.n); M.delete(me); return M; };
  const growTown = () => {
    if (!pref.multi || T.home || !S.inTown()) return; const s = S.state, M = others(); if (townReady) s.mine = Math.max(s.mine || 0, T.tally(towns).get(me) || 0);
    let o = 0; for (const v of M.values()) o += v; s.rest = Math.max(s.rest || 0, o); s.sum = s.rest + (s.mine || 0); s.folks = Math.max(s.folks || 1, M.size + 1); const L = S.townSet(S.townAt(s.sum)); if (L.length) { W.sync(); G.opened(L); }
  };
  const pushGive = async () => {
    if (!db || !me || !canWrite || !townReady || giving || !pref.multi || Date.now() - gaveAt < 60000) return; const own = towns.get(me) || {}, g = {}; for (const [id, v] of T.tally(new Map([['', { g: own.g }]]))) g[id] = v; for (const [id, w] of seenLive) if (!towns.has(id)) g[id] = Math.max(g[id] || 0, w.n); delete g[me]; for (const id of Object.keys(g)) if (towns.has(id) && id !== me) delete g[id];
    const d = { e: D.townEra, n: int(shared().mine, 0, CAP(), 0), g: Object.fromEntries(Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 300)) }, sig = JSON.stringify(d); if (sig === gaveSig) return; giving = true; try { await db.doc('town/' + me).set(d); gaveSig = sig; } catch (e) { } gaveAt = Date.now(); giving = false;
  };
  const pushVillage = async force => {
    if (!db || !me || !pref.multi || !canWrite || writing) return; const o = T.pack(G.solo() || mine()); o.name = pref.name; const sig = JSON.stringify(o); if (sig === wroteSig || (!force && Date.now() - wroteAt < 120000)) return;
    writing = true; try { await db.doc('villages/' + me).set(o); wroteSig = sig; } catch (e) { if (e && e.code === 'invalid_argument') { canWrite = false; G.toast('이 계정은 구경만 할 수 있어요'); } } wroteAt = Date.now(); writing = false;
  };
  const takeGifts = () => {
    if (!me || !pref.multi) return; const s = mine(), d = today();
    for (const [from, to] of gifts) { if (from === me || !has(to, me)) continue; const n = T.claim(s, from, to[me], d); if (n) { const tell = n0 => G.toast(`${G.ic('gyul')}<div>${esc(n0)} 마을에서 귤 한 상자가 왔어요<br><small>동전 ${n}개와 진주 1개를 받았어요</small></div>`, true); villages.has(from) ? tell(nameOf(from)) : db.doc('villages/' + from).get().then(d => tell((d.exists && T.cleanName(d.data().name)) || '이웃'), () => tell('이웃')); SFX.play('level'); G.save(); } }
  };
  // 데이터를 아낍니다: 이웃 목록은 창을 열었거나 놀러 갔을 때만, 나머지는 다같이 놀 때 화면이 켜져 있는 동안만 받습니다
  let vOff = null, offs = []; const stop = f => { if (typeof f === 'function') f(); };
  const watch = () => { if (vOff || !db) return; const q = db.collection('villages').limit(200); vOff = q.onSnapshot(s => { seenDb = seenDb || !s.metadata.fromCache; villages = new Map(s.docs.map(x => { const v = x.data(); return [x.id, { name: T.cleanName(v.name) || '이웃', lvl: int(v.lvl, 1, 999, 1), h: num(v.h, 0, 1, 0), raw: v }]; })); if (T.at) refresh(); }, () => { vOff = null; state = 'none'; db = null; }); };
  const unwatch = () => { if (vOff) { stop(vOff); vOff = null; } };
  const listen = () => { if (!db || offs.length || !pref.multi || document.hidden) return; offs.push(
    db.collection('gifts').limit(200).onSnapshot(q => { gifts = new Map(q.docs.map(x => [x.id, x.data().to || {}])); sent = Object.assign({}, gifts.get(me), sent); takeGifts(); }, () => {}),
    db.collection('town').limit(500).onSnapshot(q => { if (!q.metadata.fromCache) townReady = true; towns = new Map(q.docs.map(x => [x.id, x.data()]).filter(([, d]) => d && d.e === D.townEra)); growTown(); }, () => {}),
    room && room.onPeers(hear, lostRoom)); publish(); if (T.at) watch(); };
  // 방 나누기: 모두가 있는 큰 방(로비)에는 내가 몇 번 방인지와 보탠 점수만 가끔 알리고,
  // 위치·기름·인사처럼 자주 바뀌는 것은 ROOM명씩 나눈 작은 방 안에서만 주고받습니다. 함께 키우는 마을 점수는 로비로 모든 방이 합칩니다
  let lobby = null, roomNo = -1, lobSig = '', lobAt = 0, lobSeen = 0, seating = null, reseats = 0; T.ROOM = 50; T.roomNo = () => pref && pref.multi && room && lobby && room !== lobby ? roomNo : -1;
  const lobbyPeers = () => lobby && lobby !== room ? lobby.peers().filter(p => p.kind === 'viewer' && !p.isMe) : [];
  T.pickRoom = (list, cap) => { const n = {}; for (const r of list) if (Number.isInteger(r) && r >= 0 && r < 500) n[r] = (n[r] || 0) + 1; let i = 0; while ((n[i] || 0) >= cap) i++; return i; }; // 자리가 남은 가장 앞 번호 방
  const tellLobby = force => { if (!lobby || lobby === room) return; const o = pref.multi && roomNo >= 0 ? { rm: roomNo, era: D.townEra, give: int(mine().mine, 0, CAP(), 0) } : { rm: null, era: null, give: null }, sig = JSON.stringify(o), now = Date.now(); if (sig === lobSig || (!force && lobSig && o.rm === JSON.parse(lobSig).rm && now - lobAt < 60000)) return; lobSig = sig; lobAt = now; lobby.presence(o).catch(() => {}); };
  const watchLobby = () => { if (!lobby) return; try { lobby.onPeers(() => { if (!lobSeen) lobSeen = Date.now(); growTown(); }, () => { lobby = null; }); } catch (e) { } };
  // 다같이에 들어올 때 방을 잡습니다. 먼저 와 있는 사람들이 어느 방에 있는지 잠깐(길어야 3초) 들어 보고 고릅니다
  const seat = () => seating || (seating = (async () => { if (!lobby || room) return; if (typeof lobby.join !== 'function') { room = lobby; return; }
    const t0 = Date.now(); while (Date.now() - t0 < 3000 && !(lobSeen && Date.now() - lobSeen >= 1200)) await new Promise(res => setTimeout(res, 150));
    roomNo = T.pickRoom(lobbyPeers().map(p => p.presence.rm), T.ROOM); try { room = await lobby.join('t' + D.townEra + '-' + roomNo); } catch (e) { room = lobby; roomNo = -1; } tellLobby(true); })().then(() => { seating = null; }, () => { seating = null; }));
  const unseat = () => { const r = room; room = null; roomNo = -1; if (r && r !== lobby && r.leave) r.leave().catch(() => {}); tellLobby(true); };
  const lostRoom = () => { room = null; roomNo = -1; if (reseats++ < 3) setTimeout(() => { if (pref.multi && !room) { deaf(); seat().then(() => { listen(); publish(); }); } }, 5000); }; // 방과 끊기면 몇 번까지 다시 들어갑니다
  const deaf = () => { offs.forEach(stop); offs = []; unwatch(); };
  const connect = async () => {
    if (state === 'on' || state === 'wait') return; state = 'wait'; const C = root.claude || (D.server && root.NET ? root.NET.claude() : null); /* Claude 밖에서는 우리 서버(js/net.js)를 씁니다 */ if (!C || !C.use) { state = 'none'; return; }
    const slow = setTimeout(() => { if (state === 'wait') state = 'none'; }, 15000);
    try {
      const [d, r, u] = await Promise.all([C.use('db'), C.use('room'), C.use('user')]); clearTimeout(slow); me = u ? await u.id() : null; if (!d || !me) { state = 'none'; return; }
      db = d; const w = await u.can('data.write'); canWrite = w !== false; state = 'on'; if (root.BOARD) BOARD.connect({ db, me, user: u });
      lobby = r || null; watchLobby(); if (pref.multi) await seat(); listen();
      pushVillage(true);
    } catch (e) { clearTimeout(slow); state = 'none'; }
  };
  const hear = ch => { hearOil(); // 같은 마을 친구의 인사와, 내 마을에 들어온 손님
    for (const p of ch.peers) { if (p.isMe || p.kind !== 'viewer') continue; const q = p.presence, here = near(p), was = said.get(p.peer) || {}; if (pref.multi && here && !was.here && !T.at) { G.toast(`${G.ic('diver')}${esc(T.cleanName(q.name) || '친구')} 님이 들어왔어요`); SFX.play('sumbi'); }
      const t = q.say && typeof q.say.t === 'number' ? q.say.t : 0, i = q.say && int(q.say.i, 0, SAY.length - 1, 0); if (t && t !== was.t && was.here !== undefined && here) { bubbles.set(p.peer, { i, until: Date.now() + 5000 }); SFX.play('pop'); } said.set(p.peer, { here, t }); }
    for (const p of ch.left) { said.delete(p.peer); bubbles.delete(p.peer); }
  };

  // ---- 마을 오가기 ----
  let leftAt = 0;
  const refresh = () => { const v = villages.get(T.at); if (!v) { goHome(); G.toast('친구가 마을 문을 닫았어요'); return; } const n = S.state.zones.length, b = T.unpack(v.raw, T.home); S.state = b; b.zones.length < n ? W.rebuild() : W.sync(); };
  const visit = id => { const v = villages.get(id); if (!v || id === me) return; watch(); G.act.brushEnd(); if (!T.home) { G.save(); leftAt = Date.now(); T.home = S.state; } T.at = id; S.state = T.unpack(v.raw, T.home); W.rebuild(); spot = { x: 2 + Math.random() * 4, z: -1 }; document.body.classList.add('visiting'); G.close(); W.goto(0, 1, 46); publish({ say: null }); };
  const goHome = () => { if (!T.home) return; S.state = T.home; T.home = T.at = null; S.offline((Date.now() - leftAt) / 1000); W.rebuild(); document.body.classList.remove('visiting'); G.close(); W.goto(0, 7, 46); takeGifts(); G.save(); publish({ say: null }); };
  T.walk = (x, y) => { const p = W.groundAt(x, y); if (!p) return; spot = { x: num(p.x, -30, 30, 0), z: num(p.z, -20, 30, 0) }; publish(); };
  const sendGift = async id => {
    const d = today(); if (!db || !canWrite || !villages.has(id) || sent[id] === d) return; const to = Object.fromEntries(Object.entries(Object.assign({}, gifts.get(me), sent)).filter(([, v]) => v > d - 30)); to[id] = d; sent[id] = d;
    try { await db.doc('gifts/' + me).set({ to }); G.toast(`${G.ic('gyul')}${esc(nameOf(id))} 마을에 귤 한 상자를 보냈어요`, true); SFX.play('coin'); } catch (e) { delete sent[id]; G.toast('지금은 선물을 보낼 수 없어요. 잠시 뒤 다시 해 보세요'); }
  };
  const giftBtn = id => G.btn('sendGift', esc(id), sent[id] === today() ? '내일 또 보내요' : '귤 선물', !canWrite || sent[id] === today(), 'alt');

  // ---- 창과 시작 화면 ----
  const panel = () => {
    watch();
    const ids = [...villages.keys()].filter(id => id !== me).sort((a, b) => online(b) - online(a) || villages.get(b).lvl - villages.get(a).lvl);
    const note = state === 'wait' ? '친구 마을에 연결하는 중이에요.' : state !== 'on' ? D.server && !root.claude ? '지금은 서버에 연결할 수 없어요. 잠시 뒤 다시 연결해 주세요. 내 마을은 그대로 키울 수 있어요.' : '지금은 연결할 수 없어요. Claude에 로그인한 뒤 게임 링크로 열면 친구와 만날 수 있어요. 내 마을은 그대로 키울 수 있어요.' : !seenDb ? '친구 마을을 불러오는 중이에요.' : !ids.length ? '아직 이웃이 없어요. 이 게임을 함께 쓸 수 있게 공유한 뒤, 친구가 "다같이 놀래요"를 누르면 여기에 나타나요.' : '';
    return ['이웃 마을', `<div class="row">${G.ic('diver_' + skinOf(mine()))}<div>${esc(pref.name)} 마을<p>${state === 'on' ? canWrite ? '마을 이름과 모습이 이 게임을 함께 쓰는 사람에게 보여요.' : '이 계정은 구경만 할 수 있어요. 내 마을을 보여주려면 편집 권한이 필요해요.' : '아직 나만 보고 있어요.'}</p></div>${G.btn('title', '', '바꾸기', 0, 'alt')}</div>${note ? `<p>${note}</p>${state === 'none' ? G.btn('reconnect', '', '다시 연결') : ''}` : ''}${ids.map(id => { const v = villages.get(id); return `<div class="row">${G.ic('harubang')}<div>${esc(v.name)} 마을${online(id) ? ' <span class="on-now">접속 중</span>' : ''}<p>레벨 ${v.lvl}, 바다 건강 ${Math.round(v.h * 100)}%</p></div><div class="bs">${giftBtn(id)}${G.btn('goVisit', esc(id), T.at === id ? '구경 중' : '놀러 가기', T.at === id)}</div></div>`; }).join('')}`];
  };
  const talkPanel = () => ['제주말로 인사하기', `<div class="grid">${SAY.map(([a, b], i) => `<div class="card"><span>${a}</span><p>${b}</p>${G.btn('say', i, '말하기')}</div>`).join('')}</div>`];
  const title = v => { document.body.classList.toggle('titled', v); $('title').hidden = !v; if (v) { $('tname').hidden = true; $('tpick').hidden = false; $('tpick').querySelector(pref.multi ? '[data-a=multi]' : '[data-a=solo]').focus({ preventScroll: true, focusVisible: false }); } };
  const lone = D.nobody; /* 이어 줄 서버가 없는 일반 주소: 다같이 놀기는 Claude 주소(D.home)로 안내합니다 */
  T.acts = {
    title: () => { G.act.brushEnd(); goHome(); G.close(); title(true); },
    // 놀이 화면에서 바로 오가기: 혼자 ↔ 다같이. 마을 이름을 아직 안 지었으면 이름 짓는 화면으로 갑니다
    swap: () => { G.act.brushEnd(); goHome(); G.close(); if (pref.multi) { T.acts.solo(); G.toast('혼자 놀래요로 왔어요'); } else if (lone()) G.show('goTown'); else if (pref.name) { $('tinput').value = pref.name; T.acts.multiGo(); G.toast('다같이 놀래요로 왔어요'); } else { title(true); T.acts.multi(); } },
    solo: () => { const was = pref.multi; G.enter(false); title(false); if (was && db && me) { deaf(); room && room.presence({ at: null, say: null }).catch(() => {}); unseat(); wroteSig = ''; db.doc('villages/' + me).delete().catch(() => {}); } },
    multi: () => { if (lone()) { G.show('goTown'); return; } $('tpick').hidden = true; $('tname').hidden = false; $('tinput').value = pref.name || ''; $('tinput').focus(); },
    multiGo: () => { const n = T.cleanName($('tinput').value); $('terr').textContent = n ? '' : '이름을 한 글자 이상 적어 주세요'; if (!n) return; pref.name = n; G.enter(true); G.savePref(); $('tinput').blur(); title(false); const on = state === 'on'; connect(); if (on) seat().then(() => { listen(); publish(); takeGifts(); pushVillage(true); }); },
    back: () => title(true), ride: () => { ride = !ride; SFX.play(ride ? 'neigh' : 'pop'); if (ride && spot.z > 3) spot = { x: spot.x, z: -1 }; publish(); }, reconnect: connect, goVisit: visit, goHome, sendGift, say: i => { const now = Date.now(); publish({ say: { i: +i, t: now } }); bubbles.set('me', { i: +i, until: now + 5000 }); G.close(); SFX.play('pop'); },
  };
  T.allow = new Set(['title', 'ride', 'goVisit', 'goHome', 'sendGift', 'say', 'open', 'close', 'sound', 'music', 'visit', 'reconnect', 'turn', 'village', 'spot', 'far', 'fair']); T.panels = new Set(['pals', 'talk', 'menu', 'story', 'help', 'tour', 'fairs']);
  // 화면에 그릴 사람들: 같은 마을에 있는 친구와, 남의 마을에 있을 때의 나
  T.people = () => {
    if (!pref || !pref.multi) return []; const out = peers().filter(near).slice(0, 12).map(p => { const q = p.presence; return { id: p.peer, name: T.cleanName(q.name) || '친구', skin: has(D.skins, q.skin) ? q.skin : 'basic', x: num(q.x, -30, 30, 0), z: num(q.z, -20, 30, 0), ride: q.ride === true }; });
    if (T.at) out.push({ id: 'me', name: pref.name, skin: skinOf(T.home), x: spot.x, z: spot.z, ride }); const now = Date.now(); for (const o of out) { const b = bubbles.get(o.id); if (b && b.until > now) o.say = SAY[b.i][0]; } return out;
  };
  T.labels = () => T.people().map(p => { const v = W.personTop(p.id); return v && ['who' + p.id, v, 'sign who' + (p.id === 'me' ? ' mine' : '') + (p.say ? ' say' : ''), 'open', 'talk', p.say ? `${p.say}<small>${esc(p.name)}</small>` : esc(p.name)]; }).filter(Boolean);
  let hudSig = '';
  T.hud = () => {
    const n = peers().length; $('pals').hidden = !pref.multi; const sw = pref.multi ? '혼자<br>놀기' : '같이<br>놀기'; if ($('mswap').dataset.m !== sw) { $('mswap').dataset.m = sw; $('mswap').innerHTML = sw; $('mswap').setAttribute('aria-label', pref.multi ? '혼자 놀래요로 넘어가기' : '다같이 놀래요로 넘어가기'); } G.set($('pals'), `${G.ic('harubang')}이웃${n ? `<em>${n}</em>` : ''}`);
    const sig = T.at ? T.at + sent[T.at] + nameOf(T.at) + ride : ''; if (sig !== hudSig) { hudSig = sig; $('visit').hidden = !T.at; if (T.at) $('visit').innerHTML = `<span>${esc(nameOf(T.at))} 마을<small>땅을 누르면 걸어가요</small></span><div class="bs">${G.btn('ride', '', ride ? '말에서 내리기' : '조랑말 타기', 0, 'alt')}${G.btn('open', 'talk', '인사')}${giftBtn(T.at)}${G.btn('goHome', '', '내 마을로')}</div>`; }
  };
  T.attach = g => {
    G = g; pref = g.pref; G.link = async () => { await connect(); return state === 'on'; }; if (root.BOARD) BOARD.attach(G); S.multi = () => !!pref.multi; S.people = () => T.mates() + 1; let wiping = 0; T.wiped = () => { if (!wiping) wiping = setTimeout(() => { wiping = 0; publish(); }, 1000); }; pref.name = T.cleanName(pref.name); G.P.pals = panel; G.P.talk = talkPanel; Object.assign(G.act, T.acts); $('tinput').addEventListener('keydown', e => { if (e.key === 'Enter') T.acts.multiGo(); });
    document.addEventListener('visibilitychange', () => { document.hidden ? deaf() : listen(); });
    setInterval(() => { if (!T.at && $('sheet').hidden) unwatch(); growTown(); if (!pref.multi || !me || document.hidden) return; hearOil(); pushGive(); pushVillage(false); if (!T.at) { const c = W.center(), x = num(c.x, -14, 14, 0), z = num(c.z, -12, .8, 0); if (Math.hypot(x - spot.x, z - spot.z) > 2.5) { spot = { x, z }; } } publish(null, 1); }, 1500);
  };
  T.start = () => title(true);
  root.TOWN = T;
})(typeof window !== 'undefined' ? window : globalThis);
