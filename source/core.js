// 4Shade Studio core: project model, sample project, serializer → ROM patch.
(function (root) {
const C = {};
C.MAX_BG = 128;
C.TITLE_CHARS = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!?.-:*x,'/+=";
C.FONT0 = 128;
C.FONT_HEX="00000000000000003C666E7666663C001838181818187E003C66060C30607E003C66061C06663C000C1C3C6C7E0C0C007E607C0606663C001C30607C66663C007E060C18303030003C66663C66663C003C66663E060C3800183C66667E6666007C66667C66667C003C66606060663C00786C6666666C78007E60607C60607E007E60607C606060003C66606E66663E006666667E666666007E18181818187E003E0C0C0C0C6C3800666C7870786C66006060606060607E0063777F6B6363630066767E7E6E6666003C66666666663C007C66667C606060003C6666666A6C36007C66667C6C6666003C66603C06663C007E181818181818006666666666663C0066666666663C18006363636B7F77630066663C183C6666006666663C181818007E060C1830607E0018181818180018003C66060C1800180000000000001818000000007E000000000018180018180000367F7F7F3E1C080000663C183C6600000000000000181830181830000000000002060C183060C0000018187E1818000000007E007E000000";
C.fontTile = function (i) { const h = C.FONT_HEX.substr(i * 16, 16), t = new Array(64).fill(0); if (h.length < 16) return t; for (let y = 0; y < 8; y++) { const b = parseInt(h.substr(y * 2, 2), 16); for (let x = 0; x < 8; x++) t[y * 8 + x] = (b >> (7 - x)) & 1 ? 3 : 0; } return t; };

function art(rows, w) { // ASCII → pixel array
  const out = new Array(w * rows.length).fill(0);
  rows.forEach((r, y) => { for (let x = 0; x < w; x++) { const ch = r[x] || '.'; out[y * w + x] = ch === '.' ? 0 : +ch; } });
  return out;
}
function mirror(half, w, h) { // half width w/2 → full width w
  const hw = w / 2, out = new Array(w * h).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < hw; x++) { const v = half[y * hw + x]; out[y * w + x] = v; out[y * w + (w - 1 - x)] = v; }
  return out;
}
const pad16 = (rows) => { while (rows.length < 16) rows.push('................'); return rows; };
C.art = art; C.mirror = mirror;

// ---------- sample assets ----------
function sampleSprites() {
  const shipTop = [
    '.......3', '......32', '......32', '.....322', '.....321', '....3321', '...33221', '..332222',
    '.3222222', '32223332', '3223..32', '333...32', '......33', '.......3', '........', '........'];
  const ship = mirror(art(shipTop, 8), 16, 16);
  const shipB = ship.slice();
  // flame
  [[13, 7, 1], [13, 8, 1], [14, 7, 2], [14, 8, 2]].forEach(([y, x, v]) => shipB[y * 16 + x] = v);
  [[13, 7, 2], [13, 8, 2], [14, 7, 1], [14, 8, 1], [15, 7, 1], [15, 8, 1]].forEach(([y, x, v]) => ship[y * 16 + x] = v);
  const e1 = mirror(art(['........', '.....333', '...33222', '..322111', '.3221111', '33333333', '31212121', '.3333333', '...3..3.', '........'], 8), 16, 16);
  const e1b = mirror(art(['........', '.....333', '...33222', '..322111', '.3221111', '33333333', '32121212', '.3333333', '....3..3', '........'], 8), 16, 16);
  const e2 = mirror(art(['....3...', '.....3..', '....3333', '...32222', '..322333', '..323111', '.3323113', '3.323113', '3.322333', '.3332222', '...33223', '..3..333', '.3....3.', '3.......'], 8), 16, 16);
  const e2b = mirror(art(['........', '...3....', '....3333', '...32222', '..322333', '..323111', '.3323113', '.3323113', '33322333', '..332222', '...33223', '...3.333', '..3...3.', '..3.....'], 8), 16, 16);
  const e3 = mirror(art(['........', '.......3', '......32', '.....321', '3...3211', '33.32111', '3333211.', '32222111', '33333222', '...33332', '....3..3', '...3....'], 8), 16, 16);
  const e3b = mirror(art(['........', '.......3', '......32', '.....321', '....3211', '3..32111', '3333211.', '32222111', '33333222', '...33332', '...3..3.', '..3.....'], 8), 16, 16);
  const e4 = mirror(art(['......33', '....3322', '...32222', '..322333', '.3223111', '.3231131', '32231131', '32223111', '32222333', '.3222222', '.3322222', '..333222', '....3333'], 8), 16, 16);
  const e4b = mirror(art(['......33', '....3322', '...32222', '..322333', '.3223111', '.3231311', '32231311', '32223111', '32222333', '.3222222', '.3322222', '..333222', '....3333'], 8), 16, 16);
  // jellyfish (tentacles sway) and spiked sea mine (blinks)
  const e5 = mirror(art(['.....333', '...33222', '..322222', '.3221122', '.3211112', '.3222222', '..333333', '...3.3.3', '...3.3.3', '..3..3.3', '..3.3..3', '...3...3', '...3..3.', '....3...'], 8), 16, 16);
  const e5b = mirror(art(['.....333', '...33222', '..322222', '.3221122', '.3211112', '.3222222', '..333333', '...3.3.3', '..3..3.3', '..3.3..3', '...3..3.', '...3..3.', '..3...3.', '..3.....'], 8), 16, 16);
  const e6 = mirror(art(['.......3', '...3...3', '....3.33', '.....322', '..3.3222', '...32212', '..322111', '33322111', '..322111', '...32212', '..3.3222', '.....322', '....3.33', '...3...3', '.......3', '........'], 8), 16, 16);
  const e6b = e6.map(v => (v === 1 ? 3 : v));
  // boss parts: turret, shield, orb
  const bpTur = art(['..33....', '.3223...', '.3223...', '.3223...', '.3223...', '332233..', '3211123.', '3213123.', '3211123.', '3222223.', '.33333..', '........', '........', '........', '........', '........'], 16);
  const bpShd = mirror(art(['........', '...33333', '.3322222', '32211111', '32111111', '33333333', '........', '........', '........', '........', '........', '........', '........', '........', '........', '........'], 8), 16, 16);
  const bpOrb = art(['..3333..', '.322223.', '32112223', '32122223', '32222223', '32222223', '.322223.', '..3333..'].concat(new Array(8).fill('')), 16);
  const ex1 = mirror(art(['........', '........', '.....3..', '..3...3.', '....3322', '...33211', '..33211.', '...3211.', '...3211.', '..33211.', '...33211', '....3322', '..3...3.', '.....3..', '........', '........'], 8), 16, 16);
  const ex2 = mirror(art(['.3......', '...3...3', '.......2', '3...2...', '....1..2', '..2...1.', '.....1..', '...2..1.', '.3...1..', '.....1..', '..2...1.', '....1..2', '3...2...', '.......2', '...3...3', '.3......'], 8), 16, 16);
  // power-up icons (8x8, never rotated): shot, speed, shield, life
  const itShot = art(['..3333..', '.322223.', '32211223', '32211223', '32122123', '32222223', '.322223.', '..3333..'], 8);
  const itSpd = art(['..3333..', '.322223.', '32133123', '32313213', '32133123', '32313213', '.322223.', '..3333..'], 8);
  const itShd = art(['..3333..', '.321123.', '32122213', '32122213', '32122213', '.321213.', '..3113..', '...33...'], 8);
  const itLife = art(['........', '.33..33.', '3113311.', '31111113', '31111113', '.311113.', '..3113..', '...33...'], 8);
  const bbul = art(['..3333..', '.322223.', '32211223', '32111123', '32111123', '32211223', '.322223.', '..3333..'], 8);
  const ebul2 = art(['...33...', '..3223..', '.321123.', '32111123', '.321123.', '..3223..', '...33...', '........'], 8);
  const bx1 = mirror(art(['..3.....', '...3..3.', '3...32..', '.3.3221.', '..32211.', '.32211..', '3221111.', '.3211111', '.3211111', '3221111.', '.32211..', '..32211.', '.3.3221.', '3...32..', '...3..3.', '..3.....'], 8), 16, 16);
  const bx2 = mirror(art(['3.......', '.....3..', '..1.....', '......2.', '.2..1...', '....3...', '1.......', '...2...1', '.3.....1', '1.......', '....3...', '.2..1...', '......2.', '..1.....', '.....3..', '3.......'], 8), 16, 16);
  const ex3 = mirror(art(['........', '.....333', '...33222', '..32211.', '..321...', '.321....', '.321....', '.321....', '.321....', '.321....', '.321....', '..321...', '..32211.', '...33222', '.....333', '........'], 8), 16, 16);
  const pbul = art(['...33...', '..3113..', '..3113..', '..3113..', '..3223..', '..3223..', '...33...', '........'], 8);
  const ebul = art(['........', '..3333..', '.322223.', '.321123.', '.321123.', '.322223.', '..3333..', '........'], 8);
  const bossHalf = art([
    '................', '...........33333', '.........3322222', '........32222222', '.......322223333', '......3222231111', '.....32222311111', '....322222311133',
    '...3222222231133', '..32222222223111', '..33333322222333', '.3211113322222222', '.3211111132222222', '32211331132222222', '32211331132222233', '3221111113222223',
    '3222111132222231', '3222222222222311', '.322222222223111', '.333332222231111', '..32223333331111', '..322233113311113', '...3222311331133', '...33223111133333',
    '....3223311332222', '....32223333222222', '.....3322222222233', '......33322222333', '.........3333333.', '...........3..3..', '..........3...3..', '................'], 16);
  const boss = mirror(bossHalf, 32, 32);
  const bossB = boss.map((v, i) => { const y = i >> 5; return (y >= 9 && y <= 14) ? (v === 1 ? 3 : v === 3 && y >= 11 ? 1 : v) : v; });
  return { player: [ship, shipB], pbul, ebul, enemies: [[e1, e1b], [e2, e2b], [e3, e3b], [e4, e4b], [e5, e5b], [e6, e6b]], expl: [ex1, ex2], bossF: [boss, bossB], bparts: [bpTur, bpShd, bpOrb], items: [itShot, itSpd, itShd, itLife], bbul, bexpl: [bx1, bx2], ebul2, expl2: [ex3, ex2], speed: [8, 16, 16, 12, 20, 14, 24], bossSpeed: 20 };
}

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function sampleTiles() {
  const T = [];
  const blank = () => new Array(64).fill(0);
  // 0 water calm
  T.push(blank());
  // 1 water ripple
  let t = blank(); [[2, 1], [3, 1], [4, 1], [6, 5], [7, 5], [0, 5]].forEach(([x, y]) => t[y * 8 + x] = 1); T.push(t);
  // 2 water ripple 2
  t = blank(); [[5, 2], [6, 2], [1, 6], [2, 6], [3, 6]].forEach(([x, y]) => t[y * 8 + x] = 1); T.push(t);
  // 3..11 island nine-slice from a 24x24 rounded blob
  const big = new Array(24 * 24).fill(0);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const cx = Math.max(0, Math.max(6 - x, x - 17)), cy = Math.max(0, Math.max(6 - y, y - 17));
    const d = Math.sqrt(cx * cx + cy * cy);
    let v = 0;
    if (d < 7) v = 1;
    if (d < 7 && d >= 4.8) v = 2;
    if (d < 7 && d >= 6) v = 3;
    if (v === 1 && ((x * 7 + y * 13) % 17 === 0)) v = 2;
    if (d >= 7 && d < 7.8 && ((x + y) & 1)) v = 1;
    big[y * 24 + x] = v;
  }
  for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 3; tx++) {
    const tt = blank(); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) tt[y * 8 + x] = big[(ty * 8 + y) * 24 + tx * 8 + x]; T.push(tt);
  }
  // 12 tree
  t = art(['..3333..', '.322213.', '32221213', '32212223', '32222223', '.322223.', '..3333..', '...33...'], 8).map(v => v || 1); T.push(t);
  // 13 rock
  t = art(['11111111', '11333111', '13222311', '32221232', '32112232', '33222331', '11333311', '11111111'], 8); T.push(t);
  // 14 cloud (light)
  t = art(['........', '...11...', '.111111.', '11111111', '11111111', '.111111.', '........', '........'], 8); T.push(t);
  // 15..26 mountains: profile repeats every 32 px, 3 rows high (rows 0..2 of the band)
  const prof = (x) => { const a = Math.abs(((x + 16) % 32) - 16); return 6 + a; }; // peak height in px from top of 24px band
  for (let row = 0; row < 3; row++) for (let tx = 0; tx < 4; tx++) {
    const t2 = blank();
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const gx = tx * 8 + x, gy = row * 8 + y, top = prof(gx);
      let v = 0; if (gy >= top) v = 1; if (gy === top || gy === top + 1) v = 2; if (gy > top + 3 && ((gx + gy) % 7 === 0)) v = 2;
      t2[y * 8 + x] = v;
    }
    T.push(t2);
  }
  // 27..28 small far clouds (light), 29 horizon line
  T.push(art(['........', '........', '..1111..', '.111111.', '11111111', '........', '........', '........'], 8));
  T.push(art(['........', '...11...', '.11111..', '1111111.', '........', '........', '........', '........'], 8));
  T.push(art(['22222222', '11111111', '........', '1.......', '........', '....1...', '........', '........'], 8));
  while (T.length < 128) T.push(blank());
  return T;
}

function sampleMap(h) {
  const r = rng(7), m = new Array(20 * h).fill(0);
  for (let i = 0; i < m.length; i++) { const v = r(); m[i] = v < 0.08 ? 1 : v < 0.14 ? 2 : 0; }
  const place = (x0, y0, w, hh) => {
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const gx = x0 + x, gy = y0 + y; if (gx < 0 || gx >= 20 || gy < 0 || gy >= h) continue;
      const cx = x === 0 ? 0 : x === w - 1 ? 2 : 1, cy = y === 0 ? 0 : y === hh - 1 ? 2 : 1;
      let tile = 3 + cy * 3 + cx;
      if (tile === 7 && r() < 0.35) tile = r() < 0.75 ? 12 : 13;
      m[gy * 20 + gx] = tile;
    }
  };
  for (let y = 2; y < h - 6; y += 5 + Math.floor(r() * 4)) {
    const w = 3 + Math.floor(r() * 4), hh = 3 + Math.floor(r() * 4);
    const x = r() < 0.5 ? Math.floor(r() * 4) - 1 : 20 - w + 1 - Math.floor(r() * 4);
    place(x, y, w, hh);
  }
  for (let i = 0; i < h / 6; i++) { const x = Math.floor(r() * 18), y = Math.floor(r() * (h - 1)); if (m[y * 20 + x] < 3 && m[y * 20 + x + 1] < 3) { m[y * 20 + x] = 14; m[y * 20 + x + 1] = 14; } }
  return m;
}

function sampleHMap(w) { // transpose a vertical sample: 18 rows x w columns, row-major
  const v = sampleMap(w), out = new Array(18 * w).fill(0);
  const tr = (t) => (t >= 3 && t <= 11) ? 3 + ((t - 3) % 3) * 3 + Math.floor((t - 3) / 3) : t;
  for (let y = 0; y < 18; y++) for (let x = 0; x < w; x++) out[y * w + x] = tr(v[x * 20 + y]);
  return out;
}
function sampleHWaves(w) {
  const r = rng(99), out = [];
  for (let col = 24; col < w - 2; col += 3 + Math.floor(r() * 3)) {
    const type = col < 40 ? (r() < 0.7 ? 0 : 1) : Math.floor(r() * 4), n = type === 0 && r() < 0.5 ? 3 : 1, y0 = 8 + Math.floor(r() * 70);
    for (let k = 0; k < n; k++) out.push({ col, type, y: Math.min(120, y0 + k * 20) });
  }
  return out;
}
C.sampleHMap = sampleHMap;
function sampleParallaxMap(w) { // rows 0-3 sky, 4-6 mountains, 7 horizon, 8-17 sea + islands
  const m = sampleHMap(w);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < 4; y++) m[y * w + x] = 0;
    for (let y = 0; y < 3; y++) m[(4 + y) * w + x] = 15 + y * 4 + (x % 4);
    m[7 * w + x] = 29;
    for (let y = 8; y < 10; y++) if (m[y * w + x] >= 3) m[y * w + x] = 0;
  }
  [[2, 1, 27], [3, 1, 28], [11, 2, 27], [19, 0, 28], [20, 0, 27], [27, 2, 28]].forEach(([x, y, t]) => { for (let k = x; k < w; k += 32) m[y * w + k] = t; });
  return m;
}
C.sampleParallaxMap = sampleParallaxMap; C.sampleHWaves = sampleHWaves;

function textCells(s) { return [...s.toUpperCase()].map(ch => { const i = C.TITLE_CHARS.indexOf(ch); return C.FONT0 + (i < 0 ? 0 : i); }); }
C.textCells = textCells;

function sampleTitleMap() {
  const m = sampleMap(18);
  // clear a band for the title
  for (let y = 3; y < 7; y++) for (let x = 0; x < 20; x++) m[y * 20 + x] = 0;
  for (let y = 12; y < 15; y++) for (let x = 3; x < 17; x++) m[y * 20 + x] = 0;
  for (let y = 15; y < 18; y++) for (let x = 1; x < 19; x++) m[y * 20 + x] = 0;
  return m;
}
function sampleSplashMap() {
  const m = new Array(360).fill(C.FONT0);
  const put = (x, y, s) => textCells(s).forEach((c, i) => m[y * 20 + x + i] = c);
  put(5, 7, 'HECHO CON');
  put(3, 9, '4SHADE STUDIO');
  for (let x = 2; x < 18; x++) { m[5 * 20 + x] = C.FONT0 + 40; m[12 * 20 + x] = C.FONT0 + 40; }
  return m;
}

function screenMap(lines, frame) { // text screen as a 20x18 map: [[row, text], ...]
  const m = new Array(360).fill(C.FONT0);
  if (frame) for (let x = 1; x < 19; x++) { m[1 * 20 + x] = C.FONT0 + 40; m[16 * 20 + x] = C.FONT0 + 40; }
  lines.forEach(([y, t]) => { const c = textCells(t), x0 = Math.max(0, (20 - c.length) >> 1); c.forEach((v, i) => m[y * 20 + x0 + i] = v); });
  return m;
}
C.screenMap = screenMap;
C.defaultScreens = function () {
  return {
    story: [screenMap([[4, 'EN EL 2099...'], [7, 'UNA FLOTA ALIEN'], [8, 'INVADE LAS ISLAS.'], [12, 'SOLO QUEDA'], [13, 'UN HALCON.']], true),
            screenMap([[6, 'DESPEGA, PILOTO.'], [9, 'EL CIELO ES TUYO.'], [14, 'PULSA A']], true)],
    gameover: { on: false, map: screenMap([[5, 'FIN DEL JUEGO'], [8, 'LA FLOTA GANO'], [9, 'ESTA VEZ...'], [14, 'PULSA START']], true) },
    pause: { on: false, map: screenMap([[7, 'PAUSA'], [10, 'START PARA SEGUIR']], true) },
    win: { on: false, map: screenMap([[5, 'NIVEL SUPERADO!'], [8, 'BUEN VUELO,'], [9, 'PILOTO.'], [14, 'PULSA START']], true) },
    scoreRow: 11,
  };
};

C.SPR_MAX = { player: 4, enemy: 4, boss: 2 };
C.MAX_ETYPES = 16;      // enemy library size
C.STAGE_ETYPES = 4;     // distinct enemy types one stage can use (sprite VRAM)
C.migrateSprites = function (p) {
  const sp = p.sprites;
  if (!sp.bossF) { sp.bossF = [sp.boss]; delete sp.boss; }
  if (!sp.speed) sp.speed = [8, 16, 16, 16, 16, 16];
  if (!sp.bparts) sp.bparts = sampleSprites().bparts;
  { const d = sampleSprites(); ['items', 'bbul', 'bexpl', 'ebul2', 'expl2'].forEach(k => { if (!sp[k]) sp[k] = d[k]; }); }
  if (sp.bossSpeed === undefined) { sp.bossSpeed = sp.speed[5] || 16; sp.speed = sp.speed.slice(0, 5); }
  for (let i = 0; i < (p.enemies || []).length; i++) if (!sp.speed[1 + i]) sp.speed[1 + i] = 16;
  (p.enemies || []).forEach((e, i) => { if (e.anim === 0 && sp.enemies[i].length > 1) sp.enemies[i].length = 1; delete e.anim; });
  return p;
};
// animation speed by slot key: 0 player, 1+i enemy i, 'boss'
C.spd = (sp, sk) => (sk === 'boss' ? sp.bossSpeed : sp.speed[sk]) || 16;
C.setSpd = (sp, sk, v) => { if (sk === 'boss') sp.bossSpeed = v; else sp.speed[sk] = v; };
C.fireCad = (f) => Math.max(0, Math.min(255, (f && f.cad) | 0));
C.fireByte = (f) => { f = f || {}; const n = Math.max(1, Math.min(5, f.n | 0 || 1)), g = Math.max(1, Math.min(15, f.gap | 0 || 3)); return ((n - 1) & 7) | (f.fan ? 8 : 0) | (g << 4); };
C.LSPD = ['Fija en pantalla', '1/4', '1/2', '3/4', 'Como el mapa', '1,5×', '2×']; C.LSPD_F = [0, 1, 2, 3, 4, 6, 8];
C.LDRIFT = ['Sin deriva', 'Lenta →', 'Lenta ←', 'Rápida →', 'Rápida ←'];
C.LOGOFX = ['Ninguna', 'Cae desde arriba', 'Cae con rebote', 'Revelar de arriba abajo', 'Ondulación', 'Destello', 'Pulso de brillo'];
C.TRANS = ['Fundido a blanco', 'Fundido a negro', 'Corte directo', 'Cortina', 'Barrido lateral', 'Destello'];
C.stageWaves = (st) => (st.dir === 1 ? st.hwaves : st.waves) || [];
// library indices of the enemy types a stage uses, in order of first appearance (scroll order)
C.stageTypes = function (st) {
  const ws = st.dir === 1 ? st.hwaves.slice().sort((a, b) => a.col - b.col) : st.waves.slice().sort((a, b) => b.row - a.row);
  const out = []; ws.forEach(w => { if (!out.includes(w.type)) out.push(w.type); });
  return out;
};
C.newStage = function (name, dir, o = {}) {
  const z = (n) => new Array(n).fill(0);
  return Object.assign({ name, dir, area: { l: 0, r: 0, t: 0, b: 0 }, obs: { mode: 0, bullets: 1 }, map: { h: 64, cells: z(20 * 64) }, hmap: { w: 64, cells: z(18 * 64) }, waves: [], hwaves: [], scroll: 2,
    boss: { on: true, hp: 60, pattern: 1, shot: 1, points: 100 }, parallax: { on: false, bands: [{ row: 0, speed: 1 }, { row: 4, speed: 2 }, { row: 8, speed: 4 }] } }, o);
};
// old single-level projects -> stages
const MUS = () => root.GBMusic || (typeof require !== 'undefined' ? require('./music.js') : null);
C.defaultHeart = () => { const r = ['00110110', '01311111', '01111111', '01111111', '00111110', '00011100', '00001000', '00000000']; return r.join('').split('').map(c => c === '1' ? 3 : c === '3' ? 1 : 0); };
C.TEXT_KEYS = ['start', 'cont', 'newg', 'record', 'points', 'complete', 'cleared', 'end', 'loop2', 'loopn', 'pause1', 'pause2', 'boss'];
C.DEF_TEXTS = { start: 'PULSA START', cont: 'CONTINUAR', newg: 'NUEVA PARTIDA', record: 'RECORD', points: 'PUNTOS', complete: 'JUEGO COMPLETADO!', cleared: 'NIVEL SUPERADO!', end: 'FIN DEL JUEGO', loop2: 'VUELTA 2', loopn: 'SIGUIENTE VUELTA', pause1: 'PAUSA', pause2: '', boss: 'B' };
C.migrate = function (p) {
  if (!p.stages) {
    const st = p.settings || {};
    p.stages = [C.newStage('STAGE 1', st.dir | 0, { map: p.map, hmap: p.hmap || C.newStage('', 0).hmap, waves: p.waves || [], hwaves: p.hwaves || [], scroll: st.scroll || 2, boss: p.boss || C.newStage('', 0).boss })];
    delete p.map; delete p.hmap; delete p.waves; delete p.hwaves; delete p.boss; delete st.dir; delete st.scroll;
  }
  (p.enemies || []).forEach(e => { if (!e.fire) e.fire = { cad: 0, n: 1, fan: 0, gap: 3 }; });
  p.stages.forEach(sg => { if (sg.boss && !sg.boss.fire) sg.boss.fire = sg.boss.shot === 1 ? { cad: 0, n: 3, fan: 1, gap: 4 } : { cad: 0, n: 1, fan: 0, gap: 3 }; });
  if (p.settings && p.settings.trans === undefined) { p.settings.trans = 0; p.settings.transSpd = 1; }
  MUS().migrate(p);
  if (p.sprites && !p.sprites.heart) p.sprites.heart = C.defaultHeart();
  return p;
};
C.sampleProject = function () {
  const h = 96;
  const waves = [];
  const r = rng(42);
  for (let row = h - 22; row > 2; row -= 3 + Math.floor(r() * 3)) {
    const type = row > h - 40 ? (r() < 0.7 ? 0 : 1) : Math.floor(r() * 4);
    const n = type === 0 && r() < 0.5 ? 3 : 1;
    const x0 = 16 + Math.floor(r() * 100);
    for (let k = 0; k < n; k++) waves.push({ row, type, x: Math.min(144, x0 + k * 20) });
  }
  return {
    format: '4shadestudio', version: 1, genre: 'shmup', title: 'HALCON GB',
    sprites: sampleSprites(), bgTiles: sampleTiles(),
    map: { h, cells: sampleMap(h) }, titleMap: sampleTitleMap(), splashMap: sampleSplashMap(),
    splash: { on: true, time: 120 },
    screens: C.defaultScreens(),
    enemies: [
      { name: 'Platillo', pattern: 0, speed: 1, hp: 1, shoot: 0, points: 10, anim: 1 },
      { name: 'Escarabajo', pattern: 1, speed: 1, hp: 2, shoot: 1, points: 20, anim: 1, drop: 2, dropItem: 0 },
      { name: 'Avispa', pattern: 4, speed: 2, hp: 1, shoot: 0, points: 30, anim: 1 },
      { name: 'Torreta', pattern: 5, speed: 1, hp: 4, shoot: 2, points: 50, anim: 1, drop: 3, dropItem: 1 },
      { name: 'Medusa', pattern: 2, speed: 1, hp: 2, shoot: 0, points: 30, anim: 1 },
      { name: 'Mina', pattern: 3, speed: 1, hp: 3, shoot: 2, points: 40, anim: 1 }],
    stages: [
      C.newStage('ISLAS', 0, { map: { h, cells: sampleMap(h) }, waves, boss: { on: true, hp: 40, pattern: 0, shot: 0, points: 100, parts: [{ type: 2, art: 2, hp: 6, dx: 0, dy: 0, points: 20 }, { type: 2, art: 2, hp: 6, dx: 0, dy: 0, points: 20 }] } }),
      C.newStage('COSTA', 1, { hmap: { w: 128, cells: sampleParallaxMap(128) }, hwaves: sampleHWaves(128).filter(q => q.y >= 64 || q.type === 2).map(q => ({ ...q, type: [0, 4, 2, 5][q.type] })), scroll: 3,
        boss: { on: true, hp: 70, pattern: 1, shot: 1, points: 200, parts: [{ type: 0, art: 0, hp: 8, dx: -6, dy: 8, points: 30 }, { type: 0, art: 0, hp: 8, dx: 30, dy: 8, points: 30 }, { type: 1, art: 1, hp: 12, dx: 8, dy: 30, points: 50 }] }, parallax: { on: true, bands: [{ row: 0, speed: 1 }, { row: 4, speed: 2 }, { row: 8, speed: 4 }] } })],
    settings: { lives: 3, pspeed: 3, fire: 8, shot: 1, ebspeed: 1, sound: 1, titleRow: 4, save: 1, facing: 0, bgp: 0xE4, obp0: 0xE4, hud: { pos: 0, fg: 3, bg: 0, lives: 0, energy: 0, bossbar: 0 } }
  };
};

{ const _sp = C.sampleProject; C.sampleProject = () => C.migrate(_sp()); }
C.rotate = function (px, w, cw) { const out = new Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) out[y * w + x] = cw ? px[(w - 1 - x) * w + y] : px[x * w + (w - 1 - y)]; return out; };
C.rotateSprites = function (p, cw) { // turn every sprite 90 degrees (up-facing art -> right-facing)
  const sp = p.sprites, r = (a, w) => { const n = C.rotate(a, w, cw); for (let i = 0; i < a.length; i++) a[i] = n[i]; };
  sp.player.forEach(f => r(f, 16)); r(sp.pbul, 8); r(sp.ebul, 8); sp.enemies.forEach(e => e.forEach(f => r(f, 16))); sp.expl.forEach(f => r(f, 16)); (sp.bossF || [sp.boss]).forEach(f => r(f, 32)); (sp.bparts || []).forEach(f => r(f, 16));
  (p.stages || []).forEach(st => { (st.bossF || []).forEach(f => r(f, 32)); (st.bparts || []).forEach(f => r(f, 16)); });
  if (sp.bbul) r(sp.bbul, 8); if (sp.ebul2) r(sp.ebul2, 8); (sp.bexpl || []).forEach(f => r(f, 16)); (sp.expl2 || []).forEach(f => r(f, 16));
};
// ---------- serializer ----------
function tileBytes(px, w, tx, ty, out, off) { // 8x8 tile at (tx,ty) from image width w
  for (let y = 0; y < 8; y++) {
    let lo = 0, hi = 0;
    for (let x = 0; x < 8; x++) { const v = px[(ty * 8 + y) * w + tx * 8 + x] & 3; lo |= (v & 1) << (7 - x); hi |= (v >> 1) << (7 - x); }
    out[off + y * 2] = lo; out[off + y * 2 + 1] = hi;
  }
}
function put16(img, out, tileIdx) { // 16x16 → 4 tiles TL TR BL BR
  const base = 0x80 + tileIdx * 16;
  tileBytes(img, 16, 0, 0, out, base); tileBytes(img, 16, 1, 0, out, base + 16);
  tileBytes(img, 16, 0, 1, out, base + 32); tileBytes(img, 16, 1, 1, out, base + 48);
}
C.serialize = function (p) {
  const D = new Uint8Array(0x4000);
  const s = p.settings;
  D.set([71, 66, 70, 49], 0); D[4] = 1;
  const title = (p.title || '').toUpperCase().slice(0, 16).padEnd(16, ' ');
  for (let i = 0; i < 16; i++) D[6 + i] = C.TITLE_CHARS.includes(title[i]) ? title.charCodeAt(i) : 32;
  D[22] = s.bgp ?? 0xE4; D[23] = s.obp0 ?? 0xE4; D[24] = 0x1B;
  D[25] = s.pspeed; D[26] = s.lives; D[27] = s.fire; D[28] = s.shot; D[30] = s.ebspeed;
  D[49] = Math.min(C.MAX_STAGES, p.stages.length);
  const hud = Object.assign({ pos: 0, fg: 3, bg: 0, lives: 0, energy: 0, bossbar: 0 }, s.hud || {});
  D[96] = hud.pos | 0; D[97] = (hud.fg & 3) | ((hud.bg & 3) << 2); D[98] = hud.lives ? 1 : 0; D[99] = Math.max(0, Math.min(8, hud.energy | 0)); D[100] = hud.bossbar ? 1 : 0; D[101] = Math.max(0, Math.min(5, s.trans | 0)); D[102] = [3, 5, 8][s.transSpd === undefined ? 1 : s.transSpd] || 5; D[105] = s.titleFx | 0; D[106] = s.splashFx | 0; D[107] = Math.min(17, s.logoTop | 0); D[108] = Math.min(18, s.logoBot === undefined ? 10 : s.logoBot); D[109] = Math.min(60, s.demo | 0); D[110] = (s.demoStage | 0) & 255; { const nl = s.nextLv || {}; D[5] = (nl.en ? 1 : 0) | (((nl.lives | 0) & 3) << 1); }
  { const T = Object.assign({}, C.DEF_TEXTS, s.texts || {}); C.TEXT_KEYS.forEach((k, i) => { const t = String(T[k] || '').toUpperCase().split('').map(c => C.TITLE_CHARS.includes(c) ? c : ' ').join('').slice(0, 18); for (let j = 0; j < 20; j++) D[0x3C00 + i * 20 + j] = j < t.length ? t.charCodeAt(j) : 0; });
    const R = Object.assign({ start: 13, menu: 13, rec: 16, fix: 0 }, s.trows || {}); D[121] = Math.min(18, R.start); D[122] = Math.min(16, R.menu); D[123] = Math.min(18, R.rec); D[124] = R.fix ? 1 : 0; } D[120] = s.fireMode ? 1 : 0; { const t = s.scrText; D[111] = t && !(t.fg === 3 && t.bg === 0) ? 0x80 | (t.fg & 3) | ((t.bg & 3) << 2) : 0; }
  C.migrateSprites(p);
  { const m = p.music, A = (m && m.assign) || {}, so = (k) => (A[k] >= 0 && m && A[k] < m.songs.length ? A[k] + 1 : 0);
    D[113] = so('title'); D[114] = so('boss'); D[115] = so('gameover'); D[116] = so('win'); D[117] = p._sndtest | 0; }
  if (p.sprites.heart) { tileBytes(p.sprites.heart, 8, 0, 0, D, 0x3BC0); D[119] = 1; }
  C.writeAnim(p, [0, 1, 2, 3], D, 50);
  D[37] = s.titleRow; D[38] = s.sound ? 1 : 0; 
  const sc = p.screens || C.defaultScreens();
  D[43] = Math.min(4, sc.story.length); D[44] = sc.gameover.on ? 1 : 0; D[45] = sc.pause.ov ? 2 : sc.pause.on ? 1 : 0; { const o = Object.assign({ dim: 1, col: 0, row: 7 }, sc.pause.ovs || {}); D[125] = o.dim & 3; D[126] = o.col & 3; D[127] = Math.min(17, o.row | 0); } D[46] = sc.win.on ? 1 : 0;
  D[47] = s.save | 0; D[48] = sc.scoreRow ?? 255;
  for (let i = 0; i < 360; i++) { D[0x3180 + i] = sc.gameover.map[i] | 0; D[0x3300 + i] = sc.pause.map[i] | 0; D[0x3480 + i] = sc.win.map[i] | 0; }
  sc.story.slice(0, 4).forEach((m, k) => { for (let i = 0; i < 360; i++) D[0x3600 + k * 360 + i] = m[i] | 0; });
  D[40] = p.splash.on ? 1 : 0; D[41] = Math.max(30, Math.min(255, p.splash.time));
  C.writeETypes(p, [0, 1, 2, 3], D, 64);
  // title-screen sprite set (stages carry their own, see serializeStage)
  C.writeSet(C.orientedSprites(p, 0), [0, 1, 2, 3], D, 0x80);
  p.bgTiles.slice(0, 128).forEach((t, i) => tileBytes(t, 8, 0, 0, D, 0x880 + i * 16));
  for (let i = 0; i < 360; i++) { D[0x2E80 + i] = p.titleMap[i] | 0; D[0x3000 + i] = p.splashMap[i] | 0; }
  return D;
};
// 4 enemy slots -> 8 bytes each of movement params
C.writeETypes = function (p, types, D, off) {
  types.slice(0, 4).forEach((t, i) => { const e = p.enemies[t]; if (!e) return; const o = off + i * 8; D[o] = e.pattern; D[o + 1] = e.speed; D[o + 2] = e.hp; D[o + 3] = e.shoot; D[o + 4] = Math.min(255, Math.round(e.points / 10)); D[o + 5] = C.fireCad(e.fire); D[o + 7] = C.fireByte(e.fire); D[o + 6] = (Math.min(4, e.drop | 0)) | ((e.dropItem | 0) << 4); });
};
// 6 frame counts (player, slot0..3, boss) then 6 speeds
C.writeAnim = function (p, types, D, off) {
  const sq = p.sprites, ef = (t) => sq.enemies[t] ? Math.min(4, sq.enemies[t].length) : 1;
  const nf = [Math.min(4, sq.player.length), ...[0, 1, 2, 3].map(i => ef(types[i])), Math.min(2, sq.bossF.length)];
  const spd = [C.spd(sq, 0), ...[0, 1, 2, 3].map(i => types[i] !== undefined ? C.spd(sq, 1 + types[i]) : 16), C.spd(sq, 'boss')];
  nf.forEach((n, k) => { D[off + k] = n; D[off + 6 + k] = Math.max(1, Math.min(255, spd[k] | 0)); });
};
// sprites as they should face for a stage direction (dir 0 vertical/up, 1 horizontal/right)
C.orientedSprites = function (p, dir) {
  const facingRight = (p.settings.facing | 0) === 1;
  if ((dir === 1) === facingRight) return p.sprites;
  const turned = JSON.parse(JSON.stringify(p.sprites)); C.rotateSprites({ sprites: turned }, !facingRight);
  return turned;
};
// 128-tile sprite VRAM image: player 0-15, bullets 16-17, enemy slots 18+k*16, explosion 82, boss 90
C.writeSet = function (sp, types, D, base, art = {}) {
  const P = (img, idx) => { const b = base + idx * 16; tileBytes(img, 16, 0, 0, D, b); tileBytes(img, 16, 1, 0, D, b + 16); tileBytes(img, 16, 0, 1, D, b + 32); tileBytes(img, 16, 1, 1, D, b + 48); };
  sp.player.slice(0, 4).forEach((f, k) => P(f, k * 4));
  tileBytes(sp.pbul, 8, 0, 0, D, base + 16 * 16); tileBytes(art.ebul && sp.ebul2 ? sp.ebul2 : sp.ebul, 8, 0, 0, D, base + 17 * 16);
  (art.items || []).slice(0, 4).forEach((img, k) => tileBytes(img, 8, 0, 0, D, base + (122 + k) * 16));
  if (sp.bbul) tileBytes(sp.bbul, 8, 0, 0, D, base + 126 * 16);
  types.slice(0, 4).forEach((t, k) => (sp.enemies[t] || []).slice(0, 4).forEach((f, j) => P(f, 18 + k * 16 + j * 4)));
  const ex = art.expl && sp.expl2 ? sp.expl2 : sp.expl; P(ex[0], 82); P(ex[1] || ex[0], 86);
  sp.bossF.slice(0, 2).forEach((f, k) => { for (let j = 0; j < 16; j++) tileBytes(f, 32, j & 3, j >> 2, D, base + (90 + k * 16 + j) * 16); });
};
C.MAX_PARTS = 3; C.BOSS_SPR = 22; // OAM left for boss + parts during the fight
C.PART_TYPES = ['Torreta', 'Escudo', 'Orbe'];
const quadMask = (img) => [0, 1, 2, 3].reduce((m, q) => { const ox = (q & 1) * 8, oy = (q >> 1) * 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (img[(oy + y) * 16 + ox + x]) return m | (1 << q); return m; }, 0);
C.bossMask = function (frames) { let m = 0; frames.slice(0, 2).forEach(f => { for (let j = 0; j < 16; j++) { const tx = (j & 3) * 8, ty = (j >> 2) * 8; for (let y = 0; y < 8 && !(m >> j & 1); y++) for (let x = 0; x < 8; x++) if (f[(ty + y) * 32 + tx + x]) { m |= 1 << j; break; } } }); return m; };
// sprites the boss fight needs: non-empty 8x8 pieces of the boss + of each part
C.bossSprites = function (p, st) {
  const sp = p.sprites, m = C.bossMask(sp.bossF); let n = 0; for (let j = 0; j < 16; j++) if (m >> j & 1) n++;
  ((st.boss && st.boss.parts) || []).slice(0, C.MAX_PARTS).forEach(pt => { const qm = quadMask(sp.bparts[pt.art | 0] || []); for (let q = 0; q < 4; q++) if (qm >> q & 1) n++; });
  return n;
};
C.writeParts = function (p, st, B) {
  const hz = st.dir === 1, osp = C.orientedSprites(p, hz ? 1 : 0), parts = ((st.boss && st.boss.parts) || []).slice(0, C.MAX_PARTS), fr = (p.settings.facing | 0) === 1;
  B[0x1670] = st.boss && st.boss.on ? parts.length : 0;
  parts.forEach((pt, i) => {
    const o = 0x1671 + i * 8, img = osp.bparts[pt.art | 0] || osp.bparts[0];
    const ux = (pt.dx | 0) + 8, uy = (pt.dy | 0) + 8, c = fr ? [uy, 32 - ux] : [ux, uy]; // part centre in the up-facing boss frame
    B[o] = pt.type | 0; B[o + 1] = Math.max(1, Math.min(255, pt.hp | 0)); B[o + 2] = c[0] & 255; B[o + 3] = c[1] & 255; B[o + 4] = quadMask(img); B[o + 5] = Math.min(255, Math.round((pt.points | 0) / 10));
    tileBytes(img, 16, 0, 0, B, 0x2000 + i * 64); tileBytes(img, 16, 1, 0, B, 0x2000 + i * 64 + 16); tileBytes(img, 16, 0, 1, B, 0x2000 + i * 64 + 32); tileBytes(img, 16, 1, 1, B, 0x2000 + i * 64 + 48);
  });
  const bm = C.bossMask(osp.bossF); B[0x168A] = bm & 255; B[0x168B] = bm >> 8;
};
C.MAX_STAGES = 29; // banks 2..30 of a 512 KB MBC1 cart
C.serializeStage = function (st, p) {
  if (p && (st.bossF || st.bparts)) p = Object.assign({}, p, { sprites: Object.assign({}, p.sprites, st.bossF ? { bossF: st.bossF } : {}, st.bparts ? { bparts: st.bparts } : {}) }); // this stage's own boss art
  const B = new Uint8Array(0x4000), hz = st.dir === 1;
  let h, waves;
  if (hz) {
    h = Math.max(20, Math.min(255, st.hmap.w));
    waves = st.hwaves.filter(w => w.col < h).map(w => ({ row: Math.max(0, Math.min(255, h - w.col)), type: w.type, x: w.y }));
    for (let c = 0; c < h; c++) for (let y = 0; y < 18; y++) B[0x20 + c * 18 + y] = st.hmap.cells[y * st.hmap.w + c] | 0;
  } else {
    h = Math.max(18, Math.min(255, st.map.h));
    waves = st.waves.filter(w => w.row < h).map(w => ({ ...w }));
    for (let i = 0; i < 20 * h; i++) B[0x20 + i] = st.map.cells[i] | 0;
  }
  // this stage's enemy types -> engine slots 0..3; waves of a 5th+ type are left out
  const types = C.stageTypes(st).slice(0, C.STAGE_ETYPES);
  waves = waves.filter(w => types.includes(w.type)).map(w => ({ ...w, type: types.indexOf(w.type) }));
  waves = waves.sort((a, b) => b.row - a.row).slice(0, 128);
  // playable area: margins in screen pixels -> engine's logical bounds
  const ar = st.area || {}, L = ar.l | 0, Rm = ar.r | 0, T = ar.t | 0, Bm = ar.b | 0;
  [L, Rm, T, Bm].forEach((v, i) => B[0x1650 + i] = Math.max(0, Math.min(64, v)));
  const ob = st.obs || {}; B[0x1654] = ob.mode ? 1 : 0; B[0x1655] = ob.bullets === 0 ? 0 : 1;
  { const L = (st.layers || []).filter(l => l && l.tile >= 0 && l.tile < 128).slice(0, 4); B[0x1690] = L.length; L.forEach((l, k) => { const w = l.w === 2 && l.tile + 1 < 128 ? 2 : 1, h = l.h === 2 && l.tile + 2 * w - 1 < 128 ? 2 : 1; B[0x1691 + k * 4] = l.tile; B[0x1692 + k * 4] = (w - 1) | ((h - 1) << 1); B[0x1693 + k * 4] = C.LSPD_F[l.speed | 0] ?? 2; B[0x1694 + k * 4] = Math.max(0, Math.min(4, l.drift | 0)); }); }
  if (st.tiles && st.tiles.length) { B[0x1659] = 1; st.tiles.slice(0, 128).forEach((t, i) => tileBytes(t, 8, 0, 0, B, 0x2200 + i * 16)); }
  if (p && p.music) { const k = st.music === undefined ? -1 : st.music; B[0x1658] = k >= 0 && k < p.music.songs.length ? k + 1 : 0; }
  if (st.boss) { const bf = st.boss.fire || (st.boss.shot === 1 ? { n: 3, fan: 1, gap: 4 } : null); B[0x1656] = C.fireCad(bf); B[0x1657] = C.fireByte(bf); }
  if (p) (p.solid || []).forEach(t => { if (t > 0 && t < 128) B[0x1660 + (t >> 3)] |= 1 << (t & 7); });
  if (p) C.writeParts(p, st, B);
  if (p) { C.writeETypes(p, types, B, 0x1620); C.writeAnim(p, types, B, 0x1640); const osp = C.orientedSprites(p, hz ? 1 : 0), sa = st.art || {};
    C.writeSet(osp, types, B, 0x1800, { ebul: sa.ebul, expl: sa.expl, items: p.sprites.items });
    const bx = osp.bexpl || osp.expl; [bx[0], bx[1] || bx[0]].forEach((f, k) => { const b = 0x2110 + k * 64; tileBytes(f, 16, 0, 0, B, b); tileBytes(f, 16, 1, 0, B, b + 16); tileBytes(f, 16, 0, 1, B, b + 32); tileBytes(f, 16, 1, 1, B, b + 48); }); }
  waves.forEach((w, i) => { B[0x1420 + i * 4] = w.row; B[0x1421 + i * 4] = w.type & 3; B[0x1422 + i * 4] = Math.max(0, Math.min(hz ? 120 : 144, w.x)); });
  const b = st.boss;
  B[0] = hz ? 1 : 0; B[1] = h; B[2] = waves.length; B[3] = Math.max(1, Math.min(8, st.scroll | 0));
  B[4] = b.on ? 1 : 0; B[5] = Math.max(1, Math.min(255, b.hp)); B[6] = b.pattern; B[7] = b.shot; B[8] = Math.min(255, Math.round(b.points / 10));
  const bands = hz && st.parallax && st.parallax.on ? st.parallax.bands.slice().sort((a, c) => a.row - c.row).slice(0, 4) : [];
  B[9] = bands.length; bands.forEach((q, i) => { B[10 + i] = Math.max(0, Math.min(17, q.row)); B[14 + i] = [0, 1, 2, 3, 4, 6, 8][Math.max(0, Math.min(6, q.speed | 0))]; });
  const nm = (st.name || '').toUpperCase().slice(0, 14);
  for (let i = 0; i < 14; i++) B[18 + i] = i < nm.length && C.TITLE_CHARS.includes(nm[i]) ? nm.charCodeAt(i) : (i < nm.length ? 32 : 0);
  return B;
};
C.buildROM = function (template, p) {
  C.migrate(p); C.migrateSprites(p);
  const n = Math.max(1, Math.min(C.MAX_STAGES, p.stages.length));
  const T0 = template.subarray ? template : new Uint8Array(template), snd = T0.length >= 0xC000 && p.music && p.music.songs.length + p.music.sfx.length > 0;
  let banks = 2; while (banks < 2 + n + (snd ? 1 : 0)) banks *= 2;
  const rom = new Uint8Array(banks * 0x4000).fill(0xFF);
  rom.set(template.subarray ? template.subarray(0, 0x4000) : new Uint8Array(template).subarray(0, 0x4000), 0);
  rom.set(C.serialize(p), 0x4000);
  { const T = template.subarray ? template : new Uint8Array(template); if (T.length >= 0x6E80) rom.set(T.subarray(0x5080, 0x6E80), 0x5080); } // engine screen code lives in bank 1
  for (let k = 0; k < n; k++) rom.set(C.serializeStage(p.stages[k], p), (2 + k) * 0x4000);
  if (snd) { const mb = 2 + n, o = mb * 0x4000; rom.fill(0, o, o + 0x4000); rom.set(T0.subarray(0x8000, 0x9000), o); rom.set(MUS().serialize(p).subarray(0, 0x3000), o + 0x1000); rom[0x4000 + 112] = mb; }
  rom[0x148] = Math.log2(banks) - 1;
  const t = (p.title || 'GB GAME').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 15).padEnd(15, '\0');
  for (let i = 0; i < 15; i++) rom[0x134 + i] = t.charCodeAt(i);
  rom[0x143] = 0;
  const sv = (p.settings.save | 0) > 0; rom[0x147] = sv ? 0x03 : 0x01; rom[0x149] = sv ? 0x02 : 0x00;
  let x = 0; for (let i = 0x134; i <= 0x14C; i++) x = (x - rom[i] - 1) & 0xFF; rom[0x14D] = x;
  let sum = 0; for (let i = 0; i < rom.length; i++) if (i !== 0x14E && i !== 0x14F) sum = (sum + rom[i]) & 0xFFFF;
  rom[0x14E] = sum >> 8; rom[0x14F] = sum & 0xFF;
  return rom;
};
root.GBCore = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
