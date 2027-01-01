// 게임 규칙(화면과 무관). Node에서 그대로 테스트할 수 있습니다.
(function (root) {
  const D = root.DATA || require('./data.js');
  const S = { state: null, on: () => {} };
  const emit = (t, d) => S.on(t, d || {});
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  S.item = k => D.species[k] || D.goods[k];

  const plot = (s, g) => ({ s, g, st: 0, x2: 0 });
  const zone = p => ({ reef: 0, rest: 0, cd: 0, plots: p });
  S.fresh = () => ({
    v: 1, coins: 100, pearls: 5, xp: 0, lvl: 1, h: 0.12, inv: {}, landRows: 4,
    zones: [zone([plot('miyeok', 1), plot('miyeok', 1), plot('sora', .85), plot('miyeok', 1), plot('sora', .4), plot('miyeok', .6)])],
    divers: [{ job: null }, { job: null }], queue: [],
    up: { breath: 0, net: 0, store: 0 }, autoOwned: false, auto: false, autosell: true, wf: 0,
    dem: {}, blds: [
      { id: 1, k: 'bulteok', c: 6, r: 0, q: [], done: [] },
      { id: 2, k: 'store', c: 3, r: 1, q: [], done: [] },
      { id: 3, k: 'market', c: 9, r: 1, q: [], done: [] },
      { id: 4, k: 'tangerine', c: 1, r: 0 }, { id: 5, k: 'flower', c: 12, r: 0 }, { id: 6, k: 'flower', c: 12, r: 1 },
      { id: 7, k: 'harubang', c: 5, r: 2 }, { id: 8, k: 'tangerine', c: 1, r: 2 }],
    nid: 9, orders: [], trash: [], trashT: 25, skins: ['basic'], guide: 0, guild: 0, clock: 0, real: true, easy: true, sea: -1, fest: null, gift: -1, guests: [], guestT: 4, quest: { i: 0, base: 0 }, seen: [], stats: {}, ts: Date.now(),
  });

  // 함께 키우는 마을: 모두가 모은 점수만큼 바당, 해녀, 건물, 꾸미기가 정해진 순서로 열립니다. s.town이 열린 칸 수입니다
  const SPOTS = { hoe: [[11, 3]], dry: [[1, 4]], kitchen: [[4, 4]], cafe: [[8, 4]], pigs: [[2, 7]], minbak: [[6, 7]], craft: [[11, 6]] };
  const PRETTY = [['harubang', 8, 2], ['camellia', 0, 1], ['flower', 0, 3], ['jeongnang', 7, 3], ['palm', 13, 0], ['deck', 6, 3], ['tangerine', 13, 5], ['cheongsa', 7, 5], ['jangdok', 3, 6], ['jeongja', 0, 6], ['heobeok', 4, 8], ['pony', 13, 8], ['choga', 9, 7], ['camellia', 5, 9], ['bangsatap', 10, 9], ['wall', 12, 9], ['wall', 13, 9], ['light', 0, 9],
    ['gosari', 4, 14], ['suguk', 6, 14], ['nokcha', 9, 14], ['cherry', 2, 14], ['swing', 7, 15], ['muhly', 11, 14], ['doltap', 4, 16], ['frame', 9, 16], ['haenyeosang', 6, 16], ['cherry', 12, 16], ['suguk', 1, 16], ['gotjawal', 7, 17]];
  const STEPS = (() => { const Z = Array.from({ length: 11 }, (_, i) => ({ t: 'zone', v: i + 1 })), H = Array.from({ length: 10 }, (_, i) => ({ t: 'hire', v: i + 2 })), B = Object.keys(SPOTS).map(k => ({ t: 'build', v: k, c: SPOTS[k][0][0], r: SPOTS[k][0][1] })), P = PRETTY.map(([v, c, r]) => ({ t: 'build', v, c, r })), L = [Z.shift()]; while (Z.length + H.length + B.length + P.length) for (const q of [P, B, H, P, Z, P]) if (q.length) L.push(q.shift()); L.forEach((q, i) => q.id = 101 + i); return L; })();
  S.STEPS = STEPS; S.inTown = () => S.state && S.state.town !== undefined;
  S.townAt = sum => { let n = 0; while (n < STEPS.length && sum >= D.town.need(n + 1)) n++; return n; };
  S.townSet = n => { // 새로 열린 칸들을 돌려줍니다. 이미 연 것은 닫지 않습니다
    const s = S.state, from = s.town; n = Math.min(STEPS.length, n); if (!(n > from)) return [];
    const L = STEPS.slice(from, n); s.town = n; s.lvl = 1 + Math.round(29 * n / STEPS.length); s.xp = 0;
    for (const q of L) {
      if (q.t === 'zone') s.zones.push(zone(S.mix().map(k => plot(k, .3)))); else if (q.t === 'hire') s.divers.push({ job: null });
      else { s.blds = s.blds.filter(b => b.id !== q.id); s.blds.push(Object.assign({ id: q.id, k: q.v, c: q.c, r: q.r }, D.buildings[q.v] ? { q: [], done: [] } : null)); const top = q.r + S.width(q.v); if (q.r < S.BACK) s.landRows = Math.max(s.landRows, top); else { s.landRows = S.MAXROWS; s.back = Math.max(s.back || 0, top - S.BACK); } }
    }
    return L;
  };
  // 바당 자리: 예전에 연 바당(wf개)은 앞바다 줄 그대로, 그 뒤로는 D.wrap 차례대로 섬을 둘러싸며 엽니다
  // 돌려주는 값: { n, row } 앞바다 줄 자리 n, 또는 { x, z, row } 섬 둘레 자리
  S.zoneSlot = (i, wf) => { wf = wf === undefined ? (S.state.wf || 0) : wf; if (i < wf) return { n: i, row: Math.floor(i / 3) }; let k = i - wf; for (const e of D.wrap) { if (typeof e === 'number') { if (e < wf) continue; if (!k--) return { n: e, row: Math.floor(e / 3) }; } else if (!k--) return { x: e[0], z: e[1], row: e[2] }; } const n = Math.max(9, Math.ceil(wf / 3) * 3) + k; return { n, row: Math.floor(n / 3) }; };
  S.zoneFront = i => { const q = S.zoneSlot(i); return q.n !== undefined || q.z > 5; }; // 앞바다에 있는 바당인지
  let rowsC = null; S.rows = () => { const s = S.state, n = s.zones.length; if (!rowsC || rowsC.s !== s || rowsC.n !== n || rowsC.wf !== s.wf) { let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, S.zoneSlot(i).row); rowsC = { s, n, wf: s.wf, v: r + 1 }; } return rowsC.v; }; // 앞바다가 몇 줄 깊이인지
  S.townNew = () => { const s = S.fresh(); Object.assign(s, { town: 0, mine: 0, sum: 0, guide: 99, era: D.townEra }); return s; };
  S.full = () => { const was = S.state; S.state = S.townNew(); S.townSet(STEPS.length); const s = S.state; Object.assign(s, { coins: 50000, pearls: 50, h: .82, skins: Object.keys(D.skins) }); S.state = was; return s; };
  // 혼자와 다같이가 함께 쓰는 주머니: 동전, 진주, 창고에 모은 것, 옷
  S.carry = (from, to) => { if (!from || !to) return; to.coins = from.coins; to.pearls = from.pearls; to.inv = Object.assign({}, from.inv); to.skins = [...new Set([...to.skins, ...from.skins])]; };
  // 예전 '함께하는 마을' 기록에서 처음에 거저 준 몫을 뺀, 직접 번 동전과 진주를 혼자 마을 지갑에 더해 새 공동 마을로 옮깁니다
  S.townFrom = (solo, old) => { const s = S.townNew(); if (solo) { S.carry(solo, s); s.got = solo.got; } if (old) { s.coins += Math.max(0, (old.coins || 0) - 50000); s.pearls += Math.max(0, (old.pearls || 0) - 50); s.got = Object.assign({}, s.got, old.got); } return s; };
  S.nature = () => { const s = S.state; return S.inTown() ? s.town / STEPS.length : Math.min(1, (s.lvl - 1) / 24); }; // 숲과 들이 자란 정도 0~1

  // ---- 계산식 ----
  S.need = l => Math.round(25 * Math.pow(l, 1.8));
  S.cap = () => 50 + 25 * S.state.up.store;
  S.count = () => Object.values(S.state.inv).reduce((a, b) => a + b, 0);
  S.nPlots = () => S.state.zones.length * 6;
  S.spoil = () => S.state.oil && S.state.oil.L.length ? D.spoil[S.multi() ? 'multi' : 'solo'] : null;
  S.growMul = () => 0.6 + 0.9 * S.state.h;
  S.charm = () => S.state.blds.reduce((a, b) => a + (D.decor[b.k] ? D.decor[b.k].charm : 0), 0);
  S.charmMul = () => 1 + 0.35 * S.charm() / (S.charm() + 60);
  // 제주 시각(KST, UTC+9). 기기 시간대와 상관없이 제주의 지금을 따릅니다
  S.now = () => Date.now();
  S.jeju = () => {
    const d = new Date(S.now() + 9 * 3600e3), h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
    const a = Math.cos((doy - 5) / 365.25 * Math.PI * 2), b = Math.cos((doy + 15) / 365.25 * Math.PI * 2); // 해 뜨고 지는 시각의 근삿값
    return { h, m: d.getUTCMonth() + 1, day: Math.floor((S.now() + 9 * 3600e3) / 864e5), rise: 6.52 + 1.1 * a, set: 18.62 - 1.15 * b };
  };
  S.season = () => S.state.real ? Math.floor((S.jeju().m + 9) % 12 / 3) : Math.floor(S.state.clock / D.SEASON) % 4;
  S.setReal = v => { S.state.real = v; S.state.gift = -1; };
  S.seasonLeft = () => D.SEASON - S.state.clock % D.SEASON;
  S.festOn = () => S.state.clock % D.SEASON >= D.FEST_AT;
  S.inSeason = k => D.seasons[S.season()].up.includes(k);
  S.festAll = () => !!S.state.fest && S.state.fest.wish.every(w => w.ok);
  S.seasonMul = k => (S.inSeason(k) ? 1.2 : 1) * (S.festAll() ? 1.2 : 1);
  S.guildMul = () => 1 + D.guildBonus * Math.min(D.guild.length - 1, S.state.guild || 0); // 해녀회 단계마다 해산물 값이 오릅니다
  S.price = k => S.item(k).price * S.seasonMul(k) * (0.9 + 0.3 * S.state.h) * S.charmMul() * S.guildMul() * (S.state.dem[k] || 1);
  S.stage = h => D.stages.filter(s => (h === undefined ? S.state.h : h) >= s.at).pop();
  S.diveTime = z => (5 + 1.2 * Math.floor(z / 3)) / (1 + 0.12 * S.state.up.breath);
  S.netChance = () => 1 - 1 / (1 + 0.12 * S.state.up.net);
  S.zoneCost = i => Math.round(200 * Math.pow(i, 2.5) / 10) * 10;
  S.zoneLv = i => 2 + Math.floor((i - 1) * 1.4);
  S.diverCost = () => Math.round(150 * Math.pow(2.3, S.state.divers.length - 2));
  S.upCost = k => Math.round({ breath: 120, net: 160, store: 100 }[k] * Math.pow(1.55, S.state.up[k]));
  S.landCost = () => Math.round(400 * Math.pow(2, S.state.landRows - 4));
  S.AUTO = { lv: 6, cost: 2500 };
  S.slots = () => 3;
  S.seedCost = () => 0; // 심는 건 모두 무료
  const burden = e => e < 0 && S.state.easy ? e * .1 : e; // 편하게 키우기에서는 마구 심어도 바다가 잘 지치지 않습니다
  S.rate = () => { // 현재 심은 구성으로 예상되는 균형점
    let g = 0, l = 0; const n = S.nPlots();
    for (const z of S.state.zones) { for (const p of z.plots) { const s = D.species[p.s], r = burden(s.eco) / s.grow * (S.inSeason(p.s) ? 1.5 : 1); r > 0 ? g += r : l -= r; } g += 6 * (0.004 + 0.008 * z.reef); }
    return { gain: g / n, loss: l / n, target: g / (g + l) };
  };

  // ---- 공용 ----
  let tapAt = 0; const give = n => { S.state.mine = (S.state.mine || 0) + n; };
  const stat = (k, n) => {
    S.state.stats[k] = (S.state.stats[k] || 0) + (n === undefined ? 1 : n); const g = S.inTown() && D.town.give[k]; if (!g) return; if (k === 'cheer' && !S.state.oil && (S.closed() > 0 || S.state.brk)) return; // 해녀가 쉬는 금채기와 단체 휴식에는 영차로 마을 점수가 오르지 않습니다
    if (g === 1) { const now = S.now(); if (now - tapAt < 1000 && now >= tapAt) return; tapAt = now; } give(g); // 빠르게 눌러도 1초에 1점
  };
  const shut = () => S.inTown() && (emit('fail', { msg: '이 마을은 모두가 함께 키워서 열어요' }), true);
  S.eco = d => {
    const s = S.state, a = 0.03 / S.nPlots() * d * (d > 0 ? S.spread() : 1);
    s.h = Math.min(0.995, Math.max(0.02, s.h + a * (d > 0 ? 1 - s.h : s.h)));
  };
  const gain = (coins, xp) => {
    const s = S.state; s.coins += Math.round(coins); if (S.inTown()) return; s.xp += Math.round(xp || 0);
    while (s.xp >= S.need(s.lvl)) { s.xp -= S.need(s.lvl); s.lvl++; s.pearls += 2; const c = 30 * s.lvl; s.coins += c; emit('level', { lvl: s.lvl, coins: c }); }
  };
  const pay = n => { if (S.state.coins < n) { emit('fail', { msg: `동전이 ${n - S.state.coins}개 부족해요` }); return false; } S.state.coins -= n; return true; };
  const lvOk = l => S.state.lvl >= l || (emit('fail', { msg: `레벨 ${l}에 열려요` }), false);
  const take = need => { for (const k in need) S.state.inv[k] -= need[k]; };
  S.hasItems = need => Object.keys(need).every(k => (S.state.inv[k] || 0) >= need[k]);
  const add = (k, n, at) => { // 창고가 차면 넘친 만큼 시장으로
    const s = S.state; if (s.easy) return easyAdd(k, n, at);
    const room = Math.max(0, S.cap() - S.count()), put = Math.min(room, n), over = n - put;
    if (put) s.inv[k] = (s.inv[k] || 0) + put;
    if (over) { const c = Math.max(1, Math.round(S.price(k) * over * 0.7)); gain(c, 0); emit('overflow', { k, n: over, coins: c, at }); }
  };

  // ---- 편하게 키우기: 해녀가 알아서 일하고, 쓸 만큼만 남긴 나머지는 바로 팔립니다 ----
  const KEEP = {}; for (const r of [...Object.values(D.recipes), ...Object.values(D.hoe)]) for (const k in r.in) KEEP[k] = Math.max(KEEP[k] || 0, r.in[k] + 2); KEEP.reef = 3;
  S.keep = k => { const s = S.state; let n = KEEP[k] || 2; for (const o of s.orders) n = Math.max(n, o.need[k] || 0); if (s.fest) for (const w of s.fest.wish) if (!w.ok && w.k === k) n = Math.max(n, w.n); return n; };
  const easyAdd = (k, n, at) => { const s = S.state, have = (s.inv[k] || 0) + n, out = Math.max(0, have - S.keep(k)), sold = Math.min(n, out); s.inv[k] = have - sold; if (sold) { const c = Math.max(1, Math.round(S.price(k) * sold)); stat('sold', sold); gain(c, c / 15); emit('overflow', { k, n: sold, coins: c, at }); } };
  S.cheerCoin = () => 1 + Math.floor(S.state.lvl / 6);
  S.cheer = () => { // 영차! 누를 때마다 물질과 성장이 조금씩 빨라집니다
    const s = S.state, gm = S.growMul(); if (!s.oil && S.closed() > 0) { for (const z of s.zones) if (z.rest > 0) z.rest = Math.max(.05, z.rest - 1); for (const d of s.divers) if (d.off > 0) d.off = Math.max(0, d.off - 1); stat('cheer'); emit('cheer', { coins: 0, rest: 1 }); return 0; } // 금채기에는 동전도 성장도 없이 남은 초만 1초씩 줄어듭니다 for (const z of s.zones) for (const p of z.plots) if (p.g < 1) p.g = Math.min(1, p.g + .35 * gm / D.species[p.s].grow); for (const d of s.divers) if (d.job) d.job.t = Math.min(d.job.dur, d.job.t + .35);
    stat('cheer'); const c = S.cheerCoin(); gain(c, 0); emit('cheer', { coins: c }); return c;
  };
  S.mix = () => { const open = Object.keys(D.species).filter(k => D.species[k].lv <= S.state.lvl), al = open.filter(k => D.species[k].algae).pop(), an = open.filter(k => !D.species[k].algae).slice(-3); return ['miyeok', an[0], al, an[1 % an.length], 'miyeok', an[2 % an.length]]; };
  const spot = S.spot = k => { const s = S.state; for (let r = 0; r < S.BACK + (s.back || 0); r++) for (let j = 0; j < S.COLS; j++) { const c = (6 + (j % 2 ? -1 : 1) * Math.ceil(j / 2) + S.COLS) % S.COLS; if (S.fits(k, c, r)) return { c, r }; } return null; };
  // 다음에 키울 것 하나를 골라 줍니다. 레벨이 안 된 것은 빼고, 꼭 필요한 것일수록 먼저 나옵니다
  S.nextGrow = () => {
    const s = S.state, L = [], put = (k, v, cost, w) => L.push({ k, v, cost, w: cost * w }), zi = s.zones.length;
    if (s.lvl >= S.zoneLv(zi)) put('zone', zi, S.zoneCost(zi), .35);
    if (s.divers.length < Math.min(12, 2 + Math.ceil(zi * .8))) put('hire', s.divers.length, S.diverCost(), .7);
    let full = false; for (const k in D.buildings) if (S.canBuild(k) && s.lvl >= (D.buildings[k].lv || 1)) spot(k) ? put('build', k, D.buildings[k].cost, .5) : full = true;
    const ds = Object.keys(D.decor).filter(k => s.lvl >= (D.decor[k].lv || 1)).sort((a, b) => s.blds.filter(x => x.k === a).length - s.blds.filter(x => x.k === b).length || D.decor[a].cost - D.decor[b].cost)[0];
    if (ds && s.blds.length < 8 + s.lvl * 1.5) spot(ds) ? put('build', ds, D.decor[ds].cost, 1.1) : full = true;
    if (full && s.landRows < S.MAXROWS) put('land', s.landRows, S.landCost(), .4); else if (full && (s.back || 0) < S.BACKROWS && s.lvl >= S.BACKLV) put('back', s.back || 0, S.backCost(), .4);
    put('breath', s.up.breath, S.upCost('breath'), 1); put('net', s.up.net, S.upCost('net'), 1);
    return L.sort((a, b) => a.w - b.w)[0];
  };
  S.grow = () => {
    const s = S.state, g = S.nextGrow(); if (s.coins < g.cost) { emit('fail', { msg: `동전 ${g.cost - Math.floor(s.coins)}개만 더 모으면 돼요` }); return false; } let ok = false;
    if (g.k === 'zone') { ok = S.buyZone(); } else if (g.k === 'hire') ok = S.hire(); else if (g.k === 'land') ok = S.expandLand(); else if (g.k === 'back') ok = S.expandBack(); else if (g.k === 'build') { const p = spot(g.v); ok = S.build(g.v, p.c, p.r); }
    else ok = S.upgrade(g.k);
    if (ok) stat('grow'); return ok && g;
  };
  const easyStep = () => {
    const s = S.state; S.harvestAll(); for (const g of s.guests) if (g.st === 'wait' && g.t < 117 && S.hasItems(D.hoe[g.k].in)) S.serve(g.id);
    for (const b of s.blds) { const d = D.buildings[b.k]; if (D.grow[b.k]) { if (b.g >= 1 && (b.k !== 'tangerine' || s.clock - (b.ripeAt = b.ripeAt || s.clock) >= D.grow.tangerine.hang)) { delete b.ripeAt; S.pickGrow(b.id); } continue; } /* 다 익은 귤은 hang초 동안 달려 있어 따 먹을 틈을 줍니다 */ if (!d || !d.recipes) continue; if (b.done.length) S.collect(b.id); if (b.q.length) continue;
      const r = d.recipes.filter(k => D.recipes[k].lv <= s.lvl && S.hasItems(D.recipes[k].in) && !(k === 'reef' && s.zones.every(z => z.reef >= 3))).sort((x, y) => (y === 'reef') - (x === 'reef') || D.goods[y].price - D.goods[x].price)[0]; if (r) S.cook(b.id, r); }
    if (s.inv.reef) { const i = s.zones.findIndex(z => z.reef < 3 && s.inv.reef >= z.reef + 1); if (i >= 0) S.placeReef(i); } if (s.inv.feed) S.useFeed(s.zones.length - 1);
    if (S.questNow() >= S.questDef().n) S.claim();
    if (s.closeAt === undefined) s.closeAt = s.clock + 180; // 금채기: 7분쯤마다 섬 전체가 함께 쉽니다
    if (!s.oil && s.lvl >= 3 && s.clock > s.closeAt && S.rest(0)) { s.closeAt = s.clock + 420; s.offAt = s.clock + S.REST + 60; }
    else if (!s.oil && s.divers.length > 2 && s.clock > (s.offAt || 0)) { s.offAt = s.clock + 95; dayOff(Math.floor(s.divers.length / 3), 70); } // 평소에는 셋 중 하나씩 돌아가며 쉽니다
  };

  // ---- 바다 ----
  S.ripe = p => p.g >= 1 && p.st === 0;
  S.harvest = (zi, pi) => {
    const s = S.state, z = s.zones[zi], p = z && z.plots[pi];
    if (!p || !S.ripe(p)) return false;
    if (z.rest > 0) { emit('fail', { msg: '금채기에는 바다를 쉬게 해요' }); return false; }
    if (s.brk) { emit('fail', { msg: '해녀들이 다 같이 쉬는 중이에요' }); return false; }
    if (!s.autosell && S.count() >= S.cap()) { emit('fail', { msg: '창고가 가득 찼어요' }); return false; }
    p.st = 1; s.queue.push([zi, pi]); emit('queued', { zi, pi }); return true;
  };
  S.harvestAll = () => { let n = 0; if (S.state.brk) return 0; S.state.zones.forEach((z, zi) => { if (z.rest <= 0) z.plots.forEach((p, pi) => { if (S.ripe(p) && S.harvest(zi, pi)) n++; }); }); return n; };
  S.ripeCount = () => S.state.zones.reduce((a, z) => a + (z.rest > 0 ? 0 : z.plots.filter(S.ripe).length), 0);
  const finish = (zi, pi) => {
    const s = S.state, z = s.zones[zi], p = z.plots[pi], was = p.was || p.s, sp = D.species[was]; p.was = null;
    let n = sp.yield; if (Math.random() < S.netChance()) n++; if (Math.random() < z.reef * 0.12) n++;
    if (p.x2) n *= 2;
    p.g = 0; p.st = 0; p.x2 = 0; p.e = 0;
    S.eco(burden(sp.eco)); add(was, n, [zi, pi]); if (sp.shell) add('shell', sp.shell, [zi, pi]);
    stat('harvest'); stat('h_' + was); emit('harvest', { zi, pi, k: was, n, shell: sp.shell });
    gain(0, 1 + sp.price * n / 8); if (s.easy && !p.mine) p.s = S.mix()[pi]; // 직접 심지 않은 자리는 새로 열린 종으로 저절로 바뀝니다
  };
  S.open = () => Object.keys(D.species).filter(k => D.species[k].lv <= S.state.lvl);
  S.paint = (zi, pi, k) => { // 쓸기만 해도 심어지는 붓. 'any'는 아무거나
    const z = S.state.zones[zi], p = z && z.plots[pi], L = S.open(); if (!p) return false; if (k === 'any') k = L.filter(x => x !== p.s)[Math.floor(Math.random() * (L.length - 1))]; if (!L.includes(k) || p.s === k) return false;
    if (p.st) p.was = p.was || p.s; else p.g = Math.min(p.g, .5); p.s = k; p.mine = 1; p.x2 = 0; stat('plant'); stat('p_' + k); emit('plant', { zi, pi, k }); return true;
  };
  S.plant = (zi, pi, k) => {
    const p = S.state.zones[zi].plots[pi];
    if (p.st || p.s === k || !lvOk(D.species[k].lv) || !pay(S.seedCost(k))) return false;
    p.s = k; p.g = 0; p.x2 = 0; p.mine = 1; stat('plant'); stat('p_' + k); emit('plant', { zi, pi, k }); return true;
  };
  S.buyZone = () => {
    if (shut()) return false;
    const s = S.state, i = s.zones.length;
    if (!lvOk(S.zoneLv(i)) || !pay(S.zoneCost(i))) return false;
    s.zones.push(zone((s.easy ? S.mix() : ['miyeok', 'sora', 'miyeok', 'sora', 'miyeok', 'sora']).map(k => plot(k, .3)))); gain(0, 20 * i); emit('zone', { i }); return true;
  };
  S.placeReef = zi => {
    const s = S.state, z = s.zones[zi], n = z.reef + 1;
    if (z.reef >= 3 || !S.hasItems({ reef: n })) return false;
    take({ reef: n }); z.reef++; S.eco(12 * n); stat('reef'); gain(0, 25 * n); emit('reef', { zi }); return true;
  };
  S.useFeed = zi => {
    const z = S.state.zones[zi]; if (!S.hasItems({ feed: 1 })) return false;
    take({ feed: 1 }); z.plots.forEach(p => { if (p.st === 0) p.g = Math.min(1, p.g + Math.min(.6, 120 / D.species[p.s].grow)); }); S.eco(4); emit('feed', { zi }); return true;
  };
  S.REST = 90; S.RESTCD = 300;
  const s0 = () => S.state; let turnNo = 0;
  const dayOff = (n, sec) => { const L = S.state.divers, f = L.filter(d => !(d.off > 0)); for (let i = 0; i < n && f.length > 1; i++) { f.splice(turnNo++ % f.length, 1)[0].off = sec; } }; // 쉬는 차례: 물질을 마치면 놀러 나갑니다
  // 인어가 건넨 바다 쓰레기는 바로 재활용되어 바다를 맑게 합니다. [전, 후] 건강을 돌려줍니다
  S.mermaid = () => { const s = S.state, from = s.h; s.h = Math.min(1, s.h + D.mermaid.clean); stat('mer_trash', D.mermaid.trash); return [from, s.h]; };
  // 금채기에는 모든 바당이 함께 쉬고, 해녀도 하던 물질만 마치면 모두 놀러 나갑니다
  S.closed = () => Math.max(0, ...S.state.zones.map(z => z.rest));
  // 단체 휴식: 다시 누를 때까지 모든 해녀가 놀고, 바다의 해산물은 그대로 자랍니다
  S.breakAll = on => {
    const s = S.state; if (!!s.brk === on) return; if (on && s.oil) { emit('fail', { msg: '기름띠를 다 닦을 때까지는 쉴 수 없어요' }); return; } s.brk = on;
    if (on) { s.queue = []; for (const z of s.zones) for (const p of z.plots) if (p.st === 1) p.st = 0; for (const d of s.divers) d.off = Math.max(d.off || 0, 40); }
    else if (!S.closed()) { for (const d of s.divers) d.off = 0; s.offAt = s.clock + 60; }
    emit('brk', { on });
  };
  S.rest = zi => {
    const s = S.state; if (!s.zones[zi] || S.closed() > 0 || s.zones[zi].cd > 0) return false; if (s.oil) { emit('fail', { msg: '기름띠를 다 닦을 때까지는 쉴 수 없어요' }); return false; }
    s.queue = []; for (const z of s.zones) { z.rest = S.REST; for (const p of z.plots) if (p.st === 1) p.st = 0; }
    for (const d of s.divers) d.off = S.REST - (d.job ? d.job.dur - d.job.t : 0); stat('rest'); emit('rest', { zi }); return true;
  };
  // 거북이와 돌고래가 들러 한 자리를 먹습니다. 먹힌 자리는 비었다가, 남기고 간 거름으로 더 빨리 다시 자라고 바다도 조금 맑아집니다
  const graze = dt => {
    if (S.state.oil) { const e = S.state.eat; if (e && !e.done) { for (const pi of [e.pi, ...(e.more || [])]) { const p = S.state.zones[e.zi].plots[pi]; if (p.st === 3) p.st = 0; } e.done = e.scared = 1; e.t = D.graze.come + D.graze.eat; } if (!e) return; } // 기름띠가 뜨면 먹다 말고 도망갑니다
    const s = S.state, G = D.graze, rich = s.h >= G.rich.at, every = rich ? G.rich.every : G.every; let e = s.eat;
    if (!e) {
      if (s.guide < 99 || s.h < G.from) return; /* 바다 건강이 from(70%)은 되어야 돌고래와 거북이가 먹으러 옵니다 */ if (s.eatAt === undefined) s.eatAt = s.clock + every / 2; if (rich) s.eatAt = Math.min(s.eatAt, s.clock + every); if (s.clock < s.eatAt) return; let L = []; s.eatAt = s.clock + every;
      s.zones.forEach((z, zi) => z.rest > 0 || z.plots.forEach((p, pi) => { if (p.st === 0 && p.g >= .5) L.push([zi, pi]); })); if (!L.length) { s.eatAt = s.clock + 5; return; }
      const dear = ([a, b]) => D.species[s.zones[a].plots[b].s].price >= 80; if (rich && L.some(dear)) L = L.filter(dear);
      const [zi, pi] = L[Math.floor(Math.random() * L.length)], p = s.zones[zi].plots[pi], more = []; p.st = 3;
      if (rich) s.zones[zi].plots.map((q, i) => [q, i]).filter(([q]) => q.st === 0 && q.g >= .5).sort(([a], [b]) => D.species[b.s].price - D.species[a.s].price).slice(0, G.rich.n - 1).forEach(([q, i]) => { q.st = 3; more.push(i); }); s.eatN = (s.eatN || 0) + 1; s.eat = { zi, pi, k: p.s === 'muneo' || !D.species[p.s].algae && s.eatN % 2 ? 'dolphin' : 'turtle', t: 0, more }; return;
    }
    e.t += dt;
    if (!e.done && e.t >= G.come + G.eat) {
      e.done = 1; s.h = Math.min(1, s.h + G.clean);
      for (const pi of [e.pi, ...(e.more || [])]) { const p = s.zones[e.zi].plots[pi]; p.g = 0; p.st = 0; p.x2 = 0; p.e = 1; p.was = null; stat('graze'); emit('graze', { zi: e.zi, pi, k: e.k, s: p.s, rich: !!(e.more && e.more.length) }); }
    }
    if (e.t >= G.come + G.eat + G.leave) s.eat = null;
  };
  // 별주부전 식구들의 선물: 용왕은 바당을 한 뼘 키우고, 토끼는 동전을, 자라는 껍데기를 줍니다
  S.lucky = () => { const s = S.state, n = D.charm.coins + s.lvl * 5; s.coins += n; s.pearls++; return n; }; // 거북이나 돌고래를 만난 행운. (이름이 마을 매력 S.charm과 겹쳐서, 값을 계산할 때마다 동전과 진주가 들어오던 잘못을 고쳤습니다)
  // 토속신이 둘러보고 떠나며 주는 복: 바당의 해산물이 자라고 바다가 조금 맑아집니다. 설문대할망은 동전도 두고 갑니다
  S.bless = k => { const s = S.state; for (const z of s.zones) for (const p of z.plots) if (p.st === 0 && p.g < 1) p.g = Math.min(1, p.g + D.gods.grow); s.h = Math.min(1, s.h + D.gods.clean); stat('god_' + k); if (k !== 'seolmundae') return 0; const c = 30 + 10 * s.lvl; gain(c, 2); return c; };
  S.tale = k => {
    const s = S.state; stat('tale_' + k); if (k === 'king') { for (const z of s.zones) for (const p of z.plots) if (p.st === 0) p.g = Math.min(1, p.g + .5); s.pearls += 2; return 2; }
    if (k === 'rabbit') { const c = 40 + 20 * s.lvl; gain(c, 2); s.pearls += 1; return c; } add('shell', 3); gain(20 + 5 * s.lvl, 1); return 3;
  };
  // 기름띠 닦기: 누르면 한 번 닦이고, 가만히 두어도 해녀와 이웃이 차례로 닦습니다. 벌칙은 없습니다
  S.multi = () => false; // 다같이 놀래요인지 (town.js가 알려 줍니다)
  S.oilRule = () => Object.assign({ team: 1 }, D.oil, S.multi() ? D.oil.multi : null);
  // 함께 닦기: 실제 시각으로 회차를 세어 모두에게 같은 기름띠가 뜹니다. 서로 닦은 횟수를 주고받아 합칩니다
  S.people = () => 1; // 지금 접속한 사람 수 (나 포함). town.js가 알려 줍니다
  S.round = () => Math.floor(S.now() / 1000 / D.oil.multi.cycle);
  S.known = 0; // '제주 바다 돕기' 안내를 열어 본 사람 수 (board.js가 알려 줍니다). 많이 알려질수록 바다가 빨리 회복됩니다
  S.spread = () => 1 + Math.min(D.relief.spread.max, Math.max(0, S.known) * D.relief.spread.per);
  // 기름띠가 떠도 바다 건강이 이 아래로는 내려가지 않습니다. 다같이에서는 접속한 사람이 많을수록 풍요의 바다 가까이 버팁니다
  S.oilFloor = () => { const M = D.oil.multi; return S.multi() ? M.floor + (M.rich - M.floor) * Math.min(1, (S.people() - 1) / (M.crowd - 1)) : .02; };
  let heard = { e: -1, m: {} }, ebbing = 0, crowd = { top: 0, low: 0, at: -1e9 }, since = { e: -1, at: 0 };
  // 같은 회차 안에서 기름띠가 다시 퍼진 횟수. 이웃과 주고받아, 한 사람에게 다시 퍼지면 같은 방 모두에게 다시 퍼집니다
  const oilGen = s => s.oilGen && s.oilGen.e === s.oilSeen ? s.oilGen.g : 0;
  S.oilEbb = (g, quiet) => { const s = S.state; if (!S.multi() || s.oilSeen === undefined || s.guide < 99) return false; s.oil = null; s.vol = 0; s.oilGen = { e: s.oilSeen, g }; crowd.top = S.people(); crowd.low = 0; crowd.at = S.now(); ebbing = quiet ? 2 : 1; const ok = S.oilStart(s.oilSeen); ebbing = 0; return ok; };
  const stepEbb = dt => { const s = S.state, E = D.oil.multi.ebb, n = S.people(); if (since.e !== s.oilSeen) since = { e: s.oilSeen, at: S.now() }; if (n >= crowd.top) { crowd.top = n; crowd.low = 0; return; } if (crowd.top - n < Math.max(1, Math.round(crowd.top * E.part))) { crowd.low = 0; return; }
    if ((crowd.low += dt) < E.hold) return; crowd.top = n; crowd.low = 0; if (S.now() - crowd.at < E.wait * 1000) return; crowd.at = S.now(); S.oilEbb(oilGen(s) + 1); };
  S.oilShare = s => { // 이웃에게 보낼 것: 회차, 내가 닦은 횟수, 다 닦인 자리
    if (!s || s.oilSeen === undefined) return null; const o = s.oil && s.oil.e === s.oilSeen ? s.oil : null, n = D.oil.multi.n, left = new Set(o ? o.L.map(q => q.id) : []); return { e: s.oilSeen, g: oilGen(s), w: o ? o.w : {}, d: Array.from({ length: n }, (_, i) => i).filter(i => !left.has(i)) };
  };
  S.oilHear = (who, name, q) => {
    const s = S.state; if (q && typeof q === 'object' && q.e === s.oilSeen && Number.isInteger(q.g) && q.g > oilGen(s) && q.g < 50) S.oilEbb(q.g, S.now() - since.at < 20000); /* 이웃에게 다시 퍼졌으면 나에게도. 막 들어온 사람에게는 알림 없이 맞춥니다 */
    const o = s.oil, g = oilGen(s); if (!o || !q || typeof q !== 'object' || o.e === undefined || q.e !== o.e || (q.g || 0) !== g) return; if (heard.e !== o.e || heard.g !== g) heard = { e: o.e, g, m: {} };
    const was = heard.m[who] = heard.m[who] || {}, w = q.w && typeof q.w === 'object' ? q.w : {}, done = Array.isArray(q.d) ? q.d.slice(0, 20) : [];
    for (const k of [...o.L]) { const c = has(w, k.id) && Number.isFinite(w[k.id]) ? Math.max(0, Math.min(S.oilRule().wipe, w[k.id])) : 0, n = c - (was[k.id] || 0); if (n > 0) { was[k.id] = c; if (!o.with.includes(name) && o.with.length < 12) o.with.push(name); emit('mate', { x: k.x, z: k.z, name }); } const hit = done.includes(k.id) ? k.hp : n; if (hit > 0) S.wipe(k.id, hit); if (!s.oil) return; }
  };
  S.oilStart = e => {
    const s = S.state, G = S.oilRule(); if (s.oil) return false; const Z = S.rows() * 9.4;
    s.oil = { n: G.n, L: Array.from({ length: G.n }, (_, i) => ({ id: i, x: [-5.6, 5.4, -.6, 6, -6, -10.8, 10.8, 3.8, -4.4, 11][i % 10] + Math.random() * 1.2 - .6, z: 6 + (Z + 1.5) * [.04, .12, 1, .8, .86, .45, .4, 1, 1, .95][i % 10] + [0, 0, 0, 0, 0, 0, 0, 4, 4.4, 2][i % 10], hp: G.wipe })) }; if (e !== undefined) Object.assign(s.oil, { e, w: {}, with: [] }); const to = Math.min(s.h, Math.max(S.oilFloor(), s.h - D.oil.drop)), lost = s.h - to; s.h = to; s.oilLost = Math.min(D.oil.drop, (s.oilLost || 0) + lost); emit('oil', { lost, ebb: ebbing === 1, quiet: ebbing === 2 }); return true;
  };
  // 진주로 자원봉사자를 모십니다: time초 동안 바닷가에 모여 기름띠를 한 곳씩 빠르게 닦아 줍니다 (D.oil.vol)
  S.volunteer = () => { const s = S.state, V = D.oil.vol; if (!s.oil || !s.oil.L.length) return false; if (s.vol > 0) { emit('fail', { msg: '자원봉사자들이 이미 닦고 있어요' }); return false; } if (s.pearls < V.cost) { emit('fail', { msg: `진주가 ${V.cost - s.pearls}개 부족해요` }); return false; } s.pearls -= V.cost; s.vol = V.time; stat('vol'); emit('vol', { n: V.n, time: V.time }); return true; };
  const oilEnd = () => { const s = S.state; if (!s.oil || s.oil.L.length) return; const from = s.h, mates = s.oil.with || [], slow = S.multi(); s.h = Math.min(1, s.h + D.oil.clean + (slow ? 0 : s.oilLost || 0)); if (!slow) s.oilLost = 0; s.oil = null; /* 다같이에서는 잃었던 건강이 한꺼번에 돌아오지 않고 천천히 돌아옵니다 (D.oil.multi.mend) */ s.oilAt = s.clock + S.oilRule().every; stat('oil'); emit('oilEnd', { from, to: s.h, mates, slow }); };
  S.wipe = (id, by) => {
    const s = S.state, o = s.oil && s.oil.L.find(q => q.id === id); if (!o) return false; const mine = by === undefined, n = !mine ? by : (S.multi() ? Math.max(1, S.people()) : 1); o.hp -= n; if (mine) { if (s.oil.w) s.oil.w[id] = Math.min(S.oilRule().wipe, (s.oil.w[id] || 0) + n); emit('wipe', { x: o.x, z: o.z, left: Math.max(0, o.hp), n }); }
    if (o.hp <= 1e-6) { s.oil.L.splice(s.oil.L.indexOf(o), 1); stat('wipe'); emit('wiped', { x: o.x, z: o.z, left: s.oil.L.length }); oilEnd(); } return true;
  };
  const stepOil = dt => { const s = S.state; if (s.guide < 99) return; if (s.vol > 0) { s.vol = s.oil ? Math.max(0, s.vol - dt) : 0; const o = s.oil && s.oil.L[s.oil.L.length - 1]; if (o) S.wipe(o.id, dt * S.oilRule().wipe / D.oil.vol.per); if (!s.oil) s.vol = 0; } if (S.multi()) { const f = S.oilFloor(); if (s.h < f) { const up = Math.min(f - s.h, D.oil.multi.lift * dt); s.h += up; if (s.oilLost) s.oilLost = Math.max(0, s.oilLost - up); } if (!s.oil && s.oilLost > 0) { const up = Math.min(s.oilLost, D.oil.multi.mend * dt); s.h = Math.min(1, s.h + up); s.oilLost = s.h >= .995 ? 0 : s.oilLost - up; } } // 사람이 모이면 바다가 풍요의 바다 가까이 올라옵니다
    if (S.multi()) stepEbb(dt);
    if (S.multi() && S.now() / 1000 % D.oil.multi.cycle > D.oil.multi.stay) { if (s.oil) { s.oil = null; s.oilLost = 0; emit('oilFade'); } s.oilSeen = S.round(); return; } // 다 못 닦은 기름띠는 stay초 뒤 파도에 흩어지고, 나빠진 바다 건강은 그대로 남습니다
    if (S.multi() && s.oilSeen !== S.round()) { s.oil = null; s.oilSeen = S.round(); if (s.h < D.oil.calm.at || s.oilSeen % D.oil.calm.x === 0) S.oilStart(s.oilSeen); return; } /* 바다가 아주 건강하면 세 번에 한 번만 옵니다 */ if (s.oil) { const G = S.oilRule(); const help = 1 + s.divers.filter(d => !d.job && d.off > 0).length * D.oil.help; // 기름띠가 떠 있으면 쉬던 해녀도 모두 바닷가로 나와 닦습니다
      s.oil.L.length ? s.oil.L.slice(0, G.team).forEach(o => S.wipe(o.id, dt * G.self * help)) : oilEnd(); return; } const G = S.oilRule(); if (s.oilAt === undefined) s.oilAt = s.clock + G.first; if (!S.multi() && s.clock >= s.oilAt + (s.h >= D.oil.calm.at ? G.every * (D.oil.calm.x - 1) : 0)) S.oilStart(); };
  S.pickTrash = id => {
    const s = S.state, i = s.trash.findIndex(t => t.id === id); if (i < 0) return false;
    s.trash.splice(i, 1); S.eco(3 * Math.sqrt(s.zones.length)); stat('trash'); const c = 5 + 3 * s.lvl; gain(c, 3 + s.lvl); emit('trash', { id, coins: c }); return true;
  };

  // ---- 판매 ----
  S.quote = (k, n) => { let d = S.state.dem[k] || 1, t = 0; const b = S.price(k) / d; for (let i = 0; i < n; i++) { t += b * d; d = Math.max(.5, d * .985); } return { total: Math.max(1, Math.round(t)), d }; };
  S.sell = (k, n) => {
    const s = S.state; n = Math.min(n, s.inv[k] || 0); if (n <= 0) return 0;
    const q = S.quote(k, n); s.inv[k] -= n; s.dem[k] = q.d; gain(q.total, q.total / 15); stat('sold', n); emit('sell', { k, n, coins: q.total }); return q.total;
  };
  const goodsPool = () => {
    const s = S.state, own = b => s.blds.some(x => x.k === b), pool = Object.keys(D.species).filter(k => D.species[k].lv <= s.lvl);
    for (const b of ['dry', 'kitchen', 'cafe']) if (own(b)) D.buildings[b].recipes.forEach(r => D.recipes[r].lv <= s.lvl && pool.push(r));
    if (own('tangerine')) pool.push('gyul'); if (own('pigs')) pool.push('pork');
    return pool;
  };
  const makeFest = () => { // 축제 소원 세 가지. 제철 해산물이 먼저 나옵니다
    const s = S.state, pool = goodsPool().map(k => [S.inSeason(k) ? -1 : Math.random(), k]).sort((a, b) => a[0] - b[0]).slice(0, 3);
    return { wish: pool.map(([, k]) => { const n = Math.max(1, Math.min(15, Math.round(30 * Math.pow(s.lvl, 1.3) / S.item(k).price))); return { k, n, coins: Math.round(S.item(k).price * n * 2.2 + 10), ok: false }; }) };
  };
  S.grant = i => {
    const s = S.state, w = s.fest && s.fest.wish[i]; if (!w || w.ok || !S.hasItems({ [w.k]: w.n })) return false;
    take({ [w.k]: w.n }); w.ok = true; s.pearls++; emit('wish', { k: w.k, coins: w.coins }); gain(w.coins, 5 + w.coins / 8);
    if (S.festAll()) { const se = D.seasons[S.season()], c = 80 * s.lvl; s.pearls += 5; stat('fest_' + se.k); emit('festDone', { se, coins: c }); gain(c, 10 * s.lvl); }
    return true;
  };
  const giftKey = () => S.state.real ? S.jeju().day : Math.floor(S.state.clock / D.SEASON); // 실제 시간이면 하루 한 번
  S.giftReady = () => S.state.gift !== giftKey();
  S.takeGift = () => { const s = S.state; if (!S.giftReady()) return false; s.gift = giftKey(); const c = 30 + 40 * s.lvl; s.pearls++; emit('gift', { coins: c, hol: D.seasons[S.season()].hol }); gain(c, 5); return true; };
  // ---- 횟집 ----
  S.hoePrice = k => { const d = D.hoe[k]; return Math.round(Object.keys(d.in).reduce((a, i) => a + S.price(i) / (S.state.dem[i] || 1) * d.in[i], 0) * D.HOE_MUL); };
  S.hoeBld = () => S.state.blds.find(b => b.k === 'hoe');
  S.serve = id => {
    const s = S.state, g = s.guests.find(x => x.id === id); if (!g || g.st !== 'wait') return false; const d = D.hoe[g.k];
    if (!S.hasItems(d.in)) { emit('fail', { msg: `${d.name} 재료가 부족해요: ${Object.keys(d.in).map(i => `${S.item(i).name} ${s.inv[i] || 0}/${d.in[i]}`).join(', ')}` }); return false; }
    take(d.in); g.st = 'cut'; g.t = 4; emit('cut', { g }); return true;
  };
  const stepGuests = dt => {
    const s = S.state; if (!S.hoeBld()) return;
    if ((s.guestT -= dt) <= 0) {
      s.guestT = (9 + Math.random() * 9) * (s.blds.some(b => b.k === 'minbak') ? .7 : 1); // 민박이 있으면 손님이 더 자주 옵니다
      const seat = [0, 1, 2, 3].find(i => !s.guests.some(g => g.seat === i));
      if (seat !== undefined) { const m = Object.keys(D.hoe).filter(k => D.hoe[k].lv <= s.lvl && (!D.hoe[k].bld || s.blds.some(b => b.k === D.hoe[k].bld))), g = { id: s.nid++, seat, v: Math.floor(Math.random() * D.guests.length), k: m[Math.floor(Math.random() * m.length)], st: 'come', t: 5 }; s.guests.push(g); emit('guest', { g }); }
    }
    for (const g of [...s.guests]) {
      g.t -= dt; if (g.t > 0) continue;
      if (g.st === 'come') { g.st = 'wait'; g.t = 120; } else if (g.st === 'cut') { g.st = 'eat'; g.t = 7; emit('served', { g }); }
      else if (g.st === 'eat') { const c = S.hoePrice(g.k); g.st = 'go'; g.t = 4; stat('served'); emit('paid', { g, coins: c }); gain(c, 3 + c / 8); }
      else if (g.st === 'wait') { g.st = 'go'; g.t = 4; } else s.guests.splice(s.guests.indexOf(g), 1);
    }
  };
  // ---- 감귤나무 ----
  S.growTime = b => D.grow[b.k].time / (b.k === 'tangerine' ? S.gyulSpeed() : 1);
  S.stayFee = () => Math.round((25 + 14 * S.state.lvl) * S.charmMul());
  // 귤 따 먹기: 감귤나무를 누를 때마다 한 알씩 따서 한 입. 다 익은 나무 하나에 D.grow.tangerine.n알, 10알째마다 진주 1개
  S.pluck = id => { const s = S.state, b = s.blds.find(x => x.id === id), one = 1 / D.grow.tangerine.n, g = b && (b.g === undefined ? 1 : b.g); if (!b || b.k !== 'tangerine' || g < one - 1e-6) return false; b.g = Math.max(0, g - one); delete b.ripeAt; add('gyul', 1); stat('gyul'); stat('gyul_eat'); gain(0, 1); const n = s.stats.gyul_eat, pearl = n % 10 === 0; if (pearl) s.pearls += 1; emit('pluck', { b, n, pearl }); return true; };
  // 귤 따기 체험: 바구니 하나(10알)를 채우면 귤 6개와 품삯(레벨이 오를수록 많아짐), 3바구니마다 진주 1개. 황금귤은 진주 2개. 알마다 주지는 않습니다
  S.BASKET = 10;
  S.basket = () => { const s = S.state, coins = 50 + 5 * s.lvl; add('gyul', 6); stat('gyul', 6); stat('basket'); const pearl = s.stats.basket % 3 === 0; if (pearl) s.pearls += 1; gain(coins, 12); return { coins, pearl }; };
  S.goldGyul = () => { S.state.pearls += 2; };
  S.pickGrow = id => {
    const b = S.state.blds.find(x => x.id === id), g = b && D.grow[b.k]; if (!g || (b.g || 0) < 1) return false; b.g = 0;
    if (g.item) { add(g.item, g.n); stat(g.item); emit('picked', { b, k: g.item, n: g.n }); gain(0, 3); } else { const c = S.stayFee(); stat('stay'); emit('picked', { b, k: 'coin', n: c }); gain(c, 5); }
    return true;
  };
  S.gyulSpeed = () => S.season() >= 2 ? 2 : 1; // 귤은 가을과 겨울이 제철
  const makeOrder = () => {
    const s = S.state, pool = goodsPool();
    const n = Math.min(pool.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + s.lvl / 3))), need = {}, budget = 26 * Math.pow(s.lvl, 1.35) * (.7 + Math.random() * .7);
    for (let i = 0; i < n; i++) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; need[k] = Math.max(1, Math.min(12, Math.round(budget / n / S.item(k).price))); }
    const v = Object.keys(need).reduce((a, k) => a + S.item(k).price * need[k], 0);
    const who = ['성산 횟집', '해녀박물관', '제주 동문시장', '올레길 여행자', '서울 초밥집', '마을 잔치', '우도 할망', '바다 유치원'];
    return { who: who[Math.floor(Math.random() * who.length)], need, coins: Math.round(v * 1.8 + 8), xp: Math.round(4 + v / 5), wait: 0 };
  };
  S.deliver = i => {
    const s = S.state, o = s.orders[i]; if (!o || o.wait > 0 || !S.hasItems(o.need)) return false;
    take(o.need); const c = Math.round(o.coins * S.charmMul()); s.orders[i] = Object.assign(makeOrder(), { wait: 5 });
    stat('order'); if (s.stats.order % 5 === 0) s.pearls++; emit('order', { coins: c, xp: o.xp }); gain(c, o.xp); return true;
  };
  S.skipOrder = i => { S.state.orders[i] = Object.assign(makeOrder(), { wait: 20 }); };

  // ---- 마을 ----
  S.width = k => (D.buildings[k] ? 2 : 1);
  S.COLS = 14; S.MAXROWS = 10; S.BACK = 14; S.BACKROWS = 4; S.BACKLV = 6;
  S.fits = (k, c, r, ignore) => {
    const w = S.width(k); if (c < 0 || r < 0 || c + w > S.COLS || !(r + w <= S.state.landRows || r >= S.BACK && r + w <= S.BACK + (S.state.back || 0))) return false;
    return S.state.blds.every(b => { if (b.id === ignore) return true; const v = S.width(b.k); return c + w <= b.c || b.c + v <= c || r + w <= b.r || b.r + v <= r; });
  };
  S.canBuild = k => { const b = D.buildings[k]; return !b || !S.state.blds.some(x => x.k === k); };
  S.build = (k, c, r) => {
    const d = D.buildings[k] || D.decor[k];
    if (shut() || !S.canBuild(k) || !S.fits(k, c, r) || !lvOk(d.lv || 1) || !pay(d.cost)) return false;
    const b = { id: S.state.nid++, k, c, r }; if (D.buildings[k]) { b.q = []; b.done = []; }
    S.state.blds.push(b); if (D.decor[k]) stat('decor'); gain(0, d.cost / 12); emit('build', { b }); return true;
  };
  S.move = (id, c, r) => { if (shut()) return false; const b = S.state.blds.find(x => x.id === id); if (!S.fits(b.k, c, r, id)) return false; b.c = c; b.r = r; emit('build', { b, moved: 1 }); return true; };
  S.remove = id => { if (shut()) return; const i = S.state.blds.findIndex(b => b.id === id), b = S.state.blds[i]; if (!b || !D.decor[b.k]) return; S.state.blds.splice(i, 1); gain(D.decor[b.k].cost / 2); emit('remove', { b }); };
  S.expandLand = () => { const s = S.state; if (shut() || s.landRows >= S.MAXROWS || !pay(S.landCost())) return false; s.landRows++; emit('land'); return true; };
  // 뒷마을: 올레길 너머 한라산 쪽 터. 한 줄씩 넓힙니다
  S.backCost = () => Math.round(800 * Math.pow(1.8, S.state.back || 0) / 10) * 10;
  S.expandBack = () => { const s = S.state; if (shut() || (s.back || 0) >= S.BACKROWS || !lvOk(S.BACKLV) || !pay(S.backCost())) return false; s.back = (s.back || 0) + 1; emit('land', { back: 1 }); return true; };
  S.cook = (id, r) => {
    const b = S.state.blds.find(x => x.id === id), rc = D.recipes[r];
    if (!lvOk(rc.lv)) return false;
    if (b.q.length + b.done.length >= S.slots()) { emit('fail', { msg: '작업대가 꽉 찼어요' }); return false; }
    if (!S.hasItems(rc.in)) { emit('fail', { msg: '재료가 부족해요' }); return false; }
    take(rc.in); b.q.push({ r, left: rc.time }); emit('cook', { b, r }); return true;
  };
  S.collect = id => {
    const b = S.state.blds.find(x => x.id === id); if (!b || !b.done || !b.done.length) return false;
    const l = b.done; b.done = []; l.forEach(r => { add(r, 1); stat('m_' + r); gain(0, 2 + D.goods[r].price / 6); }); emit('collect', { b, items: l }); return true;
  };
  S.rush = id => { const s = S.state, b = s.blds.find(x => x.id === id); if (!b.q.length || s.pearls < 1) return false; s.pearls--; b.done.push(b.q.shift().r); emit('ready', { b }); return true; };
  S.hire = () => { const s = S.state; if (shut() || s.divers.length >= 12 || !pay(S.diverCost())) return false; s.divers.push({ job: null }); emit('hire'); return true; };
  S.upgrade = k => { if (!pay(S.upCost(k))) return false; S.state.up[k]++; emit('upgrade', { k }); return true; };
  S.guildUp = () => { const s = S.state, g = (s.guild || 0) + 1, q = D.guild[g]; if (!q || s.lvl < q.lv || !pay(q.cost)) return false; s.guild = g; stat('guild'); emit('guild', { g }); return true; }; // 해녀회를 한 단계 키웁니다(레벨과 동전이 차야 함)
  S.buyAuto = () => { const s = S.state; if (s.autoOwned || !lvOk(S.AUTO.lv) || !pay(S.AUTO.cost)) return false; s.autoOwned = s.auto = true; emit('upgrade', { k: 'auto' }); return true; };

  // ---- 할 일 ----
  S.questDef = () => {
    const i = S.state.quest.i; if (i < D.quests.length) return D.quests[i];
    const j = i - D.quests.length, m = 1 + Math.floor(j / 4), l = S.state.lvl;
    return [{ t: `물질 ${20 + 8 * m}번 하기`, s: 'harvest', n: 20 + 8 * m }, { t: `주문 ${3 + m}건 배달하기`, s: 'order', n: 3 + m },
      { t: `바다 쓰레기 ${3 + m}개 줍기`, s: 'trash', n: 3 + m }, { t: `해산물 ${30 + 15 * m}개 팔기`, s: 'sold', n: 30 + 15 * m }].map(q => (q.c = 60 * l * (1 + .2 * m) | 0, q))[j % 4];
  };
  const raw = k => k === 'h' ? Math.floor(S.state.h * 100) : k === 'zones' ? S.state.zones.length : k.startsWith('b_') ? +S.state.blds.some(b => b.k === k.slice(2)) : (S.state.stats[k] || 0);
  S.questNow = () => { const q = S.questDef(); return Math.min(q.n, Math.max(0, raw(q.s) - (q.abs ? 0 : S.state.quest.base))); };
  S.claim = () => { const q = S.questDef(); if (S.questNow() < q.n) return false; const s = S.state; s.quest.i++; const nx = S.questDef(); s.quest.base = nx.abs ? 0 : raw(nx.s); s.pearls++; emit('quest', { coins: q.c }); gain(q.c, 10 + q.c / 10); return true; };

  // ---- 해녀 옷 ----
  // 실제 축제가 열리는 때인지: 실제 시간에서는 날짜로, 빠른 시간에서는 계절로 봅니다
  S.fairOn = f => { if (!S.state.real) return S.season() === f.s && S.festOn(); const d = new Date(S.now() + 9 * 3600e3), n = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), a = f.from[0] * 100 + f.from[1], b = f.to[0] * 100 + f.to[1]; return a <= b ? n >= a && n <= b : n >= a || n <= b; };
  S.fairIn = f => { const d = new Date(S.now() + 9 * 3600e3), y = d.getUTCFullYear(), n = Date.UTC(y, d.getUTCMonth(), d.getUTCDate()); let a = Date.UTC(y, f.from[0] - 1, f.from[1]); if (a < n) a = Date.UTC(y + 1, f.from[0] - 1, f.from[1]); return Math.round((a - n) / 864e5); };
  S.skinNow = k => { const s = S.state, d = D.skins[k]; return Math.min(d.n, d.s === 'lvl' ? s.lvl : d.s === 'winter' ? +(S.season() === 3) : d.s.startsWith('seen_') ? +s.seen.includes(d.s.slice(5)) : s.stats[d.s] || 0); };
  // 가진 옷을 골고루 섞어 모두에게 입힙니다. 옷이 모자랄 때만 겹칩니다
  S.wearMix = () => { const s = S.state; let L = []; for (const d of s.divers) { if (!L.length) { L = s.skins.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } } d.skin = L.pop(); } emit('wear', {}); };
  S.wear = (i, k) => { const s = S.state, d = s.divers[i]; if (!d || !s.skins.includes(k)) return false; d.skin = k; emit('wear', { i, k }); return true; };

  // ---- 시간 ----
  S.tick = (dt, away) => {
    if (!away) { // 자리를 비운 동안에는 계절이 멈춰 축제를 놓치지 않습니다
      const s = S.state; s.clock += dt; const q = S.season(); if (!S.festOn()) s.fest = null;
      if (s.sea !== q) { const first = s.sea < 0; s.sea = q; s.fest = null; if (!first) emit('season', { se: D.seasons[q] }); }
      if (S.festOn() && !s.fest) { s.fest = makeFest(); emit('festival', { se: D.seasons[S.season()] }); }
    }
    if (!away) stepGuests(dt);
    for (const b of S.state.blds) if (D.grow[b.k]) { b.g = Math.min(1, (b.g === undefined ? (b.k === 'tangerine' ? 1 : .5) : b.g) + dt / S.growTime(b)); if (S.state.auto && b.g >= 1) S.pickGrow(b.id); }
    const s = S.state, gm = S.growMul(), sp = S.spoil(); let reef = 0, woke = false;
    s.zones.forEach((z, zi) => {
      reef += z.reef; if (z.cd > 0) z.cd = Math.max(0, z.cd - dt);
      for (const p of z.plots) if (sp && p.st < 2 && p.g > sp.floor) p.g = Math.min(1, Math.max(sp.floor, p.g + dt * (gm * sp.grow / D.species[p.s].grow - sp.rot))); else if (p.g < 1) p.g = Math.min(1, p.g + dt * gm * (sp ? sp.grow : 1) * (S.inSeason(p.s) ? 1.5 : 1) * (p.e ? D.graze.grow : 1) / D.species[p.s].grow);
      if (z.rest > 0) { z.rest -= dt; if (z.rest <= 0) { z.rest = 0; z.cd = S.RESTCD; z.plots.forEach(p => { p.g = 1; p.x2 = 1; }); S.eco(30); woke = true; } }
    }); if (woke) emit('restEnd', {});
    graze(dt); if (!away) { stepOil(dt); if (S.inTown() && (s.idleT = (s.idleT || 0) + dt) >= D.town.idle) { s.idleT = 0; give(1); } }
    S.eco(dt * (0.004 * S.nPlots() + 0.048 * reef));
    if (s.easy) easyStep(); else if (s.auto) S.harvestAll();
    for (const d of s.divers) {
      if (s.brk) d.off = Math.max(d.off || 0, 40 + dt); let left = dt;
      while (left > 0) {
        if (!d.job) { if (d.off > 0) { d.off -= left; break; } const n = s.queue.shift(); if (!n) break; const [zi, pi] = n; s.zones[zi].plots[pi].st = 2; d.job = { zi, pi, t: 0, dur: S.diveTime(zi) }; }
        const u = Math.min(left, d.job.dur - d.job.t); d.job.t += u; left -= u;
        if (d.job.t >= d.job.dur - 1e-6) { const j = d.job; d.job = null; finish(j.zi, j.pi); } else break;
      }
    }
    for (const b of s.blds) if (b.q) { let left = dt; while (b.q.length && left > 0) { const j = b.q[0], u = Math.min(left, j.left); j.left -= u; left -= u; if (j.left <= 0) { b.q.shift(); b.done.push(j.r); emit('ready', { b }); } } }
    for (const k in s.dem) s.dem[k] = Math.min(1, s.dem[k] + dt / 240);
    while (s.orders.length < Math.min(6, 3 + Math.floor(s.lvl / 4))) s.orders.push(makeOrder());
    for (const o of s.orders) if (o.wait > 0) o.wait = Math.max(0, o.wait - dt);
    if (!away && (s.trashT -= dt) <= 0) {
      s.trashT = 40 + Math.random() * 40;
      if (s.trash.length < 4) { const t = { id: s.nid++, a: Math.random(), b: Math.random(), v: Math.floor(Math.random() * 3) }; s.trash.push(t); emit('drift', t); }
    }
    for (const k in D.skins) if (!s.skins.includes(k) && S.skinNow(k) >= D.skins[k].n) { s.skins.push(k); emit('skin', { k }); }
    for (const v of D.visitors) if (s.h >= v.at && !s.seen.includes(v.k)) { s.seen.push(v.k); s.pearls += 3; emit('visitor', v); }
  };
  S.offline = sec => { // 자리를 비운 동안(최대 8시간)
    const s = S.state, t = Math.min(sec, 28800), c = s.coins, h = s.stats.harvest || 0, on = S.on; S.on = () => {};
    for (let i = 0; i < t; i += 2) S.tick(2, true); S.on = on;
    return { sec: t, coins: s.coins - c, harvest: (s.stats.harvest || 0) - h };
  };
  S.load = json => {
    const f = S.fresh(), o = JSON.parse(json); if (!o || o.v !== 1 || !Array.isArray(o.zones) || !o.zones.length) throw new Error('저장 데이터가 올바르지 않아요');
    if (!has(o, 'guide')) o.guide = 99; // 가이드가 생기기 전의 저장 파일
    o.wf = 0; // 이미 연 바당도 모두 섬을 둘러싸는 자리로 놓습니다(자리만 바뀌고 바당에 든 것은 그대로)
    for (const k in f) if (!has(o, k)) o[k] = f[k];
    o.guild = Math.max(0, Math.min(D.guild.length - 1, o.guild | 0));
    o.brk = false; S.state = o; // 다시 열면 평소처럼 일합니다
  };
  root.SIM = S; if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
