typedef unsigned char u8; typedef signed char i8; typedef unsigned int u16; typedef int i16;
#include "cfg.h"
/* VRAM map (Graphics II) */
#define V_PAT 0x0000
#define V_NAME 0x1800
#define V_SAT 0x1B00
#define V_SAVE 0x1C00
#define V_COL 0x2000
#define V_SPR 0x3800
#define WR 0x4000
#define FONT 192
/* input bits */
#define K_UP 1
#define K_RIGHT 2
#define K_DOWN 4
#define K_LEFT 8
#define K_A 0x40   /* left fire button */
#define K_B 0x80   /* right fire button */
#define K_PAUSE 0x20
/* crt0.s */
extern void vaddr(u16 a); extern void vreg(u8 r, u8 v); extern void vwrite(const u8 *s, u16 n); extern volatile u8 idle;
extern void vread(u8 *d, u8 n); extern void vfill(u8 v, u16 n); extern void vput(u8 v); extern u8 vpeek(u16 a); extern void psg(u8 v);
extern void setbank(u8 b); extern void rawbank(u8 b); extern u8 joyraw(u8 p); extern void joymode(void); extern void padmode(void); extern u8 rev(u8 v);
extern u8 tat(u8 x, u8 y); extern u8 sol(u8 x, u8 y);
extern volatile u8 vstat; extern u8 curbank, bankbase, yscr, attrn, attrb; extern const u8 *attr;
/* a background: a room, a scene, a table or a full screen. ts 255 = bitmap with its own patterns (gfx) */
typedef struct { u8 ts; far_t gfx, map, attr; u8 attrn, nfr, spd; far_t anim; } bg_t;
/* lib.c */
extern volatile u8 ticks; extern u8 keys, hit, pad, padhit, frame; extern u16 seed;
extern u8 sat[128], nspr, buf[32];
extern u8 score[3], hiscore[3], num[6];
const u8 *far(const far_t *f); u8 txtch(u8 id, u16 i);
extern const u8 *tatp;   /* entry of the behaviour table used by the last tat() */
const u8 *lz(const u8 *s, u16 d);
void wait1(void); void waitn(u8 n); void readkeys(void);
void scr_on(void); void scr_off(void);
void cls(void); void hidespr(void);
u8 text(u8 x, u8 y, u8 id); void center(u8 y, u8 id); const u8 *textp(u8 id);
void putnum(const u8 *bcd, u8 n);
void addscore(u8 tens);
void loadfont(u8 bankmask, u8 col); void cellat(u8 x, u8 y); void msgbox(u8 id, u8 y);
extern u8 curts, bgbanks;
void bgload(const bg_t *b, u8 col); void bganim(void); void bgstop(void);
void showscreen(const bg_t *f);
u8 screens_title(void); void intro(void); void endscreen(const bg_t *f, u8 deftext, u8 mus, u8 pts);
void transout(void); void transin(void);
void sprfar(const far_t *f, u8 pat, u8 n, u8 flip);
void savenames(u8 back);
u8 rnd(void); u8 anykey(void);
/* sound.c */
void snd_init(void); void snd_tick(void); void music(u8 n); void sfx(u8 n);
extern u8 m_cur, m_ord, m_row;
/* game */
void game(void);
/* fixed text ids */
enum { T_TITLE, T_START, T_STAGE, T_OVER, T_WIN, T_PAUSE, T_PAUSE2, T_RECORD, T_POINTS, T_CLEAR, T_CONT, T_TIME, T_BOSS, T_NOTHING, T_NOTSPECIAL, T_USE, T_WITH, T_BALL, T_TILT, T_SAVED, T_LAUNCH, T_EXTRA, T_USER };
/* sound effect ids */
enum { S_JUMP, S_SHOT, S_HIT, S_DIE, S_ITEM, S_KEY, S_POWER, S_DOOR, S_THROW, S_HURT, S_CLEAR, S_START, S_BLIP, S_BUMP, S_FLIP, S_TARGET, S_LAUNCH, S_DRAIN, S_BONUS };
