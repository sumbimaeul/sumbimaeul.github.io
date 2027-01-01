// 이웃 소식판: 제주 바다 돕기 정보를 올리고 추천과 댓글을 답니다.
// 한 사람이 문서 하나(board/<내 id>)에 자기 글, 추천, 댓글, 신고를 모두 적고, 화면에서 모아 봅니다. 그래서 남의 글을 고치거나 추천을 여러 번 할 수 없습니다.
(function (root) {
  const B = {}, MAX = { posts: 10, say: 60, title: 40, body: 300, url: 300, talk: 150, tips: 10 }; B.MAX = MAX; B.HIDE = 3; // HIDE명이 신고하면 접어 둡니다
  B.KINDS = { help: '봉사', give: '후원', news: '소식' };
  const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  B.text = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
  B.link = v => { if (typeof v !== 'string' || v.length > MAX.url) return ''; try { const u = new URL(v.trim()); return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') ? u.href : ''; } catch (e) { return ''; } };
  const at = v => typeof v === 'number' && isFinite(v) ? Math.min(v, Date.now()) : 0, id = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v) ? v : '';
  B.clean = o => { o = obj(o); const marks = m => Object.fromEntries(Object.keys(obj(m)).slice(0, 500).filter(k => m[k] === 1).map(k => [k, 1])); return {
    name: B.text(o.name, 10) || '이웃', posts: list(o.posts, MAX.posts).map(p => ({ i: id(obj(p).i), t: has(B.KINDS, obj(p).t) ? p.t : 'news', h: B.text(obj(p).h, MAX.title), b: B.text(obj(p).b, MAX.body), u: B.link(obj(p).u), at: at(obj(p).at) })).filter(p => p.i && p.h),
    say: list(o.say, MAX.say).map(c => ({ i: id(obj(c).i), k: typeof obj(c).k === 'string' ? c.k.slice(0, 120) : '', b: B.text(obj(c).b, MAX.talk), at: at(obj(c).at) })).filter(c => c.i && c.k && c.b), up: marks(o.up), bad: marks(o.bad) }; };
  // 모든 문서를 글 목록으로 모읍니다
  B.gather = (docs, me) => {
    const L = [], by = new Map(); for (const [who, d] of docs) for (const p of d.posts) { const q = Object.assign({ key: who + '.' + p.i, who, name: d.name, up: 0, bad: 0, mine: who === me, upped: false, hid: false, say: [] }, p); L.push(q); by.set(q.key, q); }
    for (const [who, d] of docs) { for (const k in d.up) if (by.has(k)) { by.get(k).up++; if (who === me) by.get(k).upped = true; } for (const k in d.bad) if (by.has(k)) { by.get(k).bad++; if (who === me) by.get(k).hid = true; } for (const c of d.say) if (by.has(c.k)) by.get(c.k).say.push({ who, name: d.name, i: c.i, b: c.b, at: c.at, mine: who === me }); }
    for (const q of L) { q.say.sort((a, b) => a.at - b.at); q.fold = q.bad >= B.HIDE; } return L.filter(q => !q.hid).sort((a, b) => a.fold - b.fold || b.up - a.up || b.at - a.at);
  };
  // 제보: 누구나 보내고, 게임을 만든 사람이 확인해 허락한 것만 '제주 바다 돕기'에 올라갑니다
  // tips/<보낸 사람>은 보낸 사람과 만든 사람만 읽고, picks/<번호>는 모두 읽지만 만든 사람만 씁니다 (규칙은 아티팩트 선언에 있습니다)
  B.TIPS = { help: '자원봉사', give: '후원', sns: 'SNS 소식' };
  const item = p => ({ t: has(B.TIPS, obj(p).t) ? p.t : 'sns', h: B.text(obj(p).h, MAX.title), b: B.text(obj(p).b, MAX.body), u: B.link(obj(p).u), at: at(obj(p).at) });
  B.cleanTip = o => { o = obj(o); return { name: B.text(o.name, 10) || '이웃', tips: list(o.tips, MAX.tips).map(p => Object.assign({ i: id(obj(p).i) }, item(p))).filter(p => p.i && p.h) }; };
  B.cleanPick = o => Object.assign(item(o), { by: B.text(obj(o).by, 10) || '이웃' });
  if (typeof module !== 'undefined') module.exports = B; if (!root.document) return;

  const $ = i => document.getElementById(i), esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let G, db = null, me = null, docs = new Map(), ready = false, can = false, boss = false, state = 'off', busy = false, cur = '', arm = '';
  const posts = () => B.gather(docs, me), find = k => posts().find(p => p.key === k), nid = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const open = k => { G.show(k); };
  // 저장: 내 문서를 통째로 다시 씁니다. 먼저 서버 내용을 읽은 뒤에만, 한 번에 하나씩
  const write = async (who, edit) => {
    if (!db || !ready || busy || !can) { G.toast(can ? '잠시 뒤 다시 눌러 주세요' : '이 계정은 읽기만 할 수 있어요'); return false; } busy = true; const old = docs.get(who), d = JSON.parse(JSON.stringify(old || { name: '', posts: [], say: [], up: {}, bad: {} })); if (who === me) d.name = G.pref.name || '이웃'; edit(d); docs.set(who, B.clean(d));
    try { await db.doc('board/' + who).set(d); return true; } catch (e) { old ? docs.set(who, old) : docs.delete(who); if (e && e.code === 'invalid_argument') can = false; G.toast(can ? '지금은 저장할 수 없어요. 잠시 뒤 다시 해 보세요' : '이 계정은 읽기만 할 수 있어요'); return false; } finally { busy = false; }
  };
  let off = null, tips = new Map(), picks = new Map(), tipReady = false, tried = 0; // 소식판과 제보는 창을 열었을 때만 받아 데이터를 아낍니다
  const readTips = q => { if (!busy) tips = new Map(q.docs.map(x => [x.id, B.cleanTip(x.data())])); tipReady = true; };
  B.watch = () => {
    if (off || !db || !G || $('sheet').hidden) return;
    off = [db.collection('board').limit(500).onSnapshot(q => { if (!q.metadata.fromCache) ready = true; if (busy) return; docs = new Map(q.docs.map(x => [x.id, B.clean(x.data())])); }, () => { off = null; state = 'none'; db = null; }),
      db.collection('picks').limit(100).onSnapshot(q => { picks = new Map(q.docs.map(x => [x.id, B.cleanPick(x.data())]).filter(([, p]) => p.h)); }, () => {})];
    if (boss) off.push(db.collection('tips').limit(200).onSnapshot(q => { if (!q.metadata.fromCache) readTips(q); }, () => {}));
    else db.doc('tips/' + me).get().then(s => readTips({ docs: s.exists ? [{ id: me, data: () => s.data() }] : [] }), () => {});
  };
  setInterval(() => { if (off && $('sheet').hidden && !busy) { off.forEach(f => typeof f === 'function' && f()); off = null; ready = tipReady = false; } }, 2000);
  // 창을 열면 연결합니다. 실패해도 30초에 한 번만 다시 해 봅니다
  // '제주 바다 돕기'를 열어 본 사람 수를 셉니다: 한 사람당 한 번만 적고, 10분에 한 번만 다시 셉니다 (규칙은 sim.js의 S.spread)
  const KNOWN = 'sumbi.known', kn = { n: 0, me: 0, up: 0 }; let knownAt = 0; try { Object.assign(kn, JSON.parse(localStorage.getItem(KNOWN) || '{}')); } catch (e) { } root.SIM.known = Math.max(0, Math.min(99999, +kn.n || 0));
  const keep = () => { kn.n = root.SIM.known; try { localStorage.setItem(KNOWN, JSON.stringify(kn)); } catch (e) { } };
  const known = () => { if (!db || Date.now() - knownAt < 6e5) return; knownAt = Date.now(); db.collection('seen').limit(2000).get().then(q => { if (!q || !q.docs || (q.metadata && q.metadata.fromCache)) return; root.SIM.known = Math.max(q.docs.length, kn.me ? 1 : 0); keep(); }, () => {}); };
  const seen = () => { if (!kn.me) { kn.me = 1; root.SIM.known = Math.max(root.SIM.known, 1); keep(); } if (db && can && !kn.up && !busy) { kn.up = 1; keep(); db.doc('seen/' + me).set({ at: Date.now() }).then(() => { knownAt = 0; }, () => { kn.up = 0; keep(); }); } known(); };
  B.need = () => { seen(); if ((state === 'off' || state === 'none') && Date.now() - tried > 30000) { tried = Date.now(); state = 'wait'; Promise.resolve(G.link()).then(ok => { if (!ok && state === 'wait') state = 'none'; }); } B.watch(); };
  const tipWrite = async (who, edit) => {
    if (!db || busy || !can || !tipReady) { G.toast(can ? '잠시 뒤 다시 눌러 주세요' : '이 계정은 읽기만 할 수 있어요'); return false; } busy = true; const old = tips.get(who), d = JSON.parse(JSON.stringify(old || { name: '', tips: [] })); if (who === me) d.name = G.pref.name || '이웃'; edit(d);
    try { await db.doc('tips/' + who).set(d); tips.set(who, B.cleanTip(d)); return true; } catch (e) { G.toast('지금은 저장할 수 없어요. 잠시 뒤 다시 해 보세요'); return false; } finally { busy = false; }
  };
  const inbox = () => { const L = []; for (const [who, d] of tips) for (const p of d.tips) L.push(Object.assign({ key: who + '.' + p.i, who, name: d.name }, p)); return L.sort((a, b) => b.at - a.at); };
  B.inbox = () => boss ? inbox().length : 0;
  // '제주 바다 돕기'의 각 칸에 보이는, 허락받은 제보
  B.picked = t => [...picks].filter(([, p]) => p.t === t).sort((a, b) => b[1].at - a[1].at).map(([k, p]) => `<div class="row"><div>${esc(p.h)}${p.b ? `<p>${lines(p.b)}</p>` : ''}<small>${esc(p.by)} 님이 알려 준 정보</small></div><div class="bs">${p.u ? `<a class="btn" href="${esc(p.u)}" target="_blank" rel="noopener noreferrer nofollow">열기</a>` : ''}${boss ? G.btn('pickDel', esc(k), arm === 'p' + k ? '정말 내릴까요?' : '내리기', 0, 'alt') : ''}</div></div>`).join('');
  B.connect = async link => { // town.js가 연결되면 불러 줍니다
    if (state === 'on') return; db = link.db; me = link.me; state = 'on'; const u = link.user; try { can = await u.can('data.write') !== false; boss = (await u.isOwner()) === true; } catch (e) { }
    known();
    if (boss) try { db.collection('tips').limit(200).get().then(q => { const n = q.docs.reduce((a, x) => a + B.cleanTip(x.data()).tips.length, 0); if (n) G.toast(`새로 받은 정보가 ${n}개 있어요<br><small>제주 바다 돕기에서 확인해 주세요</small>`, 1); }, () => {}); } catch (e) { }
B.watch();
  };
  B.count = () => posts().filter(p => !p.fold).length;
  const when = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : m < 43200 ? `${Math.floor(m / 1440)}일 전` : '오래전'; };
  const lines = t => esc(t).replace(/\n/g, '<br>');
  const card = (p, full) => `<div class="post"><div class="meta"><b class="k-${p.t}">${B.KINDS[p.t]}</b><span>${esc(p.name)} · ${when(p.at)}</span></div>${p.fold && !full ? `<p>신고가 많아 접어 둔 글이에요.</p>${G.btn('postOpen', esc(p.key), '그래도 보기', 0, 'alt')}` : `<h4>${esc(p.h)}</h4>${p.b ? `<p>${lines(p.b)}</p>` : ''}${p.u ? `<a class="go" href="${esc(p.u)}" target="_blank" rel="noopener noreferrer nofollow">${esc(new URL(p.u).hostname)} 열기</a>` : ''}
    <div class="bs">${G.btn('postUp', esc(p.key), `추천 ${p.up}`, p.mine || !can, p.upped ? '' : 'alt')}${full ? '' : G.btn('postOpen', esc(p.key), `댓글 ${p.say.length}`, 0, 'alt')}${p.mine || boss ? G.btn('postDel', esc(p.key), arm === p.key ? '정말 지울까요?' : '지우기', 0, 'alt') : G.btn('postBad', esc(p.key), arm === p.key ? '신고하고 숨기기' : '신고', !can, 'alt')}</div>`}</div>`;
  const warn = '<p class="note">누구나 쓰는 글이라 확인되지 않은 정보예요. 개인 계좌로 돈을 보내지 말고, 공식 기관에 먼저 확인하세요.</p>';
  const lone = () => root.DATA.nobody(), away = () => root.DATA.server && !root.claude ? '<p>지금은 연결할 수 없어요. 잠시 뒤 다시 열어 주세요.</p>' : '<p>지금은 연결할 수 없어요. Claude에 로그인한 뒤 게임 링크로 열어 주세요.</p>', hop = t => `<p>${t}</p><div class="bs"><a class="btn" href="${root.DATA.home}" target="_blank" rel="noopener noreferrer">Claude 주소로 가기</a></div>`; /* 일반 주소에서는 여러 사람이 함께 쓰는 저장소가 없습니다 */
  const note = () => lone() ? hop('이웃 소식판은 여러 사람이 함께 쓰는 Claude 주소에서 열려요.') : state === 'none' || state === 'off' ? away() : state === 'wait' || !ready ? '<p>소식을 불러오는 중이에요.</p>' : !can ? '<p>이 계정은 읽기만 할 수 있어요. 글을 쓰려면 게임을 만든 사람에게 참여 권한을 받아야 해요.</p>' : '';
  const panels = {
    tipnew: () => { const L = (tips.get(me) || { tips: [] }).tips; return ['정보 보내기', `<p>제주 바다를 돕는 후원이나 봉사 정보를 알려 주세요. 게임을 만든 사람이 확인한 뒤 '제주 바다 돕기'에 올려요. 보낸 글은 보낸 사람과 만든 사람만 볼 수 있어요.</p>${lone() ? hop('정보 보내기는 Claude 주소에서 할 수 있어요.') : state === 'none' || state === 'off' ? away() : !tipReady ? '<p>불러오는 중이에요.</p>' : !can ? '<p>이 계정은 읽기만 할 수 있어서 보낼 수 없어요.</p>' : `<form id="pform"><label>종류<select id="pt"><option value="help">자원봉사</option><option value="give">후원</option><option value="sns">SNS 소식</option></select></label><label>제목<input id="ph" maxlength="${MAX.title}" autocomplete="off"></label><label>내용 (어디서 받는지, 언제까지인지)<textarea id="pb" rows="4" maxlength="${MAX.body}"></textarea></label><label>링크 (https로 시작, 없으면 비워 두세요)<input id="pu" type="url" maxlength="${MAX.url}" autocomplete="off"></label></form><p id="perr" role="alert"></p><div class="bs">${G.btn('tipSave', '', '보내기')}${G.btn('open', 'relief', '그만두기', 0, 'alt')}</div>`}${L.length ? `<h3>내가 보낸 정보 ${L.length}개</h3>${L.map(p => `<div class="talk"><small>${B.TIPS[p.t]} · 확인을 기다리고 있어요</small><p>${esc(p.h)}</p></div>`).join('')}` : ''}`]; },
    tips: () => { const L = inbox(); return ['받은 정보', `<p>올리기를 누른 것만 '제주 바다 돕기'에 모두에게 보여요. 올리기 전에 링크를 열어 확인해 주세요.</p>${!boss ? '<p>게임을 만든 사람만 볼 수 있어요.</p>' : !tipReady ? '<p>불러오는 중이에요.</p>' : !L.length ? '<p>새로 받은 정보가 없어요.</p>' : L.map(p => `<div class="post"><div class="meta"><b class="k-${p.t}">${B.TIPS[p.t]}</b><span>${esc(p.name)} · ${when(p.at)}</span></div><h4>${esc(p.h)}</h4>${p.b ? `<p>${lines(p.b)}</p>` : ''}${p.u ? `<a class="go" href="${esc(p.u)}" target="_blank" rel="noopener noreferrer nofollow">${esc(new URL(p.u).hostname)} 열기</a>` : ''}<div class="bs">${G.btn('tipOk', esc(p.key), '올리기')}${G.btn('tipNo', esc(p.key), arm === p.key ? '정말 지울까요?' : '지우기', 0, 'alt')}</div></div>`).join('')}<div class="bs">${G.btn('open', 'relief', '돌아가기', 0, 'alt')}</div>`]; },
    board: () => { B.watch(); const L = posts(); return ['이웃 소식판', `${warn}${note()}${can && ready ? `<div class="bs">${G.btn('postNew', '', '정보 올리기')}</div>` : ''}${L.map(p => card(p)).join('')}${ready && !L.length ? '<p>아직 올라온 정보가 없어요. 첫 소식을 남겨 주세요.</p>' : ''}<div class="bs">${G.btn('open', 'relief', '공식 창구 보기', 0, 'alt')}</div>`]; },
    post: () => { const p = find(cur); if (!p) return panels.board(); return ['이웃 소식', `${warn}${card(p, 1)}<h3>댓글 ${p.say.length}개</h3>${p.say.map(c => `<div class="talk"><small>${esc(c.name)} · ${when(c.at)}</small><p>${lines(c.b)}</p>${c.mine || boss ? G.btn('sayDel', esc(c.who + '.' + c.i), '지우기', 0, 'alt') : ''}</div>`).join('')}<div class="bs">${can && ready ? G.btn('sayNew', '', '댓글 쓰기') : ''}${G.btn('open', 'board', '목록으로', 0, 'alt')}</div>`]; },
    postnew: () => ['정보 올리기', `<form id="pform"><label>종류<select id="pt"><option value="help">봉사 모집</option><option value="give">후원</option><option value="news">소식</option></select></label><label>제목<input id="ph" maxlength="${MAX.title}" autocomplete="off"></label><label>내용 (언제, 어디서, 준비물)<textarea id="pb" rows="4" maxlength="${MAX.body}"></textarea></label><label>링크 (https로 시작, 없으면 비워 두세요)<input id="pu" type="url" maxlength="${MAX.url}" autocomplete="off"></label></form><p id="perr" role="alert"></p><p class="note">마을 이름과 함께 이 게임에 들어오는 모두에게 보여요. 전화번호나 계좌 같은 개인정보는 적지 마세요.</p><div class="bs">${G.btn('postSave', '', '올리기')}${G.btn('open', 'board', '그만두기', 0, 'alt')}</div>`],
    saynew: () => ['댓글 쓰기', `<form id="pform"><label>댓글<textarea id="cb" rows="3" maxlength="${MAX.talk}"></textarea></label></form><p id="perr" role="alert"></p><p class="note">마을 이름과 함께 모두에게 보여요. 개인정보는 적지 마세요.</p><div class="bs">${G.btn('saySave', '', '남기기')}${G.btn('postOpen', esc(cur), '그만두기', 0, 'alt')}</div>`],
  };
  const err = m => { $('perr').textContent = m; };
  const twice = (k, f) => { if (arm === k) { arm = ''; f(); } else { arm = k; setTimeout(() => { if (arm === k) arm = ''; }, 4000); } };
  const acts = {
    board: () => { arm = ''; tried = 0; B.need(); open('board'); },
    tipNew: () => { arm = ''; tried = 0; B.need(); open('tipnew'); },
    tipSave: async () => {
      const t = $('pt').value, h = B.text($('ph').value, MAX.title), b = B.text($('pb').value, MAX.body), raw = $('pu').value.trim(), u = B.link(raw); if (!h) return err('제목을 적어 주세요'); if (raw && !u) return err('링크는 https://로 시작하는 주소여야 해요'); if (!b && !u) return err('내용이나 링크 가운데 하나는 적어 주세요');
      const mine = tips.get(me); if (mine && mine.tips.length >= MAX.tips) return err(`확인을 기다리는 정보가 ${MAX.tips}개예요. 조금 뒤에 다시 보내 주세요`); if (await tipWrite(me, d => { d.tips.unshift({ i: nid(), t, h, b, u, at: Date.now() }); })) { G.toast('보냈어요. 확인한 뒤 올려 드릴게요'); open('relief'); }
    },
    tipOk: async k => { const p = inbox().find(q => q.key === k); if (!p || !boss || busy) return; try { await db.doc('picks/' + nid()).set({ t: p.t, h: p.h, b: p.b, u: p.u, at: Date.now(), by: p.name }); } catch (e) { G.toast('지금은 올릴 수 없어요. 잠시 뒤 다시 해 보세요'); return; } if (await tipWrite(p.who, d => { d.tips = d.tips.filter(q => q.i !== p.i); })) G.toast('제주 바다 돕기에 올렸어요'); },
    tipNo: k => twice(k, async () => { const p = inbox().find(q => q.key === k); if (p && await tipWrite(p.who, d => { d.tips = d.tips.filter(q => q.i !== p.i); })) G.toast('지웠어요'); }),
    pickDel: k => twice('p' + k, async () => { if (!boss || !db) return; try { await db.doc('picks/' + k).delete(); picks.delete(k); G.toast('제주 바다 돕기에서 내렸어요'); } catch (e) { G.toast('지금은 내릴 수 없어요'); } }),
    postOpen: k => { cur = k; arm = ''; open('post'); }, postNew: () => { open('postnew'); $('ph').focus({ preventScroll: true }); }, sayNew: () => { open('saynew'); $('cb').focus({ preventScroll: true }); },
    postUp: k => { const p = find(k); if (!p || p.mine) return; write(me, d => { d.up[k] ? delete d.up[k] : d.up[k] = 1; }); },
    postBad: k => twice(k, async () => { if (await write(me, d => { d.bad[k] = 1; })) { G.toast('신고했어요. 이 글은 이제 보이지 않아요'); open('board'); } }),
    postDel: k => twice(k, async () => { const p = find(k); if (p && await write(p.who, d => { d.posts = d.posts.filter(q => q.i !== p.i); })) { G.toast('글을 지웠어요'); open('board'); } }),
    sayDel: k => { const n = k.lastIndexOf('.'), who = k.slice(0, n), i = k.slice(n + 1); write(who, d => { d.say = d.say.filter(c => c.i !== i); }); },
    postSave: async () => {
      const t = $('pt').value, h = B.text($('ph').value, MAX.title), b = B.text($('pb').value, MAX.body), raw = $('pu').value.trim(), u = B.link(raw); if (!h) return err('제목을 적어 주세요'); if (raw && !u) return err('링크는 https://로 시작하는 주소여야 해요');
      const mine = docs.get(me); if (mine && mine.posts.length >= MAX.posts) return err(`글은 ${MAX.posts}개까지 올릴 수 있어요. 지난 글을 지워 주세요`); if (await write(me, d => { d.posts.unshift({ i: nid(), t, h, b, u, at: Date.now() }); })) { G.toast('소식을 올렸어요'); open('board'); }
    },
    saySave: async () => { const b = B.text($('cb').value, MAX.talk); if (!b) return err('댓글을 적어 주세요'); if (await write(me, d => { d.say = [...d.say, { i: nid(), k: cur, b, at: Date.now() }].slice(-MAX.say); })) open('post'); },
  };
  B.attach = g => { G = g; Object.assign(G.P, panels); Object.assign(G.act, acts); document.addEventListener('submit', e => e.preventDefault()); document.addEventListener('input', e => { if (e.target.closest('#pform')) err(''); }); };
  root.BOARD = B;
})(typeof window !== 'undefined' ? window : globalThis);
