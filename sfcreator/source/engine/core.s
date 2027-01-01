; SFCreator engine for the Super Nintendo: start-up, interrupts, pictures, sprites, text, sound and screens.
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
spr: .res 4
camx: .res 2
camy: .res 2
frame: .res 2
pad: .res 2
padn: .res 2
rnd: .res 2
oamx: .res 2
s_fr: .res 2
s_fl: .res 2
s_pr: .res 2
vready: .res 2
n0: .res 2
st_z: .res 4           ; recorded song: bank of the piece that is going, with address 0
st_p: .res 2           ; next byte, and blocks left in the piece
st_n: .res 2
st_c: .res 2           ; counter while it is sent
st_on: .res 2

.segment "BSS"
oam: .res 512
oamhi: .res 32
hit9: .res 130
oamold: .res 2           ; how much of the list was in use
lag: .res 2
cfg: .res 256
lv: .res 64
bright: .res 2
hdman: .res 2
pnh: .res 2              ; rooms with a drawn panel: where it scrolls to, and its two lists for line 160
hdt: .res 32
hdn: .res 2              ; bytes of its entries over the panel, which strip each one is, and where the strips are
hdv: .res 32
bandx: .res 8
hdt2: .res 8
hdt3: .res 26            ; the same for the letters: the 16 lines of the words of the panel move on their own
lnn: .res 2              ; lines above them, and where the layer is there and in the rest
lnh: .res 2
lnv0: .res 2
lnv1: .res 2
bg1x: .res 2
bg1y: .res 2
bg2x: .res 2
bg2y: .res 2
shake: .res 2
shofs: .res 2           ; where the shaking has the picture now
flash: .res 2          ; brightness added to everything, goes down by itself
fixcol: .res 2
tmain: .res 2
txtd: .res 2
apuc: .res 2
sndq: .res 16
sndh: .res 2
sndt: .res 2
st_rec: .res 2         ; its next piece, and the first one
st_0: .res 2
st_loop: .res 2
st_m: .res 2           ; the piece begins with 255,0,0,0
st_hd: .res 2          ; $80 when the blocks go by themselves in the lines of the screen
st_tab: .res 12
curmus: .res 2
prevpad: .res 2
dyn: .res 6            ; the big moving drawing: pointer, bank, flag
dynlast: .res 2
dynv: .res 2            ; where it goes in video memory
dqn: .res 2
dq: .res 160           ; copies for the next blank: source, bank, bytes, address, step
pic_w: .res 2
pic_h: .res 2
pic_mode: .res 2
pic_tab: .res 2
mouse: .res 2          ; 0 no, 1 or 2 = port
mdx: .res 2
mdy: .res 2
mbt: .res 2
prevmb: .res 2
sprt_: .res 2
an_n: .res 2           ; moving pictures: how many frames (0 = still), frames of screen for each,
an_spd: .res 2
an_tabs: .res 8        ; their tables of strips
an_ops: .res 4         ; and the list of what changes on the way to each of them
an_t: .res 2
an_f: .res 2
an_busy: .res 2
an_op: .res 2          ; next piece to refresh
an_top: .res 2         ; first of the 32 rows that are in video memory
an_b: .res 2
an_off: .res 2
demo: .res 2           ; it plays by itself
idle: .res 2
.export oam,txtd,lag,hit9

.segment "CODE"
.a16
.i16
  jsr game_nmi          ; doors: see ENT2
  rtl
  jmp game_sub
  jmp game_back
  .addr viewtab         ; what the editor changes to tilt the camera (races)
.a8
.i16
reset:
  sei
  clc
  xce
  jml EBK+start
start:
  AXY16
  ldx #$1FFF
  txs
  lda #$0000
  tcd
  A8
  lda #^EBK
  pha
  plb
  lda #1
  sta $420D            ; fast ROM
  lda #$8F
  sta $2100
  stz $4200
  stz $420B
  stz $420C
  ldx #$2101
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
  lda #$FF
  sta $4201
  A16
  ldx #$1DFE
: stz $00,x
  dex
  dex
  bpl :-
  lda #$0000
  ldx #$2000
: sta f:$7E0000,x
  inx
  inx
  bne :-
: sta f:$7F0000,x
  inx
  inx
  bne :-
  ldx #254
: lda f:HDR,x
  sta cfg,x
  dex
  dex
  bpl :-
  lda #$A5C3
  sta rnd
  lda #$FFFF
  sta curmus
  lda #$0080
  sta bright
  lda #$0017
  sta tmain
  jsr snd_upload
  A8
  lda #$81
  sta $4200
  A16
  jsr game_init
  lda cfg+CFG::boot*2
  beq :+
  jmp game_start
: lda #0                ; the logos, only on switching on
  jsr scenes
  lda #4                ; and those of the loop, which come back after the records
  jsr scenes
  jmp title

; ---------- interrupts ----------
nmi: jml EBK+nmi2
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
  jsr snd_pump
  .a16
  lda vready
  bne :+
  inc lag               ; the frame was not ready in time
  jmp @done
: stz $2102
  lda #$0400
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
  lda dyn+4
  beq :+
  stz dyn+4
  lda dynv
  sta $2116
  ldx dyn
  ldy #1024
  lda dyn+2
  jsr vcopy
: ldx #0
@q: cpx dqn
  bcs @qe
  lda dq+6,x
  sta $2116
  A8
  lda dq+8,x
  sta $2115
  A16
  lda dq,x
  sta $4302
  lda dq+4,x
  sta $4305
  A8
  lda dq+2,x
  sta $4304
  lda #1
  sta $420B
  A16
  txa
  clc
  adc #10
  tax
  bra @q
@qe:
  stz dqn
  A8
  lda #$80
  sta $2115
  A16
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
  pha
  lsr
  clc
  adc #V_MAP3
  sta $2116
  pla
  clc
  adc #.loword(TXTB)
  tax
  ldy #448
  lda #$7E
  jsr vcopy
@notx:
  lda lnh
  sta hdt3+11
  sta hdt3+16
  lda lnv0
  sta hdt3+13
  lda lnv1
  sta hdt3+18
  A8
  lda lnn
  sta hdt3+10
  eor #$FF
  clc
  adc #17
  sta hdt3+15
  A16
  ldx hdn
  beq @noh
  lda pnh
  sta hdt+1,x
: dex
  dex
  dex
  dex
  dex
  ldy hdv,x
  lda bandx,y
  clc
  adc shofs
  sta hdt+1,x
  lda bg1y
  sta hdt+3,x
  txa
  bne :-
@noh:
  lda bg1x
  clc
  adc shofs
  A8
  sta $210D
  xba
  sta $210D
  lda bg1y
  sta $210E
  lda bg1y+1
  sta $210E
  lda bg2x
  sta $210F
  lda bg2x+1
  sta $210F
  lda bg2y
  sta $2110
  lda bg2y+1
  sta $2110
  lda #$FF
  sta $2112
  sta $2112
  lda tmain
  sta $212C
  lda hdman            ; without a sky of its own the fixed colour is free for flashes
  and #$60
  bne :++
  lda flash
  ora #$E0
  sta $2132
  lda flash
  beq :+
  lda #$3F
: sta $2131
: A16
  jsr fx_nmi
  jsr game_nmi
@done:
  A8
  lda bright
  sta $2100
  lda hdman
  ora st_hd
  ora trh
  sta $420C
  A16
  stz vready
  pld
  plb
  ply
  plx
  pla
  rti
qbit: .word 1,2,4,8
qadr: .word 0,448,896,1344
vnull: rti
vcopy:                 ; X = source, Y = bytes, A = bank
  stx $4302
  sty $4305
  A8
  sta $4304
  lda #1
  sta $420B
  A16
  rts

; ---------- helpers ----------
dq_add:                ; copy in the next blank: p0 = source, A = bytes, X = VRAM address, Y = $80 across, $81 down
  phy
  ldy dqn
  cpy #160
  bcs @x
  sta dq+4,y
  txa
  sta dq+6,y
  lda p0
  sta dq,y
  lda p0+2
  sta dq+2,y
  pla
  sta dq+8,y
  tya
  clc
  adc #10
  sta dqn
  rts
@x: ply
  rts
dma_vram:              ; the same at once, with the screen off. Y = VRAM address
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

an_init:               ; A = picture
  stz an_n
  stz an_f
  stz an_busy
  stz an_top
  ldx cfg+CFG::animpt*2
  beq @x
  asl
  adc cfg+CFG::animpt*2
  tax
  lda f:HBK+$0000,x
  beq @x
  tax
  ldy #0
: lda f:HBK+$0000,x
  sta an_n,y
  inx
  inx
  iny
  iny
  cpy #16
  bne :-
  lda an_spd
  sta an_t
@x: rts
an_step:               ; changes the frame of the picture, as many rows per blank as there is time for
  lda an_n
  jeq @x
  lda an_off
  jne @x
  lda bright
  cmp #$80
  jeq @x
  lda an_t
  beq :+
  dec an_t
: lda an_busy
  bne @go
  lda an_t
  jne @x
  lda an_spd
  sta an_t
  lda an_f
  inc
  cmp an_n
  bcc :+
  lda #0
: sta an_f
  asl
  tax
  lda an_tabs,x
  sta pic_tab          ; rows that come in from now on are already of this frame
  lda p1
  pha
  lda p1+2
  pha
  lda an_ops
  sta p1
  lda an_ops+2
  sta p1+2
  txy
  lda [p1],y
  sta an_op
  inc an_busy
  bra @g2
@go:
  lda p1
  pha
  lda p1+2
  pha
  lda an_ops
  sta p1
  lda an_ops+2
  sta p1+2
@g2:
  lda #4*1136          ; each piece costs its bytes and the time to start it
  ldx dqn
  bne :+
  ldx dyn+4
  bne :++
  ldx txtd
  bne :++
  ldx wvn
  bne :++
  bra :+++
: lda #1136
  cpx #21
  jcs @y
  bra :++
: lda #3*1136
: sta an_b
@l: ldy an_op          ; row, first tile, bytes
  lda [p1],y
  and #$FF
  cmp #$FF
  beq @done
  sta t1
  sec
  sbc an_top
  bcc @n               ; above what is in memory: when it comes in it will be the new one
  cmp #32
  bcs @done
  iny
  iny
  lda [p1],y
  sta t0
  lda an_b
  sec
  sbc t0
  bcc @y
  sbc #112
  bcs :+
  lda #0
: ldx dqn
  cpx #150
  bcs @y
  sta an_b
  dey
  lda [p1],y
  and #$FF
  asl
  asl
  asl
  asl
  asl
  sta t2
  lda t1
  asl
  asl
  adc pic_tab
  tax
  lda f:HBK+$0002,x
  sta p0+2
  lda f:HBK+$0000,x
  clc
  adc t2
  sta p0
  lda t1
  and #31
  xba
  asl
  lsr t2
  clc
  adc t2
  adc #V_BG
  tax
  lda t0
  ldy #$80
  jsr dq_add
@n: lda an_op
  clc
  adc #4
  sta an_op
  jmp @l
@done:
  stz an_busy
@y: pla
  sta p1+2
  pla
  sta p1
@x: rts

wait:                  ; ends the frame: shows it and waits for the next one
  jsr fx_step
  jsr an_step
  lda flash
  beq :+
  dec flash
: stz shofs            ; from side to side, less each time, and back to its place
  lda shake
  beq :++
  dec
  sta shake
  bit #1
  beq :+
  eor #$FFFF
  inc
: sta shofs
: lda #1
  sta vready
: wai
  lda vready
  bne :-
  inc frame
  lda pad
  sta prevpad
  lda mbt
  sta prevmb
  A8
: lda $4212
  and #1
  bne :-
  A16
  stz mouse
  stz mdx
  stz mdy
  stz mbt
  lda $4218
  sta pad
  and #$000F
  beq @pad1
  stz pad
  cmp #1
  bne :+
  ldx #0
  lda $4218
  jsr rd_mouse
@pad1:
: lda $421A
  and #$000F
  cmp #1
  bne :+
  ldx #1
  lda $421A
  jsr rd_mouse
: lda prevpad
  eor #$FFFF
  and pad
  sta padn
  lda prevmb
  eor #$FFFF
  and mbt
  xba
  ora mbt
  sta mbt              ; low byte: buttons held; high byte: just pressed. 1 left, 2 right
  and #$00FF
  sta prevmb
  rts
rd_mouse:              ; X = port - 1, A = first half
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  and #3
  sta mbt
  inx
  stx mouse
  dex
  stz t0
  ldy #16
: A8
  lda $4016,x
  lsr
  A16
  rol t0
  dey
  bne :-
  lda t0
  and #$00FF
  jsr @sg
  sta mdx
  lda t0
  xba
  and #$00FF
  jsr @sg
  sta mdy
  rts
@sg: bit #$0080
  beq :+
  and #$007F
  eor #$FFFF
  inc
: rts

rand:
  lda rnd
  asl
  bcc :+
  eor #$1D87
: sta rnd
  eor frame
  rts

mulu:                  ; A (0-65535) * Y (0-255) / 128
  sty t0
  A8
  sta $4202
  lda t0
  sta $4203
  xba
  nop
  nop
  ldy $4216
  sta $4202
  lda t0
  sta $4203
  sty t1
  nop
  nop
  A16
  lda t1
  asl
  xba
  and #$00FF
  bcc :+
  ora #$0100
: sta t1
  lda $4216
  asl
  adc t1
  rts
smul:                  ; signed A * sine of the angle Y (0-255, 64 = +1)
  pha
  lda sintab,y
  and #$00FF
  tay
  pla
  cpy #$0080
  bcs @sn
  cmp #0
  bpl mulu
  bra @neg
@sn: pha
  tya
  eor #$00FF
  inc
  tay
  pla
  cmp #0
  bmi :+
  jsr mulu
  eor #$FFFF
  inc
  rts
: eor #$FFFF
  inc
  bra mulu
@neg:
  eor #$FFFF
  inc
  jsr mulu
  eor #$FFFF
  inc
  rts

; angle of the vector t0 (right), t1 (down): 0 right, 64 down, 128 left, 192 up
atan:                  ; t0 = dx, t1 = dy
  ldy #0
  lda t0
  bpl :+
  eor #$FFFF
  inc
  sta t0
  ldy #1
: lda t1
  bpl :+
  eor #$FFFF
  inc
  sta t1
  iny
  iny
: sty t2
: lda t0               ; both to 8 bits
  ora t1
  cmp #256
  bcc :+
  lsr t0
  lsr t1
  bra :-
: lda t0
  cmp t1
  bcs @flat
  lda t1               ; steep: 64 - atan(dx/dy)
  sta t3
  lda t0
  jsr @div
  eor #$FFFF
  sec
  adc #64
  bra @q
@flat:
  lda t0
  beq @q
  sta t3
  lda t1
  jsr @div
@q: sta t3
  lda t2
  beq @r
  cmp #1
  beq @q1
  cmp #2
  beq @q2
  lda t3
  clc
  adc #128
  rts
@q1: lda #128
  sec
  sbc t3
  rts
@q2: lda #0
  sec
  sbc t3
  and #$00FF
  rts
@r: lda t3
  rts
@div:                  ; atan(A / t3) for A <= t3: 0-32, nearly straight
  xba
  sta $4204
  A8
  lda t3
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4214
  lsr
  lsr
  lsr
  cmp #32
  bcc :+
  lda #32
: rts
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
  sta n0               ; the interruption takes it as soon as sndh moves
  pla
  sta sndq,x
  lda n0
  sta sndh
  plx
  rts
: pla
  plx
  rts
snd_pump:              ; every blank, also while a room loads: the next command, or the next blocks of a recorded song
  .a8
  stz st_hd
  lda $2140
  cmp apuc
  bne @y
  ldx sndt
  cpx sndh
  beq @str
  ldy sndq,x           ; number and kind
  lda sndq+1,x
  cmp #1
  bne @send
  stz st_on
  A16
  lda cfg+CFG::digpt*2
  beq @tr
  tya
  and #$00FF
  beq @tr
  asl
  clc
  adc cfg+CFG::digpt*2
  tax
  lda f:HBK-2,x      ; (bank $81, one word back)
  beq @tr
  tax
  lda f:HBK+$0000,x
  tay
  lda f:HBK+$0002,x
  sta st_loop
  txa
  clc
  adc #4
  sta st_0
  sta st_rec
  jsr st_next
@tr:
  ldx sndt
  A8
@send:
  sty $2141
  jsr @cnt
  A16
  txa
  inc
  inc
  and #15
  sta sndt
  rts
@y: A16
  rts
  .a8
@cnt:
  lda apuc
  inc
  and #$7F
  sta apuc
  sta $2140
  rts
@str:
  .a8
  lda st_on
  beq @y
  lda $2143            ; blocks that fit
  beq @y
  cmp $2143
  bne @y
  A16
  and #$00FF
  cmp st_n
  bcc :+
  lda st_n
: sta st_c
  lda st_n
  sec
  sbc st_c
  sta st_n
  A8
  lda bright
  bmi @slow
  bit $213F            ; only if this is the beginning of the blank
  bit $2137
  lda $213D
  cmp #244
  bcs @late
  cmp #225
  bcc @late
  lda st_c             ; with the screen on they go by themselves: a line that tells, one for each four bytes, and another that tells
  sta $2141
  lda #10
  sta $2142
  jsr @cnt
  lda st_z+2
  sta $4377
  lda #$81
  sta st_tab
  sta st_tab+6
  stz st_tab+9
  stz $4374
  A16
  lda st_m
  sta st_tab+1
  sta st_tab+7
  lda st_p
  sta st_tab+4
  lda st_c
  asl
  asl
  asl
  adc st_c             ; 9 bytes each
  pha
  adc st_p
  sta st_p
  lda #$4044
  sta $4370
  lda #st_tab
  sta $4372
  pla
  lsr
  lsr
  A8
  ora #$80
  sta st_tab+3
  lda #$80
  sta st_hd
  A16
  bra @more
@late:                 ; a long copy did not let it come in time
  .a8
  A16
  lda st_n
  clc
  adc st_c
  sta st_n
  rts
@slow:                 ; with the screen off there may be copies going on: by hand
  .a8
  stz $420C            ; the lines of the frame before would come again
  lda st_c
  sta $2141
  lda #9
  sta $2142
  jsr @cnt
  pha
  A16
  lda st_c
  asl
  adc st_c
  tax
  ldy st_p
  A8
  pla
  sta st_c
: cmp $2140
  bne :-
@t: A16
  lda [st_z],y
  sta $2141
  iny
  iny
  A8
  lda [st_z],y
  sta $2143
  iny
  lda st_c
  inc
  and #$7F
  sta st_c
  sta $2140
: cmp $2140
  bne :-
  dex
  bne @t
  sta apuc
  A16
  sty st_p
@more:
  lda st_n
  bne :+
  jsr st_next
: rts
st_next:               ; next piece of the song
  .a16
  ldx st_rec
  lda f:HBK+$0004,x
  bne :+
  lda st_loop
  sta st_on            ; without going round it ends here: its last pieces are silence
  beq @x
  lda st_0
  sta st_rec
  bra st_next
: sta st_n
  lda f:HBK+$0000,x
  sta st_m
  clc
  adc #4
  sta st_p
  lda f:HBK+$0002,x
  and #$00FF
  xba
  sta st_z+1
  stz st_z
  txa
  clc
  adc #6
  sta st_rec
  lda #1
  sta st_on
@x: rts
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
txt_adr:               ; Y = number of the text: Y = its address, p2 = its bank. Keeps X
  tya
  asl
  asl
  clc
  adc cfg+CFG::textpt*2
  tay
  lda cfg+CFG::textbk*2
  sta p2+2
  stz p2
  lda [p2],y
  pha
  iny
  iny
  lda [p2],y
  sta p2+2
  ply
  rts
txt_str:               ; Y = number of the text, X = position, t0 = attributes. $0A goes to the next line
  jsr txt_adr
txt_find:              ; the same with Y = address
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
  clc
  adc t0
  jsr txt_put
  bra @l
@x: rts
txt_center:            ; Y = text, X = start of the row, t0 = attributes
  phx
  phy
  jsr txt_adr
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
  adc #$0030
  adc t0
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
; ---------- sprites ----------
oam_begin:
  stz oamx
  rts
oam_end:               ; hides what is not used any more and packs the extra bits
  ldx oamx
  lda #$F0F0
: cpx oamold
  bcs :+
  sta oam,x
  inx
  inx
  inx
  inx
  bra :-
: lda oamx
  sta oamold
  lsr
  lsr
  adc #3                ; (whole bytes of four)
  and #$00FC
  beq @x
  sta t0
  ldx #0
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
  iny
  inx
  inx
  inx
  inx
  cpx t0
  bcc @l
  A16
@x: rts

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
  cpy dynlast
  beq @same
  sty dynlast
  iny
  iny
  lda [spr],y
  sta dyn
  iny
  iny
  lda [spr],y
  sta dyn+2
  inc dyn+4
@same:
  ply
@fix:
  lda [spr],y
  tay
  lda [spr],y
  jeq @x
  sta t5
  iny
  iny
  asl
  asl
  adc oamx
  cmp #513
  bcs @slow
  lda s_fl              ; whole on the screen and not mirrored: the short way
  bne @slow
  lda t1
  dec
  cmp #160
  bcs @slow
  lda t2
  adc t0
  cmp #241
  bcs @slow
  lda t0
  bmi @slow
  lda t1
  dec
  xba
  ora t0
  sta t6
  lda oamx
  tax
  lsr
  lsr
  sta t7
@f: lda [spr],y
  clc
  adc t6
  sta oam,x
  iny
  iny
  lda [spr],y
  eor s_pr
  sta oam+2,x
  iny
  iny
  inx
  inx
  inx
  inx
  dec t5
  bne @f
  stx oamx
  txa
  lsr
  lsr
  tay
  ldx t7
  sty t7
  lda #$0202
: sta hit9,x
  inx
  inx
  cpx t7
  bcc :-
  rts
@slow:
  ldx oamx
@l: cpx #512
  jcs @x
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
  eor s_pr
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
  jne @l
  stx oamx
@x: rts


; ---------- pictures ----------
; A picture is kept in strips (rows of 32 tiles or columns of 20) that carry their drawings and their piece of map.
; Record: width, height (tiles), 0 rows / 1 columns, table of strips, colours (pointer, bank), sky (pointer, bank)
screen_off:
  lda #$0080
  sta bright
  stz hdman
  stz flash
  stz shake
  stz shofs
  jsr wait
  A8
  lda #$8F
  sta $2100
  lda st_hd            ; (a recorded song goes on)
  sta $420C
  lda #$80
  sta $2115
  A16
  stz dqn
  stz dyn+4
  rts
obj_reset:
  lda #$FFFF
  sta dynlast
  lda #512
  sta oamold
  jsr oam_begin
  jmp oam_end
pic_load:              ; A = picture. The screen must be off
  pha
  pha
  jsr an_init
  pla
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::picpt*2
  tax
  lda f:HBK+$0000,x
  sta pic_w
  lda f:HBK+$0002,x
  sta pic_h
  lda f:HBK+$0004,x
  sta pic_mode
  lda f:HBK+$0006,x
  sta pic_tab
  lda f:HBK+$0008,x
  sta $4302
  lda f:HBK+$000C,x
  sta t8
  lda f:HBK+$000E,x
  sta t9
  lda #$2200
  sta $4300
  lda #256
  sta $4305
  stz $2120
  A8
  stz $2121
  lda f:HBK+$000A,x
  sta $4304
  lda #1
  sta $420B
  lda #$09             ; mode 1, text in front
  sta $2105
  stz $2101
  lda #(V_MAP1>>8)|1
  sta $2107
  lda #(V_MAP2>>8)|1
  sta $2108
  lda #(V_MAP3>>8)
  sta $2109
  lda #$22
  sta $210B
  lda #$06
  sta $210C
  stz $212D
  stz $2106
  stz $2130
  stz $2131
  lda #$E0
  sta $2132
  A16
  lda cfg+CFG::fontpt*2
  sta p0
  lda cfg+CFG::fontbk*2
  sta p0+2
  lda #4096
  ldy #V_FONT
  jsr dma_vram
  ldx #$0015            ; empty maps. By columns there is a layer in front, whose last tile is empty
  ldy #0
  lda pic_mode
  bne :+
  lda pic_h             ; a tall one uses every tile, but it also fills its whole map
  cmp #32
  bcs @maps
: ldy #V_BG+1023*16
  sty $2116
  ldx #16
: stz $2118
  dex
  bne :-
  ldx #$0017
  ldy #1023
  lda pic_mode
  bne @maps
  ldx #$0015
@maps:
  stx tmain
  sty t0
  ldy #V_MAP1
  ldx #$0800
  lda t0
  sty $2116
: sta $2118
  dex
  bne :-
  ldy #V_MAP2
  ldx #$0800
  sty $2116
: sta $2118
  dex
  bne :-
  jsr set_grad
  stz bg1x
  lda #$FFFF
  sta bg1y
  pla
  jmp fx_load
set_grad:              ; sky of many colours, line by line: t8 = pointer, t9 = bank
  stz hdman
  lda t8
  sta skp
  lda t9
  sta skp+2
  beq @no
  lda t8
  sta $4352
  clc
  adc #170
  sta $4362
  A8
  lda t9
  sta $4354
  sta $4364
  lda #2
  sta $4350
  stz $4360
  lda #$32
  sta $4351
  sta $4361
  lda #$20             ; only on the backdrop
  sta $2131
  lda #$60
  sta hdman
  A16
@no: rts
; asks for strip A. With the screen off (bright = $80) it goes at once
pic_strip:
  sta t8
  asl
  asl
  clc
  adc pic_tab
  tax
  lda f:HBK+$0000,x
  sta p0
  lda f:HBK+$0002,x
  sta p0+2
  lda pic_mode
  bne @col
  lda t8               ; row: 32 tiles
  and #31
  xba
  asl                  ; *512 words
  clc
  adc #V_BG
  tax
  lda #1024
  ldy #$80
  jsr pic_send
  lda p0
  clc
  adc #1024
  sta p0
  lda t8
  and #31
  asl
  asl
  asl
  asl
  asl
  clc
  adc #V_MAP1
  tax
  lda #64
  ldy #$80
  bra pic_send
@col:
  lda t8               ; column: 20 tiles at column mod 40
: cmp #40
  bcc :+
  sbc #40
  bra :-
: asl
  asl
  asl
  asl
  asl
  asl
  sta t9               ; *64
  asl
  asl
  adc t9               ; *320 words
  adc #V_BG
  tax
  lda #640
  ldy #$80
  jsr pic_send
  lda p0
  clc
  adc #640
  sta p0
  lda t8
  and #31
  clc
  adc #V_MAP1
  tax
  lda t8
  and #32
  beq :+
  txa
  adc #$400
  tax
: lda #40
  ldy #$81
pic_send:
  phx
  ldx bright
  cpx #$80
  beq :+
  plx
  jmp dq_add
: plx
  A8
  pha
  tya
  sta $2115
  pla
  A16
  phx
  ply
  jsr dma_vram
  A8
  lda #$80
  sta $2115
  A16
  rts

; level A: record, picture, colours and drawings of its sprites
load_level:
  asl
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::levpt*2
  tax
  ldy #0
: lda f:HBK+$0000,x
  sta lv,y
  inx
  inx
  iny
  iny
  cpy #32
  bne :-
  jsr screen_off
  jsr obj_reset
  jsr txt_clear
  lda lv+LV::pic*2
  jsr pic_load
  A8
  lda #128
  sta $2121
  A16
  lda lv+LV::colpt*2
  sta $4302
  lda #256
  sta $4305
  lda #$2200
  sta $4300
  A8
  lda lv+LV::colbk*2
  sta $4304
  lda #1
  sta $420B
  A16
  stz spr
  lda lv+LV::sprbk*2
  sta spr+2
  lda lv+LV::objpt*2
  sta p0
  lda lv+LV::objbk*2
  sta p0+2
  lda lv+LV::objsz*2
  ldy #V_OBJ+$200      ; the first 8 squares are for the moving drawing
  jmp dma_vram

whole_pic:             ; A = picture of one screen, with nothing else
  pha
  stz inj
  jsr screen_off
  stz dynv
  jsr obj_reset
  jsr txt_clear
  pla
  jsr pic_load
  stz bg2x
  stz bg2y
  stz t7
: lda t7
  jsr pic_strip
  inc t7
  lda t7
  cmp #28
  bne :-
  jmp fx_m7

; ---------- screens ----------
.segment "BSS"
cont: .res 2
sel: .res 2
curtxt: .res 2
inj: .res 2             ; a touch from outside (the editor): 1 use, 2 look
injy: .res 2            ; its height
trow: .res 2
.export inj,injy
.segment "CODE"
.import viewtab
.import save_ok
title:
  AXY16
  ldx #$1FFF
  txs
  lda cfg+CFG::titlepic*2
  jsr whole_pic
  stz sel
  stz demo
  stz idle
  jsr save_ok
  sta cont
  sta sel
  jsr game_name        ; what each kind of game writes on the title
  lda cfg+CFG::mustitle*2
  jsr music
  jsr fade_in
@l: jsr rand
  lda cont
  bne @two
  lda cfg+CFG::txtpal*2
  sta t0
  ldx cfg+CFG::titlerow*2
  lda frame
  and #32
  bne :+
  ldy #0
  jsr txt_str
  bra @key
: jsr row_clear
  bra @key
@two:
  ldy sel
  lda cfg+CFG::txtpal*2
  cpy #0
  beq :+
  eor #$0400
: sta t0
  ldy #2
  ldx cfg+CFG::titlerow*2
  jsr txt_str
  ldy sel
  lda cfg+CFG::txtpal*2
  cpy #1
  beq :+
  eor #$0400
: sta t0
  ldy #1
  lda cfg+CFG::titlerow*2
  clc
  adc #128
  tax
  jsr txt_str
  lda padn
  and #$2C00
  bne @tog
  lda mdy
  clc
  adc #6
  cmp #13
  bcc @key
@tog:
  lda sel
  eor #1
  sta sel
  lda #1
  jsr sfx
@key:
  jsr wait
  lda cont              ; touched one of the two lines?
  beq :+
  lda inj
  beq :+
  lda injy
  asl
  asl
  asl
  sec
  sbc #96
  cmp cfg+CFG::titlerow*2
  lda #1
  bcc @t1
  lda #0
@t1: sta sel
: lda cfg+CFG::attract*2
  ora cfg+CFG::rectime*2
  beq @nod
  lda pad
  ora mdx
  ora mdy
  ora mbt
  beq :+
  stz idle
: inc idle
  ldx cfg+CFG::attract*2
  bne :+
  ldx #720              ; with no demonstration, the records after twelve seconds
: cpx idle
  bcs @nod
  lda cfg+CFG::attract*2
  bne :+
  jsr fade_out
  jmp rec_loop
: inc demo              ; nobody is there: it shows itself
  jsr fade_out
  lda #0
  jmp game_start
@nod:
  jsr pressed
  jeq @l
  lda #0
  jsr sfx
  jsr fade_out
  lda sel
  bne :+
  lda #2                ; a new game: its opening
  jsr scenes
: lda sel
  jmp game_start       ; A = 1: goes on with the saved game

pressed:               ; any button?
  lda inj
  beq :+
  stz inj
  rts
:
  lda padn
  and #$90C0
  bne :+
  lda mbt
  and #$0100
: rts

; ---------- scenes: a picture with words, for the logos, the opening and the story ----------
.segment "BSS"
scx: .res 2             ; its record
scl: .res 2             ; place in the list
scskip: .res 2          ; Start leaves all the list
scn: .res 2             ; frames left
sca: .res 2             ; where the letters go on, and their bank
scb: .res 2
scp: .res 2             ; where the next one is written, and the start of its row
scr: .res 2
scf: .res 2             ; all the rest at once
scloop: .res 2          ; in the loop: with their own time, the words at once, and a button leaves all of them
.segment "CODE"
scenes:                 ; A = 0 the logos, 2 the opening, 4 the loop of the title
  pha
  and #4
  sta scloop
  pla
  clc
  adc cfg+CFG::scnpt*2
  tax
  lda f:HBK+$0000,x
  sta scl
  stz scskip
@l: ldx scl
  lda f:HBK+$0000,x
  bmi @x
  inc scl
  inc scl
  jsr show_scene
  lda scskip
  beq @l
@x: stz scloop
  rts
show_scene:             ; scene A. The screen comes dark and is left dark
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::scnpt*2
  clc
  adc #6
  sta scx
  stz scskip
  tax
  lda f:HBK+$0000,x
  jsr whole_pic
  ldx scx
  lda f:HBK+$0008,x
  bmi :+                ; the song that was playing goes on
  jsr music
: ldx scx
  lda scloop
  bne @w
  lda f:HBK+$000A,x
  bne :+
@w: jsr sc_text
: ldx scx
  lda f:HBK+$000E,x     ; its sound, + 1
  beq :+
  dec
  jsr sfx
: jsr fade_in
  ldx scx
  lda f:HBK+$000C,x
  ldy scloop
  bne @t
  lda f:HBK+$000A,x
  beq :+
  jsr sc_type
  lda scskip
  bne @o
: ldx scx
  lda f:HBK+$0002,x
  bne @t
  jsr waitkey
  bra @e
@t: sta scn
: jsr wait
  jsr pressed
  bne @p
  dec scn
  bne :-
  bra @e
@p: lda scloop
  bne @a
@e: lda padn
  and #$1000
@a: sta scskip
@o: jmp fade_out
sc_text:                ; all the words
  lda f:HBK+$0004,x
  bmi :+
  tay
  lda f:HBK+$0006,x
  tax
  lda cfg+CFG::txtpal*2
  sta t0
  jmp txt_str
: rts
sc_type:                ; letter by letter; a button writes the rest
  lda f:HBK+$0004,x
  bmi @x
  tay
  lda f:HBK+$0006,x
  sta scp
  sta scr
  stz scf
  jsr txt_adr
  sty sca
  lda p2+2
  sta scb
@c: stz p2
  lda scb
  sta p2+2
  ldy sca
  inc sca
  lda [p2],y
  and #$00FF
  beq @x
  cmp #$000A
  bne :+
  lda scr
  clc
  adc #64
  sta scr
  sta scp
  bra @c
: ldx scp
  inc scp
  inc scp
  cmp #$0020
  beq @c
  clc
  adc cfg+CFG::txtpal*2
  jsr txt_put
  lda scf
  bne @c
  jsr wait
  jsr pressed
  bne @f
  jsr wait
  jsr pressed
  beq @c
@f: inc scf
  lda padn
  and #$1000
  sta scskip
  beq @c
@x: rts

over_or_end:           ; A = picture, Y = song, X = text, trow = its row
  phx
  phy
  jsr whole_pic
  pla
  jsr music
  plx
  stx curtxt
  jsr fade_in
@p: lda cfg+CFG::txtpal*2
  sta t0
  ldx trow
  jsr row3
  ldy curtxt
  ldx trow
  jsr txt_str
  lda #40
  sta t7
: jsr wait
  dec t7
  bne :-
: jsr wait
  jsr pressed
  beq :-
  lda #1
  jsr sfx
  rts
row3:
  jsr row_clear
  jsr row_clear
  jsr row_clear
  jsr row_clear
  jmp row_clear
gameover:
  lda cfg+CFG::overrow*2
  sta trow
  lda cfg+CFG::overpic*2
  ldy cfg+CFG::musover*2
  ldx #3
  jsr over_or_end
  jsr fade_out
  jmp title
ending:
  lda cfg+CFG::endrow*2
  sta trow
  lda cfg+CFG::endpic*2
  ldy cfg+CFG::musend*2
  ldx #8
  jsr over_or_end
: inc curtxt
  lda curtxt
  sec
  sbc #8
  cmp cfg+CFG::nending*2
  bcs :+
  ldx trow
  jsr row3
  lda cfg+CFG::txtpal*2
  sta t0
  ldy curtxt
  ldx trow
  jsr txt_str
  jsr waitkey
  bra :-
: jsr fade_out
  jmp title
waitkey:
  lda #15
  sta t7
: jsr wait
  dec t7
  bne :-
: jsr wait
  jsr pressed
  beq :-
  rts
.export waitkey

save_sum:              ; sum of 1024 bytes of the saved game
  ldx #8
  lda #$1234
: clc
  adc f:SRAM,x
  inc
  inx
  inx
  cpx #1024
  bne :-
  rts

row_clear:             ; X = start of the row; leaves the next one
  ldy #32
: lda #0
  phy
  jsr txt_put
  ply
  dey
  bne :-
  rts

do_pause:
  lda padn
  and #$1000
  beq @x
  lda #$0400
  jsr sndcmd
  inc an_off
  lda #7
  sta bright
: jsr wait
  lda padn
  and #$1000
  beq :-
  lda #15
  sta bright
  stz an_off
  lda #$0500
  jsr sndcmd
@x: rts

.segment "HEAD"
  .byte "SFCREATOR GAME       "
  .byte $30,$02,$0C,$03,$01,$33,$00
  .word $FFFF,$0000
  .word 0,0,vnull,vnull,vnull,nmi,0,vnull
  .word 0,0,vnull,0,vnull,vnull,reset,vnull
