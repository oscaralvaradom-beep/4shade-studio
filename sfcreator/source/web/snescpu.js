// SFCreator · 65816 processor of the Super Nintendo, written for the built-in emulator.
(function (root) {
class CPU {
  constructor(bus) { this.b = bus; this.a = this.x = this.y = this.d = 0; this.s = 0x1FF; this.db = this.pb = this.pc = 0; this.fc = this.fz = this.fd = this.fv = this.fn = 0; this.fi = this.m = this.xf = this.e = 1; this.cyc = 0; this.wai = false; this.stp = false; this.nmi = false; this.irq = false; }
  reset() { this.pc = this.r(0xFFFC) | this.r(0xFFFD) << 8; this.pb = 0; this.e = this.m = this.xf = this.fi = 1; }
  r(a) { return this.b.read(a); }
  w(a, v) { this.b.write(a, v); }
  f() { const v = this.b.read(this.pb << 16 | this.pc); this.pc = this.pc + 1 & 0xFFFF; return v; }
  f16() { const l = this.f(); return l | this.f() << 8; }
  f24() { const l = this.f16(); return l | this.f() << 16; }
  r16(a) { const l = this.b.read(a); return l | this.b.read(a + 1 & 0xFFFFFF) << 8; }
  io(n = 1) { this.cyc += 6 * n; }
  push(v) { this.w(this.s, v & 255); this.s = this.e ? 0x100 | this.s - 1 & 255 : this.s - 1 & 0xFFFF; }
  pop() { this.s = this.e ? 0x100 | this.s + 1 & 255 : this.s + 1 & 0xFFFF; return this.r(this.s); }
  push16(v) { this.push(v >> 8); this.push(v); }
  pop16() { const l = this.pop(); return l | this.pop() << 8; }
  getP() { return this.fn << 7 | this.fv << 6 | this.m << 5 | this.xf << 4 | this.fd << 3 | this.fi << 2 | this.fz << 1 | this.fc; }
  setP(p) { this.fn = p >> 7 & 1; this.fv = p >> 6 & 1; this.m = this.e | p >> 5 & 1; this.xf = this.e | p >> 4 & 1; this.fd = p >> 3 & 1; this.fi = p >> 2 & 1; this.fz = p >> 1 & 1; this.fc = p & 1; if (this.xf) { this.x &= 255; this.y &= 255; } }
  nz8(v) { this.fz = v & 255 ? 0 : 1; this.fn = v >> 7 & 1; } nz16(v) { this.fz = v & 0xFFFF ? 0 : 1; this.fn = v >> 15 & 1; }
  nzm(v) { if (this.m) this.nz8(v); else this.nz16(v); } nzx(v) { if (this.xf) this.nz8(v); else this.nz16(v); }
  // addressing modes: they return a 24-bit address
  dp() { const o = this.f(); if (this.d & 255) this.cyc += 6; return this.d + o & 0xFFFF; }
  dpi(i) { const o = this.f(); this.cyc += this.d & 255 ? 12 : 6; return this.e && !(this.d & 255) ? this.d | o + i & 255 : this.d + o + i & 0xFFFF; }
  p16(a) { return this.r(a) | this.r(a + 1 & 0xFFFF) << 8; }
  p24(a) { return this.p16(a) | this.r(a + 2 & 0xFFFF) << 16; }
  abs() { return this.db << 16 | this.f16(); }
  absi(i, w) { const b = this.f16(), a = (this.db << 16 | b) + i & 0xFFFFFF; if (w || !this.xf || (b & 0xFF00) !== (b + i & 0xFF00)) this.cyc += 6; return a; }
  indy(w) { const b = this.p16(this.dp()); if (w || !this.xf || (b & 0xFF00) !== (b + this.y & 0xFF00)) this.cyc += 6; return (this.db << 16 | b) + this.y & 0xFFFFFF; }
  sr() { const o = this.f(); this.cyc += 6; return this.s + o & 0xFFFF; }
  addr(op) {
    const st = (op & 0xE0) === 0x80;
    switch (op & 0x1F) {
      case 0x01: return this.db << 16 | this.p16(this.dpi(this.x));
      case 0x03: return this.sr();
      case 0x05: return this.dp();
      case 0x07: return this.p24(this.dp());
      case 0x0D: return this.abs();
      case 0x0F: return this.f24();
      case 0x11: return this.indy(st);
      case 0x12: return this.db << 16 | this.p16(this.dp());
      case 0x13: { const a = this.p16(this.sr()); this.cyc += 6; return (this.db << 16 | a) + this.y & 0xFFFFFF; }
      case 0x15: return this.dpi(this.x);
      case 0x17: return this.p24(this.dp()) + this.y & 0xFFFFFF;
      case 0x19: return this.absi(this.y, st);
      case 0x1D: return this.absi(this.x, st);
      case 0x1F: return this.f24() + this.x & 0xFFFFFF;
    }
    return 0;
  }
  adc(v) {
    if (this.m) { const a = this.a & 255; let r; if (this.fd) { r = (a & 15) + (v & 15) + this.fc; if (r > 9) r += 6; r = (a & 0xF0) + (v & 0xF0) + (r > 15 ? 16 : 0) + (r & 15); this.fv = ~(a ^ v) & (a ^ r) & 0x80 ? 1 : 0; if (r > 0x9F) r += 0x60; } else { r = a + v + this.fc; this.fv = ~(a ^ v) & (a ^ r) & 0x80 ? 1 : 0; } this.fc = r > 255 ? 1 : 0; this.a = this.a & 0xFF00 | r & 255; this.nz8(r); }
    else { const a = this.a; let r; if (this.fd) { let c = this.fc; r = 0; for (let i = 0; i < 16; i += 4) { let n = (a >> i & 15) + (v >> i & 15) + c; if (i === 12) this.fv = ~(a ^ v) & (a ^ (n << 12 | r)) & 0x8000 ? 1 : 0; if (n > 9) n += 6; c = n > 15 ? 1 : 0; r |= (n & 15) << i; } this.fc = c; } else { r = a + v + this.fc; this.fv = ~(a ^ v) & (a ^ r) & 0x8000 ? 1 : 0; this.fc = r > 65535 ? 1 : 0; } this.a = r & 0xFFFF; this.nz16(r); }
  }
  sbc(v) {
    if (!this.fd) { this.adc(this.m ? v ^ 255 : v ^ 0xFFFF); return; }
    const w = this.m ? 8 : 16, M = this.m ? 255 : 0xFFFF, a = this.a & M, t = a - v - (1 - this.fc); this.fv = (a ^ v) & (a ^ t) & (this.m ? 0x80 : 0x8000) ? 1 : 0; let c = this.fc, r = 0;
    for (let i = 0; i < w; i += 4) { let n = (a >> i & 15) - (v >> i & 15) - (1 - c); if (n < 0) { n += 10; c = 0; } else c = 1; r |= (n & 15) << i; } this.fc = c; this.a = this.m ? this.a & 0xFF00 | r : r; this.nzm(r);
  }
  cmp(a, v, eight) { if (eight) { a &= 255; this.fc = a >= v ? 1 : 0; this.nz8(a - v); } else { this.fc = a >= v ? 1 : 0; this.nz16(a - v); } }
  alu(k, v) {
    const lo = this.m;
    switch (k) {
      case 0: this.a |= v; this.nzm(this.a); break;
      case 1: this.a = lo ? this.a & (0xFF00 | v) : this.a & v; this.nzm(this.a); break;
      case 2: this.a ^= v; this.nzm(this.a); break;
      case 3: this.adc(v); break;
      case 5: this.a = lo ? this.a & 0xFF00 | v : v; this.nzm(v); break;
      case 6: this.cmp(this.a, v, lo); break;
      case 7: this.sbc(v); break;
    }
  }
  rmw(k, v) { // 0 asl 1 rol 2 lsr 3 ror 6 dec 7 inc
    const M = this.m ? 255 : 0xFFFF, H = this.m ? 0x80 : 0x8000; let r;
    switch (k) { case 0: this.fc = v & H ? 1 : 0; r = v << 1; break; case 1: r = v << 1 | this.fc; this.fc = v & H ? 1 : 0; break; case 2: this.fc = v & 1; r = v >> 1; break; case 3: r = v >> 1 | (this.fc ? H : 0); this.fc = v & 1; break; case 6: r = v - 1; break; default: r = v + 1; }
    r &= M; this.nzm(r); this.cyc += 6; return r;
  }
  mem(k, a) { if (this.m) this.w(a, this.rmw(k, this.r(a))); else { const r = this.rmw(k, this.r16(a)); this.w(a + 1 & 0xFFFFFF, r >> 8); this.w(a, r & 255); } }
  acc(k) { if (this.m) this.a = this.a & 0xFF00 | this.rmw(k, this.a & 255); else this.a = this.rmw(k, this.a); }
  ldx16(a) { return this.xf ? this.r(a) : this.r16(a); }
  im() { return this.m ? this.f() : this.f16(); } ix() { return this.xf ? this.f() : this.f16(); }
  rm(a) { return this.m ? this.r(a) : this.r16(a); }
  sm(a, v) { this.w(a, v & 255); if (!this.m) this.w(a + 1 & 0xFFFFFF, v >> 8); }
  sx(a, v) { this.w(a, v & 255); if (!this.xf) this.w(a + 1 & 0xFFFFFF, v >> 8); }
  bra(c) { const o = this.f(); if (c) { this.cyc += 6; const n = this.pc + (o << 24 >> 24) & 0xFFFF; if (this.e && (n ^ this.pc) & 0xFF00) this.cyc += 6; this.pc = n; } }
  bit(v, im) { const M = this.m ? 255 : 0xFFFF; this.fz = this.a & v & M ? 0 : 1; if (!im) { this.fn = v >> (this.m ? 7 : 15) & 1; this.fv = v >> (this.m ? 6 : 14) & 1; } }
  intr(vec) { if (!this.e) this.push(this.pb); this.push16(this.pc); this.push(this.e ? this.getP() & 0xEF : this.getP()); this.pb = 0; this.fi = 1; this.fd = 0; this.pc = this.r(vec) | this.r(vec + 1) << 8; this.cyc += 12; }
  soft(n, e) { this.f(); if (!this.e) this.push(this.pb); this.push16(this.pc); this.push(this.getP()); this.pb = 0; this.fi = 1; this.fd = 0; const v = this.e ? e : n; this.pc = this.r(v) | this.r(v + 1) << 8; }
  move(dir) { const d = this.f(), s = this.f(); this.db = d; this.w(d << 16 | this.y, this.r(s << 16 | this.x)); const M = this.xf ? 255 : 0xFFFF; this.x = this.x + dir & M; this.y = this.y + dir & M; this.a = this.a - 1 & 0xFFFF; if (this.a !== 0xFFFF) this.pc = this.pc - 3 & 0xFFFF; this.cyc += 12; }
  step() {
    if (this.stp) { this.cyc += 6; return; }
    if (this.nmi) { this.nmi = false; this.wai = false; this.intr(this.e ? 0xFFFA : 0xFFEA); return; }
    if (this.irq) { this.wai = false; if (!this.fi) { this.intr(this.e ? 0xFFFE : 0xFFEE); return; } }
    if (this.wai) { this.cyc += 6; return; }
    const op = this.f(), lo = op & 0x1F, M = this.m, k = op >> 5;
    if ((op & 1 && lo !== 0x09 && lo !== 0x0B && lo !== 0x1B) || lo === 0x12) { const a = this.addr(op); if (k === 4) this.sm(a, this.a); else this.alu(k, M ? this.r(a) : this.r16(a)); return; }
    if (lo === 0x09 && op !== 0x89) { this.alu(k, this.im()); return; }
    switch (op) {
      case 0x00: this.soft(0xFFE6, 0xFFFE); break; case 0x02: this.soft(0xFFE4, 0xFFF4); break;
      case 0x04: case 0x0C: case 0x14: case 0x1C: { const a = op & 8 ? this.abs() : this.dp(), v = this.rm(a), A = M ? this.a & 255 : this.a; this.fz = v & A ? 0 : 1; this.cyc += 6; this.sm(a, op & 16 ? v & ~A & 0xFFFF : v | A); break; }
      case 0x06: case 0x26: case 0x46: case 0x66: case 0xC6: case 0xE6: this.mem(k, this.dp()); break;
      case 0x0E: case 0x2E: case 0x4E: case 0x6E: case 0xCE: case 0xEE: this.mem(k, this.abs()); break;
      case 0x16: case 0x36: case 0x56: case 0x76: case 0xD6: case 0xF6: this.mem(k, this.dpi(this.x)); break;
      case 0x1E: case 0x3E: case 0x5E: case 0x7E: case 0xDE: case 0xFE: this.mem(k, this.absi(this.x, 1)); break;
      case 0x0A: case 0x2A: case 0x4A: case 0x6A: this.acc(k); break; case 0x1A: this.acc(7); break; case 0x3A: this.acc(6); break;
      case 0x08: this.io(); this.push(this.getP()); break; case 0x28: this.io(2); this.setP(this.pop()); break;
      case 0x0B: this.io(); this.push16(this.d); break; case 0x2B: this.io(2); this.d = this.pop16(); this.nz16(this.d); break;
      case 0x4B: this.io(); this.push(this.pb); break; case 0x8B: this.io(); this.push(this.db); break; case 0xAB: this.io(2); this.db = this.pop(); this.nz8(this.db); break;
      case 0x48: this.io(); if (M) this.push(this.a & 255); else this.push16(this.a); break;
      case 0x68: { this.io(2); if (M) { const v = this.pop(); this.a = this.a & 0xFF00 | v; this.nz8(v); } else { this.a = this.pop16(); this.nz16(this.a); } break; }
      case 0xDA: this.io(); if (this.xf) this.push(this.x); else this.push16(this.x); break; case 0x5A: this.io(); if (this.xf) this.push(this.y); else this.push16(this.y); break;
      case 0xFA: this.io(2); this.x = this.xf ? this.pop() : this.pop16(); this.nzx(this.x); break; case 0x7A: this.io(2); this.y = this.xf ? this.pop() : this.pop16(); this.nzx(this.y); break;
      case 0x10: this.bra(!this.fn); break; case 0x30: this.bra(this.fn); break; case 0x50: this.bra(!this.fv); break; case 0x70: this.bra(this.fv); break; case 0x80: this.bra(1); break; case 0x90: this.bra(!this.fc); break; case 0xB0: this.bra(this.fc); break; case 0xD0: this.bra(!this.fz); break; case 0xF0: this.bra(this.fz); break;
      case 0x82: { const o = this.f16(); this.io(); this.pc = this.pc + o & 0xFFFF; break; }
      case 0x18: this.io(); this.fc = 0; break; case 0x38: this.io(); this.fc = 1; break; case 0x58: this.io(); this.fi = 0; break; case 0x78: this.io(); this.fi = 1; break; case 0xB8: this.io(); this.fv = 0; break; case 0xD8: this.io(); this.fd = 0; break; case 0xF8: this.io(); this.fd = 1; break;
      case 0x1B: this.io(); this.s = this.e ? 0x100 | this.a & 255 : this.a; break; case 0x3B: this.io(); this.a = this.s; this.nz16(this.a); break; case 0x5B: this.io(); this.d = this.a; this.nz16(this.d); break; case 0x7B: this.io(); this.a = this.d; this.nz16(this.a); break;
      case 0x20: { const a = this.f16(); this.io(); this.push16(this.pc - 1); this.pc = a; break; }
      case 0x22: { const a = this.f16(); this.push(this.pb); this.io(); const b = this.f(); this.push16(this.pc - 1); this.pb = b; this.pc = a; break; }
      case 0xFC: { const a = this.f16(); this.push16(this.pc - 1); this.io(); const p = this.pb << 16 | a + this.x & 0xFFFF; this.pc = this.r16(p); break; }
      case 0x60: this.io(3); this.pc = this.pop16() + 1 & 0xFFFF; break; case 0x6B: this.io(2); this.pc = this.pop16() + 1 & 0xFFFF; this.pb = this.pop(); break;
      case 0x40: this.io(2); this.setP(this.pop()); this.pc = this.pop16(); if (!this.e) this.pb = this.pop(); break;
      case 0x4C: this.pc = this.f16(); break; case 0x5C: { const a = this.f24(); this.pc = a & 0xFFFF; this.pb = a >> 16; break; }
      case 0x6C: this.pc = this.p16(this.f16()); break; case 0x7C: { const a = this.f16(); this.io(); this.pc = this.r16(this.pb << 16 | a + this.x & 0xFFFF); break; }
      case 0xDC: { const a = this.p24(this.f16()); this.pc = a & 0xFFFF; this.pb = a >> 16; break; }
      case 0x24: this.bit(this.rm(this.dp())); break; case 0x2C: this.bit(this.rm(this.abs())); break; case 0x34: this.bit(this.rm(this.dpi(this.x))); break; case 0x3C: this.bit(this.rm(this.absi(this.x, 0))); break; case 0x89: this.bit(this.im(), 1); break;
      case 0x42: this.f(); break; case 0x44: this.move(-1); break; case 0x54: this.move(1); break; case 0x62: { const o = this.f16(); this.io(); this.push16(this.pc + o & 0xFFFF); break; }
      case 0xD4: this.push16(this.p16(this.dp())); break; case 0xF4: this.push16(this.f16()); break;
      case 0x64: this.sm(this.dp(), 0); break; case 0x74: this.sm(this.dpi(this.x), 0); break; case 0x9C: this.sm(this.abs(), 0); break; case 0x9E: this.sm(this.absi(this.x, 1), 0); break;
      case 0x84: this.sx(this.dp(), this.y); break; case 0x8C: this.sx(this.abs(), this.y); break; case 0x94: this.sx(this.dpi(this.x), this.y); break;
      case 0x86: this.sx(this.dp(), this.x); break; case 0x8E: this.sx(this.abs(), this.x); break; case 0x96: this.sx(this.dpi(this.y), this.x); break;
      case 0xA0: this.y = this.ix(); this.nzx(this.y); break; case 0xA4: this.y = this.ldx16(this.dp()); this.nzx(this.y); break; case 0xAC: this.y = this.ldx16(this.abs()); this.nzx(this.y); break; case 0xB4: this.y = this.ldx16(this.dpi(this.x)); this.nzx(this.y); break; case 0xBC: this.y = this.ldx16(this.absi(this.x, 0)); this.nzx(this.y); break;
      case 0xA2: this.x = this.ix(); this.nzx(this.x); break; case 0xA6: this.x = this.ldx16(this.dp()); this.nzx(this.x); break; case 0xAE: this.x = this.ldx16(this.abs()); this.nzx(this.x); break; case 0xB6: this.x = this.ldx16(this.dpi(this.y)); this.nzx(this.x); break; case 0xBE: this.x = this.ldx16(this.absi(this.y, 0)); this.nzx(this.x); break;
      case 0xC0: this.cmp(this.y, this.ix(), this.xf); break; case 0xC4: this.cmp(this.y, this.ldx16(this.dp()), this.xf); break; case 0xCC: this.cmp(this.y, this.ldx16(this.abs()), this.xf); break;
      case 0xE0: this.cmp(this.x, this.ix(), this.xf); break; case 0xE4: this.cmp(this.x, this.ldx16(this.dp()), this.xf); break; case 0xEC: this.cmp(this.x, this.ldx16(this.abs()), this.xf); break;
      case 0xC8: this.io(); this.y = this.y + 1 & (this.xf ? 255 : 0xFFFF); this.nzx(this.y); break; case 0x88: this.io(); this.y = this.y - 1 & (this.xf ? 255 : 0xFFFF); this.nzx(this.y); break; case 0xE8: this.io(); this.x = this.x + 1 & (this.xf ? 255 : 0xFFFF); this.nzx(this.x); break; case 0xCA: this.io(); this.x = this.x - 1 & (this.xf ? 255 : 0xFFFF); this.nzx(this.x); break;
      case 0x8A: this.io(); this.a = M ? this.a & 0xFF00 | this.x & 255 : this.x; this.nzm(this.a); break; case 0x98: this.io(); this.a = M ? this.a & 0xFF00 | this.y & 255 : this.y; this.nzm(this.a); break;
      case 0xAA: this.io(); this.x = this.xf ? this.a & 255 : this.a; this.nzx(this.x); break; case 0xA8: this.io(); this.y = this.xf ? this.a & 255 : this.a; this.nzx(this.y); break;
      case 0x9B: this.io(); this.y = this.x; this.nzx(this.y); break; case 0xBB: this.io(); this.x = this.y; this.nzx(this.x); break;
      case 0x9A: this.io(); this.s = this.e ? 0x100 | this.x & 255 : this.x; break; case 0xBA: this.io(); this.x = this.xf ? this.s & 255 : this.s; this.nzx(this.x); break;
      case 0xC2: { const v = this.f(); this.io(); this.setP(this.getP() & ~v); break; } case 0xE2: { const v = this.f(); this.io(); this.setP(this.getP() | v); break; }
      case 0xEB: this.io(2); this.a = this.a >> 8 | (this.a & 255) << 8; this.nz8(this.a); break;
      case 0xFB: { this.io(); const t = this.fc; this.fc = this.e; this.e = t; if (t) { this.m = this.xf = 1; this.x &= 255; this.y &= 255; this.s = 0x100 | this.s & 255; } break; }
      case 0xCB: this.io(2); this.wai = true; break; case 0xDB: this.stp = true; break; case 0xEA: this.io(); break;
    }
  }
}
root.SNCPU = CPU; if (typeof module !== 'undefined') module.exports = CPU;
})(typeof window !== 'undefined' ? window : globalThis);
