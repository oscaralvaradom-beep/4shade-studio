const fs = require('fs'), path = require('path'), zlib = require('zlib'), W = path.join(__dirname, '..');
const C = require(W + '/web/core.js'), CV = require(W + '/web/cvemu.js');
const TPL = {}; for (const k of ['plat', 'adv', 'pin']) TPL[k] = fs.readFileSync(`${W}/engine/${k}.bin`);
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png(file, fbs, cols = 1, z = 2) { const rows = Math.ceil(fbs.length / cols), w = 256 * cols * z, h = 192 * rows * z, raw = Buffer.alloc((w * 3 + 1) * h), pal = C.PALS.opaca.c.map(s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)));
  fbs.forEach((fb, n) => { const ox = (n % cols) * 256 * z, oy = (n / cols | 0) * 192 * z; for (let y = 0; y < 192 * z; y++) for (let x = 0; x < 256 * z; x++) { const c = pal[fb[(y / z | 0) * 256 + (x / z | 0)]], o = (oy + y) * (w * 3 + 1) + 1 + (ox + x) * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; } });
  const ch = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; }, ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw, { level: 3 })), ch('IEND', Buffer.alloc(0))])); }
const sym = (g) => { const o = {}; for (const m of fs.readFileSync(`${W}/engine/obj/${g}.map`, 'utf8').matchAll(/^\s+([0-9A-F]{8})\s+_(\w+)/gm)) o[m[2]] = parseInt(m[1], 16); for (const l of fs.readFileSync(`${W}/engine/obj/${g}.sym`, 'utf8').matchAll(/^\s+\d+ _(\w+)\s+([0-9A-F]+)/gm)) if (!(l[1] in o)) o['$' + l[1]] = parseInt(l[2], 16); return o; };
module.exports = { C, CV, TPL, png, sym, run(e, n, k = {}) { for (let i = 0; i < 6; i++) e.setKey(i, !!k[i]); for (let i = 0; i < n; i++) e.runFrame(); } };
