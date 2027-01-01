// 제주의 낭만: 해안도로, 올레길, 말과 흑돼지, 바닷가 요가, 노을과 밤바다. 보기만 하는 풍경이라 규칙에는 영향을 주지 않습니다.
(function () {
  const T = THREE, S = SIM, D = DATA, M = MODELS, N = {}, V = (x, y, z) => new T.Vector3(x, y, z), Y = .7;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, UP = V(0, 1, 0);
  let scene, road, olle, hemi, sun, glow, lampAt = [], cars = [], herd = [], walkers = [], yogis = [], squid = [], sail = [], sailT = 0, wild, hemiDay, mx, q0, dummy;
  const DAY = D.SEASON / 2;
  // 기본은 제주의 실제 시각, '빠른 시간'에서는 하루 4분
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  N.time = () => {
    if (S.state.real) { const { h, rise, set } = S.jeju(), day = ss(rise - .65, rise + .1, h) * (1 - ss(set - .05, set + .75, h)), am = ss(rise - .7, rise - .05, h) * (1 - ss(rise + .2, rise + 1, h)), pm = ss(set - 1.1, set - .2, h) * (1 - ss(set + .15, set + .75, h)); return { night: 1 - day, dusk: Math.max(am * .8, pm), dawn: ss(3.5, 4.5, h) * (1 - ss(rise - .3, rise + .4, h)), morn: ss(rise + .1, rise + .9, h) * (1 - ss(10.4, 11.4, h)), after: ss(13.9, 14.9, h) * (1 - ss(set - 1.3, set - .5, h)) }; }
    const u = (S.state.clock % DAY) / DAY; return { night: ss(.68, .76, u) * (1 - ss(.93, 1, u)), dusk: ss(.52, .62, u) * (1 - ss(.7, .78, u)), dawn: u > .5 ? ss(.93, .98, u) : 1 - ss(.01, .06, u), morn: ss(.03, .08, u) * (1 - ss(.17, .23, u)), after: ss(.36, .42, u) * (1 - ss(.5, .56, u)) }; };
  // 하루의 여섯 때: 새벽 → 아침 → 낮 → 오후 → 저녁 → 밤. 실제 제주 시각과 해 뜨고 지는 때를 따릅니다
  N.phase = () => { if (!S.state.real) { const u = S.state.clock % DAY / DAY; return u < .04 || u >= .96 ? 'dawn' : u < .2 ? 'morning' : u < .38 ? 'day' : u < .55 ? 'after' : u < .72 ? 'dusk' : 'night'; }
    const { h, rise, set } = S.jeju(); return h < 4 ? 'night' : h < rise + .1 ? 'dawn' : h < 11 ? 'morning' : h < 14.5 ? 'day' : h < set - 1.1 ? 'after' : h < set + .75 ? 'dusk' : 'night'; };
  N.hush = 0; // 밤과 새벽에는 1에 가까워져 바다와 소리가 잔잔해집니다
  N.mood = () => { const p = N.phase(); return S.festOn() && p !== 'night' && p !== 'dawn' ? 'fest' : p; }; // 배경음악이 따라갈 때
  const ribbon = (curve, w, off, y, color, dash) => { // 길을 따라 납작한 띠를 만듭니다
    const n = Math.round(curve.getLength() / .7), p = [], ix = []; let k = 0;
    for (let i = 0; i <= n; i++) { const u = Math.min(1, i / n), a = curve.getPointAt(u), t = curve.getTangentAt(u), nx = -t.z, nz = t.x; p.push(a.x + nx * (off + w / 2), y, a.z + nz * (off + w / 2), a.x + nx * (off - w / 2), y, a.z + nz * (off - w / 2)); if (i < n && (!dash || i % 2)) ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); k += 2; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide })); m.receiveShadow = true; scene.add(m); return m;
  };
  N.keep = [[14, -48, 3.6], [87.5, -52, 4.4], [82, -60.5, 5.5], [30, -57.6, 5.8], [28.5, -19, 3.8], [52, -14.5, 4.6], [20.6, -21.5, 4.6], [-19.2, -10.8, 2.6], [44, -11.5, 3.6], [-27.3, -19.3, 3.2], ...D.isle.mills.map(([x, z]) => [x, z, 2])]; // 명소와 축제 자리
  N.clear = (x, z, r) => { if (N.keep.some(([a, b, c]) => Math.hypot(a - x, b - z) < c)) return false; for (const c of [road, olle]) for (let i = 0; i < c.pts.length; i++) if (Math.hypot(c.pts[i].x - x, c.pts[i].z - z) < r) return false; return true; };
  N.paths = coast => {
    const c = new T.CatmullRomCurve3(D.poly.spaced(D.poly.grow(coast, -1.57), 2.6).map(([x, z]) => V(x, 0, z)), true); c.arcLengthDivisions = 1200; c.pts = c.getSpacedPoints(Math.round(c.getLength() / .87)); c.len = c.getLength(); road = c; // 풀밭 가장자리에서 1.57 안쪽으로 섬을 한 바퀴 도는 해안도로
    olle = new T.CatmullRomCurve3([[-15.5, -2.9], [-16, -8], [-17.2, -14], [-15.9, -21], [-11, -26.6], [-3, -28.4], [5, -27.6], [12, -26.4], [15.8, -21], [17.4, -15], [15.6, -11.5], [14.7, -7], [14.8, -2.6]].map(([x, z]) => V(x, 0, z))); olle.pts = olle.getSpacedPoints(90); N.road = road; N.olle = olle;
  };
  const put = (k, x, z, r, s, y) => { const m = M.make(k); m.position.set(x, y === undefined ? Y : y, z); m.rotation.y = r || 0; m.scale.setScalar(s || 1); scene.add(m); return m; };
  const along = (c, u, side) => { const p = c.getPointAt(u), t = c.getTangentAt(u); return { x: p.x - t.z * side, z: p.z + t.x * side, r: Math.atan2(t.x, t.z) }; };

  N.init = (sc, sn) => {
    scene = sc; sun = sn; mx = new T.Matrix4(); q0 = new T.Quaternion(); dummy = new T.Object3D(); scene.traverse(o => { if (o.isHemisphereLight) hemi = o; }); hemiDay = hemi.color.clone();
    ribbon(road, 2.3, 0, Y + .02, '#b9b4ab'); ribbon(road, 2, 0, Y + .035, '#565963'); ribbon(road, .08, 0, Y + .05, '#ffd84a', 1); ribbon(road, .09, .88, Y + .05, '#2f8fe0'); ribbon(road, .06, -.88, Y + .05, '#ffffff');
    ribbon(olle, 1, 0, Y + .02, '#d9bd85'); ribbon(olle, .55, 0, Y + .03, '#e8d2a0');
    for (let i = 0; i < 9; i++) { const a = along(olle, .03 + i * .116, i % 2 ? .95 : -.95); put(i % 3 ? 'ribbon' : 'ganse', a.x, a.z, a.r + (i % 3 ? 0 : Math.PI / 2), i % 3 ? 1 : .95); }
    for (let i = 0; i < 9; i++) { const p = road.pts, x = -20 + i * 5; if (Math.abs(x + 9.5) < 1.6) continue; const a = p.filter(v => v.z > -4).reduce((b, v) => Math.abs(v.x - x) < Math.abs(b.x - x) ? v : b); put('lamp', a.x, a.z - 1.35, 0, 1); lampAt.push([a.x, a.z - .6, 2.6, '#ffd27a']); }
    put('bus_stop', 9.3, road.pts.filter(v => v.z > -4).reduce((b, v) => Math.abs(v.x - 9.3) < Math.abs(b.x - 9.3) ? v : b).z - 1.75, 0, .8);
    [['car_w', 0], ['bus', .17], ['car_r', .36], ['truck', .55], ['car_w', .76], ['scooter', .9], ['car_r', .27], ['scooter', .46], ['car_w', .65], ['truck', .84]].forEach(([k, u], i) => { const m = put(k, 0, 0, 0, .78); cars.push({ m, u, d: i % 2 ? -1 : 1, v: [.0125, .0095, .014, .0105, .013, .01, .012, .0135, .011, .0098][i] * 190 / road.len }); }); /* 길이 두 배로 길어져서 차도 넷 늘리고, 한 바퀴에 걸리는 시간도 그만큼 늘렸습니다(달리는 빠르기는 그대로) */
    // 말: 양쪽 들판을 거닐며 풀을 뜯습니다
    [['horse', -18.6, -12], ['horse_w', -19.6, -18], ['horse_d', -18.9, -23], ['horse', 19.2, -13], ['horse_d', 19.6, -14.6], ['horse', -18.2, -12.8]].forEach(([k, x, z], i) => { const m = put(k, x, z, i * 1.3, i === 5 ? .62 : 1.05); m.userData.pick = { t: 'horse' }; herd.push({ i, m, hx: x, hz: z, tx: x, tz: z, w: i * 1.7, eat: 0, baby: i === 5 }); });
    D.ponyMore.forEach(([k, x, z], n) => { const i = 6 + n, m = M.make(k); m.position.set(x, Y, z); m.rotation.y = i * 1.3; m.scale.setScalar(1.05); m.userData.pick = { t: 'horse' }; herd.push({ i, m, hx: x, hz: z, tx: x, tz: z, w: i * 1.7, eat: 0, baby: false, more: true, on: false }); }); /* 다같이 놀래요에서만 나오는 말 */
    N.pick = herd.map(h => h.m);
    ['guest_1', 'guest_0', 'guest_4', 'guest_3'].forEach((k, i) => walkers.push({ m: put(k, 0, 0, 0, i === 3 ? .7 : .92), u: i === 3 ? .345 : i * .33, d: i % 2 ? 1 : -1, s: i === 3 ? .5 : 0, i }));
    walkers[3].d = walkers[1].d;
    // 바다를 보며 요가
    [[-20.1, -6.9], [-18.5, -6.9], [-20.9, -8.5], [-19.3, -8.5], [-17.7, -8.5]].forEach(([x, z], i) => { put('mat_' + i % 3, x, z, 0, 1, Y + .03); yogis.push(put('yoga_0', x, z, 0, .92, Y + .06)); }); yogis.push(put('yoga_0', -19.4, -4.9, Math.PI, .98, Y + .06)); put('mat_0', -19.4, -4.9, 0, 1, Y + .03);
    // 한치잡이 배
    [[39, 41, .5], [-33.5, 12.5, -.6], [47, 38, 2.2], [-37, 38, 1], [-24, -92, 2.6], [31, -92, -2.2], [124, -52, 1.2], [-73, -22, -1.8], [96, 4, .7]].forEach(([x, z, r]) => { /* 뒤의 다섯은 섬 뒤쪽과 양 끝, 서쪽 앞바다 */ const m = put('squid_boat', x, z, r, 1.25, 0), b = new T.Mesh(M.geo('squid_bulb'), new T.MeshBasicMaterial({ vertexColors: true })); m.add(b); squid.push({ m, b }); });
    // 섬 뒤쪽 바다를 천천히 오가는 고깃배
    for (let i = 0; i < 2; i++) { const m = put('boat', 0, -115, 0, 1.5, 0); m.castShadow = false; sail.push(m); }
    // 계절 꽃밭
    const f = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { f.push([15.9 + j * 1.85 + (i % 2) * .3, -24.5 - i * 1.5]); f.push([-16.2 - j * 1.85 - (i % 2) * .3, -24.5 - i * 1.5]); } for (let i = 0; i < 7; i++) { f.push([-20.9 + (i % 2) * .6, -10.4 - i * 2]); f.push([21 - (i % 2) * .6, -11 - i * 2]); }
    const ok = f.filter(([x, z]) => N.clear(x, z, 1.9)); wild = new T.InstancedMesh(M.geo('flower'), M.mat, ok.length); wild.receiveShadow = true; wild.frustumCulled = false;
    ok.forEach(([x, z], i) => { dummy.position.set(x, Y, z); dummy.rotation.set(0, i % 2 * .15, 0); dummy.scale.setScalar(.95); dummy.updateMatrix(); wild.setMatrixAt(i, dummy.matrix); }); scene.add(wild);
    // 밤 불빛
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); glow = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }), 48); glow.renderOrder = 8; glow.frustumCulled = false; scene.add(glow);
    N.grow();
  };
  // ---- 자라는 자연: 마을이 클수록 어린나무가 큰 나무가 되고, 풀꽃과 나비와 노루가 늘어납니다 ----
  let woods = [], bugs, roe = [], bugAt = [];
  const inRoad = (x, z) => { let c = false; const P = road.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };
  N.grow = () => {
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, at = [], peak = [[D.isle.halla[0], D.isle.halla[1], 18.5 * D.isle.halla[2]], ...D.isle.oreum.map(([x, z, s]) => [x, z, 5 * s + .8])], BIG = 125, ALL = 210; /* 섬이 넓어진 만큼 나무도 늘립니다 */
    const free = (x, z, r) => inRoad(x, z) && N.clear(x, z, r + .9) && !(Math.abs(x) < 15.4 && z > -40.6) && peak.every(([a, b, c]) => Math.hypot(a - x, b - z) > c) && herd.every(h => Math.hypot(h.hx - x, h.hz - z) > 2.4) && !(z > -9.6 && x < -16) && Math.hypot(x - 18.2, z + 6.2) > 5.5 && at.every(p => Math.hypot(p[0] - x, p[1] - z) > r);
    for (let i = 0; i < 7000 && at.length < ALL; i++) { const x = -34 + R() * 146, z = -77 + R() * 79, r = at.length < BIG ? 1.7 : 1.15; if (free(x, z, r)) at.push([x, z, R()]); }
    const mk = (k, L, s) => { const m = new T.InstancedMesh(M.geo(k), M.mat, Math.max(1, L.length)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); woods.push({ k, m, L, s, g: -1 }); };
    const big = at.slice(0, BIG), low = at.slice(BIG); mk('tree', big.filter((_, i) => i % 3 !== 0), 1.5); mk('camellia', big.filter((_, i) => i % 6 === 0), 1.35); mk('cherry', big.filter((_, i) => i % 6 === 3), 1.25); mk('tuft', low, 1);
    bugAt = Array.from({ length: 16 }, (_, i) => [-13 + (i * 7.3) % 27, -4 - (i * 5.1) % 33, i * 1.7]); bugs = new T.InstancedMesh(M.geo('nabi'), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }), 16); bugs.frustumCulled = false; scene.add(bugs);
    for (let i = 0; i < 4 && i < low.length; i++) { const q = low[i * 5 % low.length], m = put('noru', q[0] + .9, q[1], i * 2, .95); m.visible = false; roe.push(m); }
  };
  const natural = (dt, t) => {
    const g = S.nature(), k = calm ? 0 : 1;
    for (const w of woods) { if (w.g < 0) w.g = g; else if (Math.abs(w.g - g) < .0005) { if (w.done) continue; w.done = 1; } else { w.done = 0; w.g += (g - w.g) * Math.min(1, dt * .8); } const was = w.g; w.L.forEach(([x, z, u], i) => { const a = Math.max(0, Math.min(1, (was * 1.3 + .12 - u) / .35)), s = a <= 0 ? .001 : w.s * (.35 + .65 * a) * (.85 + u * .35); dummy.position.set(x, Y, z); dummy.rotation.set(0, i * 2.4, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); w.m.setMatrixAt(i, dummy.matrix); }); w.m.instanceMatrix.needsUpdate = true; }
    const n = Math.round(g * 16); bugs.count = n; bugs.visible = n > 0 && N.storm < .5; for (let i = 0; i < n; i++) { const [x, z, o] = bugAt[i], a = t * .5 * k + o; dummy.position.set(x + Math.sin(a) * 2, Y + 1.5 + Math.sin(a * 2.3) * .5, z + Math.cos(a * .8) * 1.6); dummy.rotation.set(0, a, 0); dummy.scale.set(.25 + .75 * Math.abs(Math.sin(t * 9 * k + o)), 1, 1); dummy.updateMatrix(); bugs.setMatrixAt(i, dummy.matrix); } bugs.instanceMatrix.needsUpdate = true;
    roe.forEach((m, i) => { m.visible = g > .25 + i * .2; m.rotation.x = Math.max(0, Math.sin(t * .5 * k + i * 2)) * .12; });
  };
  // ---- 기름띠가 뜬 날의 먹구름과 번개. 번쩍임은 약하고 6초 넘게 띄워서 칩니다. 움직임 줄이기 설정이면 어두워지기만 합니다 ----
  // 카메라가 내려다보므로 번개는 화면 위쪽에 그립니다
  const skyV = new T.Color('#9fd6ea');
  N.storm = 0; let boltT = 4, boltOn = 0; const skyS = new T.Color('#3b4854');
  // 번개는 칠 때마다 모양이 다릅니다: 갈래 번개, 두 줄기, 곧게 꽂히는 굵은 번개, 하늘을 가로지르는 번개, 잔가지가 많은 번개
  const zig = (x, y, n, dx, dy, lean) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { x += (Math.random() - .5) * dx + (lean || 0); y += dy * (.6 + Math.random() * .8); P.push([x, y]); } return P; };
  const line = (P, w) => `<polyline points="${P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" stroke-width="${w}"/>`;
  const twigs = (P, n, w) => { let h = ''; for (let i = 0; i < n; i++) { const a = P[1 + Math.floor(Math.random() * (P.length - 2))], s = Math.random() < .5 ? -1 : 1; h += line(zig(a[0], a[1], 2 + Math.floor(Math.random() * 3), 6, 5, s * (2 + Math.random() * 4)), w); } return h; };
  N.bolts = [
    () => { const P = zig(20 + Math.random() * 60, 0, 8, 15, 10); return line(P, 5) + twigs(P, 1, 2.5); },
    () => { const x = 25 + Math.random() * 50, A = zig(x, 0, 8, 12, 10, -1.5), B = zig(x + 14 + Math.random() * 12, 0, 6, 10, 9, 1); return line(A, 4.5) + line(B, 3) + twigs(A, 1, 2); },
    () => { const P = zig(25 + Math.random() * 50, 0, 5, 10, 19); return line(P, 7.5) + line(P, 3); },
    () => { const l = Math.random() < .5, P = zig(l ? 4 : 96, 6 + Math.random() * 14, 9, 6, 2.6, l ? 9 : -9); return line(P, 4) + twigs(P, 3, 2); },
    () => { const P = zig(20 + Math.random() * 60, 0, 11, 20, 7.5); return line(P, 4) + twigs(P, 5, 1.8); },
  ];
  const strike = () => {
    const el = document.getElementById('bolt'), n = Math.floor(Math.random() * N.bolts.length);
    el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${N.bolts[n]()}</svg>`; el.className = ''; void el.offsetWidth; el.className = n === 1 || Math.random() < .3 ? 'on twice' : 'on'; boltOn = .5; if (N.onBolt) N.onBolt();
  };
  const stormy = dt => {
    const on = !!S.state.oil && !(window.TOWN && TOWN.home); N.storm = Math.max(0, Math.min(1, N.storm + (on ? dt / 2.5 : -dt / 3))); document.body.classList.toggle('storm', on);
    if (on && !calm && N.storm > .8 && !document.body.classList.contains('titled')) { boltT -= dt; if (boltT <= 0) { boltT = 6.5 + Math.random() * 6; strike(); } } boltOn = Math.max(0, boltOn - dt); return boltOn;
  };
  N.season = k => { if (!wild) return; wild.geometry = M.geo(k); wild.material = k === 'eulalia' ? M.sway : M.mat; };

  const cN = new T.Color('#5573c9'), cD = new T.Color('#ff9a5c'), cS = new T.Color('#ff8a3c'), cM = new T.Color('#8fa8ff'), sky0 = new T.Color('#0e7f9d'), skyD = new T.Color('#b8605a'), skyN = new T.Color('#0d2348'), cc = new T.Color(), cDw = new T.Color('#b9a0e0'), skyDw = new T.Color('#3d3f7c'), cMo = new T.Color('#fff0c4'), skyMo = new T.Color('#4fb0bd'), cAf = new T.Color('#ffd28a'), skyAf = new T.Color('#3f97a2');
  const turn = (m, r, k) => { let d = (r - m.rotation.y) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; m.rotation.y += d * k; };
  N.frame = (dt, t, sunDay, cellPos, uni) => {
    const { night, dusk, dawn, morn, after } = N.time(), k = calm ? 0 : 1; N.hush = Math.max(night, dawn);
    hemi.color.copy(hemiDay).lerp(cMo, morn * .3).lerp(cAf, after * .35).lerp(cD, dusk * .45).lerp(cN, night * .85).lerp(cDw, dawn * .5); hemi.intensity = 2.1 - night * .7 - dusk * .35 + dawn * .3; sun.color.copy(sunDay).lerp(cMo, morn * .6).lerp(cAf, after * .7).lerp(cS, dusk * .8).lerp(cM, night).lerp(cDw, dawn * .4); sun.intensity = 3.1 - night * 2.1 - dusk * .5;
    natural(dt, t); const fl = stormy(dt), st = N.storm; hemi.intensity *= 1 - st * .32; hemi.intensity += fl * .5; sun.intensity *= 1 - st * .62;
    scene.background.copy(sky0).lerp(skyV, WORLD.skyUp || 0).lerp(skyMo, morn * .4).lerp(skyAf, after * .4).lerp(skyD, dusk * .75).lerp(skyN, night).lerp(skyDw, dawn * .6).lerp(skyS, st * .7 * (1 - night * .6)); scene.fog.color.copy(scene.background); uni.night.value = Math.max(night, st * .5); uni.dusk.value = dusk;
    for (const c of cars) { c.u = (c.u + dt * c.v * c.d * k + 1) % 1; const a = along(road, c.u, .44 * c.d); c.m.position.set(a.x, Y + .05 + Math.abs(Math.sin(t * 9 + c.v * 999)) * .012 * k, a.z); c.m.rotation.y = a.r + (c.d < 0 ? Math.PI : 0); }
    for (const w of walkers) { w.u += dt * .0085 * w.d * k; if (w.u > .985 || w.u < .015) w.d *= -1; w.u = Math.max(.01, Math.min(.99, w.u)); const a = along(olle, w.u, w.s); w.m.position.set(a.x, Y + .03 + Math.abs(Math.sin(t * 7 + w.i)) * .1 * k, a.z); turn(w.m, a.r + (w.d < 0 ? Math.PI : 0), Math.min(1, dt * 5)); }
    for (const h of herd) { const m = h.m, rid = h.ride > 0; if (h.more) { const on = S.multi(); if (on !== h.on) { h.on = on; on ? scene.add(m) : scene.remove(m); } if (!on) continue; } const dv = rid && WORLD.drv, far = !rid && !h.baby && Math.hypot(m.position.x - h.hx, m.position.z - h.hz) > 13; /* dv: 탄 사람이 방향키·손잡이로 모는 방향. far: 멀리까지 몰고 갔다가 내린 말은 빠른 걸음으로 목장에 돌아옵니다 */ if (dv) { h.man = 1; const q = WORLD.ashore(m.position.x + dv[0] * 6.4 * dt, m.position.z + dv[1] * 6.4 * dt, 1.1); m.position.x = q[0]; m.position.z = q[1]; turn(m, Math.atan2(dv[0], dv[1]), Math.min(1, dt * 8)); } if (rid && h.man) { h.tx = m.position.x; h.tz = m.position.z; h.w = 2; h.ride = Math.max(h.ride, 5); } /* 한 번이라도 직접 몰면 내리기를 누를 때까지 제멋대로 돌아다니지 않고 기다립니다 */
      h.w -= dt * k; const dx = h.tx - m.position.x, dz = h.tz - m.position.z, L = Math.hypot(dx, dz), go = !!dv || (L > .15 && (h.w < 4 || far)); if (h.w <= 0) { const mom = herd[0]; h.w = rid ? .8 + Math.random() : 7 + Math.random() * 7; for (let i = 0; i < 8; i++) { h.tx = (h.baby ? mom.m.position.x : h.hx) + (Math.random() - .5) * (h.baby ? 2.4 : rid ? 8 : 4); h.tz = (h.baby ? mom.m.position.z : h.hz) + (Math.random() - .5) * (h.baby ? 2.4 : rid ? 11 : 6); if (N.clear(h.tx, h.tz, 1.5)) break; } }
      if (go && !dv) { const s = Math.min(L, (h.baby ? 1.1 : .8) * (rid ? 4.4 : far ? 5.5 : h.flee > 0 ? 2.8 : 1) * dt * k); m.position.x += dx / L * s; m.position.z += dz / L * s; if (far) { const q = WORLD.ashore(m.position.x, m.position.z, 1.1); m.position.x = q[0]; m.position.z = q[1]; } turn(m, Math.atan2(dx, dz), Math.min(1, dt * (rid ? 6 : 3))); } h.eat += ((go || rid || h.act ? 0 : .2) - h.eat) * Math.min(1, dt * 2); m.rotation.x = h.eat * (.75 + .25 * Math.sin(t * 2 + h.hx)); m.position.y = (h.man || far ? WORLD.landY(m.position.x, m.position.z) : Y) + (go ? Math.abs(Math.sin(t * (rid ? 10 : 6) + h.hx)) * (rid ? .13 : .07) * k : 0); if (h.hop > 0) { h.hop -= dt; m.position.y += Math.abs(Math.sin(h.hop * 8)) * .5 * k; } if (h.flee > 0) h.flee -= dt;
      if (h.act) { const a = h.act, u = a.t -= dt; if (a.k === 'shake') m.rotation.y += Math.cos(u * 20) * dt * 7 * k; else if (a.k === 'rear') m.rotation.x = -.42 * Math.sin(Math.max(0, Math.min(1, u / .7)) * Math.PI); else if (a.k === 'nod') m.rotation.x = .3 + Math.sin(u * 13) * .22; if (u <= 0) h.act = null; }
      if (h.rider) { const r = h.rider; r.position.set(m.position.x, m.position.y + .8, m.position.z); r.rotation.y = m.rotation.y; if ((h.ride -= dt) <= 0) { scene.remove(r); h.rider = null; h.ride = 0; h.man = 0; h.w = 2; if (N.onRide) N.onRide(h.i); } } }
    const ph = t / 6 % 1, pose = calm ? 2 : Math.floor(t / 6) % 4, sq = ph < .08 ? .85 + ph / .08 * .15 : 1; yogis.forEach((m, i) => { const g = M.geo('yoga_' + pose); if (m.geometry !== g) m.geometry = g; m.scale.y = .95 * sq * (1 + Math.sin(t * 1.6) * .012); });
    sailT += dt * k; sail.forEach((m, i) => { const u = sailT * .02 + i * 3.1416; m.position.set(38 + Math.sin(u) * 82, Math.sin(t * 1.3 + i * 2) * .09 * k, -112 + Math.cos(u) * 6); m.rotation.set(0, Math.atan2(Math.cos(u) * 82, -Math.sin(u) * 6), Math.sin(t * 1.1 + i) * .03 * k); });
    squid.forEach((b, i) => { b.m.position.y = Math.sin(t * 1.2 + i * 2) * .1 * k; b.m.rotation.z = Math.sin(t + i) * .025 * k; b.b.material.color.setScalar(.75 + night * .6); });
    // 불빛: 가로등, 한치배, 불턱, 집
    const on = Math.max(night, dusk * .45); glow.visible = on > .02; glow.material.opacity = on * .8; if (!glow.visible) return; let n = 0;
    const add = (x, y, z, s, c) => { if (n >= 48) return; mx.makeScale(s, 1, s).setPosition(x, y, z); glow.setMatrixAt(n, mx); glow.setColorAt(n++, cc.set(c)); };
    lampAt.forEach(([x, z, s, c]) => add(x, Y + .09, z, s * 1.7, c)); squid.forEach(b => { add(b.m.position.x, .5, b.m.position.z, 11, '#d9fff0'); add(b.m.position.x, 3, b.m.position.z, 5, '#ffffff'); });
    for (const b of S.state.blds) { const s = { bulteok: [6, '#ff8a3c'], minbak: [7, '#ffc46b'], cafe: [7, '#ffc46b'], hoe: [6.5, '#ffd99a'], market: [5.5, '#ffd99a'], kitchen: [5.5, '#ffb85c'], cheongsa: [3.4, '#ff7a7a'], light: [5, '#fff2c0'] }[b.k]; if (s) { const p = cellPos(b.k, b.c, b.r); add(p.x, Y + .11, p.z + (b.k === 'bulteok' ? 0 : .8), s[0], s[1]); } }
    glow.count = n; glow.instanceMatrix.needsUpdate = true; if (glow.instanceColor) glow.instanceColor.needsUpdate = true;
  };
  N.hop = m => { const h = herd.find(x => x.m === m); if (h) h.hop = .8; };
  // 조랑말: 누르면 말마다 다르게 반응하고, 태워 주는 말은 해녀를 태우고 목장을 한 바퀴 돕니다 (성격은 D.ponies)
  N.pony = m => { const h = herd.find(x => x.m === m); return h ? h.i : -1; }; N.ponyAt = i => herd[i] && [herd[i].m.position.x, herd[i].m.position.z]; N.ponyM = i => herd[i] && herd[i].m; N.riding = () => herd.findIndex(h => h.ride > 0); N.rideOff = () => { const h = herd.find(x => x.ride > 0); if (h) { h.ride = .001; h.man = 0; } };
  N.react = (i, k) => { const h = herd[i]; if (!h) return; if (k === 'hop') h.hop = .8; else if (k === 'bounce') h.hop = 1.6; else if (k === 'away') { h.flee = 5; h.w = 3.5; const sx = Math.random() < .5 ? -1 : 1; for (let n = 0; n < 8; n++) { h.tx = h.hx + sx * (2.5 + Math.random() * 2); h.tz = h.hz + (Math.random() - .5) * 9; if (N.clear(h.tx, h.tz, 1.5)) break; } } else h.act = { k, t: k === 'rear' ? .7 : 1.1 }; };
  N.ride = (i, skin, sec) => { const h = herd[i]; if (!h || h.rider || h.baby) return false; h.rider = M.make('diver_' + skin); h.rider.scale.setScalar(.95); scene.add(h.rider); h.ride = sec; h.w = 0; h.man = 0; return true; };
  window.SCENERY = N;
})();
