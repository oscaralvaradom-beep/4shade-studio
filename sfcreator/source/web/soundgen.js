// SFCreator · melodies and effects made at random. The same seed always gives the same tune, so that the sliders of tempo, tone and variation change it little by little.
(function (root) {
const M = root.SFSound || require('./sound.js'), G = {}; M.gen = G;
const rng = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
G.seed = () => 1 + Math.floor(Math.random() * 2e9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), at = (L, u) => L[Math.min(L.length - 1, Math.floor(u * L.length))];
// ---------- melodies ----------
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], MIX = [0, 2, 4, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11];
// name, scales, chords, frames for each row, how busy, bass, drums, leads, middle, arpeggio, pad (numbers of M.SAMPLES), rows for each note of the arpeggio, words for its name
G.STYLES = [
  ['Alegre', [MAJ], [[0, 4, 5, 3], [0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 0, 4], [3, 4, 0, 5]], [6, 7], .55, 'jump', ['full', 'pop'], [13, 4, 12, 6], 6, 4, 10, 1, ['Paseo', 'Globo', 'Recreo', 'Limonada', 'Fiesta'], ['al sol', 'de verano', 'feliz', 'en domingo', 'con ritmo']],
  ['Acción', [MIN, HAR], [[0, 5, 6, 0], [0, 5, 3, 4], [0, 3, 5, 6], [0, 0, 5, 6], [0, 6, 5, 4]], [5, 6], .7, 'octave', ['full', 'drive'], [13, 9, 4], 9, 4, 10, 1, ['Persecución', 'Turbo', 'Asalto', 'Relámpago', 'Furia'], ['de noche', 'final', 'de acero', 'a fondo', 'en llamas']],
  ['Misterio', [HAR, MIN], [[0, 5, 3, 4], [0, 3, 0, 4], [0, 1, 0, 4], [0, 5, 1, 4]], [9, 10], .3, 'hold', ['', 'slow'], [14, 12, 10], 8, 8, 11, 2, ['Niebla', 'Pasillo', 'Secreto', 'Sombra', 'Eco'], ['del ático', 'sin luna', 'de cristal', 'a medianoche', 'en la torre']],
  ['Tranquila', [MAJ, LYD], [[0, 3, 0, 3], [3, 4, 2, 5], [0, 2, 3, 4], [0, 5, 3, 0]], [8, 9], .25, 'hold', ['', 'slow'], [12, 6, 14], 8, 6, 10, 2, ['Brisa', 'Orilla', 'Nube', 'Jardín', 'Siesta'], ['de abril', 'en calma', 'sin prisa', 'del lago', 'al alba']],
  ['Heroica', [MIX, MAJ], [[0, 6, 3, 0], [0, 4, 3, 4], [5, 3, 0, 4], [0, 3, 6, 0]], [6, 7], .45, 'march', ['march', 'full'], [13, 10], 10, 13, 11, 2, ['Bandera', 'Castillo', 'Leyenda', 'Corona', 'Marcha'], ['del norte', 'de oro', 'del reino', 'sin miedo', 'de gloria']]
];
const CALM = [[8], [4, 4], [6, 2], [4, 2, 2]], MED = [[3, 3, 2], [2, 2, 4], [3, 1, 4], [2, 2, 2, 2]], BUSY = [[1, 1, 2, 2, 2], [3, 1, 2, 2], [1, 1, 1, 1, 4], [2, 1, 1, 2, 2], [3, 3, 1, 1]];
const DRUMS = {
  full: ['K.H.S.H.K.K.S.H.', 'K.H.S.H.KKH.S.O.'], pop: ['K...S...K.K.S...', 'K.H.S.H.K.K.S.HH'], drive: ['K.K.S.K.K.K.S.KH', 'KHKHSHKHKHKHSHKH'], slow: ['K.......H.....H.', 'K.....K.H...H...'], march: ['K..KS...K..KS.SS', 'K..KS..SK..KS.SS'], brk: ['K.......S.......', 'K.....K.S.......']
};
G.styleOf = (g) => g.style >= 0 && G.STYLES[g.style] ? g.style : Math.floor(rng(g.seed ^ 77)() * G.STYLES.length);
G.insMap = (L) => { const m = {}; L.forEach((q, i) => { if (m[q.smp] === undefined) m[q.smp] = i + 1; }); return m; };
// g = { seed, style (-1 = any), tone (semitones), vary (0 to 100), ins: sample -> instrument }. Four patterns: tune, tune with another end, second part, rest
G.song = (g) => {
  const T = G.STYLES[G.styleOf(g)], v = clamp(g.vary, 0, 100) / 100, r0 = rng(g.seed), ins = (s) => g.ins[s] || g.ins[6] || g.ins[1] || 1, scale = at(T[1], r0()), key = Math.floor(r0() * 12) - 5, prog = at(T[2], r0()), prog2 = at(T[2], r0()), speed = at(T[3], r0()), lead = at(T[7], r0()), lead2 = at(T[7], r0()), dk = at(T[6], r0()), arpK = Math.floor(r0() * 4), hi = r0() < .5 ? 0 : 2, LO = key > 0 ? 4 : 5;
  const busy = clamp(T[4] + (v - .5) * .9, 0, 1), semi = (d) => scale[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7), nt = (d, oct) => { let n = 1 + oct * 12 + key + semi(d) + g.tone; while (n > 90) n -= 12; while (n < 8) n += 12; return n; };
  // a motif of 8 rows: [row, how long, degree over the chord]
  const motif = (seed, start) => { const r = rng(g.seed * 7 + seed | 0), u = r(), w = r(), cell = at(u < .75 - busy * .9 ? CALM : u < 1.5 - busy * 1.1 ? MED : BUSY, w), o = []; let d = start, row = 0; const lift = r(); cell.forEach((len, i) => { const a = r(), b = r(), c = r(); if (i) { d += b < .1 + v * .35 ? at([3, -3, 4, 2, -4, 5], a) : at([1, -1, 1, -1, 2, -2, 0], a); d = clamp(d, -2, 8); } if ((row & 3) === 0 && len > 1) { const k = (d % 7 + 7) % 7; if (k & 1 || k === 6) d += lift < .5 ? 1 : -1; if ((d % 7 + 7) % 7 === 6) d++; } if (!(i && len > 1 && c < v * .12)) o.push([row, len, d]); row += len; }); return o; };
  const cad = (k) => k ? [[0, 2, 4], [2, 2, 2], [4, 4, 0]] : [[0, 4, 2], [4, 2, 4], [6, 2, 1]], r1 = rng(g.seed ^ 0x5bd1), sA = at([0, 2, 4], r1()), sB = at([2, 4, 7], r1()), A = motif(1, sA), B = motif(2, sB), A3 = motif(3, sA), B2 = motif(4, sB), X = motif(5, sB + hi > 7 ? 7 : sB + hi), Y = motif(6, 4), Z = motif(7, 2), u1 = r1(), u2 = r1(), u3 = r1(), u4 = r1();
  const parts = [
    { p: prog, m: [A, B, u1 < v * .7 ? A3 : A, cad(0)], l: lead }, { p: prog, m: [A, u2 < v * .8 ? B2 : B, u3 < v * .6 ? Y : A, cad(1)], l: lead, end: 1 },
    { p: prog2, m: [X, Y, u4 < v * .6 ? Z : X, v > .5 ? B2 : cad(1)], l: v > .3 ? lead2 : lead, up: 1 }, { p: prog2, m: [], l: lead2, brk: 1 }
  ];
  const pats = parts.map((q, pi) => {
    const P = M.blankPat(), R = P.rows, put = (row, ch, n, i, f = 0, x = 0) => { if (row < M.ROWS) R[row * M.CH + ch] = [n, n === 127 ? 0 : i, f, x]; }, r = rng(g.seed * 3 + pi * 991 | 0); let prev = null;
    for (let s = 0; s < 4; s++) {
      const c = q.end && s === 3 ? 0 : q.p[s], o = s * 8, m = q.m[s] || [];
      let sh = 0; if (m.length && prev !== null) { let best = 99; for (const k of [-7, 0, 7]) { const d0 = c + m[0][2] + k, e = Math.abs(d0 - prev) + (d0 < -1 ? 6 : 0) + (d0 > 10 ? 6 : 0); if (e < best) { best = e; sh = k; } } } // the turn nearest to the last note
      m.forEach(([row, len, d], i) => { const deg = c + d + sh; prev = deg; put(o + row, 0, nt(deg, LO), ins(q.l)); const nx = m[i + 1] ? m[i + 1][0] : 8; if (row + len < nx) put(o + row + len, 0, 127, 0); });
      if (q.brk && s % 2 === 0) { put(o, 0, nt(c + 4, LO), ins(14)); put(o + 4, 0, nt(c + 2, LO), ins(14)); put(o + 8, 0, nt(q.p[s + 1] + 2, LO), ins(14)); }
      const low = c > 3 ? c - 7 : c; // middle, bass, arpeggio and pad follow the chord
      if (T[5] === 'octave' && !q.brk) { put(o, 1, nt(low, 4), ins(T[8])); put(o + 3, 1, nt(low, 4), ins(T[8])); put(o + 6, 1, nt(low + 2, 4), ins(T[8])); } else put(o, 1, nt(low + 7 - (T[5] === 'hold' ? 0 : 7), T[5] === 'hold' ? 3 : 4), ins(T[8]));
      const bs = { jump: [[0, 0], [2, 0], [3, 7], [4, 0], [6, 0], [7, 7]], octave: [[0, 0], [1, 0], [2, 7], [3, 0], [4, 0], [5, 0], [6, 7], [7, 4]], hold: [[0, 0], [6, 4]], march: [[0, 0], [3, 0], [4, 4], [6, 0]] }[T[5]]; (q.brk ? [[0, 0], [4, 4]] : bs).forEach(([row, d]) => { const a = r(), b = r(); put(o + row, 2, nt(low + (row && a < v * .3 ? at([2, 4, 7, 5], b) : d), 2), ins(7)); });
      const AR = [[0, 2, 4, 2], [0, 4, 2, 4], [4, 2, 0, 2], [0, 2, 4, 7]][(arpK + (pi === 2 ? 1 : 0)) % 4], st = q.brk ? 2 : T[11]; for (let k = 0; k * st < 8; k++) put(o + k * st, 4, nt(c + AR[k % 4], 4 + (T[11] === 1 ? 1 : 0)), ins(T[9]), 12, T[11] === 1 ? 5 : 7);
      put(o, 5, nt(low + 2 + (s & 1 ? 2 : 0), 4), ins(T[10]));
    }
    const D = DRUMS[q.brk ? (dk ? 'brk' : '') : dk] || (v > .6 && !q.brk ? DRUMS.slow : null), KIT = { K: 15, S: 16, H: 17, O: 18 }; if (D) for (let row = 0; row < 32; row++) { const a = r(), b = r(); let h = D[row >> 4 & 1][row & 15]; if (row > 27 && a < .25 + v * .6 && dk !== '' && dk !== 'slow') h = at(['S', 'S', 'K', 'O'], b); else if (h === '.' && a < v * .14) h = 'H'; if (KIT[h] && g.ins[KIT[h]]) put(row, 3, M.note('C4'), g.ins[KIT[h]]); }
    return P;
  });
  return { pats, speed, order: v < .25 ? [0, 1] : v < .6 ? [0, 1, 2, 1] : [0, 1, 2, 1, 3, 2] };
};
G.name = (g) => { const T = G.STYLES[G.styleOf(g)], r = rng(g.seed ^ 0x3c6e); return `${at(T[12], r())} ${at(T[13], r())}`.slice(0, 24); };
// ---------- effects ----------
// each one: (random from 0 to 1, j(centre, how far)) -> steps [frames, sample or -1 = noise, note, volume, slide]
const P4 = 4, BELL = 14, KINDS = {
  'Láser': (r, j) => { const n = j(66, 10), k = 1 + Math.round(j(1, 1.4)); return Array.from({ length: Math.max(1, k) }, (_, i) => [j(4, 2), P4, n - i * j(7, 4), 100 - i * 14, j(-55, 35)]); },
  'Explosión': (r, j) => { const n = j(22, 7), L = j(1, .5); return [[3, -1, n, 120, 0], [8 * L, -1, n - 8, 112, 0], [16 * L, -1, n - 14, 84, 0], [20 * L, -1, n - 18, 44, 0]]; },
  'Moneda': (r, j) => { const n = j(61, 7), s = at([5, 4, 7, 12], r()); return [[4, P4, n, 90, 0], ...(r() < .3 ? [[4, P4, n + s, 90, 0]] : []), [j(14, 6), P4, n + s + (r() < .3 ? 5 : 0), 92, 0]]; },
  'Salto': (r, j) => [[j(12, 6), at([4, 12, 1], r() * .6), j(44, 8), 92, j(40, 22)]],
  'Golpe': (r, j) => [[2, -1, j(27, 4), 112, 0], [j(6, 3), at([15, 7, 19], r()), j(42, 9), 114, j(-22, 16)], ...(r() < .4 ? [[3, -1, j(12, 6), 60, 0]] : [])],
  'Premio': (r, j) => { const n = j(56, 7), C = at([[0, 4, 7, 12], [0, 7, 12, 16], [0, 3, 7, 12], [0, 5, 9, 12]], r()), t = j(4, 1.5), s = at([P4, BELL], r()); return [...C.map((d, i) => [t, s, n + d, 90, 0]), [j(16, 6), s, n + C[3] + (r() < .4 ? 4 : 0), 95, 0]]; },
  'Daño': (r, j) => { const n = j(50, 8), k = Math.round(j(3, 1.4)); return Array.from({ length: Math.max(2, k) }, (_, i) => [j(5, 2), at([4, 9], r()), n - i * j(4, 2), 104 - i * 10, j(-28, 18)]); },
  'Magia': (r, j) => { const n = j(60, 6), d = at([3, 4, 5, 7], r()), k = Math.round(j(6, 2.5)); return Array.from({ length: Math.max(3, k) }, (_, i) => [j(3, 1), BELL, n + i * d - (i > 3 ? 12 : 0), 90 - i * 6, j(0, 14)]); },
  'Alarma': (r, j) => { const n = j(58, 8), d = j(6, 3), t = j(9, 4), k = 2 + Math.round(r() * 2); return Array.from({ length: k * 2 }, (_, i) => [t, at([4, 3], r() * .5), i & 1 ? n + d : n, 88, 0]); },
  'Robot': (r, j) => Array.from({ length: Math.max(3, Math.round(j(6, 3))) }, () => [j(3, 1.5), at([4, 3, 4], r()), j(52 + at([0, 7, -5, 12, 3], r()), 14), 84, r() < .6 ? 0 : j(0, 50)]),
  'Viento': (r, j) => { const n = j(20, 6), k = 6; return Array.from({ length: k }, (_, i) => [j(6, 2), -1, n + Math.sin(i / (k - 1) * Math.PI) * j(7, 3), 40 + Math.sin(i / (k - 1) * Math.PI) * 60, 0]); },
  // the mark of a studio: a few notes that go up and one that stays
  'Logo': (r, j) => { const n = Math.round(j(54, 6)), M = at([[0, 7, 12], [0, 4, 7, 12], [7, 0, 5, 12], [0, 12], [0, 2, 7, 14, 12], [12, 7, 16], [0, 5, 7, 12]], r()), s = at([BELL, BELL, 6, 13, 12, P4], r()), t = j(9, 4); return [...(r() < .35 ? [[4, -1, 9, 80, 0], [8, -1, 5, 46, 0]] : []), ...M.slice(0, -1).map((d, i) => [Math.max(4, t - (i & 1) * 2), s, n + d, 84 + i * 4, 0]), [j(70, 14), s, n + M[M.length - 1], 104, 0], ...(r() < .4 ? [[j(40, 8), s, n + M[M.length - 1] + 12, 50, 0]] : [])]; }
};
G.ANY = 11; // by chance only one of the first ones: the seeds that were saved must keep giving the same
G.KINDS = Object.keys(KINDS); G.kindOf = (g) => g.kind >= 0 && G.KINDS[g.kind] ? g.kind : Math.floor(rng(g.seed ^ 99)() * G.ANY);
// g = { seed, kind (-1 = any), tempo (percent), tone (semitones), vary, ins }
G.sfx = (g) => {
  const r = rng(g.seed), v = clamp(g.vary, 0, 100) / 100, L = KINDS[G.KINDS[G.kindOf(g)]](r, (c, d) => c + (r() * 2 - 1) * d * v * 1.6), ins = (s) => g.ins[s] || g.ins[4] || 1;
  return L.map(([len, s, note, vol, sl]) => { const noise = s < 0; return { len: clamp(Math.round(len * 100 / g.tempo), 1, 255), ins: noise ? 0 : ins(s), note: noise ? clamp(Math.round(note + g.tone / 2), 0, 31) : clamp(Math.round(note + g.tone), 1, 95), vol: clamp(Math.round(vol), 0, 127), sl: noise ? 0 : clamp(Math.round(sl * Math.sqrt(g.tempo / 100)), -127, 127) }; });
};
if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
