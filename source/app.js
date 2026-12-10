{
const C = window.GBCore, GB = window.GB;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROM_TEMPLATE = Uint8Array.from(atob(window.SHMUP_ROM_B64), c => c.charCodeAt(0));

// ---------------- palettes ----------------
const PALS = {
  dmg: { name: 'Verde clásico', c: ['#e0f8d0', '#88c070', '#346856', '#081820'] },
  pocket: { name: 'Pocket gris', c: ['#e8e8e0', '#a8a8a0', '#585850', '#181810'] },
  dusk: { name: 'Atardecer', c: ['#fff6d3', '#f9a875', '#eb6b6f', '#7c3f58'] },
  dmgreal: { name: 'Game Boy (pantalla real)', c: ['#9bbc0f', '#8bac0f', '#306230', '#0f380f'] },
  light: { name: 'Game Boy Light (luz)', c: ['#00b581', '#009a71', '#00694a', '#004f3b'] },
  sgb1a: { name: 'Super Game Boy 1-A', c: ['#f7e7c6', '#d68e49', '#a63725', '#331e50'] },
  cU: { name: 'GBC ↑ Café', c: ['#ffffff', '#ffad63', '#843100', '#000000'] },
  cUA: { name: 'GBC ↑+A Rojo', c: ['#ffffff', '#ff8484', '#943a3a', '#000000'] },
  cUB: { name: 'GBC ↑+B Café oscuro', c: ['#ffe7c5', '#cc9c85', '#846b29', '#5b3109'] },
  cL: { name: 'GBC ← Azul', c: ['#ffffff', '#65a49b', '#0000fe', '#000000'] },
  cLA: { name: 'GBC ←+A Azul oscuro', c: ['#ffffff', '#8b8cde', '#53528c', '#000000'] },
  cLB: { name: 'GBC ←+B Gris', c: ['#ffffff', '#a5a5a5', '#525252', '#000000'] },
  cD: { name: 'GBC ↓ Pastel', c: ['#ffffa5', '#ff9494', '#9494ff', '#000000'] },
  cDA: { name: 'GBC ↓+A Rojo y amarillo', c: ['#ffffff', '#ffff00', '#ff0000', '#000000'] },
  cDB: { name: 'GBC ↓+B Amarillo', c: ['#ffffff', '#ffff00', '#7d4900', '#000000'] },
  cR: { name: 'GBC → Verde', c: ['#ffffff', '#52ff00', '#ff4200', '#000000'] },
  cRA: { name: 'GBC →+A Verde y azul', c: ['#ffffff', '#7bff31', '#0063c5', '#000000'] },
  cRB: { name: 'GBC →+B Invertido', c: ['#000000', '#008484', '#ffde7b', '#ffffff'] },
};
let pal = 'dmg', palRGB = [];
function setPal(k) { pal = PALS[k] ? k : 'dmg'; setTimeout(applyTheme, 0); palRGB = PALS[pal].c.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))); try { localStorage.setItem('4s.pal', pal); } catch (e) {} }
try { setPal(localStorage.getItem('4s.pal') || 'dmg'); } catch (e) { setPal('dmg'); }
// ---------------- editor themes: Estudio (default greys), Consola (handheld plastic), Paleta GB (the game's 4 colours + in-between shades)
var theme = 'studio', themeMap = null;
const THEMES = { studio: 'Estudio', consola: 'Consola', paleta: 'Paleta GB' };
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const rgbHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lumC = c => .299 * c[0] + .587 * c[1] + .114 * c[2];
const UI_GREYS = ['111111', '161616', '181818', '1b1b1b', '1d1d1d', '1e1e1e', '232323', '242424', '262626', '2a2a2a', '2b2b2b', '2e2e2e', '303030', '333333', '363636', '3a3a3a', '3d3d3d', '444444', '4a4a4a', '555555', '666666', '777777', '9a9a9a', 'bbbbbb', 'd9d9d9', 'f2f2f2', 'ffffff'];
const CONSOLA = { '111111': '#8c877b', '161616': '#a9a498', '181818': '#f6f3ea', '1b1b1b': '#26252d', '1d1d1d': '#cdc9bd', '1e1e1e': '#f7f5ee', '232323': '#bfbaad', '242424': '#ece8de', '262626': '#ebe7dc', '2a2a2a': '#b7b2a5',
  '2b2b2b': '#e3dfd4', '2e2e2e': '#e0dcd0', '303030': '#d8d4c8', '333333': '#c4bfb2', '363636': '#d0cbbf', '3a3a3a': '#b3aea1', '3d3d3d': '#cbc6b9', '444444': '#aaa598', '4a4a4a': '#b8b3a6', '555555': '#9e998c',
  '666666': '#8a857a', '777777': '#77736a', '9a9a9a': '#625e57', 'bbbbbb': '#4a4740', 'd9d9d9': '#24232b', 'f2f2f2': '#1c1b22', 'ffffff': '#121117' };
function paletaMap() { // dark UI built from the current palette, darkest → lightest, with mixes between the 4 shades
  const d = palRGB.slice().sort((p, q) => lumC(p) - lumC(q)), K = [0, 0, 0], W = [255, 255, 255];
  const stops = [[0x00, mixC(d[0], K, .6)], [0x16, mixC(d[0], K, .4)], [0x1d, mixC(d[0], K, .22)], [0x2b, mixC(d[0], d[1], .14)], [0x3d, mixC(d[0], d[1], .32)], [0x55, mixC(d[0], d[1], .58)],
    [0x77, mixC(d[1], d[2], .25)], [0x9a, mixC(d[1], d[2], .7)], [0xbb, mixC(d[2], d[3], .45)], [0xd9, mixC(d[2], d[3], .85)], [0xff, mixC(d[3], W, .35)]];
  const m = {}; UI_GREYS.forEach(g => { const L = parseInt(g.substr(0, 2), 16); let i = 0; while (i < stops.length - 2 && L > stops[i + 1][0]) i++; const [l0, c0] = stops[i], [l1, c1] = stops[i + 1]; m[g] = rgbHex(mixC(c0, c1, Math.max(0, Math.min(1, (L - l0) / (l1 - l0))))); });
  m._ac = rgbHex(lumC(d[2]) > 90 ? d[2] : mixC(d[2], d[3], .5)); m._ac2 = rgbHex(mixC(d[2], d[3], .35)); m._bl = rgbHex(mixC(d[1], d[2], .2)); m._bl2 = rgbHex(mixC(d[1], d[2], .4)); m._sel = rgbHex(mixC(d[0], d[1], .62));
  return m;
}
function TC(hex) { // a UI grey (#rrggbb or #rrggbbaa) translated to the current theme
  if (!themeMap || typeof hex !== 'string' || hex[0] !== '#') return hex;
  let s = hex.slice(1); if (s.length <= 4) s = s.split('').map(c => c + c).join('');
  const c = themeMap[s.slice(0, 6).toLowerCase()]; return c ? c + s.slice(6) : hex;
}
function applyTheme(k) {
  if (k !== undefined) { theme = THEMES[k] ? k : 'studio'; try { localStorage.setItem('4s.theme', theme); } catch (e) {} }
  const b = document.body; if (!b) return;
  themeMap = theme === 'consola' ? Object.assign({ _ac: '#c2304f', _ac2: '#d9506c', _bl: '#3e4a7a', _bl2: '#4d5a8f', _sel: '#c3cbe6' }, CONSOLA) : theme === 'paleta' ? paletaMap() : null;
  b.dataset.theme = theme;
  const st = b.style; UI_GREYS.forEach(g => themeMap ? st.setProperty('--g' + g, themeMap[g]) : st.removeProperty('--g' + g));
  const V2 = { '--bg': '1d1d1d', '--rg': '2b2b2b', '--hd': '303030', '--hd2': '3d3d3d', '--ln': '161616', '--tx': 'd9d9d9', '--tx2': '9a9a9a', '--in': '1e1e1e' };
  Object.entries(V2).forEach(([v, g]) => themeMap ? st.setProperty(v, themeMap[g]) : st.removeProperty(v));
  [['--ac', '_ac'], ['--ac2', '_ac2'], ['--bl', '_bl'], ['--bl2', '_bl2'], ['--sel', '_sel']].forEach(([v, g]) => themeMap ? st.setProperty(v, themeMap[g]) : st.removeProperty(v));
  st.colorScheme = theme === 'consola' ? 'light' : '';
  $$('[data-theme-pick]').forEach(e => e.classList.toggle('on', e.dataset.themePick === theme));
  $$('#thPalSw b').forEach((e, i) => e.style.background = PALS[pal].c[i]);
  if (!applyTheme.wired) { applyTheme.wired = 1; $$('[data-theme-pick]').forEach(e => e.addEventListener('click', () => { applyTheme(e.dataset.themePick); toast('Apariencia: ' + THEMES[theme]); })); }
  if (typeof draw === 'function') try { draw(); } catch (e) {}
}
try { theme = THEMES[localStorage.getItem('4s.theme')] ? localStorage.getItem('4s.theme') : 'studio'; } catch (e) {}


// ---------------- state ----------------
const BOSS = -1; // S.enemy value for the boss
const S = {
  p: null, ws: 'sprites', tool: 'pen', color: 3,
  sprite: 'player', frame: 0, tile: 1, map: 'level', mapTool: 'pen', brush: 1,
  wave: -1, enemy: 0, stage: 0, stamp: -1, grid: true, lsnap: 8, lguides: true, lgrid: false, onion: true, text: 'HOLA',
};
const undoS = [], redoS = [];
function snapshot() { return JSON.stringify(S.p); }
function commit() { undoS.push(snapshot()); if (undoS.length > 60) undoS.shift(); redoS.length = 0; dirty(); }
function undo() { if (!undoS.length) return toast('Nada que deshacer'); redoS.push(snapshot()); S.p = JSON.parse(undoS.pop()); afterLoad(false); toast('Deshecho'); }
function redo() { if (!redoS.length) return toast('Nada que rehacer'); undoS.push(snapshot()); S.p = JSON.parse(redoS.pop()); afterLoad(false); }
let saveT = 0;
function dirty() { clearTimeout(saveT); saveT = setTimeout(autosave, 700); mapDirty = true; }
let bootBad = false, prevKept = false, edited = false;
function autosave() {
  edited = true;
  try {
    if (!prevKept) { const old = localStorage.getItem('4s.autosave'); if (old && !bootBad) { localStorage.setItem('4s.autosave.prev', old); localStorage.setItem('4s.autosave.prevT', localStorage.getItem('4s.autosaveT') || ''); } prevKept = true; }
    if (!bootBad) { localStorage.setItem('4s.autosave', snapshot()); localStorage.setItem('4s.autosaveT', String(Date.now())); }
  } catch (e) {}
  cloudAutosave();
}

function emptyProject() {
  const p = C.sampleProject();
  const z = (n) => new Array(n).fill(0);
  p.title = 'MI JUEGO';
  p.sprites = { player: [z(256), z(256)], pbul: z(64), ebul: z(64), enemies: [0, 1, 2, 3].map(() => [z(256), z(256)]), expl: [z(256), z(256)], bossF: [z(1024)], speed: [8, 16, 16, 16, 16], bossSpeed: 16 };
  // keep tiny placeholders so the game is playable from minute one
  const box = (w, v) => { const a = z(w * w); for (let y = 2; y < w - 2; y++) for (let x = 2; x < w - 2; x++) a[y * w + x] = (x === 2 || y === 2 || x === w - 3 || y === w - 3) ? 3 : v; return a; };
  p.sprites.player = [box(16, 1), box(16, 2)]; p.sprites.pbul[3 * 8 + 3] = p.sprites.pbul[3 * 8 + 4] = p.sprites.pbul[4 * 8 + 3] = p.sprites.pbul[4 * 8 + 4] = 3;
  p.sprites.ebul = p.sprites.pbul.slice();
  p.sprites.enemies = [0, 1, 2, 3].map(i => [box(16, 1 + (i % 2)), box(16, 2 - (i % 2))]);
  p.sprites.expl = [box(16, 1), box(16, 0)]; p.sprites.bossF = [box(32, 2)];
  p.bgTiles = new Array(128).fill(0).map(() => z(64));
  p.stages = [C.newStage('STAGE 1', 0)]; p.titleMap = z(360); p.splashMap = C.sampleProject().splashMap;
  p.enemies = p.enemies.slice(0, 4); p.enemies.forEach((e, i) => e.name = 'Enemigo ' + (i + 1));
  return p;
}

// ---------------- sprite slots ----------------
const BOSSF = () => ST().bossF || S.p.sprites.bossF, BPARTS = () => ST().bparts || S.p.sprites.bparts;
function slots() {
  const p = S.p, sp = p.sprites;
  return [
    { id: 'player', name: 'Nave del jugador', w: 16, h: 16, frames: sp.player, anim: true, max: 4, sk: 0 },
    { id: 'pbul', name: 'Disparo', w: 8, h: 8, frames: [sp.pbul] },
    { id: 'ebul', name: 'Disparo enemigo', w: 8, h: 8, frames: [sp.ebul] },
    ...(sp.ebul2 ? [{ id: 'ebul2', name: 'Disparo enemigo · variante 2', w: 8, h: 8, frames: [sp.ebul2] }] : []),
    ...p.enemies.map((e, i) => ({ id: 'e' + i, name: e.name, w: 16, h: 16, frames: sp.enemies[i], anim: true, enemy: i, max: 4, sk: 1 + i })),
    { id: 'expl', name: 'Explosión', w: 16, h: 16, frames: sp.expl, anim: true },
    ...(sp.expl2 ? [{ id: 'expl2', name: 'Explosión · variante 2', w: 16, h: 16, frames: sp.expl2, anim: true }] : []),
    { id: 'boss', name: ST().bossF ? `Jefe del stage ${Math.min(S.stage, p.stages.length - 1) + 1} (propio)` : 'Jefe final', w: 32, h: 32, frames: BOSSF(), anim: true, boss: true, max: 2, sk: 'boss' },
    ...(sp.bbul ? [{ id: 'bbul', name: 'Disparo del jefe', w: 8, h: 8, frames: [sp.bbul] }] : []),
    ...(sp.bexpl ? [{ id: 'bexpl', name: 'Explosión del jefe', w: 16, h: 16, frames: sp.bexpl, anim: true }] : []),
    ...(sp.heart ? [{ id: 'heart', name: 'Corazón del HUD', w: 8, h: 8, frames: [sp.heart] }] : []),
    ...(sp.items || []).map((f, i) => ({ id: 'it' + i, name: 'Power-up: ' + ITEMS[i + 1].toLowerCase(), w: 8, h: 8, frames: [f] })),
    ...(BPARTS() || []).map((f, i) => ({ id: 'bp' + i, name: 'Parte del jefe ' + (i + 1) + (ST().bparts ? ` · stage ${Math.min(S.stage, p.stages.length - 1) + 1}` : ''), w: 16, h: 16, frames: [f], part: i })),
  ];
}
const slot = (id = S.sprite) => slots().find(s => s.id === id) || slots()[0];

// ---------------- rendering helpers ----------------
function pxCanvas(px, w, h, transparent, cv) {
  cv = cv || document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), id = x.createImageData(w, h), d = id.data;
  for (let i = 0; i < w * h; i++) { const v = px[i] & 3; if (transparent && !v) { d[i * 4 + 3] = 0; continue; } const c = palRGB[v]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  x.putImageData(id, 0, 0); return cv;
}
const fontTiles = []; for (let i = 0; i < 49; i++) fontTiles.push(C.fontTile(i));
let fontColKey = '', fontColT = [];
function fontPx(i) { const t = S.p.settings.scrText || { fg: 3, bg: 0 }, k = t.fg + ',' + t.bg; if (k !== fontColKey) { fontColKey = k; fontColT = fontTiles.map(f => f.map(v => v ? t.fg : t.bg)); } return fontColT[i] || fontColT[0]; }
S.tsEdit = -1;
function tsOwner() { if (S.ws === 'tiles') return S.p.stages[S.tsEdit] && S.p.stages[S.tsEdit].tiles ? S.tsEdit : -1; if (S.ws === 'level' || (S.ws === 'maps' && S.map === 'level')) return ST().tiles ? Math.min(S.stage, S.p.stages.length - 1) : -1; return -1; }
function TS() { const o = tsOwner(); return o >= 0 ? S.p.stages[o].tiles : S.p.bgTiles; }
function tsSel() { const p = S.p; return `<select class="btn" id="tsSel" title="Qué tileset estás editando">${[[-1, 'Tileset general (pantallas y stages sin propio)'], ...p.stages.map((st, i) => [i, `Stage ${i + 1} · ${st.name || ''}${st.tiles ? ' (propio)' : ' (usa el general)'}`])].map(([v, t]) => `<option value="${v}" ${S.tsEdit === v ? 'selected' : ''} ${v >= 0 && !p.stages[v].tiles ? 'disabled' : ''}>${esc(t)}</option>`).join('')}</select>`; }
function tilePx(idx) { return idx >= 128 ? fontPx(idx - 128) : (TS()[idx] || TS()[0]); }
const ST = () => S.p.stages[Math.min(S.stage, S.p.stages.length - 1)];
const HZ = () => ST().dir === 1;
const SCRN = { gameover: 'Pantalla de game over', pause: 'Pantalla de pausa', win: 'Pantalla de nivel superado' };
function scr() { if (!S.p.screens) S.p.screens = C.defaultScreens(); return S.p.screens; }
const WV = () => HZ() ? ST().hwaves : ST().waves;
// wave helpers: 'pos' = row (vertical) or column (horizontal), 'lat' = x or y pixel
const wPos = (w) => HZ() ? w.col : w.row, wLat = (w) => HZ() ? w.y : w.x;
function wSet(w, pos, lat) { if (HZ()) { if (pos !== undefined) w.col = pos; if (lat !== undefined) w.y = lat; } else { if (pos !== undefined) w.row = pos; if (lat !== undefined) w.x = lat; } }
const LATMAX = () => HZ() ? 120 : 144, POSMAX = () => HZ() ? ST().hmap.w - 1 : ST().map.h - 1;
function levelLen() { return HZ() ? ST().hmap.w : ST().map.h; }
function mapDef(id = S.map) {
  const p = S.p;
  if (id === 'title') return { id, name: 'Pantalla de título', w: 20, h: 18, cells: p.titleMap };
  if (id === 'splash') return { id, name: 'Splash (logo inicial)', w: 20, h: 18, cells: p.splashMap };
  const sc = scr();
  if (/^story\d$/.test(id) && sc.story[+id[5]]) return { id, name: 'Historia · página ' + (+id[5] + 1), w: 20, h: 18, cells: sc.story[+id[5]] };
  if (id === 'gameover' || id === 'pause' || id === 'win') return { id, name: SCRN[id], w: 20, h: 18, cells: sc[id].map };
  const nm = `Stage ${S.stage + 1}: ${ST().name || ''}`;
  if (HZ()) return { id: 'level', name: nm + ' (horizontal)', w: ST().hmap.w, h: 18, cells: ST().hmap.cells };
  return { id: 'level', name: nm, w: 20, h: ST().map.h, cells: ST().map.cells };
}
let mapCache = {}, mapDirty = true;
function mapCanvas(id) {
  const m = mapDef(id);
  let c = mapCache[id];
  if (!c || mapDirty || c.height !== m.h * 8 || c.width !== m.w * 8) {
    if (mapDirty) mapCache = {};
    const W = m.w * 8;
    c = document.createElement('canvas'); c.width = W; c.height = m.h * 8;
    const x = c.getContext('2d'), id2 = x.createImageData(W, m.h * 8), d = id2.data;
    for (let cy = 0; cy < m.h; cy++) for (let cx = 0; cx < m.w; cx++) {
      const t = tilePx(m.cells[cy * m.w + cx] | 0);
      for (let y = 0; y < 8; y++) for (let xx = 0; xx < 8; xx++) {
        const v = t[y * 8 + xx] & 3, col = palRGB[v], o = ((cy * 8 + y) * W + cx * 8 + xx) * 4;
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
      }
    }
    x.putImageData(id2, 0, 0); mapCache[id] = c;
  }
  return c;
}
function mapCellsDirty() { mapDirty = true; }
function tileUsage() { const u = new Uint16Array(256); [HZ() ? ST().hmap.cells : ST().map.cells.slice(0, 20 * ST().map.h), S.p.titleMap, S.p.splashMap, ...scr().story, scr().gameover.map, scr().pause.map, scr().win.map].forEach(a => a.forEach(v => u[v]++)); return u; }

// ---------------- icons ----------------
const IC = {
  pen: '<path d="M3 17l1-4L14 3l3 3L7 16z M12 5l3 3" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  erase: '<path d="M4 14l7-9 6 5-6 8H7z M4 14l4 4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  fill: '<path d="M4 9l6-6 7 7-6 6z M17 12c0 2 1 3 1 4a1 1 0 01-2 0c0-1 1-2 1-4z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  pick: '<path d="M14 3l3 3-2 2-3-3z M12 5l-8 8-1 4 4-1 8-8" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  line: '<path d="M4 16L16 4" stroke="currentColor" stroke-width="2"/>',
  rect: '<rect x="4" y="5" width="12" height="10" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  msel: '<rect x="3.5" y="4.5" width="13" height="11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2"/><path d="M13 12l4 4" stroke="currentColor" stroke-width="1.8"/>',
  move: '<path d="M10 2v16M2 10h16M10 2l-3 3M10 2l3 3M10 18l-3-3M10 18l3-3M2 10l3-3M2 10l3 3M18 10l-3-3M18 10l-3 3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  select: '<path d="M5 3l10 7-5 1-2 5z" fill="currentColor"/>',
  text: '<path d="M4 4h12M10 4v13M7 17h6" stroke="currentColor" stroke-width="2" fill="none"/>',
  flipH: '<path d="M10 2v16M8 5L3 10l5 5zM12 5l5 5-5 5z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
};
const svg = (k) => `<svg viewBox="0 0 20 20">${IC[k]}</svg>`;

// ---------------- workspaces ----------------
const WS = [
  { id: 'sprites', name: 'Sprites' }, { id: 'tiles', name: 'Tiles' }, { id: 'maps', name: 'Mapas' },
  { id: 'level', name: 'Nivel' }, { id: 'enemies', name: 'Enemigos' }, { id: 'sound', name: 'Sonido' }, { id: 'play', name: 'Probar' },
];
function setWS(id) {
  if (id !== 'play') testOnly = -1;
  if (S.ws === 'play' && id !== 'play') stopEmu();
  if (S.ws === 'sound' && id !== 'sound') sndStop();
  S.ws = id; mapCellsDirty(); try { localStorage.setItem('4s.ws', id); } catch (e) {}
  renderAll(); fitView();
  if (id === 'play') startEmu();
}

// ---------------- UI render ----------------
function renderAll() { renderTabs(); renderTools(); renderHeader(); renderShelf(); renderOutliner(); renderProps(); renderStatus(); sndRenderView(); draw(); }
function renderTabs() {
  $('#tabs').innerHTML = WS.map(w => `<button class="tab ${S.ws === w.id ? 'on' : ''}" data-ws="${w.id}">${w.name}</button>`).join('');
}
function toolList() {
  if (S.ws === 'sprites' || S.ws === 'tiles') return [['pen', 'Lápiz', 'B'], ['erase', 'Borrador', 'E'], ['fill', 'Relleno', 'G'], ['pick', 'Cuentagotas', 'I'], ['line', 'Línea', 'L'], ['rect', 'Rectángulo', 'R'], ['move', 'Desplazar', 'M']];
  if (S.ws === 'maps') return [['pen', 'Pincel de tile', 'B'], ['erase', 'Borrar (tile 0)', 'E'], ['fill', 'Relleno', 'G'], ['pick', 'Cuentagotas', 'I'], ['rect', 'Rectángulo', 'R'], ['text', 'Texto', 'T'], ['msel', 'Selección: copiar, duplicar, voltear', 'S']];
  if (S.ws === 'level') return [['select', 'Seleccionar y mover', 'V']];
  return [];
}
function renderTools() {
  const tl = toolList(), cur = S.ws === 'maps' ? S.mapTool : S.tool;
  let h = tl.map(([k, n, key]) => `<button class="tl ${cur === k ? 'on' : ''}" data-tool="${k}" title="${n} (${key})" data-k="${key}">${svg(k)}</button>`).join('');
  if (S.ws === 'sprites' || S.ws === 'tiles') {
    h += '<div class="sep"></div>';
    for (let i = 0; i < 4; i++) {
      const tr = S.ws === 'sprites' && i === 0;
      h += `<div class="sw ${S.color === i ? 'on' : ''}" data-col="${i}" title="${tr ? 'Transparente' : 'Tono ' + (i + 1)} (${i + 1})" style="background:${tr ? 'repeating-conic-gradient(#777 0 25%,#999 0 50%) 0 0/8px 8px' : PALS[pal].c[i]}"><span>${i + 1}</span></div>`;
    }
  }
  if (S.ws === 'maps') { h += '<div class="sep"></div>'; const c = document.createElement('canvas'); pxCanvas(tilePx(S.brush), 8, 8, false, c); h += `<img src="${c.toDataURL()}" title="Tile actual" style="width:28px;height:28px;image-rendering:pixelated;border:2px solid var(--ac);border-radius:4px">`; }
  $('#tools').innerHTML = h;
}
const mirSel = () => `<select class="btn" id="mirSel" title="Espejo al dibujar">${['Sin espejo', 'Espejo ↔', 'Espejo ↕', 'Espejo ↔ ↕'].map((t, i) => `<option value="${i}" ${(S.mirror | 0) === i ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const undoBtns = () => `<button class="btn" data-a="undo" title="Deshacer (Ctrl Z · toque con 2 dedos)">↶</button><button class="btn" data-a="redo" title="Rehacer (Ctrl Y · toque con 3 dedos)">↷</button>`;
function renderHeader() {
  let h = '';
  const palSel = `<select class="btn" id="palSel" title="Colores de pantalla (solo visual)">${Object.entries(PALS).map(([k, v]) => `<option value="${k}" ${pal === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select>`;
  if (S.ws === 'sprites') { const s = slot(); h = `<span class="t">${esc(s.name)}</span><span class="m">${s.w}×${s.h} · ${s.frames.length > 1 ? 'cuadro ' + (S.frame + 1) + ' de ' + s.frames.length : '1 cuadro'}</span><span class="sp"></span><label class="tg"><input type="checkbox" id="tgGrid" ${S.grid ? 'checked' : ''}>Cuadrícula</label>${s.frames.length > 1 ? `<label class="tg"><input type="checkbox" id="tgOnion" ${S.onion ? 'checked' : ''}>Papel cebolla</label>` : ''}${mirSel()}${undoBtns()}${palSel}`; }
  else if (S.ws === 'tiles') h = `${tsSel()}<span class="t">Tile ${S.tile}</span><span class="m">8×8 · se repite en mosaico para ver cómo encaja</span><span class="sp"></span><label class="tg"><input type="checkbox" id="tgGrid" ${S.grid ? 'checked' : ''}>Cuadrícula</label>${mirSel()}${undoBtns()}${palSel}`;
  else if (S.ws === 'maps') { const m = mapDef(); h = `<span class="t">${esc(m.name)}</span><span class="m">${m.w}×${m.h} tiles</span><span class="sp"></span><label class="tg"><input type="checkbox" id="tgGrid" ${S.grid ? 'checked' : ''}>Cuadrícula</label>${undoBtns()}${palSel}`; }
  else if (S.ws === 'level') h = `<span class="t">Stage ${S.stage + 1} · ${esc(ST().name || "")} · oleadas</span><span class="m">${WV().length} enemigos colocados · arrastra desde abajo, se juega ${HZ() ? 'de izquierda a derecha' : 'de abajo hacia arriba'}</span><span class="sp"></span><select class="btn" id="lsnap" title="Imán: ajusta la posición a la cuadrícula">${[[0, 'Imán: libre'], [4, 'Imán: 4 px'], [8, 'Imán: 8 px'], [16, 'Imán: 16 px']].map(([v, t]) => `<option value="${v}" ${S.lsnap === v ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="tg"><input type="checkbox" id="lgrid" ${S.lgrid ? 'checked' : ''}>Cuadrícula</label><label class="tg"><input type="checkbox" id="lguides" ${S.lguides ? 'checked' : ''}>Guías</label>${palSel}`;
  else if (S.ws === 'enemies') { const e = S.p.enemies[S.enemy]; h = `<span class="t">${S.enemy === BOSS ? 'Jefe final' : esc(e.name)}</span><span class="m">vista previa del movimiento</span><span class="sp"></span>${palSel}`; }
  else if (S.ws === 'play') h = `<span class="t">${esc(S.p.title)}</span><span class="m">Flechas: cruceta · Z: A · X: B · Enter: Start · Shift: Select</span><span class="sp"></span>${testOnly >= 0 ? `<span class="m" style="color:var(--ac)">Solo stage ${testOnly + 1}</span><button class="btn" data-a="testAll">Probar juego completo</button>` : ''}<button class="btn" id="emuReset">↻ Reiniciar</button><button class="btn" id="emuMute">${muted ? 'Sonido: no' : 'Sonido: sí'}</button>${palSel}`;
  if (S.ws === 'sound') h = sndHeader();
  $('#vphdr').innerHTML = h;
  $('#vpgizmo').innerHTML = S.ws === 'play' || S.ws === 'sound' ? '' : '<button class="btn" id="zoomOut">−</button><button class="btn" id="zoomFit">Encuadrar</button><button class="btn" id="zoomIn">+</button>';
}
function spriteThumb(s, f = 0, size) { const c = pxCanvas(s.frames[f] || s.frames[0], s.w, s.h, true); return c; }
function renderShelf() {
  const hd = $('#shelfhdr'), b = $('#shelfbody');
  b.style.display = 'flex';
  if (S.ws === 'sprites') {
    const s = slot();
    hd.innerHTML = `<span class="t">Cuadros</span><span class="m">${s.frames.length > 1 ? 'Se reproducen en orden durante el juego' : ''}</span>`;
    b.innerHTML = s.frames.map((f, i) => `<div class="card ${S.frame === i ? 'on' : ''}" data-frame="${i}"><canvas width="${s.w}" height="${s.h}" style="width:${s.w * (s.w > 16 ? 2 : 4)}px;height:${s.h * (s.w > 16 ? 2 : 4)}px"></canvas><small>Cuadro ${i + 1}</small></div>`).join('') + (s.max && s.frames.length < s.max ? `<div class="card" data-a="addFrame" style="justify-content:center;min-height:90px;color:var(--tx2)"><span style="font-size:26px">+</span><small>Añadir cuadro</small></div>` : '')
      + (s.frames.length > 1 ? `<div class="card" style="cursor:default"><canvas id="animPrev" width="${s.w}" height="${s.h}" style="width:64px;height:64px"></canvas><small>Animación</small></div>
      <div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-a="copyAB">Copiar al siguiente</button><button class="btn" data-a="swapAB">Mover antes</button>${s.max ? '<button class="btn" data-a="delFrame">Quitar cuadro</button>' : ''}</div>` : '')
      + `<div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-a="flipH">Espejo horizontal</button><button class="btn" data-a="flipV">Espejo vertical</button><button class="btn" data-a="clearSpr">Limpiar cuadro</button></div><div style="display:flex;flex-direction:column;gap:4px"><button class="btn pri" data-a="import">Importar PNG…</button></div>`;
    $$('.card[data-frame] canvas', b).forEach((c, i) => pxCanvas(s.frames[i], s.w, s.h, true, c));
  } else if (S.ws === 'tiles' || S.ws === 'maps') {
    const u = tileUsage(), ss = solidSet();
    hd.innerHTML = `<span class="t">Tileset</span><span class="m">${S.ws === 'maps' ? 'Clic para elegir pincel · arrastra un tile al mapa para soltarlo · doble clic para editarlo' : 'Clic para editar un tile'} · ${countTiles()} de 128 con dibujo · borde punteado = sin usar en ningún mapa · borde rojo = obstáculo</span>`;
    let h = '<div id="tileset">';
    for (let i = 0; i < 128; i++) h += `<canvas width="8" height="8" draggable="true" data-tile="${i}" class="${(S.ws === 'maps' ? S.brush : S.tile) === i ? 'on' : ''} ${u[i] ? '' : 'unused'} ${ss.has(i) ? 'solid' : ''}" title="Tile ${i}${u[i] ? ' · usado ' + u[i] + ' veces' : ' · sin usar'}${ss.has(i) ? ' · obstáculo' : ''}"></canvas>`;
    if (S.ws === 'maps') for (let i = 1; i < 49; i++) h += `<canvas width="8" height="8" draggable="true" data-tile="${128 + i}" class="${S.brush === 128 + i ? 'on' : ''}" title="Letra ${esc(C.TITLE_CHARS[i])}"></canvas>`;
    b.innerHTML = h + '</div>';
    $$('#tileset canvas', b).forEach(c => pxCanvas(tilePx(+c.dataset.tile), 8, 8, false, c));
  } else if (S.ws === 'level') {
    const used = C.stageTypes(ST());
    hd.innerHTML = `<span class="t">Enemigos</span><span class="m">Este stage usa <b>${used.length} de 4</b> tipos · arrástralo al nivel, o tócalo y luego toca el nivel · Supr o clic derecho para quitar</span>`;
    b.innerHTML = S.p.enemies.map((e, i) => `<div class="card ${S.stamp === i ? 'on' : ''}" draggable="true" data-etype="${i}" style="${used.includes(i) || used.length < 4 ? '' : 'opacity:.4'}" title="${used.includes(i) ? 'Ya está en este stage' : used.length < 4 ? 'Disponible' : 'Este stage ya tiene 4 tipos'}"><canvas width="16" height="16" style="width:48px;height:48px"></canvas><small>${used.includes(i) ? '● ' : ''}${esc(e.name)}</small></div>`).join('')
      + `<div class="card" style="cursor:default;opacity:${ST().boss.on ? 1 : .5}"><canvas width="32" height="32" style="width:48px;height:48px"></canvas><small>Jefe: ${ST().boss.on ? 'al final' : 'desactivado'}</small></div>`;
    $$('.card canvas', b).forEach((c, i) => { const s = i < S.p.enemies.length ? slot('e' + i) : slot('boss'); pxCanvas(s.frames[0], s.w, s.h, true, c); });
  } else if (S.ws === 'enemies') {
    const ne = S.p.enemies.length, ids = [...S.p.enemies.map((_, i) => i), BOSS];
    hd.innerHTML = `<span class="t">Tipos de enemigo</span><span class="m">${ne} de ${C.MAX_ETYPES} en tu biblioteca · cada stage puede usar 4 distintos</span>`;
    b.innerHTML = ids.map(i => { const s = i >= 0 ? slot('e' + i) : slot('boss'); return `<div class="card ${S.enemy === i ? 'on' : ''}" data-enemy="${i}"><canvas width="${s.w}" height="${s.h}" style="width:48px;height:48px"></canvas><small>${esc(i >= 0 ? S.p.enemies[i].name : 'Jefe final')}</small></div>`; }).join('')
      + (ne < C.MAX_ETYPES ? `<div class="card" data-a="addEnemy" title="Añadir tipo de enemigo"><div style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:28px;color:var(--tx2)">+</div><small>Nuevo tipo</small></div>` : '');
    $$('.card canvas', b).forEach((c, i) => { const s = ids[i] >= 0 ? slot('e' + ids[i]) : slot('boss'); pxCanvas(s.frames[0], s.w, s.h, true, c); });
  } else if (S.ws === 'sound') { sndShelf(hd, b);
  } else if (S.ws === 'play') {
    hd.innerHTML = '<span class="t">Controles</span><span class="m">También funciona con mando (gamepad)</span>';
    b.innerHTML = `<div class="hint" style="max-width:520px">Lo que ves aquí es exactamente la ROM que se exporta, corriendo en un emulador de Game Boy dentro de la app. Cambia ajustes a la derecha y se reinicia solo.<br><b>Flechas</b> mover · <b>Z</b> disparar (A) · <b>X</b> disparar (B) · <b>Enter</b> Start / pausa</div>
      <div style="display:flex;gap:6px;align-items:center" id="touchpad">${['←', '↑', '↓', '→'].map((a, i) => `<button class="btn" data-pad="${[5, 6, 7, 4][i]}" style="width:44px;height:44px">${a}</button>`).join('')}<button class="btn" data-pad="0" style="width:44px;height:44px">A</button><button class="btn" data-pad="1" style="width:44px;height:44px">B</button><button class="btn" data-pad="3" style="height:44px">Start</button></div>`;
  }
}
function countTiles() { return TS().filter(t => t.some(v => v)).length; }
function renderOutliner() {
  const p = S.p, it = [];
  const on = (cond) => cond ? 'on' : '';
  it.push(`<div class="ol g"><span class="ic">◆</span>${esc(p.title)} · Shmup</div>`);
  if (S.ws === 'sound') sndOutliner(it, on);
  const sl = slots();
  if (S.ws === 'sprites') {
    const grp = (id) => /^(player|pbul)$/.test(id) ? 0 : /^e\d/.test(id) ? 1 : /^(boss|bbul|bexpl|bp\d)$/.test(id) ? 2 : 3;
    ['Sprites · nave', 'Sprites · enemigos', 'Sprites · jefe', 'Sprites · balas, explosiones y power-ups'].forEach((g, gi) => {
      it.push(`<div class="ol g">${g}</div>`);
      sl.filter(s => grp(s.id) === gi).forEach(s => it.push(`<div class="ol ${on(S.sprite === s.id)}" data-osprite="${s.id}"><canvas width="${s.w}" height="${s.h}" data-th="${s.id}"></canvas>${esc(s.name)}</div>`));
    });
  } else it.push(`<div class="ol g">Sprites</div><div class="ol" data-osprite="${S.sprite || 'player'}"><span class="ic">✎</span>${sl.length} sprites · abrir</div>`);
  it.push(`<div class="ol g">Fondo</div>`);
  { const cnt = (T) => T.filter(t => t.some(v => v)).length;
    it.push(`<div class="ol ${on(S.ws === 'tiles' && tsOwner() < 0)}" data-ots="-1"><span class="ic">▦</span>Tileset general · ${cnt(p.bgTiles)}/128</div>`);
    p.stages.forEach((sg, i) => { if (sg.tiles) it.push(`<div class="ol ${on(S.ws === 'tiles' && tsOwner() === i)}" data-ots="${i}"><span class="ic">▦</span>Tileset del stage ${i + 1} · ${esc(sg.name || '')} · ${cnt(sg.tiles)}/128</div>`); }); }
  it.push(`<div class="ol g">Stages</div>`);
  p.stages.forEach((sg, i) => it.push(`<div class="ol ${on(S.stage === i && (S.ws === 'level' || (S.ws === 'maps' && S.map === 'level')))}" data-ostage="${i}"><span class="ic">${sg.dir ? '▶' : '▲'}</span>${i + 1}. ${esc(sg.name || 'Stage')}${sg.dir && sg.parallax && sg.parallax.on ? ' · parallax' : ''}${sg.tiles ? ' · tileset propio' : ''}</div>`));
  if (p.stages.length < C.MAX_STAGES) it.push(`<div class="ol" data-a="addStage" style="color:var(--tx2)"><span class="ic">+</span>Añadir stage</div>`);
  it.push(`<div class="ol g">Pantallas</div>`);
  const sc = scr(), dim = (b) => b ? '' : ' style="opacity:.55"';
  [['splash', 'Splash (logo inicial)', p.splash.on], ['title', 'Título', true]].concat(sc.story.map((_, i) => ['story' + i, 'Historia ' + (i + 1), true]))
    .concat([['pause', 'Pausa', sc.pause.on], ['gameover', 'Game over', sc.gameover.on], ['win', 'Nivel superado', sc.win.on]])
    .forEach(([id, n, en]) => it.push(`<div class="ol ${on(S.ws === 'maps' && S.map === id)}" data-omap="${id}"${dim(en)}><span class="ic">▣</span>${n}${en ? '' : ' · texto simple'}</div>`));
  if (sc.story.length < 4) it.push(`<div class="ol" data-a="addStory" style="color:var(--tx2)"><span class="ic">+</span>Añadir página de historia</div>`);
  it.push(`<div class="ol g">Juego</div>`);
  p.enemies.forEach((e, i) => it.push(`<div class="ol ${on(S.ws === 'enemies' && S.enemy === i)}" data-oenemy="${i}"><span class="ic">●</span>${esc(e.name)}</div>`));
  if (p.enemies.length < C.MAX_ETYPES) it.push(`<div class="ol" data-a="addEnemy" style="color:var(--tx2)"><span class="ic">+</span>Añadir tipo de enemigo</div>`);
  it.push(`<div class="ol ${on(S.ws === 'enemies' && S.enemy === BOSS)}" data-oenemy="${BOSS}"><span class="ic">★</span>Jefe final</div>`);
  if (S.ws !== 'sound') it.push(`<div class="ol" data-ows="sound"><span class="ic">♪</span>Música y efectos · ${p.music.songs.length} canciones</div>`);
  it.push(`<div class="ol ${on(S.ws === 'play')}" data-ows="play"><span class="ic">▶</span>Ajustes y prueba</div>`);
  $('#outliner').innerHTML = it.join('');
  $$('#outliner canvas[data-th]').forEach(c => { const s = slot(c.dataset.th); pxCanvas(s.frames[0], s.w, s.h, true, c); });
}
// ---- properties ----
const PAT = ['Recto', 'Zigzag', 'Rebote', 'Perseguidor', 'Kamikaze', 'Para y dispara', 'Fijo al suelo'];
const CADS = [0, 8, 11, 15, 23, 30, 38, 45, 60, 75, 90, 120, 150], cadName = (u, z) => u ? (u * 4 / 60).toFixed(u % 15 ? (u * 4 % 30 ? 2 : 1) : 0).replace('.', ',') + ' s' : z;
function fireObj(k) { const o = k[0] === 'b' ? ST().boss : S.p.enemies[S.enemy]; return o.fire || (o.fire = { cad: 0, n: 1, fan: 0, gap: 3 }); }
function fireSec(f, pre, isBoss) {
  const ci = Math.max(0, CADS.findIndex(c => c >= (f.cad | 0)));
  return sec('Ráfagas de disparo', rowRange('Dispara cada', pre + 'cad', 0, CADS.length - 1, ci, CADS.map(u => cadName(u, isBoss ? 'Normal (~1 s)' : 'Al azar (1–2 s)')))
    + rowRange('Balas por ráfaga', pre + 'n', 1, 5, f.n || 1)
    + ((f.n || 1) > 1 ? rowSel('Forma', pre + 'fan', ['En fila', 'En abanico'], f.fan ? 1 : 0) + rowRange('Separación', pre + 'gap', 1, 8, Math.min(8, f.gap || 3)) : '')
    + `<div class="hint">${(f.n || 1) > 1 ? (f.fan ? 'Abanico: las balas salen juntas y se abren; más separación = abanico más abierto.' : 'En fila: salen una detrás de otra por el mismo camino; más separación = más distancia entre ellas.') : 'Sube las balas por ráfaga para disparar varias seguidas o en abanico.'} Caben 10 balas enemigas en pantalla; si hay más de 6 a la vez, parpadean (como en los juegos clásicos de Game Boy).</div>`);
}
const ITEMS = ['Al azar', 'Disparo', 'Velocidad', 'Escudo', 'Vida'], DROPS = ['Nunca', '10%', '25%', '50%', 'Siempre'], SHADES = ['Blanco', 'Gris claro', 'Gris oscuro', 'Negro'];
const PATD = ['Baja en línea recta.', 'Baja haciendo eses.', 'Baja en diagonal y rebota en los bordes.', 'Baja y se acerca a tu nave.', 'Baja, se detiene y se lanza contra ti.', 'Baja, se queda quieto disparando y se va.', 'Pegado al suelo: avanza con el scroll, como una torreta o un cañón. La velocidad no le afecta.'];
const SPD = ['Muy lento', 'Lento', 'Normal', 'Rápido', 'Muy rápido', 'Turbo'];
const SHOOT = ['Nunca', 'Recto hacia abajo', 'Apuntado a ti'];
function sec(title, body, id) { const cl = closedSecs.has(id || title) ? 'cl' : ''; return `<div class="sec ${cl}" data-sec="${esc(id || title)}"><h4>${title}</h4><div class="sb">${body}</div></div>`; }
const closedSecs = new Set(['Consejos de Game Boy', 'Sobre los tiles', 'Área jugable', 'Obstáculos', 'Disparos y explosiones']);
function rowSel(label, key, opts, val) { return `<div class="row"><label>${label}</label><select data-k="${key}">${opts.map((o, i) => `<option value="${i}" ${+val === i ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`; }
function rowRange(label, key, min, max, val, names, unit = '') { return `<div class="row"><label>${label}</label><div class="rv"><input type="range" data-k="${key}" min="${min}" max="${max}" value="${val}"><span>${names ? names[val - min] : val + unit}</span></div></div>`; }
function rowText(label, key, val, max = 16) { return `<div class="row"><label>${label}</label><input type="text" data-k="${key}" maxlength="${max}" value="${esc(val)}"></div>`; }
function rowNum(label, key, val, min, max) { return `<div class="row"><label>${label}</label><input type="number" data-k="${key}" min="${min}" max="${max}" value="${val}"></div>`; }
function renderProps() {
  const p = S.p, st = p.settings; let h = '', ctx = '';
  if (S.ws === 'sprites') {
    const s = slot(); ctx = s.name;
    h += sec('Herramienta', `<div class="hint">${toolHint()}</div>`);
    if (s.max) { const sp = C.spd(S.p.sprites, s.sk), fps = Math.max(1, Math.min(30, Math.round(60 / sp))); h += sec('Animación', `<div class="hint">${s.frames.length} de ${s.max} cuadros. ${s.boss ? 'El jefe usa 16 piezas por cuadro, por eso llega a 2.' : 'El Game Boy tiene memoria para 128 piezas de sprite: así repartidas, cada enemigo y la nave llegan a 4 cuadros.'}</div>` + (s.frames.length > 1 ? rowRange('Velocidad', 'aspd', 1, 30, fps, null, ' cuadros/s') : '<div class="hint">Añade un segundo cuadro abajo para animarlo.</div>')); }
    if (s.id === 'heart') h += sec('Corazón del HUD', `<div class="hint">Se usa en el HUD cuando «Vidas» está en modo corazones o número (♥×3), y en el texto de las pantallas con el carácter *. Es un tile de fondo de 8×8: el tono 1 no es transparente, se ve como el color de fondo del HUD. Ajusta los colores del HUD en Probar → Interfaz en pantalla.</div><div class="bgrid"><button class="btn" data-a="heartReset">Restaurar corazón original</button></div>`);
    if (s.enemy !== undefined) h += sec('Enemigo', rowText('Nombre', 'ename', p.enemies[s.enemy].name, 14) + `<div class="hint">Sus ajustes de movimiento están en <b>Enemigos</b>.</div>`);
    h += sec('Consejos de Game Boy', `<div class="hint">El tono 1 es <b>transparente</b> en los sprites. Usa los otros 3 tonos para el dibujo.<br>Los sprites de 16×16 usan 4 sprites de hardware; el jefe usa 16. El Game Boy muestra como máximo 10 por línea, así que conviene que los enemigos no se alineen todos en la misma altura.</div>`);
  } else if (S.ws === 'tiles') {
    ctx = 'Tile ' + S.tile; const u = tileUsage()[S.tile];
    h += sec('Tile', `<div class="hint">Usado ${u} ${u === 1 ? 'vez' : 'veces'} en los mapas.</div><div class="bgrid"><button class="btn" data-a="flipH">Espejo H</button><button class="btn" data-a="flipV">Espejo V</button><button class="btn" data-a="rotTile">Rotar 90°</button><button class="btn" data-a="clearSpr">Limpiar</button><button class="btn" data-a="dupTile">Duplicar en libre</button><button class="btn pri" data-a="import">Importar PNG…</button></div>`);
    h += sec('Obstáculo', rowSel('Es obstáculo', 'tsolid', ['No', 'Sí'], solidSet().has(S.tile) ? 1 : 0) + `<div class="hint">${S.tile === 0 ? 'El tile 0 es el fondo vacío y no puede ser obstáculo.' : 'Si la nave lo toca, explota o se detiene (lo eliges en cada stage, en Nivel). Úsalo para paredes, rocas o techos.'}</div>`);
    h += sec('Herramienta', `<div class="hint">${toolHint()}</div>`);
    h += sec('Sobre los tiles', `<div class="hint">Los fondos de Game Boy se arman con piezas de 8×8. Tienes 128. Si importas una imagen grande, la app la corta y elimina las piezas repetidas automáticamente.</div>`);
  } else if (S.ws === 'maps') {
    const m = mapDef(); ctx = m.name;
    if (m.id === 'level') h += sec('Mapa del nivel', (HZ() ? rowRange('Ancho (tiles)', 'maph', 20, 255, ST().hmap.w) : rowRange('Alto (tiles)', 'maph', 18, 255, ST().map.h)) + `<div class="hint">El nivel avanza ${HZ() ? 'de izquierda a derecha' : 'de abajo hacia arriba'}. ${levelLen()} tiles ≈ ${Math.round((levelLen() - (HZ() ? 20 : 18)) * 8 / (ST().scroll / 4) / 60)} s de juego con la velocidad actual.</div>`) + (HZ() ? parallaxSec() : '') + layerSec() + tilesetSec();
    if (m.id === 'title') h += sec('Pantalla de título', rowText('Título del juego', 'title', p.title) + rowRange('Fila del título', 'titleRow', 0, 18, st.titleRow > 17 ? 18 : st.titleRow) + `<div class="hint">Fila 18 = ocultar el texto automático (por si dibujas tu propio logo).</div>`);
    if (m.id === 'title') { const T = Object.assign({}, C.DEF_TEXTS, st.texts || {}), R = Object.assign({ start: 13, menu: 13, rec: 16, fix: 0 }, st.trows || {});
      h += sec('Textos del título', rowText('Pulsa start', 'tx_start', T.start, 18) + rowRange('Fila', 'tr_start', 0, 18, R.start) + rowSel('Efecto', 'tr_fix', ['Parpadea', 'Fijo'], R.fix ? 1 : 0)
        + ((st.save | 0) === 2 ? rowText('Continuar', 'tx_cont', T.cont, 14) + rowText('Nueva partida', 'tx_newg', T.newg, 14) + rowRange('Fila del menú', 'tr_menu', 0, 16, R.menu) : '')
        + ((st.save | 0) ? rowText('Récord', 'tx_record', T.record, 6) + rowRange('Fila del récord', 'tr_rec', 0, 18, R.rec) : '')
        + `<div class="hint">Se ven en azul sobre el mapa tal como saldrán. Fila 18 = ocultar. ${(st.save | 0) === 2 ? 'Con partida guardada, el título muestra el menú Continuar / Nueva partida en lugar de «Pulsa start».' : ''} Letras disponibles: A–Z, 0–9 y ! ? . - : ' , / + = *.</div>`); }
    if (m.id === 'title') h += titleFxSec();
    if (m.id === 'splash') h += sec('Splash', rowSel('Mostrar', 'splashOn', ['No', 'Sí'], p.splash.on ? 1 : 0) + (p.splash.on ? rowRange('Duración', 'splashT', 30, 255, p.splash.time, null, ' cuadros') + rowSel('Animación', 'splashFx', C.LOGOFX, st.splashFx | 0) : '') + `<div class="hint">Aparece al encender la consola con un fundido, antes del título. Ideal para el logo de tu estudio.</div>`);
    if (/^story/.test(m.id)) h += sec('Historia', `<div class="hint">Las páginas aparecen al empezar una partida nueva, con fundido. <b>A</b> pasa a la siguiente y <b>Start</b> salta toda la historia. Escribe con la herramienta Texto (T) y dibuja con tus tiles.</div><div class="bgrid"><button class="btn" data-a="addStory" ${scr().story.length >= 4 ? 'disabled' : ''}>Añadir página</button><button class="btn" data-a="delStory">Quitar esta página</button></div>`);
    if (m.id === 'gameover' || m.id === 'win') { const T = Object.assign({}, C.DEF_TEXTS, st.texts || {});
      h += sec('Textos automáticos', (m.id === 'win' ? rowText('Juego completado', 'tx_complete', T.complete, 18) + rowText('Nivel superado (1 stage)', 'tx_cleared', T.cleared, 18) + rowText('Vuelta 2', 'tx_loop2', T.loop2, 18) + rowText('Siguientes vueltas', 'tx_loopn', T.loopn, 18) : rowText('Fin del juego', 'tx_end', T.end, 18)) + rowText('Puntos', 'tx_points', T.points, 6) + rowText('Pulsa start', 'tx_start', T.start, 18) + `<div class="hint">Se usan cuando esta pantalla está en «Texto simple automático», y al terminar el juego.</div>`); }
    if (m.id === 'pause') { const T = Object.assign({}, C.DEF_TEXTS, st.texts || {}), P = scr().pause, o = Object.assign({ dim: 1, col: 0, row: 7 }, P.ovs || {}), md = P.ov ? 2 : P.on ? 1 : 0;
      h += sec('Pantalla de pausa', rowSel('Usar', 'scrOn', ['Barra con texto (abajo)', 'Esta pantalla personalizada', 'Texto sobre el juego oscurecido'], md)
        + (md !== 1 ? rowText(md === 2 ? 'Línea 1' : 'Texto', 'tx_pause1', T.pause1, md === 2 ? 10 : 18) : '')
        + (md === 2 ? rowText('Línea 2', 'tx_pause2', T.pause2, 10) + rowSel('Fondo', 'po_dim', ['Igual (sin cambio)', 'Más oscuro', 'Más claro', 'Mucho más oscuro'], o.dim) + rowSel('Color del texto', 'po_col', SHADES, o.col) + rowRange('Fila', 'po_row', 0, 16, o.row) : '')
        + `<div class="hint">${md === 2 ? 'El juego se queda congelado de fondo con la paleta cambiada, como un velo, y el texto flota encima. Son sprites, así que caben hasta 10 letras por línea (límite del Game Boy). Mientras dura la pausa se ocultan los sprites del juego.' : md === 1 ? 'Dibuja la pantalla en este mapa; se muestra encima del juego al pulsar Start.' : 'Una franja con el texto en la parte de abajo.'}</div>`); }
    else if (SCRN[m.id]) h += sec(SCRN[m.id], rowSel('Usar', 'scrOn', ['Texto simple automático', 'Esta pantalla personalizada'], scr()[m.id].on ? 1 : 0) + (m.id !== 'pause' ? rowRange('Fila de puntos', 'scoreRow', 0, 18, Math.min(18, scr().scoreRow)) + '<div class="hint">Fila 18 = no mostrar los puntos.</div>' : '<div class="hint">Se muestra encima del juego al pulsar Start.</div>') + `<div class="bgrid"><button class="btn" data-a="resetScreen">Restaurar ejemplo</button></div>`);
    if (m.id !== 'level') { const t = st.scrText || { fg: 3, bg: 0 }; h += sec('Color del texto en pantallas', rowSel('Letras', 'stfg', SHADES, t.fg) + rowSel('Fondo de las letras', 'stbg', SHADES, t.bg) + `<div class="hint">Vale para todas las pantallas (título, splash, historia, pausa, game over y «STAGE N»). Las mismas letras se recolorean, sin gastar tiles. Para blanco sobre negro: Letras <b>Blanco</b>, Fondo <b>Negro</b>.</div>`); }
    if (S.mapTool === 'msel') { const sl = selNow(), dis = (b) => b ? '' : 'disabled';
      h += sec('Selección', `<div class="hint">${mpaste ? `Pegando ${mclip.w}×${mclip.h}: toca el mapa para soltarlo. Esc para cancelar.` : sl ? `Área de ${sl.w}×${sl.h} tiles.` : 'Arrastra sobre el mapa para seleccionar un área.'}</div>
        <div class="bgrid"><button class="btn" data-a="mCopy" ${dis(sl)}>Copiar</button><button class="btn" data-a="mCut" ${dis(sl)}>Cortar</button>
        <button class="btn pri" data-a="mDup" ${dis(sl)}>Duplicar</button><button class="btn" data-a="mPaste" ${dis(mclip)}>Pegar</button>
        <button class="btn" data-a="mFlipH" ${dis(sl || mpaste)}>Voltear ↔</button><button class="btn" data-a="mFlipV" ${dis(sl || mpaste)}>Voltear ↕</button>
        <button class="btn" data-a="mClear" ${dis(sl)}>Vaciar</button><button class="btn" data-a="mNone" ${dis(sl || mpaste)}>Deseleccionar</button></div>
        <div class="hint">El Game Boy clásico no puede voltear tiles de fondo por hardware (solo el Color puede). Al voltear, la app crea las copias espejo en tu tileset y reutiliza las que ya existen o son simétricas.</div>`); }
    if (S.mapTool === 'text') h += sec('Texto', rowText('Texto', 'stext', S.text, 20) + `<div class="hint">Haz clic en el mapa para estampar el texto. Letras disponibles: A–Z, 0–9 y ! ? . - : ' , / + = y * (corazón).</div>`);
    h += sec('Herramienta', `<div class="hint">${toolHint()}</div>`);
  } else if (S.ws === 'level') {
    ctx = 'Oleadas';
    const w = WV()[S.wave];
    if (w) h += sec('Enemigo seleccionado', rowSel('Tipo', 'wtype', p.enemies.map(e => e.name), w.type) + rowRange(HZ() ? 'Posición Y' : 'Posición X', 'wx', 0, LATMAX(), wLat(w), null, ' px') + rowRange(HZ() ? 'Aparece en columna' : 'Aparece en fila', 'wrow', 0, POSMAX(), wPos(w)) + `<div class="bgrid"><button class="btn" data-a="dupWave">Duplicar</button><button class="btn" data-a="delWave">Quitar</button></div>`);
    else h += sec('Cómo se usa', `<div class="hint">Arrastra enemigos desde la barra de abajo y suéltalos sobre el nivel. Aparecen por ${HZ() ? 'la derecha' : 'arriba'} de la pantalla cuando el scroll llega a ese punto.<br><br>Arrastra para moverlos. <b>Supr</b> o clic derecho para quitarlos. <b>Shift</b> + arrastrar duplica.</div>`);
    h += sec('Herramientas', `<div class="bgrid"><button class="btn" data-a="clearWaves">Quitar todos</button><button class="btn" data-a="mirrorWaves">Espejar ${HZ() ? 'Y' : 'X'}</button><button class="btn" data-a="centerWave" ${S.wave < 0 ? 'disabled' : ''}>Centrar</button><button class="btn" data-a="spreadRow" ${S.wave < 0 ? 'disabled' : ''}>Repartir fila</button></div><div class="hint">Al arrastrar, las <b>guías</b> se pegan al centro de la pantalla (rosa), al carril de otro enemigo (azul) y a la misma distancia entre vecinos (amarillo). El <b>imán</b> de arriba ajusta a la cuadrícula. <b>Repartir fila</b> separa por igual a los enemigos de la fila del seleccionado.</div>`);
    h += stageSec() + tilesetSec();
    h += sec('Jefe final', rowSel('Jefe', 'bossOn', ['Sin jefe', 'Al final del nivel'], ST().boss.on ? 1 : 0) + `<div class="hint">Sus ajustes están en <b>Enemigos → Jefe final</b>.</div>`);
    h += areaSec() + artSec();
  } else if (S.ws === 'enemies') {
    if (S.enemy >= 0) {
      const e = p.enemies[S.enemy]; ctx = e.name;
      h += sec('Comportamiento', rowText('Nombre', 'ename', e.name, 14) + rowSel('Movimiento', 'epat', PAT, e.pattern) + `<div class="hint" style="margin-left:40%">${PATD[e.pattern]}</div>` + rowRange('Velocidad', 'espd', 0, 5, e.speed, SPD) + rowRange('Vida (impactos)', 'ehp', 1, 20, e.hp) + rowSel('Dispara', 'eshoot', SHOOT, e.shoot) + rowRange('Puntos', 'epts', 1, 99, Math.round(e.points / 10), null, '0'));
      if (e.shoot) h += fireSec(e.fire || (e.fire = { cad: 0, n: 1, fan: 0, gap: 3 }), 'ef', false);
      h += sec('Power-up', rowSel('Suelta power-up', 'edrop', DROPS, e.drop | 0) + (e.drop | 0 ? rowSel('Cuál', 'eitem', ITEMS, e.dropItem | 0) : '') + `<div class="hint"><b>Disparo</b> mejora tu arma (hasta 2 niveles). <b>Velocidad</b> acelera la nave. <b>Escudo</b>: 4 segundos invencible. <b>Vida</b>: recarga la energía, o da una vida extra si ya estaba llena. Al morir pierdes las mejoras. Los dibujos están en Sprites → Power-up.</div>`);
      h += sec('Sprite', `<button class="btn pri" data-a="editSprite">Editar sprite de ${esc(e.name)}</button>`);
      const inSt = p.stages.map((sg, k) => C.stageTypes(sg).includes(S.enemy) ? k + 1 : 0).filter(Boolean);
      h += sec('Biblioteca', `<div class="hint">${inSt.length ? 'Aparece en ' + (inSt.length > 1 ? 'los stages ' : 'el stage ') + inSt.join(', ') + '.' : 'Todavía no está en ningún stage.'} Cada stage puede usar hasta 4 tipos distintos; la biblioteca guarda hasta ${C.MAX_ETYPES}.</div><div class="bgrid"><button class="btn" data-a="dupEnemy" ${p.enemies.length >= C.MAX_ETYPES ? 'disabled' : ''}>Duplicar tipo</button><button class="btn" data-a="delEnemy" ${p.enemies.length <= 1 ? 'disabled' : ''}>Borrar tipo</button></div>`);
    } else {
      const b = ST().boss; ctx = 'Jefe final';
      h += sec(`Jefe del stage ${S.stage + 1}`, rowSel('Activo', 'bossOn', ['No', 'Sí'], b.on ? 1 : 0) + rowRange('Vida', 'bhp', 5, 255, b.hp) + rowSel('Movimiento', 'bpat', ['Lado a lado', 'Lado a lado + embestida', 'Te sigue'], b.pattern) + rowSel('Ataque', 'bshot', ['Apuntado a ti', 'Recto hacia abajo', 'Lluvia doble + apuntado'], b.shot) + rowRange('Puntos', 'bpts', 10, 2550, b.points, null, '') );
      h += fireSec(b.fire || (b.fire = { cad: 0, n: 1, fan: 0, gap: 3 }), 'bf', true);
      h += sec('Dibujo del jefe', rowSel('Dibujo', 'bossArt', ['Compartido por todos los stages', 'Propio de este stage'], ST().bossF ? 1 : 0) + `<button class="btn pri" data-a="editSprite">Editar sprite del jefe (32×32)</button><div class="hint">${ST().bossF ? `El stage ${S.stage + 1} tiene su propio jefe y sus propias partes. Se editan en Sprites mientras este stage está elegido.` : 'Con «Propio», este stage usa un jefe distinto: se crea una copia del dibujo actual para que la cambies.'}</div>`);
      h += partsSec();
    }
  } else if (S.ws === 'sound') { ctx = S.snd.mode === 'sfx' ? 'Efecto de sonido' : 'Música'; h += sndProps();
  } else if (S.ws === 'play') {
    ctx = 'Ajustes del juego';
    h += sec('Juego', rowText('Título', 'title', p.title) + rowRange('Vidas', 'lives', 1, 9, st.lives) + rowSel('Sonido', 'sound', ['Apagado', 'Encendido'], st.sound) + rowSel('Guardar', 'save', ['Nada', 'Récord', 'Récord y partida (Continuar)'], st.save | 0) + `<div class="hint">Se guarda en la batería del cartucho (o en el archivo .sav del emulador). Con «partida», al superar un nivel se guarda y el título ofrece CONTINUAR.</div><div class="bgrid"><button class="btn" data-a="clearSav">Borrar partida de prueba</button></div>`);
    h += sec('Nave', rowRange('Velocidad', 'pspeed', 2, 5, st.pspeed, ['Lenta', 'Normal', 'Rápida', 'Muy rápida']) + rowSel('Disparo', 'shot', ['Simple', 'Doble', 'Triple en abanico'], st.shot) + rowSel('Al mantener el botón', 'fireMode', ['Dispara solo (automático)', 'Un disparo por pulsación'], st.fireMode ? 1 : 0) + (st.fireMode ? '<div class="hint">Hay que pulsar A o B cada vez para disparar (machacar el botón).</div>' : rowRange('Cadencia', 'fire', 3, 24, 27 - st.fire, null, '') + `<div class="hint" style="margin-left:40%">Más alto = dispara más seguido mientras mantienes A o B.</div>`));
    const hd = st.hud || (st.hud = { pos: 0, fg: 3, bg: 0, lives: 0, energy: 0, bossbar: 0 });
    h += sec('Interfaz en pantalla (HUD)', rowSel('Posición', 'hpos', ['Abajo', 'Arriba', 'Columna derecha'], hd.pos | 0) + rowSel('Color del texto', 'hfg', SHADES, hd.fg | 0) + rowSel('Fondo', 'hbg', SHADES, hd.bg | 0) + rowSel('Vidas', 'hlives', ['Número (♥×3)', 'Corazones'], hd.lives | 0) + rowRange('Energía', 'henergy', 0, 8, hd.energy | 0, ['Sin barra', '1 golpe', '2 golpes', '3 golpes', '4 golpes', '5 golpes', '6 golpes', '7 golpes', '8 golpes']) + rowSel('Vida del jefe', 'hboss', ['Número', 'Barra'], hd.bossbar | 0) + rowText('Letra del jefe', 'tx_boss', Object.assign({}, C.DEF_TEXTS, st.texts || {}).boss, 1) + `<div class="hint">Con <b>energía</b>, cada golpe resta una barra y pierdes una vida cuando se acaba. Sin barra, un golpe es una vida. La <b>columna derecha</b> deja la pantalla de juego en 128 px de ancho. En modo corazones se ve un corazón por vida (hasta 6, o 4 en columna); con energía, la barra se dibuja con «+».</div>`);
    { const nl = st.nextLv || { en: 0, lives: 0 }; h += sec('Al pasar de nivel', ((hd.energy | 0) ? rowSel('Energía', 'nl_en', ['Se rellena al máximo', 'Se conserva como estaba'], nl.en ? 1 : 0) : '') + rowSel('Vidas', 'nl_lives', ['Se conservan', 'Se rellenan hasta las iniciales', '+1 vida (máx. 9)'], nl.lives | 0) + `<div class="hint">${(hd.energy | 0) ? '' : 'Activa una barra de energía en el HUD para elegir si se rellena. '}Los power-ups de disparo y velocidad se conservan entre niveles.</div>`); }
    h += sec('Transiciones', rowSel('Entre escenas', 'trans', C.TRANS, st.trans | 0) + (st.trans === 2 ? '' : rowRange('Velocidad', 'transSpd', 0, 2, 2 - (st.transSpd === undefined ? 1 : st.transSpd), ['Lenta', 'Normal', 'Rápida'])) + `<div class="hint">Se usa al pasar del splash al título, a la historia, al «STAGE N», al juego y a las pantallas de fin. <b>Cortina</b> cubre de abajo hacia arriba y destapa hacia abajo; <b>Barrido</b> lo hace de lado.</div>`);
    h += sec('Balas enemigas', rowRange('Velocidad', 'ebspeed', 0, 5, st.ebspeed, SPD));
    h += sec('Exportar', `<button class="btn ac" data-a="export" style="width:100%">Exportar ROM .gb</button><div class="hint">Cartucho MBC1 (64–256 KB según los stages). Funciona en mGBA, SameBoy, BGB, Emulicious, RetroArch y en consola real con un flashcart (EverDrive, EZ-Flash Jr, etc.).</div>`);
  }
  $('#props').innerHTML = h; drawWaveEd(); drawLayerPrevs(); $$('#props canvas[data-pth]').forEach(c => pxCanvas(BPARTS()[+c.dataset.pth], 16, 16, true, c)); $('#propctx').textContent = ctx ? ' · ' + ctx : '';
}
function titleFxSec() {
  const st = S.p.settings, fx = st.titleFx | 0;
  return sec('Animación y demo', rowSel('Animación del logo', 'titleFx', C.LOGOFX, fx)
    + (fx && fx < 5 ? `<div class="row"><label>Filas del logo</label><div class="rv" style="gap:6px"><input type="number" data-k="logoTop" min="0" max="17" value="${st.logoTop | 0}" style="width:56px;flex:none"> a <input type="number" data-k="logoBot" min="1" max="18" value="${st.logoBot === undefined ? 10 : st.logoBot}" style="width:56px;flex:none"></div></div><div class="hint">Solo esa franja se anima; se marca en naranja sobre el mapa.</div>` : '')
    + rowRange('Demo tras', 'demo', 0, 30, st.demo | 0, ['Apagada'].concat(Array.from({ length: 30 }, (_, i) => (i + 1) + ' s')))
    + ((st.demo | 0) ? rowSel('Stage de la demo', 'demoStage', S.p.stages.map((sg, i) => (i + 1) + '. ' + (sg.name || 'Stage')).concat(['Aleatorio (cualquiera)']), (st.demoStage | 0) === 255 ? S.p.stages.length : Math.min(st.demoStage | 0, S.p.stages.length - 1)) + `<div class="hint">Si nadie toca nada en el título, la nave juega sola (dice DEMO, no guarda récord). Cualquier botón regresa al título.</div>` : ''));
}
function tilesetSec() {
  const st = ST(), own = !!st.tiles;
  return sec('Tileset del stage', rowSel('Usa', 'stTiles', ['El tileset general', 'Su propio tileset (128 tiles)'], own ? 1 : 0)
    + (own ? `<div class="bgrid"><button class="btn pri" data-a="editStageTiles">Editar tiles de este stage</button><button class="btn" data-a="copyGenTiles">Copiar tiles del general</button></div>` : '')
    + `<div class="hint">${own ? 'Este stage carga sus propios 128 tiles al empezar (durante la transición, sin coste de rendimiento). El título, la historia y las demás pantallas siguen usando el tileset general.' : 'Al elegir «propio» el stage empieza con un tileset vacío y su mapa se limpia, para dibujarlo desde cero sin afectar a los demás stages (por ejemplo, islas en uno y una base espacial en otro). Si prefieres partir de los tiles actuales, usa luego «Copiar tiles del general». Ctrl+Z deshace.'}</div>`);
}
function stageSec() {
  const sg = ST(), n = S.p.stages.length;
  return sec(`Stage ${S.stage + 1} de ${n}`, rowText('Nombre', 'sname', sg.name || '', 14) + dirRow() + rowRange('Velocidad scroll', 'scroll', 1, 8, sg.scroll, ['Muy lento', 'Lento', 'Pausado', 'Normal', 'Ágil', 'Rápido', 'Muy rápido', 'Frenético'])
    + `<div class="bgrid"><button class="btn" data-a="addStage" ${n >= C.MAX_STAGES ? 'disabled' : ''} title="Tileset, mapa y jefe en blanco, solo para este stage">Nuevo stage vacío</button><button class="btn" data-a="addStageShared" ${n >= C.MAX_STAGES ? 'disabled' : ''} title="Usa el tileset general y el jefe compartido">Nuevo stage compartido</button><button class="btn" data-a="dupStage" ${n >= C.MAX_STAGES ? 'disabled' : ''}>Duplicar</button><button class="btn" data-a="upStage" ${S.stage === 0 ? 'disabled' : ''}>Mover antes</button><button class="btn" data-a="downStage" ${S.stage >= n - 1 ? 'disabled' : ''}>Mover después</button><button class="btn" data-a="delStage" ${n < 2 ? 'disabled' : ''}>Eliminar</button><button class="btn pri" data-a="testStage">Probar este stage</button></div><div class="hint">Los stages se juegan en orden; antes de cada uno aparece «STAGE N» con su nombre. Comparten tiles, sprites y enemigos.</div>`)
    ;
}
const LSIZE = [[1, 1, '1×1'], [2, 1, '2×1'], [1, 2, '1×2'], [2, 2, '2×2']];
function layerSec() {
  const L = ST().layers || [], hz = HZ();
  let h = `<div class="hint">Tiles del fondo que mueven sus propios píxeles: parecen otra capa más lejana o más cercana. Funciona en stages verticales y horizontales. Todos los lugares del mapa que usan ese tile se mueven juntos, así que úsalo en patrones que se repiten (estrellas, agua, nubes, rejas). Para 2×2 dibuja los tiles seguidos en el tileset: arriba-izq, arriba-der, abajo-izq, abajo-der.</div>`;
  L.forEach((l, i) => {
    const si = Math.max(0, LSIZE.findIndex(z => z[0] === (l.w || 1) && z[1] === (l.h || 1)));
    h += `<div class="row" style="margin-top:8px"><label><b>Capa ${i + 1}</b></label><div class="rv" style="gap:6px"><canvas data-lyprev="${i}" width="16" height="16" style="width:32px;height:32px;flex:none;image-rendering:pixelated;border-radius:3px"></canvas><button class="btn" data-a="lyDel${i}">Quitar</button></div></div><div class="row"><label>Primer tile</label><div class="rv" style="gap:6px"><input type="number" data-k="lyT${i}" min="0" max="127" value="${l.tile | 0}" style="width:64px;flex:none" title="Primer tile"><button class="btn" data-a="lyBrush${i}" title="Usar el tile seleccionado en el tileset">Usar tile actual</button></div></div>`
      + rowSel('Tamaño', 'lyS' + i, LSIZE.map(z => z[2] + ' tiles'), si) + rowSel('Velocidad', 'lyV' + i, C.LSPD, l.speed | 0) + rowSel('Deriva', 'lyD' + i, hz ? C.LDRIFT.map(t => t.replace('→', '↓').replace('←', '↑')) : C.LDRIFT, l.drift | 0);
  });
  h += `<div class="bgrid"><button class="btn" data-a="lyAdd" ${L.length >= 4 ? 'disabled' : ''}>Añadir capa</button></div><div class="hint"><b>Fija en pantalla</b>: no se mueve aunque el mapa avance (cielo lejano). <b>1/4–3/4</b>: más lenta que el mapa. <b>1,5×–2×</b>: más rápida (primer plano). <b>Deriva</b>: se mueve de lado sola (agua, nubes con viento). Se ve en Probar.</div>`;
  return sec('Capas animadas (parallax de tiles)', h);
}
function drawLayerPrevs() { $$('#props canvas[data-lyprev]').forEach(c => { const l = (ST().layers || [])[+c.dataset.lyprev]; if (!l) return; const g = c.getContext('2d'); g.clearRect(0, 0, 16, 16); const w = l.w || 1, hh = l.h || 1; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const t = l.tile + (y % hh) * w + (x % w); if (t < 128) g.drawImage(pxCanvas(tilePx(t), 8, 8, false), x * 8, y * 8); } }); }
function artSec() {
  const a = ST().art || {};
  return sec('Disparos y explosiones', rowSel('Disparo enemigo', 'sebul', ['Estándar', 'Variante 2'], a.ebul ? 1 : 0) + rowSel('Explosión', 'sexpl', ['Estándar', 'Variante 2'], a.expl ? 1 : 0) + `<div class="hint">Cada stage elige su versión. El jefe tiene disparo y explosión propios. Dibújalos en Sprites.</div>`);
}
const solidSet = () => new Set(S.p.solid || []);
function partsSec() {
  const b = ST().boss, parts = b.parts || [], used = C.bossSprites(S.p, ST()), over = used > C.BOSS_SPR;
  let h = `<div class="hint">Piezas pegadas al jefe que se mueven con él. <b>Torreta</b>: dispara por su cuenta. <b>Escudo</b>: mientras exista, el jefe no recibe daño. <b>Orbe</b>: gira alrededor del jefe. Todas tienen vida propia y te dañan si las tocas.</div>`;
  h += `<div class="hint" style="color:${over ? '#ff6b5b' : 'inherit'}">Sprites del combate: <b>${used} de ${C.BOSS_SPR}</b>. ${over ? 'Te pasaste: las últimas piezas no se verán. Quita una parte, o deja vacías esquinas del jefe o de las partes (cada pieza de 8×8 vacía no gasta sprite).' : 'Cada pieza de 8×8 vacía, en el jefe o en una parte, no gasta sprite.'}</div>`;
  parts.forEach((pt, i) => {
    h += `<div class="row" style="margin-top:8px"><label><b>Parte ${i + 1}</b></label><div class="rv" style="gap:6px"><canvas data-pth="${pt.art | 0}" width="16" height="16" style="width:32px;height:32px;image-rendering:pixelated"></canvas><button class="btn" data-a="editPart${i}">Dibujo</button><button class="btn" data-a="delPart${i}">Quitar</button></div></div>`
      + rowSel('Tipo', 'ptType' + i, C.PART_TYPES, pt.type | 0) + rowSel('Dibujo', 'ptArt' + i, (BPARTS() || []).map((_, k) => 'Parte ' + (k + 1)), pt.art | 0)
      + rowRange('Vida', 'ptHp' + i, 1, 60, pt.hp | 0)
      + (pt.type === 2 ? '<div class="hint" style="margin-left:40%">Los orbes giran solos alrededor del jefe.</div>' : rowRange('Posición X', 'ptX' + i, -16, 32, pt.dx | 0, null, ' px') + rowRange('Posición Y', 'ptY' + i, -16, 32, pt.dy | 0, null, ' px'))
      + rowRange('Puntos', 'ptPts' + i, 0, 99, Math.round((pt.points | 0) / 10), null, '0');
  });
  h += `<div class="bgrid"><button class="btn" data-a="addPart" ${parts.length >= C.MAX_PARTS ? 'disabled' : ''}>Añadir parte</button></div><div class="hint">La posición se mide desde la esquina del jefe tal como lo dibujas (0–32). Se ve en la vista previa.</div>`;
  return sec(`Partes del jefe · stage ${S.stage + 1}`, h);
}
function areaSec() {
  const sg = ST(), a = sg.area || { l: 0, r: 0, t: 0, b: 0 }, o = sg.obs || { mode: 0, bullets: 1 }, ns = (S.p.solid || []).length;
  return sec('Área jugable', `<div class="hint">Hasta dónde puede moverse la nave en este stage, en píxeles desde cada borde de la pantalla. Se ve como un recuadro en la pantalla inicial.</div>`
    + rowRange('Izquierda', 'arL', 0, 64, a.l | 0, null, ' px') + rowRange('Derecha', 'arR', 0, 64, a.r | 0, null, ' px') + rowRange('Arriba', 'arT', 0, 64, a.t | 0, null, ' px') + rowRange('Abajo', 'arB', 0, 64, a.b | 0, null, ' px'))
    + sec('Obstáculos', `<div class="hint">${ns ? `Tienes <b>${ns}</b> ${ns > 1 ? 'tiles marcados' : 'tile marcado'} como obstáculo (se ven en rojo en el mapa).` : 'Ningún tile es obstáculo todavía.'} Márcalos en <b>Tiles</b> con «Es obstáculo».</div>`
      + (!ns ? '' : rowSel('Al chocar', 'omode', ['La nave explota', 'La nave se detiene (pared)'], o.mode ? 1 : 0)
      + `<div class="hint" style="margin-left:40%">${o.mode ? 'La nave se desliza por las paredes y el scroll la empuja; si queda aplastada contra el borde, explota.' : 'Tocar un obstáculo cuesta una vida.'}</div>`
      + rowSel('Tus disparos', 'obul', ['Los atraviesan', 'Chocan con ellos'], o.bullets === 0 ? 0 : 1)));
}
function solidOverlay(m, cells, w, h, z) {
  const ss = solidSet(); if (!ss.size) return;
  ctx.fillStyle = '#e0303055';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ss.has(cells[y * w + x] | 0)) ctx.fillRect(V.x + x * 8 * z, V.y + y * 8 * z, 8 * z, 8 * z);
}
function areaRect(z, ox, oy) { // playable area box inside the first screen (screen-pixel margins)
  const a = ST().area; if (!a || !(a.l || a.r || a.t || a.b)) return;
  ctx.save(); ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.setLineDash([8, 5]);
  ctx.strokeRect(ox + a.l * z, oy + a.t * z, (160 - a.l - a.r) * z, (136 - a.t - a.b) * z);
  ctx.fillStyle = '#f08a24'; ctx.font = `600 ${11 * devicePixelRatio}px Inter`; ctx.fillText('área de la nave', ox + a.l * z + 4, oy + a.t * z + 14 * devicePixelRatio); ctx.restore();
}
const PSPD = ['Fijo', '1/4', '1/2', '3/4', 'Normal', '1,5× (primer plano)', '2× (primer plano)'];
function parallaxSec() {
  const px = ST().parallax;
  let h = rowSel('Parallax', 'pxOn', ['Apagado', 'Encendido'], px.on ? 1 : 0);
  if (px.on) px.bands.forEach((b, i) => { h += `<div class="row"><label>Franja ${i + 1}</label><div class="rv" style="gap:4px"><input type="number" data-k="pxRow${i}" min="0" max="17" value="${b.row}" style="width:56px" title="Fila donde empieza"><select data-k="pxSpd${i}" title="Velocidad">${PSPD.map((t, k) => `<option value="${k}" ${b.speed === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`; });
  if (px.on) h += `<div class="bgrid"><button class="btn" data-a="addBand" ${px.bands.length >= 4 ? 'disabled' : ''}>Añadir franja</button><button class="btn" data-a="delBand" ${px.bands.length <= 1 ? 'disabled' : ''}>Quitar franja</button></div>`;
  h += `<div class="hint">Cada franja empieza en una fila del mapa y se mueve a su propia velocidad (cielo lento, montañas medias, suelo normal). Para un techo y un suelo en primer plano, pon una franja arriba (fila 0) y otra abajo a 1,5× o 2×. Las franjas que no van a velocidad normal repiten sus primeras 32 columnas: dibújalas para que encajen en bucle.</div>`;
  return sec('Parallax', h);
}
function dirRow() {
  return rowSel('Dirección', 'dir', ['Vertical (hacia arriba)', 'Horizontal (hacia la derecha)'], ST().dir) + rowSel('Mis sprites miran', 'facing', ['Hacia arriba', 'Hacia la derecha'], S.p.settings.facing | 0) + `<div class="hint">Cada dirección guarda su propio mapa y oleadas. Los sprites se giran solos en los stages de la otra dirección, así puedes mezclar stages verticales y horizontales.</div>`;
}
function toolHint() {
  const t = S.ws === 'maps' ? S.mapTool : S.tool;
  const m = { msel: 'Arrastra para seleccionar un área. Arrastra dentro de la selección para moverla; con Shift (o Alt) la duplicas. Ctrl+C / Ctrl+V / Ctrl+D también funcionan.', pen: 'Clic para pintar. Clic derecho borra.', erase: 'Clic para borrar.', fill: 'Rellena el área del mismo color.', pick: 'Toma el color (o tile) de donde hagas clic.', line: 'Arrastra para trazar una línea.', rect: 'Arrastra para dibujar un rectángulo relleno.', move: 'Arrastra para desplazar todo el dibujo (da la vuelta por los bordes).', text: 'Clic para estampar el texto.' }[t] || '';
  return m + '<br>Rueda: zoom · botón central o Espacio + arrastrar: mover la vista · 1–4: elegir tono · Ctrl Z: deshacer';
}
var curFile = '';
function idbKV(k, v) { return new Promise(res => { try { const r = indexedDB.open('4shade', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => res(null);
  r.onsuccess = () => { try { const tx = r.result.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); if (v === undefined) { const g = st.get(k); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); } else { st.put(v, k); tx.oncomplete = () => res(v); tx.onerror = () => res(null); } } catch (e) { res(null); } }; } catch (e) { res(null); } }); }
function setCurFile(n) { curFile = n || ''; document.title = (curFile ? curFile.replace(/\.4shade\.json$|\.json$/, '') + ' · ' : '') + '4Shade Studio'; try { localStorage.setItem('4s.curFile', curFile); } catch (e) {} idbKV('fh', saveFH && saveFH.name === curFile ? saveFH : 0); renderStatus(); }
function renderStatus() {
  const p = S.p;
  $('#status').innerHTML = `<span>Tiles <b>${countTiles()}/128</b></span><span>Mapa <b>${HZ() ? ST().hmap.w + '×18' : '20×' + ST().map.h}</b></span><span>Scroll <b>${HZ() ? 'horizontal' : 'vertical'}</b></span><span>Oleadas <b>${WV().length}/128</b></span><span>Stages <b>${p.stages.length}</b></span><span>ROM <b>${(() => { let b = 2; while (b < 3 + p.stages.length) b *= 2; return b * 16; })()} KB</b></span><span class="sp"></span><span title="Archivo del proyecto">📄 <b>${esc(curFile || 'sin guardar como archivo')}</b></span><span>${undoS.length ? 'Guardado automático en este navegador' : ''}</span><span title="Versión publicada">4Shade Studio · versión ${window.BUILD_ID || 'local'}</span>`;
}

// ---------------- property changes ----------------
function setProp(k, v, live) {
  const p = S.p, st = p.settings, n = +v;
  if (!live) commit();
  if (/^tx_/.test(k)) { const T = st.texts || (st.texts = {}); T[k.slice(3)] = String(v).toUpperCase().split('').filter(c => C.TITLE_CHARS.includes(c)).join('').slice(0, 18); dirty(); draw(); if (S.ws === 'play') scheduleEmuRestart(); return; }
  if (/^px(Row|Spd)\d$/.test(k)) { const b = ST().parallax.bands[+k[5]]; if (k[2] === 'R') b.row = Math.max(0, Math.min(17, n)); else b.speed = n; mapCellsDirty(); draw(); if (S.ws === 'play') scheduleEmuRestart(); return; }
  switch (k) {
    case 'ename': if (S.ws === 'sprites') p.enemies[slot().enemy].name = v; else p.enemies[S.enemy].name = v; break;
    case 'title': p.title = v.toUpperCase().split('').filter(c => C.TITLE_CHARS.includes(c)).join('').slice(0, 16); break;
    case 'maph': if (HZ()) { const w = n, old = ST().hmap.w, nc = new Array(18 * w).fill(0); for (let y = 0; y < 18; y++) for (let x = 0; x < Math.min(w, old); x++) nc[y * w + x] = ST().hmap.cells[y * old + x] | 0; ST().hmap.w = w; ST().hmap.cells = nc; ST().hwaves = ST().hwaves.filter(q => q.col < w); mapCellsDirty(); break; } { const h = n, old = ST().map.h, cells = ST().map.cells; // keep the bottom (start) of the level
      const nc = new Array(20 * h).fill(0);
      for (let y = 0; y < Math.min(h, old); y++) for (let x = 0; x < 20; x++) nc[(h - 1 - y) * 20 + x] = cells[(old - 1 - y) * 20 + x] | 0;
      ST().waves.forEach(w => w.row += h - old); ST().waves = ST().waves.filter(w => w.row >= 0 && w.row < h);
      ST().map.h = h; ST().map.cells = nc; mapCellsDirty(); break; }
    case 'titleRow': st.titleRow = n; break;
    case 'splashOn': p.splash.on = !!n; break;
    case 'splashT': p.splash.time = n; break;
    case 'stext': S.text = v.toUpperCase(); break;
    case 'wtype': if (!typeOK(n, S.wave)) return; WV()[S.wave].type = n; break;
    case 'wx': wSet(WV()[S.wave], undefined, n); break;
    case 'wrow': wSet(WV()[S.wave], n); break;
    case 'scrOn': scr()[S.map].on = n === 1; if (S.map === 'pause') scr().pause.ov = n === 2; break;
    case 'po_dim': case 'po_col': case 'po_row': { const o = scr().pause.ovs || (scr().pause.ovs = { dim: 1, col: 0, row: 7 }); o[k.slice(3)] = n; break; }
    case 'scoreRow': scr().scoreRow = n; break;
    case 'save': st.save = n; break;
    case 'arL': case 'arR': case 'arT': case 'arB': { const sg = ST(); sg.area = sg.area || { l: 0, r: 0, t: 0, b: 0 }; sg.area[{ arL: 'l', arR: 'r', arT: 't', arB: 'b' }[k]] = n; break; }
    case 'omode': ST().obs = Object.assign({ mode: 0, bullets: 1 }, ST().obs, { mode: n }); break;
    case 'obul': ST().obs = Object.assign({ mode: 0, bullets: 1 }, ST().obs, { bullets: n }); break;
    case 'tsolid': { const ss = solidSet(); if (n) ss.add(S.tile); else ss.delete(S.tile); S.p.solid = [...ss].filter(t => t > 0 && t < 128).sort((x, y) => x - y); renderShelf(); break; }
    case 'sname': ST().name = v.toUpperCase().split('').filter(c => C.TITLE_CHARS.includes(c)).join('').slice(0, 14); break;
    case 'facing': st.facing = n; break;
    case 'pxOn': ST().parallax.on = !!n; break;
    case 'dir': ST().dir = n; S.wave = -1; mapCellsDirty(); break;
    case 'ptType0': case 'ptType1': case 'ptType2': ST().boss.parts[+k.slice(-1)].type = n; break;
    case 'ptArt0': case 'ptArt1': case 'ptArt2': ST().boss.parts[+k.slice(-1)].art = n; break;
    case 'ptHp0': case 'ptHp1': case 'ptHp2': ST().boss.parts[+k.slice(-1)].hp = n; break;
    case 'ptX0': case 'ptX1': case 'ptX2': ST().boss.parts[+k.slice(-1)].dx = n; break;
    case 'ptY0': case 'ptY1': case 'ptY2': ST().boss.parts[+k.slice(-1)].dy = n; break;
    case 'ptPts0': case 'ptPts1': case 'ptPts2': ST().boss.parts[+k.slice(-1)].points = n * 10; break;
    case 'bossOn': ST().boss.on = !!n; break;
    case 'epat': p.enemies[S.enemy].pattern = n; break;
    case 'lyT0': case 'lyT1': case 'lyT2': case 'lyT3': ST().layers[+k[3]].tile = Math.max(0, Math.min(127, n)); break;
    case 'lyS0': case 'lyS1': case 'lyS2': case 'lyS3': { const l = ST().layers[+k[3]]; l.w = LSIZE[n][0]; l.h = LSIZE[n][1]; break; }
    case 'lyV0': case 'lyV1': case 'lyV2': case 'lyV3': ST().layers[+k[3]].speed = n; break;
    case 'lyD0': case 'lyD1': case 'lyD2': case 'lyD3': ST().layers[+k[3]].drift = n; break;
    case 'efcad': case 'bfcad': fireObj(k).cad = CADS[n]; break; case 'efn': case 'bfn': fireObj(k).n = n; break;
    case 'effan': case 'bffan': fireObj(k).fan = n; break; case 'efgap': case 'bfgap': fireObj(k).gap = n; break;
    case 'trans': st.trans = n; break;
    case 'titleFx': st.titleFx = n; break; case 'splashFx': st.splashFx = n; break; case 'logoTop': st.logoTop = Math.max(0, Math.min(17, n)); break; case 'logoBot': st.logoBot = Math.max(1, Math.min(18, n)); break; case 'demo': st.demo = n; break; case 'demoStage': st.demoStage = n >= S.p.stages.length ? 255 : n; break; case 'transSpd': st.transSpd = 2 - n; break;
    case 'edrop': p.enemies[S.enemy].drop = n; break; case 'eitem': p.enemies[S.enemy].dropItem = n; break;
    case 'fireMode': st.fireMode = n; break;
    case 'bossArt': { const sg = ST(); if (n && !sg.bossF) { sg.bossF = S.p.sprites.bossF.map(f => f.slice()); sg.bparts = (S.p.sprites.bparts || []).map(f => f.slice()); toast('Jefe propio creado para este stage (copia del actual)'); } else if (!n && sg.bossF) { delete sg.bossF; delete sg.bparts; toast('Vuelve al jefe compartido (Ctrl+Z para recuperar el propio)'); } break; }
    case 'nl_en': case 'nl_lives': { const nl = st.nextLv || (st.nextLv = { en: 0, lives: 0 }); nl[k.slice(3)] = n; break; }
    case 'tr_start': case 'tr_menu': case 'tr_rec': case 'tr_fix': { const R = st.trows || (st.trows = { start: 13, menu: 13, rec: 16, fix: 0 }); R[k.slice(3)] = n; draw(); break; }
    case 'stTiles': { const sg = ST(); if (n && !sg.tiles) { sg.tiles = Array.from({ length: 128 }, () => new Array(64).fill(0)); if (HZ()) sg.hmap.cells = new Array(18 * sg.hmap.w).fill(0); else sg.map.cells = new Array(20 * sg.map.h).fill(0); sg.layers = []; toast('Tileset propio creado vacío y mapa del stage limpio (Ctrl+Z para deshacer)'); } else if (!n && sg.tiles) { sg.tiles = null; toast('El stage vuelve a usar el tileset general (Ctrl+Z para recuperar el propio)'); } mapCellsDirty(); break; }
    case 'stfg': case 'stbg': { const t = st.scrText || (st.scrText = { fg: 3, bg: 0 }); t[k === 'stfg' ? 'fg' : 'bg'] = n; renderShelf(); mapCellsDirty(); break; }
    case 'hpos': st.hud.pos = n; break; case 'hfg': st.hud.fg = n; break; case 'hbg': st.hud.bg = n; break; case 'hlives': st.hud.lives = n; break; case 'henergy': st.hud.energy = n; break; case 'hboss': st.hud.bossbar = n; break;
    case 'sebul': (ST().art || (ST().art = {})).ebul = n; break; case 'sexpl': (ST().art || (ST().art = {})).expl = n; break;
    case 'espd': p.enemies[S.enemy].speed = n; break;
    case 'ehp': p.enemies[S.enemy].hp = n; break;
    case 'eshoot': p.enemies[S.enemy].shoot = n; break;
    case 'epts': p.enemies[S.enemy].points = n * 10; break;
    case 'aspd': C.setSpd(S.p.sprites, slot().sk, Math.round(60 / n)); break;
    case 'bhp': ST().boss.hp = n; break; case 'bpat': ST().boss.pattern = n; break; case 'bshot': ST().boss.shot = n; break; case 'bpts': ST().boss.points = n; break;
    case 'lives': st.lives = n; break; case 'sound': st.sound = n; break; case 'pspeed': st.pspeed = n; break; case 'shot': st.shot = n; break;
    case 'fire': st.fire = 27 - n; break; case 'scroll': ST().scroll = n; break; case 'ebspeed': st.ebspeed = n; break;
  }
  if (k === 'epat') simReset();
  if (S.ws === 'play') scheduleEmuRestart();
  draw();
}

// ---------------- viewport ----------------
const cv = $('#vp'), ctx = cv.getContext('2d');
const V = { z: 8, x: 0, y: 0, w: 1, h: 1 };
function docSize() {
  if (S.ws === 'sprites') { const s = slot(); return [s.w, s.h]; }
  if (S.ws === 'tiles') return [24, 24];
  if (S.ws === 'maps') { const m = mapDef(); return [m.w * 8, m.h * 8]; }
  if (S.ws === 'level') { const m = mapDef('level'); return [m.w * 8, m.h * 8]; }
  return [160, 144];
}
function resize() { const r = $('#vpwrap').getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); V.w = cv.width; V.h = cv.height; draw(); }
function fitView() {
  const [w, h] = docSize(); const r = $('#vpwrap').getBoundingClientRect(), d = devicePixelRatio || 1;
  V.w = r.width * d; V.h = r.height * d;
  if ((S.ws === 'level' || S.ws === 'maps') && HZ() && mapDef(S.ws === 'level' ? 'level' : S.map).w > 20) { V.z = Math.max(1, Math.floor(Math.min(V.h * 0.8 / h, (S.ws === 'level' ? 2.5 : 4) * d))); V.x = 30 * d; V.y = (V.h - h * V.z) / 2; }
  else if (S.ws === 'level' || (S.ws === 'maps' && mapDef().h > 18)) { V.z = Math.max(1, Math.floor(Math.min(V.w * 0.9 / w, (S.ws === 'level' ? 2.5 : 4) * d))); V.x = (V.w - w * V.z) / 2; V.y = V.h - h * V.z - 20 * d; }
  else { V.z = Math.max(1, Math.min(V.w * 0.88 / w, V.h * 0.88 / h)); if (V.z > 2) V.z = Math.floor(V.z); V.x = (V.w - w * V.z) / 2; V.y = (V.h - h * V.z) / 2; }
  draw();
}
const toDoc = (e) => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; return [((e.clientX - r.left) * d - V.x) / V.z, ((e.clientY - r.top) * d - V.y) / V.z]; };
function zoomAt(f, sx, sy) { const nz = Math.max(0.5, Math.min(80, V.z * f)); V.x = sx - (sx - V.x) * nz / V.z; V.y = sy - (sy - V.y) * nz / V.z; V.z = nz; draw(); }

let drawQ = false;
function draw() { if (!drawQ) { drawQ = true; requestAnimationFrame(() => { drawQ = false; drawNow(); }); } }
let animT = 0;
function checker(x, y, w, h, z) {
  ctx.fillStyle = '#6b6b6b'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#7d7d7d';
  const s = Math.max(4, z / 2);
  for (let yy = 0; yy * s < h; yy++) for (let xx = (yy & 1); xx * s < w; xx += 2) ctx.fillRect(x + xx * s, y + yy * s, Math.min(s, w - xx * s), Math.min(s, h - yy * s));
}
function gridLines(w, h, step, color, lw = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
  for (let x = 0; x <= w; x += step) { const X = Math.round(V.x + x * V.z) + .5; ctx.moveTo(X, V.y); ctx.lineTo(X, V.y + h * V.z); }
  for (let y = 0; y <= h; y += step) { const Y = Math.round(V.y + y * V.z) + .5; ctx.moveTo(V.x, Y); ctx.lineTo(V.x + w * V.z, Y); }
  ctx.stroke();
}
function drawNow() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = TC('#232323'); ctx.fillRect(0, 0, cv.width, cv.height);
  // subtle viewport grid like a 3D editor floor
  ctx.strokeStyle = TC('#2a2a2a'); ctx.lineWidth = 1; ctx.beginPath();
  const g = 32 * (devicePixelRatio || 1); for (let x = (V.x % g); x < cv.width; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); } for (let y = (V.y % g); y < cv.height; y += g) { ctx.moveTo(0, y); ctx.lineTo(cv.width, y); } ctx.stroke();
  const z = V.z, info = $('#vpinfo');
  if (S.ws === 'sprites') {
    const s = slot(), f = s.frames[S.frame] || s.frames[0];
    ctx.fillStyle = '#0006'; ctx.fillRect(V.x + 6, V.y + 6, s.w * z, s.h * z);
    checker(V.x, V.y, s.w * z, s.h * z, z);
    if (S.onion && s.frames.length > 1) { ctx.globalAlpha = 0.25; ctx.drawImage(pxCanvas(s.frames[(S.frame + s.frames.length - 1) % s.frames.length], s.w, s.h, true), V.x, V.y, s.w * z, s.h * z); ctx.globalAlpha = 1; }
    ctx.drawImage(pxCanvas(f, s.w, s.h, true), V.x, V.y, s.w * z, s.h * z);
    drawPreviewShape(s.w, s.h); mirrorGuides(s.w, s.h);
    if (S.grid && z >= 6) gridLines(s.w, s.h, 1, '#0000002a');
    gridLines(s.w, s.h, 8, '#ffffff40');
    info.textContent = `${Math.round(z * 100)}%`;
  } else if (S.ws === 'tiles') {
    const t = TS()[S.tile], c = pxCanvas(t, 8, 8, false);
    for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) { ctx.globalAlpha = (xx === 1 && yy === 1) ? 1 : 0.45; ctx.drawImage(c, V.x + xx * 8 * z, V.y + yy * 8 * z, 8 * z, 8 * z); }
    ctx.globalAlpha = 1;
    const ox = V.x; V.x += 8 * z; V.y += 8 * z; drawPreviewShape(8, 8);
    if (S.grid && z >= 6) gridLines(8, 8, 1, '#0000002a');
    ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.strokeRect(V.x, V.y, 8 * z, 8 * z);
    V.x = ox; V.y -= 8 * z;
    info.textContent = `Tile ${S.tile} · ${Math.round(z * 100)}%`;
  } else if (S.ws === 'maps') {
    const m = mapDef(), c = mapCanvas(m.id);
    ctx.fillStyle = '#0006'; ctx.fillRect(V.x + 6, V.y + 6, m.w * 8 * z, m.h * 8 * z);
    ctx.drawImage(c, V.x, V.y, m.w * 8 * z, m.h * 8 * z);
    if (S.grid && z >= 2) gridLines(m.w * 8, m.h * 8, 8, '#00000030');
    if (m.id === 'level') { solidOverlay(m, m.cells, m.w, m.h, z); drawParallax(m.w * 8); }
    if (m.id === 'level' && HZ()) { ctx.fillStyle = '#f08a24'; ctx.font = `${12 * devicePixelRatio}px Inter`; ctx.fillText('INICIO ▶', V.x, V.y - 8); ctx.fillText('FINAL', V.x + m.w * 8 * z - 40 * devicePixelRatio, V.y - 8); }
    else if (m.id === 'level') { ctx.fillStyle = '#f08a24'; ctx.font = `${12 * devicePixelRatio}px Inter`; ctx.fillText('INICIO ▲', V.x + 160 * z + 8, V.y + m.h * 8 * z - 6); ctx.fillText('FINAL', V.x + 160 * z + 8, V.y + 14); }
    if (m.id === 'title') { const st = S.p.settings, T = Object.assign({}, C.DEF_TEXTS, st.texts || {}), R = Object.assign({ start: 13, menu: 13, rec: 16 }, st.trows || {});
      const txt = (s, x, row, col) => { if (row >= 18) return; s = String(s).toUpperCase().slice(0, 20); if (x < 0) x = (20 - s.length) >> 1; ctx.fillStyle = col; ctx.fillRect(V.x + x * 8 * z, V.y + row * 8 * z, s.length * 8 * z, 8 * z); ctx.globalAlpha = 0.9; for (let i = 0; i < s.length; i++) { const k = C.TITLE_CHARS.indexOf(s[i]); if (k >= 0) ctx.drawImage(pxCanvas(fontPx(k), 8, 8, false), V.x + (x + i) * 8 * z, V.y + row * 8 * z, 8 * z, 8 * z); } ctx.globalAlpha = 1; };
      if (st.titleRow < 18) txt(S.p.title, -1, st.titleRow, '#f08a2460');
      if ((st.save | 0) === 2) { txt(T.cont, 6, R.menu, '#4772b360'); txt(T.newg, 6, R.menu + 1, '#4772b360'); } else txt(T.start, -1, R.start, '#4772b360');
      if (st.save | 0) { txt(T.record.slice(0, 6), 3, R.rec, '#4772b340'); txt('000000', 10, R.rec, '#4772b340'); } }
    if (m.id === 'title') { const st = S.p.settings, fx = st.titleFx | 0; if (fx && fx < 5) { const t0 = st.logoTop | 0, t1 = st.logoBot === undefined ? 10 : st.logoBot; ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(V.x + 1, V.y + t0 * 8 * z, 160 * z - 2, Math.max(1, t1 - t0) * 8 * z); ctx.setLineDash([]); ctx.fillStyle = '#f08a24'; ctx.font = `600 ${11 * devicePixelRatio}px Inter`; ctx.fillText('LOGO ANIMADO', V.x + 164 * z, V.y + t0 * 8 * z + 12 * devicePixelRatio); } }
    if (S.mapTool === 'msel') drawSel(z);
    else if (hover && hover.cell) { ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; const [cx, cy, w2, h2] = hover.cell; ctx.strokeRect(V.x + cx * 8 * z, V.y + cy * 8 * z, w2 * 8 * z, h2 * 8 * z); }
    info.textContent = `${Math.round(z * 100)}%${hover && hover.cell ? ` · celda ${hover.cell[0]}, ${hover.cell[1]}` : ''}${selNow() ? ` · selección ${selNow().w}×${selNow().h}` : ''}`;
  } else if (S.ws === 'level') {
    const m = mapDef('level'), c = mapCanvas('level'), hz = HZ(), W = m.w * 8, H = m.h * 8;
    ctx.drawImage(c, V.x, V.y, W * z, H * z);
    solidOverlay(m, m.cells, m.w, m.h, z);
    areaRect(z, V.x, hz ? V.y : V.y + (m.h - 18) * 8 * z);
    ctx.fillStyle = '#4772b333'; ctx.font = `600 ${12 * devicePixelRatio}px Inter`;
    if (hz) { ctx.fillRect(V.x, V.y, 160 * z, H * z); ctx.fillStyle = '#ffffffcc'; ctx.fillText('Pantalla inicial', V.x + 4, V.y - 8); ctx.fillText('Fin del scroll' + (ST().boss.on ? ' · jefe' : ''), V.x + W * z - 150 * devicePixelRatio, V.y - 8); }
    else { ctx.fillRect(V.x, V.y + (m.h - 18) * 8 * z, 160 * z, 144 * z); ctx.fillStyle = '#ffffffcc'; ctx.fillText('Pantalla inicial', V.x + 160 * z + 8, V.y + (m.h - 18) * 8 * z + 16); ctx.fillText('Fin del scroll' + (ST().boss.on ? ' · jefe' : ''), V.x + 160 * z + 8, V.y + 16); }
    if (ST().boss.on) { ctx.globalAlpha = .6; const bx = hz ? W - 56 : 64, by = hz ? 52 : 20; ctx.drawImage(pxCanvas(BOSSF()[0], 32, 32, true), V.x + bx * z, V.y + by * z, 32 * z, 32 * z); ctx.globalAlpha = 1; }
    drawParallax(W);
    if (S.lgrid) { const g = Math.max(8, S.lsnap | 0); gridLines(W, H, g, '#ffffff22'); }
    const fr = (Math.floor(animT / 16) & 1);
    WV().forEach((w, i) => {
      const s = slot('e' + w.type), px = s.frames[animIdx(s)];
      const [X, Y] = wScreen(w);
      ctx.drawImage(pxCanvas(px, 16, 16, true), X, Y, 16 * z, 16 * z);
      if (i === S.wave) { ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.strokeRect(X - 1, Y - 1, 16 * z + 2, 16 * z + 2); }
    });
    if (dragGhost) { ctx.globalAlpha = .6; const s = slot('e' + dragGhost.type), [X, Y] = wScreen(dragGhost.w); ctx.drawImage(pxCanvas(s.frames[0], 16, 16, true), X, Y, 16 * z, 16 * z); ctx.globalAlpha = 1; }
    drawGuides(z);
    info.textContent = `${Math.round(z * 100)}% · ${WV().length} enemigos`;
  } else if (S.ws === 'enemies') {
    drawEnemySim();
    info.textContent = '';
  } else if (S.ws === 'play') {
    drawEmu(); info.textContent = '';
  }
}
function mirrorGuides(w, h) {
  const m = S.mirror | 0; if (!m) return; ctx.strokeStyle = '#4772b3'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath();
  if (m & 1) { ctx.moveTo(V.x + w / 2 * V.z, V.y); ctx.lineTo(V.x + w / 2 * V.z, V.y + h * V.z); }
  if (m & 2) { ctx.moveTo(V.x, V.y + h / 2 * V.z); ctx.lineTo(V.x + w * V.z, V.y + h / 2 * V.z); }
  ctx.stroke(); ctx.setLineDash([]);
}
function drawParallax(W) { // band guides over a horizontal level (map px width W)
  const px = ST().parallax; if (!HZ() || !px || !px.on) return;
  const z = V.z, d = devicePixelRatio || 1, bands = px.bands.slice().sort((a, b) => a.row - b.row);
  bands.forEach((b, i) => {
    const y0 = b.row, y1 = i + 1 < bands.length ? bands[i + 1].row : 18;
    if (b.speed !== 4 && W > 256) { ctx.fillStyle = TC('#1d1d1dcc'); ctx.fillRect(V.x + 256 * z, V.y + y0 * 8 * z, (W - 256) * z, (y1 - y0) * 8 * z); }
    ctx.strokeStyle = '#f08a24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(V.x - 20 * d, V.y + y0 * 8 * z); ctx.lineTo(V.x + W * z, V.y + y0 * 8 * z); ctx.stroke();
    ctx.fillStyle = '#f08a24'; ctx.font = `600 ${11 * d}px Inter`; ctx.fillText(PSPD[b.speed], V.x + 4 * d, V.y + y0 * 8 * z + 14 * d);
    if (b.speed !== 4 && W > 256) { ctx.fillStyle = '#ffffffaa'; ctx.fillText('se repite ↺', V.x + 256 * z + 8 * d, V.y + (y0 + (y1 - y0) / 2) * 8 * z + 4 * d); }
  });
}
function drawPreviewShape(w, h) {
  if (!shape) return;
  const z = V.z; ctx.fillStyle = S.ws === 'sprites' && S.color === 0 ? '#ffffff55' : PALS[pal].c[S.color];
  shapePixels(shape).forEach(([x, y]) => mir(x, y, w, h).forEach(([a, b]) => { if (a >= 0 && b >= 0 && a < w && b < h) ctx.fillRect(V.x + a * z, V.y + b * z, z, z); }));
}

// ---------------- pixel tools ----------------
let shape = null, hover = null, painting = false, panning = null, spaceDown = false, dragGhost = null, levelDrag = null;
function curPixels() { if (S.ws === 'tiles') return [TS()[S.tile], 8, 8]; const s = slot(); return [s.frames[S.frame] || s.frames[0], s.w, s.h]; }
function lineCells(x0, y0, x1, y1) { const out = []; let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy; for (;;) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return out; }
function shapePixels(sh) {
  if (sh.t === 'line') return lineCells(sh.x0, sh.y0, sh.x1, sh.y1);
  const out = [], [ax, bx] = [Math.min(sh.x0, sh.x1), Math.max(sh.x0, sh.x1)], [ay, by] = [Math.min(sh.y0, sh.y1), Math.max(sh.y0, sh.y1)];
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) out.push([x, y]); return out;
}
function flood(px, w, h, x, y, v) { const o = px[y * w + x]; if (o === v) return; const st = [[x, y]]; while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= w || b >= h || px[b * w + a] !== o) continue; px[b * w + a] = v; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } }
let lastPx = null, moveStart = null;
function mir(x, y, w, h) { const m = S.mirror | 0, o = [[x, y]]; if (m & 1) o.push([w - 1 - x, y]); if (m & 2) o.push([x, h - 1 - y]); if (m === 3) o.push([w - 1 - x, h - 1 - y]); return o; }
function plot(px, w, h, x, y, v) { mir(x, y, w, h).forEach(([a, b]) => { if (a >= 0 && b >= 0 && a < w && b < h) px[b * w + a] = v; }); }
function pixelDown(e, right) {
  let [dx, dy] = toDoc(e); if (S.ws === 'tiles') { dx -= 8; dy -= 8; }
  const [px, w, h] = curPixels(), x = Math.floor(dx), y = Math.floor(dy);
  const t = S.tool, inside = x >= 0 && y >= 0 && x < w && y < h;
  const col = right || t === 'erase' ? 0 : S.color;
  if (t === 'pick') { if (inside) { S.color = px[y * w + x]; renderTools(); } return; }
  if (t === 'line' || t === 'rect') { shape = { t, x0: x, y0: y, x1: x, y1: y, col }; painting = true; return; }
  if (t === 'move') { commit(); moveStart = [x, y, px.slice()]; painting = true; return; }
  if (!inside && t !== 'pen' && t !== 'erase') return;
  commit();
  if (t === 'fill') { mir(x, y, w, h).forEach(([a, b]) => { if (a >= 0 && b >= 0 && a < w && b < h) flood(px, w, h, a, b, col); }); pixelsChanged(); return; }
  painting = true; lastPx = [x, y, col]; plot(px, w, h, x, y, col); pixelsChanged();
}
function pixelMove(e) {
  let [dx, dy] = toDoc(e); if (S.ws === 'tiles') { dx -= 8; dy -= 8; }
  const [px, w, h] = curPixels(), x = Math.floor(dx), y = Math.floor(dy);
  if (!painting) return;
  if (shape) { shape.x1 = x; shape.y1 = y; draw(); return; }
  if (moveStart) { const [sx, sy, src] = moveStart, ox = x - sx, oy = y - sy; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) px[yy * w + xx] = src[(((yy - oy) % h + h) % h) * w + (((xx - ox) % w + w) % w)]; pixelsChanged(); return; }
  if (lastPx) { lineCells(lastPx[0], lastPx[1], x, y).forEach(([a, b]) => plot(px, w, h, a, b, lastPx[2])); lastPx[0] = x; lastPx[1] = y; pixelsChanged(); }
}
function pixelUp() {
  if (shape) { commit(); const [px, w, h] = curPixels(); shapePixels(shape).forEach(([x, y]) => plot(px, w, h, x, y, shape.col)); shape = null; pixelsChanged(); }
  painting = false; lastPx = null; moveStart = null; refreshThumbs();
}
let thumbT = 0;
function pixelsChanged() { if (S.ws === 'tiles') mapCellsDirty(); draw(); dirty(); clearTimeout(thumbT); thumbT = setTimeout(refreshThumbs, 120); }
function refreshThumbs() {
  if (S.ws === 'sprites') { const s = slot(); $$('#shelfbody .card[data-frame] canvas').forEach((c, i) => pxCanvas(s.frames[i], s.w, s.h, true, c)); const o = $(`#outliner canvas[data-th="${s.id}"]`); if (o) pxCanvas(s.frames[0], s.w, s.h, true, o); }
  if (S.ws === 'tiles') { const c = $(`#tileset canvas[data-tile="${S.tile}"]`); if (c) pxCanvas(TS()[S.tile], 8, 8, false, c); }
}

// ---------------- map tools ----------------
function mapCell(e) { const [dx, dy] = toDoc(e), m = mapDef(); const x = Math.floor(dx / 8), y = Math.floor(dy / 8); return [x, y, x >= 0 && y >= 0 && x < m.w && y < m.h]; }
let mapLast = null, mapRect = null;
function mapSet(x, y, v) { const m = mapDef(); if (x < 0 || y < 0 || x >= m.w || y >= m.h) return; m.cells[y * m.w + x] = v; }
// ---- selection / clipboard / flip ----
let msel = null, mclip = null, mpaste = false, mdrag = null;
const selNow = () => (msel && msel.map === S.map ? msel : null);
function mClipOf(sl) { const m = mapDef(), cells = []; for (let y = 0; y < sl.h; y++) for (let x = 0; x < sl.w; x++) cells.push(m.cells[(sl.y + y) * m.w + sl.x + x] | 0); return { w: sl.w, h: sl.h, cells }; }
function mPut(clip, x0, y0) { for (let y = 0; y < clip.h; y++) for (let x = 0; x < clip.w; x++) mapSet(x0 + x, y0 + y, clip.cells[y * clip.w + x]); }
function mFill(sl, v) { for (let y = 0; y < sl.h; y++) for (let x = 0; x < sl.w; x++) mapSet(sl.x + x, sl.y + y, v); }
function allTileUsage() { const u = new Uint16Array(256), sc = scr(); S.p.stages.forEach(sg => { (sg.map.cells.slice(0, 20 * sg.map.h)).forEach(v => u[v]++); sg.hmap.cells.forEach(v => u[v]++); }); [S.p.titleMap, S.p.splashMap, ...sc.story, sc.gameover.map, sc.pause.map, sc.win.map].forEach(a => a.forEach(v => u[v]++)); return u; }
const flipPx = (t, hz) => { const o = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = hz ? t[y * 8 + 7 - x] : t[(7 - y) * 8 + x]; return o; };
const samePx = (a, b) => a.every((v, i) => (v & 3) === (b[i] & 3));
// mirrored copy of a clip; creates the mirrored tiles it needs. Returns null (and warns) if the tileset is full.
function flipClip(clip, hz) {
  const ids = [...new Set(clip.cells)].filter(i => i > 0 && i < 128), map = {}, need = [];
  ids.forEach(i => { const f = flipPx(TS()[i], hz); if (samePx(f, TS()[i])) { map[i] = i; return; }
    const j = TS().findIndex((t, k) => k > 0 && k < 128 && samePx(t, f)); if (j > 0) map[i] = j; else need.push([i, f]); });
  if (need.length) {
    const u = allTileUsage(), free = []; for (let k = 1; k < 128; k++) if (!u[k] && !TS()[k].some(v => v)) free.push(k);
    if (free.length < need.length) { toast(`Para voltear hacen falta ${need.length} tiles espejo nuevos y solo quedan ${free.length} libres. Libera tiles o voltea un área más pequeña.`, 5000); return null; }
    need.forEach(([i, f], n) => { TS()[free[n]] = f; map[i] = free[n]; });
    toast(`Volteado. Se crearon ${need.length} tiles espejo en tu tileset.`, 3000);
  }
  const cells = []; for (let y = 0; y < clip.h; y++) for (let x = 0; x < clip.w; x++) { const sx = hz ? clip.w - 1 - x : x, sy = hz ? y : clip.h - 1 - y, v = clip.cells[sy * clip.w + sx]; cells.push(map[v] !== undefined ? map[v] : v); }
  return { w: clip.w, h: clip.h, cells, made: need.length };
}
function selAct(a) {
  const sl = selNow();
  if (a === 'mCopy' && sl) { mclip = mClipOf(sl); toast(`Copiado ${sl.w}×${sl.h}`); }
  else if (a === 'mCut' && sl) { commit(); mclip = mClipOf(sl); mFill(sl, 0); mapChanged(); toast('Cortado'); }
  else if (a === 'mDup' && sl) { mclip = mClipOf(sl); mpaste = true; toast('Toca donde quieras soltar la copia'); }
  else if (a === 'mPaste' && mclip) { mpaste = true; toast('Toca el mapa para pegar'); }
  else if (a === 'mClear' && sl) { commit(); mFill(sl, 0); mapChanged(); }
  else if (a === 'mNone') { msel = null; mpaste = false; }
  else if ((a === 'mFlipH' || a === 'mFlipV') && (mpaste || sl)) {
    commit();
    if (mpaste) { const f = flipClip(mclip, a === 'mFlipH'); if (f) mclip = f; }
    else { const f = flipClip(mClipOf(sl), a === 'mFlipH'); if (f) { mPut(f, sl.x, sl.y); } }
    mapCellsDirty(); dirty(); renderShelf();
  }
  if (S.mapTool !== 'msel') S.mapTool = 'msel';
  renderTools(); renderProps(); draw();
}
let clipCv = null, clipKey = '';
function clipCanvas(clip) {
  const k = clip.w + 'x' + clip.h + ':' + clip.cells.join(',') + (mapDirty ? '*' : '');
  if (clipCv && clipKey === k) return clipCv;
  const c = document.createElement('canvas'); c.width = clip.w * 8; c.height = clip.h * 8; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data;
  for (let cy = 0; cy < clip.h; cy++) for (let cx = 0; cx < clip.w; cx++) { const t = tilePx(clip.cells[cy * clip.w + cx]); for (let y = 0; y < 8; y++) for (let xx = 0; xx < 8; xx++) { const col = palRGB[t[y * 8 + xx] & 3], o = ((cy * 8 + y) * c.width + cx * 8 + xx) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; } }
  x.putImageData(im, 0, 0); clipCv = c; clipKey = k; return c;
}
function selDown(e, x, y) {
  const sl = selNow();
  if (mpaste && mclip) { commit(); mPut(mclip, x, y); mpaste = false; selClamp(x, y, mclip.w, mclip.h); mapChanged(); renderProps(); toast('Soltado. Arrástralo para ajustar su posición.'); return; }
  if (sl && x >= sl.x && y >= sl.y && x < sl.x + sl.w && y < sl.y + sl.h) {
    commit(); const clip = mClipOf(sl), dup = e.shiftKey || e.altKey;
    if (!dup) mFill(sl, 0);
    mdrag = { clip, ox: x - sl.x, oy: y - sl.y, x: sl.x, y: sl.y }; painting = true; mapChanged(); return;
  }
  msel = { map: S.map, x, y, w: 1, h: 1, ax: x, ay: y, dragging: true }; painting = true; renderProps(); draw();
}
function selMove(x, y) {
  const m = mapDef();
  if (mdrag) { mdrag.x = x - mdrag.ox; mdrag.y = y - mdrag.oy; return; }
  if (msel && msel.dragging) { const cx = Math.max(0, Math.min(m.w - 1, x)), cy = Math.max(0, Math.min(m.h - 1, y)); msel.x = Math.min(msel.ax, cx); msel.y = Math.min(msel.ay, cy); msel.w = Math.abs(cx - msel.ax) + 1; msel.h = Math.abs(cy - msel.ay) + 1; }
}
function selClamp(x, y, w, h) { const m = mapDef(), x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(m.w, x + w), y1 = Math.min(m.h, y + h); msel = x1 > x0 && y1 > y0 ? { map: S.map, x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null; }
function selUp() {
  if (mdrag) { mPut(mdrag.clip, mdrag.x, mdrag.y); selClamp(mdrag.x, mdrag.y, mdrag.clip.w, mdrag.clip.h); mdrag = null; mapChanged(); }
  if (msel) msel.dragging = false;
  painting = false; renderProps();
}
function drawSel(z) {
  const sl = selNow(), m = mapDef();
  const box = (x, y, w, h) => { ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeRect(V.x + x * 8 * z, V.y + y * 8 * z, w * 8 * z, h * 8 * z); ctx.setLineDash([6, 4]); ctx.lineDashOffset = -(animT % 20); ctx.strokeStyle = '#fff'; ctx.strokeRect(V.x + x * 8 * z, V.y + y * 8 * z, w * 8 * z, h * 8 * z); ctx.restore(); };
  if (mdrag) { ctx.globalAlpha = 0.85; ctx.drawImage(clipCanvas(mdrag.clip), V.x + mdrag.x * 8 * z, V.y + mdrag.y * 8 * z, mdrag.clip.w * 8 * z, mdrag.clip.h * 8 * z); ctx.globalAlpha = 1; box(mdrag.x, mdrag.y, mdrag.clip.w, mdrag.clip.h); return; }
  if (mpaste && mclip && hover && hover.cell) { const [hx, hy] = hover.cell; ctx.globalAlpha = 0.7; ctx.drawImage(clipCanvas(mclip), V.x + hx * 8 * z, V.y + hy * 8 * z, mclip.w * 8 * z, mclip.h * 8 * z); ctx.globalAlpha = 1; box(hx, hy, mclip.w, mclip.h); }
  if (sl) box(sl.x, sl.y, sl.w, sl.h);
}
function mapDown(e, right) {
  const [x, y, ins] = mapCell(e), m = mapDef(), t = S.mapTool, v = right || t === 'erase' ? 0 : S.brush;
  if (t === 'msel') { const cx = Math.max(0, Math.min(m.w - 1, x)), cy = Math.max(0, Math.min(m.h - 1, y)); if (ins || mpaste || mdrag) selDown(e, mpaste ? x : cx, mpaste ? y : cy); return; }
  if (t === 'pick') { if (ins) { S.brush = m.cells[y * m.w + x]; renderTools(); renderShelf(); } return; }
  if (!ins && t !== 'rect') return;
  if (t === 'text') { commit(); C.textCells(S.text).forEach((c, i) => mapSet(x + i, y, c)); mapChanged(); return; }
  if (t === 'fill') { commit(); flood(m.cells, m.w, m.h, x, y, v); mapChanged(); return; }
  if (t === 'rect') { mapRect = { x0: x, y0: y, x1: x, y1: y, v }; painting = true; return; }
  commit(); mapSet(x, y, v); mapLast = [x, y, v]; painting = true; mapChanged();
}
function mapMove(e) {
  const [x, y, ins] = mapCell(e);
  if (S.mapTool === 'msel') { hover = (ins || mpaste) ? { cell: [x, y, 1, 1] } : null; if (painting) selMove(x, y); draw(); return; }
  hover = ins ? { cell: S.mapTool === 'text' ? [x, y, Math.min(S.text.length, mapDef().w - x), 1] : [x, y, 1, 1] } : null;
  if (painting && mapRect) { mapRect.x1 = x; mapRect.y1 = y; const a = Math.min(mapRect.x0, x), b = Math.min(mapRect.y0, y); hover = { cell: [a, b, Math.abs(x - mapRect.x0) + 1, Math.abs(y - mapRect.y0) + 1] }; }
  else if (painting && mapLast) { lineCells(mapLast[0], mapLast[1], x, y).forEach(([a, b]) => mapSet(a, b, mapLast[2])); mapLast[0] = x; mapLast[1] = y; mapChanged(); }
  draw();
}
function mapUp() { if (S.mapTool === 'msel') { selUp(); return; } if (mapRect) { commit(); shapePixels(mapRect).forEach(([x, y]) => mapSet(x, y, mapRect.v)); mapRect = null; mapChanged(); } painting = false; mapLast = null; }
function mapChanged() { mapCellsDirty(); dirty(); draw(); }

// ---------------- level tools ----------------
function wDoc(w) { return HZ() ? [w.col * 8 - 8, w.y] : [w.x, w.row * 8 - 8]; } // top-left of the icon in map pixels
function wScreen(w) { const [x, y] = wDoc(w); return [V.x + x * V.z, V.y + y * V.z]; }
function wFromDoc(dx, dy) { // icon top-left in map px -> pos/lat
  const lat = Math.max(0, Math.min(LATMAX(), Math.round(HZ() ? dy : dx))), pos = Math.max(0, Math.min(POSMAX(), Math.round(((HZ() ? dx : dy) + 8) / 8)));
  return [pos, lat];
}
// a stage can hold 4 distinct enemy types (sprite memory); warn before a 5th
function typeOK(t, except = -1) {
  const have = []; WV().forEach((w, i) => { if (i !== except && !have.includes(w.type)) have.push(w.type); });
  if (have.includes(t) || have.length < C.STAGE_ETYPES) return true;
  toast(`Este stage ya usa 4 tipos (${have.map(k => S.p.enemies[k].name).join(', ')}). Es el límite del Game Boy: quita uno o usa ${S.p.enemies[t].name} en otro stage.`, 4500);
  return false;
}
// snap to grid, then smart guides: playfield centre, other enemies' lanes and rows, even spacing
let guides = [];
function snapWave(pos, lat, except = -1) {
  guides = [];
  const g = S.lsnap | 0, M = LATMAX();
  if (g) { lat = Math.max(0, Math.min(M, Math.round(lat / g) * g)); if (g > 8) pos = Math.max(0, Math.min(POSMAX(), Math.round(pos / (g / 8)) * (g / 8))); }
  if (!S.lguides) return [pos, lat];
  const others = WV().filter((_, i) => i !== except), tol = 4, mid = Math.round(M / 2);
  let best = null; const cand = (v, kind, ref) => { const d = Math.abs(v - lat); if (d <= tol && (!best || d < best.d)) best = { d, v, kind, ref }; };
  cand(mid, 'mid');
  others.forEach(w => cand(wLat(w), 'lane'));
  const row = others.filter(w => wPos(w) === pos).map(wLat).sort((a, b) => a - b);
  for (let i = 0; i + 1 < row.length; i++) { const gap = row[i + 1] - row[i]; cand(row[i + 1] + gap, 'gap', [row[i], row[i + 1]]); cand(row[i] - gap, 'gap', [row[i], row[i + 1]]); cand(Math.round((row[i] + row[i + 1]) / 2), 'gap', [row[i], row[i + 1]]); }
  if (best && best.v >= 0 && best.v <= M) { lat = best.v; guides.push({ lat, kind: best.kind }); if (best.ref) guides.push({ gap: [...best.ref, lat].sort((a, b) => a - b), pos }); }
  else if (Math.abs(lat - mid) <= tol) { lat = mid; guides.push({ lat, kind: 'mid' }); }
  if (others.some(w => wPos(w) === pos)) guides.push({ pos });
  return [pos, lat];
}
function drawGuides(z) {
  if (!guides.length) return; const hz = HZ(), m = mapDef('level'), L = hz ? m.w * 8 : m.h * 8;
  ctx.save(); ctx.lineWidth = 1.5 * devicePixelRatio;
  guides.forEach(gd => {
    ctx.strokeStyle = gd.kind === 'mid' ? '#ff4fd8' : '#33d6ff'; ctx.setLineDash(gd.kind === 'mid' ? [] : [5, 4]); ctx.beginPath();
    if (gd.lat !== undefined) { const c = gd.lat + 8; if (hz) { ctx.moveTo(V.x, V.y + c * z); ctx.lineTo(V.x + L * z, V.y + c * z); } else { ctx.moveTo(V.x + c * z, V.y); ctx.lineTo(V.x + c * z, V.y + L * z); } }
    else if (gd.gap) { const p = gd.pos * 8; ctx.strokeStyle = '#ffd23f'; ctx.setLineDash([]); gd.gap.forEach((a, i) => { if (i === 0) return; const b0 = gd.gap[i - 1] + 16, b1 = a; if (hz) { ctx.moveTo(V.x + (p - 2) * z, V.y + b0 * z); ctx.lineTo(V.x + (p - 2) * z, V.y + b1 * z); } else { ctx.moveTo(V.x + b0 * z, V.y + (p - 2) * z); ctx.lineTo(V.x + b1 * z, V.y + (p - 2) * z); } }); }
    else if (gd.pos !== undefined) { const c = gd.pos * 8; if (hz) { ctx.moveTo(V.x + c * z, V.y); ctx.lineTo(V.x + c * z, V.y + LATMAX() * z + 16 * z); } else { ctx.moveTo(V.x, V.y + c * z); ctx.lineTo(V.x + 160 * z, V.y + c * z); } }
    ctx.stroke();
  });
  ctx.restore();
}
function centerWave() { const w = WV()[S.wave]; if (!w) return; commit(); wSet(w, undefined, Math.round(LATMAX() / 2)); levelChanged(); }
function spreadRow() {
  const w = WV()[S.wave]; if (!w) return toast('Selecciona un enemigo de la fila');
  const row = WV().filter(o => wPos(o) === wPos(w)).sort((a, b) => wLat(a) - wLat(b)), M = LATMAX(), n = row.length;
  commit();
  if (n === 1) wSet(w, undefined, Math.round(M / 2));
  else { const cell = (M + 16) / n; row.forEach((o, i) => wSet(o, undefined, Math.max(0, Math.min(M, Math.round(cell * (i + .5) - 8))))); }
  levelChanged(); toast(n > 1 ? `${n} enemigos repartidos a la misma distancia` : 'Centrado');
}
function newWave(type, pos, lat) { const w = { type }; wSet(w, pos, lat); return w; }
function waveAt(dx, dy) { for (let i = WV().length - 1; i >= 0; i--) { const [x, y] = wDoc(WV()[i]); if (dx >= x && dx < x + 16 && dy >= y && dy < y + 16) return i; } return -1; }
function levelDown(e, right) {
  const [dx, dy] = toDoc(e), i = waveAt(dx, dy);
  if (right) { if (i >= 0) { commit(); WV().splice(i, 1); S.wave = -1; levelChanged(); } return; }
  if (i < 0 && S.stamp >= 0) { if (!typeOK(S.stamp)) return; const [pos, lat] = snapWave(...wFromDoc(dx - 8, dy - 8)); guides = []; commit(); WV().push(newWave(S.stamp, pos, lat)); S.wave = WV().length - 1; levelChanged(); return; }
  S.wave = i;
  if (i >= 0) {
    commit();
    if (e.shiftKey) { WV().push({ ...WV()[i] }); S.wave = WV().length - 1; }
    const [x, y] = wDoc(WV()[S.wave]); levelDrag = { ox: dx - x, oy: dy - y };
  }
  renderProps(); draw();
}
function levelMove(e) {
  if (!levelDrag || S.wave < 0) return;
  const [dx, dy] = toDoc(e), [pos, lat] = snapWave(...wFromDoc(dx - levelDrag.ox, dy - levelDrag.oy), S.wave);
  wSet(WV()[S.wave], pos, lat); draw();
}
function levelUp() { guides = []; if (levelDrag) { levelDrag = null; levelChanged(); } }
function levelChanged() { dirty(); renderProps(); renderHeader(); renderOutliner(); renderStatus(); draw(); }

// ---------------- pointer events ----------------
cv.addEventListener('contextmenu', e => e.preventDefault());
// ---- touch gestures: 2-finger tap = undo, 3-finger tap = redo, 2-finger drag = pan, pinch = zoom
const touches = new Map(); let gest = null;
function gestCentroid() { let x = 0, y = 0; touches.forEach(t => { x += t.x; y += t.y; }); return [x / touches.size, y / touches.size]; }
function gestDist() { const a = [...touches.values()]; return a.length < 2 ? 1 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
function abortStroke() { // a second finger landed: cancel what the first finger started
  if (painting || shape || mapRect || levelDrag) { if (undoS.length && (lastPx || moveStart || mapLast || levelDrag)) { S.p = JSON.parse(undoS.pop()); afterLoad(false); } painting = false; shape = null; lastPx = null; moveStart = null; mapLast = null; mapRect = null; levelDrag = null; }
}
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size >= 2) {
      if (!gest) { abortStroke(); const [cx, cy] = gestCentroid(); gest = { t0: performance.now(), max: touches.size, moved: false, cx, cy, d: gestDist(), vx: V.x, vy: V.y, z: V.z }; }
      else { gest.max = Math.max(gest.max, touches.size); }
      cv.setPointerCapture(e.pointerId); return;
    }
  }
  cv.setPointerCapture(e.pointerId);
  if (e.button === 1 || spaceDown || (e.button === 0 && e.altKey)) { panning = [e.clientX, e.clientY, V.x, V.y]; return; }
  const right = e.button === 2;
  if (S.ws === 'sprites' || S.ws === 'tiles') pixelDown(e, right);
  else if (S.ws === 'maps') mapDown(e, right);
  else if (S.ws === 'level') levelDown(e, right);
  else if (S.ws === 'play') { ensureAudio(); }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' && touches.has(e.pointerId)) { touches.get(e.pointerId).x = e.clientX; touches.get(e.pointerId).y = e.clientY; }
  if (gest) {
    if (touches.size >= 2 && S.ws !== 'play') {
      const [cx, cy] = gestCentroid(), d = devicePixelRatio || 1, f = gestDist() / gest.d, r = cv.getBoundingClientRect();
      if (Math.hypot(cx - gest.cx, cy - gest.cy) > 12 || Math.abs(f - 1) > 0.08) gest.moved = true;
      if (gest.moved) { const nz = Math.max(0.5, Math.min(80, gest.z * f)), ax = (gest.cx - r.left) * d, ay = (gest.cy - r.top) * d; V.z = nz; V.x = ax - (ax - gest.vx) * nz / gest.z + (cx - gest.cx) * d; V.y = ay - (ay - gest.vy) * nz / gest.z + (cy - gest.cy) * d; draw(); }
    }
    return;
  }
  if (panning) { const d = devicePixelRatio || 1; V.x = panning[2] + (e.clientX - panning[0]) * d; V.y = panning[3] + (e.clientY - panning[1]) * d; draw(); return; }
  if (S.ws === 'sprites' || S.ws === 'tiles') pixelMove(e);
  else if (S.ws === 'maps') mapMove(e);
  else if (S.ws === 'level') levelMove(e);
});
const up = (e) => {
  if (e && e.pointerType === 'touch') {
    touches.delete(e.pointerId);
    if (gest) { if (!touches.size) { const quick = performance.now() - gest.t0 < 350 && !gest.moved; if (quick && gest.max === 2) undo(); else if (quick && gest.max >= 3) redo(); gest = null; } return; }
  }
  upInner();
};
const upInner = () => { if (panning) { panning = null; return; } if (S.ws === 'sprites' || S.ws === 'tiles') pixelUp(); else if (S.ws === 'maps') mapUp(); else if (S.ws === 'level') levelUp(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { if (hover) { hover = null; draw(); } });
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (S.ws === 'play' || S.ws === 'enemies') return;
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (e.ctrlKey || (S.ws !== 'level' && S.ws !== 'maps')) zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, (e.clientX - r.left) * d, (e.clientY - r.top) * d);
  else { V.y -= e.deltaY * d; V.x -= e.deltaX * d; draw(); }
}, { passive: false });
// drag & drop from shelf
document.addEventListener('dragstart', e => {
  const t = e.target.closest('[data-tile],[data-etype]'); if (!t) return;
  e.dataTransfer.setData('text/plain', t.dataset.tile !== undefined ? 'tile:' + t.dataset.tile : 'enemy:' + t.dataset.etype);
  e.dataTransfer.effectAllowed = 'copy';
  window._drag = t.dataset.tile !== undefined ? { tile: +t.dataset.tile } : { type: +t.dataset.etype };
});
cv.addEventListener('dragover', e => {
  e.preventDefault(); const d = window._drag; if (!d) return;
  if (S.ws === 'level' && d.type !== undefined) { const [dx, dy] = toDoc(e), [pos, lat] = snapWave(...wFromDoc(dx - 8, dy - 8)); dragGhost = { type: d.type, w: newWave(d.type, pos, lat) }; draw(); }
  if (S.ws === 'maps' && d.tile !== undefined) { const [x, y, ins] = mapCell(e); hover = ins ? { cell: [x, y, 1, 1] } : null; draw(); }
});
cv.addEventListener('dragleave', () => { dragGhost = null; guides = []; draw(); });
cv.addEventListener('drop', e => {
  e.preventDefault(); const d = window._drag; window._drag = null;
  if (S.ws === 'level' && d && d.type !== undefined && dragGhost && typeOK(d.type)) { commit(); WV().push(dragGhost.w); S.wave = WV().length - 1; dragGhost = null; levelChanged(); toast('Enemigo colocado'); }
  else if (S.ws === 'maps' && d && d.tile !== undefined) { const [x, y, ins] = mapCell(e); if (ins) { commit(); mapSet(x, y, d.tile); S.brush = d.tile; mapChanged(); renderTools(); } }
  else if (e.dataTransfer.files.length) openImport(e.dataTransfer.files);
  dragGhost = null; guides = [];
});

// ---------------- enemy movement preview ----------------
let sim = [];
function simReset() { sim = []; }
function drawEnemySim() {
  const z = V.z, d = devicePixelRatio || 1;
  ctx.fillStyle = PALS[pal].c[0]; ctx.fillRect(V.x, V.y, 160 * z, 144 * z);
  ctx.strokeStyle = '#0003'; ctx.strokeRect(V.x, V.y, 160 * z, 144 * z);
  const ship = slot('player');
  const P = { x: 72 + Math.sin(animT / 50) * 40, y: 112 };
  ctx.drawImage(pxCanvas(ship.frames[0], 16, 16, true), V.x + P.x * z, V.y + P.y * z, 16 * z, 16 * z);
  if (S.enemy === BOSS) {
    const b = ST().boss, t = animT; let bx = 64 + Math.sin(t / 60) * 52, by = 36;
    if (b.pattern === 2) bx = Math.max(12, Math.min(116, P.x - 8));
    if (b.pattern === 1 && (t % 300) > 220) by = 36 + Math.sin(((t % 300) - 220) / 80 * Math.PI) * 60;
    ctx.drawImage(pxCanvas(BOSSF()[animIdx(slot('boss'))] || BOSSF()[0], 32, 32, true), V.x + bx * z, V.y + by * z, 32 * z, 32 * z);
    let no = 0;
    (b.parts || []).slice(0, C.MAX_PARTS).forEach(pt => {
      let cx = (pt.dx | 0) + 8, cy = (pt.dy | 0) + 8;
      if (pt.type === 2) { const a = (((t >> 2) + no * 5) & 15) / 16 * Math.PI * 2; cx = 16 + Math.round(Math.cos(a) * 24); cy = 16 + Math.round(Math.sin(a) * 24); no++; }
      ctx.drawImage(pxCanvas(BPARTS()[pt.art | 0], 16, 16, true), V.x + (bx + cx - 8) * z, V.y + (by + cy - 8) * z, 16 * z, 16 * z);
    });
    return;
  }
  const e = S.p.enemies[S.enemy], sp = [0.375, 0.56, 0.75, 0.94, 1.125, 1.31][e.speed];
  if (animT % 70 === 0 && sim.length < 4) sim.push({ x: 20 + ((animT / 70 * 47) % 120), y: -16, t: 0, ph: 0, bx: 0, vx: 0, vy: sp });
  sim.forEach(s => {
    s.t++; if (!s.bx) s.bx = s.x;
    switch (e.pattern) {
      case 1: s.y += sp; s.x = s.bx + Math.sin(s.t / 2 / 32 * Math.PI * 2) * 16; break;
      case 2: if (!s.vx) s.vx = s.x < 72 ? sp : -sp; s.y += sp; s.x += s.vx; if (s.x < 1 || s.x > 143) s.vx = -s.vx; break;
      case 3: s.y += sp; s.x += Math.sign(P.x - s.x) * Math.min(sp / 2, Math.abs(P.x - s.x)); break;
      case 4: if (s.ph === 0) { s.y += 0.5; if (s.y > 32) { s.ph = 1; s.t = 0; } } else if (s.ph === 1) { if (s.t > 30) { const dx = P.x - s.x, dy = Math.max(16, P.y - s.y), m = Math.max(Math.abs(dx), Math.abs(dy)); s.vx = dx / m * sp * 2; s.vy = dy / m * sp * 2; s.ph = 2; } } else { s.x += s.vx; s.y += s.vy; } break;
      case 5: if (s.ph === 0) { s.y += sp; if (s.y > 24) { s.ph = 1; s.t = 0; } } else if (s.ph === 1) { if (s.t > 120) s.ph = 2; } else s.y -= sp; break;
      case 6: s.y += 0.5; break;
      default: s.y += sp;
    }
  });
  sim = sim.filter(s => s.y < 150 && s.y > -20 && s.x > -20 && s.x < 180 && !(e.pattern === 5 && s.ph === 2 && s.y < -14));
  const sl = slot('e' + S.enemy), fr = animIdx(sl);
  ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, 160 * z, 144 * z); ctx.clip();
  sim.forEach(s => ctx.drawImage(pxCanvas(sl.frames[fr] || sl.frames[0], 16, 16, true), V.x + s.x * z, V.y + s.y * z, 16 * z, 16 * z));
  ctx.restore();
}

// ---------------- emulator ----------------
let testOnly = -1, emu = null, emuRun = false, emuAcc = 0, emuLast = 0, emuCanvas = document.createElement('canvas'), muted = false, actx = null, emuRestartT = 0;
emuCanvas.width = 160; emuCanvas.height = 144;
const emuImg = emuCanvas.getContext('2d').createImageData(160, 144);
function startEmu() {
  persistSav();
  try { let pp = S.p; if (testOnly >= 0 && S.p.stages[testOnly]) { pp = JSON.parse(JSON.stringify(S.p)); pp.stages = [pp.stages[testOnly]]; pp.splash.on = false; pp.screens.story = []; } emu = new GB(C.buildROM(ROM_TEMPLATE, pp)); } catch (err) { toast('Error al construir la ROM: ' + err.message); return; }
  try { const sv = localStorage.getItem(savKey()); if (sv) emu.eram.set(Uint8Array.from(atob(sv), c => c.charCodeAt(0)).slice(0, 0x2000)); } catch (e) {}
  if (actx) { emu.apu = new GB.APU(actx.sampleRate); }
  emuRun = true; emuLast = performance.now(); emuAcc = 0;
}
function savKey() { return '4s.sav.' + (S.p.title || ''); }
function persistSav() { if (!emu || !(S.p.settings.save | 0)) return; try { let b = ''; const r = emu.eram.subarray(0, 64); for (const x of r) b += String.fromCharCode(x); localStorage.setItem(savKey(), btoa(b)); } catch (e) {} }
setInterval(() => { if (emuRun) persistSav(); }, 3000);
function stopEmu() { persistSav(); emuRun = false; emu = null; }
function scheduleEmuRestart() { clearTimeout(emuRestartT); emuRestartT = setTimeout(() => { if (S.ws === 'play') startEmu(); }, 400); }
function ensureAudio() {
  if (actx || muted) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const node = actx.createScriptProcessor(2048, 0, 1);
    node.onaudioprocess = (ev) => { const out = ev.outputBuffer.getChannelData(0), E = emu || sndEmu, b = E && E.apu ? E.apu.buf : []; for (let i = 0; i < out.length; i++) out[i] = muted || !b.length ? 0 : b.shift(); if (b.length > 8192) b.splice(0, b.length - 4096); };
    node.connect(actx.destination);
    if (emu) emu.apu = new GB.APU(actx.sampleRate);
  } catch (e) { actx = null; }
}
function emuStep(now) {
  if (!emuRun || !emu) return;
  emuAcc += Math.min(100, now - emuLast); emuLast = now;
  let n = 0; while (emuAcc >= 16.74 && n < 4) { emu.runFrame(); emuAcc -= 16.74; n++; }
  if (n) { const d = emuImg.data, fb = emu.fb; for (let i = 0; i < 23040; i++) { const c = palRGB[fb[i]]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; } emuCanvas.getContext('2d').putImageData(emuImg, 0, 0); drawNow(); }
}
function drawEmu() {
  if (theme === 'consola') return drawEmuConsola();
  const d = devicePixelRatio || 1, W = cv.width, H = cv.height;
  const z = Math.max(1, Math.floor(Math.min((W - 40 * d) / 176, (H - 40 * d) / 160)));
  const sw = 160 * z, sh = 144 * z, x = Math.round((W - sw) / 2), y = Math.round((H - sh) / 2);
  // handheld bezel
  ctx.fillStyle = theme === 'paleta' ? TC('#3a3a3a') : '#3a3a44'; roundRect(x - 16 * z / 2 - 10, y - 16 * z / 2 - 10, sw + 16 * z + 20, sh + 16 * z + 30, 14 * d); ctx.fill();
  ctx.fillStyle = theme === 'paleta' ? TC('#1b1b1b') : '#1b1b22'; ctx.fillRect(x - 4 * d, y - 4 * d, sw + 8 * d, sh + 8 * d);
  ctx.drawImage(emuCanvas, x, y, sw, sh);
  ctx.fillStyle = theme === 'paleta' ? TC('#9a9a9a') : '#9a9aa8'; ctx.font = `700 ${11 * d}px Silkscreen`; ctx.fillText('4SHADE STUDIO', x, y + sh + 16 * z / 2 + 14 * d);
  if (!emu) { ctx.fillStyle = '#000a'; ctx.fillRect(x, y, sw, sh); }
}
// "Consola" theme: an original landscape handheld drawn around the game screen; buttons light up while pressed
function drawEmuConsola() {
  const d = devicePixelRatio || 1, W = cv.width, H = cv.height, keys = emu ? emu.keys | 0 : 0, on = !!(emu && emuRun);
  const U = Math.min((W - 24 * d) / 330, (H - 24 * d) / 214); // body is 330 x 214 GB pixels
  let z = Math.floor(U), u = z; if (z < 1) { z = 1; u = U; }
  const bw = 330 * u, bh = 214 * u, bx = Math.round((W - bw) / 2), by = Math.round((H - bh) / 2);
  const sw = 160 * z, sh = 144 * z, sx = Math.round(bx + (bw - sw) / 2), sy = Math.round(by + 22 * u);
  const P = palRGB.map(c => rgbHex(c));
  // body: warm plastic with a soft shadow and a top highlight
  ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 18 * d; ctx.shadowOffsetY = 6 * d;
  const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#ebe7dd'); g.addColorStop(1, '#cbc6b9');
  ctx.fillStyle = g; roundRect(bx, by, bw, bh, 26 * u); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#ffffff99'; ctx.lineWidth = 2 * d; roundRect(bx + 3 * d, by + 3 * d, bw - 6 * d, bh - 6 * d, 24 * u); ctx.stroke();
  // grip grooves on both sides
  ctx.strokeStyle = '#0000001a'; ctx.lineWidth = Math.max(1, u);
  for (let k = 0; k < 4; k++) { const yy = by + bh * .62 + k * 7 * u; ctx.beginPath(); ctx.moveTo(bx + 8 * u, yy); ctx.lineTo(bx + 22 * u, yy); ctx.moveTo(bx + bw - 22 * u, yy); ctx.lineTo(bx + bw - 8 * u, yy); ctx.stroke(); }
  // bezel: dark slate glass with two stripes in the game palette
  const ex = sx - 14 * u, ey = sy - 12 * u, ew = sw + 28 * u, eh = sh + 30 * u;
  ctx.fillStyle = '#3b3e50'; roundRect(ex, ey, ew, eh, 10 * u); ctx.fill();
  const bg2 = ctx.createLinearGradient(0, ey, 0, ey + eh); bg2.addColorStop(0, '#ffffff14'); bg2.addColorStop(.5, '#ffffff00'); ctx.fillStyle = bg2; roundRect(ex, ey, ew, eh, 10 * u); ctx.fill();
  ctx.fillStyle = P[1]; ctx.fillRect(ex + 10 * u, ey + 5 * u, ew - 20 * u, Math.max(1, 1.5 * u));
  ctx.fillStyle = P[2]; ctx.fillRect(ex + 10 * u, ey + 7.5 * u, ew - 20 * u, Math.max(1, 1.5 * u));
  ctx.fillStyle = '#a9adc6'; ctx.font = `700 ${Math.max(8, 6 * u)}px Silkscreen`; ctx.textBaseline = 'alphabetic';
  ctx.fillText('4SHADE', ex + 12 * u, ey + eh - 7 * u);
  ctx.textAlign = 'right'; ctx.fillStyle = '#7d8199'; ctx.fillText('4 TONOS', ex + ew - 12 * u, ey + eh - 7 * u); ctx.textAlign = 'left';
  // power LED
  const lx = ex + 7 * u, ly = sy + sh * .3;
  ctx.save(); if (on) { ctx.shadowColor = '#ff3b4e'; ctx.shadowBlur = 10 * d; } ctx.fillStyle = on ? '#ff4458' : '#5a2630'; ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, 2.2 * u), 0, 7); ctx.fill(); ctx.restore();
  // the screen: game, then a faint dot-matrix grid and an inner shadow so it reads as an LCD
  ctx.fillStyle = '#15161c'; ctx.fillRect(sx - 2 * d, sy - 2 * d, sw + 4 * d, sh + 4 * d);
  ctx.drawImage(emuCanvas, sx, sy, sw, sh);
  if (z >= 3) { ctx.fillStyle = '#00000014'; for (let i = 1; i < 160; i++) ctx.fillRect(sx + i * z, sy, 1, sh); for (let i = 1; i < 144; i++) ctx.fillRect(sx, sy + i * z, sw, 1); }
  const ig = ctx.createLinearGradient(sx, sy, sx, sy + sh * .25); ig.addColorStop(0, '#0000002e'); ig.addColorStop(1, '#0000'); ctx.fillStyle = ig; ctx.fillRect(sx, sy, sw, sh * .25);
  if (!emu) { ctx.fillStyle = '#000a'; ctx.fillRect(sx, sy, sw, sh); }
  // controls: cross pad on the left, A/B on the right, SELECT/START under the screen, speaker holes
  const cxL = bx + (ex - bx) / 2, cyM = sy + sh * .52, a = 9 * u, t = 8 * u;
  const prs = b => keys & (1 << b);
  ctx.fillStyle = '#00000022'; ctx.beginPath(); ctx.arc(cxL, cyM, 22 * u, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c2d36'; ctx.fillRect(cxL - t / 2, cyM - a - t / 2, t, 2 * a + t); ctx.fillRect(cxL - a - t / 2, cyM - t / 2, 2 * a + t, t);
  ctx.fillStyle = '#5c6080';
  if (prs(6)) ctx.fillRect(cxL - t / 2, cyM - a - t / 2, t, a); if (prs(7)) ctx.fillRect(cxL - t / 2, cyM + t / 2, t, a);
  if (prs(5)) ctx.fillRect(cxL - a - t / 2, cyM - t / 2, a, t); if (prs(4)) ctx.fillRect(cxL + t / 2, cyM - t / 2, a, t);
  ctx.fillStyle = '#ffffff1f'; ctx.beginPath(); ctx.arc(cxL, cyM, t * .28, 0, 7); ctx.fill();
  const cxR = bx + bw - (bx + bw - (ex + ew)) / 2, r = 8.5 * u, ac = getComputedStyle(document.body).getPropertyValue('--ac').trim() || '#c2304f';
  [[1, cxR - 10 * u, cyM + 7 * u, 'B'], [0, cxR + 10 * u, cyM - 7 * u, 'A']].forEach(([bit, X, Y, L]) => {
    ctx.save(); ctx.shadowColor = '#0005'; ctx.shadowBlur = prs(bit) ? 0 : 4 * d; ctx.shadowOffsetY = prs(bit) ? 0 : 2 * d;
    ctx.fillStyle = prs(bit) ? '#8a1f38' : ac; ctx.beginPath(); ctx.arc(X, Y + (prs(bit) ? u : 0), r, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#5b5850'; ctx.font = `700 ${Math.max(8, 6 * u)}px Silkscreen`; ctx.textAlign = 'center'; ctx.fillText(L, X, Y + r + 9 * u); ctx.textAlign = 'left';
  });
  const py = ey + eh + 12 * u;
  [[2, sx + sw / 2 - 22 * u, 'SELECT'], [3, sx + sw / 2 + 22 * u, 'START']].forEach(([bit, X, L]) => {
    ctx.save(); ctx.translate(X, py); ctx.rotate(-.42); ctx.fillStyle = prs(bit) ? '#5c6080' : '#8d8a83'; roundRect(-10 * u, -2.5 * u, 20 * u, 5 * u, 2.5 * u); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#6f6c64'; ctx.font = `700 ${Math.max(7, 4.5 * u)}px Silkscreen`; ctx.textAlign = 'center'; ctx.fillText(L, X, py + 10 * u); ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#00000038'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(cxR - 6 * u + i * 5 * u, by + bh - 30 * u + j * 5 * u, Math.max(1, 1.3 * u), 0, 7); ctx.fill(); }
  ctx.fillStyle = '#8d897f'; ctx.font = `700 ${Math.max(8, 5 * u)}px Silkscreen`; ctx.fillText('4SHADE STUDIO', bx + 16 * u, by + bh - 14 * u);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const KEYMAP = { ArrowRight: 4, ArrowLeft: 5, ArrowUp: 6, ArrowDown: 7, KeyZ: 0, KeyX: 1, Enter: 3, ShiftLeft: 2, ShiftRight: 2, Backspace: 2 };
function loop(now) {
  animT++;
  if (S.ws === 'play') { pollPad(); emuStep(now); }
  else if (S.ws === 'sound') sndStep(now);
  else if (S.ws === 'enemies' || (S.ws === 'level' && animT % 4 === 0) || S.ws === 'sprites') { if (S.ws === 'enemies' || S.ws === 'level') drawNow(); if (S.ws === 'sprites') animPrev(); }
  requestAnimationFrame(loop);
}
function animIdx(s) { if (!s.anim || s.frames.length < 2) return 0; const sp = s.sk !== undefined ? C.spd(S.p.sprites, s.sk) : 12; return Math.floor(animT / sp) % s.frames.length; }
let lastPrev = -1;
function animPrev() { const c = $('#animPrev'); if (!c) return; const s = slot(), i = animIdx(s); if (i === lastPrev && animT % 30) return; lastPrev = i; pxCanvas(s.frames[i], s.w, s.h, true, c); }
let padPrev = 0;
function pollPad() {
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null; if (!gp || !emu) return;
  const b = (i) => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes || [];
  const st = [b(0), b(1) || b(2), b(8), b(9), b(15) || ax[0] > .5, b(14) || ax[0] < -.5, b(12) || ax[1] < -.5, b(13) || ax[1] > .5];
  let m = 0; st.forEach((v, i) => { if (v) m |= 1 << i; });
  if (m !== padPrev) { for (let i = 0; i < 8; i++) if (((m ^ padPrev) >> i) & 1) emu.setKey(i, (m >> i) & 1); padPrev = m; }
}

// ---------------- import (smart) ----------------
const IMP = { imgs: [], frames: [], sel: [], analysis: null };
function openImport(files) {
  $('#imp').classList.add('open'); $('#impRes').style.display = 'none'; $('#impGo').disabled = true;
  if (files && files.length) loadImportFiles(files);
}
async function loadImportFiles(files) {
  const arr = [...files].filter(f => f.type.startsWith('image/')).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (!arr.length) return toast('Eso no parece un PNG');
  IMP.imgs = await Promise.all(arr.map(f => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(f); })));
  analyzeImport();
}
function imgData(im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); }
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
function analyzeImport() {
  const ims = IMP.imgs.map(imgData), first = ims[0], W = first.width, H = first.height;
  // background detection: alpha, else most common corner colour
  const key = (d, i) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  let hasAlpha = false; for (let i = 3; i < first.data.length; i += 4) if (first.data[i] < 128) { hasAlpha = true; break; }
  const corners = [0, (W - 1) * 4, (H - 1) * W * 4, ((H - 1) * W + W - 1) * 4].map(i => key(first.data, i));
  const cc = {}; corners.forEach(k => cc[k] = (cc[k] || 0) + 1);
  const bgKey = hasAlpha ? -1 : +Object.entries(cc).sort((a, b) => b[1] - a[1])[0][0];
  const isBg = (d, i) => d[i + 3] < 128 || (!hasAlpha && key(d, i) === bgKey);
  // colours
  const cols = new Map(); ims.forEach(d => { for (let i = 0; i < d.data.length; i += 4) if (!isBg(d.data, i)) { const k = key(d.data, i); if (!cols.has(k)) cols.set(k, lum(d.data[i], d.data[i + 1], d.data[i + 2])); } });
  const lums = [...cols.values()].sort((a, b) => a - b);
  const target = $('#impTarget').value || guessTarget(W, H, ims.length);
  fillTargets(target);
  const tgt = $('#impTarget').value, isSprite = tgt.startsWith('spr:');
  const levels = isSprite ? 3 : 4;
  // tone mapping: few colours → rank, many → luminance bins
  const tone = (l) => {
    let idx;
    if (lums.length <= levels) { idx = lums.indexOf(l); if (lums.length < levels) idx = Math.round(idx * (levels - 1) / Math.max(1, lums.length - 1)); }
    else { const lo = lums[0], hi = lums[lums.length - 1]; idx = Math.min(levels - 1, Math.floor((l - lo) / Math.max(1, hi - lo + 0.01) * levels)); }
    let v = (levels - 1) - idx; // light → low value
    if ($('#impTone').value === '1') v = (levels - 1) - v;
    return isSprite ? v + 1 : v;
  };
  const conv = ims.map(d => { const out = new Array(d.width * d.height); for (let i = 0; i < out.length; i++) out[i] = isBg(d.data, i * 4) ? (isSprite ? 0 : (tgt === 'tiles' || tgt.startsWith('map:') ? 0 : 0)) : tone(cols.get(key(d.data, i * 4))); return { px: out, w: d.width, h: d.height }; });
  if (!isSprite && !hasAlpha && bgKey >= 0 && cols.size) { /* background is part of the art for tiles: give it its own tone */ const bl = lum(bgKey >> 16, (bgKey >> 8) & 255, bgKey & 255); const all = [...lums, bl].sort((a, b) => a - b); conv.forEach((c, n) => { const d = ims[n].data; for (let i = 0; i < c.px.length; i++) { const l = isBg(d, i * 4) ? bl : cols.get(key(d, i * 4)); const idx = all.length <= 4 ? Math.round(all.indexOf(l) * 3 / Math.max(1, all.length - 1)) : Math.min(3, Math.floor((l - all[0]) / Math.max(1, all[all.length - 1] - all[0] + .01) * 4)); c.px[i] = $('#impTone').value === '1' ? idx : 3 - idx; } }); }
  // frames
  let frames = [], note = '';
  const sizeSel = $('#impSize').value;
  if (isSprite) {
    const s = slot(tgt.slice(4)), fw = sizeSel === 'auto' ? s.w : +sizeSel, fh = sizeSel === 'auto' ? s.h : +sizeSel;
    if (conv.length > 1) { frames = conv.map(c => fitFrame(c, 0, 0, c.w, c.h, s.w, s.h)); note = `Secuencia de <b>${conv.length}</b> archivos → ${conv.length} cuadros`; }
    else {
      const c = conv[0];
      let boxes = (W % fw === 0 && H % fh === 0) ? null : segment(c, isSprite);
      if (!boxes) { for (let y = 0; y + fh <= H; y += fh) for (let x = 0; x + fw <= W; x += fw) { const f = fitFrame(c, x, y, fw, fh, s.w, s.h); if (f.some(v => v)) frames.push(f); } note = `Hoja de ${W}×${H} → cuadrícula de <b>${fw}×${fh}</b>, ${frames.length} cuadros con dibujo`; }
      else { frames = boxes.map(b => fitFrame(c, b.x, b.y, b.w, b.h, s.w, s.h)); note = `Detecté <b>${frames.length}</b> figuras separadas por espacio vacío`; }
    }
    IMP.fw = s.w; IMP.fh = s.h;
  } else {
    IMP.fw = 8; IMP.fh = 8; const c = conv[0];
    const tw = Math.floor(c.w / 8), th = Math.floor(c.h / 8);
    const uniq = new Map(); IMP.cells = [];
    for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) { const t = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t.push(c.px[(ty * 8 + y) * c.w + tx * 8 + x]); const k = t.join(''); if (!uniq.has(k)) uniq.set(k, t); IMP.cells.push(k); }
    IMP.tw = tw; IMP.th = th; frames = [...uniq.values()];
    note = `Imagen de ${W}×${H} → ${tw * th} piezas de 8×8, <b>${uniq.size}</b> únicas (quité ${tw * th - uniq.size} repetidas)`;
    if (W % 8 || H % 8) note += '<br>El tamaño no es múltiplo de 8: recorté el borde.';
  }
  IMP.frames = frames; IMP.sel = frames.map((_, i) => isSprite ? i < (slot(tgt.slice(4)).max || slot(tgt.slice(4)).frames.length) : true); IMP.conv = conv; IMP.tgt = tgt;
  $('#impDet').innerHTML = `${note}<br>Colores: <b>${cols.size}</b> ${cols.size > levels ? `→ reducidos a ${levels} tonos por brillo` : `→ asignados por brillo`}${hasAlpha ? '<br>Fondo: <b>transparencia</b> del PNG' : bgKey >= 0 ? `<br>Fondo detectado: color de las esquinas${isSprite ? ' (será transparente)' : ''}` : ''}${!isSprite ? `<br>Espacio libre en el tileset: <b>${128 - countTiles()}</b>` : ''}`;
  $('#impMapRow').style.display = isSprite ? 'none' : '';
  // previews
  const src = $('#impSrc'); src.width = W; src.height = H; src.getContext('2d').drawImage(IMP.imgs[0], 0, 0);
  pxCanvas(conv[0].px, conv[0].w, conv[0].h, isSprite, $('#impDst'));
  renderImpFrames(isSprite);
  $('#impRes').style.display = ''; $('#impGo').disabled = !frames.length;
}
function renderImpFrames(isSprite) {
  $('#impFramesHint').textContent = isSprite ? 'Cuadros detectados (clic para elegir cuáles usar, en orden A, B…):' : `Tiles únicos (${IMP.frames.length}):`;
  $('#frames').innerHTML = IMP.frames.slice(0, 200).map((f, i) => `<canvas width="${IMP.fw}" height="${IMP.fh}" data-fi="${i}" class="${IMP.sel[i] ? 'on' : ''}"></canvas>`).join('');
  $$('#frames canvas').forEach((c, i) => pxCanvas(IMP.frames[i], IMP.fw, IMP.fh, isSprite, c));
}
function segment(c) { // bounding boxes of shapes separated by empty columns/rows
  const colE = (x, y0, y1) => { for (let y = y0; y < y1; y++) if (c.px[y * c.w + x]) return false; return true; };
  const rowE = (y, x0, x1) => { for (let x = x0; x < x1; x++) if (c.px[y * c.w + x]) return false; return true; };
  const bands = []; let y = 0;
  while (y < c.h) { while (y < c.h && rowE(y, 0, c.w)) y++; const s = y; while (y < c.h && !rowE(y, 0, c.w)) y++; if (y > s) bands.push([s, y]); }
  const boxes = [];
  bands.forEach(([y0, y1]) => { let x = 0; while (x < c.w) { while (x < c.w && colE(x, y0, y1)) x++; const s = x; while (x < c.w && !colE(x, y0, y1)) x++; if (x > s) boxes.push({ x: s, y: y0, w: x - s, h: y1 - y0 }); } });
  return boxes.length > 1 && boxes.length <= 64 ? boxes : null;
}
function fitFrame(c, x0, y0, w, h, tw, th) { // crop region and center into tw×th
  const out = new Array(tw * th).fill(0), ox = Math.floor((tw - Math.min(w, tw)) / 2), oy = Math.floor((th - Math.min(h, th)) / 2);
  for (let y = 0; y < Math.min(h, th); y++) for (let x = 0; x < Math.min(w, tw); x++) out[(y + oy) * tw + x + ox] = c.px[(y0 + y) * c.w + x0 + x] | 0;
  return out;
}
function guessTarget(W, H, n) {
  if (S.ws === 'sprites') return 'spr:' + S.sprite;
  if (W === 160 && H === 144) return 'map:title';
  if ((W > 160 && H <= 144) || (W === 160 && H > 144)) return 'map:level';
  if (W === 160) return 'map:level';
  if ((W <= 64 && H <= 32) || n > 1) return 'spr:' + S.sprite;
  return 'tiles';
}
function fillTargets(v) {
  const sel = $('#impTarget');
  sel.innerHTML = slots().map(s => `<option value="spr:${s.id}">Sprite: ${esc(s.name)}</option>`).join('') + '<option value="tiles">Tileset (solo tiles)</option><option value="map:level">Fondo del nivel (tiles + mapa)</option><option value="map:title">Pantalla de título (tiles + mapa)</option><option value="map:splash">Splash (tiles + mapa)</option>';
  sel.value = v;
}
function doImport() {
  const tgt = IMP.tgt;
  commit();
  if (tgt.startsWith('spr:')) {
    const s = slot(tgt.slice(4)), pick = IMP.frames.filter((_, i) => IMP.sel[i]);
    if (!pick.length) return toast('Elige al menos un cuadro');
    if (s.max) { s.frames.length = 0; pick.slice(0, s.max).forEach(f => s.frames.push(f.slice())); if (pick.length > s.max) toast(`Usé los primeros ${s.max} cuadros (máximo para este sprite)`); }
    else s.frames.forEach((f, i) => { const src = pick[Math.min(i, pick.length - 1)]; for (let k = 0; k < f.length; k++) f[k] = src[k]; });
    S.sprite = s.id; S.frame = 0; closeModals(); setWS('sprites'); toast(`Importado en ${s.name}`);
    return;
  }
  // tiles: dedupe against existing tileset
  const keyOf = (t) => t.join('');
  const existing = new Map(); TS().forEach((t, i) => { const k = keyOf(t); if (!existing.has(k)) existing.set(k, i); });
  const used = new Set(tileUsage().map((u, i) => u ? i : -1).filter(i => i >= 0 && i < 128));
  TS().forEach((t, i) => { if (t.some(v => v)) used.add(i); });
  const free = []; for (let i = 1; i < 128; i++) if (!used.has(i)) free.push(i);
  const idxOf = new Map(); let added = 0, over = 0;
  IMP.frames.forEach(t => { const k = keyOf(t); if (existing.has(k)) { idxOf.set(k, existing.get(k)); return; } if (!free.length) { over++; return; } const i = free.shift(); TS()[i] = t.slice(); existing.set(k, i); idxOf.set(k, i); added++; });
  if (tgt.startsWith('map:') && $('#impMap').value === '1') {
    const id = tgt.slice(4);
    let h = IMP.th;
    if (id === 'level' && HZ()) { const w = Math.max(20, Math.min(255, IMP.tw)); ST().hmap.w = w; ST().hmap.cells = new Array(18 * w).fill(0); ST().hwaves = ST().hwaves.filter(q => q.col < w); }
    else if (id === 'level') { h = Math.max(18, Math.min(255, h)); ST().map.h = h; ST().map.cells = new Array(20 * h).fill(0); ST().waves = ST().waves.filter(w => w.row < h); }
    const m = mapDef(id), rows = Math.min(m.h, IMP.th), cols = Math.min(m.w, IMP.tw);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const k = IMP.cells[y * IMP.tw + x]; m.cells[y * m.w + x] = idxOf.has(k) ? idxOf.get(k) : 0; }
    S.map = id; closeModals(); mapCellsDirty(); setWS('maps');
  } else { closeModals(); mapCellsDirty(); setWS('tiles'); }
  toast(`${added} tiles nuevos${over ? ` · ${over} no cupieron (máx. 128)` : ''}`);
}

// ---------------- file ops ----------------
let downloads = null;
// ---- saves in the person's Claude account (only inside the Claude artifact viewer) ----
let cloud = null, cloudId = null, cloudChecked = false, cloudT = 0, cloudPrevKept = false;
if (window.claude && window.claude.use) Promise.all([window.claude.use('db'), window.claude.use('user')]).then(async ([db, user]) => {
  if (!db || !user) return; const id = await user.id(); if (!id) return; cloud = db; cloudId = id; cloudBoot();
}).catch(() => {});
const cloudDoc = (k) => cloud.collection('data/users/' + cloudId).doc(k);
async function gz(str) { const b = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let o = ''; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(o); }
async function gunz(b64) { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
async function cloudPut(k, name) { await cloudDoc(k).set({ name: String(name || '').slice(0, 40), t: Date.now(), z: await gz(snapshot()) }); }
async function cloudGet(k) { const sn = await cloudDoc(k).get(); if (!sn.exists) return null; const d = sn.data(); return { name: d.name, t: d.t, p: normalize(JSON.parse(await gunz(d.z))) }; }
async function cloudBoot() {
  try {
    const a = await cloudGet('autosave'); cloudChecked = true;
    let lt = 0; try { lt = +localStorage.getItem('4s.autosaveT') || 0; } catch (e) {}
    if (a && a.t > lt && !edited) { S.p = a.p; afterLoadQuiet(); if ($('#splash').classList.contains('open')) { $('#spCont').disabled = false; $('#spContInfo').textContent = S.p.title || ''; } }
    const c = $('#spCloud'); if (c) c.style.display = '';
  } catch (e) { cloudChecked = true; }
}
function afterLoadQuiet() { mapCellsDirty(); S.wave = -1; renderAll(); fitView(); }
function cloudAutosave() {
  if (!cloud || !cloudChecked) return;
  clearTimeout(cloudT); cloudT = setTimeout(async () => {
    try { if (!cloudPrevKept) { cloudPrevKept = true; const sn = await cloudDoc('autosave').get(); if (sn.exists) await cloudDoc('autosave_prev').set(sn.data()); } await cloudPut('autosave', S.p.title); } catch (e) {}
  }, 4000);
}
const slugOf = (t) => 'p_' + ((t || 'juego').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'juego');
async function cloudSave() {
  try { await cloudPut(slugOf(S.p.title), S.p.title); toast('Guardado en tu cuenta de Claude: ' + (S.p.title || 'juego') + '. Ábrelo desde cualquier dispositivo en «Mis proyectos».', 4000); return true; }
  catch (e) { toast('No pude guardar en tu cuenta. Usa «Exportar archivo».', 4000); return false; }
}
async function cloudList() {
  if (!cloud) { info('Mis proyectos', '<p class="hint">Los proyectos en tu cuenta de Claude están disponibles cuando abres 4Shade Studio dentro de la app de Claude. Aquí usa «Abrir proyecto…» con un archivo .4shade.json.</p>'); return; }
  info('Mis proyectos en Claude', '<p class="hint">Cargando…</p>');
  try {
    const q = await cloud.collection('data/users/' + cloudId).get();
    const rows = q.docs.map(d => ({ k: d.id, ...d.data() })).filter(r => r.z).sort((a, b) => b.t - a.t);
    const lbl = (r) => r.k === 'autosave' ? 'Copia automática más reciente' : r.k === 'autosave_prev' ? 'Copia automática anterior' : 'Guardado';
    $('#infoB').innerHTML = rows.length ? rows.map(r => `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #ffffff14"><div style="flex:1;text-align:left"><b>${esc(r.name || 'Sin título')}</b><br><small style="opacity:.7">${lbl(r)} · ${new Date(r.t).toLocaleString()}</small></div><button class="btn pri" style="width:auto" data-cloudopen="${esc(r.k)}">Abrir</button>${r.k.startsWith('p_') ? `<button class="btn" style="width:auto" data-clouddel="${esc(r.k)}">Borrar</button>` : ''}</div>`).join('')
      : '<p class="hint">Todavía no hay proyectos guardados en tu cuenta. Usa Archivo → Guardar proyecto.</p>';
  } catch (e) { $('#infoB').innerHTML = '<p class="hint">No pude leer tus proyectos. Revisa tu conexión e inténtalo otra vez.</p>'; }
}
document.addEventListener('click', async e => {
  const o = e.target.closest('[data-cloudopen]'); if (o) { try { const r = await cloudGet(o.dataset.cloudopen); if (r) { if (S.p) commit(); S.p = r.p; afterLoad(true); closeModals(); toast('Proyecto abierto: ' + (S.p.title || '')); } } catch (err) { toast('No pude abrir ese proyecto'); } return; }
  const d = e.target.closest('[data-clouddel]'); if (d) { if (!confirm('¿Borrar este proyecto de tu cuenta?')) return; try { await cloudDoc(d.dataset.clouddel).delete(); cloudList(); } catch (err) { toast('No pude borrarlo'); } }
});
if (window.claude && window.claude.use) window.claude.use('downloads').then(d => downloads = d).catch(() => {});
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipOne(name, data) { // minimal stored zip with one file
  const nm = new TextEncoder().encode(name), crc = crc32(data), n = data.length;
  const lh = new Uint8Array(30 + nm.length), dv = new DataView(lh.buffer);
  dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 10, true); dv.setUint32(14, crc, true); dv.setUint32(18, n, true); dv.setUint32(22, n, true); dv.setUint16(26, nm.length, true); lh.set(nm, 30);
  const ch = new Uint8Array(46 + nm.length), cv2 = new DataView(ch.buffer);
  cv2.setUint32(0, 0x02014b50, true); cv2.setUint16(4, 20, true); cv2.setUint16(6, 10, true); cv2.setUint32(16, crc, true); cv2.setUint32(20, n, true); cv2.setUint32(24, n, true); cv2.setUint16(28, nm.length, true); ch.set(nm, 46);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, 1, true); ev.setUint16(10, 1, true); ev.setUint32(12, ch.length, true); ev.setUint32(16, lh.length + n, true);
  const out = new Uint8Array(lh.length + n + ch.length + 22); out.set(lh, 0); out.set(data, lh.length); out.set(ch, lh.length + n); out.set(end, lh.length + n + ch.length); return out;
}
function anchorSave(name, bytes, mime) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
async function saveFile(name, bytes, mime) {
  if (downloads) {
    // the Claude viewer only saves common file types: a .gb travels inside a .zip
    let n2 = name, b2 = bytes;
    if (/\.gb$/.test(name)) { n2 = name.replace(/\.gb$/, '.zip'); b2 = zipOne(name, bytes); }
    try { await downloads.save({ filename: n2, data: new Blob([b2]) }); toast(n2 === name ? 'Guardado: ' + name : `Guardado ${n2} (dentro está ${name})`); }
    catch (e) { const c = e && e.code; toast(c === 'declined' ? 'Descarga cancelada' : c === 'rate_limited' ? 'Espera un momento y vuelve a intentar' : 'Este visor no permite descargar archivos'); }
    return;
  }
  try { anchorSave(name, bytes, mime); toast('Descargado: ' + name); } catch (e) { toast('Este visor no permite descargas'); }
}
const fname = () => (S.p.title || 'juego').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'juego';
function exportROM() { const rom = C.buildROM(ROM_TEMPLATE, S.p); saveFile(fname() + '.gb', rom, 'application/octet-stream'); }
// PC (Chrome/Edge): "Guardar como" opens the normal save window (folder + name); after that Ctrl S overwrites that same file.
// The version it replaces is kept as the one backup, inside the editor ("Abrir respaldo anterior").
let saveFH = null;
const fsOK = () => !downloads && typeof window.showSaveFilePicker === 'function';
const PICK = { types: [{ description: 'Proyecto 4Shade', accept: { 'application/json': ['.json'] } }], id: '4shade' };
async function fhWrite(bytes) {
  let ok = 'granted'; try { ok = await saveFH.queryPermission({ mode: 'readwrite' }); if (ok !== 'granted') ok = await saveFH.requestPermission({ mode: 'readwrite' }); } catch (e) {}
  if (ok !== 'granted') throw new Error('perm');
  try { const old = await (await saveFH.getFile()).text(); if (old) { localStorage.setItem('4s.savebak', old); localStorage.setItem('4s.savebakN', saveFH.name); localStorage.setItem('4s.savebakT', String(Date.now())); } } catch (e) {}
  const w = await saveFH.createWritable(); await w.write(bytes); await w.close();
}
async function exportProject(asNew) {
  const name = fname() + '.4shade.json', bytes = new TextEncoder().encode(JSON.stringify(S.p));
  if (!fsOK()) { saveFile(name, bytes, 'application/json'); setCurFile(name); return; }
  if (asNew || !saveFH) { try { saveFH = await window.showSaveFilePicker(Object.assign({ suggestedName: saveFH ? saveFH.name : name }, PICK)); } catch (e) { if (e && e.name === 'AbortError') toast('Guardado cancelado'); else saveFile(name, bytes, 'application/json'); return; } }
  try { await fhWrite(bytes); setCurFile(saveFH.name); toast('Guardado: ' + saveFH.name); } catch (e) { saveFH = null; toast('No se pudo escribir el archivo: elige dónde guardar otra vez', 4000); }
}
async function openProject() {
  if (!fsOK() || typeof window.showOpenFilePicker !== 'function') { $('#openFile').click(); return; }
  let h; try { [h] = await window.showOpenFilePicker(PICK); } catch (e) { return; }
  try { const p = JSON.parse(await (await h.getFile()).text()); if (!p.sprites || !(p.map || p.stages)) throw new Error('formato'); commit(); S.p = normalize(p); saveFH = h; setCurFile(h.name); afterLoad(true); closeModals(); toast('Proyecto abierto: ' + h.name); }
  catch (err) { toast('Ese archivo no es un proyecto de 4Shade Studio (.4shade.json)', 4000); }
}
function openBackup() {
  let t = null, n = '', w = 0; try { t = localStorage.getItem('4s.savebak'); n = localStorage.getItem('4s.savebakN') || ''; w = +localStorage.getItem('4s.savebakT') || 0; } catch (e) {}
  if (!t) { toast('Todavía no hay respaldo: se crea la segunda vez que guardas'); return; }
  try { const p = JSON.parse(t); commit(); S.p = normalize(p); saveFH = null; curFile = ''; afterLoad(true); closeModals(); toast('Respaldo abierto (' + n + (w ? ', ' + new Date(w).toLocaleString() : '') + '). Al guardar te pregunto dónde.', 5000); } catch (e) { toast('El respaldo está dañado'); }
}
function saveProject() { if (cloud) cloudSave(); else exportProject(); }
function restorePrev() {
  let t = null; try { t = localStorage.getItem('4s.autosave.prev') || localStorage.getItem('4s.autosave.unread'); } catch (e) {}
  if (!t) { if (cloud) { cloudList(); return; } toast('No hay una copia anterior en este navegador'); return; }
  try { const p = normalize(JSON.parse(t)); commit(); S.p = p; afterLoad(true); closeModals(); toast('Copia anterior recuperada: ' + (p.title || '')); } catch (e) { toast('No pude leer la copia anterior'); }
}
$('#openFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  try { const p = JSON.parse(await f.text()); if (!p.sprites || !(p.map || p.stages)) throw new Error('formato'); commit(); S.p = normalize(p); setCurFile(f.name); afterLoad(true); closeModals(); toast('Proyecto abierto'); }
  catch (err) { toast('Ese archivo no es un proyecto de 4Shade Studio (.4shade.json)', 4000); }
});
function normalize(p) { C.migrate(p); C.migrateSprites(p); const d = C.sampleProject(); for (const k of Object.keys(d)) if (p[k] === undefined) p[k] = d[k]; for (const k of Object.keys(d.settings)) if (p.settings[k] === undefined) p.settings[k] = d.settings[k]; return p; }
function afterLoad(fit) { mapCellsDirty(); S.wave = -1; if (S.ws === 'play') startEmu(); renderAll(); if (fit) fitView(); dirty(); }
function newProject(sample) { if (S.p) commit(); saveFH = null; curFile = ''; S.p = sample ? C.sampleProject() : emptyProject(); S.sprite = 'player'; S.frame = 0; S.tile = sample ? 3 : 1; S.brush = 1; afterLoad(true); closeModals(); }

// ---------------- actions ----------------
function act(a) {
  const s = S.ws === 'sprites' ? slot() : null;
  switch (a) {
    case 'new': newProject(false); break;
    case 'sample': newProject(true); break;
    case 'continue': closeModals(); try { const n = localStorage.getItem('4s.curFile') || ''; if (n) idbKV('fh').then(h => { if (h && h.name === n && !saveFH) saveFH = h; setCurFile(n); }); } catch (e) {} break;
    case 'open': openProject(); break;
    case 'save': saveProject(); break;
    case 'saveAs': if (cloud) cloudSave(); else exportProject(true); break;
    case 'openBak': openBackup(); break;
    case 'exportProj': exportProject(); break;
    case 'cloudList': cloudList(); break;
    case 'restorePrev': restorePrev(); break;
    case 'import': closeMenus(); openImport(); break;
    case 'export': exportROM(); break;
    case 'splash': openSplash(); break;
    case 'undo': undo(); break;
    case 'redo': redo(); break;
    case 'help': info('Atajos y controles', `<p><b>Pintar:</b> clic izquierdo · <b>borrar:</b> clic derecho · <b>1–4:</b> tono · <b>B E G I L R M T:</b> herramientas</p><p><b>Vista:</b> rueda para zoom (en mapas: rueda desplaza, Ctrl + rueda hace zoom) · botón central, Alt o Espacio + arrastrar para mover · <b>F:</b> encuadrar</p><p><b>Ctrl Z / Ctrl Y:</b> deshacer / rehacer · <b>Ctrl S:</b> guardar proyecto · <b>Ctrl E:</b> exportar .gb</p><p><b>Nivel:</b> arrastra enemigos desde abajo · Shift + arrastrar duplica · Supr quita</p><p><b>Probar:</b> flechas, Z (A), X (B), Enter (Start), Shift (Select). También mandos USB/Bluetooth.</p>`); break;
    case 'hw': info('Jugar en consola real', `<p>El archivo <b>.gb</b> exportado es una ROM MBC1 estándar (64 a 256 KB según los stages, con batería si activas el guardado), compatible con todos los emuladores y flashcarts.</p><p><b>Emulador:</b> ábrelo con mGBA, SameBoy, BGB, Emulicious, RetroArch (core Gambatte o mGBA) o Delta en iPhone.</p><p><b>Game Boy real:</b> copia el .gb a la microSD de un flashcart (EverDrive GB, EZ-Flash Jr., GB Operator, cartuchos flasheables con un programador). Funciona en Game Boy original, Pocket, Color y Advance.</p><p>El proyecto (.4shade.json) es aparte: guárdalo para seguir editando.</p>`); break;
    case 'copyAB': { const f = s.frames, j = (S.frame + 1) % f.length; if (j === S.frame) return; commit(); for (let i = 0; i < f[j].length; i++) f[j][i] = f[S.frame][i]; S.frame = j; pixelsChanged(); renderShelf(); renderHeader(); break; }
    case 'swapAB': { const f = s.frames, j = (S.frame + f.length - 1) % f.length; if (j === S.frame) return; commit(); const t = f[j].slice(); for (let i = 0; i < t.length; i++) { f[j][i] = f[S.frame][i]; f[S.frame][i] = t[i]; } S.frame = j; pixelsChanged(); renderShelf(); renderHeader(); break; }
    case 'addFrame': { const sl = slot(); if (!sl.max || sl.frames.length >= sl.max) return toast('Máximo ' + (sl.max || sl.frames.length) + ' cuadros (límite de memoria del Game Boy)'); commit(); sl.frames.push(sl.frames[S.frame].slice()); S.frame = sl.frames.length - 1; renderAll(); toast('Cuadro duplicado: modifícalo'); break; }
    case 'delFrame': { const sl = slot(); if (sl.frames.length < 2) return toast('Necesita al menos un cuadro'); commit(); sl.frames.splice(S.frame, 1); S.frame = Math.max(0, S.frame - 1); renderAll(); break; }
    case 'flipH': case 'flipV': case 'clearSpr': case 'rotTile': {
      commit(); const [px, w, h] = curPixels(), src = px.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = a === 'flipH' ? src[y * w + (w - 1 - x)] : a === 'flipV' ? src[(h - 1 - y) * w + x] : a === 'rotTile' ? src[(w - 1 - x) * w + y] : 0;
      pixelsChanged(); refreshThumbs(); break; }
    case 'dupTile': { const u = tileUsage(); let i = 1; while (i < 128 && (u[i] || TS()[i].some(v => v))) i++; if (i >= 128) return toast('No quedan tiles libres'); commit(); TS()[i] = TS()[S.tile].slice(); S.tile = i; mapCellsDirty(); renderAll(); toast('Copiado en tile ' + i); break; }
    case 'dupWave': { commit(); const w = { ...WV()[S.wave] }; wSet(w, undefined, Math.min(LATMAX(), wLat(w) + 20)); WV().push(w); S.wave = WV().length - 1; levelChanged(); break; }
    case 'mCopy': case 'mCut': case 'mDup': case 'mPaste': case 'mClear': case 'mNone': case 'mFlipH': case 'mFlipV': selAct(a); break;
    case 'addPart': { const b = ST().boss; b.parts = b.parts || []; if (b.parts.length >= C.MAX_PARTS) return; commit(); b.parts.push({ type: 0, art: b.parts.length % 3, hp: 8, dx: b.parts.length ? 28 : -12, dy: 8, points: 30 }); dirty(); renderProps(); draw(); break; }
    case 'delPart0': case 'delPart1': case 'delPart2': commit(); ST().boss.parts.splice(+a.slice(-1), 1); dirty(); renderProps(); draw(); break;
    case 'editPart0': case 'editPart1': case 'editPart2': S.sprite = 'bp' + (ST().boss.parts[+a.slice(-1)].art | 0); S.frame = 0; setWS('sprites'); break;
    case 'addEnemy': case 'dupEnemy': {
      const p = S.p, sp = p.sprites; if (p.enemies.length >= C.MAX_ETYPES) return; commit();
      const src = a === 'dupEnemy' && S.enemy >= 0 ? S.enemy : -1, z = () => new Array(256).fill(0);
      p.enemies.push(src >= 0 ? { ...p.enemies[src], name: (p.enemies[src].name + ' 2').slice(0, 14) } : { name: 'Enemigo ' + (p.enemies.length + 1), pattern: 0, speed: 1, hp: 1, shoot: 0, points: 10 });
      const ph = z(); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) ph[y * 16 + x] = (x === 3 || y === 3 || x === 12 || y === 12) ? 3 : 1; sp.enemies.push(src >= 0 ? sp.enemies[src].map(f => f.slice()) : [ph]);
      sp.speed[p.enemies.length] = src >= 0 ? C.spd(sp, 1 + src) : 16;
      S.enemy = p.enemies.length - 1; dirty(); if (S.ws !== 'enemies') setWS('enemies'); else renderAll();
      toast(src >= 0 ? 'Tipo duplicado' : 'Nuevo tipo creado. Dibuja su sprite con «Editar sprite».'); break;
    }
    case 'delEnemy': {
      const p = S.p, sp = p.sprites, t = S.enemy; if (t < 0 || p.enemies.length <= 1) return;
      const n = p.stages.reduce((acc, sg) => acc + sg.waves.filter(w => w.type === t).length + sg.hwaves.filter(w => w.type === t).length, 0);
      if (n && !confirm(`${p.enemies[t].name} está colocado ${n} ${n > 1 ? 'veces' : 'vez'} en tus stages. ¿Borrar el tipo y esos enemigos?`)) return;
      commit();
      p.stages.forEach(sg => ['waves', 'hwaves'].forEach(k => { sg[k] = sg[k].filter(w => w.type !== t); sg[k].forEach(w => { if (w.type > t) w.type--; }); }));
      p.enemies.splice(t, 1); sp.enemies.splice(t, 1); sp.speed.splice(1 + t, 1);
      if (S.stamp === t) S.stamp = -1; else if (S.stamp > t) S.stamp--;
      S.enemy = Math.min(t, p.enemies.length - 1); S.wave = -1; dirty(); renderAll(); toast('Tipo borrado'); break;
    }
    case 'delWave': commit(); WV().splice(S.wave, 1); S.wave = -1; levelChanged(); break;
    case 'clearWaves': commit(); WV().length = 0; S.wave = -1; levelChanged(); break;
    case 'centerWave': centerWave(); break; case 'spreadRow': spreadRow(); break;
    case 'mirrorWaves': commit(); WV().forEach(w => wSet(w, undefined, LATMAX() - wLat(w))); levelChanged(); break;
    case 'addStage': case 'addStageShared': if (S.p.stages.length >= C.MAX_STAGES) return toast('Máximo ' + C.MAX_STAGES + ' stages'); commit(); { const ns = C.newStage('STAGE ' + (S.p.stages.length + 1), ST().dir);
      if (a === 'addStage') { const z = (n) => new Array(n).fill(0); ns.tiles = Array.from({ length: 128 }, () => z(64)); ns.bossF = [z(1024)]; ns.bparts = (S.p.sprites.bparts || []).map(() => z(256)); ns.boss.parts = []; }
      S.p.stages.push(ns); } S.stage = S.p.stages.length - 1; S.wave = -1; mapCellsDirty(); setWS('maps'); S.map = 'level'; renderAll(); fitView(); toast(a === 'addStage' ? 'Stage nuevo en blanco: tileset, mapa y jefe propios, sin enemigos' : 'Stage nuevo con el tileset y el jefe compartidos'); break;
    case 'dupStage': commit(); S.p.stages.splice(S.stage + 1, 0, JSON.parse(JSON.stringify(ST()))); S.stage++; ST().name = (ST().name + ' B').slice(0, 16); mapCellsDirty(); renderAll(); break;
    case 'delStage': if (S.p.stages.length < 2) return; commit(); S.p.stages.splice(S.stage, 1); S.stage = Math.max(0, S.stage - 1); S.wave = -1; mapCellsDirty(); renderAll(); fitView(); break;
    case 'upStage': case 'downStage': { const j = S.stage + (a === 'upStage' ? -1 : 1); if (j < 0 || j >= S.p.stages.length) return; commit(); const t = S.p.stages[j]; S.p.stages[j] = ST(); S.p.stages[S.stage] = t; S.stage = j; renderAll(); break; }
    case 'testStage': testOnly = S.stage; setWS('play'); ensureAudio(); toast('Probando solo el stage ' + (S.stage + 1)); break;
    case 'testAll': testOnly = -1; startEmu(); break;
    case 'lyAdd': { const L = ST().layers || (ST().layers = []); if (L.length >= 4) return; commit(); L.push({ tile: S.tile | 0, w: 1, h: 1, speed: 2, drift: 0 }); dirty(); renderProps(); break; }
    case 'lyDel0': case 'lyDel1': case 'lyDel2': case 'lyDel3': commit(); ST().layers.splice(+a.slice(-1), 1); dirty(); renderProps(); break;
    case 'lyBrush0': case 'lyBrush1': case 'lyBrush2': case 'lyBrush3': commit(); ST().layers[+a.slice(-1)].tile = Math.min(127, S.ws === 'maps' ? S.brush : S.tile); dirty(); renderProps(); break;
    case 'addBand': { const b = ST().parallax.bands; if (b.length >= 4) return; commit(); b.push({ row: Math.min(17, (b[b.length - 1] || { row: 0 }).row + 3), speed: 4 }); renderProps(); draw(); break; }
    case 'delBand': commit(); ST().parallax.bands.pop(); renderProps(); draw(); break;
    case 'rotCW': case 'rotCCW': commit(); C.rotateSprites(S.p, a === 'rotCW'); renderAll(); if (S.ws === 'play') startEmu(); toast('Sprites girados 90°'); break;
    case 'addStory': { const sc = scr(); if (sc.story.length >= 4) return toast('Máximo 4 páginas'); commit(); sc.story.push(C.screenMap([[8, 'ESCRIBE AQUI'], [9, 'TU HISTORIA']], true)); S.map = 'story' + (sc.story.length - 1); setWS('maps'); break; }
    case 'delStory': { commit(); const sc = scr(); sc.story.splice(+S.map[5], 1); S.map = sc.story.length ? 'story0' : 'title'; mapCellsDirty(); renderAll(); fitView(); break; }
    case 'resetScreen': { commit(); scr()[S.map].map = C.defaultScreens()[S.map].map; mapCellsDirty(); renderAll(); break; }
    case 'editStageTiles': S.tsEdit = Math.min(S.stage, S.p.stages.length - 1); setWS('tiles'); break;
    case 'copyGenTiles': commit(); ST().tiles = S.p.bgTiles.map(t => t.slice()); mapCellsDirty(); dirty(); renderAll(); toast('Copiado el tileset general'); break;
    case 'heartReset': commit(); S.p.sprites.heart = C.defaultHeart(); dirty(); renderAll(); break;
    case 'clearSav': try { localStorage.removeItem(savKey()); } catch (e) {} if (S.ws === 'play') startEmu(); toast('Partida de prueba borrada'); break;
    case 'editSprite': S.sprite = S.enemy >= 0 ? 'e' + S.enemy : 'boss'; S.frame = 0; setWS('sprites'); break;
  }
  closeMenus();
}
function info(t, b) { $('#infoT').textContent = t; $('#infoB').innerHTML = b; closeMenus(); $('#info').classList.add('open'); }
function closeMenus() { $$('.menu.open').forEach(m => m.classList.remove('open')); }
function closeModals() { $$('.modal.open').forEach(m => m.classList.remove('open')); splashRun = false; }
let toastT = 0; function toast(m, ms = 2200) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }

// ---------------- event wiring ----------------
document.addEventListener('click', e => {
  const m = e.target.closest('.mb'); if (m) { const menu = m.parentElement, o = menu.classList.contains('open'); closeMenus(); if (!o) menu.classList.add('open'); return; }
  if (!e.target.closest('.menu')) closeMenus();
  const a = e.target.closest('[data-a]'); if (a) { act(a.dataset.a); return; }
  if (e.target.closest('[data-close]')) { closeModals(); return; }
  if (e.target.classList.contains('modal') && e.target.id !== 'imp') { closeModals(); return; }
  const t = e.target.closest('[data-ws]'); if (t) { setWS(t.dataset.ws); return; }
  const tl = e.target.closest('[data-tool]'); if (tl) { if (S.ws === 'maps') S.mapTool = tl.dataset.tool; else S.tool = tl.dataset.tool; renderTools(); renderProps(); return; }
  const sw = e.target.closest('[data-col]'); if (sw) { S.color = +sw.dataset.col; renderTools(); return; }
  const fr = e.target.closest('[data-frame]'); if (fr) { S.frame = +fr.dataset.frame; renderShelf(); renderHeader(); draw(); return; }
  const ti = e.target.closest('[data-tile]'); if (ti && ti.closest('#tileset')) { if (S.ws === 'maps') { S.brush = +ti.dataset.tile; if (S.mapTool === 'erase' || S.mapTool === 'pick') S.mapTool = 'pen'; renderTools(); } else { S.tile = +ti.dataset.tile; renderHeader(); renderProps(); draw(); } $$('#tileset canvas.on').forEach(c => c.classList.remove('on')); ti.classList.add('on'); return; }
  const ec = e.target.closest('[data-etype]'); if (ec && S.ws === 'level') { const t = +ec.dataset.etype; S.stamp = S.stamp === t ? -1 : t; $$('[data-etype]').forEach(c => c.classList.toggle('on', +c.dataset.etype === S.stamp)); if (S.stamp >= 0) toast('Toca el nivel para colocar ' + S.p.enemies[t].name); return; }
  const en = e.target.closest('[data-enemy]'); if (en) { S.enemy = +en.dataset.enemy; simReset(); renderAll(); return; }
  const os = e.target.closest('[data-osprite]'); if (os) { S.sprite = os.dataset.osprite; S.frame = 0; if (S.ws !== 'sprites') setWS('sprites'); else { renderAll(); fitView(); } return; }
  const om = e.target.closest('[data-omap]'); if (om) { S.map = om.dataset.omap; if (S.ws !== 'maps') setWS('maps'); else { renderAll(); fitView(); } return; }
  const ow = e.target.closest('[data-ows]'); if (ow) { setWS(ow.dataset.ows); return; }
  const ots = e.target.closest('[data-ots]'); if (ots) { S.tsEdit = +ots.dataset.ots; mapCellsDirty(); if (S.ws !== 'tiles') setWS('tiles'); else renderAll(); return; }
  const ost = e.target.closest('[data-ostage]'); if (ost) { S.stage = +ost.dataset.ostage; S.wave = -1; mapCellsDirty(); if (S.ws === 'maps') { S.map = 'level'; renderAll(); fitView(); } else if (S.ws !== 'level') setWS('level'); else { renderAll(); fitView(); } return; }
  const oe = e.target.closest('[data-oenemy]'); if (oe) { S.enemy = +oe.dataset.oenemy; simReset(); setWS('enemies'); return; }
  const fi = e.target.closest('[data-fi]'); if (fi) { const i = +fi.dataset.fi; if (IMP.tgt.startsWith('spr:')) { IMP.sel[i] = !IMP.sel[i]; fi.classList.toggle('on'); } return; }
  const h4 = e.target.closest('.sec>h4'); if (h4) { const s = h4.parentElement; s.classList.toggle('cl'); const id = s.dataset.sec; if (s.classList.contains('cl')) closedSecs.add(id); else closedSecs.delete(id); return; }
  if (e.target.id === 'zoomIn') zoomAt(1.25, V.w / 2, V.h / 2); if (e.target.id === 'zoomOut') zoomAt(0.8, V.w / 2, V.h / 2); if (e.target.id === 'zoomFit') fitView();
  if (e.target.id === 'emuReset') { ensureAudio(); startEmu(); }
  if (e.target.id === 'emuMute') { muted = !muted; if (!muted) ensureAudio(); renderHeader(); }
  if (e.target.id === 'playBtn') { ensureAudio(); setWS('play'); }
  if (e.target.id === 'expBtn') exportROM();
  if (e.target.id === 'sideBtn') $('#side').classList.toggle('mob');
});
document.addEventListener('dblclick', e => { const ti = e.target.closest('[data-tile]'); if (ti && S.ws === 'maps' && +ti.dataset.tile < 128) { S.tile = +ti.dataset.tile; setWS('tiles'); } });
// touch pad
document.addEventListener('pointerdown', e => { const p = e.target.closest('[data-pad]'); if (p && emu) { ensureAudio(); emu.setKey(+p.dataset.pad, 1); } });
document.addEventListener('pointerup', e => { const p = e.target.closest('[data-pad]'); if (p && emu) emu.setKey(+p.dataset.pad, 0); });
// properties
$('#props').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.type === 'range') { const sp = e.target.nextElementSibling; setProp(k, e.target.value, true); const row = renderPropsLabel(e.target); if (sp && row !== null) sp.textContent = row; } });
$('#props').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; setProp(k, e.target.value, e.target.type === 'range' ? 'done' : false); if (e.target.type === 'range') { commitRangeEnd(); } renderProps(); renderOutliner(); renderHeader(); renderStatus(); if (S.ws === 'level' || S.ws === 'enemies') renderShelf(); if (k === 'maph' || k === 'dir') fitView(); if (k === 'dir') { renderShelf(); toast(+e.target.value ? 'Modo horizontal. Si tu nave mira hacia arriba, usa «Girar sprites 90° ↻»' : 'Modo vertical'); } });
let rangeCommitted = false;
$('#props').addEventListener('pointerdown', e => { if (e.target.type === 'range') { commit(); rangeCommitted = true; } });
function commitRangeEnd() { rangeCommitted = false; }
function renderPropsLabel(inp) {
  const k = inp.dataset.k, v = +inp.value;
  const names = { espd: SPD, ebspeed: SPD, pspeed: ['Lenta', 'Normal', 'Rápida', 'Muy rápida'], scroll: ['Muy lento', 'Lento', 'Pausado', 'Normal', 'Ágil', 'Rápido', 'Muy rápido', 'Frenético'] }[k];
  if (names) return names[v - (+inp.min)];
  if (k === 'aspd') return v + ' cuadros/s';
  if (k === 'epts') return v + '0'; if (k === 'splashT') return v + ' cuadros'; if (k === 'wx') return v + ' px';
  return String(v);
}
$('#vphdr').addEventListener('change', e => {
  if (e.target.id === 'palSel') { setPal(e.target.value); mapCellsDirty(); renderAll(); }
  if (e.target.id === 'tgGrid') { S.grid = e.target.checked; draw(); }
  if (e.target.id === 'lsnap') { S.lsnap = +e.target.value; draw(); }
  if (e.target.id === 'lgrid') { S.lgrid = e.target.checked; draw(); }
  if (e.target.id === 'lguides') { S.lguides = e.target.checked; draw(); }
  if (e.target.id === 'tgOnion') { S.onion = e.target.checked; draw(); }
  if (e.target.id === 'mirSel') { S.mirror = +e.target.value; draw(); }
  if (e.target.id === 'tsSel') { S.tsEdit = +e.target.value; mapCellsDirty(); renderAll(); }
});
document.addEventListener('keydown', e => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range';
  if (S.ws === 'sound' && !typing && !(e.ctrlKey || e.metaKey || e.altKey) && sndKey(e)) return;
  if (S.ws === 'play' && KEYMAP[e.code] !== undefined && !typing) { e.preventDefault(); if (emu) emu.setKey(KEYMAP[e.code], 1); ensureAudio(); return; }
  if ((e.ctrlKey || e.metaKey)) {
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    else if (k === 's') { e.preventDefault(); saveProject(); } else if (k === 'o') { e.preventDefault(); openProject(); }
    else if (k === 'e') { e.preventDefault(); exportROM(); } else if (k === 'i') { e.preventDefault(); openImport(); }
    else if (S.ws === 'maps' && !typing && { c: 1, x: 1, v: 1, d: 1 }[k]) { e.preventDefault(); selAct({ c: 'mCopy', x: 'mCut', v: 'mPaste', d: 'mDup' }[k]); }
    return;
  }
  if (typing) return;
  if (e.code === 'Space') { spaceDown = true; cv.style.cursor = 'grab'; e.preventDefault(); return; }
  if (e.key === 'Escape') { if (S.ws === 'maps' && (mpaste || selNow())) { selAct('mNone'); return; } closeModals(); closeMenus(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.ws === 'maps' && selNow()) { selAct('mClear'); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.ws === 'level' && S.wave >= 0) { act('delWave'); return; }
  if (e.key === 'f' || e.key === 'F' || e.key === 'Home') { fitView(); return; }
  if (/^[1-4]$/.test(e.key) && (S.ws === 'sprites' || S.ws === 'tiles')) { S.color = +e.key - 1; renderTools(); return; }
  const tk = { b: 'pen', e: 'erase', g: 'fill', i: 'pick', l: 'line', r: 'rect', m: 'move', t: 'text', v: 'select', s: 'msel' }[e.key.toLowerCase()];
  if (tk && toolList().some(t => t[0] === tk)) { if (S.ws === 'maps') S.mapTool = tk; else S.tool = tk; renderTools(); renderProps(); }
});
document.addEventListener('keyup', e => {
  if (S.ws === 'play' && KEYMAP[e.code] !== undefined && emu) { emu.setKey(KEYMAP[e.code], 0); return; }
  if (e.code === 'Space') { spaceDown = false; cv.style.cursor = ''; }
});
// import dialog wiring
const drop = $('#drop');
drop.addEventListener('click', () => $('#impFile').click());
$('#impFile').addEventListener('change', e => { if (e.target.files.length) loadImportFiles(e.target.files); e.target.value = ''; });
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); loadImportFiles(e.dataTransfer.files); });
['impTarget', 'impSize', 'impTone'].forEach(id => $('#' + id).addEventListener('change', () => { if (IMP.imgs.length) analyzeImport(); }));
$('#impGo').addEventListener('click', doImport);
document.body.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
document.body.addEventListener('drop', e => { if (e.dataTransfer.files.length && !e.target.closest('#imp')) { e.preventDefault(); openImport(e.dataTransfer.files); } });
new ResizeObserver(() => { resize(); }).observe($('#vpwrap'));

// ---------------- splash ----------------
const SPLASH_ART = new Image(); SPLASH_ART.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACQCAIAAAAA1/fXAAATSUlEQVR4nO1dP24cOw+nF76AO7db+gIPsMsB3sJ4FwiQE6R3kyIIjGCLNOlekfYrfQNjDWy5AXyBNO8A6XyFr+AO9zckxdHMaNbj9fxgDGStRHFEUaKoP3NGyyXNOF0sJFRdX7rhFN5b+hw6E0x/VlyDn5/uyxJ8V/jr7/uyBM9ouayuL7e//vD/HObn+u7qy4/fGINpLK3q+vL7t09jcPlOwLpRtvYKa/Dz0/0s3SEoXoHnVGsk66t0sFwM/qv6XozhxNL7r++uVDFffvyeI3Mi8V9VvW6k/Ve1j3Mi4v5WpIs5JTXmxDDSdfvtiQPrVGr8dSMZKVVWUnCFgjhosMpMCUkjB+rXIbbojJFw0GCBagvcFUuk/ZXesgZPFjICKjWLu2iLBdWax0/VFQeZZ2NqbHAPLKLlCueAircWkmCvwdxLY69LXnuxGMOyPyaspfPqkWVxRssl28/8zMljZ8aCeZo0EDgUcoyqT9RUpbj8r0qfnAejFAOJWv4sTzMyMZajIyXFOD7mckY/jKAbyyUtl+t//5GnjbG/Vh+v5Wlj7K9d6U+HnxwOpxxffrFhxqSwaE/yvoEzC37irHL6OMyDBe6/9nmS6W1YLFVloLJdwn+WZhAT81CczsJaTNXNBWZotaVPKv3NBdXTU04mclVzkuen++2vP/xHtbwJ6l1iBFg6Wqw2TUE6Z9XH6+rmgtd95TesHcl8KPtE07uQqcv67mp1+8E691PzDsuDEoaNFxSks9j++sP+DWmMAvkX4084PSW66M3jw/PTvUhX4lHRpenIU4pDMVAtCcVb0EUPpLOori+Z0fXd1fruSvVvHK9e+4TT48gqXTSLlsUsVcnxh7wo1N0LgRvSHREUb0EvEvc00pOn6BxclakCbDGnmh6XaTnMyZTXULKj48m6eyWMge3uRVSNRwrhjeMtHds5p/KqeH7Tc/R3q65fMjfSJEyYt55eGckiktXth83jAz/VuLt5fJDaVEv3X378lu1sEo/SxQAaVvvhY/eiflWqiVKU/sYO2Nvdy8HREYz25OHE0ud7WP/6+z7VH7raRmYEdZMhtYJ0FkhR2pGK5OHK/emU0m8eH3KePEGieuSrvKmwKBa2AykxhTHonO9f9eaC+y5lW3K3TnWfIN3FSaZnoynnqfpzHODdfwMbykVBOo4vWgjZvWFxN/im0z8/3ctY2/p8Q+uhZ9XH60O7Tvh6qNmnnWR6tqc4MUvRhhkyA0ZvSXVzwZYR9p9YRJsgHLh8Crf2TIKb+Kz6eO2SVpVCpt84sfSukeVqMO8v3jw+sFVcJbxjtjFZ+gHi9kqeOF065zhtQOrMtHLKUHOacWLpFUR3Rboc/vLjXnKh2FCiA6VLCXXso8HzejBDjcEceQJj8GJ9d/X8dM9P/otjUoQwzZBnP/r5fKagpGhjlMdDShHHJ3nzHIxJPVMpJYBF4NOloMKL+K04kY2x3GTan63PfvRTnOfXpqKZ+UaczEq3qj3eOdKtmjNpecbSRce4jAg2vIjfijmwMdXNhXjqmVYR6famn+Lc0smkn/lGlMZ297K+u4pnrtumG9XCtRhcOqnw2frff8hrrZyC30GaqnhfG0zU88gcVlphhzdLH/kRPhXPKTq2REVfiJM3R3IZ3q8b7l4c4k3rGsHSdXNJ3qDcFFmFBRkrEcOSTmuG6fQy/XytzxR9LCXmOYdOwL/ttxRvSZ5d+7zWY/sXSFfZ/xbCpEsZ/86e//tfSg/U23LAbTjb2hOUopMfLkU/RYc8eQ/hX530TemxcHVYJ+6ru1w6rnngIqNacFwofbU6Qc0ZIdXtC/9UmiHhUvRTdIrz//x0j8NWdXPBzajx3L3wn4j2EDaJ95YBpLEQ6bai8xhM5iA6gdU+RHeL00/RKc6/6CX7toK+N2fcVR5QN5nymgUafM4s2jHGvgZYH8lXxby9w6Xop+gU578hoetLvAlD1aroKGpOSnIprMCb1ooFGo2SX5WNad5oeHX7YTz6qgKr68vPX3/KyV052ssqxU+O5I0f+NfPqRn8qo2srtQpY9IyhbDi0x2Meodl+YHSptP3b59k4AzmToLAzlqBhcUIZtv7MXgI8FXfJ7oKGMMp5As4XswoczaJO0DpBqlvZ3DC+Pz1pzi2MJyDIZW5KCIJNjeU0fE+ZRxoHjovcxyZjPwO0pmeiatyxkDkuDsCcTYWQuomIhqi1CY1APvrwScvYKkmcRqPBByJycjYdZZtdy+81wfH0VLmFWNEAU/K+FqZVfoxhJ3SY5bu568/bRa1uYcjXRlb6SIRnnljo+H4xjSpLCYlYKprn59cWWPLWGpZpGsVLrW5R8kYpSvyE4LBctb5cBm4gpymhbWv8d2LOLOKQ9oQgSTEjaWaFB5m2ceIQu9ecDBOSbd1elZAgwNZFtfg3r1CqS46kwEZj1nY4qOm5uhLoOVktoFygiHSpSIaTMbMs+H8UmxzcZ1H+UCCxfvkgFvEFvZdcwJc2sKjZnYXZsOnAdJd3121Spf4KsOA3RyoV9rU62j9hFFc6YVgEekqBycWETPv1q3ocWp7s7uukNJdd4PtucqsWLRe3NQLSHp3jWUIjjbPySkaXXUbbxVOkMmtGL12ezPVG4+U1POlW11fagF3ghyizUncWzs3sPUguEF7DOCSUb0WdJ9fdObdnwpWnIofW42o/erZQcDYJFG0ncQcI2gB/NMR5jmZRa9uk+l5yVmki2KOmzh20byjylVWNLWoKV2LpIClwWILkqlkVR/LpPoY/HGq+wjznFJFqyOmLaJtyozqfpjt7SCllS4a4dvdi7+axFY+XvRu2yMWs3l8UFuTegAXo9xfCXoe96MWI6Ff0Wj9xumV14ISoywRff/2KZbuGq6V4dHd0WDccbKBiyl4PsfbTZh7nIy7QCMl6NNioNTRnXsE2ClW5gRB1vO5w2vNhTOllHSrmwt0dirpqmmYkG34otWlMrjzgZpf3gh83La1ZjoZglrAin5d92cOJ3Luj3VjXd/kYlOKCGXJgUzlSN5Ad2XEtIkPGqwUFwMbONCwheORe/u+6VGzrxHbR10n36/o4u7EanV9GR9CtMtNB0uYFZqlvvuZGndd24rrR7J00ODPX3+6ky3y5umqGeJhVt6RdOQZ7dGgNr1Km3bmNsYwTu3Lb+TyKl+IEHSE+22zmJl7f7l1U6SrbllVT/uvArtjJI31uZ8kvn/75K4PMqx/UWlIMAimapt7UxEt20yOkbW+u0IZ2+mvTZ9ipasfONX9Tm3lkRIsofoGTi4F5cmijGX8Q96muqtVDaIHfx7MMuYwGq6tQlKvjRlbhRSPcJOSscuqGoaUjgb84+0t+aIVa0Zt8MB/V7cfkrsq13dX/Y7KvwcETW1/lhAWAVUWdehIzih3lS4H5FY2AuniIvSErvSPFXQ66tsKFlVKWnjiDTdk5VhYAZTuiowHLTbMYKBpsrr9sN39lMkCH1VKic2VbuxjsBMQcR67XE1Igxl2eJvm7h+BuHWJiI1YIvr+7ZOwfdgL7T1bpctjZav1ozJu60s6C2uwu9qfv/6PK4MqXsI5Hu/jrCSyjSPbGa2yivDE3ZuSdCDdHrxhd12+i3aFVGQExTucFWVpQzz2FFzBDKD8fVRLVDbTSAyfVUFD2p0HD2Fm3bwaTeLfwBiMM3eJ4YA4Sg8VCl9NOKaYxblIpo8RmyvzUG8ncxqhBmNmZnICdr0HKSHFa1nF9yO4RUidiuvK2js5MsOds0FZmS8ibsvJGVkIPhON+8j9Mz/1DRjur2yhMKmR+Nz++qPW8ixwbXjdvBxPNYgqcTNQK6wtPdFp0qp58QWjsZyS3iiK6zAEKj6SNkud5h/Ox/eSmzRsXtZjTJxqoHhxAIPX7NkiGUWD3V2lnbLbvgg3KrRSSKVJXcLSD8wk7nttXSGwbSs1BcL9AtKTreFrLAx2VWI3INLlf6eowQo5Eg3yqnG6lCpjE1Sb1/eR5gxgShfjs6auW6Om03BE80/fv31Cu2+KAsb3HyJdpFBWzK6xc9AhT5uDUuzKBIV2mW0o3799qn984NU/ITg5I0v6IjGa3BXorkjZX9Sxx1Z2X6MI73wRmU7Y5k1pcNX8HFMKrLKyC59zbeurDPtr8EgeRJ4sopPWfapcbmQA6bq7yrh1wqZYdZfjWifE6NjK9wMednjBemVjy45ds+x9yqgfxKTMXD6zS6Gtko7Pz3NAPGI5t/niplcRjLi03Cy2D8BT2+p14v0U7l23uJlkQmMwnrQk0qdp3YOKjbmB+a5KqiC7HKsodx34cSNip5VdZQPigdJ8ImLMS6Pk3XP864QELPah22ZdFzemVPs+LQV7YjOG2jOq0GglzePbqRmRzY4s6QRd+rDAmzYhAdOweYsaTf2hGvYhB5FBvassjciMj9xYOqkiunqkucOz3rTkPVnuOe7XDW8aF436afYWOPTV8mvKzWlj9I5lsefTd8hS03TAYxCWTzItzBaBDTSmIwOEayq+pctIV9kXiq7rS9ZT66wp33VKtPKTm8vaVjGfHIivdUcNDui0etMWsTiFm6CYY4bz+eEv38RiVnAk13a1vpBV86KYN1uKZcBqsKWDO5oPw0otZmbsLWlwD354M00nMSuhxuaYGndlqT+nmapCdUxag7e7l9Xth1ZvGrPX56McrxUWTjrlJSPm2CmWWnZ0Uhrp5vOGUzL02eEfJ5DFBrlfevvrT+o0tvWmdf4oh01ztLBw0imvUqD9wde8GXMAK938d3EvS6O83Uix60Ptoa/kw1gEmkGedF9Xd1Mtr6veU2qneMaERLnEsSfopLt6nbs+rMWRm9qrLBOejTiZby6qmwtfcWXLg7Hn+3yU47XCqnProfcYluPOsdM7eFLzXE+m7lJzOajI7oNt8zpT5PBdjMFuWAZmMv1tIFHUWvlgaT4/BA6Z4buR8CdXus9P9/sx2Gqw20u/7rMfJ5grFd54n+xTWJtPhHd94qfD3d1IOT7UeGeLtQzO1v/+E9RgUCOnJ+NRedjU+5DcbrnT8gauSSjRooy5RWoNzi8GMUs3U7qU/XW7flDS3Tw+nD3/97/W94/DiCF0plZWQR7EtkIjq6B0Vc8s3rQV74uWVtYvjCVhLQyh6Yalvjrlba394/AgnXP53UjejFx42GtwTi283XAOxuNB2VZldyMFussJ9hpMbW1wCmGstX46lwofgQfunNWBYPepVoQC32qsuxxuaPCM4mD1VbuRyF6eYjbp4c1GSrnt7Jyal9IiGho88SdjSK5UeDweGCzjbb0yb7tcka7k5eVOWfTkZLhegt4M0V37nDV4RKg1n2BDSLDHFqmpmJwrcsbSYMYUaGKuVHhsDY6XINUImnqiTsdai89Zg8cCqm90HDJPfXvjcHQlv72/rXAOxi7X3feDS3vqmuSC4YOr0uWsEzbhdHB4+JhlDeRBXYofb8e0yxhxuTmQvPvlQspriXGrQTpjhPuVxYjDY/AQQ9S3R7lxWL3XPAaPgpwBWCY5o3IyueOjJ4NYj3vvBeuKWcCvgLEtZ8Qs4LEQWPLH0V1G4+OUykFP3jg/Bmy5qWStzNg0rSYMWq0EXatbUCariGAjjq1t4aF3hai8kzhdWLAB9SClspRiZnX74fPXnzlHyG3RBSuks4CLzJiHIIcBNYVIZXG7qyIM8CUNgXR7D8BdZd8QsM2cP7GbcRwoWaREJjgIeJbiW0Rr53SOUUcwsoYQzMw7pKXmEM9kHpPZC1ZyymrF6xtZtj+RsnuYo51KjI1hm76T+doK3P/sbmDe/vqTyeFAZAl4eO9t5y3k3U6VY3fkMyMr5HIvFX8g0za7lKda0RFSzGe8Ap+6DMtevtGpei0z8emm0adJrmgp8QV0uSE/RaqTdFP0leUY00zRIa9mkX/5MqXc1qPOdvYwYF1m4hNsLQIu23soau70v7XEfJYyd5a3zj6TqwXZ/Dcuw2pqcNca7rpdflxXZavDXT1b0ak6imwrD+i00re3/5JZZug6/HV9qbEEnGnxDq/949APdibH9FHGeBeOJOjRUXd6qbHG4ExVw6PQY4i5FP0Una707XcoGZ16pk6FvvJq0nb38uXHb3WEeYL0U3Ry6NuOept9VXAnZly0aPDYczU7ogSdFc6h4wQBfYvUAhRjf71x9jDs8ra6PUxv9pPjEWwCF2e0XPYuacb0cU7e59htJP5kz9XYSPypK/23nn5S9XNGy6U92xQzFF+EOn9yeAisd2wgdBdtLwlzz7KlkPLhzcjBGLV3Rsul/YpHLEul64rFWbpDULwCz6n2fok7TcoQbyp/IpdqX6tcIUaJRpfpL50jbaSE7UFhVdUqgXuwmGSaJKO9mpxhg7Itq7q+jJcHZgwBqpnSOqXogd6fE4y1qsuNhTeef3FGQSwIRlzsNDCcaiBoabsH12cMAV+26NY86x52y/gvYq/B9gfuq/N74FmhiwP75NZfU4nPCU6YywCcGrHjX2cNniAa8+CcmW6MeZo0EGhMcYxrRWea0MQCFrmqS9Crmwv87jFeAeS2g+r6kj+DOcu4H8ZydFD6XmxM2li7Tuv6PGsaghFdlTkyRszp30T6ebnwxPF/es0pQ6hEOFYAAAAASUVORK5CYII=';
let splashRun = false;
function openSplash() {
  closeMenus(); $('#splash').classList.add('open'); splashRun = true;
  let t = 0; const sc = $('#splashCv'), x = sc.getContext('2d'), W = 400, H = 144;
  let ts = 0; try { ts = +localStorage.getItem('4s.autosaveT') || 0; } catch (e) {}
  $('#spCont').disabled = !S.p; $('#spContInfo').textContent = S.p ? (S.p.title || '') : '';
  const greens = PALS[pal].c.slice(), hex2 = (h, al) => `rgba(${[1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',')},${al})`;
  let art = SPLASH_ART; const recolor = () => { // the art in the current palette's 4 shades
    const c = document.createElement('canvas'); c.width = SPLASH_ART.width; c.height = SPLASH_ART.height; const q = c.getContext('2d'); q.drawImage(SPLASH_ART, 0, 0);
    const id = q.getImageData(0, 0, c.width, c.height), d = id.data, src = [[202, 220, 161], [132, 148, 74], [66, 90, 57], [0, 33, 33]], dst = greens.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
    for (let i = 0; i < d.length; i += 4) { let b = 0, bd = 1e9; for (let k = 0; k < 4; k++) { const e = (d[i] - src[k][0]) ** 2 + (d[i + 1] - src[k][1]) ** 2 + (d[i + 2] - src[k][2]) ** 2; if (e < bd) { bd = e; b = k; } } d[i] = dst[b][0]; d[i + 1] = dst[b][1]; d[i + 2] = dst[b][2]; }
    q.putImageData(id, 0, 0); art = c; };
  if (SPLASH_ART.complete) recolor(); else SPLASH_ART.addEventListener('load', recolor, { once: true });
  const stars = Array.from({ length: 50 }, (_, i) => [(i * 53) % 250, (i * 31) % H, 1 + (i % 3)]);
  const word = '4SHADE';
  const step = () => {
    if (!splashRun) return;
    t++;
    x.imageSmoothingEnabled = false;
    x.fillStyle = greens[3]; x.fillRect(0, 0, W, H);
    // the art slides in from the right, then sits on the right half
    const ax = 240 + Math.round(Math.max(0, 1 - t / 45) ** 3 * 160);
    if (art !== SPLASH_ART || art.complete) x.drawImage(art, ax, 0);
    const g = x.createLinearGradient(ax - 2, 0, ax + 46, 0); g.addColorStop(0, greens[3]); g.addColorStop(1, hex2(greens[3], 0)); x.fillStyle = g; x.fillRect(ax - 2, 0, 48, H);
    stars.forEach(s => { s[1] = (s[1] + s[2] * 0.4) % H; x.fillStyle = greens[s[2]]; x.fillRect(s[0], s[1] | 0, 1, s[2] > 2 ? 1 : 2); });
    // four shade bars sweeping in
    for (let i = 0; i < 4; i++) { const p = Math.min(1, Math.max(0, (t - i * 8) / 30)); const e = 1 - Math.pow(1 - p, 3); x.fillStyle = greens[i]; x.fillRect(14 + i * 12, 38 + (1 - e) * 110, 9, 66); }
    // logo text drop like an old boot screen
    const ly = Math.min(58, -16 + t * 1.6);
    x.font = '700 25px Silkscreen'; x.fillStyle = greens[0]; x.fillText(word, 70, ly + 18);
    x.font = '400 15px Silkscreen'; x.fillStyle = greens[1]; if (t > 50) x.fillText('STUDIO', 72, ly + 38);
    if (t > 70) { x.fillStyle = greens[1]; x.font = '400 9px Silkscreen'; x.fillText('GAME BOY GAME MAKER', 71, 118); }
    requestAnimationFrame(step);
  };
  document.fonts && document.fonts.ready.then(step) || step();
}

// ---------------- boot ----------------
function boot() {
  let saved = null; try { saved = localStorage.getItem('4s.autosave'); } catch (e) {}
  try { S.p = saved ? normalize(JSON.parse(saved)) : C.sampleProject(); }
  catch (e) { S.p = C.sampleProject(); bootBad = true; try { localStorage.setItem('4s.autosave.unread', saved); } catch (e2) {} bootBad = false; }
  let ws = null; try { ws = localStorage.getItem('4s.ws'); } catch (e) {}
  if (ws && WS.some(w => w.id === ws) && ws !== 'play') S.ws = ws;
  renderAll(); resize(); fitView();
  requestAnimationFrame(loop);
  openSplash();
}
// ---------------- sound workspace: tracker, instruments, SFX designer ----------------
const MU = window.GBMusic;
S.snd = { mode: 'song', song: 0, pos: 0, row: 0, ch: 0, col: 0, oct: 4, ins: 1, sfx: 0, step: 1, insEd: 1 };
const MUS = () => S.p.music;
const hexs = (v) => (v | 0).toString(16).toUpperCase();
function curSong() { const m = MUS(); if (!m.songs.length) return null; S.snd.song = Math.max(0, Math.min(S.snd.song, m.songs.length - 1)); return m.songs[S.snd.song]; }
function curPatIdx() { const s = curSong(); if (!s || !s.order.length) return -1; S.snd.pos = Math.max(0, Math.min(S.snd.pos, s.order.length - 1)); return s.order[S.snd.pos]; }
function curPat() { const i = curPatIdx(); return i >= 0 ? MUS().patterns[i] : null; }
function insOf(i) { return MUS().instruments[(i | 0) - 1]; }
const KEYNOTE = { KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11, Comma: 12, KeyL: 13, Period: 14,
  KeyQ: 12, Digit2: 13, KeyW: 14, Digit3: 15, KeyE: 16, KeyR: 17, Digit5: 18, KeyT: 19, Digit6: 20, KeyY: 21, Digit7: 22, KeyU: 23, KeyI: 24, Digit9: 25, KeyO: 26, Digit0: 27, KeyP: 28 };
const SFX_USE = ['Cada disparo de tu nave.', 'Al destruir un enemigo o cuando el escudo absorbe un golpe.', 'Cuando pierdes una vida o se destruye una pieza del jefe.', 'Cuando una bala golpea a un enemigo sin destruirlo.', 'Al recoger un power-up.', 'Al destruir al jefe.', 'Cuando aparece el jefe.', 'Al pulsar Start en el título.'];
const SWEEPS = [[0, 'Sin barrido'], [0x15, 'Sube rápido'], [0x25, 'Sube'], [0x45, 'Sube lento'], [0x1D, 'Baja rápido'], [0x2C, 'Baja'], [0x4C, 'Baja lento']];
const DUTYN = ['12,5% (fino)', '25% (brillante)', '50% (redondo)', '75% (nasal)'];
const LOOPN = (s) => [[255, 'Tocar una vez y parar'], ...s.order.map((_, i) => [i, i ? 'Repetir desde la posición ' + (i + 1) : 'Repetir desde el inicio'])];

function sndNewPattern() { const m = MUS(); if (m.patterns.length >= MU.MAX_PATS) { toast('Máximo 64 patrones'); return -1; } m.patterns.push({ rows: MU.blankPat() }); return m.patterns.length - 1; }
function sndAct(a, el) {
  const m = MUS(), s = curSong();
  switch (a) {
    case 'addSong': { if (m.songs.length >= MU.MAX_SONGS) return toast('Máximo 16 canciones'); commit(); const pi = sndNewPattern(); if (pi < 0) return; m.songs.push({ name: 'Canción ' + (m.songs.length + 1), tempo: 6, order: [pi], loop: 0 }); S.snd.song = m.songs.length - 1; S.snd.pos = 0; S.snd.mode = 'song'; break; }
    case 'delSong': { if (!s) return; commit(); const k = S.snd.song; m.songs.splice(k, 1);
      const fix = (v) => v === k ? -1 : v > k ? v - 1 : v; Object.keys(m.assign).forEach(q => m.assign[q] = fix(m.assign[q])); S.p.stages.forEach(st => st.music = fix(st.music === undefined ? -1 : st.music)); S.snd.song = Math.max(0, k - 1); break; }
    case 'dupSong': { if (!s || m.songs.length >= MU.MAX_SONGS) return; commit(); m.songs.push(JSON.parse(JSON.stringify(Object.assign({}, s, { name: (s.name + ' copia').slice(0, 20) })))); S.snd.song = m.songs.length - 1; break; }
    case 'ordNew': { if (!s) return; commit(); const pi = sndNewPattern(); if (pi < 0) return; s.order.splice(S.snd.pos + 1, 0, pi); S.snd.pos++; break; }
    case 'ordDup': { if (!s) return; const P = curPat(); if (!P) return; commit(); const pi = sndNewPattern(); if (pi < 0) return; m.patterns[pi] = JSON.parse(JSON.stringify(P)); s.order.splice(S.snd.pos + 1, 0, pi); S.snd.pos++; break; }
    case 'ordRep': { if (!s || s.order.length >= 64) return; commit(); s.order.splice(S.snd.pos + 1, 0, s.order[S.snd.pos]); S.snd.pos++; break; }
    case 'ordDel': { if (!s || s.order.length <= 1) return toast('Una canción necesita al menos un patrón'); commit(); s.order.splice(S.snd.pos, 1); if (s.loop !== 255 && s.loop >= s.order.length) s.loop = 0; S.snd.pos = Math.max(0, S.snd.pos - 1); break; }
    case 'ordL': case 'ordR': { if (!s) return; const i = S.snd.pos, j = i + (a === 'ordL' ? -1 : 1); if (j < 0 || j >= s.order.length) return; commit(); [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; S.snd.pos = j; break; }
    case 'patClear': { const P = curPat(); if (!P) return; commit(); P.rows = MU.blankPat(); break; }
    case 'chClear': { const P = curPat(); if (!P) return; commit(); for (let r = 0; r < 32; r++) P.rows[r * 4 + S.snd.ch] = [0, 0, 0, 0]; break; }
    case 'patUp': case 'patDown': { const P = curPat(); if (!P) return; commit(); const d = a === 'patUp' ? 1 : -1; P.rows.forEach((c, i) => { if ((i & 3) === S.snd.ch && c[0] && c[0] !== 0x7F) { const lim = (i & 3) === 3 ? 63 : 72; c[0] = Math.max(1, Math.min(lim, c[0] + ((i & 3) === 3 ? -d : d))); } }); break; }
    case 'playSong': sndPlay('song'); return;
    case 'playFrom': sndPlay('from'); return;
    case 'playPat': sndPlay('pat'); return;
    case 'stop': sndStop(); return;
    case 'noteOff': sndEnter(0x7F); return;
    case 'clearCell': sndClear(); return;
    case 'octDn': S.snd.oct = Math.max(2, S.snd.oct - 1); renderShelf(); renderHeader(); return;
    case 'octUp': S.snd.oct = Math.min(6, S.snd.oct + 1); renderShelf(); renderHeader(); return;
    case 'playSfx': sndPlay('sfx'); return;
    case 'insTry': { const I = insOf(S.snd.insEd); const ch = I.type === 2 ? 3 : I.type === 1 ? 2 : 0; sndPreviewNote(ch, ch === 3 ? 20 : MU.note('C' + S.snd.oct), S.snd.insEd); return; }
    case 'insReset': { commit(); const d = MU.defaultInstruments()[S.snd.insEd - 1]; if (d) Object.assign(insOf(S.snd.insEd), d); break; }
    case 'waveShape': { commit(); const I = insOf(S.snd.insEd); m.waves[I.wave | 0] = MU.waveShapes[el.dataset.shape].slice(); break; }
    case 'sfxTpl': { commit(); m.sfx[S.snd.sfx] = sfxTemplate(el.dataset.tpl); sndPlay('sfx'); break; }
    case 'sfxReset': { commit(); m.sfx[S.snd.sfx] = MU.defaultSfx()[S.snd.sfx]; break; }
    default: return;
  }
  dirty(); renderAll();
}
function sfxTemplate(t) {
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), P = (len, note, vol, step, duty = 2, sweep = 0) => ({ len, note, vol, step, dir: 0, duty, sweep }), N = (len, note, vol, step) => ({ len, note, vol, step, dir: 0 });
  switch (t) {
    case 'laser': { const n = ri(56, 66); return { ch: 0, steps: [P(2, n, 11, 1, ri(1, 2), 0x1D), P(2, n - 5, 8, 1, 2, 0x1D), P(2, n - 10, 5, 1, 2, 0)] }; }
    case 'boom': return { ch: 3, steps: [N(3, ri(18, 24), 15, 3), N(8, ri(36, 42), 13, 4), N(14, ri(50, 56), 9, 6)] };
    case 'coin': { const n = ri(56, 62); return { ch: 0, steps: [P(4, n, 11, 0, 1), P(10, n + 5, 11, 3, 1)] }; }
    case 'hit': return { ch: 3, steps: [N(2, ri(8, 14), 14, 1), N(4, ri(26, 32), 9, 2)] };
    case 'jump': { const n = ri(36, 44); return { ch: 0, steps: [P(3, n, 11, 0, 2, 0x15), P(3, n + 4, 10, 0, 2, 0x15), P(6, n + 7, 9, 2, 2, 0)] }; }
    case 'power': { const n = ri(44, 52); return { ch: 0, steps: [0, 4, 7, 12, 16].map((d, i) => P(i < 4 ? 3 : 10, n + d, 12, i < 4 ? 0 : 3, 2)) }; }
    case 'alarm': { const n = ri(40, 46); return { ch: 0, steps: [P(6, n, 12, 0, 1), P(6, n + 5, 12, 0, 1), P(6, n, 12, 0, 1), P(6, n + 5, 12, 0, 1), P(12, n, 12, 4, 1)] }; }
    default: { const noise = R() < 0.35, n = ri(2, 6); return { ch: noise ? 3 : 0, steps: Array.from({ length: n }, () => noise ? N(ri(1, 8), ri(4, 60), ri(6, 15), ri(0, 5)) : P(ri(1, 6), ri(24, 70), ri(6, 15), ri(0, 5), ri(0, 3), SWEEPS[ri(0, SWEEPS.length - 1)][0])) }; }
  }
}
// ---- note entry ----
function sndMove(dr, dc) {
  const q = S.snd;
  if (dr) { q.row = (q.row + dr + 32) % 32; }
  if (dc) { let idx = q.ch * 4 + q.col + dc; idx = (idx + 16) % 16; q.ch = idx >> 2; q.col = idx & 3; }
  sndPaintCursor();
}
function sndEnter(n) {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (n === 0x7F) { c[0] = 0x7F; c[1] = 0; }
  else {
    let note = n, ins = q.ins;
    if (q.ch === 3) { note = MU.noiseFromNote(n); if (!insOf(ins) || insOf(ins).type !== 2) { const k = MUS().instruments.findIndex(I => I.type === 2); ins = k >= 0 ? k + 1 : ins; } }
    else if (q.ch === 2) { if (!insOf(ins) || insOf(ins).type !== 1) { const k = MUS().instruments.findIndex(I => I.type === 1); ins = k >= 0 ? k + 1 : ins; } }
    else if (insOf(ins) && insOf(ins).type !== 0) { const k = MUS().instruments.findIndex(I => I.type === 0); ins = k >= 0 ? k + 1 : ins; }
    c[0] = note; c[1] = ins;
    if (!sndPlaying()) sndPreviewNote(q.ch, note, ins);
  }
  q.row = (q.row + q.step) % 32; dirty(); sndRenderView();
}
function sndClear() {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (q.col === 0) { c[0] = 0; c[1] = 0; } else if (q.col === 1) c[1] = 0; else { c[2] = 0; c[3] = 0; }
  q.row = (q.row + q.step) % 32; dirty(); sndRenderView();
}
function sndHex(d) {
  const P = curPat(); if (!P) return; const q = S.snd; commit();
  const c = P.rows[q.row * 4 + q.ch];
  if (q.col === 1) { c[1] = d; if (d && insOf(d)) q.ins = d; }
  else if (q.col === 2) c[2] = d;
  else if (q.col === 3) c[3] = ((c[3] << 4) | d) & 0xFF;
  if (q.col !== 3) q.row = (q.row + q.step) % 32;
  dirty(); sndRenderView();
}
function sndKey(e) {
  const q = S.snd;
  if (e.code === 'Space') { e.preventDefault(); if (sndPlaying()) sndStop(); else sndPlay(q.mode === 'sfx' ? 'sfx' : 'pat'); return true; }
  if (q.mode !== 'song') return false;
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (mv) { e.preventDefault(); sndMove(mv[0], mv[1]); return true; }
  if (e.key === 'Tab') { e.preventDefault(); q.ch = (q.ch + (e.shiftKey ? 3 : 1)) % 4; q.col = 0; sndPaintCursor(); return true; }
  if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); const s = curSong(); if (s) { q.pos = Math.max(0, Math.min(s.order.length - 1, q.pos + (e.key === 'PageUp' ? -1 : 1))); renderAll(); } return true; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sndClear(); return true; }
  if (e.key === '+' || e.code === 'NumpadAdd') { sndAct('octUp'); return true; }
  if (e.key === '-' || e.code === 'NumpadSubtract') { sndAct('octDn'); return true; }
  if (q.col === 0) {
    if (e.code === 'Digit1' || e.code === 'Backquote') { e.preventDefault(); sndEnter(0x7F); return true; }
    const k = KEYNOTE[e.code]; if (k !== undefined) { e.preventDefault(); const n = (q.oct - 2) * 12 + k + 1; if (n >= 1 && n <= 72) sndEnter(n); return true; }
  } else if (/^[0-9a-fA-F]$/.test(e.key)) { e.preventDefault(); sndHex(parseInt(e.key, 16)); return true; }
  return false;
}
// ---- views ----
function sndTrackerHTML() {
  const s = curSong(), P = curPat();
  if (!s || !P) return `<div class="hint" style="padding:20px">No hay canciones. Crea una con «+ Nueva canción» en la lista de la izquierda.</div>`;
  const q = S.snd;
  let h = `<div class="trk"><div class="trow th"><span class="rn">#</span>${MU.CH_NAMES.map((n, c) => `<span class="tc${q.ch === c ? ' chon' : ''}" data-tch="${c}">${n}</span>`).join('')}</div>`;
  for (let r = 0; r < 32; r++) {
    h += `<div class="trow${r % 8 === 0 ? ' bar' : r % 4 === 0 ? ' beat' : ''}" data-tr="${r}"><span class="rn">${String(r).padStart(2, '0')}</span>`;
    for (let c = 0; c < 4; c++) {
      const x = P.rows[r * 4 + c];
      h += `<span class="tc"><i data-tq="${r},${c},0" class="tn${x[0] === 0x7F ? ' off' : x[0] ? ' on' : ''}">${MU.noteName(x[0], c)}</i><i data-tq="${r},${c},1" class="ti">${x[1] ? hexs(x[1]) : '·'}</i><i data-tq="${r},${c},2" class="tf">${x[2] ? hexs(x[2]) : '·'}</i><i data-tq="${r},${c},3" class="tp">${x[2] || x[3] ? hexs(x[3]).padStart(2, '0') : '··'}</i></span>`;
    }
    h += '</div>';
  }
  return h + '</div>';
}
function sndSfxHTML() {
  const x = MUS().sfx[S.snd.sfx];
  return `<div class="sfxv"><div class="sfxh"><b>${MU.SFX_NAMES[S.snd.sfx]}</b><span>${SFX_USE[S.snd.sfx]}</span></div>
    <div class="gl">Tono ${x.ch === 3 ? '(ruido: arriba = más agudo)' : ''}</div><canvas class="sg" data-g="note" width="512" height="150"></canvas>
    <div class="gl">Volumen</div><canvas class="sg" data-g="vol" width="512" height="90"></canvas>
    <div class="gl">Duración de cada paso</div><canvas class="sg" data-g="len" width="512" height="70"></canvas>
    <div class="hint">Cada columna es un paso del efecto (hasta 16). Arrastra el dedo o el ratón sobre las barras para dibujarlas. Las columnas grises están apagadas: sube «Pasos» a la derecha para usarlas. Un cuadro = 1/60 de segundo.</div></div>`;
}
const SG = { note: [1, 72], vol: [0, 15], len: [1, 20] };
function sndDrawGraphs() {
  const x = MUS().sfx[S.snd.sfx]; if (!x) return;
  $$('#sndview canvas.sg').forEach(cn => {
    const g = cn.dataset.g, c2 = cn.getContext('2d'), W = cn.width, H = cn.height, cw = W / 16, [lo, hi0] = SG[g], hi = g === 'note' && x.ch === 3 ? 63 : hi0;
    c2.fillStyle = TC('#1b1b1b'); c2.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      const st = x.steps[i]; c2.fillStyle = i % 2 ? '#222' : '#262626'; c2.fillRect(i * cw, 0, cw, H);
      if (!st) { c2.fillStyle = TC('#2e2e2e'); c2.fillRect(i * cw + 2, H - 4, cw - 4, 2); continue; }
      let v = g === 'note' ? st.note : st[g]; if (g === 'note' && x.ch === 3) v = 64 - v;
      const f = Math.max(0, Math.min(1, (v - lo) / (hi - lo))), bh = Math.max(3, f * (H - 6));
      c2.fillStyle = g === 'note' ? '#f08a24' : g === 'vol' ? '#6cc3ff' : '#9ad07a'; c2.fillRect(i * cw + 3, H - bh, cw - 6, bh);
      c2.fillStyle = '#ddd'; c2.font = '11px sans-serif'; c2.textAlign = 'center';
      c2.fillText(g === 'note' ? (x.ch === 3 ? st.note : MU.noteName(st.note, 0)) : String(st[g]), i * cw + cw / 2, 12);
    }
  });
}
let sgDrag = null;
function sgPoint(e) {
  const cn = sgDrag; if (!cn) return; const x = MUS().sfx[S.snd.sfx]; const r = cn.getBoundingClientRect();
  const i = Math.floor((e.clientX - r.left) / r.width * 16), fy = 1 - (e.clientY - r.top) / r.height; if (i < 0 || i >= 16) return;
  const st = x.steps[i]; if (!st) return; const g = cn.dataset.g, [lo, hi0] = SG[g], hi = g === 'note' && x.ch === 3 ? 63 : hi0;
  let v = Math.round(lo + Math.max(0, Math.min(1, fy)) * (hi - lo));
  if (g === 'note') st.note = x.ch === 3 ? Math.max(1, Math.min(63, 64 - v)) : v; else st[g] = v;
  sndDrawGraphs();
}
function sndRenderView() {
  let el = $('#sndview');
  if (S.ws !== 'sound') { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'sndview'; $('#vpwrap').appendChild(el); sndWire(el); }
  el.style.display = '';
  const st = el.scrollTop;
  el.innerHTML = S.snd.mode === 'sfx' ? sndSfxHTML() : sndTrackerHTML();
  el.scrollTop = st;
  if (S.snd.mode === 'sfx') sndDrawGraphs(); else sndPaintCursor();
}
function sndPaintCursor() {
  const el = $('#sndview'); if (!el) return; const q = S.snd;
  $$('.cur, .crow', el).forEach(n => n.classList.remove('cur', 'crow'));
  const r = el.querySelector(`[data-tr="${q.row}"]`); if (r) r.classList.add('crow');
  const c = el.querySelector(`[data-tq="${q.row},${q.ch},${q.col}"]`); if (c) { c.classList.add('cur'); const rr = c.getBoundingClientRect(), er = el.getBoundingClientRect(); if (rr.top < er.top + 24 || rr.bottom > er.bottom) c.scrollIntoView({ block: 'nearest' }); }
  $$('[data-tch]', el).forEach(n => n.classList.toggle('chon', +n.dataset.tch === q.ch));
}
function sndWire(el) {
  el.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-tq]'); if (t) { const [r, c, k] = t.dataset.tq.split(',').map(Number); Object.assign(S.snd, { row: r, ch: c, col: k }); sndPaintCursor(); return; }
    const h = e.target.closest('[data-tch]'); if (h) { S.snd.ch = +h.dataset.tch; S.snd.col = 0; sndPaintCursor(); return; }
    const g = e.target.closest('canvas.sg'); if (g) { commit(); sgDrag = g; g.setPointerCapture(e.pointerId); sgPoint(e); e.preventDefault(); }
  });
  el.addEventListener('pointermove', e => { if (sgDrag) sgPoint(e); });
  el.addEventListener('pointerup', () => { if (sgDrag) { sgDrag = null; dirty(); renderProps(); } });
}
// ---- header / shelf / outliner / props ----
function sndHeader() {
  const s = curSong(), q = S.snd, pl = sndPlaying();
  if (q.mode === 'sfx') return `<span class="t">Efecto: ${esc(MU.SFX_NAMES[q.sfx])}</span><span class="m">${MUS().sfx[q.sfx].steps.length} pasos · ${MUS().sfx[q.sfx].ch === 3 ? 'canal de ruido' : 'canal de pulso'}</span><span class="sp"></span><button class="btn pri" data-sa="playSfx">▶ Escuchar</button><button class="btn" data-sa="stop">■ Parar</button>`;
  if (!s) return `<span class="t">Sonido</span><span class="m">sin canciones</span><span class="sp"></span>`;
  return `<span class="t">${esc(s.name)}</span><span class="m">posición ${q.pos + 1} de ${s.order.length} · patrón ${String(curPatIdx()).padStart(2, '0')} · fila ${String(q.row).padStart(2, '0')}</span><span class="sp"></span>`
    + `<button class="btn ${pl === 'song' ? 'ac' : 'pri'}" data-sa="playSong" title="Toca la canción desde el principio">▶ Canción</button><button class="btn" data-sa="playFrom" title="Toca desde la posición actual">▶ Desde aquí</button><button class="btn" data-sa="playPat" title="Repite solo este patrón (barra espaciadora)">⟳ Patrón</button><button class="btn" data-sa="stop">■ Parar</button>`
    + `<select class="btn" data-sk="step" title="Cuántas filas baja el cursor después de escribir">${[0, 1, 2, 4].map(v => `<option value="${v}" ${q.step === v ? 'selected' : ''}>Avance ${v}</option>`).join('')}</select>`;
}
function sndShelf(hd, b) {
  const q = S.snd;
  if (q.mode === 'sfx') {
    hd.innerHTML = '<span class="t">Plantillas</span><span class="m">Empieza con una y ajústala dibujando las barras · cada clic genera una variación</span>';
    b.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;max-width:900px">${[['laser', 'Láser'], ['boom', 'Explosión'], ['coin', 'Moneda'], ['hit', 'Golpe'], ['jump', 'Salto'], ['power', 'Power-up'], ['alarm', 'Alarma'], ['rand', '🎲 Aleatorio']].map(([k, n]) => `<button class="btn" data-sa="sfxTpl" data-tpl="${k}">${n}</button>`).join('')}<button class="btn" data-sa="sfxReset">Restaurar original</button></div>`;
    return;
  }
  const ins = MUS().instruments;
  hd.innerHTML = `<span class="t">Teclado</span><span class="m">Toca para escribir la nota en el cursor · en el teclado físico: Z S X D C V… (octava baja) y Q 2 W 3 E… (alta) · 1 = nota off · Espacio = tocar/parar</span>`;
  const keys = []; for (let k = 0; k < 25; k++) { const n = (q.oct - 2) * 12 + k + 1; if (n > 72) break; keys.push({ k, n, black: [1, 3, 6, 8, 10].includes(k % 12) }); }
  let wx = 0; const kw = 34, white = keys.filter(x => !x.black);
  const piano = `<div class="piano" style="width:${white.length * kw}px">` + keys.map(x => { let h; if (x.black) h = `<button class="pk bk" data-pn="${x.n}" style="left:${wx * kw - 11}px"></button>`; else { h = `<button class="pk wk" data-pn="${x.n}" style="left:${wx * kw}px"><span>${x.k % 12 === 0 ? MU.noteName(x.n, 0).replace('-', '') : ''}</span></button>`; wx++; } return h; }).join('') + '</div>';
  b.innerHTML = `<div style="display:flex;gap:10px;align-items:flex-start"><div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-sa="octUp">Octava +</button><div style="text-align:center;font-weight:700">Oct ${q.oct}</div><button class="btn" data-sa="octDn">Octava −</button></div>${piano}
    <div style="display:flex;flex-direction:column;gap:4px"><button class="btn" data-sa="noteOff">Nota off ===</button><button class="btn" data-sa="clearCell">Borrar</button></div>
    <div class="inschips">${ins.map((I, i) => `<button class="btn ${q.ins === i + 1 ? 'ac' : ''}" data-sins="${i + 1}" title="${['Pulso', 'Onda', 'Ruido'][I.type]}">${hexs(i + 1)} · ${esc(I.name)}</button>`).join('')}</div></div>`;
}
function sndOutliner(it, on) {
  const m = MUS();
  it.push(`<div class="ol g">Canciones · ${m.songs.length}/16</div>`);
  m.songs.forEach((s, i) => it.push(`<div class="ol ${on(S.snd.mode === 'song' && S.snd.song === i)}" data-osong="${i}"><span class="ic">♪</span>${esc(s.name)}${sndUses(i)}</div>`));
  if (m.songs.length < 16) it.push(`<div class="ol" data-sa="addSong"><span class="ic">+</span>Nueva canción</div>`);
  it.push(`<div class="ol g">Efectos de sonido</div>`);
  MU.SFX_NAMES.forEach((n, i) => it.push(`<div class="ol ${on(S.snd.mode === 'sfx' && S.snd.sfx === i)}" data-osfx="${i}"><span class="ic">✶</span>${n}</div>`));
}
function sndUses(i) { const A = MUS().assign, u = []; if (A.title === i) u.push('título'); S.p.stages.forEach((st, k) => { if (st.music === i) u.push('stage ' + (k + 1)); }); if (A.boss === i) u.push('jefe'); if (A.gameover === i) u.push('game over'); if (A.win === i) u.push('victoria'); return u.length ? `<small style="color:var(--tx2);margin-left:4px">· ${u.join(', ')}</small>` : ''; }
function sndSel(label, key, opts, val) { return `<div class="row"><label>${label}</label><select data-sk="${key}">${opts.map(([v, t]) => `<option value="${v}" ${+val === +v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; }
function sndRange(label, key, min, max, val, txt) { return `<div class="row"><label>${label}</label><div class="rv"><input type="range" data-sk="${key}" min="${min}" max="${max}" value="${val}"><span>${txt}</span></div></div>`; }
function sndProps() {
  const m = MUS(), q = S.snd; let h = '';
  const useBytes = (() => { try { MU.serialize(S.p); return MU.lastUse; } catch (e) { return { bytes: 0, max: 1 }; } })();
  if (q.mode === 'sfx') {
    const x = m.sfx[q.sfx], p0 = x.steps[0] || {};
    h += sec('Efecto de sonido', sndSel('Canal', 'xch', [[0, 'Pulso (tonos, láser, monedas)'], [3, 'Ruido (explosiones, golpes)']], x.ch === 3 ? 3 : 0)
      + sndRange('Pasos', 'xn', 1, 16, x.steps.length, x.steps.length)
      + (x.ch === 3 ? sndSel('Tipo de ruido', 'xn7', [[0, 'Normal (soplido)'], [1, 'Metálico (zumbido)']], p0.noise7 ? 1 : 0) : sndSel('Timbre', 'xduty', DUTYN.map((t, i) => [i, t]), p0.duty | 0) + sndSel('Barrido de tono', 'xsweep', SWEEPS, SWEEPS.some(s => s[0] === (p0.sweep | 0)) ? p0.sweep | 0 : 0))
      + sndRange('Se apaga en', 'xstep', 0, 7, p0.step | 0, (p0.step | 0) ? String(p0.step | 0) : 'Sostenido')
      + `<div class="bgrid"><button class="btn pri" data-sa="playSfx">▶ Escuchar</button></div><div class="hint">${SFX_USE[q.sfx]} Los efectos usan el canal Pulso 1 o el de Ruido; mientras suenan, la música de ese canal se calla un instante y luego vuelve sola.</div>`);
    h += sec('Memoria de sonido', `<div class="hint">${useBytes.bytes} de ${useBytes.max} bytes usados (música y efectos comparten un banco de 16 KB del cartucho).</div>`);
  } else {
    const s = curSong();
    if (s) {
      const bpm = Math.round(3600 / (s.tempo * 4));
      h += sec('Canción', `<div class="row"><label>Nombre</label><input type="text" data-sk="sname" maxlength="20" value="${esc(s.name)}"></div>`
        + sndRange('Velocidad', 'stempo', 2, 15, 17 - s.tempo, `${bpm} BPM`)
        + sndSel('Al terminar', 'sloop', LOOPN(s), s.loop === 255 ? 255 : s.loop | 0)
        + `<div class="bgrid"><button class="btn" data-sa="dupSong">Duplicar canción</button><button class="btn" data-sa="delSong">Borrar canción</button></div><div class="hint">Cada fila dura ${s.tempo} cuadros (1/60 s). Un compás son 8 filas. Las canciones de game over y victoria suelen tocarse una vez; las de stage, repetirse.</div>`);
      h += sec('Orden de patrones', `<div class="ordl">${s.order.map((pi, i) => `<button class="btn ${q.pos === i ? 'ac' : ''}" data-spos="${i}">${i + 1}<small>P${String(pi).padStart(2, '0')}</small></button>`).join('')}</div>`
        + sndSel('Patrón en esta posición', 'opat', m.patterns.map((_, i) => [i, 'Patrón ' + String(i).padStart(2, '0') + (m.songs.some((ss, k) => k !== q.song && ss.order.includes(i)) ? ' (lo usa otra canción)' : '')]), curPatIdx())
        + `<div class="bgrid"><button class="btn" data-sa="ordNew">+ Patrón vacío</button><button class="btn" data-sa="ordDup">Duplicar patrón</button><button class="btn" data-sa="ordRep">Repetir este</button><button class="btn" data-sa="ordDel">Quitar</button><button class="btn" data-sa="ordL">◀ Mover</button><button class="btn" data-sa="ordR">Mover ▶</button></div>`
        + `<div class="bgrid"><button class="btn" data-sa="patUp">Subir semitono (canal)</button><button class="btn" data-sa="patDown">Bajar semitono (canal)</button><button class="btn" data-sa="chClear">Vaciar canal</button><button class="btn" data-sa="patClear">Vaciar patrón</button></div>`
        + `<div class="hint">Un patrón son 32 filas. La canción los toca en este orden. «Repetir este» reutiliza el mismo patrón sin gastar memoria; «Duplicar» crea una copia para variarla. Si cambias un patrón que se repite, cambia en todas sus posiciones.</div>`);
    }
    h += insSec();
    const so = [[-1, 'Silencio'], ...m.songs.map((s2, i) => [i, s2.name])];
    h += sec('Dónde suena cada canción', sndSel('Título', 'aTitle', so, m.assign.title) + S.p.stages.map((st, k) => sndSel(`Stage ${k + 1} · ${esc(st.name || '')}`, 'aSt' + k, so, st.music === undefined ? -1 : st.music)).join('') + sndSel('Jefe', 'aBoss', so, m.assign.boss) + sndSel('Game over', 'aOver', so, m.assign.gameover) + sndSel('Victoria', 'aWin', so, m.assign.win)
      + `<div class="hint">La canción del jefe sustituye a la del stage cuando aparece. Victoria suena al superar un nivel. Activa «Sonido» en Probar → Juego para oírlo en la ROM.</div>`);
    h += sec('Efectos por celda', `<div class="hint">Columnas de cada canal: <b>nota · instrumento · efecto · valor</b>. Pon el cursor en la columna del efecto y escribe un dígito hexadecimal (0–F); el valor se escribe con dos dígitos.<br>${MU.FX.slice(1).map(([k, t]) => `<b>${k}</b> ${t}`).join('<br>')}<br>Ejemplo: <b>1 37</b> = arpegio de acorde mayor; <b>4 46</b> = vibrato; <b>C 08</b> = volumen a la mitad.</div>`, 'Efectos por celda');
    h += sec('Memoria de sonido', `<div class="hint">${useBytes.bytes} de ${useBytes.max} bytes usados (música y efectos comparten un banco de 16 KB del cartucho). ${m.patterns.length} de 64 patrones.</div>`);
  }
  return h;
}
function insSec() {
  const m = MUS(), q = S.snd, I = insOf(q.insEd) || m.instruments[0];
  let h = sndSel('Editar', 'insEd', m.instruments.map((x, i) => [i + 1, hexs(i + 1) + ' · ' + x.name]), q.insEd)
    + `<div class="row"><label>Nombre</label><input type="text" data-sk="iname" maxlength="14" value="${esc(I.name)}"></div>`
    + sndSel('Tipo', 'itype', [[0, 'Pulso (canales 1 y 2)'], [1, 'Onda (canal 3)'], [2, 'Ruido (canal 4)']], I.type);
  if (I.type === 0) h += sndSel('Timbre', 'iduty', DUTYN.map((t, i) => [i, t]), I.duty | 0);
  if (I.type === 1) {
    h += sndSel('Forma de onda', 'iwave', m.waves.map((_, i) => [i, 'Onda ' + (i + 1)]), I.wave | 0) + sndSel('Volumen', 'iwvol', [[1, '100%'], [2, '50%'], [3, '25%']], I.wvol || 1)
      + `<canvas id="waveEd" width="256" height="128" style="width:100%;max-width:256px;image-rendering:pixelated;touch-action:none;border:1px solid #444;border-radius:4px;cursor:crosshair"></canvas><div class="bgrid">${[['triangle', 'Triángulo'], ['saw', 'Sierra'], ['square', 'Cuadrada'], ['sine', 'Seno']].map(([k, n]) => `<button class="btn" data-sa="waveShape" data-shape="${k}">${n}</button>`).join('')}</div><div class="hint">Dibuja la onda: 32 muestras de 16 niveles. Ondas suaves = bajos redondos; con picos = sonidos más ásperos.</div>`;
  } else {
    h += sndRange('Volumen inicial', 'ivol', 0, 15, I.vol | 0, I.vol | 0) + sndSel('Envolvente', 'idir', [[0, 'Se apaga'], [1, 'Crece']], I.dir ? 1 : 0) + sndRange('Velocidad', 'istep', 0, 7, I.step | 0, (I.step | 0) ? String(I.step) + (I.dir ? '' : ' (más alto = dura más)') : 'Sostenido');
  }
  if (I.type === 0 && q.insEd === 1) h += sndRange('Barrido (solo Pulso 1)', 'isweep', 0, 6, Math.max(0, SWEEPS.findIndex(s => s[0] === (I.sweep | 0))), SWEEPS[Math.max(0, SWEEPS.findIndex(s => s[0] === (I.sweep | 0)))][1]);
  if (I.type === 2) h += sndSel('Tipo de ruido', 'in7', [[0, 'Normal'], [1, 'Metálico']], I.noise7 ? 1 : 0);
  h += sndRange('Duración máxima', 'ilen', 0, 63, I.len | 0, (I.len | 0) ? (I.len | 0) + '/256 s' : 'Hasta la siguiente nota');
  h += `<div class="bgrid"><button class="btn pri" data-sa="insTry">▶ Escuchar</button><button class="btn" data-sa="insReset">Restaurar</button></div>`;
  return sec('Instrumentos', h);
}
function drawWaveEd() {
  const cn = $('#waveEd'); if (!cn) return; const I = insOf(S.snd.insEd), w = MUS().waves[I.wave | 0], c2 = cn.getContext('2d');
  c2.fillStyle = TC('#1b1b1b'); c2.fillRect(0, 0, 256, 128); c2.fillStyle = TC('#2a2a2a'); c2.fillRect(0, 63, 256, 2);
  c2.fillStyle = '#f08a24'; for (let i = 0; i < 32; i++) c2.fillRect(i * 8 + 1, 128 - (w[i] + 1) * 8, 6, 8);
}
function waveEdPoint(e) { const cn = $('#waveEd'); const r = cn.getBoundingClientRect(); const i = Math.floor((e.clientX - r.left) / r.width * 32), v = Math.round((1 - (e.clientY - r.top) / r.height) * 15); if (i < 0 || i > 31) return; MUS().waves[insOf(S.snd.insEd).wave | 0][i] = Math.max(0, Math.min(15, v)); drawWaveEd(); }
function sndSetProp(k, v, el) {
  const m = MUS(), q = S.snd, s = curSong(), n = +v, I = insOf(q.insEd), x = m.sfx[q.sfx];
  const allSteps = (f) => x.steps.forEach(f);
  switch (k) {
    case 'step': q.step = n; return;
    case 'sname': s.name = v.slice(0, 20); break;
    case 'stempo': s.tempo = 17 - n; break;
    case 'sloop': s.loop = n; break;
    case 'opat': s.order[q.pos] = n; break;
    case 'insEd': q.insEd = n; break;
    case 'iname': I.name = v.slice(0, 14); break;
    case 'itype': I.type = n; break;
    case 'iduty': I.duty = n; break; case 'iwave': I.wave = n; break; case 'iwvol': I.wvol = n; break;
    case 'ivol': I.vol = n; break; case 'idir': I.dir = n; break; case 'istep': I.step = n; break;
    case 'isweep': I.sweep = SWEEPS[n][0]; break; case 'in7': I.noise7 = n; break; case 'ilen': I.len = n; break;
    case 'aTitle': m.assign.title = n; break; case 'aBoss': m.assign.boss = n; break; case 'aOver': m.assign.gameover = n; break; case 'aWin': m.assign.win = n; break;
    case 'xch': x.ch = n; allSteps(st => { if (n === 3) { st.note = MU.noiseFromNote(st.note || 40); } else { st.note = Math.max(24, 72 - (st.note || 30)); st.duty = st.duty || 2; st.sweep = st.sweep || 0; } }); break;
    case 'xn': while (x.steps.length < n) x.steps.push(Object.assign({}, x.steps[x.steps.length - 1] || { len: 4, note: 40, vol: 10, step: 1, dir: 0, duty: 2, sweep: 0 })); x.steps.length = n; break;
    case 'xduty': allSteps(st => st.duty = n); break; case 'xsweep': allSteps(st => st.sweep = n); break;
    case 'xstep': allSteps(st => st.step = n); break; case 'xn7': allSteps(st => st.noise7 = n); break;
    default: if (/^aSt\d+$/.test(k)) { S.p.stages[+k.slice(3)].music = n; break; } return;
  }
  dirty();
}
// ---- preview: builds a sound-test ROM and runs it in a hidden emulator ----
let sndEmu = null, sndBase = null, sndMode = null, sndPosMap = 0, sndAcc = 0, sndLast = 0;
function sndPlaying() { return sndEmu ? sndMode : null; }
function sndROM(music, test) {
  if (!sndBase) { const pp = JSON.parse(JSON.stringify(S.p)); pp.stages = pp.stages.slice(0, 1); pp.splash.on = false; sndBase = C.buildROM(ROM_TEMPLATE, pp); }
  const rom = sndBase.slice(), mb = rom[0x4000 + 112];
  if (!mb) throw new Error('sin banco de sonido');
  rom.set(MU.serialize({ music }).subarray(0, 0x3000), mb * 0x4000 + 0x1000); rom[0x4000 + 117] = test;
  return rom;
}
function sndStart(music, test, mode) {
  ensureAudio(); if (!actx) { toast('El navegador no permite sonido'); return; }
  if (actx.state === 'suspended') actx.resume();
  if (muted) toast('El sonido está desactivado en Probar → «Sonido: no»');
  try { sndEmu = new GB(sndROM(music, test)); sndEmu.apu = new GB.APU(actx.sampleRate); } catch (err) { toast('No se pudo preparar el sonido: ' + err.message); sndEmu = null; return; }
  sndMode = mode; sndAcc = 0; sndLast = performance.now(); renderHeader();
}
function sndPlay(kind) {
  const m = MUS(), s = curSong();
  if (kind === 'sfx') return sndStart(m, 0x80 | S.snd.sfx, 'sfx');
  if (!s) return;
  if (kind === 'song') { sndPosMap = 0; return sndStart(m, S.snd.song + 1, 'song'); }
  if (kind === 'from') { sndPosMap = S.snd.pos; return sndStart(Object.assign({}, m, { songs: [Object.assign({}, s, { order: s.order.slice(S.snd.pos), loop: s.loop === 255 ? 255 : Math.max(0, s.loop - S.snd.pos) })] }), 1, 'song'); }
  if (kind === 'pat') { sndPosMap = S.snd.pos; return sndStart(Object.assign({}, m, { songs: [{ tempo: s.tempo, order: [curPatIdx()], loop: 0 }] }), 1, 'pat'); }
}
function sndPreviewNote(ch, note, ins) {
  const m = MUS(), P = MU.blankPat(); P[ch] = [note, ins, 0, 0]; P[8 * 4 + ch] = [0x7F, 0, 0, 0];
  const pats = m.patterns.slice(0, 63).concat([{ rows: P }]);
  sndStart(Object.assign({}, m, { patterns: pats, songs: [{ tempo: 6, order: [pats.length - 1], loop: 255 }] }), 1, 'note');
}
function sndStop() { sndEmu = null; sndMode = null; $$('#sndview .play').forEach(n => n.classList.remove('play')); if (S.ws === 'sound') renderHeader(); }
function sndStep(now) {
  if (!sndEmu) return;
  sndAcc += Math.min(100, now - sndLast); sndLast = now;
  let n = 0; while (sndAcc >= 16.74 && n < 4) { sndEmu.runFrame(); sndAcc -= 16.74; n++; }
  if (!n) return;
  const Y = window.SND_SYMS; if (!Y) return;
  const cur = sndEmu.rb(Y.m_cur), ord = sndEmu.rb(Y.m_ord), row = sndEmu.rb(Y.m_row);
  if ((sndMode === 'song' || sndMode === 'pat' || sndMode === 'note') && cur === 0xFF && sndEmu._started) { sndStop(); return; }
  sndEmu._f = (sndEmu._f || 0) + n; if (sndEmu._f < 20) return;
  if (cur !== 0xFF) sndEmu._started = true;
  if (S.snd.mode !== 'song' || (sndMode !== 'song' && sndMode !== 'pat')) return;
  const el = $('#sndview'); if (!el) return;
  const pos = sndMode === 'pat' ? S.snd.pos : sndPosMap + ord;
  $$('.play', el).forEach(x => x.classList.remove('play'));
  if (sndMode === 'song' && S.snd.follow !== false && pos !== S.snd.pos && cur !== 0xFF) { const s = curSong(); if (s && pos < s.order.length) { S.snd.pos = pos; sndRenderView(); renderHeader(); renderProps(); } }
  if (pos === S.snd.pos && cur !== 0xFF) { const r = el.querySelector(`[data-tr="${row}"]`); if (r) { r.classList.add('play'); if (sndMode === 'song') { const rr = r.getBoundingClientRect(), er = el.getBoundingClientRect(); if (rr.bottom > er.bottom || rr.top < er.top + 20) r.scrollIntoView({ block: 'center' }); } } }
}
// wiring (props / shelf / header / outliner use data-sa, data-sk and friends)
document.addEventListener('click', e => {
  if (S.ws !== 'sound') return;
  const a = e.target.closest('[data-sa]'); if (a) { sndAct(a.dataset.sa, a); return; }
  const so = e.target.closest('[data-osong]'); if (so) { S.snd.mode = 'song'; if (S.snd.song !== +so.dataset.osong) { S.snd.song = +so.dataset.osong; S.snd.pos = 0; } renderAll(); return; }
  const sx = e.target.closest('[data-osfx]'); if (sx) { S.snd.mode = 'sfx'; S.snd.sfx = +sx.dataset.osfx; renderAll(); return; }
  const sp = e.target.closest('[data-spos]'); if (sp) { S.snd.pos = +sp.dataset.spos; renderAll(); return; }
  const si = e.target.closest('[data-sins]'); if (si) { S.snd.ins = +si.dataset.sins; S.snd.insEd = S.snd.ins; renderShelf(); renderProps(); return; }
}, true);
document.addEventListener('pointerdown', e => {
  if (S.ws !== 'sound') return;
  const k = e.target.closest('[data-pn]'); if (k) { e.preventDefault(); const n = +k.dataset.pn; if (S.snd.col !== 0) S.snd.col = 0; sndEnter(n); return; }
  const w = e.target.closest('#waveEd'); if (w) { commit(); w.setPointerCapture(e.pointerId); w._d = true; waveEdPoint(e); }
});
document.addEventListener('pointermove', e => { const w = $('#waveEd'); if (w && w._d && e.target === w) waveEdPoint(e); });
document.addEventListener('pointerup', () => { const w = $('#waveEd'); if (w && w._d) { w._d = false; dirty(); } });
['props', 'vphdr'].forEach(id => {
  $('#' + id).addEventListener('input', e => { const k = e.target.dataset.sk; if (!k || S.ws !== 'sound') return; if (e.target.type === 'range') { sndSetProp(k, e.target.value, e.target); const sp = e.target.nextElementSibling; const tmp = document.createElement('div'); tmp.innerHTML = sndProps(); const twin = tmp.querySelector(`[data-sk="${k}"]`); if (sp && twin) sp.textContent = twin.nextElementSibling.textContent; if (S.snd.mode === 'sfx') sndDrawGraphs(); } });
  $('#' + id).addEventListener('change', e => { const k = e.target.dataset.sk; if (!k || S.ws !== 'sound') return; if (e.target.type !== 'range') commit(); sndSetProp(k, e.target.value, e.target); renderProps(); renderOutliner(); renderHeader(); renderShelf(); sndRenderView(); });
  $('#' + id).addEventListener('pointerdown', e => { if (S.ws === 'sound' && e.target.type === 'range' && e.target.dataset.sk) commit(); });
});

window.__4s = { sndPlay: (k) => sndPlay(k), sndAct: (a) => sndAct(a), sndDbg: () => sndEmu ? { mode: sndMode, cur: sndEmu.rb(window.SND_SYMS.m_cur), ord: sndEmu.rb(window.SND_SYMS.m_ord), row: sndEmu.rb(window.SND_SYMS.m_row), buf: sndEmu.apu.buf.length, actx: actx && actx.state } : null, S, WV: () => WV(), wScreen: (w) => wScreen(w), guides: () => guides, slots: () => slots(), V, cv };
boot();
}
