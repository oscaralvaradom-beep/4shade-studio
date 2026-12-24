; CVCreator · cartridge header, startup, NMI and low level VDP access (no BIOS calls: only the boot jump is used)
	.module crt0
	.globl _main
	.globl _tick
	.globl _nspr
	.globl _sat
	.area _HEADER (ABS)
	.org 0x8000
	.db 0x55, 0xAA		; 55AA = start at once, skip the BIOS title screen
	.dw 0, 0, 0, 0
	.dw start
	ret
	nop
	nop
	ret
	nop
	nop
	ret
	nop
	nop
	ret
	nop
	nop
	ret
	nop
	nop
	ret
	nop
	nop
	ei
	reti
	.org 0x8021
	jp nmi
	.ascii "CVCREATOR"
	.org 0x8040
	.ds 0xC0		; configuration block, filled in by the editor
	.area _HOME
	.area _CODE
	.area _GAME		; game code goes last: library helpers must stay below C000
	.area _INITIALIZER
	.area _GSINIT
	.area _GSFINAL
	.area _DATA
	.area _INITIALIZED
	.area _BSEG
	.area _BSS
	.area _HEAP
	.area _CODE
start:
	di
	im	1
	ld	sp, #0x7400
	in	a, (0xBF)
	ld	a, #0x82
	out	(0xBF), a
	ld	a, #0x81
	out	(0xBF), a
	ld	hl, #0x7000
	ld	de, #0x7001
	ld	bc, #0x03EF
	ld	(hl), #0
	ldir
	ld	a, #0x9F	; silence
	out	(0xFF), a
	ld	a, #0xBF
	out	(0xFF), a
	ld	a, #0xDF
	out	(0xFF), a
	ld	a, #0xFF
	out	(0xFF), a
	call	_main
	jr	start

nmi:
	push	af
	ld	a, (_lock)
	or	a
	jr	nz, 1$
	call	dotick
	pop	af
	retn
1$:	ld	a, #1		; main code is half way through an address write: finish it first
	ld	(_pend), a
	pop	af
	retn

dotick:
	in	a, (0xBF)
	ld	(_vstat), a
	push	bc
	push	de
	push	hl
	push	ix
	push	iy
	ld	a, (_idle)	; main code is waiting: this is the moment to send the sprites
	or	a
	jr	z, 1$
	xor	a
	out	(0xBF), a
	ld	a, #0x5B
	out	(0xBF), a
	ld	a, (_nspr)
	cp	#128
	jr	nc, 2$
	inc	a
2$:	ld	b, a
	ld	c, #0xBE
	ld	hl, #_sat
	otir
1$:	call	_tick
	pop	iy
	pop	ix
	pop	hl
	pop	de
	pop	bc
	ret

; void vaddr(u16 a)  : a | 0x4000 to write, plain to read
_vaddr::
	ld	a, #1
	ld	(_lock), a
	ld	a, l
	out	(0xBF), a
	ld	a, h
	out	(0xBF), a
	xor	a
	ld	(_lock), a
	ld	a, (_pend)
	or	a
	ret	z
	xor	a
	ld	(_pend), a
	jr	dotick
; void vreg(u8 r, u8 v)
_vreg::
	or	a, #0x80
	ld	h, a
	jr	_vaddr
; void vwrite(const u8 *src, u16 n) : HL, DE. Safe at any time (31+ T-states between bytes)
_vwrite::
	ld	b, e
	ld	a, d
	inc	e
	dec	e
	jr	z, 1$
	inc	a
1$:	ld	d, a
	ld	c, #0xBE
2$:	outi
	nop
	jp	nz, 2$
	dec	d
	jr	nz, 2$
	ret
; void vread(u8 *dst, u8 n)
_vread::
	pop	de
	dec	sp
	pop	bc
	push	de
	ld	c, #0xBE
	nop
	nop
1$:	ini
	nop
	jp	nz, 1$
	ret
; void vfill(u8 v, u16 n) : A, DE
_vfill::
	ld	c, a
1$:	ld	a, c
	out	(0xBE), a
	dec	de
	ld	a, d
	or	a, e
	jr	nz, 1$
	ret
; void vput(u8 v)
_vput::
	out	(0xBE), a
	ret
; u8 vpeek(u16 a)
_vpeek::
	call	_vaddr
	nop
	nop
	nop
	nop
	nop
	in	a, (0xBE)
	ret
; u8 tat(u8 x, u8 y) : behaviour of the background cell under a playfield pixel (A, L)
_tat::
	ld	c, a
	ld	a, l
	cp	#176
	jr	c, 1$
	cp	#208
	ld	a, #0
	ret	c
1$:	ld	hl, #_yscr
	add	a, (hl)
	ld	b, a
	and	#0xF8
	ld	l, a
	ld	h, #0x06
	add	hl, hl
	add	hl, hl
	ld	a, c
	rrca
	rrca
	rrca
	and	#31
	or	l
	ld	l, a
	call	_vpeek
	ld	e, a
	ld	hl, #_attrn
	cp	(hl)
	ld	a, #0
	ret	nc
	ld	d, a
	ld	hl, (_attr)
	add	hl, de
	ld	(_tatp), hl
	ld	a, (_attrb)
	or	a
	jr	nz, 2$
	ld	a, (hl)
	ret
2$:	ld	c, a		; bitmap rooms: 192 entries for each third of the screen, in a data bank
	ld	a, b
	and	#0xC0
	ld	e, a
	add	hl, de
	add	hl, de
	add	hl, de
	ld	(_tatp), hl
	ex	de, hl
	ld	a, c
	call	_setbank
	ld	a, (de)
	ld	d, a
	xor	a
	call	_setbank
	ld	a, d
	ret
; u8 sol(u8 x, u8 y) : 1 when the cell is solid
_sol::
	call	_tat
	cp	#5
	ld	a, #0
	ret	c
	inc	a
	ret
; void psg(u8 v)
_psg::
	out	(0xFF), a
	ret
; void setbank(u8 b)
_setbank::
	ld	(_curbank), a
; void rawbank(u8 b)
_rawbank::
	ld	hl, #_bankbase
	add	a, (hl)
	ld	l, a
	ld	h, #0xFF
	ld	a, (hl)
	ret
; u8 joyraw(u8 port) : port 0xFC / 0xFF, returns the raw byte
_joyraw::
	ld	c, a
	in	a, (c)
	ret
_joymode::
	out	(0xC0), a
	ret
_padmode::
	out	(0x80), a
	ret
; u8 rev(u8 v) : mirror the bits of a byte
_rev::
	ld	b, #8
	ld	c, a
1$:	rr	c
	rla
	djnz	1$
	ret
	.area _DATA
_lock::	.ds 1
_pend::	.ds 1
_idle::	.ds 1
_vstat::	.ds 1
_curbank::	.ds 1
_bankbase::	.ds 1
_yscr::	.ds 1
_attr::	.ds 2
_attrn::	.ds 1
_attrb::	.ds 1
_tatp::	.ds 2
