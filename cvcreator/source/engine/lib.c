#include "lib.h"
volatile u8 ticks; u8 keys, hit, pad, padhit, frame; u16 seed;
u8 sat[128], nspr, buf[32];
u8 score[3], hiscore[3], num[6];

void tick(void) { ticks++; snd_tick(); }

/* bank 0 (code, rooms, tables) is always mapped; helpers that visit another bank come back to it */
const u8 *far(const far_t *f) { const u8 *p = f->p; setbank(f->bank); return p; } /* the pointer itself may live in bank 0 */

/* streams straight into video memory; back references are read from there, so no RAM window is needed */
const u8 *lz(const u8 *s, u16 d) {
  u8 c, n, k; u16 o;
  for (;;) {
    c = *s++;
    if (!c) return s;
    if (c < 0x40) { vaddr(d | WR); vwrite(s, c); s += c; d += c; }
    else if (c < 0x80) { n = (c & 0x3F) + 2; vaddr(d | WR); vfill(*s++, n); d += n; }
    else {
      n = (c & 0x3F) + 2;
      if (c < 0xC0) o = *s++ + 1; else { n++; o = *(const u16 *)s; s += 2; }
      while (n) {
        k = n > 32 ? 32 : n; if (o < k) k = (u8)o;
        vaddr(d - o); vread(buf, k); vaddr(d | WR); vwrite(buf, k); d += k; n -= k;
      }
    }
  }
}

void readkeys(void) {
  static u8 raw; u8 j, p;
  joymode(); j = (u8)~(joyraw(0xFC) & joyraw(0xFF));
  padmode(); raw = joyraw(0xFC) & joyraw(0xFF);
  p = j & 0x4F; if (!(raw & 0x40)) p |= K_B;
  j = raw & 15; if (j == 15) j = 0;
  if (j != pad) padhit = j; else padhit = 0;
  pad = j; if (j == 9 || j == 6) p |= K_PAUSE;          /* '*' or '#' */
  hit = p & ~keys; keys = p;
}

void wait1(void) {
  u8 t = ticks;
  idle = 1; while (t == ticks) ; idle = 0;      /* the NMI sends the sprite table while we wait here */
  frame++; seed += 0x3D + keys;
  readkeys();
}
void waitn(u8 n) { while (n--) wait1(); }
u8 rnd(void) { seed = (seed << 1) ^ ((seed & 0x8000) ? 0x1021 : 0) ^ frame; return (u8)(seed >> 5); }

void scr_on(void) { vreg(1, 0xE2); }
void scr_off(void) { vreg(1, 0xA2); }        /* blank, interrupts keep the music going */
void hidespr(void) { nspr = 0; sat[0] = 208; vaddr(V_SAT | WR); vput(208); }
void cls(void) { vaddr(V_NAME | WR); vfill(FONT, 768); }

void cellat(u8 x, u8 y) { vaddr((V_NAME | WR) + ((u16)y << 5) + x); }
const u8 *textp(u8 id) { const u8 *t = far(&CFG->texts); return t + ((const u16 *)t)[id]; }
u8 txtch(u8 id, u16 i) { u8 c = textp(id)[i]; setbank(0); return c; }
u8 text(u8 x, u8 y, u8 id) {
  u8 n = 0; const u8 *t = textp(id);
  cellat(x, y);
  while (*t < 0xFE) { vput(*t++); n++; }
  setbank(0); return n;
}
static u8 tlen(u8 id) { u8 n = 0; const u8 *t = textp(id); while (*t++ < 0xFE) n++; setbank(0); return n; }
void center(u8 y, u8 id) { u8 n; if (y > 23) return; n = tlen(id); text((32 - n) >> 1, y, id); }
void putnum(const u8 *b, u8 n) { while (n--) { vput(FONT + 27 + (*b >> 4)); vput(FONT + 27 + (*b & 15)); b++; } }

/* score: 3 packed decimal bytes (six digits). adds tens*10 points */
void addscore(u8 tens) {
  while (tens--) {
    u8 i = 2, v = score[2] + 0x10;
    for (;;) {
      if ((v & 0xF0) > 0x90) v += 0x60, score[i] = v; else { score[i] = v; break; }
      if (!i) break;
      i--; v = score[i] + 1; if ((v & 15) > 9) v += 6;
    }
  }
}

/* one third of the pattern/colour tables, repeated in the other two */
static void copyto(u16 base, u8 k) {
  u16 s = base, d = base + ((u16)k << 11); u8 i;
  for (i = 0; i != 64; i++) { vaddr(s); vread(buf, 32); vaddr(d | WR); vwrite(buf, 32); s += 32; d += 32; }
}
static void copybanks(void) { copyto(V_PAT, 1); copyto(V_PAT, 2); copyto(V_COL, 1); copyto(V_COL, 2); }
void loadfont(u8 mask, u8 col) {
  u8 k; const u8 *f = far(&CFG->font);
  for (k = 0; k < 3; k++, mask >>= 1) if (mask & 1) {
    u16 o = ((u16)k << 11) + FONT * 8;
    vaddr((V_PAT + o) | WR); vwrite(f, 512); vaddr((V_COL + o) | WR); vfill(col, 512);
  }
  setbank(0);
}

/* sprite patterns: 32 bytes each; flip writes them mirrored */
void sprfar(const far_t *f, u8 pat, u8 n, u8 flip) {
  u8 i; const u8 *s = far(f);
  vaddr((V_SPR | WR) + ((u16)pat << 5));
  if (!flip) vwrite(s, (u16)n << 5);
  else while (n--) { for (i = 0; i != 32; i++) buf[i] = rev(s[i ^ 16]); vwrite(buf, 32); s += 32; }
  setbank(0);
}

void savenames(u8 back) {
  u16 s = back ? V_SAVE : V_NAME, d = back ? V_NAME : V_SAVE; u8 i;
  for (i = 0; i != 24; i++) { vaddr(s); vread(buf, 32); vaddr(d | WR); vwrite(buf, 32); s += 32; d += 32; }
}

/* ---- transitions: 0 cut, 1 curtain, 2 sideways, 3 blinds ---- */
static void tcol(u8 x) { u8 y; for (y = 0; y != 24; y++) { cellat(x, y); vput(FONT); } }
static void trow(u8 y) { cellat(0, y); vfill(FONT, 32); }
static void tstep(void) { if (CFG->transSpd) waitn(CFG->transSpd); }
void transout(void) {
  u8 i;
  hidespr();
  switch (CFG->trans) {
    case 1: for (i = 0; i != 12; i++) { trow(i); trow(23 - i); tstep(); wait1(); } break;
    case 2: for (i = 0; i != 32; i++) { tcol(i); tstep(); } break;
    case 3: for (i = 0; i != 8; i++) { trow(i); trow(i + 8); trow(i + 16); tstep(); wait1(); } break;
  }
  wait1(); scr_off();
}
/* the finished picture is already in the name table: hide it in the spare copy and uncover it */
void transin(void) {
  u8 i, y, m = CFG->trans; u16 a;
  savenames(0);
  if (!m) { wait1(); scr_on(); return; }
  cls(); wait1(); scr_on();
  if (m == 2) {
    for (i = 0; i != 32; i++) { for (y = 0, a = i; y != 24; y++, a += 32) { u8 v = vpeek(V_SAVE + a); vaddr((V_NAME | WR) + a); vput(v); } tstep(); }
    return;
  }
  for (i = 0; i != 24; i++) {
    y = m == 1 ? ((i & 1) ? 12 + (i >> 1) : 11 - (i >> 1)) : (((i % 3) << 3) + i / 3);
    a = (u16)y << 5; vaddr(V_SAVE + a); vread(buf, 32); vaddr((V_NAME | WR) + a); vwrite(buf, 32);
    if (i & 1) { tstep(); wait1(); }
  }
}

/* ---- backgrounds: shared tileset (ts) or bitmap with three independent pattern banks, optionally animated ---- */
u8 curts, bgbanks; static u8 curcol, curgb; static const u8 *curgp;
static u8 an_n, an_spd, an_cnt, an_cur, an_bank; static const u8 *an_base, *an_p;
void bgstop(void) { an_n = 0; }
void bgload(const bg_t *b, u8 col) {
  const u8 *s; u8 k;
  if (b->ts != curts || (b->ts == 255 && (b->gfx.p != curgp || b->gfx.bank != curgb))) {
    if (b->ts != 255) {
      s = far((const far_t *)CFG->tsDir + b->ts); s = lz(s, V_PAT); lz(s, V_COL);
      if (bgbanks == 3) copybanks(); else { copyto(V_PAT, 1); copyto(V_COL, 1); }
    } else { s = far(&b->gfx); for (k = 0; k != bgbanks; k++) { u16 o = (u16)k << 11; s = lz(s, V_PAT + o); s = lz(s, V_COL + o); } }
    curts = b->ts; curgp = b->gfx.p; curgb = b->gfx.bank; curcol = ~col;
  }
  if (curcol != col) { if (bgbanks == 3) loadfont(7, col); curcol = col; }
  lz(far(&b->map), V_NAME + ((u16)yscr << 2)); setbank(0);
  attr = b->attr.p; attrb = b->attr.bank; attrn = b->attrn;
  an_n = b->nfr; an_spd = an_cnt = b->spd; an_cur = 0; an_bank = b->anim.bank; an_base = b->anim.p; an_p = 0;
}
/* the next animation frame is a list of changed cells: [address][count][tiles...], sent a slice at a time */
void bganim(void) {
  u8 n = 0; u16 a;
  if (an_n < 2) return;
  if (!an_p) { if (--an_cnt) return; an_cnt = an_spd; }
  setbank(an_bank);
  if (!an_p) { an_p = an_base + ((const u16 *)an_base)[an_cur]; if (++an_cur == an_n) an_cur = 0; }
  while (n < 128) {
    a = *(const u16 *)an_p; if (a == 0xFFFF) { an_p = 0; break; }
    vaddr(a); vwrite(an_p + 3, an_p[2]); n += an_p[2]; an_p += 3 + an_p[2];
  }
  setbank(0);
}
/* full screens (no pointer = plain text on black) */
void showscreen(const bg_t *f) {
  u8 y = yscr, b = bgbanks;
  hidespr(); yscr = 0; bgbanks = 3; cls();
  if (f) bgload(f, CFG->txtCol); else { bgstop(); loadfont(7, CFG->txtCol); curcol = CFG->txtCol; }
  yscr = y; if (b != 3) { curts = 254; } bgbanks = b;
}
/* text window over the playfield; waits for a button */
void msgbox(u8 id, u8 y) {
  u8 x; const u8 *t;
  savenames(0); hidespr();
  for (x = 0; x != 7; x++) { cellat(1, y + x); vfill(FONT, 30); }
  t = textp(id); y++; cellat(2, y);
  for (; *t != 0xFF; t++) if (*t == 0xFE) cellat(2, ++y); else vput(*t);
  setbank(0);
  do wait1(); while (!(hit & (K_A | K_B)));
  savenames(1);
}
u8 anykey(void) { return (hit & (K_A | K_B)) || padhit; }

/* logo reveal effects for the splash */
static void reveal(u8 fx) {
  u8 i, n;
  if (!fx) { transin(); return; }
  savenames(0); cls(); wait1(); scr_on();
  if (fx == 1) for (i = 0; i != 24; i++) { u16 a = (u16)i << 5; vaddr(V_SAVE + a); vread(buf, 32); vaddr((V_NAME | WR) + a); vwrite(buf, 32); waitn(2); }
  else { /* scattered tiles: every cell exactly once (step 229 is coprime with 768) */
    u16 p = 0, c;
    for (c = 0, n = 0; c != 768; c++) { u8 v = vpeek(V_SAVE + p); vaddr((V_NAME | WR) + p); vput(v); p += 229; if (p >= 768) p -= 768; if (++n == 12) { n = 0; wait1(); } }
  }
}

void intro(void) {
  u8 t;
  if (CFG->splash) {
    showscreen((const bg_t *)CFG->splash); reveal(CFG->splashFx);
    for (t = CFG->splashT; t; t--) { wait1(); bganim(); if (anykey()) break; }
    transout();
  }
}
u8 screens_title(void) {
  u8 t = 0, i;
  showscreen((const bg_t *)CFG->title);
  center(CFG->titleRow, T_TITLE);
  if (CFG->recRow < 24) { i = text(9, CFG->recRow, T_RECORD); cellat(10 + i, CFG->recRow); putnum(hiscore, 3); }
  if (CFG->startFix) center(CFG->startRow, T_START);
  music(CFG->musTitle);
  transin();
  for (;;) {
    wait1(); bganim(); t++;
    if (!CFG->startFix && CFG->startRow < 24) {
      if ((t & 31) == 1) center(CFG->startRow, T_START);
      else if ((t & 31) == 20) { /* put the picture's own cells back */
        u16 a = (u16)CFG->startRow << 5;
        vaddr(V_SAVE + a); vread(buf, 32); vaddr((V_NAME | WR) + a); vwrite(buf, 32);
      }
    }
    if (anykey()) break;
  }
  seed ^= (u16)ticks << 7;
  sfx(S_START); music(255); waitn(20); transout();
  for (i = 0; i != CFG->nStory; i++) {
    showscreen(((const bg_t **)CFG->story)[i]); transin();
    do { wait1(); bganim(); } while (!anykey() && !(hit & K_PAUSE));
    t = hit; transout(); if (t & K_PAUSE) break;
  }
  return 0;
}
void endscreen(const bg_t *f, u8 def, u8 mus, u8 pts) {
  u16 t; u8 i;
  transout(); showscreen(f);
  if (!f) center(9, def);
  for (i = 0; i != 3; i++) { if (score[i] > hiscore[i]) { hiscore[0] = score[0]; hiscore[1] = score[1]; hiscore[2] = score[2]; break; } if (score[i] < hiscore[i]) break; }
  if (pts && CFG->scoreRow < 24) { i = text(9, CFG->scoreRow, T_POINTS); cellat(10 + i, CFG->scoreRow); putnum(score, 3); }
  music(mus); transin();
  for (t = 0; t != 40; t++) wait1();
  for (t = 0; t != 1800; t++) { wait1(); bganim(); if (anykey()) break; }
  music(255); transout();
}

void main(void) {
  u8 i;
  bankbase = CFG->bankBase; setbank(0); curts = 254; bgbanks = 3;
  vreg(0, 2); vreg(1, 0x82); vreg(2, V_NAME >> 10); vreg(3, 0xFF); vreg(4, 3); vreg(5, V_SAT >> 7); vreg(6, V_SPR >> 11); vreg(7, 0x10 | CFG->backdrop);
  hidespr(); seed = 0x1357;
  snd_init(); (void)vstat;
  scr_off();
  if (CFG->boot == 1) { /* sound workshop: play one song or effect for the editor */
    i = CFG->bootArg;
    if (i & 0x80) sfx(i & 0x7F); else music(i);
    for (;;) wait1();
  }
  if (CFG->boot != 2) intro();
  for (;;) {
    if (CFG->boot != 2) screens_title();
    score[0] = score[1] = score[2] = 0;
    game();
  }
}
