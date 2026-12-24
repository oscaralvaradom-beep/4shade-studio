#include "lib.h"
/* CVCreator · point and click / adventure engine.
   Scene: rows 0-15. Panel: row 16 sentence, 17-19 message, 20-23 inventory (two rows of eight). */
typedef struct { u8 x0, y0, x1, y1, wx, wy, name, vis, tile, chr, cx, cy; } spot_t;
typedef struct { bg_t bg; u8 mus, sx, sy, ftop, fbot, nspot; u8 chr[4]; const u8 *rules; } room_t;
typedef struct { far_t gfx; u8 c1, c2; } chr_t;
enum { V_LOOK, V_ACT, V_USEI, V_ENTER };
enum { C_NONE, C_HAS, C_NOT, C_ON, C_OFF };
enum { A_END, A_TEXT, A_GIVE, A_TAKE, A_ON, A_OFF, A_GOTO, A_SFX, A_WIN, A_LOSE, A_SHOW, A_HIDE, A_MUSIC, A_WAIT };
#define SP_NPC 24
#define SP_CUR 56
const room_t *R; const spot_t *O;
u8 room, sel, ninv, over, target, tverb, cx, cy, cs, hx, hy, hdir, hwalk, tx, ty, msgon, nextroom, nextx, nexty, lastspot, lastsel, anim;
u8 inv[16], flags[8], vis[32];
static const u8 bitm[8] = { 1, 2, 4, 8, 16, 32, 64, 128 };
i16 herr;

#define bit(a, i) ((a)[(i) >> 3] & bitm[(i) & 7])
static void bset(u8 *a, u8 i, u8 on) { if (on) a[i >> 3] |= bitm[i & 7]; else a[i >> 3] &= ~bitm[i & 7]; }

static void spr(u8 x, u8 y, u8 pat, u8 col) {
  u8 *p; if (nspr >= 128 || !col) return;
  p = sat + nspr; *p++ = y - 1; *p++ = x; *p++ = pat << 2; *p = col; nspr += 4;
}
static void tall(u8 x, u8 y, u8 pat, u8 c1, u8 c2) { /* 16x32 figure, x/y = its feet */
  x -= 8; spr(x, y - 32, pat, c1); spr(x, y - 32, pat + 1, c2); spr(x, y - 16, pat + 2, c1); spr(x, y - 16, pat + 3, c2);
}
static u8 shown(u8 i) { return O[i].vis == 255 || bit(vis, O[i].vis); }
static void drawhero(void) {
  static const u8 wk[4] = { 4, 0, 8, 0 }; u8 p = (hdir ? 12 : 0) + (hwalk ? wk[(anim >> 3) & 3] : 0);
  if (CFG->hero == 1) tall(hx, hy, p, CFG->plC1, CFG->plC2);
  else if (CFG->hero) { spr(hx - 8, hy - 16, p + 2, CFG->plC1); spr(hx - 8, hy - 16, p + 3, CFG->plC2); }   /* 2 = a small hero, only the lower half has a drawing */
}
static void draw(void) {
  u8 i, f; const chr_t *c;
  nspr = 0;
  spr(cx, cy, SP_CUR, CFG->mc[0]); spr(cx, cy, SP_CUR + 1, CFG->mc[1]);
  if (anim & 1) drawhero();                  /* only four sprites fit on a line: hero and characters take turns */
  f = (anim >> 4) & 1;
  for (i = 0; i != R->nspot; i++) if (O[i].chr != 255 && shown(i)) { c = (const chr_t *)CFG->etypes + R->chr[O[i].chr]; tall(O[i].cx, O[i].cy, SP_NPC + (O[i].chr << 3) + (f << 2), c->c1, c->c2); }
  if (!(anim & 1)) drawhero();
  if (nspr < 128) sat[nspr] = 208;
}
static void step(void) { wait1(); anim++; bganim(); }

/* ---------------- panel ---------------- */
static void clr(u8 y, u8 n) { while (n--) { cellat(0, y++); vfill(FONT, 32); } }
static void say(u8 id) {
  u16 i = 0; u8 c, x = 1, y = 17, skip = 0;
  clr(17, 3); msgon = 1;
  for (;;) {
    c = txtch(id, i++);
    if (c == 255) break;
    if (c == 254) { y++; x = 1; continue; }
    if (c == 253) { do { draw(); step(); } while (!anykey()); clr(17, 3); y = 17; x = 1; skip = 0; continue; }
    cellat(x++, y); vput(c);
    if (!skip) { if (c != FONT && x & 1) sfx(S_BLIP); for (c = CFG->typeT; c; c--) { draw(); step(); if (hit & (K_A | K_B)) skip = 1; } }
  }
}
static void waitkey(void) { do { draw(); step(); } while (!anykey()); }
static u8 invx(u8 i) { return 2 + ((i & 7) << 2); }
static void drawinv(void) {
  u8 i, t, x, y;
  clr(20, 4);
  for (i = 0; i != ninv; i++) { x = invx(i); y = i & 8 ? 22 : 20; t = (inv[i] - 1) << 2; cellat(x, y); vput(t); vput(t + 1); cellat(x, y + 1); vput(t + 2); vput(t + 3); if (sel == inv[i]) { cellat(x - 1, y); vput(FONT + 60); cellat(x - 1, y + 1); vput(FONT + 60); } }
}
static u8 has(u8 it) { u8 i; for (i = 0; i != ninv; i++) if (inv[i] == it) return 1; return 0; }
static void take(u8 it) { u8 i, k = 0; for (i = 0; i != ninv; i++) if (inv[i] != it) inv[k++] = inv[i]; ninv = k; if (sel == it) sel = 0; }
/* item names are the texts right after the fixed ones */
static void sentence(u8 s) {
  u8 x = 1;
  clr(16, 1);
  if (sel) { x += text(x, 16, T_USE); x += 1 + text(x + 1, 16, T_USER + sel - 1); x++; x += text(x, 16, T_WITH); x++; }
  if (s != 255) text(x, 16, O[s].name);
}

/* ---------------- scene ---------------- */
static void drawobjs(void) {
  u8 i, t; const spot_t *o;
  for (i = 0, o = O; i != R->nspot; i++, o++) if (o->tile && shown(i)) { t = o->tile; cellat(o->cx, o->cy); vput(t); vput(t + 1); cellat(o->cx, o->cy + 1); vput(t + 2); vput(t + 3); }
}
static void redraw(void) { bgload(&R->bg, 0); drawobjs(); }
static void panel(void) { const u8 *s = far(&CFG->itemGfx); s = lz(s, V_PAT + 0x1000); lz(s, V_COL + 0x1000); loadfont(4, CFG->panCol); clr(16, 8); drawinv(); }
static u8 check(u8 c, u8 a) {
  switch (c) { case C_HAS: return has(a); case C_NOT: return !has(a); case C_ON: return bit(flags, a); case C_OFF: return !bit(flags, a); }
  return 1;
}
/* rules: [size][spot][verb][item][cond][arg][cond][arg] actions... 0. The first one that matches runs */
static u8 run(u8 sp, u8 verb, u8 item) {
  const u8 *r = R->rules, *a; u8 op, v, talk = 0;
  for (; *r; r += *r) if (r[1] == sp && r[2] == verb && (verb != V_USEI || r[3] == item) && check(r[4], r[5]) && check(r[6], r[7])) {
    hwalk = 0;
    for (a = r + 8; (op = *a++) != 0;) {
      v = *a++;
      if (op == A_TEXT) { if (talk) waitkey(); say(v); talk = 1; continue; }
      if (talk && op != A_SFX) { if (op == A_GOTO || op == A_WIN || op == A_LOSE) waitkey(); }
      switch (op) {
        case A_GIVE: if (!has(v) && ninv < 16) inv[ninv++] = v; drawinv(); sfx(S_KEY); break;
        case A_TAKE: take(v); drawinv(); break;
        case A_ON: case A_OFF: bset(flags, v, op == A_ON); break;
        case A_SHOW: case A_HIDE: bset(vis, v, op == A_SHOW); redraw(); break;
        case A_GOTO: nextroom = v; nextx = *a++; nexty = *a++; break;
        case A_SFX: sfx(v); break;
        case A_MUSIC: music(v); break;
        case A_WAIT: for (op = v; op; op--) { draw(); step(); } break;
        case A_WIN: over = 1; return 1;
        case A_LOSE: over = 2; return 1;
      }
    }
    return 1;
  }
  return 0;
}
static void doit(u8 s, u8 verb) {
  u8 r = run(s, verb, sel);
  if (!r) say(verb == V_LOOK ? T_NOTSPECIAL : T_NOTHING);
  if (verb == V_USEI) { sel = 0; drawinv(); }
  lastspot = 254; hit = 0;
}
static void enter(u8 n, u8 x, u8 y) {
  u8 i;
  room = n; R = ((const room_t **)CFG->rooms)[n]; O = (const spot_t *)(R + 1);
  for (i = 0; i != 4; i++) if (R->chr[i] != 255) sprfar(&((const chr_t *)CFG->etypes + R->chr[i])->gfx, SP_NPC + (i << 3), 8, 0);
  if (x) { hx = x; hy = y; } else { hx = R->sx; hy = R->sy; }
  hwalk = 0; target = 255; nextroom = 255; lastspot = 254; cls(); redraw(); panel(); music(R->mus);
  sentence(255); wait1(); scr_on(); draw(); step(); run(255, V_ENTER, 0); lastspot = 254;
}
static u8 under(void) { /* topmost visible hotspot below the pointer */
  u8 i = R->nspot, x = cx + 2 >> 3, y = cy + 1 >> 3; const spot_t *o;
  while (i--) { o = O + i; if (x >= o->x0 && x <= o->x1 && y >= o->y0 && y <= o->y1 && shown(i)) return i; }
  return 255;
}
static void walk(void) { /* straight line, one pixel at a time */
  u8 n = CFG->heroV, ax, ay, m;
  while (n--) {
    ax = tx > hx ? tx - hx : hx - tx; ay = ty > hy ? ty - hy : hy - ty;
    if (!ax && !ay) { hwalk = 0; return; }
    m = ax > ay ? ax : ay;
    if (ax) hdir = tx < hx;
    if (ax == m) hx += tx > hx ? 1 : -1; else { herr += ax; if (herr >= m) { herr -= m; hx += tx > hx ? 1 : -1; } }
    if (ay == m) hy += ty > hy ? 1 : -1; else { herr += ay; if (herr >= m) { herr -= m; hy += ty > hy ? 1 : -1; } }
  }
}
void game(void) {
  u8 i, s, v;
  yscr = 0; bgbanks = 2; curts = 254;
  sprfar(&CFG->plGfx, 0, 12, 0); sprfar(&CFG->plGfx, 12, 12, 1); sprfar(&CFG->misc, SP_CUR, 2, 0);
  ninv = 0; sel = 0; over = 0; cx = 120; cy = 80; cs = 0; hdir = 0; anim = 0;
  for (i = 0; i != 8; i++) flags[i] = 0;
  { const u8 *q = (const u8 *)CFG->rooms + ((u16)CFG->nRooms << 1); for (i = 0; i != 32; i++) vis[i] = *q++; }  /* initial visibility */
  enter(CFG->boot == 2 ? CFG->bootArg : CFG->start, CFG->boot == 2 ? 0 : CFG->startX, CFG->startY);
  for (;;) {
    if (over) { endscreen((const bg_t *)(over == 1 ? CFG->win : CFG->over), over == 1 ? T_WIN : T_OVER, over == 1 ? CFG->musWin : CFG->musOver, 0); return; }
    if (nextroom != 255) { transout(); enter(nextroom, nextx, nexty); continue; }
    draw(); step();
    /* pointer: starts slow, then speeds up */
    if (keys & 15) { if (cs < 24) cs++; } else cs = 0;
    v = 1 + (cs * CFG->curV >> 4);
    if (keys & K_LEFT) cx = cx > v ? cx - v : 0;
    if (keys & K_RIGHT) cx = cx < 250 - v ? cx + v : 250;
    if (keys & K_UP) cy = cy > v ? cy - v : 0;
    if (keys & K_DOWN) cy = cy < 188 - v ? cy + v : 188;
    if (hwalk) { walk(); if (!hwalk && target != 255) { s = target; target = 255; if (s < 254) doit(s, tverb); continue; } }
    s = cy < 128 ? under() : 255;
    if (s != lastspot || sel != lastsel) { lastspot = s; lastsel = sel; sentence(s); }
    if (hit & K_PAUSE || padhit && padhit != 9 && padhit != 6) { /* keypad 1-8 selects from the inventory */
      static const u8 kp[16] = { 0, 8, 4, 5, 0, 7, 0, 2, 0, 0, 0, 9, 3, 1, 6, 0 }; i = kp[padhit & 15];
      if (i && i <= ninv) { sel = sel == inv[i - 1] ? 0 : inv[i - 1]; drawinv(); sfx(S_ITEM); }
      continue;
    }
    if (!(hit & (K_A | K_B))) continue;
    if (msgon) { clr(17, 3); msgon = 0; }
    if (cy >= 128) {
      i = (cy >= 176 ? 8 : 0) + ((cx + 2 >> 3) - 1 >> 2);
      if (cy >= 158 && i < ninv) { if (hit & K_B) { say(T_USER + CFG->nItems + inv[i] - 1); hit = 0; } else { sel = sel == inv[i] ? 0 : inv[i]; drawinv(); sfx(S_ITEM); } }
      else if (sel) { sel = 0; drawinv(); }
      continue;
    }
    if (hit & K_B) { if (sel) { sel = 0; drawinv(); } else if (s != 255) doit(s, V_LOOK); continue; }
    if (s == 255) { if (sel) { sel = 0; drawinv(); } if (CFG->hero) { tx = cx < 8 ? 8 : cx > 247 ? 247 : cx; ty = cy < R->ftop ? R->ftop : cy > R->fbot ? R->fbot : cy; hwalk = 1; herr = 0; target = 255; } continue; }
    tverb = sel ? V_USEI : V_ACT;
    if (CFG->hero && O[s].wx) { tx = O[s].wx; ty = O[s].wy; hwalk = 1; herr = 0; target = s; if (tx == hx && ty == hy) { hwalk = 0; target = 255; doit(s, tverb); } }
    else doit(s, tverb);
  }
}
