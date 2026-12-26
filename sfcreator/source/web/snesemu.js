// SFCreator · Super Nintendo emulator used by «Probar»: bus, DMA/HDMA, video and controls.
(function (root) {
const CPU = root.SNCPU || require('./snescpu.js'), APU = root.SNAPU || require('./snesapu.js');
const LUT = []; // colour tables by brightness, made when needed
function lut(b) { if (LUT[b]) return LUT[b]; const t = new Uint32Array(32768); for (let i = 0; i < 32768; i++) { const c = (v) => { v = Math.round(v * b / 15); return v << 3 | v >> 2; }; t[i] = b ? 0xFF000000 | c(i >> 10 & 31) << 16 | c(i >> 5 & 31) << 8 | c(i & 31) : 0xFF000000; } return LUT[b] = t; }
const Z1 = { b: [[7, 10], [6, 9], [2, 4]], o: [3, 5, 8, 11] }, Z0 = { b: [[7, 10], [6, 9], [2, 5], [1, 4]], o: [3, 6, 8, 11] }, Z2 = { b: [[4, 8], [2, 6]], o: [3, 5, 7, 9] }, Z7 = { b: [[4, 4]], o: [3, 5, 7, 9] };
const OSZ = [[8, 8, 16, 16], [8, 8, 32, 32], [8, 8, 64, 64], [16, 16, 32, 32], [16, 16, 64, 64], [32, 32, 64, 64], [16, 32, 32, 64], [16, 32, 32, 32]];
class SNES {
  constructor(rom, sram, rate) {
    this.rom = rom; this.wram = new Uint8Array(0x20000); this.sram = sram || new Uint8Array(0x8000); this.vram = new Uint8Array(65536); this.v16 = new Uint16Array(this.vram.buffer); this.cg = new Uint16Array(256); this.oam = new Uint8Array(544); this.fb = new Uint32Array(256 * 224); this.keys = [0, 0]; this.apu = new APU(rate); this.cpu = new CPU(this); this.frame = 0; this.line = 0; this.r21 = new Uint8Array(64); this.r42 = new Uint8Array(32); this.dma = new Uint8Array(128); this.dma.fill(255);
    this.hd = Array.from({ length: 8 }, () => ({ on: false, a: 0, n: 0, go: false, ind: 0 })); this.bgh = [0, 0, 0, 0]; this.bgv = [0, 0, 0, 0]; this.old = 0; this.old2 = 0; this.m7 = new Int32Array(8); this.m7l = 0; this.cga = 0; this.cgl = 0; this.cgf = 0; this.va = 0; this.vb = 0; this.oa = 0; this.ol = 0; this.fix = 0; this.wa = 0; this.nmiF = 0; this.irqF = 0; this.mdr = 0; this.mul = 0; this.div = 0; this.joy = [0, 0]; this.jsh = [0, 0]; this.vbl = false; this.apuC = 0; this.lineC = 0; this.lineW = 0;
    this.mc = new Uint16Array(256); this.mz = new Uint8Array(256); this.ml = new Uint8Array(256); this.sc = new Uint16Array(256); this.sz = new Uint8Array(256); this.sl = new Uint8Array(256); this.ob = new Uint16Array(256); this.oz = new Uint8Array(256); this.win = Array.from({ length: 6 }, () => new Uint8Array(256)); this.lost = 0; this.dmaBad = 0; this.dmaBytes = 0; this.cpu.reset(); this.r21[0] = 0x80;
  }
  // ---- memory: LoROM ----
  read(a) {
    const b = a >> 16, o = a & 0xFFFF; if (b === 0x7E || b === 0x7F) { this.cpu.cyc += 8; return this.wram[a & 0x1FFFF]; }
    if (o >= 0x8000) { this.cpu.cyc += b & 128 && this.r42[13] & 1 ? 6 : 8; return this.rom[((b & 127) << 15 | o & 0x7FFF) % this.rom.length]; }
    if ((b & 127) >= 0x70) { this.cpu.cyc += 8; return this.sram[o & 0x7FFF]; } if (b & 64) { this.cpu.cyc += 8; return 0; }
    if (o < 0x2000) { this.cpu.cyc += 8; return this.wram[o]; } this.cpu.cyc += o >= 0x4000 && o < 0x4200 ? 12 : 6; if (o < 0x2200) return this.rd21(o & 255); if (o >= 0x4000 && o < 0x4400) return this.rd42(o); return 0;
  }
  write(a, v) {
    const b = a >> 16, o = a & 0xFFFF; if (b === 0x7E || b === 0x7F) { this.cpu.cyc += 8; this.wram[a & 0x1FFFF] = v; return; } if (o >= 0x8000) { this.cpu.cyc += 8; return; } if ((b & 127) >= 0x70) { this.cpu.cyc += 8; this.sram[o & 0x7FFF] = v; return; } if (b & 64) return;
    if (o < 0x2000) { this.cpu.cyc += 8; this.wram[o] = v; return; } this.cpu.cyc += o >= 0x4000 && o < 0x4200 ? 12 : 6; if (o >= 0x2100 && o < 0x2200) this.wr21(o & 255, v); else if (o >= 0x4000 && o < 0x4400) this.wr42(o, v);
  }
  sync() { const c = this.lineC + this.cpu.cyc; const n = (c - this.apuC) / 20.97354; if (n >= 1) { const k = Math.floor(n); this.apu.run(k); this.apuC += k * 20.97354; } }
  rd21(r) {
    if (r >= 0x40 && r < 0x80) { this.sync(); return this.apu.cpuRead(r & 3); }
    switch (r) {
      case 0x34: case 0x35: case 0x36: return Math.imul(this.m7[0], this.m7[1] >> 8) >> (r - 0x34) * 8 & 255; case 0x37: this.lat = this.line; this.lah = Math.min(339, this.cpu.cyc >> 2); this.laf = 0; return 0;
      case 0x38: { const v = this.oam[this.oa < 512 ? this.oa : 512 | this.oa & 31]; this.oa = this.oa + 1 & 1023; return v; }
      case 0x39: case 0x3A: { const v = r === 0x39 ? this.vb & 255 : this.vb >> 8; if ((this.r21[0x15] >> 7) === (r === 0x3A ? 1 : 0)) { this.vb = this.v16[this.vadr()]; this.vinc(); } return v; }
      case 0x3B: { const c = this.cg[this.cga]; this.cgf ^= 1; if (this.cgf) return c & 255; this.cga = this.cga + 1 & 255; return c >> 8; }
      case 0x3C: case 0x3D: { const v = r === 0x3C ? this.lah : this.lat; this.laf ^= r - 0x3B; return this.laf & r - 0x3B ? v & 255 : v >> 8; } case 0x3E: return 1; case 0x3F: this.laf = 0; return 3 | (this.frame & 1) << 7;
      case 0x80: { const v = this.wram[this.wa]; this.wa = this.wa + 1 & 0x1FFFF; return v; }
    } return 0;
  }
  vadr() { const a = this.va; switch (this.r21[0x15] >> 2 & 3) { case 0: return a & 0x7FFF; case 1: return (a & 0x7F00 | a << 3 & 0xF8 | a >> 5 & 7); case 2: return (a & 0x7E00 | a << 3 & 0x1F8 | a >> 6 & 7); default: return (a & 0x7C00 | a << 3 & 0x3F8 | a >> 7 & 7); } }
  vinc() { this.va = this.va + [1, 32, 128, 128][this.r21[0x15] & 3] & 0xFFFF; }
  wr21(r, v) {
    if (r >= 0x40 && r < 0x80) { this.sync(); this.apu.cpuWrite(r & 3, v); return; } if (r < 64) this.r21[r] = v;
    switch (r) {
      case 0x02: case 0x03: this.oa = (this.r21[2] | (this.r21[3] & 1) << 8) << 1; break;
      case 0x04: if (this.oa < 512) { if (this.oa & 1) { this.oam[this.oa - 1] = this.ol; this.oam[this.oa] = v; } else this.ol = v; } else this.oam[512 | this.oa & 31] = v; this.oa = this.oa + 1 & 1023; break;
      case 0x0D: case 0x0F: case 0x11: case 0x13: { const i = r - 0x0D >> 1; this.bgh[i] = v << 8 | this.old & ~7 | this.old2 & 7; this.old = v; this.old2 = v; if (!i) { this.m7[6] = (v << 8 | this.m7l) << 19 >> 19; this.m7l = v; } break; }
      case 0x0E: case 0x10: case 0x12: case 0x14: { const i = r - 0x0E >> 1; this.bgv[i] = v << 8 | this.old; this.old = v; if (!i) { this.m7[7] = (v << 8 | this.m7l) << 19 >> 19; this.m7l = v; } break; }
      case 0x16: case 0x17: this.va = this.r21[0x16] | this.r21[0x17] << 8; this.vb = this.v16[this.vadr()]; break;
      case 0x18: case 0x19: if (this.r21[0] & 128 || this.vbl) this.vram[this.vadr() << 1 | r & 1 ^ 0] = v; else this.lost++; if ((this.r21[0x15] >> 7) === (r & 1)) this.vinc(); break;
      case 0x1B: case 0x1C: case 0x1D: case 0x1E: this.m7[r - 0x1B] = (v << 8 | this.m7l) << 16 >> 16; this.m7l = v; break; case 0x1F: case 0x20: this.m7[r - 0x1B] = (v << 8 | this.m7l) << 19 >> 19; this.m7l = v; break;
      case 0x21: this.cga = v; this.cgf = 0; break; case 0x22: if (this.cgf) { this.cg[this.cga] = (v & 127) << 8 | this.cgl; this.cga = this.cga + 1 & 255; this.cgf = 0; } else { this.cgl = v; this.cgf = 1; } break;
      case 0x32: { const n = v & 31; if (v & 32) this.fix = this.fix & 0x7FE0 | n; if (v & 64) this.fix = this.fix & 0x7C1F | n << 5; if (v & 128) this.fix = this.fix & 0x3FF | n << 10; break; }
      case 0x80: this.wram[this.wa] = v; this.wa = this.wa + 1 & 0x1FFFF; break; case 0x81: this.wa = this.wa & 0x1FF00 | v; break; case 0x82: this.wa = this.wa & 0x100FF | v << 8; break; case 0x83: this.wa = this.wa & 0xFFFF | (v & 1) << 16; break;
    }
  }
  rd42(o) {
    if (o >= 0x4300) return this.dma[o & 127];
    switch (o) {
      case 0x4016: case 0x4017: { const i = o & 1; if (this.strobe) return this.keys[i] >> 15 & 1; const v = this.jsh[i] >> 15 & 1; this.jsh[i] = this.jsh[i] << 1 & 0xFFFF | 1; return v; }
      case 0x4210: { const v = this.nmiF << 7 | 2; this.nmiF = 0; return v; } case 0x4211: { const v = this.irqF << 7; this.irqF = 0; this.cpu.irq = false; return v; }
      case 0x4212: return (this.vbl ? 128 : 0) | (this.cpu.cyc > 1096 ? 64 : 0) | (this.vbl && this.line < 228 && this.r42[0] & 1 ? 1 : 0);
      case 0x4214: return this.div & 255; case 0x4215: return this.div >> 8; case 0x4216: return this.mul & 255; case 0x4217: return this.mul >> 8; case 0x4218: return this.joy[0] & 255; case 0x4219: return this.joy[0] >> 8; case 0x421A: return this.joy[1] & 255; case 0x421B: return this.joy[1] >> 8;
    } return 0;
  }
  wr42(o, v) {
    if (o >= 0x4300) { this.dma[o & 127] = v; return; } if (o === 0x4016) { if (v & 1) this.strobe = 1; else { if (this.strobe) this.jsh = this.keys.slice(); this.strobe = 0; } return; } if (o < 0x4200) return; const r = o & 31; this.r42[r] = v;
    switch (r) { case 0: if (v & 128 && this.nmiF && this.vbl && !this.nmiOn) this.cpu.nmi = true; this.nmiOn = v & 128; if (!(v & 48)) { this.irqF = 0; this.cpu.irq = false; } break; case 3: this.mul = this.r42[2] * v; break; case 6: { const d = this.r42[4] | this.r42[5] << 8; if (v) { this.div = Math.floor(d / v); this.mul = d % v; } else { this.div = 0xFFFF; this.mul = d; } break; } case 11: if (v) this.doDma(v); break; case 12: break; }
  }
  doDma(m) {
    const P = [[0], [0, 1], [0, 0], [0, 0, 1, 1], [0, 1, 2, 3], [0, 1, 0, 1], [0, 0], [0, 0, 1, 1]], D = this.dma;
    for (let c = 0; c < 8; c++) if (m >> c & 1) {
      const q = c << 4, ctl = D[q], p = P[ctl & 7], bb = D[q | 1], step = ctl & 8 ? 0 : ctl & 16 ? -1 : 1; let a = D[q | 2] | D[q | 3] << 8, n = D[q | 5] | D[q | 6] << 8, i = 0; const bank = D[q | 4] << 16; if (!n) n = 65536; this.dmaBytes += n; const cy = this.cpu.cyc;
      do { const r = bb + p[i++ % p.length] & 255; if (ctl & 128) this.write(bank | a, this.rd21(r)); else this.wr21(r, this.read(bank | a)); a = a + step & 0xFFFF; if (!(i & 63)) this.dmaTick(cy + i * 8); } while (--n); this.cpu.cyc = cy + i * 8 + 24; D[q | 2] = a & 255; D[q | 3] = a >> 8; D[q | 5] = D[q | 6] = 0;
    }
  }
  dmaTick(c) { if (this.vbl && this.lineC + c > (262 * 1364) && !(this.r21[0] & 128)) { this.vbl = false; this.late = true; } } // a copy that runs past the end of vertical blank is lost, like on the console
  hInit() { const en = this.r42[12], D = this.dma; for (let c = 0; c < 8; c++) { const h = this.hd[c]; h.on = !!(en >> c & 1); if (h.on) { const q = c << 4; h.a = D[q | 2] | D[q | 3] << 8; this.hLoad(c, h); this.cpu.cyc += 16; } } }
  hLoad(c, h) { const q = c << 4, D = this.dma, bk = D[q | 4] << 16; h.n = this.peek(bk | h.a); h.a = h.a + 1 & 0xFFFF; if (!h.n) { h.on = false; return; } if (D[q] & 64) { h.ind = this.peek(bk | h.a) | this.peek(bk | h.a + 1 & 0xFFFF) << 8; h.a = h.a + 2 & 0xFFFF; } h.go = true; }
  peek(a) { const c = this.cpu.cyc, v = this.read(a); this.cpu.cyc = c + 8; return v; }
  hRun() {
    const P = [[0], [0, 1], [0, 0], [0, 0, 1, 1], [0, 1, 2, 3], [0, 1, 0, 1], [0, 0], [0, 0, 1, 1]], D = this.dma;
    for (let c = 0; c < 8; c++) { const h = this.hd[c]; if (!h.on || !(this.r42[12] >> c & 1)) continue; const q = c << 4, ctl = D[q], bb = D[q | 1]; if (h.go) for (const o of P[ctl & 7]) { let v; if (ctl & 64) { v = this.peek(D[q | 7] << 16 | h.ind); h.ind = h.ind + 1 & 0xFFFF; } else { v = this.peek(D[q | 4] << 16 | h.a); h.a = h.a + 1 & 0xFFFF; } this.wr21(bb + o & 255, v); } const n = h.n - 1 & 127; h.go = !!(h.n & 128); h.n = h.n & 128 | n; if (!n) this.hLoad(c, h); }
  }
  // ---- one frame ----
  setKey(i, on, pl = 0) { const b = 1 << [11, 8, 10, 9, 7, 15, 6, 14, 5, 4, 13, 12][i]; if (on) this.keys[pl] |= b; else this.keys[pl] &= ~b; } // up right down left A B X Y L R select start
  runTo(c) { const u = this.cpu; while (u.cyc < c) u.step(); }
  runFrame() {
    const u = this.cpu; this.apuC -= this.lineC; this.lineC = 0; this.dmaBytes = 0;
    for (let y = 0; y < 262; y++) {
      this.line = y; if (y === 0) { this.vbl = false; this.late = false; this.nmiF = 0; this.hInit(); this.oTime = 0; }
      if (y === 225) { this.vbl = true; this.nmiF = 1; if (!(this.r21[0] & 128)) this.oa = (this.r21[2] | (this.r21[3] & 1) << 8) << 1; if (this.r42[0] & 128) u.nmi = true; } if (y === 227 && this.r42[0] & 1) this.joy = this.keys.slice();
      const im = this.r42[0] >> 4 & 3; if (im && (im === 1 || y === (this.r42[9] | (this.r42[10] & 1) << 8))) { const h = im & 1 ? (this.r42[7] | (this.r42[8] & 1) << 8) * 4 : 0; this.runTo(Math.min(h, 1090)); this.irqF = 1; u.irq = true; }
      if (y > 0 && y < 225) { this.runTo(90); this.renderLine(y); } this.runTo(1104); if (y < 224) this.hRun(); this.runTo(1364); this.sync(); u.cyc -= 1364; this.lineC += 1364; while (u.cyc >= 1364 && y < 261) { /* long copy: lines go by */ y++; this.line = y; if (y === 225) { this.vbl = true; this.nmiF = 1; if (this.r42[0] & 128) u.nmi = true; } if (y === 227 && this.r42[0] & 1) this.joy = this.keys.slice(); if (y > 0 && y < 225) { this.renderLine(y); const k = u.cyc; u.cyc = 1104; this.hRun(); u.cyc = k; } u.cyc -= 1364; this.lineC += 1364; }
    } this.frame++;
  }
  // ---- video ----
  window(k, sel, log) { // mask of a layer: 1 where the window covers it
    const w = this.win[k], R = this.r21; if (!(sel & 10)) { w.fill(0); return w; } const a = R[0x26], b = R[0x27], c = R[0x28], d = R[0x29], e1 = sel & 2, e2 = sel & 8, i1 = sel & 1, i2 = sel >> 2 & 1;
    for (let x = 0; x < 256; x++) { const p = (x >= a && x <= b ? 1 : 0) ^ i1, q = (x >= c && x <= d ? 1 : 0) ^ i2; w[x] = e1 && e2 ? log === 0 ? p | q : log === 1 ? p & q : log === 2 ? p ^ q : p ^ q ^ 1 : e1 ? p : q; } return w;
  }
  renderLine(y) {
    const R = this.r21, o = (y - 1) * 256, fb = this.fb, T = lut(R[0] & 128 ? 0 : R[0] & 15); if (R[0] & 128) { fb.fill(0xFF000000, o, o + 256); return; }
    const mode = R[5] & 7, mc = this.mc, mz = this.mz, ml = this.ml, sc = this.sc, sz = this.sz, sl = this.sl, tm = R[0x2C], ts = R[0x2D], back = this.cg[0]; mc.fill(back); mz.fill(0); ml.fill(5); sc.fill(this.fix); sz.fill(0); sl.fill(5);
    const Z = mode === 0 ? Z0 : mode === 1 ? Z1 : mode === 7 ? Z7 : Z2, bpp = [[2, 2, 2, 2], [4, 4, 2], [4, 4], [8, 4], [8, 2], [4, 2], [4], [8]][mode], needS = (R[0x30] & 2) !== 0;
    for (let i = 0; i < bpp.length; i++) { const M = tm >> i & 1, S = needS && ts >> i & 1; if (!M && !S) continue; const w = this.window(i, R[0x23 + (i >> 1)] >> (i & 1) * 4 & 15, R[0x2A] >> i * 2 & 3), wm = R[0x2E] >> i & 1, ws = R[0x2F] >> i & 1; if (mode === 7) this.bg7(y, M, S, w, wm, ws); else { const z = Z.b[i]; this.bg(i, y, bpp[i], mode === 0 ? i * 32 : 0, z[0], mode === 1 && i === 2 && R[5] & 8 ? 12 : z[1], M, S, w, wm, ws); } }
    if ((tm | ts) & 16) { this.obj(y, Z.o); const M = tm >> 4 & 1, S = needS && ts >> 4 & 1, w = this.window(4, R[0x25] & 15, R[0x2B] & 3), wm = R[0x2E] >> 4 & 1, ws = R[0x2F] >> 4 & 1, ob = this.ob, oz = this.oz; for (let x = 0; x < 256; x++) { const zz = oz[x]; if (!zz) continue; const c = ob[x]; if (M && zz > mz[x] && !(wm && w[x])) { mz[x] = zz; mc[x] = this.cg[c]; ml[x] = c < 192 ? 6 : 4; } if (S && zz > sz[x] && !(ws && w[x])) { sz[x] = zz; sc[x] = this.cg[c]; sl[x] = 4; } } }
    const cw = this.window(5, R[0x25] >> 4, R[0x2B] >> 2 & 3), A = R[0x31], clip = R[0x30] >> 6 & 3, prev = R[0x30] >> 4 & 3, sub = A & 128, half = A & 64, fix = this.fix;
    if (!(A & 63) && !clip) { for (let x = 0; x < 256; x++) fb[o + x] = T[mc[x]]; return; }
    for (let x = 0; x < 256; x++) {
      const W = cw[x]; let c = mc[x]; const blk = clip === 3 || clip === 1 && !W || clip === 2 && W; if (blk) c = 0; const no = prev === 3 || prev === 1 && !W || prev === 2 && W, l = ml[x];
      if (!no && l < 6 && A >> l & 1) { const tr = needS && sl[x] === 5, d = needS ? sc[x] : fix, h = half && !blk && !tr; let r, g, b; if (sub) { r = Math.max(0, (c & 31) - (d & 31)); g = Math.max(0, (c >> 5 & 31) - (d >> 5 & 31)); b = Math.max(0, (c >> 10) - (d >> 10)); if (h) { r >>= 1; g >>= 1; b >>= 1; } } else { r = (c & 31) + (d & 31); g = (c >> 5 & 31) + (d >> 5 & 31); b = (c >> 10) + (d >> 10); if (h) { r >>= 1; g >>= 1; b >>= 1; } if (r > 31) r = 31; if (g > 31) g = 31; if (b > 31) b = 31; } c = b << 10 | g << 5 | r; } fb[o + x] = T[c];
    }
  }
  bg(i, y, bpp, cb, z0, z1, M, S, w, wm, ws) {
    const R = this.r21, V = this.v16, cg = this.cg, mc = this.mc, mz = this.mz, ml = this.ml, sc = this.sc, sz = this.sz, sl = this.sl, big = R[5] >> 4 + i & 1, mos = R[6] >> i & 1 ? (R[6] >> 4) + 1 : 1, yy = (mos > 1 ? y - (y - 1) % mos : y) + this.bgv[i] & 1023, hs = this.bgh[i] & 1023, base = (R[7 + i] & 0xFC) << 8, sx = R[7 + i] & 1, sy = R[7 + i] >> 1 & 1, ch = (R[0x0B + (i >> 1)] >> (i & 1) * 4 & 15) << 12, ts = big ? 4 : 3, ty = yy >> ts, words = bpp * 4;
    let row = base + ((ty & 31) << 5); if (sy && ty & 32) row += sx ? 0x800 : 0x400;
    for (let x = -(hs & 7), tx8 = hs >> 3; x < 256; x += 8, tx8++) {
      const tx = big ? tx8 >> 1 : tx8, e = V[row + (tx & 31) + (sx && tx & 32 ? 0x400 : 0) & 0x7FFF]; let t = e & 1023, fy = yy & 7; const hf = e & 0x4000, vf = e & 0x8000; if (big) { if ((tx8 & 1) ^ (hf ? 1 : 0)) t++; if ((yy >> 3 & 1) ^ (vf ? 1 : 0)) t += 16; } if (vf) fy = 7 - fy;
      const p = ch + (t & 1023) * words + fy, a = V[p & 0x7FFF], b = bpp > 2 ? V[p + 8 & 0x7FFF] : 0, c = bpp > 4 ? V[p + 16 & 0x7FFF] : 0, d = bpp > 4 ? V[p + 24 & 0x7FFF] : 0; if (!(a | b | c | d)) continue; const z = e & 0x2000 ? z1 : z0, pal = bpp === 8 ? 0 : cb + ((e >> 10 & 7) << bpp);
      for (let k = 0; k < 8; k++) { const s = hf ? k : 7 - k, q = a >> s & 1 | (a >> s + 8 & 1) << 1 | (b >> s & 1) << 2 | (b >> s + 8 & 1) << 3 | (c >> s & 1) << 4 | (c >> s + 8 & 1) << 5 | (d >> s & 1) << 6 | (d >> s + 8 & 1) << 7; if (!q) continue; const X = x + k; if (X < 0 || X > 255) continue; if (M && z > mz[X] && !(wm && w[X])) { mz[X] = z; mc[X] = cg[pal + q]; ml[X] = i; } if (S && z > sz[X] && !(ws && w[X])) { sz[X] = z; sc[X] = cg[pal + q]; sl[X] = i; } }
    }
  }
  bg7(y, M, S, w, wm, ws) {
    const m = this.m7, R = this.r21, V = this.vram, sel = R[0x1A], cl = (n) => n & 0x2000 ? n | ~1023 : n & 1023, cx = m[4], cy = m[5], h = cl(m[6] - cx), v = cl(m[7] - cy), Y = sel & 2 ? 255 - y : y; let px = (m[0] * h & ~63) + (m[1] * Y & ~63) + (m[1] * v & ~63) + (cx << 8), py = (m[2] * h & ~63) + (m[3] * Y & ~63) + (m[3] * v & ~63) + (cy << 8), dx = m[0], dy = m[2]; if (sel & 1) { px += dx * 255; py += dy * 255; dx = -dx; dy = -dy; }
    for (let x = 0; x < 256; x++, px += dx, py += dy) { let u = px >> 8, t = py >> 8, n = -1; if ((u | t) & ~1023) { if (sel >> 6 === 2) continue; if (sel >> 6 === 3) n = 0; u &= 1023; t &= 1023; } if (n < 0) n = V[(t >> 3) * 128 + (u >> 3) << 1]; const q = V[(n * 64 + (t & 7) * 8 + (u & 7) << 1) + 1]; if (!q) continue; if (M && 4 > this.mz[x] && !(wm && w[x])) { this.mz[x] = 4; this.mc[x] = this.cg[q]; this.ml[x] = 0; } if (S && 4 > this.sz[x] && !(ws && w[x])) { this.sz[x] = 4; this.sc[x] = this.cg[q]; this.sl[x] = 0; } }
  }
  obj(y, zt) {
    const O = this.oam, V = this.v16, ob = this.ob, oz = this.oz, sel = this.r21[1], Q = OSZ[sel >> 5], nb = (sel & 7) << 13, ng = ((sel >> 3 & 3) + 1) << 12, L = y - 1; oz.fill(0); let n = 0, tl = 0; const list = [], st = this.r21[3] & 128 ? this.r21[2] >> 1 & 127 : 0;
    for (let j = 0; j < 128; j++) { const i = st + j & 127, hi = O[512 + (i >> 2)] >> (i & 3) * 2, big = hi >> 1 & 1, W = Q[big * 2], H = Q[big * 2 + 1], dy = L - O[i * 4 + 1] & 255; if (dy >= H) continue; const x = (O[i * 4] | (hi & 1) << 8) << 23 >> 23; if (x <= -W && x !== -256) continue; if (++n > 32) { this.over = 1; break; } list.push(i, x, dy, W, H); }
    // tiles are fetched from the last sprite to the first: when there are more than 34, the first ones lose
    const keep = []; for (let k = list.length - 5; k >= 0; k -= 5) { const x = list[k + 1], W = list[k + 3]; let from = 0, to = W >> 3; const cols = []; for (let c = from; c < to; c++) { const X = x + c * 8; if (X <= -8 || X > 255) continue; if (tl >= 34) { this.over = 1; break; } tl++; cols.push(c); } keep.push([k, cols]); }
    for (const [k, cols] of keep) { const i = list[k], x = list[k + 1], W = list[k + 3], H = list[k + 4], at = O[i * 4 + 3], z = zt[at >> 4 & 3], pal = 128 + (at >> 1 & 7) * 16, vy = at & 128 ? (W === H ? H - 1 - list[k + 2] : (list[k + 2] < W ? W - 1 - list[k + 2] : 3 * W - 1 - list[k + 2])) : list[k + 2], t0 = O[i * 4 + 2], tb = nb + (at & 1 ? 4096 + ng - 4096 : 0);
      for (const c of cols) { const tc = at & 64 ? (W >> 3) - 1 - c : c, t = (t0 & 0xF0) + ((vy >> 3) << 4) & 0xF0 | t0 + tc & 15, p = tb + t * 16 + (vy & 7), a = V[p & 0x7FFF], b = V[p + 8 & 0x7FFF]; if (!(a | b)) continue; for (let q = 0; q < 8; q++) { const s = at & 64 ? q : 7 - q, v = a >> s & 1 | (a >> s + 8 & 1) << 1 | (b >> s & 1) << 2 | (b >> s + 8 & 1) << 3, X = x + c * 8 + q; if (v && X >= 0 && X < 256) { ob[X] = pal + v; oz[X] = z; } } } }
  }
}
root.SNES = SNES; if (typeof module !== 'undefined') module.exports = SNES;
})(typeof window !== 'undefined' ? window : globalThis);
