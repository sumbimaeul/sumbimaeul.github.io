// 다같이 놀기 서버(server/)와 이어 주는 것. town.js와 board.js가 Claude의 db·room·user와 똑같은 모양으로 쓸 수 있게 만듭니다.
(function (root) {
  const NET = {};
  const hex = n => Array.from(root.crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  const copy = v => v === null || v === undefined ? v : JSON.parse(JSON.stringify(v));
  NET.make = (url, opt) => {
    opt = opt || {}; const Sock = opt.WebSocket || root.WebSocket, store = opt.store || root.localStorage;
    const get = k => { try { return store.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { store.setItem(k, v); } catch (e) { } };
    let key = get('sumbi.key'); if (!/^[0-9a-f]{32}$/.test(key || '')) { key = hex(16); put('sumbi.key', key); }
    let ws = null, ready = false, me = null, peerId = null, owner = false, tries = 0, timer = null, beat = null, rid = 0, closed = false;
    const waiting = [], asks = new Map(), cols = new Map(), rooms = new Map();
    const send = o => { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; };
    // 연결될 때까지 잠깐 기다립니다 (길어야 8초)
    const when = () => ready ? Promise.resolve() : new Promise((ok, no) => { const w = { ok, t: setTimeout(() => { waiting.splice(waiting.indexOf(w), 1); no({ code: 'unavailable' }); }, opt.wait || 8000) }; waiting.push(w); open(); });
    const ask = async o => { await when(); const id = ++rid; return new Promise((ok, no) => { const a = { ok, no, docs: [], t: setTimeout(() => { asks.delete(id); no({ code: 'unavailable' }); }, 10000) }; asks.set(id, a); if (!send(Object.assign({ rid: id }, o))) { asks.delete(id); clearTimeout(a.t); no({ code: 'unavailable' }); } }); };
    const snapshot = c => ({ docs: [...c.docs].map(([id, data]) => ({ id, data: () => copy(data) })), metadata: { fromCache: false } });
    const tell = c => { if (c.due) return; c.due = setTimeout(() => { c.due = null; if (c.full) for (const l of c.subs) l(snapshot(c)); }, 0); };
    const people = r => [...r.map].map(([peer, v]) => ({ peer, by: v.by, kind: 'viewer', isMe: peer === peerId, presence: v.p }));
    const change = (r, peers, left) => { for (const l of r.subs) l({ peers, left }); };
    const got = m => {
      if (m.t === 'hi') {
        ready = true; tries = 0; me = m.id; peerId = m.peer; owner = !!m.owner;
        for (const [col, c] of cols) if (c.subs.size) { c.full = false; c.next = new Map(); send({ t: 'sub', col, limit: c.limit }); }
        for (const [name, r] of rooms) { r.map.clear(); send({ t: 'join', room: name }); if (Object.keys(r.mine).length) send({ t: 'pres', room: name, p: r.mine }); }
        for (const w of waiting.splice(0)) { clearTimeout(w.t); w.ok(); }
      } else if (m.t === 'snap') {
        const c = cols.get(m.col); if (!c) return;
        if (m.err) { for (const e of c.errs) e({ code: m.err }); return; }
        c.next = c.next || new Map(); for (const [id, d] of m.docs) c.next.set(id, d);
        if (!m.more) { c.docs = c.next; c.next = null; c.full = true; tell(c); }
      } else if (m.t === 'doc') {
        const c = cols.get(m.col); if (!c) return; for (const map of [c.docs, c.next]) if (map) m.data === null ? map.delete(m.id) : map.set(m.id, m.data); tell(c);
      } else if (m.t === 'res') {
        const a = asks.get(m.rid); if (!a) return; if (m.docs) { a.docs.push(...m.docs); if (m.more) return; }
        asks.delete(m.rid); clearTimeout(a.t); m.err ? a.no({ code: m.err }) : a.ok(m.docs ? { docs: a.docs } : m);
      } else if (m.t === 'peers') {
        const r = rooms.get(m.room); if (!r) return; const left = people(r).filter(p => !m.list.some(q => q.peer === p.peer));
        r.map = new Map(m.list.map(q => [q.peer, { by: q.by, p: q.p }])); r.seen = true; change(r, people(r), left);
      } else if (m.t === 'peer') {
        const r = rooms.get(m.room); if (!r) return; r.map.set(m.peer, { by: m.by, p: m.p }); change(r, people(r), []);
      } else if (m.t === 'left') {
        const r = rooms.get(m.room); if (!r) return; const was = people(r).filter(p => p.peer === m.peer); r.map.delete(m.peer); change(r, people(r), was);
      }
    };
    const drop = () => {
      ready = false; ws = null; clearInterval(beat);
      for (const [, a] of asks) { clearTimeout(a.t); a.no({ code: 'unavailable' }); } asks.clear();
      for (const [, r] of rooms) { const left = people(r); r.map.clear(); if (left.length) change(r, [], left); }
      if (!closed && !timer) timer = setTimeout(() => { timer = null; open(); }, Math.min(30000, 1000 * 2 ** Math.min(5, tries++)));
    };
    function open() {
      if (closed || ws) return; let s; try { s = ws = new Sock(url.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws'); } catch (e) { drop(); return; }
      s.onopen = () => { const o = { t: 'hello', key }, code = get('sumbi.owner'); if (code) o.owner = code; send(o); clearInterval(beat); beat = setInterval(() => { if (s.readyState === 1) s.send('ping'); }, 30000); };
      s.onmessage = e => { if (s !== ws || e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } got(m); };
      s.onclose = () => { if (s === ws) drop(); };
      s.onerror = () => { };
    }
    const col = name => { let c = cols.get(name); if (!c) cols.set(name, c = { docs: new Map(), next: null, full: false, subs: new Set(), errs: new Set(), limit: 200, due: null }); return c; };
    const db = {
      doc: path => { const [c, id] = path.split('/'); return {
        get: async () => { const m = await ask({ t: 'get', col: c, id }); return { exists: m.data !== null && m.data !== undefined, data: () => copy(m.data) }; },
        set: data => ask({ t: 'set', col: c, id, data }).then(() => { }),
        delete: () => ask({ t: 'del', col: c, id }).then(() => { }) }; },
      collection: name => ({ limit: n => ({
        get: async () => { const m = await ask({ t: 'list', col: name, limit: n }); return { docs: m.docs.map(([id, data]) => ({ id, data: () => copy(data) })), metadata: { fromCache: false } }; },
        onSnapshot: (ok, no) => { const c = col(name), l = s => ok(s), e = x => no && no(x); c.limit = Math.max(c.limit, n); c.subs.add(l); c.errs.add(e);
          if (c.full) setTimeout(() => { if (c.subs.has(l)) l(snapshot(c)); }, 0); else if (c.subs.size === 1 && ready) { c.next = new Map(); send({ t: 'sub', col: name, limit: c.limit }); } open();
          return () => { c.subs.delete(l); c.errs.delete(e); if (!c.subs.size) { c.full = false; c.next = null; c.docs = new Map(); send({ t: 'unsub', col: name }); } }; },
      }) }),
    };
    const room = name => {
      let r = rooms.get(name); if (!r) { rooms.set(name, r = { map: new Map(), mine: {}, subs: new Set(), seen: false }); if (ready) send({ t: 'join', room: name }); }
      return {
        presence: async patch => { Object.assign(r.mine, patch); if (!send({ t: 'pres', room: name, p: patch })) open(); },
        peers: () => people(r),
        onPeers: cb => { r.subs.add(cb); if (r.seen) setTimeout(() => { if (r.subs.has(cb)) cb({ peers: people(r), left: [] }); }, 0); return () => r.subs.delete(cb); },
        join: async other => { await when(); return room(other); },
        leave: async () => { rooms.delete(name); r.subs.clear(); send({ t: 'leave', room: name }); },
      };
    };
    return {
      use: async what => { await when(); if (what === 'db') return db; if (what === 'room') return room('lobby'); if (what === 'user') return { id: async () => me, can: async () => true, isOwner: async () => owner }; return null; },
      // 화면을 오래 덮어 두면 끊어서 데이터를 아끼고, 돌아오면 다시 잇습니다
      sleep: () => { closed = true; clearTimeout(timer); timer = null; if (ws) { const s = ws; drop(); try { s.close(1000); } catch (e) { } } },
      wake: () => { closed = false; tries = 0; open(); },
    };
  };
  if (typeof module !== 'undefined') module.exports = NET;
  if (!root.document) return;
  // 주인 코드: 게임주소/#owner=코드 로 한 번 들어오면 이 기기에 적어 두고, 주소에서는 바로 지웁니다
  const mine = /^#owner=([\w-]{12,64})$/.exec(location.hash);
  if (mine) { try { localStorage.setItem('sumbi.owner', mine[1]); } catch (e) { } history.replaceState(null, '', location.pathname + location.search); }
  let api = null, away = null;
  NET.claude = () => {
    if (!api) { api = NET.make(root.DATA.server); document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(api.sleep, 60000); else api.wake(); }); }
    return api;
  };
  root.NET = NET;
})(typeof window !== 'undefined' ? window : globalThis);
