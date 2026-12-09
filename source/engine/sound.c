#pragma bank 2
// 4Shade sound driver: 4-channel tracker music + designable sound effects.
// Lives in its own ROM bank (the exporter copies this code to the music bank and puts the song data after it).
// The game only writes m_req / sfx_req (plain RAM); mus_update() runs from the VBlank interrupt with this bank mapped.
#include <gb/gb.h>
#include <stdint.h>

#define MB ((const uint8_t *)0x5000)   /* music data base inside the bank */
#define M_SONGS (MB + 0x02)              /* 16 x u16 offsets from MB */
#define M_INS   (MB + 0x22)              /* 16 instruments x 8 bytes */
#define M_WAVES (MB + 0xA2)              /* 8 waves x 16 bytes */
#define M_SFX   (MB + 0x122)             /* 16 x u16 offsets */
#define M_PATS  (MB + 0x142)             /* 64 x u16 offsets */
#define ROWS 32

extern uint8_t m_req, sfx_req, m_row, m_ord, m_cur;

static const uint16_t ftab[72] = {
    44, 156, 262, 363, 457, 547, 631, 710, 786, 854, 923, 986,
    1046, 1102, 1155, 1205, 1253, 1297, 1339, 1379, 1417, 1452, 1486, 1517,
    1546, 1575, 1602, 1627, 1650, 1673, 1694, 1714, 1732, 1750, 1767, 1783,
    1798, 1812, 1825, 1837, 1849, 1860, 1871, 1881, 1890, 1899, 1907, 1915,
    1923, 1930, 1936, 1943, 1949, 1954, 1959, 1964, 1969, 1974, 1978, 1982,
    1985, 1988, 1992, 1995, 1998, 2001, 2004, 2006, 2009, 2011, 2013, 2015 };

static uint8_t m_on, m_tempo, m_tick, m_len, m_loop, m_brk;
static const uint8_t *m_song;
static uint8_t c_ins[4], c_note[4], c_fx[4], c_par[4], c_wave = 0xFF, c_vol[4];
static uint16_t c_freq[4];
static uint8_t sx_on, sx_ch, sx_n, sx_i, sx_t;
static const uint8_t *sx_p;

static const uint8_t *P16(const uint8_t *t, uint8_t i) { const uint8_t *q = t + (i << 1); return MB + (q[0] | ((uint16_t)q[1] << 8)); }

static void hw_freq(uint8_t ch, uint16_t f, uint8_t trig, uint8_t lenon) {
    uint8_t hi = (uint8_t)(f >> 8) & 7; if (trig) hi |= 0x80; if (lenon) hi |= 0x40;
    if (ch == 0) { NR13_REG = (uint8_t)f; NR14_REG = hi; }
    else if (ch == 1) { NR23_REG = (uint8_t)f; NR24_REG = hi; }
    else if (ch == 2) { NR33_REG = (uint8_t)f; NR34_REG = hi; }
}
static void load_wave(uint8_t w) {
    const uint8_t *s = M_WAVES + ((w & 7) << 4); uint8_t i;
    NR30_REG = 0; for (i = 0; i < 16; i++) ((volatile uint8_t *)0xFF30)[i] = s[i];
    c_wave = w;
}
// instrument: [0] type 0 pulse 1 wave 2 noise, [1] duty<<6 | len, [2] envelope (NRx2), [3] sweep (NR10),
//             [4] wave index, [5] wave volume (0-3), [6] flags bit0 = use length
static void play_note(uint8_t ch, uint8_t note, uint8_t vol) {
    const uint8_t *I = M_INS + ((c_ins[ch] & 15) << 3);
    uint8_t env = I[2], lenon = I[6] & 1;
    if (vol != 0xFF) env = (vol << 4) | (env & 15);
    c_vol[ch] = env >> 4;
    if (note == 0x7F) { // note off
        if (sx_on && sx_ch == ch) return;
        if (ch == 0) { NR12_REG = 0; NR14_REG = 0x80; } else if (ch == 1) { NR22_REG = 0; NR24_REG = 0x80; }
        else if (ch == 2) NR30_REG = 0; else { NR42_REG = 0; NR44_REG = 0x80; }
        return;
    }
    if (ch == 3) {
        c_freq[3] = note;
        if (sx_on && sx_ch == 3) return;
        NR41_REG = I[1] & 63; NR42_REG = env; NR43_REG = note < 64 ? (uint8_t)(((note >> 2) << 4) | (note & 3) | (I[1] & 0x80 ? 8 : 0)) : 0x77; NR44_REG = lenon ? 0xC0 : 0x80;
        return;
    }
    if (note > 72) note = 72;
    c_freq[ch] = ftab[note - 1];
    if (sx_on && sx_ch == ch) return;
    if (ch == 0) { NR10_REG = I[3]; NR11_REG = I[1]; NR12_REG = env; }
    else if (ch == 1) { NR21_REG = I[1]; NR22_REG = env; }
    else { if (c_wave != I[4]) load_wave(I[4]); NR30_REG = 0x80; NR31_REG = I[1] & 63; NR32_REG = ((vol != 0xFF ? (vol > 10 ? 1 : vol > 5 ? 2 : vol ? 3 : 0) : I[5]) & 3) << 5; }
    hw_freq(ch, c_freq[ch], 1, lenon);
}
static void song_start(uint8_t s) {
    uint8_t ch;
    if (s >= MB[1]) { m_on = 0; return; }
    m_song = P16(M_SONGS, s); m_tempo = m_song[0]; m_len = m_song[1]; m_loop = m_song[2];
    if (!m_tempo) m_tempo = 6;
    m_ord = 0; m_row = 0; m_tick = 0; m_on = m_len ? 1 : 0; m_cur = s; m_brk = 0;
    for (ch = 0; ch < 4; ch++) { c_ins[ch] = 1; c_fx[ch] = 0; c_note[ch] = 0; }
}
static void do_row(void) {
    const uint8_t *pat = P16(M_PATS, m_song[3 + m_ord]) + (uint16_t)m_row * 12;
    uint8_t ch, n, ie, pr, fx;
    for (ch = 0; ch < 4; ch++, pat += 3) {
        n = pat[0]; ie = pat[1]; pr = pat[2]; fx = ie & 15;
        if (ie >> 4) c_ins[ch] = ie >> 4;
        c_fx[ch] = fx; c_par[ch] = pr;
        if (fx == 0xF && pr) m_tempo = pr;
        if (fx == 0xD) m_brk = 1;
        if (n) { c_note[ch] = n; play_note(ch, n, fx == 0xC ? (pr & 15) : 0xFF); }
        else if (fx == 0xC && c_note[ch] && c_note[ch] != 0x7F) play_note(ch, c_note[ch], pr & 15);
    }
}
static void do_fx(void) {
    uint8_t ch, fx, pr, n;
    for (ch = 0; ch < 3; ch++) {
        fx = c_fx[ch]; pr = c_par[ch]; n = c_note[ch];
        if (!n || n == 0x7F || (sx_on && sx_ch == ch)) continue;
        if (fx == 1 && pr) { // arpeggio
            uint8_t k = m_tick % 3, o = k == 0 ? 0 : k == 1 ? (pr >> 4) : (pr & 15), nn = n + o; if (nn > 72) nn = 72;
            hw_freq(ch, ftab[nn - 1], 0, 0);
        } else if (fx == 2 || fx == 3) { // slide up / down
            if (fx == 2) { c_freq[ch] += pr; if (c_freq[ch] > 2040) c_freq[ch] = 2040; } else { c_freq[ch] = c_freq[ch] > pr ? c_freq[ch] - pr : 1; }
            hw_freq(ch, c_freq[ch], 0, 0);
        } else if (fx == 4 && pr) { // vibrato: x speed, y depth
            uint8_t ph = (m_tick * (pr >> 4) + m_row * m_tempo * (pr >> 4)) & 15; int8_t d = (int8_t)(pr & 15);
            int16_t o = ph < 4 ? ph : ph < 12 ? 8 - ph : (int16_t)ph - 16; hw_freq(ch, c_freq[ch] + o * d, 0, 0);
        }
    }
}
// sfx: [0] channel (0 pulse, 3 noise), [1] steps, then 4 bytes per step: frames, note, envelope, duty<<6|sweep(pulse) or noise flags
static void sfx_step(void) {
    const uint8_t *s = sx_p + 2 + (sx_i << 2);
    sx_t = s[0] ? s[0] : 1;
    if (sx_ch == 0) { NR10_REG = s[3] & 0x7F; NR11_REG = s[3] & 0xC0; NR12_REG = s[2]; { uint16_t f = ftab[(s[1] ? s[1] : 1) - 1]; NR13_REG = (uint8_t)f; NR14_REG = 0x80 | ((f >> 8) & 7); } }
    else { NR41_REG = 0; NR42_REG = s[2]; NR43_REG = s[1]; NR44_REG = 0x80; }
}
static void sfx_end(void) {
    uint8_t ch = sx_ch; sx_on = 0;
    if (ch == 0) { NR10_REG = 0; NR12_REG = 0; NR14_REG = 0x80; } else { NR42_REG = 0; NR44_REG = 0x80; }
    if (m_on && c_note[ch] && c_note[ch] != 0x7F) play_note(ch, c_note[ch], 0xFF); // give the channel back to the music
}
void mus_update(void) {
    if (m_req != 0xFF) {
        uint8_t r = m_req; m_req = 0xFF;
        if (r == 0xFE) { m_on = 0; m_cur = 0xFF; NR12_REG = 0; NR14_REG = 0x80; NR22_REG = 0; NR24_REG = 0x80; NR30_REG = 0; NR42_REG = 0; NR44_REG = 0x80; }
        else if (r != m_cur || !m_on) song_start(r);
    }
    if (sfx_req != 0xFF) {
        uint8_t k = sfx_req; sfx_req = 0xFF;
        if (k < 16) { const uint8_t *q = M_SFX + (k << 1); if (q[0] | q[1]) {
            if (sx_on) sfx_end();
            sx_p = MB + (q[0] | ((uint16_t)q[1] << 8)); sx_ch = sx_p[0] ? 3 : 0; sx_n = sx_p[1]; sx_i = 0;
            if (sx_n) { sx_on = 1; sfx_step(); } } }
    }
    if (m_on) {
        if (m_tick == 0) do_row(); else do_fx();
        if (++m_tick >= m_tempo) {
            m_tick = 0;
            if (++m_row >= ROWS || m_brk) { m_row = 0; m_brk = 0;
                if (++m_ord >= m_len) { if (m_loop == 0xFF) { m_on = 0; m_ord = 0; m_cur = 0xFF; NR12_REG = 0; NR14_REG = 0x80; NR22_REG = 0; NR24_REG = 0x80; NR30_REG = 0; NR42_REG = 0; NR44_REG = 0x80; return; } m_ord = m_loop < m_len ? m_loop : 0; } }
        }
    }
    if (sx_on && --sx_t == 0) { if (++sx_i >= sx_n) sfx_end(); else sfx_step(); }
}
