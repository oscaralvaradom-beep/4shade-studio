#ifndef ENG_H
#define ENG_H
#include <gb/gb.h>
#include <stdint.h>
#include <rand.h>
extern uint8_t HD[128];
#define B1 ((const uint8_t*)0x4000)
#define SD ((const uint8_t*)0x4000)
#define D HD
#define SETBANK(b) SWITCH_ROM(b)
#define H_NSTAGES 49
#define H_TITLE   6
#define H_BGP     22
#define H_OBP0    23
#define H_OBP1    24
#define H_PSPEED  25
#define H_LIVES   26
#define H_FIRE    27
#define H_SHOT    28
#define H_SCROLL  29
#define H_EBSPEED 30
#define H_MAPH    31
#define H_NWAVES  32
#define H_BOSS    33
#define H_BOSSHP  34
#define H_BOSSPAT 35
#define H_BOSSSHOT 36
#define H_TITLEROW 37
#define H_SOUND   38
#define H_BOSSPTS 39
#define H_SPLASH  40
#define H_SPLASHT 41
#define H_DIR     42
#define H_STORYN  43
#define H_GOCUST  44
#define H_PAUSECUST 45
#define H_WINCUST 46
#define H_SAVE    47
#define H_SCOREROW 48
#define H_ETYPES  64
#define SPR_TILES (B1+0x0080)
#define BG_TILES  (B1+0x0880)
#define MAP       (SD+0x0020)
#define WAVES     (SD+0x1420)
#define TITLEMAP  (B1+0x2E80)
#define SPLASHMAP (B1+0x3000)
#define GOMAP     (B1+0x3180)
#define PAUSEMAP  (B1+0x3300)
#define WINMAP    (B1+0x3480)
#define STORYMAP  (B1+0x3600)
#define SPR_TILES_H (B1+0x3400)
// battery save RAM
#define SRAM ((uint8_t*)0xA000)

#define FONT0 128

#define PRESSED(k) ((joy & (k)) && !(ojoy & (k)))
extern uint8_t frame, joy, ojoy, stage, nstages, lives, loop, txt[20];
extern uint16_t score, hiscore;
#define H_HUDPOS 96   /* 0 bottom, 1 top, 2 right column */
#define H_HUDCOL 97   /* text tone | background tone << 2 */
#define H_HUDLIV 98   /* 0 number, 1 hearts */
#define H_ENERGY 99   /* 0 = one hit kills, else hits per life */
#define H_BOSSBAR 100 /* 0 digit, 1 bar */
#define H_TRANS 101   /* scene transition: 0 white, 1 black, 2 cut, 3 curtain, 4 wipe, 5 flash */
#define H_TRSPD 102   /* frames per transition step */
#define H_BCAD 103    /* boss: frames/4 between volleys (0 = classic) */
#define H_BBURST 104  /* boss: n-1 | fan<<3 | gap<<4 */
#define T_HEARTH (FONT0 + 42)
extern uint8_t boss_on, boss_hp, energy, emax, hud_top;
void draw_hud(void) BANKED;
void load_font_col(uint8_t f, uint8_t b) BANKED;
void hud_win(void) BANKED;
uint8_t chr2tile(uint8_t c);
void put_text_bkg(uint8_t x, uint8_t y, const char *s);
void put_text_center(uint8_t y, const char *s);
void num6(uint16_t v, uint8_t *dst);
void clear_bkg(void);
void hide_sprites_from(uint8_t s);
void update_joy(void);
// screens.c (ROM bank 1, next to the screen maps it shows)
void wait_start(void) BANKED;
void fadepal(uint8_t k) BANKED;
void fade_in(void) BANKED;
void fade_out(void) BANKED;
void screen_prep(void) BANKED;
void scr_off(void) BANKED;
void scr_on(void) BANKED;
extern uint8_t shown;
extern uint8_t demo;
uint8_t autopilot(void) BANKED;
extern uint8_t latmid, fwdmax, px, py, e_st[], pdead;
extern uint16_t boss_x, e_x[], e_y[], eb_x[], eb_y[];
extern uint8_t lfx_a[480], lfx_b[480];
extern uint8_t lfx, lfx_swap, *lF, *lB;
#define H_TITLEFX 105
#define H_SPLASHFX 106
#define H_LOGOTOP 107
#define H_LOGOBOT 108
#define H_MBANK 112   /* ROM bank holding the sound driver + songs (0 = no sound driver) */
#define H_MTITLE 113  /* song+1 per scene, 0 = silence */
#define H_MBOSS 114
#define H_MOVER 115
#define H_MWIN 116
#define H_SNDTEST 117 /* editor preview: song+1, or 0x80|sfx */
#define H_MSTAGE 118
#define H_HEART 119   /* 1 = custom heart tile at B1+0x3BC0 */
#define H_SCRCOL 111  /* 0x80 | fg | bg<<2: text colour on screens */
extern uint8_t ly_src[4][64], tiles_own;
#define H_TROWST 121   /* row of PULSA START (18 = hidden) */
#define H_TROWMENU 122 /* row of CONTINUAR (NUEVA PARTIDA below) */
#define H_TROWREC 123  /* row of RECORD (18 = hidden) */
#define H_TSTFIX 124   /* 1 = PULSA START does not blink */
#define H_PDIM 125     /* pause overlay: 0 none 1 darker 2 lighter 3 much darker */
#define H_PCOL 126     /* pause overlay text shade */
#define H_PROW 127     /* pause overlay first text row */
void pause_game(void) BANKED;
void put_text_win_center(const char *s);
uint8_t chr2tile(uint8_t c);
#define H_NEXTLV 5     /* bit0 keep energy between stages; bits1-2 lives: 0 keep 1 refill 2 +1 */
#define H_FIREMODE 120 /* 0 hold = autofire, 1 one shot per press */
void sfx(uint8_t k);
void music(uint8_t s);
#define H_DEMO 109     /* 0 off, else seconds idle on the title before the demo */
#define H_DEMOST 110   /* stage shown in the demo */
extern uint8_t hz, ly_n, ly_t[4], ly_s[4], ly_f[4], ly_d[4], ly_oa[4], ly_oc[4], ly_rr; extern uint16_t ly_scr;
void ly_tick(void) BANKED;
void ly_restore(void) BANKED;
#define T_SOLID (FONT0 + 52)
void score_line(uint8_t row) BANKED;
void map_screen(const uint8_t *m, uint8_t showscore) BANKED;
uint8_t story(void) BANKED;
uint8_t save_ok(void) BANKED;
void save_write(uint8_t has) BANKED;
void save_load_hi(void) BANKED;
uint8_t save_has(void) BANKED;
void save_resume(void) BANKED;
void text_screen(const char *a, const char *b, uint8_t showscore) BANKED;
void splash(void) BANKED;
uint8_t title(void) BANKED;
void load_font(void) BANKED;
#endif
