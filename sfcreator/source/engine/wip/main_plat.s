; SFCreator engine for the Super Nintendo: start-up, interrupts, loading, screens and shared routines.
.include "defs.inc"

.segment "ZP": zeropage
t0: .res 2
t1: .res 2
t2: .res 2
t3: .res 2
t4: .res 2
t5: .res 2
t6: .res 2
t7: .res 2
t8: .res 2
t9: .res 2
ta: .res 2
tb: .res 2
p0: .res 4
p1: .res 4
p2: .res 4
spr: .res 4            ; bank of the sprite tables of this level
camx: .res 2
camy: .res 2
frame: .res 2
pad: .res 2
padn: .res 2
rnd: .res 2
genre: .res 2
state: .res 2          ; 0 playing, 1 died, 2 cleared, 3 lost, 4 warp
vready: .res 2
me: .res 2
n0: .res 2             ; only for the NMI
n1: .res 2

.segment "BSS"
oam: .res 512
oamhi: .res 32
hit9: .res 128         ; ninth bit of X and size of every sprite, packed at the end
.define ACT(n) n: .res NA*2
ACT a_kind
ACT a_type
ACT a_x
ACT a_xf
ACT a_y
ACT a_yf
ACT a_vx
ACT a_vy
ACT a_sp
ACT a_fr
ACT a_an
ACT a_flip
ACT a_hp
ACT a_t
ACT a_st
ACT a_obj
ACT a_inv
ACT a_sh
ACT a_x0
ACT a_y0
ACT a_x1
ACT a_y1
ACT a_gnd
ACT a_slp
ACT a_arg
ACT a_scr
actors_end:
cfg: .res 128
lv: .res 160
LV_w = lv
LV_h = lv+2
rowptr: .res 256
blkbeh: .res 256
objst: .res 256        ; 0 waiting, 1 on screen, 2 gone
lives: .res 2
score: .res 2
scoreh: .res 2
coins: .res 2
keys: .res 2
energy: .res 2
emax: .res 2
weap: .res 2
level: .res 2
hudd: .res 2           ; the counters changed
txtd: .res 2           ; quarters of the text layer to copy
bright: .res 2
oamx: .res 2
s_fr: .res 2
s_fl: .res 2
apuc: .res 2
sndq: .res 16
sndh: .res 2
sndt: .res 2
curmus: .res 2
colL: .res 64
colR: .res 64
rowT: .res 128
rowB: .res 128
cold: .res 2           ; VRAM column to copy, or $FFFF
rowd: .res 2
bqn: .res 2
bqa: .res 16
bqw: .res 64
lbx: .res 2
lby: .res 2
pdyn: .res 6           ; player drawing to copy: pointer, bank, flag
bdyn: .res 6
pdlast: .res 2
bdlast: .res 2
hbt: .res 64
hbtn: .res 64
hbn: .res 2
bgx: .res 2
bgy: .res 2
bga: .res 12
atph: .res 2
hdman: .res 2
prevpad: .res 2
objscan: .res 2
ckx: .res 2
cky: .res 2
ckon: .res 2
bossx: .res 2          ; actor of the boss, or 0
bosshp: .res 2
waterf: .res 2
ct: .res 2
jb: .res 2
dj: .res 2
fire: .res 2
melee: .res 2
dropt: .res 2
climb: .res 2
belt: .res 2
icef: .res 2
face: .res 2
endt: .res 2
scrx: .res 2
xp: .res 2
xpl: .res 2
xpn: .res 2
atkp: .res 2
items: .res 16
flags: .res 256        ; things done for good, 16 bytes per level
warpl: .res 2
warpx: .res 2
warpy: .res 2
talk: .res 2
camfx: .res 2
platon: .res 2
shake: .res 2
ncoin: .res 2
cont: .res 2
seltitle: .res 2
curtxt: .res 2
.export oam, objst, bossx, bosshp, waterf, ct, jb, dj, fire, melee, dropt, climb, belt, icef, face, endt, scrx, xp, xpl, xpn, atkp, items, flags, warpl, warpx, warpy, talk, camfx, platon, shake, ncoin, ckx, cky, ckon, objscan, rowptr, bqn, bqa, bqw, lbx, lby, hdman, curmus, bgx, bgy, bga, hbtn, hbn, txtd, colL, colR, rowT, rowB, cold, rowd, atph, pdlast, bdlast, cont, nmiwait
.import play_init, play_frame, hud_draw, cam_reset, draw_all_bg, bands

.segment "CODE"
.a8
.i16
reset:
  sei
  clc
  xce
  jml f:start
start:
  AXY16
  ldx #$1FFF
  txs
  lda #$0000
  tcd
  A8
  lda #$80
  pha
  plb
  lda #1
  sta $420D            ; fast ROM
  lda #$8F
  sta $2100
  stz $4200
  stz $420B
  stz $420C
  ldx #$2101           ; clear the video registers
: stz a:$0000,x
  inx
  cpx #$2134
  bne :-
  ldx #$210D
: stz a:$0000,x
  stz a:$0000,x
  inx
  cpx #$2115
  bne :-
  lda #$80
  sta $2115
  lda #$E0
  sta $2132
  lda #$30
  sta $2130
  A16
  ldx #0               ; clear work memory
: stz $00,x
  inx
  inx
  cpx #$1E00
  bne :-
  lda #$0000
  ldx #$2000
: sta f:$7E0000,x
  inx
  inx
  cpx #$4000
  bne :-
  ldx #126
: lda f:HDR,x
  sta cfg,x
  dex
  dex
  bpl :-
  lda cfg
  sta genre
  lda #$A5C3
  sta rnd
  lda #$FFFF
  sta curmus
  jsr snd_upload
  A8
  lda #$81
  sta $4200
  A16
  jmp title

; ---------- helpers ----------
; copy to video memory while the screen is off. p0 = source, A = bytes, Y = VRAM address
dma_vram:
  cmp #0
  beq @x
  sta $4305
  sty $2116
  lda p0
  sta $4302
  lda #$1801
  sta $4300
  A8
  lda p0+2
  sta $4304
  lda #1
  sta $420B
  A16
@x: rts

nmiwait:
wait:                  ; ends the frame: shows it and waits for the next one
  jsr snd_pump
  lda #1
  sta vready
: wai
  lda vready
  bne :-
  inc frame
  lda pad
  sta prevpad
  A8
: lda $4212
  and #1
  bne :-
  A16
  lda $4218
  sta pad
  bit #$000F           ; nothing plugged in reads all ones
  beq :+
  stz pad
  lda #0
: lda prevpad
  eor #$FFFF
  and pad
  sta padn
  rts

rand:
  lda rnd
  asl
  bcc :+
  eor #$1D87
: sta rnd
  eor frame
  rts

; A (16 bit) * t1 (0-255) / 256
mul16:
  A8
  sta $4202
  lda t1
  sta $4203
  xba
  nop
  nop
  ldy $4216
  sta $4202
  lda t1
  sta $4203
  sty t2
  nop
  nop
  A16
  lda t2+1
  and #$00FF
  clc
  adc $4216
  rts

.macro DMAV src, bank, size ; inside the NMI, A is 16 bit; VRAM address already set
.endmacro

vbl_copy:              ; X = source, Y = bytes, A = bank (8 bit in low part), VRAM address set, mode word step
  stx $4302
  sty $4305
  A8
  sta $4304
  lda #1
  sta $420B
  A16
  rts

nmi:
  jml f:nmi2
nmi2:
  AXY16
  pha
  phx
  phy
  phb
  phd
  lda #0
  tcd
  A8
  lda #$80
  pha
  plb
  lda $4210
  A16
  lda vready
  bne :+
  jmp @done
: lda genre
  cmp #3
  bne :+
  lda bright
  bmi :+
  jsr race_nmi
: stz $2102
  lda #$0400           ; sprites
  sta $4300
  lda #oam
  sta $4302
  lda #544
  sta $4305
  A8
  stz $4304
  lda #1
  sta $420B
  lda #$80
  sta $2115
  A16
  lda #$1801
  sta $4300
  lda pdyn+4           ; the player's drawing
  beq :+
  stz pdyn+4
  stz $2116
  ldx pdyn
  ldy #1024
  lda pdyn+2
  jsr vbl_copy
: lda bdyn+4           ; the boss's drawing
  beq :+
  stz bdyn+4
  lda #$0200
  sta $2116
  ldx bdyn
  ldy #2048
  lda bdyn+2
  jsr vbl_copy
  jmp @noanim
: lda atph             ; animated tiles
  beq @noanim
  lda lv+96
  clc
  adc atph
  sec
  sbc #1
  tax
  stz atph
  lda lv+102
  sta $2116
  ldy lv+100
  lda lv+98
  jsr vbl_copy
@noanim:
  lda cold             ; one column of the map
  bmi @nocol
  sta $2116
  A8
  lda #$81
  sta $2115
  A16
  ldx #colL
  ldy #64
  lda #0
  jsr vbl_copy
  lda cold
  inc
  sta $2116
  ldx #colR
  ldy #64
  lda #0
  jsr vbl_copy
  A8
  lda #$80
  sta $2115
  A16
  lda #$FFFF
  sta cold
@nocol:
  lda rowd             ; one row of the map: two halves of the 64-wide screen
  bmi @norow
  sta $2116
  ldx #rowT
  ldy #64
  lda #0
  jsr vbl_copy
  lda rowd
  clc
  adc #32
  sta $2116
  ldx #rowB
  ldy #64
  lda #0
  jsr vbl_copy
  lda rowd
  clc
  adc #$400
  sta $2116
  ldx #rowT+64
  ldy #64
  lda #0
  jsr vbl_copy
  lda rowd
  clc
  adc #$420
  sta $2116
  ldx #rowB+64
  ldy #64
  lda #0
  jsr vbl_copy
  lda #$FFFF
  sta rowd
@norow:
  ldx bqn              ; blocks that changed
  beq @nobq
@bq:
  dex
  dex
  phx
  lda bqa,x
  sta $2116
  pha
  txa
  asl
  asl
  tax
  lda bqw,x
  sta $2118
  lda bqw+2,x
  sta $2118
  pla
  clc
  adc #32
  sta $2116
  lda bqw+4,x
  sta $2118
  lda bqw+6,x
  sta $2118
  plx
  bne @bq
  stz bqn
@nobq:
  lda txtd             ; a quarter of the text layer per frame
  beq @notx
  ldx #0
: lsr
  bcs :+
  inx
  inx
  bra :-
: lda qbit,x
  eor #$FFFF
  and txtd
  sta txtd
  lda qadr,x
  sta n0
  lsr
  clc
  adc #MAP_TXT
  ldy genre
  cpy #3
  bne :+
  ldy bright
  bmi :+
  adc #$7800-MAP_TXT
: sta $2116
  lda n0
  clc
  adc #.loword(TXTB)
  tax
  ldy #448
  lda #$7E
  jsr vbl_copy
@notx:
  jsr nmi_tail
@done:
  A8
  lda bright
  sta $2100
  lda hdman
  sta $420C
  A16
  stz vready
  AXY16
  pld
  plb
  ply
  plx
  pla
  rti

nmi_tail:              ; scroll and per-line tables
  lda genre
  cmp #3
  bne :+
  lda bright
  bpl @x
: ldx #62
: lda hbtn,x
  sta hbt,x
  dex
  dex
  bpl :-
  A8
  lda camx
  clc
  adc shake
  sta $210D
  lda camx+1
  sta $210D
  lda camy
  sec
  sbc #1
  sta $210E
  lda camy+1
  sbc #0
  sta $210E
  lda bgx
  sta $210F
  lda bgx+1
  sta $210F
  lda bgy
  sec
  sbc #1
  sta $2110
  lda bgy+1
  sbc #0
  sta $2110
  lda #$FF
  sta $2112
  sta $2112
  A16
@x: rts

qbit: .word 1,2,4,8
qadr: .word 0,448,896,1344

irq:
  jml f:irq2
irq2:
  jmp race_irq
vnull:
  rti

; ---------- sound ----------
snd_upload:            ; sends the sound program and the project's music to the sound unit
  lda cfg+CFG::sndpt*2
  sta p0
  lda cfg+CFG::sndbk*2
  sta p0+2
: lda $2140
  cmp #$BBAA
  bne :-
  ldx cfg+CFG::sndsz*2
  lda #$0200
  sta $2142
  A8
  lda #1
  sta $2141
  lda #$CC
  sta $2140
: cmp $2140
  bne :-
  ldy p0
  stz p0
  stz p0+1
  stz t0
@l:
  lda [p0],y
  sta $2141
  lda t0
  sta $2140
: cmp $2140
  bne :-
  inc t0
  iny
  bne :+
  ldy #$8000
  inc p0+2
: dex
  bne @l
  A16
  lda #$0200
  sta $2142
  A8
  stz $2141
  lda t0
  clc
  adc #1
  sta $2140
  ldx #0
: cmp $2140
  bne :-
  stz $2140
  A16
: lda $2140            ; the program answers with 0 when it is ready
  and #$00FF
  bne :-
  stz apuc
  rts

sndcmd:                ; A = kind * 256 + number
  phx
  pha
  lda sndh
  tax
  inc
  inc
  and #15
  cmp sndt
  beq :+
  sta sndh
  pla
  sta sndq,x
  plx
  rts
: pla
  plx
  rts
snd_pump:
  ldx sndt
  cpx sndh
  beq @x
  A8
  lda $2140
  cmp apuc
  bne @y
  lda sndq,x
  sta $2141
  lda sndq+1,x
  sta $2142
  inc apuc
  lda apuc
  sta $2140
  A16
  txa
  inc
  inc
  and #15
  sta sndt
@x: rts
@y: A16
  rts
.a16
sfx:                   ; A = effect
  ora #$0300
  jmp sndcmd
music:                 ; A = song + 1, or 0 for silence
  cmp curmus
  beq @x
  sta curmus
  ora #$0100
  jmp sndcmd
@x: rts

; ---------- text ----------
txt_clear:
  lda #$0000
  ldx #1790
: sta f:TXTB,x
  dex
  dex
  bpl :-
  lda #15
  sta txtd
  rts
mark:                  ; X = byte position in the text layer
  phx
  txa
  ldy #0
: cmp #448
  bcc :+
  sbc #448
  iny
  iny
  bra :-
: lda qbit,y
  ora txtd
  sta txtd
  plx
  rts
txt_put:               ; A = character with its attributes, X = position (row*64+col*2)
  sta f:TXTB,x
  phy
  jsr mark
  ply
  inx
  inx
  rts
txt_str:               ; Y = number of the text, X = position, t0 = attributes. $0A goes to the next line
  tya
  asl
  clc
  adc cfg+CFG::textpt*2
  tay
  lda cfg+CFG::textbk*2
  sta p2+2
  stz p2
  lda [p2],y
  tay
  stx t1
@l: lda [p2],y
  iny
  and #$00FF
  beq @x
  cmp #$000A
  bne :+
  lda t1
  clc
  adc #64
  sta t1
  tax
  bra @l
: cmp #$000C           ; new page
  beq @x
  ora t0
  jsr txt_put
  bra @l
@x: rts
txt_center:            ; Y = text, X = start of the row, t0 = attributes
  phx
  phy
  tya
  asl
  clc
  adc cfg+CFG::textpt*2
  tay
  lda cfg+CFG::textbk*2
  sta p2+2
  stz p2
  lda [p2],y
  tay
  ldx #0
: lda [p2],y
  and #$00FF
  beq :+
  iny
  inx
  bra :-
: stx t2
  lda #32
  sec
  sbc t2
  bpl :+
  lda #0
: and #$FFFE
  ply
  sta t2
  pla
  clc
  adc t2
  tax
  jmp txt_str
txt_num:               ; A = number, X = position of the last digit, Y = digits, t0 = attributes
  sty t2
@l: sta $4204
  A8
  lda #10
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4214
  sta t3
  lda $4216
  clc
  adc #$0010
  ora t0
  jsr txt_put
  dex
  dex
  dex
  dex
  lda t3
  dec t2
  bne @l
  rts

; ---------- brightness ----------
fade_in:
  stz bright
: jsr wait
  lda frame
  and #1
  bne :-
  inc bright
  lda bright
  cmp #15
  bne :-
  jmp wait
fade_out:
: jsr wait
  lda frame
  and #1
  bne :-
  lda bright
  beq :+
  dec bright
  bra :-
: lda #$0080
  sta bright
  stz hdman
  jsr wait
  jmp wait

; ---------- actors ----------
free_actor:
  stz a_kind,x
  rts
find_actor:            ; X = first, Y = end. Carry set when there is no room
  sty t9
: lda a_kind,x
  beq :+
  inx
  inx
  cpx t9
  bne :-
  sec
  rts
: stz a_xf,x
  stz a_yf,x
  stz a_vx,x
  stz a_vy,x
  stz a_fr,x
  stz a_an,x
  stz a_flip,x
  stz a_t,x
  stz a_st,x
  stz a_inv,x
  stz a_sh,x
  stz a_gnd,x
  stz a_slp,x
  stz a_arg,x
  stz a_type,x
  lda #1
  sta a_hp,x
  lda #$FFFF
  sta a_obj,x
  clc
  rts
spr_set:               ; A = sprite, X = actor: takes its size and hit box
  asl
  clc
  adc lv+62
  tay
  lda [spr],y
  sta a_sp,x
  tay
  iny
  iny
  iny
  iny
  lda [spr],y
  sta a_x0,x
  iny
  iny
  lda [spr],y
  sta a_y0,x
  iny
  iny
  lda [spr],y
  sta a_x1,x
  iny
  iny
  lda [spr],y
  sta a_y1,x
  rts

oam_begin:
  stz oamx
  rts
oam_end:               ; hides the rest and packs the extra bits
  ldx oamx
  lda #$F0F0
: cpx #512
  bcs :+
  sta oam,x
  inx
  inx
  inx
  inx
  bra :-
: ldx #0
  ldy #0
  A8
@l: lda hit9+3,x
  asl
  asl
  ora hit9+2,x
  asl
  asl
  ora hit9+1,x
  asl
  asl
  ora hit9,x
  sta oamhi,y
  inx
  inx
  inx
  inx
  iny
  cpy #32
  bne @l
  A16
  rts

draw_actor:            ; X = actor
  stx me
  lda a_x,x
  sec
  sbc camx
  sta t0
  clc
  adc #80
  cmp #256+80
  bcs @x
  lda a_y,x
  sec
  sbc camy
  sta t1
  clc
  adc #80
  cmp #224+80
  bcs @x
  lda a_fr,x
  sta s_fr
  lda a_flip,x
  sta s_fl
  ldy a_sp,x
  jsr emit_frame
@x: ldx me
  rts

; Y = sprite record, t0,t1 = position on screen, s_fr = frame, s_fl = mirrored
emit_frame:
  lda [spr],y
  sta t2               ; width - 16, for the mirror
  tya
  clc
  adc #14
  tay
  lda [spr],y          ; 1 player drawing, 2 boss drawing, 0 fixed
  sta t3
  lda s_fr
  asl
  sta t4
  asl
  adc t4
  sta t4
  tya
  adc #2
  adc t4
  tay
  lda t3
  beq @fix
  phy
  cmp #1
  bne @boss
  cpy pdlast
  beq @same
  sty pdlast
  iny
  iny
  lda [spr],y
  sta pdyn
  iny
  iny
  lda [spr],y
  sta pdyn+2
  inc pdyn+4
  bra @same
@boss:
  cpy bdlast
  beq @same
  sty bdlast
  iny
  iny
  lda [spr],y
  sta bdyn
  iny
  iny
  lda [spr],y
  sta bdyn+2
  inc bdyn+4
@same:
  ply
@fix:
  lda [spr],y
  tay
  lda [spr],y
  beq @x
  sta t5
  iny
  iny
  ldx oamx
@l: cpx #512
  bcs @x
  lda [spr],y
  and #$00FF
  sta t6
  lda s_fl
  beq :+
  lda t2
  sec
  sbc t6
  sta t6
: lda t6
  clc
  adc t0
  sta t6
  clc
  adc #16
  cmp #272
  bcs @n
  iny
  lda [spr],y
  dey
  and #$00FF
  clc
  adc t1
  sta t7
  adc #16
  cmp #240
  bcs @n
  iny
  iny
  lda [spr],y
  dey
  dey
  sta t8
  lda s_fl
  beq :+
  lda t8
  eor #$4000
  sta t8
: lda t8
  sta oam+2,x
  A8
  lda t7
  dec
  sta oam+1,x
  lda t6
  sta oam,x
  phx
  A16
  txa
  lsr
  lsr
  tax
  A8
  lda t6+1
  and #1
  ora #2
  sta hit9,x
  A16
  plx
  inx
  inx
  inx
  inx
@n: iny
  iny
  iny
  iny
  dec t5
  bne @l
  stx oamx
@x: rts

; ---------- loading a level (or the title or end screen) ----------
; A = record number
load_level:
  asl                  ; *160
  asl
  asl
  asl
  asl
  sta t0
  asl
  asl
  clc
  adc t0
  tax
  ldy #0
: lda f:LEVT,x
  sta lv,y
  inx
  inx
  iny
  iny
  cpy #160
  bne :-
  stz spr
  lda lv+64
  sta spr+2
  lda #$0080           ; screen off
  sta bright
  stz hdman
  jsr wait
  A8
  lda #$8F
  sta $2100
  stz $420C
  lda #$80
  sta $2115
  A16
  ldx #0               ; forget the actors of before
: stz a_kind,x
  inx
  inx
  cpx #actors_end-a_kind
  bne :-
  jsr oam_begin
  jsr oam_end
  lda #$FFFF
  sta cold
  sta rowd
  sta pdlast
  sta bdlast
  stz bqn
  stz pdyn+4
  stz bdyn+4
  stz atph
  stz bossx
  stz shake
  ldx #10
: stz bga,x
  dex
  dex
  bpl :-
  ldx #254
: stz objst,x
  dex
  dex
  bpl :-
  jsr txt_clear
  ; colours
  lda lv+52
  sta $4302
  A8
  stz $2121
  A16
  lda #$2200
  sta $4300
  lda #512
  sta $4305
  A8
  lda lv+54
  sta $4304
  lda #1
  sta $420B
  A16
  lda genre
  cmp #3
  bne :+
  lda lv+22
  and #$0100
  beq :+
  jmp upload_race
: ; pictures
  lda lv+36
  sta p0
  lda lv+38
  sta p0+2
  lda lv+40
  ldy #GFX_BG
  jsr dma_vram
  lda lv+42
  sta p0
  lda lv+44
  sta p0+2
  lda lv+46
  ldy #GFX_BG+$2000
  jsr dma_vram
  lda lv+48
  sta p0
  lda lv+50
  sta p0+2
  lda #4096
  ldy #MAP_BG2
  jsr dma_vram
  ldy #GFX_OBJ+$600
  lda lv+22            ; without a boss its room is for the rest
  and #1
  bne :+
  ldy #GFX_OBJ+$200
: jsr upload_common
  ldy #GFX_TXT
  jsr upload_font
  ; map, blocks and behaviours to work memory
  lda lv+24
  sta p0
  lda lv+26
  sta p0+2
  lda lv
  jsr mulwh
  beq @nomap
  tay
  phy
  dey
  dey
  ldx #0
  tyx
@m: lda [p0],y
  sta f:MAP,x
  dey
  dey
  txa
  tyx
  bpl @m
  ply
@nomap:
  lda lv+28
  sta p0
  lda lv+30
  sta p0+2
  ldy #2046
: lda [p0],y
  tyx
  sta f:BLKT,x
  dey
  dey
  bpl :-
  jsr load_beh
  A8
  lda #$09             ; mode 1, texts in front
  sta $2105
  stz $2101
  lda #(MAP_BG1>>8)|1
  sta $2107
  lda #(MAP_BG2>>8)|1
  sta $2108
  lda #(MAP_TXT>>8)
  sta $2109
  lda #$22
  sta $210B
  lda #$06
  sta $210C
  lda #$17
  sta $212C
  stz $212D
  stz $2106
  A16
  jmp set_grad

load_beh:
  lda lv+32
  sta p0
  lda lv+34
  sta p0+2
  ldy #254
: lda [p0],y
  sta blkbeh,y
  dey
  dey
  bpl :-
  lda lv+2             ; start of every row of the map
  sta t3
  ldx #0
  lda #0
: sta rowptr,x
  clc
  adc lv
  inx
  inx
  dec t3
  bne :-
  rts

mulwh:                 ; width * height of the map
  lda lv
  xba
  ora lv+2             ; low byte height, high byte width (256 = 0)
  sta t0
  lda lv
  cmp #256
  bne :+
  lda lv+2
  xba
  rts
: lda t0
  sta $4202
  phx
  plx
  phx
  plx
  lda $4216
  rts

upload_common:         ; sprites: Y = VRAM address
  lda lv+56
  sta p0
  lda lv+58
  sta p0+2
  lda lv+60
  jmp dma_vram
upload_font:
  lda cfg+CFG::textbk*2
  sta p0+2
  lda #$8000           ; the letters are at the start of the bank of texts
  sta p0
  lda #4096
  jmp dma_vram

upload_race:
  .import race_upload
  ldy #$4200
  jsr upload_common
  ldy #$7000
  jsr upload_font
  jsr load_beh
  jsr race_upload

set_grad:              ; sky of many colours, line by line
  A8
  stz $2131
  lda #$E0
  sta $2132
  A16
  stz hdman
  lda lv+68
  beq @no
  lda lv+66
  sta $4352
  clc
  adc #170
  sta $4362
  A8
  lda lv+68
  sta $4354
  sta $4364
  lda #2
  sta $4350
  stz $4360
  lda #$32
  sta $4351
  sta $4361
  lda #$20             ; added only to the backdrop
  sta $2131
  stz $2130
  lda #$60
  sta hdman
  A16
@no:
  lda genre
  cmp #3
  bne :+
  lda lv+22
  and #$0100
  bne @x
: lda #$0F02           ; layer 2 moves by bands
  sta $4370
  lda #hbt
  sta $4372
  A8
  lda #0
  sta $4374
  lda hdman
  ora #$80
  sta hdman
  A16
@x: A8
  lda #$81
  sta $4200
  A16
  rts

; ---------- screens ----------
title:
  AXY16
  ldx #$1FFF
  txs
  lda cfg+CFG::boot*2
  beq :+
  jmp newgame
: lda cfg+CFG::titlerec*2
  jsr load_level
  stz seltitle
  stz camx
  stz camy
  jsr draw_all_bg
  jsr save_ok
  sta cont
  lda cfg+CFG::mustitle*2
  jsr music
  jsr bands
  jsr fade_in
@l: inc camfx
  jsr bands
  jsr rand
  lda cont
  bne @two
  lda #$2000
  sta t0
  lda frame
  and #32
  bne :+
  ldy #0
  ldx #21*64
  jsr txt_center
  bra @key
: ldx #21*64
  jsr row_clear
  bra @key
@two:
  lda #$2000
  ldx seltitle
  beq :+
  ora #$0400
: sta t0
  ldy #1
  ldx #20*64
  jsr txt_center
  lda #$2400
  ldx seltitle
  beq :+
  and #$FBFF
: sta t0
  ldy #2
  ldx #22*64
  jsr txt_center
  lda padn
  and #$2C00
  beq @key
  lda seltitle
  eor #1
  sta seltitle
  lda #SFXN::letter
  jsr sfx
@key:
  jsr wait
  lda padn
  and #$9080
  beq @l
  lda #SFXN::start
  jsr sfx
  jsr fade_out

newgame:
  lda cfg+CFG::lives*2
  sta lives
  stz score
  stz scoreh
  stz coins
  stz keys
  stz weap
  stz xp
  stz xpl
  lda cfg+CFG::xpbase*2
  sta xpn
  lda cfg+CFG::shotdmg*2
  sta atkp
  lda cfg+CFG::energy*2
  sta emax
  sta energy
  ldx #14
: stz items,x
  dex
  dex
  bpl :-
  ldx #254
: stz flags,x
  dex
  dex
  bpl :-
  stz ckon
  stz warpl
  stz level
  lda cfg+CFG::boot*2
  beq :+
  dec
  sta level
: lda seltitle
  beq :+
  jsr save_read
: 
game:
  lda genre
  cmp #3
  bne :+
  jsr race_main
  bra @res
: jsr play_init
  jsr hud_draw
  jsr fade_in
@l: jsr play_frame
  jsr wait
  lda state
  beq @l
@res:
  lda state
  cmp #4
  beq @warp
  cmp #2
  beq @clear
  jsr fade_out         ; lost a life
  lda genre
  cmp #3
  beq game
  lda emax
  sta energy
  lda weap
  beq :+
  dec weap
: dec lives
  beq :+
  jmp game
: jmp gameover
@warp:
  jsr fade_out
  lda warpl
  sta level
  jsr save_write
  jmp game
@clear:
  jsr fade_out
  stz ckon
  inc level
  lda level
  cmp cfg+CFG::nlev*2
  bcs ending
  jsr save_write
  jmp game

gameover:
  lda cfg+CFG::musover*2
  jsr music
  lda cfg+CFG::endrec*2
  jsr load_level
  jsr blank_bg
  lda #$2000
  sta t0
  ldy #3
  ldx #13*64
  jsr txt_center
  jsr fade_in
  ldy #300
: phy
  jsr wait
  ply
  lda padn
  and #$9080
  bne :+
  dey
  bne :-
: jsr fade_out
  jmp title

ending:
  lda cfg+CFG::musend*2
  jsr music
  lda cfg+CFG::endrec*2
  jsr load_level
  stz camx
  stz camy
  jsr draw_all_bg
  jsr bands
  jsr fade_in
  lda #5
  sta curtxt
@p: jsr txt_clear
  lda #$2000
  sta t0
  ldy curtxt
  ldx #18*64+4
  jsr txt_str
  ldy #30
: phy
  jsr bands
  jsr wait
  ply
  dey
  bne :-
: jsr bands
  jsr wait
  lda padn
  and #$9080
  beq :-
  lda #SFXN::letter
  jsr sfx
  inc curtxt
  lda curtxt
  cmp #9
  bcs :+
  asl
  clc
  adc cfg+CFG::textpt*2
  tay
  lda [p2],y
  tay
  lda [p2],y
  and #$00FF
  bne @p
: jsr fade_out
  jmp title

blank_bg:
  A8
  lda #$14
  sta $212C
  A16
  rts
row_clear:
  ldy #32
: lda #0
  phy
  jsr txt_put
  ply
  dey
  bne :-
  rts

; ---------- saved game: 512 bytes, with a mark and a sum ----------
SRAM = $700000
SVN = 9
svtab: .word level,score,scoreh,lives,coins,keys,emax,weap,atkp
save_write:
  lda cfg+CFG::saveon*2
  beq @x
  lda #0
  sta f:SRAM
  ldx #(SVN-1)*2
: lda svtab,x
  tay
  lda a:$0000,y
  sta f:SRAM+16,x
  dex
  dex
  bpl :-
  lda xp
  sta f:SRAM+48
  lda xpl
  sta f:SRAM+50
  lda xpn
  sta f:SRAM+52
  lda ckon
  sta f:SRAM+54
  lda ckx
  sta f:SRAM+56
  lda cky
  sta f:SRAM+58
  lda warpl
  sta f:SRAM+60
  ldx #14
: lda items,x
  sta f:SRAM+64,x
  dex
  dex
  bpl :-
  ldx #254
: lda flags,x
  sta f:SRAM+128,x
  dex
  dex
  bpl :-
  jsr save_sum
  sta f:SRAM+2
  lda cfg+CFG::saveid*2
  sta f:SRAM
@x: rts
save_sum:
  ldx #8
  lda #$1234
: clc
  adc f:SRAM,x
  inc
  inx
  inx
  cpx #384
  bne :-
  rts
save_ok:
  lda cfg+CFG::saveon*2
  beq @x
  lda f:SRAM
  cmp cfg+CFG::saveid*2
  bne @no
  jsr save_sum
  cmp f:SRAM+2
  bne @no
  lda #1
  rts
@no: lda #0
@x: rts
save_read:
  ldx #(SVN-1)*2
: lda svtab,x
  tay
  lda f:SRAM+16,x
  sta a:$0000,y
  dex
  dex
  bpl :-
  lda f:SRAM+48
  sta xp
  lda f:SRAM+50
  sta xpl
  lda f:SRAM+52
  sta xpn
  lda f:SRAM+54
  sta ckon
  lda f:SRAM+56
  sta ckx
  lda f:SRAM+58
  sta cky
  ldx #14
: lda f:SRAM+64,x
  sta items,x
  dex
  dex
  bpl :-
  ldx #254
: lda f:SRAM+128,x
  sta flags,x
  dex
  dex
  bpl :-
  lda emax
  sta energy
  rts
.export save_write, txt_center, row_clear, blank_bg, load_beh

do_pause:              ; Start: stops the game with the screen dimmed
  lda padn
  and #$1000
  beq @x
  lda #$0400
  jsr sndcmd
  lda #7
  sta bright
: jsr wait
  lda padn
  and #$1000
  beq :-
  lda #15
  sta bright
  lda #$0500
  jsr sndcmd
@x: rts


.segment "HEAD"
  .byte "SFCREATOR GAME       "
  .byte $30,$02,$0C,$03,$01,$33,$00
  .word $FFFF,$0000
  .word 0,0,vnull,vnull,vnull,nmi,0,irq
  .word 0,0,vnull,0,vnull,vnull,reset,vnull
