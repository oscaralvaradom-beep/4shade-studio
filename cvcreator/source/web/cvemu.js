// CVCreator · ColecoVision emulator: Z80, TMS9918A (Graphics I/II, sprites), SN76489, both controllers, 32 KB and MegaCart cartridges.
// It carries its own tiny start-up code instead of the original BIOS, so nothing copyrighted is needed.
(function (root) {
const S_ = 0x80, Z_ = 0x40, Y_ = 0x20, H_ = 0x10, X_ = 0x08, P_ = 0x04, N_ = 0x02, C_ = 0x01;
const SZP = new Uint8Array(256), SZ = new Uint8Array(256);
for (let i = 0; i < 256; i++) { let p = i; p ^= p >> 4; p ^= p >> 2; p ^= p >> 1; SZ[i] = (i & (S_ | Y_ | X_)) | (i ? 0 : Z_); SZP[i] = SZ[i] | (p & 1 ? 0 : P_); }
const CYC = [4,10,7,6,4,4,7,4,4,11,7,6,4,4,7,4,8,10,7,6,4,4,7,4,12,11,7,6,4,4,7,4,7,10,16,6,4,4,7,4,7,11,16,6,4,4,7,4,7,10,13,6,11,11,10,4,7,11,13,6,4,4,7,4];
const CYH = [5,10,10,10,10,11,7,11,5,10,10,0,10,17,7,11,5,10,10,11,10,11,7,11,5,4,10,11,10,0,7,11,5,10,10,19,10,11,7,11,5,4,10,4,10,0,7,11,5,10,10,4,10,11,7,11,5,6,10,4,10,0,7,11];
function CV(rom) {
  const g = this; g.rom = rom; g.ram = new Uint8Array(0x400); g.vram = new Uint8Array(0x4000); g.fb = new Uint8Array(256 * 192);
  g.bios = new Uint8Array(0x2000).fill(0xFF);
  // boot stub: LD SP,73B9 / LD HL,(800A) / JP (HL); RST vectors and NMI jump into the cartridge like the console does
  g.bios.set([0x31, 0xB9, 0x73, 0x2A, 0x0A, 0x80, 0xE9], 0);
  [8, 16, 24, 32, 40, 48, 56].forEach((a, i) => g.bios.set([0xC3, 0x0C + i * 3, 0x80], a)); g.bios.set([0xC3, 0x21, 0x80], 0x66);
  g.nb = rom.length > 0x8000 ? rom.length >> 14 : 0;
  g.joy = [0x7F, 0x7F]; g.key = [15, 15]; g.btn2 = [0, 0]; g.keys = 0; g.apu = null; g.fast = 0; g.fastAt = {};
  g.reset();
}
CV.prototype.reset = function () {
  const g = this; g.r = new Uint8Array(8); /* B C D E H L (F) A */ g.f = 0; g.r2 = new Uint8Array(8); g.f2 = 0; g.ix = g.iy = 0; g.sp = 0xFFFF; g.pc = 0; g.i = g.rr = 0; g.iff = g.iff2 = 0; g.halt = 0; g.t = 0; g.pg = 0;
  g.vr = new Uint8Array(8); g.va = 0; g.vl = 0; g.vb = 0; g.vf = 0; g.st = 0; g.nmi = 0; g.nl = 0; g.pad = 0; g.lastV = -99; g.vbl = false; g.frames = 0; g.over = 0;
  g.ram.fill(0);
};
CV.prototype.rb = function (a) {
  const g = this;
  if (a >= 0x8000) {
    if (!g.nb) return a - 0x8000 < g.rom.length ? g.rom[a - 0x8000] : 0xFF;
    if (a < 0xC000) return g.rom[(g.nb - 1) * 0x4000 + (a & 0x3FFF)];
    if (a >= 0xFFC0) g.pg = a & (g.nb - 1);
    return g.rom[g.pg * 0x4000 + (a & 0x3FFF)];
  }
  if (a >= 0x6000) return g.ram[a & 0x3FF];
  return a < 0x2000 ? g.bios[a] : 0xFF;
};
CV.prototype.wb = function (a, v) { if (a >= 0x6000 && a < 0x8000) this.ram[a & 0x3FF] = v; };
CV.prototype.vchk = function () { // counts accesses closer than the TMS9918A allows while the picture is being drawn
  const g = this, T = g.frames * 1e6 + g.t; if (!g.vbl && (g.vr[1] & 0x40) && T - g.lastV < 27 && T > g.lastV) { g.fast++; g.fastAt[g.pc] = (g.fastAt[g.pc] || 0) + 1; } g.lastV = T;
};
CV.prototype.inp = function (p) {
  const g = this; p &= 0xFF;
  switch (p & 0xE0) {
    case 0xA0: if (p & 1) { const s = g.st; g.st &= 0x1F; g.vl = 0; g.nl = 0; return s; } { g.vchk(); const v = g.vb; g.vb = g.vram[g.va]; g.va = (g.va + 1) & 0x3FFF; g.vl = 0; return v; }
    case 0xE0: { const n = (p >> 1) & 1; return g.pad ? (0x30 | g.key[n] | (g.btn2[n] ? 0 : 0x40)) : (g.joy[n] & 0x4F) | 0x30; }
  }
  return 0xFF;
};
CV.prototype.out = function (p, v) {
  const g = this; p &= 0xFF;
  switch (p & 0xE0) {
    case 0x80: g.pad = 1; break; case 0xC0: g.pad = 0; break;
    case 0xA0:
      if (p & 1) {
        if (!g.vl) { g.vf = v; g.vl = 1; } else {
          g.vl = 0;
          if (v & 0x80) { const was = g.vr[1] & 0x20; g.vr[v & 7] = g.vf; if ((v & 7) === 1 && !was && (g.vf & 0x20) && (g.st & 0x80)) { if (!g.nl) g.nmi = 1; g.nl = 1; } }
          else { g.va = ((v & 0x3F) << 8) | g.vf; if (!(v & 0x40)) { g.vb = g.vram[g.va]; g.va = (g.va + 1) & 0x3FFF; g.lastV = g.frames * 1e6 + g.t; } }
        }
      } else { g.vchk(); g.vram[g.va] = v; g.vb = v; g.va = (g.va + 1) & 0x3FFF; g.vl = 0; }
      break;
    case 0xE0: if (g.apu) g.apu.write(v, g.t); break;
  }
};
CV.prototype.rw = function (a) { return this.rb(a) | (this.rb((a + 1) & 0xFFFF) << 8); };
CV.prototype.ww = function (a, v) { this.wb(a, v & 255); this.wb((a + 1) & 0xFFFF, v >> 8); };
CV.prototype.push = function (v) { this.sp = (this.sp - 2) & 0xFFFF; this.ww(this.sp, v); };
CV.prototype.pop = function () { const v = this.rw(this.sp); this.sp = (this.sp + 2) & 0xFFFF; return v; };
CV.prototype.alu = function (op, v) {
  const g = this, a = g.r[7]; let r, f;
  switch (op) {
    case 0: case 1: { const c = op === 1 ? g.f & 1 : 0; r = a + v + c; f = SZ[r & 255] | (r > 255 ? C_ : 0) | ((a ^ v ^ r) & H_) | (((a ^ r) & (v ^ r) & 0x80) ? P_ : 0); g.r[7] = r; break; }
    case 2: case 3: case 7: { const c = op === 3 ? g.f & 1 : 0; r = a - v - c; f = N_ | SZ[r & 255] | (r < 0 ? C_ : 0) | ((a ^ v ^ r) & H_) | (((a ^ v) & (a ^ r) & 0x80) ? P_ : 0); if (op !== 7) g.r[7] = r; else f = (f & ~(X_ | Y_)) | (v & (X_ | Y_)); break; }
    case 4: g.r[7] = a & v; f = SZP[g.r[7]] | H_; break;
    case 5: g.r[7] = a ^ v; f = SZP[g.r[7]]; break;
    default: g.r[7] = a | v; f = SZP[g.r[7]];
  }
  g.f = f;
};
CV.prototype.cond = function (c) { const f = this.f; switch (c) { case 0: return !(f & Z_); case 1: return !!(f & Z_); case 2: return !(f & C_); case 3: return !!(f & C_); case 4: return !(f & P_); case 5: return !!(f & P_); case 6: return !(f & S_); default: return !!(f & S_); } };
CV.prototype.incr = function (v, d) { const g = this, r = (v + d) & 255; g.f = (g.f & C_) | SZ[r] | (d > 0 ? ((r & 15) === 0 ? H_ : 0) | (r === 0x80 ? P_ : 0) : N_ | ((r & 15) === 15 ? H_ : 0) | (r === 0x7F ? P_ : 0)); return r; };
CV.prototype.rot = function (y, v) {
  const g = this; let c, r;
  switch (y) { case 0: c = v >> 7; r = (v << 1) | c; break; case 1: c = v & 1; r = (v >> 1) | (c << 7); break; case 2: c = v >> 7; r = (v << 1) | (g.f & 1); break; case 3: c = v & 1; r = (v >> 1) | ((g.f & 1) << 7); break;
    case 4: c = v >> 7; r = v << 1; break; case 5: c = v & 1; r = (v >> 1) | (v & 0x80); break; case 6: c = v >> 7; r = (v << 1) | 1; break; default: c = v & 1; r = v >> 1; }
  r &= 255; g.f = SZP[r] | c; return r;
};
// 16-bit registers: 0 BC, 1 DE, 2 HL (or the index register), 3 SP
CV.prototype.g16 = function (p, x) { const r = this.r; return p === 0 ? (r[0] << 8) | r[1] : p === 1 ? (r[2] << 8) | r[3] : p === 2 ? (x === 0 ? (r[4] << 8) | r[5] : x === 1 ? this.ix : this.iy) : this.sp; };
CV.prototype.s16 = function (p, v, x) { const r = this.r; v &= 0xFFFF; if (p === 0) { r[0] = v >> 8; r[1] = v; } else if (p === 1) { r[2] = v >> 8; r[3] = v; } else if (p === 2) { if (x === 0) { r[4] = v >> 8; r[5] = v; } else if (x === 1) this.ix = v; else this.iy = v; } else this.sp = v; };
CV.prototype.step = function () {
  const g = this, r = g.r;
  if (g.nmi) { g.nmi = 0; g.halt = 0; g.iff = 0; g.push(g.pc); g.pc = 0x66; g.t += 11; return; }
  if (g.halt) { g.t += 5; return; }
  let x = 0, op = g.rb(g.pc); g.pc = (g.pc + 1) & 0xFFFF; g.t++; g.rr++;
  while (op === 0xDD || op === 0xFD) { x = op === 0xDD ? 1 : 2; op = g.rb(g.pc); g.pc = (g.pc + 1) & 0xFFFF; g.t += 5; }
  const imm = () => { const v = g.rb(g.pc); g.pc = (g.pc + 1) & 0xFFFF; return v; }, immw = () => { const v = g.rw(g.pc); g.pc = (g.pc + 2) & 0xFFFF; return v; }, rel = () => { const v = imm(); return v < 128 ? v : v - 256; };
  if (op === 0xCB) {
    let a, v, o, tgt;
    if (x) { a = (g.g16(2, x) + rel()) & 0xFFFF; o = imm(); v = g.rb(a); g.t += 15; tgt = o & 7; } else { o = imm(); g.t++; tgt = o & 7; if (tgt === 6) { a = g.g16(2, 0); v = g.rb(a); g.t += (o >> 6) === 1 ? 12 : 15; } else { v = r[tgt]; g.t += 8; } }
    const y = (o >> 3) & 7, k = o >> 6;
    if (k === 1) { const b = v & (1 << y); g.f = (g.f & C_) | H_ | (b ? (b & S_) : Z_ | P_) | (v & (X_ | Y_)); return; }
    v = k === 0 ? g.rot(y, v) : k === 2 ? v & ~(1 << y) : v | (1 << y);
    if (a !== undefined) g.wb(a, v); if (tgt !== 6) r[tgt] = v; return;
  }
  if (op === 0xED) { g.t++; g.ed(imm()); return; }
  const ea = () => { if (!x) return (r[4] << 8) | r[5]; g.t += 8; return (g.g16(2, x) + rel()) & 0xFFFF; };
  const rd = (i) => i === 6 ? g.rb(ea()) : x && i === 4 ? g.g16(2, x) >> 8 : x && i === 5 ? g.g16(2, x) & 255 : r[i];
  const wr = (i, v) => { if (x && i === 4) g.s16(2, (v << 8) | (g.g16(2, x) & 255), x); else if (x && i === 5) g.s16(2, (g.g16(2, x) & 0xFF00) | (v & 255), x); else r[i] = v; };
  const X = op >> 6, y = (op >> 3) & 7, z = op & 7;
  if (X === 1) { if (op === 0x76) { g.halt = 1; g.t += 4; return; } if (y === 6) { const a = ea(); g.wb(a, r[z]); g.t += 7; } else if (z === 6) { r[y] = g.rb(ea()); g.t += 7; } else { wr(y, rd(z)); g.t += 4; } return; }
  if (X === 2) { g.t += z === 6 ? 7 : 4; g.alu(y, rd(z)); return; }
  if (X === 0) {
    g.t += CYC[op];
    switch (z) {
      case 0: if (y === 0) return; if (y === 1) { const a = r[7], f = g.f; r[7] = g.r2[7]; g.f = g.f2; g.r2[7] = a; g.f2 = f; return; }
        { const d = rel(); if (y === 2) { r[0]--; if (r[0]) { g.pc = (g.pc + d) & 0xFFFF; g.t += 5; } } else if (y === 3) g.pc = (g.pc + d) & 0xFFFF; else if (g.cond(y - 4)) { g.pc = (g.pc + d) & 0xFFFF; g.t += 5; } } return;
      case 1: if (!(y & 1)) g.s16(y >> 1, immw(), x); else { const a = g.g16(2, x), b = g.g16(y >> 1, x), s = a + b; g.f = (g.f & (S_ | Z_ | P_)) | (s > 0xFFFF ? C_ : 0) | (((a ^ b ^ s) >> 8) & H_) | ((s >> 8) & (X_ | Y_)); g.s16(2, s, x); } return;
      case 2: switch (y) { case 0: g.wb(g.g16(0), r[7]); break; case 1: r[7] = g.rb(g.g16(0)); break; case 2: g.wb(g.g16(1), r[7]); break; case 3: r[7] = g.rb(g.g16(1)); break; case 4: g.ww(immw(), g.g16(2, x)); break; case 5: g.s16(2, g.rw(immw()), x); break; case 6: g.wb(immw(), r[7]); break; case 7: r[7] = g.rb(immw()); } return;
      case 3: g.s16(y >> 1, g.g16(y >> 1, x) + (y & 1 ? -1 : 1), x); return;
      case 4: case 5: { const d = z === 4 ? 1 : -1; if (y === 6) { const a = ea(); g.wb(a, g.incr(g.rb(a), d)); } else wr(y, g.incr(rd(y), d)); return; }
      case 6: if (y === 6) { if (x) { const a = ea(); g.wb(a, imm()); g.t -= 3; } else g.wb(g.g16(2, 0), imm()); } else wr(y, imm()); return;
      default: { const a = r[7]; let c; switch (y) {
        case 0: c = a >> 7; r[7] = (a << 1) | c; g.f = (g.f & (S_ | Z_ | P_)) | c | (r[7] & (X_ | Y_)); break;
        case 1: c = a & 1; r[7] = (a >> 1) | (c << 7); g.f = (g.f & (S_ | Z_ | P_)) | c | (r[7] & (X_ | Y_)); break;
        case 2: c = a >> 7; r[7] = (a << 1) | (g.f & 1); g.f = (g.f & (S_ | Z_ | P_)) | c | (r[7] & (X_ | Y_)); break;
        case 3: c = a & 1; r[7] = (a >> 1) | ((g.f & 1) << 7); g.f = (g.f & (S_ | Z_ | P_)) | c | (r[7] & (X_ | Y_)); break;
        case 4: { let d = 0, cf = g.f & C_; if ((g.f & H_) || (a & 15) > 9) d = 6; if (cf || a > 0x99) { d |= 0x60; cf = C_; } const n = g.f & N_, v = (n ? a - d : a + d) & 255; g.f = SZP[v] | n | cf | ((a ^ v) & H_); r[7] = v; break; }
        case 5: r[7] = ~a; g.f = (g.f & (S_ | Z_ | P_ | C_)) | H_ | N_ | (r[7] & (X_ | Y_)); break;
        case 6: g.f = (g.f & (S_ | Z_ | P_)) | C_ | (a & (X_ | Y_)); break;
        case 7: g.f = (g.f & (S_ | Z_ | P_)) | (g.f & 1 ? H_ : C_) | (a & (X_ | Y_)); } return; }
    }
  }
  g.t += CYH[op & 63];
  switch (z) {
    case 0: if (g.cond(y)) { g.pc = g.pop(); g.t += 6; } return;
    case 1: if (!(y & 1)) { const v = g.pop(); if (y === 6) { r[7] = v >> 8; g.f = v & 255; } else g.s16(y >> 1, v, x); } else if (y === 1) g.pc = g.pop(); else if (y === 3) { for (let i = 0; i < 6; i++) { const q = r[i]; r[i] = g.r2[i]; g.r2[i] = q; } } else if (y === 5) g.pc = g.g16(2, x); else g.sp = g.g16(2, x); return;
    case 2: { const a = immw(); if (g.cond(y)) g.pc = a; return; }
    case 3: switch (y) { case 0: g.pc = immw(); break; case 2: g.out(imm(), r[7]); break; case 3: r[7] = g.inp(imm()); break; case 4: { const v = g.rw(g.sp); g.ww(g.sp, g.g16(2, x)); g.s16(2, v, x); break; } case 5: { const d = g.g16(1), h = g.g16(2, 0); g.s16(1, h); g.s16(2, d, 0); break; } case 6: g.iff = g.iff2 = 0; break; case 7: g.iff = g.iff2 = 1; } return;
    case 4: { const a = immw(); if (g.cond(y)) { g.push(g.pc); g.pc = a; g.t += 7; } return; }
    case 5: if (!(y & 1)) g.push(y === 6 ? (r[7] << 8) | g.f : g.g16(y >> 1, x)); else { const a = immw(); g.push(g.pc); g.pc = a; } return;
    case 6: g.alu(y, imm()); return;
    default: g.push(g.pc); g.pc = y * 8;
  }
};
CV.prototype.ed = function (o) {
  const g = this, r = g.r, X = o >> 6, y = (o >> 3) & 7, z = o & 7, bc = () => (r[0] << 8) | r[1];
  if (X === 1) {
    switch (z) {
      case 0: { const v = g.inp(r[1]); if (y !== 6) r[y] = v; g.f = (g.f & C_) | SZP[v]; g.t += 12; return; }
      case 1: g.out(r[1], y === 6 ? 0 : r[y]); g.t += 12; return;
      case 2: { const a = g.g16(2, 0), b = g.g16(y >> 1, 0), c = g.f & 1, s = y & 1 ? a + b + c : a - b - c, v = s & 0xFFFF; g.f = ((v >> 8) & (S_ | X_ | Y_)) | (v ? 0 : Z_) | (s > 0xFFFF || s < 0 ? C_ : 0) | (((a ^ b ^ s) >> 8) & H_) | (y & 1 ? (((a ^ s) & (b ^ s) & 0x8000) ? P_ : 0) : N_ | (((a ^ b) & (a ^ s) & 0x8000) ? P_ : 0)); g.s16(2, v, 0); g.t += 15; return; }
      case 3: { const a = g.rw(g.pc); g.pc = (g.pc + 2) & 0xFFFF; if (y & 1) g.s16(y >> 1, g.rw(a), 0); else g.ww(a, g.g16(y >> 1, 0)); g.t += 20; return; }
      case 4: { const a = r[7]; r[7] = 0; g.alu(2, a); g.t += 8; return; }
      case 5: g.pc = g.pop(); g.iff = g.iff2; g.t += 14; return;
      case 6: g.t += 8; return;
      default: switch (y) { case 0: g.i = r[7]; g.t += 9; return; case 1: g.rr = r[7]; g.t += 9; return; case 2: case 3: r[7] = y === 2 ? g.i : g.rr & 127; g.f = (g.f & C_) | SZ[r[7]] | (g.iff2 ? P_ : 0); g.t += 9; return;
        case 4: case 5: { const a = g.g16(2, 0), v = g.rb(a), q = r[7]; if (y === 4) { g.wb(a, ((q & 15) << 4) | (v >> 4)); r[7] = (q & 0xF0) | (v & 15); } else { g.wb(a, ((v << 4) | (q & 15)) & 255); r[7] = (q & 0xF0) | (v >> 4); } g.f = (g.f & C_) | SZP[r[7]]; g.t += 18; return; } default: g.t += 8; return; }
    }
  }
  if (X === 2 && z < 4 && y >= 4) {
    const d = y & 1 ? -1 : 1, rep = y >= 6; let hl = g.g16(2, 0), more; g.t += 16;
    if (z === 0) { const v = g.rb(hl), de = g.g16(1), n = (bc() - 1) & 0xFFFF; g.wb(de, v); g.s16(1, de + d); g.s16(0, n); const q = (v + r[7]) & 255; g.f = (g.f & (S_ | Z_ | C_)) | (n ? P_ : 0) | (q & X_) | (q & 2 ? Y_ : 0); more = n; }
    else if (z === 1) { const v = g.rb(hl), n = (bc() - 1) & 0xFFFF, a = r[7], s = (a - v) & 255, h = (a ^ v ^ s) & H_, q = (s - (h ? 1 : 0)) & 255; g.s16(0, n); g.f = (g.f & C_) | N_ | (SZ[s] & (S_ | Z_)) | h | (n ? P_ : 0) | (q & X_) | (q & 2 ? Y_ : 0); more = n && s; }
    else { if (z === 2) g.wb(hl, g.inp(r[1])); else g.out(r[1], g.rb(hl)); r[0]--; g.f = SZ[r[0]] | N_ | (g.f & C_); more = r[0]; }
    g.s16(2, hl + d, 0); if (rep && more) { g.pc = (g.pc - 2) & 0xFFFF; g.t += 5; } return;
  }
  g.t += 8;
};
const LINE = 228, LINES = 262, FRAME = LINE * LINES;
CV.prototype.runFrame = function () {
  const g = this; if (g.apu) g.apu.t0 = 0;
  while (g.t < LINE * 192) g.step();
  g.render(); g.vbl = true; g.st |= 0x80; if (g.vr[1] & 0x20 && !g.nl) { g.nmi = 1; g.nl = 1; }
  while (g.t < FRAME) g.step();
  g.vbl = false; g.t -= FRAME; g.frames++; if (g.apu) g.apu.frame(FRAME);
};
CV.prototype.render = function () {
  const g = this, V = g.vram, R = g.vr, fb = g.fb, bd = R[7] & 15;
  if (!(R[1] & 0x40)) { fb.fill(bd || 1); return; }
  const nt = (R[2] & 15) << 10, g2 = R[0] & 2, ct = g2 ? (R[3] & 0x80) << 6 : R[3] << 6, cm = g2 ? ((R[3] & 0x7F) << 6) | 63 : 0, pt = g2 ? (R[4] & 4) << 11 : (R[4] & 7) << 11, pm = ((R[4] & 3) << 8) | 255;
  for (let y = 0; y < 192; y++) {
    const row = nt + (y >> 3) * 32, ly = y & 7, third = (y >> 6) << 8; let o = y * 256;
    for (let c = 0; c < 32; c++) {
      const n = V[row + c]; let p, k;
      if (g2) { const q = n | third; p = V[pt + (q & pm) * 8 + ly]; k = V[ct + ((q * 8 + ly) & (cm | 7))]; } else { p = V[pt + n * 8 + ly]; k = V[ct + (n >> 3)]; }
      const fg = (k >> 4) || bd || 1, bg = (k & 15) || bd || 1;
      for (let b = 128; b; b >>= 1) fb[o++] = p & b ? fg : bg;
    }
  }
  // sprites: 4 per line, the first one in the table wins
  const sa = (R[5] & 127) << 7, sp = (R[6] & 7) << 11, big = R[1] & 2, mag = R[1] & 1, sz = big ? 16 : 8, h = sz << mag, line = new Uint8Array(256); g.over = 0;
  let n = 0; while (n < 32 && V[sa + n * 4] !== 208) n++;
  for (let y = 0; y < 192; y++) {
    let cnt = 0; line.fill(0);
    for (let i = 0; i < n; i++) {
      let sy = V[sa + i * 4]; if (sy > 224) sy -= 256; let dy = y - sy - 1; if (dy < 0 || dy >= h) continue;
      if (++cnt > 4) { g.over++; if (!(g.st & 0x40)) g.st = (g.st & 0xE0) | 0x40 | i; break; }
      dy >>= mag; const col = V[sa + i * 4 + 3], X = V[sa + i * 4 + 1] - (col & 0x80 ? 32 : 0), nm = V[sa + i * 4 + 2] & (big ? 252 : 255);
      const bits = big ? (V[sp + nm * 8 + dy] << 8) | V[sp + nm * 8 + dy + 16] : V[sp + nm * 8 + dy] << 8;
      for (let k = 0; k < h; k++) if (bits & (0x8000 >> (k >> mag))) { const xx = X + k; if (xx < 0 || xx > 255) continue; if (line[xx]) { g.st |= 0x20; if (line[xx] !== 255) continue; } line[xx] = 255; if (col & 15) { fb[y * 256 + xx] = col & 15; line[xx] = 1; } }
    }
  }
};
// controls: 0 up, 1 right, 2 down, 3 left, 4 left button, 5 right button
CV.prototype.setKey = function (i, on) { const g = this; if (on) g.keys |= 1 << i; else g.keys &= ~(1 << i); if (i < 4) { if (on) g.joy[0] &= ~(1 << i); else g.joy[0] |= 1 << i; } else if (i === 4) { if (on) g.joy[0] &= ~0x40; else g.joy[0] |= 0x40; } else g.btn2[0] = on ? 1 : 0; };
const PADC = { 0: 0x0A, 1: 0x0D, 2: 0x07, 3: 0x0C, 4: 0x02, 5: 0x03, 6: 0x0E, 7: 0x05, 8: 0x01, 9: 0x0B, '#': 0x06, '*': 0x09 };
CV.prototype.setPad = function (c, on) { this.key[0] = on && PADC[c] !== undefined ? PADC[c] : 15; this.padc = on ? c : null; };
// ---------- SN76489 ----------
const VOL = Array.from({ length: 16 }, (_, i) => i === 15 ? 0 : Math.pow(10, -i * 2 / 20) * 0.2);
CV.APU = function (rate) { this.rate = rate; this.buf = []; this.per = [0, 0, 0, 0]; this.v = [15, 15, 15, 15]; this.cnt = [0, 0, 0, 0]; this.o = [1, 1, 1, 1]; this.l = 0; this.n = 0; this.sh = 0x4000; this.q = []; this.acc = 0; this.dc = 0; };
CV.APU.prototype.write = function (v, t) { this.q.push([t, v]); };
CV.APU.prototype.apply = function (v) {
  const s = this; if (v & 0x80) s.l = (v >> 4) & 7; const c = s.l >> 1;
  if (s.l & 1) s.v[c] = v & 15; else if (c === 3) { s.n = v & 7; s.sh = 0x4000; } else s.per[c] = v & 0x80 ? (s.per[c] & 0x3F0) | (v & 15) : (s.per[c] & 15) | ((v & 0x3F) << 4);
};
CV.APU.prototype.frame = function (T) {
  const s = this, clk = 3579545 / 16 / s.rate, n = Math.round(s.rate * T / 3579545 + (s.acc)); s.acc += s.rate * T / 3579545 - n; let q = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n * T; while (q < s.q.length && s.q[q][0] <= t) s.apply(s.q[q++][1]);
    let out = 0;
    for (let c = 0; c < 3; c++) { const p = s.per[c] || 1024; if (p < 6) { out += VOL[s.v[c]] * .5; continue; } s.cnt[c] -= clk; while (s.cnt[c] <= 0) { s.cnt[c] += p; s.o[c] ^= 1; } if (s.o[c]) out += VOL[s.v[c]]; }
    const np = (s.n & 3) === 3 ? (s.per[2] || 1024) * 2 : 32 << (s.n & 3); s.cnt[3] -= clk; while (s.cnt[3] <= 0) { s.cnt[3] += np; const b = s.n & 4 ? (s.sh ^ (s.sh >> 1)) & 1 : s.sh & 1; s.sh = (s.sh >> 1) | (b << 14); }
    if (s.sh & 1) out += VOL[s.v[3]];
    s.dc += (out - s.dc) * 0.002; s.buf.push((out - s.dc) * 0.8);
  }
  while (q < s.q.length) s.apply(s.q[q++][1]); s.q.length = 0; if (s.buf.length > 16384) s.buf.splice(0, s.buf.length - 8192);
};
CV.FRAME = FRAME; root.CV = CV; if (typeof module !== 'undefined') module.exports = CV;
})(typeof window !== 'undefined' ? window : globalThis);
