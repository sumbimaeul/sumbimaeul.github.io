// 섬 한 바퀴: 제주 명소, 해녀들의 쉬는 날, 먼바다의 돌고래와 인어. 보기만 하는 장면이라 규칙에는 영향을 주지 않습니다.
(function () {
  const T = THREE, S = SIM, D = DATA, M = MODELS, N = SCENERY, V = (x, y, z) => new T.Vector3(x, y, z), Y = .7, I = {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fairs = []; let scene, burst, road, n0, sea = [], gulls = [], dum, mer, rock, merOn = false, merT = 0, balls;
  // x, z, 바라볼 거리, 이름표 높이
  I.spots = [
    { k: 'yongduam', n: '용두암', x: 46, z: 1.6, d: 30, h: 5, t: '용이 하늘로 오르려다 굳었다는 제주시 바닷가의 바위예요.' },
    { k: 'iho', n: '이호테우 말등대', x: 57.5, z: -3.2, d: 32, h: 5, t: '조랑말을 닮은 빨간 등대와 하얀 등대가 나란히 서 있어요.' },
    { k: 'hyeopjae', n: '협재해변', x: 100.5, z: -31.2, d: 34, h: 4, t: '하얀 모래와 에메랄드빛 바다 너머로 비양도가 보여요.' },
    { k: 'nokcha', n: '녹차밭', x: 87.5, z: -52, d: 26, h: 2.6, t: '화산재 땅에서 자란 차나무가 줄지어 서 있어요.' },
    { k: 'sanbang', n: '산방산', x: 82, z: -60.5, d: 40, h: 8, t: '종 모양으로 솟은 바위산이에요. 봄이면 발치에 유채꽃이 가득해요.' },
    { k: 'jusang', n: '주상절리', x: 57, z: -73, d: 34, h: 5, t: '용암이 식으며 생긴 육각 기둥에 파도가 부서져요.' },
    { k: 'jungmun', n: '중문해변', x: 72, z: -72, d: 34, h: 4, t: '파도가 좋아 서핑하러 많이 찾는 해변이에요.' },
    { k: 'pokpo', n: '천지연폭포', x: 30, z: -57.6, d: 32, h: 7, t: '하늘과 땅이 만나는 연못이라는 이름을 가진 폭포예요.' },
    { k: 'manjang', n: '만장굴', x: 28.5, z: -19, d: 28, h: 4.4, t: '용암이 흘러간 자리에 남은 긴 동굴이에요.' },
    { k: 'ojang', n: '제주 오일장', x: 52, z: -14.5, d: 28, h: 4.4, t: '닷새마다 열리는 장터예요. 빙떡과 오메기떡, 국수가 기다려요.' },
    { k: 'seungma', n: '승마장', x: 20.6, z: -21.5, d: 26, h: 3, t: '조랑말을 타고 들판을 한 바퀴 돌아요.' },
  ];
  const spot = k => I.spots.find(s => s.k === k), put = (k, x, y, z, r, s) => { const m = M.make(k); m.position.set(x, y, z); m.rotation.y = r || 0; m.scale.setScalar(s || 1); scene.add(m); return m; };
  const near = (x, z) => road.pts.reduce((b, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return d < b[1] ? [i, d] : b; }, [0, 1e9])[0];

  // ---- 쉬는 날 놀거리 ----
  const HR = -.74; // 협재해변이 놓인 방향: 이곳 바닷가가 비스듬해서 모래밭과 놀이 자리를 함께 돌립니다
  const PLAY = [
    { k: 'ride', n: '조랑말 타고 올레길 가는 중', near: 1 }, { k: 'ride', n: '조랑말 타고 해안길 달리는 중', near: 1, coast: 1 },
    { k: 'olle', n: '올레길 걷는 중', near: 1 }, { k: 'yoga', n: '바다 보며 요가하는 중', near: 1, x: -19.2, z: -10.8 }, { k: 'horse', n: '승마장에서 조랑말 타는 중', near: 1, x: 20.6, z: -21.5 }, 
    { k: 'eat', n: '오일장에서 국수 먹는 중', x: 49.3, z: -14.5 }, { k: 'ball', n: '협재해변에서 공놀이하는 중', x: 99.8, z: -31.2, r: HR }, { k: 'sun', n: '협재해변에서 일광욕하는 중', x: 101.6, z: -34, r: HR },
    { k: 'surf', n: '중문에서 파도 타는 중', x: 72, z: -79 }, { k: 'see', n: '천지연폭포 구경하는 중', x: 30, z: -61.5, tx: 30, tz: -57.1 }, { k: 'see', n: '주상절리 구경하는 중', x: 57, z: -64.4, tx: 57, tz: -73 },
    { k: 'see', n: '산방산 구경하는 중', x: 85.4, z: -57.6, tx: 82, tz: -60.5 }, { k: 'tea', n: '녹차 따는 중', x: 87.5, z: -51.6 }, { k: 'see', n: '만장굴 구경하는 중', x: 26.7, z: -16.4, tx: 28.5, tz: -19 },
  ];
  const facing = f => f.a === undefined ? WORLD.seaward(f.x, f.z) : f.a; // 축제 마당이 바라보는 쪽. 구경꾼도 이쪽에 섭니다
  const SEAT = .72; I.SEAT = SEAT; // 안장 높이
  const FESTPLAY = { k: 'fest', n: '축제에서 춤추는 중' };
  const PROP = { yoga: 'mat_1', eat: 'bowl_eat', surf: 'surfboard', sun: 'mat_2' };
  const turn = (a, r, k) => { let d = (r - a.yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; a.yaw += d * Math.min(1, k); };
  let inward = 0; const side = u => { const n = road.pts.length, i = Math.floor(u), f = u - i, p = road.pts[(i % n + n) % n], q = road.pts[((i + 1) % n + n) % n], dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1; let nx = -dz / L, nz = dx / L; if (!inward) inward = D.poly.near(D.coast, p.x + nx * 1.55, p.z + nz * 1.55)[0] < D.poly.near(D.coast, p.x - nx * 1.55, p.z - nz * 1.55)[0] ? 1 : -1; /* 찻길은 섬을 한쪽으로 도니까, 어느 쪽이 뭍 안쪽인지는 한 번만 가립니다 */ nx *= inward; nz *= inward; return V(p.x + dx * f + nx * 1.55, Y, p.z + dz * f + nz * 1.55); }; // 찻길 안쪽 가장자리
  const slot = (a, o) => { const q = o.p, i = a.i; if (q.k === 'olle' || q.k === 'ride' && !q.coast) return road.olle.getPointAt((i * .17 + .08) % 1); if (q.coast) return side(near(a.g.position.x, a.g.position.z)); if (q.k === 'yoga') return V(q.x + (i % 4) * 1.6 - 2.2, Y, q.z); if (q.k === 'eat') return V(q.x + (i % 2 ? 1 : -1) * .85, Y, q.z - 1.5 + (i % 3) * 1.5); if (q.one) return V(q.x, Y, q.z); if (q.k === 'tea') return V(q.x - 2 + (i % 4) * 1.3, Y, q.z); { const ox = (i % 4 - 1.5) * 1.1, oz = (i % 3) * .5, c = Math.cos(q.r || 0), n = Math.sin(q.r || 0); return V(q.x + ox * c + oz * n, Y, q.z - ox * n + oz * c); } };
  const route = (from, to, far) => { const L = [from.clone()]; if (far) { const a = near(from.x, from.z), b = near(to.x, to.z), n = road.pts.length, f = (b - a + n) % n, st = f <= n - f ? 1 : -1; for (let i = a, c = 0; i !== b && c < n; i = (i + st + n) % n, c++) if (c % 3 === 0) L.push(road.pts[i].clone()); } L.push(to.clone()); return L; };
  const lenOf = L => L.reduce((s, p, i) => i ? s + Math.hypot(p.x - L[i - 1].x, p.z - L[i - 1].z) : 0, 0);
  const drop = a => { if (a.prop) { scene.remove(a.prop); a.prop = null; } a.out = null; a.idle = 0; a.f.visible = true; a.b.rotation.set(0, 0, 0); a.b.position.y = 0; a.b.scale.setScalar(1); };
  const level = z => z > 1.4 ? .2 : Y;
  // 쉬는 해녀를 움직입니다. 물질이 생기면 false를 돌려주어 평소대로 일하러 갑니다
  // 기름띠가 떠 있으면 쉬던 해녀도 놀러 가지 않고 바닷가로 나와 갯바위의 기름을 닦습니다
  const gy = z => z < 1.4 ? Y : z < 4 ? Y - (z - 1.4) / 2.6 * (Y + .35) : -.35;
  const shore = (a, dt, t) => {
    const p = a.g.position, x = -10.5 + (a.i * 3.7) % 21, z = 3 + (a.i % 3) * .3, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), go = l > .15, mv = Math.min(l, dt * 6), k = calm ? 0 : 1;
    if (!a.help) { a.help = 1; a.f.visible = false; a.prop = M.make('oilpad'); scene.add(a.prop); }
    if (go) { p.x += dx / l * mv; p.z += dz / l * mv; turn(a, Math.atan2(dx, dz), dt * 9); } else turn(a, 0, dt * 6);
    const w = go ? 0 : Math.sin(t * 6 + a.i) * k; p.y = gy(p.z) + (go ? Math.abs(Math.sin(t * 10 + a.i)) * .15 * k : 0); a.g.rotation.y = a.yaw; a.b.rotation.x = go ? 0 : .5 + w * .12;
    a.prop.visible = !go; a.prop.position.set(p.x + Math.sin(a.yaw) * .9 + Math.cos(a.yaw) * w * .35, Math.max(.16, gy(p.z + .9) + .06), p.z + Math.cos(a.yaw) * .9 - Math.sin(a.yaw) * w * .35); a.prop.rotation.y = a.yaw;
    if (!go && Math.random() < dt * 1.5) burst(V(a.prop.position.x, .3, a.prop.position.z), 1, 1.2); a.say = '기름 닦는 중'; return true;
  };
  const unhelp = a => { a.help = 0; if (a.prop) { scene.remove(a.prop); a.prop = null; } a.f.visible = true; a.b.rotation.set(0, 0, 0); };
  I.step = (a, d, home, dt, t) => {
    const p = a.g.position; if (!d || d.job || window.TOWN && TOWN.home) { if (a.out) drop(a); if (a.help) unhelp(a); a.idle = 0; return false; }
    const off = d.off || 0; if (off > 0 && oily()) { if (a.out) drop(a); return shore(a, dt, t); } if (a.help) unhelp(a); if (!a.out) { a.idle = (a.idle || 0) + dt; if (p.z > 1.6 || !(off > 16 || a.idle > 7)) return false; const fest = S.festOn() && a.i % 2 === 0; if (fest && off <= 16) return false;
      a.trip = (a.trip === undefined ? 0 : a.trip + 1); const live = off > 16 ? fairs.filter(q => q.m && !q.f.h && S.fairOn(q.f)).map(({ f }) => { const r = facing(f) + ((a.i * 5) % 7 - 3) * .15, R = a.i % 2 ? 3.9 : 5.2; return { k: 'see', n: `${f.n} 즐기는 중`, x: f.x + Math.sin(r) * R, z: f.z + Math.cos(r) * R, tx: f.x, tz: f.z, one: 1 }; }) : [], L = PLAY.filter(q => off > 16 || q.near).concat(live, live), q = fest ? FESTPLAY : L[(a.trip * 11 + a.i) % L.length]; if (q === FESTPLAY) { a.idle = -30; a.say = q.n; return false; }
      a.out = { p: q, st: 'go', t: 0 }; const to = slot(a, a.out); a.out.at = to; a.out.L = route(p, to, !q.near); a.out.sp = Math.max(4.5, lenOf(a.out.L) / 13); a.out.stay = off > 16 ? 999 : 26; a.f.visible = false; }
    const o = a.out, q = o.p, k = calm ? 0 : 1; a.say = q.n;
    if (o.st === 'go' || o.st === 'back') { let left = o.sp * dt; while (left > 0 && o.L.length > 1) { const g = o.L[1], dx = g.x - p.x, dz = g.z - p.z, L = Math.hypot(dx, dz); if (L <= left) { p.x = g.x; p.z = g.z; left -= L; o.L.shift(); } else { p.x += dx / L * left; p.z += dz / L * left; turn(a, Math.atan2(dx, dz), dt * 9); left = 0; } }
      p.y = level(p.z) + Math.abs(Math.sin(t * 10 + a.i)) * .15 * k; a.g.rotation.y = a.yaw; if (o.L.length < 2) { if (o.st === 'back') { drop(a); a.idle = -6; return false; } o.st = 'play'; o.t = 0; if (PROP[q.k] || q.k === 'horse' || q.k === 'ride') { a.prop = M.make(PROP[q.k] || 'pony_' + a.i % 3); scene.add(a.prop); } I.onPlay && I.onPlay(a.i, q.n); } return true; }
    o.t += dt; if ((o.stay < 900 ? o.t > o.stay : off <= 15) ) { if (a.prop) { scene.remove(a.prop); a.prop = null; } a.b.rotation.set(0, 0, 0); a.b.position.y = 0; a.b.scale.setScalar(1); o.st = 'back'; o.L = route(p, home, !q.near); o.sp = Math.max(4.5, lenOf(o.L) / Math.max(1, (off || 14) - 2)); return true; }
    const at = o.at, hop = (f, h) => Math.abs(Math.sin(t * f + a.i)) * h * k; let face = null; p.y = Y; a.b.rotation.x = a.b.rotation.z = 0;
    if (q.k === 'olle') { o.u = o.u === undefined ? (a.i * .17 + .08) % 1 : o.u; o.d = o.d || 1; o.u += dt * .014 * o.d * k; if (o.u > .98 || o.u < .02) { o.d *= -1; o.u = Math.max(.02, Math.min(.98, o.u)); } const c = road.olle.getPointAt(o.u), g = road.olle.getTangentAt(o.u); p.x = c.x; p.z = c.z; p.y = Y + hop(8, .12); face = Math.atan2(g.x * o.d, g.z * o.d); }
    else if (q.k === 'horse') { const u = t * .5 * k + a.i * 1.05; p.x = q.x + Math.cos(u) * 2.7; p.z = q.z + Math.sin(u) * 3.1; p.y = Y + SEAT + hop(9, .06); a.yaw = Math.atan2(-Math.sin(u) * 2.7, Math.cos(u) * 3.1); a.prop.position.set(p.x, p.y - SEAT, p.z); a.prop.rotation.y = a.yaw; }
    else if (q.k === 'ride') { let r; if (q.coast) { o.u = o.u === undefined ? near(p.x, p.z) : o.u; o.d = o.d || (a.i % 2 ? 1 : -1); o.u += dt * 2.6 * o.d * k; const c = side(o.u), g = side(o.u + o.d * .8); p.x = c.x; p.z = c.z; r = Math.atan2(g.x - c.x, g.z - c.z); } else { o.u = o.u === undefined ? (a.i * .17 + .08) % 1 : o.u; o.d = o.d || 1; o.u += dt * .03 * o.d * k; if (o.u > .98 || o.u < .02) { o.d *= -1; o.u = Math.max(.02, Math.min(.98, o.u)); } const c = road.olle.getPointAt(o.u), g = road.olle.getTangentAt(o.u); p.x = c.x; p.z = c.z; r = Math.atan2(g.x * o.d, g.z * o.d); } p.y = Y + SEAT + hop(9, .06); turn(a, r, dt * 7); a.prop.position.set(p.x, p.y - SEAT, p.z); a.prop.rotation.y = a.yaw; }
    else if (q.k === 'yoga') { const s = Math.floor(t / 6) % 3; face = 0; a.prop.position.set(p.x, Y + .03, p.z); if (s === 0) a.b.scale.y = .82 + Math.sin(t * 1.5) * .03; else { a.b.scale.y = 1.04; a.b.rotation[s === 1 ? 'z' : 'x'] = s === 1 ? Math.sin(t * 1.1) * .32 : .55 + Math.sin(t) * .1; } }
    else if (q.k === 'eat') { face = a.i % 2 ? -Math.PI / 2 : Math.PI / 2; p.y = Y + .14; a.b.rotation.x = Math.max(0, Math.sin(t * 3 + a.i)) * .22 * k; a.prop.position.set(q.x + (a.i % 2 ? .28 : -.28), Y + .62, p.z); }
    else if (q.k === 'ball') { p.y = .5 + hop(5, .45); face = Math.atan2(99.2 - p.x, -30.5 - p.z); }
    else if (q.k === 'sun') { p.y = .62; a.b.rotation.x = -1.5; face = 1.57 + HR; a.prop.rotation.y = 1.57 + HR; a.prop.position.set(p.x - .6 * Math.cos(HR), .5, p.z + .6 * Math.sin(HR)); }
    else if (q.k === 'surf') { const u = t * .55 * k + a.i * 1.3; p.x = q.x + Math.sin(u) * 5; p.z = q.z - (a.i % 3) * 1.3; p.y = .25 + Math.sin(t * 1.7 + a.i) * .18 * k; a.yaw = Math.cos(u) > 0 ? 1.57 : -1.57; a.b.rotation.z = Math.sin(t * 2 + a.i) * .16 * k; a.prop.position.set(p.x, p.y - .04, p.z); a.prop.rotation.set(0, a.yaw, 0); if (Math.random() < dt * 4) burst(V(p.x - Math.cos(u), .1, p.z), 1, 1.2); }
    else if (q.k === 'tea') { face = Math.PI; a.b.rotation.x = .3 + Math.sin(t * 3 + a.i) * .12 * k; }
    else { face = Math.atan2(q.tx - p.x, q.tz - p.z); p.y = Y + hop(3, .1); if (Math.random() < dt * .25) burst(V(p.x, p.y + 1.6, p.z), 2, 1.5); }
    if (face !== null) turn(a, face, dt * 6); a.g.rotation.y = a.yaw; return true;
  };

  // ---- 먼바다 ----
  I.rows = () => Math.max(S.rows(), S.zoneSlot(S.state.zones.length).row + 1); // 앞바다 깊이(다음에 열릴 줄까지)
  const path = u => { const rz = I.rows() * 9.4 + 8.5, a = Math.PI * (.5 + .5 * Math.sin(u)) * 1.04 - .06; return [Math.cos(a) * 22.6, 12 + Math.sin(a) * (rz - 4.5)]; };
  const ends = () => 11.5 + (I.rows() - 1) * 9.4 + 12; // 수확하는 바당 바로 앞 먼바다
  const front = (u, l) => [Math.sin(u) * (17 + l), ends() + l * 4.2 + Math.cos(u * 2) * 1.6];
  const back = (u, l) => { const a = Math.PI + Math.sin(u + l * 1.3) * 1.3, R = 64 + l * 4; return [30 + Math.sin(a) * (R + 31), -36 + Math.cos(a) * R + Math.sin(u * 2.3 + l) * 1.5]; }; // 섬 뒤쪽(남쪽) 바다: 길쭉한 섬과 뒤쪽 바당들 바깥을 크게 돌며 오갑니다
  const mid = [[-12.4, 11.5], [12.4, 11.5]]; // 아직 열지 않은 다음 바당 자리
  const next = (u, l) => [mid[l][0] + Math.cos(u) * 4.6, mid[l][1] + Math.sin(u) * 3.1];
  // 바당 사이를 누비는 길: 줄마다 다른 8자 모양으로 바당 밭 안팎을 두루 돌아다닙니다
  const inshore = (u, l) => [Math.sin(u + l * 1.7) * (19 + l * 2.2), 8 + l * .9 + Math.cos(u * 2 + l) * .9]; // 바닷가 바로 앞: 바다가 풍요로워질수록 섬 가까이까지 들어옵니다
  const roam = (u, l) => { const d = I.rows() * 9.4 + 5, a = u + l * 2.1; return [Math.sin(a * 1.31 + l) * (15 + l * 2.5), 9.5 + (.5 - .5 * Math.cos(a * .83)) * d]; };
  I.init = (sc, b) => {
    scene = sc; burst = b; road = { pts: N.road.pts, olle: N.olle }; n0 = road.pts.length;
    for (const s of I.spots) { const m = put(s.k === 'iho' ? 'iho' : 'spot_' + s.k, s.x, { yongduam: 0, hyeopjae: 0, jusang: 0, jungmun: 0, iho: 0 }[s.k] === undefined ? Y : 0, s.z, { nokcha: 0, pokpo: Math.PI, sanbang: .4, jusang: Math.PI, jungmun: Math.PI, manjang: -.6, ojang: -Math.PI / 2, iho: .5, hyeopjae: HR }[s.k] || 0); m.userData.pick = { t: 'spot', k: s.k }; s.m = m; }
    put('biyang', D.isle.biyang[0], 0, D.isle.biyang[1]); ['guest_1', 'guest_4'].forEach((k, i) => put(k, 53.2, Y, -16.1 + i * 3, -1.57, .92)); [['guest_0', 100.6, .5, -28.4], ['guest_3', 99.7, .5, -28.7, .7]].forEach(q => put(q[0], q[1], q[2], q[3], 2 + HR, q[4] || .92)); put('guest_1', 59.2, Y, -64.2, Math.PI, .92);
    for (const f of D.festivals) { const m = f.m && put(f.m, f.x, f.h || (WORLD.grass(f.x, f.z) ? Y : .2), f.z, facing(f), .72); const sg = f.m && !(f.k === 'beotkkot' || f.k === 'tamna') && put('fair_sign', f.x, m.position.y, f.z, m.rotation.y, 1.2); if (m) m.userData.pick = { t: 'fair', k: f.k }; if (sg) sg.userData.pick = { t: 'fair', k: 'ipchun' === f.k ? 'ipchun' : f.k };
      const fans = m ? [0, 2, 4].map((v, i) => { const a = m.rotation.y + (i - 1) * .7; return put('guest_' + v, f.x + Math.sin(a) * 3.1, f.h ? f.h - 1.3 : m.position.y, f.z + Math.cos(a) * 3.1, a + Math.PI, .9); }) : []; fairs.push({ f, m, sg, fans, y: m && m.position.y }); }
    balls = put('beachball', 99.2, .8, -30.5);
    // 돌고래 떼, 바다거북, 가오리, 물고기 떼, 개복치
    const add = (k, n, sp, f, gap, u0, lane, at, luck) => { for (let i = 0; i < n; i++) sea.push({ k, i, sp, f, gap, u0, lane: lane || 0, at: (at || 0) + i / n * (D.charm.crowd - (at || 0)), luck, cr: luck ? D.charm.crowd + (k === 'calf' ? .06 : [0, i * .03, 0, 0, .04, .1 + i * .04, .08 + i * .08, .02 + i * .1, .05, .06 + i * .05, .1, .02 + i * .06, .04][luck]) : 0 }); }; // cr: 행운의 손님도 바다 건강이 이만큼이면 늘 머뭅니다 // at: 바다 건강이 이만큼 오르면 첫 마리가 오고, 뒤이어 한 마리씩 늘어납니다
    // 종류, 마릿수, 속도, 길, 간격, 시작 위치, 줄 (마릿수는 여기서 조절)
    add('dolphin', 3, .085, path, .2, 0, 0, 0, 1); add('turtle', 1, .05, path, 0, 1.9, 0, 0, 2); // 마지막 숫자는 행운의 손님: 1 돌고래 무리, 2와 4 거북이, 3 돌고래 한 마리. 한 번에 하나만 옵니다
    add('dolphin', 1, .13, front, .07, 1.2, 1, 0, 3); add('fish', 7, .12, front, .03, 0, 0); add('turtle', 1, .06, front, 0, 2, 2, 0, 4); add('ray', 1, .08, front, 0, 5, 2, .45); add('mola', 1, .04, front, 0, .6, 3, .6);
    add('fish', 5, .4, next, .12, 0, 0, .3);
    add('calf', 1, .085, path, 0, -.2, 0, 0, 1); add('dolphin', 2, .1, front, .09, 3.2, 2, 0, 5); add('turtle', 2, .055, front, 1.3, 4.2, 1, 0, 6);
    add('fish', 6, .1, inshore, .05, 1.1, 0, .6); add('fish', 5, .085, inshore, .06, 4.2, 1, .75); add('dolphin', 2, .07, inshore, .4, 2.9, 2, 0, 9); add('turtle', 1, .035, inshore, 0, .4, 1, 0, 10); // 풍요도 60%부터 물고기 떼, 86%부터 돌고래, 90%부터 거북이가 섬 가까이 (9, 10)
    add('fish', 6, .11, roam, .05, .7, 0, .2); add('fish', 5, .09, roam, .06, 3.9, 1, .4); add('dolphin', 2, .075, roam, .35, 2.2, 2, 0, 7); add('turtle', 1, .04, roam, 0, 5.1, 1, 0, 8); // 바당 사이를 누비는 물고기 떼와 돌고래, 거북이 (7, 8)
    add('fish', 6, .1, back, .05, .4, 0, .15); add('fish', 5, .085, back, .06, 3.3, 1, .35); add('ray', 1, .07, back, 0, 2.1, 1, .5); add('mola', 1, .035, back, 0, 4.4, 2, .65); add('dolphin', 2, .08, back, .3, 1.5, 2, 0, 11); add('turtle', 1, .04, back, 0, 5.6, 0, 0, 12); // 섬 뒤쪽 바다의 물고기 떼, 가오리, 개복치와 돌고래, 거북이 (11, 12: 행운의 손님이 올 때 뒤쪽에도 한 마리씩 함께 옵니다)
    // 5와 6은 바다가 아주 풍요로울 때만 더 오는 돌고래와 거북이 add('eungalchi', 1, .09, front, 0, 3.4, 1, .44); add('eungalchi', 1, .2, next, 0, 1, 1, .62); // 무리 뒤를 졸졸 따라가는 새끼
    for (const k of new Set(sea.map(c => c.k))) { const L = sea.filter(c => c.k === k), m = new T.InstancedMesh(M.geo(k), k === 'ray' ? M.flap : k === 'eungalchi' ? M.ribbon : k === 'dolphin' || k === 'calf' ? M.swim : M.wet, L.length); m.frustumCulled = false; scene.add(m); L.forEach((c, i) => { c.m = m; c.n = i; }); } dum = new T.Object3D(); dum.rotation.order = 'YXZ'; rings = new T.InstancedMesh(new T.RingGeometry(.84, 1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false }), sea.length); rings.frustumCulled = false; rings.renderOrder = 6; scene.add(rings);
    for (let i = 0; i < 3; i++) { const m = M.make('gull'); m.castShadow = false; scene.add(m); gulls.push(m); }
    rock = put('mer_rock', 0, 0, 0); mer = put('mermaid', 0, 0, 0); mer.userData.pick = { t: 'mermaid' }; rock.visible = mer.visible = false; I.picks = [...I.spots.map(s => s.m), mer, ...fairs.flatMap(q => [q.m, q.sg]).filter(Boolean)]; taleInit();
  };
  // 인어를 누르면: 노래(4초) → 바닷속으로 쏙 → 쓰레기가 떠올라 바당으로 흘러가 재활용
  // 나타날 때마다 자리를 새로 뽑습니다. 바당, 다음 바당 자리, 섬 명소와 겹치지 않고 지난 자리에서도 떨어진 곳
  let mx = -2, mz = 0, merUp = 0;
  const merFree = (x, z) => { for (let i = 0; i < S.state.zones.length + 1; i++) { const c = WORLD.zonePos(i); if (Math.abs(x - c.x) < 7.4 && Math.abs(z - c.z) < 6.4) return false; } return !I.spots.some(q => Math.hypot(q.x - x, q.z - z) < 7); };
  const merOk = (x, z) => merFree(x, z) && !(tale && Math.hypot(tale.x - x, tale.z - z) < 8);
  const merMove = () => { let x, z, n = 0; do { x = Math.random() * 38 - 19; z = 11 + Math.random() * (I.rows() * 9.4 + 4); } while (n++ < 300 && !(merOk(x, z) && Math.hypot(x - mx, z - mz) > 9)); if (n > 300) { x = Math.random() * 30 - 15; z = ends() - 3; } mx = x; mz = z; I.dress('mer'); palN = crowd(); for (let i = 0; i < palN; i++) { const p = pals[i] || (pals[i] = { m: put('mermaid', 0, 0, 0), r: put('mer_rock', 0, 0, 0) }); if (!p.m.userData.pick) { p.m.userData.pick = { t: 'mermaid' }; I.picks.push(p.m); } [p.x, p.z] = nearby(mx, mz, (a, b) => merOk(a, b) && pals.slice(0, i).every(q => Math.hypot(q.x - a, q.z - b) > 4.5), i); p.ry = Math.random() * 1.2 - .6; p.m.geometry = M.geo(D.look('mer', Math.random())[0]); } };
  // 다같이 놀기에서는 인어와 용왕님이 여럿 함께 나타납니다(혼자 놀기는 하나). 함께 온 친구들은 가운데 하나를 그대로 따라 움직이고, 누구를 눌러도 같이 반응합니다
  const pals = [], kpals = []; let palN = 0, kpalN = 0; const crowd = () => S.multi() && !(window.TOWN && TOWN.home) ? Math.min(4, 2 + Math.floor((S.people() - 1) / 2)) : 0; I.merCount = () => 1 + palN; I.kingCount = () => 1 + kpalN;
  const nearby = (cx, cz, ok, i) => { for (let n = 0; n < 200; n++) { const a = Math.random() * 6.2832, r = 4.5 + Math.random() * (n < 120 ? 5 : 12), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (Math.abs(x) < 21 && z > 10 && z < 18 + I.rows() * 9.4 && ok(x, z)) return [x, z]; } const a = i * 1.7 + 1; return [cx + Math.sin(a) * 6.5, cz + Math.abs(Math.cos(a)) * 6.5]; };
  const syncPals = (t, k) => pals.forEach((p, i) => { const on = i < palN; p.m.visible = on && mer.visible; p.r.visible = on && rock.visible; if (!on) return; p.r.position.set(p.x, rock.position.y, p.z); p.m.position.set(mer.position.x - mx + p.x, mer.position.y + (show ? 0 : Math.sin(t * 1.4 + i * 2.1) * .04 * k), mer.position.z - mz + p.z); p.m.rotation.set(mer.rotation.x, mer.rotation.y + (show ? 0 : p.ry), mer.rotation.z); if (show && show.dove && !p.dove) { p.dove = 1; burst(V(p.x + 1.2, .1, p.z + 2), 18, 3); } if (!show) p.dove = 0; });
  const syncKings = t => kpals.forEach((p, i) => { const on = i < kpalN && !!tale && tale.k === 'king' && tk.visible; p.m.visible = on; if (!on) return; p.m.position.set(p.x, tk.position.y + Math.sin(t * 1.2 + i * 1.9) * .04, p.z); p.m.rotation.set(tk.rotation.x, tk.rotation.y + p.ry, tk.rotation.z); if (tale.act === 'king' && Math.random() < .12) { const a = Math.random() * 6.28; burst(V(p.x + Math.cos(a) * 2.2, .2, p.z + Math.sin(a) * 2.2), 2, 3); } });
  // 나타날 때마다 모습을 새로 뽑습니다
  const look = { mer: D.looks.mer[0], king: D.looks.king[0] }; I.dress = (kind, i) => { const q = look[kind] = i === undefined ? D.look(kind, Math.random()) : D.looks[kind][i]; (kind === 'mer' ? mer : tk).geometry = M.geo(q[0]); return q; }; I.look = kind => look[kind];
  let show = null, junk = []; const SING = 4.2, DIVE = 1.1, FLOW = 3.4;
  I.sing = () => { if (!merOn || show) return false; show = { t: 0, note: 0, dove: false }; return true; };
  const stepShow = (dt, t, z) => {
    if (window.TOWN && TOWN.home) return; show.t += dt; const u = show.t;
    if (u < SING) { mer.rotation.z = Math.sin(u * 3) * .16; mer.position.y = .7 + Math.abs(Math.sin(u * 3)) * .12; if (u > show.note) { show.note += .42; I.onNote && I.onNote(V(mer.position.x + Math.sin(u * 5) * .9, 2.5, z), Math.floor(u / .42)); } return; }
    const d = (u - SING) / DIVE; if (d < 1) { mer.position.set(mx + d * 1.5, .7 + Math.sin(Math.min(1, d * 1.25) * Math.PI) * 1.5 - d * d * 2.4, z + d * 2.6); mer.rotation.set(d * 2.5, .3, 0); if (d > .72 && !show.dove) { show.dove = true; burst(V(mx + 1.2, .1, z + 2), 26, 3); I.onDive && I.onDive(); } return; }
    mer.visible = false; if (!junk.length) { junk = ['bottle', 'net', 'crate'].map(k => put(k, mx + 1.4, -1, z + 2.2)); I.onJunk && I.onJunk(); }
    const g = (u - SING - DIVE) / FLOW; junk.forEach((m, i) => { const q = Math.max(0, Math.min(1, g * 1.35 - i * .16)), e = q * q * (3 - 2 * q); m.position.set(mx + 1.4 + (i - 1) * 1.5 + (1.2 - (i - 1) * .7) * e, q < .15 ? -1 + q * 7 : .05 + Math.sin(t * 3 + i) * .1, z + 2.2 - e * 7.4); m.rotation.y += dt * 1.6; m.scale.setScalar(1.35 * (q > .88 ? Math.max(.01, (1 - q) / .12) : 1)); if (q >= 1 && !m.userData.done) { m.userData.done = 1; burst(V(m.position.x, .4, m.position.z), 14, 2.4); } });
    if (g >= 1) { junk.forEach(m => scene.remove(m)); junk = []; show = null; merOn = false; merUp = 0; mer.rotation.set(0, 0, 0); merT = D.mermaid.always ? D.mermaid.back : D.mermaid.every; I.onGift && I.onGift(); }
  };
  // 별주부전: 용왕님과 토끼, 자라가 번갈아 나타납니다. 누르면 저마다 다르게 반응합니다
  let tale = null, taleT = 3, taleN = Math.random() * 2 | 0, tk, tr, tj;
  const taleInit = () => { tk = put('yongwang', 0, 0, 0, 0, 1.15); tr = put('tokki', 0, 0, 0); tj = put('jara', 0, 0, 0, 0, 1.3); [['king', tk], ['rabbit', tr], ['jara', tj]].forEach(([k, m]) => { m.visible = false; m.rotation.order = 'YXZ'; m.userData.pick = { t: 'tale', k }; I.picks.push(m); }); };
  const taleNew = () => { let x, z, n = 0; do { x = Math.random() * 34 - 17; z = 12 + Math.random() * (I.rows() * 9.4 + 7); } while (n++ < 300 && !(merFree(x, z) && !(merOn && Math.hypot(x - mx, z - mz) < 8))); if (n > 300) { x = mx > 0 ? -11 : 11; z = ends() + 4; } tale = { k: taleN++ % 2 ? 'pair' : 'king', x, z, t: 0, act: null, a: 0, did: {}, bye: 0, tx: x, tz: z, r: .3, rest: 2 }; kpalN = 0; if (tale.k === 'king') { I.dress('king'); kpalN = crowd(); for (let i = 0; i < kpalN; i++) { const p = kpals[i] || (kpals[i] = { m: put('yongwang', 0, 0, 0, 0, 1.05) }); if (!p.m.userData.pick) { p.m.visible = false; p.m.rotation.order = 'YXZ'; p.m.userData.pick = { t: 'tale', k: 'king' }; I.picks.push(p.m); } [p.x, p.z] = nearby(x, z, (a, b) => merFree(a, b) && !(merOn && Math.hypot(a - mx, b - mz) < 7) && pals.slice(0, palN).every(q => !merOn || Math.hypot(q.x - a, q.z - b) > 6) && kpals.slice(0, i).every(q => Math.hypot(q.x - a, q.z - b) > 5.5), i); p.ry = Math.random() * 1.6 - .8; p.m.geometry = M.geo(D.look('king', Math.random())[0]); } } I.onTale && I.onTale(tale.k); };
  I.tales = () => !tale || tale.bye ? [] : tale.k === 'king' ? [['king', look.king[1], V(tale.x, 4.3, tale.z)]] : [['rabbit', '토끼', V(tale.x, 3.1, tale.z)], ['jara', '자라', V(tale.x, -.3, tale.z + 1.6)]];
  I.tap = k => { if (!tale || tale.act || tale.bye || tale.did[k] || (k === 'king') !== (tale.k === 'king')) return null; tale.act = k; tale.a = 0; tale.did[k] = 1; return V(tale.x, k === 'king' ? 4 : 2.8, tale.z); };
  const stepTale = (dt, t) => {
    const c = D.tale, away = window.TOWN && TOWN.home, q = tale; if (!q || away) { tk.visible = tr.visible = tj.visible = false; const L = D.luck(S.people()); if (!away && (taleT -= dt * L.fast) <= 0) { taleT = c.every; if (S.state.guide >= 99 && (c.always || Math.random() < c.chance * L.chance)) taleNew(); else if (c.always) taleT = 2; } return; }
    const k = calm ? 0 : 1; q.t += dt; if (!q.act && !q.bye && !merFree(q.x, q.z)) q.bye = .01; if (!q.act && !q.bye && !c.always && q.t > c.stay) q.bye = .01;
    if (q.act) { q.a += dt; if (q.a > (q.act === 'king' ? 3.6 : 2.6)) { q.act = null; if (q.k === 'king' || q.did.rabbit && q.did.jara) q.bye = .01; } }
    if (q.bye) { q.bye += dt; if (q.bye > 4.2) { tale = null; taleT = c.always ? c.back : c.every; tk.visible = tr.visible = tj.visible = false; return; } }
    const e = ease(Math.min(1, q.t / 4)), low = (1 - e) * 4.2 + ease(Math.min(1, q.bye / 4)) * 4.6; if ((q.t < 4 || q.bye) && Math.random() < dt * 14) burst(V(q.x + Math.random() * 2 - 1, .1, q.z + Math.random()), 2, 2);
    tk.visible = q.k === 'king'; tr.visible = tj.visible = q.k === 'pair';
    if (q.k === 'king') { const on = q.act === 'king', w = on ? Math.sin(q.a * 7) * k : 0; tk.position.set(q.x, Math.sin(t * 1.2) * .05 * k - low + (on ? Math.abs(w) * .25 : 0), q.z); tk.rotation.set(-.2, Math.sin(t * .4) * .2 * k, on ? w * .07 : 0); if (on && Math.random() < dt * 16) { const a = Math.random() * 6.28; burst(V(q.x + Math.cos(a) * 2.6, .2, q.z + Math.sin(a) * 2.6), 3, 3.2); } return; }
    // 토끼를 태운 자라는 바다 여기저기를 천천히 돌아다닙니다. 선물을 줄 때만 멈춥니다
    let on = 0; if (!q.act && !q.bye && q.t > 4) { const dx = q.tx - q.x, dz = q.tz - q.z, l = Math.hypot(dx, dz); if (l < .3) { if ((q.rest -= dt) <= 0) { q.rest = 1.5; for (let n = 0; n < 40; n++) { const x = Math.random() * 38 - 19, z = 11 + Math.random() * (I.rows() * 9.4 + 7), far = Math.hypot(x - q.x, z - q.z); let ok = far > 7; for (let i = 0; ok && i <= far; i++) ok = merFree(q.x + (x - q.x) * i / far, q.z + (z - q.z) * i / far); if (ok) { q.tx = x; q.tz = z; break; } } } } else { on = 1; const v = Math.min(l, dt * 1.3); q.x += dx / l * v; q.z += dz / l * v; let d = (Math.atan2(dx, dz) - q.r) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; q.r += d * Math.min(1, dt * 1.6); if (Math.random() < dt * 3) burst(V(q.x, .08, q.z), 1, .8); } }
    const dip = q.act === 'jara' ? Math.sin(Math.min(1, q.a / 2.4) * Math.PI) * .62 : 0, spin = q.act === 'jara' ? ease(Math.min(1, q.a / 2.4)) * 6.2832 * k : 0, yaw = q.r + (on ? 0 : Math.sin(t * .35) * .2 * k) + spin, y = .22 + Math.sin(t * 1.7) * .07 * k - low - dip; tj.position.set(q.x, y, q.z); tj.rotation.set(Math.sin(t * 1.7) * .05 * k, yaw, 0);
    const h = q.act === 'rabbit' ? Math.min(.999, q.a / 2.4) * 3 : 0, hop = h ? Math.abs(Math.sin(h * Math.PI)) * 1.7 : 0; tr.position.set(q.x, y + .5 + hop, q.z); tr.rotation.set(-hop * .12, yaw + (h ? h / 3 * 6.2832 * k : 0), 0); if (q.act && Math.random() < dt * 8) burst(V(q.x + Math.random() * 2 - 1, .1, q.z + 1), 2, 1.8);
  };
  // 기름띠와 방제복 입은 이웃들 (규칙은 sim.js의 oil)
  let seaT = 0; const slicks = new Map(); let crew = [], oilMat, sheen, rim = null, wreck = null;
  // 마을 사람들도 쉬지 못하고 바닷가로 나와 함께 닦습니다. 다 닦으면 마을로 돌아갑니다
  // gang: 바닷가로 나와 줄지어 닦는 사람들. 진주로 모신 자원봉사자들도 같은 방식으로 얕은 물에 서서 닦습니다
  const gang = (kinds, x0, dx0, zAt, sp) => { let folks = []; return (on, dt, t) => {
    if (on && !folks.length) folks = kinds.map((v, i) => { const c = { b: M.make(v), p: M.make('oilpad'), x: x0 + i * dx0, yaw: 0 }; c.b.position.set(c.x * .45, Y, -.4); c.b.rotation.order = 'YXZ'; c.b.scale.setScalar(.95); c.p.visible = false; scene.add(c.b); scene.add(c.p); return c; });
    let home = 0; folks.forEach((c, i) => { const p = c.b.position, x = on ? c.x : c.x * .45, z = on ? zAt(i) : -.4, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), go = l > .15, mv = Math.min(l, dt * sp), k = calm ? 0 : 1; if (go) { p.x += dx / l * mv; p.z += dz / l * mv; } else if (!on) home++;
      let d = ((go ? Math.atan2(dx, dz) : 0) - c.yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; c.yaw += d * Math.min(1, dt * 8); const w = go ? 0 : Math.sin(t * 6 + i * 2) * k; p.y = gy(p.z) + (go ? Math.abs(Math.sin(t * 10 + i)) * .14 * k : 0); c.b.rotation.set(go ? 0 : .45 + w * .12, c.yaw, 0);
      c.p.visible = on && !go; c.p.position.set(p.x + w * .35, .16, p.z + .9); if (on && !go && Math.random() < dt) burst(V(c.p.position.x, .3, c.p.position.z), 1, 1.2); });
    if (!on && folks.length && home === folks.length) { folks.forEach(c => scene.remove(c.b, c.p)); folks = []; }
  }; };
  const stepFolks = gang([0, 1, 2, 4, 1, 0, 4].map(v => 'guest_' + v), -11, 3.6, i => 3.5 - (i % 2) * .35, 4.6), stepVols = gang(Array.from({ length: D.oil.vol.n }, (_, i) => 'vol_' + i % 2), -12.6, 25.2 / (D.oil.vol.n - 1), i => 4.55 + (i % 2) * .5, 6.4);
  I.wreckAt = () => wreck && [wreck.position.x, wreck.position.z];
  const outline = (P, seed, k) => { const N = 28; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, r = (1.75 + .32 * Math.sin(a * 3 + seed) + .2 * Math.sin(a * 5 + seed * 2)) * k; i ? P.lineTo(Math.cos(a) * r, Math.sin(a) * r * .74) : P.moveTo(Math.cos(a) * r, Math.sin(a) * r * .74); } return P; };
const blob = seed => { const g = new T.ShapeGeometry(outline(new T.Shape(), seed, 1)); g.rotateX(-Math.PI / 2); return g; };
/* 기름띠 가장자리의 밝은 띠: 어두운 밤바다에서도 검은 기름띠가 어디 있는지 보이게 합니다 */
const edge = seed => { const sh = outline(new T.Shape(), seed, 1.13); sh.holes.push(outline(new T.Path(), seed, .97)); const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; };
  const stepOil = (dt, t) => {
    const o = window.TOWN && TOWN.home ? null : S.state.oil, L = o ? o.L : [], ids = new Set(L.map(q => q.id));
    for (const [id, m] of slicks) if (!ids.has(id)) { scene.remove(m); m.children.forEach(c => c.geometry.dispose()); slicks.delete(id); }
    stepFolks(!!o, dt, t); stepVols(!!o && S.state.vol > 0, dt, t); if (!o && wreck) { scene.remove(wreck); wreck.traverse(c => c.isMesh && c !== wreck.children[0] && c.geometry.dispose()); wreck = null; } if (!o) { crew.forEach(c => scene.remove(c.b, c.p)); crew = []; if (rim) { scene.remove(rim); rim.children.forEach(c => c.geometry.dispose()); rim = null; } return; }
    if (!oilMat) oilMat = ['#16120f', '#4a3550', '#2f5560'].map((c, i) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: [.86, .55, .5][i], depthWrite: false }));
    if (!sheen) sheen = new T.MeshBasicMaterial({ color: '#ffe9a3', transparent: true, opacity: .3, depthWrite: false }); sheen.opacity = .26 + .5 * SCENERY.hush + .08 * Math.sin(t * 2.2); /* 밤과 새벽에 더 밝게 */
    for (const q of L) { let m = slicks.get(q.id); if (!m) { m = new T.Group(); { const c = new T.Mesh(edge(q.id * 1.7), sheen); c.position.y = -.01; c.renderOrder = 6; m.add(c); } [1, .72, .4].forEach((s, i) => { const c = new T.Mesh(blob(q.id * 1.7 + i), oilMat[i]); c.scale.setScalar(s); c.position.set(i * .16, .02 * i, -i * .1); c.renderOrder = 7 + i; m.add(c); }); m.scale.setScalar(.01); m.userData.k = .01; scene.add(m); slicks.set(q.id, m); }
      const k = .35 + .65 * q.hp / S.oilRule().wipe; m.userData.k += (k - m.userData.k) * Math.min(1, dt * 5); m.position.set(q.x, .13, q.z); m.scale.setScalar(m.userData.k * (1.25 + (calm ? 0 : .06 * Math.sin(t * 1.7 + q.id * 2)))); m.rotation.y = calm ? 0 : Math.sin(t * .4 + q.id) * .12; }
    if (!rim) { rim = new T.Group(); for (let i = 0; i < 8; i++) { const c = new T.Mesh(blob(i * 2.3 + 1), oilMat[i % 2 ? 1 : 0]); c.scale.setScalar(.3 + (i % 3) * .07); c.position.set(-11.4 + i * 3.25, .12, 4.35 + (i % 2) * .2); c.renderOrder = 7; rim.add(c); } scene.add(rim); } // 갯바위에 붙은 기름
    if (!wreck) { wreck = new T.Group(); const sx = S.state.zones.length % 2 ? -1 : 1, ship = M.make('wreck'); ship.rotation.set(.1, .7 * sx, .3); ship.position.y = -.55; wreck.add(ship); for (let i = 0; i < 6; i++) { const c = new T.Mesh(blob(i * 3.1 + 2), oilMat[i % 3 ? 0 : 1]); c.scale.setScalar(1.5 - i * .17); c.position.set(-sx * (2.5 + i * 3.1), .68 - .004 * i, -1.2 - i * 2.6 + (i % 2) * .8); c.renderOrder = 7; wreck.add(c); } wreck.position.set(sx * 33, 0, ends() + 15); scene.add(wreck); } wreck.children[0].rotation.z = .3 + (calm ? 0 : Math.sin(t * .8) * .03); // 먼바다의 기울어진 배에서 기름이 길게 흘러옵니다
    const team = S.oilRule().team; while (crew.length > team * 3) { const c = crew.pop(); scene.remove(c.b, c.p); }
    while (crew.length < team * 3) { const i = crew.length, c = { b: M.make('diver_' + ['clean', 'basic', 'clean'][i % 3]), p: M.make('oilpad'), yaw: 0 }; c.b.position.set(-8 + i * 1.4, 0, 4.6); c.b.scale.setScalar(1.1); c.b.rotation.order = 'YXZ'; scene.add(c.b); scene.add(c.p); crew.push(c); }
    if (L.length) crew.forEach((c, i) => { const q = L[Math.floor(i / 3) % L.length]; const a = 2.6 + i * 1.9, x = q.x + Math.cos(a) * 1.9, z = q.z + Math.sin(a) * 1.5, p = c.b.position, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), mv = Math.min(l, dt * 5), go = l > .2; if (l > .01) { p.x += dx / l * mv; p.z += dz / l * mv; }
      const r = go ? Math.atan2(dx, dz) : Math.atan2(q.x - p.x, q.z - p.z); let d = (r - c.yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; c.yaw += d * Math.min(1, dt * 7); const w = calm || go ? 0 : Math.sin(t * 6 + i); p.y = -.25 + Math.sin(t * 2 + i) * .04; c.b.rotation.set(go ? .9 : .4 + w * .1, c.yaw, 0);
      c.p.visible = !go; c.p.position.set(p.x + Math.sin(c.yaw) * 1 + Math.cos(c.yaw) * w * .4, .2, p.z + Math.cos(c.yaw) * 1 - Math.sin(c.yaw) * w * .4); c.p.rotation.y = c.yaw; if (!go && Math.random() < dt * 2) burst(V(c.p.position.x, .25, c.p.position.z), 1, 1.2); });
  };
  // 거북이나 돌고래가 바당에 들러 해산물을 먹고 갑니다 (규칙은 sim.js의 graze)
  let eater = null; const ease = u => u * u * (3 - 2 * u);
  let rings, fear = 0; I.fear = () => fear; // 기름띠가 떠 있는 동안 0에서 1로 커지고, 바다 친구들은 그만큼 먼바다로 달아납니다
  // 바다 친구는 저마다 따로 드나듭니다. 들어올 때는 한두 마리씩 차례로 먼바다에서 헤엄쳐 오고, 떠날 때는 먼바다로 멀어지며 가라앉습니다
  const GAP = 4, SWIM = 16, oily = () => !!S.state.oil && !(window.TOWN && TOWN.home);
  I.gate = () => ({ wait: 0, n: 0 }); const seaGate = I.gate(), charmGate = I.gate(), backGate = I.gate(); charmGate.old = 1; /* backGate: 섬 뒤쪽 바다는 앞바다와 따로, 같은 속도로 찾아옵니다 */
  I.come = (c, at, g, dt) => { // c.here: 0 먼바다, 1 제자리
    const want = (at === true || S.state.h >= at) && !oily(); if (c.here === undefined) c.here = c.go = !g.old && want ? 1 : 0;
    if (!want) c.go = 0; else if (!c.go && g.wait <= 0) { c.go = 1; if (++g.n >= 1 + Math.round(Math.random())) { g.wait = GAP; g.n = 0; } }
    c.here = Math.max(0, Math.min(1, c.here + (c.go ? dt / SWIM : oily() ? -dt / D.spoil[S.multi() ? 'multi' : 'solo'].flee : -dt / SWIM))); return c.here;
  };
  let charm = 0, charmT = 30, met = 0; I.herd = () => { const o = {}; for (const c of sea) if (c.luck && c.here > .5) o[c.k] = (o[c.k] || 0) + 1; return o; }; // 지금 와 있는 돌고래와 거북이 수
  const stepCharm = dt => { if ((window.TOWN && TOWN.home) || S.state.oil) { charm = 0; return; } if ((charmT -= dt) > 0) return; if (charm) { charm = 0; charmT = D.charm.every; } else if (S.state.guide >= 99 && S.state.h >= D.charm.from && Math.random() < D.charm.chance * D.luck(S.people()).chance) I.charm(Math.random() < .5 ? 'turtle' : 'dolphin'); else charmT = D.charm.every; };
  I.charm = k => { charm = k === 'turtle' ? Math.random() < .5 ? 2 : 4 : S.state.h >= D.charm.pod && Math.random() < D.charm.podChance ? 1 : 3; met = 0; charmT = D.charm.stay; };
  I.flee = (m, c) => { const f = 1 - c.here; if (f < .002) return 1; const p = m.position, dx = p.x - 38, dz = p.z + 36, l = Math.hypot(dx, dz) || 1, k = ease(f) * 46, s = c.go ? -1 : 1; /* 먼바다는 섬 한가운데에서 멀어지는 쪽: 어느 바다에 있든 섬을 가로지르지 않고 바깥에서 오갑니다 */ p.x += dx / l * k; p.z += dz / l * k; if (f > .03) m.rotation.y = Math.atan2(dx * s, dz * s); p.y -= 2.4 * ease(Math.max(0, f - .6) / .4); return Math.max(.001, Math.min(1, (1 - f) * 4)); };
  I.eaterAt = () => eater ? eater.L.map(m => [m.position.x, m.position.z, m.position.y]) : []; // 먹으러 온 바다 친구가 지금 있는 곳(점검용)
  const stepEat = (dt, t) => {
    const e = window.TOWN && TOWN.home ? null : S.state.eat; if (!e) { if (eater) { eater.L.forEach(m => scene.remove(m)); eater = null; } return; }
    const G = D.graze, mk = (k, s) => { const m = M.make(k); m.material = k === 'turtle' ? M.wet : M.swim; m.scale.setScalar(s); m.rotation.order = 'YXZ'; scene.add(m); return m; };
    if (!eater || eater.e !== e) { if (eater) eater.L.forEach(m => scene.remove(m)); eater = { e, t: e.t, n: (e.more || []).length, L: e.k === 'turtle' ? [1.05, .9, .8].slice(0, 1 + (e.more || []).length).map(s => mk('turtle', s)) : S.state.h >= D.charm.pod ? [mk('dolphin', .85), mk('dolphin', .8), mk('calf', .62)] : [mk('dolphin', .85)] }; }
    const q = eater; q.t += dt; if (Math.abs(q.t - e.t) > .6) q.t = e.t; const P0 = WORLD.plotPos(e.zi, e.pi), T0 = [e.pi, ...(e.more || [])].map(i => WORLD.plotPos(e.zi, i)); let P = P0; // 앞바다 바당에는 앞쪽 먼바다에서, 섬 옆·뒤 바당에는 그 바당의 바깥쪽 먼바다에서 헤엄쳐 옵니다
      const out = ends() + 3, front = S.zoneFront(e.zi), bc = front ? null : WORLD.beach(P0.x, P0.z), bl = bc ? Math.hypot(P0.x - bc[1], P0.z - bc[2]) || 1 : 1, nx = bc ? (P0.x - bc[1]) / bl : 0, nz = bc ? (P0.z - bc[2]) / bl : 1, far = front ? out - P0.z : 30;
      const path = (sx, u) => { const v = u < 1 ? 1 - ease(u) : ease(u - 1), w = u < 1 ? 1 : -.4, side = sx * (Math.sin(v * 2.6) * 3.4 + v * 5) * w + sx * 1.1 * (1 - v), a = .9 + far * v; return [P.x + nx * a + nz * side, P.z + nz * a - nx * side]; }; // u: 0 먼바다, 1 먹는 자리, 2 다시 먼바다
      if (q.sx === undefined) { const s0 = P0.x > 1 ? 1 : P0.x < -1 ? -1 : e.pi % 2 ? 1 : -1, clear = s => { for (let k = 0; k <= 9; k++) { const [x, z] = path(s, k / 10); if (!WORLD.openSea(x, z, 2)) return false; } return true; }; q.sx = clear(s0) || !clear(-s0) ? s0 : -s0; } /* 바위섬에 걸리지 않는 쪽으로 돌아옵니다 */ const sx = q.sx, at = u => path(sx, u);
    if (e.scared) { q.sk = (q.sk || 0) + dt; } else q.born = (q.born || 0) + dt;
    const up = ease(Math.max(0, Math.min(1, e.scared ? 1 - q.sk / 3 : Math.min((q.born || 0) / 4, (G.come + G.eat + G.leave - q.t) / 4))));
    const u = e.scared ? (q.u === undefined ? 0 : q.u) : q.u = q.t < G.come ? q.t / G.come : q.t < G.come + G.eat ? 1 : 1 + Math.min(1, (q.t - G.come - G.eat) / G.leave), eat = u === 1 && !e.scared;
    q.L.forEach((m, j) => { const pod = e.k === 'dolphin'; P = pod ? P0 : T0[j] || P0; const i = pod ? j * 2.4 : T0[j] ? 0 : j, [x, z] = at(Math.max(0, Math.min(2, u - (u < 1 ? i * .1 : 0)))), [x2, z2] = at(Math.min(2, u + .02)), r = eat ? Math.atan2(P.x - x, P.z - z) : Math.atan2(x2 - x, z2 - z); let d = (r - (m.userData.r === undefined ? r : m.userData.r)) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; m.userData.r = (m.userData.r === undefined ? r : m.userData.r) + d * Math.min(1, dt * 5);
      m.position.set(x + i * sx * 1.5, .25 + Math.sin(t * 2.2 + i) * .1 - (1 - up) * 2.2, z + i * .9); m.rotation.set(eat ? .3 + Math.sin(t * 9 + i) * .2 * (calm ? 0 : 1) : 0, m.userData.r, 0);
      // 오물오물: 몸이 만화처럼 늘었다 줄고, 한 입마다 소리 글자를 띄웁니다
      const b0 = m.userData.s0 || (m.userData.s0 = m.scale.x), w = eat && !calm ? Math.sin(t * 13 + j * 2) * .1 : 0; m.scale.set(b0 * (1 + w), b0 * (1 - w), b0 * (1 + w * .6)).multiplyScalar(Math.max(.001, Math.min(1, up * 2))); if (I.onEat) { if (eat && (m.userData.nom = (m.userData.nom === undefined ? j * .22 : m.userData.nom - dt)) <= 0) { m.userData.nom = .62; I.onEat(V(m.position.x, 1.5, m.position.z), e, j, 0); } if (u > 1.02 && !e.scared && m.userData.nom !== undefined && !m.userData.full) { m.userData.full = 1; I.onEat(V(m.position.x, 1.9, m.position.z), e, j, 1); } }
      if (eat && Math.random() < dt * 7) burst(V(P.x, .3, P.z), 2, 1.6); else if (!eat && up > .6 && Math.random() < dt * 3) burst(V(m.position.x, .08, m.position.z), 1, 1); });
  };
  I.here = () => sea.map(c => [c.k, c.here]);
  I.swimmers = () => sea.map(c => { const m = new T.Matrix4(); c.m.getMatrixAt(c.n, m); return [c.k, m.elements[12], m.elements[14]]; });
  I.merPos = () => merOn && !(show && show.t > SING) ? V(mer.position.x, 2.6, mer.position.z) : null;
  // 제주 토속신: 바다가 풍요로워지면 설문대할망과 영등할망이 번갈아 제주를 둘러 살피고 갑니다 (규칙은 D.gods)
  let god = null, godT = D.gods.first, godN = 0; I.godNow = () => { godT = 0; }; I.god = () => god && god.q.k;
  // 지금 와 있는 신령한 손님 (설문대할망, 영등할망, 용왕님): [모델, 이름, x, z, 가까이 볼 거리]
  I.wonder = () => god ? [god.q.k, god.q.name, god.m.position.x, god.m.position.z, god.q.k === 'seolmundae' ? 46 : 20] : tale && !tale.bye && tale.k === 'king' ? ['yongwang', look.king[1], tale.x, tale.z, 17] : null;
  const stepGod = (dt, t) => {
    const G = D.gods, bad = (window.TOWN && TOWN.home) || !!S.state.oil;
    if (!god) { if (bad || S.state.guide < 99 || S.state.h < G.at || (godT -= dt) > 0) return; const q = G.list[godN++ % G.list.length]; god = { q, m: M.make(q.k), u: 0, s: 0 }; god.m.rotation.order = 'YXZ'; scene.add(god.m); I.onGod && I.onGod(q, 0); }
    const g = god, m = g.m, k = calm ? 0 : 1; g.u += dt / G.stay; const u = g.u, e = ease(Math.max(0, Math.min(1, u * 7, (1 - u) * 7)));
    if (u >= 1 || bad) { scene.remove(m); god = null; godT = G.every; if (!bad) I.onGod && I.onGod(g.q, 1); return; }
    if (g.q.k === 'seolmundae') { const step = Math.abs(Math.sin(t * 2.2)) * k; m.scale.setScalar(7); m.position.set(-34 + 68 * u, -9 + e * 6.6 + step * .5, ends() + 9 - Math.sin(u * Math.PI) * 3); m.rotation.set(0, Math.PI / 2 + Math.sin(t * .45) * 1.15, Math.sin(t * 2.2) * .04 * k); return; } // 먼바다를 성큼성큼 걸으며 섬과 바다를 번갈아 살핍니다
    const R = (I.rows() * 3 + 4) * .5, zc = 11.5 + (I.rows() - 1) * 4.7, at = a => [Math.sin(a) * 15, zc + Math.sin(a * 2) * R], [x, z] = at(u * 12.566), [x2, z2] = at(u * 12.566 + .1); // 바람을 타고 바당 위를 8자로 돌며 씨를 뿌립니다
    m.scale.setScalar(2.4 * e + .01); m.position.set(x, 4.2 + Math.sin(t * 1.6) * .4 * k + (1 - e) * 6, z); m.rotation.set(.25, Math.atan2(x2 - x, z2 - z), Math.sin(t * 1.3) * .1 * k);
    if ((g.s -= dt) <= 0) { g.s = .25; burst(V(x + (Math.random() - .5) * 2, 3.2, z + (Math.random() - .5) * 2), 2, 2.2); }
  };
  I.frame = (dt, t) => {
    const k = calm ? 0 : 1; balls.position.y = .7 + Math.abs(Math.sin(t * 2.4)) * 1.6 * k; balls.rotation.x = t * 2 * k;
    mid.forEach((c, l) => { const n = S.state.zones.length + l, q = Math.min(1, dt), zc = WORLD.zonePos(n); c[0] += (zc.x - c[0]) * q; c[1] += (zc.z - c[1]) * q; });
    fear = Math.max(0, Math.min(1, fear + (S.state.oil && !(window.TOWN && TOWN.home) ? dt / D.spoil[S.multi() ? 'multi' : 'solo'].flee : -dt / 16)));
    const rich = 1 + .3 * Math.max(0, Math.min(1, (S.state.h - .6) / .4)); seaT += dt * k * (1 - .45 * (SCENERY.hush || 0)); seaGate.wait -= dt; charmGate.wait -= dt; backGate.wait -= dt; stepCharm(dt); let ri = 0; /* 밤과 새벽에는 바다 친구들도 천천히 헤엄칩니다 */ for (const c of sea) { I.come(c, c.luck ? c.luck === charm || (c.luck === 11 && !c.i && (charm === 1 || charm === 3)) || (c.luck === 12 && (charm === 2 || charm === 4)) || c.cr : c.at, c.f === back ? backGate : c.luck ? charmGate : seaGate, dt); if (c.luck && c.luck === charm && !met && c.here > .8) { met = 1; I.onCharm && I.onCharm(c.k === 'turtle' ? 'turtle' : 'dolphin'); } const u = c.u0 + seaT * c.sp + c.i * c.gap, [x, z] = WORLD.offshore(...c.f(u, c.lane), 5.5), [x2, z2] = WORLD.offshore(...c.f(u + .01, c.lane), 5.5), baby = c.k === 'calf', side = baby ? -1.5 : c.k === 'dolphin' ? c.f === path ? (c.i % 3 - 1) * 3 : 0 : (c.i % 3 - 1) * (c.k === 'fish' ? .7 : 1.5), m = dum, w = t * { dolphin: 1.5, calf: 1.5, ray: .9, fish: 2.4, turtle: .7, mola: .5, eungalchi: 1.1 }[c.k] + (baby ? .75 : c.i * 1.1), sn = Math.sin(w); let y, pitch = 0, s = 1.25;
      if (c.k === 'dolphin' || baby) { s = baby ? .6 : .8; y = baby ? Math.max(-.15, sn * 1.5 - .1) : sn * 1.9 - .5; pitch = baby && y <= -.15 ? 0 : -Math.cos(w) * .75; } else if (c.k === 'ray') { y = Math.max(-.12, sn * 2.6 - 1.5); pitch = y > 0 ? -Math.cos(w) * .8 : 0; s = 1.3; } else if (c.k === 'eungalchi') { y = .12 + sn * .3; pitch = -Math.cos(w) * .22; s = .95; } else if (c.k === 'fish') { y = Math.max(-.2, sn * 1.1 - .5); pitch = y > -.2 ? -Math.cos(w) * .9 : 0; s = .95; } else { y = (c.k === 'mola' ? .05 : 0) + sn * .1; s = c.k === 'mola' ? 1.2 : 1; }
      const r = Math.atan2(x2 - x, z2 - z); m.position.set(x + Math.cos(r) * side, y * (k || .2), z - Math.sin(r) * side); const big = c.k === 'dolphin' || baby || c.k === 'turtle'; if (c.f !== next && c.f !== roam) { s *= c.k === 'fish' || big ? 1.25 : 1.5; if (y > 0) m.position.y *= 1.3; } s *= big ? 1 + (rich - 1) / 3 : rich; // 바깥 바다의 친구들은 더 크고 높게. 돌고래와 거북이는 가장 클 때도 건물 하나 크기(돌고래 길이 3.6, 거북이 너비 2.9)를 넘지 않습니다
      m.rotation.set(pitch * k, r, c.k === 'mola' ? Math.sin(t * .6) * .25 : c.k === 'ray' ? Math.sin(t * 3 + c.i) * .12 : 0); m.scale.setScalar(s); if (c.py !== undefined && (c.py < 0) !== (y < 0) && Math.abs(c.py - y) > .004 && c.k !== 'fish') burst(V(m.position.x, .08, m.position.z), 3, 2); c.py = y; m.scale.multiplyScalar(I.flee(m, c)); m.updateMatrix(); c.m.setMatrixAt(c.n, m.matrix); c.m.instanceMatrix.needsUpdate = true;
      const rs = c.k === 'fish' || c.f === next ? .001 : (c.k === 'dolphin' ? 1.1 : baby ? .7 : c.k === 'turtle' ? 1.2 : 1.7) * (1 + .18 * Math.sin(t * 2.2 + c.i * 2)) * ease(Math.max(0, c.here - .6) / .4) + .001; m.position.y = .05; m.rotation.set(0, 0, 0); m.scale.set(rs, 1, rs); m.updateMatrix(); rings.setMatrixAt(ri++, m.matrix); } rings.instanceMatrix.needsUpdate = true; seaGate.old = backGate.old = 1; // 물결 고리: 멀리서도 어디 있는지 보이게
    gulls.forEach((m, i) => { const u = t * .16 * k + i * .5, R = 15 + i % 3 * 4; m.position.set(Math.cos(u) * R + (i % 2 ? 2 : -2), 7 + Math.sin(t * .8 + i) * .8, 10 + Math.sin(u) * R * .7); m.rotation.y = -u; m.rotation.z = Math.sin(t * 5 + i) * .22 * k; });
    for (const q of fairs) { if (!q.m) continue; const on = S.fairOn(q.f); q.m.visible = on; if (q.sg) q.sg.visible = !on; q.fans.forEach((g, i) => { g.visible = on; g.position.y = (q.f.h ? q.y - 1.3 : q.y) + Math.abs(Math.sin(t * 5 + i)) * .3 * k; }); if (on && Math.random() < dt * 1.2) burst(V(q.f.x + Math.random() * 3 - 1.5, q.y + 2.5, q.f.z), 2, 2); if (on && q.f.m === 'fair_fire') q.m.scale.y = .72 * (1 + Math.sin(t * 7) * .1 * k); }
    stepEat(dt, t); stepOil(dt, t); stepTale(dt, t); syncKings(t); stepGod(dt, t);
    // 인어: 확률은 js/data.js의 D.mermaid에서 바꿉니다
    const c = D.mermaid, L = D.luck(S.people()); if (!show) merT -= merOn ? dt : dt * L.fast; if (merT <= 0) { const on = c.always || Math.random() < c.chance * L.chance; merT = on && !c.always ? c.stay : c.every; if (on !== merOn) { merOn = on; if (on) { if (merUp <= 0) merMove(); } if (on && !c.always && I.onMermaid) I.onMermaid(); } }
    merUp = Math.max(0, Math.min(1, merUp + (merOn ? dt : -dt) / 4)); const mlow = (1 - ease(merUp)) * 3.4; mer.visible = rock.visible = merUp > 0; if (merUp > 0) { if (!show && merOn && !merFree(mx, mz)) { merUp = .001; merMove(); } const z = mz; rock.position.set(mx, -mlow, z); if (show) { stepShow(dt, t, z); syncPals(t, k); return; } mer.position.set(mx, .62 + Math.sin(t * 1.4) * .04 * k - mlow, z); mer.rotation.y = .3 + Math.sin(t * .5) * .25 * k; mer.rotation.z = Math.sin(t * 1.1) * .05 * k; if (Math.random() < dt * 1.5) burst(V(mx + Math.random() * 2 - 1, .5, z + 1), 1, 1.4); } syncPals(t, k);
  };
  I.soon = () => { merT = 0; taleT = 0; }; // 점검용: 인어와 별주부전 식구들의 다음 제비뽑기를 지금 합니다(확률은 그대로)
  I.spot = spot; window.ISLE = I;
})();
