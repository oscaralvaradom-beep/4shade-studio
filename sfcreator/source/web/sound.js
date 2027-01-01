// SFCreator · sound: instruments, songs and effects for the sound unit of the Super Nintendo (S-DSP), and how they are packed.
(function (root) {
const M = {}, need = (n, f) => root[n] || require(f), SPC = need('SFSPC', './sounddrv.js');
M.ROWS = 32; M.CH = 6; M.MAX_INS = 15; M.MAX_SFX = 32;
M.SFX_NAMES = ['Empezar', 'Menú / letra', 'Tomar objeto', 'Bola perdida / fallo', 'Puerta', 'Acertijo resuelto', 'Lanzar bola', 'No se puede', 'Flipper', 'Bumper', 'Slingshot', 'Blanco', 'Carril', 'Molinete', 'Premio', 'Bono'];
M.NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
M.FX = [[0, 'Nada'], [1, 'Arpegio (xy = semitonos)'], [2, 'Desliza arriba'], [3, 'Desliza abajo'], [4, 'Vibrato (x velocidad, y profundidad)'], [8, 'Izquierda-derecha (00 a 14)'], [12, 'Volumen (0 a F)'], [13, 'Saltar al siguiente patrón'], [15, 'Tempo (cuadros por fila)']];
M.noteName = (n) => !n ? '···' : n === 0x7F ? '===' : M.NOTE_NAMES[(n - 1) % 12] + Math.floor((n - 1) / 12);
M.note = (s) => { const m = /^([A-G])(#?)(\d)$/.exec(s); return m ? 1 + +m[3] * 12 + 'C D EF G A B'.indexOf(m[1]) + (m[2] ? 1 : 0) : 0; };
// ---------- samples: a cycle of a tone takes 32 points; the drums are free ----------
const TAU = Math.PI * 2; let seed = 1; const rnd = () => ((seed = seed * 16807 % 2147483647) / 1073741823.5) - 1;
const cyc = (f) => ({ w: Float32Array.from({ length: 32 }, (_, i) => f((i + .5) / 32)), loop: 0 });
const harm = (list) => cyc(t => list.reduce((a, v, k) => a + v * Math.sin(TAU * (k + 1) * t), 0));
const evolve = (cycles, amp, ph = () => 0) => { const n = cycles * 32, w = new Float32Array(n), last = n - 32; for (let i = 0; i < n; i++) { const c = Math.min(i, last) / last; let v = 0; for (let k = 1; k < 13; k++) v += amp(k, c) * Math.sin(TAU * k * i / 32 + ph(k)); w[i] = v; } return { w, loop: last }; };
const chorus = (cycles, amp, det) => { const n = cycles * 32, w = new Float32Array(n); for (let k = 1; k < 12; k++) for (const d of det) { const f = (k * cycles + d * k) / n, p = k * 1.7 + d * 2.3; for (let i = 0; i < n; i++) w[i] += amp(k) * Math.sin(TAU * f * i + p); } return { w, loop: 0 }; };
const drum = (n, f) => { seed = 77; const w = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) w[i] = f(i / 16744, rnd(), i / n) * Math.min(1, (n - i) / 60); return { w, loop: -1 }; };
M.SAMPLES = [
  ['Seno', () => harm([1])], ['Triángulo', () => cyc(t => 1 - 4 * Math.abs(((t + .25) % 1) - .5))], ['Sierra', () => harm([1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8, 1 / 9, 1 / 10])], ['Cuadrada', () => harm([1, 0, 1 / 3, 0, 1 / 5, 0, 1 / 7, 0, 1 / 9])], ['Pulso', () => harm([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => Math.sin(Math.PI * k * .22) / k * 1.6))], ['Órgano', () => harm([1, .6, .5, .5, 0, .25, 0, .35])],
  ['Piano', () => evolve(40, (k, c) => Math.pow(k, -1.25) * Math.exp(-c * k * .75) * (k % 7 ? 1 : .2))], ['Bajo', () => evolve(16, (k, c) => Math.pow(k, -.9) * Math.exp(-c * (k - 1) * 1.1))], ['Guitarra', () => evolve(36, (k, c) => Math.sin(Math.PI * k * .2) / Math.pow(k, .8) * Math.exp(-c * k * .6) * 1.4)], ['Guitarra eléctrica', () => { const s = chorus(16, k => 1 / k, [0, 1]); s.w = s.w.map(v => Math.tanh(v * 2.2)); return s; }],
  ['Cuerdas', () => chorus(48, k => Math.pow(k, -1.15), [-1, 0, 1])], ['Coro', () => chorus(32, k => [0, 1, .55, .7, .35, .12, .06, .05, .1, .06, 0, 0][k] || 0, [-1, 0, 1])], ['Flauta', () => harm([1, .32, .12, .04])], ['Trompeta', () => evolve(12, (k, c) => Math.pow(k, -.6) * Math.exp(-(1 - Math.min(1, c * 3)) * k * .5) * Math.exp(-k * .12))], ['Campana', () => { const n = 32 * 48, w = new Float32Array(n), P = [[1, 1, 1], [2, .6, 2], [3, .4, 3], [5.4375, .5, 4], [8.9375, .3, 7]]; for (let i = 0; i < n; i++) for (const [f, a, d] of P) w[i] += a * Math.sin(TAU * f * i / 32) * (d > 1 ? Math.exp(-i / n * d * 1.6) * (1 - i / n) : 1); return { w, loop: n - 32 }; }],
  ['Bombo', () => drum(2400, (t, r) => Math.sin(TAU * (48 * t + 5.2 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 17) * 1.2 + r * .3 * Math.exp(-t * 300))], ['Caja', () => drum(2600, (t, r) => r * .8 * Math.exp(-t * 22) + (Math.sin(TAU * 185 * t) + Math.sin(TAU * 290 * t) * .6) * Math.exp(-t * 30) * .7)],
  ['Platillo cerrado', () => { let p = 0; return drum(800, (t, r) => { const v = r - p; p = r; return v * .7 * Math.exp(-t * 90); }); }], ['Platillo abierto', () => { let p = 0; return drum(3600, (t, r) => { const v = r - p; p = r; return v * .6 * Math.exp(-t * 14); }); }], ['Tom', () => drum(2800, (t, r) => Math.sin(TAU * (90 * t + 2.2 * (1 - Math.exp(-t * 22)))) * Math.exp(-t * 13) + r * .1 * Math.exp(-t * 60))], ['Palmada', () => drum(1800, (t, r) => r * (Math.exp(-((t * 100) % 1) * 3) * (t < .03 ? 1 : 0) + (t >= .03 ? Math.exp(-(t - .03) * 30) : 0)))]
];
const cache = {};
M.sampleWave = (s, custom) => { if (s < 100) { const q = M.SAMPLES[s] || M.SAMPLES[0]; return cache[s] || (cache[s] = q[1]()); } const c = custom && custom[s - 100]; if (!c) return M.sampleWave(0); if (!c.w) { const b = atob(c.d); Object.defineProperty(c, 'w', { value: Float32Array.from(b, ch => ((ch.charCodeAt(0) ^ 128) - 128) / 127), enumerable: false, configurable: true }); } return { w: c.w, loop: c.loop === undefined ? -1 : c.loop }; };
// ---------- BRR: blocks of 16 points in 9 bytes ----------
M.brr = (smp) => {
  const key = smp.brr; if (key) return key; let mx = 0; for (const v of smp.w) mx = Math.max(mx, Math.abs(v)); const g = mx ? 13500 / mx : 0, n = Math.max(16, Math.ceil(smp.w.length / 16) * 16), src = new Int32Array(n); for (let i = 0; i < smp.w.length; i++) src[i] = Math.round(smp.w[i] * g); const o = new Uint8Array(n / 16 * 9), lb = smp.loop >= 0 ? smp.loop >> 4 : -1; let a = 0, b = 0;
  for (let k = 0; k < n / 16; k++) {
    let best = null; for (let f = 0; f < (k === 0 || k === lb ? 1 : 4); f++) for (let sh = 0; sh < 13; sh++) { let p1 = a, p2 = b, e = 0; const nb = []; for (let i = 0; i < 16; i++) { const t = src[k * 16 + i] >> 1; let pr = 0; if (f === 1) pr = p1 + (-p1 >> 4); else if (f === 2) pr = p1 * 2 + (-(p1 * 3) >> 5) - p2 + (p2 >> 4); else if (f === 3) pr = p1 * 2 + (-(p1 * 13) >> 6) - p2 + (p2 * 3 >> 4); let q = Math.round((t - pr) * 2 / (1 << sh)); q = Math.max(-8, Math.min(7, q)); let v = ((q << sh) >> 1) + pr; if (v > 32767 || v < -32768) e += 1e12; v = v << 17 >> 17; e += (v - t) ** 2; if (e > (best ? best.e : 1e18)) break; nb.push(q & 15); p2 = p1; p1 = v; } if (nb.length === 16 && (!best || e < best.e)) best = { e, f, sh, nb, p1, p2 }; }
    a = best.p1; b = best.p2; const end = k === n / 16 - 1; o[k * 9] = best.sh << 4 | best.f << 2 | (end ? (lb >= 0 ? 3 : 1) : 0); for (let i = 0; i < 8; i++) o[k * 9 + 1 + i] = best.nb[i * 2] << 4 | best.nb[i * 2 + 1];
  }
  const r = { bytes: o, loop: lb >= 0 ? lb * 9 : 0 }; Object.defineProperty(smp, 'brr', { value: r, enumerable: false, configurable: true }); return r;
};
// ---------- the project's own ----------
const I = (name, smp, vol, a, d, s, r, tr = 0, fx = 0, prm = 0) => ({ name, smp, vol, a, d, s, r, tr, fx, prm });
M.defaultInstruments = () => [I('Melodía', 13, 78, 13, 3, 5, 6, 0, 4, 0x33), I('Piano', 6, 86, 15, 2, 4, 14), I('Bajo', 7, 100, 15, 3, 5, 10), I('Bombo', 15, 120, 15, 7, 7, 0, 12), I('Caja', 16, 96, 15, 7, 7, 0, 12), I('Platillo', 17, 60, 15, 7, 7, 0, 12), I('Cuerdas', 10, 62, 8, 3, 6, 0), I('Guitarra eléctrica', 9, 52, 15, 2, 5, 8), I('Campana', 14, 64, 15, 3, 3, 13), I('Flauta', 12, 80, 10, 3, 6, 4, 0, 4, 0x33), I('Coro', 11, 62, 9, 3, 6, 0), I('Órgano', 5, 60, 14, 3, 6, 4), I('Guitarra', 8, 84, 15, 2, 3, 13), I('Platillo abierto', 18, 58, 15, 7, 7, 0, 12), I('Pulso', 4, 56, 15, 3, 4, 10)];
const st = (len, ins, note, vol, sl = 0) => ({ len, ins, note, vol, sl }), N = (s) => M.note(s);
M.defaultSfx = () => [
  [st(5, 15, N('C5'), 90), st(5, 15, N('E5'), 90), st(5, 15, N('G5'), 90), st(16, 15, N('C6'), 90)], [st(2, 15, N('A5'), 45), st(1, 15, N('A5'), 20)], [st(4, 9, N('E6'), 90), st(14, 9, N('B6'), 90)], [st(10, 8, N('E3'), 100, -4), st(12, 8, N('C3'), 100, -5), st(24, 8, N('G2'), 100, -5)],
  [st(3, 4, N('C4'), 110), st(3, 0, 12, 60), st(6, 5, N('F3'), 80)], [st(5, 9, N('G5'), 90), st(5, 9, N('C6'), 90), st(5, 9, N('E6'), 90), st(22, 9, N('G6'), 95)], [st(3, 0, 20, 90), st(16, 1, N('C3'), 80, 40)], [st(5, 15, N('D#3'), 90), st(3, 15, 1, 0), st(9, 15, N('D#3'), 90)],
  [st(2, 0, 24, 80), st(3, 4, N('G4'), 90)], [st(2, 15, N('C5'), 100, 60), st(5, 9, N('G5'), 100, -30)], [st(2, 0, 28, 80), st(4, 8, N('C5'), 90, -40)], [st(3, 9, N('C6'), 100), st(8, 9, N('G5'), 90)], [st(8, 9, N('E6'), 80)], [st(2, 15, N('E6'), 60)],
  [st(4, 15, N('C5'), 90), st(4, 15, N('E5'), 90), st(4, 15, N('G5'), 90), st(4, 15, N('C6'), 90), st(4, 15, N('G5'), 90), st(18, 15, N('C6'), 95)], [st(3, 15, N('G5'), 80), st(6, 15, N('C6'), 80)]
].map(steps => ({ steps }));
M.blankPat = () => ({ rows: Array.from({ length: M.ROWS * M.CH }, () => [0, 0, 0, 0]) });
// a pattern from strings: C5 note, . nothing, - silence; on the drums K S H O; "x8" at the start = one step every so many rows
const pat = (chs) => { const p = M.blankPat(); chs.forEach((c, ch) => { if (!c) return; const [ins, str, vol] = c; let r = 0; str.trim().split(/\s+/).forEach(t => { const m = /^([^:]+?)(?::(\d+))?$/.exec(t), q = p.rows[r * M.CH + ch]; if (r < M.ROWS && t !== '.') { if (m[1] === '-') q[0] = 0x7F; else if (m[1] !== '.') { const d = { K: [N('C4'), 4], S: [N('C4'), 5], H: [N('C4'), 6], O: [N('C4'), 14] }[m[1]]; if (d) { q[0] = d[0]; q[1] = d[1]; } else { q[0] = N(m[1]); q[1] = ins; } if (vol) { q[2] = 12; q[3] = vol; } } } r += +(m[2] || 1); }); }); return p; };
const D1 = [0, 'K H K:0 H S H H K K H K H S H H O '.replace('K:0', 'H') + 'K H H H S H H K K H K H S S H O'], D2 = [0, 'K . H . S . H . K . H K S . H . K . H . S . H . K . H K S . S S'], D3 = [0, 'K:4 H:4 S:4 H:4 K:4 H:2 K:2 S:4 H:4'];
const arp = (a, n = 8) => Array.from({ length: n }, () => a).join(' '), bass = (a) => a.split(' ').map(n => `${n} . ${n} ${n.replace(/\d/, d => +d + 1)}`).join(' ');
M.defaultMusic = (genre) => {
  const pin = [
    pat([[1, 'E5:3 E5:3 D5:2 E5:3 G5:3 A5:2 G5:3 E5:3 D5:2 E5:8'], [8, 'E3:8 E3:8 G3:8 A3:8'], [3, bass('E2 E2 E2 E2 G2 G2 A2 A2')], D1, [15, arp('E5 G5 B5 G5', 4) + ' ' + arp('G5 B5 D6 B5', 2) + ' ' + arp('A5 C6 E6 C6', 2), 5], [7, 'E4:16 G4:8 A4:8']]),
    pat([[1, 'A5:3 A5:3 G5:2 A5:3 C6:3 D6:2 B5:3 G5:3 E5:2 D5:4 E5:4'], [8, 'A3:8 A3:8 C4:8 B3:8'], [3, bass('A2 A2 A2 A2 C3 C3 B2 B2')], D1, [15, arp('A5 C6 E6 C6', 4) + ' ' + arp('G5 C6 E6 C6', 2) + ' ' + arp('F#5 B5 D6 B5', 2), 5], [7, 'A4:16 C5:8 B4:8']]),
    pat([null, [8, 'E3:3 E3:3 G3:2 E3:3 A3:3 B3:2 E3:3 E3:3 D3:2 E3:8'], [3, 'E2:3 E2:3 G2:2 E2:3 A2:3 B2:2 E2:3 E2:3 D2:2 E2:8'], D2, [9, 'E6:8 B5:8 G5:8 B5:8'], [11, 'E4:16 D4:16']]),
    pat([[1, 'C6:6 B5:6 G5:4 A5:6 G5:6 E5:4'], [8, 'C4:8 G3:8 A3:8 E3:8'], [3, bass('C3 C3 G2 G2 A2 A2 E2 E2')], D1, [2, 'C5 E5 G5 E5 C5 E5 G5 E5 B4 D5 G5 D5 B4 D5 G5 D5 A4 C5 E5 C5 A4 C5 E5 C5 G4 B4 E5 B4 G4 B4 E5 B4', 8], [7, 'E4:8 D4:8 C4:8 B3:8']]),
  ];
  const adv = [
    pat([[10, 'E5:6 G5:2 F#5:4 E5:4 B4:12 .:4'], [13, 'E4:2 G4:2 B4:2 G4:2 E4:2 G4:2 B4:2 G4:2 D4:2 G4:2 B4:2 G4:2 D4:2 G4:2 B4:2 G4:2'], [3, 'E2:12 B2:4 G2:12 D2:4'], [0, '.:32'], [7, 'B3:16 G3:16'], [7, 'E4:16 D4:16']]),
    pat([[10, 'C5:6 E5:2 D5:4 C5:4 B4:8 A4:4 F#4:4'], [13, 'C4:2 E4:2 G4:2 E4:2 C4:2 E4:2 G4:2 E4:2 B3:2 D#4:2 F#4:2 D#4:2 B3:2 D#4:2 A4:2 F#4:2'], [3, 'C3:12 G2:4 B2:12 F#2:4'], [0, '.:32'], [7, 'G3:16 F#3:16'], [7, 'C4:16 D#4:16']]),
    pat([[9, 'E6:4 D6:4 B5:8 G5:4 A5:4 B5:8'], [13, 'A3:2 C4:2 E4:2 C4:2 A3:2 C4:2 E4:2 C4:2 G3:2 B3:2 E4:2 B3:2 G3:2 B3:2 E4:2 B3:2'], [3, 'A2:12 E2:4 E2:12 B2:4'], D3, [11, 'E4:16 G4:16'], [11, 'C4:16 B3:16']]),
  ];
  const title = [pat([[1, 'E5:4 B5:4 A5:2 G5:2 F#5:4 G5:4 E5:4 D5:8'], [8, 'E3:8 D3:8 C3:8 D3:8'], [3, bass('E2 E2 D2 D2 C2 C2 D2 D2')], D2, [9, 'B5:4 E6:4 A5:4 D6:4 G5:4 C6:4 A5:4 D6:4'], [7, 'G4:8 F#4:8 E4:8 F#4:8']]), pat([[1, 'E5:4 B5:4 C6:2 B5:2 A5:4 B5:12 .:4'], [8, 'E3:8 A3:8 E3:16'], [3, bass('E2 E2 A2 A2 E2 E2 E2 E2')], D2, [9, 'B5:4 E6:4 C6:4 E6:4 B5:4 G5:4 E5:8'], [7, 'G4:8 E4:8 G4:16']])];
  const over = [pat([[1, 'E5:4 D5:4 C5:4 B4:4 A4:4 G4:4 E4:8'], [2, 'E3:8 A3:8 C4:4 B3:4 E3:8'], [3, 'E2:8 A2:8 C3:4 B2:4 E2:8'], null, [7, 'G4:16 E4:16']])], end = [pat([[1, 'G5:4 E5:4 C5:4 E5:4 G5:4 C6:12'], [2, arp('C4 E4 G4 E4', 2) + ' ' + arp('A3 C4 E4 C4', 2) + ' ' + arp('F3 A3 C4 A3', 2) + ' ' + arp('G3 B3 D4 B3', 2)], [3, 'C3:8 A2:8 F2:8 G2:8'], D3, [9, 'C6:8 E6:8 F6:8 G6:8'], [7, 'E4:8 C4:8 A4:8 B4:8']]), pat([[1, 'A5:4 F5:4 D5:4 F5:4 E5:4 D5:4 C5:8'], [2, arp('F3 A3 C4 A3', 2) + ' ' + arp('G3 B3 D4 B3', 2) + ' ' + arp('C4 E4 G4 E4', 4)], [3, 'F2:8 G2:8 C3:16'], D3, [9, 'A5:8 B5:8 C6:16'], [7, 'F4:8 G4:8 E4:16']])];
  const race = [
    pat([[1, 'A5:3 A5:1 A5:2 C6:2 E6:4 D6:2 C6:2 B5:3 G5:1 B5:2 D6:2 C6:4 B5:4'], [8, 'A3:8 C4:8 G3:8 E3:8'], [3, bass('A2 A2 F2 F2 G2 G2 E2 E2')], D1, [15, arp('A4 C5 E5 C5', 2) + ' ' + arp('F4 A4 C5 A4', 2) + ' ' + arp('G4 B4 D5 B4', 2) + ' ' + arp('E4 G4 B4 G4', 2), 6], [7, 'A4:8 F4:8 G4:8 E4:8']]),
    pat([[1, 'E6:6 D6:2 C6:4 E6:4 D6:6 B5:2 G5:4 B5:4'], [8, 'F3:8 A3:8 G3:8 B3:8'], [3, bass('F2 F2 A2 A2 G2 G2 B2 B2')], D1, [15, arp('F4 A4 C5 A4', 2) + ' ' + arp('A4 C5 E5 C5', 2) + ' ' + arp('G4 B4 D5 B4', 2) + ' ' + arp('B4 D5 G5 D5', 2), 6], [7, 'F4:8 A4:8 G4:8 B4:8']]),
    pat([null, [8, 'A3:3 A3:3 E3:2 A3:3 C4:3 D4:2 F3:3 F3:3 C4:2 G3:4 E3:4'], [3, bass('A2 A2 A2 A2 F2 F2 G2 E2')], D2, [9, 'E6:8 C6:8 A5:8 B5:8'], [11, 'A4:16 F4:8 G4:8']]),
  ];
  const fight = [
    pat([[1, 'A4:3 C5:1 D5:2 E5:2 D5:2 C5:2 A4:4 G4:3 A4:1 C5:2 D5:2 C5:2 A4:2 G4:4'], [8, 'A3:3 A3:3 E3:2 A3:8 G3:3 G3:3 D3:2 G3:8'], [3, bass('A2 A2 A2 C3 G2 G2 G2 E2')], D1, [10, 'A5:12 .:4 G5:12 .:4'], [7, 'E4:16 D4:16']]),
    pat([[1, 'E5:3 D5:1 E5:2 G5:2 E5:4 D5:2 C5:2 D5:3 C5:1 D5:2 E5:2 C5:2 A4:6'], [8, 'F3:3 F3:3 C3:2 F3:8 G3:3 G3:3 D3:2 A3:8'], [3, bass('F2 F2 F2 C3 G2 G2 A2 A2')], D1, [10, 'C6:4 A5:4 G5:8 B5:4 G5:4 A5:8'], [7, 'A4:16 B4:8 C5:8']]),
    pat([null, [8, 'A3:3 A3:3 C4:2 D4:3 C4:3 A3:2 G3:3 G3:3 A3:2 E3:8'], [3, bass('A2 A2 D3 D3 G2 G2 E2 E2')], D2, [10, 'E5:2 G5:2 A5:4 C6:2 A5:2 G5:4 E5:2 D5:2 E5:4 G5:8'], [11, 'A4:16 E4:16']]),
  ], sfxs = M.defaultSfx(); if (genre === 'fight') [[6, 'Defensa', [[2, 0, 30, 90, 0], [4, 5, 60, 80, -10]]], [8, 'Golpe al aire', [[3, 0, 22, 44, 0], [4, 0, 27, 58, 0], [3, 0, 24, 26, 0]]], [9, 'Golpe', [[2, 0, 27, 112, 0], [6, 5, 42, 114, -22]]], [10, 'Golpe fuerte', [[3, 0, 24, 122, 0], [8, 4, 38, 124, -26], [5, 0, 12, 70, 0]]], [11, 'Gong', [[40, 9, 40, 110, 0], [30, 9, 40, 60, 0]]], [12, 'Sube de nivel', [[4, 9, 60, 84, 0], [4, 9, 64, 84, 0], [12, 9, 69, 90, 0]]]].forEach(([i, name, L]) => { sfxs[i] = { ...sfxs[i], name, steps: L.map(([len, ins, note, vol, sl]) => ({ len, ins, note, vol, sl })) }; });
  const game = genre === 'fight' ? fight : genre === 'race' ? race : genre === 'adv' ? adv : pin, songs = [{ name: 'Título', speed: 7, loop: 0, order: [0, 1] }, { name: genre === 'race' ? 'Carrera' : genre === 'adv' ? 'Misterio' : genre === 'fight' ? 'Pelea' : 'Mesa', speed: genre === 'race' || genre === 'fight' ? 5 : genre === 'adv' ? 9 : 6, loop: 0, order: genre === 'race' ? [4, 2, 2, 3, 3, 2, 3] : genre === 'adv' ? [2, 3, 2, 3, 4, 3] : genre === 'fight' ? [4, 2, 2, 3, 3, 4, 2, 3] : [2, 2, 3, 3, 4, 5, 2, 3, 4, 5] }], n = 2 + game.length; songs.push({ name: 'Fin del juego', speed: 8, loop: -1, order: [n] }, { name: 'Final feliz', speed: 7, loop: 0, order: [n + 1, n + 2] });
  return { instruments: M.defaultInstruments(), samples: [], patterns: [...title, ...game, ...over, ...end], songs, sfx: sfxs, assign: { title: 0, over: 2, end: 3 } };
};
// ---------- to the console ----------
M.volOf = (mu) => ['music', 'sfx'].map(k => { const v = mu.vol && mu.vol[k] !== undefined ? +mu.vol[k] : 100; return Math.round(Math.max(0, Math.min(100, isNaN(v) ? 100 : v)) * 2.55); });
// An effect that is a recording (f.wav = its place in mu.samples) becomes one step with an instrument of its own.
M.LO = 8372; M.HI = 16744; M.NONE = 31; M.MAXSEC = 4; // recordings per second of the two qualities; the effect that is never heard; the longest one
M.secs = (q) => q ? (q.w ? q.w.length : Math.floor(q.d.length * 3 / 4)) / (q.lo ? M.LO : M.HI) : 0;
M.flat = (mu) => { const ins = mu.instruments.slice(), sfx = mu.sfx.slice(0, M.MAX_SFX).map(f => { const q = f && f.wav !== undefined && mu.samples[f.wav]; if (!q) return f; if (ins.length > 31) throw new Error('hay demasiados sonidos importados'); ins.push({ smp: 100 + f.wav, vol: 100, a: 15, d: 7, s: 7, r: 0, tr: 0, fx: 0, prm: 0 }); return { steps: [{ len: Math.max(1, Math.min(255, Math.ceil(M.secs(q) * 60))), ins: ins.length, note: q.lo ? 49 : 61, vol: f.vol === undefined ? 110 : f.vol, sl: 0 }] }; }); return { ...mu, instruments: ins, sfx }; };
// A recorded song: s.pcm = { g: thousands of points per second / 4, n: blocks, vol, d: its blocks in base64 }. It stays in the cartridge and is sent while it plays.
M.QUAL = [[2, 'Ligera'], [3, 'Media'], [4, 'Alta']]; M.RATE = (g) => g * 4000; M.digSecs = (c) => c.n * 16 / M.RATE(c.g); M.digSize = (g, sec) => Math.ceil(sec * M.RATE(g) / 16) * 9;
const digMemo = new Map(); M.digBytes = (c) => { let b = digMemo.get(c.d); if (!b) { b = Uint8Array.from(atob(c.d), q => q.charCodeAt(0)); if (digMemo.size > 15) digMemo.clear(); digMemo.set(c.d, b); } return b; };
// to another speed, with nothing left over what the new one can hold
M.resample = (w, from, to) => {
  const k = from / to, cut = Math.min(1, 1 / k) * .94, half = Math.ceil(12 * Math.max(1, k)), P = 64, T = [], n = Math.floor(w.length / k), o = new Float32Array(n); for (let p = 0; p <= P; p++) { const t = new Float32Array(half * 2); let s = 0; for (let i = 0; i < half * 2; i++) { const x = i - half + 1 - p / P, a = Math.PI * x * cut, v = (Math.abs(x) < 1e-6 ? 1 : Math.sin(a) / a) * (Math.abs(x) >= half ? 0 : .42 + .5 * Math.cos(Math.PI * x / half) + .08 * Math.cos(2 * Math.PI * x / half)); t[i] = v; s += v; } T.push(t.map(v => v / s)); }
  for (let i = 0; i < n; i++) { const x = i * k, b = Math.floor(x), t = T[Math.round((x - b) * P)], at = b - half + 1; let v = 0; for (let j = Math.max(0, -at), e = Math.min(half * 2, w.length - at); j < e; j++) v += w[at + j] * t[j]; o[i] = v; } return o;
};
// points from -1 to 1 to blocks; rest() is called now and then so that the page goes on
M.digEncode = async (w0, rest) => {
  const N = Math.floor(w0.length / 64) * 4, o = new Uint8Array(N * 9), src = new Float32Array(N * 16); let mx = 0, a = 0, b = 0; for (let i = 0; i < src.length; i++) { const v = w0[i] * 1.24 - ((w0[i - 1] || 0) + (w0[i + 1] || 0)) * .12; src[i] = v; mx = Math.max(mx, Math.abs(v)); } /* the chip dulls the treble: a little more of it */ const g = mx ? 12000 / mx : 0; for (let i = 0; i < src.length; i++) src[i] = Math.round(src[i] * g);
  const nb = new Int32Array(16), bn = new Int32Array(16);
  for (let k = 0; k < N; k++) {
    let be = Infinity, bf = 0, bs = 0, b1 = 0, b2 = 0; const at = k * 16;
    for (let f = 0; f < (k ? 4 : 1); f++) {
      let q1 = a, q2 = b, pk = 0; for (let i = 0; i < 16; i++) { const t = src[at + i], pr = f === 0 ? 0 : f === 1 ? q1 * .9375 : f === 2 ? q1 * 1.90625 - q2 * .9375 : q1 * 1.796875 - q2 * .8125; pk = Math.max(pk, Math.abs(t - pr)); q2 = q1; q1 = t; } let s0 = 0; while (s0 < 12 && pk * 2 / (1 << s0) > 7.5) s0++;
      for (let sh = Math.max(0, s0 - 1); sh <= Math.min(12, s0 + 1); sh++) {
        let p1 = a, p2 = b, e = 0, i = 0; for (; i < 16; i++) { const t = src[at + i]; let pr = 0; if (f === 1) pr = p1 + (-p1 >> 4); else if (f === 2) pr = p1 * 2 + (-(p1 * 3) >> 5) - p2 + (p2 >> 4); else if (f === 3) pr = p1 * 2 + (-(p1 * 13) >> 6) - p2 + (p2 * 3 >> 4); let q = Math.round((t - pr) * 2 / (1 << sh)); q = q < -8 ? -8 : q > 7 ? 7 : q; const v = ((q << sh) >> 1) + pr; if (v > 16383 || v < -16384) { e = Infinity; break; } e += (v - t) * (v - t); if (e >= be) break; nb[i] = q & 15; p2 = p1; p1 = v; }
        if (i === 16 && e < be) { be = e; bf = f; bs = sh; b1 = p1; b2 = p2; bn.set(nb); }
      }
    }
    a = b1; b = b2; o[k * 9] = bs << 4 | bf << 2; for (let i = 0; i < 8; i++) o[k * 9 + 1 + i] = bn[i * 2] << 4 | bn[i * 2 + 1]; if (rest && !(k & 4095)) await rest(k / N);
  } return o;
};
M.digDecode = (o) => { const N = o.length / 9 | 0, w = new Float32Array(N * 16); let p1 = 0, p2 = 0; for (let k = 0; k < N; k++) { const h = o[k * 9], sh = h >> 4, f = h >> 2 & 3; for (let i = 0; i < 16; i++) { const c = o[k * 9 + 1 + (i >> 1)], q = (i & 1 ? c << 28 : c << 24) >> 28; let v = (q << sh) >> 1; if (f === 1) v += p1 + (-p1 >> 4); else if (f === 2) v += p1 * 2 + (-(p1 * 3) >> 5) - p2 + (p2 >> 4); else if (f === 3) v += p1 * 2 + (-(p1 * 13) >> 6) - p2 + (p2 * 3 >> 4); p2 = p1; p1 = v; w[k * 16 + i] = v / 16384; } } return w; };
M.digGood = (c) => c && typeof c.d === 'string' && [2, 3, 4].includes(c.g) && Number.isInteger(c.n) && c.n > 0 && !(c.n & 3) && c.d.length === Math.ceil(c.n * 9 / 3) * 4;
M.serialize = (mu00) => {
  const digs = mu00.songs.some(s => s.pcm), mu0 = digs ? { ...mu00, songs: mu00.songs.map(s => s.pcm ? { ...s, order: [] } : s) } : mu00;
  const mu = M.flat(mu0);
  const drv = Uint8Array.from(atob(SPC.b), c => c.charCodeAt(0)), D = SPC.data, o = new Uint8Array(0xE000 - 0x200); o.set(drv); let at = D + 10; const V = M.volOf(mu); o[D + 8 - 0x200] = V[0]; o[D + 9 - 0x200] = V[1]; const put = (b) => { const a = at; if (a + b.length > 0xE000) throw new Error('la música y los instrumentos no caben en la memoria de sonido: quita patrones o recorta sonidos'); o.set(b, a - 0x200); at += b.length; return a; }, w = (a, v) => { o[a - 0x200] = v & 255; o[a - 0x1FF] = v >> 8 & 255; }, cl = (v, a, b) => Math.max(a, Math.min(b, v | 0));
  if (digs) { w(D - 4, 0xE000); w(D - 2, 0xE000); } // the last sample is where a recorded song goes round
  const ins = mu.instruments, src = new Map(), srcn = (s) => { if (!src.has(s)) { if (src.size > (digs ? 30 : 31)) throw new Error(`caben ${digs ? 31 : 32} sonidos distintos`); const b = M.brr(M.sampleWave(s, mu.samples)), n = src.size, a = put(b.bytes); src.set(s, n); w(D - 128 + n * 4, a); w(D - 126 + n * 4, a + b.loop); } return src.get(s); };
  const usedP = [...new Set(mu.songs.flatMap(s => s.order))].filter(i => mu.patterns[i]), pid = new Map(usedP.map((p, i) => [p, i])), usedI = new Set([1]); usedP.forEach(p => mu.patterns[p].rows.forEach(r => r[1] && usedI.add(r[1]))); mu.sfx.forEach(s => s.steps.forEach(q => q.ins && usedI.add(q.ins)));
  const ib = []; ins.forEach((q, i) => ib.push(usedI.has(i + 1) ? srcn(q.smp) : 0, 0x80 | cl(q.d, 0, 7) << 4 | cl(q.a, 0, 15), cl(q.s, 0, 7) << 5 | cl(q.r, 0, 31), q.tr & 255, cl(q.vol, 0, 127), q.fx & 15, q.prm & 255, 0)); w(D + 2, put(ib));
  const seen = new Map(), share = (b) => { const k = b.join(); if (!seen.has(k)) seen.set(k, put(b)); return seen.get(k); }, pt = [];
  usedP.forEach(pi => { const R = mu.patterns[pi].rows; for (let ch = 0; ch < 6; ch++) { const b = []; let e = 0; const fl = () => { if (e) b.push(128 | e); e = 0; }; for (let r = 0; r < 32; r++) { const [n, i, f, p] = R[r * 6 + ch]; if (!n && !f) { e++; continue; } fl(); b.push(n, (n && n !== 127 ? i : 0) << 4 | f & 15); if (f) b.push(f === 15 ? Math.max(1, p) : f === 8 ? Math.min(20, p) : f === 12 ? Math.min(15, p) : p); } fl(); pt.push(share(b)); } });
  const wb = (a) => a.flatMap(v => [v & 255, v >> 8]); w(D + 4, put(wb(pt))); const sl = mu.songs.map(s => { const od = s.order.filter(i => pid.has(i)).slice(0, 200).map(i => pid.get(i)); return put([cl(s.speed, 1, 31), od.length || 1, s.loop < 0 || s.loop >= od.length ? 255 : s.loop, ...(od.length ? od : [0])]); }); w(D, put(wb(sl.length ? sl : [0])));
  const sf = []; for (let i = 0; i < M.MAX_SFX; i++) { const s = mu.sfx[i]; if (!s || !s.steps.length) { sf.push(0); continue; } sf.push(share([...s.steps.slice(0, 24).flatMap(q => [cl(q.len, 1, 255), q.ins ? cl(q.ins, 1, ins.length) : 0x81, q.ins ? cl(q.note, 1, 95) : q.note & 31, cl(q.vol, 0, 127), q.sl & 255]), 0])); } w(D + 6, put(wb(sf)));
  return { bytes: o.slice(0, at - 0x200), used: at - D };
};
root.SFSound = M; if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
