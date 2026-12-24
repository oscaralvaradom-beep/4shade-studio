// CVCreator · music & sound effects for the SN76489: data model, sample tunes and the music serializer.
(function (root) {
const M = {};
M.ROWS = 32; M.MAX_PATS = 64; M.MAX_SONGS = 16; M.MAX_INS = 15;
M.SFX_NAMES = ['Salto', 'Disparo', 'Golpe a enemigo', 'Muerte', 'Moneda / objeto', 'Llave', 'Poder / vida', 'Puerta / interruptor', 'Aventar', 'Recibes daño', 'Nivel superado', 'Menú (empezar)', 'Letra de diálogo', 'Bumper', 'Flipper', 'Blanco (target)', 'Lanzar bola', 'Bola perdida', 'Bono'];
M.CH_NAMES = ['Tono 1', 'Tono 2', 'Tono 3', 'Ruido'];
M.NOISE = ['Agudo', 'Medio', 'Grave', 'Zumbido agudo', 'Zumbido medio', 'Zumbido grave'];
M.NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
M.FX = [['0', 'Nada'], ['1', 'Arpegio (xy = semitonos)'], ['2', 'Desliza arriba'], ['3', 'Desliza abajo'], ['4', 'Vibrato (x vel, y prof)'], ['C', 'Volumen (0–F)'], ['D', 'Saltar al siguiente patrón'], ['F', 'Tempo (cuadros por fila)']];
M.noteName = (n, ch) => { if (!n) return '···'; if (n === 0x7F) return '==='; if (ch === 3) return ['AGU', 'MED', 'GRA', 'ZAG', 'ZMD', 'ZGR'][n - 1] || 'AGU'; const k = n - 1; return M.NOTE_NAMES[k % 12] + (2 + Math.floor(k / 12)); };
M.note = (s) => { const m = /^([A-G])(#?)(\d)$/.exec(s); if (!m) return 0; const i = 'C D EF G A B'.indexOf(m[1]) + (m[2] ? 1 : 0); return 1 + (+m[3] - 2) * 12 + i; };
M.noiseFromNote = (n) => { const k = (n - 1) % 12; return [3, 6, 2, 5, 1, 3, 4, 2, 6, 1, 5, 1][k]; };
// noise 1-3 = white (high, mid, low), 4-6 = periodic; value for the chip's noise register
M.noiseReg = (n) => { n = Math.max(1, Math.min(6, n | 0)) - 1; return n < 3 ? 4 | n : n - 3; };
const blankPat = () => Array.from({ length: M.ROWS * 4 }, () => [0, 0, 0, 0]);
M.blankPat = blankPat;
// type 0 = tone, 2 = noise. fx/prm = effect the instrument applies by itself (1 arpeggio, 4 vibrato, 2/3 slides)
const T = (name, vol, step, fx = 0, prm = 0, dir = 0) => ({ name, type: 0, vol, dir, step, fx, prm }), Nz = (name, vol, step) => ({ name, type: 2, vol, dir: 0, step, fx: 0, prm: 0 });
M.defaultInstruments = () => [T('Melodía', 13, 5, 4, 0x42), T('Acorde suave', 9, 4), T('Bajo', 14, 6), Nz('Bombo', 14, 1), Nz('Caja', 12, 1), Nz('Platillo', 7, 1), T('Brillo', 11, 2), T('Arpegio mayor', 10, 5, 1, 0x47), T('Arpegio menor', 10, 5, 1, 0x37)];
const s4 = (len, note, vol, step, sweep = 0) => ({ len, note, vol, step, dir: 0, sweep });
M.defaultSfx = () => [
  { ch: 1, steps: [s4(3, 36, 11, 0, -12), s4(6, 43, 9, 2, -10)] },
  { ch: 1, steps: [s4(3, 60, 12, 1, 8), s4(3, 52, 8, 1, 10)] },
  { ch: 3, steps: [s4(3, 2, 13, 1), s4(4, 3, 9, 1)] },
  { ch: 3, steps: [s4(4, 1, 15, 3), s4(8, 2, 13, 3), s4(14, 3, 11, 3)] },
  { ch: 1, steps: [s4(3, 57, 11, 0), s4(8, 62, 11, 1)] },
  { ch: 1, steps: [s4(3, 53, 11, 0), s4(3, 57, 11, 0), s4(10, 65, 11, 2)] },
  { ch: 1, steps: [s4(4, 44, 12, 0), s4(4, 48, 12, 0), s4(4, 51, 12, 0), s4(12, 56, 12, 2)] },
  { ch: 3, steps: [s4(3, 6, 14, 1), s4(5, 5, 11, 1)] },
  { ch: 1, steps: [s4(4, 40, 10, 0, -14), s4(6, 34, 8, 2, 10)] },
  { ch: 1, steps: [s4(4, 38, 13, 0, 14), s4(6, 32, 11, 2, 18)] },
  { ch: 1, steps: [s4(5, 49, 12, 0), s4(5, 53, 12, 0), s4(5, 56, 12, 0), s4(5, 61, 12, 0), s4(4, 56, 12, 0), s4(16, 61, 13, 2)] },
  { ch: 1, steps: [s4(3, 49, 11, 0), s4(8, 61, 11, 1)] },
  { ch: 1, steps: [s4(1, 45, 7, 1)] },
  { ch: 1, steps: [s4(2, 48, 14, 0, -8), s4(4, 36, 12, 1, 14)] },
  { ch: 3, steps: [s4(2, 1, 9, 1)] },
  { ch: 1, steps: [s4(2, 65, 12, 0), s4(4, 60, 10, 1)] },
  { ch: 1, steps: [s4(16, 24, 12, 3, -9)] },
  { ch: 1, steps: [s4(8, 41, 13, 0, 3), s4(8, 36, 12, 0, 4), s4(18, 30, 11, 3, 6)] },
  { ch: 1, steps: [0, 4, 7, 12, 7, 12, 16].map((d, i) => s4(i < 6 ? 3 : 12, 44 + d, 12, i < 6 ? 0 : 2)) },
];
// pattern from 4 strings of 32 tokens ('.' empty, '-' off, 'C4' note, noise channel: 'K' kick 'S' snare 'H' hat)
function pat(chs, ins) {
  const P = blankPat();
  chs.forEach((str, ch) => {
    if (!str) return;
    const tk = str.trim().split(/\s+/);
    tk.forEach((t, r) => {
      if (r >= M.ROWS || t === '.') return;
      const c = P[r * 4 + ch];
      if (t === '-') { c[0] = 0x7F; return; }
      if (ch === 3) { const d = { K: [3, 4], S: [2, 5], H: [1, 6] }[t]; if (d) { c[0] = d[0]; c[1] = d[1]; } return; }
      c[0] = M.note(t); c[1] = ins[ch];
    });
  });
  return { rows: P };
}
const rep = (s, n) => Array(n).fill(s).join(' ');
const drums1 = rep('K . H . S . H . K . K . S . H .', 2);
const drums2 = rep('K . H K S . H . K . H K S . H H', 2);
M.sampleMusic = function () {
  const I = [1, 2, 3, 0];
  const pats = [
    // 0-1 title
    pat(['E4 . . . G4 . A4 . . . G4 . E4 . D4 . C4 . . . D4 . E4 . . . . . - . . .',
         'C4 . E4 . G4 . E4 . C4 . E4 . G4 . E4 . A3 . C4 . E4 . C4 . A3 . C4 . E4 . C4 .',
         'C3 . . . C3 . . . C3 . . . C3 . . . A2 . . . A2 . . . A2 . . . A2 . . .', ''], [1, 2, 3, 0]),
    pat(['F4 . . . A4 . C5 . . . A4 . F4 . E4 . D4 . . . E4 . G4 . . . . . - . . .',
         'F3 . A3 . C4 . A3 . F3 . A3 . C4 . A3 . G3 . B3 . D4 . B3 . G3 . B3 . D4 . B3 .',
         'F2 . . . F2 . . . F2 . . . F2 . . . G2 . . . G2 . . . G2 . . . G2 . . .', ''], [1, 2, 3, 0]),
    // 2-3 stage
    pat(['A4 . . A4 . . C5 . B4 . A4 . G4 . E4 . A4 . . A4 . . C5 . D5 . C5 . B4 . G4 .',
         'A3 . E4 . A3 . E4 . A3 . E4 . A3 . E4 . F3 . C4 . F3 . C4 . F3 . C4 . F3 . C4 .',
         'A2 . A2 . A3 . A2 . A2 . A2 . A3 . A2 . F2 . F2 . F3 . F2 . F2 . F2 . F3 . F2 .', drums1], [1, 2, 3, 0]),
    pat(['C5 . . C5 . . E5 . D5 . C5 . B4 . G4 . B4 . . B4 . . D5 . E5 . D5 . B4 . A4 .',
         'C4 . G4 . C4 . G4 . C4 . G4 . C4 . G4 . G3 . D4 . G3 . D4 . E3 . B3 . E3 . B3 .',
         'C3 . C3 . C4 . C3 . C3 . C3 . C4 . C3 . G2 . G2 . G3 . G2 . E2 . E2 . E3 . E2 .', drums2], [1, 2, 3, 0]),
    // 4-5 boss
    pat(['E4 . G4 . B4 . E5 . D#5 . B4 . G4 . F#4 . E4 . G4 . B4 . E5 . F#5 . E5 . D#5 . B4 .',
         'E3 E4 E3 E4 E3 E4 E3 E4 E3 E4 E3 E4 E3 E4 E3 E4 C3 C4 C3 C4 C3 C4 C3 C4 B2 B3 B2 B3 B2 B3 B2 B3',
         'E2 . E2 E3 E2 . E2 E3 E2 . E2 E3 E2 . E2 E3 C2 . C2 C3 C2 . C2 C3 B2 . B2 B3 B2 . B2 B3', rep('K H S H', 8)], [7, 2, 3, 0]),
    pat(['G4 . B4 . D5 . G5 . F#5 . D5 . B4 . A4 . F#4 . A4 . C5 . F#5 . E5 . D#5 . B4 . F#4 .',
         'G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 A2 A3 A2 A3 A2 A3 A2 A3 B2 B3 B2 B3 B2 B3 B2 B3',
         'G2 . G2 G3 G2 . G2 G3 G2 . G2 G3 G2 . G2 G3 A2 . A2 A3 A2 . A2 A3 B2 . B2 B3 B2 . B2 B3', rep('K H S H', 8)], [7, 2, 3, 0]),
    // 6 game over
    pat(['E5 . . . D5 . . . C5 . . . B4 . . . A4 . . . . . . . - . . . . . . .',
         'C5 . . . B4 . . . A4 . . . G4 . . . E4 . . . . . . . - . . . . . . .',
         'A2 . . . G2 . . . F2 . . . E2 . . . A2 . . . . . . . - . . . . . . .', ''], [1, 2, 8, 0]),
    // 7 win
    pat(['C5 . E5 . G5 . C6 . . . . . G5 . . . C6 . . . . . . . - . . . . . . .',
         'E4 . G4 . C5 . E5 . . . . . D5 . . . E5 . . . . . . . - . . . . . . .',
         'C3 . . . C3 . . . . . . . G2 . . . C3 . . . . . . . - . . . . . . .', 'K . . . S . . . K . K . S . . . K . . . . . . . . . . . . . . .'], [1, 2, 3, 0]),
  ];
  return {
    instruments: M.defaultInstruments(), patterns: pats, sfx: M.defaultSfx(),
    songs: [
      { name: 'Título', tempo: 7, order: [0, 1], loop: 0 },
      { name: 'Aventura', tempo: 6, order: [2, 3, 2, 3], loop: 0 },
      { name: 'Jefe', tempo: 5, order: [4, 5], loop: 0 },
      { name: 'Game over', tempo: 8, order: [6], loop: 255 },
      { name: 'Victoria', tempo: 6, order: [7], loop: 255 },
    ],
    assign: { title: 0, boss: 2, gameover: 3, win: 4 },
  };
};
M.migrate = function (p) {
  const m = p.music || (p.music = M.sampleMusic());
  m.instruments = m.instruments || M.defaultInstruments(); m.patterns = m.patterns || []; m.songs = m.songs || []; m.sfx = m.sfx || [];
  while (m.sfx.length < M.SFX_NAMES.length) m.sfx.push(M.defaultSfx()[m.sfx.length]);
  m.assign = Object.assign({ title: -1, boss: -1, gameover: -1, win: -1 }, m.assign);
  return p;
};
// Returns { bytes, at }: a block of absolute pointers for address `base` (whatever bank it lands in).
// [songs][instruments][effects][patterns]; every pattern is 4 pointers, and equal channels are stored once.
M.serialize = function (music, base) {
  const out = [0, 0, 0, 0, 0, 0, 0, 0], w16 = (o, v) => { out[o] = v & 255; out[o + 1] = (v >> 8) & 255; }, here = () => base + out.length;
  w16(2, here());
  music.instruments.slice(0, M.MAX_INS).forEach(I => out.push(((I.vol & 15) << 4) | (I.dir ? 8 : 0) | (I.step & 7), I.fx & 15, I.prm & 255, 0));
  const seen = new Map(), put = (b) => { const k = b.join(); if (seen.has(k)) return seen.get(k); const a = here(); out.push(...b); seen.set(k, a); return a; };
  const pp = music.patterns.slice(0, M.MAX_PATS).map(pt => [0, 1, 2, 3].map(c => {
    const b = []; let idle = 0; const fl = () => { if (idle) { b.push(0x80 | idle); idle = 0; } };
    for (let r = 0; r < M.ROWS; r++) {
      const [n, i, f, v] = pt.rows[r * 4 + c]; if (!n && !f) { idle++; continue; }
      fl(); b.push(n === 0x7F ? 0x7F : n ? (c === 3 ? 8 | M.noiseReg(n) : Math.min(72, n)) : 0, ((n && n !== 0x7F ? i & 15 : 0) << 4) | (f & 15)); if (f & 15) b.push(v & 255);
    }
    fl(); return put(b);
  }));
  w16(6, here()); pp.forEach(q => q.forEach(a => out.push(a & 255, a >> 8)));
  const so = music.songs.slice(0, M.MAX_SONGS).map(s => { const ord = (s.order || []).slice(0, 64).filter(i => i < pp.length); return put([Math.max(1, s.tempo || 6), Math.max(1, ord.length), s.loop === 255 ? 255 : Math.min(s.loop | 0, Math.max(0, ord.length - 1)), ...(ord.length ? ord : [0])]); });
  w16(0, here()); so.forEach(a => out.push(a & 255, a >> 8));
  const fx = music.sfx.slice(0, 32).map(x => x && x.steps && x.steps.length ? put([x.ch === 3 ? 3 : 1, Math.min(16, x.steps.length), ...x.steps.slice(0, 16).flatMap(s => [Math.max(1, s.len | 0), x.ch === 3 ? M.noiseReg(s.note) : Math.max(1, Math.min(72, s.note | 0)), ((s.vol & 15) << 4) | (s.dir ? 8 : 0) | (s.step & 7), (s.sweep | 0) & 255])]) : 0);
  w16(4, here()); fx.forEach(a => out.push(a & 255, a >> 8));
  M.lastUse = { bytes: out.length, max: 0x3FC0, full: out.length > 0x3FC0 };
  return out;
};
root.CVMusic = M;
if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
