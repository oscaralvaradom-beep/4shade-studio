; SFCreator engine: pinball. The ball is a point that moves over a map already grown by its radius:
; every pixel of the table says how deep it is inside something, which way is out and what it is made of.
.include "defs.inc"
.export viewtab : absolute
viewtab = 0
.export save_ok

.enum PG                ; words of the header, from G on
  grav
  vmax
  ewall
  erub
  ksling
  kbump
  flpow
  eflip
  launch
  balls
  saver
  tilt
  extra
  ptbump
  ptsling
  boost
  arest
  aup
  aspeed
  flen
  radpt
  ballox
  balloy
  flox
  floy
  ptgroup
  ptjack
  rtip
  start
  deep                  ; from this depth on the centre of the ball is inside the wall
  friction
  hudpt                 ; what the scoreboard shows: kind, position, letters, number
  barch                 ; what is behind it: solid or nothing
  msgat                 ; letters of the messages
  gpos                  ; strength bar: 0 none, 1 across, 2 standing at the right, 3 at the left
  gfull
  gempty
  pan                   ; shows the whole table at the start
  demolen               ; frames of the demonstration
  sflip                 ; sounds: flippers, launch, bumper walls
  slaunch
  sbump
  rectxt                ; the record on the title: its word and its last digit (0 = hidden)
  recnum
  msgrow                ; start of the row of the messages, and of the text of the demonstration
  demorow
  bonpl                 ; bonus: points for it, low and high, 0 = never by points
  bonph
  bonrep                ; every so many points, not only once
  bonwh                 ; which one, 0 = one after another
  nbon
  bonroad               ; those of the third engine, one bit for each
  demoat                ; letters of the text of the demonstration
  tiltt                 ; frames that the flippers stay locked after a foul, $FFFF = until the ball is lost
.endenum

NB = 3*2
DECOS = 32              ; ornaments in a table
VIDS = 4                ; video screens in a table (a power of 2)
VSW = 11                ; words of each one
S_BALL = 0
S_FLIPL = 1
S_FLIPR = 2
S_SPARK = 3

.segment "BSS"
b_on: .res NB           ; 0 no, 1 rolling, 2 waiting at the plunger, 3 in a hole
b_x: .res NB
b_xf: .res NB
b_y: .res NB
b_yf: .res NB
b_vx: .res NB
b_vy: .res NB
b_t: .res NB
b_h: .res NB            ; the hole it is in, or the last sensor it touched
b_cool: .res NB
b_sx: .res NB           ; to know if it is trapped
b_sy: .res NB
b_sn: .res NB
b_id: .res NB
b_lx: .res NB
b_ly: .res NB           ; the last place where it was outside of everything solid
b_lxf: .res NB
b_lyf: .res NB
b_pf: .res NB           ; at the end of the last step it touched nothing
b_dp: .res NB           ; steps in a row inside something solid
b_fl: .res NB           ; it lies on a raised flipper
tb_h: .res 2            ; copy of the table's record
tb_sx: .res 2
tb_sy: .res 2
tb_nf: .res 2
tb_pf: .res 2
tb_np: .res 2
tb_pp: .res 2
tb_nm: .res 2
tb_pm: .res 2
tb_cm: .res 2
tb_cb: .res 2
tb_la: .res 2           ; strength of the plunger: enough to leave the lane of this table
tb_r: .res 10
f_x: .res 16
f_y: .res 16
f_s: .res 16
f_th: .res 4            ; angle of the left and right ones
f_mv: .res 4            ; 1 going up, 0 still or going down
f_up: .res 4            ; frames it has been up
q_x: .res 64
q_y: .res 64
q_ty: .res 64
q_gr: .res 64
q_rw: .res 64
q_pa: .res 64
q_pt: .res 64
q_sp: .res 64
q_sn: .res 64
q_lit: .res 64
q_an: .res 64
m_x: .res 16
m_y: .res 16
m_d: .res 16
m_t: .res 16
scl: .res 2
sch: .res 2
hil: .res 2
hih: .res 2
mult: .res 2
balls: .res 2
saver: .res 2
savef: .res 2
tiltv: .res 2
tilted: .res 2
charge: .res 2
table: .res 2
cmy: .res 2             ; camera, may be -16
rlo: .res 2
hudd: .res 2
msgt: .res 2
nextt: .res 2
exnext: .res 2
bi: .res 2
ang: .res 2
dep: .res 2
mat: .res 2
el: .res 2
kick: .res 2
vsurf: .res 2
under: .res 2           ; 1 = look at what is behind the targets
fhit: .res 2            ; a flipper pushed it in this step
dx: .res 2
dy: .res 2
al: .res 2
pe: .res 2
ua: .res 2
sub: .res 2
fi: .res 2
rewd: .res 2
drained: .res 2
ltot: .res 2
hp: .res 2
hpos: .res 2
hpar: .res 2
panv: .res 2
pan0: .res 2
pant: .res 2
glast: .res 2           ; strength already drawn
ptop: .res 2
noch: .res 2            ; the button that skipped the tour does not load the plunger
demot: .res 2
saved: .res 2           ; this ball was already saved once
sndn: .res 2
mvsn: .res 2
fell: .res 2
xgot: .res 2            ; this ball already won another one
xtot: .res 2            ; the ones won in this game
inlane: .res 2          ; launched and still over the plunger
demon: .res 2
v_rec: .res 2           ; a video screen of the table: its record, 0 = there is none. From here to v_ask, the one that is being looked at
v_on: .res 2
v_f: .res 2             ; image that is in video memory
v_t: .res 2             ; frames until the next one
v_dur: .res 2           ; frames until it goes off, 0 = never
v_pl: .res 2            ; points that turn it on, 0 = none
v_ph: .res 2
v_buf: .res 2           ; which of the two copies is seen
v_ld: .res 2            ; blocks of the next image already sent, $FFFF = none on its way
v_nf: .res 2
v_ask: .res 2           ; a piece asked for it
vs: .res VIDS*32        ; all of them, in the same order
v_k: .res 2             ; which one, x 32
v_c: .res 2
v_nx: .res 2
v_rr: .res 2            ; the one that goes first in this frame
v_bud: .res 2           ; blocks that can still be sent in this frame
d_n: .res 2             ; ornaments of the table: how many, x 2, and their records
d_p: .res 2
d_fr: .res 2            ; some of them go in front of everything
d_w: .res 2             ; which ones are being drawn
d_t: .res DECOS*2       ; frames of screen until the next image
d_f: .res DECOS*2       ; image
dpad: .res 2
ai_t: .res 4
bonp: .res 2            ; bonus that waits, 1 is the first one
bonr: .res 2            ; the next one, if they take turns
bonl: .res 2            ; points for the next one
bonh: .res 2
.export b_on,b_x,b_y,b_vx,b_vy,b_xf,b_yf,scl,sch,balls,f_th,cmy,b_sn,b_id,mult,table,b_h,q_lit

.segment "CODE"
; ---------- arithmetic on the position ----------
addxv:                  ; A = 1/256 of pixel, signed
  pha
  xba
  and #$FF00
  clc
  adc b_xf,x
  sta b_xf,x
  pla
  php
  xba
  and #$00FF
  bit #$0080
  beq :+
  ora #$FF00
: plp
  adc b_x,x
  sta b_x,x
  rts
addyv:
  pha
  xba
  and #$FF00
  clc
  adc b_yf,x
  sta b_yf,x
  pla
  php
  xba
  and #$00FF
  bit #$0080
  beq :+
  ora #$FF00
: plp
  adc b_y,x
  sta b_y,x
  rts
.macro ASR
  cmp #$8000
  ror
.endmacro

; what there is at the centre of ball X: Z set = nothing. Leaves ang, dep, mat
look:
  lda b_x,x
  bpl :+
  lda #0
: cmp #256
  bcc :+
  lda #255
: sta t0
  lda b_y,x
  bpl :+
  lda #0
: cmp tb_h
  bcc :+
  lda #0
  rts
: sta t1
  and #$FFF8
  asl
  asl
  sta t2
  lda t0
  lsr
  lsr
  lsr
  ora t2
  asl
  adc tb_cm
  tay
  lda lv+LV::datbk*2
  sta p0+2
  stz p0
  lda [p0],y
  bne :+
  rts
: dec
  clc
  adc under             ; the square that follows one with targets is the same without them
  pha
  xba
  and #$00FF
  clc
  adc tb_cb
  sta p0+2
  pla
  and #$00FF
  xba
  lsr                   ; *128
  ora #$8000
  sta t2
  lda t1
  and #7
  asl
  asl
  asl
  sta t1
  lda t0
  and #7
  ora t1
  asl
  ora t2
  tay
  lda [p0],y
  bne :+
  rts
: pha
  and #$00FF
  sta ang
  pla
  xba
  pha
  and #$000F
  sta dep
  pla
  lsr
  lsr
  lsr
  lsr
  and #$000F
  sta mat
  rts

; bounce of ball X on a surface that pushes towards ang.
; el = elasticity (0-255), kick = extra speed, vsurf = speed of the surface. Carry set if it was coming in
bounce:
  lda ang
  clc
  adc #64
  and #$00FF
  tay
  lda b_vx,x
  jsr smul
  sta t4
  ldy ang
  lda b_vy,x
  jsr smul
  clc
  adc t4
  sec
  sbc vsurf
  bmi @in
  lda kick
  bne @k0
  clc
  rts
@k0: stz t4
  bra @add
@in:
  eor #$FFFF
  inc
  sta t4
  cmp #96               ; slow: it rolls instead of bouncing
  bcc @add
  ldy el
  jsr mulu
  lsr
  clc
  adc t4
  sta t4
@add:
  lda t4
  clc
  adc kick
  sta t4
  lda ang
  clc
  adc #64
  and #$00FF
  tay
  lda t4
  jsr smul
  clc
  adc b_vx,x
  sta b_vx,x
  ldy ang
  lda t4
  jsr smul
  clc
  adc b_vy,x
  sta b_vy,x
  jsr clampv
  sec
  rts
clampv:
  lda b_vx,x
  jsr @c
  sta b_vx,x
  lda b_vy,x
  jsr @c
  sta b_vy,x
  rts
@c: bmi @n
  cmp cfg+G+PG::vmax*2
  bcc @x
  lda cfg+G+PG::vmax*2
@x: rts
@n: eor #$FFFF
  inc
  cmp cfg+G+PG::vmax*2
  bcc :+
  lda cfg+G+PG::vmax*2
: eor #$FFFF
  inc
  rts
push:                   ; out of the surface: A = 1/256 of pixel towards ang
  pha
  sta t4
  lda ang
  clc
  adc #64
  and #$00FF
  tay
  pla
  jsr smul
  jsr addxv
  ldy ang
  lda t4
  jsr smul
  jmp addyv

; ---------- one small step of ball X: a quarter of a frame ----------
step:
  lda cfg+G+PG::grav*2
  clc
  adc b_vy,x
  sta b_vy,x
  lda b_vx,x
  ASR
  ASR
  jsr addxv
  lda b_vy,x
  bmi :+                ; a long fall must not go over the limit either
  cmp cfg+G+PG::vmax*2
  bcc :+
  lda cfg+G+PG::vmax*2
  sta b_vy,x
: ASR
  ASR
  jsr addyv
  stz fhit
  jsr flippers
  stz under
  jsr look
  beq @free
  lda mat
  cmp #6
  bne @m
  lda #2                ; a target: when it is down, what counts is what it has behind
  jsr nearest
  bcs @m
  lda q_lit,y
  beq @m
  inc under
  jsr look
  stz under
  beq @free
@m: lda mat
  cmp #7
  bcc @solid
  cmp #12
  bcs @solid
  jsr keep              ; a gate or an accelerator
  bra @act
@free:
  lda #1
  sta b_pf,x
  stz b_dp,x
  jmp keep
@solid:
  lda dep
  cmp cfg+G+PG::deep*2
  bcs @in               ; the centre is inside
  ldy b_pf,x            ; or it comes out of the other side of something thin:
  beq @ok               ; it touched nothing before, and it is already going away
  cmp #2
  bcc @ok
  ldy fhit
  bne @ok
  jsr vdot
  bmi @ok
  cmp #64
  bcc @ok
@in:
  lda b_dp,x            ; (if it cannot be helped the wall pushes it out)
  cmp #8
  bcs @act
  inc b_dp,x
  lda b_lx,x            ; back to where it was, on its side
  sta b_x,x
  lda b_lxf,x
  sta b_xf,x
  lda b_ly,x
  sta b_y,x
  lda b_lyf,x
  sta b_yf,x
  stz dep
  stz b_pf,x
  jsr vdot
  bmi @act
  lda b_vx,x
  eor #$FFFF
  inc
  sta b_vx,x
  lda b_vy,x
  eor #$FFFF
  inc
  sta b_vy,x
  rts
@ok:
  jsr keep
  stz b_dp,x
@act:
  stz b_pf,x
  lda mat
  asl
  tay
  lda mtab,y
  sta t9
  stz kick
  stz vsurf
  lda cfg+G+PG::ewall*2
  sta el
  jmp (t9)
keep:                   ; a good place to go back to
  lda b_x,x
  sta b_lx,x
  lda b_xf,x
  sta b_lxf,x
  lda b_y,x
  sta b_ly,x
  lda b_yf,x
  sta b_lyf,x
  rts
vdot:                   ; speed of ball X towards ang
  lda ang
  clc
  adc #64
  and #$00FF
  tay
  lda b_vx,x
  jsr smul
  sta t4
  ldy ang
  lda b_vy,x
  jsr smul
  clc
  adc t4
  rts
mtab: .word m_none,m_wall,m_rub,m_sling,m_bump,m_dead,m_target,m_gate,m_up,m_left,m_right,m_down,m_bumpw,m_none,m_none,m_none
m_none: rts
m_dead: stz el
m_wall:
  jsr bounce
m_push:
  lda dep               ; the centre goes to the edge, half a pixel in
  beq m_none            ; (it is already back in its place)
  xba
  sec
  sbc #$0080
  jmp push
m_rub:
  lda cfg+G+PG::erub*2
  sta el
  bra m_wall
m_sling:
  lda b_cool,x
  bne m_wall
  lda cfg+G+PG::ksling*2
  sta kick
  jsr bounce
  lda #8
  sta b_cool,x
  lda cfg+G+PG::ptsling*2
  jsr award
  lda #10
  jsr sfxx
  bra m_push
m_bumpw:                ; a bumper drawn as a wall
  lda b_cool,x
  bne m_wall
  lda cfg+G+PG::kbump*2
  sta kick
  jsr bounce
  bra bump2
m_bump:
  lda cfg+G+PG::kbump*2
  sta kick
  jsr bounce
  lda b_cool,x
  bne m_push
  lda #1
  jsr nearest           ; which one?
  bcs bump2
  lda #10
  sta q_an,y
  lda q_sn,y
  sta sndn
  lda q_pt,y
  bra bump3
bump2: lda cfg+G+PG::sbump*2
  sta sndn
  lda cfg+G+PG::ptbump*2
bump3:
  jsr award
  lda #6
  sta b_cool,x
  lda #2
  sta flash
  lda sndn
  jsr sfxx
  jmp m_push
m_target:
  lda #2
  jsr nearest
  jcs m_wall
  phy
  jsr bounce
  jsr m_push
  ply
  lda #1
  sta q_lit,y
  lda #16
  sta q_an,y
  lda q_pt,y
  phy
  jsr award
  lda q_sn,y
  jsr sfxx
  ply
  jmp group
m_gate:                 ; only stops what comes against it
  jsr vdot
  bmi :+
  cmp #128
  jcs m_none
: jmp m_wall
m_up: lda b_vy,x
  sec
  sbc cfg+G+PG::boost*2
  sta b_vy,x
  jmp clampv
m_down: lda b_vy,x
  clc
  adc cfg+G+PG::boost*2
  sta b_vy,x
  jmp clampv
m_left: lda b_vx,x
  sec
  sbc cfg+G+PG::boost*2
  sta b_vx,x
  jmp clampv
m_right: lda b_vx,x
  clc
  adc cfg+G+PG::boost*2
  sta b_vx,x
  jmp clampv

sfxx:                   ; keeps X
  phx
  jsr sfx
  plx
  rts

nearest:                ; piece of type A nearest to ball X, in Y. Carry set: none
  sta t0
  lda #60
  sta t1
  lda #$FFFF
  sta t2
  ldy #0
@l: cpy tb_np
  bcs @e
  lda q_ty,y
  cmp t0
  bne @n
  lda b_x,x
  sec
  sbc q_x,y
  bpl :+
  eor #$FFFF
  inc
: sta t3
  lda b_y,x
  sec
  sbc q_y,y
  bpl :+
  eor #$FFFF
  inc
: clc
  adc t3
  cmp t1
  bcs @n
  sta t1
  sty t2
@n: iny
  iny
  bra @l
@e: ldy t2
  bmi :+
  clc
  rts
: sec
  rts

; ---------- flippers: a bar that turns, thinner at the end, with round ends ----------
flippers:
  ldy #0
@l: cpy tb_nf
  bcc :+
  rts
: lda b_x,x
  sec
  sbc f_x,y
  sta dx
  clc
  adc #60
  cmp #120
  bcs @n
  lda b_y,x
  sec
  sbc f_y,y
  sta dy
  clc
  adc #60
  cmp #120
  bcs @n
  phy
  jsr one_flip
  ply
@n: iny
  iny
  bra @l
one_flip:
  lda f_s,y             ; 0 left, 2 right
  sta fi
  lda b_xf,x            ; distances in 1/16 of pixel
  xba
  and #$00FF
  lsr
  lsr
  lsr
  lsr
  sta t0
  lda dx
  asl
  asl
  asl
  asl
  ora t0
  sta dx
  lda b_yf,x
  xba
  and #$00FF
  lsr
  lsr
  lsr
  lsr
  sta t0
  lda dy
  asl
  asl
  asl
  asl
  ora t0
  sta dy
  ldy fi
  lda f_th,y
  cpy #0
  beq :+
  eor #$FFFF
  sec
  adc #128
: and #$00FF
  sta ua                ; the way it points
  jsr along
  sta al
  lda fi
  bne :+
  lda ua
  sec
  sbc #64
  bra :++
: lda ua
  clc
  adc #64
: and #$00FF
  sta ang               ; up from it
  jsr along
  sta pe
  stz vsurf
  lda al
  bmi @base
  cmp cfg+G+PG::flen*2
  bcs @tip
  lsr                   ; along the bar
  lsr
  lsr
  and #$FFFE
  clc
  adc cfg+G+PG::radpt*2
  phx
  tax
  lda f:HBK+$0000,x
  plx
  sta t5
  lda pe
  bmi @under
  cmp t5
  bcc :+
  rts
: lda t5
  sec
  sbc pe
  sta dep
  ldy fi
  lda f_mv,y
  jeq @go
  lda al                ; a moving bar throws the ball: faster near the end
  ldy cfg+G+PG::flpow*2
  jsr mulu
  asl
  asl
  sta vsurf
  jmp @go
@under:
  eor #$FFFF
  inc
  cmp t5
  bcc :+
@no: rts
: eor #$FFFF
  sec
  adc t5
  sta dep
  lda ang
  eor #$0080
  sta ang
  bra @go
@base:                  ; round end at the axis
  sta t0
  phx
  ldx cfg+G+PG::radpt*2
  lda f:HBK+$0000,x
  plx
  sta t5
  bra @cap
@tip:
  sec
  sbc cfg+G+PG::flen*2
  sta t0
  lda cfg+G+PG::rtip*2
  sta t5
@cap:                   ; t0, pe from the centre of the round end; t5 radius
  lda pe
  sta t1
  jsr dist
  cmp t5
  bcs @no
  sta t6
  lda t5
  sec
  sbc t6
  sta dep
  lda fi                ; to the angle of the table
  beq :+
  lda t1
  bra :++
: lda t1
  eor #$FFFF
  inc
: sta t1
  phx
  jsr atan
  plx
  clc
  adc ua
  and #$00FF
  sta ang
  ldy fi
  lda f_mv,y
  beq @go
  lda ang               ; the end throws too, when it hits from above
  cmp #128
  bcc @go
  lda cfg+G+PG::flen*2
  ldy cfg+G+PG::flpow*2
  jsr mulu
  asl
  asl
  sta vsurf
@go:
  inc fhit
  lda f_up
  ldy fi
  beq :+
  lda f_up+2
: cmp #20
  bcc :+
  inc b_fl,x
: stz kick
  stz b_id,x
  lda cfg+G+PG::eflip*2
  sta el
  jsr bounce
  lda dep
  asl
  asl
  asl
  asl
  jmp push
along:                  ; dx,dy in the direction A
  pha
  clc
  adc #64
  and #$00FF
  tay
  lda dx
  jsr smul
  sta t4
  ply
  lda dy
  jsr smul
  clc
  adc t4
  rts
dist:                   ; about the length of t0,t1
  lda t0
  bpl :+
  eor #$FFFF
  inc
: sta t2
  lda t1
  bpl :+
  eor #$FFFF
  inc
: sta t3
  cmp t2
  bcs :+
  ldy t2                ; t3 = the big one
  sta t2
  sty t3
: lda t2                ; max(big, 7/8 big + 1/2 small)
  lsr
  sta t2
  lda t3
  lsr
  lsr
  lsr
  eor #$FFFF
  sec
  adc t3
  clc
  adc t2
  cmp t3
  bcs :+
  lda t3
: rts

; ---------- points ----------
award:                  ; A = tens of points, times the multiplier
  phx
  ldx mult
@m: pha
  clc
  adc scl
@c: cmp #10000
  bcc :+
  sbc #10000
  inc sch
  bra @c
: sta scl
  pla
  dex
  bne @m
  plx
  lda hudd
  ora #1
  sta hudd
  rts

; reward A: 1 multiplier, 2 extra ball, 3 multiball, 4 ball saver, 5 jackpot, 6 next table
reward:
  phx
  phy
  asl
  tay
  lda @t,y
  sta t9
  jmp (t9)
@t: .word @x,@mu,@ex,@mb,@sv,@jk,@nt,@bo,@bo,@bo,@bo,@bo,@bo,@bo,@bo,@bo,@vi,@vi,@vi,@vi,@va
@vi: tya                ; 16 to 19 a video screen, 20 all of them
  sec
  sbc #32
  asl
  asl
  asl
  asl
  tax
  inc vs+(v_ask-v_rec),x
  jmp @x
@va:
.repeat VIDS, i
  inc vs+i*32+(v_ask-v_rec)
.endrepeat
  jmp @x
@bo: tya                ; 7 the next bonus, from 8 on a certain one
  lsr
  sec
  sbc #7
  jsr bon_ask
  jmp @x
@mu: lda mult
  cmp #9
  bcs :+
  inc mult
: lda #22
  bra @say
@ex: jsr extra
  bra @x
@mb: ldx #0             ; the other balls come out of the plunger one by one
: lda b_on,x
  bne :+
  jsr place
  lda tb_la
  jsr rnd_launch
: inx
  inx
  cpx #NB
  bne :--
  lda cfg+G+PG::saver*2  ; only for those who want balls saved
  beq :+
  lda saver
  cmp #10
  bcs :+
  lda #10
  sta saver
: lda #20
  bra @say
@sv: lda saved          ; each ball is saved once at most
  beq :+
  lda cfg+G+PG::ptgroup*2
  jsr award
  bra @x
: lda #20
  clc
  adc cfg+G+PG::saver*2
  sta saver
  lda #27
  bra @say
@jk: lda cfg+G+PG::ptjack*2
  jsr award
  lda #21
  bra @say
@nt: lda table
  inc
  cmp cfg+CFG::nlev*2
  bcc :+
  lda #0
: inc
  sta nextt
  lda #24
@say: jsr message
  lda #14
  jsr sfxx
  lda #15
  sta flash
@x: ply
  plx
  rts
extra:                  ; one for each ball played, or the game would never end
  lda xgot
  bne :+
  lda xtot              ; and no more in a game than the balls it starts with
  cmp cfg+G+PG::balls*2
  bcc :++
: lda cfg+G+PG::ptgroup*2
  jsr award
  lda #14
  jmp sfxx
: inc xgot
  inc xtot
  lda balls
  cmp #9
  bcs :+
  inc balls
: lda #3
  sta hudd
  lda #19
  jsr message
  lda #14
  jmp sfxx
rnd_launch:             ; full strength, a bit different each time
  sta t0
  phx
  jsr rand
  plx
  and #$007F
  eor #$FFFF
  sec
  adc t0
  eor #$FFFF
  inc
  sta b_vy,x
  lda #1
  sta b_on,x
  rts

group:                  ; piece Y was lit: are all of its group?
  phx
  lda q_gr,y
  sta t0
  lda q_ty,y
  sta t1
  lda q_rw,y
  sta rewd
  ldx #0
@a: cpx tb_np
  bcs @all
  lda q_gr,x
  cmp t0
  bne :+
  lda q_ty,x
  cmp t1
  bne :+
  lda q_lit,x
  beq @no
: inx
  inx
  bra @a
@all:
  ldx #0
@b: cpx tb_np
  bcs @done
  lda q_gr,x
  cmp t0
  bne :+
  lda q_ty,x
  cmp t1
  bne :+
  stz q_lit,x
  lda #40
  sta q_an,x
: inx
  inx
  bra @b
@done:
  plx
  lda cfg+G+PG::ptgroup*2
  jsr award
  lda rewd
  bne :+
  lda #15
  jmp sfxx
: jmp reward
@no: plx
  rts

; ---------- things the ball only touches: lanes, spinners, holes ----------
sensors:                ; ball X
  ldy #0
@l: cpy tb_np
  bcs @e
  lda q_ty,y
  cmp #3
  bcc @n
  lda b_x,x
  sec
  sbc q_x,y
  clc
  adc #9
  cmp #19
  bcs @far
  lda b_y,x
  sec
  sbc q_y,y
  clc
  adc #9
  cmp #19
  bcs @far
  tya                   ; still on the same one
  inc
  cmp b_h,x
  beq @e
  sta b_h,x
  lda q_ty,y
  cmp #4
  beq @hole
  cmp #5
  beq @spin
  lda q_lit,y           ; a lane
  bne @e
  lda #1
  sta q_lit,y
  lda q_pt,y
  jsr award
  lda q_sn,y
  jsr sfxx
  jmp group
@spin:
  lda #30
  sta q_an,y
  lda q_pt,y
  jsr award
  lda q_sn,y
  jmp sfxx
@far:
  tya
  inc
  cmp b_h,x
  bne @n
  stz b_h,x
@n: iny
  iny
  bra @l
@e: rts
@hole:
  lda q_x,y
  sta b_x,x
  lda q_y,y
  sta b_y,x
  stz b_vx,x
  stz b_vy,x
  lda #3
  sta b_on,x
  lda #50
  sta b_t,x
  sta q_an,y
  lda q_pt,y
  jsr award
  lda q_sn,y
  jsr sfxx
  lda q_rw,y
  beq @e
  jmp reward

; ---------- moving targets ----------
movers:
  ldx #0
@l: cpx tb_nm
  bcc :+
  rts
: phx
  txa
  asl
  asl
  asl
  clc
  adc tb_pm
  tay                   ; record of 16 bytes in the data of the table
  lda lv+LV::datbk*2
  sta p0+2
  stz p0
  iny
  iny
  iny
  iny
  lda [p0],y            ; how far it goes
  sta t5
  iny
  iny
  lda [p0],y
  sta t6                ; speed, 1/256
  iny
  iny
  iny
  iny
  lda [p0],y
  sta t7                ; points
  iny
  iny
  lda [p0],y
  sta t8                ; 1 = up and down
  iny
  iny
  lda [p0],y
  sta mvsn
  dey
  dey
  lda m_t,x
  beq :+
  dec m_t,x
  jmp @n
: lda m_d,x             ; m_d: position, bit 15 = coming back
  bmi @bk
  clc
  adc t6
  sta m_d,x
  xba
  and #$007F
  cmp t5
  bcc @pos
  lda m_d,x
  ora #$8000
  sta m_d,x
  bra @pos
@bk: sec
  sbc t6
  bmi :+
  lda #0
: sta m_d,x
@pos:
  tya
  sec
  sbc #12
  tay
  lda [p0],y
  sta m_x,x
  iny
  iny
  lda [p0],y
  sta m_y,x
  lda m_d,x
  and #$7F00
  xba
  ldy t8
  bne :+
  adc m_x,x
  sta m_x,x
  bra @hit
: clc
  adc m_y,x
  sta m_y,x
@hit:
  txy
  ldx #0
@b: lda b_on,x
  cmp #1
  bne @nb
  lda b_x,x
  sec
  sbc m_x,y
  sbc #8
  sta t0
  clc
  adc #15
  cmp #31
  bcs @nb
  lda b_y,x
  sec
  sbc m_y,y
  sbc #8
  sta t1
  clc
  adc #15
  cmp #31
  bcs @nb
  phy
  phx
  jsr atan
  plx
  sta ang
  stz vsurf
  lda #200
  sta kick
  sta el
  jsr bounce
  ply
  lda #150
  sta m_t,y
  lda t7
  phy
  jsr award
  lda mvsn
  jsr sfxx
  ply
  bra @n
@nb: inx
  inx
  cpx #NB
  bne @b
@n: plx
  inx
  inx
  jmp @l

; ---------- texts and counters ----------
demo2:                  ; Z clear: the demonstration writes in the second row, so nobody else does
  lda demo
  beq :+
  lda cfg+G+PG::demorow*2
  cmp #128
  bcs @n
  lda #1
: rts
@n: lda #0
  rts
message:                ; A = text, for two seconds
  pha
  lda cfg+G+PG::msgrow*2
  cmp #64
  bne :+
  jsr demo2
  beq :+
  pla
  rts
: pla
  phx
  phy
  pha
  ldx cfg+G+PG::msgrow*2
  jsr bar
  ldx cfg+G+PG::msgrow*2
  ply
  lda cfg+G+PG::msgat*2
  sta t0
  jsr txt_str
  lda #110
  sta msgt
  lda #$FFFF
  sta glast
  ply
  plx
  rts
bar:                    ; X = row: solid strip
  ldy #32
: lda cfg+G+PG::barch*2
  phy
  jsr txt_put
  ply
  dey
  bne :-
  rts
hud:                    ; writes the scoreboard again if something changed
  lda hudd
  bne :+
  rts
: stz hudd
  phx
  phy
  lda cfg+G+PG::hudpt*2
  sta hp
@l: ldx hp
  lda f:HBK+$0000,x
  beq @e
  asl
  tay
  lda f:HBK+$0002,x
  sta hpos
  lda f:HBK+$0004,x
  sta t0
  lda f:HBK+$0006,x
  sta hpar
  txa
  clc
  adc #8
  sta hp
  lda hpos
  cmp #64
  bcc :+
  lda msgt              ; the second row is busy with a message, or with the bar
  beq :+
  lda cfg+G+PG::msgrow*2
  cmp #64
  beq @l
  lda cfg+G+PG::gpos*2
  cmp #1
  beq @l
: tyx
  jsr (hudt-2,x)
  bra @l
@e: ply
  plx
  rts
hudt: .word h_chr,h_balls,h_mult,h_pts,h_rec,h_txt,h_icons,h_name
h_chr:
  lda t0
  ldx hpos
  jmp txt_put
h_balls:
  lda balls
h_dig:
  ldx hpos
  ldy #1
  jmp txt_num
h_mult:
  lda mult
  bra h_dig
h_rec:
  lda hih
  ldy hil
  bra h_nine
h_pts:
  lda sch
  ldy scl
h_nine:                 ; nine figures: A, Y and a zero
  phy
  pha
  lda hpos
  clc
  adc #6
  tax
  pla
  ldy #4
  jsr txt_num
  lda hpos
  clc
  adc #14
  tax
  pla
  ldy #4
  jsr txt_num
  lda hpos
  clc
  adc #16
  tax
  lda #0
  ldy #1
  jmp txt_num
h_name:
  lda hpar
  clc
  adc table
  bra :+
h_txt:
  lda hpar
: tay
  ldx hpos
  jmp txt_str
h_icons:                ; a drawing for each ball left
  ldx hpos
  ldy #0
: lda cfg+G+PG::barch*2
  cpy balls
  bcs :+
  lda t0
: jsr txt_put
  iny
  cpy hpar
  bcc :--
  rts
info:                   ; the second row and the place of the bar, after a message
  stz msgt
  lda #$FFFF
  sta glast
  ldx cfg+G+PG::msgrow*2
  cpx #64
  beq :+
  jsr row_clear
: ldx #64
  jsr bar
  lda cfg+G+PG::gpos*2
  cmp #2
  bcc :+
  lda #0
  sta t5
  sta t6
  jsr gstand
: lda #1
  sta hudd
  jmp hud
gauge:
  lda cfg+G+PG::gpos*2
  cmp #1
  bne :+
  jsr demo2
  beq :+
  rts
:
  lda #20
  sta msgt
  lda charge            ; only when it changes: the text goes to the screen by quarters
  lsr
  ldy cfg+G+PG::gpos*2
  cpy #2
  bcc :+
  lsr
: cmp glast
  beq @x
  sta glast
  lda cfg+G+PG::gfull*2
  sta t5
  lda cfg+G+PG::gempty*2
  sta t6
  lda cfg+G+PG::gpos*2
  beq @x
  cmp #2
  bcs gstand
  ldx #64+2
  ldy #0
@l: tya
  asl
  cmp charge
  lda t5
  bcc :+
  lda t6
: jsr txt_put
  iny
  cpy #30
  bne @l
@x: rts
gstand:                 ; 16 squares, from the bottom up
  ldx #26*64+62
  lda cfg+G+PG::gpos*2
  cmp #3
  bne :+
  ldx #26*64
: ldy #0
@l: tya
  asl
  asl
  cmp charge
  lda t5
  bcc :+
  lda t6
: jsr txt_put
  txa
  sec
  sbc #66
  tax
  iny
  cpy #16
  bne @l
  rts

; ---------- balls ----------
place:                  ; ball X to the plunger
  lda tb_sx
  sta b_x,x
  lda tb_sy
  sta b_y,x
  stz b_xf,x
  stz b_yf,x
  stz b_vx,x
  stz b_vy,x
  stz b_h,x
  stz b_sn,x
  stz b_id,x
  stz b_cool,x
  stz b_fl,x
  stz b_dp,x
  stz b_pf,x
  jsr keep
  lda #2
  sta b_on,x
  rts
new_ball:
  ldx #0
  jsr place
  stz b_on+2
  stz b_on+4
  stz charge
  stz tilted
  stz tiltv
  stz savef
  lda cfg+G+PG::saver*2
  sta saver
  lda #16
  jmp message

; no table may trap the ball: when it does not leave a small area it gets a push,
; and if that is not enough it goes back to the plunger without losing it
watch:                  ; every 32 frames, ball X
  lda b_on,x
  cmp #1
  beq :+
  rts
: lda b_fl,x            ; only a ball held on a raised flipper may wait
  stz b_fl,x
  cmp #8
  bcs @free
  inc b_id,x
  lda b_id,x            ; 80 seconds without touching a flipper
  cmp #150
  bcs @back
  lda b_x,x
  sec
  sbc b_sx,x
  clc
  adc #20
  cmp #41
  bcs @free
  lda b_y,x
  sec
  sbc b_sy,x
  clc
  adc #20
  cmp #41
  bcs @free
  inc b_sn,x
  lda b_sn,x
  cmp #20
  bcs @back
  cmp #3
  bcc @x
  phx
  jsr rand
  plx
  and #$01FF
  sec
  sbc #$0100
  sta b_vx,x
  lda b_sn,x            ; harder every time
  xba
  lsr
  eor #$FFFF
  sec
  sbc #$0100
  sta b_vy,x
  jmp clampv
@x: rts
@free:
  stz b_sn,x
  lda b_x,x
  sta b_sx,x
  lda b_y,x
  sta b_sy,x
  rts
@back:
  jsr place
  lda tb_la         ; with other balls around it goes out by itself
  sta t0
  lda b_on
  dec
  sta t1
  lda nballs
  cmp #2
  bcc :+
  lda t0
  jsr rnd_launch
: lda #17
  jsr message
  lda #14
  jmp sfxx
.segment "BSS"
nballs: .res 2
.segment "CODE"

; ---------- camera and table on screen ----------
camera:
  lda focus             ; follows the lowest ball in play
  sec
  sbc #120
  sta t0
  bpl :+
  cmp #$FFF0
  bcs :+
  lda #$FFF0
  sta t0
: lda t0
  bpl :+
  lda cfg+G+PG::barch*2  ; with nothing behind the scoreboard it goes over the drawing
  and #$00FF
  bne :+
  stz t0
: lda t0
  bmi :+
  lda tb_h
  sec
  sbc #224
  bmi @one              ; a table of one screen does not move
  cmp t0
  bcs :+
@one:
  sta t0
: lda t0
  sec
  sbc cmy
  beq stream
  bmi @up
  cmp #5
  bcc :+
  lsr
  lsr
  inc
  cmp #12
  bcc :+
  lda #12
: clc
  adc cmy
  sta cmy
  bra stream
@up: eor #$FFFF
  inc
  cmp #5
  bcc :+
  lsr
  lsr
  inc
  cmp #12
  bcc :+
  lda #12
: eor #$FFFF
  sec
  adc cmy
  sta cmy
stream:                 ; keeps 32 rows of the table around the camera
  lda cmy
  dec
  sta bg1y
  lda #2
  sta sub
@l: lda cmy
  bpl :+
  lda #0
: lsr
  lsr
  lsr
  sta t0
  cmp rlo
  bcc @u
  clc
  adc #29
  sec
  sbc rlo
  cmp #33
  bcc @x
  lda rlo               ; one more below
  clc
  adc #32
  inc rlo
  bra @go
@u: dec rlo
  lda rlo
@go:
  cmp pic_h
  bcs :+
  jsr pic_strip
: dec sub
  bne @l
@x: lda rlo
  sta an_top
  rts
.segment "BSS"
focus: .res 2
.segment "CODE"

; ---------- drawing ----------
draw:
  jsr oam_begin
  stz s_pr
  lda d_fr
  beq :+
  lda #1
  jsr deco_draw
:
  ldx #0
@b: lda b_on,x
  beq :+
  stz s_fr
  stz s_fl
  lda b_x,x
  sec
  sbc cfg+G+PG::ballox*2
  sta t0
  lda b_y,x
  sec
  sbc cfg+G+PG::balloy*2
  sec
  sbc cmy
  sta t1
  lda #S_BALL
  jsr spr1
: inx
  inx
  cpx #NB
  bne @b
  ldx #0
@f: cpx tb_nf
  bcs @pieces
  lda f_x,x
  sec
  sbc cfg+G+PG::flox*2
  sta t0
  lda f_y,x
  sec
  sbc cfg+G+PG::floy*2
  sec
  sbc cmy
  sta t1
  ldy f_s,x
  lda f_th,y
  sec                   ; drawing: from resting (0) to up (4)
  sbc cfg+G+PG::aup*2
  asl
  asl
  sta $4204
  A8
  lda ltot
  sta $4206
  A16
  stz s_fl
  phx
  plx
  phx
  plx
  lda $4214
  cmp #5
  bcc :+
  lda #4
: eor #$FFFF
  clc
  adc #5
  sta s_fr
  lda f_s,x
  lsr
  clc
  adc #S_FLIPL
  jsr spr1
  inx
  inx
  bra @f
@pieces:
  ldx #0
@p: cpx tb_np
  bcs @mov
  lda q_y,x
  sec
  sbc cmy
  sec
  sbc #16
  sta t1
  clc
  adc #32
  cmp #256
  bcs @pn
  lda q_x,x
  sec
  sbc #16
  sta t0
  lda q_lit,x
  sta s_fr
  lda q_an,x
  beq :+
  dec q_an,x
  lsr
  lsr
  and #1
  sta s_fr
  lda q_ty,x
  cmp #1
  bne :+
  lda #1
  sta s_fr
: lda q_sp,x
  jsr spr1
@pn: inx
  inx
  bra @p
@mov:
  lda lv+LV::datbk*2     ; the strips of the picture use p0 too
  sta p0+2
  stz p0
  ldx #0
@m: cpx tb_nm
  bcs @e
  lda m_t,x
  bne @mn
  lda m_x,x
  sta t0
  lda m_y,x
  sec
  sbc cmy
  sta t1
  lda frame
  lsr
  lsr
  lsr
  and #1
  sta s_fr
  stz s_fl
  lda m_d,x
  bpl :+
  inc s_fl
: phx
  txa
  asl
  asl
  asl
  clc
  adc tb_pm
  adc #8
  tay
  lda [p0],y
  plx
  jsr spr1
@mn: inx
  inx
  bra @m
@e: lda #0
  jsr deco_draw
  jsr vid_draw
  jmp oam_end
spr1:                   ; sprite A at t0,t1. Keeps X
  phx
  asl
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  lda t1
  clc
  adc #64
  cmp #224+64
  bcs :+
  jsr emit_frame
: plx
  rts

.enum VR                ; record of a video screen
  n                     ; images, frames of screen for each
  spd
  left
  top
  groups                ; blocks of 8 squares in each image
  adr0                  ; where each of the two copies goes; the same twice if only one fits
  adr1
  spr
  when                  ; 0 always, 1 at some points, 2 every so many points, 3 only as a reward
  ptl
  pth
  dur                   ; frames it lasts, 0 = for good
  still                 ; off: 1 leaves its first image, 0 nothing
  loop
  snd
  imgs                  ; list of blocks: address and bank
  next                  ; the record of the next screen, 0 = there are no more
.endenum
; ---------- ornaments: they only move in their place ----------
.enum DC                ; record
  spr
  left
  top
  spd                   ; frames of screen for each image
  n                     ; images
  first                 ; the one it starts with
  front
  size
.endenum
deco_init:              ; Y = where the address of the list is, in the table's record
  stz d_n
  stz d_fr
  lda [p0],y
  beq @x
  tay
  lda [p0],y
  asl
  sta d_n
  iny
  iny
  sty d_p
  ldx #0
@l: phy
  tya
  clc
  adc #DC::spd*2
  tay
  lda [p0],y
  sta d_t,x
  iny
  iny
  iny
  iny
  lda [p0],y
  sta d_f,x
  iny
  iny
  lda [p0],y
  tsb d_fr
  pla
  clc
  adc #DC::size*2
  tay
  inx
  inx
  cpx d_n
  bcc @l
@x: rts
deco_draw:              ; A = 1 those in front, 0 the others, and then the clock of all of them goes on
  sta d_w
  ldx d_n
  beq @x
  jsr vid_p0
  ldx #0
  ldy d_p
@l: phy
  lda d_w
  bne @see
  dec d_t,x
  bne @see
  tya
  clc
  adc #DC::spd*2
  tay
  lda [p0],y
  sta d_t,x
  iny
  iny
  lda d_f,x
  inc
  cmp [p0],y
  bcc :+
  lda #0
: sta d_f,x
@see:
  lda 1,s
  clc
  adc #DC::front*2
  tay
  lda [p0],y
  cmp d_w
  bne @n
  lda 1,s
  tay
  iny
  iny
  lda [p0],y
  sta t0
  iny
  iny
  lda [p0],y
  sec
  sbc cmy
  sta t1
  clc
  adc #128
  cmp #224+128
  bcs @n
  lda d_f,x
  sta s_fr
  stz s_fl
  phx
  lda 3,s
  tay
  lda [p0],y
  asl
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  jsr emit_frame
  plx
@n: pla
  clc
  adc #DC::size*2
  tay
  inx
  inx
  cpx d_n
  bcc @l
@x: rts
; ---------- the video screens ----------
vid_in: ldx v_k
.repeat VSW, i
  lda vs+i*2,x
  sta v_rec+i*2
.endrepeat
  rts
vid_out: ldx v_k
.repeat VSW, i
  lda v_rec+i*2
  sta vs+i*2,x
.endrepeat
  rts
vid_w:                  ; word Y of its record
  tya
  clc
  adc v_rec
  tay
  lda [p0],y
  rts
.macro VW k
  ldy #VR::k*2
  jsr vid_w
.endmacro
vid_p0: lda lv+LV::datbk*2
  sta p0+2
  stz p0
  rts
vid_init:               ; with the screen off. Y = just after the table's record
  lda [p0],y
  sta v_nx
  ldx #(VIDS-1)*32
: stz vs,x
  txa
  sec
  sbc #32
  tax
  bpl :-
  stz v_rr
  stz v_k
@c: lda v_nx
  beq @x
  sta v_rec
  jsr vid_ini1
  VW next
  sta v_nx
  jsr vid_out
  lda v_k
  clc
  adc #32
  sta v_k
  cmp #VIDS*32
  bcc @c
@x: rts
vid_ini1:
  stz v_on
  stz v_f
  stz v_t
  stz v_dur
  stz v_ask
  stz v_buf
  lda #$FFFF
  sta v_ld
  ldx #0                ; the first image, whole
@l: stx t7
  lda #0
  jsr vid_blk
  VW adr0
  sta t6
  lda t7
  xba
  asl
  adc t6
  tay
  lda t4
  sta p0
  lda t5
  sta p0+2
  lda #1024
  jsr dma_vram
  jsr vid_p0
  ldx t7
  inx
  VW groups
  sta t6
  cpx t6
  bcc @l
  bra vid_pt1
vid_pts:                ; from how many points: those already made do not count
  stz v_k
@k: jsr vid_in
  lda v_rec
  beq @x
  jsr vid_pt1
  jsr vid_out
  lda v_k
  clc
  adc #32
  sta v_k
  cmp #VIDS*32
  bcc @k
@x: rts
vid_pt1:
  jsr vid_p0
  stz v_pl
  stz v_ph
  VW when
  beq @on
  cmp #3
  bcs @x
  VW ptl
  sta v_pl
  VW pth
  sta v_ph
@l: jsr vid_enough
  bcc @x
  VW when
  cmp #1
  beq @old
  jsr vid_more
  bra @l
@old: stz v_pl
  stz v_ph
  VW dur
  bne @x
@on: lda #1
  sta v_on
  VW spd
  sta v_t
@x: rts
vid_enough:             ; carry: there are enough points
  lda v_pl
  ora v_ph
  beq @n
  lda sch
  cmp v_ph
  bcc @x
  bne @y
  lda scl
  cmp v_pl
  rts
@y: sec
  rts
@n: clc
@x: rts
vid_more:
  VW ptl
  clc
  adc v_pl
  cmp #10000
  bcc :+
  sbc #10000            ; (the carry stays)
: sta v_pl
  lda #0
  rol
  adc v_ph
  sta v_ph
  VW pth
  clc
  adc v_ph
  sta v_ph
  rts
vid_blk:                ; block X of image A: t4 = address, t5 = bank
  stx t5
  sta $4202             ; 8 x 8: there are 64 images and 8 blocks
  VW groups
  A8
  sta $4203
  A16
  VW imgs
  sta t4
  lda $4216
  clc
  adc t5
  asl
  asl
  adc t4
  tay
  lda [p0],y
  pha
  iny
  iny
  lda [p0],y
  sta t5
  pla
  sta t4
  rts
vid_draw:               ; behind everything else
  stz v_k
@k: jsr vid_in
  lda v_rec
  beq @x
  jsr vid_p0
  jsr vid_dr1
  lda v_k
  clc
  adc #32
  sta v_k
  cmp #VIDS*32
  bcc @k
@x: rts
vid_dr1:
  lda v_on
  bne :+
  VW still
  beq @x
: VW left
  sta t0
  VW top
  sec
  sbc cmy
  sta t1
  clc
  adc #160
  cmp #224+160
  bcs @x
  lda v_buf
  sta s_fr
  stz s_fl
  VW spr
  asl
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  jmp emit_frame
@x: rts
vid_step:               ; once per frame
  lda vs
  bne :+
  rts
: lda p0
  pha
  lda p0+2
  pha
  jsr vid_p0
  lda #1                ; what fits in the pause of the screen, for all of them
  ldx an_busy
  bne :+
  inc
: sta v_bud
  lda v_rr              ; each frame another one goes first
  clc
  adc #32
  and #(VIDS-1)*32
  tax
  lda vs,x
  bne :+
  ldx #0
: txa
  sta v_rr
  sta v_k
  lda #VIDS
  sta v_c
@k: jsr vid_in
  lda v_rec
  beq :+
  jsr vid_go
  jsr vid_out
: lda v_k
  clc
  adc #32
  and #(VIDS-1)*32
  sta v_k
  dec v_c
  bne @k
  pla
  sta p0+2
  pla
  sta p0
  rts
vid_go: jsr vid_enough
  bcc @na
  VW when
  cmp #2
  beq :+
  stz v_pl
  stz v_ph
  bra @start
: jsr vid_more
  bra @start
@na: lda v_ask
  beq @run
@start: stz v_ask
  VW dur
  sta v_dur
  lda v_on              ; already on: only more time
  bne @run
  inc v_on
  VW spd
  sta v_t
  VW snd
  jsr sfxx
  jsr vid_p0
@run: lda v_on
  beq @ld
  lda v_dur
  beq :+
  dec
  sta v_dur
  bne :+
  stz v_on
: lda v_t
  beq @ld
  dec v_t
@ld: lda v_ld
  bpl @send
  lda v_on
  bne @adv
  lda v_f               ; off: the first image is left ready
  bne :+
@r: rts
: lda #0
  bra @new
@adv: lda v_t
  bne @r
  VW n
  cmp #1
  beq @r
  dec
  cmp v_f
  beq @last
  lda v_f
  inc
  bra @new
@last: VW loop
  bne :+
  stz v_on              ; seen once
: lda #0
@new: sta v_nf
  stz v_ld
  VW spd
  sta v_t
@send: lda v_bud
  beq @r
@s: lda v_nf
  ldx v_ld
  jsr vid_blk
  ldy #VR::adr1*2       ; to the copy that is not seen
  lda v_buf
  beq :+
  ldy #VR::adr0*2
: jsr vid_w
  sta t6
  lda v_ld
  xba
  asl
  adc t6
  tax
  lda t4
  sta p0
  lda t5
  sta p0+2
  lda #1024
  ldy #$80
  jsr dq_add
  jsr vid_p0
  inc v_ld
  VW groups
  cmp v_ld
  beq @done
  dec v_bud
  bne @s
  rts
@done: dec v_bud
  lda v_nf
  sta v_f
  lda #$FFFF
  sta v_ld
  lda v_buf
  eor #1
  sta v_buf
  rts

; ---------- start of a table ----------
load_table:             ; A = table
  sta table
  jsr load_level
  lda lv+LV::datbk*2
  sta p0+2
  stz p0
  ldy lv+LV::datpt*2
  ldx #0
: lda [p0],y
  sta tb_h,x
  iny
  iny
  inx
  inx
  cpx #24
  bne :-
  phy
  jsr vid_init
  ply
  iny
  iny
  jsr deco_init
  ldy tb_pf             ; flippers
  ldx #0
@f: cpx tb_nf
  bcs @fe
  lda [p0],y
  sta f_x,x
  iny
  iny
  lda [p0],y
  sta f_y,x
  iny
  iny
  lda [p0],y
  sta f_s,x
  iny
  iny
  inx
  inx
  bra @f
@fe:
  ldy tb_pp             ; pieces
  ldx #0
@p: cpx tb_np
  bcs @pe
  lda [p0],y
  sta q_ty,x
  jsr @nx
  sta q_x,x
  jsr @nx
  sta q_y,x
  jsr @nx
  sta q_gr,x
  jsr @nx
  sta q_rw,x
  jsr @nx
  sta q_pa,x
  jsr @nx
  sta q_pt,x
  jsr @nx
  sta q_sp,x
  jsr @nx
  sta q_sn,x
  iny
  iny
  stz q_lit,x
  stz q_an,x
  inx
  inx
  bra @p
@nx: iny
  iny
  lda [p0],y
  rts
@pe:
  ldx #14
: stz m_t,x
  stz m_d,x
  dex
  dex
  bpl :-
  stz bg1x
  stz bg2x
  lda tb_h
  sec
  sbc #224
  sta cmy
  lda tb_sy             ; the camera starts where the ball does
  sta focus
  lda cmy
  bpl :+
  lda #0
: lsr
  lsr
  lsr
  sec
  sbc #3
  bpl :+
  lda #0
: sta rlo
  sta an_top
  sta t7
  lda #32
  sta t6
@r: lda t7
  cmp pic_h
  bcs :+
  jsr pic_strip
: inc t7
  dec t6
  bne @r
  lda cmy
  dec
  sta bg1y
  lda cfg+G+PG::arest*2
  sta f_th
  sta f_th+2
  sec
  sbc cfg+G+PG::aup*2
  sta ltot
  stz f_mv
  stz f_mv+2
  stz nextt
  ldx #0
  jsr bar
  jsr info
  lda lv+LV::music*2
  jmp music

; the angle of the flippers, in quarters of a frame
turn:
  ldx #0
@l: stz f_mv,x
  lda tilted
  bne @dn
  lda want,x
  beq @dn
  lda f_th,x
  cmp cfg+G+PG::aup*2
  beq @n
  sec
  sbc cfg+G+PG::aspeed*2
  sec
  sbc cfg+G+PG::aup*2
  bpl :+
  lda #0
: clc
  adc cfg+G+PG::aup*2
  sta f_th,x
  inc f_mv,x
  bra @n
@dn: lda f_th,x
  cmp cfg+G+PG::arest*2
  beq @n
  clc
  adc cfg+G+PG::aspeed*2
  sec
  sbc cfg+G+PG::arest*2
  bmi :+
  lda #0
: clc
  adc cfg+G+PG::arest*2
  sta f_th,x
@n: inx
  inx
  cpx #4
  bne @l
  rts
.segment "BSS"
want: .res 4
.segment "CODE"

; ---------- the game ----------
game_sub:
game_nmi: lda BN_ON     ; the bonus has its own part of the blank
  beq @x
  dec
  bne :+
  jsl ENT2
  rts
: jsl ENT3
@x: rts
game_init: rts
game_name:              ; the record on the title: where the editor says
  lda cfg+G+PG::recnum*2
  beq @x
  jsr hi_read
  lda hil
  ora hih
  beq @x
  lda #$2C00
  sta t0
  ldx cfg+G+PG::rectxt*2
  ldy #23
  jsr txt_str
  ldx cfg+G+PG::recnum*2 ; its last digit
  lda #0
  ldy #1
  jsr txt_num
  lda cfg+G+PG::recnum*2
  dec
  dec
  tax
  lda hil
  ldy #4
  jsr txt_num
  lda cfg+G+PG::recnum*2
  sec
  sbc #10
  tax
  lda hih
  ldy #4
  jsr txt_num
@x: rts
save_ok: lda #0         ; a pinball has no saved game, only its record
  rts
hi_read:
  lda f:SRAM+256
  cmp cfg+CFG::saveid*2
  bne @no
  lda f:SRAM+258
  sta hil
  lda f:SRAM+260
  sta hih
  eor hil
  eor #$5AA5
  cmp f:SRAM+262
  beq @x
@no: stz hil
  stz hih
@x: rts
hi_check:
  lda sch
  cmp hih
  bcc @x
  bne @new
  lda scl
  cmp hil
  bcc @x
  beq @x
@new:
  lda scl
  sta hil
  sta f:SRAM+258
  lda sch
  sta hih
  sta f:SRAM+260
  eor hil
  eor #$5AA5
  sta f:SRAM+262
  lda cfg+CFG::saveid*2
  sta f:SRAM+256
  sec
  rts
@x: clc
  rts

game_start:
  AXY16
  ldx #$1FFF
  txs
  jsr hi_read
  stz scl
  stz sch
  lda #1
  sta mult
  stz saved
  stz xgot
  stz xtot
  stz drained
  stz bonp
  stz bonr
  lda cfg+G+PG::bonpl*2
  sta bonl
  lda cfg+G+PG::bonph*2
  sta bonh
  lda cfg+G+PG::balls*2
  sta balls
  lda cfg+G+PG::extra*2
  sta exnext
  lda cfg+G+PG::start*2
  ldy cfg+CFG::boot*2
  beq :+
  tya
  dec
: ldy demo
  beq :+
  lda cfg+G+PG::demolen*2
  sta demot
  stz dpad
  stz ai_t
  stz ai_t+2
  lda demon             ; each time another table
  inc
  cmp cfg+CFG::nlev*2
  bcc @dn
  lda #0
@dn: sta demon
  dec
  bpl :+
  lda cfg+CFG::nlev*2
  dec
: jsr load_table
  jsr new_ball
  jsr draw
  jsr fade_in
  lda cfg+CFG::cheat*2  ; the editor tries a bonus: straight to it
  sta bonp
  bne main
  jsr tour
main:
  jsr autoplay
  jsr do_pause
  jsr controls
  jsr plunger
  lda frame
  and #63
  bne :+
  lda saver
  beq :+
  lda b_on
  cmp #2
  beq :+
  dec saver
: lda #4
  sta sub4
@s: jsr turn
  ldx #0
@b: lda b_on,x
  cmp #1
  bne @nb
  jsr step
  lda b_x,x             ; whatever happens, inside
  bpl :+
  stz b_x,x
  stz b_vx,x
: lda b_x,x
  cmp #256
  bcc :+
  lda #255
  sta b_x,x
  stz b_vx,x
: lda sub4
  and #1
  beq @nb
  jsr sensors
@nb: inx
  inx
  cpx #NB
  bne @b
  dec sub4
  bne @s
  jsr after
  jsr movers
  jsr camera
  jsr draw
  jsr vid_step
  jsr hud
  lda msgt
  beq :+
  dec msgt
  bne :+
  jsr info
: jsr wait
  jsr bon_go
  lda nextt
  beq :+
  dec                   ; another table
  pha
  jsr fade_out
  pla
  jsr load_table
  jsr new_ball
  stz drained           ; it could fall in the same frame
  jsr draw
  jsr fade_in
  jsr tour
: lda drained
  jne lost
  jmp main
.segment "BSS"
sub4: .res 2
.segment "CODE"

; ---------- the bonus: a race or a flight, from the second engine of the cartridge ----------
bon_ask:                ; A = which one, 0 = the next
  ldy cfg+G+PG::nbon*2
  beq @x
  ldy demo
  bne @x
  ldy bonp
  bne @x
  cmp #0
  bne @s
  lda bonr
  cmp cfg+G+PG::nbon*2
  bcc :+
  lda #0
: inc
  sta bonr
@s: cmp cfg+G+PG::nbon*2
  beq :+
  bcs @x
: sta bonp
@x: rts
bon_go:                 ; once per frame
  lda bonl              ; enough points?
  ora bonh
  beq @np
  lda sch
  cmp bonh
  bcc @np
  bne :+
  lda scl
  cmp bonl
  bcc @np
: lda cfg+G+PG::bonwh*2
  jsr bon_ask
  lda cfg+G+PG::bonrep*2
  bne :+
  stz bonl
  stz bonh
  bra @np
: lda bonl
  clc
  adc cfg+G+PG::bonpl*2
  cmp #10000
  bcc :+
  sbc #10000
: sta bonl
  lda bonh
  adc cfg+G+PG::bonph*2
  sta bonh
@np: lda bonp           ; with one ball in play, and nothing else going on
  beq @x
  lda nballs
  cmp #2
  bcs @x
  lda nextt
  ora drained
  ora tilted
  beq @go
@x: rts
@go: lda #34
  jsr message
  lda #15
  jsr sfx
  lda #80
  sta t7x
: jsr draw
  jsr hud
  jsr wait
  dec t7x
  bne :-
  jsr fade_out
  ldx #0                ; what the game must remember
  ldy #0
: phx
  ldx bon_keep,y
  lda 0,x
  plx
  sta BN_X,x
  inx
  inx
  iny
  iny
  cpy #bon_ke-bon_keep
  bne :-
  ldy #0                ; and which lights are on
  A8
: lda q_lit,y
  sta BN_X,x
  inx
  iny
  iny
  cpy #64
  bne :-
  A16
  lda scl
  sta BN_S
  lda sch
  sta BN_S+2
  lda bonp
  dec
  sta BN_TR
  tax                   ; and whose it is
  lda cfg+G+PG::bonroad*2
: lsr
  dex
  bpl :-
  lda #1
  sta BN_E
  bcs :+
  jml ENT2+4
: inc BN_E
  jml ENT3+4
game_back:              ; the points are in BN_S
  AXY16
  ldx #$1FFF
  txs
  A8
  lda #$80
  pha
  plb
  A16
  ldx #254
: lda f:HDR,x
  sta cfg,x
  dex
  dex
  bpl :-
  ldx #pin_end-b_on-2
: stz b_on,x
  dex
  dex
  bpl :-
  stz dynv
  ldx #0
  ldy #0
: lda BN_X,x
  phx
  ldx bon_keep,y
  sta 0,x
  plx
  inx
  inx
  iny
  iny
  cpy #bon_ke-bon_keep
  bne :-
  phx
  lda table
  jsr load_table
  plx
  ldy #0
: lda BN_X,x
  and #$00FF
  sta q_lit,y
  inx
  iny
  iny
  cpy #64
  bne :-
  lda BN_S
  sta scl
  lda BN_S+2
  sta sch
  jsr vid_pts
  stz bonp
  jsr hi_read
  jsr new_ball
  jsr draw
  lda #$FFFF
  sta hudd
  jsr hud
  jsr fade_in
  jmp main
bon_keep: .word mult,balls,saver,exnext,table,saved,xgot,xtot,bonr,bonl,bonh,demon
bon_ke:

lost:                   ; the last ball went down
  stz drained
  lda tilted
  bne @gone
  lda saver
  beq @gone
  lda saved             ; only once: otherwise the balls would never go down
  bne @gone
  jsr new_ball
  stz saver
  inc saved
  lda #17
  jsr message
  lda #14
  jsr sfx
  jmp main
@gone:
  stz saved
  stz xgot
  dec balls             ; it is seen at once
  lda #1
  sta hudd
  sta mult
  lda #3
  jsr sfx
  lda #70
  sta t7x
: jsr controls          ; the flippers still move, they do not freeze half way
  jsr turn
  jsr turn
  jsr turn
  jsr turn
  jsr camera
  jsr draw
  jsr hud
  jsr wait
  jsr demo_chk
  dec t7x
  bne :-
  lda balls
  beq @over
  jsr new_ball
  jmp main
@over:
  lda demo
  jne demo_end
  jsr hi_check
  bcc :+
  lda #18+7
  jsr message
  lda #15
  jsr sfx
  lda #150
  sta t7x
@w: jsr draw
  jsr wait
  dec t7x
  bne @w
: jsr fade_out
  lda sch
  sta rvh
  lda scl
  sta rvl
  lda #0
  jsr rec_new
  jmp gameover
rec_fmt:                ; points: eight digits and a zero
  lda #0
  ldy #1
  jsr txt_num
  lda rvl
  ldy #4
  jsr txt_num
  lda rvh
  ldy #4
  jmp txt_num
.segment "BSS"
t7x: .res 2
.segment "CODE"

; ---------- the table from end to end ----------
tour:
  stz noch
  lda cfg+G+PG::pan*2
  beq @x
  lda tb_h
  cmp #240
  bcs :+
@x: rts
: lda #26
  jsr message
  lda cmy
  sta pan0
  lsr                   ; the tall ones go faster
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  cmp #2
  bcs :+
  lda #2
: sta panv
  stz ptop
  lda cfg+G+PG::barch*2
  and #$00FF
  beq @up
  lda #$FFF0            ; under the scoreboard
  sta ptop
@up: lda cmy
  sec
  sbc panv
  sta cmy
  sec
  sbc ptop
  bpl :+
  lda ptop
  sta cmy
: jsr @show
  bcs @back
  lda cmy
  cmp ptop
  bne @up
  lda #36
  sta pant
: jsr @show
  bcs @back
  dec pant
  bne :-
@dn: jsr @more
  jsr @show
  bcs @back
  lda cmy
  cmp pan0
  bne @dn
  bra @e
@back:                  ; enough: straight to the ball
  inc noch
  lda #14
  sta panv
: jsr @more
  jsr @show
  lda cmy
  cmp pan0
  bne :-
@e: lda #16
  jmp message
@more:
  lda cmy
  clc
  adc panv
  sta cmy
  sec
  sbc pan0
  bmi :+
  lda pan0
  sta cmy
: rts
@show:
  jsr stream
  jsr draw
  jsr hud
  jsr wait
  jsr demo_chk
  lda mbt
  and #$0300
  bne :+
  lda padn
  and #$84B0            ; A, or the ones of the plunger and the flippers
  bne :+
  clc
  rts
: sec
  rts

; ---------- the machine plays alone until somebody comes ----------
demo_chk:               ; does not come back if somebody did
  lda demo
  beq @x
  jsr pressed
  bne @go
  lda frame
  and #63
  beq @on
  cmp #44
  bne @x
  ldy #7                ; the same in blanks: beside it there may be the scoreboard
  bra @w
@on: ldy #29
@w: lda cfg+G+PG::demoat*2
  sta t0
  ldx cfg+G+PG::demorow*2
  jmp txt_str
@x: rts
@go: stz demo
  lda #0
  jsr sfx
  jsr fade_out
  jmp game_start
demo_end:
  jsr fade_out
  jmp rec_loop
autoplay:
  lda demo
  bne :+
  rts
: jsr demo_chk
  dec demot
  beq demo_end
  stz mbt
  stz t9
  lda b_on
  cmp #2
  bne @fl
  lda charge
  cmp #63               ; always with all the strength
  bcs @fl
  lda #$8000
  sta t9
@fl:
  ldx #0
@b: lda b_on,x
  cmp #1
  bne @nb
  ldy #0
@f: cpy tb_nf
  bcs @nb
  lda b_y,x
  sec
  sbc f_y,y
  clc
  adc #14
  cmp #28
  bcs @nf
  lda b_x,x
  sec
  sbc f_x,y
  sta t0
  lda f_s,y
  beq :+
  lda #0
  sec
  sbc t0
  sta t0
: lda t0
  sec
  sbc #5
  cmp #30
  bcs @nf
  phy
  lda f_s,y
  tay
  lda ai_t,y
  bne :+
  jsr rand
  and #1
  beq :+
  lda #20
  sta ai_t,y
: ply
@nf: iny
  iny
  bra @f
@nb: inx
  inx
  cpx #NB
  bne @b
  lda ai_t
  beq :+
  dec ai_t
  cmp #9
  bcc :+
  lda #$0020
  tsb t9
: lda ai_t+2
  beq :+
  dec ai_t+2
  cmp #9
  bcc :+
  lda #$0010
  tsb t9
: lda dpad
  eor #$FFFF
  and t9
  sta padn
  lda t9
  sta dpad
  sta pad
  rts

controls:
  stz want
  stz want+2
  lda pad               ; left: cross left, L, Y. Right: cross right, R, A
  and #$4220
  beq :+
  inc want
: lda pad
  and #$0190
  beq :+
  inc want+2
: lda mbt
  and #1
  beq :+
  inc want
: lda mbt
  and #2
  beq :+
  inc want+2
: lda tilted
  bne @up
  lda padn
  and #$43B0
  bne :+
  lda mbt
  and #$0300
  beq @up
: lda cfg+G+PG::sflip*2
  jsr sfx
@up:
  ldx #0                ; how long they have been up
@h: lda want,x
  beq :+
  inc f_up,x
  bra :++
: stz f_up,x
: inx
  inx
  cpx #4
  bne @h
  lda tilted            ; a foul passes, and until then it is always written on the screen
  beq @nt
  cmp #$FFFF
  beq :+
  dec tilted
  beq @te
: lda msgt
  bne @nt
  lda #18
  jsr message
  bra @nt
@te: stz tiltv
  lda #1
  sta msgt
@nt:
  ; push the machine
  lda tiltv
  beq :+
  lda frame
  and #3
  bne :+
  dec tiltv
: lda b_on              ; with the ball waiting these buttons launch it
  cmp #2
  beq @x
  lda padn
  and #$0840
  beq @x
  cmp #$0800            ; a cross that leans while it moves a flipper is not a push
  bne :+
  lda pad
  and #$0300
  bne @x
: lda tilted
  bne @x
  lda #6
  sta shake
  lda tiltv
  clc
  adc #40
  sta tiltv
  ldx #0
: lda b_vy,x
  sec
  sbc #$00E0
  sta b_vy,x
  jsr rand
  and #$01FF
  sec
  sbc #$0100
  clc
  adc b_vx,x
  sta b_vx,x
  jsr clampv
  inx
  inx
  cpx #NB
  bne :-
  lda cfg+G+PG::tilt*2
  beq @x
  cmp tiltv
  bcs @x
  lda cfg+G+PG::tiltt*2
  sta tilted
  lda #18
  jsr message
  lda #3
  jsr sfx
@x: rts

plunger:                ; hold and let go
  lda b_on
  cmp #2
  bne @x
  lda noch
  beq :+
  lda pad
  and #$8C40
  ora mbt
  sta noch
  bne @x
: lda pad
  and #$8C40
  bne @hold
  lda mbt
  and #3
  cmp #3
  beq @hold
  lda charge
  beq @x
  lsr                   ; a short touch also moves it: from 44 to 100 %
  lsr
  sta t0
  lda charge
  asl
  adc t0
  adc #112
  tay
  lda tb_la
  jsr mulu
  lsr
  eor #$FFFF
  inc
  sta b_vy
  stz charge
  lda #1
  sta b_on
  sta msgt
  sta inlane
  lda cfg+G+PG::slaunch*2
  jmp sfx
@hold:
  lda charge
  cmp #63
  bcs :+
  inc charge
: jsr gauge
@x: rts

after:                  ; once per frame: holes, balls that fall, trapped balls
  stz fell
  stz nballs
  stz focus
  ldx #0
@l: lda b_cool,x
  beq :+
  dec b_cool,x
: lda b_on,x
  bne :+
  jmp @n
: inc nballs
  cmp #3
  bne @roll
  dec b_t,x
  jne @cam2
  jsr keep
  lda #1                ; out of the hole
  sta b_on,x
  ldy b_h,x
  dey
  lda q_pa,y
  pha
  clc
  adc #64
  and #$00FF
  tay
  lda #$0380
  jsr smul
  sta b_vx,x
  ply
  lda #$0380
  jsr smul
  sta b_vy,x
  lda cfg+G+PG::slaunch*2
  jsr sfxx
  jmp @cam
@roll:
  cmp #1
  jne @cam
  lda b_y,x
  jmi @cam
  sbc #12               ; (one less: the carry does not matter)
  bmi :+
  cmp tb_h
  bcc :+
  stz b_on,x            ; it fell
  dec nballs
  inc fell
  jmp @n
: lda frame
  and #15
  bne :+
  lda cfg+G+PG::friction*2
  beq :+
  lda b_vx,x            ; the table brakes it a little
  jsr @fr
  sta b_vx,x
  lda b_vy,x
  jsr @fr
  sta b_vy,x
: ; back at the plunger?
  lda b_x,x
  sec
  sbc tb_sx
  clc
  adc #6
  cmp #13
  bcc :++
  cpx #0
  bne :+
  stz inlane
: bra @cam
:
  lda b_y,x
  sec
  sbc tb_sy
  clc
  adc #6
  cmp #40
  bcs @cam
  cpx #0                ; it did not get out: ready again without waiting for it to settle
  bne :+
  lda inlane
  beq :+
  lda b_vy
  jmi @cam
  jsr place
  bra @cam
: lda b_vy,x
  clc
  adc #300              ; (at rest it still has what gravity adds)
  cmp #600
  bcs @cam
  inc b_t,x
  lda b_t,x
  cmp #16
  bcc @cam2
  jsr place
  lda nballs            ; other balls in play: shoots by itself
  cmp #2
  bcs :+
  cpx #0
  beq @cam
: lda tb_la
  jsr rnd_launch
@cam: stz b_t+0,x
@cam2:
  lda b_on,x
  cmp #3
  bne :+
  lda b_t,x
  bne :+
  inc b_t,x
: lda b_y,x
  bmi @n
  cmp focus
  bcc @n
  sta focus
@n: inx
  inx
  cpx #NB
  beq :+
  jmp @l
: lda nballs
  bne :+
  inc drained
  bra :++
: lda fell              ; one of several: it does not cost a ball, and it says so
  beq :+
  lda #28
  jsr message
: lda b_on              ; the first ball must be the one that waits
  bne @ok
  lda b_on+2
  ora b_on+4
  beq @ok
  ldx #0
  ldy #2
  lda b_on+2
  bne :+
  ldy #4
: jsr swapb
@ok:
  lda frame
  and #31
  bne @x
  ldx #0
: jsr watch
  inx
  inx
  cpx #NB
  bne :-
@x: lda cfg+G+PG::extra*2        ; extra ball by points (tens of thousands of tens)
  beq :+
  lda sch
  cmp exnext
  bcc :+
  lda xgot              ; it waits for the next ball
  bne :+
  asl exnext            ; and every time it costs twice as much
  bcc @xo
  lda #$FFFF
  sta exnext
@xo:   jsr extra
: rts
@fr: sta t0
  ldy cfg+G+PG::friction*2
: ASR
  dey
  bne :-
  eor #$FFFF
  sec
  adc t0
  rts
swapb:                  ; ball Y becomes ball 0
  stx t0
  lda #0
  sta t1
  ldx #0
@l: lda b_on,y
  sta b_on,x
  tya
  clc
  adc #NB
  tay
  txa
  clc
  adc #NB
  tax
  cpx #(b_fl-b_on)+NB
  bcc @l
  tya
  sec
  sbc #(b_fl-b_on)+NB
  tay
  lda #0
  sta b_on,y
  rts
.segment "BSS"
pin_end:
