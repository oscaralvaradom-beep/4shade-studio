// CVCreator · the four example games, drawn with code.
(function (root) {
const C = root.CVCore || require('./core.js');
const S = {};
const spr = (s) => { const L = s.trim().split('\n').map(l => l.trim()); return L.flatMap(l => [...l].map(c => c === '1' ? 1 : c === '2' ? 2 : 0)); };
// colour art: letters a-p are palette colours, '.' = first letter of `bg`
const art = (s, bg = 'a') => s.trim().split('\n').flatMap(l => [...l.trim()].map(c => (c === '.' ? bg : c).charCodeAt(0) - 97));
class Pic {
  constructor(w, h, c = 1) { this.w = w; this.h = h; this.d = new Uint8Array(w * h).fill(c); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  disc(x, y, r, c, r2 = 0) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r + r * .8 && d >= r2 * r2) this.set(x + i, y + j, c); } return this; }
  poly(P, c) { let y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])); for (let y = y0; y <= y1; y++) { const X = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] <= y + .5) !== (b[1] <= y + .5)) X.push(a[0] + (y + .5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }); X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.round(X[i]); x < X[i + 1]; x++) this.set(x, y, c); } return this; }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); return this; }
  text(x, y, s, c, k = 1) { [...s].forEach((ch, n) => { const g = C.defaultFont()[C.chr(ch)]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (g[j * 8 + i]) this.rect(x + (n * 8 + i) * k, y + j * k, k, k, c); }); return this; }
  copy() { const p = new Pic(this.w, this.h); p.d.set(this.d); return p; }
  enc() { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x += 8) C.fixRow(this.d, y * this.w + x); return C.imgEnc(this.d); }
}
S.Pic = Pic;
let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
// ---------- shared drawings ----------
const BUG = C.imgDec(root.CVArt || require('./bugart.js'), 256 * 192), T = (c, r) => { const t = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t.push(BUG[(r * 8 + y) * 256 + c * 8 + x]); return t; };
const crop = (x, y, w, h) => { const t = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) t.push(BUG[(y + j) * 256 + x + i]); return t; };
const ink = (a) => a.map(v => v === 1 ? 1 : v === 15 ? 2 : 0), flipX = (a, w) => a.map((_, i) => a[(i / w | 0) * w + w - 1 - i % w]), move = (a, w, dx, dy) => a.map((_, i) => { const x = i % w - dx, y = (i / w | 0) - dy; return x < 0 || x >= w || y < 0 || y * w + x >= a.length ? 0 : a[y * w + x]; });
// the hero: the little beast of the picture; the other poses are made from it
const B0 = ink(crop(16, 112, 16, 16)), feet = (a, L) => { const o = a.slice(0, 208).concat(Array(48).fill(0)); L.forEach(([x, y, w, v]) => { for (let i = 0; i < w; i++) o[y * 16 + x + i] = v; }); return o; };
const body = (a) => a.slice(0, 208).concat(Array(48).fill(0));
const PL = [B0,
  feet(move(body(B0), 16, 0, 0), [[2, 13, 2, 2], [11, 13, 2, 2], [4, 13, 6, 1], [3, 14, 3, 1], [2, 15, 3, 2], [10, 14, 2, 1], [11, 15, 1, 2]]),
  feet(move(body(B0), 16, 0, 0), [[2, 13, 2, 2], [11, 13, 2, 2], [4, 13, 6, 1], [5, 14, 2, 1], [5, 15, 1, 2], [9, 14, 3, 1], [9, 15, 3, 2]]),
  (() => { const o = move(B0, 16, 0, -1); [[1, 13], [2, 14], [13, 13], [12, 14]].forEach(([x, y]) => o[y * 16 + x] = 1); return o; })(),
  B0.map((v, i) => i >= 80 && i < 176 && v === 2 ? 1 : v),
  B0.map((v, i) => { const x = i % 16, y = i >> 4; if (y >= 7 && y <= 10 && v === 2) return 1; if (y >= 5 && y <= 7 && B0[i + 32] === 2 && x > 4) return 2; if (y >= 9 && y <= 12 && x >= 8 && x <= 14) return (y === 9 || y === 12) && x % 2 ? 2 : (x < 13 ? 0 : 0); return v; })];
// the black flames: two sizes (16x16 enemy, 16x32 character)
const FL32 = Array(16 * 8).fill(0).concat(flipX(ink(crop(192, 24, 16, 24)), 16)), wag = (a) => a.map((v, i) => { const y = i >> 4; return y < 17 ? (i % 16 ? a[i - 1] : 0) : v; }), FL = [FL32.slice(256), wag(FL32).slice(256)];
const SHOT = spr(`
................
................
................
.111111.........
11111111........
.111111.........
................
` + '................\n'.repeat(9)), BALLS = spr(`
................
..1111..........
.111111.........
.111111.........
.111111.........
.111111.........
..1111..........
................
` + '................\n'.repeat(8));
const MOVER = spr('1111111111111111\n1111111111111111\n1..1..1..1..1..1\n1111111111111111\n.11111111111111.\n' + '................\n'.repeat(11));
const HEAVY = spr(`
1111111111111111
1222222222222221
1212222222222121
1221222222221221
1222111111112221
1222122222212221
1222121111212221
1222121221212221
1222121221212221
1222121111212221
1222122222212221
1222111111112221
1221222222221221
1212222222222121
1222222222222221
1111111111111111`), LIGHT = spr(`
................
................
.....111111.....
......1221......
......1221......
....11111111....
...1122222211...
..112222222211..
..122111111221..
..122222222221..
..122111111221..
..112222222211..
...1122222211...
....11222211....
....11111111....
................`), BLAST = spr(`
.......1........
..1....1....1...
...1..1....1....
....1..11.1.....
......1111......
.11..111111..1..
....11111111....
..111111111111..
....11111111....
.1...111111..11.
......1111......
.....1.11.1.....
....1..1...1....
...1...1....1...
.......1........
................`);
const bat = [`
................
................
.1............1.
.11..........11.
.111..1..1..111.
.1111.1111.1111.
.11111111111111.
..111121121111..
...1112112111...
....11111111....
.....111111.....
......1..1......
................
................
................
................`, `
................
................
................
......1..1......
.....111111.....
....11111111....
...1112112111...
.11111211211111.
.11111111111111.
.111..1111..111.
.11....11....11.
.1............1.
................
................
................
................`].map(spr);
const BIG = PL.slice(0, 2).map(a => Array.from({ length: 1024 }, (_, i) => a[(i >> 6) * 16 + (i % 32 >> 1)]));
const Q = {
  gem: art(`
................
................
...hhhhheeeee...
..hhhhhheeeeee..
.hhhhhhheeeeeee.
hhpphhhheeeeeeee
hpphhhhheeeeeeee
.hhhhhhheeeeeee.
..hhhhhheeeeee..
...hhhhheeeee...
....hhhheeee....
.....hhheee.....
......hhee......
.......he.......
................
................`),
  key: art(`
................
...kkkk.........
..kkkkkk........
.kkk..kkk.......
.kk....kk.......
.kk....kkkkkkkk.
.kk....kkkkkkkk.
.kkk..kkk..kk.k.
..kkkkkk...kk.k.
...kkkk.........
................
................
................
................
................
................`),
  heart: crop(168, 168, 16, 16).map((v, i) => i < 16 || v === 6 ? 1 : v),
  life: B0.map(v => v === 1 ? 1 : v === 2 ? 15 : 0),
  exitC: art(`
....bbbbbbbb....
..bbmmmmmmmmbb..
.bbmbbbbbbbbmbb.
.bmbbmmbbmmbbmb.
bbmbbmmbbmmbbmbb
bmbbbmmbbmmbbbmb
bmbbbbbbbbbbbbmb
bmbbbmmbbmmbbbmb
bmbbbmmbbmmbbbmb
bmbbbmmbbmmbbbmb
bmbbbbbbbbbbbbmb
bmbbbmmbbmmbbbmb
bmbbbmmbbmmbbbmb
bmbbbmmbbmmbbbmb
bmbbbbbbbbbbbbmb
bmbbbbbbbbbbbbmb`, 'a'),
  exitO: art(`
....bbbbbbbb....
..bbmmmmmmmmbb..
.bbmhhhhhhhhmbb.
.bmhhhhhhhhhhmb.
bbmhhhhhhhhhhmbb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb
bmhhhhhhhhhhhhmb`, 'a'),
  lock: art(`
gggggggggggggggg
g..............g
g.gggggggggggg.g
g.gg........gg.g
g.gg..kkkk..gg.g
g.gg.kkkkkk.gg.g
g.gg.kk..kk.gg.g
g.gg.kk..kk.gg.g
g.gg.kkkkkk.gg.g
g.gg..kkkk..gg.g
g.gg..k..k..gg.g
g.gg..kkkk..gg.g
g.gg........gg.g
g.gggggggggggg.g
g..............g
gggggggggggggggg`),
  chkA: art(`
...oo...........
...oooooooo.....
...ooooooooo....
...oooooooooo...
...ooooooooo....
...oooooooo.....
...oo...........
...oo...........
...oo...........
...oo...........
...oo...........
...oo...........
...oo...........
...oo...........
..oooo..........
.oooooo.........`),
  spring: art(`
................
................
................
................
................
................
.iiiiiiiiiiiiii.
.iiiiiiiiiiiiii.
...oooooooooo...
....oo....oo....
...oooooooooo...
....oo....oo....
...oooooooooo...
....oo....oo....
.oooooooooooooo.
.oooooooooooooo.`),
  tele: art(`
....nnnnnnnn....
..nnnnnnnnnnnn..
.nnn........nnn.
.nn..eeeeee..nn.
nn..ee....ee..nn
nn.ee.hhhh.ee.nn
nn.e.hh..hh.e.nn
nn.e.h.pp.h.e.nn
nn.e.h.pp.h.e.nn
nn.e.hh..hh.e.nn
nn.ee.hhhh.ee.nn
nn..ee....ee..nn
nn...eeeeee...nn
nn............nn
nnnnnnnnnnnnnnnn
nnnnnnnnnnnnnnnn`),
  sign: art(`
................
llllllllllllllll
lggggggggggggggl
lglllllglllgggll
lggggggggggggggl
lgllglllllglgggl
lggggggggggggggl
llllllllllllllll
.......gg.......
.......gg.......
.......gg.......
.......gg.......
.......gg.......
.......gg.......
......gggg......
....gggggggg....`),
  leverA: art(`
................
................
..ii............
.iiii...........
.iiii...........
..iioo..........
.....oo.........
......oo........
.......oo.......
........oo......
....oooooooo....
...oooooooooo...
..oooooooooooo..
..ooooo..ooooo..
.oooooooooooooo.
.oooooooooooooo.`),
  gate: art(`
oooooooooooooooo
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
oooooooooooooooo
oooooooooooooooo
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
.oo..oo..oo..oo.
oooooooooooooooo`),
  plateA: art('................\n'.repeat(11) + `...iiiiiiiiii...
...iiiiiiiiii...
.oooooooooooooo.
.oooooooooooooo.
oooooooooooooooo`), plateB: art('................\n'.repeat(12) + `................
...iiiiiiiiii...
.oooooooooooooo.
oooooooooooooooo`),
};
const recol = (a, m) => a.map(v => m[v] === undefined ? v : m[v]), flip = (a, w) => a.map((_, i) => a[(i / w | 0) * w + w - 1 - i % w]);
const orb = (fn) => { const p = new Pic(16, 16); p.disc(7, 7, 7, 5).disc(7, 7, 5, 4); fn(p); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x += 8) C.fixRow(p.d, y * 16 + x, 15); return [...p.d]; };
const chev = (p, y) => { for (let i = 0; i < 4; i++) p.rect(4 + i, y + 3 - i, 1, 2, 15).rect(10 - i, y + 3 - i, 1, 2, 15); };
const ICON = [p => { chev(p, 3); chev(p, 7); }, p => p.rect(3, 6, 6, 3, 15).rect(9, 7, 3, 1, 15), p => { p.rect(6, 4, 3, 8, 15); chev(p, 3); }, p => p.poly([[3, 3], [12, 3], [12, 8], [7, 12], [3, 8]], 15), p => p.rect(4, 3, 2, 9, 15).rect(9, 3, 2, 9, 15).rect(4, 5, 6, 1, 15).rect(4, 9, 6, 1, 15), p => p.poly([[2, 7], [7, 3], [12, 7]], 15).rect(7, 7, 1, 5, 15), p => p.poly([[7, 2], [12, 11], [7, 8], [3, 11]], 15), p => p.rect(3, 6, 5, 3, 15).rect(9, 4, 3, 7, 15), p => p.rect(8, 6, 4, 3, 15).rect(3, 4, 3, 7, 15), p => p.disc(9, 5, 2, 15).line(3, 12, 6, 8, 15, 2)].map(orb);
const HUDI = [0, 1, 2].map(k => { const a = crop(8 + k * 16, 168, 16, 16); for (let i = 0; i < 16; i++) a[i * 16] = 6; return a.map((v, i) => i % 16 === 15 || i < 16 || i >= 240 || i % 16 === 0 ? 6 : v); }); ICON[0] = ICON[2] = HUDI[0]; ICON[3] = HUDI[1]; ICON[7] = ICON[4] = HUDI[2];
function platArt(p) {
  Object.assign(p.objArt, { 1: [Q.gem], 2: [Q.key], 3: [Q.heart.map(v => v === 1 ? 0 : v)], 4: [Q.life], 5: [Q.exitC, Q.exitO], 6: [Q.lock], 7: [Q.chkA, recol(Q.chkA, { 14: 10 })], 8: [Q.spring], 9: [recol(Q.tele, { 4: 0, 7: 13, 15: 13 })], 10: [Q.sign], 11: [Q.leverA, flip(recol(Q.leverA, { 8: 3 }), 16)], 12: [Q.gate], 13: [Q.plateA, Q.plateB] });
  ICON.forEach((a, i) => p.objArt[16 + i] = [a.includes(4) ? recol(a, { 5: 4 }) : a]);
  p.heart = { full: Q.heart, empty: recol(Q.heart, { 9: 4, 8: 4, 15: 4 }) };
  const s = p.sprites; s.player = { cols: [1, 15], frames: PL.map(f => f.slice()) }; s.shot = { cols: [15, 8], frames: [SHOT] }; s.eshot = { cols: [8, 8], frames: [BALLS] }; s.mover = { cols: [1, 8], frames: [MOVER] }; s.heavy = { cols: [1, 6], frames: [HEAVY] }; s.light = { cols: [1, 13], frames: [LIGHT] }; s.blast = { cols: [15, 8], frames: [BLAST] };
}
const en = (name, fr, cols, o) => Object.assign(C.newEnemy(name), { frames: fr.map(f => f.slice()), cols }, o);
// ---------- the castle: every tile comes from the picture, walls find their own borders ----------
const castle = (ts, o = {}) => {
  const seen = new Map(), re = o.colors || {}, C5 = re[5] || 5, C9 = re[9] || 9, C4 = re[4] || 4; ts.tiles.forEach(t => t.fill(0)); let n = 0;
  const reg = (px, beh = 0) => { px = px.map(v => re[v] || v); for (let y = 0; y < 8; y++) C.fixRow(px, y * 8); const k = px.join() + '|' + beh; if (!seen.has(k)) { if (n > 191) throw new Error('castle: too many tiles'); ts.tiles[n] = px; ts.beh[n] = beh; seen.set(k, n++); } return seen.get(k); };
  const flat = (c) => new Array(64).fill(c), over = (t, bg) => t.map(v => v === 1 || v === 15 || v === 14 ? v : bg), wall = (u, r, d, l, tone = [3, 12]) => { const t = flat(1); const S = (x, y, c) => t[y * 8 + x] = c; if (l) for (let y = 0; y < 8; y++) S(1, y, tone[1]); if (r) for (let y = 0; y < 8; y++) S(6, y, tone[1]);
    if (u) { for (let x = 0; x < 8; x++) { S(x, 0, 1); S(x, 1, l && x < 2 || r && x > 5 ? 1 : tone[0]); S(x, 2, x % 7 && !(l && x < 1) ? tone[1] : 1); } } if (d) for (let x = 0; x < 8; x++) { S(x, 6, l && x < 2 || r && x > 5 ? 1 : tone[1]); S(x, 7, 1); } return t; };
  reg(flat(5));
  const chain = [T(0, 3), T(0, 4)], bub = [T(3, 1), T(4, 1), T(3, 2)];
  // rows of letters -> cells; lay.sky(x) = first castle row of that column
  return { ts, reg, build: (rows, lay = {}) => {
    const H = rows.length, at = (x, y) => y < 0 ? (rows[0][x] === '#' ? '#' : '.') : y >= H ? (rows[H - 1][x] === '#' ? '#' : '.') : x < 0 ? (rows[y][0] === '#' ? '#' : '.') : x > 31 ? (rows[y][31] === '#' ? '#' : '.') : rows[y][x], solid = (x, y) => at(x, y) === '#', sky = lay.sky || (() => 0), shade = [];
    const cells = (f) => { const c = new Array(32 * H).fill(0); for (let x = 31; x >= 0; x--) for (let y = 0; y < H; y++) {
      const ch = at(x, y), sk = y < sky(x), bgc = sk ? 9 : 5; let t, b = 0;
      const dark = !sk && ch !== '#' && ch !== 'P' && x < 31 && (solid(x + 1, y) || at(x + 1, y) === 'P') && y > 0 && !solid(x, y - 1); shade[y * 32 + x] = dark ? (shade[(y - 1) * 32 + x] ? 2 : 1) : 0;
      if (ch === '#') { const u = !solid(x, y - 1), d = !solid(x, y + 1), l = !solid(x - 1, y), r = !solid(x + 1, y); t = wall(u, r, d, l); if (!u && !l && !solid(x - 1, y - 1)) t[9] = 12, t[8] = 3; if (!u && !r && !solid(x + 1, y - 1)) t[14] = 12, t[15] = 3; if (!u && !d && !l && !r) { const q = (x * 7 + y * 13) % 37; if (q === 0 && solid(x + 1, y) && solid(x + 2, y)) t = bub[0]; else if (q === 7 && solid(x + 1, y)) t = bub[1]; } b = 5; }
      else if (ch === 'P') { let k = 0; while (at(x - k - 1, y) === 'P') k++; const top = at(x, y - 1) !== 'P'; t = T(16 + (k & 3), top ? 8 : 9); }
      else { t = dark ? (shade[y * 32 + x] === 1 && !o.noDiag ? T(14, 6) : flat(4)) : y === sky(x) - 1 && y >= 0 && sk ? T(3 + (x & 1), 6) : flat(bgc); if (lay.win) lay.win.forEach(([wx, wy]) => { if (x >= wx && x < wx + 2 && y >= wy && y < wy + 3 && ch === '.') t = T(4 + x - wx, 10 + y - wy); });
        const bc = dark ? 4 : bgc;
        if (ch === '!') { t = over(chain[y & 1], bc); b = 2; } if (ch === '^') { t = over(T(20, 11), bc); b = 3; } if (ch === 'v') { t = T(5, 4).map(v => v === 14 || v === 15 ? v : bc); b = 3; }
        if (ch === '=') { t = wall(1, 0, 0, 0).map((v, i) => i < 32 ? v : bc); b = 1; }
        if (ch === '~') { const top = at(x, y - 1) !== '~', q = T(4, 17); t = top ? q.map((_, i) => q[(i & 56) + ((i & 7) + f * 4 & 7)]).map(v => v === 5 ? bc : v) : flat(6); if (at(x, y - 1) === '~' && at(x, y - 2) !== '~') t = T(5, 18).map((_, i, a) => a[(i & 56) + ((i & 7) + f * 4 & 7)]); b = 3; }
        if (ch === 'w') { const top = at(x, y - 1) !== 'w'; t = flat(7); if (top) for (let i = 0; i < 8; i++) { t[i] = bc; if ((i + f * 4 & 7) < 3) t[8 + i] = bc; } else if ((x + y + f) % 5 === 0) for (let i = 1; i < 5; i++) t[24 + i] = 15; b = 4; }
        if (ch === '%') { t = [...'bbbbbbbbbiijgggbbijjgjibbjiggjgbbbbbbbbbgbijgbjigbiigbiibbbbbbbb'].map(q => q.charCodeAt(0) - 97); b = 9; }
        if (ch === ':') { t = wall(1, 0, 0, 0, [9, 8]).map((v, i) => i < 24 ? v : (i * 5 + (i >> 3)) % 7 < (i >> 3) - 1 ? bc : 1); for (let i = 40; i < 64; i++) t[i] = bc; b = 10; }
        if (ch === '_') { t = flat(7); for (let i = 0; i < 8; i++) { t[i] = 15; t[56 + i] = 4; if (i % 5 === 1) t[24 + i] = t[33 + i] = 15; } b = 6; }
        if (ch === '<' || ch === '>') { t = flat(1); for (let i = 0; i < 8; i++) { t[i] = 14; t[48 + i] = 14; } [[2, 2], [1, 3], [2, 4], [6, 2], [5, 3], [6, 4]].forEach(([a, q]) => t[q * 8 + ((ch === '<' ? a - f * 2 : 7 - a + f * 2) & 7)] = 10); b = ch === '<' ? 7 : 8; }
      }
      c[y * 32 + x] = reg(t.slice(), b); } return c; };
    const a = cells(0), q = /[~w<>]/.test(rows.join('')) ? cells(1) : null; return q ? [a, q] : [a]; } };
};
// a list of letter rows as a finished picture (for bitmap rooms and title screens)
const paintRows = (rows, lay, colors) => { const ts = C.newTileset('x'), k = castle(ts, { colors }), f = k.build(rows, lay); return f.map(m => { const p = new Pic(256, rows.length * 8); m.forEach((v, i) => { const t = ts.tiles[v]; for (let j = 0; j < 64; j++) p.d[((i >> 5) * 8 + (j >> 3)) * 256 + (i & 31) * 8 + (j & 7)] = t[j]; }); return p; }); };
// the picture itself as a playable room: same cells, characters removed, walls and dangers marked
const pictureRoom = (K) => {
  const MAP = `
################################
#####################.......####
##########...................###
##########......................
................................
................................
...............######..###....##
.###...........######..###....##
.###............................
.......######...................
.......######...................
....................^^^.........
......###.........#########...##
......###........##########...##
................###########~~~##
...............############~~~##
.###..........#############~~~##
####~~~#########################
####~~~#########################
####~~~#########################
################################
################################`.trim().split('\n'), H = 22, c = [], c2 = [];
  const fix = { '8,6': [4, 6], '9,6': [3, 6], '8,7': 5, '9,7': 5, '8,8': 5, '9,8': 5, '24,3': 5, '25,3': 5, '24,4': 5, '25,4': 5, '24,5': 5, '25,5': 5, '12,14': 5, '13,14': [4, 12], '12,15': 5, '13,15': 5, '12,16': 5, '13,16': [14, 15], '11,16': [11, 15], '2,14': [5, 12], '3,14': 5, '2,15': 5, '3,15': 5 };   // what the characters were covering
  for (let y = 0; y < H; y++) for (let x = 0; x < 32; x++) { let t = y > 20 ? new Array(64).fill(1) : T(x, y); const f = fix[x + ',' + y]; if (f !== undefined) t = typeof f === 'number' ? new Array(64).fill(f) : T(f[0], f[1]);
    const m = MAP[y][x], b = m === '#' ? 5 : m === '^' || m === '~' ? 3 : 0; c.push(K.reg(t.slice(), b)); c2.push(m === '~' ? K.reg(t.map((_, i) => t[(i & 56) + ((i & 7) + 4 & 7)]), 3) : c[c.length - 1]); }
  return [c, c2];
};
const o = (t, x, y, e) => Object.assign({ t, x, y }, e), e_ = (i, x, y, e) => Object.assign({ t: 'enemy', i, x: x * 8, y: y * 8, r: 48, d: 0 }, e);
const E = '#..............................#', F = '################################';
function mk(p, name, rows, K, x) { const r = C.newRoom(p, name); if (rows.length !== 22 || rows.some(l => l.length !== 32)) throw new Error(name + ': ' + rows.map((l, i) => l.length !== 32 ? i + ':' + l.length : '').join(' ') + ' ' + rows.length); r.frames = K.build(rows, x); if (r.frames.length > 1) r.spd = 16; const q = Object.assign(r, x); delete q.sky; delete q.win; return q; }
function titlePic(l1, l2, c1, c2, draw) { const q = new Pic(256, 192, 1); for (let i = 0; i < 60; i++) q.set(rnd(256), rnd(190), [14, 5, 15][i % 3]); if (draw) draw(q); const w = (s) => (256 - s.length * 24) >> 1; q.text(w(l1) + 3, 27, l1, c2, 3).text(w(l1), 24, l1, c1, 3); if (l2) q.text(w(l2) + 3, 59, l2, c2, 3).text(w(l2), 56, l2, c1, 3); return q; }
// ---------- 1. platform game ----------
// title: his picture with the name of the game written on the rock
const cover = (words, a, b, colors = {}) => { const q = new Pic(256, 192); q.d.set(BUG.map(v => colors[v] || v)); q.rect(0, 164, 256, 28, 1).rect(0, 136, 0, 0, 1); q.rect(0, words.join(' ').length > 13 ? 136 : 140, 256, 28, 1); const y = 144; const j = words.join(' '); (j.length > 13 ? words : [j]).forEach((t, i, L) => { const Y = L.length > 1 ? 136 + i * 19 : y; q.text(130 - t.length * 8, Y + 2, t, b, 2).text(128 - t.length * 8, Y, t, a, 2); }); return q; };
S.plat = () => {
  seed = 11; const p = C.newProject(0); p.title = 'LA TORRE'; platArt(p); const ts = p.tilesets[0]; ts.name = 'Castillo de tarde';
  const I = castle(ts);
  p.enemies = [en('Llama', FL, [1, 15], { pat: 0, spd: 1, pts: 10 }), en('Murciélago', bat, [1, 15], { pat: 4, spd: 2, pts: 20 }), en('Llama maldita', FL, [6, 15], { pat: 3, spd: 1, pts: 30, stomp: 0 })];
  p.rooms = [
    mk(p, 'LA ENTRADA', [E, E, E, E, E, '#......................=======.#', E, E, '#.....==========...............#', E, E, E, '#..........!=====.....======...#', '#..........!...................#', '#..........!...................#', '#..........!...................#', '#====......!.........=====.....#', '#..........!...................#', '#..........!...................#', '#..........!...................#', F, F], I,
      { sky: x => x < 9 ? 7 : x < 20 ? 5 : 9, win: [[3, 10], [14, 14], [18, 14], [26, 12]], start: { x: 16, y: 144 }, goal: 1, objs: [o(1, 2, 14), o(1, 8, 6), o(1, 12, 6), o(1, 14, 10), o(1, 23, 10), o(1, 22, 14), o(5, 27, 3), o(10, 6, 18, { txt: 'JUNTA TODAS LAS GEMAS PARA ABRIR LA SALIDA.' })], ents: [e_(0, 20, 18, {}), e_(0, 8, 6, { d: 1 }), e_(1, 4, 3, { r: 150 }), { t: 'movv', x: 144, y: 48, r: 48, v: 8 }] }),
    mk(p, 'CAJAS Y RESORTES', [E, E, E, E, '#=====.........................#', E, E, '#.............######...........#', '#.............#....#...........#', E.slice(0, 14) + '#....#...........#', '#.........................=====#', E, E, '#..######......................#', E, E, '#............######............#', '#............######............#', '#............######......####..#', '#............######......####..#', '######^^###############wwwww####', '################################'], I,
      { sky: x => x < 14 ? 6 : 12, win: [[4, 8], [9, 14], [3, 15]], start: { x: 16, y: 144 }, goal: 0, time: 150, objs: [o(5, 2, 2), o(1, 4, 11), o(1, 16, 5), o(1, 28, 8), o(8, 20, 18, { n: 92 }), o(1, 26, 16), o(1, 24, 18)], ents: [{ t: 'heavy', x: 72, y: 144 }, e_(0, 15, 14, { r: 30 }), e_(1, 8, 7, { r: 140 }), { t: 'movh', x: 48, y: 64, r: 56, v: 8 }] }),
    mk(p, 'LANZA Y ABRE', [E, E, E, E, E, '#............######............#', '#..............................#', E, '#=======................=======#', E, E, E, '#.......########.....:::::.....#', E, E, E, '#====......................====#', E, E, E, '#############%%%################', F], I,
      { sky: x => x < 8 ? 4 : x < 24 ? 10 : 4, win: [[2, 10], [27, 10], [10, 15], [18, 15]], start: { x: 16, y: 144 }, goal: 2, objs: [o(5, 28, 6), o(13, 12, 10), o(12, 25, 6), o(12, 25, 4), o(1, 15, 3), o(3, 2, 14, { n: 1 }), o(1, 28, 14)], ents: [{ t: 'light', x: 40, y: 144, brk: 0 }, { t: 'light', x: 72, y: 80, brk: 0 }, e_(0, 18, 18, {}), e_(0, 24, 18, { d: 1 }), e_(2, 20, 6, { r: 40 }), { t: 'movv', x: 64, y: 64, r: 80, v: 8 }, { t: 'movh', x: 128, y: 64, r: 48, v: 8 }] }),
  ];
  p.settings.abil = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1]; p.settings.hud = [15, 1];
  const tp = cover(['LA', 'TORRE'], 11, 6, { 9: 10, 5: 9, 4: 6, 7: 11, 13: 8 });
  Object.assign(p.screens.title, { kind: 'px', frames: [tp.enc()] }); p.settings.titleRow = 24; p.settings.startRow = 21; p.settings.recRow = 23; return p;
};
// ---------- 2. metroidvania ----------
S.metro = () => {
  seed = 23; const p = C.newProject(1); p.title = 'CRIPTA NEGRA'; platArt(p); const ts = p.tilesets[0]; ts.name = 'Castillo';
  const I = castle(ts);
  p.enemies = [en('Llama', FL, [1, 15], { pat: 0, spd: 1, hp: 2, pts: 10 }), en('Murciélago', bat, [1, 15], { pat: 5, spd: 1, hp: 1, pts: 20 }), en('Llama saltarina', FL, [6, 15], { pat: 6, spd: 3, hp: 2, pts: 20 }), Object.assign(C.newEnemy('Guardián', 32, 32), { frames: BIG.map(b => b.slice()), cols: [1, 15], pat: 10, spd: 3, hp: 16, shoot: 2, cad: 80, pts: 99, stomp: 0 })];
  const T = F, L = '#...............................', Rr = '...............................#', N = '................................';
  const R = (n, gx, gy, rows, x) => { const r = mk(p, n, rows, I, Object.assign({ gx, gy }, x)); p.rooms.push(r); return p.rooms.length - 1; }; p.rooms = [];
  const pic = C.newRoom(p, 'EL FOSO'); pic.frames = pictureRoom(I); pic.spd = 16; Object.assign(pic, { gx: 1, gy: 1, start: { x: 16, y: 112 }, objs: [o(7, 9, 15), o(10, 12, 15, { txt: 'AL OESTE, UN POZO ANTIGUO.\nAL ESTE, LA GALERÍA.' }), o(1, 9, 7), o(1, 17, 4), o(1, 28, 11)], ents: [e_(0, 12, 15, { d: 1 }), e_(0, 17, 4), e_(1, 24, 3, { r: 40 })] }); p.rooms.push(pic);
  R('GALERÍA', 2, 1, [T.slice(0, 25) + '....###', T.slice(0, 25) + '....###', '#...............................', N, N, N, '##......................======..', '##..............................', N, N, '..........===========...........', N, '######..........................', '######..........................', '######..........................', '######..........................', '######......................####', '######......................####', '######......................####', '######......................####', '######^^^^^###########^^^^^#####', T], { sky: x => x < 12 ? 9 : 6, win: [[8, 12], [14, 12], [20, 12], [25, 12]], start: { x: 16, y: 80 }, objs: [o(1, 12, 8), o(1, 17, 8), o(1, 14, 18)], ents: [e_(1, 15, 4), e_(2, 16, 18), { t: 'movh', x: 48, y: 128, r: 40, v: 8 }, { t: 'movh', x: 160, y: 128, r: 48, v: 8 }] });
  R('CÁMARA DEL SALTO', 3, 1, [T, T, Rr, Rr, Rr, Rr, Rr, Rr, Rr, Rr, Rr, Rr, '..............####.............#', '..............####.............#', '..............####.............#', '..............####.............#', T, T, T, T, T, T], { win: [[4, 6], [10, 6], [21, 6], [27, 6]], start: { x: 16, y: 112 }, objs: [o(16, 26, 14, { txt: '¡DOBLE SALTO! PULSA SALTO OTRA VEZ EN EL AIRE.' }), o(1, 15, 10)], ents: [e_(0, 20, 14)] });
  R('POZO ANTIGUO', 0, 1, [T, T, L.slice(0, 26) + '######', L.slice(0, 26) + '######', L, L, L, L, L, '#......=======..................', L, L, L, L, L, '#..............#####............', '#..............#####............', '#..............#####.......#####', '#..............#####.......#####', '#..............#####.......#####', '#####!!#########################', '#####!!#########################'], { sky: x => x < 16 ? 6 : 8, win: [[3, 12], [10, 12], [21, 11]], start: { x: 220, y: 120 }, objs: [o(3, 10, 7, { n: 1 }), o(1, 8, 7), o(1, 23, 18)], ents: [e_(1, 6, 4), e_(0, 9, 18, { d: 1 })] });
  R('EL LAGO', 0, 2, ['#####!!#########################', ...Array(5).fill('#....!!........................#'), '#====!!==.......................', L, L, ...Array(2).fill('#...............################'), ...Array(8).fill('#wwwwwwwwwwwwwww################'), T, T, T], { win: [[12, 3], [19, 3], [25, 3]], start: { x: 40, y: 32 }, objs: [o(1, 3, 17), o(1, 8, 17), o(2, 12, 17)], ents: [e_(1, 24, 3)] });
  R('ARMERÍA', 1, 2, [T, E, E, E, E, E, Rr, Rr, Rr, ...Array(2).fill('########.......................#'), '########.....======............#', ...Array(4).fill('########.......................#'), '########=====..................#', ...Array(3).fill('########.......................#'), '################%%%%############', T], { win: [[10, 4], [16, 4], [22, 4], [21, 13]], start: { x: 16, y: 56 }, objs: [o(17, 15, 9, { txt: '¡DISPARO! BOTÓN DERECHO PARA DISPARAR.' }), o(7, 10, 18), o(13, 20, 18), o(12, 26, 18), o(12, 26, 16), o(1, 28, 18), o(20, 28, 16, { txt: '¡ESCALAR! PÉGATE A UN MURO Y SUBE. SALTA PARA DESPEGARTE.' })], ents: [{ t: 'heavy', x: 112, y: 144 }, e_(2, 21, 18)] });
  R('LA GRIETA', 2, 0, [T, T, E, E, E, E, '#######........................#', Rr, Rr, ...Array(3).fill('#######........................#'), ...Array(2).fill('#######.....!#####.............#'), '#######.....!#####.......=====.#', ...Array(3).fill('#######.....!#####.............#'), '#######.....!#####......====...#', '#######.....!#####.............#', '#########################....###', '#########################....###'], { sky: x => x < 8 ? 2 : x < 18 ? 7 : 5, win: [[8, 9], [20, 8], [27, 9]], start: { x: 60, y: 56 }, objs: [o(6, 3, 7), o(1, 26, 12), o(21, 15, 10, { txt: '¡FLOTAR! MANTÉN SALTO AL CAER PARA PLANEAR.' })], ents: [e_(1, 22, 4)] });
  R('EL GUARDIÁN', 1, 0, [T, T, ...Array(5).fill(L.slice(0, 31) + '#'), L, L, '#...======............##########', ...Array(6).fill(L.slice(0, 31) + '#'), ...Array(4).fill('#....................###########'), T, T], { win: [[5, 4], [12, 4], [19, 4], [5, 13], [12, 13]], start: { x: 200, y: 56 }, goal: 0, music: 1, objs: [o(5, 3, 18), o(3, 6, 7, { n: 2 })], ents: [e_(3, 12, 3)] });
  p.settings.abil = [0, 0, 0, 0, 0, 0, 0, 1, 1, 0]; p.settings.energy = 5; p.settings.cont = 9; p.settings.back = 1;
  const tp = cover(['CRIPTA', 'NEGRA'], 5, 4);
  Object.assign(p.screens.title, { kind: 'px', frames: [tp.enc()] }); p.settings.titleRow = 24; p.settings.startRow = 22; p.settings.recRow = 24; return p;
};
// ---------- 3. adventure ----------
const HERO = [B0, PL[1], PL[2]].map(f => Array(256).fill(0).concat(f)), KEEPER = [FL32, wag(FL32)];
const CURSOR = spr(`
1...............
11..............
121.............
1221............
12221...........
122221..........
1222221.........
12222221........
122222221.......
12222111........
122121..........
11.121..........
1...121.........
....121.........
.....1..........
................`);
S.adv = () => {
  seed = 5; const p = C.newProject(2); p.title = 'LA LLAMA DORMIDA'; const s = p.sprites; s.hero = { cols: [1, 15], frames: HERO }; s.cursor = { cols: [1, 15], frames: [CURSOR] };
  p.enemies = [Object.assign(C.newEnemy('Llama anciana', 16, 32), { frames: KEEPER, cols: [1, 15] })];
  const pic = (fn) => { const q = new Pic(16, 16, 0); fn(q); return [...q.d]; };
  p.items = [{ name: 'LLAVE', desc: 'UNA LLAVE OXIDADA.', art: Q.key }, { name: 'CHISPA', desc: 'UNA CHISPA TIBIA. TODAVÍA RESPIRA.', art: pic(q => q.poly([[7, 0], [9, 5], [14, 7], [9, 9], [7, 14], [5, 9], [0, 7], [5, 5]], 9).disc(7, 7, 2, 15)) }, { name: 'ESLABÓN', desc: 'UN ESLABÓN DE LA CADENA DEL PATIO.', art: pic(q => q.disc(7, 7, 6, 14, 5).disc(7, 7, 5, 14, 3)) }];
  p.flags = ['Hoguera encendida', 'Hablaste con la llama', 'Introducción vista', 'Cofre abierto', 'Portón abierto'];
  const B32 = (n, t) => Array(n).fill(t), gate = (q, x, y, open) => { q.rect(x, y + 10, 32, 38, 12).disc(x + 15, y + 15, 16, 12); q.rect(x + 2, y + 12, 28, 36, 1).disc(x + 15, y + 15, 14, 1); if (!open) for (let i = 0; i < 4; i++) q.rect(x + 6 + i * 6, y + 6, 1, 42, 4); return q; };
  const chest = (q, x, y) => q.rect(x, y, 28, 16, 1).rect(x + 1, y + 1, 26, 5, 6).rect(x + 1, y + 7, 26, 8, 6).rect(x + 12, y + 5, 4, 5, 10);
  // the yard: lava moves in four frames
  const yard = paintRows([...B32(2, '................................'), '######..........................', '######..........................', '######..........................', ...B32(3, '................................'), ...B32(4, '..PPPP..........................'), '########~~~~~###################', '########~~~~~###################', ...B32(2, F)], { sky: x => x < 14 ? 6 : x < 22 ? 4 : 7, win: [[10, 7], [16, 6], [20, 8]] });
  const A4 = [0, 1, 2, 3].map(f => { const q = yard[f & 1].copy(); for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < 64; j++) { const t = T(i & 1, 3 + (k & 1)); if (t[j] === 1) q.set(56 + i * 8 + (j & 7), k * 8 + (j >> 3), 1); } gate(q, 208, 48); chest(q, 120, 80); q.rect(66 + f * 9, 92 - f * 4, 2, 2, 11).rect(100 - f * 7, 86 - (f ^ 2) * 5, 2, 2, 10); return q.enc(); });
  // the hall
  const hall = paintRows([F, F, ...B32(9, '#..............................#'), '#..............................#', ...B32(4, F)], { win: [[4, 3], [12, 3], [20, 3]] })[0]; hall.rect(0, 0, 0, 0, 0); gate(hall, 16, 48, 1); hall.rect(136, 84, 32, 4, 14).rect(134, 88, 36, 3, 14); for (let y = 16; y < 96; y += 8) for (let j = 0; j < 64; j++) if (T(0, 3 + (y >> 3 & 1))[j] === 1) hall.set(216 + (j & 7), y + (j >> 3), 1);
  // the fire room, asleep and awake
  const fire = (on, f) => { const q = paintRows([F, F, ...B32(10, '##............................##'), ...B32(4, F)], { win: [[8, 4], [22, 4]] })[0]; q.rect(96, 80, 64, 16, 1).rect(96, 80, 64, 2, 3).rect(98, 83, 60, 1, 12).rect(104, 72, 48, 8, 14).rect(108, 70, 40, 2, 14); if (on) { const w = f ? 3 : -3; q.poly([[108, 70], [104, 50], [116, 56], [122 + w, 26], [134, 48], [142 - w, 36], [148, 54], [146, 70]], 9).poly([[116, 70], [118, 56], [128 + w, 42], [136, 58], [138, 70]], 11); } else q.rect(114, 66, 28, 4, 6); for (let y = 16; y < 96; y += 8) for (let j = 0; j < 64; j++) if (T(0, 3 + (y >> 3 & 1))[j] === 1) q.set(40 + (j & 7), y + (j >> 3), 1); return q.enc(); };
  const mkR = (n, img, x) => Object.assign(C.newRoom(p, n), { kind: 'px', frames: img, beh: C.z(512), spd: 12 }, x); let id = 1; const sp = (name, x, y, w, h, wx, wy, e) => Object.assign({ id: id++, name, x, y, w, h, wx, wy, look: 0 }, e);
  const A = mkR('PATIO', A4, { start: { x: 180, y: 97 }, ftop: 97, fbot: 97, music: 0 });
  A.spots = [sp('LA LAVA', 8, 12, 5, 2, 120, 97), sp('PORTÓN', 26, 6, 4, 6, 224, 97), sp('EL CASTILLO', 14, 4, 11, 5, 0, 0), sp('COFRE', 15, 10, 4, 2, 134, 97), sp('CADENAS', 7, 0, 3, 5, 0, 0), sp('ESLABÓN', 2, 10, 2, 2, 28, 97, { look: 1, item: 2, ax: 6, ay: 10 })];
  const D = mkR('SALÓN', [hall.enc()], { start: { x: 40, y: 97 }, ftop: 97, fbot: 97, music: 1 });
  D.spots = [sp('SALIDA', 2, 6, 4, 6, 36, 97), sp('CADENA', 26, 2, 3, 10, 218, 97), sp('PEDESTAL', 17, 10, 4, 2, 150, 97), sp('CHISPA', 18, 8, 2, 2, 150, 97, { look: 1, item: 1, ax: 18, ay: 8 }), sp('LLAMA ANCIANA', 11, 8, 2, 4, 110, 97, { look: 2, chr: 0, cx: 96, cy: 97 }), sp('VENTANA', 12, 3, 2, 3, 108, 97)];
  const G = mkR('SALA DEL FUEGO', [fire()], { start: { x: 48, y: 97 }, ftop: 97, fbot: 97, music: 1 }), H = mkR('EL FUEGO DESPIERTA', [fire(1, 0), fire(1, 1)], { start: { x: 80, y: 97 }, ftop: 97, fbot: 97, music: 4, spd: 10 });
  G.spots = [sp('HOGUERA', 12, 6, 8, 6, 84, 97), sp('CADENA', 4, 2, 3, 10, 48, 97)]; H.spots = [sp('LA HOGUERA', 12, 3, 8, 9, 84, 97)];
  const ru = (spot, verb, acts, conds = [], item = 0) => ({ spot, verb, item, conds, acts }), txt = (t) => [1, t], sid = (r, n) => r.spots.find(q => q.name === n).id;
  A.rules = [ru(0, 3, [txt('EL FUEGO DEL CASTILLO LLEVA TRES NOCHES DORMIDO. HAY QUE DESPERTARLO.'), [4, 2]], [[4, 2]]), ru(sid(A, 'LA LAVA'), 0, [txt('BURBUJEA SIN PRISA.')]), ru(sid(A, 'LA LAVA'), 1, [txt('MEJOR NO TOCARLA.')]), ru(sid(A, 'CADENAS'), 0, [txt('RECHINAN CON EL VIENTO.')]), ru(sid(A, 'EL CASTILLO'), 0, [txt('SIN FUEGO, SUS VENTANAS SE VEN FRÍAS.')]),
    ru(sid(A, 'ESLABÓN'), 1, [txt('UN ESLABÓN SUELTO. PUEDE SERVIR DE PALANCA.'), [2, 2], [11, '0:' + sid(A, 'ESLABÓN')]]),
    ru(sid(A, 'COFRE'), 0, [txt('LA TAPA ESTÁ ATORADA.')], [[4, 3]]), ru(sid(A, 'COFRE'), 2, [txt('HACES PALANCA CON EL ESLABÓN... ¡UNA LLAVE!'), [3, 2], [2, 0], [4, 3]], [[4, 3]], 2), ru(sid(A, 'COFRE'), 1, [txt('NO CEDE. HACE FALTA UNA PALANCA.')], [[4, 3]]), ru(sid(A, 'COFRE'), 1, [txt('YA NO QUEDA NADA.')]),
    ru(sid(A, 'PORTÓN'), 0, [txt('CERRADO CON LLAVE.')], [[4, 4]]), ru(sid(A, 'PORTÓN'), 2, [[7, 7], txt('LA LLAVE GIRA CON UN CRUJIDO.'), [3, 0], [4, 4], [6, 1, 44, 97]], [], 0), ru(sid(A, 'PORTÓN'), 1, [[7, 7], [6, 1, 44, 97]], [[3, 4]]), ru(sid(A, 'PORTÓN'), 1, [txt('ESTÁ CERRADO CON LLAVE.')])];
  D.rules = [ru(sid(D, 'SALIDA'), 1, [[6, 0, 220, 97]]), ru(sid(D, 'LLAMA ANCIANA'), 1, [txt('LLAMA: LA HOGUERA SE DURMIÓ Y YO YA NO SUBO CADENAS. LLÉVALE LA CHISPA DEL PEDESTAL.'), [4, 1]], [[4, 1]]), ru(sid(D, 'LLAMA ANCIANA'), 1, [txt('LLAMA: LLEVA LA CHISPA ARRIBA, POR FAVOR.')]), ru(sid(D, 'LLAMA ANCIANA'), 0, [txt('ES MUY VIEJA. APENAS HUMEA.')]),
    ru(sid(D, 'CHISPA'), 1, [txt('TOMAS LA CHISPA CON CUIDADO.'), [2, 1], [11, '1:' + sid(D, 'CHISPA')]], [[3, 1]]), ru(sid(D, 'CHISPA'), 1, [txt('MEJOR PREGUNTAR PRIMERO A LA LLAMA.')]), ru(sid(D, 'VENTANA'), 0, [txt('AFUERA TODO ESTÁ QUIETO.')]), ru(sid(D, 'PEDESTAL'), 0, [txt('PIEDRA TIBIA.')]), ru(sid(D, 'CADENA'), 0, [txt('SUBE A LA SALA DEL FUEGO.')]), ru(sid(D, 'CADENA'), 1, [[6, 2, 48, 97]])];
  G.rules = [ru(sid(G, 'CADENA'), 1, [[6, 1, 206, 97]]), ru(sid(G, 'HOGUERA'), 0, [txt('CENIZA FRÍA. LE FALTA UNA CHISPA.')]), ru(sid(G, 'HOGUERA'), 1, [txt('SOPLAS. NO PASA NADA.')]), ru(sid(G, 'HOGUERA'), 2, [[3, 1], [7, 6], [4, 0], [6, 3, 90, 97]], [], 1)];
  H.rules = [ru(0, 3, [txt('¡EL FUEGO DESPIERTA! TODO EL CASTILLO SE ILUMINA.'), [13, 60], [8]])];
  p.rooms = [A, D, G, H]; p.music.songs[1].tempo = 9; p.settings.cont = 0; p.texts = { win: '¡EL FUEGO VOLVIÓ A ARDER!' };
  const tp = cover(['LA LLAMA', 'DORMIDA'], 9, 6, { 9: 4, 5: 13, 4: 1, 13: 4, 7: 11 });
  Object.assign(p.screens.title, { kind: 'px', frames: [tp.enc()] }); p.settings.titleRow = 24; p.settings.startRow = 22; return p;
};
// ---------- 4. pinball, two screens ----------
S.pin = () => {
  seed = 3; const p = C.newProject(3); p.title = 'DRAGÓN DE NEÓN'; const s = p.sprites; s.ball = { cols: [15, 8], frames: [spr('..1111..........\n.111111.........\n11111111........\n11111111........\n11111111........\n11111111........\n.111111.........\n..1111..........\n' + '................\n'.repeat(8))] };
  const flp = (dy) => { const q = new Array(512).fill(0); for (let x = 0; x < 31; x++) { const c = 8 + dy * (x - 4) / 27, r = 4 - x / 27 * 1.8; for (let y = 0; y < 16; y++) if (Math.abs(y - c) <= r && !(x < 1 && Math.abs(y - c) > 2)) q[y * 32 + x] = 1; } return q; }; s.flipper = { cols: [10, 8], frames: [flp(7), flp(0), flp(-7)] };
  p.enemies = [en('Murciélago', bat, [13, 15], { pts: 50 })];
  const B = (c1, c2, c3) => { const q = new Pic(16, 16, 1); q.disc(7, 7, 7, c1).disc(7, 7, 5, 1).disc(7, 7, 4, c2).disc(7, 7, 1, c3); q.enc(); return [...q.d]; }, box = (c1, c2) => { const q = new Pic(16, 16, 1); q.rect(1, 1, 14, 14, c1).rect(3, 3, 10, 10, c2); q.enc(); return [...q.d]; }, lane = (c) => { const q = new Pic(16, 16, 1); q.poly([[7, 2], [13, 8], [7, 14], [2, 8]], c); q.enc(); return [...q.d]; }, hole = (c) => { const q = new Pic(16, 16, 1); q.disc(7, 7, 7, c).disc(7, 7, 5, 1); q.enc(); return [...q.d]; }, spin = (a) => { const q = new Pic(16, 16, 1); if (a) q.rect(6, 1, 4, 14, 7); else q.rect(1, 6, 14, 4, 7); q.enc(); return [...q.d]; };
  Object.assign(p.objArt, { 1: [B(8, 9, 15), B(15, 11, 8)], 2: [box(10, 11), box(4, 1)], 3: [lane(4), lane(11)], 4: [hole(13), hole(15)], 5: [spin(0), spin(1)] });
  // outline of the table: everything outside the polygon is wall
  const frame = (poly, extra) => { const q = new Pic(256, 176, 4); for (let y = 0; y < 176; y += 8) for (let x = (y >> 3 & 1) * 8; x < 256; x += 16) q.rect(x + 3, y + 3, 2, 2, 5); q.poly(poly, 1); extra(q); return q; };
  const beh = (q, sp) => { const b = C.z(32 * 22); for (let y = 0; y < 22; y++) for (let x = 0; x < 32; x++) { let any = 0, c8 = 0, c13 = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = q.d[(y * 8 + j) * 256 + x * 8 + i]; if (v !== 1) any = 1; if (v === 8) c8++; if (v === 13) c13++; } b[y * 32 + x] = any ? (c13 > 3 ? 8 : c8 > 3 ? 6 : 5) : 0; } return b; };
  const dragon = (q, x, y) => { [[0, 0, 26], [22, 8, 18]].forEach(([dx, dy, r]) => q.disc(x + dx, y + dy, r, 12, r - 2)); };
  const topP = [[24, 176], [24, 60], [30, 36], [44, 18], [66, 8], [206, 8], [228, 16], [242, 34], [248, 60], [248, 176]], botP = [[24, 0], [24, 118], [98, 160], [98, 176], [146, 176], [146, 160], [218, 118], [218, 0]];
  const top = frame(topP, q => { q.rect(232, 56, 4, 120, 14); });
  const bot = frame(botP, q => { q.rect(232, 0, 4, 176, 14).rect(236, 0, 12, 176, 1).rect(236, 164, 12, 12, 4); q.rect(218, 0, 14, 118, 1).poly([[218, 118], [232, 110], [232, 176], [146, 176], [146, 160]], 4); });
  const W = (s, p, c, b, th = 4) => ({ s, p, c, b, th });
  const deco = (q, f) => { const c = q.copy(); for (let i = 0; i < 6; i++) { const on = (i + f) % 4 === 0; c.rect(4, 14 + i * 26, 12, 6, on ? 11 : 6); } return c.enc(); };
  const mkT = (n, q, x) => Object.assign(C.newRoom(p, n), { kind: 'px', frames: [0, 1, 2, 3].map(f => deco(q, f)), beh: beh(q), spd: 12, music: 1 }, x);
  const Tt = mkT('MESA ALTA', top, { objs: [o(1, 12, 9), o(1, 18, 9), o(1, 15, 13), o(3, 10, 3, { n: 0 }), o(3, 14, 3, { n: 0 }), o(3, 18, 3, { n: 0 }), o(2, 8, 17, { n: 0 }), o(2, 11, 18, { n: 0 }), o(4, 24, 9, { n: 5 }), o(5, 5, 9)], ents: [{ t: 'mover', i: 0, x: 80, y: 128, r: 80, v: 2 }], walls: [W('poly', [24, 130, 44, 150, 24, 170], 8, 6), W('poly', [232, 120, 214, 140, 232, 160], 8, 6), ...[74, 106, 138, 170].map(x => W('rect', [x, 22, x + 4, 38], 14, 5))] });
  const Tb = mkT('MESA BAJA', bot, { objs: [o(2, 10, 4, { n: 1 }), o(2, 14, 3, { n: 1 }), o(2, 18, 4, { n: 1 }), o(1, 14, 9)], ents: [{ t: 'flipL', x: 88, y: 154 }, { t: 'flipR', x: 155, y: 154 }], walls: [W('poly', [48, 76, 48, 108, 72, 122], 13, 8), W('poly', [194, 76, 194, 108, 170, 122], 13, 8), W('rect', [36, 70, 40, 110], 14, 5), W('rect', [204, 70, 208, 110], 14, 5)] });
  // one-way gate that keeps the ball out of the launch lane once it is in play
  for (let x = 29; x < 31; x++) { for (const y of [7]) { Tt.beh[y * 32 + x] = 1; } } Tt.frames = Tt.frames.map(f => { const d = Pic.prototype.copy.call({ w: 256, h: 176, d: C.imgDec(f, 256 * 176) }); d.rect(236, 57, 12, 2, 3); return d.enc(); });
  p.rooms = [Tt, Tb]; Object.assign(p.settings, { ballStart: { x: 242, y: 156, room: 1 }, hud: [11, 1], back: 1, pHollow: 1 });
  const tp = titlePic('DRAGÓN', 'DE NEÓN', 13, 4, q => { q.disc(128, 124, 30, 12, 24).disc(128, 124, 18, 8, 14).disc(128, 124, 8, 15); q.line(40, 148, 84, 160, 10, 4).line(214, 148, 170, 160, 10, 4); });
  Object.assign(p.screens.title, { kind: 'px', frames: [tp.enc()] }); p.settings.titleRow = 24; p.settings.startRow = 21; p.settings.recRow = 23; return p;
};
S.make = (g) => S[C.GENRES[g].k]();
root.CVSamples = S; if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
