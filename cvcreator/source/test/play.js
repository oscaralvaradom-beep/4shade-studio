// helpers to play with a script and look inside the machine
const U = require('./util.js'), S = require('../web/samples.js');
module.exports = (p, g, opt) => { const rom = U.C.build(U.TPL, p, opt), k = U.C.engineOf(p.genre), s = U.sym(k), e = new U.CV(rom), sg = (v, b) => v & (1 << (b - 1)) ? v - (1 << b) : v;
  const G = { e, s, shots: [], b: (n, o = 0) => { if (s[n] === undefined) throw new Error('sym ' + n); return e.rb(s[n] + o); }, w: (n, o = 0) => sg(e.rb(s[n] + o) | e.rb(s[n] + o + 1) << 8, 16), poke: (n, v, o = 0) => e.wb(s[n] + o, v & 255), pokew: (n, v) => { e.wb(s[n], v & 255); e.wb(s[n] + 1, (v >> 8) & 255); },
    run: (n, ks = '') => { const m = { u: 0, r: 1, d: 2, l: 3, a: 4, b: 5 }, h = {}; for (const c of ks) h[m[c]] = 1; U.run(e, n, h); return G; }, snap: () => { G.shots.push(e.fb.slice()); return G; }, png: (f, c = 3) => U.png(f, G.shots, c, 1),
    put: (x, y) => { G.pokew('X', x << 4); G.pokew('Y', y << 4); G.pokew('vx', 0); G.pokew('vy', 0); }, act: (i) => { const a = s.act + i * 19; return { on: e.rb(a), x: e.rb(a + 1), y: e.rb(a + 2), type: e.rb(a + 3), st: e.rb(a + 9) }; } };
  return G; };
