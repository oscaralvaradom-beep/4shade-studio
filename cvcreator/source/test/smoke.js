const { C, CV, TPL, png, run } = require('./util.js'), S = require('../web/samples.js');
const shots = [];
for (const g of [0, 1, 2, 3]) {
  const p = S.make(g); const t = Date.now(), rom = C.build(TPL, p); console.log(C.GENRES[g].name, C.last.size, 'home', C.last.home, 'data', C.last.data, 'code', C.last.code, C.last.warn, (Date.now() - t) + ' ms');
  require('fs').writeFileSync(`/tmp/s${g}.rom`, rom);
  const e = new CV(rom); run(e, 110); shots.push(e.fb.slice()); run(e, 5, { 4: 1 }); run(e, 250); shots.push(e.fb.slice()); run(e, 40, { 1: 1 }); shots.push(e.fb.slice()); console.log('  fast', e.fast, Object.entries(e.fastAt).map(([a, n]) => (+a).toString(16) + ':' + n).join(' '), 'pc', e.pc.toString(16), 'sp', e.sp.toString(16));
}
png('/tmp/smoke.png', shots, 3, 2);
