const { C, CV, TPL, png, run } = require('./util.js'), S = require('../web/samples.js'); const g = +process.argv[2], p = S.make(g), shots = [];
if (g !== 3) { const e = new CV(C.build(TPL, p)); run(e, 110); shots.push(e.fb.slice()); }
p.rooms.forEach((r, i) => { const e = new CV(C.build(TPL, p, { boot: 2, arg: i })); run(e, 170); shots.push(e.fb.slice()); }); console.log(C.last.size, C.last.tiles, C.last.warn, C.last.home); png(`/tmp/r${g}.png`, shots, 3, 2);
