; SFCreator engine: tables of records of pinball and races. Ten places with three letters, kept in the cartridge.
; A value is two words, high and low, and more is better: a race keeps its times upside down.
.include "defs.inc"
NREC = 10
ENT  = 10               ; value, and the number of each letter in text 32
TAB0 = 512              ; each table: who it belongs to, sum, places
.segment "BSS"
rbase: .res 2
rrank: .res 2           ; the place that has just been won, or $FFFF
rini: .res 6
rcur: .res 2            ; letter that is being chosen
rlen: .res 2            ; how many letters there are
rnext: .res 2
rvh: .res 2
rvl: .res 2
rkh: .res 2             ; frames the cross has been held
rent: .res 2
rrow: .res 2
rn: .res 2
rst: .res 2
.export rlen,rn,rcur,rrank,rkh
.segment "CODE"

rec_base:               ; A = table: rbase, X = where it is. One that is not good begins again
  xba
  lsr
  clc
  adc #TAB0
  sta rbase
  tax
  lda cfg+CFG::saveid*2
  eor #$5243
  cmp f:SRAM,x
  bne @new
  jsr rec_sum
  cmp f:SRAM+2,x
  beq @x
@new:
  ldy #NREC*ENT/2
: lda #0
  sta f:SRAM+4,x
  inx
  inx
  dey
  bne :-
  jsr rec_seal
@x: rts
rec_seal:               ; signs it
  ldx rbase
  lda cfg+CFG::saveid*2
  eor #$5243
  sta f:SRAM,x
  jsr rec_sum
  sta f:SRAM+2,x
  rts
rec_sum:                ; keeps X
  phx
  ldy #NREC*ENT/2
  lda #$1357
: clc
  adc f:SRAM+4,x
  rol
  inx
  inx
  dey
  bne :-
  plx
  rts

rec_new:                ; A = table, rvh and rvl = value. If it is one of the ten, asks for the letters and shows them. The screen comes dark and is left dark
  pha
  lda cfg+CFG::rectime*2
  bne :+
  pla
  rts
: pla
  jsr rec_base
  ldx rbase
  stz rrank
@f: lda f:SRAM+4,x
  cmp rvh
  bcc @here
  bne @n
  lda f:SRAM+6,x
  cmp rvl
  bcc @here
@n: txa
  clc
  adc #ENT
  tax
  inc rrank
  lda rrank
  cmp #NREC
  bne @f
  rts
@here:
  txa
  clc
  adc #4
  sta rent
  adc #ENT
  sta t0
  lda rbase             ; the ones below go down
  clc
  adc #4+NREC*ENT-2
  tax
: cpx t0
  bcc :+
  lda f:SRAM-ENT,x
  sta f:SRAM,x
  dex
  dex
  bra :-
: jsr rec_put
  lda cfg+CFG::recpic*2
  jsr whole_pic
  lda #$2C00
  sta t0
  ldy #31
  ldx #6*64
  jsr txt_center
  lda #$2000
  sta t0
  ldy #33
  ldx #19*64
  jsr txt_center
  lda #$2400
  sta t0
  ldx #9*64+20*2
  jsr rec_fmt
  ldy #32
  jsr txt_adr
  phy
  ldx #0
: lda [p2],y
  iny
  inx
  and #$00FF
  bne :-
  dex
  stx rlen
  ply
  stz rcur
  jsr rec_lets
  lda cfg+CFG::recmus*2
  jsr music
  jsr fade_in
@l: jsr rec_lets
  jsr wait
  lda pad
  and #$0C00
  bne :+
  stz rkh
  bra @ms
: inc rkh
  lda rkh
  cmp #1
  beq @mv
  cmp #20
  bcc @sd
  and #3
  bne @sd
@mv: lda pad
  and #$0800
  bne @up
@dn: jsr rec_dn
  bra @sd
@up: jsr rec_up
  bra @sd
@ms: lda mdy             ; the mouse, away or closer
  beq @sd
  bmi @up
  bra @dn
@sd: lda padn
  and #$0200
  beq :+
  lda rcur
  beq @l
  dec rcur
  bra @snd
: lda padn
  and #$0100
  bne :+
  jsr pressed
  beq @l
: inc rcur
@snd: lda #1
  jsr sfx
  lda rcur
  cmp #3
  bcc @l
  jsr rec_put
  lda #0
  jsr sfx
  jsr rec_lets
  jsr fade_out
  jmp rec_see
rec_put:                ; the entry of the new one
  ldx rent
  lda rvh
  sta f:SRAM,x
  lda rvl
  sta f:SRAM+2,x
  lda rini
  sta f:SRAM+4,x
  lda rini+2
  sta f:SRAM+6,x
  lda rini+4
  sta f:SRAM+8,x
  jmp rec_seal
rec_up:
  lda rcur
  asl
  tax
  lda rini,x
  inc
  cmp rlen
  bcc :+
  lda #0
: sta rini,x
  rts
rec_dn:
  lda rcur
  asl
  tax
  lda rini,x
  bne :+
  lda rlen
: dec
  sta rini,x
  rts
rec_lets:               ; the three letters, with a mark under the one that is being chosen
  ldy #32
  jsr txt_adr
  sty rst
  stz rn
@l: lda rn
  asl
  tax
  lda rini,x
  clc
  adc rst
  tay
  lda rn
  asl
  asl
  asl
  adc #13*64+12*2
  tax
  lda [p2],y
  and #$00FF
  ora #$2000
  ldy rn
  cpy rcur
  bne :+
  ora #$2400
: jsr txt_put
  txa
  clc
  adc #64-2
  tax
  lda #0
  ldy rn
  cpy rcur
  bne :+
  pha
  lda frame
  and #16
  cmp #16
  pla
  bcs :+
  lda #$2C00+'-'
: jsr txt_put
  inc rn
  lda rn
  cmp #3
  bne @l
  rts

rec_see:                ; the table in rbase until a button or its time: carry set if there was a button
  lda cfg+CFG::recpic*2
  jsr whole_pic
  lda #$2C00
  sta t0
  ldy #30
  ldx #2*64
  jsr txt_center
  lda cfg+CFG::recname*2
  beq :+
  sta t0
  lda rbase             ; which one it is
  sec
  sbc #TAB0
  asl
  xba
  and #$00FF
  adc t0
  tay
  lda #$2400
  sta t0
  ldx #4*64
  jsr txt_center
: ldy #32
  jsr txt_adr
  sty rst
  lda rbase
  clc
  adc #4
  sta rent
  stz rn
  lda #6*64
  sta rrow
@l: ldy #$2000
  lda rn
  bne :+
  ldy #$2C00
: cmp rrank
  bne :+
  ldy #$2400
: sty t0
  lda rrow
  clc
  adc #7*2
  tax
  ldy #1
  lda rn
  inc
  cmp #10
  bcc :+
  iny
: jsr txt_num
  ldx rent
  lda f:SRAM,x
  sta rvh
  lda f:SRAM+2,x
  sta rvl
  ora rvh
  bne :+
  lda rrow
  clc
  adc #10*2
  tax
  lda #'-'
  clc
  adc t0
  pha
  jsr txt_put
  lda 1,s
  jsr txt_put
  pla
  jsr txt_put
  bra @n
: lda f:SRAM+4,x
  sta t4
  lda f:SRAM+6,x
  sta t5
  lda f:SRAM+8,x
  sta t6
  lda rrow
  clc
  adc #10*2
  tax
  ldy t4
  jsr @let
  ldy t5
  jsr @let
  ldy t6
  jsr @let
  lda rrow
  clc
  adc #25*2
  tax
  jsr rec_fmt
@n: lda rent
  clc
  adc #ENT
  sta rent
  lda rrow
  clc
  adc #128
  sta rrow
  inc rn
  lda rn
  cmp #NREC
  jne @l
  lda cfg+CFG::recmus*2
  jsr music
  jsr fade_in
  lda cfg+CFG::rectime*2
  sta rn
: jsr wait
  jsr pressed
  bne :+
  dec rn
  bne :-
: jmp fade_out
@let: tya
  clc
  adc rst
  tay
  lda [p2],y
  and #$00FF
  clc
  adc t0
  jmp txt_put

rec_loop:               ; after the demonstration: one table each time, and the title again
  stz demo
  lda cfg+CFG::rectime*2
  beq @t
  lda #$FFFF
  sta rrank
  lda rnext
  cmp cfg+CFG::rectabs*2
  bcc :+
  lda #0
: pha
  inc
  sta rnext
  pla
  jsr rec_base
  jsr rec_see
@t: lda #4                ; the scenes of the loop
  jsr scenes
  jmp title
