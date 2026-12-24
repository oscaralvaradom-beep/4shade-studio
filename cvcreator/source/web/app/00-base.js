// CVCreator · editor: palettes, themes, state, undo and automatic copies
const C = window.CVCore, MU = window.CVMusic, SMP = window.CVSamples, ART = window.CVArt;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), clone = (o) => JSON.parse(JSON.stringify(o)), z = C.z;
const LS = { get(k) { try { return localStorage.getItem('cvc.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('cvc.' + k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem('cvc.' + k); } catch (e) {} } };
const TPL = {}; for (const k in window.CV_ROMS) TPL[k] = Uint8Array.from(atob(window.CV_ROMS[k]), c => c.charCodeAt(0));

// ---------------- screen palettes: the console has 16 fixed colours; these are two ways of showing them ----------------
let pal = 'opaca', palRGB = [], pal32 = new Uint32Array(16), palHex = [];
function setPal(k) {
  pal = C.PALS[k] ? k : 'opaca'; palHex = C.PALS[pal].c; palRGB = palHex.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
  palRGB.forEach((c, i) => pal32[i] = 0xFF000000 | (c[2] << 16) | (c[1] << 8) | c[0]); LS.set('pal', pal); gfxV++;
}
let gfxV = 1; // goes up with every change of a drawing: cached pictures are redone
function pickPal(k) { setPal(k); applyTheme(); renderAll(); toast('Paleta ' + C.PALS[pal].name.toLowerCase() + '. Solo cambia cómo la ves: el juego guarda los mismos 16 colores.', 2600); }

// ---------------- editor themes ----------------
let theme = 'studio', themeMap = null;
const THEMES = { studio: 'Estudio', consola: 'Consola', paleta: 'Paleta CV' };
const rgbHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lumC = c => .299 * c[0] + .587 * c[1] + .114 * c[2];
const UI_GREYS = ['111111', '161616', '181818', '1b1b1b', '1d1d1d', '1e1e1e', '232323', '242424', '262626', '2a2a2a', '2b2b2b', '2e2e2e', '303030', '333333', '363636', '3a3a3a', '3d3d3d', '444444', '4a4a4a', '555555', '666666', '777777', '9a9a9a', 'bbbbbb', 'd9d9d9', 'f2f2f2', 'ffffff'];
const CONSOLA = { '111111': '#8c877b', '161616': '#a9a498', '181818': '#f6f3ea', '1b1b1b': '#26252d', '1d1d1d': '#cdc9bd', '1e1e1e': '#f7f5ee', '232323': '#bfbaad', '242424': '#ece8de', '262626': '#ebe7dc', '2a2a2a': '#b7b2a5',
  '2b2b2b': '#e3dfd4', '2e2e2e': '#e0dcd0', '303030': '#d8d4c8', '333333': '#c4bfb2', '363636': '#d0cbbf', '3a3a3a': '#b3aea1', '3d3d3d': '#cbc6b9', '444444': '#aaa598', '4a4a4a': '#b8b3a6', '555555': '#9e998c',
  '666666': '#8a857a', '777777': '#77736a', '9a9a9a': '#625e57', 'bbbbbb': '#4a4740', 'd9d9d9': '#24232b', 'f2f2f2': '#1c1b22', 'ffffff': '#121117' };
function paletaMap() { // dark interface mixed from the console's blue, cyan and white
  const d = [[6, 6, 14], palRGB[4], palRGB[7], palRGB[15]], K = [0, 0, 0], W = [255, 255, 255];
  const stops = [[0x00, mixC(d[0], K, .6)], [0x16, mixC(d[0], K, .3)], [0x1d, mixC(d[0], d[1], .06)], [0x2b, mixC(d[0], d[1], .2)], [0x3d, mixC(d[0], d[1], .4)], [0x55, mixC(d[0], d[1], .66)],
    [0x77, mixC(d[1], d[2], .25)], [0x9a, mixC(d[1], d[2], .7)], [0xbb, mixC(d[2], d[3], .3)], [0xd9, mixC(d[2], d[3], .8)], [0xff, W]];
  const m = {}; UI_GREYS.forEach(g => { const L = parseInt(g.substr(0, 2), 16); let i = 0; while (i < stops.length - 2 && L > stops[i + 1][0]) i++; const [l0, c0] = stops[i], [l1, c1] = stops[i + 1]; m[g] = rgbHex(mixC(c0, c1, clampN((L - l0) / (l1 - l0), 0, 1))); });
  m._ac = palHex[10]; m._ac2 = palHex[11]; m._bl = rgbHex(mixC(palRGB[4], K, .12)); m._bl2 = palHex[5]; m._sel = rgbHex(mixC(d[0], d[1], .7)); return m;
}
function TC(hex) { // a grey of the interface (#rrggbb or #rrggbbaa) in the current theme
  if (!themeMap || typeof hex !== 'string' || hex[0] !== '#') return hex;
  const s = hex.slice(1), c = themeMap[s.slice(0, 6).toLowerCase()]; return c ? c + s.slice(6) : hex;
}
function applyTheme(k) {
  if (k !== undefined) { theme = THEMES[k] ? k : 'studio'; LS.set('theme', theme); }
  const b = document.body; themeMap = theme === 'consola' ? Object.assign({ _ac: '#c2304f', _ac2: '#d9506c', _bl: '#3e4a7a', _bl2: '#4d5a8f', _sel: '#c3cbe6' }, CONSOLA) : theme === 'paleta' ? paletaMap() : null;
  b.dataset.theme = theme; const st = b.style;
  UI_GREYS.forEach(g => themeMap ? st.setProperty('--g' + g, themeMap[g]) : st.removeProperty('--g' + g));
  const V2 = { '--bg': '1d1d1d', '--rg': '2b2b2b', '--hd': '303030', '--hd2': '3d3d3d', '--ln': '161616', '--tx': 'd9d9d9', '--tx2': '9a9a9a', '--in': '1e1e1e' };
  Object.entries(V2).forEach(([v, g]) => themeMap ? st.setProperty(v, themeMap[g]) : st.removeProperty(v));
  [['--ac', '_ac'], ['--ac2', '_ac2'], ['--bl', '_bl'], ['--bl2', '_bl2'], ['--sel', '_sel']].forEach(([v, g]) => themeMap ? st.setProperty(v, themeMap[g]) : st.removeProperty(v));
  st.colorScheme = theme === 'consola' ? 'light' : '';
  $$('[data-theme-pick]').forEach(e => e.classList.toggle('on', e.dataset.themePick === theme));
  $$('#thPalSw b').forEach((e, i) => e.style.background = palHex[[4, 7, 10][i]]);
  $$('[data-pal]').forEach(e => { e.classList.toggle('on', e.dataset.pal === pal); $$('b', e).forEach((x, i) => x.style.background = C.PALS[e.dataset.pal].c[[8, 10, 3, 5][i]]); });
  if (S.p) draw();
}

// ---------------- state ----------------
const S = {
  p: null, ws: 'sprites', tool: 'pen', ltool: 'select', color: 15, color2: 1, sprite: '', frame: 0,
  ts: 0, tile: 1, brush: 1, doc: 'room', room: 0, bgf: 0, layer: 'art', beh: 5, allF: false, clash: true, over: true,
  sel: null, stamp: null, wall: { b: 5, c: 14, th: 4 }, enemy: 'e0', testRoom: -1, grid: true, onion: true, mirror: 0, lsnap: 8, lguides: true, lgrid: false, walk: false, text: 'HOLA',
};
const G = () => S.p.genre, ROWS = () => C.rowsOf(G()), isPlat = () => G() < 2, isAdv = () => G() === 2, isPin = () => G() === 3;
const NM = () => isAdv() ? { r: 'Escena', rs: 'escenas', f: 1, lvl: 'Escena', en: 'Personaje', ens: 'Personajes' } : isPin() ? { r: 'Mesa', rs: 'mesas', f: 1, lvl: 'Mesa', en: 'Blanco móvil', ens: 'Blancos móviles' } : { r: G() ? 'Pantalla' : 'Nivel', rs: G() ? 'pantallas' : 'niveles', f: G(), lvl: G() ? 'Pantalla' : 'Nivel', en: 'Enemigo', ens: 'Enemigos' };
const R = () => S.p.rooms[S.room = clampN(S.room | 0, 0, S.p.rooms.length - 1)];
const undoS = [], redoS = [];
const snapshot = () => JSON.stringify(S.p);
function pushUndo(s) { undoS.push(s); let n = 0; for (let i = undoS.length - 1; i >= 0; i--) { n += undoS[i].length; if (n > 24e6 || undoS.length - i > 80) { undoS.splice(0, i); break; } } }
function commit() { strokeEnd(); pushUndo(snapshot()); redoS.length = 0; dirty(); }
function undo() { strokeEnd(); if (!undoS.length) return toast('Nada que deshacer'); redoS.push(snapshot()); S.p = JSON.parse(undoS.pop()); afterLoad(false); }
function redo() { if (!redoS.length) return toast('Nada que rehacer'); pushUndo(snapshot()); S.p = JSON.parse(redoS.pop()); afterLoad(false); }
let saveT = 0, edited = false, fullWarned = false, prevKept = false;
function dirty() { gfxV++; edited = true; clearTimeout(saveT); saveT = setTimeout(autosave, 700); romSoon(); }
const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
function autosave() {
  if (!S.p) return; clearTimeout(saveT); saveT = 0; strokeEnd(); if (!S.p.id) S.p.id = newId();
  if (!prevKept) { prevKept = true; const o = LS.get('auto'); if (o) LS.set('prev', o); }
  if (LS.set('auto', snapshot())) LS.set('autoT', Date.now());
  else { dropRecent(); if (LS.set('auto', snapshot())) LS.set('autoT', Date.now()); else if (!fullWarned) { fullWarned = true; toast((LS.set('t', 1) ? 'El navegador ya no tiene espacio para la copia automática. Guarda tu proyecto en un archivo (Ctrl S).' : 'Este visor no guarda copias automáticas. Guarda tu proyecto en un archivo (Ctrl S) o abre el editor en tu navegador.'), 7000); } }
  cloudAutosave();
}
// the last projects you worked on stay in this browser, one copy each
const recents = () => { try { return JSON.parse(LS.get('recent') || '[]'); } catch (e) { return []; } };
function dropRecent() { const L = recents(), o = L.pop(); if (!o) return false; LS.del('p.' + o.id); LS.set('recent', JSON.stringify(L)); return true; }
function keepRecent() { // called before leaving a project
  if (!S.p || !edited && !recents().some(r => r.id === S.p.id)) return; strokeEnd(); if (!S.p.id) S.p.id = newId();
  const s = snapshot(); let L = recents().filter(r => r.id !== S.p.id); L.unshift({ id: S.p.id, n: S.p.title, g: S.p.genre, t: Date.now() }); while (L.length > 6) LS.del('p.' + L.pop().id); LS.set('recent', JSON.stringify(L));
  while (!LS.set('p.' + S.p.id, s)) if (recents().length < 2 || !dropRecent()) { LS.del('p.' + S.p.id); break; }
}
