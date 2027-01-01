// 효과음은 모두 WebAudio로 합성합니다. 첫 터치 이후에만 소리가 납니다.
(function () {
  let ac, out, on = true, sea = null, hush = 0; const A = {};
  // 밤과 새벽(v가 1에 가까울수록)에는 파도 소리가 낮고 느리게 잦아듭니다
  A.hush = v => { hush = v; if (!sea) return; const a = ac.currentTime; sea.g.gain.setTargetAtTime(.12 - .07 * v, a, 2); sea.lg.gain.setTargetAtTime(.07 - .045 * v, a, 2); sea.lfo.frequency.setTargetAtTime(.13 - .06 * v, a, 2); sea.f.frequency.setTargetAtTime(700 - 280 * v, a, 2); };
  A.start = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 4 * Math.min(1, i / 8000, (n - i) / 8000); }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = ac.createGain(); g.gain.value = .12; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .13; lg.gain.value = .07; lfo.connect(lg).connect(g.gain); lfo.start(); s.connect(f).connect(g).connect(out); s.start(); sea = { f, g, lfo, lg }; A.hush(hush);
  };
  const tone = (f, t, dur, vol, type, f2) => { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type || 'sine'; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + dur); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + .015); g.gain.exponentialRampToValueAtTime(.001, a + dur); o.connect(g).connect(out); o.start(a); o.stop(a + dur + .05); };
  let lastW = 0;
  const fx = {
    tap: () => tone(520, 0, .09, .15, 'sine', 760), pop: () => { tone(380, 0, .12, .25, 'sine', 900); }, coin: () => { tone(988, 0, .09, .12, 'triangle'); tone(1319, .07, .22, .14, 'triangle'); },
    // 숨비소리: 물 위로 올라온 해녀가 참았던 숨을 내쉬는 휘파람
    sumbi: () => { if (ac && ac.currentTime - lastW < 2.5) return; if (ac) lastW = ac.currentTime; tone(1500, 0, .5, .07, 'sine', 2350); tone(2350, .42, .75, .06, 'sine', 1750); },
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .35, .16, 'triangle')), build: () => { tone(180, 0, .16, .3, 'triangle', 90); tone(660, .12, .2, .12, 'triangle'); }, no: () => tone(220, 0, .16, .12, 'triangle', 170),
    eco: () => [392, 494, 587, 740].forEach((f, i) => tone(f, i * .09, .6, .09)),
  };
  // ---- 배경음악: 다섯 음 가락 + 화음 + 리듬. 시간대마다 곡, 빠르기, 악기가 다릅니다 ----
  // 가락은 한 글자가 반 박: 숫자는 다섯 음계(도레미솔라도레미솔라)의 자리, '.'은 쉼
  const SCORE = {
    morning: { bpm: 92, chords: 'CGAF', mel: ['4.5.7.5.', '4...2.3.', '5.4.3.2.', '3.......', '4.5.7.8.', '7...5.4.', '3.4.5.3.', '5.......'], lead: 'bell', v: .075, arp: .028, bass: .07, pad: .016 },
    day:     { bpm: 116, chords: 'CAFG', mel: ['5.57.75.', '4.54.2..', '3.35.53.', '4.3.2...', '5.57.78.', '9.87.5..', '7.53.45.', '5...5...'], lead: 'uke', v: .085, arp: .034, bass: .11, pad: 0, strum: .03, shaker: .022, kick: .1 },
    dusk:    { bpm: 78, swing: .16, chords: 'FGEA', mel: ['7...5.4.', '5.......', '4...3.2.', '4.......', '7...8.7.', '5...4.5.', '3...4.3.', '2.......'], lead: 'warm', v: .08, arp: .026, bass: .09, pad: .022, shaker: .009 },
    after:   { bpm: 100, swing: .1, chords: 'FCGA', mel: ['5...7.5.', '4...2...', '3.5.4.3.', '2.......', '5...7.8.', '7...5...', '4.5.3.2.', '3.......'], lead: 'uke', v: .08, arp: .03, bass: .095, pad: .012, strum: .022, shaker: .014 },
    night:   { bpm: 54, chords: 'CFAF', mel: ['5.......', '4...7...', '5.......', '........', '7.......', '8...5...', '4.......', '........'], lead: 'box', v: .04, arp: .008, bass: .03, pad: .022 },
    dawn:    { bpm: 46, chords: 'FCAC', mel: ['7.......', '........', '5.......', '........', '4.......', '........', '5...7...', '........'], lead: 'box', v: .032, arp: 0, bass: .022, pad: .026 },
    rest:    { bpm: 70, swing: .2, chords: 'FAGC', mel: ['5...7...', '8.7.5...', '4...5...', '3.......', '5...7...', '9.8.7...', '5.4.3...', '4.......'], lead: 'warm', v: .07, arp: .022, bass: .07, pad: .026, shaker: .007 }, // 다 같이 쉬는 동안
    fest:    { bpm: 126, chords: 'CGAG', mel: ['5.557.5.', '4.5.4.2.', '5.557.8.', '7.5.7...', '9.998.7.', '8.7.5.4.', '5.7.5.4.', '5...5.5.'], lead: 'uke', v: .095, arp: .03, bass: .11, pad: 0, strum: .026, janggu: 1 },
  };
  const SEMI = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], hz = n => 261.63 * Math.pow(2, n / 12), CH = { C: [0, 4, 7], G: [-5, -1, 2], A: [-3, 0, 4], F: [-7, -3, 0], E: [-8, -5, -1] };
  let music = true, want = 'day', now = null, step = 0, due = 0;
  const LEAD = {
    bell: (f, t, v) => { tone(f * 2, t, .9, v * .6, 'sine'); tone(f * 6, t, .18, v * .12, 'sine'); tone(f, t, .5, v * .5, 'triangle'); },
    uke: (f, t, v) => { tone(f, t, .42, v, 'triangle'); tone(f * 2, t, .16, v * .45, 'sine'); tone(f * 3, t, .07, v * .2, 'sine'); },
    warm: (f, t, v) => { tone(f, t, 1.3, v, 'sine'); tone(f * 2, t, .8, v * .25, 'sine'); tone(f * 1.004, t, 1.2, v * .4, 'triangle'); },
    box: (f, t, v) => { tone(f * 2, t, 1.8, v, 'sine'); tone(f * 4, t, .7, v * .25, 'sine'); tone(f * 2, t + .36, 1.2, v * .28, 'sine'); },
  };
  const drum = (lo, t, v) => tone(lo ? 130 : 420, t, lo ? .26 : .06, v, lo ? 'sine' : 'triangle', lo ? 62 : 260);
  const playStep = t => { // 반 박 하나
    if (step % 8 === 0 && now !== want) { now = want; step = 0; } // 분위기는 마디가 바뀔 때 자연스럽게 넘어갑니다
    const m = SCORE[now], bar = Math.floor(step / 8) % 8, i = step % 8, c = CH[m.chords[bar % 4]], round = Math.floor(step / 64), n = m.mel[bar][i], e = 30 / m.bpm; t += i % 2 && m.swing ? e * m.swing : 0;
    if (n !== '.' && !(round % 3 === 2 && bar < 4)) LEAD[m.lead](hz(SEMI[+n]), t, m.v * (i % 4 ? .85 : 1)); // 세 바퀴마다 앞부분은 반주만 남겨 숨을 돌립니다
    if (m.arp) LEAD.uke(hz(c[[0, 1, 2, 1][i % 4]] + (i > 3 && round % 2 ? 12 : 0)), t, m.arp);
    if (m.bass && (i === 0 || (i === 4 && m.bpm > 70) || (i === 7 && m.bpm > 110))) tone(hz(c[i === 4 ? 2 : 0] - 12), t, e * 2.2, m.bass, 'triangle');
    if (m.pad && i === 0) c.forEach(k => { const o = ac.createOscillator(), g = ac.createGain(), L = e * 8; o.type = 'triangle'; o.frequency.value = hz(k); g.gain.setValueAtTime(0, ac.currentTime + t); g.gain.linearRampToValueAtTime(m.pad, ac.currentTime + t + L * .4); g.gain.linearRampToValueAtTime(0, ac.currentTime + t + L * 1.1); o.connect(g).connect(out); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + L * 1.15); });
    if (m.strum && i % 4 === 2) c.forEach((k, j) => LEAD.uke(hz(k + 12), t + j * .014, m.strum));
    if (m.shaker) tone(5200 + (i % 2) * 900, t, .035, m.shaker * (i % 2 ? .6 : 1), 'triangle');
    if (m.kick && i % 4 === 0) drum(1, t, m.kick);
    if (m.janggu) { if (i === 0) { drum(1, t, .26); drum(0, t, .1); } else if (i === 3 || i === 4) drum(1, t, .15); else if (i !== 1) drum(0, t, .08); }
    step++; return e;
  };
  setInterval(() => { if (!ac || !on || !music || ac.state !== 'running') return; if (due < ac.currentTime) due = ac.currentTime + .08; while (due < ac.currentTime + .3) due += playStep(due - ac.currentTime); }, 100);
  A.music = v => { music = v; };
  A.mood = k => { want = k; }; fx.neigh = p => { p = p || 1; tone(520 * p, 0, .5, .09, 'sawtooth', 900 * p); tone(880 * p, .18, .6, .07, 'sawtooth', 330 * p); }; // p: 말마다 다른 목소리 높이 fx.cut = () => [0, .18, .36, .54].forEach(t => tone(900, t, .04, .08, 'triangle', 300));
  // 인어의 노래: 떨림이 있는 부드러운 목소리
  fx.mersong = () => [[659, 0, .7], [784, .55, .6], [988, 1, .9], [880, 1.75, .6], [784, 2.2, .6], [988, 2.65, .5], [1175, 3.05, 1.3]].forEach(([f, t, d]) => { if (!ac || !on) return; const a = ac.currentTime + t, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(); o.frequency.setValueAtTime(f * .97, a); o.frequency.linearRampToValueAtTime(f, a + .12); v.frequency.value = 5.5; vg.gain.value = f * .009; v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.13, a + .14); g.gain.linearRampToValueAtTime(.001, a + d); o.connect(g).connect(out); o.start(a); v.start(a); o.stop(a + d + .05); v.stop(a + d + .05); tone(f / 2, t, d, .04, 'triangle'); });
  fx.thunder = () => { for (let i = 0; i < 7; i++) tone(78 - i * 6, .25 + i * .13, .5, .1 - i * .01, 'sine', 34); };
  fx.splash = () => { for (let i = 0; i < 9; i++) tone(900 - i * 70, i * .035, .12, .05, 'triangle', 240); tone(240, 0, .35, .16, 'sine', 90); };
  A.play = (k, a) => fx[k] && fx[k](a); A.set = v => { on = v; if (out) out.gain.value = v ? .5 : 0; };
  A.pause = v => { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); };
  window.SFX = A;
})();
