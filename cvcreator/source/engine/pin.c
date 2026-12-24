#include "lib.h"
#include "ntab.h"
/* CVCreator · pinball engine: tables of one or two screens, stacked vertically */
enum { AIR, GATE, UPB, LEFTB, RIGHTB, WALL, RUBBER, BUMPT, SLING, DEADW };
enum { O_BUMPER = 1, O_TARGET, O_LANE, O_HOLE, O_SPIN };
typedef struct { u8 type, cx, cy, tile, p1, p2, p3, id, under[4]; } obj_t;
typedef struct { u8 right, x, y; } flip_t;
typedef struct { u8 slot, x, y, x1, spd; } mov_t;
typedef struct { bg_t bg; u8 mus, up, down, nobj, nflip, nmov; u8 slot[4]; u8 nk; far_t shape; } room_t;
typedef struct { far_t gfx; u8 c1, c2, pts; } ety_t;
#define SP_ENE 24
const room_t *R; const obj_t *O; const flip_t *F; const mov_t *M;
i16 X, Y, vx, vy; u8 bx, by, room, balls, mult, saver, savef, tilt, tilted, state, charge, hudd, lasthit, cool, holdt, holdo, fl, fr, flm, frm, msgt, extra, anim;
u8 lit[32], mvx[4], mvd[4], mvt[4];
static const u8 bitm[8] = { 1, 2, 4, 8, 16, 32, 64, 128 };
static const i8 slope[5] = { 16, 8, 0, -8, -16 };
#define islit(i) (lit[(i) >> 3] & bitm[(i) & 7])
enum { S_WAIT, S_PLAY, S_HOLD };

static void award(u8 tens) { u8 m = mult; while (m--) addscore(tens); hudd |= 1; }
static void award100(u8 h) { while (h--) award(10); }
static void hudtext(u8 id) { cellat(12, 23); vfill(FONT, 20); text(13, 23, id); msgt = 90; }
static void hud(void) {
  u8 i;
  if (hudd & 1) { cellat(1, 22); putnum(score, 3); cellat(9, 22); vput(FONT + 24); vput(FONT + 27 + mult); }
  if (hudd & 2) { cellat(1, 23); i = text(1, 23, T_BALL); cellat(2 + i, 23); vput(FONT + 27 + balls); cellat(13, 22); i = text(13, 22, T_RECORD); cellat(14 + i, 22); putnum(hiscore, 3); }
  if (hudd & 4) { cellat(12, 23); for (i = 0; i != 16; i++) vput(FONT + (i < (charge >> 2) ? 60 : 40)); vfill(FONT, 4); }
  hudd = 0;
}
static void drawobj(const obj_t *o, u8 alt) { u8 t = o->tile + (alt ? 4 : 0); cellat(o->cx, o->cy); vput(t); vput(t + 1); cellat(o->cx, o->cy + 1); vput(t + 2); vput(t + 3); }

/* walls follow the drawing. The exporter writes one byte per cell (0 = nothing) that points to a behaviour and an 8x8 mask.
   This is asked eight times for every small step of the ball, so it is written in assembler. */
static const u8 *pmap, *pbeh, *pmsk; static u8 pbank, tm;
u8 pix(u8 x, u8 y) __naked { x; y; /* behaviour of a solid pixel, 0 = free */
__asm
	ld	c, a
	ld	a, l
	cp	#176
	jr	c, 1$
	xor	a
	ret
1$:	ld	b, a
	and	#0xF8
	ld	l, a
	ld	h, #0
	add	hl, hl
	add	hl, hl
	ld	a, c
	rrca
	rrca
	rrca
	and	#31
	or	l
	ld	l, a
	ld	de, (_pmap)
	add	hl, de
	ld	a, (hl)
	or	a
	ret	z
	dec	a
	ld	e, a
	ld	l, a
	ld	h, #0
	ld	d, h
	add	hl, hl
	add	hl, hl
	add	hl, hl
	ld	a, b
	and	#7
	or	l
	ld	l, a
	push	de
	ld	de, (_pmsk)
	add	hl, de
	pop	de
	ld	a, c
	and	#7
	ld	b, a
	ld	a, (hl)
	jr	z, 3$
2$:	add	a, a
	djnz	2$
3$:	and	#0x80
	ret	z
	ld	hl, (_pbeh)
	add	hl, de
	ld	a, (hl)
	dec	a		; one-way gate: only stops a ball that comes down
	jr	z, 4$
	inc	a
	ret
4$:	ld	a, (_vy + 1)
	rlca
	and	#1
	xor	#1
	ret
__endasm;
}
/* the ball is as big as its drawing: the exporter writes eight points around it (ballPts) and how much bigger than 4 pixels its radius is (ballE) */
#define BE ((i8)CFG->ballE)
/* which of the eight points around the ball are inside something */
u8 touch1(void) __naked {
__asm
	xor	a
	ld	(_lasthit), a
	ld	hl, CFG_BALLPTS
	ld	b, #8
1$:	push	bc
	ld	a, (_bx)
	add	a, (hl)
	ld	c, a
	inc	hl
	ld	a, (_by)
	add	a, (hl)
	inc	hl
	push	hl
	ld	l, a
	ld	a, c
	call	_pix
	pop	hl
	pop	bc
	or	a
	jr	z, 3$
	push	hl
	ld	hl, #_lasthit
	cp	(hl)
	jr	c, 2$
	ld	(hl), a
2$:	pop	hl
	scf
3$:	ld	a, (_tm)
	rra
	ld	(_tm), a
	djnz	1$
	ld	a, (_tm)
	ret
__endasm;
}
static u8 touch(void) { u8 m; setbank(pbank); m = touch1(); setbank(0); return m; }
static u8 cellbeh(void) { u8 v; if (by >= 176) return 0; setbank(pbank); v = pmap[((u16)(by & 0xF8) << 2) + (bx >> 3)]; if (v) v = pbeh[v - 1]; setbank(0); return v; }
static void getxy(void) { bx = X >> 6; by = Y >> 6; }
static i16 clampv(i16 v) { i16 m = (i16)CFG->pinMax << 2; if (v > m) return m; if (v < -m) return -m; return v; }

/* bounce against a surface that pushes in direction d; e = elasticity in eighths, kick = extra speed */
static void bounce(u8 d, u8 e, u8 kick) {
  i8 nx = nxt[d], ny = nyt[d]; i16 vn = ((vx >> 1) * nx + (vy >> 1) * ny) >> 4, k;
  if (vn < 0) { vn = -vn; k = vn; if (vn > 40) k += (vn >> 3) * e; } else k = 0;
  k += (u16)kick << 1;
  if (k > 900) k = 900;
  vx += ((k >> 1) * nx) >> 4; vy += ((k >> 1) * ny) >> 4;
  vx = clampv(vx); vy = clampv(vy);
}
static void walls(void) {
  u8 m, d, n;
  m = touch(); if (!m) goto boosts;
  d = ntab[m]; if (d == 255) d = 0;
  switch (lasthit) {
    case GATE: vy = 0; Y -= 64; getxy(); return;
    case RUBBER: bounce(d, 7, 0); break;
    case BUMPT: bounce(d, 6, CFG->pinBump); if (!cool) { award(CFG->ptBump); sfx(S_BUMP); cool = 6; } break;
    case SLING: bounce(d, 5, CFG->pinSling); if (!cool) { award(CFG->ptSling); sfx(S_BUMP); cool = 6; } break;
    case DEADW: bounce(d, 0, 0); break;
    default: bounce(d, CFG->pinBounce, 0);
  }
  for (n = 0; n != 5 && m; n++) { X += (i16)nxt[d] << 1; Y += (i16)nyt[d] << 1; getxy(); m = touch(); if (m && ntab[m] != 255) d = ntab[m]; }
  return;
boosts:
  switch (cellbeh()) { case UPB: vy = clampv(vy - CFG->pinBoost); break; case LEFTB: vx = clampv(vx - CFG->pinBoost); break; case RIGHTB: vx = clampv(vx + CFG->pinBoost); break; }
}
static u8 dir16(i8 dx, i8 dy) { /* direction of a vector, 16 steps, 0 = up */
  u8 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, d;
  if (ax <= ay >> 2) d = 0; else if (ax <= ay - (ay >> 2)) d = 1; else if (ay <= ax >> 2) d = 4; else if (ay <= ax - (ax >> 2)) d = 3; else d = 2;
  if (dy > 0) d = 8 - d; if (dx < 0) d = (16 - d) & 15; return d;
}
/* all the pieces of the same group lit? then pay and switch them off */
static void group(const obj_t *o) {
  const obj_t *q; u8 i;
  for (i = 0, q = O; i != R->nobj; i++, q++) if (q->type == o->type && q->p1 == o->p1 && !islit(q->id)) return;
  for (i = 0, q = O; i != R->nobj; i++, q++) if (q->type == o->type && q->p1 == o->p1) { lit[q->id >> 3] &= ~bitm[q->id & 7]; drawobj(q, 0); }
  if (o->type == O_TARGET) award100(CFG->ptBank); else { award100(CFG->ptLanes); if (mult < 9) mult++; hudd |= 1; }
  sfx(S_BONUS);
}
u8 flasho, flasht, rest, stx, sty, stn, onf, idl, lsx, lsy, wdt, hl, hr;
static void pieces(void) {
  const obj_t *o; u8 i; i8 dx, dy; u8 x, y;
  for (i = 0, o = O; i != R->nobj; i++, o++) {
    x = (o->cx << 3) + 8; y = (o->cy << 3) + 8;
    if ((u8)(bx - x + 15) > 30 || (u8)(by - y + 15) > 30) { if (o->type == O_HOLE && holdo == i) holdo = 255; if (o->type == O_SPIN && holdo == (i | 128)) holdo = 255; continue; }
    dx = bx - x; dy = by - y;
    switch (o->type) {
      case O_BUMPER: { u8 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, d; if (ax + ay > 16 + BE) break; d = dir16(dx, dy); bounce(d, 4, CFG->pinBump); X += (i16)nxt[d] << 2; Y += (i16)nyt[d] << 2; getxy(); if (!cool) { award(CFG->ptBump); cool = 5; sfx(S_BUMP); drawobj(o, 1); flasho = i; flasht = 8; } return; }
      case O_TARGET: if (islit(o->id)) break; { u8 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy; if (ax > 11 + BE || ay > 11 + BE) break; bounce(ax > ay ? (dx < 0 ? 12 : 4) : (dy < 0 ? 0 : 8), 5, 0); lit[o->id >> 3] |= bitm[o->id & 7]; drawobj(o, 1); award(CFG->ptTarget); sfx(S_TARGET); group(o); return; }
      case O_LANE: if (islit(o->id) || (u8)(dx + 7) > 14 || (u8)(dy + 7) > 14) break; lit[o->id >> 3] |= bitm[o->id & 7]; drawobj(o, 1); award(CFG->ptLane); sfx(S_ITEM); group(o); return;
      case O_SPIN: if (holdo == (i | 128) || (u8)(dy + 6) > 12) break; holdo = i | 128; award(CFG->ptSpin); sfx(S_TARGET); drawobj(o, 1); flasho = i; flasht = 10; break;
      case O_HOLE: if (holdo == i || (u8)(dx + 5) > 10 || (u8)(dy + 5) > 10) break; holdo = i; state = S_HOLD; holdt = 60; X = (i16)x << 6; Y = (i16)y << 6; getxy(); award100(CFG->ptHole); sfx(S_POWER); drawobj(o, 1); return;
    }
  }
}
static void flippers(void) {
  u8 i, a, mv, along; i16 d, s; const flip_t *f;
  for (i = 0, f = F; i != R->nflip; i++, f++) {
    along = f->right ? f->x - bx : bx - f->x; if (along > 30) { if ((u8)(along + 4) < 4) along = 0; else continue; }
    a = f->right ? fr : fl; mv = f->right ? frm : flm;
    s = slope[a]; d = (i16)by - f->y - (((i16)along * s) >> 5);
    if (d < -7 - BE || d > (mv ? 12 : 5)) continue;
    /* on top of the paddle; onf: it lies on one that has been held up for a while */
    idl = 0; if ((f->right ? hr : hl) > 30) onf = 1;
    { i8 nx = f->right ? -(i8)s : s; i16 vn = ((vx >> 1) * nx - (vy >> 1) * 30) >> 4;
      if (vn < 0) { vn = -vn; vn += vn >> 2; vx += ((vn >> 1) * nx) >> 4; vy -= ((vn >> 1) * 30) >> 4; }
      if (mv == 1) { u16 k = (u16)CFG->pinFlip * (u8)(10 + along) >> 2; vx += ((i16)k * nx) >> 5; vy -= k; vx = clampv(vx); vy = clampv(vy); }
      else if (vy > -24 && vy < 40) vx += f->right ? -(s >> 2) : (s >> 2);
    }
    Y = ((i16)f->y + (((i16)along * s)   >> 5) - 7 - BE) << 6; getxy();
  }
}
static void movers(void) {
  u8 i, x; const mov_t *m = M;
  for (i = 0; i != R->nmov; i++, m++) {
    if (mvt[i]) { mvt[i]--; continue; }
    x = mvx[i]; if ((anim & 1) || m->spd > 1) x += mvd[i] ? -1 : 1; if (m->spd > 2) x += mvd[i] ? -1 : 1;
    if (x >= m->x1) mvd[i] = 1; else if (x <= m->x) mvd[i] = 0; mvx[i] = x;
    if (state == S_PLAY && (u8)(bx - x + 3 + BE) < 22 + BE + BE && (u8)(by - m->y + 3 + BE) < 22 + BE + BE) { bounce(dir16(bx - x - 8, by - m->y - 8), 5, 30); award(((const ety_t *)CFG->etypes + R->slot[m->slot])->pts); sfx(S_DIE); mvt[i] = 180; }
  }
}
static void spr(u8 x, u8 y, u8 pat, u8 col) { u8 *p; if (nspr >= 128 || !col) return; p = sat + nspr; *p++ = y - 1; *p++ = x; *p++ = pat << 2; *p = col; nspr += 4; }
static void drawall(void) {
  u8 i, a, p; const flip_t *f; const mov_t *m; const ety_t *e;
  nspr = 0;
  if (Y > -200) spr(bx - CFG->ballX, by - CFG->ballY, 0, CFG->mc[0]);
  for (i = 0; i != R->nflip; i++) { /* only four sprites fit on a line: the paddles take turns when the ball is down there */
    f = F + (anim & 1 ? R->nflip - 1 - i : i); a = f->right ? fr : fl; p = a < 2 ? 0 : a == 2 ? 1 : 2; p = 1 + p * 2 + (f->right ? 6 : 0);
    if (f->right) { spr(f->x - 28, f->y - 8, p + 1, CFG->mc[1]); spr(f->x - 12, f->y - 8, p, CFG->mc[1]); }
    else { spr(f->x - 4, f->y - 8, p, CFG->mc[1]); spr(f->x + 12, f->y - 8, p + 1, CFG->mc[1]); }
  }
  for (i = 0, m = M; i != R->nmov; i++, m++) if (!mvt[i] || mvt[i] > 170 && anim & 2) { e = (const ety_t *)CFG->etypes + R->slot[m->slot]; p = SP_ENE + (m->slot << 3) + (mvd[i] ? 4 : 0) + ((anim >> 3 & 1) << 1); spr(mvx[i], m->y, p, e->c1); spr(mvx[i], m->y, p + 1, e->c2); }
  if (nspr < 128) sat[nspr] = 208;
}
static void enter(u8 n) {
  u8 i; const obj_t *o; const ety_t *e;
  room = n; R = ((const room_t **)CFG->rooms)[n]; O = (const obj_t *)(R + 1); F = (const flip_t *)(O + R->nobj); M = (const mov_t *)(F + R->nflip);
  for (i = 0; i != 4; i++) if (R->slot[i] != 255) { e = (const ety_t *)CFG->etypes + R->slot[i]; sprfar(&e->gfx, SP_ENE + (i << 3), 4, 0); sprfar(&e->gfx, SP_ENE + 4 + (i << 3), 4, 1); }
  for (i = 0; i != R->nmov; i++) { mvx[i] = M[i].x; mvd[i] = mvt[i] = 0; }
  cellat(0, 22); vfill(FONT, 64); bgload(&R->bg, CFG->hudCol);
  for (i = 0, o = O; i != R->nobj; i++, o++) drawobj(o, islit(o->id));
  pbank = R->shape.bank; pmap = R->shape.p; pbeh = pmap + 704; pmsk = pbeh + R->nk;
  flasht = 0; holdo = 255; hudd = 3; music(R->mus);
}
static void toplunger(void) { X = (i16)CFG->startX << 6; Y = (i16)CFG->startY << 6; getxy(); vx = vy = 0; rest = stn = onf = idl = 0; }
static void newball(void) {
  state = S_WAIT; toplunger(); charge = 0; tilted = tilt = 0; saver = CFG->pinSave; savef = 0;
  if (room != CFG->start) { hidespr(); scr_off(); enter(CFG->start); hud(); drawall(); wait1(); scr_on(); }
  hudtext(T_LAUNCH);
}
static void frame1(void) {
  u8 n, i, k;
  wait1(); anim++;
  bganim(); if (hudd) hud();
  if (msgt && !--msgt) { cellat(12, 23); vfill(FONT, 20); }
  if (cool) cool--;
  if (flasht && !--flasht) drawobj(O + flasho, 0);
  /* paddles: left button or left on the stick, right button or right */
  flm = frm = 0;
  if (!(anim & CFG->pinFlipT)) {
    if (keys & (K_A | K_LEFT) && !tilted) { if (fl < 4) { if (!fl) sfx(S_FLIP); fl++; flm = 1; } } else if (fl) { fl--; flm = 2; }
    if (keys & (K_B | K_RIGHT) && !tilted) { if (fr < 4) { if (!fr) sfx(S_FLIP); fr++; frm = 1; } } else if (fr) { fr--; frm = 2; }
  }
  if (fl != 4) hl = 0; else if (hl != 255) hl++;
  if (fr != 4) hr = 0; else if (hr != 255) hr++;
  movers();
  if (state == S_WAIT) {
    if (keys & (K_A | K_B | K_DOWN)) { if (charge < 64) charge++; hudd |= 4; msgt = 0; }
    else if (charge) { vy = -clampv((i16)CFG->pinLaunch * (charge >> 1) >> 1); state = S_PLAY; sfx(S_LAUNCH); charge = 0; msgt = 1; }
    drawall(); return;
  }
  if (state == S_HOLD) { if (!--holdt) { const obj_t *o = O + holdo; idl += 8; state = S_PLAY; vx = (i16)nxt[o->p1] * 8; vy = (i16)nyt[o->p1] * 8; drawobj(o, 0); sfx(S_LAUNCH); } drawall(); return; }
  if (saver) if (++savef == 60) { savef = 0; saver--; }
  /* nudge: push up on the stick; abusing it tilts the machine */
  if (tilt && !(anim & 3)) tilt--;
  if (hit & K_UP && !tilted) { vy -= 60; vx += (anim & 1) ? 50 : -50; tilt += 40; if (CFG->pinTilt && tilt > CFG->pinTilt * 40) { tilted = 1; sfx(S_HURT); hudtext(T_TILT); } }
  vy = clampv(vy + CFG->pinGrav); if (!(anim & 15)) { vx -= vx >> CFG->pinFric; vy -= vy >> CFG->pinFric; }
  /* small steps so a fast ball never jumps over a wall */
  { u16 a = vx < 0 ? -vx : vx, b = vy < 0 ? -vy : vy; if (b > a) a = b; n = a > 256 ? 4 : a > 128 ? 2 : 1; k = n == 4 ? 2 : n >> 1; }
  for (i = 0; i != n; i++) {
    X += vx >> k; Y += vy >> k; getxy();
    if (Y < 256 || Y > 11000) break;
    walls(); 
    if (R->nflip) { flippers(); if (flm == 1) flm = 3; if (frm == 1) frm = 3; }
    pieces(); if (state != S_PLAY || tm) break;   /* still inside a wall: leave the rest for the next frame */
  }
  if (X < 256) { X = 256; vx = -vx; } else if (X > 16100) { X = 16100; vx = -vx; } getxy();
  if (Y < 0) { if (R->up != 255) { Y += 11264; getxy(); k = R->up; goto flipscreen; } if (Y < 256 && vy < 0) { Y = 256; vy = -vy; } }
  else if (Y < 256 && R->up == 255) { Y = 256; if (vy < 0) vy = -vy; }
  if (room == CFG->start && (u8)(bx - CFG->startX + 8) < 17 && by + 3 >= CFG->startY && vy > -40 && vy < 40 && by < CFG->startY + 24) { if (++rest > 20) { state = S_WAIT; toplunger(); hudtext(T_LAUNCH); } } else rest = 0;
  if (Y > 11264) {
    if (R->down != 255) { Y -= 11264; getxy(); k = R->down; goto flipscreen; }
    if (Y > 11700) state = 9;
  }
  /* no table may trap the ball. If it does not leave a small area it gets pushed, and if that is not enough it goes back to the plunger.
     Only a ball resting on a raised paddle may wait. Pressing the buttons does not stop this. Forty seconds without touching a paddle also counts as trapped. */
  if ((u8)(ticks - wdt) > 31) { wdt = ticks;   /* real time, because a wedged ball makes the game slower */
    if (!onf && (u8)(bx - stx + 16) < 33 && (u8)(by - sty + 16) < 33) {
      if (++stn > 2 && (u8)(bx - lsx + 3) < 7 && (u8)(by - lsy + 3) < 7) { vx = (stn & 1) == (bx < 128) ? 110 : -110; vy = -140; }
    } else { stn = 0; stx = bx; sty = by; }
    onf = 0; idl++; lsx = bx; lsy = by;
    if (stn > 9 || idl > 75) { if (tilted) { state = 9; return; } newball(); hudtext(T_SAVED); sfx(S_POWER); drawall(); return; }
  }
  if (CFG->pinExtra && score[0] >= extra) { extra += CFG->pinExtra; if (balls < 9) balls++; hudd |= 2; hudtext(T_EXTRA); sfx(S_BONUS); }
  drawall(); return;
flipscreen:
  hidespr(); { const room_t *q = ((const room_t **)CFG->rooms)[k]; if (q->bg.ts != R->bg.ts || q->bg.gfx.p != R->bg.gfx.p) scr_off(); } enter(k); hud(); drawall(); wait1(); scr_on();
}
void game(void) {
  u8 i;
  yscr = 0; bgbanks = 3; curts = 254; anim = 0; msgt = 0; cool = 0; fl = fr = 0; nspr = 0;
  sprfar(&CFG->misc, 0, 7, 0); sprfar(&CFG->plGfx, 7, 6, 1);   /* ball + left paddle; the right one is its mirror */
  balls = CFG->pinBalls; mult = 1; extra = CFG->pinExtra;
  for (i = 0; i != 32; i++) lit[i] = 0;
  enter(CFG->start); hud(); transin(); room = CFG->start; newball();
  for (;;) {
    if (hit & K_PAUSE) { hidespr(); hudtext(T_PAUSE); hit = 0; while (!(hit & (K_PAUSE | K_A))) wait1(); msgt = 1; hit = 0; }
    frame1();
    if (state == 9) {
      if (saver && !tilted) { hudtext(T_SAVED); sfx(S_POWER); i = saver; newball(); saver = i > 2 ? i >> 1 : 0; continue; }
      sfx(S_DRAIN); mult = 1; for (i = 0; i != 60; i++) wait1();
      if (!--balls) { endscreen((const bg_t *)CFG->over, T_OVER, CFG->musOver, 1); return; }
      hudd |= 3; newball();
    }
  }
}
