#include "lib.h"
/* music and effects driver for the SN76489: 3 tones + noise. Called once per frame from the NMI. */
#define NOTE_OFF 0x7F
typedef struct { u8 note, vol, env, cnt, wait, fx, prm, t; const u8 *p; u16 per; } ch_t;
static ch_t ch[4];
static u8 m_tempo, m_cnt, m_len, m_loop, m_new; static const u8 *m_song;
u8 m_cur, m_ord, m_row;
static u8 x_new, x_cur, x_n, x_len, x_vol, x_env, x_cnt, x_ch, x_sw; static const u8 *x_p; static u16 x_per;
static u8 shad[4], nmode;
/* tone periods of the 72 notes (the chip cannot reach the first ones: they sound an octave higher) */
static const u16 ptab[73] = { 0, 855, 807, 762, 719, 678, 640, 604, 570, 538, 1017, 960, 906, 855, 807, 762, 719, 678, 640, 604, 570, 538, 508, 480, 453, 427, 403, 381, 359, 339, 320, 302, 285, 269, 254, 240, 226, 213, 201, 190, 179, 169, 160, 151, 142, 134, 127, 120, 113, 106, 100, 95, 89, 84, 80, 75, 71, 67, 63, 60, 56, 53, 50, 47, 44, 42, 40, 37, 35, 33, 31, 30, 28 };
#define period(n) ptab[(n) > 72 ? 72 : (n)]
static void setvol(u8 c, u8 v) { v = 0x90 | (c << 5) | (15 - v); if (shad[c] != v) { shad[c] = v; psg(v); } }
static void setper(u8 c, u16 p) { if (p > 1023) p = 1023; psg(0x80 | (c << 5) | ((u8)p & 15)); psg((u8)(p >> 4)); }
static void setnoise(u8 m) { m = 0xE0 | m; if (nmode != m) { nmode = m; psg(m); } }

void snd_init(void) { u8 i; m_cur = m_new = 255; x_cur = x_new = 255; for (i = 0; i != 4; i++) { shad[i] = 0; setvol(i, 0); } }
void music(u8 n) { if (CFG->sound || CFG->boot == 1) m_new = n; }
void sfx(u8 n) { if (CFG->sound || CFG->boot == 1) x_new = n; }

static const u16 *mhead(void) { return (const u16 *)CFG->music.p; }   /* [songs][instruments][effects][patterns] */

static void openpat(void) {
  u8 i; const u16 *q = (const u16 *)(mhead()[3] + ((u16)m_song[3 + m_ord] << 3));
  for (i = 0; i != 4; i++) { ch[i].p = (const u8 *)q[i]; ch[i].wait = 0; }
  m_row = 0;
}
static u8 decay(u8 v, u8 env, u8 *cnt) {   /* env: bit3 = grow, bits 0-2 = frames per step */
  u8 s = env & 7; if (!s) return v;
  if (++*cnt >= s) { *cnt = 0; if (env & 8) { if (v < 15) v++; } else if (v) v--; }
  return v;
}

/* envelopes, effects and register writes of the four channels; in assembler because it runs on every frame */
static void chans(void) __naked {
__asm
	push	ix
	ld	ix, #_ch
	ld	c, #0
101$:	ld	a, 2 (ix)		; envelope
	and	#7
	jr	z, 104$
	ld	b, a
	inc	3 (ix)
	ld	a, 3 (ix)
	cp	b
	jr	c, 104$
	ld	3 (ix), #0
	ld	a, 1 (ix)
	bit	3, 2 (ix)
	jr	z, 102$
	cp	#15
	jr	nc, 104$
	inc	a
	jr	103$
102$:	or	a
	jr	z, 104$
	dec	a
103$:	ld	1 (ix), a
104$:	ld	a, (_x_cur)		; an effect owns the channel
	inc	a
	jr	z, 105$
	ld	a, (_x_ch)
	cp	c
	jp	z, 130$
105$:	ld	a, 0 (ix)
	or	a
	jp	z, 120$
	ld	b, a
	ld	a, c
	cp	#3
	jr	nz, 106$
	ld	a, b			; noise
	or	#0xE0
	ld	hl, #_nmode
	cp	(hl)
	jp	z, 120$
	ld	(hl), a
	out	(0xFF), a
	jp	120$
106$:	ld	l, 10 (ix)
	ld	h, 11 (ix)
	ld	a, 5 (ix)
	or	a
	jp	z, 119$
	dec	a
	jr	z, 107$
	dec	a
	jr	z, 109$
	dec	a
	jr	z, 110$
	dec	a
	jp	nz, 119$
	ld	a, 6 (ix)		; 4 vibrato: triangle of t * speed
	rrca
	rrca
	rrca
	rrca
	and	#15
	jr	z, 119$
	ld	b, a
	xor	a
111$:	add	a, 7 (ix)
	djnz	111$
	and	#31
	cp	#16
	jr	c, 112$
	cpl
	add	a, #32
112$:	ld	d, a
	ld	a, 6 (ix)
	and	#15
	jr	z, 119$
	ld	b, a
	xor	a
113$:	add	a, d
	djnz	113$
	rrca
	rrca
	rrca
	and	#31
	ld	e, a
	ld	d, #0
	add	hl, de
	jr	119$
107$:	ld	a, 7 (ix)		; 1 arpeggio: note, +x, +y
	or	a
	jr	z, 119$
	dec	a
	ld	a, 6 (ix)
	jr	nz, 108$
	rrca
	rrca
	rrca
	rrca
108$:	and	#15
	add	a, 0 (ix)
	cp	#73
	jr	c, 114$
	ld	a, #72
114$:	ld	l, a
	ld	h, #0
	add	hl, hl
	ld	de, #_ptab
	add	hl, de
	ld	a, (hl)
	inc	hl
	ld	h, (hl)
	ld	l, a
	jr	119$
109$:	ld	e, 6 (ix)		; 2 slide up
	ld	d, #0
	or	a, a
	sbc	hl, de
	jr	c, 116$
	ld	a, h
	or	a
	jr	nz, 115$
	ld	a, l
	cp	#20
	jr	nc, 115$
116$:	ld	hl, #20
	jr	115$
110$:	ld	e, 6 (ix)		; 3 slide down
	ld	d, #0
	add	hl, de
	ld	a, h
	cp	#4
	jr	c, 115$
	ld	hl, #1023
115$:	ld	10 (ix), l
	ld	11 (ix), h
119$:	ld	a, h			; tone registers
	cp	#4
	jr	c, 117$
	ld	hl, #1023
117$:	ld	a, c
	rrca
	rrca
	rrca
	ld	b, a
	ld	a, l
	and	#15
	or	b
	or	#0x80
	out	(0xFF), a
	add	hl, hl
	add	hl, hl
	add	hl, hl
	add	hl, hl
	ld	a, h
	out	(0xFF), a
120$:	ld	a, c			; volume, only when it changes
	rrca
	rrca
	rrca
	or	1 (ix)
	xor	#0x9F
	ld	hl, #_shad
	ld	e, c
	ld	d, #0
	add	hl, de
	cp	(hl)
	jr	z, 130$
	ld	(hl), a
	out	(0xFF), a
130$:	inc	7 (ix)
	ld	a, 5 (ix)
	dec	a
	jr	nz, 131$
	ld	a, 7 (ix)
	cp	#3
	jr	c, 131$
	ld	7 (ix), #0
131$:	ld	de, #12
	add	ix, de
	inc	c
	ld	a, c
	cp	#4
	jp	nz, 101$
	pop	ix
	ret
__endasm;
}

void snd_tick(void) {
  u8 i, v; ch_t *c;
  if (CFG->music.p == 0) return;
  rawbank(CFG->music.bank);
  if (m_new != 254 && m_new != m_cur) {
    m_cur = m_new;
    for (i = 0, c = ch; i != 4; i++, c++) { c->note = 0; c->vol = 0; c->env = 0; c->fx = 0; }
    if (m_cur != 255) { m_song = (const u8 *)((const u16 *)mhead()[0])[m_cur]; m_tempo = m_song[0]; m_len = m_song[1]; m_loop = m_song[2]; m_ord = 0; m_cnt = 0; m_row = 0; openpat(); }
  }
  /* ---- rows ---- */
  if (m_cur != 255) {
    u8 brk = 0;
    if (!m_cnt) {
      m_cnt = m_tempo;
      for (i = 0, c = ch; i != 4; i++, c++) {
        u8 n, f;
        if (c->wait) { c->wait--; continue; }
        n = *c->p++;
        if (n & 0x80) { c->wait = (n & 0x7F) - 1; continue; }
        f = *c->p++;
        c->t = 0;
        if (n == NOTE_OFF) { c->vol = 0; c->env = 0; c->note = 0; }
        else if (n) {
          c->note = n; c->fx = 0;
          if (f >> 4) { const u8 *q = (const u8 *)mhead()[1] + (u8)((f >> 4) - 1) * 4; c->vol = q[0] >> 4; c->env = q[0] & 15; c->cnt = 0; c->fx = q[1]; c->prm = q[2]; }
          if (i != 3) c->per = period(n);
        }
        f &= 15;
        if (f) {
          v = *c->p++;
          switch (f) { case 12: c->vol = v & 15; break; case 13: brk = 1; break; case 15: if (v) { m_tempo = v; m_cnt = v; } break; default: c->fx = f; c->prm = v; }
        }
      }
    }
    if (!--m_cnt) {
      if (++m_row == 32 || brk) {
        if (++m_ord == m_len) { if (m_loop == 255) { m_new = 255; m_ord = 0; } else m_ord = m_loop; }
        if (m_new == m_cur) openpat();
      }
    }
  }
  /* ---- effects ---- */
  if (x_new != 255) {
    const u16 *t = (const u16 *)mhead()[2]; x_p = (const u8 *)t[x_new]; x_cur = x_new; x_new = 255;
    if (x_p) { x_ch = *x_p++; x_n = *x_p++; x_len = 0; nmode = 0; } else x_cur = 255;
  }
  if (x_cur != 255) {
    if (!x_len) {
      if (!x_n) { x_cur = 255; nmode = 0; }
      else { x_n--; x_len = x_p[0]; x_vol = x_p[2] >> 4; x_env = x_p[2] & 15; x_cnt = 0; x_sw = x_p[3]; if (x_ch == 3) setnoise(x_p[1]); else x_per = period(x_p[1]); x_p += 4; }
    }
    if (x_cur != 255) {
      x_len--; x_vol = decay(x_vol, x_env, &x_cnt);
      if (x_ch != 3) { setper(x_ch, x_per); x_per += (i8)x_sw; if (x_per > 1023) x_per = (x_sw & 0x80) ? 20 : 1023; if (x_per < 20) x_per = 20; }
      setvol(x_ch, x_vol);
    }
  }
  chans();
  rawbank(curbank);
}
