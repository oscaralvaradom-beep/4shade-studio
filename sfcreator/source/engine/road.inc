; The road of the arcades: a straight road is drawn once in the first layer, a line for each width, and the lists of the lines choose for each
; line of the screen which one is shown and how far to the side. Curves push the lines sideways and hills choose others. Four drawings
; one under the other: light and dark pieces, outside and in a tunnel. What is higher than the road is the sky, in the second layer.
W0 = 62                 ; half width of a road of 100 %
RMIN = 20               ; the road never goes higher
.global oam,hit9
.include "roadtab.inc"

game_nmi:               ; in the blank, with the frame ready
  lda m7r
  bne :+
  rts
: cmp #2
  beq :+
  lda #rbt0
  ldx #wtb
  ldy #btb
  bra :++
: lda #rbt1
  ldx #wtb+32
  ldy #btb+32
: sta $4312
  stx $4322
  sty $4332
  A8
  lda w12
  sta $2123
  beq :+
  lda #$03
: sta $212E
  A16
  stz m7r
  rts
rbt0: .byte $F0
  .addr m7ab
  .byte $F0
  .addr m7ab+448
  .byte 0
rbt1: .byte $F0
  .addr m7ab+896
  .byte $F0
  .addr m7ab+896+448
  .byte 0
viewtab: .addr 0

d64: lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  rts
asr3: cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts
; ---------- sums. The multiplier of the matrices is free: $211B twice (16 bits), $211C (8), and the product at once in $2134 ----------
; The list of lines (HDMA) that moves the road writes through the same latch as $211B: if it came between the two writes the number would be
; wrong. It only comes at the end of a line, so when the writes end there they are made once more.
.macro m16 lo, hi       ; 8 bits: lo, hi = the number to multiply
.local @ok
  lda lo
  sta $211B
  lda hi
  sta $211B
  bit $4212
  bvc @ok
  lda lo
  sta $211B
  lda hi
  sta $211B
@ok:
.endmacro
mlt:                    ; signed A * Y (0-127) / 128
  A8
  sta $211B
  xba
  sta $211B
  bit $4212
  bvc :+
  xba
  sta $211B
  xba
  sta $211B
:
  tya
  sta $211C
  lda $2134
  asl
  A16
  lda $2135
  rol
  rts
zs:                     ; A = distance (256 = a piece of road, less than 80): sc = how big things are there
  cmp #16*256
  bcs :+
  and #$FFFE
  tax
  lda snear,x
  sta sc
  rts
: lsr
  lsr
  lsr
  lsr
  and #$FFFE
  tax
  lda sfar,x
  sta sc
  rts
pjy:                    ; ph = how much lower than the camera: A = its line
  A8
  m16 {ph}, {ph+1}
  lda sc+1
  sta $211C
  lda $2134
  asl
  A16
  lda $2135
  rol
  sta po
  A8
  lda sc
  sta $211C
  A16
  lda $2135
  asl
  asl
  xba
  and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: clc
  adc po
  clc
  adc cfg+G+RC::yh*2
  rts
pjw:                    ; pw = half width of a road of 100 % there, 128 = 1 dot
  A8
  m16 {#<(W0*8)}, {#>(W0*8)}
pjw1:
  .a8
  lda sc+1
  sta $211C
  A16
  lda $2134
  sta pw
  A8
  lda sc
  sta $211C
  A16
  lda $2135
  asl
  clc
  adc pw
  sta pw
  rts
pjx:                    ; px = to the side (2048 = half a road): A = pcx = dots from the middle, 8 = 1 dot
  A8
  m16 {px}, {px+1}
  lda pw+1
  lsr
  sta $211C
  lda $2134
  asl
  A16
  lda $2135
  rol
  bmi :++
  cmp #1400
  bcc :+
  lda #1400
: bra :++
: cmp #.loword(-1400)
  bcs :+
  lda #.loword(-1400)
: asl
  sta pcx
  lda pw
  lsr
  lsr
  A8
  and #$7F
  sta $211C
  A16
  lda $2135
  jsr asr3
  cmp #$8000
  ror
  cmp #$8000
  ror
  clc
  adc pcx
  sta pcx
  rts

; ---------- start of a track ----------
load_track:             ; A = track
  sta track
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
  stz p0
  lda lv+LV::datbk*2
  sta p0+2
  ldy lv+LV::datpt*2
  ldx #0
: lda [p0],y
  sta tk,x
  iny
  iny
  inx
  inx
  cpx #TK::tkend*2
  bne :-
  lda tk+TK::nseg*2
  asl
  asl
  clc
  adc tk+TK::segs*2
  sta segz
  lda p0+2
  pha
  lda tk+TK::roaddat*2  ; the road: from the beginning of the video memory
  sta p0
  lda tk+TK::roadbk*2
  sta p0+2
  lda tk+TK::roadsz*2
  ldy #0
  jsr dma_vram
  lda tk+TK::vid*2
  sta p0
  lda tk+TK::vidbk*2
  sta p0+2
  lda #12288
  ldy #$6800
  jsr dma_vram
  lda cfg+CFG::fontpt*2
  sta p0
  lda cfg+CFG::fontbk*2
  sta p0+2
  lda #4096
  ldy #V_FONT
  jsr dma_vram
  lda lv+LV::objpt*2
  sta p0
  lda lv+LV::objbk*2
  sta p0+2
  lda lv+LV::objsz*2
  ldy #$4200
  jsr dma_vram
  A8
  stz $2121
  A16
  lda tk+TK::pal*2
  sta $4302
  lda #$2200
  sta $4300
  lda #256
  sta $4305
  A8
  lda tk+TK::palbk*2
  sta $4304
  lda #1
  sta $420B
  A16
  lda lv+LV::colpt*2
  sta $4302
  lda #256
  sta $4305
  A8
  lda lv+LV::colbk*2
  sta $4304
  lda #1
  sta $420B
  A16
  pla
  sta p0+2
  stz p0
  stz spr
  lda lv+LV::sprbk*2
  sta spr+2
  lda #$4000
  sta dynv
  A8
  lda #$19              ; squares of 16 dots in the first layer
  sta $2105
  lda #$02              ; sprites from $4000
  sta $2101
  lda #$33              ; the road: from $3000, 64x64 squares
  sta $2107
  lda #(V_MAP1>>8)|1
  sta $2108
  lda #(V_MAP3>>8)
  sta $2109
  lda #$60
  sta $210B
  lda #$66
  sta $210C
  stz $212D
  stz $2106
  stz $2123
  stz $212E
  stz $212A
  stz $2130
  stz $2131
  lda #$43              ; lists: the road, by address; the window; the sky
  sta $4310
  lda #$0D
  sta $4311
  lda #^EBK
  sta $4314
  stz $4317
  lda #$01
  sta $4320
  lda #$28
  sta $4321
  stz $4324
  lda #$03
  sta $4330
  lda #$0F
  sta $4331
  stz $4334
  A16
  lda #$0017
  sta tmain
  stz skp
  stz skp+2
  stz pic_mode
  stz an_n
  stz hdn
  stz bg1x
  stz bg1y
  stz m7r
  stz rbo
  stz w12
  ldx #0                ; the lists, without road
  lda #$FFFF
: stz m7ab,x
  stz m7ab+896,x
  sta m7ab+2,x
  sta m7ab+898,x
  dec
  inx
  inx
  inx
  inx
  cpx #896
  bne :-
  lda #224
  sta rbt
  sta rbt+2
  lda lv+LV::pic*2
  jsr fx_load
  lda lv+LV::music*2
  jmp music

begin:                  ; everybody to the line
  ldx #510
: stz otaken,x
  dex
  dex
  bpl :-
  ldx #0
  txy
@p: lda tk+TK::grid*2,y ; to the side, piece of road, part of it
  sta r_x,x
  sta r_t,x
  lda tk+TK::grid*2+2,y
  sta r_n,x
  lda tk+TK::grid*2+4,y
  sta r_f,x
  stz r_s,x
  stz r_l,x
  stz r_on,x
  stz r_y,x
  txa
  lsr
  dec                   ; the player, or a rival of those there are
  bmi @on
  cmp tk+TK::nriv*2
  bcs @no
@on: inc r_on,x
@no: tya
  clc
  adc #6
  tay
  inx
  inx
  cpx #NR
  bne @p
  stz obc
  stz obr
  stz skyf
  stz skyd
  stz r_z
  stz bst
  stz sink
  stz lean
  stz over
  stz won
  stz nhit
  stz hits
  stz off
  lda #1
  sta r_mat
  lda frame
  sec
  sbc #100
  sta lasth
  stz coins
  stz tf
  stz ts
  stz tm
  stz msgt
  lda #1
  sta place
  lda cfg+G+RC::turbos*2
  sta tur
  lda tk+TK::limit*2
  sta left
  lda #$FFFF
  ldx #14
: sta hudc,x
  dex
  dex
  bpl :-
  rts

; ---------- the player ----------
driver:
  lda pad               ; u4 = what is pressed. In the demonstration and after the end it goes by itself
  ldy tk+TK::auto*2
  beq :+
  ora #$8000
: sta u4
  lda demo
  ora over
  beq @go
  lda #$8000
  sta u4
  lda r_x
  clc
  adc #200
  bpl :+
  lda #$8100
  sta u4
  bra @go
: cmp #400
  bcc @go
  lda #$8200
  sta u4
@go: lda go
  beq :+
  stz u4
:                       ; lean goes little by little from -8 to 8
  lda u4
  and #$0300
  beq @c
  and #$0200
  bne @l
  lda lean
  bmi @cc
  cmp #8
  bcs @t
  inc lean
  bra @t
@l: lda lean
  dec
  bpl @cc
  cmp #$FFF8            ; (already one less)
  bcc @t
  dec lean
  bra @t
@c: lda lean
  beq @t
@cc: lda lean
  bmi :+
  dec
  dec
  bpl @cs
  lda #0
  bra @cs
: inc
  inc
  bmi @cs
  lda #0
@cs: sta lean
@t: lda r_s             ; how fast, 0-127
  xba
  lsr
  and #$007F
  sta u0
  jsr curv
  pha
  ldy tk+TK::push*2     ; a curve throws outwards, the more the faster
  jsr mlt
  asl
  asl
  asl
  ldy u0
  jsr mlt
  sta u1
  lda u4                ; braking or with L or R it holds on better
  and #$4030
  beq :+
  lda u1
  cmp #$8000
  ror
  sta u1
: lda lean              ; the wheel
  asl
  asl
  asl
  asl
  ldy tk+TK::steerk*2
  jsr mlt
  sta u2
  lda u0                ; slow, less
  cmp #32
  bcs :+
  asl
  asl
  tay
  lda u2
  jsr mlt
  sta u2
: lda r_x
  clc
  adc u2
  sec
  sbc u1
  sta r_x
  pla                   ; the sky goes round
  ldy u0
  jsr mlt
  asl
  asl
  asl
  asl
  asl
  clc
  adc skyf              ; 128 = 1 dot, and it goes round at 512
  sta skyf
  ; on the road?
  jsr wide              ; u5 = its edge
  stz off
  lda r_x
  bpl :+
  eor #$FFFF
  inc
: cmp u5
  bcc @in
  ldy tk+TK::walls*2
  beq @grass
  lda u5                ; against the wall: along it, slower
  ldy r_x
  bpl :+
  eor #$FFFF
  inc
: sta r_x
  lda r_s
  cmp #40*128
  bcc @in
  lsr
  lsr
  lsr
  lsr
  sta u0
  lda r_s
  sec
  sbc u0
  sta r_s
  lda hits
  bne @in
  lda #20
  sta hits
  lda cfg+G+RC::sbump*2
  jsr sfx
  lda #4
  sta shake
  jsr bn_hit
  bra @in
@grass: inc off
  stz r_mat
  lda u5                ; and not further than this
  clc
  adc #2600
  sta u5
  ldy r_x
  bpl :+
  cmp r_x
  eor #$FFFF
  inc
  sta u5
  lda r_x
  cmp u5
  bcs @mv
  lda u5
  sta r_x
  bra @mv
: cmp r_x
  bcs @mv
  sta r_x
  bra @mv
@in: lda #1
  sta r_mat
@mv: lda hits
  beq :+
  dec hits
: jsr speed
  ldx #0
  jsr forth
  bcc @x
  lda over
  bne @x
  jmp newlap
@x: rts
curv:                   ; the curve where racer 0 is
  ldx #0
curvx: lda r_n,x
  asl
  asl
  adc tk+TK::segs*2
  tay
  lda [p0],y
  and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: cmp #0                ; (the sign, for whoever asks)
  rts
wide:                   ; u5 = half of the road where the player is (2048 = 100 %)
  lda r_n
  asl
  asl
  adc tk+TK::segs*2
  tay
  iny
  lda [p0],y
  and #$007F
  tay
  lda tk+TK::latk*2
  jsr mlt
  sta u5
  rts
forth:                  ; racer X goes on. Carry set: it went over the line
  lda r_s,x
  lsr
  lsr
  sta u0
  lda r_f,x
  clc
  adc r_s,x
  sta r_f,x
  bcc :+
  inc r_n,x
: lda r_f,x
  clc
  adc u0
  sta r_f,x
  bcc :+
  inc r_n,x
: lda r_n,x
  cmp tk+TK::nseg*2
  bcc @x
  sbc tk+TK::nseg*2
  sta r_n,x
  inc r_l,x
  sec
@x: rts
newlap:
  lda r_l
  cmp #2
  bcc @x
  lda tk+TK::ptlap*2
  jsr bn_add
  lda r_l
  ldy tk+TK::lend*2
  bne @one
  cmp tk+TK::laps*2
  beq @last
  bcc @one
  lda tk+TK::need*2
  beq @w
  cmp place
  bcs @w
  lda #25
  jmp finish0
@w: lda #24
  jmp finish1
@last: lda #23
  bra :+
@one: lda #17
: ldy #80
  jsr message
  lda cfg+G+RC::slap*2
  jmp sfx
@x: rts

; ---------- the others ----------
rivals:
  lda #1
  sta u4                ; place of the player
  ldx #2
@l: lda r_on,x
  jeq @n
  lda go
  jne @n
  phx                   ; which side of the road, now and then
  txa
  xba
  lsr
  lsr
  adc frame
  and #$00FF
  bne @same
  jsr rand
  plx
  phx
  and #$000E
  tay
  lda lanes,y
  sta r_t,x
@same: plx
  phx
  jsr curvx             ; in the curves they slow down a little
  bpl :+
  eor #$FFFF
  inc
: xba
  lsr
  lsr
  sta u3
  plx
  txa                   ; each one a little slower than the one before
  xba
  asl
  sta u2
  lda tk+TK::rspeed*2
  sec
  sbc u2
  sec
  sbc u3
  bcs :+
  lda #20*128
: sta u3
  ldy tk+TK::traf*2
  bne @sp
  jsr isahead           ; the ones behind try harder, the ones ahead wait a little
  lda u3
  bcc @beh
  lsr
  lsr
  lsr
  lsr
  eor #$FFFF
  sec
  adc u3
  sta u3
  inc u4
  bra @sp
@beh: lsr
  lsr
  lsr
  clc
  adc u3
  bcs @sp
  sta u3
@sp: lda r_s,x
  cmp u3
  bcs @dn
  adc #300
  bra @st
@dn: sbc #400
  bcs :+
  lda #0
: cmp u3
  bcs @st
  lda u3
@st: sta r_s,x
  lda r_t,x             ; towards its side
  sec
  sbc r_x,x
  bmi @lt
  cmp #20
  bcc :+
  lda #20
: bra @mx
@lt: cmp #.loword(-20)
  bcs @mx
  lda #.loword(-20)
@mx: clc
  adc r_x,x
  sta r_x,x
  jsr forth
  jsr reldist           ; A = pieces from the player to it
  ldy tk+TK::traf*2
  beq @far
  cmp #$8000            ; the traffic left behind comes again from far ahead
  bcc @ah
  cmp #.loword(-10)
  bcs @far
  bra @again
@ah: cmp #160
  bcc @far
@again: phx
  jsr rand
  and #$003F
  adc #76
  adc r_n
  cmp tk+TK::nseg*2
  bcc :+
  sbc tk+TK::nseg*2
: plx
  sta r_n,x
  phx
  jsr rand
  plx
  and #$000E
  tay
  lda lanes,y
  sta r_t,x
  sta r_x,x
  bra @n
@far: clc
  adc #1
  cmp #3
  bcs @n
  jsr touch
@n: inx
  inx
  cpx #NR
  jne @l
  lda go
  ora over
  bne :+
  lda u4
  sta place
: rts
lanes: .word 0,1200,.loword(-1200),600,.loword(-600),1200,.loword(-1200),0
isahead:                ; carry set: racer X goes before the player
  lda r_l,x
  cmp r_l
  bne @r
  lda r_n,x
  cmp r_n
  bne @r
  lda r_f,x
  cmp r_f
@r: rts
reldist:                ; pieces from the player to racer X, the short way round
  lda tk+TK::nseg*2
  lsr
  sta u0
  lda r_n,x
  sec
  sbc r_n
  bpl @p
  sta u1
  clc
  adc u0
  bpl @k
  lda u1
  clc
  adc tk+TK::nseg*2
  rts
@k: lda u1
  rts
@p: cmp u0
  bcc @x
  sbc tk+TK::nseg*2
@x: rts
touch:                  ; the player and racer X, that is less than two pieces away
  xba                   ; (A = 0, 1 or 2: one less)
  sec
  sbc #$0100
  sta u0
  lda r_f,x
  xba
  and #$00FF
  clc
  adc u0
  sta u0
  lda r_f
  xba
  and #$00FF
  eor #$FFFF
  sec
  adc u0
  sta u0
  clc
  adc #150
  cmp #300
  bcs @x
  lda r_x,x
  sec
  sbc r_x
  sta u1
  clc
  adc #560
  cmp #1120
  bcs @x
  lda u0
  bmi @back
  lda r_s               ; it is in front: the player stays behind
  cmp r_s,x
  bcc @side
  lda r_s,x
  sta u2
  lsr
  lsr
  lsr
  eor #$FFFF
  sec
  adc u2
  sta r_s
  bra @side
@back: lda r_s,x
  cmp r_s
  bcc @side
  lda r_s
  lsr
  sta r_s,x
@side: lda u1           ; and each one to its side
  bmi :+
  lda #90
  bra :++
: lda #.loword(-90)
: sta u1
  clc
  adc r_x,x
  sta r_x,x
  lda r_x
  sec
  sbc u1
  sta r_x
  lda hits
  bne @x
  lda #16
  sta hits
  lda #3
  sta shake
  phx
  lda cfg+G+RC::sbump*2
  jsr sfx
  lda tk+TK::traf*2
  beq :+
  jsr bn_hit
: plx
@x: rts

; ---------- the road ----------
camera:
  lda r_f               ; the camera is behind the player
  xba
  and #$00FF
  sta u0
  lda tk+TK::zpos*2
  and #$00FF
  sta u1
  lda tk+TK::zpos*2
  xba
  and #$00FF
  sta u2
  lda u0
  sec
  sbc u1
  bcs :+
  adc #256
  inc u2
: sta cf
  lda r_n
  sec
  sbc u2
  bcs :+
  adc tk+TK::nseg*2
: cmp cs                ; when it goes round, the things begin again
  beq @cs
  bcs :+
  stz obc
  stz obr
  ldx #510              ; and are there again
@ot: stz otaken,x
  dex
  dex
  bpl @ot
  lda tk+TK::zpos*2
  xba
  and #$00FF
  sta u2
  lda r_n
  sec
  sbc u2
  bcs :+
  adc tk+TK::nseg*2
: sta cs
@cs: asl                ; first pass: where everything is
  asl
  adc tk+TK::segs*2
  tay
  lda [p0],y
  and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: phy
  pha
  lda cf
  lsr
  tay
  pla
  jsr mlt
  ply
  eor #$FFFF
  inc
  sta u1                ; how much it turns
  stz u0
  ldx #0
@a: lda u0
  sta wX,x
  clc
  adc u1
  sta u0
  bvs @ae
  lda [p0],y
  sta wR,x
  and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: clc
  adc u1
  sta u1
  iny
  iny
  lda [p0],y
  sta wH,x
  iny
  iny
  cpy segz
  bcc :+
  ldy tk+TK::segs*2
: inx
  inx
  cpx #NV*2
  bcc @a
@ae: stx vnn
  lda tk+TK::zpos*2     ; the place of the player in all that
  clc
  adc cf
  xba
  and #$00FF
  asl
  tax
  lda r_f
  xba
  lsr
  and #$007F
  tay
  phx
  phy
  lda wX+2,x
  sec
  sbc wX,x
  jsr mlt
  ply
  plx
  clc
  adc wX,x
  clc
  adc r_x
  sta cxx
  phx
  lda wH+2,x
  sec
  sbc wH,x
  jsr mlt
  plx
  clc
  adc wH,x
  clc
  adc tk+TK::camh*2
  sta cyy
  ; second pass: the lines, from near to far
  lda rbo
  eor #896
  sta rbo
  lda #224
  sta rtop
  sta ry0
  lda #2
  sta rn
  sta rpn
  jsr pseg
  lda ry1
  sta ry0
  lda rx1
  sta rx0
  lda rw1
  sta rw0
  bra @nx
@s: jsr pseg
  lda ry1
  bmi @hi
  cmp #RMIN
  bcs :+
@hi: lda #RMIN
  sta ry1
: lda rn                ; what hides the things of these pieces
  asl
  tax
  lda rpn
  asl
  sta u0
  lda rtop
: sta clp,x
  dex
  dex
  cpx u0
  bne :-
  lda ry1
  cmp rtop
  bcs @no
  jsr band
@no: lda ry1
  sta ry0
  lda rx1
  sta rx0
  lda rw1
  sta rw0
  lda rn
  sta rpn
@nx: lda rn             ; the next one: far away they are taken two by two and four by four
  cmp #16
  bcc @n1
  cmp #32
  bcs @n4
  adc cs
  and #1
  eor #$FFFF
  sec
  adc #2
  bra :+
@n1: lda #1
  bra :+
@n4: clc
  adc cs
  and #3
  eor #$FFFF
  sec
  adc #4
: clc
  adc rn
  sta rn
  asl
  cmp vnn
  bcc @s
  lda rpn
  asl
  sta vnn
  ; over it, nothing
  lda rbo
  beq :+
  lda #2
: tay
  lda rbt,y
  tax
  lda rtop
  sta rbt,y
  cpx rtop
  bcs @fx
  txa
  asl
  asl
  adc rbo
  tay
  txa
  eor #$FFFF            ; = -line - 1: the first row, that is empty
@f: sta m7ab+2,y
  dec
  iny
  iny
  iny
  iny
  inx
  cpx rtop
  bcc @f
@fx: jsr heaven
  lda rbo
  beq :+
  lda #1
: inc
  sta m7r
  rts

pseg:                   ; piece rn: ry1, rx1, rw1
  lda rn
  xba
  sec
  sbc cf
  jsr zs
  lda rn
  asl
  tax
  lda wX,x
  sec
  sbc cxx
  bvc :+
  lda #$7FFF
  bcs :+
  inc
: sta px
  lda cyy
  sec
  sbc wH,x
  sta ph
  phx
  jsr pjy
  sta ry1
  jsr pjw
  jsr pjx
  asl
  asl
  eor #$FFFF
  inc
  clc
  adc #384*32
  sta rx1
  plx
  lda wR+1,x
  and #$007F
  cmp #W0
  beq @std
  asl
  asl
  asl
  A8
  sta $211B
  xba
  sta $211B
  bit $4212
  bvc :+
  xba
  sta $211B
  xba
  sta $211B
:
  lda sc+1
  sta $211C
  lda $2136
  bne @big
  jsr pjw1
  .a16
  lda pw
@std: lda pw
  bpl :+
@big: AXY16
  lda #$7FFF
: sta rw1
  rts

band:                   ; the lines from ry1 to ry0 (or to where there is road already): rw, rx go from one to the other
  lda ry0
  sec
  sbc ry1
  cmp #256
  bcc :+
  lda #255
: sta u0
  lda cs                ; light or dark, and whether it is a tunnel
  clc
  adc rpn
  cmp tk+TK::nseg*2
  bcc :+
  sbc tk+TK::nseg*2
: and #4
  beq :+
  lda #256
: sta rva
  lda rpn
  asl
  tax
  lda wR,x
  bpl :+
  lda rva
  ora #512
  sta rva
: lda rva
  clc
  sbc ry1               ; - line - 1
  sta rvy
  lda rtop
  cmp ry0
  bcc :+
  lda ry0
: sec
  sbc ry1
  sta u1                ; how many
  lda ry1
  sta rtop
  asl
  asl
  adc rbo
  tax
  lda u1
  dec
  bne @many
  lda rx1
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7ab,x
  lda rw1
  asl
  xba
  and #$00FF
  clc
  adc rvy
  sta m7ab+2,x
  rts
@many:
  lda rx0
  sec
  sbc rx1
  jsr divs
  sta rsx
  lda rw0
  sec
  sbc rw1
  jsr divs
  sta rsw
  asl rsw               ; 256 = 1 dot
  lda rx1
  sta u2
  stz u3+2              ; (the high byte is read with a zero after it)
  lda rw1
  asl
  sta u3
  lda u1
  lsr
  tay
  bcc @l
  lda u2                ; an odd one
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7ab,x
  lda u2
  clc
  adc rsx
  sta u2
  lda u3+1
  clc
  adc rvy
  sta m7ab+2,x
  lda u3
  clc
  adc rsw
  sta u3
  dec rvy
  inx
  inx
  inx
  inx
@l: lda u2              ; and two by two
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7ab,x
  lda u2
  clc
  adc rsx
  sta u2
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7ab+4,x
  lda u2
  clc
  adc rsx
  sta u2
  lda u3+1
  clc
  adc rvy
  sta m7ab+2,x
  lda u3
  clc
  adc rsw
  sta u3
  lda u3+1
  dec rvy
  clc
  adc rvy
  sta m7ab+6,x
  dec rvy
  lda u3
  clc
  adc rsw
  sta u3
  txa
  clc
  adc #8
  tax
  dey
  bne @l
  rts
divs:                   ; signed A / u0 (1-255)
  bmi @m
  sta $4204
  A8
  lda u0
  sta $4206
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda $4214
  rts
@m: eor #$FFFF
  inc
  sta $4204
  A8
  lda u0
  sta $4206
  A16
  nop
  nop
  nop
  nop
  nop
  nop
  nop
  lda $4214
  eor #$FFFF
  inc
  rts

heaven:                 ; the sky and the tunnels: lists of the window and of the second layer
  lda rtop              ; the sky comes down to where the road ends, and goes up half as much
  sec
  sbc cfg+G+RC::yh*2
  bpl :+
  cmp #$8000
  ror
: xba
  sec
  sbc skyd
  jsr asr3
  clc
  adc skyd
  sta skyd
  xba
  and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: eor #$FFFF
  sec
  adc cfg+G+RC::skyy*2
  sta bg2y
  lda skyf
  asl
  xba
  and #$00FF
  bcc :+
  ora #$0100
: sta bg2x
  lda rbo
  beq :+
  lda #32
: tay
  clc
  adc #0
  sta btp
  sty wtp
  stz tns
  stz w12
  lda #$7FFF
  sta cul
  ldy tk+TK::tuns*2
@t: lda [p0],y
  bmi @none
  sta u0                ; begins
  iny
  iny
  lda [p0],y
  sta u1                ; ends
  iny
  iny
  lda cs
  inc
  inc
  cmp u1
  bcs @t
  cmp u0
  bcs @in
  lda u0
  sec
  sbc cs
  sta tnn
  asl
  cmp vnn
  bcs @none
  lda u1
  sec
  sbc cs
  sta tne
  lda #1
  sta tns
  jmp @mouth
@in: lda u1
  sec
  sbc cs
  sta tnn
  asl
  cmp vnn
  bcs @blind
  lda #2
  sta tns
  jmp @mouth
@blind: lda #3
  sta tns
  lda #$00CC
  sta w12
  lda tnn               ; nothing is seen beyond
  sta cul
  lda rtop              ; nothing over the road
  sta u2
  lda #$00FF            ; (from 255 to 0)
  jsr addw
  lda #224
  sec
  sbc rtop
  sta u2
  lda #$FF00
  jsr addw
  jsr endw
@none: lda #224
  jsr addsky
  jmp endb
@mouth:
  lda tnn
  xba
  sec
  sbc cf
  jsr zs
  lda tnn
  sta cul
  asl
  tax
  lda wX,x
  sec
  sbc cxx
  bvc :+
  lda #$7FFF
  bcs :+
  inc
: sta px
  lda cyy
  sec
  sbc wH,x
  sta ph
  jsr pjy
  jsr clampl
  sta u3                ; line of the ground
  lda ph
  sec
  sbc tk+TK::tunh*2
  sta ph
  jsr pjy
  jsr clampl
  sta u2                ; of the roof
  jsr pjw
  jsr pjx
  jsr asr3
  clc
  adc #128
  sta u0                ; middle
  lda pw                ; and a little wider than the road
  lsr
  lsr
  adc pw
  bcc :+
  lda #$FFFF
: asl
  xba
  and #$00FF
  bcc :+
  ora #$0100
: sta u1
  lda #$008C            ; outside: the mountain is not seen in the mouth
  ldx tns
  dex
  beq :+
  lda #$00CC            ; inside: the sky is seen only there
: sta w12
  lda u0                ; from side to side
  sec
  sbc u1
  bpl :+
  lda #0
: cmp #256
  bcs @closed
  sta u4
  lda u0
  clc
  adc u1
  bmi @closed
  cmp #256
  bcc :+
  lda #255
: xba
  ora u4
  bra :+
@closed: lda #$00FF
: sta u4
  sta cur_
  lda #$00FF            ; over the roof, nothing
  jsr addw
  lda u3
  sec
  sbc u2
  bcc :+
  beq :+
  sta u2
  lda u4
  jsr addw
: lda rtop              ; (on a steep hill, its top hides nothing: over it, as over the roof)
  sec
  sbc u3
  bcc :+
  beq :+
  sta u2
  lda rtop
  sta u3
  lda #$00FF
  jsr addw
: lda #224
  sec
  sbc u3
  sta u2
  lda #$FF00            ; and the ground of this side, all of it
  jsr addw
  jsr endw
  lda tns
  dec
  bne @sky
  lda ph                ; the mountain, up to its top
  clc
  adc tk+TK::tunh*2
  sec
  sbc tk+TK::rockh*2
  sta ph
  jsr pjy
  jsr clampl
  sta u5
  jsr addsky
  lda u0
  eor #$FFFF
  sec
  adc #128
  sta u0                ; it moves with the mouth
  lda #191
  sec
  sbc u5
  sta u1
  lda #224
  sec
  sbc u5
@rk: cmp #65
  bcc @rl
  pha
  lda #64
  jsr addb
  lda u1
  sec
  sbc #64
  sta u1
  pla
  sec
  sbc #64
  bra @rk
@rl: jsr addb
  jmp endb
@sky: lda #224
  jsr addsky
  jmp endb
clampl: bpl :+
  lda #0
: cmp #224
  bcc :+
  lda #224
: rts
addw:                   ; u2 lines with the window A (left, right)
  ldx wtp
  ldy u2
  beq @x
  cpy #128
  bcc @o
  pha
  tya
  sec
  sbc #112
  tay
  pla
  sta wtb+1,x
  pha
  A8
  lda #112
  sta wtb,x
  A16
  pla
  inx
  inx
  inx
@o: sta wtb+1,x
  A8
  tya
  sta wtb,x
  A16
  inx
  inx
  inx
  stx wtp
@x: rts
endw: ldx wtp
  A8
  stz wtb,x
  A16
  rts
addsky:                 ; A lines of sky
  ldx bg2x
  stx u0
  ldx bg2y
  stx u1
  cmp #128
  bcc addb
  sbc #112
  pha
  lda #112
  jsr addb
  pla
addb:                   ; A lines of the second layer from u0,u1
  cmp #0
  beq @x
  ldx btp
  A8
  sta btb,x
  A16
  lda u0
  sta btb+1,x
  lda u1
  sta btb+3,x
  txa
  clc
  adc #5
  sta btp
@x: rts
endb: ldx btp
  A8
  stz btb,x
  A16
  rts

; ---------- what stands by the road ----------
things:
  stz vn
  stz zlast
  ldx #NV*2-2
: stz bk,x
  dex
  dex
  bpl :-
  ldx #2
@r: lda r_on,x
  beq @rn
  jsr racer
@rn: inx
  inx
  cpx #NR
  bne @r
  lda tk+TK::nobj*2
  jeq @oe
@sk: lda obc            ; the ones left behind
  cmp tk+TK::nobj*2
  bcs @go
  jsr objadr
  lda [p0],y
  sec
  sbc cs
  dec
  dec
  bpl @go
  inc obc
  bra @sk
@go: lda obc
  sta obr
  stz obw               ; to add when the lap ends
  stz obt               ; how many
@o: lda obr
  cmp tk+TK::nobj*2
  bcc :+
  lda obw
  jne @oe
  lda tk+TK::nseg*2
  sta obw
  stz obr
  lda #0
: jsr objadr
  lda [p0],y
  clc
  adc obw
  sec
  sbc cs
  sta t9                ; piece, from the camera
  cmp #2
  jcc @on
  asl
  cmp vnn
  jcs @oe
  jsr thing
@on: inc obr
  inc obt
  lda obt
  cmp tk+TK::nobj*2
  jcc @o
@oe:
  ldx vn                ; the player, always there
  lda #$FFFF
  sta v_id,x
  lda tk+TK::zpos*2
  clc
  adc cf
  xba
  and #$00FF
  asl
  tay
  jsr sorted
  jsr oam_begin         ; near ones first
  stz s_pr
  ldy #0
@l: ldx bk,y
  beq @n
  phy
: dex
  phx
  jsr one
  plx
  lda v_nx,x
  tax
  bne :-
  ply
@n: iny
  iny
  cpy #NV*2
  bne @l
  jmp oam_end
objadr:                 ; Y = where thing A is written
  asl
  sta t8
  asl
  asl
  adc t8
  adc tk+TK::objs*2
  tay
  rts
sorted:                 ; the thing in X, into the list of its piece of road (Y)
  lda bk,y
  sta v_nx,x
  txa
  inc                   ; (0 = nothing)
  sta bk,y
  inx
  inx
  stx vn
  rts

; a thing of the road: piece, to the side, drawing and kind, half of what it occupies, height
thing:
  iny
  iny
  lda [p0],y
  sta t0
  iny
  iny
  lda [p0],y
  and #$00FF
  sta u3
  lda [p0],y
  xba
  and #$00FF
  sta t7
  iny
  iny
  lda [p0],y
  sta t6
  iny
  iny
  lda [p0],y
  sta t5
  lda t9
  xba
  sec
  sbc cf
  sta t4
  ldx obr
  lda otaken,x
  and #$00FF
  beq :+
@rt: rts
: lda t7                ; from how far it is seen: 72 pieces of road, less 8 for each one of the three high bits
  lsr
  lsr
  and #$0038
  clc
  adc t9
  cmp #NV
  bcs @rt
  lda t7
  and #$0010            ; this one goes from side to side
  beq :+
  lda obr
  asl
  asl
  asl
  asl
  adc frame
  and #$00FF
  tay
  lda #900
  jsr smul
  clc
  adc t0
  sta t0
: lda t9
  asl
  tax
  lda wX,x
  clc
  adc t0
  bvs @tk
  sec
  sbc cxx
  bvs @tk
  sta px
  lda cyy
  sec
  sbc wH,x
  sec
  sbc t5
  sta ph
  stz u4
  stz t8
  lda t4
  jsr place3
@tk: lda t7
  and #$000F
  jne take
  rts
  ; into the list: px, ph, distance A, piece t9, drawing u3, frame u4, mirrored t8
place3:
  cmp zlast             ; (many things come in pairs)
  beq :+
  sta zlast
  jsr zs
  jsr pjw
: jsr pjx
  jsr asr3
  clc
  adc #128
  sta t3
  adc #96
  cmp #256+192
  jcs @no
  lda t9                ; beyond the mouth of a tunnel, only what is seen through it
  cmp cul
  bcc :+
  lda tns
  cmp #2
  beq @se
  cmp #1                ; (from outside, what is in the tunnel, not what comes after)
  jne @no
  lda t9
  cmp tne
  jcs @no
@se: lda t3
  cmp #256
  jcs @no
  A8
  cmp cur_
  bcc @no8
  cmp cur_+1
  bcs @no8
  A16
: jsr pjy
  sta t2
  cmp #$8000
  bcs :+
  cmp #480
  jcs @no
: lda sc
  ldy #0
  cmp #SZ0
  bcs @z
  iny
  cmp #SZ1
  bcs @z
  iny
  cmp #SZ2
  bcs @z
  iny
  cmp #SZ3
  bcs @z
  iny
  cmp #SZ4
  bcs @z
  iny
@z: tya
  clc
  adc u4
  ldx vn
  cpx #MV-2
  jcs @no
  sta v_f,x
  lda t8
  sta v_fl,x
  lda t3
  sta v_x,x
  lda t2
  sta v_y,x
  lda u3
  sta v_id,x
  lda t9
  asl
  tay
  lda clp,y
  sta v_c,x
  jmp sorted
@no8: A16
@no: rts

racer:                  ; racer X, if it is seen
  phx
  lda r_n,x
  sec
  sbc cs
  bcs :+
  adc tk+TK::nseg*2
: sta t9
  cmp #2
  jcc @x
  inc
  asl
  cmp vnn
  jcs @x
  lda r_f,x
  xba
  and #$00FF
  sta t4
  lsr
  sta t5
  lda r_x,x
  sta t0
  txa                   ; its colour
  lsr
  dec
: cmp #3
  bcc :+
  sbc #3
  bra :-
: clc
  adc #S_RIVAL
  sta u3
  lda t9
  asl
  tax
  phx
  ldy t5
  lda wX+2,x
  sec
  sbc wX,x
  sta t6
  jsr mlt
  plx
  clc
  adc wX,x
  clc
  adc t0
  bvs @x
  sec
  sbc cxx
  bvs @x
  sta px
  phx
  ldy t5
  lda wH+2,x
  sec
  sbc wH,x
  jsr mlt
  plx
  clc
  adc wH,x
  eor #$FFFF
  sec
  adc cyy
  sta ph
  stz t8                ; which side is seen
  lda px
  jsr asr3
  jsr asr3
  jsr asr3              ; (from where it is, and from where the road goes)
  eor #$FFFF
  sec
  adc t6
  bpl :+
  inc t8
  eor #$FFFF
  inc
: ldy #0
  cmp #300
  bcc :+
  ldy #6
: sty u4
  lda t9
  xba
  clc
  adc t4
  sec
  sbc cf
  jsr place3
@x: plx
  rts

take:                   ; kind t7, to the side t0, half t6, distance t4: does the player reach it?
  lda sink
  ora over
  bne @x
  lda t4
  sec
  sbc tk+TK::zpos*2
  clc
  adc #160
  cmp #240
  bcs @x
  lda t7
  and #$000F
  cmp #6                ; a checkpoint takes the whole road
  beq @gate
  lda t0
  sec
  sbc r_x
  clc
  adc t6
  bmi @x
  lsr
  cmp t6
  bcs @x
  lda t7
  and #$000F
  dec
  beq @solid
  pha
  jsr @mark
  pla
  dec
  beq @coin
  dec
  beq @tur
  dec
  beq @big
  dec
  beq @time
  dec
  dec
  bne @x
  jmp boost
@x: rts
@mark: ldx obr
  A8
  inc otaken,x
  A16
  rts
@time: lda #5
@tm: clc
  adc left
  sta left
  lda cfg+G+RC::sring*2
  jmp sfx
@gate: jsr @mark
  lda #28
  ldy #90
  jsr message
  lda tk+TK::ptring*2
  jsr bn_add
  lda tk+TK::gate*2
  bra @tm
@tur: inc tur
  lda cfg+G+RC::sboost*2
  jmp sfx
@big: lda coins
  clc
  adc #4
  sta coins
  lda tk+TK::ptcoin*2
  asl
  asl
  jsr bn_add
@coin: inc coins
  lda tk+TK::ptcoin*2
  jsr bn_add
  lda cfg+G+RC::scoin*2
  jmp sfx
@solid: lda hits
  bne @x
  lda r_s               ; a crash: almost to a stop, and towards the road
  lsr
  lsr
  sta r_s
  lda t0
  cmp #$8000
  lda #.loword(-400)
  bcc :+
  lda #400
: clc
  adc r_x
  sta r_x
  lda #40
  sta hits
  lda #6
  sta shake
  lda cfg+G+RC::sbump*2
  jsr sfx
  jmp bn_hit

one:
  lda v_id,x
  jmi me
  sta t7
  lda v_f,x
  sta s_fr
  lda v_fl,x
  sta s_fl
  lda v_x,x
  sta t0
  lda v_y,x
  sta t1
  lda v_c,x
  sta t9
  lda t7                ; its feet at t0,t1. What is lower than the line t9 is behind a hill
  asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  lda [spr],y
  sta t2                ; width - 16, for the mirror
  tya
  clc
  adc #8
  tay
  lda [spr],y
  lsr
  eor #$FFFF
  sec
  adc t0
  sta t0
  iny
  iny
  lda [spr],y
  eor #$FFFF
  sec
  adc t1
  sta t1
  lda s_fr
  asl
  sta t4
  asl
  adc t4
  sta t4
  tya
  adc #6
  adc t4
  tay
  lda [spr],y
  tay
  lda [spr],y
  sta t5
  jeq @x
  iny
  iny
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
  bmi :+
  cmp t9
  bcs @n
: clc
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
  lda t6+1
  and #1
  ora #2
  sta t8
  A16
  phx
  txa
  lsr
  lsr
  tax
  A8
  lda t8
  sta hit9,x
  A16
  plx
  inx
  inx
  inx
  inx
@n:
  iny
  iny
  iny
  iny
  dec t5
  jne @l
  stx oamx
  rts
@x: stx oamx
  rts
me:                     ; the player: always at the same place
  lda lean
  stz s_fl
  bpl :+
  inc s_fl
  eor #$FFFF
  inc
: ldx #0
  cmp #2
  bcc :+
  inx
  cmp #6
  bcc :+
  inx
: stx s_fr
  lda #128
  sta t0
  lda #YC+4
  sta t1
  lda off               ; the grass shakes it
  beq :+
  lda r_s
  beq :+
  lda frame
  and #2
  eor #$FFFF
  sec
  adc t1
  sta t1
: lda #S_PLAYER
  asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  clc
  adc #8
  tay
  lda [spr],y           ; half its width
  lsr
  eor #$FFFF
  sec
  adc t0
  sta t0
  iny
  iny
  lda [spr],y
  eor #$FFFF
  sec
  adc t1
  sta t1
  tya
  sec
  sbc #10
  tay
  jmp emit_frame
