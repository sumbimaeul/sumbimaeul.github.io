// 3D 섬과 바다. SIM.state를 읽어 그리기만 하고, 규칙은 바꾸지 않습니다.
(function () {
  const T = THREE, S = SIM, D = DATA, M = MODELS, W = {}, V = (x, y, z) => new T.Vector3(x, y, z);
  const CELL = 2, ROW0 = -3.2, LAND_Y = .7, BED = -1.5, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ren, scene, cam, sun, water, bed, zones = [], blds = new Map(), trash = new Map(), actors = [], life = [], forest, parts = [], ghost = null, maskCv, maskTx, bedMat, padMat, smoke;
  const FEST = V(18.2, LAND_Y, -6.2), trees = [], hill = [], flakes = []; let lawnMat, fest, fall, fire, fireT = 0, seasonNow = ''; const sunDay = new T.Color('#fff0d2'), N = SCENERY, pigs = new Map();
  const TONE = { spring: ['#ffffff', 0, '#fff0d2'], summer: ['#dcf7c4', 0, '#fff6dc'], autumn: ['#ffd78c', .02, '#ffdcae'], winter: ['#e9eee0', .03, '#eaf2ff'] };
  const FALL = { spring: ['#ffc4d8', .9, 1], autumn: ['#f0913a', 1.3, 1.1], winter: ['#ffffff', 1.7, 1] };
  W.festPos = () => V(FEST.x, 5.6, FEST.z); W.fireworks = () => { fireT = 9; };
  const stepSeason = (dt, t) => {
    const k = D.seasons[S.season()].k, on = S.festOn();
    if (seasonNow !== k) { seasonNow = k; const g = M.geo(k === 'summer' ? 'tree' : 'tree_' + k); trees.concat(forest.children).forEach((m, i) => { m.geometry = k === 'spring' && i % 2 ? M.geo('tree') : g; }); const w = D.seasons[S.season()].icon; N.season(w); fest.geometry = M.geo('fest_' + k); const f = FALL[k]; fall.visible = !!f && !calm; if (f) fall.material.color.set(f[0]); }
    // 겨울 날씨: 함박눈과 갠 하늘이 몇 분마다 번갈아 옵니다. 눈이 올 때 더 두껍게 쌓입니다
    const fallNow = k !== 'winter' ? 1 : Math.max(0, Math.min(1, .5 + 1.6 * Math.sin(S.state.clock / 75 + 1))); fall.count = Math.round((k === 'winter' ? 340 : 130) * fallNow); M.snow.value += ((k === 'winter' ? .62 + .3 * fallNow : 0) - M.snow.value) * Math.min(1, dt * (M.snow.value < .05 && t < 3 ? 9 : .5)); W.snowing = k === 'winter' && fallNow > .3;
    const [c, e, l] = TONE[k], q = Math.min(1, dt * 1.2); lawnMat.color.lerp(cA.set(c), q); lawnMat.emissive.set('#ffffff'); lawnMat.emissiveIntensity = (W._em = (W._em || 0) + (e - (W._em || 0)) * q); sunDay.lerp(cA.set(l), q);
    if (on !== fest.visible) { fest.visible = on; if (on) W.burst(V(FEST.x, 2, FEST.z), 30); }
    const mx = W._mx || (W._mx = new T.Matrix4());
    if (fall.visible) { const [, sp, sc] = FALL[k]; flakes.slice(0, fall.count).forEach(([a, b, d, o], i) => { const y = 16 - ((b * 17 + t * sp) % 17), x = look.x + (((a * 52 - look.x + Math.sin(t * .6 + o) * 1.5) % 52) + 52) % 52 - 26, z = look.z + (((d * 46 - look.z + t * .5) % 46) + 46) % 46 - 23; mx.makeScale(sc, sc * (k === 'winter' ? 1 : .35), sc).setPosition(x, y, z); fall.setMatrixAt(i, mx); }); fall.instanceMatrix.needsUpdate = true; }
    if (fireT > 0) { fireT -= dt; fire.visible = fireT > 0; for (let i = 0; i < 240; i++) { const g = i / 40 | 0, u = ((9 - fireT) * .75 + g * .37) % 1.6, n = Math.floor((9 - fireT) * .75 + g * .37 - u) + g, s = u < .12 ? .01 : Math.max(.01, 1.3 * (1 - u / 1.6)), y = 1 - 2 * ((i % 40) + .5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.4, R = 4.6 * (1 - Math.exp(-u * 2.6)); mx.makeScale(s, s, s).setPosition(FEST.x - 9 + (g * 3.7 + n * 2) % 17 + Math.cos(a) * r * R, 9 + (g % 3) * 1.6 + y * R - u * u * 1.2, FEST.z + 1 - (g % 4) + Math.sin(a) * r * R); fire.setMatrixAt(i, mx); fire.setColorAt(i, cA.set(['#ffd02e', '#ff6b8f', '#7fe0ee', '#ffffff', '#ff9a3c', '#b48cf0'][g])); } fire.instanceMatrix.needsUpdate = true; if (fire.instanceColor) fire.instanceColor.needsUpdate = true; }
  };
  let chef, knife; const guests = new Map(), SEAT = [[-1.45, .95, 1.57], [-.45, .95, -1.57], [.45, .95, 1.57], [1.45, .95, -1.57]];
  W.guestTop = id => { const g = guests.get(id); return g ? V(g.m.position.x, g.m.position.y + 2, g.m.position.z) : null; };
  W.diverTop = i => { const a = actors[i]; return a && V(a.g.position.x, Math.max(0, a.g.position.y) + 2, a.g.position.z); };
  const stepGuests = (dt, t) => {
    const s = S.state, b = S.hoeBld(), o = b && W.cellPos('hoe', b.c, b.r); chef.visible = knife.visible = !!b;
    if (b) { const cut = s.guests.some(g => g.st === 'cut'), y = cut && !calm ? Math.abs(Math.sin(t * 11)) * .24 : 0; chef.position.set(o.x - .55, LAND_Y + .1, o.z - 1.35); chef.rotation.x = cut ? .12 + y * .3 : 0; knife.position.set(o.x - .45, LAND_Y + 1.12 + y, o.z - .95); if (cut && Math.random() < dt * 4) W.burst(V(o.x - .5, LAND_Y + 1.2, o.z - .7), 1, 1); }
    for (const g of s.guests) { let a = guests.get(g.id); if (!a) { a = { m: M.make('guest_' + g.v), p: null }; a.m.scale.setScalar(g.v === 3 ? .7 : .95); a.m.position.set(PIER.x, LAND_Y, 0); scene.add(a.m); guests.set(g.id, a); }
      if (!o) continue; const q = SEAT[g.seat], m = a.m, out = g.st === 'go', tx = out ? PIER.x : o.x + q[0], tz = out ? 0 : o.z + q[1], dx = tx - m.position.x, dz = tz - m.position.z, L = Math.hypot(dx, dz), sp = Math.max(2, L / Math.max(.25, g.t));
      if (L > .06 && (out || g.st === 'come' || L > .5)) { const k = Math.min(L, sp * dt); m.position.x += dx / L * k; m.position.z += dz / L * k; m.position.y = LAND_Y + Math.abs(Math.sin(t * 10 + g.id)) * .14; m.rotation.y = lerpA(m.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8)); }
      else if (!out) { m.position.set(o.x + q[0], LAND_Y + .12 + (g.st === 'eat' ? Math.abs(Math.sin(t * 6)) * .07 : 0), o.z + q[1]); m.rotation.y = lerpA(m.rotation.y, q[2], Math.min(1, dt * 6)); }
      if (g.st === 'eat' && !a.p) { a.p = M.make(g.k); a.p.scale.setScalar(.5); a.p.position.set(o.x + (g.seat < 2 ? -.95 : .95) + (g.seat % 2 ? .16 : -.16), LAND_Y + .5, o.z + .95); scene.add(a.p); } if (g.st === 'go' && a.p) { scene.remove(a.p); a.p = null; } }
    for (const [id, a] of guests) if (!s.guests.some(g => g.id === id)) { scene.remove(a.m); if (a.p) scene.remove(a.p); guests.delete(id); }
    for (const b of s.blds) if (b.k === 'tangerine') { const f = (blds.get(b.id) || {}).fruit; if (f) { const k = Math.max(.01, b.g || 0) * (b.g >= 1 && !calm ? 1 + Math.sin(t * 4 + b.id) * .025 : 1); f.visible = b.g > .15; f.scale.set(.75 + k * .25, k > .5 ? 1 : 1, .75 + k * .25); } }
  };
  const stepPigs = (dt, t) => { // 우리 안을 돌아다니는 흑돼지 세 마리
    const b = S.state.blds.find(x => x.k === 'pigs'); if (!b) return; const o = W.cellPos('pigs', b.c, b.r);
    for (let i = 0; i < 3; i++) { let p = pigs.get(i); if (!p) { p = { m: M.make('pig'), x: i * .7 - .5, z: .4, tx: 0, tz: .5, w: i }; p.m.scale.setScalar(i === 2 ? .68 : 1); p.m.userData.pick = { t: 'bld', id: b.id }; scene.add(p.m); pigs.set(i, p); }
      p.w -= dt; if (p.w < 0) { p.w = 2 + Math.random() * 4; p.tx = Math.random() * 2.3 - 1.15; p.tz = Math.random() * 1.5 - .25; } const dx = p.tx - p.x, dz = p.tz - p.z, L = Math.hypot(dx, dz); if (L > .08 && !calm) { p.x += dx / L * dt * .8; p.z += dz / L * dt * .8; p.m.rotation.y = lerpA(p.m.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 6)); } p.m.position.set(o.x + p.x, LAND_Y + .1 + (L > .08 && !calm ? Math.abs(Math.sin(t * 9 + i)) * .07 : 0), o.z + p.z); }
  };
  const look = V(0, 0, 5), goal = V(0, 0, 5); let dist = 46, distGoal = 46;
  const YAW0 = .42; let YAW = YAW0, yawGoal = YAW0, tour = 0, free = false, chase = -1, tilt = 0, watch = null;

  // 바당은 줄을 맞추지 않고 제각각 흩어져 놓입니다. 자리, 방향, 크기, 생김새, 심는 자리 배치가 바당마다 다릅니다 (첫 바당은 그대로)
  // 자리는 번호만으로 정해지므로 새 바당이 열려도 먼저 열린 바당은 움직이지 않습니다. 겹치면 먼저 열린 바당에서 밀려납니다
  const zr = (i, n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const zcache = [{ x: 0, z: 11.5 }], clampZ = (x, z) => [Math.max(-22.5, Math.min(22.5, x)), Math.max(11, z)];
  // 자리표는 저장마다 다릅니다: 예전에 연 바당(wf개)은 앞바다 줄 그대로, 그 뒤로는 섬을 둘러싼 자리(S.zoneSlot)
  let zwf = -1; const offFit = (x, z) => W.offshore(x, z, 6.6);
  W.zonePos = i => {
    const wf = S.state.wf || 0; if (wf !== zwf) { zwf = wf; zcache.length = 1; }
    for (let n = zcache.length; n <= i; n++) { const sl = S.zoneSlot(n, wf), m = sl.n; let x, z, col, fit;
      if (m !== undefined) { const row = Math.floor(m / 3); col = [0, -1, 1][m % 3]; fit = clampZ; [x, z] = clampZ(col * 13.4 + (row ? (zr(row, 5) - .5) * 7 : 0) + (zr(m, 1) - .5) * 5.2, 11.5 + row * 9.4 + (zr(m, 2) - .5) * 4.2); }
      else { col = sl.x < 0 ? -1 : 1; fit = offFit; [x, z] = offFit(sl.x + (zr(n, 1) - .5) * 2.4, sl.z + (zr(n, 2) - .5) * 2.4); }
      for (let k = 0; k < 10; k++) for (let j = 0; j < n; j++) { const q = zcache[j], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx / 11.7, dz / 9.2); if (d >= 1) continue; [x, z] = d < 1e-3 ? fit(x + 11.7 * (col || 1), z) : fit(q.x + dx / d, q.z + dz / d); }
      zcache.push({ x, z }); }
    return { x: zcache[i].x, z: zcache[i].z };
  };
  const KINDS = [1, 3, 2, 4, 1, 3, 4, 2, 3, 1, 4, 2]; W.zoneKind = i => i ? KINDS[(i - 1) % 12] : 0; // 0 반듯하게, 1 둥글게, 2 비스듬히, 3 조약돌, 4 물결
  const zturn = (i, x, z) => { if (!i) return [x, z]; const a = (zr(i, 3) - .5) * [0, .8, .4, .7, .4][W.zoneKind(i)], c = Math.cos(a), s = Math.sin(a), k = .9 + zr(i, 4) * .1; return [(x * c - z * s) * k, (x * s + z * c) * k]; }; // 바당마다 조금씩 돌리고 크기도 다르게
  const PLOTS = [
    p => [(p % 3 - 1) * 3.3, (Math.floor(p / 3) - .5) * 3.5],
    p => { const a = p / 6 * 6.2832; return [Math.cos(a) * 3.8, Math.sin(a) * 2.9]; },
    p => [(p % 3 - 1) * 3.3 + (p < 3 ? -.6 : .6), (p < 3 ? -1 : 1) * 1.8],
    p => [[-3.3, 0, 3.3, -1.65, 1.65, 0][p], [-2.5, -2.5, -2.5, .35, .35, 2.9][p]],
    p => [(p % 3 - 1) * 3.3, (Math.floor(p / 3) - .5) * 3.4 + (p % 3 === 1 ? -.55 : .45)],
  ];
  W.plotPos = (zi, pi) => { const z = W.zonePos(zi), o = PLOTS[W.zoneKind(zi)](pi % 6), [x, d] = zturn(zi, o[0], o[1]); return V(z.x + x, BED + .1, z.z + d); };
  // 바당 가장자리: 가운데에서 a 방향으로 본 테두리의 [x, z] (k배)
  W.zoneEdge = (i, a, k) => { const v = W.zoneKind(i), c = Math.cos(a), s = Math.sin(a), sup = n => Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n); let x, z;
    if (v === 1) { x = 5.45 * c; z = 4.3 * s; } else if (v === 2) { const r = sup(3); z = 4.1 * r * s; x = 5.05 * r * c + z * .3; } else if (v === 3) { x = (5.45 - 1.55 * s) * c; z = 4.3 * s; }
    else if (v === 4) { const r = sup(3.2); x = 5.5 * r * c; z = 3.95 * r * s + .45 - (.5 + .5 * Math.cos(x / 3.3 * Math.PI)); } else { const r = sup(4.5); x = 5.9 * r * c; z = 4.5 * r * s; } const e = zturn(i, x, z); return [e[0] * (k || 1), e[1] * (k || 1)]; };
  W.cellPos = (k, c, r) => { const w = S.width(k); return V((c - S.COLS / 2 + w / 2) * CELL, LAND_Y, ROW0 - (r + w / 2) * CELL); };
  W.places = [['한라산', D.isle.halla[0], 15, D.isle.halla[1]], ['성산일출봉', D.isle.ilchul[0], 8, D.isle.ilchul[1]], ['우도', D.isle.udo[0], 7.5, D.isle.udo[1]]];
  const PIER = V(-9.5, .2, 1.7);

  // --- 해안선 ---
  const coast = () => D.coast; // 실제 제주 윤곽 (js/data.js)
  const shapeOf = (pts, grow) => { const s = new T.Shape(); (grow ? D.poly.grow(pts, grow) : pts).forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); s.closePath(); return s; };
  // 모래사장 가장자리에서 m만큼 떨어진 바다로 밀어냅니다. 돌고래와 거북이가 뭍에 오르지 않게 해요
  W.beach = (x, z) => D.poly.near(D.sand, x, z); // [모래까지 거리(안쪽은 음수), 가장 가까운 가장자리 점 x, z]
  W.grass = (x, z) => D.poly.near(D.coast, x, z)[0] < 0; // 풀밭 위인지(모래밭과 바다는 false)
  // 그 자리에서 바다 쪽을 보는 방향: 뭍에서는 가장 가까운 바닷가 쪽, 바다에서는 섬에서 멀어지는 쪽
  W.seaward = (x, z) => { const [d, nx, nz] = W.beach(x, z), s = d < 0 ? 1 : -1, dx = (nx - x) * s, dz = (nz - z) * s; return Math.hypot(dx, dz) > .5 ? Math.atan2(dx, dz) : Math.atan2(x - 40, z + 36); };
  W.offshore = (x, z, m) => { const [d, nx, nz] = W.beach(x, z); if (d < m) { const l = Math.abs(d) || 1e-6, s = (d < 0 ? -1 : 1) * m / l; x = nx + (x - nx) * s; z = nz + (z - nz) * s; } for (const [a, b, r] of ROCKS) { const l = Math.hypot(x - a, z - b); if (l < r + 1) { const k = (r + 1) / (l || 1e-6); x = a + (x - a) * k; z = b + (z - b) * k; } } return [x, z]; }; /* 모래에서 m만큼, 둘레의 작은 섬에서도 한 칸 떨어진 바다 위로 밀어냅니다 */
  const slab = (grow, h, top, color) => { const g = new T.ExtrudeGeometry(shapeOf(coast(), grow), { depth: h, bevelEnabled: true, bevelSize: .35, bevelThickness: .25, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: .95 })); m.position.y = top - h - .25; m.receiveShadow = true; return m; };

  const lawn = () => { // 잔디: 칸이 은은하게 보이는 결 + 풀 얼룩
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#7db548'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#87bf50';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64);
    for (let i = 0; i < 420; i++) { const a = M.R(6, 506), b = M.R(10, 500); x.strokeStyle = i % 3 ? '#6aa33d' : '#9fd065'; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - 5, b - 6); x.lineTo(a, b); x.lineTo(a + 5, b - 7); x.stroke(); }
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff6d8' : '#ffd84a'; x.beginPath(); x.arc(M.R(6, 506), M.R(6, 506), 4, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 16, 1 / 16); t.offset.set(0, 1 / 16); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  const MASK = [-75, 200, -96, 216]; let shoal = null; // 물 마스크가 덮는 범위: x 시작, 너비, z 시작, 깊이
  const paintMask = () => { // R: 열린 바당, G: 섬 가까이(거품·얕은 물)
    const c = maskCv.getContext('2d'), w = maskCv.width, h = maskCv.height, sx = x => (x - MASK[0]) / MASK[1] * w, sz = z => (z - MASK[2]) / MASK[3] * h;
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgb(0,255,0)'; c.filter = 'blur(9px)'; c.beginPath(); (shoal || (shoal = D.poly.grow(coast(), 2.2))).forEach(([x, z], i) => i ? c.lineTo(sx(x), sz(z)) : c.moveTo(sx(x), sz(z))); c.fill();
    for (const [x, z, r] of D.isle.islets) { c.beginPath(); c.ellipse(sx(x), sz(z), r / MASK[1] * w, r / MASK[3] * h, 0, 0, 7); c.fill(); }
    c.filter = 'blur(5px)'; c.fillStyle = 'rgb(255,0,0)'; S.state.zones.forEach((_, i) => { const p = W.zonePos(i); if (!i) { c.fillRect(sx(p.x - 6), sz(p.z - 4.6), sx(12) - sx(0), sz(9.2) - sz(0)); return; } c.beginPath(); for (let n = 0; n < 28; n++) { const [x, z] = W.zoneEdge(i, n / 28 * 6.2832, 1.07); n ? c.lineTo(sx(p.x + x), sz(p.z + z)) : c.moveTo(sx(p.x + x), sz(p.z + z)); } c.fill(); }); c.filter = 'none'; maskTx.needsUpdate = true;
  };

  W.init = canvas => {
    ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; /* 그림자는 두 화면에 한 번만 다시 그립니다 */
    ren.toneMapping = T.NoToneMapping;
    scene = new T.Scene(); scene.background = new T.Color('#0e7f9d'); scene.fog = new T.Fog('#0e7f9d', 95, 190);
    cam = new T.PerspectiveCamera(30, 1, 1, 260);
    sun = M.lights(scene); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;

    // 섬
    scene.add(slab(3.2, 2.4, .12, '#ecd49a'), slab(.6, 1.6, .42, '#57545a')); const top = slab(0, 1.4, LAND_Y, '#ffffff'); top.material.map = lawn(); scene.add(top);
    // 하도리 앞바다에서 섬을 바라본 방향: 왼쪽(동쪽) 끝에 성산일출봉과 우도, 오른쪽(서쪽)으로 섬이 길게 뻗고 그 가운데에 한라산
    const put = (k, x, y, z, s, r) => { const m = M.make(k); m.position.set(x, y, z); m.scale.setScalar(s || 1); m.rotation.y = r || 0; scene.add(m); return m; };
    const IS = D.isle; put('hallasan', IS.halla[0], .5, IS.halla[1], IS.halla[2]).scale.y = IS.halla[2] * 1.3; IS.oreum.forEach(([x, z, s]) => put('oreum', x, .5, z, s));
    put('ilchulbong', IS.ilchul[0], 0, IS.ilchul[1], 1, .4); put('udo', IS.udo[0], 0, IS.udo[1], 1, .5);
    W.rotors = IS.mills.map(([x, z, s], i) => { put('mill', x, LAND_Y - .1, z, s, .35); const r = put('rotor', x + .26 * s, 11 * s + LAND_Y - .1, z + .8 * s, s, .35); r.userData.o = i; return r; }); // 행원 바닷가의 풍력발전기
    N.paths(coast());
    for (let i = 0; i < 41; i++) { const m = M.make('rock'), p = coast()[i]; if (Math.abs(p[0] - PIER.x) < 1.6) continue; m.position.set(p[0] * 1.08, -.1, (p[1] + 18) * 1.08 - 18 + M.R(-.3, .5)); m.rotation.y = i; m.scale.setScalar(M.R(.6, 1.5)); scene.add(m); } /* 마을 앞 바닷가의 갯바위 */
    { const at = D.poly.spaced(D.poly.grow(coast(), 1.9), 6.5).filter(([x, z]) => !(Math.abs(x) < 25 && z > 0)), rk = new T.InstancedMesh(M.geo('rock'), M.mat, at.length), o = new T.Object3D(); rk.castShadow = rk.receiveShadow = true; rk.frustumCulled = false; /* 섬 둘레의 갯바위는 한 번에 그립니다 */
      at.forEach(([x, z], i) => { o.position.set(x + M.R(-.4, .4), -.1, z + M.R(-.4, .4)); o.rotation.y = i * 1.7; o.scale.setScalar(M.R(.6, 1.5)); o.updateMatrix(); rk.setMatrixAt(i, o.matrix); }); scene.add(rk); }
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, m = M.make(i % 5 ? 'tree' : 'palm'); let n = 0; do m.position.set(s * M.R(8, 14.8), LAND_Y, M.R(-36, -30)); while (!N.clear(m.position.x, m.position.z, 2) && n++ < 20); if (i % 5) trees.push(m); m.rotation.y = i; m.scale.setScalar(M.R(.9, 1.5)); scene.add(m); hill.push(m); }
    forest = new T.Group(); scene.add(forest);
    lawnMat = top.material; M.snowy(lawnMat, 1); 
    fest = M.make('fest_spring'); fest.position.copy(FEST); fest.rotation.y = .42; fest.visible = false; fest.userData.pick = { t: 'season' }; scene.add(fest);
    fall = new T.InstancedMesh(new T.IcosahedronGeometry(.1, 0), new T.MeshBasicMaterial({ color: '#fff' }), 340); fall.frustumCulled = false; fall.visible = false; scene.add(fall); for (let i = 0; i < 340; i++) flakes.push([Math.random(), Math.random(), Math.random(), Math.random() * 6]);
    fire = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 0), new T.MeshBasicMaterial(), 240); fire.frustumCulled = false; fire.visible = false; scene.add(fire);
    const pier = M.make('pier'); pier.position.copy(PIER); scene.add(pier);
    W.boats = [0, 1].map(i => { const b = M.make('boat'); b.position.set(PIER.x + (i ? 2.3 : -2.2), 0, PIER.z + 3.2 - i * .5); b.rotation.y = i ? .15 : -.1; b.userData.pick = { t: 'orders' }; scene.add(b); return b; }); pier.userData.pick = { t: 'orders' }; W.boats.push(pier);

    // 바다
    bed = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: '#1b8f9d', roughness: 1 })); bed.rotation.x = -Math.PI / 2; bed.position.y = -2.6; scene.add(bed);
    bedMat = new T.MeshStandardMaterial({ color: '#e8cf94', roughness: 1 }); padMat = new T.MeshStandardMaterial({ color: '#a58f68', roughness: 1 });
    maskCv = document.createElement('canvas'); maskCv.width = 800; maskCv.height = 512; maskTx = new T.CanvasTexture(maskCv); maskTx.flipY = false;
    water = new T.Mesh(new T.PlaneGeometry(600, 600), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { night: { value: 0 }, dusk: { value: 0 }, t: M.time, h: { value: .3 }, mask: { value: maskTx }, box: { value: new T.Vector4(...MASK) }, fogC: { value: scene.background } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float t,h,night,dusk;uniform sampler2D mask;uniform vec3 fogC;uniform vec4 box;
vec2 r2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+.45*sin(t*.7+6.28*r2(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
void main(){vec2 uv=vec2((w.x-box.x)/box.y,(w.z-box.z)/box.w);vec4 m=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?vec4(0.):texture2D(mask,uv);
float open=m.r,near=smoothstep(.02,.75,m.g);vec2 p=w.xz+vec2(sin(w.z*.6+t*.5),cos(w.x*.5+t*.4))*.25;
float c=vor(p*.42),line=1.-smoothstep(.03,.11,c);
vec3 deep=mix(vec3(.13,.36,.42),vec3(.03,.45,.60),h),shal=mix(vec3(.38,.62,.60),vec3(.16,.80,.80),h);
vec3 col=mix(deep,shal,clamp(open*.85+near*.9,0.,1.));float a=mix(.93,mix(.40,.16,h),max(open,near*.8));
float l=line*mix(.10,.26,max(open,near));col=mix(col,vec3(1.),l);a=max(a,l);
float e=m.g+.03*sin(t*1.1+w.x*.7)+.02*sin(w.x*2.3+t);float foam=smoothstep(.60,.64,e)*(1.-smoothstep(.70,.86,e))+.55*smoothstep(.40,.42,e+.03*sin(t*.8))*(1.-smoothstep(.43,.46,e+.03*sin(t*.8)));
col=mix(col,vec3(1.),clamp(foam,0.,1.));a=max(a,foam*.9);
float f=smoothstep(95.,190.,distance(cameraPosition,w));col=mix(col,mix(col*vec3(1.1,.7,.9),vec3(.93,.47,.40),.52)+line*vec3(.28,.17,.04),dusk*.9);col=mix(col,col*vec3(.3,.4,.62)+vec3(.0,.015,.06)+line*vec3(.05,.07,.12),night);gl_FragColor=vec4(mix(col,pow(fogC,vec3(.4545)),f),mix(a,1.,f));
}` })); water.rotation.x = -Math.PI / 2; water.renderOrder = 5; water.position.x = bed.position.x = 25; scene.add(water); /* 섬이 오른쪽으로 길어서 바다도 그쪽으로 옮깁니다 */

    // 파티클
    const bg = new T.SphereGeometry(.09, 8, 6), bm = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .85 });
    for (let i = 0; i < 70; i++) { const m = new T.Mesh(bg, bm); m.visible = false; m.renderOrder = 7; m.userData = { life: 0, v: V(0, 0, 0) }; scene.add(m); parts.push(m); }
    ghost = new T.Mesh(new T.BoxGeometry(1, .1, 1), new T.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: .6 })); ghost.visible = false; scene.add(ghost);
    [[-12.2, -2.15, .15], [-6.9, -2.4, -.15]].forEach(([x, z, r]) => put('harubang', x, LAND_Y, z, 1.45, r)); // 마을 어귀를 지키는 돌하르방
    put('bangsatap', -17.4, LAND_Y, -3, 1); put('shrine', -19.6, LAND_Y, -20.5, .9, .5); N.init(scene, sun); ISLE.init(scene, W.burst);
    chef = M.make('chef'); knife = M.make('knife'); chef.visible = knife.visible = false; scene.add(chef, knife);
    W.rebuild(); addEventListener('resize', W.resize); W.resize();
  };
  let mini = false, fine = 1, shadowTick = false, sumDt = 0, bad = 0; // fine: 느릴 때 낮추는 해상도 배율(1 → .8 → .66 → .5)
  W.resize = () => {
    const w = innerWidth, h = innerHeight; { const dpr = devicePixelRatio || 1; ren.setPixelRatio(Math.max(Math.min(dpr, .75), Math.min(dpr, mini ? 1 : 2) * fine)); } ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (!W._sized) { W._sized = 1; dist = distGoal = w < h ? 64 : 50; look.set(w < h ? 0 : .5, 0, w < h ? 7.5 : 7); goal.copy(look); }
  };
  W.burst = (p, n, up) => { for (const m of parts) { if (n <= 0) break; if (m.visible) continue; n--; m.visible = true; m.position.copy(p).add(V(Math.random() * .9 - .45, 0, Math.random() * .9 - .45)); m.userData.life = m.userData.max = .7 + Math.random() * .6; m.userData.v.set(Math.random() * 2 - 1, up || 1.6 + Math.random(), Math.random() * 2 - 1); } };

  // --- 상태 → 장면 ---
  // 바당마다 똑같이 놓이는 자리 바닥과 둘레 꾸밈은 종류별로 한 번에 그립니다(바당이 많아도 그리기 횟수가 늘지 않게)
  const pools = {}, dm = new T.Object3D();
  const slot = (key, geo, mat) => { const L = pools[key] || (pools[key] = []); let P = L[L.length - 1]; if (!P || P.n >= 600) { const im = new T.InstancedMesh(geo, mat, 600); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; scene.add(im); L.push(P = { im, n: 0 }); } P.im.count = ++P.n; return [P.im, P.n - 1]; };
  const putAt = (im, i, x, y, z, ry, s) => { dm.position.set(x, y, z); dm.rotation.set(0, ry, 0); dm.scale.setScalar(Math.max(1e-4, s)); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); im.instanceMatrix.needsUpdate = true; };
  const dropPools = () => { for (const k in pools) { for (const P of pools[k]) { scene.remove(P.im); P.im.dispose(); } delete pools[k]; } };
  const makeZone = i => {
    const g = new T.Group(), c = W.zonePos(i); g.position.set(c.x, 0, c.z); scene.add(g);
    const s = new T.Shape(), w = 5.4, d = 4, r = 1.4, kind = W.zoneKind(i); if (kind) for (let n = 0; n <= 56; n++) { const [x, z] = W.zoneEdge(i, n / 56 * 6.2832, .93); n ? s.lineTo(x, -z) : s.moveTo(x, -z); } else s.moveTo(-w + r, -d); if (!kind) { s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); }
    const bg = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: true, bevelSize: .5, bevelThickness: .25, bevelSegments: 2, curveSegments: 6 }); bg.rotateX(-Math.PI / 2); const b = new T.Mesh(bg, bedMat); b.position.y = BED - 1.25; b.receiveShadow = true; g.add(b);
    const o = { g, plots: [], eco: [], reef: 0, buoys: [] };
    for (let p = 0; p < 6; p++) { const q = W.plotPos(i, p), [im, n] = slot('pad', M.geo('pad'), padMat); putAt(im, n, q.x, BED, q.z, p, 1); o.plots.push({ k: null, m: null }); }
    const bu = new T.InstancedMesh(M.lod('buoy'), M.mat, 26), mx = new T.Matrix4(); bu.renderOrder = 6; g.add(bu); o.buoys.push(bu);
    for (let n = 0; n < 26; n++) { const a = n / 26 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), q = Math.max(Math.abs(x), Math.abs(z)), k = n % 2 ? .6 : 1; const e = kind ? W.zoneEdge(i, a, 1.04) : [x / q * 5.95, z / q * 4.5]; bu.setMatrixAt(n, mx.makeScale(k, k, k).setPosition(e[0], 0, e[1])); } bu.computeBoundingSphere(); /* 화면 밖 바당의 부표는 그리지 않습니다 */
    const kinds = ['grass', 'rock', 'grass', 'coral', 'coral2', 'grass'];
    for (let n = 0; n < 24; n++) { const kd = kinds[n % 6], top = n % 3, sd = n % 2 ? 1 : -1; let x, z; if (kind) { const e = W.zoneEdge(i, n / 24 * 6.2832 + M.R(-.1, .1), M.R(.8, .9)); x = e[0]; z = e[1]; } else if (top) { x = M.R(-5.2, 5.2); z = sd * M.R(3.5, 3.95); } else { x = sd * M.R(4.9, 5.4); z = M.R(-3.4, 3.4); } const geo = M.lod(kd), [im, k] = slot('eco_' + kd, geo, M.matOf(geo)), e = { im, i: k, x: c.x + x, z: c.z + z, ry: n, at: n % 6 === 1 ? 0 : .2 + (n / 24) * .7, s: M.R(.55, 1), c: 0 }; putAt(im, k, e.x, BED, e.z, e.ry, 0); o.eco.push(e); }
    return o;
  };
  W.rebuild = () => {
    zones.forEach(z => scene.remove(z.g)); zones = []; dropPools(); blds.forEach(b => scene.remove(b)); blds.clear(); trash.forEach(b => scene.remove(b)); trash.clear(); actors.forEach(a => scene.remove(a.g, a.f)); actors = []; W.sync(); };
  W.sync = () => {
    const s = S.state; let z = zones.length;
    while (zones.length < s.zones.length) zones.push(makeZone(zones.length));
    if (z !== zones.length) paintMask();
    while (actors.length < s.divers.length) { const g = new T.Group(), b = M.make('diver'), f = M.make('taewak'); g.add(b); const a = actors.length; b.userData.pick = { t: 'diver', i: a }; g.position.copy(home(a)); f.position.copy(g.position); scene.add(g, f); actors.push({ g, b, f, i: a, yaw: 0, whistled: true }); }
    for (const b of s.blds) { let m = blds.get(b.id); if (!m) { m = M.make(b.k === 'tangerine' ? 'gyul_tree' : b.k); if (b.k === 'tangerine') { m.fruit = M.make('gyul_fruit'); m.add(m.fruit); } m.userData.pick = { t: 'bld', id: b.id }; m.userData.pop = 0; scene.add(m); blds.set(b.id, m); } m.position.copy(W.cellPos(b.k, b.c, b.r)); if (b.k === 'bulteok') { const g = Math.min(D.guild.length - 1, s.guild || 0), u = m.userData; u.guild = u.guild || []; while (u.guild.length > g) m.remove(u.guild.pop()); while (u.guild.length < g) { const q = M.make('guild_' + (u.guild.length + 1)); m.add(q); u.guild.push(q); } } /* 해녀회 단계만큼 불턱 옆에 새 모습이 붙습니다 */ }
    for (const [id, m] of blds) if (!s.blds.some(b => b.id === id)) { scene.remove(m); blds.delete(id); }
    for (const t of s.trash) if (!trash.has(t.id)) { const m = M.make(['bottle', 'net', 'crate'][t.v]), rows = S.rows(); m.position.set(-17 + t.a * 34, 0, 6.5 + t.b * (rows * 9.4 - 1)); m.scale.setScalar(1.1); m.renderOrder = 6; m.userData.pick = { t: 'trash', id: t.id }; scene.add(m); trash.set(t.id, m); }
    for (const [id, m] of trash) if (!s.trash.some(b => b.id === id)) { W.burst(m.position, 7); scene.remove(m); trash.delete(id); }
    { const end = ROW0 - (S.BACK + (s.back || 0)) * CELL; for (const m of hill) m.visible = !(s.back > 0 && m.position.z > end - .8); } // 뒷마을 터를 넓히면 그 자리의 나무를 비웁니다
    if (forest.userData.r !== s.landRows) { forest.userData.r = s.landRows; forest.clear(); let n = 0; for (let r = s.landRows; r < S.MAXROWS + 3; r++) for (let c = 0; c < 8; c++) { const m = M.make('tree'), j = Math.sin(r * 91 + c * 37); m.position.set(-13 + c * 3.7 + j, LAND_Y, ROW0 - 1 - r * 2 + j * .5); m.rotation.y = n++; m.userData.s = 1.1 + j * .3; forest.add(m); } seasonNow = ''; }
    { const g = S.nature(); forest.children.forEach((m, i) => { const late = i * 7 % 10 / 10; m.scale.setScalar(m.userData.s * (.42 + .68 * Math.max(0, Math.min(1, g * 1.5 - late * .5)))); }); } // 어린나무가 마을과 함께 큰 나무로
  };
  const home = i => { if (S.festOn()) { const a = i * .8 + .3, r = i % 2 ? 4.1 : 4.7; return V(FEST.x + Math.cos(a) * r, LAND_Y, FEST.z + Math.sin(a) * r); } const b = S.state.blds.find(x => x.k === 'bulteok'), p = W.cellPos('bulteok', b.c, b.r), a = .5 + i * .75; return V(p.x + Math.cos(a) * 2.35, LAND_Y, p.z + Math.sin(a) * 2.35); };

  // --- 움직임 ---
  const lerpA = (a, b, k) => { let d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return a + d * k; };
  const groundZ = z => z < 1.4 ? LAND_Y : z < 4 ? LAND_Y - (z - 1.4) / 2.6 * (LAND_Y + .35) : -.35;
  // 섬 둘레 길목: 옆·뒤 바당을 오갈 때 섬과 바위를 가로지르지 않고 이 길을 따라 돕니다
  const ROCKS = D.isle.islets;
  const openSea = (x, z, m) => W.beach(x, z)[0] > m && ROCKS.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + m); W.openSea = (x, z, m) => openSea(x, z, m);
  // 길목은 모래밭에서 3.4 떨어져 섬을 한 바퀴 도는 점들(간격 4)입니다. 바위섬에 걸리는 구간은 그 바위섬의 바다 쪽으로 둥글게 돌아갑니다
  let lane = null; const STEP = 4, lanes = () => { if (lane) return lane; let L = D.poly.spaced(D.poly.grow(D.sand, 3.4), STEP);
    for (const [a, b, r] of ROCKS) { const R = r + 3.4, inn = L.map(([x, z]) => Math.hypot(x - a, z - b) < R), n = L.length; if (!inn.some(v => v) || inn.every(v => v)) continue;
      let s = 0; while (!(inn[s] && !inn[(s + n - 1) % n])) s++; let e = s; while (inn[(e + 1) % n]) e = (e + 1) % n; /* s부터 e까지가 바위섬에 걸린 구간 */
      const p0 = L[(s + n - 1) % n], p1 = L[(e + 1) % n], a0 = Math.atan2(p0[1] - b, p0[0] - a); let da = Math.atan2(p1[1] - b, p1[0] - a) - a0; da -= Math.round(da / 6.2832) * 6.2832;
      const alt = da > 0 ? da - 6.2832 : da + 6.2832, out = d => W.beach(a + Math.cos(a0 + d / 2) * R, b + Math.sin(a0 + d / 2) * R)[0], d = out(da) >= out(alt) ? da : alt, m = Math.max(1, Math.round(Math.abs(d) * R / STEP));
      const keep = []; for (let k = (e + 1) % n; k !== s; k = (k + 1) % n) keep.push(L[k]); for (let k = 1; k <= m; k++) { const t = a0 + d * k / (m + 1); keep.push([a + Math.cos(t) * R, b + Math.sin(t) * R]); } L = keep; }
    return lane = L; };
  const laneAt = k => { const L = lanes(); return L[((k % L.length) + L.length) % L.length]; }, laneOf = (x, z) => { const L = lanes(); let b = 0, bd = 1e9; for (let i = 0; i < L.length; i++) { const d = (L[i][0] - x) * (L[i][0] - x) + (L[i][1] - z) * (L[i][1] - z); if (d < bd) { bd = d; b = i; } } return b; };
  W.lane = () => lanes().map(q => q.slice()); W.diverAt = i => { const a = actors[i]; return a ? [a.g.position.x, a.g.position.z] : null; }; // 점검용
  // 곧은 길이 산(한라산, 오름)이나 바위섬을 지나면 500을, 마을 한가운데를 가로지르면 30을 돌려줍니다(길을 고를 때 그만큼 먼 길로 칩니다)
  const HILLS = [[D.isle.halla[0], D.isle.halla[1], 30 * D.isle.halla[2] + 1], ...D.isle.oreum.map(([x, z, s]) => [x, z, 5 * s + 1])];
  const blocked = (ax, az, bx, bz, town) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); let pen = 0; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; for (const [hx, hz, hr] of HILLS) if (Math.hypot(x - hx, z - hz) < hr) return 500; for (const [rx, rz, rr] of ROCKS) if (Math.hypot(x - rx, z - rz) < rr + 1.5) return 500; if (town && Math.abs(x) < 15 && z < -2 && z > -27) pen = 30; } return pen; };
  const gapOf = (i, j) => { const K = lanes().length, f = ((j - i) % K + K) % K; return Math.min(f, K - f); }, dirOf = (i, j) => { const K = lanes().length, f = ((j - i) % K + K) % K; return f <= K - f ? 1 : -1; };
  // 뭍에 있는 v가 바다로 들어설(바다에서 나올) 길목: 걸을 거리와 헤엄칠 거리를 더해 가장 가까운 곳. v가 바다에 있으면 가장 가까운 길목
  const enter = (v, other) => { if (W.beach(v.x, v.z)[0] > 0) return laneOf(v.x, v.z); const L = lanes(); let b = 0, bc = 1e9; for (let k = 0; k < L.length; k++) { let c = Math.hypot(L[k][0] - v.x, L[k][1] - v.z) + gapOf(k, other) * STEP; if (c >= bc) continue; c += blocked(v.x, v.z, L[k][0], L[k][1]); if (c < bc) { bc = c; b = k; } } return b; };
  // 바다에서 바다로 갈 때의 지름길: 길목 k에서 곧장 건너갈(뭍을 걸어서 가로지를) 길목. 섬 동쪽 끝은 뭍이 좁아서, 한 바퀴 도는 것보다 가로지르는 편이 훨씬 가깝습니다. 지름길이 없으면 null
  const hopFrom = (k, end) => { const L = lanes(), round = gapOf(k, end) * STEP; if (round < 60) return null; let b = null, bc = round * .8; for (let j = 0; j < L.length; j++) { if (gapOf(j, k) < 3) continue; let c = Math.hypot(L[j][0] - L[k][0], L[j][1] - L[k][1]) + gapOf(j, end) * STEP; if (c >= bc) continue; c += blocked(L[k][0], L[k][1], L[j][0], L[j][1], 1); if (c < bc) { bc = c; b = j; } } return b; };
  W.enter = (x, z, k) => enter({ x, z }, k); W.hop = hopFrom; // 점검용
  const clearTo = (p, q, h) => { const dx = q.x - p.x, dz = q.z - p.z, n = Math.max(2, Math.ceil(Math.hypot(dx, dz) / 1.5)); for (let i = 1; i < n; i++) { const x = p.x + dx * i / n, z = p.z + dz * i / n; if (Math.hypot(x - h.x, z - h.z) < 11) continue; if (!openSea(x, z, 1.2)) return false; } return true; };
  // p에서 q로 갈 때 지금 향할 곳과 남은 길이. 곧장 갈 수 있으면 곧장 가고, 아니면 섬 둘레 길목을 따라 돕니다. 뭍이 좁은 곳에서는 걸어서 가로질러 건너편 바닷가로 나갑니다
  // 한 번 정한 길(곧장 / 길목 방향)은 그 목적지에 닿을 때까지 바꾸지 않습니다. 매 화면마다 다시 고르면 바닷가에서 두 길 사이를 오가며 제자리에서 떨립니다
  const via = (a, p, q, h) => { const L = Math.hypot(q.x - p.x, q.z - p.z), key = Math.round(q.x * 2) + ',' + Math.round(q.z * 2); let n = a.nav; if (!n || n.key !== key) n = a.nav = { key, direct: false, k: null, dir: 0, end: 0, hop: null, t: 0 };
    if (!n.direct && --n.t < 0) { n.t = 5; if (clearTo(p, q, h)) n.direct = true; } if (n.direct) return [q.x, q.z, L]; /* 곧장 갈 수 있는지는 여섯 화면에 한 번만 살핍니다 */
    if (n.k === null) { n.k = enter(p, laneOf(q.x, q.z)); n.end = enter(q, n.k); if (W.beach(p.x, p.z)[0] > 0 && W.beach(q.x, q.z)[0] > 0) n.hop = hopFrom(n.k, n.end); n.dir = dirOf(n.hop === null ? n.k : n.hop, n.end); }
    let w = laneAt(n.k), d = Math.hypot(p.x - w[0], p.z - w[1]); if (d < 1.5) { if (n.hop !== null) { n.k = n.hop; n.hop = null; } else if (!gapOf(n.k, n.end)) { n.direct = true; return [q.x, q.z, L]; } else n.k += n.dir; w = laneAt(n.k); d = Math.hypot(p.x - w[0], p.z - w[1]); } // 목적지 쪽 길목에 닿으면 거기서부터는 곧장
    const x = n.hop === null ? null : laneAt(n.hop), rest = x ? Math.hypot(x[0] - w[0], x[1] - w[1]) + gapOf(n.hop, n.end) * STEP : gapOf(n.k, n.end) * STEP;
    return [w[0], w[1], Math.max(L, rest + d + 8)]; };
  const groundD = d => d < -3 ? LAND_Y : d < -.4 ? LAND_Y - (d + 3) / 2.6 * (LAND_Y + .35) : -.35; // 모래밭 가장자리에서 d만큼 나간 곳의 바닥 높이
  const stepActor = (a, dt, t) => {
    const d = S.state.divers[a.i], sk = (d && d.skin) || 'basic'; if (a.skin !== sk) { if (a.skin) W.burst(V(a.g.position.x, a.g.position.y + .6, a.g.position.z), 14); a.skin = sk; a.b.geometry = M.geo('diver_' + sk); a.f.geometry = M.geo('taewak_' + sk); }
    if (ISLE.step(a, d, home(a.i), dt, t)) return; const j = d && d.job, p = a.g.position; let tgt, under = 0;
    const hm = home(a.i); if (j) { tgt = W.plotPos(j.zi, j.pi); } else tgt = hm; const front = v => Math.abs(v.x) < 30 && (v.z > -4 || Math.hypot(v.x - hm.x, v.z - hm.z) < 12), far = !(front(p) && front(tgt)), to = far ? via(a, p, tgt, hm) : (a.nav = null, [tgt.x, tgt.z, Math.hypot(tgt.x - p.x, tgt.z - p.z)]); /* 앞바다와 불턱 둘레 안에서는 예전처럼 곧장 오갑니다 */
    if (j) { const q = j.t / j.dur; under = q > .4 && q < .86 && to[2] < 14 ? 1 : 0; if (q < .86) a.whistled = false; else if (!a.whistled) { a.whistled = true; W.onSurface && W.onSurface(p); } a.sp = Math.min(far ? 24 : 1e9, Math.max(4, to[2] / Math.max(.15, (.4 - q) * j.dur))); } /* 섬을 돌아갈 때는 너무 빨리 튀지 않게 */
    else a.sp = far ? 9 : 5;
    const dx = to[0] - p.x, dz = to[1] - p.z, L0 = Math.hypot(dx, dz), L = far && (to[0] !== tgt.x || to[1] !== tgt.z) ? Math.max(L0, 1) : L0, mv = Math.min(L0, a.sp * dt), sd = far ? W.beach(p.x, p.z)[0] : 0, sea = far ? sd > -1 : p.z > 3.4, ground = far ? () => groundD(sd) : groundZ;
    if (L0 > .02) { p.x += dx / L0 * mv; p.z += dz / L0 * mv; if (L > .25) a.yaw = lerpA(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 9)); }
    else if (!sea) { const b = S.festOn() ? FEST : W.cellPos('bulteok', ...(b0 => [b0.c, b0.r])(S.state.blds.find(x => x.k === 'bulteok'))); a.yaw = lerpA(a.yaw, Math.atan2(b.x - p.x, b.z - p.z), dt * 4); }
    const moving = L > .25, by = under ? BED + .55 : ground(p.z) - (sea && !moving ? .25 : 0); p.y += (by - p.y) * Math.min(1, dt * (under ? 3.2 : 5));
    if (!sea && moving) p.y = ground(p.z) + Math.abs(Math.sin(t * 11 + a.i)) * .16; else if (sea && !under) p.y += Math.sin(t * 2 + a.i) * .003;
    if (!sea && !moving && S.festOn() && !calm) p.y = LAND_Y + Math.abs(Math.sin(t * 5 + a.i)) * .35; // 축제 춤
    const lie = sea && (moving || (under && p.y > BED + .9)) ? 1.25 : under ? .75 : 0; a.b.rotation.x += (lie - a.b.rotation.x) * Math.min(1, dt * 7); a.b.rotation.z = moving ? Math.sin(t * 9 + a.i) * .09 : 0; a.g.rotation.y = a.yaw;
    a.f.position.x += ((sea ? p.x - Math.sin(a.yaw) * .85 : p.x - Math.sin(a.yaw) * .5) - a.f.position.x) * Math.min(1, dt * 6); a.f.position.z += ((sea ? p.z - Math.cos(a.yaw) * .85 : p.z - Math.cos(a.yaw) * .5) - a.f.position.z) * Math.min(1, dt * 6); a.f.position.y = sea ? Math.sin(t * 2 + a.i) * .05 : p.y + .45;
    if (under && Math.random() < dt * 5) W.burst(V(p.x, p.y + .8, p.z), 1, 1.8);
    if (sea && moving && !under && Math.random() < dt * 9) W.burst(V(p.x, .02, p.z), 1, .5);
  };
  const syncLife = () => { // 바다가 건강해질수록 손님이 늘어납니다
    for (const v of D.visitors) if (!v.rare) for (let i = 0; i < v.n; i++) { const at = v.at + i / v.n * Math.max(0, D.charm.crowd - v.at); if (S.state.h < at || life.some(l => l.k === v.k && l.i === i)) continue; const m = M.make(v.k); m.castShadow = false; scene.add(m); life.push({ k: v.k, m, i, at, a: Math.random() * 6, zi: i % S.state.zones.length }); }
    for (let i = life.length; i--;) { const l = life[i]; if (l.here === 0 && S.state.h < l.at) { scene.remove(l.m); life.splice(i, 1); } }
  };
  const gate = ISLE.gate(), stepLife = (l, t, dt) => { ISLE.come(l, l.at, gate, dt); l.m.visible = l.here > 0; if (l.here > 0) moveLife(l, t, dt); };
  const moveLife = (l, t, dt) => {
    const Z = W.zonePos(l.k === 'fish' ? Math.floor(l.i / 7) % S.state.zones.length : l.zi % S.state.zones.length), m = l.m; let x, y, z, s = 1, sp = .3;
    if (l.k === 'dolphin') { const u = t * .22 + l.i * .22, cyc = u * 5; x = Math.cos(u) * 18.5; const zr = 3 + 4.7 * Math.ceil(S.state.zones.length / 3); z = 11.5 + zr + Math.sin(u) * zr; [x, z] = W.offshore(x, z, 4); y = Math.sin(cyc) * 1.5 - .35; m.rotation.x = -Math.cos(cyc) * .6; s = 1.25; if (y > -.1 && y < .15 && Math.random() < dt * 20) W.burst(V(x, .05, z), 3); }
    else if (l.k === 'crab') { const u = t * .25 + l.a; x = Z.x + Math.sin(u) * 4.6; z = Z.z + 3.1 * (l.i % 2 ? 1 : -1); y = BED + .02 + Math.abs(Math.sin(t * 9)) * .04; m.position.set(x, y, z); m.scale.setScalar(.8); m.scale.multiplyScalar(ISLE.flee(m, l)); return; }
    else if (l.k === 'seahorse') { x = Z.x + (l.i % 2 ? 4.9 : -4.9); z = Z.z + Math.sin(l.a) * 2.6; y = -1.1 + Math.sin(t + l.a) * .16; m.position.set(x, y, z); m.rotation.y = Math.sin(t * .3 + l.a); m.scale.setScalar(.9); m.scale.multiplyScalar(ISLE.flee(m, l)); return; }
    else { const F = { fish: [3.6, 2.5, .5, -.75, .62], turtle: [4.6, 3.3, .16, -.6, 1], ray: [4.3, 3, .2, -1.15, 1] }[l.k]; sp = F[2]; const u = t * sp + (l.k === 'fish' ? Math.floor(l.i / 7) * 3 + (l.i % 7) * .16 : l.a + l.i * 3), j = l.k === 'fish' ? Math.sin(l.i * 5.3) * .75 : 0; x = Z.x + Math.cos(u) * (F[0] + j); z = Z.z + Math.sin(u) * (F[1] + j * .7); y = F[3] + Math.sin(t * 1.3 + l.i) * .13; s = F[4]; m.rotation.z = Math.sin(t * 2.5 + l.i) * .1; }
    m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(x - (m.userData.fx === undefined ? m.position.x : m.userData.fx), z - (m.userData.fz === undefined ? m.position.z : m.userData.fz)); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.fx = x; m.userData.fz = z; m.scale.multiplyScalar(ISLE.flee(m, l));
  };
  const cA = new T.Color(), white = new T.Color('#d9d6cf'), sand = new T.Color('#f0d797'), pw = new T.Color('#b9b5ac'), ps = new T.Color('#9a8a58');
  let frames = 0; W.focus = null;
  W.frame = (dt, t) => {
    const s = S.state; if (!calm) M.time.value = t;
    // 느린 기기에서는 해상도를 낮춥니다
    if (!mini && t > 4 && dt < .2) { frames++; sumDt += dt; if (frames >= 90) { const avg = sumDt / frames; frames = 0; sumDt = 0; if (avg <= .021) bad = 0; else if (++bad >= 2) { bad = 0; if (fine > .5) fine = fine > .9 ? .8 : fine > .7 ? .66 : .5; else if (avg > .04) { mini = true; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } W.resize(); } } } // 1초에 48장을 못 그리는 일이 3초쯤 이어지면 해상도를 한 단계씩 낮추고, 그래도 아주 느리면 그림자까지 줄입니다
    if (chase >= 0) { const a = actors[chase]; if (a) goal.set(a.g.position.x, Math.max(0, a.g.position.y) + .9, a.g.position.z); else chase = -1; }
    if (watch) { const p = (watch.t -= dt) > 0 && watch.fn(); if (p) { goal.set(p[0], 0, p[1]); clampCam(); } else { const b = watch.back; watch = null; if (b) { goal.set(b[0], 0, b[1]); distGoal = b[2]; } } }
    look.lerp(goal, 1 - Math.exp(-dt * 9)); dist += (distGoal - dist) * (1 - Math.exp(-dt * 9)); { const n = Math.max(95, dist * 1.2); if (Math.abs(scene.fog.near - n) > .5) { scene.fog.near = n; scene.fog.far = n + 95; cam.far = Math.max(260, n + 175); cam.updateProjectionMatrix(); } } // 멀리 물러나면 안개도 함께 물러납니다
    YAW += (yawGoal - YAW) * (1 - Math.exp(-dt * 6)); const PITCH = free ? Math.max(.12, Math.min(1.35, (chase >= 0 ? .42 : .7) + tilt)) : tour ? .62 : .82 - .36 * Math.min(1, Math.max(0, (-14 - look.z) / 24)) * Math.max(0, Math.cos(YAW)); // 산 쪽을 볼 때는 시선을 낮춤
    cam.position.set(look.x + Math.sin(YAW) * Math.cos(PITCH) * dist, look.y + Math.sin(PITCH) * dist, look.z + Math.cos(YAW) * Math.cos(PITCH) * dist); cam.lookAt(look);
    W.skyUp = (W.skyUp || 0) + ((free && PITCH < .55 ? 1 : 0) - (W.skyUp || 0)) * Math.min(1, dt * 2);
    sun.position.set(look.x - 16, 34, look.z + 14); sun.target.position.copy(look);
    const h = water.material.uniforms.h; h.value += (s.h - h.value) * Math.min(1, dt * 2); bedMat.color.copy(white).lerp(sand, Math.min(1, h.value * 1.7)); padMat.color.copy(pw).lerp(ps, Math.min(1, h.value * 1.6));
    zones.forEach((Z, zi) => {
      const zd = s.zones[zi];
      zd.plots.forEach((p, pi) => {
        const o = Z.plots[pi]; if (o.k !== p.s) { if (o.m) Z.g.remove(o.m); o.k = p.s; o.m = M.makeLod(p.s); /* 바당의 해산물은 가벼운 모양으로, 그림자 없이 */ o.m.position.copy(W.plotPos(zi, pi)).sub(Z.g.position); o.m.rotation.y = zi + pi * 1.3; Z.g.add(o.m); }
        const ripe = p.g >= 1; let k = (.25 + .85 * p.g) * (D.species[p.s].algae ? 1.15 : 1.5) * (p.x2 ? 1.18 : 1); if (p.e) k *= Math.min(1, .01 + p.g * 5); if (ripe && p.st === 0 && !calm) k *= 1 + Math.sin(t * 4 + pi) * .05; o.s = o.s === undefined ? k : o.s + (k - o.s) * Math.min(1, dt * 8); o.m.scale.setScalar(o.s);
      });
      for (const e of Z.eco) { const w = h.value >= e.at ? 1 : 0; if (e.c === w) continue; e.c += (w - e.c) * Math.min(1, dt * 1.5); if (Math.abs(w - e.c) < .01) e.c = w; putAt(e.im, e.i, e.x, BED, e.z, e.ry, e.c > .02 ? e.c * e.s : 0); }
      if (Z.reef !== zd.reef) { while (Z.reef < zd.reef) { const m = M.make('reef'); m.position.set([-1.65, 1.65, 0][Z.reef], BED, [0, 0, 3.4][Z.reef]); m.rotation.y = .5 + Z.reef; m.scale.setScalar(.95); Z.g.add(m); Z.reef++; } }
      Z.buoys.forEach((b, i) => { b.position.y = calm ? 0 : Math.sin(t * 1.8 + i * .7) * .07; });
    });
    stepSeason(dt, t); N.frame(dt, t, sunDay, W.cellPos, water.material.uniforms); ISLE.frame(dt, t); stepPigs(dt, t); stepGuests(dt, t); actors.forEach(a => stepActor(a, dt, t)); stepFolk(dt, t); syncLife(); gate.wait -= dt; life.forEach(l => stepLife(l, t, dt)); gate.old = 1;
    if (!calm) for (const r of W.rotors) r.rotation.z = -t * .9 - r.userData.o;
    for (const m of trash.values()) { m.position.y = Math.sin(t * 1.6 + m.position.x) * .08 - .05; m.rotation.y += dt * .25; }
    W.boats.forEach((b, i) => { if (i < 2) { b.position.y = Math.sin(t * 1.4 + i * 2) * .08; b.rotation.z = Math.sin(t * 1.1 + i) * .03; } });
    for (const m of blds.values()) { const u = m.userData; if (u.pop < 1) { u.pop = Math.min(1, u.pop + dt * 2.5); const e = 1 + 2.7 * Math.pow(u.pop - 1, 3) + 1.7 * Math.pow(u.pop - 1, 2); m.scale.setScalar(Math.max(.01, e)); } }
    for (const m of parts) if (m.visible) { const u = m.userData; u.life -= dt; if (u.life <= 0) m.visible = false; else { m.position.addScaledVector(u.v, dt); u.v.y -= dt * (m.position.y > 0 ? 4 : -.6); m.scale.setScalar(u.life / u.max * 1.2); } }
    stepRoam(dt, t); ren.shadowMap.needsUpdate = (shadowTick = !shadowTick); ren.render(scene, cam); W.calls = ren.info.render.calls; W.tris = ren.info.render.triangles;
  };

  // --- 카메라와 선택 ---
  const ray = new T.Raycaster(), v2 = new T.Vector2(), pl = new T.Plane(V(0, 1, 0), 0), hit = V(0, 0, 0);
  const cast = (x, y) => { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); };
  const onPlane = y => { pl.constant = -y; return ray.ray.intersectPlane(pl, hit) ? hit.clone() : null; };
  // 바당이 놓인 범위(다음에 열릴 자리까지). 화면을 옮기거나 멀리 볼 수 있는 한계를 여기에 맞춥니다
  let extC = null; const ext = () => { const s = S.state, n = s.zones.length; if (!extC || extC.s !== s || extC.n !== n || extC.wf !== s.wf) { const e = extC = { s, n, wf: s.wf, x0: 0, x1: 0, z0: 0, z1: 0 }; for (let i = 0; i <= n; i++) { const p = W.zonePos(i); e.x0 = Math.min(e.x0, p.x); e.x1 = Math.max(e.x1, p.x); e.z0 = Math.min(e.z0, p.z); e.z1 = Math.max(e.z1, p.z); } } return extC; };
  const clampCam = () => { const e = ext(); goal.x = Math.max(Math.min(-52, e.x0 - 6), Math.min(Math.max(118, e.x1 + 6), goal.x)); goal.z = Math.max(-96, Math.min(Math.max(26 + S.rows() * 9.4, e.z1 + 12), goal.z)); };
  W.pan = (x0, y0, x1, y1) => { watch = null; cast(x0, y0); const a = onPlane(0); cast(x1, y1); const b = onPlane(0); if (a && b) { goal.x += a.x - b.x; goal.z += a.z - b.z; clampCam(); look.copy(goal); } };
  const farOf = () => { const e = ext(); return Math.min(300, (free ? 190 : 115) + S.rows() * 14 + (S.state.back || 0) * 8 + Math.max(0, Math.max(-e.x0, e.x1) - 28) * 2.4 + Math.max(0, -e.z0 - 12) * .9); };
  W.signFade = () => { const far = farOf() * .95; return Math.max(0, Math.min(1, (far - dist) / Math.max(1, far - 82))); }; // 멀리 축소할수록 바당 이름표가 흐려지다가 가장 멀리서는 사라집니다
  W.zoom = f => { if (watch) watch.back = null; const far = farOf(); distGoal = Math.max(free ? 3.4 : 7, Math.min(far, distGoal * f)); }; // 맵이 넓어질수록 더 멀리서 볼 수 있습니다
  // 구경하기: 한 손가락으로 돌리고 기울입니다. follow는 해녀 한 명을 가까이에서 따라갑니다
  W.orbit = (a, b) => { yawGoal += a; YAW += a; tilt = Math.max(-.6, Math.min(.65, tilt + b)); };
  W.free = on => { watch = null; free = on; chase = -1; tilt = 0; goal.y = 0; tour = 0; if (on) distGoal = Math.max(distGoal, innerWidth < innerHeight ? 100 : 80); else { distGoal = Math.max(20, Math.min(distGoal, innerWidth < innerHeight ? 64 : 50)); W.goto(goal.x, goal.z); } };
  // 움직이는 곳을 가까이서 따라가며 보여 줍니다: fn이 [x, z]를 주는 동안 sec초까지. back이면 끝난 뒤 보던 자리로 돌아갑니다. 화면을 끌면 바로 멈춥니다
  W.watchEnd = () => { if (watch) watch.t = 0; }; W.watching = () => !!watch;
  W.watch = (fn, dist, sec, back) => { const b = back ? [goal.x, goal.z, distGoal] : null; tour = 0; chase = -1; goal.y = 0; watch = { fn, t: sec, back: b }; if (dist) distGoal = dist; };
  W.follow = i => { watch = null; chase = i; tilt = 0; distGoal = innerWidth < innerHeight ? 11 : 9; };
  W.turn = a => { yawGoal += a; tour = 0; }; W.away = () => Math.abs(((yawGoal - YAW0 + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI) > .3 || goal.z < -27 || Math.abs(goal.x) > 26;
  W.visit = (x, z, d) => { W.goto(x, z, d); tour = 1; let a = W.seaward(x, z) - yawGoal; a -= Math.round(a / 6.2832) * 6.2832; yawGoal += a; }; // 바다 쪽에서 섬을 바라봅니다
  W.goto = (x, z, d) => { watch = null; tour = 0; yawGoal = YAW0 + Math.round((yawGoal - YAW0) / 6.2832) * 6.2832; goal.set(x, 0, z); if (d) distGoal = d; clampCam(); };
  W.pickPlot = (x, y) => { cast(x, y); const p = onPlane(BED + .6); if (!p) return null; let best = null, bd = 1.75; S.state.zones.forEach((_, zi) => { for (let pi = 0; pi < 6; pi++) { const q = W.plotPos(zi, pi), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = { t: 'plot', zi, pi }; } } }); return best; };
  W.zoneAt = (x, y) => { cast(x, y); const p = onPlane(.1); if (!p) return -1; let best = -1, bd = 5.4; S.state.zones.forEach((_, zi) => { const q = W.zonePos(zi), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = zi; } }); return best; }; // 화면의 그 자리에 있는 바당(없으면 -1)
  W.pick = (x, y) => {
    cast(x, y); const w = onPlane(.1); if (w && S.state.oil) for (const q of S.state.oil.L) if (Math.hypot((q.x - w.x) * .8, q.z - w.z) < 1.7) return { t: 'oil', id: q.id }; if (w) for (const m of trash.values()) if (Math.hypot(m.position.x - w.x, m.position.z - w.z) < 1.4) return m.userData.pick;
    const h = ray.intersectObjects([...blds.values(), ...W.boats, ...(fest.visible ? [fest] : []), ...N.pick, ...ISLE.picks.filter(m => m.visible), ...[...pigs.values()].map(p => p.m), ...actors.filter(a => !(S.state.divers[a.i] || {}).job).map(a => a.b)], false)[0]; if (h) return Object.assign({ m: h.object }, h.object.userData.pick); return W.pickPlot(x, y);
  };
  W.cellAt = (x, y, k) => { cast(x, y); const p = onPlane(LAND_Y); if (!p) return null; const w = S.width(k); return { c: Math.round(p.x / CELL + S.COLS / 2 - w / 2), r: Math.round((ROW0 - p.z) / CELL - w / 2) }; };
  W.setGhost = g => { ghost.visible = !!g; if (W._gm) { scene.remove(W._gm); W._gm = null; } if (!g) return; const p = W.cellPos(g.k, g.c, g.r), w = S.width(g.k) * CELL; ghost.position.set(p.x, LAND_Y + .07, p.z); ghost.scale.set(w, 1, w); ghost.material.color.set(g.ok ? '#4ade80' : '#ef4444'); W._gm = M.make(g.k); W._gm.position.copy(p); W._gm.position.y += .15; scene.add(W._gm); };
  W.doing = i => { const a = actors[i]; return a && (a.out || a.help) ? a.say : ''; };
  W.screen = p => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight, on: q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 }; };
  W.center = () => ({ x: goal.x, z: goal.z }); W.groundAt = (x, y) => { cast(x, y); return onPlane(LAND_Y); };
  // 함께 접속한 친구들: 마지막으로 알려 온 자리까지 걸어갑니다
  const folk = new Map(); W.personTop = id => { const a = folk.get(id); return a && V(a.b.position.x, Math.max(0, a.b.position.y) + 2.3, a.b.position.z); };
  const stepFolk = (dt, t) => {
    const ps = window.TOWN ? TOWN.people() : [], ids = new Set(ps.map(p => p.id)); for (const [id, a] of folk) if (!ids.has(id)) { scene.remove(a.b); if (a.h) scene.remove(a.h); folk.delete(id); }
    for (const q of ps) {
      let a = folk.get(q.id); if (!a) { a = { b: M.make('diver_' + q.skin), skin: q.skin, yaw: 0 }; a.b.position.set(q.x, groundZ(q.z), q.z); a.b.scale.setScalar(1.15); scene.add(a.b); folk.set(q.id, a); } if (a.skin !== q.skin) { a.skin = q.skin; a.b.geometry = M.geo('diver_' + q.skin); }
      const p = a.b.position, dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz), mv = Math.min(L, dt * Math.max(q.ride ? 9 : 5, L * .8)), sea = p.z > 3.4, go = L > .15; if (L > .01) { p.x += dx / L * mv; p.z += dz / L * mv; } if (go) a.yaw = lerpA(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 9));
      const up = q.ride && !sea; if (up && !a.h) { a.h = M.make('pony_' + (q.skin.length % 3)); a.h.scale.setScalar(1.15); scene.add(a.h); } if (!up && a.h) { scene.remove(a.h); a.h = null; } const g0 = groundZ(p.z);
      p.y = g0 + (up ? .83 + (calm || !go ? 0 : Math.abs(Math.sin(t * 9)) * .07) : calm ? 0 : sea ? Math.sin(t * 2) * .05 : go ? Math.abs(Math.sin(t * 11)) * .16 : q.say ? Math.abs(Math.sin(t * 7)) * .4 : 0); a.b.rotation.order = 'YXZ'; a.b.rotation.y = a.yaw; a.b.rotation.x += ((sea && go ? 1.25 : 0) - a.b.rotation.x) * Math.min(1, dt * 7); if (a.h) { a.h.position.set(p.x, p.y - .83, p.z); a.h.rotation.y = a.yaw; a.h.material = go ? M.trot : M.mat; }
    }
  };
  // --- 직접 움직이기: 말을 탔을 때와 해녀 산책 ---
  // ui가 화면 기준 방향(오른쪽 +, 위 +)을 W.steer로 알려 주면, 지금 보는 방향에 맞춰 섬 위의 방향(W.drv)으로 바꿉니다. 손을 떼면 null
  W.drv = null; W.steer = (px, py) => { const l = Math.hypot(px, py); if (l < .2) { W.drv = null; return; } const k = Math.min(1, l) / l, c = Math.cos(YAW), s = Math.sin(YAW); W.drv = [(px * c - py * s) * k, (-px * s - py * c) * k]; };
  // 뭍 위에 머물게 합니다: 산과 큰 구경거리는 비켜 가고, 모래밭 가장자리에서 m만큼 안쪽까지만
  const SOLID = [...HILLS.map(([x, z, r]) => [x, z, r - 1]), ...N.keep.map(([x, z, r]) => [x, z, r * .6])];
  W.ashore = (x, z, m) => { for (const [a, b, r] of SOLID) { const l = Math.hypot(x - a, z - b); if (l < r) { const k = r / (l || 1e-6); x = a + (x - a) * k; z = b + (z - b) * k; } } const [d, nx, nz] = W.beach(x, z); if (d > -m) { const f = (d < 0 ? 1 : -1) * m / (Math.abs(d) || 1e-6); x = nx + (x - nx) * f; z = nz + (z - nz) * f; } return [x, z]; };
  W.landY = (x, z) => { const d = D.poly.near(D.coast, x, z)[0]; return d <= 0 ? LAND_Y : Math.max(.12, LAND_Y - d * .7); }; // 풀밭은 LAND_Y, 바닷가로 내려가면 모래밭 높이
  // 산책: 고른 해녀가 섬을 걸어 다닙니다. 그동안 그 해녀의 원래 모습은 감춥니다(물질과 벌이는 그대로입니다)
  let roam = null; const showActor = (i, on) => { const a = actors[i]; if (!a) return; a.g.visible = on; a.f.visible = on && !(a.out || a.help); if (a.prop) a.prop.visible = on; };
  W.roam = (i, skin, x, z) => { W.roamEnd(); const b = M.make('diver_' + skin); b.scale.setScalar(1.15); [x, z] = W.ashore(x, z, .8); b.position.set(x, W.landY(x, z), z); scene.add(b); roam = { b, i, yaw: YAW + Math.PI, go: 0 }; b.rotation.y = roam.yaw; };
  W.roamEnd = () => { if (!roam) return; scene.remove(roam.b); showActor(roam.i, true); roam = null; };
  W.roamAt = () => roam ? [roam.b.position.x, roam.b.position.z] : null;
  const stepRoam = (dt, t) => { if (!roam) return; showActor(roam.i, false); const p = roam.b.position, v = W.drv; if (v) { const q = W.ashore(p.x + v[0] * 4.4 * dt, p.z + v[1] * 4.4 * dt, .8); p.x = q[0]; p.z = q[1]; roam.yaw = lerpA(roam.yaw, Math.atan2(v[0], v[1]), Math.min(1, dt * 10)); } roam.go += ((v ? 1 : 0) - roam.go) * Math.min(1, dt * 8); p.y = W.landY(p.x, p.z) + (calm ? 0 : Math.abs(Math.sin(t * 11)) * .16 * roam.go); roam.b.rotation.y = roam.yaw; };
  W.posTop = m => V(m.position.x, m.position.y + 2.2, m.position.z);
  W.bldTop = b => { const p = W.cellPos(b.k, b.c, b.r); p.y += 3; return p; };
  W.info = () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, fine, mini, ratio: ren.getPixelRatio() });
  window.WORLD = W;
})();
