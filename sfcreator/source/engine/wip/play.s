; SFCreator engine: platform, shoot'em up and adventure games. They share actors, map, camera and collisions.
.include "defs.inc"
.import slopeh, spread
.import oam, objst, bossx, bosshp, waterf, ct, jb, dj, fire, melee, dropt, climb, belt, icef, face, endt, scrx, xp, xpl, xpn, atkp, items, flags, warpl, warpx, warpy, talk, camfx, platon, shake, ncoin, ckx, cky, ckon, objscan, rowptr, bqn, bqa, bqw, lbx, lby, hdman, curmus, bgx, bgy, bga, hbtn, hbn, txtd, colL, colR, rowT, rowB, cold, rowd, atph
.import save_write, txt_center, row_clear
.export play_init, play_frame, hud_draw, cam_reset, draw_all_bg, bands

.segment "BSS"
solid: .res 2
hitb: .res 2           ; behaviour of the ground or wall that was touched
hitx: .res 2
hity: .res 2
sav: .res 2
lvflag: .res 2
camtx: .res 2
camty: .res 2
hudt: .res 2
tdir: .res 2
warpt: .res 2
exitl: .res 2
deadt: .res 2
hudb: .res 2
wmove: .res 2

.segment "CODE"
; what every behaviour does: 1 solid, 2 one-way, 4 slope
btab: .word 0,1,2,0,0,0,0,0,1,1,1,1,1,1,0,0, 4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0

; behaviour of the block at t0,t1 (level pixels). Keeps X
beh_at:
  lda t1
  bmi @air
  lsr
  lsr
  lsr
  lsr
  cmp LV_h
  bcs @below
  asl
  tay
  lda t0
  bmi @side
  lsr
  lsr
  lsr
  lsr
  cmp LV_w
  bcs @side
  adc rowptr,y
  phx
  tax
  lda f:MAP,x
  and #$00FF
  tax
  lda blkbeh,x
  and #$00FF
  plx
  rts
@below:
  lda genre
  cmp #2
  beq @side
@air: lda #0
  rts
@side: lda #1
  rts

; A = behaviour. Returns its class (0, 1, 2, 4)
class:
  asl
  tay
  lda btab,y
  rts

; ---------- movement with collisions. X = actor ----------
add_x:
  lda a_vx,x
  xba
  and #$FF00
  clc
  adc a_xf,x
  sta a_xf,x
  php
  lda a_vx,x
  xba
  and #$00FF
  bit #$0080
  beq :+
  ora #$FF00
: plp
  adc a_x,x
  sta a_x,x
  rts
add_y:
  lda a_vy,x
  xba
  and #$FF00
  clc
  adc a_yf,x
  sta a_yf,x
  php
  lda a_vy,x
  xba
  and #$00FF
  bit #$0080
  beq :+
  ora #$FF00
: plp
  adc a_y,x
  sta a_y,x
  rts

; sideways. Carry set when it hits a wall
move_x:
  lda a_vx,x
  beq @no
  jsr add_x
side_x:                ; (a_vx says which side to look at)
  lda a_vx,x
  bmi @left
  lda a_x,x
  clc
  adc a_x1,x
  dec
  bra @s
@left:
  lda a_x,x
  clc
  adc a_x0,x
@s: sta t0
  lda a_y,x
  clc
  adc a_y1,x
  dec
  sta t3               ; last pixel of the feet
  lda a_y,x
  clc
  adc a_y0,x
  sta t1
  lda a_slp,x          ; on a slope the feet may touch the next step
  beq @l
  lda t3
  sec
  sbc #12
  cmp t1
  bpl :+
  lda t1
: sta t3
@l: jsr beh_at
  sta hitb
  jsr class
  cmp #1
  beq @hit
  lda t1
  cmp t3
  beq @no
  clc
  adc #16
  cmp t3
  bmi :+
  lda t3
: sta t1
  bra @l
@no: clc
  rts
@hit:
  lda t0
  sta hitx
  lda t1
  sta hity
  lda a_vx,x
  bmi @hl
  lda t0
  and #$FFF0
  sec
  sbc a_x1,x
  bra @hs
@hl: lda t0
  ora #$000F
  inc
  sec
  sbc a_x0,x
@hs: sta a_x,x
  stz a_xf,x
  stz a_vx,x
  sec
  rts

; height of a slope. A = behaviour, t0 = x, t1 = y. Returns the y of the surface
slope_y:
  and #7
  asl
  asl
  asl
  asl
  sta t4
  lda t0
  and #$000F
  ora t4
  tay
  lda slopeh,y
  and #$00FF
  sta t4
  lda t1
  and #$FFF0
  clc
  adc t4
  rts

; up and down, with slopes and one-way platforms. Sets a_gnd and a_slp. Carry set when the head hits
move_y:
  lda a_gnd,x
  sta t5               ; it was standing
  stz a_gnd,x
  lda a_slp,x
  sta t9
  stz a_slp,x
  stz hitb
  lda a_y,x
  clc
  adc a_y1,x
  sta t6               ; where the feet were
  jsr add_y
  lda a_vy,x
  bpl @down
  ; ---- going up
  lda a_y,x
  clc
  adc a_y0,x
  sta t1
  lda a_x,x
  clc
  adc a_x0,x
  sta t0
  lda a_x,x
  clc
  adc a_x1,x
  dec
  sta t3
@u: jsr beh_at
  sta hitb
  jsr class
  cmp #1
  beq @head
  lda t0
  cmp t3
  beq @uno
  clc
  adc #16
  cmp t3
  bmi :+
  lda t3
: sta t0
  bra @u
@uno: clc
  rts
@head:
  lda t0
  sta hitx
  lda t1
  sta hity
  ora #$000F
  inc
  sec
  sbc a_y0,x
  sta a_y,x
  stz a_yf,x
  stz a_vy,x
  sec
  rts
@down:
  lda a_x0,x
  clc
  adc a_x1,x
  lsr
  clc
  adc a_x,x
  sta t0
  lda a_y,x
  clc
  adc a_y1,x
  sta t7               ; the feet
  dec
  sta t1
  jsr beh_at
  cmp #B_SLOPE
  bcc @below
  jsr slope_y
  sta t8
  cmp t7
  beq @snap
  bmi @snap
  lda t5               ; walking down: stay on the floor
  beq @clr
  lda t8
  sec
  sbc t7
  cmp #9
  bcs @clr
@snap:
  lda t8
  sec
  sbc a_y1,x
  sta a_y,x
  stz a_yf,x
  stz a_vy,x
  lda #1
  sta a_gnd,x
  sta a_slp,x
  clc
@clr: clc
  rts
@below:
  lda t7
  sta t1
  jsr beh_at
  cmp #B_SLOPE
  bcc @flat
  jsr slope_y
  sta t8
  lda t5
  bne :+
  lda t7
  cmp t8
  bmi @clr
: lda t8
  sec
  sbc t7
  cmp #9
  bcc @snap
  cmp #$FFF0
  bcs @snap
@flat:
  lda t7
  sta t1
  lda a_x,x
  clc
  adc a_x1,x
  dec
  sta t3
  lda a_x,x
  clc
  adc a_x0,x
  sta t0
@f: jsr beh_at
  sta hitb
  jsr class
  cmp #1
  beq @land
  cmp #2
  bne @fn
  lda dropt
  beq :+
  cpx #0
  beq @fn
: lda t1
  and #$FFF0
  cmp t6
  bpl @land
@fn: lda t0
  cmp t3
  beq @fno
  clc
  adc #16
  cmp t3
  bmi :+
  lda t3
: sta t0
  bra @f
@fno:
  clc
  rts
@land:
  lda t1
  and #$FFF0
  sta t8
  sec
  sbc a_y1,x
  sta a_y,x
  stz a_yf,x
  stz a_vy,x
  lda #1
  sta a_gnd,x
  ; a slope right above this floor?
  lda hitb
  pha
  lda a_x0,x
  clc
  adc a_x1,x
  lsr
  clc
  adc a_x,x
  sta t0
  lda t8
  dec
  sta t1
  jsr beh_at
  cmp #B_SLOPE
  bcc :+
  jsr slope_y
  sec
  sbc a_y1,x
  sta a_y,x
  lda #1
  sta a_slp,x
: pla
  sta hitb
  clc
  rts

; puts block A at the place t0,t1 of the level, also on screen
set_block:
  phx
  sta t4
  lda t1
  lsr
  lsr
  lsr
  lsr
  sta t3
  asl
  tay
  lda t0
  lsr
  lsr
  lsr
  lsr
  sta t2
  clc
  adc rowptr,y
  tax
  A8
  lda t4
  sta f:MAP,x
  A16
  ldx bqn
  cpx #16
  bcs @x
  ; address: rows of 32 tiles, two screens
  lda t3
  and #15
  xba
  lsr
  lsr
  sta t5
  lda t2
  and #15
  asl
  ora t5
  sta t5
  lda t2
  and #16
  beq :+
  lda #$400
: ora t5
  ora #MAP_BG1
  sta bqa,x
  inx
  inx
  stx bqn
  txa
  dec
  dec
  asl
  asl
  tay
  lda t4
  asl
  asl
  asl
  tax
  lda f:BLKT,x
  sta bqw,y
  lda f:BLKT+2,x
  sta bqw+2,y
  lda f:BLKT+4,x
  sta bqw+4,y
  lda f:BLKT+6,x
  sta bqw+6,y
@x: plx
  rts

; ---------- map on screen ----------
draw_col:              ; A = block column. Prepares 16 blocks from row lby
  sta t2
  cmp LV_w
  bcc :+
  rts
: and #15
  asl
  sta t3
  lda t2
  and #16
  beq :+
  lda #$400
: ora t3
  ora #MAP_BG1
  sta cold
  lda lby
  sta t4
  lda #16
  sta t5
@l: lda t4
  cmp LV_h
  bcs @n
  asl
  tay
  lda rowptr,y
  clc
  adc t2
  tax
  lda f:MAP,x
  and #$00FF
  asl
  asl
  asl
  tax
  lda t4
  and #15
  asl
  asl
  tay
  lda f:BLKT,x
  sta colL,y
  lda f:BLKT+4,x
  sta colL+2,y
  lda f:BLKT+2,x
  sta colR,y
  lda f:BLKT+6,x
  sta colR+2,y
@n: inc t4
  dec t5
  bne @l
  rts
draw_row:              ; A = block row. Prepares 32 blocks around the camera
  sta t2
  cmp LV_h
  bcc :+
  rts
: and #15
  xba
  lsr
  lsr
  ora #MAP_BG1
  sta rowd
  lda lbx
  sec
  sbc #7
  bpl :+
  lda #0
: sta t4
  lda #32
  sta t5
  lda t2
  asl
  tay
  lda rowptr,y
  sta t6
@l: lda t4
  cmp LV_w
  bcs @x
  adc t6
  tax
  lda f:MAP,x
  and #$00FF
  asl
  asl
  asl
  tax
  lda t4
  and #31
  asl
  asl
  tay
  lda f:BLKT,x
  sta rowT,y
  lda f:BLKT+2,x
  sta rowT+2,y
  lda f:BLKT+4,x
  sta rowB,y
  lda f:BLKT+6,x
  sta rowB+2,y
  inc t4
  dec t5
  bne @l
@x: rts
draw_all_bg:           ; the whole screen, while it is off
  jsr cam_blocks
  lda lbx
  sec
  sbc #7
  bpl :+
  lda #0
: sta sav
  lda #32
  sta t9
@l: lda sav
  jsr draw_col
  phk
  plb
  lda cold
  bmi :+
  sta $2116
  A8
  lda #$81
  sta $2115
  A16
  ldx #0
@a: lda colL,x
  sta $2118
  inx
  inx
  cpx #64
  bne @a
  lda cold
  inc
  sta $2116
  ldx #0
@b: lda colR,x
  sta $2118
  inx
  inx
  cpx #64
  bne @b
: A8
  lda #$80
  sta $2115
  A16
  lda #$FFFF
  sta cold
  inc sav
  dec t9
  bne @l
  rts
cam_blocks:
  lda camx
  lsr
  lsr
  lsr
  lsr
  sta lbx
  lda camy
  lsr
  lsr
  lsr
  lsr
  sta lby
  rts
stream:                ; after moving the camera: asks for the new column and row
  lda camx
  lsr
  lsr
  lsr
  lsr
  cmp lbx
  beq @row
  bcs @r
  sta lbx
  dec
  bmi @row
  jsr draw_col
  bra @row
@r: sta lbx
  clc
  adc #17
  jsr draw_col
@row:
  lda camy
  lsr
  lsr
  lsr
  lsr
  cmp lby
  beq @x
  bcs @d
  sta lby
  jmp draw_row
@d: sta lby
  clc
  adc #15
  jmp draw_row
@x: rts

; ---------- background by bands ----------
; A (position) * t1 (speed, 256 = the same) / 256
scale:
  ldy t1
  cpy #256
  bcs @x
  cmp #0
  bmi @neg
  jmp mul16
@neg:
  eor #$FFFF
  inc
  jsr mul16
  eor #$FFFF
  inc
@x: rts
bands:
  lda camx
  clc
  adc camfx
  sta t8
  lda lv+14            ; height
  sta t1
  lda camy
  jsr scale
  sta bgy
  lda lv+4             ; vertical games: the picture goes on with the time
  lda lv+8
  cmp #2
  bne :+
  lda bgy
  and #$01FF
  sta bgy
: ldx #0               ; X = band, Y = table
  stz hbn
@l: txa
  asl
  adc hbn-0
  lda bga,x
  clc
  adc lv+124,x         ; (not used directly: see below)
  phx
  txa
  sta t7
  asl
  clc
  adc t7
  tax                  ; 6 bytes per band
  lda lv+120+4,x
  sta t5
  lda lv+120+2,x
  sta t1
  lda lv+120,x
  sta t6               ; first line of the band
  plx
  lda bga,x            ; its own movement, in 1/16 of a pixel
  clc
  adc t5
  sta bga,x
  lsr
  lsr
  lsr
  lsr
  sta t5
  lda t8
  jsr scale
  clc
  adc t5
  sta t5
  cpx #0
  bne :+
  sta bgx
: ; how many lines
  lda lv+8
  cmp #2
  beq @whole
  lda lv+70
  asl
  sta t2
  inx
  inx
  cpx t2
  bcs @last
  phx
  txa
  sta t7
  asl
  clc
  adc t7
  tax
  lda lv+120,x
  plx
  sec
  sbc bgy
  bmi @l               ; it ends above the screen
  beq @l
  cmp #224
  bcc @h
@last:
  lda #224
@h: sta t3             ; line where it ends
  sec
  sbc t4a
  beq @skip
  bmi @skip
  sta t2
  lda t3
  sta t4a
  ldy hbn
@more:
  lda t2
  cmp #127
  bcc :+
  lda #127
: sta hbtn,y
  lda t5
  and #$03FF
  sta hbtn+1,y
  iny
  iny
  iny
  lda t2
  sec
  sbc #127
  sta t2
  beq :+
  bpl @more
: sty hbn
@skip:
  lda t4a
  cmp #224
  bcs @end
  jmp @l
@whole:
  lda #224
  bra @h
@end:
  ldy hbn
  lda #0
  sta hbtn,y
  stz t4a
  rts
.segment "BSS"
t4a: .res 2
.segment "CODE"

; ---------- camera ----------
cam_target:            ; leaves in camtx, camty where it should be
  lda a_x
  clc
  adc #8
  sec
  sbc #128
  bpl :+
  lda #0
: cmp scrx
  bcc :+
  lda scrx
: sta camtx
  lda a_y
  sec
  sbc #112
  bpl :+
  lda #0
: cmp camym
  bcc :+
  lda camym
: sta camty
  rts
.segment "BSS"
camym: .res 2
.segment "CODE"
cam_reset:
  lda lv
  asl
  asl
  asl
  asl
  sec
  sbc #256
  bpl :+
  lda #0
: sta scrx
  lda lv+2
  asl
  asl
  asl
  asl
  sec
  sbc #224
  bpl :+
  lda #0
: sta camym
  jsr cam_target
  lda camtx
  sta camx
  lda camty
  sta camy
  lda genre
  cmp #1
  bne :+
  stz camx
  lda lv+8
  cmp #2
  bne :+
  lda camym
  sta camy
: rts
cam_follow:            ; goes to the target, 7 pixels per frame at most
  jsr cam_target
  lda camtx
  sec
  sbc camx
  jsr @ease
  clc
  adc camx
  sta camx
  lda camty
  sec
  sbc camy
  jsr @ease
  clc
  adc camy
  sta camy
  rts
@ease:
  beq @x
  bmi @n
  cmp #8
  bcc @s
  lsr
  lsr
  lsr
  inc
  inc
  cmp #7
  bcc @x
  lda #7
@x: rts
@s: cmp #3
  bcc @x
  lda #3
  rts
@n: eor #$FFFF
  inc
  jsr @ease
  eor #$FFFF
  inc
  rts

; ---------- start of a level ----------
play_init:
  lda level
  jsr load_level
  stz state
  stz camfx
  stz platon
  stz fire
  stz melee
  stz dropt
  stz climb
  stz waterf
  stz ct
  stz jb
  stz endt
  stz deadt
  stz talk
  stz belt
  stz icef
  stz warpt
  stz objscan
  lda #1
  sta tdir
  lda level            ; 16 bytes of done things per level
  and #15
  asl
  asl
  asl
  asl
  sta lvflag
  ldx #0
  ldy #2
  jsr find_actor
  lda #K_PLAYER
  sta a_kind
  lda #S_PLAYER
  jsr spr_set
  lda lv+4
  sta a_x
  lda lv+6
  sta a_y
  lda ckon
  beq :+
  lda ckx
  sta a_x
  lda cky
  sta a_y
: jsr cam_reset
  jsr draw_all_bg
  lda genre
  cmp #1
  bne @nosh
  lda ckon             ; shoot'em up: from the last checkpoint
  beq @sh0
  lda lv+8
  cmp #2
  beq :+
  lda ckx
  sec
  sbc #64
  bpl @a
  lda #0
@a: cmp scrx
  bcc @b
  lda scrx
@b: sta camx
  bra @sh1
: lda cky
  sec
  sbc #160
  bpl :+
  lda #0
: cmp camym
  bcc :+
  lda camym
: sta camy
@sh1:
  jsr draw_all_bg
@sh0:
  lda lv+8
  cmp #2
  beq :+
  lda camx
  clc
  adc #32
  sta a_x
  bra @nosh
: lda camy
  clc
  adc #176
  sta a_y
@nosh:
  lda #120             ; safe for a moment
  ldy genre
  cpy #1
  beq :+
  lda #30
: sta a_inv
  ldx #0
: jsr scan_objects     ; everything near the start
  lda objscan
  bne :-
  lda lv+16
  jsr music
  jsr bands
  jmp draw_actors

; objects of the level: they appear when they come near the screen. 32 per frame
scan_objects:
  lda lv+106
  sta p0
  lda lv+108
  sta p0+2
  lda #32
  sta t9
@l: lda objscan
  cmp lv+20
  bcc :+
  stz objscan
  rts
: asl
  tax
  lda objst,x
  bne @n
  lda objscan
  asl
  asl
  asl
  tay
  lda [p0],y
  sec
  sbc camx
  clc
  adc #40
  cmp #256+80
  bcs @n
  iny
  iny
  lda [p0],y
  sec
  sbc camy
  clc
  adc #40
  cmp #224+80
  bcs @n
  dey
  dey
  jsr spawn
@n: inc objscan
  dec t9
  bne @l
  rts

; t: object of the level at [p0],y. Its number is objscan
spawn:
  phy
  ldx #EN0
  ldy #EN1
  lda t9
  pha
  jsr find_actor
  pla
  sta t9
  ply
  bcc :+
  rts
: lda [p0],y
  sta a_x,x
  iny
  iny
  lda [p0],y
  sta a_y,x
  iny
  iny
  lda [p0],y
  sta t8               ; type and argument
  iny
  iny
  lda [p0],y
  sta t7               ; turned to the left, extra data
  and #1
  sta a_flip,x
  lda t7
  xba
  and #$00FF
  sta a_t,x
  lda t8
  xba
  and #$00FF
  sta a_arg,x
  lda objscan
  sta a_obj,x
  asl
  tay
  lda #1
  sta objst,y
  lda t8
  and #$00FF
  cmp #64
  bcs @item
  ; an enemy
  asl
  asl
  asl
  asl
  asl
  sta a_type,x
  phx
  tax
  lda f:EDEFS,x
  plx
  jsr spr_set
  phx
  lda a_type,x
  tax
  lda f:EDEFS+6,x
  sta t0
  lda f:EDEFS+4,x
  sta t1
  lda f:EDEFS+20,x
  sta t2
  lda f:EDEFS+16,x
  sta t3
  plx
  lda t0
  sta a_hp,x
  lda t3
  lsr
  sta a_sh,x
  lda #K_ENEMY
  sta a_kind,x
  lda a_x,x
  sta a_xf+0,x
  stz a_xf,x
  lda a_y,x
  sta a_scr,x          ; where it was born, for waves
  lda t1
  ldy a_flip,x
  beq :+
  eor #$FFFF
  inc
: sta a_vx,x
  lda t2
  and #4
  beq :+
  stx bossx
  lda t0
  sta bosshp
  lda lv+18
  beq :+
  jsr music
: rts
@item:
  sbc #64
  sta t6
  sta a_st,x
  cmp #16
  bcs @npc
  ; done for good?
  lda objscan
  jsr flag_test
  beq :+
  lda t6               ; an open chest stays there, open
  cmp #7
  beq @open
  stz a_kind,x
  lda a_obj,x
  asl
  tay
  lda #2
  sta objst,y
  rts
@open:
  lda #1
  sta a_fr,x
  sta a_vy,x
: lda t6
  clc
  adc #S_ITEM0
  jsr spr_set
  lda t6
  cmp #5
  beq @plat
  lda #K_ITEM
  sta a_kind,x
  lda t6
  cmp #3               ; the checkpoint already taken looks lit
  bne :+
  lda ckon
  beq :+
  lda ckx
  cmp a_x,x
  bne :+
  lda #1
  sta a_fr,x
: rts
@plat:
  lda #K_PLAT
  sta a_kind,x
  lda a_t,x            ; speed in 1/16; the turned ones go up and down
  asl
  asl
  asl
  asl
  ldy a_flip,x
  bne :+
  sta a_vx,x
  bra :++
: sta a_vy,x
: stz a_t,x
  stz a_inv,x
  rts
@npc:                  ; a character: argument = number of the sprite, extra = its lines
  lda #K_NPC
  sta a_kind,x
  lda a_arg,x
  cmp #$00FF
  beq @sign
  jmp spr_set
@sign:
  lda #S_ITEM0+5
  jsr spr_set
  stz a_sp,x
  rts

; flags of the things done for good. A = object; result in A and Z
flag_at:
  sta t0
  lsr
  lsr
  lsr
  clc
  adc lvflag
  tay
  lda t0
  and #7
  phx
  tax
  lda bits,x
  and #$00FF
  plx
  rts
bits: .byte 1,2,4,8,16,32,64,128
flag_test:
  jsr flag_at
  and flags,y
  rts
flag_set:
  jsr flag_at
  ora flags,y
  sta flags,y
  rts

; ---------- one frame of the game ----------
play_frame:
  jsr do_pause
  lda deadt
  beq @alive
  dec deadt            ; the player lost
  bne :+
  lda #1
  sta state
: lda genre
  cmp #1
  beq @go
  lda deadt
  cmp #60
  bcs @go
  lda a_vy
  clc
  adc #$30
  cmp #$600
  bpl :+
  sta a_vy
: ldx #0
  jsr add_y
  bra @go
@alive:
  lda endt
  beq :+
  dec endt
  bne @go
  lda #2
  sta state
  bra @go
: lda talk
  beq :+
  jsr talk_frame
  jmp draw_actors
: lda genre
  beq @plat
  cmp #1
  beq @ship
  jsr top_player
  bra @go
@plat: jsr plat_player
  bra @go
@ship: jsr ship_player
@go:
  lda genre
  cmp #1
  bne :+
  jsr ship_camera
  bra :++
: lda deadt
  bne :+
  jsr cam_follow
: lda shake
  beq :+
  dec
  eor #1
  and #$0003
  sta shake
: jsr stream
  jsr scan_objects
  jsr actors
  jsr bands
  jsr tiles_anim
  lda hudd
  beq draw_actors
  jsr hud_draw
draw_actors:
  jsr oam_begin
  ldx #0
@l: lda a_kind,x
  beq @n
  lda a_inv,x          ; blinks when it was hurt
  beq @d
  cpx #0
  bne :+
  and #4
  beq @d
  bra @n
: cpx #EN0
  bcc @d
  cpx #EN1
  bcs @d
  lda a_kind,x
  cmp #K_ENEMY
  bne @d
  lda a_inv,x
  and #2
  bne @n
@d: lda a_sp,x
  beq @n
  jsr draw_actor
@n: inx
  inx
  cpx #NA*2
  bne @l
  jmp oam_end

tiles_anim:
  lda lv+100
  beq @x
  lda frame
  and #7
  bne @x
  lda frame
  lsr
  lsr
  lsr
  and #3
  tax
  lda #1
  bra :++
: clc
  adc lv+100
: dex
  bpl :--
  sta atph
@x: rts

; animation of an actor: turns its drawings from A, Y of them
anim:                  ; A = first, Y = how many
  sta t0
  sty t1
  lda a_sp,x
  clc
  adc #12
  tay
  lda [spr],y
  sta t2
  inc a_an,x
  lda a_an,x
  cmp t2
  bcc @k
  stz a_an,x
  inc a_fr,x
@k: lda a_fr,x
  sec
  sbc t0
  bmi @r
  cmp t1
  bcc @x
@r: lda t0
  sta a_fr,x
@x: rts

; ---------- the player of a platform game ----------
plat_player:
  ldx #0
  lda a_inv
  beq :+
  dec a_inv
: lda dropt
  beq :+
  dec dropt
: ; where the middle of the body is
  lda a_x0
  clc
  adc a_x1
  lsr
  clc
  adc a_x
  sta t0
  lda a_y0
  clc
  adc a_y1
  lsr
  clc
  adc a_y
  sta t1
  jsr beh_at
  sta sav
  jsr touch
  lda state
  bne @rts
  lda deadt
  beq :+
@rts: rts
: lda sav
  stz waterf
  cmp #B_WATER
  bne :+
  inc waterf
: ; ladders
  lda sav
  cmp #B_LADDER
  beq @onl
  lda climb
  beq @noclimb
  stz climb
  bra @noclimb
@onl:
  lda climb
  bne @climbing
  lda pad
  and #$0800
  bne @grab
  lda pad
  and #$0400
  beq @noclimb
  lda a_gnd
  bne @noclimb
@grab:
  lda #1
  sta climb
  lda t0               ; to the middle of the ladder
  and #$FFF0
  clc
  adc #8
  sta t2
  lda a_x0
  clc
  adc a_x1
  lsr
  eor #$FFFF
  inc
  clc
  adc t2
  sta a_x
@climbing:
  stz a_vx
  stz a_vy
  lda padn
  bpl :+
  stz climb            ; jumps off
  lda pad
  and #$0400
  bne @noclimb
  jmp @dojump
: lda pad
  and #$0800
  beq :+
  lda #$FF00-$40
  sta a_vy
: lda pad
  and #$0400
  beq :+
  lda #$0140
  sta a_vy
: jsr move_y
  lda a_gnd
  beq :+
  stz climb
: lda a_vy
  beq :+
  lda #8
  ldy #2
  jsr anim
  jmp @shoot
: lda a_fr
  cmp #8
  bcs :+
  lda #8
  sta a_fr
: jmp @shoot
@noclimb:
  ; down from the top of a ladder
  lda a_gnd
  beq @walk
  lda pad
  and #$0400
  beq @walk
  lda a_y
  clc
  adc a_y1
  inc
  sta t1
  jsr beh_at
  cmp #B_LADDER
  bne :+
  lda a_y
  clc
  adc #2
  sta a_y
  bra @grab
: lda padn             ; down and jump: drop from a one-way platform
  bpl @walk
  lda hitg
  cmp #B_ONEWAY
  bne @walk
  lda #10
  sta dropt
  stz a_gnd
  stz ct
  lda padn
  and #$7FFF
  sta padn
@walk:
  ; wanted speed
  lda cfg+CFG::walk*2
  sta t2
  lda pad
  and #$0090
  bit #$0080
  bne :+
  lda pad
  and #$0010
: beq :+
  lda cfg+CFG::run*2
  sta t2
: lda pad
  and #$0100
  beq :+
  lda #0
  sta a_flip
  lda t2
  bra @want
: lda pad
  and #$0200
  beq :+
  lda #1
  sta a_flip
  lda t2
  eor #$FFFF
  inc
  bra @want
: lda #0
@want:
  sta t3
  lda cfg+CFG::acc*2
  sta t4
  lda a_gnd
  beq :+
  lda icef
  beq :+
  lsr t4
  lsr t4
  lsr t4
  bne :+
  inc t4
: lda t3               ; the speed goes to it little by little
  sec
  sbc a_vx
  beq @vx
  bmi @lessv
  cmp t4
  bcc @setv
  lda a_vx
  clc
  adc t4
  sta a_vx
  bra @vx
@lessv:
  eor #$FFFF
  inc
  cmp t4
  bcc @setv
  lda a_vx
  sec
  sbc t4
  sta a_vx
  bra @vx
@setv:
  lda t3
  sta a_vx
@vx:
  ; jump
  lda ct
  beq :+
  dec ct
: lda jb
  beq :+
  dec jb
: lda a_gnd
  beq :+
  lda #6
  sta ct
  lda cfg+CFG::djump*2
  sta dj
: lda padn
  bpl :+
  lda #6
  sta jb
: lda jb
  beq @nojump
  lda waterf
  bne @swim
  lda ct
  bne @dojump
  lda wallt
  beq :+
  lda cfg+CFG::wjump*2
  bne @wall
: lda padn
  bpl @nojump
  lda dj
  beq @nojump
  dec dj
@dojump:
  lda cfg+CFG::jump*2
  eor #$FFFF
  inc
  sta a_vy
  stz jb
  stz ct
  stz a_gnd
  stz a_slp
  stz platon
  lda #SFXN::jump
  jsr sfx
  ldx #0
  bra @grav
@wall:
  lda cfg+CFG::walk*2  ; off the wall
  clc
  adc #$80
  ldy wallt
  bmi :+
  eor #$FFFF
  inc
: sta a_vx
  stz wallt
  lda a_flip
  eor #1
  sta a_flip
  bra @dojump
@swim:
  stz jb
  lda #$FE40
  sta a_vy
  lda #SFXN::jump
  jsr sfx
  ldx #0
@nojump:
@grav:
  lda a_vy             ; let go early: a short jump
  bpl :+
  lda pad
  bmi :+
  lda cfg+CFG::jcut*2
  eor #$FFFF
  inc
  cmp a_vy
  bmi :+
  sta a_vy
: lda cfg+CFG::grav*2
  ldy waterf
  beq :+
  lsr
  lsr
: clc
  adc a_vy
  sta a_vy
  bmi @gok
  lda cfg+CFG::maxfall*2
  ldy waterf
  beq :+
  lda #$0120
: ldy wallt            ; slides down a wall
  beq :+
  ldy cfg+CFG::wjump*2
  beq :+
  lda #$00C0
: cmp a_vy
  bpl @gok
  sta a_vy
@gok:
  ; move
  stz wallt
  lda a_vx
  sta sav
  jsr move_x
  bcc :+
  lda a_gnd
  bne :+
  lda sav
  sta wallt
: lda belt
  beq :+
  lda a_vx
  pha
  lda belt
  sta a_vx
  jsr move_x
  pla
  sta a_vx
: jsr edges
  stz belt
  stz icef
  jsr move_y
  bcc @nohead
  lda hitb
  cmp #B_BREAK
  bne @nohead
  jsr break_it
@nohead:
  jsr on_plat
  lda a_gnd
  beq @anim
  lda hitb
  sta hitg
  cmp #B_SPRING
  bne :+
  lda #$F900
  sta a_vy
  stz a_gnd
  stz ct
  lda #SFXN::spring
  jsr sfx
  ldx #0
  bra @anim
: cmp #B_BELTL
  bne :+
  lda #$FF20
  sta belt
: cmp #B_BELTR
  bne :+
  lda #$00E0
  sta belt
: cmp #B_ICE
  bne @anim
  inc icef
@anim:
  lda a_gnd
  bne :+
  lda #6
  ldy a_vy
  bmi @setf
  lda #7
  bra @setf
: lda a_vx
  bne :+
  lda #0
  ldy #2
  jsr anim
  bra @shoot
: lda #2
  ldy #4
  jsr anim
  bra @shoot
@setf: sta a_fr
@shoot:
  jsr player_attack
  lda melee
  beq :+
  lda #10
  sta a_fr
: jsr fell
  rts
.segment "BSS"
hitg: .res 2
wallt: .res 2
.segment "CODE"

edges:                 ; the player does not leave the level by the sides
  lda a_x
  clc
  adc a_x0
  bpl :+
  lda a_x0
  eor #$FFFF
  inc
  sta a_x
: rts
fell:                  ; under the level
  lda LV_h
  asl
  asl
  asl
  asl
  cmp a_y
  bpl :+
  jmp player_dies
: rts

break_it:              ; the block at hitx,hity breaks
  phx
  lda hitx
  sta t0
  lda hity
  sta t1
  lda #0
  jsr set_block
  lda hitx
  and #$FFF0
  sta t0
  lda hity
  and #$FFF0
  sta t1
  jsr boom
  lda #SFXN::brk
  jsr sfx
  plx
  rts
boom:                  ; a cloud at t0,t1
  phx
  ldx #FX0
  ldy #FX1
  jsr find_actor
  bcs @x
  lda t0
  sta a_x,x
  lda t1
  sta a_y,x
  lda #K_FX
  sta a_kind,x
  lda #S_BOOM
  jsr spr_set
@x: plx
  rts

; what the player's middle touches: A = behaviour at t0,t1
touch:
  cmp #B_COIN
  bne :+
  lda #0
  jsr set_block
  jmp get_coin
: cmp #B_SPIKE
  bne :+
  lda #1
  jmp player_hurt
: cmp #B_DEATH
  bne :+
  jmp player_dies
: cmp #B_WARPN
  bne :+
  jmp level_clear
: ; feet too, for spikes
  lda genre
  cmp #1
  beq @x
  lda t1
  pha
  lda a_y
  clc
  adc a_y1
  dec
  dec
  sta t1
  jsr beh_at
  cmp #B_SPIKE
  bne :+
  lda #1
  jsr player_hurt
: cmp #B_COIN
  bne :+
  lda #0
  jsr set_block
  jsr get_coin
: pla
  sta t1
@x: rts

get_coin:
  inc coins
  lda #10
  jsr add_score
  inc hudd
  lda cfg+CFG::coinlife*2
  beq :+
  lda coins
  cmp cfg+CFG::coinlife*2
  bcc :+
  stz coins
  jsr one_up
: lda #SFXN::coin
  jmp sfx
one_up:
  lda lives
  cmp #99
  bcs :+
  inc lives
: inc hudd
  lda #SFXN::power
  jmp sfx
add_score:             ; A = points; two halves of four digits
  clc
  adc score
: cmp #10000
  bcc :+
  sbc #10000
  inc scoreh
  bra :-
: sta score
  inc hudd
  rts

level_clear:
  lda endt
  bne :+
  lda #100
  sta endt
  stz a_vx
  lda #SFXN::clear
  jsr sfx
  lda #0
  jsr music
: rts

player_hurt:           ; A = damage
  ldy cfg+CFG::cheat*2
  bne @x
  ldy a_inv
  bne @x
  ldy endt
  bne @x
  ldy deadt
  bne @x
  sta t2
  lda energy
  sec
  sbc t2
  beq player_dies
  bmi player_dies
  sta energy
  inc hudd
  lda cfg+CFG::inv*2
  sta a_inv
  lda genre
  bne :+
  lda #$FD80
  sta a_vy
  stz a_gnd
  stz climb
: lda #SFXN::hurt
  phx
  jsr sfx
  plx
@x: rts
player_dies:
  lda deadt
  ora endt
  bne @x
  lda cfg+CFG::cheat*2
  beq :+
  lda genre            ; cannot lose while testing: back to the start
  bne @x
  lda lv+4
  sta a_x
  lda lv+6
  sta a_y
  stz a_vy
  rts
: stz energy
  inc hudd
  lda #90
  sta deadt
  stz a_vx
  lda #$FB00
  sta a_vy
  stz a_inv
  lda #SFXN::die
  jsr sfx
  lda #0
  jsr music
  lda genre
  bne :+
  lda #11
  sta a_fr
  rts
: cmp #1
  bne @x
  lda a_x
  sta t0
  lda a_y
  sta t1
  phx
  jsr boom
  plx
  lda #SFXN::boom
  jsr sfx
  lda a_y
  clc
  adc #$4000
  sta a_y
@x: rts

on_plat:               ; stands on a moving platform
  ldy platon
  stz platon
  lda a_vy
  bpl :+
  rts
: ldx #EN0
@l: lda a_kind,x
  cmp #K_PLAT
  bne @n
  lda a_x
  clc
  adc a_x1
  sta t0
  lda a_x,x
  clc
  adc a_x0,x
  cmp t0
  bpl @n
  lda a_x,x
  clc
  adc a_x1,x
  sta t0
  lda a_x
  clc
  adc a_x0
  cmp t0
  bpl @n
  lda a_y,x
  clc
  adc a_y0,x
  sta t1               ; top of the platform
  lda a_y
  clc
  adc a_y1
  sec
  sbc t1
  cmp #10
  bcc @on
  cmp #$FFFC
  bcs @on
@n: inx
  inx
  cpx #EN1
  bne @l
  ldx #0
  rts
@on:
  stx platon
  stz a_vy
  stz a_yf
  lda a_y
  sta t9
  lda t1
  sec
  sbc a_y1
  sta a_y
  lda a_inv,x          ; how much it moved
  ldx #0
  xba
  and #$FF00
  beq @chk
  pha
  lda a_vx
  sta t8
  pla
  sta a_vx
  lda t8
  pha
  jsr move_x
  pla
  sta a_vx
@chk:
  lda a_y              ; no room for the head: it lets the player fall
  clc
  adc a_y0
  sta t1
  lda a_x0
  clc
  adc a_x1
  lsr
  clc
  adc a_x
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @no
  lda #1
  sta a_gnd
  stz hitb
  rts
@no: lda t9
  sta a_y
  stz platon
  rts

; ---------- attack: shots or sword ----------
player_attack:
  lda fire
  beq :+
  dec fire
: lda melee
  beq :+
  dec melee
: lda cfg+CFG::atk*2
  bne :+
@x: rts
: cmp #2
  beq @sword
  lda pad
  and #$4000
  beq @x
  lda fire
  bne @x
  lda cfg+CFG::firerate*2
  sta fire
  lda genre
  cmp #1
  beq @ship
  stz t8
  jsr shot
  lda weap
  beq :+
  lda #1
  sta t8
  jsr shot
  lda weap
  cmp #2
  bcc :+
  lda #2
  sta t8
  jsr shot
: lda #6
  sta melee
@snd: lda #SFXN::shot
  jsr sfx
  ldx #0
  rts
@ship:
  lda weap
  cmp #1
  beq @two
  stz t8
  jsr shot
  lda weap
  beq @snd
  lda #1
  sta t8
  jsr shot
  lda #2
  sta t8
  jsr shot
  bra @snd
@two:
  lda #3
  sta t8
  jsr shot
  lda #4
  sta t8
  jsr shot
  bra @snd
@sword:
  lda padn
  and #$4000
  beq @x2
  lda melee
  bne @x2
  lda #12
  sta melee
  ldx #PB0
  ldy #PB1
  jsr find_actor
  bcs @x2
  lda #K_PSHOT
  sta a_kind,x
  lda #1
  sta a_st,x           ; follows the player
  lda #12
  sta a_t,x
  lda #S_SHOT
  jsr spr_set
  lda atkp
  sta a_arg,x
  jsr sword_at
  lda #SFXN::sword
  jsr sfx
@x2: ldx #0
  rts
sword_at:              ; in front of the player
  phx
  lda a_sp
  tay
  lda [spr],y
  clc
  adc #16
  sta t2               ; width of the player
  lda a_y0
  clc
  adc a_y1
  lsr
  clc
  adc a_y
  sec
  sbc #8
  sta a_y,x
  lda a_flip
  sta a_flip,x
  bne :+
  lda a_x
  clc
  adc a_x1
  sec
  sbc #2
  sta a_x,x
  bra @c
: lda a_x
  clc
  adc a_x0
  sec
  sbc #14
  sta a_x,x
@c: lda genre
  cmp #2
  bne @x
  lda tdir             ; 0 right 1 down 2 left 3 up
  cmp #1
  bne :+
  lda a_x
  sta a_x,x
  lda a_y
  clc
  adc a_y1
  sec
  sbc #2
  sta a_y,x
  lda #1
  sta a_fr,x
: cmp #3
  bne @x
  lda a_x
  sta a_x,x
  lda a_y
  clc
  adc a_y0
  sec
  sbc #16
  sta a_y,x
  lda #2
  sta a_fr,x
@x: plx
  rts

shot:                  ; t8: 0 straight, 1 up, 2 down, 3 and 4 the double one
  ldx #PB0
  ldy #PB1
  jsr find_actor
  bcc :+
  rts
: lda #K_PSHOT
  sta a_kind,x
  lda #S_SHOT
  jsr spr_set
  lda cfg+CFG::shotlife*2
  sta a_t,x
  lda atkp
  sta a_arg,x
  lda a_y0
  clc
  adc a_y1
  lsr
  clc
  adc a_y
  sec
  sbc #8
  sta a_y,x
  lda genre
  cmp #1
  bne :+
  lda lv+8
  cmp #2
  beq @up
: lda genre
  cmp #2
  bne @horz
  lda tdir
  and #1
  bne @vert
@horz:
  lda cfg+CFG::shotspd*2
  ldy a_flip
  bne @hl
  sta a_vx,x
  lda a_x
  clc
  adc a_x1
  sec
  sbc #8
  sta a_x,x
  bra @side
@hl: eor #$FFFF
  inc
  sta a_vx,x
  lda #1
  sta a_flip,x
  lda a_x
  clc
  adc a_x0
  sec
  sbc #8
  sta a_x,x
@side:
  lda t8
  beq @x
  cmp #3
  bcs @dbl
  ldy #$FF00
  cmp #1
  beq :+
  ldy #$0100
: tya
  sta a_vy,x
@x: rts
@dbl: beq :+
  lda a_y,x
  clc
  adc #6
  sta a_y,x
  rts
: lda a_y,x
  sec
  sbc #6
  sta a_y,x
  rts
@vert:
  lda tdir
  cmp #1
  bne @up
  lda #1
  sta a_fr,x
  lda cfg+CFG::shotspd*2
  bra :+
@up: lda #2
  sta a_fr,x
  lda cfg+CFG::shotspd*2
  eor #$FFFF
  inc
: sta a_vy,x
  lda a_x0
  clc
  adc a_x1
  lsr
  clc
  adc a_x
  sec
  sbc #8
  sta a_x,x
  lda t8
  beq @x
  cmp #3
  bcs @dv
  ldy #$FF00
  cmp #1
  beq :+
  ldy #$0100
: tya
  sta a_vx,x
  rts
@dv: beq :+
  lda a_x,x
  clc
  adc #6
  sta a_x,x
  rts
: lda a_x,x
  sec
  sbc #6
  sta a_x,x
  rts

; ---------- the ship ----------
ship_player:
  ldx #0
  lda a_inv
  beq :+
  dec a_inv
: lda cfg+CFG::walk*2
  sta t2
  stz a_vx
  stz a_vy
  lda pad
  and #$0100
  beq :+
  lda t2
  sta a_vx
: lda pad
  and #$0200
  beq :+
  lda #0
  sec
  sbc t2
  sta a_vx
: lda pad
  and #$0400
  beq :+
  lda t2
  sta a_vy
: lda pad
  and #$0800
  beq :+
  lda #0
  sec
  sbc t2
  sta a_vy
: jsr add_x
  jsr add_y
  ; tilt
  stz a_fr
  lda a_vy
  ldy lv+8
  cpy #2
  bne :+
  lda a_vx
: beq @t0
  bmi :+
  lda #2
  sta a_fr
  bra @t1
: lda #1
  sta a_fr
@t1:
@t0:
  lda pad              ; B shoots too
  bpl :+
  ora #$4000
  sta pad
: jsr player_attack
  lda a_x0
  clc
  adc a_x1
  lsr
  clc
  adc a_x
  sta t0
  lda a_y0
  clc
  adc a_y1
  lsr
  clc
  adc a_y
  sta t1
  jsr beh_at
  pha
  jsr class
  cmp #1
  beq @crash
  cmp #4
  beq @crash
  pla
  jmp touch
@crash:
  pla
  lda #1
  jmp player_hurt

ship_camera:
  lda lv+8
  cmp #2
  beq @up
  lda camx
  cmp scrx
  bcs @endx
  jsr @step
  clc
  adc camx
  sta camx
  lda t3
  clc
  adc a_x
  sta a_x
  bra @clamp
@endx:
  jsr @finish
  bra @clamp
@up:
  lda camy
  beq @endy
  bmi @endy
  jsr @step
  sta t3
  lda camy
  sec
  sbc t3
  bpl :+
  lda #0
: sta camy
  lda a_y
  sec
  sbc t3
  sta a_y
  bra @clamp
@endy:
  jsr @finish
@clamp:                ; the ship stays on the screen
  lda deadt
  bne @x
  lda a_x
  sec
  sbc camx
  bpl :+
  lda camx
  sta a_x
  bra @cy
: cmp #232
  bcc @cy
  lda camx
  clc
  adc #232
  sta a_x
@cy: lda a_y
  sec
  sbc camy
  bmi :+
  cmp #16
  bcs :++
: lda camy
  clc
  adc #16
  sta a_y
  bra @fx
: cmp #200
  bcc @fx
  lda camy
  clc
  adc #200
  sta a_y
@fx: lda lv+8          ; tall maps follow the ship a little
  cmp #2
  beq @x
  jsr cam_target
  lda camty
  cmp camy
  beq @x
  bcs :+
  dec camy
  rts
: inc camy
@x: rts
@step:                 ; whole pixels of this frame
  lda lv+10
  and #$00FF
  clc
  adc camfr
  pha
  and #$00FF
  sta camfr
  pla
  and #$FF00
  clc
  adc lv+10
  xba
  and #$00FF
  sta t2
  lda lv+10
  xba
  and #$00FF
  sta t2
  lda camfr2
  clc
  adc lv+10
  sta camfr2
  xba
  and #$00FF
  sta t3
  lda camfr2
  and #$00FF
  sta camfr2
  lda t3
  rts
@finish:               ; at the end: when there is no boss alive the level is done
  lda bossx
  bne @f
  lda objscan
  bne @f
  inc warpt
  lda warpt
  cmp #150
  bcc @f
  jmp level_clear
@f: rts
.segment "BSS"
camfr: .res 2
camfr2: .res 2
.segment "CODE"

; ---------- the hero seen from above ----------
top_player:
  ldx #0
  lda a_inv
  beq :+
  dec a_inv
: stz a_vx
  stz a_vy
  lda melee
  beq :+
  jmp @act             ; stands still while attacking
: lda cfg+CFG::walk*2
  sta t2
  lda pad
  and #$8000           ; B runs
  beq :+
  lda cfg+CFG::run*2
  sta t2
: lda pad
  and #$0100
  beq :+
  lda t2
  sta a_vx
  stz tdir
: lda pad
  and #$0200
  beq :+
  lda #0
  sec
  sbc t2
  sta a_vx
  lda #2
  sta tdir
: lda pad
  and #$0400
  beq :+
  lda t2
  sta a_vy
: lda pad
  and #$0800
  beq :+
  lda #0
  sec
  sbc t2
  sta a_vy
: lda a_vx             ; looks up or down only when not going sideways
  bne :+
  lda a_vy
  beq :+
  ldy #1
  asl
  bcc @dv
  ldy #3
@dv: sty tdir
: lda a_vx             ; diagonals are not faster
  beq :+
  lda a_vy
  beq :+
  jsr @diag
: lda a_vx
  sta sav
  lda a_vy
  sta wmove
  jsr move_x
  bcc @mvy
  jsr door_try
  lda wmove            ; corner help: slides past a corner
  bne @mvy
  jsr nudge_y
@mvy:
  lda wmove
  sta a_vy
  beq @moved
  lda a_vy
  bmi @muy
  jsr add_y
  lda a_y
  clc
  adc a_y1
  dec
  bra @cky
@muy:
  jsr add_y
  lda a_y
  clc
  adc a_y0
@cky:
  sta t1
  lda a_x
  clc
  adc a_x1
  dec
  sta t3
  lda a_x
  clc
  adc a_x0
  sta t0
@ly: jsr beh_at
  sta hitb
  jsr class
  cmp #1
  beq @hy
  lda t0
  cmp t3
  beq @moved
  clc
  adc #16
  cmp t3
  bmi :+
  lda t3
: sta t0
  bra @ly
@hy:
  lda t0
  sta hitx
  lda t1
  sta hity
  lda a_vy
  bmi :+
  lda t1
  and #$FFF0
  sec
  sbc a_y1
  sta a_y
  bra :++
: lda t1
  ora #$000F
  inc
  sec
  sbc a_y0
  sta a_y
: stz a_yf
  jsr door_try
  lda sav
  bne @moved
  jsr nudge_x
@moved:
  lda #0               ; drawings: 4 down, 4 up, 4 sideways
  ldy tdir
  cpy #3
  bne :+
  lda #4
: cpy #0
  bne :+
  lda #8
  stz a_flip
: cpy #2
  bne :+
  lda #8
  ldy #1
  sty a_flip
: sta t7
  lda tdir
  and #1
  beq :+
  stz a_flip
: lda sav
  ora wmove
  bne :+
  lda t7
  sta a_fr
  bra @act
: lda frame            ; still, step, still, step
  lsr
  lsr
  lsr
  and #3
  tay
  lda stept,y
  and #$00FF
  clc
  adc t7
  sta a_fr
@act:
  lda padn             ; A talks, opens, reads
  and #$0080
  beq :+
  jsr use
  lda talk
  bne @x
: jsr player_attack
  lda melee
  beq :+
  lda a_fr
  and #$000C
  ora #3
  sta a_fr
: lda a_x0
  clc
  adc a_x1
  lsr
  clc
  adc a_x
  sta t0
  lda a_y1
  sec
  sbc #4
  clc
  adc a_y
  sta t1
  jsr beh_at
  jmp touch
@x: rts
@diag:
  lda a_vx
  jsr @s7
  sta a_vx
  lda a_vy
  jsr @s7
  sta a_vy
  rts
@s7:                   ; * 0.7
  bmi :+
  ldy #0
  sty t9
  bra @s8
: ldy #1
  sty t9
  eor #$FFFF
  inc
@s8: ldy #180
  sty t1
  jsr mul16
  ldy t9
  beq :+
  eor #$FFFF
  inc
: rts
stept: .byte 0,1,0,2

nudge_y:               ; blocked sideways only by a corner: moves one pixel up or down
  lda hitx
  sta t0
  lda a_y
  clc
  adc a_y0
  sta t1
  jsr beh_at
  jsr class
  cmp #1
  beq @low
  lda a_y              ; free above
  clc
  adc a_y1
  sec
  sbc #6
  sta t1
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda #$FF00
  sta wmove
  rts
@low:
  lda a_y
  clc
  adc a_y1
  dec
  sta t1
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda a_y
  clc
  adc a_y0
  adc #6
  sta t1
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda #$0100
  sta wmove
@x: rts
nudge_x:
  lda hity
  sta t1
  lda a_x
  clc
  adc a_x0
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @r
  lda a_x
  clc
  adc a_x1
  sec
  sbc #6
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda #$FF00
  bra @go
@r: lda a_x
  clc
  adc a_x1
  dec
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda a_x
  clc
  adc a_x0
  adc #6
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @x
  lda #$0100
@go: sta a_vx
  jsr move_x
  stz a_vx
@x: rts

door_try:              ; a locked block: opens with a key
  phx
  lda hitb
  cmp #B_LOCK
  bne @x
  lda keys
  beq @x
  dec keys
  inc hudd
  lda hitx
  sta t0
  lda hity
  sta t1
  lda #0
  jsr set_block
  ; the lock may be two blocks wide or tall
  lda hitx
  sec
  sbc #16
  jsr @near
  lda hitx
  clc
  adc #16
  jsr @near
  lda #SFXN::door
  jsr sfx
@x: plx
  rts
@near:
  sta t0
  lda hity
  sta t1
  jsr beh_at
  cmp #B_LOCK
  bne :+
  lda #0
  jsr set_block
: rts

use:                   ; looks for something in front
  ldx #EN0
@l: lda a_kind,x
  cmp #K_NPC
  beq @see
  cmp #K_ITEM
  bne @n
  lda a_st,x
  cmp #7
  beq @see
  cmp #8
  bne @n
@see:
  ldy tdir
  tya
  asl
  tay
  lda a_x
  clc
  adc a_x0
  clc
  adc frx,y
  sta t0
  lda a_y
  clc
  adc a_y0
  clc
  adc fry,y
  sta t1
  lda a_x,x
  clc
  adc a_x0,x
  sec
  sbc t0
  clc
  adc #14
  cmp #30
  bcs @n
  lda a_y,x
  clc
  adc a_y0,x
  sec
  sbc t1
  clc
  adc #18
  cmp #36
  bcs @n
  lda a_kind,x
  cmp #K_NPC
  beq @npc
  lda a_st,x
  cmp #7
  bne @save
  lda a_vy,x
  bne @n
  lda #1               ; a chest
  sta a_vy,x
  sta a_fr,x
  lda a_obj,x
  jsr flag_set
  lda #SFXN::door
  jsr sfx
  lda a_arg,x
  jmp give
@save:
  lda a_x
  sta ckx
  lda a_y
  sta cky
  lda #1
  sta ckon
  lda level
  sta warpl
  lda emax
  sta energy
  inc hudd
  jsr save_write
  lda #SFXN::save
  jsr sfx
  ldy #9               ; "saved"
  jmp talk_open
@npc: jmp npc_talk
@n: inx
  inx
  cpx #EN1
  bne @l
  ldx #0
  rts
frx: .word 14,0,$FFF2,0
fry: .word 0,14,0,$FFF2

; what a chest or character gives. A: 0-15 thing, 16 key, 17 coins, 18 heart, 19 more energy, 20 better weapon, $FF nothing
give:
  cmp #$00FF
  beq @x
  cmp #16
  bcs :+
  tay
  A8
  lda #1
  sta items,y
  A16
  tya
  clc
  adc #16              ; "you got ..."
  tay
  lda #SFXN::key
  jsr sfx
  jmp talk_open
: sbc #16
  pha
  tay
  bne :+
  inc keys
: cpy #1
  bne :+
  lda coins
  clc
  adc #20
  sta coins
: cpy #2
  bne :+
  lda emax
  sta energy
: cpy #3
  bne :+
  lda emax
  cmp #10
  bcs :+
  inc emax
  lda emax
  sta energy
: cpy #4
  bne :+
  inc atkp
: inc hudd
  lda #SFXN::power
  jsr sfx
  pla
  clc
  adc #10
  tay
  jmp talk_open
@x: rts

; character: a_t = number of its lines in the table of the header: [first text, thing it wants, second text, thing it gives]
npc_talk:
  lda a_t,x
  asl
  asl
  tay
  lda cfg+CFG::textbk*2
  sta p1+2
  stz p1
  phy
  ldy cfg+CFG::textpt*2
  dey
  dey
  lda [p1],y           ; where the table of characters is
  ply
  sta t0
  tya
  clc
  adc t0
  tay
  lda [p1],y
  sta t4               ; text, want
  iny
  iny
  lda [p1],y
  sta t5               ; second text, gives
  lda t4
  xba
  and #$00FF
  cmp #$00FF
  beq @first           ; wants nothing
  cmp #16
  beq @key
  tay
  lda items,y
  and #$00FF
  beq @first
  cmp #2               ; already given
  beq @second
  A8
  lda #2
  sta items,y
  A16
  bra @gift
@key:
  lda a_obj,x
  jsr flag_test
  bne @second
  lda keys
  beq @first
  dec keys
  inc hudd
  lda a_obj,x
  jsr flag_set
@gift:
  lda t5
  xba
  and #$00FF
  sta giftn
  bra @s2
@second:
  lda #$00FF
  sta giftn
@s2: lda t5
  bra @open
@first:
  lda t4
  xba
  and #$00FF
  cmp #$00FF
  bne :+
  lda t5               ; without a wish it may give its gift once
  xba
  and #$00FF
  cmp #$00FF
  beq :+
  sta giftn
  lda a_obj,x
  jsr flag_test
  bne :+
  lda a_obj,x
  jsr flag_set
  bra @t1
: lda #$00FF
  sta giftn
@t1: lda t4
@open:
  and #$00FF
  clc
  adc #32
  tay
  jmp talk_open
.segment "BSS"
giftn: .res 2
.segment "CODE"

; ---------- box of dialogue ----------
.segment "BSS"
tkp: .res 2
tkpos: .res 2
tkrow: .res 2
tkwait: .res 2
.segment "CODE"
talk_open:             ; Y = text
  tya
  asl
  clc
  adc cfg+CFG::textpt*2
  tay
  lda cfg+CFG::textbk*2
  sta p2+2
  stz p2
  lda [p2],y
  sta tkp
  lda #1
  sta talk
  ldx #0
  stz a_vx
  stz a_vy
talk_box:
  ldx #19*64+2
  ldy #0
: tya
  asl
  asl
  asl
  asl
  asl
  asl
  clc
  adc #19*64+2
  tax
  phy
  ldy #30
@c: lda #$2003
  sta f:TXTB,x
  inx
  inx
  dey
  bne @c
  ply
  iny
  cpy #7
  bne :-
  ldx #19*64+2
  ldy #30
@t: lda #$2002
  sta f:TXTB,x
  lda #$A002
  sta f:TXTB+6*64,x
  inx
  inx
  dey
  bne @t
  lda txtd
  ora #12
  sta txtd
  lda #20*64+4
  sta tkpos
  sta tkrow
  stz tkwait
  rts
talk_frame:
  lda tkwait
  bne @wait
  lda #2
  sta t9
@next:
  ldy tkp
  lda cfg+CFG::textbk*2
  sta p2+2
  stz p2
  lda [p2],y
  and #$00FF
  beq @stop
  inc tkp
  cmp #$000C
  beq @page
  cmp #$000A
  bne :+
  lda tkrow
  clc
  adc #64
  sta tkrow
  sta tkpos
  bra @more
: ora #$2000
  ldx tkpos
  jsr txt_put
  stx tkpos
  lda pad              ; a button hurries it
  and #$C080
  bne @more
  lda tkpos
  and #6
  bne @x
  lda #SFXN::letter
  jmp sfx
@more: dec t9
  bne @next
@x: rts
@page: lda #1
  sta tkwait
  rts
@stop: lda #2
  sta tkwait
  rts
@wait:
  lda frame
  and #16
  beq :+
  lda #$2001
  bra :++
: lda #$2003
: ldx #25*64+60
  dex
  dex
  jsr txt_put
  lda padn
  and #$C080
  beq @x
  lda tkwait
  cmp #1
  bne :+
  jmp talk_box
: ldx #19*64           ; closes it
  lda #0
: sta f:TXTB,x
  inx
  inx
  cpx #26*64
  bne :-
  lda txtd
  ora #12
  sta txtd
  stz talk
  lda giftn
  cmp #$00FF
  beq @x
  ldy #$00FF
  sty giftn
  jmp give

; ---------- everybody else ----------
actors:
  ldx #PB0
@l: lda a_kind,x
  beq @n
  asl
  phx
  tay
  lda ktab,y
  sta t0
  jsr @go
  plx
@n: inx
  inx
  cpx #NA*2
  bne @l
  rts
@go: jmp (t0)
ktab: .word 0,0,enemy,item,pshot,eshot,fx,plat,npc,0

gone:                  ; forgets an actor. It may come back when the camera returns
  ldy a_obj,x
  bmi :+
  tya
  asl
  tay
  lda #0
  sta objst,y
: stz a_kind,x
  rts
gone_ever:
  ldy a_obj,x
  bmi :+
  tya
  asl
  tay
  lda #2
  sta objst,y
: stz a_kind,x
  rts
far:                   ; carry set when it is far from the screen
  lda a_x,x
  sec
  sbc camx
  clc
  adc #72
  cmp #256+144
  bcs @x
  lda a_y,x
  sec
  sbc camy
  clc
  adc #72
  cmp #224+144
@x: rts

; do X and Y touch? carry set = yes
overlap:
  lda a_x,x
  clc
  adc a_x1,x
  sta t0
  lda a_x,y
  clc
  adc a_x0,y
  cmp t0
  bpl @no
  lda a_x,y
  clc
  adc a_x1,y
  sta t0
  lda a_x,x
  clc
  adc a_x0,x
  cmp t0
  bpl @no
  lda a_y,x
  clc
  adc a_y1,x
  sta t0
  lda a_y,y
  clc
  adc a_y0,y
  cmp t0
  bpl @no
  lda a_y,y
  clc
  adc a_y1,y
  sta t0
  lda a_y,x
  clc
  adc a_y0,x
  cmp t0
  bpl @no
  sec
  rts
@no: clc
  rts

fx: inc a_an,x
  lda a_sp,x
  clc
  adc #2
  tay
  lda [spr],y
  sta t1
  lda a_an,x
  cmp #5
  bcc :+
  stz a_an,x
  inc a_fr,x
  lda a_fr,x
  cmp t1
  bcc :+
  stz a_kind,x
: rts

npc: jsr far
  bcc :+
  jmp gone
: lda a_sp,x
  beq @x
  lda #0
  ldy #2
  jsr anim2
  ldy #0               ; the player does not go through people
  jsr overlap
  bcc @x
  lda a_y
  cmp a_y,x
  bpl :+
  dec a_y
  bra :++
: inc a_y
: lda a_x
  cmp a_x,x
  bpl :+
  dec a_x
  rts
: inc a_x
@x: rts
anim2:                 ; like anim, with as many drawings as the sprite has when they are fewer
  sty t3
  pha
  lda a_sp,x
  inc
  inc
  tay
  lda [spr],y
  cmp t3
  bcc :+
  lda t3
: tay
  pla
  jmp anim

plat:                  ; moving platform: a_arg = pixels it travels / 8
  jsr far
  bcc :+
  jsr far2
  bcc :+
  jmp gone
: lda a_x,x
  pha
  jsr add_x
  jsr add_y
  pla
  eor #$FFFF
  sec
  adc a_x,x
  sta a_inv,x          ; pixels of this frame, for whoever stands on it
  lda a_vx,x
  beq :+
  bpl @p
  eor #$FFFF
  inc
  bra @p
: lda a_vy,x
  bpl @p
  eor #$FFFF
  inc
@p: clc
  adc a_t,x
  sta a_t,x
  xba
  and #$00FF
  lsr
  lsr
  lsr
  cmp a_arg,x
  bcc @x
  stz a_t,x
  lda a_vx,x
  eor #$FFFF
  inc
  sta a_vx,x
  lda a_vy,x
  eor #$FFFF
  inc
  sta a_vy,x
@x: rts
far2:                  ; platforms wait longer
  lda a_x,x
  sec
  sbc camx
  clc
  adc #400
  cmp #256+800
  bcs @x
  lda a_y,x
  sec
  sbc camy
  clc
  adc #400
  cmp #224+800
@x: rts

item:
  jsr far
  bcc :+
  jmp gone
: lda a_st,x
  cmp #3
  beq @noan
  cmp #7
  beq @noan
  lda #0
  ldy #4
  jsr anim2
@noan:
  lda deadt
  ora endt
  bne @x
  ldy #0
  jsr overlap
  bcc @x
  lda a_st,x
  asl
  tay
  lda itab,y
  sta t0
  jmp (t0)
@x: rts
itab: .word i_heart,i_life,i_weap,i_check,i_goal,i_none,i_key,i_none,i_none,i_coin,i_warp,i_none,i_none,i_none,i_none,i_none
i_none: rts
i_heart:
  lda energy
  cmp emax
  bcs :+
  inc energy
: inc hudd
  lda #SFXN::power
  jsr sfx
  jmp gone_ever
i_life:
  jsr one_up
  bra once
i_weap:
  lda weap
  cmp cfg+CFG::weapmax*2
  bcs :+
  inc weap
: lda #50
  jsr add_score
  lda #SFXN::power
  jsr sfx
  jmp gone_ever
i_key:
  inc keys
  inc hudd
  lda #SFXN::key
  jsr sfx
once:
  lda a_obj,x
  bmi :+
  jsr flag_set
: jmp gone_ever
i_coin:
  jsr get_coin
  jmp gone_ever
i_check:
  lda a_fr,x
  bne :+
  lda #1
  sta a_fr,x
  sta ckon
  lda a_x,x
  sta ckx
  lda a_y,x
  clc
  adc a_y1,x
  sec
  sbc a_y1
  sta cky
  lda #SFXN::save
  jsr sfx
: rts
i_goal:
  jmp level_clear
i_warp:                ; a door: argument = number in the table of doors: level, x, y (6 bytes)
  lda warpt
  beq :+
  rts
: lda a_arg,x
  asl
  sta t0
  asl
  adc t0
  sta t0
  phx
  ldy cfg+CFG::textpt*2
  dey
  dey
  dey
  dey
  lda cfg+CFG::textbk*2
  sta p1+2
  stz p1
  lda [p1],y
  clc
  adc t0
  tay
  lda [p1],y
  sta warpl
  iny
  iny
  lda [p1],y
  sta ckx
  iny
  iny
  lda [p1],y
  sta cky
  lda #1
  sta ckon
  sta warpt
  lda #4
  sta state
  lda #SFXN::door
  jsr sfx
  plx
  rts

pshot:
  lda a_st,x
  beq @fly
  jsr sword_at
  dec a_t,x
  bne @hits
  stz a_kind,x
  rts
@fly:
  jsr add_x
  jsr add_y
  dec a_t,x
  beq @off
  lda a_x,x
  sec
  sbc camx
  clc
  adc #16
  cmp #272
  bcs @off
  lda a_y,x
  sec
  sbc camy
  clc
  adc #16
  cmp #240
  bcs @off
  lda a_x,x
  clc
  adc #8
  sta t0
  lda a_y,x
  clc
  adc #8
  sta t1
  jsr beh_at
  cmp #0
  beq @hits
  cmp #B_BREAK
  bne :+
  lda t0
  sta hitx
  lda t1
  sta hity
  jsr break_it
@off: stz a_kind,x
  rts
: jsr class
  and #5
  bne @off
@hits:
  txy
  ldx #EN0
@l: lda a_kind,x
  cmp #K_ENEMY
  bne @n
  lda a_inv,x
  beq :+
  lda a_st,y
  bne @n
: jsr overlap
  bcc @n
  lda a_inv,x
  bne @eat
  phy
  lda a_arg,y
  jsr enemy_hit
  ply
@eat:
  lda a_st,y
  bne @n
  lda #0
  sta a_kind,y
  tyx
  rts
@n: inx
  inx
  cpx #EN1
  bne @l
  tyx
  rts

enemy_hit:             ; A = damage, X = enemy
  sta t2
  lda a_hp,x
  sec
  sbc t2
  sta a_hp,x
  cpx bossx
  bne :+
  sta bosshp
  bpl @bh
  stz bosshp
@bh: inc hudd
: lda a_hp,x
  beq @dead
  bmi @dead
  lda #12
  cpx bossx
  bne :+
  lda #20
: sta a_inv,x
  lda #SFXN::hit
  jmp sfx
@dead:
  phx
  lda a_type,x
  tax
  lda f:EDEFS+10,x
  sta t3
  lda f:EDEFS+12,x
  sta t4
  lda f:EDEFS+22,x
  sta t5
  plx
  lda t3
  jsr add_score
  lda t5
  jsr add_xp
  lda a_x,x
  clc
  adc a_x0,x
  sta t0
  lda a_y,x
  clc
  adc a_y0,x
  sta t1
  phx
  jsr boom
  plx
  cpx bossx
  bne @nob
  stz bossx
  lda #8
  sta shake
  lda a_x,x            ; more clouds
  clc
  adc #16
  sta t0
  lda a_y,x
  clc
  adc #20
  sta t1
  jsr boom
  lda cfg+CFG::bosslife*2
  beq :+
  jsr level_clear
: lda lv+16
  ldy endt
  bne :+
  jsr music
: lda a_obj,x
  bmi @nob
  jsr flag_set
@nob:
  lda #SFXN::boom
  jsr sfx
  lda t4               ; leaves something: 1 + item, half of the times
  beq @x
  bmi @x
  dec
  sta t4
  jsr rand
  and #1
  beq @x
  phx
  lda a_x,x
  sta t5
  lda a_y,x
  sta t6
  jsr gone_ever
  ldx #EN0
  ldy #EN1
  jsr find_actor
  bcs :+
  lda #K_ITEM
  sta a_kind,x
  lda t4
  sta a_st,x
  clc
  adc #S_ITEM0
  jsr spr_set
  lda t5
  sta a_x,x
  lda t6
  sta a_y,x
: plx
  rts
@x: jmp gone_ever

add_xp:                ; experience: every level gives energy and strength
  ldy cfg+CFG::xpbase*2
  beq @x
  clc
  adc xp
  sta xp
  inc hudd
  cmp xpn
  bcc @x
  sbc xpn
  sta xp
  lda xpn
  lsr
  clc
  adc xpn
  sta xpn
  inc xpl
  lda emax
  cmp #10
  bcs :+
  inc emax
: lda emax
  sta energy
  lda xpl
  and #1
  bne :+
  inc atkp
: phx
  ldy #15              ; "you go up a level"
  jsr talk_open
  lda #$00FF
  sta giftn
  lda #SFXN::power
  jsr sfx
  plx
@x: rts

eshot:
  jsr add_x
  jsr add_y
  lda a_x,x
  sec
  sbc camx
  clc
  adc #16
  cmp #272
  bcs @off
  lda a_y,x
  sec
  sbc camy
  clc
  adc #16
  cmp #240
  bcs @off
  lda a_arg,x
  bne :+               ; goes through walls
  txa
  lsr
  eor frame
  and #1
  bne :+
  lda a_x,x
  clc
  adc #8
  sta t0
  lda a_y,x
  clc
  adc #8
  sta t1
  jsr beh_at
  jsr class
  cmp #1
  beq @off
: lda #0
  ldy #2
  jsr anim2
  ldy #0
  jsr overlap
  bcc @x
  lda #1
  jsr player_hurt
@off: stz a_kind,x
@x: rts

; ---------- enemies ----------
.segment "BSS"
e_move: .res 2
e_spd: .res 2
e_flag: .res 2
e_shoot: .res 2
e_int: .res 2
e_bs: .res 2
e_dmg: .res 2
e_amp: .res 2
.segment "CODE"
enemy:
  cpx bossx
  beq :+
  jsr far
  bcc :+
  jmp gone
: lda a_inv,x
  beq :+
  dec a_inv,x
: phx
  lda a_type,x
  tax
  lda f:EDEFS+2,x
  sta e_move
  lda f:EDEFS+4,x
  sta e_spd
  lda f:EDEFS+8,x
  sta e_dmg
  lda f:EDEFS+14,x
  sta e_shoot
  lda f:EDEFS+16,x
  sta e_int
  lda f:EDEFS+18,x
  sta e_bs
  lda f:EDEFS+20,x
  sta e_flag
  lda f:EDEFS+24,x
  sta e_amp
  plx
  cpx bossx            ; a boss at half of its energy gets angry
  bne :+
  lda e_flag
  and #8
  beq :+
  phx
  lda a_type,x
  tax
  lda f:EDEFS+6,x
  plx
  lsr
  cmp a_hp,x
  bcc :+
  lda e_spd
  lsr
  clc
  adc e_spd
  sta e_spd
  lsr e_int
: inc a_t,x
  lda deadt
  bne @mv
  lda endt
  bne @an
@mv:
  lda e_move
  asl
  tay
  lda mtab,y
  sta t0
  jsr @go
  lda a_kind,x
  bne :+
  rts
: jsr enemy_fire
@an:
  lda #0
  ldy #8
  jsr anim2
  cpx bossx            ; third drawing of a boss: attacking
  bne :+
  lda a_sh,x
  cmp #16
  bcs :+
  lda a_sp,x
  inc
  inc
  tay
  lda [spr],y
  cmp #3
  bcc :+
  lda #2
  sta a_fr,x
: ; touches the player
  lda deadt
  ora endt
  bne @x
  ldy #0
  jsr overlap
  bcc @x
  lda genre
  bne @hurt
  lda cfg+CFG::stomp*2
  beq @hurt
  lda e_flag
  and #1
  beq @hurt
  lda a_vy
  beq @hurt
  bmi @hurt
  lda a_y0,x           ; feet above the middle
  clc
  adc a_y1,x
  lsr
  clc
  adc a_y,x
  sta t0
  lda a_y
  clc
  adc a_y1
  sec
  sbc #4
  cmp t0
  bpl @hurt
  lda cfg+CFG::bounce*2
  ldy pad
  bpl :+
  clc
  adc #$0140
: eor #$FFFF
  inc
  sta a_vy
  stz a_gnd
  lda a_inv,x
  bne @x
  lda cfg+CFG::shotdmg*2
  jmp enemy_hit
@hurt:
  lda e_dmg
  beq @x
  phx
  jsr player_hurt
  plx
  lda genre
  cmp #1
  bne @x
  cpx bossx
  beq @x
  lda #1
  jmp enemy_hit
@x: rts
@go: jmp (t0)
mtab: .word m_still,m_walk,m_walk,m_wave,m_chase,m_hop,m_line,m_sine,m_enter,m_wander,m_chase2,m_guard,m_bossx,m_bossy,m_dive,m_still

towards:               ; looks at the player
  lda a_x
  cmp a_x,x
  bmi :+
  stz a_flip,x
  rts
: lda #1
  sta a_flip,x
  rts
speed_f:               ; speed to the side it looks at
  lda e_spd
  ldy a_flip,x
  beq :+
  eor #$FFFF
  inc
: sta a_vx,x
  rts
gravity:
  lda a_vy,x
  clc
  adc #$30
  cmp #$500
  bmi :+
  lda #$500
: sta a_vy,x
  jmp move_y
m_still:
  jsr towards
  lda genre
  bne @x
  lda e_flag
  and #2
  beq @x
  jmp gravity
@x: rts
m_walk:                ; walks; turns on walls, and on edges when it is careful
  jsr speed_f
  jsr move_x
  bcc :+
@turn:
  lda a_flip,x
  eor #1
  sta a_flip,x
: lda e_move
  cmp #1
  bne @g
  lda a_gnd,x
  beq @g
  lda a_slp,x
  bne @g
  lda a_x,x
  ldy a_flip,x
  bne :+
  clc
  adc a_x1,x
  bra :++
: clc
  adc a_x0,x
  dec
: sta t0
  lda a_y,x
  clc
  adc a_y1,x
  adc #4
  sta t1
  jsr beh_at
  jsr class
  cmp #0
  bne @g
  lda a_flip,x
  eor #1
  sta a_flip,x
@g: jsr gravity
  lda LV_h
  asl
  asl
  asl
  asl
  cmp a_y,x
  bpl :+
  jmp gone_ever
: rts
m_wave:                ; flies in a wave, turns on walls
  jsr speed_f
  jsr move_x
  bcc wave_y
  lda a_flip,x
  eor #1
  sta a_flip,x
wave_y:
  lda a_t,x
  asl
  and #$00FF
  asl
  tay
  lda sintab,y
  bmi :+
  ldy e_amp
  sty t1
  jsr mul16
  bra :++
: eor #$FFFF
  inc
  ldy e_amp
  sty t1
  jsr mul16
  eor #$FFFF
  inc
: clc
  adc a_scr,x
  sta a_y,x
  rts
m_sine:                ; the same, always straight (shoot'em up)
  jsr speed_f
  lda lv+8
  cmp #2
  beq :+
  jsr add_x
  bra wave_y
: lda a_x,x            ; from above, waving sideways
  lda e_spd
  sta a_vy,x
  jsr add_y
  lda a_t,x
  asl
  and #$00FF
  asl
  tay
  lda sintab,y
  sta a_vx,x
  jmp add_x
m_line:
  lda lv+8
  cmp #2
  beq :+
  jsr speed_f
  jmp add_x
: lda e_spd
  sta a_vy,x
  jmp add_y
m_dive:                ; straight, and looks for the height of the ship
  jsr m_line
  lda lv+8
  cmp #2
  beq :+
  lda a_y
  cmp a_y,x
  beq @x
  bmi @u
  lda #$0080
  bra @s
@u: lda #$FF80
@s: sta a_vy,x
  jmp add_y
: lda a_x
  cmp a_x,x
  beq @x
  bmi @l
  lda #$0080
  bra @t
@l: lda #$FF80
@t: sta a_vx,x
  jmp add_x
@x: rts
m_enter:               ; comes in, stays with the screen, leaves
  lda a_t,x
  cmp #60
  bcc m_line
  cmp #260
  bcs m_line
  lda lv+8             ; still on the screen while it scrolls
  cmp #2
  beq :+
  lda camx
  cmp scrx
  bcs @x
  lda lv+10
  sta a_vx,x
  jmp add_x
: lda camy
  beq @x
  lda lv+10
  eor #$FFFF
  inc
  sta a_vy,x
  jmp add_y
@x: rts
m_chase:               ; flies to the player
  jsr towards
  jsr speed_f
  jsr move_x
  lda a_y
  cmp a_y,x
  beq @x
  bmi :+
  lda e_spd
  bra @s
: lda e_spd
  eor #$FFFF
  inc
@s: sta a_vy,x
  jsr add_y
@x: rts
m_chase2:              ; walks to the player when it is near (from above)
  lda a_x
  sec
  sbc a_x,x
  clc
  adc #96
  cmp #192
  bcs m_wander
  lda a_y
  sec
  sbc a_y,x
  clc
  adc #96
  cmp #192
  bcs m_wander
  jsr towards
  jsr speed_f
  lda a_x
  sec
  sbc a_x,x
  clc
  adc #2
  cmp #5
  bcc :+
  jsr move_x
: lda a_y
  sec
  sbc a_y,x
  beq @x
  bmi :+
  lda e_spd
  bra @s
: lda e_spd
  eor #$FFFF
  inc
@s: sta a_vy,x
  jmp move_yt
@x: rts
m_wander:              ; walks around
  lda a_t,x
  and #63
  bne :+
  jsr rand
  and #7
  sta a_st,x
: lda a_st,x
  cmp #4
  bcs @x
  asl
  tay
  lda @dir,y
  sta t0
  jmp (t0)
@x: rts
@dir: .word @r,@l,@d,@u
@r: stz a_flip,x
  jsr speed_f
  jsr move_x
  bra @t
@l: lda #1
  sta a_flip,x
  jsr speed_f
  jsr move_x
  bra @t
@d: lda e_spd
  bra @v
@u: lda e_spd
  eor #$FFFF
  inc
@v: sta a_vy,x
  jsr move_yt
@t: bcc @x
  lda #63
  sta a_t,x
  rts
m_guard:               ; goes and comes sideways (from above)
  jsr speed_f
  jsr move_x
  bcs @t
  lda a_t,x
  cmp e_amp
  bcc @x
@t: stz a_t,x
  lda a_flip,x
  eor #1
  sta a_flip,x
@x: rts
move_yt:               ; up and down seen from above. Carry: hit something
  jsr add_y
  lda a_y,x
  ldy a_vy,x
  bmi :+
  clc
  adc a_y1,x
  dec
  bra :++
: clc
  adc a_y0,x
: sta t1
  lda a_x,x
  clc
  adc a_x0,x
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @h
  lda a_x,x
  clc
  adc a_x1,x
  dec
  sta t0
  jsr beh_at
  jsr class
  cmp #1
  beq @h
  clc
  rts
@h: lda a_vy,x
  bmi :+
  lda t1
  and #$FFF0
  sec
  sbc a_y1,x
  bra :++
: lda t1
  ora #$000F
  inc
  sec
  sbc a_y0,x
: sta a_y,x
  sec
  rts
m_hop:                 ; jumps to the player
  lda a_gnd,x
  beq @air
  jsr towards
  lda a_t,x
  cmp #50
  bcc @g
  stz a_t,x
  lda e_amp            ; height
  asl
  asl
  asl
  asl
  eor #$FFFF
  inc
  sec
  sbc #$0100
  sta a_vy,x
  stz a_gnd,x
@air:
  jsr speed_f
  jsr move_x
@g: jmp gravity
m_bossx:               ; boss: from side to side of the screen, on the floor or in the air
  lda a_flip,x
  bne :+
  lda a_x,x
  sec
  sbc camx
  cmp #180
  bmi @go
  bra @turn
: lda a_x,x
  sec
  sbc camx
  cmp #12
  bpl @go
@turn:
  lda a_flip,x
  eor #1
  sta a_flip,x
@go: jsr speed_f
  lda e_flag
  and #2
  bne :+
  jsr add_x
  jmp wave_y
: jsr move_x
  jmp gravity
m_bossy:               ; boss at one side: up and down (or left and right in vertical games)
  lda lv+8
  cmp #2
  beq @v
  lda a_x,x            ; comes in until it has room
  sec
  sbc camx
  cmp #176
  bmi :+
  lda #$FF00
  sta a_vx,x
  jsr add_x
: lda a_st,x
  bne @up
  lda e_spd
  sta a_vy,x
  jsr add_y
  lda a_y,x
  sec
  sbc camy
  cmp #150
  bmi @x
  inc a_st,x
@x: rts
@up: lda e_spd
  eor #$FFFF
  inc
  sta a_vy,x
  jsr add_y
  lda a_y,x
  sec
  sbc camy
  cmp #24
  bpl @x
  stz a_st,x
  rts
@v: lda a_y,x
  sec
  sbc camy
  cmp #24
  bpl :+
  lda #$0100
  sta a_vy,x
  jsr add_y
: lda a_st,x
  bne @l
  lda e_spd
  sta a_vx,x
  jsr add_x
  lda a_x,x
  sec
  sbc camx
  cmp #180
  bmi @x
  inc a_st,x
  rts
@l: lda e_spd
  eor #$FFFF
  inc
  sta a_vx,x
  jsr add_x
  lda a_x,x
  sec
  sbc camx
  cmp #12
  bpl @x
  stz a_st,x
  rts

; shots of the enemies: 1 straight, 2 aimed, 3 three aimed, 4 all around, 5 two up in an arc
enemy_fire:
  lda e_shoot
  beq @x
  lda a_x,x            ; only from the screen
  sec
  sbc camx
  cmp #248
  bcs @x
  lda a_y,x
  sec
  sbc camy
  cmp #216
  bcs @x
  dec a_sh,x
  beq :+
  bpl @x
: lda e_int
  sta a_sh,x
  lda e_shoot
  cmp #4
  beq @round
  cmp #1
  beq @straight
  jsr aim
  sta t8
  jsr fire_one
  lda e_shoot
  cmp #3
  bne @x
  lda t8
  clc
  adc #16
  jsr fire_one
  lda t8
  sec
  sbc #16
  jmp fire_one
@x: rts
@straight:
  lda genre
  cmp #1
  bne :+
  lda lv+8
  cmp #2
  bne :+
  lda #64
  bra @1
: lda a_flip,x
  beq @1
  lda #128
@1: jmp fire_one
@round:
  lda #8
  sta t8
@r: lda t8
  asl
  asl
  asl
  asl
  asl
  jsr fire_one
  dec t8
  bne @r
  rts

fire_one:              ; A = angle (0 right, 64 down). Keeps X
  and #$00FF
  sta t7
  phx
  lda a_x0,x
  clc
  adc a_x1,x
  lsr
  clc
  adc a_x,x
  sec
  sbc #8
  sta t5
  lda a_y0,x
  clc
  adc a_y1,x
  lsr
  clc
  adc a_y,x
  sec
  sbc #8
  sta t6
  ldx #EB0
  ldy #EB1
  jsr find_actor
  bcs @x
  lda #K_ESHOT
  sta a_kind,x
  lda #S_ESHOT
  jsr spr_set
  lda t5
  sta a_x,x
  lda t6
  sta a_y,x
  lda e_flag
  and #64
  sta a_arg,x
  lda t7
  clc
  adc #64
  jsr @comp
  sta a_vx,x
  lda t7
  jsr @comp
  sta a_vy,x
@x: plx
  rts
@comp:                 ; speed * sine
  and #$00FF
  asl
  tay
  lda sintab,y
  bmi :+
  lsr                  ; sine to 0-128 so that it fits
  sta t1
  lda e_bs
  asl
  jmp mul16
: eor #$FFFF
  inc
  lsr
  sta t1
  lda e_bs
  asl
  jsr mul16
  eor #$FFFF
  inc
  rts

aim:                   ; angle from X to the player, 0-255 in steps
  lda a_x
  sec
  sbc a_x,x
  sta t0
  lda a_y
  sec
  sbc a_y,x
  sta t1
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
.export atan

; ---------- counters on the screen ----------
hud_draw:
  stz hudd
  lda cfg+CFG::hudoff*2
  beq :+
  rts
: lda #$2000
  sta t0
  ldx #64+2            ; energy
  ldy #0
@h: cpy emax
  bcs @hd
  lda #$2404
  cpy energy
  bcc :+
  lda #$2005
: jsr txt_put
  iny
  bra @h
@hd:
  lda #$2006           ; lives
  ldx #64+26
  jsr txt_put
  ldx #64+30
  lda lives
  ldy #2
  jsr txt_num
  lda #$2C07           ; coins
  ldx #64+34
  jsr txt_put
  ldx #64+38
  lda coins
  ldy #2
  jsr txt_num
  lda genre
  cmp #2
  beq @adv
  ldx #64+60
  lda score
  ldy #4
  jsr txt_num
  ldx #64+52
  lda scoreh
  ldy #2
  jsr txt_num
  bra @boss
@adv:
  lda #$2C08           ; keys
  ldx #64+44
  jsr txt_put
  ldx #64+46
  lda keys
  ldy #1
  jsr txt_num
  lda cfg+CFG::xpbase*2
  beq @boss
  lda #$2009           ; level of the hero
  ldx #64+52
  jsr txt_put
  ldx #64+56
  lda xpl
  inc
  ldy #2
  jsr txt_num
@boss:
  lda bossx
  bne :+
  ldx #26*64           ; no boss: clears its bar
  lda f:TXTB+26*64+10
  beq @x
  jmp row_clear
: tax
  lda a_type,x
  tax
  lda f:EDEFS+6,x      ; bar of 16
  sta t4
  lda #16
  sta t5
  ldx #26*64+16
  stz t6
@b: lda t6             ; piece n is lit when n * full < energy * 16
  clc
  adc t4
  sta t6
  lda bosshp
  asl
  asl
  asl
  asl
  cmp t6
  lda #$2C0B
  bcs :+
  lda #$200C
  ldy t6
: jsr txt_put
  dec t5
  bne @b
  lda #$200A
  ldx #26*64+10
  jsr txt_put
@x: rts
