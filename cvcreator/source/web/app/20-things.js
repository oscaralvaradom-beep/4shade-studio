// ---------------- things placed on a screen: objects, enemies, crates, platforms, zones, pinball pieces ----------------
// every thing has a key ("obj:3", "ent:0", "wall:2", "spot:1", "start", "ball", "ftop"...) and is moved in screen pixels
const BP = () => isPin() ? { 0: 1, 1: 1 } : {};
const listOf = (k) => k === 'obj' ? R().objs : k === 'ent' ? R().ents : k === 'spot' ? R().spots : k === 'wall' ? (R().walls || (R().walls = [])) : null;
const keyParts = (key) => { const [k, i] = String(key).split(':'); return [k, +i]; };
const thing = (key = S.sel) => { if (!key) return null; const [k, i] = keyParts(key), L = listOf(k); return L ? L[i] || null : key === 'start' ? R().start : key === 'ball' ? S.p.settings.ballStart : null; };
const ENTN = { movh: 'Plataforma móvil ↔', movv: 'Plataforma móvil ↕', heavy: 'Caja pesada', light: 'Objeto ligero', flipL: 'Flipper izquierdo', flipR: 'Flipper derecho' };
const LOOKN = ['Zona', 'Objeto a la vista', 'Personaje'];
const WALLN = Object.fromEntries(C.WALLS.map(([k, n]) => [k, n]));
const heroSlot = () => slot(isAdv() ? 'hero' : isPin() ? 'ball' : 'player');
function thingName(key) {
  const o = thing(key), [k] = keyParts(key); if (!o && k !== 'ftop' && k !== 'fbot') return '';
  if (k === 'obj') return C.objDef(G(), o.t).name; if (k === 'ent') return o.t === 'enemy' || o.t === 'mover' ? (S.p.enemies[o.i] || { name: '?' }).name : ENTN[o.t]; if (k === 'spot') return o.name; if (k === 'wall') return WALLN[o.s];
  return { start: isAdv() ? 'Entrada del protagonista' : 'Inicio del jugador', ball: 'Salida de la bola', ftop: 'Fondo del piso', fbot: 'Frente del piso' }[k];
}
const entBox = (e) => { if (e.t === 'flipL') return [e.x - 4, e.y - 8, 32, 16]; if (e.t === 'flipR') return [e.x - 28, e.y - 8, 32, 16]; if (e.t === 'enemy' || e.t === 'mover') { const q = S.p.enemies[e.i] || { w: 16, h: 16 }; return [e.x, e.y, q.w, q.h]; } return [e.x, e.y, 16, 16]; };
const wallBox = (w) => { const xs = w.p.filter((_, i) => !(i & 1)), ys = w.p.filter((_, i) => i & 1), t = w.s === 'line' || w.s === 'arc' ? (w.th || 4) / 2 : 0; if (w.s === 'disc') { const r = Math.hypot(w.p[2] - w.p[0], w.p[3] - w.p[1]); return [w.p[0] - r, w.p[1] - r, r * 2, r * 2]; } const x = Math.min(...xs) - t, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + t - x, Math.max(...ys) + t - y]; };
function boxOf(key) {
  const o = thing(key), [k] = keyParts(key); if (k === 'ftop' || k === 'fbot') return [0, R()[k] - 1, 256, 2]; if (!o) return [0, 0, 0, 0];
  if (k === 'obj') return [o.x * 8, o.y * 8, 16, 16]; if (k === 'ent') return entBox(o); if (k === 'wall') return wallBox(o); if (k === 'spot') return [o.x * 8, o.y * 8, o.w * 8, o.h * 8];
  if (k === 'ball') { const r = ballInfo().r; return [o.x - r, o.y - r, r * 2, r * 2]; } if (isAdv()) return [o.x - 8, o.y - 32, 16, 32]; return [o.x, o.y, 16, 16];
}
let ballC = null; const ballInfo = () => ballC && ballC.p === S.p && (ballC.v === gfxV || lvDrag) ? ballC.i : (ballC = { v: gfxV, p: S.p, i: C.ballInfo(S.p) }).i;
const ballHere = () => isPin() && (S.p.settings.ballStart.room | 0) === S.room;
const allKeys = () => { const r = R(), L = []; (r.walls || []).forEach((_, i) => L.push('wall:' + i)); (r.spots || []).forEach((_, i) => L.push('spot:' + i)); (r.objs || []).forEach((_, i) => L.push('obj:' + i)); (r.ents || []).forEach((_, i) => L.push('ent:' + i)); if (isPin()) { if (ballHere()) L.push('ball'); } else L.push('start'); return L; };
function wallHit(w, x, y) { // near its drawing
  const px = C.wallPixels(w); for (const i of px) if (Math.abs((i & 255) - x) < 2.2 && Math.abs((i >> 8) - y) < 2.2) return true; return false; }
function hitThing(x, y) {
  const L = allKeys(), inB = ([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h;
  if (S.sel && L.includes(S.sel) && !S.sel.startsWith('spot') && (S.sel.startsWith('wall') ? wallHit(thing(), x, y) : inB(boxOf(S.sel)))) return S.sel;
  let best = null, ba = 1e9; for (let i = L.length - 1; i >= 0; i--) { const k = L[i], b = boxOf(k); if (!inB(k.startsWith('wall') ? [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4] : b)) continue; if (k.startsWith('wall')) { if (!wallHit(thing(k), x, y)) continue; } if (k.startsWith('spot')) { const a = b[2] * b[3]; if (best && !best.startsWith('spot')) continue; if (a < ba) { ba = a; best = k; } } else if (!best || best.startsWith('spot')) return k; }
  if (!best && isAdv()) { if (Math.abs(y - R().ftop) < 3) return 'ftop'; if (Math.abs(y - R().fbot) < 3) return 'fbot'; } return best;
}
const snapV = (v, g = S.lsnap | 0) => g > 1 ? Math.round(v / g) * g : Math.round(v);
let guides = [];
function moveThing(key, x, y, free) { // x,y = new top-left corner of its box
  const o = thing(key), [k] = keyParts(key), H = ROWS() * 8, b = boxOf(key), w = b[2], h = b[3]; guides = [];
  const g = k === 'obj' || k === 'spot' ? 8 : S.lsnap | 0; if (k === 'ftop' || k === 'fbot') { const v = clampN(Math.round(y) + 1, 8, H - 2), r = R(); if (k === 'ftop') r.ftop = Math.min(v, r.fbot); else r.fbot = Math.max(v, r.ftop); return; }
  let nx = snapV(x, g), ny = snapV(y, g);
  if (S.lguides && !free && k !== 'spot') { // line up with the middle and with the other things
    const other = allKeys().filter(q => q !== key && !q.startsWith('spot') && !q.startsWith('wall')).map(boxOf), try1 = (v, size, cands) => { let best = null; cands.forEach(([c, line]) => { const d = Math.abs(c - v); if (d <= 3 && c >= 0 && (!best || d < best[0])) best = [d, c, line]; }); return best; };
    const cx = [[128 - w / 2, 128]], cy = []; other.forEach(q => { cx.push([q[0], q[0]], [q[0] + q[2] / 2 - w / 2, q[0] + q[2] / 2]); cy.push([q[1], q[1]], [q[1] + q[3] - h, q[1] + q[3]]); });
    const a = try1(x, w, cx), c = try1(y, h, cy); if (a && (k !== 'obj' || a[1] % 8 === 0)) { nx = a[1]; guides.push({ x: a[2], mid: a[2] === 128 }); } if (c && (k !== 'obj' || c[1] % 8 === 0)) { ny = c[1]; guides.push({ y: c[2] }); }
  }
  nx = Math.round(nx); ny = Math.round(ny);
  if (k === 'wall') { const dx = nx - Math.round(b[0]), dy = ny - Math.round(b[1]); o.p = o.p.map((v, i) => v + (i & 1 ? dy : dx)); return; }
  nx = clampN(nx, 0, 256 - w); ny = clampN(ny, 0, H - h);
  if (k === 'obj' || k === 'spot') { const ox = o.x, oy = o.y; o.x = nx >> 3; o.y = ny >> 3; if (k === 'spot') { const dx = (o.x - ox), dy = (o.y - oy); if (o.look === 1) { o.ax = clampN((o.ax | 0) + dx, 0, 30); o.ay = clampN((o.ay | 0) + dy, 0, 14); } if (o.look === 2) { o.cx = clampN((o.cx | 0) + dx * 8, 8, 247); o.cy = clampN((o.cy | 0) + dy * 8, 32, 128); } if (o.wx) o.wx = clampN(o.wx + dx * 8, 4, 252); } return; }
  if (k === 'ent') { const e = o; e.x += nx - b[0]; e.y += ny - b[1]; return; }
  if (k === 'ball') { const r = ballInfo().r; o.x = nx + r; o.y = ny + r; return; } if (isAdv()) { o.x = nx + 8; o.y = ny + 32; return; } o.x = Math.min(240, nx); o.y = ny;
}
// small squares that change the shape of the selected thing
function handles(key = S.sel) {
  const o = thing(key), [k] = keyParts(key || ''), H = []; if (!o) return H;
  if (k === 'wall') for (let i = 0; i < o.p.length; i += 2) H.push({ id: 'p' + i, x: o.p[i], y: o.p[i + 1], round: o.s === 'arc' && i === 2 });
  if (k === 'spot') { const x = o.x * 8, y = o.y * 8, w = o.w * 8, h = o.h * 8; H.push({ id: 'nw', x, y }, { id: 'ne', x: x + w, y }, { id: 'sw', x, y: y + h }, { id: 'se', x: x + w, y: y + h }); if (o.wx) H.push({ id: 'walk', x: o.wx, y: o.wy, walk: 1 }); if (o.look === 1) H.push({ id: 'art', x: o.ax * 8 + 8, y: o.ay * 8 + 8, round: 1 }); if (o.look === 2) H.push({ id: 'chr', x: o.cx, y: o.cy, round: 1 }); }
  if (k === 'ent' && hasRange(o)) { const v = isV(o), b = entBox(o); H.push({ id: 'rng', x: v ? o.x + b[2] / 2 : Math.min(240, o.x + (o.r || 48)) + b[2] / 2, y: v ? Math.min(170, o.y + (o.r || 48)) + b[3] / 2 : o.y + b[3] / 2, round: 1 }); }
  return H;
}
const isV = (e) => e.t === 'movv' || e.t === 'enemy' && (S.p.enemies[e.i] || {}).pat === 3;
const hasRange = (e) => e.t === 'movh' || e.t === 'movv' || e.t === 'mover' || e.t === 'enemy' && [2, 3, 4, 10, 11].includes((S.p.enemies[e.i] || {}).pat);
function moveHandle(key, id, x, y) {
  const o = thing(key); x = Math.round(x); y = Math.round(y);
  if (id[0] === 'p' && id !== 'p') { const i = +id.slice(1); o.p[i] = clampN(snapV(x), -20, 276); o.p[i + 1] = clampN(snapV(y), -20, 196); return; }
  if (id === 'walk') { o.wx = clampN(x, 4, 252); o.wy = clampN(y, R().ftop, R().fbot); return; } if (id === 'art') { o.ax = clampN(Math.round((x - 8) / 8), 0, 30); o.ay = clampN(Math.round((y - 8) / 8), 0, 14); return; } if (id === 'chr') { o.cx = clampN(x, 8, 247); o.cy = clampN(y, 32, 128); return; }
  if (id === 'rng') { const v = isV(o), b = entBox(o); o.r = v ? clampN(snapV(y - b[3] / 2 - o.y), 8, 170 - o.y) : clampN(snapV(x - b[2] / 2 - o.x), 8, 240 - o.x); return; }
  const cx = clampN(Math.round(x / 8), 0, 32), cy = clampN(Math.round(y / 8), 0, 16); let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h; if (id[1] === 'w') x0 = Math.min(cx, x1 - 1); else x1 = Math.max(cx, x0 + 1); if (id[0] === 'n') y0 = Math.min(cy, y1 - 1); else y1 = Math.max(cy, y0 + 1); Object.assign(o, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
}
// ---- what can be placed: cards of the lower shelf ----
const WMAT = [[5, 14, 'Pared'], [6, 8, 'Goma'], [8, 13, 'Slingshot'], [7, 10, 'Bumper recto'], [9, 6, 'Pared sin rebote'], [1, 3, 'Compuerta'], [2, 7, 'Acelerador ↑'], [3, 7, 'Acelerador ←'], [4, 7, 'Acelerador →']];
const mkW = (s, p, x = {}) => Object.assign({ s, p, c: S.wall.c, b: S.wall.b, th: S.wall.th }, x);
function wallPresets() { return [
  ['Poste', [8, 8], () => mkW('disc', [4, 4, 8, 4])], ['Isla redonda', [24, 24], () => mkW('disc', [12, 12, 24, 12])], ['Pared vertical', [4, 40], () => mkW('rect', [0, 0, 4, 40])], ['Pared horizontal', [40, 4], () => mkW('rect', [0, 0, 40, 4])], ['Pared inclinada', [36, 24], () => mkW('line', [2, 2, 34, 22])],
  ['Curva ↖', [48, 40], () => mkW('arc', [2, 38, 4, 2, 46, 2])], ['Curva ↗', [48, 40], () => mkW('arc', [2, 2, 44, 2, 46, 38])], ['Arco', [64, 24], () => mkW('arc', [2, 22, 32, -18, 62, 22])],
  ['Slingshot izquierdo', [24, 46], () => mkW('poly', [0, 0, 0, 32, 24, 46], { b: 8, c: 13 })], ['Slingshot derecho', [24, 46], () => mkW('poly', [24, 0, 24, 32, 0, 46], { b: 8, c: 13 })],
  ['Rampa a la derecha', [64, 40], () => mkW('poly', [0, 0, 64, 40, 0, 40])], ['Rampa a la izquierda', [64, 40], () => mkW('poly', [64, 0, 64, 40, 0, 40])], ['Rombo', [24, 24], () => mkW('poly', [12, 0, 24, 12, 12, 24, 0, 12])],
  ['Compuerta', [16, 8], () => mkW('rect', [0, 0, 16, 8], { b: 1, c: 3 })], ['Acelerador ↑', [16, 16], () => mkW('poly', [8, 0, 16, 16, 0, 16], { b: 2, c: 7 })], ['Acelerador ←', [16, 16], () => mkW('poly', [0, 8, 16, 0, 16, 16], { b: 3, c: 7 })], ['Acelerador →', [16, 16], () => mkW('poly', [0, 0, 16, 8, 0, 16], { b: 4, c: 7 })],
]; }
function stamps() { // {id, name, tip, w, h, draw(ctx), make(x,y) -> [list, item]}
  const L = [], p = S.p, ic = (s, f = 0) => (x) => x.drawImage(slotCv(s, f), 0, 0), add = (id, name, w, h, draw, make, tip, grp) => L.push({ id, name, w, h, draw, make, tip, grp });
  const cell = (x, y) => ({ x: clampN(Math.round(x / 8), 0, 30), y: clampN(Math.round(y / 8), 0, ROWS() - 2) });
  if (isAdv()) {
    const spot = (look, x, y, o) => { const c = cell(x, y), id = 1 + Math.max(0, ...R().spots.map(s => s.id)); return ['spots', Object.assign({ id, name: LOOKN[look].toUpperCase() + ' ' + id, x: c.x, y: c.y, w: look === 2 ? 2 : look ? 2 : 4, h: look === 2 ? 4 : look ? 2 : 4, wx: 0, wy: 0, hidden: 0, look, item: 0, ax: c.x, ay: Math.min(14, c.y), chr: 0, cx: c.x * 8 + 8, cy: Math.max(32, c.y * 8 + 32) }, o)]; };
    add('zone', 'Zona', 32, 32, x => { x.strokeStyle = '#33d6ff'; x.setLineDash([3, 2]); x.strokeRect(1.5, 1.5, 29, 29); }, (x, y) => spot(0, x, y), 'Algo dibujado en el fondo que se puede mirar o usar.', 'Zonas');
    p.items.forEach((it, i) => add('sit' + i, it.name, 16, 16, ic(slot('i' + i)), (x, y) => spot(1, x, y, { name: it.name, item: i }), 'Objeto visible en la escena. Se puede tomar con una regla.', 'Objetos'));
    p.enemies.forEach((e, i) => add('chr' + i, e.name, 16, 32, ic(slot('e' + i)), (x, y) => spot(2, x, y, { name: e.name, chr: i }), 'Personaje animado con el que se puede hablar.', 'Personajes')); return L;
  }
  const ent = (o, x, y) => ['ents', Object.assign(o, { x: clampN(Math.round(x), 0, 240), y: clampN(Math.round(y), 0, 160) })];
  if (isPin()) {
    add('flipL', 'Flipper izquierdo', 32, 16, ic(slot('flipper')), (x, y) => ent({ t: 'flipL' }, x, y).map((v, i) => i ? Object.assign(v, { x: v.x + 4, y: v.y + 8 }) : v), 'Se mueve con ← o el botón izquierdo.', 'Flippers');
    add('flipR', 'Flipper derecho', 32, 16, x => { x.translate(32, 0); x.scale(-1, 1); x.drawImage(slotCv(slot('flipper')), 0, 0); }, (x, y) => ent({ t: 'flipR' }, x, y).map((v, i) => i ? Object.assign(v, { x: Math.min(251, v.x + 28), y: v.y + 8 }) : v), 'Se mueve con → o el botón derecho.', 'Flippers');
    C.POBJ.forEach(o => add('o' + o.t, o.name, 16, 16, ic(slot('o' + o.t)), (x, y) => ['objs', Object.assign({ t: o.t, n: o.t === 4 ? 4 : 0 }, cell(x, y))], o.d, 'Premios y bumpers'));
    p.enemies.forEach((e, i) => add('mv' + i, e.name, 16, 16, ic(slot('e' + i)), (x, y) => ent({ t: 'mover', i, r: 48, v: 1 }, x, y), 'Blanco que va y viene. Da puntos y desaparece un momento.', 'Blancos móviles'));
    wallPresets().forEach(([n, [w, h], mk], i) => add('w' + i, n, w, h, x => { const q = mk(); x.fillStyle = palHex[q.c]; C.wallPixels(Object.assign({}, q, { p: q.p.map(v => v + 40) })).forEach(v => x.fillRect((v & 255) - 40, (v >> 8) - 40, 1, 1)); }, (x, y) => { const q = mk(); q.p = q.p.map((v, k) => v + Math.round(k & 1 ? y : x)); return ['walls', q]; }, 'Pieza de pared. Muévela y arrastra sus puntas para darle otra forma.', 'Paredes y obstáculos')); return L;
  }
  p.enemies.forEach((e, i) => add('en' + i, e.name, e.w, e.h, ic(slot('e' + i)), (x, y) => ent({ t: 'enemy', i, r: 48, d: 0 }, x, y), C.PAT[e.pat][0] + ': ' + C.PAT[e.pat][1], 'Enemigos'));
  C.OBJ.forEach(o => add('o' + o.t, o.name, 16, 16, ic(slot('o' + o.t)), (x, y) => ['objs', Object.assign({ t: o.t }, cell(x, y), o.t === 1 ? { n: 5 } : o.t === 9 ? { to: S.room, tx: 2, ty: 2 } : o.t === 10 ? { txt: 'ESCRIBE AQUÍ.' } : {})], o.d, o.abil !== undefined ? 'Habilidades' : 'Objetos'));
  [['movh', 'mover'], ['movv', 'mover'], ['heavy', 'heavy'], ['light', 'light']].forEach(([t, s]) => add(t, ENTN[t], 16, 16, ic(slot(s)), (x, y) => ent(Object.assign({ t }, t[0] === 'm' ? { r: 48, v: 8 } : t === 'light' ? { brk: 0 } : {}), x, y), { movh: 'Va de lado a lado y te lleva encima.', movv: 'Sube y baja y te lleva encima.', heavy: 'Se empuja y se jala. Sirve de escalón y pisa botones.', light: 'Se carga y se avienta. Golpea enemigos y rompe bloques.' }[t], 'Cajas y plataformas')); return L;
}
const stampBy = (id) => stamps().find(s => s.id === id);
function canPlace(list, item) {
  const r = R(), full = (n, w) => { toast(`Caben ${n} ${w} por ${NM().r.toLowerCase()}. Quita alguno para poner otro.`, 3600); return false; };
  if (list === 'objs' && r.objs.length >= 24) return full(24, 'piezas'); if (list === 'spots' && r.spots.length >= 32) return full(32, 'zonas'); if (list === 'walls' && r.walls.length >= 80) return full(80, 'paredes');
  if (list === 'ents' && isPin()) { const fl = item.t[0] === 'f', n = r.ents.filter(e => (e.t[0] === 'f') === fl).length; if (n >= 4) return full(4, fl ? 'flippers' : 'blancos móviles'); } else if (list === 'ents' && r.ents.length >= 10) return full(10, 'enemigos, cajas y plataformas');
  const t = list === 'ents' && (item.t === 'enemy' || item.t === 'mover') || list === 'spots' && item.look === 2; if (t) { const q = Object.assign({}, r, { [list]: r[list].concat(item) }); if (Object.values(C.roomSlots(S.p, q).map).includes(-1)) { toast(`Cabe un máximo de 4 tipos distintos por ${NM().r.toLowerCase()} (uno de 32×32 cuenta doble). Es el límite de memoria de sprites.`, 4500); return false; } } return true;
}
function placeAt(id, x, y) { const st = stampBy(id); if (!st) return; const [list, item] = st.make(x - st.w / 2, y - st.h / 2); if (!canPlace(list, item)) return; commit(); (R()[list] || (R()[list] = [])).push(item); const key = { objs: 'obj', ents: 'ent', walls: 'wall', spots: 'spot' }[list] + ':' + (R()[list].length - 1); S.sel = key; const b = boxOf(key); moveThing(key, b[0], b[1]); guides = []; levelChanged(); }
function delThing(key = S.sel) { const [k, i] = keyParts(key || ''), L = listOf(k); if (!L || !L[i]) return toast(key === 'start' || key === 'ball' ? 'El inicio no se puede quitar, solo mover.' : 'Selecciona algo primero'); commit(); const o = L.splice(i, 1)[0]; if (k === 'spot') R().rules = R().rules.filter(q => q.verb === 3 || q.spot !== o.id); S.sel = null; levelChanged(); }
let clip = null;
function copyThing(quiet) { const [k] = keyParts(S.sel || ''), o = thing(); if (!o || !listOf(k)) return false; clip = { g: G(), list: { obj: 'objs', ent: 'ents', wall: 'walls', spot: 'spots' }[k], k, o: clone(o), rules: k === 'spot' ? clone(R().rules.filter(q => q.verb !== 3 && q.spot === o.id)) : null }; if (!quiet) toast('Copiado: ' + thingName(S.sel)); return true; }
function pasteThing(d = 8) { if (!clip || clip.g !== G() && !(clip.g < 2 && G() < 2)) return toast('No hay nada que pegar'); if (!canPlace(clip.list, clip.o)) return; commit(); const o = clone(clip.o); if (clip.k === 'spot') { o.id = 1 + Math.max(0, ...R().spots.map(s => s.id)); clip.rules.forEach(q => R().rules.push(Object.assign(clone(q), { spot: o.id }))); } R()[clip.list].push(o); S.sel = clip.k + ':' + (R()[clip.list].length - 1); const b = boxOf(S.sel); moveThing(S.sel, b[0] + d, b[1] + d, true); guides = []; levelChanged(); }
function levelChanged() { dirty(); renderProps(); renderHeader(); renderOutliner(); renderStatus(); if (S.ws === 'level') renderTools(); draw(); }
