// SFCreator · sound unit of the Super Nintendo (SPC700 + S-DSP) for the built-in emulator.
(function (root) {
const CY = [2,8,4,5,3,4,3,6,2,6,5,4,5,4,6,8,2,8,4,5,4,5,5,6,5,5,6,5,2,2,4,6,2,8,4,5,3,4,3,6,2,6,5,4,5,4,5,4,2,8,4,5,4,5,5,6,5,5,6,5,2,2,3,8,2,8,4,5,3,4,3,6,2,6,4,4,5,4,6,6,2,8,4,5,4,5,5,6,5,5,4,5,2,2,4,3,2,8,4,5,3,4,3,6,2,6,4,4,5,4,5,5,2,8,4,5,4,5,5,6,5,5,5,5,2,2,3,6,2,8,4,5,3,4,3,6,2,6,5,4,5,2,4,5,2,8,4,5,4,5,5,6,5,5,5,5,2,2,12,5,3,8,4,5,3,4,3,6,2,6,4,4,5,2,4,4,2,8,4,5,4,5,5,6,5,5,5,5,2,2,3,4,3,8,4,5,4,5,4,7,2,5,6,4,5,2,4,9,2,8,4,5,5,6,6,7,4,5,5,5,2,2,6,3,2,8,4,5,3,4,3,6,2,4,5,3,4,3,4,3,2,8,4,5,4,5,5,6,3,4,5,4,2,2,4,3];
// interpolation curve of the chip, from its formula
const GAUSS = (() => { const t = new Float64Array(512), o = new Int32Array(512); for (let n = 0; n < 512; n++) { const k = .5 + n, s = Math.sin(Math.PI * k * 1.28 / 1024), a = (Math.cos(Math.PI * k * 2 / 1023) - 1) * .5, b = (Math.cos(Math.PI * k * 4 / 1023) - 1) * .08; t[511 - n] = s * (a + b + 1) / k; } for (let p = 0; p < 128; p++) { const q = 2048 / (t[p] + t[p + 256] + t[511 - p] + t[255 - p]); [p, p + 256, 511 - p, 255 - p].forEach(i => o[i] = Math.floor(t[i] * q + .5)); } return o; })();
const RATE = [0, 2048, 1536, 1280, 1024, 768, 640, 512, 384, 320, 256, 192, 160, 128, 96, 80, 64, 48, 40, 32, 24, 20, 16, 12, 10, 8, 6, 5, 4, 3, 2, 1], ROFF = [0, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 536, 0, 1040, 0, 0];
const s8 = (v) => v << 24 >> 24, s16 = (v) => v << 16 >> 16, cl16 = (v) => v > 32767 ? 32767 : v < -32768 ? -32768 : v;
class APU {
  constructor(rate) { this.ram = new Uint8Array(65536); this.dsp = new Uint8Array(128); this.v = Array.from({ length: 8 }, () => ({ buf: new Int32Array(12), bi: 0, pos: 0, adr: 0, off: 0, hdr: 0, p1: 0, p2: 0, env: 0, st: 0, kon: 0, out: 0, on: false })); this.in = new Uint8Array(4); this.outp = new Uint8Array([0xAA, 0xBB, 0, 0]); this.out = null; this.rate = rate || 0; this.outBuf = []; this.rp = 0; this.lastL = this.lastR = 0; this.reset(); }
  reset() {
    this.a = this.x = this.y = 0; this.sp = 0xEF; this.pc = 0; this.fc = this.fz = this.fi = this.fh = this.fb = this.fp = this.fv = this.fn = 0; this.ipl = 1; this.iplA = 0; this.iplN = 0; this.iplP = false; this.halt = false;
    this.t = [0, 1, 2].map(() => ({ on: 0, tgt: 0, div: 0, c: 0, o: 0 })); this.da = 0; this.cyc = 0; this.bud = 0; this.sc = 0; this.cnt = 0x77FF; this.noise = 0x4000; this.eo = 0; this.elen = 0; this.fir = Array.from({ length: 2 }, () => new Int32Array(8)); this.fi2 = 0; this.kon = 0; this.koff = 0; this.even = 0; this.dsp[0x6C] = 0xE0; this.outp.set([0xAA, 0xBB, 0, 0]); this.in.fill(0);
  }
  // the boot program of the chip, done by hand: receives blocks and jumps
  cpuWrite(p, v) { if (this.ipl && this.iplP && p === 0) this.iplRun(); this.in[p] = v; if (this.ipl && p === 0) this.iplP = true; }
  cpuRead(p) { if (this.ipl) this.iplRun(); return this.outp[p]; }
  iplRun() {
    if (!this.iplP) return; this.iplP = false; const q = this.in, v = q[0];
    if (this.ipl === 1) { if (v !== 0xCC) return; this.iplHead(v); return; }
    const d = v - this.iplN & 255; if (d === 0) { this.ram[this.iplA] = q[1]; this.iplA = this.iplA + 1 & 0xFFFF; this.iplN = this.iplN + 1 & 255; this.outp[0] = v; } else if (d < 128) this.iplHead(v);
  }
  iplHead(v) { const q = this.in, a = q[2] | q[3] << 8; this.outp[0] = v; if (q[1]) { this.ipl = 2; this.iplA = a; this.iplN = 0; } else { this.ipl = 0; this.pc = a; this.sp = 0xEF; this.a = this.x = this.y = 0; } }
  rd(a) { if ((a & 0xFFF0) === 0xF0) { const r = a & 15; if (r === 2) return this.da; if (r === 3) return this.dsp[this.da & 127]; if (r >= 4 && r < 8) return this.in[r - 4]; if (r >= 13) { const t = this.t[r - 13], o = t.o; t.o = 0; return o; } if (r === 8 || r === 9) return this.ram[a]; return 0; } return this.ram[a]; }
  wr(a, v) {
    this.ram[a] = v; if ((a & 0xFFF0) !== 0xF0) return; const r = a & 15;
    if (r === 1) { for (let i = 0; i < 3; i++) { const t = this.t[i], on = v >> i & 1; if (on && !t.on) { t.c = 0; t.o = 0; } t.on = on; } if (v & 16) this.in[0] = this.in[1] = 0; if (v & 32) this.in[2] = this.in[3] = 0; if (v & 128) { this.ipl0 = 1; } }
    else if (r === 2) this.da = v; else if (r === 3) { if (this.da < 128) this.dspW(this.da, v); } else if (r >= 4 && r < 8) this.outp[r - 4] = v; else if (r >= 10 && r < 13) this.t[r - 10].tgt = v;
  }
  dspW(a, v) { if (a === 0x7C) { this.dsp[a] = 0; return; } this.dsp[a] = v; if (a === 0x4C) this.kon |= v; }
  f() { const v = this.ram[this.pc]; this.pc = this.pc + 1 & 0xFFFF; return v; }
  f16() { const l = this.f(); return l | this.f() << 8; }
  d(o) { return (o & 255) | (this.fp ? 256 : 0); }
  nz(v) { this.fz = v & 255 ? 0 : 1; this.fn = v >> 7 & 1; return v & 255; }
  push(v) { this.ram[256 | this.sp] = v; this.sp = this.sp - 1 & 255; } pop() { this.sp = this.sp + 1 & 255; return this.ram[256 | this.sp]; }
  psw() { return this.fn << 7 | this.fv << 6 | this.fp << 5 | this.fb << 4 | this.fh << 3 | this.fi << 2 | this.fz << 1 | this.fc; }
  setPsw(v) { this.fn = v >> 7; this.fv = v >> 6 & 1; this.fp = v >> 5 & 1; this.fb = v >> 4 & 1; this.fh = v >> 3 & 1; this.fi = v >> 2 & 1; this.fz = v >> 1 & 1; this.fc = v & 1; }
  bra(c) { const o = this.f(); if (c) { this.pc = this.pc + s8(o) & 0xFFFF; this.cyc += 2; } }
  op2(k, a, b) {
    switch (k) { case 0: return this.nz(a | b); case 1: return this.nz(a & b); case 2: return this.nz(a ^ b); case 3: { const r = a - b; this.fc = r >= 0 ? 1 : 0; this.nz(r & 255); return a; }
      case 5: b ^= 255; /* sbc */ default: { const r = a + b + this.fc; this.fv = ~(a ^ b) & (a ^ r) & 128 ? 1 : 0; this.fh = (a & 15) + (b & 15) + this.fc > 15 ? 1 : 0; this.fc = r > 255 ? 1 : 0; return this.nz(r & 255); } }
  }
  rm(k, v) { let r; switch (k) { case 0: this.fc = v >> 7; r = v << 1; break; case 1: r = v << 1 | this.fc; this.fc = v >> 7; break; case 2: this.fc = v & 1; r = v >> 1; break; case 3: r = v >> 1 | this.fc << 7; this.fc = v & 1; break; case 4: r = v - 1; break; default: r = v + 1; } return this.nz(r & 255); }
  ea(op) { switch (op & 0x1F) { case 0x04: return this.d(this.f()); case 0x05: return this.f16(); case 0x06: return this.d(this.x); case 0x07: { const o = this.f() + this.x; return this.rd(this.d(o)) | this.rd(this.d(o + 1)) << 8; } case 0x14: return this.d(this.f() + this.x); case 0x15: return this.f16() + this.x & 0xFFFF; case 0x16: return this.f16() + this.y & 0xFFFF; case 0x17: { const o = this.f(); return (this.rd(this.d(o)) | this.rd(this.d(o + 1)) << 8) + this.y & 0xFFFF; } } return 0; }
  step() {
    const op = this.f(), lo = op & 15, hi = op >> 4, k = op >> 5; this.cyc += CY[op];
    if (lo >= 4 && lo <= 7) { const a = this.ea(op); if (hi < 12) { const r = this.op2(k, this.a, this.rd(a)); this.a = r; } else if (hi < 14) this.wr(a, this.a); else this.a = this.nz(this.rd(a)); return; }
    if (lo === 8 && hi < 12) { if (hi & 1) { const v = this.f(), a = this.d(this.f()), r = this.op2(k, this.rd(a), v); if (k !== 3) this.wr(a, r); } else this.a = this.op2(k, this.a, this.f()); return; }
    if (lo === 9 && hi < 12) { let v, a; if (hi & 1) { v = this.rd(this.d(this.y)); a = this.d(this.x); } else { v = this.rd(this.d(this.f())); a = this.d(this.f()); } const r = this.op2(k, this.rd(a), v); if (k !== 3) this.wr(a, r); return; }
    if (lo === 1) { const v = 0xFFDE - hi * 2; this.push(this.pc >> 8); this.push(this.pc & 255); this.pc = this.ram[v] | this.ram[v + 1] << 8; return; }
    if (lo === 2) { const a = this.d(this.f()), b = 1 << k, v = this.rd(a); this.wr(a, hi & 1 ? v & ~b : v | b); return; }
    if (lo === 3) { const v = this.rd(this.d(this.f())) >> k & 1; this.bra(hi & 1 ? !v : v); return; }
    if (lo === 11 && hi < 12) { const a = this.d(this.f() + (hi & 1 ? this.x : 0)); this.wr(a, this.rm(k, this.rd(a))); return; }
    if (lo === 12 && hi < 12) { if (hi & 1) this.a = this.rm(k, this.a); else { const a = this.f16(); this.wr(a, this.rm(k, this.rd(a))); } return; }
    switch (op) {
      case 0x00: break; case 0x10: this.bra(!this.fn); break; case 0x30: this.bra(this.fn); break; case 0x50: this.bra(!this.fv); break; case 0x70: this.bra(this.fv); break; case 0x90: this.bra(!this.fc); break; case 0xB0: this.bra(this.fc); break; case 0xD0: this.bra(!this.fz); break; case 0xF0: this.bra(this.fz); break; case 0x2F: { const o = this.f(); this.pc = this.pc + s8(o) & 0xFFFF; break; }
      case 0x20: this.fp = 0; break; case 0x40: this.fp = 1; break; case 0x60: this.fc = 0; break; case 0x80: this.fc = 1; break; case 0xA0: this.fi = 1; break; case 0xC0: this.fi = 0; break; case 0xE0: this.fv = this.fh = 0; break; case 0xED: this.fc ^= 1; break;
      case 0xC8: this.op2(3, this.x, this.f()); break; case 0xC9: this.wr(this.f16(), this.x); break; case 0xD8: this.wr(this.d(this.f()), this.x); break; case 0xD9: this.wr(this.d(this.f() + this.y), this.x); break; case 0xE8: this.a = this.nz(this.f()); break; case 0xE9: this.x = this.nz(this.rd(this.f16())); break; case 0xF8: this.x = this.nz(this.rd(this.d(this.f()))); break; case 0xF9: this.x = this.nz(this.rd(this.d(this.f() + this.y))); break;
      case 0x0A: case 0x2A: case 0x4A: case 0x6A: case 0x8A: case 0xAA: case 0xCA: case 0xEA: { const w = this.f16(), a = w & 0x1FFF, b = w >> 13, v = this.rd(a), t = v >> b & 1; switch (op) { case 0x0A: this.fc |= t; break; case 0x2A: this.fc |= t ^ 1; break; case 0x4A: this.fc &= t; break; case 0x6A: this.fc &= t ^ 1; break; case 0x8A: this.fc ^= t; break; case 0xAA: this.fc = t; break; case 0xCA: this.wr(a, v & ~(1 << b) | this.fc << b); break; default: this.wr(a, v ^ 1 << b); } break; }
      case 0x1A: case 0x3A: { const o = this.f(), a = this.d(o), b = this.d(o + 1), v = (this.rd(a) | this.rd(b) << 8) + (op === 0x3A ? 1 : -1) & 0xFFFF; this.wr(a, v & 255); this.wr(b, v >> 8); this.fz = v ? 0 : 1; this.fn = v >> 15; break; }
      case 0x5A: case 0x7A: case 0x9A: case 0xBA: { const o = this.f(), m = this.rd(this.d(o)) | this.rd(this.d(o + 1)) << 8, ya = this.y << 8 | this.a; if (op === 0x5A) { const r = ya - m; this.fc = r >= 0 ? 1 : 0; this.fz = r & 0xFFFF ? 0 : 1; this.fn = r >> 15 & 1; break; } if (op === 0xBA) { this.a = m & 255; this.y = m >> 8; this.fz = m ? 0 : 1; this.fn = m >> 15; break; } const q = op === 0x9A ? m ^ 0xFFFF : m, c = op === 0x9A ? 1 : 0, r = ya + q + c; this.fv = ~(ya ^ q) & (ya ^ r) & 0x8000 ? 1 : 0; this.fh = (ya & 0xFFF) + (q & 0xFFF) + c > 0xFFF ? 1 : 0; this.fc = r > 0xFFFF ? 1 : 0; this.a = r & 255; this.y = r >> 8 & 255; this.fz = r & 0xFFFF ? 0 : 1; this.fn = r >> 15 & 1; break; }
      case 0xDA: { const o = this.f(); this.wr(this.d(o), this.a); this.wr(this.d(o + 1), this.y); break; } case 0xFA: { const v = this.rd(this.d(this.f())); this.wr(this.d(this.f()), v); break; }
      case 0xCB: this.wr(this.d(this.f()), this.y); break; case 0xDB: this.wr(this.d(this.f() + this.x), this.y); break; case 0xEB: this.y = this.nz(this.rd(this.d(this.f()))); break; case 0xFB: this.y = this.nz(this.rd(this.d(this.f() + this.x))); break;
      case 0xCC: this.wr(this.f16(), this.y); break; case 0xDC: this.y = this.nz(this.y - 1 & 255); break; case 0xEC: this.y = this.nz(this.rd(this.f16())); break; case 0xFC: this.y = this.nz(this.y + 1 & 255); break;
      case 0x0D: this.push(this.psw()); break; case 0x2D: this.push(this.a); break; case 0x4D: this.push(this.x); break; case 0x6D: this.push(this.y); break; case 0x8E: this.setPsw(this.pop()); break; case 0xAE: this.a = this.pop(); break; case 0xCE: this.x = this.pop(); break; case 0xEE: this.y = this.pop(); break;
      case 0x1D: this.x = this.nz(this.x - 1 & 255); break; case 0x3D: this.x = this.nz(this.x + 1 & 255); break; case 0x5D: this.x = this.nz(this.a); break; case 0x7D: this.a = this.nz(this.x); break; case 0x8D: this.y = this.nz(this.f()); break; case 0x9D: this.x = this.nz(this.sp); break; case 0xAD: this.op2(3, this.y, this.f()); break; case 0xBD: this.sp = this.x; break; case 0xCD: this.x = this.nz(this.f()); break; case 0xDD: this.a = this.nz(this.y); break; case 0xFD: this.y = this.nz(this.a); break;
      case 0x0E: case 0x4E: { const a = this.f16(), v = this.rd(a); this.nz(this.a - v & 255); this.wr(a, op === 0x0E ? v | this.a : v & ~this.a); break; }
      case 0x1E: this.op2(3, this.x, this.rd(this.f16())); break; case 0x3E: this.op2(3, this.x, this.rd(this.d(this.f()))); break; case 0x5E: this.op2(3, this.y, this.rd(this.f16())); break; case 0x7E: this.op2(3, this.y, this.rd(this.d(this.f()))); break;
      case 0x2E: this.bra(this.rd(this.d(this.f())) !== this.a); break; case 0xDE: this.bra(this.rd(this.d(this.f() + this.x)) !== this.a); break; case 0x6E: { const a = this.d(this.f()), v = this.rd(a) - 1 & 255; this.wr(a, v); this.bra(v); break; } case 0xFE: this.y = this.y - 1 & 255; this.bra(this.y); break;
      case 0x9E: { const ya = this.y << 8 | this.a; this.fv = this.y >= this.x ? 1 : 0; this.fh = (this.y & 15) >= (this.x & 15) ? 1 : 0; if (this.y < this.x << 1) { this.a = Math.floor(ya / this.x) & 255; this.y = ya % this.x; } else { this.a = 255 - Math.floor((ya - (this.x << 9)) / (256 - this.x)) & 255; this.y = (this.x + (ya - (this.x << 9)) % (256 - this.x)) & 255; } this.nz(this.a); break; }
      case 0xCF: { const r = this.y * this.a; this.a = r & 255; this.y = r >> 8; this.nz(this.y); break; }
      case 0xBE: if (!this.fc || this.a > 0x99) { this.a = this.a - 0x60 & 255; this.fc = 0; } if (!this.fh || (this.a & 15) > 9) this.a = this.a - 6 & 255; this.nz(this.a); break; case 0xDF: if (this.fc || this.a > 0x99) { this.a = this.a + 0x60 & 255; this.fc = 1; } if (this.fh || (this.a & 15) > 9) this.a = this.a + 6 & 255; this.nz(this.a); break;
      case 0x0F: this.push(this.pc >> 8); this.push(this.pc & 255); this.push(this.psw()); this.fb = 1; this.fi = 0; this.pc = this.ram[0xFFDE] | this.ram[0xFFDF] << 8; break;
      case 0x1F: { const a = this.f16() + this.x & 0xFFFF; this.pc = this.rd(a) | this.rd(a + 1 & 0xFFFF) << 8; break; } case 0x5F: this.pc = this.f16(); break; case 0x3F: { const a = this.f16(); this.push(this.pc >> 8); this.push(this.pc & 255); this.pc = a; break; } case 0x4F: { const a = this.f(); this.push(this.pc >> 8); this.push(this.pc & 255); this.pc = 0xFF00 | a; break; }
      case 0x6F: this.pc = this.pop(); this.pc |= this.pop() << 8; break; case 0x7F: this.setPsw(this.pop()); this.pc = this.pop(); this.pc |= this.pop() << 8; break;
      case 0x8F: { const v = this.f(); this.wr(this.d(this.f()), v); break; } case 0x9F: this.a = this.nz(this.a >> 4 | (this.a & 15) << 4); break; case 0xAF: this.wr(this.d(this.x), this.a); this.x = this.x + 1 & 255; break; case 0xBF: this.a = this.nz(this.rd(this.d(this.x))); this.x = this.x + 1 & 255; break;
      case 0xEF: case 0xFF: this.halt = true; break;
    }
  }
  run(n) { // n = cycles of 1.024 MHz
    this.bud += n; if (this.ipl) this.iplRun();
    while (this.bud > 0) { let c = 4; if (!this.ipl && !this.halt) { this.cyc = 0; this.step(); c = this.cyc; } this.bud -= c; for (let i = 0; i < 3; i++) { const t = this.t[i], P = i < 2 ? 128 : 16; t.div += c; while (t.div >= P) { t.div -= P; if (t.on) { t.c = t.c + 1 & 255; if (t.c === t.tgt) { t.c = 0; t.o = t.o + 1 & 15; } } } } this.sc += c; while (this.sc >= 32) { this.sc -= 32; this.sample(); } }
  }
  tick(r) { return r && (this.cnt + ROFF[r]) % RATE[r] === 0; }
  brr(v, n) { // decodes four samples
    const R = this.ram, h = v.hdr, sh = h >> 4, flt = h >> 2 & 3, p = v.adr + 1 + (v.off >> 1) & 0xFFFF, w = R[p] << 8 | R[p + 1 & 0xFFFF];
    for (let i = 0; i < 4; i++) { let s = s16(w << i * 4) >> 12; s = sh < 13 ? s << sh >> 1 : s < 0 ? -2048 : 0; const a = v.p1, b = v.p2 >> 1; if (flt === 1) s += (a >> 1) + (-a >> 5); else if (flt === 2) s += a - b + (b >> 4) + (a * -3 >> 6); else if (flt === 3) s += a - b + (a * -13 >> 7) + (b * 3 >> 4); s = s16(cl16(s) << 1); v.p2 = v.p1; v.p1 = s; v.buf[v.bi] = s; v.bi = v.bi === 11 ? 0 : v.bi + 1; }
  }
  sample() {
    const D = this.dsp, R = this.ram, flg = D[0x6C]; this.cnt = this.cnt ? this.cnt - 1 : 0x77FF; this.even ^= 1; let kon = 0, koff = D[0x5C]; if (this.even) { kon = this.kon; this.kon = 0; } if (this.tick(flg & 31)) { const n = this.noise; this.noise = (n << 14 ^ n << 13) & 0x4000 | n >> 1; }
    let L = 0, Rr = 0, eL = 0, eR = 0, prev = 0; const dir = D[0x5D] << 8;
    for (let i = 0; i < 8; i++) {
      const v = this.v[i], q = i << 4, bit = 1 << i; if (kon & bit) { v.kon = 5; v.on = true; v.env = 0; v.st = 0; D[0x7C] &= ~bit; }
      if (!v.on) { D[q | 8] = D[q | 9] = 0; prev = 0; continue; }
      if (v.kon) { if (v.kon === 5) { const e = dir + D[q | 4] * 4 & 0xFFFF; v.adr = R[e] | R[e + 1 & 0xFFFF] << 8; v.off = 0; v.bi = 0; v.p1 = v.p2 = 0; v.hdr = R[v.adr]; v.buf.fill(0); v.pos = 0; for (let n = 0; n < 3; n++) { this.brr(v); v.off += 4; } } v.kon--; prev = 0; if (v.kon) continue; }
      let pit = D[q | 2] | (D[q | 3] & 63) << 8; if (D[0x2D] & bit && i) pit += (prev >> 5) * pit >> 10;
      const o = v.pos >> 4 & 255, st = v.bi + (v.pos >> 12), B = v.buf; let s;
      if (D[0x3D] & bit) s = s16(this.noise << 1); else { s = GAUSS[255 - o] * B[st % 12] >> 11; s += GAUSS[511 - o] * B[(st + 1) % 12] >> 11; s += GAUSS[256 + o] * B[(st + 2) % 12] >> 11; s = s16(s); s += GAUSS[o] * B[(st + 3) % 12] >> 11; s = cl16(s) & ~1; }
      s = (s * v.env >> 11) & ~1; prev = s; D[q | 9] = s >> 8 & 255; D[q | 8] = v.env >> 4;
      if (flg & 0x80 || (v.hdr & 3) === 1) { v.env = 0; v.st = 3; } if (koff & bit) v.st = 3;
      if (v.st === 3) { v.env -= 8; if (v.env <= 0) { v.env = 0; if ((v.hdr & 3) === 1) { v.on = false; } } } else {
        const a1 = D[q | 5], a2 = D[q | 6], g = D[q | 7]; let e = v.env, r, m = 0;
        if (a1 & 128) { if (v.st === 0) { r = (a1 & 15) * 2 + 1; if (this.tick(r)) { e += r === 31 ? 1024 : 32; } } else if (v.st === 1) { r = (a1 >> 4 & 7) * 2 + 16; if (this.tick(r)) { e--; e -= e >> 8; } } else { r = a2 & 31; if (this.tick(r)) { e--; e -= e >> 8; } } if (v.st === 1 && e >> 8 <= a2 >> 5) v.st = 2; }
        else if (!(g & 128)) e = (g & 127) << 4; else { r = g & 31; m = g >> 5 & 3; if (this.tick(r)) { if (m === 0) e -= 32; else if (m === 1) { e--; e -= e >> 8; } else if (m === 2) e += 32; else e += e < 0x600 ? 32 : 8; } }
        if (e > 0x7FF) { e = 0x7FF; if (v.st === 0) v.st = 1; } else if (e < 0) e = 0; if (v.st === 0 && a1 & 128 && e >= 0x7E0) v.st = 1; v.env = e;
      }
      v.pos += Math.min(pit, 0x3FFF); while (v.pos >= 0x4000) { v.pos -= 0x4000; if (v.off >= 16) { if (v.hdr & 1) { D[0x7C] |= bit; const e = dir + D[q | 4] * 4 + 2 & 0xFFFF; v.adr = R[e] | R[e + 1 & 0xFFFF] << 8; } else v.adr = v.adr + 9 & 0xFFFF; v.off = 0; v.hdr = R[v.adr]; } this.brr(v); v.off += 4; }
      const l = s * s8(D[q]) >> 7, rr = s * s8(D[q | 1]) >> 7; L = cl16(L + l); Rr = cl16(Rr + rr); if (D[0x4D] & bit) { eL = cl16(eL + l); eR = cl16(eR + rr); }
    }
    // echo
    const ep = (D[0x6D] << 8) + this.eo & 0xFFFF, F = this.fir, fi = this.fi2 = this.fi2 + 1 & 7; F[0][fi] = s16(R[ep] | R[ep + 1 & 0xFFFF] << 8) >> 1; F[1][fi] = s16(R[ep + 2 & 0xFFFF] | R[ep + 3 & 0xFFFF] << 8) >> 1; let fl = 0, fr = 0;
    for (let i = 0; i < 8; i++) { const c = s8(D[i << 4 | 15]), j = fi + 1 + i & 7; fl += F[0][j] * c >> 6; fr += F[1][j] * c >> 6; if (i === 6) { fl = s16(fl); fr = s16(fr); } } fl = cl16(fl) & ~1; fr = cl16(fr) & ~1;
    if (!(flg & 0x20)) { const fb = s8(D[0x0D]), a = cl16(eL + (fl * fb >> 7)) & ~1, b = cl16(eR + (fr * fb >> 7)) & ~1; R[ep] = a & 255; R[ep + 1 & 0xFFFF] = a >> 8 & 255; R[ep + 2 & 0xFFFF] = b & 255; R[ep + 3 & 0xFFFF] = b >> 8 & 255; } if (!this.eo) this.elen = (D[0x7D] & 15) << 11; this.eo += 4; if (this.eo >= this.elen) this.eo = 0;
    L = cl16((L * s8(D[0x0C]) >> 7) + (fl * s8(D[0x2C]) >> 7)); Rr = cl16((Rr * s8(D[0x1C]) >> 7) + (fr * s8(D[0x3C]) >> 7)); if (flg & 0x40) L = Rr = 0;
    if (this.rate) { const st = 32040 / this.rate; while (this.rp < 1) { if (this.outBuf.length < 32768) this.outBuf.push((this.lastL + (L - this.lastL) * this.rp) / 32768, (this.lastR + (Rr - this.lastR) * this.rp) / 32768); this.rp += st; } this.rp -= 1; this.lastL = L; this.lastR = Rr; } if (this.tap) this.tap(L, Rr);
  }
}
root.SNAPU = APU; if (typeof module !== 'undefined') module.exports = APU;
})(typeof window !== 'undefined' ? window : globalThis);
