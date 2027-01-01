// 화면 UI, 입력, 저장, 메인 루프
(function () {
  const S = SIM, D = DATA, W = WORLD, $ = id => document.getElementById(id), KEY = 'haenyeo-village-v1', PREF = 'haenyeo-pref';
  let open = null, place = null, down = false, away = null; const pref = { sound: true, music: true, multi: false, name: '' };
  const ic = (k, alt) => `<img src="${MODELS.icons[k] || ''}" alt="${alt || ''}">`;
  const num = n => n >= 1e8 ? (n / 1e8).toFixed(1) + '억' : n >= 1e5 ? (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '만' : Math.floor(n).toLocaleString('ko-KR');
  const time = s => { s = Math.ceil(s); return s >= 3600 ? `${s / 3600 | 0}시간 ${(s % 3600) / 60 | 0}분` : s >= 60 ? `${s / 60 | 0}분${s % 60 ? ` ${s % 60}초` : ''}` : `${s}초`; };
  const coin = n => `<span class="pay">${ic('coin', '동전')}${num(n)}</span>`;
  const SHUT = ['hire', 'buyZone', 'land', 'back', 'place']; // 함께 키우는 마을에서는 사지 않고 모두의 점수로 엽니다
  const btn = (a, v, t, off, c) => S.inTown() && SHUT.includes(a) ? '<button class="btn alt" data-a="open" data-v="shared">함께 열어요</button>' : S.inTown() && ['move', 'removeB'].includes(a) ? '' : `<button class="btn ${c || ''}" data-a="${a}" data-v="${v === undefined ? '' : v}" ${off ? 'disabled' : ''}>${t}</button>`;
  const buy = (a, v, cost, lv, lab) => S.state.lvl < (lv || 1) ? btn(a, v, `레벨 ${lv}`, 1) : btn(a, v, `${lab || ''}${coin(cost)}`, S.state.coins < cost);
  const need = o => `<div class="need">${Object.keys(o).map(k => `<span class="${(S.state.inv[k] || 0) >= o[k] ? 'y' : ''}">${ic(k, S.item(k).name)}${S.state.inv[k] || 0}/${o[k]}</span>`).join('')}</div>`;
  const pct = x => Math.round(x * 100);
  const ecoWord = e => e > 0 ? `바다 +${e}` : `바다 −${-e}`;
  // DOM은 내용이 바뀔 때만 갱신
  const morph = (a, b) => { // 구조가 같으면 버튼을 갈아끼우지 않고 글자와 속성만 고침
    const x = [...a.childNodes], y = [...b.childNodes]; y.forEach((n, i) => { const o = x[i]; if (!o) return a.append(n); if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return o.replaceWith(n); if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name); for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value); morph(o, n); }); for (const o of x.slice(y.length)) o.remove(); };
  const tpl = document.createElement('template'), set = (el, h) => { if (el._h !== h) { el._h = h; tpl.innerHTML = h; morph(el, tpl.content); } };

  const bigs = []; let bigOn = false; const nextBig = () => { const q = bigs.shift(); bigOn = !!q; if (q) { pop(q[0], 1, q[1]); setTimeout(nextBig, q[1] ? 5200 : 3000); } };
  let hushEv = 0; const HUSH = ['season', 'festival', 'festDone', 'skin']; // 기름띠가 떠 있는 동안에는 이런 소식을 띄우지 않습니다(바다 손님 소식은 그대로)
  const toast = (h, big, go) => { if (hushEv) return; if (!big) return pop(h); if (bigs.length > 4) bigs.shift(); bigs.push([h, go]); if (!bigOn) nextBig(); }; // 큰 소식은 한 번에 하나씩. go를 주면 누를 수 있는 알림이 되어 5초 동안 떠 있고, 누르면 go를 부릅니다(인어, 용왕님이 나타난 곳으로 가기)
  const pop = (h, big, go) => { const d = document.createElement(go ? 'button' : 'div'); d.innerHTML = h; if (big) d.className = go ? 'big go' : 'big'; if (go) { d.type = 'button'; d.onclick = () => { d.remove(); go(); }; } $('toast').append(d); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => d.remove(), big ? go ? 5000 : 2900 : 2000); };
  const float = (p, h, cls) => { if ($('fx').children.length > 24) return; const q = W.screen(p); if (!q.on) return; const d = document.createElement('div'); d.className = 'fl ' + (cls || ''); d.innerHTML = h; $('fx').append(d); d.animate([{ transform: `translate(${q.x}px,${q.y}px) translate(-50%,-50%) scale(.6)`, opacity: 0 }, { transform: `translate(${q.x}px,${q.y - 34}px) translate(-50%,-50%)`, opacity: 1, offset: .25 }, { transform: `translate(${q.x}px,${q.y - 92}px) translate(-50%,-50%)`, opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => d.remove(); };
  const over = (zi, pi) => { const p = W.plotPos(zi, pi); p.y = .4; return p; };
  const mid = zi => { const p = W.zonePos(zi), q = W.plotPos(zi, 1); q.set(p.x, .6, p.z); return q; };

  let ateOnce = false, richOnce = false;
  // 제주 바다 돕기: 게임은 돈을 받지 않고 공식 모금처로만 잇습니다. 내용은 js/data.js의 D.relief
  const RELIEF = () => { BOARD.need(); const R = D.relief, o = S.state.oil; const place = ([n, t, tel, u, b]) => `<div class="row"><div>${n}<p>${t}</p>${tel ? `<a class="tel" href="tel:${tel}">${tel}</a>` : ''}</div>${u ? `<a class="btn" href="${u}" target="_blank" rel="noopener noreferrer">${b}</a>` : ''}</div>`; return ['제주 바다 돕기', `<div class="row">${ic('oil_kit')}<div>${R.title}<p>${R.fact}</p></div></div>
    <div class="row">${ic('diver')}<div>이웃 소식판<p>봉사 모집이나 후원 정보를 함께 올리고 추천해요.${BOARD.count() ? ` 지금 ${BOARD.count()}개` : ''}</p></div>${btn('board', '', '열기')}</div>
    <div class="row">${ic('gyul')}<div>정보 보내기<p>후원이나 봉사 정보를 알고 있나요? 보내 주시면 확인한 뒤 여기에 올려요.</p></div>${btn('tipNew', '', '보내기')}</div>${BOARD.inbox() ? `<div class="row">${ic('harubang')}<div>받은 정보 ${BOARD.inbox()}개<p>확인하고 올릴지 정해 주세요.</p></div>${btn('open', 'tips', '보기')}</div>` : ''}
    <p class="note">${S.known > 1 ? `지금까지 ${num(S.known)}명이 이 안내를 열어 봤어요 (기록된 사람만 세요). ` : ''}이 안내가 많이 알려질수록 게임 속 바다도 빨리 회복돼요${S.spread() > 1 ? `. 지금 회복 빠르기 +${Math.round((S.spread() - 1) * 100)}%` : ''}.</p><h3>자원봉사 받는 곳</h3>${R.help.map(place).join('')}${BOARD.picked('help')}<p class="note">${R.care}</p>
    <h3>후원 받는 곳</h3>${R.give.map(place).join('')}${BOARD.picked('give')}<p class="note">${R.note}</p>
    <h3>SNS 소식</h3>${R.sns.map(place).join('')}${BOARD.picked('sns')}<p class="note">${R.snsNote}</p>
    <h3>게임에서 함께 닦기</h3><div class="row">${ic('diver_clean')}<div>기름띠 닦기<p>${o ? `지금 ${o.L.length}곳에 기름띠가 있어요.` : '기름띠를 눌러 닦으면 바다 건강이 올라요.'}</p></div>${btn('goOil', '', o ? '닦으러 가기' : '시작하기')}</div><p class="note">기사 기준일 ${R.asof}. ${R.src.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`).join(', ')}</p>`]; };
  // 기름띠를 다 닦으면 진짜 제주 바다를 돕는 카드를 띄웁니다. 닫거나 링크를 누르면 그날은 다시 뜨지 않습니다
  const plea = () => {
    if (open || place || TOWN.home || document.body.classList.contains('titled') || pref.plea === S.jeju().day) return false; const R = D.relief, go = ([n, , , u], b, c) => `<a class="btn ${c}" data-a="pleaGo" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${n} 누리집 열기">${b}</a>`;
    $('plea').innerHTML = `<button class="x" data-a="pleaOff" aria-label="오늘은 그만 보기">✕</button><div class="row">${ic('oil_kit')}<div>진짜 제주 바다도 도와주세요<p>지금 제주 바다에도 기름이 밀려와 해녀들이 직접 닦고 있어요.</p></div></div><div class="bs">${go(R.give[0], '후원하기', '')}${go(R.help[0], '봉사 찾기', 'alt')}${btn('pleaMore', '', '더 보기', 0, 'alt')}</div>`;
    $('plea').hidden = false; return true;
  };
  const pleaOff = () => { $('plea').hidden = true; pref.plea = S.jeju().day; store(PREF, JSON.stringify(pref)); };
  const at3 = d => { const v = W.plotPos(0, 0); v.set(d.x, .9, d.z); return v; };
  const ev = {
    pluck: d => { SFX.play('pop'); float(W.bldTop(d.b), `${ic('gyul')}${D.gyulSay[(d.n - 1) % D.gyulSay.length]}`); if (d.pearl) toast(`${ic('gyul')}<div>귤 ${d.n}알째 냠!<br><small>배가 든든해요. 진주 1개를 얻었어요</small></div>`); },
    vol: d => { SFX.play('level'); toast(`${ic('vol_0')}<div>자원봉사자 ${d.n}명이 달려왔어요<br><small>${d.time}초 동안 기름띠를 빠르게 닦아 줘요</small></div>`, 1); hud(); },
    oilFade: () => toast(`${ic('oil_kit')}<div>남은 기름띠가 파도에 흩어졌어요<br><small>친구와 함께하면 다 닦을 수 있어요</small></div>`),
    oil: d => { if (d && d.quiet) return; SFX.play('eco'); if (!oilPeek && !open && !place && !brush && !view && !TOWN.home && S.state.guide >= 99) { oilPeek = 1; setTimeout(() => { if (S.state.oil && ISLE.wreckAt() && !open) W.watch(() => ISLE.wreckAt(), 46, 4.5, true); }, 700); } const n = S.people(), lost = Math.round(((d && d.lost) || 0) * 100), drop = lost ? `바다 건강이 ${lost}% 떨어졌어요. ` : ''; if (S.state.guide < 99 && !S.multi()) return; /* 첫 안내 중에는 말풍선이 이미 설명합니다 */ toast(`${ic('oil_kit')}<div>${d && d.ebb ? '함께하던 사람이 줄어 바다 순환이 약해졌어요' : '바다에 기름띠가 밀려왔어요'}<br><small>${d && d.ebb ? '기름띠가 다시 퍼졌어요. ' : ''}${drop}${S.multi() ? (n > 1 ? `${n}명이 함께라 한 번에 ${n}배로 닦여요` : '다 닦으면 돌아와요. 함께 닦아 주세요') : '눌러서 다 닦으면 돌아와요'}</small></div>`, 1); },
    mate: d => { W.burst(at3(d), 8, 1.8); float(at3(d), `${d.name} 쓱싹`); },
    wipe: d => { SFX.play('pop'); W.burst(at3(d), 8, 1.8); float(at3(d), d.left > 0 ? `쓱싹${d.n > 1 ? ` x${d.n}` : ''}` : '깨끗!'); TOWN.wiped(); },
    wiped: d => { W.burst(at3(d), 18); if (d.left) toast(`기름띠 ${d.left}곳 남았어요`); },
    oilEnd: d => { cleanAt = Date.now(); const q = v => Math.round(v * 100); SFX.play('level'); toast(`${ic('oil_kit')}<div>${d.mates.length ? `${d.mates.slice(0, 2).join(', ')}${d.mates.length > 2 ? ` 외 ${d.mates.length - 2}명` : ''} 님과 함께 닦았어요` : '모두 힘을 모아 바다를 닦았어요'}<br><small>${q(d.to) > q(d.from) ? `건강 ${q(d.from)}% → ${q(d.to)}%` : '바다가 다시 반짝여요'}${d.slow ? ' · 바다는 천천히 회복돼요' : ''}</small></div>`, 1); setTimeout(plea, 2600); },
    graze: d => { const n = { turtle: '거북이', dolphin: '돌고래' }[d.k]; SFX.play('pop');  if (d.rich && !richOnce) { richOnce = ateOnce = true; toast(`${ic(d.k)}<div>풍요의 바다에 잔치가 열렸어요<br><small>바다 친구들이 떼로 와서 전복까지 실컷 먹고 가요</small></div>`, 1); } if (!ateOnce) { ateOnce = true; toast(`${ic(d.k)}<div>${n}가 ${D.species[d.s].name} 먹고 갔어요<br><small>남긴 거름으로 그 자리가 더 빨리 다시 자라요</small></div>`, 1); } },
    harvest: d => { float(over(d.zi, d.pi), `${ic(d.k)}+${d.n}`); if (d.shell) setTimeout(() => float(over(d.zi, d.pi), `${ic('shell')}+${d.shell}`), 280); SFX.play('pop'); },
    overflow: d => { if (d.at) setTimeout(() => float(over(...d.at), `${ic('coin')}+${d.coins}`, 'coin'), 500); }, queued: () => S.state.easy || SFX.play('tap'), cheer: d => { SFX.play('tap'); const e = $('dive').getBoundingClientRect(), q = document.createElement('div'); if ($('fx').children.length > 24) return; q.className = 'fl coin'; q.innerHTML = d.rest ? `-${d.rest}초` : `${ic('coin')}+${d.coins}`; $('fx').append(q); const x = e.x + e.width / 2 + Math.random() * 60 - 30; q.animate([{ transform: `translate(${x}px,${e.y}px) translate(-50%,-50%)`, opacity: 1 }, { transform: `translate(${x}px,${e.y - 90}px) translate(-50%,-50%)`, opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => q.remove(); },
    level: d => { SFX.play('level'); if (brush) setBrush(brush); const n = Object.keys(D.species).filter(k => D.species[k].lv === d.lvl).concat(Object.keys(D.buildings).filter(k => D.buildings[k].lv === d.lvl)); toast(`${ic(n[0] || 'harubang')}<span>레벨 ${d.lvl}!${n.length ? ` ${n.map(k => (D.species[k] || D.buildings[k]).name).join(', ')} ${D.species[n[0]] ? '나타났어요' : '열림'}` : ` 동전 ${d.coins}개를 받았어요`}</span>`, 1); },
    fail: d => { SFX.play('no'); toast(d.msg); }, sell: d => { SFX.play('coin'); toast(`${ic(d.k)}${d.n}개를 팔아 ${ic('coin')}${num(d.coins)}`); },
    order: d => { SFX.play('coin'); float(W.boats[0].position.clone(), `${ic('coin')}+${num(d.coins)}`, 'coin'); toast(`배달 완료! ${ic('coin')}${num(d.coins)} 경험치 ${d.xp}`); },
    zone: d => { SFX.play('eco'); const p = W.zonePos(d.i); W.goto(p.x, p.z); toast(`${ic('buoy')}<span>${D.zoneName(d.i)}이 열렸어요</span>`, 1); },
    trash: d => { SFX.play('coin'); toast(`${ic('coin')}${d.coins} 바다가 조금 맑아졌어요`); }, reef: d => { SFX.play('eco'); W.burst(mid(d.zi), 24); toast(`${ic('reef')}<span>어초가 자리 잡았어요. 바다가 스스로 회복해요</span>`, 1); },
    feed: d => { SFX.play('eco'); W.burst(mid(d.zi), 16); }, rest: () => { SFX.play('eco'); toast(`${ic('ganse')}<span>금채기예요. 해녀들이 모두 놀러 나갔어요</span>`, 1); }, brk: d => { SFX.play('eco'); toast(d.on ? `${ic('ganse')}<span>다 같이 쉬러 가요. 제주를 마음껏 즐겨요</span>` : `${ic('diver')}<span>다시 물질하러 가요</span>`, 1); }, restEnd: () => { SFX.play('eco'); toast(`${ic('miyeok')}<span>금채기가 끝났어요. 이번 수확은 두 배!</span>`, 1); },
    visitor: v => { if (v.rare) ISLE.charm(v.k); SFX.play('eco'); toast(`${ic(v.k)}<span>${v.name}가 찾아왔어요!<br>${v.desc}</span>`, 1); }, build: d => { SFX.play('build'); if (S.state.easy && !place) { const p = W.cellPos(d.b.k, d.b.c, d.b.r); W.goto(p.x, p.z + 2, 38); } }, ready: () => {}, collect: d => { if (!S.state.easy) SFX.play('pop'); d.items.forEach((k, i) => setTimeout(() => float(W.bldTop(d.b), `${ic(k)}+1`), i * 160)); },
    quest: d => { SFX.play('coin'); toast(`${ic('coin')}${num(d.coins)} ${ic('pearl')}1 보상을 받았어요`); }, guest: () => {}, cut: () => SFX.play('cut'), served: d => { const p = W.guestTop(d.g.id); p && float(p, `${ic(d.g.k)}맛있게 드세요`); },
    paid: d => { SFX.play('coin'); const p = W.guestTop(d.g.id); p && float(p, `${ic('coin')}+${num(d.coins)}`, 'coin'); }, picked: d => { SFX.play(d.k === 'coin' ? 'coin' : 'pop'); float(W.bldTop(d.b), `${ic(d.k)}+${num(d.n)}`, d.k === 'coin' ? 'coin' : ''); },
    gift: d => { SFX.play('level'); toast(`${ic('pearl')}<span>${d.hol[0]} 선물: 동전 ${num(d.coins)}개와 진주 1개<br>${d.hol[1]}</span>`, 1); },
    season: d => { SFX.play('eco'); toast(`${ic(d.se.icon)}<span>${d.se.name}이 왔어요. ${d.se.desc}</span>`, 1); },
    festival: d => { SFX.play('level'); toast(`${ic('fest_' + d.se.k)}<span>${d.se.fest}, 시작합니다!<br>마을 오른쪽 마당에서 소원을 들어주세요</span>`, 1); },
    wish: d => { SFX.play('coin'); toast(`${ic(d.k)}소원을 이뤘어요 ${ic('coin')}${num(d.coins)} ${ic('pearl')}1`); },
    festDone: d => { SFX.play('level'); close(); W.goto(15, -3, 52); W.fireworks(); toast(`${ic('pearl')}<span>${d.se.fest} 대성공! 동전 ${num(d.coins)}개와 진주 5개<br>축제가 끝날 때까지 모든 값이 20% 올라요</span>`, 1); },
    skin: d => { SFX.play('level'); toast(`${ic('diver_' + d.k)}<span>새 옷이 생겼어요: ${D.skins[d.k].name}<br>해녀 메뉴의 옷장에서 입혀 보세요</span>`, 1); }, wear: () => SFX.play('pop'),
    hire: () => { SFX.play('level'); toast(`${ic('diver')}<span>${D.diverNames[S.state.divers.length - 1]} 해녀가 함께해요</span>`, 1); }, upgrade: () => SFX.play('build'), guild: d => { const q = D.guild[d.g], b = S.state.blds.find(x => x.k === 'bulteok'); SFX.play('level'); if (b) W.burst(W.cellPos('bulteok', b.c, b.r), 30); toast(`${ic('guild_' + d.g)}<div>해녀회가 ${d.g + 1}단계로 자랐어요: ${q.n}<br><small>불턱 옆에 새로 생겼어요: ${q.add} · 해산물 값 +${Math.round(D.guildBonus * d.g * 100)}%</small></div>`, 1); }, cook: () => S.state.easy || SFX.play('tap'), plant: d => { SFX.play('pop'); if (S.state.easy) { const p = W.plotPos(d.zi, d.pi); p.y += .5; W.burst(p, 9, 2.4); float(over(d.zi, d.pi), ic(d.k)); } }, land: () => { SFX.play('build'); W.goto(0, -S.state.landRows * 2); toast('마을 터가 넓어졌어요'); },
  };
  S.on = (t, d) => { hushEv = S.state && S.state.oil && HUSH.includes(t) ? 1 : 0; try { ev[t] && ev[t](d); } finally { hushEv = 0; } if (['zone', 'build', 'remove', 'trash', 'drift', 'hire', 'land', 'guild'].includes(t)) W.sync(); };
  ISLE.onPlay = (i, n) => { const p = W.diverTop(i); if (p) float(p, `${D.diverNames[i]}, ${n}`); }; ISLE.onNote = (p, i) => float(p, '♪♫♬'[i % 3], 'note'); ISLE.onDive = () => SFX.play('splash'); ISLE.onJunk = () => toast(`${ic('mermaid')}<div>인어가 바다 쓰레기를 모아 건네줬어요<br><small>병, 그물, 상자가 떠올라요</small></div>`, 1);
  ISLE.onGift = () => { const [a, b] = S.mermaid(), q = v => Math.round(v * 100); SFX.play('eco'); [0, 1, 2].forEach(i => W.burst(W.zonePos(i % S.state.zones.length), 20)); toast(`${ic('reef')}<div>쓰레기를 재활용해 바다로 돌려보냈어요<br><small>${q(b) > q(a) ? `바다가 더 깨끗해졌어요. 건강 ${q(a)}% → ${q(b)}%` : '바다가 더없이 맑아요. 건강 100%'}</small></div>`, 1); hud(); };
  const goTale = () => { const q = ISLE.tales()[0]; if (!q) return; close(); W.goto(q[2].x, q[2].z, (q[0] === 'king' && ISLE.kingCount() > 1 ? 46 : 30) * (innerWidth < innerHeight ? 1.35 : 1)); };
  ISLE.onTale = k => { SFX.play('eco'); if (k === 'king') { const n = ISLE.kingCount(); toast(`${ic('yongwang')}<div>${n > 1 ? `용왕님 ${n}분이 함께` : `${ISLE.look('king')[1]}이`} 바다 위로 행차하셨어요<br><small>${ISLE.look('king')[2] && n < 2 ? '아주 드문 모습이에요! ' : ''}여기를 누르면 가 볼 수 있어요</small></div>`, 1, goTale); } else toast(`${ic('jara')}<div>자라가 토끼를 태우고 나타났어요<br><small>여기를 누르면 가 볼 수 있어요</small></div>`, 1, goTale); };
  // 바다 친구가 먹을 때는 머리 위에 말주머니를 띄웁니다
  let bite = 0; ISLE.onEat = (p, e, j, full) => {
    if (full && !j) float(p, `<span class="full">${['😊', '😋'][bite++ % 2]}</span>`, 'yum'); // 먹고 떠날 때 얼굴만 띄웁니다
  };
  ISLE.onGod = (q, done) => { if (!done) { if (S.state.oil) return; SFX.play('eco'); toast(`${ic(q.k)}<div>${q.name}이 찾아왔어요<br><small>${q.desc}</small></div>`, 1); return; } const c = S.bless(q.k); hud(); SFX.play('level'); toast(`${ic(q.k)}<div>${q.name}이 제주를 둘러보고 갔어요<br><small>${c ? `잘 가꿨다며 동전 ${num(c)}냥을 두고 갔어요. ` : ''}바당의 해산물이 쑥 자랐어요</small></div>`, 1); };
  ISLE.onCharm = k => { const n = S.lucky(); SFX.play('eco'); toast(`${ic(k)}<div>행운이 찾아왔어요! ${k === 'turtle' ? '거북이' : '돌고래'}를 만났어요<br><small>동전 ${n}개와 진주 1개를 받았어요</small></div>`, 1); hud(); };
  ISLE.onMermaid = () => { const n = ISLE.merCount(); SFX.play('eco'); toast(`${ic('mermaid')}<div>바다에 ${n > 1 ? `인어 ${n}명이` : `${ISLE.look('mer')[1]}가`} 나타났어요<br><small>${ISLE.look('mer')[2] && n < 2 ? '아주 드문 모습이에요! ' : ''}여기를 누르면 가 볼 수 있어요</small></div>`, 1, () => { const p = ISLE.merPos(); if (!p) return; close(); W.goto(p.x, p.z, (n > 1 ? 46 : 30) * (innerWidth < innerHeight ? 1.35 : 1)); }); };
  W.onSurface = () => SFX.play('sumbi');

  // ---- 패널 ----
  const P = {
    market: () => {
      const s = S.state, ks = [...Object.keys(D.species), ...Object.keys(D.goods)].filter(k => s.inv[k] > 0);
      return ['어시장과 창고', `<div class="row"><div>창고 ${S.count()} / ${S.cap()}<i class="bar ${S.count() >= S.cap() ? 'r' : ''}"><s style="width:${Math.min(100, S.count() / S.cap() * 100)}%"></s></i></div><div class="bs">${buy('up', 'store', S.upCost('store'), 1, '창고 +25 ')}</div></div>
      <p class="note">얼마든지 팔 수 있어요. 한 가지만 몰아 팔면 값이 내려가고, 4분 안에 다시 올라요. 맑은 바다와 예쁜 마을은 값을 올려 줘요.</p>
      ${ks.length ? `<div class="grid">${ks.map(k => { const n = s.inv[k], d = s.dem[k] || 1; return `<div class="card">${ic(k)}<span>${S.item(k).name} ${n}개</span><p>개당 ${S.price(k).toFixed(1)}${d < .97 ? ` (시세 ${pct(d)}%)` : ''}</p>${btn('sell', k + ',1', `1개 ${coin(S.quote(k, 1).total)}`)}${n > 1 ? btn('sell', k + ',' + n, `모두 ${coin(S.quote(k, n).total)}`, 0, 'alt') : ''}</div>`; }).join('')}</div>` : '<p>창고가 비었어요. 바다에서 다 자란 해산물을 눌러 수확해 보세요.</p>'}
      <div class="row"><div>넘친 해산물 바로 팔기<p>창고가 가득 차면 제값의 70%로 자동 판매해요.</p></div>${btn('autosell', '', s.autosell ? '켜짐' : '꺼짐', 0, s.autosell ? '' : 'alt')}</div>`];
    },
    orders: () => ['주문 배', `<p class="note">시장보다 약 두 배 값을 쳐 줘요. 5건마다 진주를 하나 받아요.</p><div class="grid">${S.state.orders.map((o, i) => o.wait > 0 ? `<div class="card">${ic('boat')}<p>새 주문이 오고 있어요</p>${time(o.wait)}</div>` : `<div class="card"><span>${o.who}</span>${need(o.need)}<p></p><span class="pay">${ic('coin')}${num(o.coins * S.charmMul())} · 경험치 ${o.xp}</span>${btn('deliver', i, '배달하기', !S.hasItems(o.need))}${btn('skip', i, '다른 주문', 0, 'alt')}</div>`).join('')}</div>`],
    divers: () => {
      const s = S.state, U = [['breath', 'diver', '긴 숨', `물질 시간 ${S.diveTime(0).toFixed(1)}초`], ['net', 'taewak', '큰 망사리', `덤 수확 확률 ${pct(S.netChance())}%`]];
      const g = Math.min(D.guild.length - 1, s.guild || 0), G = D.guild[g], nx = D.guild[g + 1], pc = n => Math.round(D.guildBonus * n * 100);
      return ['해녀회', `<div class="row">${ic(g ? 'guild_' + g : 'bulteok')}<div>해녀회 ${g + 1}단계 · ${G.n}<p>${G.t}${g ? ` 해산물 값 +${pc(g)}%` : ''}</p>${nx ? `<p>다음 단계: ${nx.n} (불턱 옆에 ${nx.add}, 해산물 값 +${pc(g + 1)}%)</p>` : ''}</div>${nx ? buy('guildUp', '', nx.cost, nx.lv, '키우기 ') : '다 키웠어요'}</div>
      <div class="row">${ic('diver')}<div>해녀 ${s.divers.length}명<p>${s.divers.map((d, i) => `${D.diverNames[i]}${d.job ? '(물질 중)' : W.doing(i) ? `(${W.doing(i)})` : ''}`).join(', ')}</p></div>${s.divers.length < 12 ? buy('hire', '', S.diverCost(), 1, '모셔오기 ') : '모두 모였어요'}</div>
      <div class="row">${ic('diver_' + s.skins[s.skins.length - 1])}<div>옷장<p>옷 ${s.skins.length}벌을 모았어요. 해녀마다 다르게 입힐 수 있어요.</p></div>${btn('open', 'skin,0', '꾸미기')}</div>
      ${U.map(([k, i, n, t]) => `<div class="row">${ic(i)}<div>${n} ${s.up[k]}단계<p>${t}</p></div>${buy('up', k, S.upCost(k), 1, '강화 ')}</div>`).join('')}
      <div class="row">${ic('bulteok')}<div>당번제<p>해녀들이 다 자란 해산물을 알아서 수확해요. 자리를 비워도 최대 8시간 일해요.</p></div>${s.autoOwned ? btn('auto', '', s.auto ? '켜짐' : '꺼짐', 0, s.auto ? '' : 'alt') : buy('buyAuto', '', S.AUTO.cost, S.AUTO.lv)}</div>`];
    },
    skin: ([i]) => {
      const s = S.state, cur = s.divers[i].skin || 'basic', own = Object.keys(D.skins).filter(k => s.skins.includes(k)).length;
      return [`${D.diverNames[i]} 해녀의 옷장`, `<div class="tabs">${s.divers.map((d, j) => `<button data-a="open" data-v="skin,${j}" class="${j === i ? 'on' : ''}" aria-pressed="${j === i}">${ic('diver_' + (d.skin || 'basic'))}${D.diverNames[j]}</button>`).join('')}</div>
      <div class="row"><div>모은 옷 ${own} / ${Object.keys(D.skins).length}<p>마을을 키우다 보면 새 옷이 열려요. 태왁도 옷에 맞춰 바뀌어요.</p></div><div class="bs">${btn('wearMix', '', '랜덤으로 입히기', s.skins.length < 2)}${btn('wearAll', cur, '모두 이 옷으로', 0, 'alt')}</div></div>
      <div class="grid">${Object.keys(D.skins).map(k => { const d = D.skins[k], y = s.skins.includes(k), n = S.skinNow(k); return `<div class="card skin ${!y ? 'lock' : k === cur ? 'on' : ''}">${ic('diver_' + k)}<span>${d.name}</span><p>${y ? d.desc : d.how}</p>${y ? k === cur ? btn('', '', '입고 있어요', 1) : btn('wear', `${i},${k}`, '입히기') : `<i class="bar"><s style="width:${n / d.n * 100}%"></s></i><p>${n} / ${d.n}</p>`}</div>`; }).join('')}</div>`];
    },
    shared: () => { // 함께 키우는 마을의 진행
      const s = S.state, n = s.town, sum = s.sum || 0, a = n ? D.town.need(n) : 0, b = n < S.STEPS.length ? D.town.need(n + 1) : sum, G = D.town.give;
      return ['함께 키우는 마을', `<p>다같이 놀래요는 모두가 한 마을을 함께 키우는 곳이에요. 기름띠는 접속한 사람 수만큼 빨리 닦이고, 사람이 모일수록 바다가 풍요의 바다 가까이 버텨요.</p><div class="row">${ic('harubang')}<div>${n} / ${S.STEPS.length}가지가 열렸어요<p>${n < S.STEPS.length ? `다음은 ${stepName(S.STEPS[n])[0]}. ${num(Math.max(0, b - sum))}점 남았어요` : '모두가 마을을 다 키웠어요'}</p><i class="bar"><s style="width:${n < S.STEPS.length ? Math.max(0, Math.min(100, (sum - a) / (b - a) * 100)) : 100}%"></s></i></div></div>
      <div class="row"><div>모두 모은 점수 ${num(sum)}점<p>내가 보탠 점수는 ${num(s.mine || 0)}점, 함께한 사람은 ${s.folks || 1}명이에요.${TOWN.roomNo() >= 0 ? ` 지금 ${TOWN.roomNo() + 1}번 방에 ${S.people()}명이 같이 있어요(한 방에 ${TOWN.ROOM}명까지, 점수는 모든 방이 함께 모아요).` : ''}</p></div></div>
      <h3>점수를 보태는 방법</h3><p>영차나 심기를 누르면 1초에 ${G.cheer}점, 쓰레기를 주우면 ${G.trash}점, 배 주문을 보내면 ${G.order}점, 기름띠를 다 닦으면 ${G.oil}점이에요. 함께 있기만 해도 ${D.town.idle}초에 1점이 쌓여요.</p>
      ${n < S.STEPS.length ? `<h3>다음에 열릴 것</h3><div class="grid">${S.STEPS.slice(n, n + 6).map((q, i) => { const [t, c] = stepName(q); return `<div class="card">${ic(c)}<span>${t}</span><p>${num(D.town.need(n + i + 1))}점</p></div>`; }).join('')}</div>` : ''}<p class="note">마을이 클수록 숲과 들도 함께 자라요. 여기서 얻은 동전, 진주, 해산물, 옷은 혼자 놀 때도 쓸 수 있어요.</p>`];
    },
    build: () => {
      if (S.inTown()) return P.shared();
      const s = S.state, card = (k, d, own) => `<div class="card ${s.lvl < (d.lv || 1) ? 'lock' : ''}">${ic(k)}<span>${d.name}</span><p>${d.desc || `매력 +${d.charm}`}</p>${own ? btn('', '', '지었어요', 1) : buy('place', k, d.cost, d.lv)}</div>`;
      return ['마을 짓기', `<h3>일터</h3><div class="grid">${['hoe', 'dry', 'kitchen', 'pigs', 'minbak', 'cafe', 'craft'].map(k => card(k, D.buildings[k], !S.canBuild(k))).join('')}</div><h3>꾸미기</h3><p class="note">마을 매력 ${S.charm()}. 모든 판매가와 주문 값이 ${pct(S.charmMul() - 1)}% 올랐어요.</p><div class="grid">${Object.keys(D.decor).map(k => card(k, D.decor[k])).join('')}</div>
      ${s.landRows < S.MAXROWS ? `<div class="row">${ic('camellia')}<div>마을 터 넓히기<p>숲 가장자리를 다듬어 한 줄을 더 써요.</p></div>${buy('land', '', S.landCost())}</div>` : ''}${(s.back || 0) < S.BACKROWS ? `<div class="row">${ic('gotjawal')}<div>뒷마을 터 넓히기 ${s.back || 0}/${S.BACKROWS}<p>올레길 너머 한라산 쪽에 꾸밀 자리를 한 줄 열어요.</p></div>${buy('back', '', S.backCost(), S.BACKLV)}</div>` : ''}`];
    },
    tour: () => ['제주 한 바퀴', `<div class="row"><div>섬을 빙 둘러보세요<p>두 손가락을 비틀거나 오른쪽 위 단추를 눌러도 돌아가요.</p></div>${btn('open', 'divers', '해녀들은 지금', 0, 'alt')}</div><div class="row">${ic('fair_sun')}<div>제주의 진짜 축제<p>${D.festivals.filter(S.fairOn).map(f => f.n).join(', ') || '지금은 열리는 축제가 없어요'}</p></div>${btn('open', 'fairs', '축제 보기')}</div>
      <div class="grid">${[...ISLE.spots.map(s => ['spot', s.k, s.k === 'iho' ? 'iho' : 'spot_' + s.k, s.n, s.t]), ...[['한라산', 'hallasan', '제주 한가운데 솟은 산. 꼭대기에는 백록담이 있어요.'], ['성산일출봉', 'ilchulbong', '새해 첫 해를 맞으러 오르는 봉우리예요.'], ['우도', 'udo', '소가 누운 모습을 닮은 섬이에요.']].map(([n, i, t]) => { const p = W.places.find(x => x[0] === n); return ['far', `${p[1]},${p[3]}`, i, n, t]; }), ...(ISLE.merPos() ? [['mermaid', '', 'mermaid', '인어', '먼바다 바위에 앉아 있어요. 아주 드물게 나타나요.']] : [])].map(([a, v, i, n, t]) => `<div class="card">${ic(i)}<span>${n}</span><p>${t}</p>${btn(a, v, '가 보기')}</div>`).join('')}</div>`],
    fairs: () => ['제주의 진짜 축제', `<p>실제로 열린 날짜에 맞춰 섬에 축제 마당이 서요. 일정은 해마다 바뀌니 가기 전에 주최 측 공지를 확인하세요.</p>${D.festivals.map(f => ({ f, on: S.fairOn(f), d: S.fairIn(f) })).sort((a, b) => b.on - a.on || a.d - b.d).map(({ f, on, d }) => `<div class="row">${ic(f.m || 'fest_autumn')}<div>${f.n}<p>${f.t}</p><p>${f.p}, ${f.from.join('월 ')}일${f.from.join() === f.to.join() ? '' : `부터 ${f.to.join('월 ')}일`} (${f.y}년 일정)${on || !S.state.real ? '' : `, 지난 일정대로라면 ${d}일 뒤`}</p></div>${btn('fair', f.k, on ? '지금 가기' : '가 보기', 0, on ? '' : 'alt')}</div>`).join('')}`],
    sea: () => {
      const s = S.state, r = S.rate(), N = [['miyeok', '바다숲이 자라요'], ['jeonbok', '해산물이 늘어요'], ['diver', '해녀가 수확해요'], ['shell', '껍데기가 남아요'], ['reef', '어초로 되돌려요']], m = Math.max(r.gain, r.loss, .001);
      const tip = r.target < s.h - .06 ? '지금 구성이 이어지면 바다가 지쳐요. 해조류를 더 심거나 어초를 놓아 보세요.' : r.target > .8 ? '아주 건강한 구성이에요. 값비싼 해산물을 조금 늘려도 좋아요.' : '균형이 잘 잡혀 있어요.';
      return ['바다의 선순환', `<div class="two"><div class="loop"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="37" fill="none" stroke="#bfe3e3" stroke-width="7"/><circle cx="50" cy="50" r="37" fill="none" stroke="#0f8f9f" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct(s.h)} 100" transform="rotate(-90 50 50)"/></svg><div class="mid" style="left:50%;top:50%"><b>${pct(s.h)}%</b>${S.stage().name}</div>${N.map(([k, t], i) => { const a = i / 5 * 6.283 - 1.571; return `<div style="left:${50 + Math.cos(a) * 37}%;top:${50 + Math.sin(a) * 37}%">${ic(k)}<span>${t}</span></div>`; }).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:12px;justify-content:center"><p>${S.stage().desc}. 지금은 해산물이 <b>${S.growMul().toFixed(2)}배</b> 속도로 자라요.</p><div>바다를 살리는 힘<i class="bar g"><s style="width:${r.gain / m * 100}%"></s></i></div><div>수확의 부담<i class="bar r"><s style="width:${r.loss / m * 100}%"></s></i></div><p class="note">이대로 계속 수확하면 바다 건강은 ${pct(r.target)}% 근처로 가요. ${tip}</p></div></div>
      <h3>돌아온 바다 식구</h3><div class="grid">${D.visitors.map(v => { const y = s.seen.includes(v.k); return `<div class="card ${y ? s.h >= v.at ? 'on' : '' : 'lock'}">${ic(v.k)}<span>${y ? v.name : '아직 모르는 손님'}</span><p>${y ? s.h >= v.at ? v.desc : `지금은 떠났어요. ${pct(v.at)}%에 돌아와요` : `바다 건강 ${pct(v.at)}%`}</p></div>`; }).join('')}</div>`];
    },
    plot: ([zi, pi]) => {
      const s = S.state, p = s.zones[zi].plots[pi], c = D.species[p.s], left = (1 - p.g) * c.grow / S.growMul() / (S.inSeason(p.s) ? 1.5 : 1);
      return [`${D.zoneName(zi)} 자리`, `<div class="row">${ic(p.s)}<div>${c.name}<p>${p.st === 3 ? '바다 친구가 먹으러 오고 있어요' : p.st ? '해녀가 수확하러 갔어요' : p.e && p.g < 1 ? `바다 친구가 먹고 간 자리예요. 거름 덕에 더 빨리 자라요. ${time(left / D.graze.grow)} 남았어요` : p.g >= 1 ? '다 자랐어요' : `${time(left)} 남았어요`}</p><i class="bar"><s style="width:${p.g * 100}%"></s></i></div>${p.g >= 1 && !p.st ? btn('harvest', zi + ',' + pi, '수확하기', s.zones[zi].rest > 0) : ''}</div>
      <p class="note">수확한 자리는 같은 종이 저절로 다시 자라요. 다른 종을 심으면 처음부터 자라요. 심는 건 모두 무료예요.</p><div class="grid">${Object.keys(D.species).map(k => { const d = D.species[k]; return `<div class="card ${s.lvl < d.lv ? 'lock' : k === p.s ? 'on' : ''}">${ic(k)}<span>${d.name}</span><p>${d.desc}<br>${time(d.grow)} · ${ecoWord(d.eco)}${S.inSeason(k) ? '<br>지금 제철' : ''}</p>${k === p.s ? btn('', '', '심어져 있어요', 1) : s.lvl < d.lv ? btn('', '', `레벨 ${d.lv}`, 1) : btn('plant', `${zi},${pi},${k}`, S.seedCost(k) ? coin(S.seedCost(k)) : '무료', p.st || s.coins < S.seedCost(k))}</div>`; }).join('')}</div>`];
    },
    zone: ([zi]) => {
      const s = S.state, z = s.zones[zi], n = z.reef + 1;
      return [D.zoneName(zi), `<div class="row">${ic('buoy')}<div>금채기<p>${z.rest > 0 ? `바다가 쉬는 중이에요. ${time(z.rest)} 남았어요${s.easy ? '. 영차를 누르면 남은 초가 줄어요' : ''}` : z.cd > 0 ? `${time(z.cd)} 뒤에 다시 정할 수 있어요` : `${S.REST}초 동안 모든 바당과 해녀가 함께 쉬어요. 끝나면 모두 다 자라고 두 배로 수확해요.${s.easy ? ' 쉬는 동안 영차를 누르면 남은 초가 줄어요.' : ''}`}</p></div>${btn('rest', zi, '쉬게 하기', z.rest > 0 || z.cd > 0)}</div>
      <div class="row">${ic('reef')}<div>인공어초 ${z.reef} / 3<p>${z.reef < 3 ? '놓을수록 바다가 스스로 회복하고 덤 수확이 늘어요. 패각 공방에서 만들어요.' : '어초가 가득해 물고기들의 집이 됐어요.'}</p></div>${z.reef < 3 ? `<div class="bs">${need({ reef: n })}${btn('reef', zi, '놓기', !S.hasItems({ reef: n }))}</div>` : ''}</div>
      <div class="row">${ic('feed')}<div>바다비료<p>이 바당 전체의 성장을 확 앞당겨요.</p></div><div class="bs">${need({ feed: 1 })}${btn('feed', zi, '뿌리기', !S.hasItems({ feed: 1 }))}</div></div>
      <h3>모두 한 종으로 심기</h3><div class="grid">${Object.keys(D.species).filter(k => D.species[k].lv <= s.lvl).map(k => { const c = S.seedCost(k) * z.plots.filter(p => p.s !== k && !p.st).length; return `<div class="card">${ic(k)}<span>${D.species[k].name}</span>${btn('plantAll', `${zi},${k}`, c ? coin(c) : '무료', s.coins < c || z.plots.every(p => p.s === k))}</div>`; }).join('')}</div>`];
    },
    bld: ([id]) => {
      const s = S.state, b = s.blds.find(x => x.id == id); if (!b) return ['', '']; const d = D.buildings[b.k] || D.decor[b.k], tail = `<div class="bs">${btn('move', id, '위치 옮기기', 0, 'alt')}${D.decor[b.k] ? btn('removeB', id, `치우기 ${coin(D.decor[b.k].cost / 2)}`, 0, 'alt') : ''}</div>`;
      if (D.grow[b.k]) { const g = D.grow[b.k], left = time((1 - (b.g || 0)) * S.growTime(b)), y = b.g >= 1, [n, k, a, w, p, v] = {
        tangerine: ['감귤나무', 'gyul', '귤이 주렁주렁 열렸어요', '뒤에 귤이 익어요', '가을과 겨울에는 두 배 빨리 익어요. 귤은 시장에 팔거나 감귤차, 에이드, 타르트로 만들어요.', '귤 따기'],
        pigs: ['흑돼지 돌담우리', 'pork', '흑돼지를 낼 수 있어요', '뒤에 준비돼요', '횟집 손님에게 흑돼지구이로 내거나 시장에 팔아요.', '가져오기'],
        minbak: ['올레 민박', 'coin', `올레꾼이 숙박비 ${num(S.stayFee())}냥을 냈어요`, '뒤에 올레꾼이 떠나며 숙박비를 내요', '민박이 있으면 횟집 손님도 더 자주 찾아와요. 마을이 예쁠수록 숙박비가 올라요.', '받기'] }[b.k];
        return [n, `<div class="row">${ic(k)}<div>${y ? a : `${left} ${w}`}<p>${p}</p><i class="bar"><s style="width:${(b.g || 0) * 100}%"></s></i></div>${btn('pickGrow', id, v, !y)}</div>${tail}`]; }
      if (!d.recipes) return [d.name, `<div class="row">${ic(b.k)}<div><p>${d.desc || `마을 매력 +${d.charm}`}</p></div></div>${tail}`];
      const cells = [...b.done.map(r => `<button class="r f" data-a="collect" data-v="${id}">${ic(r)}받기</button>`), ...b.q.map((j, i) => `<div class="f">${ic(j.r)}${i ? '대기' : time(j.left)}</div>`)]; while (cells.length < S.slots()) cells.push('<div>빈 자리</div>');
      return [d.name, `<div class="row" style="background:none;padding:0"><div class="q">${cells.join('')}</div>${b.q.length ? btn('rush', id, `바로 완성 ${ic('pearl')}1`, s.pearls < 1, 'alt') : ''}</div><div class="grid">${d.recipes.map(r => { const c = D.recipes[r]; return `<div class="card ${s.lvl < c.lv ? 'lock' : ''}">${ic(r)}<span>${D.goods[r].name}</span>${need(c.in)}<p>${time(c.time)} · 판매가 ${D.goods[r].price}</p>${s.lvl < c.lv ? btn('', '', `레벨 ${c.lv}`, 1) : btn('cook', `${id},${r}`, '만들기', !S.hasItems(c.in) || b.q.length + b.done.length >= S.slots())}</div>`; }).join('')}</div>${tail}`];
    },
    season: () => {
      const J = S.jeju(), hm = h => `${Math.floor(h)}시 ${String(Math.floor(h % 1 * 60)).padStart(2, '0')}분`;
      const s = S.state, se = D.seasons[S.season()], on = S.festOn(), f = s.fest, left = S.seasonLeft();
      return [on ? se.fest : `하도리의 ${se.name}`, `<div class="row">${ic(se.icon)}<div>${se.name}<p>${se.desc}</p><i class="bar"><s style="width:${100 - left / D.SEASON * 100}%"></s></i><p>${on ? `축제는 ${time(left)} 뒤에 끝나요` : `${time(left - D.FEST_AT)} 뒤에 ${se.fest} 마당이 열려요`}</p></div></div>
      <div class="row">${ic('sunrise')}<div>${s.real ? `제주는 지금 ${hm(J.h)}` : '빠른 시간으로 흐르는 중'}<p>${s.real ? `계절과 밤낮이 제주의 실제 날짜와 시각을 따라요. 오늘 해는 ${hm(J.rise)}쯤 뜨고 ${hm(J.set)}쯤 져요.` : '계절은 8분, 하루는 4분마다 바뀌어요.'}</p></div>${btn('real', '', s.real ? '빠르게 보기' : '실제 시간으로', 0, 'alt')}</div>
      <div class="row">${ic('cheongsa')}<div>${se.hol[0]}<p>${se.hol[1]}</p></div>${btn('gift', '', S.giftReady() ? '명절 선물 받기' : s.real ? '내일 또 받아요' : '받았어요', !S.giftReady())}</div>
      ${on && f ? `<p>${se.fd}</p><div class="grid">${f.wish.map((w, i) => `<div class="card ${w.ok ? 'on' : ''}">${ic(w.k)}<span>${S.item(w.k).name} ${w.n}개</span><p>${w.ok ? '모두가 맛있게 나눠 먹었어요' : `${s.inv[w.k] || 0}개 있어요`}</p>${w.ok ? btn('', '', '이뤘어요', 1) : btn('grant', i, `나누기 ${coin(w.coins)}`, !S.hasItems({ [w.k]: w.n }))}</div>`).join('')}</div>
      <div class="row">${ic('diver_' + se.skin)}<div>${S.festAll() ? '축제 대목! 모든 값이 20% 올랐어요' : '소원을 모두 이루면'}<p>${S.festAll() ? '불꽃놀이를 즐기며 마음껏 팔아 보세요.' : `${D.skins[se.skin].name} 옷, 진주 5개, 동전 ${num(80 * s.lvl)}개, 불꽃놀이와 축제 대목`}</p></div>${btn('goFest', '', '축제 마당 보기', 0, 'alt')}</div>` : ''}
      <h3>지금 제철</h3><p class="note">제철 해산물은 1.5배 빨리 자라고 20% 비싸게 팔려요.</p><div class="grid">${se.up.map(k => `<div class="card ${s.lvl < D.species[k].lv ? 'lock' : ''}">${ic(k)}<span>${D.species[k].name}</span>${s.lvl < D.species[k].lv ? `<p>레벨 ${D.species[k].lv}</p>` : ''}</div>`).join('')}</div>
      <h3>하도리의 한 해</h3><div class="grid">${D.seasons.map((x, i) => `<div class="card ${x === se ? 'on' : ''}">${ic(x.icon)}<span>${x.name}</span><p>${x.fest}<br>제철 ${x.up.map(k => D.species[k].name).join(', ')}${s.stats['fest_' + x.k] ? `<br>${s.stats['fest_' + x.k]}번 성공` : ''}</p></div>`).join('')}</div>`];
    },
    relief: () => RELIEF(),
    goTown: () => ['다같이 놀기', `<p>다같이 놀기와 소식판은 여러 사람을 이어 주는 Claude 주소에서 열려요. 이 주소에서는 혼자 놀기를 할 수 있어요.</p><p>건너가서 Claude에 로그인하면 모두가 함께 키우는 마을에 들어갈 수 있어요. 두 주소의 기록은 따로 저장되고, 설정의 '기록 옮기기'로 가져올 수 있어요.</p><div class="bs"><a class="btn" href="${D.home}" target="_blank" rel="noopener noreferrer">다같이 하러 가기</a></div>`],
    move: () => movePanel(),
    link: () => ['게임 링크', `<p>이 주소를 길게 눌러 복사하세요.</p><p style="user-select:text;-webkit-user-select:text;overflow-wrap:anywhere">${D.link}</p>`],
    menu: () => ['설정', `<div class="row">${ic('harubang')}<div>친구 초대<p>링크를 보내면 누구나 들어올 수 있어요.</p></div>${btn('share', '', '링크 복사')}</div><div class="row">${ic('oil_kit')}<div>제주 바다 돕기<p>후원과 자원봉사를 받는 곳을 모았어요.</p></div>${btn('open', 'relief', '보기')}</div><div class="row">${ic('harubang')}<div>제주 이야기<p>해녀, 영등굿, 정낭 등 게임 속 문화를 읽어요.</p></div>${btn('open', 'story', '읽기')}</div><div class="row"><div>${pref.multi ? '다같이 놀고 있어요' : '혼자 놀고 있어요'}<p>화면 위 동그란 단추로도 바로 바꿀 수 있어요.</p></div><div class="bs">${btn('swap', '', pref.multi ? '혼자 놀기' : '다같이 놀기')}${btn('title', '', '시작 화면', 0, 'alt')}</div></div><div class="row"><div>기록 옮기기<p>혼자 놀기 기록을 다른 주소나 기기에서 이어 해요.</p></div>${btn('moveGo', '', '열기', 0, 'alt')}</div><div class="row"><div>편하게 키우기<p>해녀가 알아서 물질하고 팔아요. 끄면 수확, 판매, 요리를 직접 해요.</p></div>${btn('easy', '', S.state.easy ? '켜짐' : '꺼짐', 0, S.state.easy ? '' : 'alt')}</div><div class="row">${ic('spot_sanbang')}<div>제주 한 바퀴<p>명소를 찾아가 구경해요.</p></div>${btn('open', 'tour', '구경', 0, 'alt')}</div><div class="row"><div>소리<p>파도와 숨비소리</p></div>${btn('sound', '', pref.sound ? '켜짐' : '꺼짐', 0, pref.sound ? '' : 'alt')}</div><div class="row"><div>배경음악<p>아침, 낮, 노을, 밤, 축제마다 다른 곡이 흘러요.</p></div>${btn('music', '', pref.music ? '켜짐' : '꺼짐', 0, pref.music ? '' : 'alt')}</div><div class="row"><div>저장<p>몇 초마다 이 브라우저에 자동으로 저장돼요. 다른 기기로는 이어지지 않아요.</p></div></div><div class="row"><div>처음부터 다시<p>마을과 바다가 모두 처음으로 돌아가요.</p></div>${btn('open', 'reset', '새로 시작', 0, 'alt')}</div><div class="row"><div>놀이 방법<p>물질, 시장, 바다 건강을 다시 읽어요.</p></div>${btn('open', 'help', '보기', 0, 'alt')}</div><p class="note">조작: 끌어서 이동, 두 손가락이나 휠로 확대, 두 손가락을 비틀거나 오른쪽 단추로 끌어 회전. 다 자란 해산물은 누르거나 쓸어서 수확해요.</p>`],
    help: () => ['놀이 방법', [['taewak', '물질', '다 자란 해산물을 누르거나 쓸면 해녀가 따 와요. 수확한 자리는 저절로 다시 자라요.'], ['miyeok', '심기', '자라는 중인 자리를 누르면 다른 종을 심을 수 있어요.'], ['market', '팔기', '시장은 무엇이든 사 주고, 배 주문은 값을 더 쳐 줘요.'], ['shell', '선순환', '껍데기로 패각 공방에서 어초와 비료를 만들어 바당에 돌려주세요.'], ['buoy', '바당 돌보기', '바당에 마우스를 올리면(휴대폰은 바당을 한 번 누르면) 이름표가 보여요. 이름표를 누르면 금채기, 어초, 비료를 쓸 수 있어요.'], ['flower', '계절과 축제', '계절과 밤낮은 제주의 실제 시각을 따라요. 계절 창에서 빠른 시간으로 바꾸면 다른 계절도 볼 수 있어요. 축제는 8분마다 4분 동안 열려요. 소원을 모두 이루면 축제 옷을 받아요.'], ['diver_tangerine', '해녀 옷', '마을을 키우면 새 옷이 열려요. 쉬고 있는 해녀를 누르면 옷장이 열려요.']].map(([k, n, t]) => `<div class="row">${ic(k)}<div>${n}<p>${t}</p></div></div>`).join('')],
    story: () => ['제주 이야기', `${D.story.map(([k, n, t]) => `<div class="row">${ic(k)}<div>${n}<p>${t}</p></div></div>`).join('')}<h3>제주말 한마디</h3><div class="grid">${D.talk.map(([a, b]) => `<div class="card"><span>${a}</span><p>${b}</p></div>`).join('')}</div>`],
    hoe: () => {
      const s = S.state, b = S.hoeBld(), ST = { come: '오는 중', wait: '주문했어요', cut: '회를 뜨는 중', eat: '맛있게 먹는 중', go: '돌아가는 중' }; if (!b) return ['', ''];
      return ['해녀 횟집', `<div class="row">${ic('hoe')}<div>갓 잡은 해산물을 해녀가 바로 썰어 내요<p>손님 머리 위 접시를 눌러도 돼요. 시장보다 2배 넘게 받아요.</p></div></div>
      ${s.guests.length ? s.guests.map(g => `<div class="row">${ic('guest_' + g.v)}<div>${D.guests[g.v]}: ${D.hoe[g.k].name}<p>${ST[g.st]}</p></div>${g.st === 'wait' ? `<div class="bs">${need(D.hoe[g.k].in)}${btn('serve', g.id, `${g.k === 'hoe_pork' ? '굽기' : '회 뜨기'} ${coin(S.hoePrice(g.k))}`, !S.hasItems(D.hoe[g.k].in))}</div>` : ''}</div>`).join('') : '<p>곧 손님이 배를 타고 찾아와요.</p>'}
      <h3>차림표</h3><div class="grid">${Object.keys(D.hoe).map(k => { const d = D.hoe[k], y = s.lvl >= d.lv; return `<div class="card ${y ? '' : 'lock'}">${ic(k)}<span>${d.name}</span>${y ? need(d.in) + coin(S.hoePrice(k)) : `<p>레벨 ${d.lv}</p>`}</div>`; }).join('')}</div><div class="bs">${btn('move', b.id, '위치 옮기기', 0, 'alt')}</div>`];
    },
    reset: () => ['정말 새로 시작할까요?', `<p>지금까지의 마을을 되돌릴 수 없어요.</p><div class="bs">${btn('close', '', '계속 키우기')}${btn('reset', '', '모두 지우고 새로 시작', 0, 'alt')}</div>`],
    away: () => ['다녀오셨어요?', `<div class="row">${ic('diver')}<div>${time(away.sec)} 동안 ${away.harvest ? `해녀회가 물질을 ${num(away.harvest)}번 했어요` : '바다가 자랐어요'}<p>${away.coins > 0 ? `넘친 해산물을 팔아 동전 ${num(away.coins)}개를 벌었어요.` : '다 자란 해산물이 기다려요.'}</p></div></div>${btn('close', '', '마을로 가기')}`],
  };
  const show = (k, ...a) => { const fresh = !open; open = [k, a]; $('sbody').scrollTop = 0; paintSheet(); $('sheet').hidden = $('shade').hidden = false; document.body.classList.add('sheeted'); if (fresh) $('sheet').querySelector('.x').focus({ preventScroll: true, focusVisible: false }); };
  const close = () => { open = null; $('sheet').hidden = $('shade').hidden = true; document.body.classList.remove('sheeted'); };
  const paintSheet = () => { if (!open) return; const [t, b] = P[open[0]](open[1]); if (!t) return close(); set($('stitle'), t); set($('sbody'), b); };

  // ---- HUD ----
  $('dock').innerHTML = ''; $('turn').innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/></svg>';
  const stepName = q => q.t === 'zone' ? [D.zoneName(q.v), 'buoy'] : q.t === 'hire' ? [`${D.diverNames[q.v]} 해녀`, 'diver'] : [(D.buildings[q.v] || D.decor[q.v]).name, q.v];
  const growName = g => ({ zone: () => [`${D.zoneName(g.v)} 열기`, 'buoy'], hire: () => [`${D.diverNames[g.v]} 해녀 모셔오기`, 'diver'], build: () => [`${(D.buildings[g.v] || D.decor[g.v]).name} 짓기`, g.v], land: () => ['마을 터 넓히기', 'camellia'], back: () => ['뒷마을 터 넓히기', 'gotjawal'], breath: () => [`긴 숨 ${g.v + 1}단계`, 'diver'], net: () => [`큰 망사리 ${g.v + 1}단계`, 'taewak'] })[g.k]();
  const DOCK = [['orders', 'boat', '주문'], ['market', 'market', '시장'], ['divers', 'diver', '해녀'], ['build', 'harubang', '짓기'], ['sea', 'dolphin', '바다']];
  // 신령한 손님(설문대할망, 영등할망, 용왕님)이 오면 화면이 잠깐 다가가 보여 주고, 머무는 동안 어디 있는지 찾아가는 단추가 뜹니다
  let wonderK = '', oilPeek = 0, phaseK = '', askRide = null; // askRide: 말을 누르면 잠깐 뜨는 '탈래요?'
  const ponyTap = m => { const i = SCENERY.pony(m), P = D.ponies[i]; if (!P) return; if (SCENERY.riding() === i) return act.rideOff(); SFX.play('neigh', P.pitch); SCENERY.react(i, P.act); float(W.posTop(m), `${P.n}: ${P.hi}`); askRide = SCENERY.riding() >= 0 ? null : { i, m, until: performance.now() + 6000 }; labels(); };
  SCENERY.onRide = i => { const P = D.ponies[i]; SFX.play('neigh', P.pitch); toast(`${ic('pony')}<div>${P.n}와 목장 한 바퀴!<br><small>즐거웠어요. 또 타러 와요</small></div>`); }; // oilPeek: 기름띠가 처음 밀려올 때 한 번, 먼바다의 기울어진 배를 잠깐 보여 줍니다
  const wonderHud = () => { const w = ISLE.wonder(), wk = w ? w[0] : ''; if (wonderK === wk) return; const fresh = wk && !wonderK; wonderK = wk; $('wonder').hidden = !w; if (!w) return; set($('wonder'), `${ic(w[0])}${w[1]} 보기`); if (fresh && !open && !place && !brush && !view && !TOWN.home && S.state.guide >= 99 && !document.body.classList.contains('titled')) act.wonder(1); };
  const hud = () => { TOWN.hud(); wonderHud();
    const s = S.state; set($('lv').querySelector('b'), '' + s.lvl); $('lv').querySelector('s').style.width = s.xp / S.need(s.lvl) * 100 + '%'; $('lv').title = `레벨 ${s.lvl}, 경험치 ${s.xp}/${S.need(s.lvl)}`;
    set($('coins'), ic('coin', '동전') + num(s.coins)); set($('pearls'), ic('pearl', '진주') + s.pearls); set($('stock'), ic('store') + `<small>창고</small>${S.count()}/${S.cap()}`); $('stock').classList.toggle('full', S.count() >= S.cap());
    const se = D.seasons[S.season()], fw = S.festOn() && s.fest ? s.fest.wish.filter(w => !w.ok && S.hasItems({ [w.k]: w.n })).length : 0; $('season').classList.toggle('fest', S.festOn()); set($('season'), `${ic(se.icon)}${S.festOn() ? '축제' : se.name}${fw || S.giftReady() ? `<em>${fw || '!'}</em>` : ''}`); SFX.mood(s.brk && !s.oil ? 'rest' : SCENERY.mood()); SFX.hush(SCENERY.hush); if (view && view.photo) paintShot(); if (eraNote && !document.body.classList.contains('titled')) { eraNote = 0; toast(`${ic('harubang')}<div>함께 키우는 마을이 새로 시작됐어요<br><small>모두 같이 처음부터 다시 키워요. 동전과 진주, 옷은 그대로예요</small></div>`, 1); } { const ph = SCENERY.phase(); if (ph !== phaseK && !document.body.classList.contains('titled')) { const [n, say] = D.phases[ph]; if (!s.oil) toast(`<div>${phaseK ? `${n}${(n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? '이' : '가'} 됐어요` : `지금 제주는 ${n}`}<br><small>${say}</small></div>`); phaseK = ph; } }
    set($('hname'), `<small>바다 건강</small>${S.stage().name}`); set($('hpct'), pct(s.h) + '%'); const H = $('health'); H.querySelector('s').style.width = s.h * 100 + '%'; H.querySelector('u').style.left = `calc(${S.rate().target * 100}% - 2px)`; H.title = '주황 눈금은 지금 구성으로 바다가 향하는 곳이에요';
    $('back').hidden = !W.away() || !!brush; const ok = s.orders.filter(o => o.wait <= 0 && S.hasItems(o.need)).length; set($('dock'), DOCK.filter(x => !s.easy || (x[0] !== 'orders' && x[0] !== 'market')).concat(s.easy ? [['any', 'seonggae', '심기'], ['tour', 'spot_sanbang', '구경']] : []).map(([v, i, t]) => `<button data-a="${v === 'any' ? 'brush' : 'open'}" data-v="${v}">${ic(i)}${t}${v === 'orders' && ok ? `<em>${ok}</em>` : ''}</button>`).join(''));
    document.body.classList.toggle('easy', s.easy); $('quest').dataset.a = S.inTown() ? 'open' : s.easy ? 'grow' : 'quest'; $('quest').dataset.v = S.inTown() ? 'shared' : ''; $('dive').dataset.a = s.easy ? 'cheer' : 'harvestAll'; const oily = !!s.oil && !TOWN.home; document.body.classList.toggle('oily', oily); $('brk').classList.toggle('on', !!s.brk && !oily); $('brk').classList.toggle('vol', oily); $('brk').dataset.a = oily ? 'vol' : 'brk'; set($('brk'), oily ? (s.vol > 0 ? `${ic('vol_0')}자원봉사자가 닦는 중 <small>${Math.ceil(s.vol)}초</small>` : `${ic('vol_0')}자원봉사자 부르기 <small>${ic('pearl')}${D.oil.vol.cost}</small>`) : `${ic(s.brk ? 'taewak' : 'ganse')}${s.brk ? '다시 물질' : '다 같이 쉬기'}`);
    const TQ = () => { const q = S.STEPS[s.town], a = s.town ? D.town.need(s.town) : 0, b = D.town.need(s.town + 1), x = s.sum || 0; $('quest').classList.toggle('ok', false); set($('quest'), q ? `${ic(stepName(q)[1])}<div>함께 열기: ${stepName(q)[0]}<br><small>${num(x)} / ${num(b)}점</small><i><s style="width:${Math.max(0, Math.min(100, (x - a) / (b - a) * 100))}%"></s></i></div>` : `${ic('harubang')}<div>마을을 다 키웠어요<br><small>모두 ${num(x)}점</small></div>`); };
    if (s.easy && S.inTown()) { TQ(); $('dive').disabled = !!s.brk; set($('dive'), `${ic('taewak')}${s.brk ? '휴식 중' : !s.oil && S.closed() > 0 ? `금채기<br>${Math.ceil(S.closed())}초` : '영차!'}`); return; }
    if (s.easy) { const g = S.nextGrow(), [n, i] = growName(g), y = s.coins >= g.cost; $('quest').classList.toggle('ok', y); set($('quest'), `${ic(i)}<div>${y ? '키우기' : '다음'}: ${n}<br><small>${ic('coin')}${y ? num(g.cost) : `${num(s.coins)} / ${num(g.cost)}`}</small><i><s style="width:${Math.min(100, s.coins / g.cost * 100)}%"></s></i></div>`); $('dive').disabled = !!s.brk; set($('dive'), `${ic('taewak')}${s.brk ? '휴식 중' : !s.oil && S.closed() > 0 ? `금채기<br>${Math.ceil(S.closed())}초` : '영차!'}`); return; }
    const q = S.questDef(), n = S.questNow(), dn = n >= q.n; $('quest').classList.toggle('ok', dn); set($('quest'), `${q.t}<br><small>${dn ? `눌러서 동전 ${num(q.c)}개와 진주 받기` : `${n} / ${q.n}`}</small>${dn ? '' : `<i><s style="width:${n / q.n * 100}%"></s></i>`}`);
    const r = s.brk ? 0 : S.ripeCount(); $('dive').disabled = !r; set($('dive'), `${ic('taewak')}${s.brk ? '휴식 중' : r ? `물질 나가기<br>${r}곳` : S.closed() > 0 ? `금채기<br>${Math.ceil(S.closed())}초` : '자라는 중'}`);
  };
  let sayT = 0, sayNow = null; const talk = () => { // 쉬는 해녀가 가끔 제주말을 건넵니다
    if (t > sayT) { const idle = S.state.divers.map((d, i) => i).filter(i => !S.state.divers[i].job); sayNow = sayNow || !idle.length || !GUIDE_DONE() ? null : [idle[Math.random() * idle.length | 0], D.talk[Math.random() * D.talk.length | 0]]; sayT = t + (sayNow ? 5 : 9); }
    if (!sayNow) return null; const v = W.diverTop(sayNow[0]); return v && ['say', v, 'sign say', 'open', 'skin,' + sayNow[0], `${sayNow[1][0]}<small>${sayNow[1][1]}</small>`]; };
  const GUIDE_DONE = () => S.state.guide >= 8;
  const tags = new Map(), mouse = { x: 0, y: 0, on: false }; let hovZ = -1, hovId = '', tapZ = -1, tapX = 0, tapY = 0, tapUntil = 0;
  // 화면의 (px, py)가 이름표 자리와 그 아래 땅 사이 가까이에 있는지
  const nearPt = (px, py, v, r) => { const a = W.screen(v); if (!a.on) return false; const ax = a.x, ay = a.y, b = W.screen(v.clone().setY(0)), dx = b.x - ax, dy = b.y - ay, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - dx * u, py - ay - dy * u) < (r || 46); };
  const hovers = (id, v, r) => id === hovId || (mouse.on && nearPt(mouse.x, mouse.y, v, r)) || (performance.now() < tapUntil && nearPt(tapX, tapY, v, r)); // 장소 이름표는 마우스를 올린 곳(휴대폰은 방금 누른 곳)에만 보입니다
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const t = e.target, b = t.closest ? t.closest('#labels button') : null; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = t === $('cv') || !!b; hovId = b ? b.dataset.id || '' : ''; hovZ = b && b.dataset.a === 'open' && b.dataset.v.startsWith('zone,') ? +b.dataset.v.slice(5) : t === $('cv') ? W.zoneAt(e.clientX, e.clientY) : -1; }, { passive: true }); addEventListener('mouseout', e => { if (!e.relatedTarget) { hovZ = -1; hovId = ''; mouse.on = false; } });
  const labels = () => {
    const s = S.state, want = [], i = s.zones.length, tz = performance.now() < tapUntil ? tapZ : -1; s.zones.forEach((z, zi) => { if (zi !== hovZ && zi !== tz) return; const p = W.zonePos(zi), v = W.plotPos(zi, 0); /* 바당 이름표는 마우스를 올린 바당(휴대폰은 방금 누른 바당)에만 보입니다 */ v.set(p.x, .3, p.z - 4.6); want.push(['z' + zi, v, 'sign zn', 'open', `zone,${zi}`, `${D.zoneName(zi)}${z.rest > 0 ? ` <small>금채기 ${Math.ceil(z.rest)}초</small>` : ''}`]); });
    want.push(...TOWN.labels());
    const np = W.zonePos(i), nv = W.plotPos(0, 0); nv.set(np.x, 0, np.z); const lk = s.lvl < S.zoneLv(i); if (!TOWN.home && !S.inTown()) want.push(['next', nv, 'sign next' + (lk || s.coins < S.zoneCost(i) ? ' no' : ''), 'buyZone', '', `${D.zoneName(i)} 열기<small>${lk ? `레벨 ${S.zoneLv(i)}부터` : ic('coin') + num(S.zoneCost(i))}</small>`]);
    ISLE.tales().forEach(([k, n, v]) => want.push(['t' + k, v, 'place', 'tale', k, n]));
    { const m = ISLE.merPos(); if (m) want.push(['mermaid', m, 'place', 'mermaid', '', ISLE.look('mer')[1]]); } D.festivals.forEach(f => { if (!S.fairOn(f)) return; const v = W.plotPos(0, 0); v.set(f.x, (f.h || .7) + 4, f.z); want.push(['f' + f.k, v, 'place', 'fair', f.k, f.n]); }); ISLE.spots.forEach(s => { const v = W.plotPos(0, 0); v.set(s.x, s.h, s.z); if (hovers('s' + s.k, v)) want.push(['s' + s.k, v, 'place', 'spot', s.k, s.n]); });
    W.places.forEach(([n, x, y, z]) => { const v = W.plotPos(0, 0); v.set(x, y, z); if (hovers('p' + n, v, 90)) want.push(['p' + n, v, 'place', 'visit', `${x},${z}`, n]); });
    s.guests.forEach(g => { if (g.st !== 'wait') return; const v = W.guestTop(g.id); if (v) want.push(['g' + g.id, v, 'done' + (S.hasItems(D.hoe[g.k].in) ? '' : ' no'), 'serve', g.id, ic(g.k, D.hoe[g.k].name + ' 주문')]); });
    if (s.oil && !TOWN.home && s.oil.L.length) { const o = s.oil.L[0]; want.push(['oil', at3({ x: o.x, z: o.z - 4 }), 'sign next oil', 'wipeNow', '', `기름띠 닦기<small>${s.oil.L.length}곳 남음${S.people() > 1 ? ` · ${S.people()}명이 함께` : ''}</small>`]); }
    { const r = SCENERY.riding(); if (r >= 0 && !TOWN.home) { const v = W.posTop(SCENERY.ponyM(r)); v.y += 1.6; want.push(['pony', v, 'sign next', 'rideOff', '', '내리기']); } }
    if (askRide) { if (performance.now() > askRide.until || TOWN.home || SCENERY.riding() >= 0) askRide = null; else { const v = W.posTop(askRide.m); v.y += .7; want.push(['pony', v, 'sign next', 'rideAsk', '', `${D.ponies[askRide.i].n} 탈래요?`]); } }
    { const e = s.eat; if (e && !e.done && !e.scared && !TOWN.home) { const p = W.plotPos(e.zi, e.pi); p.y = 2.2; want.push(['eat', p, 'place eat', 'goEat', '', `${ic(e.k)}${e.t < D.graze.come ? '먹으러 오는 중' : '냠냠 먹는 중'}`]); } }
    const say = talk(); if (say) want.push(say);
    if (S.festOn()) want.push(['fest', W.festPos(), 'sign next', 'open', 'season', D.seasons[S.season()].fest]);
    s.blds.forEach(b => { if (b.done && b.done.length) want.push(['b' + b.id, W.bldTop(b), 'done', 'collect', b.id, ic(b.done[0], '완성품 받기')]); else if (b.g >= 1 && (b.k === 'pigs' || b.k === 'minbak')) want.push(['b' + b.id, W.bldTop(b), 'done', 'pickGrow', b.id, ic(b.k === 'pigs' ? 'pork' : 'coin', '거두기')]); });
    const seen = new Set(), sf = W.signFade(); for (const [id, v, c, a, d, h] of want) { seen.add(id); let e = tags.get(id); if (!e) { e = document.createElement('button'); e.dataset.id = id; $('labels').append(e); tags.set(id, e); } if (e.className !== c) e.className = c; e.dataset.a = a; e.dataset.v = d; set(e, h); const q = W.screen(v), zs = c === 'sign zn'; e.hidden = !q.on || (zs && sf < .04); e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`; }
    for (const [id, e] of tags) if (!seen.has(id)) { e.remove(); tags.delete(id); }
  };

  // ---- 첫 시작 가이드: 직접 해 보면 다음으로 넘어갑니다 ----
  const el = q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width + 16, h: r.height + 16, r: Math.min(30, r.height / 2 + 8) } : null; };
  const ripePlot = () => { let o = null; S.state.zones[0].plots.forEach((p, i) => { if (!o && S.ripe(p)) { const q = W.screen(W.plotPos(0, i)); if (q.on) o = { x: q.x, y: q.y - 8, w: 104, h: 104, r: 52 }; } }); return o; };
  const st = k => S.state.stats[k] || 0, inMarket = () => open && open[0] === 'market', dock = v => () => open ? el('#sheet .x') : el(`#dock [data-v=${v}]`);
  // 처음 온 사람에게 가장 먼저 알리는 것: 지금 제주 바다의 기름 유출, 그리고 돕는 곳을 찾는 단추
  const HELLO = '혼저 옵서예! 제주 하도리 해녀 마을이우다. 지금 제주 바다에는 진짜로 기름이 밀려와 있어요. 그래서 이 마을 바다도 아픈 채로 시작해요.';
  const seeOil = () => { const o = !TOWN.home && S.state.oil && S.state.oil.L[0]; if (o) W.goto(o.x + (innerWidth < innerHeight ? 0 : 5), o.z + 3, innerWidth < innerHeight ? 56 : 42); return !!o; }; /* 남은 기름띠가 화면 가운데(가로 화면에서는 말풍선을 피해 조금 왼쪽)에 오게 바다로 */
  const afterGuide = () => { const n = S.state.oil ? S.state.oil.L.length : 0; if (n && seeOil()) toast(`${ic('oil_kit')}<div>남은 기름띠 ${n}곳도 눌러서 닦아 주세요</div>`, 1); };
  const oilSpot = () => { const o = S.state.oil && S.state.oil.L[0]; if (!o) return null; const q = W.screen(new THREE.Vector3(o.x, .2, o.z)); return q.on ? { x: q.x, y: q.y, w: 130, h: 104, r: 52 } : null; };
  const OILSTEP = { t: '테두리가 빛나는 검은 기름띠를 톡톡 눌러 닦아 보세요. 다 닦으면 바다 건강이 돌아와요.', at: () => open ? el('#sheet .x') : oilSpot(), ok: () => st('wipe') >= 1, on: () => { close(); S.oilStart(); const o = S.state.oil && S.state.oil.L[0]; if (o) W.goto(0, o.z + 3, innerWidth < innerHeight ? 56 : 42); } };
  const AIDSTEP = { t: "'제주 바다 돕기'를 누르면 실제 자원봉사와 후원처가 나와요. 이 안내를 본 사람이 많을수록 게임 속 바다도 빨리 회복돼요.", at: () => open ? el('#sheet .x') : el('#aid'), ok: () => open && open[0] === 'relief', next: '알겠어요' };
  const EASY = [
    { t: HELLO, next: '알겠어요' }, OILSTEP,
    { t: '해녀들은 알아서 물질해 동전을 벌어요. 영차!를 누르면 더 빨라져요. 꾹 누르고 있어도 돼요.', at: () => open ? el('#sheet .x') : el('#dive'), ok: () => st('cheer') >= 5 },
    { t: '동전이 다 모이면 이 단추가 노랗게 빛나요. 누르기만 하면 마을이 자라요.', at: () => open ? el('#sheet .x') : el('#quest'), ok: () => st('grow') },
    AIDSTEP,
    { t: () => `이게 전부예요. ${S.state.oil && S.state.oil.L.length ? `남은 기름띠 ${S.state.oil.L.length}곳도 마저 닦아 주세요. ` : ''}아래 심기 단추로 해산물을 마음껏 심을 수 있고, 게임을 꺼 두어도 해녀들은 8시간까지 일해요.`, at: () => open ? null : oilSpot(), next: '시작하기', on: () => { close(); if (!seeOil()) { const z = W.zonePos(0); W.goto(z.x, z.z, innerWidth < innerHeight ? 56 : 42); } } }, /* 끝날 때는 바다로 돌아가, 남은 기름띠를 가리킵니다 */
  ];
  const FULL = [
    { t: HELLO, next: '알겠어요' }, OILSTEP,
    { t: '나는 순자 할망. 이제 물질하는 법을 알려 줄게요.', next: '배워 볼래요' },
    { t: '바닷속 미역이 다 자랐네요. 동그라미 안을 톡 눌러 해녀를 보내 보세요.', at: () => open ? el('#sheet .x') : ripePlot(), ok: () => st('harvest') || S.state.zones[0].plots.some(p => p.st), on: () => { close(); W.goto(0, 7); } },
    { t: '해녀가 숨을 참고 들어갔어요. 물 위로 올라올 때 내는 휘파람이 숨비소리예요.', ok: () => st('harvest') },
    { t: '수확물은 창고에 쌓여요. 이제 시장을 열어 볼까요?', at: dock('market'), ok: () => inMarket() || st('sold') },
    { t: '시장은 얼마든지 사 줘요. 하나 팔아 보세요.', at: () => inMarket() ? el('#sbody [data-a=sell]') : dock('market')(), ok: () => st('sold') },
    { t: '잘했어요! 이번엔 바다가 얼마나 건강한지 볼까요? 위쪽 막대를 눌러 보세요.', at: () => open && open[0] !== 'sea' ? el('#sheet .x') : el('#health'), ok: () => open && open[0] === 'sea' },
    { t: '미역 같은 해조류는 바다를 살리고, 소라나 전복을 많이 따면 바다가 지쳐요. 섞어 키우면 모두가 잘 자라요.', next: '알겠어요' },
    AIDSTEP,
    { t: '다음에 할 일은 여기에 나와요. 끝낸 뒤 누르면 동전과 진주를 받아요. 자, 마을을 키워 봅서!', at: () => el('#quest'), next: '시작하기', on: () => close() },
  ];
  let gOn = -1;
  const guide = () => {
    const s = S.state, G = $('guide'), GUIDE = s.easy ? EASY : FULL; while (GUIDE[s.guide] && GUIDE[s.guide].ok && GUIDE[s.guide].ok()) s.guide++;
    if (!GUIDE[s.guide]) s.guide = 99; const g = GUIDE[s.guide], off = !g || place || document.body.classList.contains('titled') || (open && ['away', 'reset', 'menu'].includes(open[0])); if (G.hidden !== !!off) { G.hidden = !!off; document.body.classList.toggle('guiding', !off); } document.body.classList.toggle('gaid', !off && g === AIDSTEP); /* '제주 바다 돕기' 단추를 가리키는 단계에서는 그 단추를 보여 줍니다 */ if (off) { if (!g) gOn = -1; return; }
    if (gOn !== s.guide) { gOn = s.guide; g.on && g.on(); set($('gbox'), `${ic('diver_mulot')}<div><p>${typeof g.t === 'function' ? g.t() : g.t}</p><div class="bs">${g.next ? btn('guideNext', '', g.next) : ''}<button class="skip" data-a="guideSkip">건너뛰기</button><small>${s.guide + 1} / ${GUIDE.length}</small></div></div>`); }
    const a = g.at && g.at(), R = $('gring'); R.hidden = !a; if (a) { R.style.cssText = `width:${a.w}px;height:${a.h}px;border-radius:${a.r}px;transform:translate(${a.x - a.w / 2}px,${a.y - a.h / 2}px)`; }
    $('gbox').classList.toggle('top', a ? a.y > innerHeight * .5 : !!open); $('gbox').classList.toggle('left', !!a && a.x > innerWidth / 2); /* 낮은 가로 화면에서는 말풍선을 옆에 세웁니다: 가리키는 곳이 오른쪽이면 왼쪽에(style.css) */
  };

  // ---- 배치 ----
  const startPlace = (k, id) => { close(); let c = 6, r = 2; if (id) { const b = S.state.blds.find(x => x.id === id); c = b.c; r = b.r; } else { const q = S.spot(k); if (q) { c = q.c; r = q.r; } else r = S.state.landRows - S.width(k); } place = { k, id, c, r }; const p = W.cellPos(k, c, r); W.goto(p.x, p.z + 2, 34); movePlace(c, r); };
  const movePlace = (c, r) => { const w = S.width(place.k); place.c = Math.max(0, Math.min(S.COLS - w, c)); place.r = Math.max(0, Math.min(S.state.back ? S.BACK + S.state.back - w : S.state.landRows - w, r)); place.ok = S.fits(place.k, place.c, place.r, place.id); W.setGhost(place); $('placebar').hidden = false; for (const e of ['dock', 'quest', 'dive', 'brk']) $(e).hidden = true; set($('placebar'), `<span>${place.ok ? '끌어서 자리를 정하세요' : '여기에는 놓을 수 없어요'}</span>${btn('placeOk', '', '놓기', !place.ok)}${btn('placeNo', '', '취소', 0, 'alt')}`); };
  // 심기 붓: 켜 두면 바다를 쓸 때마다 심어집니다
  let brush = null; const setBrush = k => { const was = !!brush; brush = k; $('tray').hidden = !k; document.body.classList.toggle('painting', !!k); if (!k) return; if (!was) { close(); const z = W.zonePos(0); if (W.center().z < 4) W.goto(z.x, z.z, 34); }
    const n = Object.keys(D.species).find(x => D.species[x].lv > S.state.lvl); set($('tray'), `<div><span>바다를 마구 쓸어 보세요${n ? `<small>레벨 ${D.species[n].lv}에 ${D.species[n].name}</small>` : ''}</span>${btn('brushEnd', '', '다 했어요')}</div><div class="tabs">${[['any', '아무거나', 'taewak'], ...S.open().map(x => [x, D.species[x].name, x])].map(([x, t, i]) => `<button data-a="brush" data-v="${x}" class="${x === k ? 'on' : ''}" aria-pressed="${x === k}">${ic(i)}${t}</button>`).join('')}</div>`); };
  const paintAt = (x, y) => { const q = W.pickPlot(x, y); if (!q) { g.cell = ''; return; } const c = q.zi + ',' + q.pi; if (g.cell === c) return; g.cell = c; S.paint(q.zi, q.pi, brush); };
  const endPlace = () => { place = null; W.setGhost(null); $('placebar').hidden = true; for (const e of ['dock', 'quest', 'dive', 'brk']) $(e).hidden = false; };

  // ---- 버튼 ----
  // 구경하기: 버튼을 감추고 손가락으로 돌려 봅니다. 해녀를 누르면 가까이 따라갑니다
  let view = null; const paintView = () => { if (!view) return; const i = view.i, d = S.state.divers[i], what = d && (d.job ? '물질 중' : W.doing(i) || '쉬는 중');
    set($('viewbar'), `<span>${d ? `${D.diverNames[i]} 해녀<small>${what}</small>` : `${view.move ? '끌어서 옮겨 보세요' : '끌어서 돌려 보세요'}<small>해녀를 누르면 가까이</small>`}</span>${d ? '' : btn('viewMove', '', view.move ? '돌리기' : '옮기기', 0, 'alt')}${btn('viewNext', '', d ? '다음' : '해녀 보기')}${btn('photo', '', S.state.oil && !TOWN.home ? '닦는 모습 찍기' : '사진 찍기')}${d && !TOWN.home ? btn('open', 'skin,' + i, '옷장', 0, 'alt') : ''}${btn('viewOff', '', '닫기', 0, 'alt')}`); };
  let cleanAt = 0; const paintShot = () => { const s = S.state, o = TOWN.home ? null : s.oil, who = S.multi() ? '함께 키우는 숨비마을' : '숨비마을', n = S.multi() ? S.people() : 1; // 사진에 함께 찍히는 한 줄 설명
    set($('shotcap'), o ? `제주 바다 기름띠를 닦고 있어요<small>${who} · 남은 기름띠 ${o.L.length}곳${n > 1 ? ` · ${n}명이 함께` : ''}</small>` : Date.now() - cleanAt < 90000 ? `바다가 다시 반짝여요<small>${who} · ${n > 1 ? `${n}명이 함께 ` : ''}기름띠를 다 닦았어요</small>` : `${who}<small>제주 하도리 · 바다 건강 ${Math.round(s.h * 100)}%</small>`); };
  const setView = i => { if (i === null) { if (!view) return; view = null; W.free(false); } else { if (!view) { act.brushEnd(); close(); W.free(true); } view = { i, move: view ? view.move : true, photo: view ? view.photo : false }; if (i >= 0) W.follow(i); } document.body.classList.toggle('viewing', !!view); document.body.classList.toggle('photo', !!(view && view.photo)); $('viewbar').hidden = !view; paintView(); };
  const act = {
    wonder: auto => { const w = ISLE.wonder(); if (!w) return; const k = w[0]; if (auto !== 1) close(); W.watch(() => { const q = ISLE.wonder(); return q && q[0] === k ? [q[2], q[3]] : null; }, w[4], auto === 1 ? 10 : 20, auto === 1); },
    view: () => setView(-1), viewMove: () => { view.move = !view.move; paintView(); }, // 구경하기에서 끌기: 옮기기 ↔ 돌리기
    viewOff: () => setView(null), photo: () => { if (!view) return; view.photo = !view.photo; document.body.classList.toggle('photo', view.photo); if (view.photo) { const o = !TOWN.home && S.state.oil && S.state.oil.L[0]; if (o && view.i < 0) W.goto(0, o.z + 3, innerWidth < innerHeight ? 56 : 42); paintShot(); } else paintView(); }, /* 사진 찍기: 단추를 숨기고, 기름띠가 떠 있으면 닦는 곳을 화면에 잡아 줍니다 */ viewNext: () => { const n = S.state.divers.length; setView((view.i + 1) % n); },
    open: v => { const [k, ...a] = v.split(','); show(k, ...a.map(Number)); }, close, harvestAll: () => { S.harvestAll(); }, cheer: () => { if (!held) S.cheer(); held = false; }, brush: k => setBrush(k), turn: () => W.turn(Math.PI / 4), village: () => { close(); const z = W.zonePos(0); W.goto(0, z.z - 4, innerWidth < innerHeight ? 64 : 50); }, spot: k => { const s = ISLE.spot(k); close(); W.visit(s.x, s.z, s.d * (innerWidth < innerHeight ? 1.35 : 1)); pop(`${s.n}: ${s.t}`); }, fair: k => { const f = D.festivals.find(x => x.k === k); close(); W[f.k === 'seongsan' ? 'goto' : 'visit'](f.x, f.z, 30 * (innerWidth < innerHeight ? 1.35 : 1)); pop(`${f.n}: ${f.t}`); }, far: v => { const [x, z] = v.split(',').map(Number); close(); W.visit(x, z, 64); }, tale: k => {
      const p = ISLE.tap(k); if (!p) return; const n = S.tale(k); hud(); W.burst(p, 26); setTimeout(() => float(p, k === 'king' ? `${ic('pearl')}+2` : k === 'rabbit' ? `${ic('coin')}+${num(n)} ${ic('pearl')}+1` : `${ic('shell')}+3 ${ic('coin')}`, 'coin'), 700);
      if (k === 'king') { SFX.play('level'); float(p, '허허허, 기특하도다!'); toast(`${ic('yongwang')}<div>용왕님이 바다를 축복했어요<br><small>모든 바당이 쑥 자라고, 진주 2개를 받았어요</small></div>`, 1); }
      else if (k === 'rabbit') { SFX.play('coin'); float(p, '간은 산에 두고 왔지롱!'); toast(`${ic('tokki')}<div>토끼가 폴짝 뛰며 약을 올려요<br><small>미안했는지 동전 ${num(n)}냥과 진주 1개를 주고 가요</small></div>`, 1); }
      else { SFX.play('splash'); float(p, '아이고, 또 속았네!'); toast(`${ic('jara')}<div>자라가 빙그르르 잠수해요<br><small>바닥에서 조개껍데기 ${n}개와 동전을 물어 왔어요</small></div>`, 1); }
    }, mermaid: () => { const p = ISLE.merPos(); if (!p) return; close(); W.goto(p.x, p.z, 30); if (ISLE.sing()) { SFX.play('mersong'); pop('인어가 노래를 불러요'); } }, brushEnd: () => setBrush(null), grow: () => { const g = S.grow(); if (g) SFX.play('level'); }, easy: () => { setBrush(null); S.state.easy = !S.state.easy; if (S.state.guide < 99) S.state.guide = 99; }, harvest: v => { S.harvest(...v.split(',').map(Number)); close(); }, quest: () => { if (!S.claim()) toast(S.questDef().t); },
    sell: v => { const [k, n] = v.split(','); S.sell(k, +n); }, autosell: () => { S.state.autosell = !S.state.autosell; }, up: k => S.upgrade(k), guildUp: () => S.guildUp(), hire: () => S.hire(), buyAuto: () => S.buyAuto(), auto: () => { S.state.auto = !S.state.auto; },
    deliver: i => S.deliver(+i), skip: i => S.skipOrder(+i), place: k => startPlace(k), move: id => startPlace(S.state.blds.find(b => b.id == id).k, +id), removeB: id => { S.remove(+id); close(); }, land: () => { if (S.expandLand()) close(); }, back: () => { if (S.expandBack()) { close(); const p = W.cellPos('flower', 7, S.BACK + S.state.back - 1); W.goto(p.x, p.z, 44); SFX.play('level'); } },
    placeOk: () => { const p = place; if (p.id ? S.move(p.id, p.c, p.r) : S.build(p.k, p.c, p.r)) { if (!p.id && D.decor[p.k] && S.state.coins >= D.decor[p.k].cost) startPlace(p.k); else endPlace(); } }, placeNo: endPlace,
    rideAsk: () => { const a = askRide; askRide = null; if (!a || SCENERY.riding() >= 0) return; const P = D.ponies[a.i], yes = P.mood === 'yes' || (P.mood === 'maybe' && Math.random() < .5), say = t => toast(`${ic('pony')}<div>${P.n}<br><small>${t}</small></div>`); SFX.play('neigh', P.pitch);
      if (yes && SCENERY.ride(a.i, (S.state.divers[0] || {}).skin || 'basic', D.ponyRide)) { SCENERY.react(a.i, 'rear'); say(P.say); W.watch(() => SCENERY.ponyAt(a.i), 24, D.ponyRide, true); } else if (P.mood === 'away') { SCENERY.react(a.i, 'away'); say(P.say); } else if (P.mood === 'baby') { SCENERY.react(a.i, 'bounce'); say(P.say); } else { SCENERY.react(a.i, 'shake'); say(P.mood === 'maybe' ? P.no : P.say); } },
    rideOff: () => { SCENERY.rideOff(); W.watchEnd(); },
    brk: () => S.breakAll(!S.state.brk), vol: () => { S.volunteer(); hud(); }, goEat: () => { const e = S.state.eat; if (e) { const p = W.plotPos(e.zi, e.pi); W.goto(p.x, p.z, 24); } }, plant: v => { const [z, p, k] = v.split(','); if (S.plant(+z, +p, k)) close(); }, plantAll: v => { const [z, k] = v.split(','); S.state.zones[z].plots.forEach((_, i) => S.plant(+z, i, k)); }, rest: z => { if (S.rest(+z)) close(); }, reef: z => { if (S.placeReef(+z)) close(); }, feed: z => { if (S.useFeed(+z)) close(); },
    wearMix: () => S.wearMix(), wear: v => { const [i, k] = v.split(','); S.wear(+i, k); }, wearAll: k => S.state.divers.forEach((_, i) => S.wear(i, k)),
    guideNext: () => { const n = (S.state.easy ? EASY : FULL).length, last = S.state.guide >= n - 1; S.state.guide++; if (last && !S.state.easy) afterGuide(); }, guideSkip: () => { S.state.guide = 99; afterGuide(); },
    moveGo: () => { mv.code = ''; mv.err = ''; mv.got = null; show('move'); }, moveNo: () => { mv.got = null; mv.err = ''; }, moveOk: () => moveOk(), moveUndo: () => moveUndo(),
    moveIn: () => { const t = $('mvin') ? $('mvin').value : ''; mv.err = ''; readMove(t).then(o => { mv.got = o; paintSheet(); }).catch(() => { mv.err = '기록 코드를 읽지 못했어요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 봐 주세요.'; paintSheet(); }); },
    moveCopy: async () => { try { await navigator.clipboard.writeText(mv.code); toast('기록 코드를 복사했어요'); } catch (e) { const a = $('mvout'); if (a) { a.focus(); a.select(); } toast('아래 코드를 길게 눌러 모두 복사하세요'); } },
    share: async () => {
      const say = m => { if (document.body.classList.contains('titled')) { $('tshare').textContent = m; setTimeout(() => { $('tshare').textContent = '친구에게 게임 링크 복사'; }, 2500); } else toast(m); };
      try { await navigator.clipboard.writeText(D.link); say('링크를 복사했어요. 친구에게 붙여 넣어 보내세요'); }
      catch (e) { const titled = document.body.classList.contains('titled'); if (titled) { $('tlink').value = D.link; $('tlink').hidden = false; $('tlink').select(); } else show('link'); say('아래 주소를 길게 눌러 복사하세요'); }
    },
    pleaGo: pleaOff, pleaOff, pleaMore: () => { pleaOff(); show('relief'); },
    wipeNow: () => { const o = S.state.oil && S.state.oil.L[0]; if (o) S.wipe(o.id); }, goOil: () => { if (document.body.classList.contains('titled')) { close(); return; } S.oilStart(); close(); const L = S.state.oil.L, o = L[0]; if (o) W.goto(0, o.z + 3, innerWidth < innerHeight ? 56 : 42); },
    real: () => S.setReal(!S.state.real), gift: () => S.takeGift(), serve: id => S.serve(+id), pickGrow: id => { if (S.pickGrow(+id)) close(); }, grant: i => S.grant(+i), goFest: () => { close(); W.goto(15, -3, 46); },
    visit: v => { const [x, z] = v.split(',').map(Number); W.goto(x, z + 6, 52); }, buyZone: () => S.buyZone(), collect: id => S.collect(+id), cook: v => { const [id, r] = v.split(','); S.cook(+id, r); }, rush: id => S.rush(+id), sound: () => { pref.sound = !pref.sound; SFX.set(pref.sound); store(PREF, JSON.stringify(pref)); }, music: () => { pref.music = !pref.music; SFX.music(pref.music); store(PREF, JSON.stringify(pref)); },
    reset: () => { const got = S.state.got; const old = S.state, m = old.mine, r = old.rest; S.state = pref.multi ? S.townNew() : S.fresh(); if (pref.multi) { S.carry(old, S.state); S.state.mine = m; S.state.rest = r; } S.state.got = got; S.tick(.1); W.rebuild(); close(); save(); W.goto(0, 7); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !act[b.dataset.a]) return; SFX.start(); if (TOWN.home && (!TOWN.allow.has(b.dataset.a) || (b.dataset.a === 'open' && !TOWN.panels.has(b.dataset.v)))) return; act[b.dataset.a](b.dataset.v); hud(); paintSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') view && !open ? setView(null) : brush ? setBrush(null) : place ? endPlace() : close(); if (!open && e.target === document.body && !document.body.classList.contains('titled')) { if (e.key === ' ' && !TOWN.home) { e.preventDefault(); S.state.easy ? S.cheer() : act.harvestAll(); } const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if ('qQ'.includes(e.key)) W.turn(-.4); else if ('eE'.includes(e.key)) W.turn(.4); if (m) W.pan(innerWidth / 2, innerHeight / 2, innerWidth / 2 + m[0], innerHeight / 2 + m[1]); } });
  addEventListener('pointerdown', () => { down = true; }, true); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { setTimeout(() => { down = false; }, 30); }, true);

  // 영차 버튼은 꾹 누르고 있어도 됩니다
  let hold = 0, held = false; const unhold = () => { clearInterval(hold); hold = 0; };
  $('dive').addEventListener('pointerdown', () => { held = false; if (S.state.easy && !hold) hold = setInterval(() => { held = true; S.cheer(); }, 180); }); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, unhold); $('dive').addEventListener('contextmenu', e => e.preventDefault());

  // ---- 바다·마을 터치 ----
  const cv = $('cv'), pt = new Map(); let g = null;
  const ripeAt = (x, y) => { if (TOWN.home || S.state.easy) return null; const q = W.pickPlot(x, y); return q && S.ripe(S.state.zones[q.zi].plots[q.pi]) && S.state.zones[q.zi].rest <= 0 ? q : null; };
  cv.addEventListener('pointerdown', e => { SFX.start(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } pt.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pt.size === 1) g = { x: e.clientX, y: e.clientY, moved: 0, spin: e.button === 2, paint: !view && !!brush && !!W.pickPlot(e.clientX, e.clientY), swipe: !place && !view && !!ripeAt(e.clientX, e.clientY) }; else if (g) g.moved = 99; });
  cv.addEventListener('pointermove', e => {
    const p = pt.get(e.pointerId); if (!p || !g) return; const ox = p.x, oy = p.y; g.moved += Math.hypot(e.clientX - ox, e.clientY - oy);
    if (pt.size === 2) { const o = [...pt.entries()].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(ox - o.x, oy - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (b > 10) W.zoom(a / b); if (a > 40 && b > 40) { let r = Math.atan2(e.clientY - o.y, e.clientX - o.x) - Math.atan2(oy - o.y, ox - o.x); if (r > 3.1416) r -= 6.2832; if (r < -3.1416) r += 6.2832; W.turn(r); } W.pan((ox + o.x) / 2, (oy + o.y) / 2, (e.clientX + o.x) / 2, (e.clientY + o.y) / 2); }
    else if (view) { if (g.moved > 7) { if (view.move && view.i < 0) W.pan(ox, oy, e.clientX, e.clientY); else W.orbit((ox - e.clientX) * .007, (e.clientY - oy) * .005); } } else if (g.spin) W.turn((ox - e.clientX) * .008); else if (g.moved > 7) { if (place) { const c = W.cellAt(e.clientX, e.clientY, place.k); if (c && (c.c !== place.c || c.r !== place.r)) movePlace(c.c, c.r); } else if (g.paint) paintAt(e.clientX, e.clientY); else if (g.swipe) { if (!g.first) { g.first = 1; const q = ripeAt(g.x, g.y); q && S.harvest(q.zi, q.pi); } const q = ripeAt(e.clientX, e.clientY); q && S.harvest(q.zi, q.pi); } else W.pan(ox, oy, e.clientX, e.clientY); }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = e => {
    if (!pt.delete(e.pointerId) || pt.size || !g) return; const t = g; if (t.paint && t.moved <= 7 && e.type === 'pointerup') { paintAt(e.clientX, e.clientY); g = null; return; } g = null; if (e.type !== 'pointerup' || t.moved > 7) return;
    if (place) { const c = W.cellAt(e.clientX, e.clientY, place.k); if (c) movePlace(c.c, c.r); return; }
    if (e.pointerType !== 'mouse') { tapZ = W.zoneAt(e.clientX, e.clientY); tapX = e.clientX; tapY = e.clientY; tapUntil = performance.now() + 4000; } // 손가락으로 바당이나 장소를 누르면 이름표가 4초 동안 보입니다
    if (view) { const q = W.pick(e.clientX, e.clientY); if (q && q.t === 'oil' && !TOWN.home) S.wipe(q.id); else if (q && q.t === 'trash' && !TOWN.home) S.pickTrash(q.id); else if (q && q.t === 'diver' && !view.photo) setView(q.i); return; } // 구경하기·사진 찍기 중에도 기름띠와 쓰레기는 눌러서 치울 수 있습니다
    if (TOWN.home) { TOWN.walk(e.clientX, e.clientY); return; }
    const q = W.pick(e.clientX, e.clientY); if (!q) return;
    if (q.t === 'oil') S.wipe(q.id); else if (q.t === 'trash') S.pickTrash(q.id); else if (q.t === 'orders') show('orders'); else if (q.t === 'diver') setView(q.i); else if (q.t === 'season') show('season'); else if (q.t === 'spot' || q.t === 'mermaid' || q.t === 'tale' || q.t === 'fair') act[q.t](q.k); else if (q.t === 'horse') ponyTap(q.m);
    else if (q.t === 'bld') { const b = S.state.blds.find(x => x.id === q.id); if ((b.k === 'tangerine' && S.pluck(q.id)) || S.collect(q.id) || S.pickGrow(q.id)) return; show(...({ market: ['market'], store: ['market'], bulteok: ['divers'], hoe: ['hoe'] }[b.k] || ['bld', q.id])); }
    else if (q.t === 'plot' && S.state.easy) S.paint(q.zi, q.pi, 'any');
    else if (q.t === 'plot') { S.ripe(S.state.zones[q.zi].plots[q.pi]) && S.state.zones[q.zi].rest <= 0 ? S.harvest(q.zi, q.pi) : show('plot', q.zi, q.pi); }
    hud();
  };
  cv.addEventListener('pointermove', () => { if (g && g.moved > 7) document.body.classList.add('panning'); }); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => document.body.classList.remove('panning')); // 둘러보는 동안 단추를 흐리게
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); W.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025)); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());

  // ---- 저장 ----
  const store = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const readSave = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && Array.isArray(o.zones) && Array.isArray(o.blds) && Array.isArray(o.divers) && Array.isArray(o.skins) ? o : null; } catch (e) { return null; } }, soloSave = () => pref.multi ? readSave(KEY) : null;
  // ---- 기록 옮기기: 주소나 기기가 달라도 혼자 놀기 기록을 이어서 합니다. 기록을 글자(코드)로 바꿔 건네고, 받는 쪽은 확인을 받은 뒤에만 바꾸며 그 전 기록은 따로 보관합니다 ----
  const alone = D.alone; /* 일반 주소에서 열렸는가: 여기서는 다같이 놀기와 소식판이 이어지지 않습니다 */
  const B64 = { to: u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, from: t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } };
  const squeeze = async (u, C) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new C('deflate-raw'))).arrayBuffer());
  const MOVE = 'sb1', BEFORE = KEY + '-before-move', mv = { code: '', busy: 0, err: '', got: null }, peek = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const packMove = async () => { if (pref.multi) return ''; const u = new TextEncoder().encode(JSON.stringify({ s: S.state, name: (pref.name || '').replace(/[<>]/g, '') })); try { if (window.CompressionStream) return MOVE + 'z' + B64.to(await squeeze(u, CompressionStream)); } catch (e) { /* 압축을 못 하는 브라우저에서는 그대로 담습니다 */ } return MOVE + 'j' + B64.to(u); };
  const readMove = async t => { t = String(t || '').replace(/\s+/g, '').replace(/^.*#move=/, ''); if (t.slice(0, 3) !== MOVE || t.length > 6e5) throw new Error('code'); const u = B64.from(t.slice(4)), raw = new TextDecoder().decode(t[3] === 'z' ? await squeeze(u, DecompressionStream) : u); if (raw.length > 2e6 || /[<>]/.test(raw)) throw new Error('code'); const o = JSON.parse(raw), keep = S.state; try { S.load(JSON.stringify(o.s)); o.s = S.state; } finally { S.state = keep; } if (!Array.isArray(o.s.blds) || !Array.isArray(o.s.divers) || !Array.isArray(o.s.skins)) throw new Error('code'); o.name = typeof o.name === 'string' ? o.name.slice(0, 10) : ''; return o; };
  const sumOf = s => s ? `레벨 ${s.lvl}, 동전 ${num(s.coins)}, 진주 ${num(s.pearls)}, 해녀 ${s.divers.length}명, 바당 ${s.zones.length}곳` : '없음';
  const movePanel = () => {
    if (pref.multi) return ['기록 옮기기', `<p>기록 옮기기는 혼자 놀기에서 할 수 있어요.</p><div class="bs">${btn('swap', '', '혼자 놀기로 바꾸기')}</div>`];
    if (mv.got) return ['기록 가져오기', `<p>가져온 기록으로 바꿀까요? 지금 이 기기의 혼자 놀기 기록은 따로 보관해 두어서, 이 창에서 되돌릴 수 있어요.</p><div class="row"><div>가져올 기록<p>${sumOf(mv.got.s)}</p></div></div><div class="row"><div>지금 이 기기의 기록<p>${sumOf(S.state)}</p></div></div><div class="bs">${btn('moveOk', '', '이 기록으로 바꾸기')}${btn('moveNo', '', '그만두기', 0, 'alt')}</div>`];
    if (!mv.code && !mv.busy) { mv.busy = 1; packMove().then(c => { mv.code = c; mv.busy = 0; paintSheet(); }, () => { mv.busy = 0; }); }
    const far = !alone(), site = D.link.replace(/^https?:\/\/|\/$/g, ''), bring = `<h3>가져오기</h3><p>${far ? '다른 곳에서 복사한 기록 코드를 붙여 넣으세요.' : `전에 하던 곳(Claude 주소나 다른 기기)의 설정에서 기록 옮기기를 열어 코드를 복사한 뒤, 여기에 붙여 넣으세요.`}</p><textarea id="mvin" rows="3" aria-label="가져올 기록 코드" placeholder="sb1로 시작하는 코드" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>${mv.err ? `<p role="alert" style="color:#b3261e">${mv.err}</p>` : ''}<div class="bs">${btn('moveIn', '', '가져오기')}${peek(BEFORE) ? btn('moveUndo', '', '가져오기 전 기록으로 되돌리기', 0, 'alt') : ''}</div>`;
    return ['기록 옮기기', `<p>혼자 놀기 기록을 다른 주소나 다른 기기에서 이어 할 수 있어요. 내보내도 여기 기록은 그대로 남아요.</p>${far ? '' : bring}<h3>내보내기</h3>${!mv.code ? '<p>기록 코드를 만드는 중이에요.</p>' : `${far ? `<p>새 주소 ${site}에서 이어 하려면 아래 단추를 누르세요. 기록이 함께 건너가요.</p><div class="bs"><a class="btn" href="${D.link}#move=${mv.code}" target="_blank" rel="noopener noreferrer">새 주소에서 이어 하기</a></div>` : ''}<p>${far ? '단추가 안 열리거나 ' : ''}다른 기기로 옮길 때는 이 코드를 복사해서, 옮길 곳의 설정에 있는 기록 옮기기의 가져오기에 붙여 넣으세요.</p><textarea id="mvout" rows="3" readonly aria-label="기록 코드">${mv.code}</textarea><div class="bs">${btn('moveCopy', '', '코드 복사', 0, 'alt')}</div>`}${far ? bring : ''}`];
  };
  const putOn = s => { setView(null); act.brushEnd(); close(); S.state = s; S.state.ts = Date.now(); W.rebuild(); hud(); save(); };
  const moveOk = () => { const o = mv.got; if (!o || pref.multi) return; save(); const old = peek(KEY); if (old) store(BEFORE, old); mv.got = null; mv.code = ''; if (o.name && !pref.name) { pref.name = o.name; store(PREF, JSON.stringify(pref)); } putOn(o.s); if (document.body.classList.contains('titled') && act.solo) act.solo(); /* 시작 화면에서 가져왔으면 바로 그 마을로 들어갑니다 */ toast(`${ic('harubang')}<div>기록을 가져왔어요<br><small>${sumOf(S.state)}</small></div>`, 1); };
  const moveUndo = () => { const old = peek(BEFORE); if (!old || pref.multi) return; const keep = S.state; let s = null; try { S.load(old); s = S.state; } catch (e) { s = null; } S.state = keep; if (!s) { toast('보관해 둔 기록을 읽지 못했어요'); return; } save(); store(BEFORE, peek(KEY) || old); mv.code = ''; putOn(s); toast('가져오기 전 기록으로 되돌렸어요'); };
  const moveFromLink = () => { const m = /#move=([\w-]+)/.exec(location.hash || ''); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 주소를 못 고쳐도 가져오기는 합니다 */ } mv.code = ''; mv.err = ''; mv.got = null; readMove(m[1]).then(o => { mv.got = o; show('move'); }, () => { mv.err = '링크에 담긴 기록을 읽지 못했어요. 기록 코드를 복사해서 붙여 넣어 보세요.'; show('move'); }); };
  const opened = L => { const q = L[L.length - 1], [t, i] = stepName(q); SFX.play('level'); toast(`${ic(i)}<div>${L.length > 1 ? `모두가 키운 만큼 ${L.length}가지가 열렸어요` : `함께 키워서 열렸어요: ${t}`}<br><small>숲과 들도 한 뼘 더 자랐어요</small></div>`, 1); };
  SCENERY.onBolt = () => SFX.play('thunder');
  const save = () => { if (TOWN.home) return; S.state.ts = Date.now(); store(slot(), JSON.stringify(S.state)); };
  const catchUp = () => { if (TOWN.home) return; const sec = (Date.now() - S.state.ts) / 1000; if (sec < 5) return; const r = S.offline(sec); W.sync(); if (sec > 120) { away = r; show('away'); } };
  // 혼자 키우는 마을과 함께하는 마을은 따로 저장합니다
  let eraNote = 0; const slot = () => pref.multi ? KEY + '-town' : KEY;
  const open_ = () => { let raw = null; S.state = null; try { raw = localStorage.getItem(slot()); if (raw) S.load(raw); } catch (e) { S.state = null; if (raw) store(slot() + '-broken', raw); }
    if (pref.multi && S.state && S.state.era !== D.townEra) { const old = S.state; S.state = S.townNew(); S.carry(old, S.state); S.state.got = old.got; eraNote = 1; } /* 공유 마을 회차가 바뀌면 마을만 처음부터, 지갑과 옷은 그대로 */ if (!S.state) S.state = pref.multi ? S.townFrom(soloSave(), readSave(KEY + '-together')) : S.fresh(); };
  const enter = multi => { setView(null); if (pref.multi === multi) return; act.brushEnd(); close(); save(); pref.multi = multi; if (multi && !pref.hi) { pref.hi = 1; setTimeout(() => { if (pref.multi && !open && !document.body.classList.contains('titled')) show('shared'); }, 1500); } store(PREF, JSON.stringify(pref)); const bag = S.state; open_(); S.carry(bag, S.state); const sec = (Date.now() - S.state.ts) / 1000; if (sec > 5) S.offline(sec); W.rebuild(); hud(); save(); };
  try { const p = JSON.parse(localStorage.getItem(PREF)); if (p) Object.assign(pref, p); } catch (e) { }
  open_(); SFX.set(pref.sound); SFX.music(pref.music);
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, () => SFX.start(), { passive: true, capture: true })); // 시작 화면에서도 노래가 나오게: 단추가 아니어도 화면 어디든 처음 누르면 소리를 켭니다(브라우저는 누르기 전에는 소리를 막습니다)
  setInterval(save, 5000); addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); SFX.pause(true); } else { SFX.pause(false); catchUp(); last = performance.now(); } });

  // ---- 시작 ----
  let last = 0, acc = 0, t = 0;
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min(.25, Math.max(0, (now - last) / 1000)); last = now; t += dt;
    if (!TOWN.home) S.tick(dt); W.frame(Math.min(dt, .1), t); labels(); guide(); if ((acc += dt) > .25) { acc = 0; hud(); paintView(); if (!down) paintSheet(); }
  };
  setTimeout(() => {
    try { MODELS.bake(); W.init(cv); } catch (e) { console.error(e); $('boot').lastElementChild.textContent = '이 브라우저에서는 3D 화면(WebGL)을 켤 수 없어요. 다른 브라우저로 열어 주세요.'; return; }
    $('aid').innerHTML = `${ic('oil_kit')}<span>제주 바다 돕기</span>`;
    $('eye').innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'; $('taid').innerHTML = `${ic('oil_kit')}<p>기름에 덮인 진짜 제주 바다를 도와주세요</p><div>${btn('open', 'relief', '봉사·후원 안내 보기')}</div>`;
    S.tick(.01); hud(); catchUp(); last = performance.now(); requestAnimationFrame(loop); TOWN.start(); $('tmove').hidden = !alone(); moveFromLink(); $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 500);
  }, 30);
  window.GAME = { show, close, save };
  TOWN.attach({ P, act, pref, ic, btn, set, toast, show, close, save, enter, opened, solo: soloSave, savePref: () => store(PREF, JSON.stringify(pref)) });
})();
