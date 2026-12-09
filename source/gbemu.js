// Mini DMG (Game Boy) emulator: CPU SM83, PPU, timer, joypad, OAM DMA, simple APU. No MBC (32KB ROMs) + MBC1 basic.
(function (root) {
function GB(rom) {
  const g = this;
  g.rom = rom; g.vram = new Uint8Array(0x2000); g.wram = new Uint8Array(0x2000); g.oam = new Uint8Array(0xA0);
  g.hram = new Uint8Array(0x80); g.io = new Uint8Array(0x80); g.eram = new Uint8Array(0x8000);
  g.fb = new Uint8Array(160 * 144); // shade indices 0..3
  g.romBank = 1; g.mbc = rom[0x147] >= 1 && rom[0x147] <= 3 ? 1 : 0;
  g.keys = 0; // bit0 A,1 B,2 Select,3 Start,4 Right,5 Left,6 Up,7 Down (1 = pressed)
  g.apu = null;
  g.reset();
}
GB.prototype.reset = function () {
  const g = this;
  g.a = 0x01; g.f = 0xB0; g.b = 0x00; g.c = 0x13; g.d = 0x00; g.e = 0xD8; g.h = 0x01; g.l = 0x4D;
  g.sp = 0xFFFE; g.pc = 0x100; g.ime = 0; g.imePending = 0; g.halted = 0;
  g.ie = 0; g.io.fill(0); g.io[0x00] = 0xCF; g.io[0x40] = 0x91; g.io[0x47] = 0xFC; g.io[0x48] = 0xFF; g.io[0x49] = 0xFF;
  g.io[0x0F] = 0xE1; g.divc = 0; g.timc = 0; g.lineCyc = 0; g.ly = 0; g.mode = 2; g.frameDone = false; g.statLine = false;
  g.winLine = 0;
};
// ---------- memory ----------
GB.prototype.rb = function (a) {
  const g = this;
  if (a < 0x4000) return g.rom[a];
  if (a < 0x8000) return g.rom[(g.romBank * 0x4000 + (a - 0x4000)) % g.rom.length] | 0;
  if (a < 0xA000) return g.mode === 3 && (g.io[0x40] & 0x80) ? 0xFF : g.vram[a - 0x8000];
  if (a < 0xC000) return g.eram[a - 0xA000];
  if (a < 0xE000) return g.wram[a - 0xC000];
  if (a < 0xFE00) return g.wram[a - 0xE000];
  if (a < 0xFEA0) return g.mode >= 2 && (g.io[0x40] & 0x80) ? 0xFF : g.oam[a - 0xFE00];
  if (a < 0xFF00) return 0xFF;
  if (a < 0xFF80) return g.ior(a & 0x7F);
  if (a < 0xFFFF) return g.hram[a - 0xFF80];
  return g.ie;
};
GB.prototype.wb = function (a, v) {
  const g = this; v &= 0xFF;
  if (a < 0x8000) { if (g.mbc && a >= 0x2000 && a < 0x4000) { g.romBank = (v & 0x1F) || 1; } return; }
  if (a < 0xA000) { if (!(g.mode === 3 && (g.io[0x40] & 0x80))) g.vram[a - 0x8000] = v; return; }
  if (a < 0xC000) { g.eram[a - 0xA000] = v; return; }
  if (a < 0xE000) { g.wram[a - 0xC000] = v; return; }
  if (a < 0xFE00) { g.wram[a - 0xE000] = v; return; }
  if (a < 0xFEA0) { g.oam[a - 0xFE00] = v; return; }
  if (a < 0xFF00) return;
  if (a < 0xFF80) { g.iow(a & 0x7F, v); return; }
  if (a < 0xFFFF) { g.hram[a - 0xFF80] = v; return; }
  g.ie = v;
};
GB.prototype.ior = function (r) {
  const g = this;
  switch (r) {
    case 0x00: {
      const sel = g.io[0]; let lo = 0x0F;
      if (!(sel & 0x10)) lo &= ~((g.keys >> 4) & 0x0F);
      if (!(sel & 0x20)) lo &= ~(g.keys & 0x0F);
      return 0xC0 | (sel & 0x30) | (lo & 0x0F);
    }
    case 0x04: return (g.divc >> 8) & 0xFF;
    case 0x0F: return g.io[0x0F] | 0xE0;
    case 0x41: return 0x80 | (g.io[0x41] & 0x78) | (g.ly === g.io[0x45] ? 4 : 0) | ((g.io[0x40] & 0x80) ? g.mode : 0);
    case 0x44: return g.ly;
  }
  return g.io[r];
};
GB.prototype.iow = function (r, v) {
  const g = this;
  switch (r) {
    case 0x04: g.divc = 0; return;
    case 0x41: g.io[0x41] = v & 0x78; return;
    case 0x44: return;
    case 0x46: { const s = v << 8; for (let i = 0; i < 0xA0; i++) g.oam[i] = g.rbRaw(s + i); g.io[0x46] = v; return; }
    case 0x40:
      if ((g.io[0x40] & 0x80) && !(v & 0x80)) { g.ly = 0; g.lineCyc = 0; g.mode = 0; }
      if (!(g.io[0x40] & 0x80) && (v & 0x80)) { g.ly = 0; g.lineCyc = 0; g.mode = 2; g.winLine = 0; }
      g.io[0x40] = v; return;
  }
  if (r >= 0x10 && r < 0x40 && g.apu) g.apu.write(r, v, g);
  g.io[r] = v;
};
GB.prototype.rbRaw = function (a) {
  if (a >= 0x8000 && a < 0xA000) return this.vram[a - 0x8000];
  if (a >= 0xFE00 && a < 0xFEA0) return this.oam[a - 0xFE00];
  return this.rb(a);
};
// ---------- timing ----------
GB.prototype.tick = function (cyc) {
  const g = this;
  // timer
  const oldDiv = g.divc; g.divc = (g.divc + cyc) & 0xFFFF;
  const tac = g.io[0x07];
  if (tac & 4) {
    const bit = [512, 8, 32, 128][tac & 3];
    g.timc += cyc;
    while (g.timc >= bit) {
      g.timc -= bit;
      if (++g.io[0x05] > 0xFF) { }
      if (g.io[0x05] === 0 || g.io[0x05] > 255) { g.io[0x05] = g.io[0x06]; g.io[0x0F] |= 4; }
    }
  }
  if (g.apu) g.apu.tick(cyc, g);
  // ppu
  if (!(g.io[0x40] & 0x80)) { g.lineCyc += cyc; if (g.lineCyc >= 70224) { g.lineCyc -= 70224; g.frameDone = true; } return; }
  g.lineCyc += cyc;
  while (true) {
    if (g.ly < 144) {
      if (g.mode === 2 && g.lineCyc >= 80) { g.mode = 3; }
      else if (g.mode === 3 && g.lineCyc >= 252) { g.mode = 0; g.renderLine(); }
      else if (g.mode === 0 && g.lineCyc >= 456) {
        g.lineCyc -= 456; g.ly++;
        if (g.ly === 144) { g.mode = 1; g.io[0x0F] |= 1; g.frameDone = true; } else g.mode = 2;
      } else break;
    } else {
      if (g.lineCyc >= 456) {
        g.lineCyc -= 456; g.ly++;
        if (g.ly > 153) { g.ly = 0; g.mode = 2; g.winLine = 0; }
      } else break;
    }
    g.checkStat();
  }
  g.checkStat();
};
GB.prototype.checkStat = function () {
  const g = this, s = g.io[0x41];
  const line = ((s & 0x40) && g.ly === g.io[0x45]) || ((s & 0x08) && g.mode === 0) || ((s & 0x10) && g.mode === 1) || ((s & 0x20) && g.mode === 2);
  if (line && !g.statLine) g.io[0x0F] |= 2;
  g.statLine = !!line;
};
GB.prototype.renderLine = function () {
  const g = this, ly = g.ly, lcdc = g.io[0x40], v = g.vram, fb = g.fb, base = ly * 160;
  const bgp = g.io[0x47], line = new Uint8Array(160);
  const tileAddr = (t) => (lcdc & 0x10) ? t * 16 : 0x1000 + ((t << 24) >> 24) * 16;
  if (lcdc & 0x01) {
    const scy = g.io[0x42], scx = g.io[0x43], map = (lcdc & 0x08) ? 0x1C00 : 0x1800;
    const y = (ly + scy) & 0xFF, row = (y >> 3) * 32, py = (y & 7) * 2;
    for (let x = 0; x < 160; x++) {
      const xx = (x + scx) & 0xFF, t = v[map + row + (xx >> 3)], ad = tileAddr(t) + py, bit = 7 - (xx & 7);
      line[x] = ((v[ad] >> bit) & 1) | (((v[ad + 1] >> bit) & 1) << 1);
    }
    const wy = g.io[0x4A], wx = g.io[0x4B] - 7;
    if ((lcdc & 0x20) && ly >= wy && wx < 160) {
      const wmap = (lcdc & 0x40) ? 0x1C00 : 0x1800, wl = g.winLine, wrow = (wl >> 3) * 32, wpy = (wl & 7) * 2;
      for (let x = Math.max(0, wx); x < 160; x++) {
        const xx = x - wx, t = v[wmap + wrow + (xx >> 3)], ad = tileAddr(t) + wpy, bit = 7 - (xx & 7);
        line[x] = ((v[ad] >> bit) & 1) | (((v[ad + 1] >> bit) & 1) << 1);
      }
      g.winLine++;
    }
  }
  for (let x = 0; x < 160; x++) fb[base + x] = (bgp >> (line[x] * 2)) & 3;
  if (lcdc & 0x02) {
    const tall = lcdc & 0x04 ? 16 : 8, o = g.oam, list = [];
    for (let i = 0; i < 40 && list.length < 10; i++) { const sy = o[i * 4] - 16; if (ly >= sy && ly < sy + tall) list.push(i); }
    list.sort((a, b) => (o[a * 4 + 1] - o[b * 4 + 1]) || (a - b));
    for (let k = list.length - 1; k >= 0; k--) {
      const i = list[k] * 4, sy = o[i] - 16, sx = o[i + 1] - 8, fl = o[i + 3];
      let t = o[i + 2]; if (tall === 16) t &= 0xFE;
      let r = ly - sy; if (fl & 0x40) r = tall - 1 - r;
      const ad = t * 16 + r * 2, pal = (fl & 0x10) ? g.io[0x49] : g.io[0x48];
      for (let px = 0; px < 8; px++) {
        const x = sx + px; if (x < 0 || x >= 160) continue;
        const bit = (fl & 0x20) ? px : 7 - px, c = ((v[ad] >> bit) & 1) | (((v[ad + 1] >> bit) & 1) << 1);
        if (!c) continue;
        if ((fl & 0x80) && line[x]) continue;
        fb[base + x] = (pal >> (c * 2)) & 3;
      }
    }
  }
};
// ---------- CPU ----------
const FZ = 0x80, FN = 0x40, FH = 0x20, FC = 0x10;
GB.prototype.r16 = function () { const lo = this.rb(this.pc); const hi = this.rb((this.pc + 1) & 0xFFFF); this.pc = (this.pc + 2) & 0xFFFF; return lo | (hi << 8); };
GB.prototype.r8 = function () { const v = this.rb(this.pc); this.pc = (this.pc + 1) & 0xFFFF; return v; };
GB.prototype.push = function (v) { this.sp = (this.sp - 1) & 0xFFFF; this.wb(this.sp, v >> 8); this.sp = (this.sp - 1) & 0xFFFF; this.wb(this.sp, v & 0xFF); };
GB.prototype.pop = function () { const lo = this.rb(this.sp); this.sp = (this.sp + 1) & 0xFFFF; const hi = this.rb(this.sp); this.sp = (this.sp + 1) & 0xFFFF; return lo | (hi << 8); };
GB.prototype.getR = function (i) {
  switch (i) { case 0: return this.b; case 1: return this.c; case 2: return this.d; case 3: return this.e; case 4: return this.h; case 5: return this.l; case 6: return this.rb((this.h << 8) | this.l); default: return this.a; }
};
GB.prototype.setR = function (i, v) {
  v &= 0xFF;
  switch (i) { case 0: this.b = v; break; case 1: this.c = v; break; case 2: this.d = v; break; case 3: this.e = v; break; case 4: this.h = v; break; case 5: this.l = v; break; case 6: this.wb((this.h << 8) | this.l, v); break; default: this.a = v; }
};
GB.prototype.getRR = function (i) { // 0 BC 1 DE 2 HL 3 SP
  switch (i) { case 0: return (this.b << 8) | this.c; case 1: return (this.d << 8) | this.e; case 2: return (this.h << 8) | this.l; default: return this.sp; }
};
GB.prototype.setRR = function (i, v) {
  v &= 0xFFFF;
  switch (i) { case 0: this.b = v >> 8; this.c = v & 0xFF; break; case 1: this.d = v >> 8; this.e = v & 0xFF; break; case 2: this.h = v >> 8; this.l = v & 0xFF; break; default: this.sp = v; }
};
GB.prototype.alu = function (op, v) {
  const a = this.a; let r;
  switch (op) {
    case 0: r = a + v; this.f = ((r & 0xFF) ? 0 : FZ) | (((a & 0xF) + (v & 0xF)) > 0xF ? FH : 0) | (r > 0xFF ? FC : 0); this.a = r & 0xFF; break;
    case 1: { const c = (this.f & FC) ? 1 : 0; r = a + v + c; this.f = ((r & 0xFF) ? 0 : FZ) | (((a & 0xF) + (v & 0xF) + c) > 0xF ? FH : 0) | (r > 0xFF ? FC : 0); this.a = r & 0xFF; break; }
    case 2: r = a - v; this.f = FN | ((r & 0xFF) ? 0 : FZ) | ((a & 0xF) < (v & 0xF) ? FH : 0) | (r < 0 ? FC : 0); this.a = r & 0xFF; break;
    case 3: { const c = (this.f & FC) ? 1 : 0; r = a - v - c; this.f = FN | ((r & 0xFF) ? 0 : FZ) | ((a & 0xF) - (v & 0xF) - c < 0 ? FH : 0) | (r < 0 ? FC : 0); this.a = r & 0xFF; break; }
    case 4: this.a = a & v; this.f = (this.a ? 0 : FZ) | FH; break;
    case 5: this.a = a ^ v; this.f = this.a ? 0 : FZ; break;
    case 6: this.a = a | v; this.f = this.a ? 0 : FZ; break;
    case 7: r = a - v; this.f = FN | ((r & 0xFF) ? 0 : FZ) | ((a & 0xF) < (v & 0xF) ? FH : 0) | (r < 0 ? FC : 0); break;
  }
};
GB.prototype.cond = function (c) {
  switch (c) { case 0: return !(this.f & FZ); case 1: return !!(this.f & FZ); case 2: return !(this.f & FC); default: return !!(this.f & FC); }
};
GB.prototype.cb = function () {
  const op = this.r8(), r = op & 7, x = op >> 6, y = (op >> 3) & 7;
  let v = this.getR(r), cyc = r === 6 ? 16 : 8;
  if (x === 0) {
    let c;
    switch (y) {
      case 0: c = v >> 7; v = ((v << 1) | c) & 0xFF; break;
      case 1: c = v & 1; v = (v >> 1) | (c << 7); break;
      case 2: c = v >> 7; v = ((v << 1) | ((this.f & FC) ? 1 : 0)) & 0xFF; break;
      case 3: c = v & 1; v = (v >> 1) | ((this.f & FC) ? 0x80 : 0); break;
      case 4: c = v >> 7; v = (v << 1) & 0xFF; break;
      case 5: c = v & 1; v = (v >> 1) | (v & 0x80); break;
      case 6: c = 0; v = ((v << 4) | (v >> 4)) & 0xFF; break;
      case 7: c = v & 1; v = v >> 1; break;
    }
    this.f = (v ? 0 : FZ) | (c ? FC : 0); this.setR(r, v);
  } else if (x === 1) { this.f = (this.f & FC) | FH | ((v >> y) & 1 ? 0 : FZ); if (r === 6) cyc = 12; }
  else if (x === 2) this.setR(r, v & ~(1 << y));
  else this.setR(r, v | (1 << y));
  return cyc;
};
GB.prototype.step = function () {
  const g = this;
  // interrupts
  const pend = g.ie & g.io[0x0F] & 0x1F;
  if (pend) {
    g.halted = 0;
    if (g.ime) {
      g.ime = 0;
      for (let i = 0; i < 5; i++) if (pend & (1 << i)) { g.io[0x0F] &= ~(1 << i); g.push(g.pc); g.pc = 0x40 + i * 8; break; }
      g.tick(20); return 20;
    }
  }
  if (g.halted) { g.tick(4); return 4; }
  if (g.imePending) { g.imePending = 0; g.ime = 1; }
  const op = g.r8(); let cyc = 4;
  switch (op) {
    case 0x00: break;
    case 0x10: g.r8(); break; // STOP
    case 0x76: g.halted = 1; break;
    case 0xF3: g.ime = 0; g.imePending = 0; break;
    case 0xFB: g.imePending = 1; break;
    case 0xCB: cyc = g.cb(); break;
    // 16-bit loads
    case 0x01: case 0x11: case 0x21: case 0x31: g.setRR(op >> 4, g.r16()); cyc = 12; break;
    case 0x08: { const a = g.r16(); g.wb(a, g.sp & 0xFF); g.wb((a + 1) & 0xFFFF, g.sp >> 8); cyc = 20; break; }
    case 0x02: g.wb(g.getRR(0), g.a); cyc = 8; break;
    case 0x12: g.wb(g.getRR(1), g.a); cyc = 8; break;
    case 0x22: { const hl = g.getRR(2); g.wb(hl, g.a); g.setRR(2, hl + 1); cyc = 8; break; }
    case 0x32: { const hl = g.getRR(2); g.wb(hl, g.a); g.setRR(2, hl - 1); cyc = 8; break; }
    case 0x0A: g.a = g.rb(g.getRR(0)); cyc = 8; break;
    case 0x1A: g.a = g.rb(g.getRR(1)); cyc = 8; break;
    case 0x2A: { const hl = g.getRR(2); g.a = g.rb(hl); g.setRR(2, hl + 1); cyc = 8; break; }
    case 0x3A: { const hl = g.getRR(2); g.a = g.rb(hl); g.setRR(2, hl - 1); cyc = 8; break; }
    case 0x03: case 0x13: case 0x23: case 0x33: g.setRR(op >> 4, g.getRR(op >> 4) + 1); cyc = 8; break;
    case 0x0B: case 0x1B: case 0x2B: case 0x3B: g.setRR(op >> 4, g.getRR(op >> 4) - 1); cyc = 8; break;
    case 0x09: case 0x19: case 0x29: case 0x39: {
      const hl = g.getRR(2), v = g.getRR(op >> 4), r = hl + v;
      g.f = (g.f & FZ) | (((hl & 0xFFF) + (v & 0xFFF)) > 0xFFF ? FH : 0) | (r > 0xFFFF ? FC : 0); g.setRR(2, r); cyc = 8; break;
    }
    case 0x07: { const c = g.a >> 7; g.a = ((g.a << 1) | c) & 0xFF; g.f = c ? FC : 0; break; }
    case 0x0F: { const c = g.a & 1; g.a = (g.a >> 1) | (c << 7); g.f = c ? FC : 0; break; }
    case 0x17: { const c = g.a >> 7; g.a = ((g.a << 1) | ((g.f & FC) ? 1 : 0)) & 0xFF; g.f = c ? FC : 0; break; }
    case 0x1F: { const c = g.a & 1; g.a = (g.a >> 1) | ((g.f & FC) ? 0x80 : 0); g.f = c ? FC : 0; break; }
    case 0x27: { // DAA
      let a = g.a, adj = 0, c = g.f & FC;
      if (g.f & FN) { if (g.f & FH) adj |= 6; if (c) adj |= 0x60; a = (a - adj) & 0xFF; }
      else { if ((g.f & FH) || (a & 0xF) > 9) adj |= 6; if (c || a > 0x99) { adj |= 0x60; c = FC; } a = (a + adj) & 0xFF; }
      g.a = a; g.f = (g.f & FN) | (a ? 0 : FZ) | (c ? FC : 0); break;
    }
    case 0x2F: g.a ^= 0xFF; g.f = (g.f & (FZ | FC)) | FN | FH; break;
    case 0x37: g.f = (g.f & FZ) | FC; break;
    case 0x3F: g.f = (g.f & FZ) | ((g.f & FC) ? 0 : FC); break;
    case 0x18: { const e = (g.r8() << 24) >> 24; g.pc = (g.pc + e) & 0xFFFF; cyc = 12; break; }
    case 0x20: case 0x28: case 0x30: case 0x38: { const e = (g.r8() << 24) >> 24; if (g.cond((op >> 3) & 3)) { g.pc = (g.pc + e) & 0xFFFF; cyc = 12; } else cyc = 8; break; }
    case 0xC3: g.pc = g.r16(); cyc = 16; break;
    case 0xC2: case 0xCA: case 0xD2: case 0xDA: { const a = g.r16(); if (g.cond((op >> 3) & 3)) { g.pc = a; cyc = 16; } else cyc = 12; break; }
    case 0xE9: g.pc = g.getRR(2); break;
    case 0xCD: { const a = g.r16(); g.push(g.pc); g.pc = a; cyc = 24; break; }
    case 0xC4: case 0xCC: case 0xD4: case 0xDC: { const a = g.r16(); if (g.cond((op >> 3) & 3)) { g.push(g.pc); g.pc = a; cyc = 24; } else cyc = 12; break; }
    case 0xC9: g.pc = g.pop(); cyc = 16; break;
    case 0xD9: g.pc = g.pop(); g.ime = 1; cyc = 16; break;
    case 0xC0: case 0xC8: case 0xD0: case 0xD8: if (g.cond((op >> 3) & 3)) { g.pc = g.pop(); cyc = 20; } else cyc = 8; break;
    case 0xC7: case 0xCF: case 0xD7: case 0xDF: case 0xE7: case 0xEF: case 0xF7: case 0xFF: g.push(g.pc); g.pc = op & 0x38; cyc = 16; break;
    case 0xC1: case 0xD1: case 0xE1: g.setRR((op >> 4) - 0xC, g.pop()); cyc = 12; break;
    case 0xF1: { const v = g.pop(); g.a = v >> 8; g.f = v & 0xF0; cyc = 12; break; }
    case 0xC5: case 0xD5: case 0xE5: g.push(g.getRR((op >> 4) - 0xC)); cyc = 16; break;
    case 0xF5: g.push((g.a << 8) | g.f); cyc = 16; break;
    case 0xE0: g.wb(0xFF00 | g.r8(), g.a); cyc = 12; break;
    case 0xF0: g.a = g.rb(0xFF00 | g.r8()); cyc = 12; break;
    case 0xE2: g.wb(0xFF00 | g.c, g.a); cyc = 8; break;
    case 0xF2: g.a = g.rb(0xFF00 | g.c); cyc = 8; break;
    case 0xEA: g.wb(g.r16(), g.a); cyc = 16; break;
    case 0xFA: g.a = g.rb(g.r16()); cyc = 16; break;
    case 0xE8: { const e = (g.r8() << 24) >> 24, sp = g.sp; g.f = (((sp & 0xF) + (e & 0xF)) > 0xF ? FH : 0) | (((sp & 0xFF) + (e & 0xFF)) > 0xFF ? FC : 0); g.sp = (sp + e) & 0xFFFF; cyc = 16; break; }
    case 0xF8: { const e = (g.r8() << 24) >> 24, sp = g.sp; g.f = (((sp & 0xF) + (e & 0xF)) > 0xF ? FH : 0) | (((sp & 0xFF) + (e & 0xFF)) > 0xFF ? FC : 0); g.setRR(2, sp + e); cyc = 12; break; }
    case 0xF9: g.sp = g.getRR(2); cyc = 8; break;
    case 0xC6: case 0xCE: case 0xD6: case 0xDE: case 0xE6: case 0xEE: case 0xF6: case 0xFE: g.alu((op >> 3) & 7, g.r8()); cyc = 8; break;
    default:
      if (op >= 0x40 && op < 0x80) { const s = op & 7, d = (op >> 3) & 7; g.setR(d, g.getR(s)); cyc = (s === 6 || d === 6) ? 8 : 4; }
      else if (op >= 0x80 && op < 0xC0) { const s = op & 7; g.alu((op >> 3) & 7, g.getR(s)); cyc = s === 6 ? 8 : 4; }
      else if ((op & 0xC7) === 0x04) { const r = (op >> 3) & 7, v = g.getR(r), n = (v + 1) & 0xFF; g.f = (g.f & FC) | (n ? 0 : FZ) | ((v & 0xF) === 0xF ? FH : 0); g.setR(r, n); cyc = r === 6 ? 12 : 4; }
      else if ((op & 0xC7) === 0x05) { const r = (op >> 3) & 7, v = g.getR(r), n = (v - 1) & 0xFF; g.f = (g.f & FC) | FN | (n ? 0 : FZ) | ((v & 0xF) === 0 ? FH : 0); g.setR(r, n); cyc = r === 6 ? 12 : 4; }
      else if ((op & 0xC7) === 0x06) { const r = (op >> 3) & 7; g.setR(r, g.r8()); cyc = r === 6 ? 12 : 8; }
      else { /* illegal: lock */ g.pc = (g.pc - 1) & 0xFFFF; g.halted = 1; g.ime = 0; }
  }
  g.tick(cyc);
  return cyc;
};
GB.prototype.runFrame = function () {
  this.frameDone = false; let n = 0;
  while (!this.frameDone && n < 80000) n += this.step();
};
GB.prototype.setKey = function (bit, down) {
  if (down) { if (!(this.keys & (1 << bit))) this.io[0x0F] |= 0x10; this.keys |= 1 << bit; } else this.keys &= ~(1 << bit);
};

// ---------- tiny APU (2 pulse, wave, noise) ----------
function APU(rate) {
  this.rate = rate; this.cpc = 4194304 / rate; this.acc = 0;
  this.ch = [{}, {}, {}, {}]; this.buf = []; this.lfsr = 0x7FFF; this.fsAcc = 0; this.fs = 0;
}
APU.prototype.write = function (r, v, g) {
  const io = g.io;
  const trig = (n) => {
    const c = this.ch[n]; c.on = true;
    if (n < 2) {
      const base = n === 0 ? 0x10 : 0x15;
      c.freq = io[base + 3] | ((v & 7) << 8); c.duty = [0.125, 0.25, 0.5, 0.75][io[base + 1] >> 6];
      c.len = 64 - (io[base + 1] & 63); c.lenOn = !!(v & 0x40);
      const env = io[base + 2]; c.vol = env >> 4; c.envDir = env & 8 ? 1 : -1; c.envP = env & 7; c.envT = c.envP;
      c.phase = c.phase || 0;
      if (n === 0) { c.swP = (io[0x10] >> 4) & 7; c.swDir = io[0x10] & 8 ? -1 : 1; c.swSh = io[0x10] & 7; c.swT = c.swP; }
      if (!(env & 0xF8)) c.on = false;
    } else if (n === 3) {
      const env = io[0x21]; c.vol = env >> 4; c.envDir = env & 8 ? 1 : -1; c.envP = env & 7; c.envT = c.envP;
      c.len = 64 - (io[0x20] & 63); c.lenOn = !!(v & 0x40);
      const p = io[0x22], div = (p & 7) ? (p & 7) * 16 : 8; c.period = div << (p >> 4); c.width7 = !!(p & 8); c.t = 0; this.lfsr = 0x7FFF;
      if (!(env & 0xF8)) c.on = false;
    }
  };
  if (r === 0x14 && (v & 0x80)) { io[0x14] = v; trig(0); }
  if (r === 0x19 && (v & 0x80)) { io[0x19] = v; trig(1); }
  if (r === 0x23 && (v & 0x80)) { io[0x23] = v; trig(3); }
  if (r === 0x1E && (v & 0x80)) { const c = this.ch[2]; io[0x1E] = v; c.on = !!(io[0x1A] & 0x80); c.freq = io[0x1D] | ((v & 7) << 8); c.len = 256 - io[0x1B]; c.lenOn = !!(v & 0x40); c.phase = 0; }
  if (r === 0x1D) this.ch[2].freq = v | ((io[0x1E] & 7) << 8);
  if (r === 0x1A && !(v & 0x80)) this.ch[2].on = false;
  if (r === 0x12 && !(v & 0xF8)) this.ch[0].on = false;
  if (r === 0x17 && !(v & 0xF8)) this.ch[1].on = false;
  if (r === 0x21 && !(v & 0xF8)) this.ch[3].on = false;
  if (r === 0x13) this.ch[0].freq = v | ((io[0x14] & 7) << 8);
  if (r === 0x18) this.ch[1].freq = v | ((io[0x19] & 7) << 8);
  if (r === 0x26 && !(v & 0x80)) this.ch.forEach(c => c.on = false);
};
APU.prototype.tick = function (cyc, g) {
  this.fsAcc += cyc;
  while (this.fsAcc >= 8192) { // 512 Hz frame sequencer
    this.fsAcc -= 8192; this.fs = (this.fs + 1) & 7;
    for (const n of [0, 1, 2, 3]) {
      const c = this.ch[n]; if (!c.on) continue;
      if (!(this.fs & 1) && c.lenOn) { if (--c.len <= 0) c.on = false; }
      if (n === 2) continue;
      if (this.fs === 7 && c.envP) { if (--c.envT <= 0) { c.envT = c.envP; c.vol = Math.max(0, Math.min(15, c.vol + c.envDir)); } }
      if (n === 0 && (this.fs === 2 || this.fs === 6) && c.swP && c.swSh) {
        if (--c.swT <= 0) { c.swT = c.swP; const nf = c.freq + c.swDir * (c.freq >> c.swSh); if (nf > 2047) c.on = false; else if (nf > 0) c.freq = nf; }
      }
    }
  }
  const c3 = this.ch[3];
  if (c3.on) { c3.t += cyc; while (c3.t >= c3.period) { c3.t -= c3.period; const b = (this.lfsr ^ (this.lfsr >> 1)) & 1; this.lfsr = (this.lfsr >> 1) | (b << 14); if (c3.width7) this.lfsr = (this.lfsr & ~0x40) | (b << 6); } }
  this.acc += cyc;
  while (this.acc >= this.cpc) {
    this.acc -= this.cpc;
    let s = 0;
    for (let n = 0; n < 2; n++) {
      const c = this.ch[n]; if (!c.on || !c.vol) continue;
      const hz = 131072 / (2048 - c.freq); c.phase = (c.phase + hz / this.rate) % 1;
      s += (c.phase < c.duty ? 1 : -1) * c.vol;
    }
    if (c3.on && c3.vol) s += ((this.lfsr & 1) ? -1 : 1) * c3.vol;
    const c2 = this.ch[2], wv = (g.io[0x1C] >> 5) & 3;
    if (c2.on && wv) { c2.phase = (c2.phase + 65536 / (2048 - c2.freq) / this.rate) % 1; const i = Math.floor(c2.phase * 32), b = g.io[0x30 + (i >> 1)], smp = i & 1 ? b & 15 : b >> 4; s += ((smp >> (wv - 1)) - 7.5 / (1 << (wv - 1))) * 1.6; }
    this.buf.push(s / 60);
  }
};
GB.APU = APU;
root.GB = GB;
if (typeof module !== 'undefined') module.exports = GB;
})(typeof window !== 'undefined' ? window : globalThis);
