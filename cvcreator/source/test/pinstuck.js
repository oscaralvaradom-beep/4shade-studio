// Random pinball tables: the ball must never stay trapped. node test/pinstuck.js <first seed> <count> [radius of the ball drawing]
const play = require('./play.js'), S = require('../web/samples.js'), C = require('../web/core.js'), fs = require('fs');
const src = fs.readFileSync(__dirname + '/../web/app/60-project.js', 'utf8').split('\n').filter(l => /^const (TW|TABLE_TOP|TABLE_BOT) = /.test(l)).join('\n');
const TABLE_BOT = new Function('C', src + '; return TABLE_BOT;')(C), z = (n) => new Array(n).fill(0);
const [s0, count, D = 8] = process.argv.slice(2).map(Number); let drops = 0, worst = 0; const bad = [];
for (let s = s0; s < s0 + count; s++) {
  let q = s * 7919 + 1; const rnd = (n) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return (q >> 8) % n; };
  const p = S.make(3), r = p.rooms[0]; p.rooms = [r]; r.kind = 'px'; r.frames = [C.blankImg(256 * 176)]; r.beh = z(704); r.walls = TABLE_BOT(true); r.objs = []; delete r.up; delete r.down;
  r.ents = [{ t: 'flipL', x: 88, y: 154 }, { t: 'flipR', x: 155, y: 154 }]; p.settings.ballStart = { x: 242, y: 156, room: 0 };
  const f = z(256), o = (16 - D) >> 1; for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) if (Math.hypot(x + .5 - D / 2, y + .5 - D / 2) <= D / 2) f[(y + o) * 16 + x + o] = 1; p.sprites.ball.frames = [f];
  if (s) { for (let i = 0; i < 7; i++) { const x = 28 + rnd(190), y = 24 + rnd(120), k = rnd(4), b = [5, 5, 6, 7, 8, 9][rnd(6)], e = () => [rnd(61) - 30, rnd(61) - 30];
      const [a, c] = [e(), e()]; r.walls.push(k === 0 ? { s: 'line', p: [x, y, x + a[0], y + a[1]], c: 11, b, th: 4 } : k === 1 ? { s: 'arc', p: [x, y, x + a[0], y + a[1], x + c[0], y + c[1]], c: 11, b, th: 4 } : k === 2 ? { s: 'disc', p: [x, y, x + 4 + rnd(10), y], c: 11, b } : { s: 'poly', p: [x, y, x + a[0], y + a[1], x + c[0], y + c[1]], c: 11, b }); }
    if (s % 3 === 0) r.walls.push({ s: 'rect', p: [236, 130 + rnd(20), 240, 154], c: 11, b: 5 }); if (s % 4 === 0) p.settings.ballStart.x += rnd(9) - 4; for (let i = 0; i < 3; i++) r.objs.push({ t: 1 + rnd(2), x: 5 + rnd(20), y: 3 + rnd(13), n: 0 }); }
  let g; try { g = play(p, 3); } catch (e) { console.log('mesa', s, 'no se arma:', e.message); continue; }
  g.run(110); g.run(5, 'a'); g.run(150);
  for (let d = 0; d < 9; d++) { const x = d < 4 ? 238 + rnd(9) : 28 + rnd(200), y = d < 4 ? 70 + rnd(94) : 20 + rnd(140), mash = d & 1; if (g.b('state') === 9 || g.b('state') > 2) continue; g.poke('balls', 9); g.poke('state', 1); g.pokew('X', x << 6); g.pokew('Y', y << 6); g.pokew('vx', 0); g.pokew('vy', 0);
    let ax = x, ay = y, c = 0, m = 0; for (let i = 0; i < 900; i++) { g.run(1, mash ? (i % 14 < 7 ? 'a' : 'b') : ''); const a = g.b('bx'), b = g.b('by'); if (g.b('state') !== 1) break; if (Math.abs(a - ax) > 12 || Math.abs(b - ay) > 12) { ax = a; ay = b; c = 0; } else m = Math.max(m, ++c); }
    drops++; worst = Math.max(worst, m); if (m > 600) bad.push([s, x, y, ax, ay, mash ? 'mash' : '']); g.poke('state', 1); g.pokew('X', 120 << 6); g.pokew('Y', 175 << 6); g.pokew('vy', 400); g.run(110); }
}
console.log(`D${D} mesas ${s0}-${s0 + count - 1}: ${drops} bolas, atoradas más de 10 s: ${bad.length}, peor ${(worst / 60).toFixed(1)} s`, bad.slice(0, 8).map(b => b.join(',')).join(' | '));
