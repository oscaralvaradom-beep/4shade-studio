#include <string.h>
// GB Forger - Shmup engine. Game data lives at 0x4000 (patched by the editor).
#include <gb/gb.h>
#include <stdint.h>
#include <rand.h>
#include "font_map.h"

#include "eng.h"
uint8_t HD[128];
#define T_PLAYER 0
#define T_PBUL 16
#define T_EBUL 17
#define T_ENEMY 18
#define T_EXPL 82
#define T_BOSS 90
#define H_ANIMN 50   /* 6 bytes: frames for player, e0..e3, boss */
#define H_ANIMS 56   /* 6 bytes: game frames per animation step */

#define S_PLAYER 0
#define S_PBUL 4
#define S_EBUL 12
#define S_ENEMY 18
#define NPB 8
#define NEB 10  /* logical enemy bullets */
#define NEBS 6  /* hardware sprites for them: more than 6 flicker */
#define NEN 5

uint8_t frame, joy, ojoy;
uint8_t stage, nstages;
uint8_t an_i[6], an_t[6];
void anim_tick(void) {
    uint8_t k, n, sp;
    for (k = 0; k < 6; k++) {
        n = D[H_ANIMN + k]; sp = D[H_ANIMS + k];
        if (n < 2) { an_i[k] = 0; continue; }
        if (++an_t[k] >= sp) { an_t[k] = 0; if (++an_i[k] >= n) an_i[k] = 0; }
    }
}
uint8_t par_on, band_n, band_i, band_line[5], band_f[4], band_scx[5], rowstream[18];
uint8_t hz, latmax, fwdmax, edesp, ebdesp, latmid, bossmax;
uint16_t score, hiscore;
uint8_t lives, loop;
uint8_t txt[20];

// ---------- helpers ----------
uint8_t chr2tile(uint8_t c) {
    if (c >= 'a' && c <= 'z') c -= 32;
    if (c < 32 || c > 95) return FONT0;
    return FONT0 + ascii_map[c - 32];
}
void put_text_bkg(uint8_t x, uint8_t y, const char *s) {
    uint8_t n = 0;
    while (s[n] && n < 20) { txt[n] = chr2tile(s[n]); n++; }
    if (n) set_bkg_tiles(x, y, n, 1, txt);
}
void put_text_win_center(const char *s) {
    uint8_t n = 0;
    while (s[n] && n < 20) { txt[n] = chr2tile(s[n]); n++; }
    set_win_tiles((20 - n) >> 1, 0, n, 1, txt);
}
void put_text_center(uint8_t y, const char *s) {
    uint8_t n = 0; while (s[n]) n++;
    put_text_bkg((20 - n) >> 1, y, s);
}
void num6(uint16_t v, uint8_t *dst) { // score*10 as 6 digits
    uint8_t i;
    dst[5] = FONT0 + 1;
    for (i = 5; i > 0; i--) { dst[i - 1] = FONT0 + 1 + (uint8_t)(v % 10); v /= 10; }
}
void clear_bkg(void) { fill_bkg_rect(0, 0, 32, 32, FONT0); }
void hide_sprites_from(uint8_t s) { for (; s < 40; s++) shadow_OAM[s].y = 0; }
void put16(uint8_t s, uint8_t x, uint8_t y, uint8_t t, uint8_t p) {
    OAM_item_t *o = &shadow_OAM[s];
    o->y = y;     o->x = x;     o->tile = t;     o->prop = p; o++;
    o->y = y;     o->x = x + 8; o->tile = t + 1; o->prop = p; o++;
    o->y = y + 8; o->x = x;     o->tile = t + 2; o->prop = p; o++;
    o->y = y + 8; o->x = x + 8; o->tile = t + 3; o->prop = p;
}
// logical (vertical-layout) coords -> screen. Horizontal: forward axis runs right-to-left.
void draw16(uint8_t s, uint8_t lx, uint8_t ly, uint8_t t, uint8_t p) {
    if (hz) put16(s, 168 - ly, lx + 8, t, p); else put16(s, lx, ly, t, p);
}
void draw8(uint8_t s, uint8_t lx, uint8_t ly, uint8_t t) {
    OAM_item_t *o = &shadow_OAM[s];
    if (!ly) { o->y = 0; return; }
    if (hz) { o->x = 176 - ly; o->y = lx + 8; } else { o->x = lx; o->y = ly; }
    o->tile = t; o->prop = 0;
}
void hide16(uint8_t s) { OAM_item_t *o = &shadow_OAM[s]; o->y = 0; o[1].y = 0; o[2].y = 0; o[3].y = 0; }
// |a-b| < r (unsigned wrap trick)
uint8_t near(uint8_t a, uint8_t b, uint8_t r) { return (uint8_t)(a - b + r) < (uint8_t)(r + r); }

void update_joy(void) { ojoy = joy; joy = joypad(); }

// sound: the driver lives in the music bank (sound.c); the game only posts requests
uint8_t m_req = 0xFF, sfx_req = 0xFF, m_row, m_ord, m_cur = 0xFF;
void mus_update(void);
void sfx(uint8_t k) { if (D[H_SOUND]) sfx_req = k; }
void music(uint8_t s) { if (D[H_SOUND] && D[H_MBANK]) m_req = s ? s - 1 : 0xFE; }

const int8_t sine[32] = {0,3,6,9,11,13,15,16,16,16,15,13,11,9,6,3,0,-3,-6,-9,-11,-13,-15,-16,-16,-16,-15,-13,-11,-9,-6,-3};
const uint8_t espd[6] = {0x60, 0x90, 0xC0, 0xF0, 0x20, 0x50}; // low bytes; >=4 add 0x100

int16_t speed16(uint8_t s) {
    if (s > 5) s = 5;
    return (s >= 4) ? (int16_t)(0x100 + espd[s]) : (int16_t)espd[s];
}

// ---------- state ----------
uint8_t px, py, pinv, pdead, pfire;
uint8_t pb_x[NPB], pb_y[NPB]; static int8_t pb_vx[NPB];
uint16_t eb_x[NEB], eb_y[NEB]; static int16_t eb_vx[NEB], eb_vy[NEB];
uint8_t e_st[NEN], e_ty[NEN], e_hp[NEN], e_t[NEN], e_bx[NEN], e_ph[NEN], e_bn[NEN], e_bt[NEN];
uint16_t e_fire[NEN];
uint8_t b_bn, b_bt, eb_rot; uint16_t b_fire; int16_t avx, avy;
uint16_t e_x[NEN], e_y[NEN]; static int16_t e_vx[NEN], e_vy[NEN];
uint16_t cam, scrollacc; static uint8_t wave_i, nwaves, maph;
uint8_t boss_on, boss_hp, boss_flash, boss_t, boss_ph, boss_wait, boss_done;
uint16_t boss_x, boss_y; static int16_t boss_vx;
uint8_t hud_dirty;
// power-ups (icons in sprite tiles 122-125), energy, boss bullet tile 126
#define NIT 2
#define S_ITEM 38
#define T_ITEM 122
#define T_BBUL 126
uint8_t it_x[NIT], it_y[NIT], it_k[NIT], pshot, pspd, energy, emax, eb_b[NEB], scroll_px, spawn_row;
const uint8_t drop_chance[4] = { 26, 64, 128, 255 };
// playable area (logical coords) and solid background tiles, per stage
uint8_t pl_l0, pl_l1, pl_f0, pl_f1, solid[16], nsolid, omode, oblock;
// boss parts (turrets / shields / orbs) linked to the boss; data in the stage bank at 0x1670, tiles at 0x2000
#define NPART 3
#define PARTS (SD + 0x1670)
uint8_t pt_n, pt_hp[NPART], pt_fl[NPART], pt_shields; static int8_t pt_cx[NPART], pt_cy[NPART];
const int8_t orb_sin[16] = { 0, 9, 17, 22, 24, 22, 17, 9, 0, -9, -17, -22, -24, -22, -17, -9 };

#define EP(t, f) (D[H_ETYPES + ((t) << 3) + (f)])
// enemy type fields: 0 pattern, 1 speed, 2 hp, 3 shoot, 4 points, 5 anim

void load_row(uint8_t r) { set_bkg_tiles(0, r & 31, 20, 1, MAP + (uint16_t)r * 20); }
void load_col(uint8_t c) {
    uint8_t r; const uint8_t *m;
    if (!par_on) { set_bkg_tiles(c & 31, 0, 1, 18, MAP + (uint16_t)c * 18); return; }
    m = MAP + (uint16_t)c * 18;
    for (r = 0; r < 18; r++) if (rowstream[r]) set_bkg_tile_xy(c & 31, r, m[r]);
}
uint8_t ev_i, ev_line[7], ev_k[7], hud_top; // LYC events: band index -> SCX, 0xFF -> window off
uint8_t lfx, lfx_swap, lfx_a[480], lfx_b[480]; // per-line scroll tables (x, y, next changing line), double-buffered:
uint8_t *lF, *lB; // the ISR reads F, the game writes B, vblank swaps
void lcd_isr(void) {
    uint8_t k;
    if (lfx) { uint8_t x, y, *p; p = lF + (uint8_t)(LY_REG + 1); x = p[0]; y = p[160]; k = p[320]; while (STAT_REG & 3); SCX_REG = x; SCY_REG = y; LYC_REG = k == 200 ? 200 : k - 1; return; }
    do { k = ev_k[ev_i]; if (k == 0xFF) LCDC_REG &= ~LCDCF_WINON; else SCX_REG = band_scx[k]; ev_i++; } while (ev_line[ev_i] == LYC_REG);
    LYC_REG = ev_line[ev_i];
}
void vbl_isr(void) { // re-arm every frame, even when the game loop runs late
    uint8_t i = 0;
    // raster state first (it must be ready before line 0), then music with interrupts back on so LYC effects can cut in
    if (lfx) { if (lfx_swap) { uint8_t *t = lF; lF = lB; lB = t; lfx_swap = 0; } SCX_REG = lF[0]; SCY_REG = lF[160]; i = lF[320]; LYC_REG = i == 200 ? 200 : i - 1; }
    else {
        if (hud_top) LCDC_REG |= LCDCF_WINON;
        if (ev_line[0] != 200) { while (ev_line[i] == 0 && i < 6) i++; ev_i = i; LYC_REG = ev_line[i]; }
    }
    if (D[H_MBANK]) { uint8_t ob = _current_bank; __asm__("ei"); SWITCH_ROM(D[H_MBANK]); mus_update(); SWITCH_ROM(ob); }
}
void frame_events(uint8_t main) { // called right after vsync
    uint8_t k;
    for (k = 0; k < band_n; k++) band_scx[k] = (uint8_t)(((uint16_t)main * band_f[k]) >> 2);
    if (hz) SCX_REG = main;
    if (hud_top) LCDC_REG |= LCDCF_WINON;
    ev_i = 0;
    while (ev_line[ev_i] == 0) { SCX_REG = band_scx[ev_k[ev_i]]; ev_i++; }
    LYC_REG = ev_line[ev_i];
}
void add_event(uint8_t line, uint8_t k) { // insert sorted (list ends with 200)
    uint8_t i = 0, j;
    while (ev_line[i] <= line && ev_line[i] != 200) i++;
    for (j = 6; j > i; j--) { ev_line[j] = ev_line[j - 1]; ev_k[j] = ev_k[j - 1]; }
    ev_line[i] = line; ev_k[i] = k;
}

void spawn_eb(uint8_t x, uint8_t y, int16_t vx, int16_t vy) {
    uint8_t i;
    for (i = 0; i < NEB; i++) if (!(eb_y[i] >> 8)) {
        eb_x[i] = (uint16_t)x << 8; eb_y[i] = (uint16_t)y << 8; eb_vx[i] = vx; eb_vy[i] = vy; eb_b[i] = boss_on; return;
    }
}
int16_t ebspeed(void) { return speed16(D[H_EBSPEED]); }
void aim_v(uint8_t x, uint8_t y) { // velocity towards the player -> avx, avy
    int16_t dx = (int16_t)px + 4 - x, dy = (int16_t)py + 4 - y, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
    int16_t m = ax > ay ? ax : ay, s = ebspeed();
    if (m == 0) m = 1;
    if (dy < 0 && ay > ax) { avx = 0; avy = s; return; }
    avx = (int16_t)((int32_t)dx * s / m); avy = (int16_t)((int32_t)dy * s / m);
}
void aimed(uint8_t x, uint8_t y) { aim_v(x, y); spawn_eb(x, y, avx, avy); }
// kind 1 straight, 2 aimed; n > 1 = fan of n bullets, sp = opening step (4 = classic fan)
void shot_group(uint8_t x, uint8_t y, uint8_t kind, uint8_t n, uint8_t sp) {
    int16_t st; uint8_t k;
    if (kind == 2) aim_v(x, y); else { avx = 0; avy = ebspeed(); }
    if (n < 2) { spawn_eb(x, y, avx, avy); return; }
    st = (ebspeed() >> 4) * sp;
    for (k = 0; k < n; k++) spawn_eb(x, y, avx + (int16_t)((int8_t)(k * 2) - (int8_t)(n - 1)) * st, avy);
}

void kill_enemy(uint8_t i) { e_st[i] = 2; e_t[i] = 0; sfx(1); }
void hurt(void) { if (pdead || pinv) return; if (energy > 1) { energy--; pinv = 60; hud_dirty = 1; sfx(3); } else pdead = 1; }
void drop_item(uint8_t ty, uint8_t x, uint8_t y) { // enemy type byte 6: chance 1-4 (low bits), item+1 (high nibble, 0 = random)
    uint8_t dv = EP(ty, 6), c = dv & 7, i;
    if (!c || boss_on) return;
    if (c > 4) c = 4;
    if ((uint8_t)rand() >= drop_chance[c - 1]) return;
    for (i = 0; i < NIT; i++) if (!it_y[i]) { it_x[i] = x + 4; it_y[i] = y + 4; it_k[i] = (dv >> 4) ? (dv >> 4) - 1 : (rand() & 3); return; }
}
void update_items(void) {
    uint8_t i, k;
    for (i = 0; i < NIT; i++) {
        if (it_y[i]) {
            if (frame & 1) it_y[i]++;
            if (it_y[i] > ebdesp) it_y[i] = 0;
            else if (!pdead && near(it_x[i] + 4, px + 8, 10) && near(it_y[i] + 4, py + 8, 10)) {
                k = it_k[i]; it_y[i] = 0; sfx(4); hud_dirty = 1;
                if (k == 0) { if (pshot < 2) pshot++; }
                else if (k == 1) { if (pspd < 5) pspd++; }
                else if (k == 2) pinv = 240;
                else if (emax && energy < emax) energy = emax; else if (lives < 9) lives++;
            }
        }
        if (!boss_on) draw8(S_ITEM + i, it_x[i], it_y[i], T_ITEM + it_k[i]);
    }
}

void spawn_enemy(uint8_t ty, uint8_t x) {
    uint8_t i, sp;
    for (i = 0; i < NEN; i++) if (!e_st[i]) {
        ty &= 3;
        e_st[i] = 1; e_ty[i] = ty; e_hp[i] = EP(ty, 2); e_t[i] = 0; e_ph[i] = 0;
        e_x[i] = (uint16_t)(x + 8) << 8; e_y[i] = 0; e_bx[i] = x + 8;
        e_fire[i] = 40 + (rand() & 63); e_bn[i] = 0;
        sp = EP(ty, 1) + (loop > 3 ? 3 : loop); if (sp > 5) sp = 5;
        e_vy[i] = speed16(sp); e_vx[i] = 0;
        if (EP(ty, 0) == 2) e_vx[i] = (x + 8 < latmid) ? speed16(sp) : -speed16(sp);
        if (EP(ty, 0) == 6) e_y[i] = (uint16_t)(uint8_t)(((uint8_t)spawn_row << 3) + 8 - (uint8_t)cam) << 8; // pinned to its map row
        return;
    }
}

void update_enemies(void) {
    uint8_t i, ex, ey, pat, s = S_ENEMY, j;
    for (i = 0; i < NEN; i++, s += 4) {
        if (!e_st[i]) { if (!boss_on) hide16(s); continue; }
        ex = e_x[i] >> 8; ey = e_y[i] >> 8;
        if (e_st[i] == 2) {
            e_t[i]++;
            if (e_t[i] >= 24) { e_st[i] = 0; hide16(s); continue; }
            draw16(s, ex, ey, T_EXPL + (e_t[i] >= 12 ? 4 : 0), 0);
            continue;
        }
        pat = EP(e_ty[i], 0); e_t[i]++;
        switch (pat) {
        case 1: // zigzag
            e_y[i] += e_vy[i];
            e_x[i] = ((uint16_t)(uint8_t)(e_bx[i] + sine[(e_t[i] >> 1) & 31]) << 8);
            break;
        case 2: // rebote
            e_y[i] += e_vy[i]; e_x[i] += e_vx[i];
            if ((e_x[i] >> 8) < 9 && e_vx[i] < 0) e_vx[i] = -e_vx[i];
            if ((e_x[i] >> 8) > latmax - 1 && e_vx[i] > 0) e_vx[i] = -e_vx[i];
            break;
        case 3: // perseguidor
            e_y[i] += e_vy[i];
            if (ex + 4 < px) e_x[i] += e_vy[i] >> 1; else if (ex > px + 4) e_x[i] -= e_vy[i] >> 1;
            break;
        case 4: // kamikaze
            if (e_ph[i] == 0) { e_y[i] += 0x80; if (ey > 48) { e_ph[i] = 1; e_t[i] = 0; } }
            else if (e_ph[i] == 1) { if (e_t[i] > 30) {
                int16_t dx = (int16_t)px - ex, dy = (int16_t)py - ey, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, m = ax > ay ? ax : ay, v = e_vy[i] << 1;
                if (m == 0) m = 1; if (dy < 16) { dy = 16; }
                e_vx[i] = (int16_t)((int32_t)dx * v / m); e_vy[i] = (int16_t)((int32_t)dy * v / m); e_ph[i] = 2; } }
            else { e_x[i] += e_vx[i]; e_y[i] += e_vy[i]; }
            break;
        case 5: // para y dispara
            if (e_ph[i] == 0) { e_y[i] += e_vy[i]; if (ey > 40) { e_ph[i] = 1; e_t[i] = 0; } }
            else if (e_ph[i] == 1) { if (e_t[i] > 120) e_ph[i] = 2; if ((e_t[i] & 31) == 0) e_fire[i] = 1; }
            else { e_y[i] -= e_vy[i]; if (ey < 2) { e_st[i] = 0; hide16(s); continue; } }
            break;
        case 6: // fijo al suelo
            e_y[i] += (uint16_t)scroll_px << 8;
            break;
        default:
            e_y[i] += e_vy[i];
        }
        ex = e_x[i] >> 8; ey = e_y[i] >> 8;
        if (ey > edesp || ex > 175 || ex < 1) { e_st[i] = 0; hide16(s); continue; }
        // shooting
        if (EP(e_ty[i], 3) && ey > 16 && ey < 110) {
            uint8_t B = EP(e_ty[i], 7), sh = EP(e_ty[i], 3), gp = (B >> 4) << 2; if (!gp) gp = 4;
            if (e_bn[i] && --e_bt[i] == 0) { shot_group(ex + 4, ey + 8, sh, 1, 0); if (--e_bn[i]) e_bt[i] = gp; }
            if (--e_fire[i] == 0) {
                uint8_t c = EP(e_ty[i], 5);
                e_fire[i] = c ? (uint16_t)c << 2 : 70 + (rand() & 63);
                if (B & 8) shot_group(ex + 4, ey + 8, sh, (B & 7) + 1, B >> 4);
                else { shot_group(ex + 4, ey + 8, sh, 1, 0); if (B & 7) { e_bn[i] = B & 7; e_bt[i] = gp; } }
            }
        }
        // collision with player bullets
        for (j = 0; j < NPB; j++) if (pb_y[j] && near(pb_x[j] + 4, ex + 8, 10) && near(pb_y[j] + 4, ey + 8, 10)) {
            pb_y[j] = 0;
            if (e_hp[i] <= 1) { kill_enemy(i); drop_item(e_ty[i], ex, ey); score += EP(e_ty[i], 4); hud_dirty = 1; break; }
            e_hp[i]--; sfx(3);
        }
        if (e_st[i] != 1) { draw16(s, ex, ey, T_EXPL, 0); continue; }
        // collision with player
        if (!pdead && !pinv && near(px + 8, ex + 8, 11) && near(py + 8, ey + 8, 11)) { kill_enemy(i); hurt(); }
        draw16(s, ex, ey, T_ENEMY + (e_ty[i] << 4) + (an_i[1 + e_ty[i]] << 2), 0);
    }
}

void boss_volley(uint8_t bx, uint8_t by, uint8_t k, uint8_t n, uint8_t sp) {
    if (k == 2) { int16_t s = ebspeed(); spawn_eb(bx + 2, by + 24, 0, s); spawn_eb(bx + 22, by + 24, 0, s); }
    shot_group(bx + 12, by + 28, k == 1 ? 1 : 2, n, sp);
}
void update_parts(uint8_t bx, uint8_t by) {
    uint8_t i, j, ty, n = 0; int16_t cx, cy;
    for (i = 0; i < pt_n; i++) {
        const uint8_t *P = PARTS + 1 + (i << 3);
        ty = P[0];
        if (pt_fl[i]) pt_fl[i]--;
        if (ty == 2) { uint8_t a = ((boss_t >> 2) + n * 5) & 15; pt_cx[i] = 16 + orb_sin[(a + 4) & 15]; pt_cy[i] = 16 + orb_sin[a]; n++; }
        else { pt_cx[i] = (int8_t)P[2]; pt_cy[i] = (int8_t)P[3]; }
        if (!pt_hp[i] || boss_ph == 0) continue;
        cx = (int16_t)bx + pt_cx[i]; cy = (int16_t)by + pt_cy[i];
        if (ty == 0 && ((boss_t + i * 29) % 90) == 0 && cy > 0 && cx > 0) aimed((uint8_t)cx - 4, (uint8_t)cy);
        for (j = 0; j < NPB; j++) if (pb_y[j] && near(pb_x[j] + 4, cx, 9) && near(pb_y[j] + 4, cy, 9)) {
            pb_y[j] = 0; sfx(3); pt_fl[i] = 6;
            if (!--pt_hp[i]) { pt_fl[i] = 24; sfx(2); score += (uint16_t)P[5] * 10; hud_dirty = 1; if (ty == 1) pt_shields--; break; }
        }
        if (near(px + 8, cx, 11) && near(py + 8, cy, 11)) hurt();
    }
}
void update_boss(void) {
    uint8_t bx, by, j, pat, k;
    if (!boss_on) return;
    boss_t++;
    pat = D[H_BOSSPAT];
    if (boss_ph == 0) { boss_y += 0x60; if ((boss_y >> 8) >= 36) boss_ph = 1; }
    else {
        if (pat == 2) { // sigue
            bx = boss_x >> 8;
            if (bx + 8 < px) boss_x += 0x80; else if (bx > px + 8) boss_x -= 0x80;
        } else {
            boss_x += boss_vx;
            if ((boss_x >> 8) < 12) boss_vx = 0x90; if ((boss_x >> 8) > bossmax) boss_vx = -0x90;
        }
        if (pat == 1) { // embestida
            if (boss_ph == 1 && boss_t == 200) { boss_ph = 2; }
            if (boss_ph == 2) { boss_y += 0x200; if ((boss_y >> 8) > 100) boss_ph = 3; }
            if (boss_ph == 3) { boss_y -= 0x100; if ((boss_y >> 8) <= 36) { boss_ph = 1; boss_t = 0; } }
        }
        { uint8_t B = D[H_BBURST], gp = (B >> 4) << 2; if (!gp) gp = 4;
          bx = boss_x >> 8; by = boss_y >> 8; k = D[H_BOSSSHOT];
          if (b_bn && --b_bt == 0) { boss_volley(bx, by, k, 1, 0); if (--b_bn) b_bt = gp; }
          if (--b_fire == 0) {
              b_fire = D[H_BCAD] ? (uint16_t)D[H_BCAD] << 2 : (k == 2 ? 32 : 64);
              if (B & 8) boss_volley(bx, by, k, (B & 7) + 1, B >> 4);
              else { boss_volley(bx, by, k, 1, 0); if (B & 7) { b_bn = B & 7; b_bt = gp; } }
          } }
    }
    bx = boss_x >> 8; by = boss_y >> 8;
    update_parts(bx, by);
    for (j = 0; j < NPB; j++) if (pb_y[j] && near(pb_x[j] + 4, bx + 16, 16) && near(pb_y[j] + 4, by + 16, 15)) {
        pb_y[j] = 0;
        if (boss_ph == 0) continue;
        if (pt_shields) { sfx(1); continue; } // shielded: bullets bounce off
        boss_flash = 6; sfx(3); hud_dirty = 1;
        if (boss_hp <= 1) {
            boss_on = 0; boss_done = 1; sfx(5); score += (uint16_t)D[H_BOSSPTS] * 10; set_sprite_data(T_EXPL, 8, SD + 0x2110);
            for (k = 0; k < 4; k++) { e_st[k] = 2; e_t[k] = (k & 1) * 8; e_x[k] = (uint16_t)(bx + (k & 1) * 16) << 8; e_y[k] = (uint16_t)(by + (k >> 1) * 16) << 8; }
            hide_sprites_from(S_ENEMY);
            return;
        }
        boss_hp--;
    }
    if (near(px + 8, bx + 16, 18) && near(py + 8, by + 16, 18)) hurt();
    k = boss_flash ? 0x10 : 0; if (boss_flash) boss_flash--;
    {
        uint16_t bm = PARTS[0x1A] | ((uint16_t)PARTS[0x1B] << 8); uint8_t s = S_ENEMY; OAM_item_t *o = &shadow_OAM[S_ENEMY];
        if (!bm) bm = 0xFFFF;
        for (j = 0; j < 16; j++) if (bm & (1 << j)) {   // empty 8x8 pieces of the boss use no sprite
            if (hz) { o->x = 152 - by + ((j & 3) << 3); o->y = bx + 8 + ((j >> 2) << 3); } else { o->x = bx + ((j & 3) << 3); o->y = by + ((j >> 2) << 3); } o->tile = T_BOSS + (an_i[5] << 4) + j; o->prop = k; o++; s++;
        }
        for (j = 0; j < pt_n; j++) {
            uint8_t m = PARTS[5 + (j << 3)], q, lx = bx + pt_cx[j] - 8, ly = by + pt_cy[j] - 8, pp = (pt_fl[j] & 2) ? 0x10 : 0;
            if (!pt_hp[j] && !pt_fl[j]) continue;
            for (q = 0; q < 4 && s < 40; q++) if (m & (1 << q)) {
                uint8_t ox = (q & 1) << 3, oy = (q >> 1) << 3;
                if (hz) { o->x = 168 - ly + ox; o->y = lx + 8 + oy; } else { o->x = lx + ox; o->y = ly + oy; }
                o->tile = T_ENEMY + (j << 2) + q; o->prop = pp; o++; s++;
            }
        }
        for (; s < 40; s++, o++) o->y = 0;
    }
}

void fire(void) {
    uint8_t i, n = 0, st = pshot;
    uint8_t want = st == 0 ? 1 : (st == 1 ? 2 : 3);
    for (i = 0; i < NPB && n < want; i++) if (!pb_y[i]) {
        if (st == 0) { pb_x[i] = px + 4; pb_vx[i] = 0; }
        else if (st == 1) { pb_x[i] = px + (n ? 8 : 0); pb_vx[i] = 0; }
        else { pb_x[i] = px + 4; pb_vx[i] = (int8_t)n - 1; if (n == 2) pb_vx[i] = 1; else if (n == 1) pb_vx[i] = -1; else pb_vx[i] = 0; }
        pb_y[i] = py; n++;
    }
    if (n) sfx(0);
}

uint8_t solid_at(uint8_t x, uint8_t y) { // screen pixel -> is the BG tile there an obstacle?
    uint8_t t, r; uint16_t c;
    if (x >= 160) return 0;
    if (hz) {
        r = y >> 3; if (r >= 18 || !rowstream[r]) return 0;
        c = ((((uint16_t)(maph - 20) << 3) - cam) + x) >> 3; if (c >= maph) return 0;
        t = MAP[c * 18 + r];
    } else {
        if (y >= 136) return 0;
        c = (cam + y) >> 3; if (c >= maph) return 0;
        t = MAP[c * 20 + (x >> 3)];
    }
    return solid[t >> 3] & (uint8_t)(1 << (t & 7));
}
uint8_t ship_hits(uint8_t lx, uint8_t ly) {
    uint8_t x, y;
    if (hz) { x = 160 - ly; y = lx - 8; } else { x = lx - 8; y = ly - 16; }
    return solid_at(x + 4, y + 4) || solid_at(x + 11, y + 4) || solid_at(x + 4, y + 11) || solid_at(x + 11, y + 11);
}
void clamp_player(void) {
    if (px < pl_l0) px = pl_l0; if (px > pl_l1) px = pl_l1;
    if (py < pl_f0) py = pl_f0; if (py > pl_f1) py = pl_f1;
}
void update_player(void) {
    uint8_t s, mv, i;
    if (pdead) {
        if (pdead == 1) { sfx(2); for (i = 0; i < NEB; i++) eb_y[i] = 0; }
        pdead++;
        if (pdead < 50) { draw16(S_PLAYER, px, py, T_EXPL + (pdead >= 25 ? 4 : 0), 0); return; }
        hide16(S_PLAYER);
        if (pdead < 70) return;
        if (lives == 0) { pdead = 255; return; }
        lives--; hud_dirty = 1; pdead = 0; pinv = 120; px = latmid - 8; py = fwdmax; clamp_player(); energy = emax; pshot = D[H_SHOT]; pspd = D[H_PSPEED];
        return;
    }
    s = pspd; mv = (s >> 1) + ((s & 1) & frame);
    {
        uint8_t lm = hz ? J_UP : J_LEFT, lp = hz ? J_DOWN : J_RIGHT, fm = hz ? J_RIGHT : J_UP, fp = hz ? J_LEFT : J_DOWN;
        uint8_t ox = px, oy = py;
        if ((joy & lm) && px >= pl_l0 + mv) px -= mv;
        if ((joy & lp) && px + mv <= pl_l1) px += mv;
        if ((joy & fm) && py >= pl_f0 + mv) py -= mv;
        if ((joy & fp) && py + mv <= pl_f1) py += mv;
        if (nsolid) {
            if (omode) { // obstacles are walls: slide along them, get pushed by the scroll, crushed against the edge
                if (px != ox && ship_hits(px, oy)) px = ox;
                if (py != oy && ship_hits(px, py)) py = oy;
                for (i = 0; i < 3 && ship_hits(px, py); i++) if (py < pl_f1) py++;
                if (ship_hits(px, py)) pdead = 1;
            } else if (!pinv && ship_hits(px, py)) hurt(); // obstacles hurt
        }
    }
    if (pfire) pfire--;
    if ((D[H_FIREMODE] ? PRESSED(J_A | J_B) : (joy & (J_A | J_B))) && !pfire) { fire(); pfire = D[H_FIREMODE] ? 4 : D[H_FIRE]; }
    if (pinv) pinv--;
    if (pinv && (frame & 4)) hide16(S_PLAYER);
    else draw16(S_PLAYER, px, py, T_PLAYER + (an_i[0] << 2), 0);
}

void update_bullets(void) {
    uint8_t i, s, x, y;
    for (i = 0, s = S_PBUL; i < NPB; i++, s++) {
        if (pb_y[i]) {
            pb_y[i] = pb_y[i] > 12 ? pb_y[i] - 4 : 0;
            pb_x[i] += pb_vx[i];
            if (pb_x[i] < 4 || pb_x[i] > 166) pb_y[i] = 0;
            else if (oblock && pb_y[i]) { if (hz ? solid_at(168 - pb_y[i] + 3, pb_x[i] - 4) : solid_at(pb_x[i] - 4, pb_y[i] - 13)) pb_y[i] = 0; }
        }
        draw8(s, pb_x[i], pb_y[i], T_PBUL);
    }
    for (i = 0; i < NEB; i++) {
        y = eb_y[i] >> 8;
        if (y) {
            eb_x[i] += eb_vx[i]; eb_y[i] += eb_vy[i];
            x = eb_x[i] >> 8; y = eb_y[i] >> 8;
            if (y > ebdesp || y < 4 || x < 2 || x > 168) eb_y[i] = 0;
            else if (!pdead && !pinv && near(x + 4, px + 8, 5) && near(y + 4, py + 8, 5)) { eb_y[i] = 0; hurt(); }
        }
    }
    { uint8_t n = 0, j = eb_rot, c; // more than NEBS alive: rotate which ones get a sprite (flicker)
      for (c = 0; c < NEB; c++) { i = j; if (++j == NEB) j = 0; if ((eb_y[i] >> 8) && n < NEBS) { draw8(S_EBUL + n, eb_x[i] >> 8, eb_y[i] >> 8, eb_b[i] ? T_BBUL : T_EBUL); n++; } }
      for (; n < NEBS; n++) draw8(S_EBUL + n, 0, 0, T_EBUL);
      eb_rot += NEBS; if (eb_rot >= NEB) eb_rot -= NEB; }
}

void setup_mode(void);
void load_stage_header(void) {
    const uint8_t *h = SD; uint8_t k, r, n;
    SETBANK(2 + stage);
    D[H_DIR] = h[0]; D[H_MAPH] = h[1]; D[H_NWAVES] = h[2]; D[H_SCROLL] = h[3];
    D[H_BOSS] = h[4]; D[H_BOSSHP] = h[5]; D[H_BOSSPAT] = h[6]; D[H_BOSSSHOT] = h[7]; D[H_BOSSPTS] = h[8];
    D[H_BCAD] = SD[0x1656]; D[H_BBURST] = SD[0x1657]; D[H_MSTAGE] = SD[0x1658];
    ly_restore(); SETBANK(2 + stage);
    { uint8_t own = SD[0x1659]; // this stage's own 128 background tiles (screen is off here)
      if (own) { set_data((uint8_t *)0x9000, SD + 0x2200, 2048); tiles_own = 1; }
      else if (tiles_own) { SETBANK(1); set_data((uint8_t *)0x9000, BG_TILES, 2048); SETBANK(2 + stage); tiles_own = 0; } }
    { uint8_t n = SD[0x1690]; if (n > 4) n = 4; for (k = 0; k < n; k++) { ly_t[k] = SD[0x1691 + k * 4]; ly_s[k] = SD[0x1692 + k * 4]; ly_f[k] = SD[0x1693 + k * 4]; ly_d[k] = SD[0x1694 + k * 4]; ly_oa[k] = 0xFF; } ly_n = n; ly_scr = 0; ly_rr = 0;
      for (k = 0; k < n; k++) { uint8_t c = ((ly_s[k] & 1) + 1) * (((ly_s[k] >> 1) & 1) + 1); const uint8_t *src = (tiles_own ? SD + 0x2200 : BG_TILES) + ((uint16_t)ly_t[k] << 4); if (!tiles_own) SETBANK(1); memcpy(ly_src[k], src, (uint16_t)c << 4); SETBANK(2 + stage); } }
    setup_mode();
    // per-stage sprite set (already turned for this stage's direction) + its 4 enemy types and animation table
    set_sprite_data(0, 128, SD + 0x1800);
    for (k = 0; k < 32; k++) D[H_ETYPES + k] = SD[0x1620 + k];
    for (k = 0; k < 12; k++) D[H_ANIMN + k] = SD[0x1640 + k];
    for (k = 0; k < 6; k++) { an_i[k] = 0; an_t[k] = 0; }
    { uint8_t x0 = 0, x1 = 160, y0 = 0, y1 = 136, hp = D[H_HUDPOS];
      if (hp == 1) { y0 = 8; y1 = 144; } else if (hp == 2) { x1 = 128; y1 = 144; }
      x0 += SD[0x1650]; x1 -= SD[0x1651]; y0 += SD[0x1652]; y1 -= SD[0x1653];
      if (hz) { pl_l0 = 8 + y0; pl_l1 = y1 - 7; pl_f0 = 176 - x1; pl_f1 = 160 - x0; }
      else { pl_l0 = 8 + x0; pl_l1 = x1 - 7; pl_f0 = 16 + y0; pl_f1 = y1; } }
    omode = SD[0x1654]; nsolid = 0;
    for (k = 0; k < 16; k++) { solid[k] = SD[0x1660 + k]; nsolid |= solid[k]; }
    oblock = nsolid && SD[0x1655];
    n = h[9]; if (n > 4) n = 4; if (!hz) n = 0;
    par_on = 0; band_n = n;
    for (r = 0; r < 18; r++) rowstream[r] = 1;
    for (k = 0; k < n; k++) {
        band_line[k] = h[10 + k] << 3; band_f[k] = h[14 + k];
        if (band_f[k] != 4) par_on = 1;
        for (r = h[10 + k]; r < 18 && (k + 1 >= n || r < h[11 + k]); r++) rowstream[r] = (band_f[k] == 4);
    }
    band_line[n] = 200;
    if (!par_on) band_n = 0;
    ev_line[0] = 200; hud_top = D[H_HUDPOS] == 1;
    for (k = 0; k < band_n; k++) add_event(band_line[k], k);
    if (hud_top) add_event(8, 0xFF);
}
uint8_t keep_en;
void start_level(void) {
    uint8_t i, r0;
    scr_off();
    hide_sprites_from(0);
    load_stage_header();
    maph = D[H_MAPH]; if (maph < 18) maph = 18;
    nwaves = D[H_NWAVES]; wave_i = 0;
    scrollacc = 0;
    clear_bkg();
    if (hz) { // maph = map width in columns
        if (maph < 20) maph = 20;
        cam = (uint16_t)(maph - 20) << 3;   // distance left to scroll
        { uint8_t sv = par_on; par_on = 0; for (i = 0; i < 21 && i < maph; i++) load_col(i); par_on = sv; }
        if (par_on) { uint8_t r, c; for (c = 21; c < 32; c++) for (r = 0; r < 18; r++) if (!rowstream[r]) set_bkg_tile_xy(c, r, MAP[(uint16_t)(c % maph) * 18 + r]); }
        SCX_REG = 0; SCY_REG = 0;
    } else {
        cam = (uint16_t)(maph - 18) << 3;
        r0 = maph > 18 ? maph - 19 : 0;
        for (i = r0; i < maph; i++) load_row(i);
        SCX_REG = 0; SCY_REG = (uint8_t)cam;
    }
    load_font_col(D[H_HUDCOL] & 3, D[H_HUDCOL] >> 2); hud_win(); SHOW_WIN;
    emax = D[H_ENERGY]; if (!keep_en || !(D[H_NEXTLV] & 1)) energy = emax; keep_en = 1; for (i = 0; i < NIT; i++) it_y[i] = 0;
    for (i = 0; i < NPB; i++) pb_y[i] = 0;
    for (i = 0; i < NEB; i++) eb_y[i] = 0;
    for (i = 0; i < NEN; i++) e_st[i] = 0;
    px = latmid - 8; py = fwdmax - 8; clamp_player(); pinv = 90; pdead = 0; pfire = 0;
    boss_on = 0; boss_done = 0; boss_wait = 0;
    { uint8_t ht = hud_top, e0 = ev_line[0]; hud_top = 0; ev_line[0] = 200; LYC_REG = 200; // no raster effects during the transition
      scr_on(); hud_top = ht; ev_line[0] = e0; }
    hud_win(); hud_dirty = 1; draw_hud(); SHOW_WIN;
    music(D[H_MSTAGE]);
}

uint8_t demo, demo_j; uint16_t demo_t;
// returns 1 = cleared, 0 = game over
void stop_parallax(void) { ly_restore(); LYC_REG = 200; band_n = 0; par_on = 0; ev_line[0] = 200; if (hud_top) HIDE_WIN; else SHOW_WIN; hud_top = 0; }
uint8_t play(void) {
    uint8_t clear_t = 0, i, any;
    uint8_t sspd;
    start_level();
    sspd = D[H_SCROLL];
    while (1) {
        vsync();
        { uint8_t sx = 0; if (hz) sx = (uint8_t)(((uint16_t)(maph - 20) << 3) - cam); else SCY_REG = (uint8_t)cam;
          if (par_on || hud_top) frame_events(sx); else if (hz) SCX_REG = sx; }
        if (ly_n) ly_tick();
        if (hud_dirty) { draw_hud(); hud_dirty = 0; }
        frame++; anim_tick();
        update_joy();
        if (demo) { // attract mode: any button ends it; an autopilot plays
            if (joy || ++demo_t > 1500) return 0;
            ojoy = demo_j; joy = demo_j = autopilot();
        }
        if (PRESSED(J_START)) { pause_game(); SETBANK(2 + stage); } // pause (bank 1)
        // scroll
        scroll_px = 0;
        if (cam) {
            scrollacc += sspd;
            while (scrollacc >= 4 && cam) {
                scrollacc -= 4; cam--; scroll_px++; ly_scr++;
                if (hz) { uint16_t sx = ((uint16_t)(maph - 20) << 3) - cam; if ((sx & 7) == 0 && (sx >> 3) + 20 < maph) load_col((uint8_t)((sx >> 3) + 20)); }
                else if ((cam & 7) == 0 && cam >= 8) load_row((uint8_t)((cam >> 3) - 1));
            }
        }
        // waves
        while (wave_i < nwaves && WAVES[wave_i << 2] >= (uint8_t)(cam >> 3)) {
            spawn_row = WAVES[wave_i << 2]; spawn_enemy(WAVES[(wave_i << 2) + 1], WAVES[(wave_i << 2) + 2]);
            wave_i++;
        }
        // boss / end
        if (!cam && wave_i >= nwaves && !boss_on && !boss_done) {
            any = 0; for (i = 0; i < NEN; i++) if (e_st[i]) any = 1;
            boss_wait++;
            if (!any || boss_wait > 240) {
                if (D[H_BOSS]) {
                    for (i = 0; i < NEN; i++) e_st[i] = 0;
                    boss_on = 1; boss_hp = D[H_BOSSHP]; if (!boss_hp) boss_hp = 1; boss_x = 64 << 8; boss_y = 0; boss_vx = 0x90; boss_ph = 0; boss_t = 0; boss_flash = 0; b_fire = 90; b_bn = 0;
                    hide_sprites_from(S_ENEMY); hud_dirty = 1; sfx(6); music(D[H_MBOSS]); it_y[0] = it_y[1] = 0;
                    pt_n = PARTS[0]; if (pt_n > NPART) pt_n = NPART; pt_shields = 0;
                    if (pt_n) set_sprite_data(T_ENEMY, pt_n << 2, SD + 0x2000);
                    for (i = 0; i < pt_n; i++) { pt_hp[i] = PARTS[2 + (i << 3)]; pt_fl[i] = 0; if (PARTS[1 + (i << 3)] == 1) pt_shields++; }
                } else boss_done = 1;
            }
        }
        update_player();
        update_bullets();
        if (boss_on) update_boss(); else update_enemies();
        update_items();
        if (pdead == 255) return 0;
        if (boss_done) {
            if (++clear_t > 100) return 1;
        }
        if (score > hiscore) hiscore = score;
    }
}

void setup_mode(void) {
    hz = D[H_DIR] ? 1 : 0;
    if (hz) { latmax = 128; fwdmax = 160; edesp = 184; ebdesp = 184; latmid = 72; bossmax = 96; }
    else { latmax = 152; fwdmax = 136; edesp = 168; ebdesp = 160; latmid = 88; bossmax = 132; }
}
void stage_intro(void) {
    uint8_t t[2], n, i;
    if (nstages < 2) return;
    SETBANK(2 + stage);
    screen_prep();
    put_text_bkg(6, 6, "STAGE"); t[0] = FONT0 + 1 + ((stage + 1) / 10); t[1] = FONT0 + 1 + ((stage + 1) % 10);
    if (stage + 1 < 10) set_bkg_tiles(12, 6, 1, 1, t + 1); else set_bkg_tiles(12, 6, 2, 1, t);
    for (n = 0; n < 14 && SD[18 + n]; n++) txt[n] = SD[18 + n];
    while (n && txt[n - 1] == ' ') n--;
    for (i = 0; i < n; i++) txt[i] = chr2tile(txt[i]);
    if (n) set_bkg_tiles((20 - n) >> 1, 9, n, 1, txt);
    scr_on();
    for (i = 0; i < 110; i++) { vsync(); update_joy(); if (PRESSED(J_A) || PRESSED(J_START)) break; }
}
void main(void) {
    NR52_REG = 0x80; NR50_REG = 0x77; NR51_REG = 0xFF;
    DISPLAY_OFF;
    SETBANK(1);
    { uint8_t k; for (k = 0; k < 128; k++) HD[k] = B1[k]; }
    nstages = HD[H_NSTAGES]; if (!nstages) nstages = 1;
    LCDC_REG = 0x63; // win map 9C00, win on, BG tiles 8800 mode, 8x8 obj, obj on, bg on (display off)
    BGP_REG = D[H_BGP]; OBP0_REG = D[H_OBP0]; OBP1_REG = D[H_OBP1];
    set_sprite_data(0, 128, SPR_TILES);
    load_font();   // 0x8800 block, shared with BG 128+
    set_data((uint8_t *)0x9000, BG_TILES, 2048);  // BG tiles 0..127
    SHOW_SPRITES; SHOW_BKG;
    ev_line[0] = 200; CRITICAL { STAT_REG = 0x40; LYC_REG = 200; add_LCD(lcd_isr); add_VBL(vbl_isr); }
    set_interrupts(VBL_IFLAG | LCD_IFLAG);
    hiscore = 0;
    if (HD[H_SNDTEST]) { DISPLAY_ON; if (HD[H_SNDTEST] & 0x80) sfx_req = HD[H_SNDTEST] & 0x7F; else m_req = HD[H_SNDTEST] - 1; while (1) { vsync(); update_joy(); if (PRESSED(J_A)) sfx_req = HD[H_SNDTEST] & 0x7F; } }
    setup_mode();
    save_load_hi();
    splash();
    while (1) {
        score = 0; lives = D[H_LIVES]; if (lives) lives--; loop = 0; pshot = D[H_SHOT]; pspd = D[H_PSPEED];
        stage = 0;
        { uint8_t r = title();
          if (r == 2) { // demo
              uint16_t hs = hiscore; stage = D[H_DEMOST]; if (stage >= nstages) { static uint8_t dn; dn += 3; stage = DIV_REG + dn; while (stage >= nstages) stage -= nstages; } // 255 = random (DIV alone repeats after power-on)
              demo = 1; demo_t = 0; demo_j = 0; play(); stop_parallax(); demo = 0; hiscore = hs; continue;
          }
          if (r) save_resume(); else story(); }
        pshot = D[H_SHOT]; pspd = D[H_PSPEED]; keep_en = 0;
        while (1) {
            uint8_t won;
            stage_intro();
            won = play(); stop_parallax();
            if (won) {
                { uint8_t k = D[H_NEXTLV] >> 1, L = D[H_LIVES] ? D[H_LIVES] - 1 : 0; if (k == 1 && lives < L) lives = L; else if (k == 2 && lives < 8) lives++; }
                stage++;
                if (stage >= nstages) {
                    stage = 0; loop++;
                    save_write(1);
                    music(D[H_MWIN]);
                    if (D[H_WINCUST]) map_screen(WINMAP, 1);
                    else text_screen((const char *)(nstages > 1 ? 5 : 6), (const char *)(loop == 1 ? 8 : 9), 1);
                } else save_write(1);
            } else {
                save_write(255);
                music(D[H_MOVER]);
                if (D[H_GOCUST]) map_screen(GOMAP, 1);
                else text_screen((const char *)7, 0, 1);
                break;
            }
        }
    }
}
