// CVCreator · ROM configuration block shared by the exporter and the C engine (engine/cfg.h is generated from it).
// [name, bytes]: 1 = u8, 2 = u16, 3 = far pointer (bank, lo, hi)
(function (root) {
const CFG_AT = 0x8040;
const F = [
  ['genre', 1], ['boot', 1], ['bootArg', 1], ['bankBase', 1], ['nRooms', 1], ['nTs', 1],
  ['rooms', 2], ['tsDir', 2], ['etypes', 2], ['texts', 3], ['music', 3], ['font', 3],
  ['txtCol', 1], ['hudCol', 1], ['backdrop', 1],
  ['splash', 2], ['splashT', 1], ['splashFx', 1], ['title', 2], ['titleRow', 1], ['startRow', 1], ['startFix', 1], ['recRow', 1],
  ['nStory', 1], ['story', 8], ['over', 2], ['win', 2], ['pause', 2], ['scoreRow', 1], ['trans', 1], ['transSpd', 1],
  ['musTitle', 1], ['musOver', 1], ['musWin', 1], ['musBoss', 1], ['sound', 1],
  // platform / metroidvania
  ['plGfx', 3], ['plC1', 1], ['plC2', 1], ['misc', 3], ['mc', 8], ['pSpeed', 1], ['pAccel', 1], ['pJump', 1], ['pJumpHi', 1], ['pGrav', 1], ['pFall', 1], ['glide', 1], ['fuel', 1],
  ['lives', 1], ['energy', 1], ['invT', 1], ['abil', 2], ['shotV', 1], ['shotT', 1], ['shotMax', 1], ['hazard', 1], ['hbL', 1], ['hbR', 1], ['hbY', 1],
  ['hudTop', 1], ['hudBig', 1], ['hudShow', 1], ['start', 1], ['contN', 1], ['ebV', 1], ['pushV', 1], ['throwV', 1],
  // adventure
  ['nItems', 1], ['itemGfx', 3], ['hero', 1], ['heroV', 1], ['curV', 1], ['panCol', 1], ['selCol', 1], ['startX', 1], ['startY', 1], ['typeT', 1],
  // pinball
  ['pinGrav', 1], ['pinMax', 1], ['pinBounce', 1], ['pinFlip', 1], ['pinFlipT', 1], ['pinBump', 1], ['pinSling', 1], ['pinLaunch', 1], ['pinBalls', 1], ['pinSave', 1], ['pinTilt', 1], ['pinExtra', 1],
  ['ptBump', 1], ['ptSling', 1], ['ptTarget', 1], ['ptBank', 1], ['ptLane', 1], ['ptLanes', 1], ['ptSpin', 1], ['ptHole', 1], ['pinFric', 1], ['pinBoost', 1],
  ['ballX', 1], ['ballY', 1], ['ballE', 1], ['ballPts', 16],
];
const off = {}; let o = 0; F.forEach(([n, s]) => { off[n] = [o, s]; o += s; });
const D = { CFG_AT, FIELDS: F, off, size: o };
D.header = () => '/* generated from web/cfgdef.js */\ntypedef struct { u8 bank; const u8 *p; } far_t;\nstruct cfg {\n' + F.map(([n, s]) => `  ${s === 1 ? 'u8 ' + n : s === 2 ? 'u16 ' + n : s === 3 ? 'far_t ' + n : `u8 ${n}[${s}]`};`).join('\n') + '\n};\n#define CFG ((const struct cfg *)0x' + CFG_AT.toString(16) + ')\n#define CFG_BALLPTS #0x' + (CFG_AT + off.ballPts[0]).toString(16) + '\n';
if (o > 0xC0) throw new Error('configuration block is full: ' + o);
root.CVCfg = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
