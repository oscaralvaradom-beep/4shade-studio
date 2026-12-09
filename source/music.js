// 4Shade Studio · music & sound effects: data model, sample tunes and the music-bank serializer.
(function (root) {
const M = {};
M.ROWS = 32; M.MAX_PATS = 64; M.MAX_SONGS = 16; M.MAX_INS = 15; M.MAX_WAVES = 8;
M.SFX_NAMES = ['Disparo', 'Explosión de enemigo', 'Muerte de la nave', 'Impacto', 'Power-up', 'Explosión del jefe', 'Aparece el jefe', 'Menú (Start)'];
M.CH_NAMES = ['Pulso 1', 'Pulso 2', 'Onda', 'Ruido'];
M.NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
M.FX = [['0', 'Nada'], ['1', 'Arpegio (xy = semitonos)'], ['2', 'Desliza arriba'], ['3', 'Desliza abajo'], ['4', 'Vibrato (x vel, y prof)'], ['C', 'Volumen (0–F)'], ['D', 'Saltar al siguiente patrón'], ['F', 'Tempo (cuadros por fila)']];
M.noteName = (n, ch) => { if (!n) return '···'; if (n === 0x7F) return '==='; if (ch === 3) return 'N' + String(n).padStart(2, '0'); const k = n - 1; return M.NOTE_NAMES[k % 12] + (2 + Math.floor(k / 12)); };
M.note = (s) => { const m = /^([A-G])(#?)(\d)$/.exec(s); if (!m) return 0; const i = 'C D EF G A B'.indexOf(m[1]) + (m[2] ? 1 : 0); return 1 + (+m[3] - 2) * 12 + i; };
M.noiseFromNote = (n) => Math.max(1, Math.min(63, 64 - Math.round((n - 1) * 63 / 71)));
const blankPat = () => Array.from({ length: M.ROWS * 4 }, () => [0, 0, 0, 0]);
M.blankPat = blankPat;
M.waveShapes = {
  triangle: Array.from({ length: 32 }, (_, i) => i < 16 ? i : 31 - i),
  saw: Array.from({ length: 32 }, (_, i) => i >> 1),
  square: Array.from({ length: 32 }, (_, i) => i < 16 ? 15 : 0),
  sine: Array.from({ length: 32 }, (_, i) => Math.round(7.5 + 7.5 * Math.sin(i / 32 * Math.PI * 2))),
};
M.defaultInstruments = () => [
  { name: 'Melodía', type: 0, duty: 2, len: 0, vol: 12, dir: 0, step: 3, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Acorde suave', type: 0, duty: 1, len: 0, vol: 8, dir: 0, step: 4, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Bajo', type: 1, duty: 0, len: 0, vol: 15, dir: 0, step: 0, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Bombo', type: 2, duty: 0, len: 0, vol: 15, dir: 0, step: 1, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Caja', type: 2, duty: 0, len: 0, vol: 12, dir: 0, step: 2, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Platillo', type: 2, duty: 0, len: 0, vol: 6, dir: 0, step: 1, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Brillo', type: 0, duty: 0, len: 0, vol: 9, dir: 0, step: 2, sweep: 0, wave: 0, wvol: 1, noise7: 0 },
  { name: 'Bajo suave', type: 1, duty: 0, len: 0, vol: 15, dir: 0, step: 0, sweep: 0, wave: 3, wvol: 2, noise7: 0 },
];
M.defaultWaves = () => [M.waveShapes.triangle, M.waveShapes.saw, M.waveShapes.square, M.waveShapes.sine].map(w => w.slice());
M.defaultSfx = () => [
  { ch: 0, steps: [{ len: 2, note: 60, vol: 10, step: 1, dir: 0, duty: 2, sweep: 0x2C }, { len: 2, note: 54, vol: 7, step: 1, dir: 0, duty: 2, sweep: 0 }] },
  { ch: 3, steps: [{ len: 3, note: 22, vol: 12, step: 2, dir: 0 }, { len: 8, note: 40, vol: 9, step: 3, dir: 0 }] },
  { ch: 3, steps: [{ len: 4, note: 30, vol: 15, step: 4, dir: 0 }, { len: 10, note: 50, vol: 12, step: 5, dir: 0 }, { len: 14, note: 58, vol: 8, step: 6, dir: 0 }] },
  { ch: 0, steps: [{ len: 2, note: 40, vol: 9, step: 1, dir: 0, duty: 1, sweep: 0 }, { len: 2, note: 34, vol: 6, step: 1, dir: 0, duty: 1, sweep: 0 }] },
  { ch: 0, steps: [{ len: 3, note: 49, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 3, note: 53, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 3, note: 56, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 8, note: 61, vol: 12, step: 3, dir: 0, duty: 2, sweep: 0 }] },
  { ch: 3, steps: [{ len: 6, note: 34, vol: 15, step: 3, dir: 0 }, { len: 6, note: 20, vol: 15, step: 3, dir: 0 }, { len: 8, note: 44, vol: 15, step: 4, dir: 0 }, { len: 20, note: 58, vol: 14, step: 7, dir: 0 }] },
  { ch: 0, steps: [{ len: 8, note: 25, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 8, note: 24, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 8, note: 25, vol: 12, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 16, note: 24, vol: 12, step: 4, dir: 0, duty: 2, sweep: 0 }] },
  { ch: 0, steps: [{ len: 3, note: 49, vol: 10, step: 0, dir: 0, duty: 2, sweep: 0 }, { len: 6, note: 61, vol: 10, step: 2, dir: 0, duty: 2, sweep: 0 }] },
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
      if (ch === 3) { const d = { K: [40, 4], S: [18, 5], H: [3, 6] }[t]; if (d) { c[0] = d[0]; c[1] = d[1]; } return; }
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
  // per-row effects: vibrato on long title notes
  return {
    instruments: M.defaultInstruments(), waves: M.defaultWaves(), patterns: pats, sfx: M.defaultSfx(),
    songs: [
      { name: 'Título', tempo: 7, order: [0, 1], loop: 0 },
      { name: 'Stage', tempo: 6, order: [2, 3, 2, 3], loop: 0 },
      { name: 'Jefe', tempo: 5, order: [4, 5], loop: 0 },
      { name: 'Game over', tempo: 8, order: [6], loop: 255 },
      { name: 'Victoria', tempo: 6, order: [7], loop: 255 },
    ],
    assign: { title: 0, boss: 2, gameover: 3, win: 4 },
  };
};
M.migrate = function (p) {
  if (!p.music) { p.music = M.sampleMusic(); (p.stages || []).forEach(st => { if (st.music === undefined) st.music = 1; }); }
  const m = p.music;
  m.instruments = m.instruments || M.defaultInstruments(); m.waves = m.waves || M.defaultWaves(); m.patterns = m.patterns || []; m.songs = m.songs || []; m.sfx = m.sfx || M.defaultSfx();
  while (m.sfx.length < M.SFX_NAMES.length) m.sfx.push(M.defaultSfx()[m.sfx.length]);
  m.assign = m.assign || { title: -1, boss: -1, gameover: -1, win: -1 };
  (p.stages || []).forEach(st => { if (st.music === undefined) st.music = -1; });
  return p;
};
const le16 = (B, o, v) => { B[o] = v & 255; B[o + 1] = (v >> 8) & 255; };
// music bank: driver code (copied by the caller) at 0x0000, data at 0x1000 (= 0x5000 when mapped)
M.serialize = function (p) {
  M.migrate(p);
  const m = p.music, D = new Uint8Array(0x3000), warn = [];
  D[0] = 77;
  const songs = m.songs.slice(0, M.MAX_SONGS); D[1] = songs.length;
  m.instruments.slice(0, M.MAX_INS).forEach((I, k) => {
    const o = 0x22 + (k + 1) * 8, len = I.len | 0;
    D[o] = I.type | 0;
    D[o + 1] = I.type === 2 ? ((I.noise7 ? 0x80 : 0) | (len ? 64 - len : 0)) : (((I.duty | 0) & 3) << 6) | (len ? 64 - len : 0);
    D[o + 2] = ((I.vol | 0) << 4) | (I.dir ? 8 : 0) | ((I.step | 0) & 7);
    D[o + 3] = I.sweep | 0; D[o + 4] = (I.wave | 0) & 7; D[o + 5] = I.wvol === undefined ? 1 : I.wvol & 3; D[o + 6] = len ? 1 : 0;
  });
  m.waves.slice(0, M.MAX_WAVES).forEach((w, k) => { for (let i = 0; i < 16; i++) D[0xA2 + k * 16 + i] = ((w[i * 2] & 15) << 4) | (w[i * 2 + 1] & 15); });
  let at = 0x1C2;
  const put = (bytes) => { if (at + bytes.length > D.length) { warn.push('full'); return 0; } D.set(bytes, at); const o = at; at += bytes.length; return o; };
  m.patterns.slice(0, M.MAX_PATS).forEach((pt, k) => {
    const b = new Uint8Array(M.ROWS * 12);
    pt.rows.forEach((c, i) => { b[i * 3] = c[0] | 0; b[i * 3 + 1] = (((c[1] | 0) & 15) << 4) | ((c[2] | 0) & 15); b[i * 3 + 2] = c[3] | 0; });
    le16(D, 0x142 + k * 2, put(b));
  });
  songs.forEach((s, k) => { const ord = (s.order || []).slice(0, 64).filter(i => i < m.patterns.length); le16(D, 0x02 + k * 2, put([s.tempo || 6, ord.length, s.loop === 255 ? 255 : Math.min(s.loop | 0, Math.max(0, ord.length - 1)), ...ord])); });
  m.sfx.slice(0, 16).forEach((x, k) => {
    if (!x || !x.steps || !x.steps.length) return;
    const b = [x.ch === 3 ? 1 : 0, Math.min(16, x.steps.length)];
    x.steps.slice(0, 16).forEach(s => {
      const env = ((s.vol | 0) << 4) | (s.dir ? 8 : 0) | ((s.step | 0) & 7);
      if (x.ch === 3) { const v = Math.max(1, Math.min(63, s.note | 0)); b.push(s.len | 0 || 1, ((v >> 2) << 4) | (v & 3) | (s.noise7 ? 8 : 0), env, 0); }
      else b.push(s.len | 0 || 1, Math.max(1, Math.min(72, s.note | 0)), env, (((s.duty | 0) & 3) << 6) | ((s.sweep | 0) & 0x7F));
    });
    le16(D, 0x122 + k * 2, put(b));
  });
  M.lastUse = { bytes: at, max: D.length, full: warn.length > 0 };
  return D;
};
root.GBMusic = M;
if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
