#include "lib.h"
/* CVCreator · platform and flip-screen metroidvania engine */
enum { AIR, ONEWAY, LADDER, HAZ, WATER, SOLID, ICE, CONVL, CONVR, BREAKT, CRUMB, OSOLID };
enum { O_NONE, O_GEM, O_KEY, O_HEART, O_LIFE, O_EXIT, O_LOCK, O_CHECK, O_SPRING, O_TELE, O_SIGN, O_SWITCH, O_GATE, O_PLATE, O_ABIL = 16 };
enum { AB_DJUMP = 1, AB_SHOOT = 2, AB_HIGH = 4, AB_SUIT = 8, AB_CLIMB = 16, AB_GLIDE = 32, AB_FLY = 64, AB_PUSH = 128, AB_PULL = 256, AB_THROW = 512 };
enum { P_PATROL, P_WALK, P_FLYH, P_FLYV, P_WAVE, P_CHASE, P_HOP, P_TURRET, P_BOUNCE, P_DROP, P_BOSS, P_BOSS2, E_MOVH = 32, E_MOVV, E_HEAVY = 40, E_LIGHT };
#define NACT 10
#define NSHOT 3
#define NEB 4
#define FL_STOMP 1
#define FL_BIG 2
#define FL_GHOST 4   /* immune to weapons */
/* sprite pattern slots (16x16 units) */
#define SP_ENE 24
#define SP_MISC 56   /* shot, enemy shot, platform, heavy a/b, light a/b, blast */
typedef struct { u8 on, x, y, type; i8 vx, vy; u8 fx, fy, hp, st, t, dir, slot, x0, y0, rng, id, flash, cd; } act_t;
typedef struct { u8 on, x, y; i8 vx, vy; u8 fx, fy; } shot_t;
typedef struct { far_t gfx; u8 c1, c2, pat, spd, hp, shoot, cad, pts, flags, dmg; } ety_t;
typedef struct { u8 type, cx, cy, tile, p1, p2, p3, id, under[4]; } obj_t;
typedef struct { bg_t bg; u8 mus, goal, time, nb[4], sx, sy, slot[4], nobj, nent, gx, gy, name, tsn, icon[10]; } room_t;

act_t act[NACT], cur;   /* cur: the actor being moved, copied to fixed addresses (much faster on a Z80) */
#define A (&cur)
shot_t sh[NSHOT], eb[NEB];
u8 gone[32], seen[32];
const room_t *R; const obj_t *O; u8 room, nobj, tsn;
const ety_t *et[4];
u16 yoff; u8 hudy, bl, br;   /* bl, br: left and right edge of the player's box */
i16 X, Y, vx, vy; u8 px, py, dir, air, jbuf, jumps, lad, inv, wjl, animt, pose, fuel, ride, carry, dead, water, pullt, cling;
u16 abil; u8 lives, energy, nkey, ngem, gems, foes, tsec, tfr, hudd, done, cpr, cpx, cpy, bossa, shotcd, plate, stage, conts;
u8 nextroom, nextx, nexty;
static struct { u16 a; u8 t; } crum[3];
static const u8 bitm[8] = { 1, 2, 4, 8, 16, 32, 64, 128 };

#define isgone(i) ((i) != 255 && (gone[(i) >> 3] & bitm[(i) & 7]))
static void setgone(u8 i) { if (i != 255) gone[i >> 3] |= bitm[i & 7]; }

static u16 cella(u8 x, u8 y) { return V_NAME + yoff + ((u16)(y & 0xF8) << 2) + (x >> 3); }
static void setcell(u16 a, u8 t) { vaddr(a | WR); vput(t); }

/* ---------------- objects drawn with tiles ---------------- */
static void drawobj(const obj_t *o, u8 alt) {
  u8 i, t = o->tile + (alt ? 4 : 0); u16 a = cella(o->cx << 3, o->cy << 3);
  for (i = 0; i != 4; i++) { setcell(a, t++); a += i == 1 ? 31 : 1; }
}
static void wipeobj(const obj_t *o) {
  u8 i; u16 a = cella(o->cx << 3, o->cy << 3);
  for (i = 0; i != 4; i++) { setcell(a, o->under[i]); a += i == 1 ? 31 : 1; }
}
static u8 goalmet(void) {
  if (bossa) return 0;
  switch (R->goal) { case 1: case 3: return gems == 0; case 2: case 4: return foes == 0; }
  return 1;
}

/* ---------------- HUD ---------------- */
#define H_LIVES 1
#define H_SCORE 2
#define H_KEYS 4
#define H_GEMS 8
#define H_TIME 16
static void hpos(u8 x, u8 row) { cellat(x, hudy + row); }
static void hearts(void) {
  u8 i, t, m = CFG->energy;
  if (m < 2) return;
  if (CFG->hudBig) { /* two 16x16 drawings right after the tileset: full and empty heart */
    for (i = 0; i != m; i++) { t = tsn + (i < energy ? 0 : 4); hpos(1 + (i << 1), 0); vput(t); vput(t + 1); hpos(1 + (i << 1), 1); vput(t + 2); vput(t + 3); }
  } else { hpos(1, 0); for (i = 0; i != m; i++) vput(FONT + (i < energy ? 48 : 40)); }
}
static void dig2(u8 v) { u8 t = 0; while (v >= 10) { v -= 10; t++; } vput(FONT + 27 + t); vput(FONT + 27 + v); }
static void hud(void) {
  u8 s = CFG->hudShow, i;
  if (hudd & 1) hearts();
  if (hudd & 2 && s & H_SCORE) { hpos(25, 0); putnum(score, 3); }
  if (hudd & 4) {
    hpos(20, 1);
    if (s & H_LIVES) { vput(FONT + 48); vput(FONT + 27 + lives); } 
    hpos(23, 1); if (s & H_KEYS) { vput(FONT + 63); vput(FONT + 27 + nkey); }
    hpos(28, 1); if (s & H_GEMS) { vput(FONT + 62); dig2(ngem); }
  }
  if (hudd & 8) { hpos(19, 0); if (R->time) { vput(FONT + 61); i = tsec; { u8 h = 0; while (i >= 100) { i -= 100; h++; } vput(FONT + 27 + h); dig2(i); } } else vfill(FONT, 4); }
  if (hudd & 16) { /* boss bar */
    if (bossa) { act_t *a = act + bossa - 1; hpos(1, CFG->hudBig ? 1 : 1); if (!CFG->hudBig || CFG->energy < 2) { u8 n = a->hp; for (i = 0; i != 12; i++) { vput(FONT + (n ? 60 : 40)); n = n > 2 ? n - 2 : 0; } } }
    else if (!CFG->hudBig || CFG->energy < 2) { hpos(1, 1); vfill(FONT, 12); }
  }
  hudd = 0;
}

/* ---------------- shots and blasts ---------------- */
static void ebullet(u8 mode) {
  shot_t *b; u8 i; i16 dx, dy;
  for (b = eb, i = 0; i != NEB; i++, b++) if (!b->on) {
    b->x = A->x + 4; b->y = A->y + 4; b->fx = b->fy = 0; b->on = 1; b->vy = 0;
    dx = (i16)px - A->x; dy = (i16)py - A->y;
    if (mode == 1) b->vx = dx < 0 ? -(i8)CFG->ebV : CFG->ebV;
    else if (mode == 3) { b->vx = 0; b->vy = CFG->ebV; }
    else { u8 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, m = ax > ay ? ax : ay; u8 v = CFG->ebV; if (!m) m = 1; ax = (u16)ax * v / m; ay = (u16)ay * v / m; b->vx = dx < 0 ? -(i8)ax : ax; b->vy = dy < 0 ? -(i8)ay : ay; }
    return;
  }
}
static u8 stepshot(shot_t *b) { /* 0 when it leaves the screen */
  i8 d; u8 o;
  d = (i8)b->fx + b->vx; o = b->x; b->x += d >> 4; b->fx = d & 15; if (b->vx > 0 ? b->x < o : (b->vx < 0 && b->x > o)) return 0;
  d = (i8)b->fy + b->vy; b->y += d >> 4; b->fy = d & 15;
  return b->y < 176 && b->x < 250;
}
/* a thrown object or a shot meets a wall: break the block if it is breakable */
static u8 hitwall(u8 x, u8 y) {
  u8 t = tat(x, y);
  if (t < SOLID) return 0;
  if (t == BREAKT) { setcell(cella(x, y), 0); sfx(S_HIT); addscore(1); hudd |= 2; }
  return 1;
}

/* ---------------- crates ---------------- */
#define iscrate(a) ((a)->on == 1 && (a)->type >= E_HEAVY)
u8 ncrate, nact;
static u8 crateat(u8 x, u8 y, u8 skip) {
  u8 i; act_t *a;
  if (!ncrate) return 0;
  for (i = 0, a = act; i != nact; i++, a++) if (iscrate(a) && i != skip && a->st == 0 && (u8)(x - a->x) < 16 && (u8)(y - a->y) < 16) return i + 1;
  return 0;
}
#define blocked(x, y, skip) (sol(x, y) || crateat(x, y, skip))
static u8 shove(u8 i, u8 right) {
  act_t *a = act + i; u8 e = right ? a->x + 16 : a->x - 1;
  if (e < 1 || e > 254) return 0;
  if (blocked(e, a->y + 1, i) || blocked(e, a->y + 14, i)) return 0;
  a->x += right ? 1 : -1; return 1;
}
static void hurtact(u8 i, u8 dmg);
static void crate(u8 i) {
  u8 f, n; i8 d;
  if (A->st == 1) { A->x = px; A->y = py > 14 ? py - 14 : 0; return; }          /* carried */
  if (A->st == 0 && A->vy == 0 && ((frame ^ i) & 1)) return;
  if (tat(A->x + 8, A->y + 10) == WATER) { if (A->vy > -8) A->vy -= 3; }          /* floats */
  else if (A->vy < 64) A->vy += 4;
  if (A->st == 2) { /* flying after a throw */
    d = (i8)A->fx + A->vx; n = A->x + (d >> 4); A->fx = d & 15; f = A->vx > 0 ? n + 14 : n + 1;
    if (n > 240 || hitwall(f, A->y + 8)) { A->vx = 0; if (A->rng) goto smash; } else A->x = n;
    for (n = 0; n != nact; n++) if (act[n].on == 1 && act[n].type < E_MOVH && (u8)(act[n].x - A->x + 13) < 27 && (u8)(act[n].y - A->y + 13) < 27) { hurtact(n, 3); A->vx = -(A->vx >> 1); if (A->rng) goto smash; }
  }
  d = (i8)A->fy + A->vy; A->fy = d & 15; n = A->y + (d >> 4);
  if (A->vy > 0) {
    f = n + 16;
    if (blocked(A->x + 2, f, i) || blocked(A->x + 13, f, i) || (tat(A->x + 8, f) == ONEWAY && (f & 7) < 5)) {
      { u8 c = crateat(A->x + 2, f, i); if (!c) c = crateat(A->x + 13, f, i); n = c ? act[c - 1].y - 16 : (f & 0xF8) - 16; }
      if (A->vy > 40) { sfx(S_HIT); if (A->rng && A->st == 2) goto smash; }
      A->vy = 0; A->fy = 0; if (A->st == 2) A->st = 0;
    }
    if (n >= 176 && n < 230) { A->on = 0; return; }
  } else if (A->vy < 0 && sol(A->x + 8, n)) { A->vy = 0; n = A->y; }
  A->y = n; return;
smash:
  A->on = 2; A->t = 12; sfx(S_HIT);
}

/* ---------------- enemies ---------------- */
static void hurtact(u8 i, u8 dmg) {
  act_t *a = act + i; const ety_t *e;
  if (a->on != 1 || a->type >= E_MOVH || a->flash) return;
  e = et[a->slot];
  if (e->flags & FL_GHOST) { sfx(S_HIT); a->flash = 4; return; }
  a->flash = 10;
  if (a->hp > dmg) { a->hp -= dmg; sfx(S_HIT); }
  else {
    a->hp = 0; a->on = 2; a->t = 16; addscore(e->pts); hudd |= 2; sfx(S_DIE); setgone(a->id);
    if (foes) foes--;
    if (bossa == i + 1) { bossa = 0; music(R->mus); }
  }
  if (bossa == i + 1 || !bossa) hudd |= 16;
}
static void movex(void) { i8 d = (i8)A->fx + A->vx; A->x += d >> 4; A->fx = d & 15; }
static void movey(void) { i8 d = (i8)A->fy + A->vy; A->y += d >> 4; A->fy = d & 15; }
static void turn(void) { A->vx = -A->vx; A->dir ^= 1; }
static u8 grounded(void) { u8 f = A->y + 16, t; t = tat(A->x + 4, f); if (t >= SOLID || t == ONEWAY || t == LADDER) return 1; t = tat(A->x + 11, f); return t >= SOLID || t == ONEWAY || t == LADDER; }
static const i8 wave[16] = { 6, 11, 14, 16, 16, 14, 11, 6, -6, -11, -14, -16, -16, -14, -11, -6 };
static u8 near8(u8 a, u8 b, u8 d) { return (u8)(a - b + d) < (u8)(d << 1); }

static void enemy(void) {
  const ety_t *e = et[A->slot]; u8 v = e->spd, w = (e->flags & FL_BIG) ? 31 : 15, f, t;
  A->t++;
  switch (e->pat) {
    case P_PATROL: case P_WALK: case P_HOP:
      if (A->vy || !grounded()) {
        if (A->vy < 60) A->vy += 4;
        movey();
        if (A->vy > 0 && grounded() && (A->y & 7) < 5) { A->y &= 0xF8; A->fy = 0; A->vy = 0; }
        if (A->vy < 0 && sol(A->x + 8, A->y)) A->vy = 0;
        if (A->y >= 176 && A->y < 230) { A->on = 0; if (foes) foes--; return; }
        if (e->pat != P_HOP) break;
      } else if (e->pat == P_HOP) {
        if (A->t < 40) break;
        A->t = 0; A->vy = -50; A->dir = px < A->x; A->vx = A->dir ? -(i8)v : v;
      }
      if (A->t & 1) {
        f = A->dir ? A->x : A->x + 15;
        if (A->x < 2 && A->dir || A->x > 238 && !A->dir || sol(f, A->y + 8) || crateat(f, A->y + 8, 255)) { if (e->pat == P_HOP) A->vx = 0; else turn(); }
        else if (e->pat == P_PATROL) { t = tat(f, A->y + 16); if (t < SOLID && t != ONEWAY && t != LADDER) turn(); }
      }
      movex(); break;
    case P_WAVE: A->vy = wave[(A->t >> 2) & 15]; movey(); /* fall through */
    case P_FLYH:
      movex(); f = A->dir ? A->x : A->x + w;
      if ((A->dir && (A->x <= A->x0 || A->x < 2)) || (!A->dir && (A->x >= A->rng || A->x > 253 - w)) || ((A->t & 1) && sol(f, A->y + 8))) { if (A->dir != (A->vx < 0)) break; turn(); if (A->dir) { if (A->x > A->x0 || 1) movex(); } else movex(); }
      break;
    case P_FLYV:
      A->vy = A->st ? -(i8)v : v; movey();
      if (A->st ? A->y <= A->y0 : A->y >= A->rng) A->st ^= 1;
      A->dir = px < A->x; break;
    case P_CHASE:
      A->dir = px < A->x; if (A->t & 1) break;
      A->vx = near8(px, A->x, 2) ? 0 : A->dir ? -(i8)v : v; A->vy = near8(py, A->y, 2) ? 0 : py < A->y ? -(i8)v : v;
      f = A->vx < 0 ? A->x + A->vx / 8 : A->x + 15; if (A->st || tat(f, A->y + 8) < SOLID) movex();
      f = A->vy < 0 ? A->y : A->y + 15; if (tat(A->x + 8, f) < SOLID) movey(); break;
    case P_TURRET: A->dir = px < A->x; break;
    case P_BOUNCE:
      if (!A->vy) A->vy = v;
      movex(); movey();
      if (A->x < 2 || A->x > 238 || sol(A->vx < 0 ? A->x : A->x + 15, A->y + 8)) { turn(); movex(); movex(); }
      if (A->y < 2 || A->y > 158 || sol(A->x + 8, A->vy < 0 ? A->y : A->y + 15)) { A->vy = -A->vy; movey(); movey(); }
      break;
    case P_DROP:
      if (!A->st) { if (near8(px, A->x, 20) && py > A->y) A->st = 1; }
      else if (A->st == 1) { if (A->vy < 72) A->vy += 4; movey(); if (grounded() || A->y > 160) { A->y &= 0xF8; A->st = 2; A->t = 0; sfx(S_HIT); } }
      else if (A->st == 2) { if (A->t > 30) A->st = 3; }
      else { A->vy = -12; movey(); if (A->y <= A->y0) { A->y = A->y0; A->fy = 0; A->vy = 0; A->st = 0; } }
      break;
    case P_BOSS2:
      if (A->st) { movey(); A->vy -= 2; if (A->vy < -70) A->vy = -70; if (A->vy < 0 && A->y <= A->y0) { A->y = A->y0; A->fy = 0; A->st = 0; A->vy = 0; } break; }
      if (A->t > 150 && near8(px, A->x + (w >> 1) - 7, 12)) { A->st = 1; A->vy = 70; A->t = 0; break; } /* fall through */
    case P_BOSS:
      movex(); if (A->dir ? A->x < 6 : A->x > 250 - w) turn();
      if (e->pat == P_BOSS) { A->vy = wave[(A->t >> 3) & 15] >> 1; movey(); }
      break;
  }
  if (e->shoot && !--A->cd) { A->cd = e->cad; ebullet(e->shoot); }
}

/* ---------------- player ---------------- */
static void getbox(void) { px = X >> 4; py = Y >> 4; bl = px + CFG->hbL; br = px + CFG->hbR; }
static u8 frontx(u8 d) { return d ? bl - 1 : br + 1; }
static void die(void) { if (!dead) { dead = 60; vy = -60; sfx(S_DIE); music(255); if (carry) { act[carry - 1].st = 0; carry = 0; } } }
static void hurt(u8 dmg) {
  if (inv || dead || done) return;
  if (CFG->energy < 2 || energy <= dmg) { energy = 0; hudd |= 1; die(); return; }
  energy -= dmg; hudd |= 1; inv = CFG->invT; sfx(S_HURT); vy = -40; vx = dir ? 24 : -24; lad = 0;
}
static void throwit(u8 soft) {
  act_t *a = act + carry - 1; u8 e = dir ? px - 15 : px + 15;
  if (soft) { if (e > 240 || sol(dir ? e : e + 15, py + 8)) return; a->x = e; a->y = py; a->st = 0; a->vx = 0; a->vy = 0; }
  else { a->st = 2; a->vx = dir ? -(i8)CFG->throwV : CFG->throwV; a->vy = -34; a->fx = a->fy = 0; sfx(S_THROW); }
  carry = 0;
}
/* the action button: lift, throw, pull or shoot, depending on what is in front */
static void action(void) {
  u8 c, i; shot_t *b;
  if (carry) { if (hit & K_B) throwit(keys & K_DOWN); return; }
  if (hit & K_B && abil & AB_THROW) {
    c = crateat(frontx(dir) + (dir ? -5 : 5), py + 12, 255); if (!c) c = crateat(px + 8, py + 18, 255);
    if (c && act[c - 1].type == E_LIGHT && tat(px + 8, py - 6) < SOLID && !crateat(act[c - 1].x + 8, act[c - 1].y - 2, 255)) { carry = c; act[c - 1].st = 1; act[c - 1].vy = 0; sfx(S_ITEM); shotcd = 10; return; }
  }
  if (shotcd) { shotcd--; return; }
  if (hit & K_B && abil & AB_SHOOT) {
    if (abil & AB_PULL && crateat(frontx(dir) + (dir ? -4 : 4), py + 12, 255)) return;
    for (i = 0, b = sh; i != CFG->shotMax; i++, b++) if (!b->on) {
      b->on = CFG->shotT; b->x = dir ? px - 4 : px + 12; b->y = py + 4; b->vx = dir ? -(i8)CFG->shotV : CFG->shotV; b->vy = 0; b->fx = b->fy = 0; shotcd = 8; pose = 5; animt = 0; sfx(S_SHOT); return;
    }
  }
}
static u8 floorat(u8 y, u8 falling) { /* what is under the feet; sets nothing */
  u8 t, u;
  t = tat(bl + 1, y); u = tat(br - 1, y);
  if (t >= SOLID) return t; if (u >= SOLID) return u;
  if (falling && (y & 7) < 6) {
    if (t == ONEWAY || u == ONEWAY) return ONEWAY;
    if ((t == LADDER || u == LADDER) && tat(px + 8, y - 8) != LADDER && !(keys & K_DOWN)) return LADDER;
  }
  return 0;
}
static void player(void) {
  i16 tv, ac; u8 t, c, f, top = py + CFG->hbY, moving = 0; act_t *a;
  if (dead) { if (vy < 80) vy += 4; if (dead < 50) Y += vy; dead--; pose = 5; getbox(); return; }
  if (inv) inv--;
  if (wjl) wjl--;
  t = tat(px + 8, py + 10); water = t == WATER;
  if (t == HAZ || tat(px + 8, py + 14) == HAZ) if (!(abil & AB_SUIT)) { if (CFG->hazard) hurt(1); else die(); if (dead) return; }
  if (hit & K_A) jbuf = 6; else if (jbuf) jbuf--;
  /* ---- ladders ---- */
  if (keys & (K_UP | K_DOWN) && !lad && !carry) {
    if (t == LADDER || (keys & K_DOWN && tat(px + 8, py + 17) == LADDER)) { lad = 1; vy = 0; }
  }
  if (lad) {
    c = tat(px + 8, py + 15);
    if (t != LADDER && c != LADDER && tat(px + 8, py + 17) != LADDER) lad = 0;
    else {
      vy = keys & K_UP ? -(i16)14 : keys & K_DOWN ? 16 : 0; jumps = 0; air = 0; fuel = CFG->fuel;
      if (keys & K_UP && c != LADDER) { lad = 0; vy = 0; Y = (Y + 64) & 0xFF80; getbox(); }
      if (jbuf) { lad = 0; vy = -(i16)(CFG->pJump >> 1); jbuf = 0; }
    }
  }
  /* ---- walking ---- */
  ac = CFG->pAccel;
  c = air ? 0 : tat(px + 8, py + 16);
  if (c == ICE) ac = 1;
  tv = 0; pullt = 0;
  if (keys & K_B && abil & AB_PULL && !air && !carry) { pullt = crateat(frontx(dir) + (dir ? -4 : 4), py + 12, 255); if (pullt && act[pullt - 1].vy) pullt = 0; }   /* holding a crate: keep facing it */
  if (!wjl) { if (keys & K_RIGHT) { tv = CFG->pSpeed; if (!pullt) dir = 0; moving = 1; } else if (keys & K_LEFT) { tv = -(i16)CFG->pSpeed; if (!pullt) dir = 1; moving = 1; } } else tv = vx;
  if (lad || water) tv >>= 1;
  if (vx < tv) { vx += ac; if (vx > tv) vx = tv; } else if (vx > tv) { vx -= ac; if (vx < tv) vx = tv; }
  tv = vx; if (c == CONVL) tv -= 10; else if (c == CONVR) tv += 10;
  /* ---- pulling a heavy crate ---- */
  if (pullt) {
    f = pullt; pullt = 1; tv = 0; vx = 0; ac = dir ? K_RIGHT : K_LEFT;
    if (keys & (u8)ac && !(frame & CFG->pushV)) {
      t = frontx(!dir);
      if (!blocked(t, top, 255) && !blocked(t, py + 14, 255)) { X += dir ? 16 : -16; getbox(); shove(f - 1, dir); }
    } else if (keys & (K_LEFT | K_RIGHT) & ~ac) pullt = 2;
  }
  /* ---- horizontal move ---- */
  if (tv && pullt != 1 || pullt == 2) {
    if (pullt == 2) tv = dir ? -8 : 8;
    f = tv < 0; X += tv;
    if (X < 0 || X > 3840) {
      c = R->nb[f ? 0 : 1];
      if (c != 255) { nextroom = c; nextx = f ? 239 : 1; nexty = py; X = f ? 0 : 3840; }
      else { X = f ? 0 : 3840; vx = 0; }
    }
    getbox(); t = f ? bl : br;
    if (sol(t, top) || sol(t, top + ((u8)(15 - CFG->hbY) >> 1)) || sol(t, py + 15)) {
      X = (i16)(f ? (t & 0xF8) + 8 - CFG->hbL : (t & 0xF8) - CFG->hbR - 1) << 4; vx = 0; getbox();
    } else {
      c = crateat(t, py + 12, carry - 1); if (!c) c = crateat(t, top, carry - 1);
      if (c) {
        a = act + c - 1; vx = 0;
        X = (i16)(f ? a->x + 16 - CFG->hbL : a->x - CFG->hbR - 1) << 4;
        if (abil & AB_PUSH && !air && moving && a->vy == 0 && !(frame & CFG->pushV)) if (shove(c - 1, !f)) X += f ? -16 : 16;
        getbox(); if (moving && !air) { pullt = 3; vx = f ? -16 : 16; }
      }
    }
  }
  /* ---- jump, wall climbing, gliding, flying ---- */
  cling = 0;
  if (abil & AB_CLIMB && air > 4 && moving && !wjl && !carry && sol(frontx(dir), py + 8)) {
    cling = 1; jumps = 0; vy = keys & K_UP ? -18 : keys & K_DOWN ? 24 : 0; fuel = CFG->fuel;
    if (vy < 0 && tat(frontx(dir), py + 2) < SOLID) vy = -40;
    if (jbuf) { cling = 0; jbuf = 0; vx = dir ? CFG->pSpeed + 8 : -(i16)(CFG->pSpeed + 8); dir ^= 1; wjl = 10; vy = -(i16)CFG->pJump; sfx(S_JUMP); }
  }
  if (jbuf && !lad) {
    if (air < 6 || water || (abil & AB_DJUMP && !jumps)) {
      if (keys & K_DOWN && !air && floorat(py + 16, 1) == ONEWAY) { Y += 48; getbox(); air = 6; }
      else { if (air >= 6 && !water) jumps = 1; vy = -(i16)(abil & AB_HIGH ? CFG->pJumpHi : CFG->pJump); if (water) vy >>= 1; air = 6; sfx(S_JUMP); }
      jbuf = 0; ride = 0;
    }
  }
  if (!lad && !cling) {
    if (vy < -24 && !(keys & K_A) && !wjl) vy = -24;
    vy += water ? 2 : CFG->pGrav;
    if (abil & AB_FLY && keys & K_A && fuel && vy > -20 && air) { vy -= CFG->pGrav + 5; if (vy < -28) vy = -28; if (CFG->fuel != 255) fuel--; }
    ac = water ? 14 : CFG->pFall;
    if (abil & AB_GLIDE && keys & K_A && vy > 0) ac = CFG->glide;
    if (vy > ac) vy = ac;
  }
  /* ---- vertical move ---- */
  if (vy < 0) {
    Y += vy; getbox(); if (air < 255) air++; ride = 0;
    if (Y < -128) { c = R->nb[2]; if (c != 255) { nextroom = c; nextx = px; nexty = 158; } else if (Y < -160) { Y = -160; vy = 0; } }
    top = py + CFG->hbY;
    if (Y > 0 && (sol(bl + 1, top) || sol(br - 1, top))) { Y = (i16)((top & 0xF8) + 8 - CFG->hbY) << 4; vy = 0; getbox(); }
  } else {
    Y += vy; getbox();
    if (Y >= 2560) { c = R->nb[3]; if (Y > 2700) { if (c != 255) { nextroom = c; nextx = px; nexty = 0; } else die(); } if (air < 255) air++; return; }
    f = floorat(py + 16, !lad);
    if (f) { Y = (i16)((u8)(py + 16) & 0xF8) - 16 << 4; }
    else {
      u8 y = py + 16;
      for (c = 0, a = act; c != nact; c++, a++) if (a->on == 1 && a->type >= E_MOVH && a->st != 1 && c != carry - 1 && (u8)(y - a->y) < 8 && (u8)(br - a->x) < 14 + br - bl) {
        f = 100; ride = c + 1; Y = ((i16)a->y - 16) << 4; break;
      }
    }
    getbox();
    if (f) {
      if (air > 8 && vy > 30) animt = 0;
      vy = 0; air = 0; jumps = 0; fuel = CFG->fuel; if (f != 100) ride = 0;
      if (lad && f >= SOLID && keys & K_DOWN) lad = 0;
      if (f == CRUMB) { u16 ad = cella(px + 8, py + 16); u8 k, z = 255; if (tat(px + 8, py + 16) == CRUMB) { for (k = 0; k != 3; k++) { if (crum[k].a == ad) break; if (!crum[k].a) z = k; } if (k == 3 && z != 255) { crum[z].a = ad; crum[z].t = 28; } } }
    } else { if (air < 255) air++; ride = 0; if (air < 6 && lad) air = 0; }
  }
  action();
  /* ---- pose ---- */
  if (shotcd && pose == 5) return;
  animt++;
  if (lad) pose = 4; else if (cling) pose = 4; else if (air > 3) pose = 3; else if (moving) { static const u8 wk[4] = { 1, 0, 2, 0 }; pose = wk[(animt >> 2) & 3]; } else pose = 0;
  if (lad && vy && animt & 8) dir = 1; else if (lad && vy) dir = 0;
}

/* ---------------- objects the player touches ---------------- */
static void gates(u8 type, u8 open) {
  const obj_t *o; u8 i;
  for (i = 0, o = O; i != nobj; i++, o++) if (o->type == type) {
    if (open) { if (!isgone(o->id)) { setgone(o->id); wipeobj(o); } }
    else if (isgone(o->id) && !(near8(px, o->cx << 3, 16) && near8(py, o->cy << 3, 16))) { gone[o->id >> 3] &= ~bitm[o->id & 7]; drawobj(o, 0); }
  }
}
static void clearstage(void) { done = 1; }
static void objects(void) {
  const obj_t *o; u8 i, x, y, pl = 0, c, tx = (px >> 3) - 3, ty = (py >> 3) - 3;
  for (i = nobj, o = O; i; i--, o++) {
    if (((u8)(o->cx - tx) > 6 || (u8)(o->cy - ty) > 6) && o->type != O_PLATE) continue;   /* far away: the usual case, decided fast */
    if (isgone(o->id) && o->type != O_SWITCH) continue;
    x = o->cx << 3; y = o->cy << 3;
    if (o->type == O_PLATE) {
      if ((near8(px, x, 12) && near8(py, y, 12)) || crateat(x + 8, y + 12, 255)) pl = 1;
      continue;
    }
    if (!near8(px, x, 12) || !near8(py, y, 14)) {
      if (o->type == O_LOCK && nkey && near8(px, x, 18) && near8(py, y, 17)) {
        const obj_t *q; u8 k; nkey--; hudd |= 4; sfx(S_DOOR); /* the pieces of a tall door open together */
        for (k = 0, q = O; k != nobj; k++, q++) if (q->type == O_LOCK && !isgone(q->id) && q->cx == o->cx && near8(q->cy, o->cy, 7)) { setgone(q->id); wipeobj(q); }
      }
      continue;
    }
    switch (o->type) {
      case O_GEM: if (gems) gems--; if (++ngem == 100) { ngem = 0; if (lives < 9) lives++; } addscore(o->p1); hudd |= 6; sfx(S_ITEM); goto take;
      case O_KEY: if (nkey < 9) nkey++; hudd |= 4; sfx(S_KEY); goto take;
      case O_HEART: if (energy >= CFG->energy) continue; energy += o->p1; if (energy > CFG->energy) energy = CFG->energy; hudd |= 1; sfx(S_POWER); goto take;
      case O_LIFE: if (lives < 9) lives++; hudd |= 4; sfx(S_POWER); goto take;
      case O_CHECK: if (cpr != room || cpx != x || cpy != y) { cpr = room; cpx = x; cpy = y; drawobj(o, 1); sfx(S_POWER); if (CFG->genre) { energy = CFG->energy; hudd |= 1; } } break;
      case O_SPRING: if (vy > 0 || !air) if ((u8)(py + 16) > (u8)(y + 4)) { vy = -(i16)(o->p1); air = 10; jumps = 0; lad = 0; wjl = 0; keys |= K_A; Y -= 32; sfx(S_JUMP); wjl = 12; } break;
      case O_EXIT: if (goalmet() && !air) clearstage(); break;
      case O_TELE: if (hit & K_UP && !air) { nextroom = o->p1; nextx = o->p2 << 3; nexty = o->p3 << 3; sfx(S_DOOR); return; } break;
      case O_SIGN: if (hit & K_UP && !air) { msgbox(o->p1, CFG->hudTop ? 6 : 4); return; } break;
      case O_SWITCH: if (hit & K_UP && !isgone(o->id)) { setgone(o->id); drawobj(o, 1); sfx(S_DOOR); gates(O_GATE, 1); } break;
      default: if (o->type >= O_ABIL) { abil |= (u16)1 << (o->type - O_ABIL); sfx(S_POWER); hudd |= 32; setgone(o->id); wipeobj(o); if (o->p1) msgbox(o->p1, CFG->hudTop ? 6 : 4); return; }
    }
    continue;
take: setgone(o->id); wipeobj(o);
    if (!gems && R->goal == 1) for (c = 0; c != nobj; c++) if (O[c].type == O_EXIT) drawobj(O + c, 1);
  }
  if (pl != plate) { plate = pl; sfx(S_DOOR); for (i = 0, o = O; i != nobj; i++, o++) if (o->type == O_PLATE) drawobj(o, pl); gates(O_GATE, pl); }
}

/* ---------------- drawing ---------------- */
static void spr(u8 x, u8 y, u8 pat, u8 col) {
  u8 *p; if (nspr >= 128) return;
  p = sat + nspr; *p++ = y + yscr - 1; *p++ = x; *p++ = pat << 2; *p = col; nspr += 4;
}
static void spr2(u8 x, u8 y, u8 pat, u8 c1, u8 c2) { spr(x, y, pat, c1); if (c2) spr(x, y, pat + 1, c2); }
/* ---------------- rooms ---------------- */
#define roomp(n) (((const room_t **)CFG->rooms)[n])
static void drawroom(void) {
  u8 i; const obj_t *o;
  cellat(0, hudy); vfill(FONT, 64);
  bgload(&R->bg, CFG->hudCol);
  for (i = 0, o = O; i != nobj; i++, o++) if (!isgone(o->id)) drawobj(o, o->type == O_CHECK && cpr == room && cpx == (u8)(o->cx << 3) && cpy == (u8)(o->cy << 3)); else if (o->type == O_SWITCH) drawobj(o, 1);
}
static void icons(void) { /* abilities you found, drawn with their own object tiles */
  u8 i, k, x = CFG->hudBig && CFG->energy > 1 ? 2 + (CFG->energy << 1) : 11; u16 have = abil & ~CFG->abil;
  hudd &= ~32;
  for (i = 0; i != 10 && x < 18; i++, have >>= 1) if (have & 1) { k = R->icon[i]; if (k != 255) { hpos(x, 0); vput(k); vput(k + 1); hpos(x, 1); vput(k + 2); vput(k + 3); x += 2; } }
}
static void enter(u8 n, u8 x, u8 y) {
  u8 i, k; const u8 *e; act_t *a; const obj_t *o;
  room = n; R = roomp(n); O = (const obj_t *)(R + 1); nobj = R->nobj; tsn = R->tsn;
  seen[n >> 3] |= bitm[n & 7];
  for (i = 0; i != 4; i++) {
    k = R->slot[i]; if (k == 255) { continue; }
    et[i] = (const ety_t *)CFG->etypes + k;
    { const far_t *g = &et[i]->gfx; k = SP_ENE + (i << 3); if (et[i]->flags & FL_BIG) sprfar(g, k, 16, 0); else { sprfar(g, k, 4, 0); sprfar(g, k + 4, 4, 1); } }
  }
  gems = 0; foes = 0; ncrate = 0; nact = R->nent; bossa = 0; plate = 0; carry = 0; ride = 0; pullt = 0; crum[0].a = crum[1].a = crum[2].a = 0;
  for (i = 0, o = O; i != nobj; i++, o++) if (o->type == O_GEM && !isgone(o->id)) gems++;
  for (i = 0; i != NSHOT; i++) sh[i].on = 0; for (i = 0; i != NEB; i++) eb[i].on = 0;
  e = (const u8 *)(O + nobj);
  for (i = 0, a = act; i != NACT; i++, a++) {
    a->on = 0; if (i >= R->nent) continue;
    a->type = e[0]; a->x = a->x0 = e[1]; a->y = a->y0 = e[2]; a->rng = e[3]; a->dir = e[4] & 1; a->id = e[5]; a->fx = a->fy = 0; a->vx = a->vy = 0; a->st = a->t = a->flash = 0; a->on = 1;
    if (isgone(a->id)) a->on = 0;
    if (a->on && a->type < E_MOVH) {
      a->slot = a->type; a->hp = et[a->slot]->hp; a->vx = a->dir ? -(i8)et[a->slot]->spd : et[a->slot]->spd; a->type = 0; a->cd = (i << 4) + 30; foes++;
      if (et[a->slot]->pat >= P_BOSS) bossa = i + 1;
    } else if (a->type < E_HEAVY) { a->vx = e[4]; } else ncrate = 1;
    e += 6;
  }
  X = (i16)x << 4; Y = (i16)y << 4; getbox(); lad = 0; nextroom = 255; hudd = 63; dead = 0;
  drawroom();
  music(bossa && CFG->musBoss != 255 ? CFG->musBoss : R->mus);
}

static void shots(void) {
  u8 i, k; shot_t *b; act_t *a;
  for (i = 0, b = sh; i != NSHOT; i++, b++) if (b->on) {
    b->on--; if (!stepshot(b) || hitwall(b->x + 8, b->y + 4)) { b->on = 0; continue; }
    for (k = 0, a = act; k != nact; k++, a++) if (a->on == 1 && a->type < E_MOVH) {
      u8 w = et[a->slot]->flags & FL_BIG ? 32 : 16;
      if ((u8)(b->x + 8 - a->x) < w && (u8)(b->y + 5 - a->y) < w) { hurtact(k, 1); b->on = 0; break; }
    }
  }
  for (i = 0, b = eb; i != NEB; i++, b++) if (b->on) {
    if (!stepshot(b) || sol(b->x + 4, b->y + 4)) { b->on = 0; continue; }
    if ((u8)(b->x + 5 - bl) < br - bl + 3 && (u8)(b->y + 3 - py) < 16) { b->on = 0; hurt(1); }
  }
}
static void drawact(void) {
  const ety_t *e; u8 p, c; const u8 *mc = CFG->mc;
  if (A->on == 2) { spr(A->x, A->y, SP_MISC + 7, A->t & 2 ? mc[6] : 15); return; }
  if (A->type >= E_HEAVY) { c = A->type == E_LIGHT; spr2(A->x, A->y, SP_MISC + 3 + (c << 1), mc[2 + (c << 1)], mc[3 + (c << 1)]); return; }
  if (A->type >= E_MOVH) { spr(A->x, A->y, SP_MISC + 2, mc[7]); return; }
  if (A->flash && A->flash & 2) return;
  e = et[A->slot]; p = SP_ENE + (A->slot << 3); c = (ticks >> 3) + A->slot & 1;
  if (e->flags & FL_BIG) { p += c << 3; spr2(A->x, A->y, p, e->c1, e->c2); spr2(A->x + 16, A->y, p + 2, e->c1, e->c2); spr2(A->x, A->y + 16, p + 4, e->c1, e->c2); spr2(A->x + 16, A->y + 16, p + 6, e->c1, e->c2); return; }
  p += (A->dir << 2) + (c << 1); spr2(A->x, A->y, p, e->c1, e->c2);
}
u8 still;   /* 1 = only draw, nothing moves (first picture of a room) */
static void actors(void) {
  u8 i, n; act_t *a; static u8 first;
  nspr = 8; if (++first >= nact) first = 0;
  /* a different order every frame: when more than four sprites share a line they flicker instead of vanishing */
  for (n = nact, i = first; n; n--, i++) {
    if (i >= nact) i = 0;
    a = act + i;
    if (!a->on) continue;
    cur = *a;
    if (still) goto draw;
    if (A->on == 2) { if (!--A->t) A->on = 0; goto save; }
    if (A->flash) A->flash--;
    if (A->type >= E_HEAVY) { crate(i); goto save; }
    if (A->type >= E_MOVH) {
      u8 o;
      if (A->type == E_MOVH) { o = A->x; movex(); if (ride == i + 1) { X += (i16)(i8)(A->x - o) << 4; getbox(); } if (A->vx > 0 ? A->x >= A->rng : A->x <= A->x0) A->vx = -A->vx; }
      else { o = A->y; A->vy = A->vx; movey(); if (ride == i + 1) { Y += (i16)(i8)(A->y - o) << 4; getbox(); } if (A->vx > 0 ? A->y >= A->rng : A->y <= A->y0) A->vx = -A->vx; }
      goto save;
    }
    enemy(); *a = cur;
    if (dead || A->on != 1) goto draw;
    { const ety_t *e = et[A->slot]; u8 big = e->flags & FL_BIG, w = big ? 26 : 11;
      if ((u8)(br - 1 - A->x) < w + (u8)(br - bl) && (u8)(py + 14 - A->y) < w + 13) {
        if (e->flags & FL_STOMP && vy > 0 && (u8)(py + 16) < (u8)(A->y + 10)) { vy = keys & K_A ? -64 : -44; air = 8; jumps = 0; a->flash = 0; hurtact(i, 1); }
        else hurt(e->dmg);
      }
    }
    goto draw;
save: *a = cur;
draw: if (a->on) drawact();
  }
}
/* player and shots; the first two entries of the table are kept for the player */
static void drawall(void) {
  u8 i;
  if (still) actors();
  if (nspr < 8) nspr = 8;
  i = nspr; nspr = 0;
  if (!(inv & 2) || dead) spr2(px, py, (dir ? 12 : 0) + (pose << 1), CFG->plC1, CFG->plC2);
  while (nspr < 8) { sat[nspr] = 200; nspr += 4; }
  nspr = i;
  for (i = 0; i != NSHOT; i++) if (sh[i].on) spr(sh[i].x, sh[i].y, SP_MISC, CFG->mc[0]);
  for (i = 0; i != NEB; i++) if (eb[i].on) spr(eb[i].x, eb[i].y, SP_MISC + 1, CFG->mc[1]);
  if (nspr < 128) sat[nspr] = 208;
}
static void pausegame(void) {
  u8 i;
  sfx(S_START); hidespr();
  if (CFG->pause) { transout(); showscreen((const bg_t *)CFG->pause); wait1(); scr_on(); }
  else {
    savenames(0);
    if (CFG->genre) { /* map of the rooms already visited */
      cls(); center(2, T_PAUSE);
      for (i = 0; i != CFG->nRooms; i++) if (seen[i >> 3] & bitm[i & 7]) { const room_t *r = roomp(i); cellat(r->gx + 8, r->gy + 5); vput(FONT + (i == room ? 60 : 62)); }
    } else { for (i = 9; i != 12; i++) { cellat(8, i); vfill(FONT, 16); } center(10, T_PAUSE); }
  }
  do wait1(); while (!(hit & (K_PAUSE | K_A)));
  if (CFG->pause) { transout(); curts = 254; drawroom(); hudd = 63; icons(); hud(); wait1(); scr_on(); } else savenames(1);
  sfx(S_START); hit = 0;
}

/* returns 0 = life lost, 1 = stage cleared */
static u8 play(void) {
  u8 i;
  for (;;) {
    wait1();
    if (hudd) { if (hudd & 32) icons(); hud(); }
    if (hit & K_PAUSE && !dead) pausegame();
    player();
    if (dead == 1) return 0;
    if (!dead && (frame & 1 || hit)) objects();
    actors(); shots();
    for (i = 0; i != 3; i++) if (crum[i].a && !--crum[i].t) { setcell(crum[i].a, 0); crum[i].a = 0; }
    if (R->time && !dead) if (++tfr == 60) { tfr = 0; if (!--tsec) die(); hudd |= 8; if (tsec < 10) sfx(S_ITEM); }
    if (R->goal >= 3 && goalmet()) done = 1;
    if (goalmet() && (R->goal == 2 || R->goal == 0) && !plate && (frame & 31) == 0) for (i = 0; i != nobj; i++) if (O[i].type == O_EXIT) drawobj(O + i, 1);
    bganim(); drawall();
    if (done) { for (i = 0; i != 20; i++) { wait1(); } return 1; }
    if (nextroom != 255) { i = nextroom; wait1(); hidespr(); scr_off(); enter(i, nextx, nexty); wait1(); if (hudd & 32) icons(); hud(); still = 1; drawall(); still = 0; scr_on(); }
  }
}
static void begin(u8 r, u8 x, u8 y) { /* enter a room from black */
  enter(r, x, y); vx = vy = 0; dir = 0; air = 0; inv = 40; wjl = 0; lad = 0; jumps = 0; pose = 0; done = 0; shotcd = 0; fuel = CFG->fuel;
  tsec = R->time; tfr = 0; energy = CFG->energy;
  icons(); hud(); transin(); still = 1; drawall(); still = 0;
}

void game(void) {
  u8 i, r; const room_t *q;
  bgbanks = 3; sprfar(&CFG->plGfx, 0, 12, 0); sprfar(&CFG->plGfx, 12, 12, 1);
  sprfar(&CFG->misc, SP_MISC, 8, 0);
  hudy = CFG->hudTop ? 0 : 22; yoff = CFG->hudTop ? 64 : 0; yscr = CFG->hudTop ? 16 : 0;
  lives = CFG->lives; conts = CFG->contN; abil = CFG->abil; nkey = ngem = 0; energy = CFG->energy; stage = CFG->boot == 2 ? CFG->bootArg : CFG->start; curts = 254;
newstage:
  for (i = 0; i != 32; i++) { gone[i] = 0; if (!CFG->genre || stage == CFG->start) seen[i] = 0; }
  if (!CFG->genre) nkey = 0;
  q = roomp(stage); cpr = stage; cpx = q->sx; cpy = q->sy;
  if (!CFG->genre) { /* STAGE N card */
    i = q->name; cls(); loadfont(7, CFG->txtCol); curts = 254;
    r = text(12, 10, T_STAGE); cellat(13 + r, 10); dig2(stage + 1); center(12, i); wait1(); scr_on(); waitn(70); transout();
  }
  for (;;) {
    begin(cpr, cpx, cpy);
    if (play()) break;
    if (lives) lives--;
    if (!lives) {
      if (!conts) { endscreen((const bg_t *)CFG->over, T_OVER, CFG->musOver, 1); return; }
      endscreen((const bg_t *)CFG->over, T_OVER, CFG->musOver, 1);
      if (conts != 255) conts--;
      cls(); loadfont(7, CFG->txtCol); center(11, T_CONT); wait1(); scr_on(); i = 0;
      for (r = 0; r != 255; r++) { waitn(2); if (hit & (K_A | K_B)) { i = 1; break; } if (hit & K_PAUSE) break; }
      transout(); if (!i) return;
      lives = CFG->lives; score[0] = score[1] = score[2] = 0; curts = 254;
    } else transout();
  }
  sfx(S_CLEAR); music(255); waitn(60);
  if (!CFG->genre && stage + 1 != CFG->nRooms && CFG->boot != 2) {
    if (tsec) { while (tsec) { tsec--; addscore(1); } }
    transout(); stage++; goto newstage;
  }
  endscreen((const bg_t *)CFG->win, T_WIN, CFG->musWin, 1);
}
