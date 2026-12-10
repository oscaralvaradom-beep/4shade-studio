#pragma bank 1
// Title, splash, story, end screens and battery saves: live in ROM bank 1 beside the screen maps.
#include <string.h>
#include "eng.h"
#include "font_tiles.h"
#define TXT(k) ((const char *)(B1 + 0x3C00 + (uint16_t)(k) * 20))
// bar segments (1bpp rows): full, half, empty
const uint8_t barm[24] = { 0x00,0x7E,0x7E,0x7E,0x7E,0x7E,0x7E,0x00, 0x00,0x7E,0x72,0x72,0x72,0x72,0x7E,0x00, 0x00,0x7E,0x42,0x42,0x42,0x42,0x7E,0x00 };
void load_font_col(uint8_t f, uint8_t b) BANKED { // font + bar tiles in tone f on tone b
    uint8_t i, j, m, buf[16];
    for (i = 0; i < NFONT + 3; i++) {
        for (j = 0; j < 8; j++) {
            m = i < NFONT ? font_tiles[(uint16_t)i * 16 + j * 2] : barm[(i - NFONT) * 8 + j];
            buf[j * 2] = ((f & 1) ? m : 0) | ((b & 1) ? (uint8_t)~m : 0);
            buf[j * 2 + 1] = ((f & 2) ? m : 0) | ((b & 2) ? (uint8_t)~m : 0);
        }
        set_sprite_data(FONT0 + i, 1, buf);
    }
    for (j = 0; j < 16; j++) buf[j] = 0xFF;
    set_sprite_data(T_SOLID, 1, buf);
    if (D[H_HEART]) set_sprite_data(T_HEARTH, 1, B1 + 0x3BC0); // custom heart drawn in the editor
}
void load_font(void) BANKED { if (tiles_own) { set_data((uint8_t *)0x9000, BG_TILES, 2048); tiles_own = 0; } uint8_t v = D[H_SCRCOL]; if (v & 0x80) load_font_col(v & 3, (v >> 2) & 3); else load_font_col(3, 0); }
#define T_BAR (FONT0 + NFONT)
static void bar(uint8_t *dst, uint8_t w, uint8_t v, uint8_t mx) {
    uint8_t i, f; if (!mx) mx = 1;
    f = (uint8_t)(((uint16_t)v * (w << 1) + mx - 1) / mx);
    for (i = 0; i < w; i++, f = f > 2 ? f - 2 : 0) dst[i] = T_BAR + (f >= 2 ? 0 : f == 1 ? 1 : 2);
}
static uint8_t dig(uint8_t v) { return FONT0 + 1 + (v > 9 ? 9 : v); }
static void player_part(uint8_t *dst, uint8_t w) {
    uint8_t i, L = lives + 1, hs = D[H_HUDLIV];
    if (!emax) {
        if (hs) { for (i = 0; i < L && i < w; i++) dst[i] = T_HEARTH; }
        else { dst[0] = T_HEARTH; dst[1] = chr2tile('x'); dst[2] = dig(L); }
    } else {
        dst[0] = T_HEARTH; dst[1] = dig(L);
        if (hs) { for (i = 0; i < energy && i + 2 < w; i++) dst[2 + i] = chr2tile('+'); }
        else bar(dst + 2, w - 2, energy, emax);
    }
}
static void boss_part(uint8_t *dst, uint8_t w) {
    if (!boss_on) return;
    dst[0] = chr2tile(TXT(12)[0] ? TXT(12)[0] : 'B');
    if (D[H_BOSSBAR]) bar(dst + 1, w - 1, boss_hp, D[H_BOSSHP]);
    else if (w >= 6) { dst[1] = chr2tile('E'); dst[2] = chr2tile('F'); dst[3] = chr2tile('E'); dst[4] = dig(boss_hp >> 4); }
    else dst[1] = dig(boss_hp >> 4);
}
uint8_t hudbuf[72];
void hud_win(void) BANKED {
    uint8_t p = D[H_HUDPOS];
    if (p == 2) { WX_REG = 135; WY_REG = 0; } else { WX_REG = 7; WY_REG = p == 1 ? 0 : 136; }
}
void draw_hud(void) BANKED {
    uint8_t i, t[6];
    if (D[H_HUDPOS] == 2) { // right column, 4 tiles wide
        for (i = 0; i < 72; i++) hudbuf[i] = FONT0;
        hudbuf[0] = chr2tile('P'); hudbuf[1] = chr2tile('T'); hudbuf[2] = chr2tile('S');
        num6(score, t); for (i = 0; i < 3; i++) { hudbuf[4 + i] = t[i]; hudbuf[8 + i] = t[3 + i]; }
        player_part(hudbuf + 16, 4);
        boss_part(hudbuf + 36, 4);
        if (demo) { hudbuf[36] = chr2tile('D'); hudbuf[37] = chr2tile('E'); hudbuf[38] = chr2tile('M'); hudbuf[39] = chr2tile('O'); }
        set_win_tiles(0, 0, 4, 18, hudbuf);
        return;
    }
    for (i = 0; i < 20; i++) txt[i] = FONT0;
    num6(score, txt);
    boss_part(txt + 7, 6);
    if (demo) { txt[7] = chr2tile('D'); txt[8] = chr2tile('E'); txt[9] = chr2tile('M'); txt[10] = chr2tile('O'); txt[11] = FONT0; txt[12] = FONT0; }
    player_part(txt + 14, 6);
    set_win_tiles(0, 0, 20, 1, txt);
}
void wait_start(void) BANKED {
    while (1) { vsync(); update_joy(); if (PRESSED(J_START) || PRESSED(J_A)) break; }
}

static void allpal(uint8_t v); static void fullpal(void); static uint8_t shade(uint8_t p, uint8_t k, uint8_t m);
// ---- logo effects: 1 drop, 2 drop + bounce, 3 blinds, 4 wave, 5 flash, 6 pulse
static const int8_t wsin[32] = { 0,1,1,2,2,2,3,3,3,3,3,2,2,2,1,1,0,-1,-1,-2,-2,-2,-3,-3,-3,-3,-3,-2,-2,-2,-1,-1 };
static uint8_t lfx_fx, lfx_y0, lfx_y1, lfx_t;
static void lfx_stop(void) { lfx_swap = 0; if (lfx) { lfx = 0; STAT_REG = 0x40; LYC_REG = 200; SCX_REG = 0; SCY_REG = 0; } if (lfx_fx >= 5) fullpal(); lfx_fx = 0; }
static void lfx_frame(void) {
    uint8_t l, t = lfx_t, y0 = lfx_y0, y1 = lfx_y1, fx = lfx_fx, dd = 0, mm, x, pm = 0, rs = 0;
    uint8_t *X = lB; // x at +0, y at +160, next-change line at +320
    if (fx == 5) { uint8_t p = t & 127; if (p < 4 || (p >= 8 && p < 12)) allpal(0); else fullpal(); }
    else if (fx == 6) { uint8_t p = t & 63; BGP_REG = p < 24 ? shade(D[H_BGP], p < 8 ? 2 : p < 16 ? 1 : 2, 0) : D[H_BGP]; }
    if (fx > 4 || !fx) return;
    if (fx == 1 || fx == 2) { // drop: band starts above its place (dd lines up)
        if (t < 32) { uint8_t h0 = y1 > 104 ? 104 : y1; dd = h0 - (uint8_t)(((uint16_t)h0 * t * t) >> 10); }
        else if (fx == 2) { uint8_t b = t - 32; if (b < 16) dd = (b * (16 - b)) / 5; else if (b < 24) { b -= 16; dd = (b * (8 - b)) >> 2; } }
    }
    for (l = 0; l < 144; l++, X++) {
        x = 0; mm = 0;
        if (fx == 4) { if (l >= y0 && l < y1) x = (uint8_t)wsin[(l + t) & 31]; }
        else if (fx == 3) { if (l >= y0 && l < y1 && l >= y0 + (t << 1)) mm = 1; }
        else if (l < y1 && dd) { uint8_t m2 = l + dd; if (m2 >= y0 && m2 < y1) { X[160] = dd; *X = 0; continue; } if (l >= y0) mm = 1; }
        *X = x; if (mm && !pm) rs = l; X[160] = mm ? (uint8_t)(144 - rs) : 0; // mm: blank map rows 18-31
        pm = mm;
    }
    *X = 0; X[160] = 0;
    { uint8_t n = 200; for (l = 144; l; l--, X--) { X[320] = n; if (*X != X[-1] || X[160] != X[159]) n = l; } X[320] = n; lB[464] = 200; }
    lfx_swap = 1; // ready: vblank shows it
}
static void lfx_start(uint8_t fx, uint8_t y0, uint8_t y1) {
    lF = lfx_a; lB = lfx_b; lfx_swap = 0; lF[320] = 200;
    lfx_fx = fx; lfx_y0 = y0; lfx_y1 = y1; lfx_t = 0;
    if (!fx) return;
    lfx_frame();
    if (fx <= 4) { CRITICAL { lfx = 1; STAT_REG = 0x40; } }
}
static void lfx_tick(void) { if (!lfx_fx) return; lfx_t++; if (lfx_t == 0) lfx_t = 128; if (lfx_fx == 4 || lfx_fx >= 5 || lfx_t < 90) lfx_frame(); }
// ---- scene transitions (H_TRANS): 0 fade to white, 1 fade to black, 2 cut, 3 curtain, 4 side wipe, 5 flash
uint8_t shown;
static void wt(uint8_t n) { while (n--) vsync(); }
static uint8_t trspd(void) { uint8_t v = D[H_TRSPD]; return v ? v : 5; }
static void allpal(uint8_t v) { BGP_REG = v; OBP0_REG = v; OBP1_REG = v; }
static void fullpal(void) { BGP_REG = D[H_BGP]; OBP0_REG = D[H_OBP0]; OBP1_REG = D[H_OBP1]; }
static void cover(void) { fill_win_rect(0, 0, 20, 18, T_SOLID); }
static uint8_t shade(uint8_t p, uint8_t k, uint8_t m) {
    uint8_t o = 0, i, c, d = 3 - k;
    for (i = 0; i < 8; i += 2) { c = (p >> i) & 3; if (m) c = c + d > 3 ? 3 : c + d; else c = c > d ? c - d : 0; o |= c << i; }
    return o;
}
void fadepal(uint8_t k) BANKED { // k 0..3 : 0 = hidden, 3 = full palette
    uint8_t m = D[H_TRANS];
    if (m < 2) { BGP_REG = shade(D[H_BGP], k, m); OBP0_REG = shade(D[H_OBP0], k, m); OBP1_REG = shade(D[H_OBP1], k, m); return; }
    if (k == 0 && (m == 3 || m == 4)) { HIDE_SPRITES; cover(); WX_REG = 7; WY_REG = 0; SHOW_WIN; }
    if (k == 0 && m == 5) { allpal(0); return; }
    fullpal();
}
void fade_in(void) BANKED {
    uint8_t m = D[H_TRANS], k, t = trspd();
    shown = 1;
    if (m == 3 || m == 4) { for (k = 1; k <= 18; k++) { wt(1 + (t >> 2)); if (m == 3) WY_REG = k << 3; else WX_REG = 7 + k * 9; } HIDE_WIN; WX_REG = 7; WY_REG = 0; }
    else if (m == 5) { for (k = 0; k < 2; k++) { fullpal(); wt(t); allpal(0); wt(t >> 1); } }
    else if (m < 2) for (k = 0; k <= 3; k++) { fadepal(k); wt(t); }
    fullpal(); SHOW_SPRITES;
}
void fade_out(void) BANKED {
    uint8_t m = D[H_TRANS], k, t = trspd();
    shown = 0;
    if (m == 3 || m == 4) {
        HIDE_SPRITES; cover(); LYC_REG = 200;
        if (m == 3) { WX_REG = 7; WY_REG = 144; } else { WX_REG = 167; WY_REG = 0; }
        SHOW_WIN;
        for (k = 17; k != 255; k--) { wt(1 + (t >> 2)); if (m == 3) WY_REG = k << 3; else WX_REG = 7 + k * 9; }
        allpal(0xFF);
    }
    else if (m == 5) { for (k = 0; k < 3; k++) { allpal(0); wt(t >> 1); fullpal(); wt(t >> 1); } allpal(0); wt(t); }
    else if (m < 2) for (k = 3; k > 0; k--) { fadepal(k - 1); wt(t); }
}
void scr_off(void) BANKED { // leave the current scene
    uint8_t m = D[H_TRANS];
    lfx_stop();
    if (shown) fade_out();
    if ((m == 1 || m == 3 || m == 4) && (LCDC_REG & LCDCF_ON)) { allpal(0xFF); hide_sprites_from(0); vsync(); } // dark: keep the LCD on (it shows white when off)
    else DISPLAY_OFF;
}
void scr_on(void) BANKED { fadepal(0); DISPLAY_ON; vsync(); fade_in(); }
void screen_prep(void) BANKED { scr_off(); load_font(); hide_sprites_from(0); HIDE_WIN; SCX_REG = 0; SCY_REG = 0; clear_bkg(); }
void score_line(uint8_t row) BANKED { uint8_t t[6]; if (row >= 18) return; put_text_bkg(4, row, TXT(4)); num6(score, t); set_bkg_tiles(11, row, 6, 1, t); }
void map_screen(const uint8_t *m, uint8_t showscore) BANKED {
    SETBANK(1);
    screen_prep(); set_bkg_tiles(0, 0, 20, 18, m);
    if (showscore) score_line(D[H_SCOREROW]);
    scr_on(); wait_start();
}
uint8_t story(void) BANKED { // returns after all pages (START skips)
    uint8_t i, n = D[H_STORYN];
    SETBANK(1);
    for (i = 0; i < n && i < 4; i++) {
        screen_prep(); set_bkg_tiles(0, 0, 20, 18, STORYMAP + (uint16_t)i * 360);
        scr_on();
        while (1) { vsync(); update_joy(); if (PRESSED(J_A) || PRESSED(J_B)) break; if (PRESSED(J_START)) return 1; }
    }
    return 0;
}
// ---- save RAM: 'G','S', hi lo/hi, has, loop, lives, score lo/hi
uint8_t save_ok(void) BANKED { return D[H_SAVE] && SRAM[0] == 'G' && SRAM[1] == 'S'; }
void save_write(uint8_t has) BANKED {
    if (!D[H_SAVE]) return;
    ENABLE_RAM;
    SRAM[0] = 'G'; SRAM[1] = 'S'; SRAM[2] = (uint8_t)hiscore; SRAM[3] = hiscore >> 8;
    if (D[H_SAVE] == 2 && has != 255) { SRAM[4] = has; SRAM[5] = loop; SRAM[6] = lives; SRAM[7] = (uint8_t)score; SRAM[8] = score >> 8; SRAM[9] = stage; }
    DISABLE_RAM;
}
void save_load_hi(void) BANKED {
    if (!D[H_SAVE]) return;
    ENABLE_RAM;
    if (save_ok()) hiscore = SRAM[2] | ((uint16_t)SRAM[3] << 8); else { SRAM[0] = 'G'; SRAM[1] = 'S'; SRAM[2] = 0; SRAM[3] = 0; SRAM[4] = 0; }
    DISABLE_RAM;
}
uint8_t save_has(void) BANKED { uint8_t r; if (D[H_SAVE] != 2) return 0; ENABLE_RAM; r = save_ok() && SRAM[4] == 1; DISABLE_RAM; return r; }
void save_resume(void) BANKED { ENABLE_RAM; loop = SRAM[5]; lives = SRAM[6]; score = SRAM[7] | ((uint16_t)SRAM[8] << 8); stage = SRAM[9]; if (stage >= nstages) stage = 0; DISABLE_RAM; }

void text_screen(const char *a, const char *b, uint8_t showscore) BANKED {
    if ((uint16_t)a < 16) a = TXT(a); if (b && (uint16_t)b < 16) b = TXT(b);
    scr_off(); load_font();
    hide_sprites_from(0);
    HIDE_WIN; SCX_REG = 0; SCY_REG = 0;
    clear_bkg();
    put_text_center(6, a);
    if (b) put_text_center(9, b);
    if (showscore) { uint8_t t[6]; put_text_bkg(4, 12, TXT(4)); num6(score, t); set_bkg_tiles(11, 12, 6, 1, t); }
    put_text_center(15, TXT(0));
    scr_on();
    wait_start();
}


void splash(void) BANKED {
    uint8_t t;
    if (!D[H_SPLASH]) return;
    SETBANK(1);
    scr_off(); hide_sprites_from(0); HIDE_WIN; SCX_REG = 0; SCY_REG = 0;
    clear_bkg(); set_bkg_tiles(0, 0, 20, 18, SPLASHMAP);
    lfx_start(D[H_SPLASHFX], 0, 144);
    scr_on();
    for (t = 0; t < D[H_SPLASHT]; t++) { vsync(); lfx_tick(); update_joy(); if (PRESSED(J_START) || PRESSED(J_A)) break; }
}

uint8_t title(void) BANKED {
    uint8_t blink = 0, r, i, n, menu = save_has(), sel = 1;
    SETBANK(1);
    scr_off(); load_font();
    hide_sprites_from(0);
    HIDE_WIN; SCX_REG = 0; SCY_REG = 0;
    clear_bkg();
    set_bkg_tiles(0, 0, 20, 18, TITLEMAP);
    r = D[H_TITLEROW];
    if (r < 18) {
        for (n = 0; n < 16 && D[H_TITLE + n]; n++) txt[n] = D[H_TITLE + n];
        while (n && txt[n - 1] == ' ') n--;
        for (i = 0; i < n; i++) txt[i] = chr2tile(txt[i]);
        if (n) set_bkg_tiles((20 - n) >> 1, r, n, 1, txt);
    }
    if (hiscore && D[H_TROWREC] < 18) { uint8_t t[6]; put_text_bkg(3, D[H_TROWREC], TXT(3)); num6(hiscore, t); set_bkg_tiles(10, D[H_TROWREC], 6, 1, t); }
    lfx_start(D[H_TITLEFX], D[H_LOGOTOP] << 3, D[H_LOGOBOT] << 3);
    music(D[H_MTITLE]);
    scr_on();
    if (menu) { put_text_bkg(6, D[H_TROWMENU], TXT(1)); put_text_bkg(6, D[H_TROWMENU] + 1, TXT(2)); }
    { uint16_t idle = 0, lim = (uint16_t)D[H_DEMO] * 60;
    while (1) {
        vsync(); lfx_tick(); update_joy(); blink++;
        if (joy) idle = 0; else if (lim && ++idle >= lim) return 2;
        if (menu) {
            if (PRESSED(J_UP) || PRESSED(J_DOWN) || PRESSED(J_SELECT)) sel ^= 1;
            txt[0] = (blink & 16) ? FONT0 : chr2tile('*'); txt[1] = FONT0;
            set_bkg_tiles(4, D[H_TROWMENU] + (sel ? 0 : 1), 1, 1, txt); set_bkg_tiles(4, D[H_TROWMENU] + (sel ? 1 : 0), 1, 1, txt + 1);
        } else {
            if (blink == 1 && D[H_TROWST] < 18) put_text_center(D[H_TROWST], TXT(0));
            if (blink == 40 && D[H_TROWST] < 18 && !D[H_TSTFIX]) set_bkg_tiles(0, D[H_TROWST], 20, 1, TITLEMAP + D[H_TROWST] * 20);
        }
        if (blink >= 64) blink = 0;
        if (PRESSED(J_START) || PRESSED(J_A)) break;
    } }
    sfx(7);
    initrand(DIV_REG | ((uint16_t)blink << 8));
    return menu && sel;
}


// ---- tile layers: background tiles that shift their own pixels (fake parallax, works in vertical stages too)
uint8_t ly_n, ly_t[4], ly_s[4], ly_f[4], ly_d[4], ly_oa[4], ly_oc[4], ly_rr;
uint16_t ly_scr;
static uint8_t lbuf[64];
uint8_t ly_src[4][64], tiles_own;
static void ly_build(uint8_t i, uint8_t ox, uint8_t oy) { // ox: content shifted left, oy: content shifted down (px)
    uint8_t w = (ly_s[i] & 1) + 1, h = ((ly_s[i] >> 1) & 1) + 1, pw = w << 3, ph = h << 3, r, sr, p, k;
    uint16_t v; const uint8_t *src;
    for (r = 0; r < ph; r++) {
        sr = (uint8_t)(r + ph - oy) & (ph - 1);
        src = ly_src[i] + ((uint16_t)((sr >> 3) * w) << 4) + ((sr & 7) << 1);
        for (p = 0; p < 2; p++) {
            if (w == 2) { v = ((uint16_t)src[p] << 8) | src[16 + p]; for (k = 0; k < ox; k++) v = (v << 1) | (v >> 15); lbuf[(((r >> 3) * 2) << 4) + ((r & 7) << 1) + p] = v >> 8; lbuf[(((r >> 3) * 2 + 1) << 4) + ((r & 7) << 1) + p] = (uint8_t)v; }
            else { uint8_t b = src[p]; for (k = 0; k < ox; k++) b = (b << 1) | (b >> 7); lbuf[((r >> 3) << 4) + ((r & 7) << 1) + p] = b; }
        }
    }
    set_data((uint8_t *)(0x9000 + ((uint16_t)ly_t[i] << 4)), lbuf, (uint16_t)(w * h) << 4);
    (void)pw;
}
void ly_tick(void) BANKED { // up to 2 layers per frame
    uint8_t c, i, w, h, pa, pc, oa, oc, d, n = 0;
    for (c = 0; c < ly_n && n < 2; c++) {
        i = ly_rr; if (++ly_rr >= ly_n) ly_rr = 0;
        w = ((ly_s[i] & 1) + 1) << 3; h = (((ly_s[i] >> 1) & 1) + 1) << 3;
        pa = hz ? w : h; pc = hz ? h : w;
        oa = (uint8_t)(((uint16_t)(ly_f[i] * ly_scr) - (uint16_t)(ly_scr << 2)) >> 2) & (pa - 1);
        d = ly_d[i]; oc = 0;
        if (d) { oc = d > 2 ? frame >> 1 : frame >> 3; if (!(d & 1)) oc = -oc; oc &= pc - 1; }
        if (oa == ly_oa[i] && oc == ly_oc[i]) continue;
        ly_oa[i] = oa; ly_oc[i] = oc; n++;
        if (hz) ly_build(i, oa, oc); else ly_build(i, (uint8_t)(-oc) & (w - 1), oa);
    }
}
void ly_restore(void) BANKED {
    uint8_t i, n;
    for (i = 0; i < ly_n; i++) { n = ((ly_s[i] & 1) + 1) * (((ly_s[i] >> 1) & 1) + 1); set_data((uint8_t *)(0x9000 + ((uint16_t)ly_t[i] << 4)), ly_src[i], (uint16_t)n << 4); }
    ly_n = 0;
}

#ifndef NEN
#define NEN 5
#define NEB 10
#endif
uint8_t autopilot(void) BANKED { // aim at the nearest enemy lane, dodge bullets ahead, keep firing
    uint8_t i, j = 0, tx = latmid - 8, best = 255, d, ex, lm = hz ? J_UP : J_LEFT, lp = hz ? J_DOWN : J_RIGHT, fm = hz ? J_RIGHT : J_UP, fp = hz ? J_LEFT : J_DOWN;
    if (boss_on) tx = (boss_x >> 8) + 8;
    else for (i = 0; i < NEN; i++) if (e_st[i] == 1) { ex = e_x[i] >> 8; d = (uint8_t)(e_y[i] >> 8); d = d < py ? py - d : 255; if (d < best) { best = d; tx = ex; } }
    for (i = 0; i < NEB; i++) { uint8_t by = eb_y[i] >> 8, bx = eb_x[i] >> 8; if (by && by < py + 16 && by + 40 > py && bx + 12 > px && bx < px + 20) { tx = bx < px + 4 ? px + 24 : (px > 24 ? px - 24 : 0); break; } }
    if (tx + 2 < px) j |= lm; else if (tx > px + 2) j |= lp;
    if (py + 8 < fwdmax - 16) j |= fp; else if (py > fwdmax - 8) j |= fm;
    if (frame & 4) j |= J_A;
    return j;
}

// ---- pause: 0 bar with text, 1 custom full screen, 2 text over the frozen, dimmed game ----
static uint8_t oam_bak[160];
static uint8_t dimpal(uint8_t p, uint8_t d) { uint8_t r = 0, i, c; for (i = 0; i < 8; i += 2) { c = (p >> i) & 3; if (d == 1) c = c < 3 ? c + 1 : 3; else if (d == 2) c = c ? c - 1 : 0; else if (d == 3) c = c < 2 ? c + 2 : 3; r |= c << i; } return r; }
void pause_game(void) BANKED {
    uint8_t k, m = D[H_PAUSECUST];
    if (m == 2) {
        uint8_t bg = BGP_REG, o1 = OBP1_REG, row = D[H_PROW], i, j, n = 0, len, x0, y, c; const char *s;
        memcpy(oam_bak, (void *)shadow_OAM, 160);
        for (k = 0; k < 40; k++) shadow_OAM[k].y = 0;
        BGP_REG = dimpal(bg, D[H_PDIM]);
        load_font_col(3, 0); OBP1_REG = (uint8_t)((D[H_PCOL] & 3) << 6);
        for (j = 0; j < 2; j++) {
            s = TXT(10 + j); for (len = 0; len < 10 && s[len]; len++);
            x0 = 8 + ((20 - len) << 2); y = 16 + ((uint8_t)(row + (j << 1)) << 3);
            for (i = 0; i < len && n < 20; i++) { c = chr2tile(s[i]); if (c == FONT0) continue; shadow_OAM[n].y = y; shadow_OAM[n].x = x0 + (i << 3); shadow_OAM[n].tile = c; shadow_OAM[n].prop = S_PALETTE; n++; }
        }
        SHOW_SPRITES;
        while (1) { vsync(); update_joy(); if (PRESSED(J_START)) break; }
        BGP_REG = bg; OBP1_REG = o1;
        load_font_col(D[H_HUDCOL] & 3, D[H_HUDCOL] >> 2); draw_hud();
        memcpy((void *)shadow_OAM, oam_bak, 160);
        return;
    }
    LYC_REG = 200; LCDC_REG |= LCDCF_WINON; WX_REG = 7;
    if (m) { HIDE_SPRITES; set_win_tiles(0, 0, 20, 18, PAUSEMAP); WY_REG = 0; }
    else { for (k = 0; k < 20; k++) txt[k] = FONT0; set_win_tiles(0, 0, 20, 1, txt); put_text_win_center(TXT(10)); WY_REG = 136; }
    while (1) { vsync(); update_joy(); if (PRESSED(J_START)) break; }
    hud_win(); SHOW_SPRITES; draw_hud();
}
