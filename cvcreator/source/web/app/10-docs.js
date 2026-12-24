// ---------------- drawings: every sprite, object and picture that can be edited ----------------
function slots() {
  const p = S.p, g = G(), L = [], eng = C.engineOf(g), put = (id, name, w, h, frames, x) => L.push(Object.assign({ id, name, w, h, frames }, x));
  C.SPR[eng].forEach(([id, name, w, h, n, names]) => { const o = p.sprites[id]; put(id, name, w, h, o.frames, { kind: 'spr', names, own: o, one: C.ONECOL.has(id), grp: 0, anim: n > 1 }); });
  p.enemies.forEach((e, i) => put('e' + i, e.name, e.w, e.h, e.frames, { kind: 'spr', own: e, enemy: i, grp: 1, anim: true, names: ['Cuadro 1', 'Cuadro 2'] }));
  if (isAdv()) p.items.forEach((it, i) => put('i' + i, it.name, 16, 16, [it.art], { kind: 'art', item: i, grp: 2 }));
  else C.objsOf(g).forEach(o => put('o' + o.t, o.name, 16, 16, p.objArt[o.t], { kind: 'art', obj: o.t, grp: o.abil !== undefined ? 3 : 2, names: o.two ? (isPin() ? ['Apagado', 'Encendido'] : ['Normal', 'Activado']) : null }));
  if (isPlat()) put('heart', 'Corazones de energía', 16, 16, [p.heart.full, p.heart.empty], { kind: 'art', solid: 1, grp: 4, names: ['Lleno', 'Vacío'] });
  put('font', 'Letras y números', 8, 8, C.fontOf(p), { kind: 'font', grp: 4 }); return L;
}
const slot = (id = S.sprite) => { const L = slots(); return L.find(s => s.id === id) || L[0]; };
// background documents: the current room or one of the full screens
const SCRN = Object.fromEntries(C.SCREENS);
function bgDoc(id = S.doc) { const p = S.p; if (/^story/.test(id) && p.screens.story[+id.slice(5)]) return p.screens.story[+id.slice(5)]; if (p.screens[id] && id !== 'story') return p.screens[id]; S.doc = S.doc === id ? 'room' : S.doc; return R(); }
const isRoomDoc = () => bgDoc() === R(), docRows = (b = bgDoc()) => S.p.rooms.includes(b) ? ROWS() : 24;
const docName = (id = S.doc) => id === 'room' ? `${NM().r} ${S.room + 1}: ${R().name}` : /^story/.test(id) ? 'Historia · página ' + (+id.slice(5) + 1) : SCRN[id];
const TS = () => S.p.tilesets[S.ts = clampN(S.ts | 0, 0, S.p.tilesets.length - 1)];
const tsOf = (b) => S.p.tilesets[b.ts | 0] || S.p.tilesets[0];
const curFrame = (b = bgDoc()) => S.bgf = clampN(S.bgf | 0, 0, b.frames.length - 1);
// ---------------- pictures on canvas ----------------
function mkCv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function paintPx(cv2, px, w, h, look) { // look: undefined = 16 colours, {t:1} = colour 0 is transparent, {cols:[a,b]} = two-layer sprite, {ink} = letters
  if (cv2.width !== w || cv2.height !== h) { cv2.width = w; cv2.height = h; }
  const x = cv2.getContext('2d'), id = x.createImageData(w, h), d = new Uint32Array(id.data.buffer), n = w * h;
  if (look && look.cols) { const a = pal32[look.cols[0]], b = pal32[look.cols[1]]; for (let i = 0; i < n; i++) d[i] = px[i] === 1 ? a : px[i] === 2 ? b : 0; }
  else if (look && look.ink !== undefined) { const a = pal32[look.ink]; for (let i = 0; i < n; i++) d[i] = px[i] ? a : 0; }
  else if (look && look.t) for (let i = 0; i < n; i++) d[i] = px[i] ? pal32[px[i] & 15] : 0;
  else for (let i = 0; i < n; i++) d[i] = pal32[px[i] & 15];
  x.putImageData(id, 0, 0); return cv2;
}
const lookOf = (s) => s.kind === 'spr' ? { cols: s.one ? [s.own.cols[0], s.own.cols[0]] : s.own.cols } : s.kind === 'font' ? { ink: 15 } : { t: 1 };
const slotCache = new Map();
function slotCv(s, f = 0) { const k = s.id + ':' + f; let c = slotCache.get(k); if (c && c.v === gfxV) return c.c; c = { v: gfxV, c: paintPx(c ? c.c : mkCv(s.w, s.h), s.frames[f] || s.frames[0], s.w, s.h, lookOf(s)) }; slotCache.set(k, c); return c.c; }
let work = null; // {bg, f, px}: bitmap being painted, kept unpacked until the stroke ends
function bgPixels(b, f) { return work && work.bg === b && work.f === f ? work.px : C.pixels(S.p, b, f); }
const bgCache = new WeakMap();
function bgCv(b, f = 0, flat = true) { // canvas of a whole background; pinball walls included when flat
  f = Math.min(f, b.frames.length - 1); let m = bgCache.get(b); if (!m) bgCache.set(b, m = {}); const k = f + (flat ? 'w' : ''), c = m[k]; if (c && c.v === gfxV) return c.c;
  const wl = flat && b.walls && b.walls.length && !(work && work.bg === b), src = wl ? C.flat(S.p, b) : b, px = wl ? C.pixels(S.p, src, f) : bgPixels(b, f), rows = px.length / 256;
  m[k] = { v: gfxV, c: paintPx(c ? c.c : mkCv(256, rows), px, 256, rows) }; return m[k].c;
}
const behAt = (b) => { const q = b.walls && b.walls.length ? C.flat(S.p, b) : b; return q.kind === 'px' ? q.beh || z(32 * docRows(b)) : q.frames[0].map(t => t < 192 ? tsOf(q).beh[t] | 0 : 0); };
const tileCv = (t, i) => paintPx(mkCv(8, 8), i >= 192 ? C.fontPx(S.p, i - 192, S.p.settings.txt[0], S.p.settings.txt[1]) : t.tiles[i], 8, 8);
const hasArt = (t) => t.some(v => v > 1);
function tileUsage(k = S.ts) { const u = new Uint32Array(256); C.imgsOf(S.p).forEach(b => { if (b.kind !== 'px' && (b.ts | 0) === k) b.frames.forEach(f => f.forEach(v => u[v]++)); }); return u; }
// ---------------- change a background between tiles and bitmap ----------------
function toBitmap(b) {
  const n = b.frames.map((_, f) => C.imgEnc(C.pixels(S.p, b, f))), room = S.p.rooms.includes(b);
  b.beh = room && !isAdv() ? b.frames[0].map(t => t < 192 ? tsOf(b).beh[t] | 0 : 0) : z(32 * docRows(b)); b.frames = n; b.kind = 'px';
}
function toTiles(b) { // cuts the picture in 8x8 pieces and adds them to its tileset; returns false if they do not fit
  const T = tsOf(b), u = tileUsage(b.ts | 0), keyOf = (t, h) => t.join() + '|' + h, rows = docRows(b), have = new Map(), free = []; T.tiles.forEach((t, i) => { const k = keyOf(t, T.beh[i] | 0); if (!have.has(k)) have.set(k, i); if (i && !u[i] && !hasArt(t)) free.push(i); });
  const add = [], fr = b.frames.map((_, f) => C.cellsOf(C.pixels(S.p, b, f), 32, rows).map((t, i) => { const h = b.beh ? b.beh[i] | 0 : 0, k = keyOf(t, h); if (have.has(k)) return have.get(k); if (!free.length) { add.push(-1); return 0; } const n = free.shift(); add.push([n, t, h]); have.set(k, n); return n; }));
  if (add.includes(-1)) return add.length; add.forEach(([n, t, h]) => { T.tiles[n] = t.slice(); T.beh[n] = h; }); b.frames = fr; b.kind = 'tiles'; b.beh = null; return 0;
}
