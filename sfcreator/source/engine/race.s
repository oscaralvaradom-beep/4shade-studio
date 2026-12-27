; SFCreator engine: races and flight. The floor is a map of 1024x1024 seen in perspective (mode 7): each line of the screen
; has its own matrix, worked out every frame with logarithms. The point of the map under the player is always on line YC.
.include "defs.inc"
.ifdef ROAD
.export r_f
.endif
.export save_ok,game_nmi,viewtab

.enum RC                ; words of the header, from G on
  accel                 ; speeds: 128 = 1/64 of a dot per frame
  vmax
  brake
  turn
  grip                  ; 1 slides a lot - 4 holds on
  offroad               ; how much of the speed is left out of the road, of 256
  boost
  lives
  start
  turbos
  climb                 ; flight: how fast it goes up and down
  zmax
  sengine               ; sounds
  sbump
  scoin
  sring
  sboost
  swater
  slap
  demolen
  yh                    ; the horizon, and what depends on it: see C.build_race
  foc
  lfoc
  skyy
  top
.endenum

.enum TK                ; words of a track, in its bank
  tiles
  tilebk
  tilesz
  map
  mapbk
  pal
  palbk
  vid
  vidbk
  mats
  matbk
  nodes
  nnode
  sx
  sy
  sa
  laps
  mode                  ; 0 race, 1 flight
  objs
  nobj
  nriv
  rspeed
  limit                 ; seconds, 0 = none
  need                  ; place that is needed to go on
  camh                  ; height of the camera
  zfloor                ; flight: lowest height
  rtime                 ; seconds that a ring gives
  ptcoin                ; in a bonus, in tens of points: coin, ring, lap, winning, and what a crash takes away
  ptring
  ptlap
  ptwin
  pthit
  maxhit                ; crashes that end it, 0 = any
  lend                  ; laps without end
  noring                ; flight without rings
  auto                  ; it goes by itself
  grid                  ; where each one starts: x, y (64 to a dot) and direction, six times
  gridend = grid + 18
.ifdef ROAD
  zpos = gridend        ; how far the player is from the camera, in pieces of road (256 = 1)
  segs                  ; the pieces of the road: curve, half width (128 = tunnel), height
  nseg
  width0                ; half width that is 100 %
  latk                  ; 2048 / width0, *256
  tuns                  ; the tunnels: first piece, the one after the last. Ends with $FFFF
  tunh                  ; how high they are
  rockh                 ; and the mountain
  traf                  ; 1 = the others are traffic
  gate                  ; seconds that each checkpoint gives
  push                  ; how much a curve pulls
  steerk                ; how much the wheel moves
  walls                 ; 1 = one cannot leave the road
  roaddat               ; map of the road and its squares: address, bank, bytes
  roadbk
  roadsz
  tkend
.else
  tkend = gridend
.endif
.endenum

NR = 6*2                ; the player and five more
YC = 192
FOC = YC - 56
H0 = 60
NS = 5                  ; sizes of each drawing
BK0 = 56                ; lists of 8 distances for each time it doubles, from 12 to 1024 dots
BKN = 106
MV = 24*2               ; things on the screen
S_PLAYER = 0
S_SHADOW = 1
S_RING = 2
S_RIVAL = 3             ; three colours
S_THING = 6

.enum MAT
  ground
  road
  sand
  water
  wall
  turbo
  finish
  ice
  jump
.endenum

LOGT = HBK+$F800       ; logarithms of 0 to 1023: the editor writes them at the end of the bank of the header

.segment "ZP": zeropage
lk: .res 2
lh: .res 2              ; logarithm of the height
lco: .res 2             ; cosine and sine of the last angle: logarithm and sign
lsi: .res 2
sco: .res 2
ssi: .res 2
cco: .res 2             ; the same for the camera
csi: .res 2
cs1: .res 2
cs2: .res 2
u0: .res 2
u1: .res 2
u2: .res 2
u3: .res 2
u4: .res 2
u5: .res 2

.segment "BSS"
.ifndef ROAD
m7ab: .res 566*2
m7cd: .res 566*2
.else
m7ab: .res 896*2        ; where the lines of the road look, two lists
.endif
m7o: .res 2             ; list that is being made: 0 or BUFSZ
m7r: .res 2             ; it is ready
m7x: .res 2
m7y: .res 2
tk: .res TK::tkend*2
nhit: .res 2            ; crashes
lasth: .res 2           ; when the last one was
track: .res 2
camh: .res 2
r_x: .res NR            ; 64 = 1 dot
r_y: .res NR
r_a: .res NR            ; where it looks: 0 up, $4000 right
r_m: .res NR            ; where it goes
r_s: .res NR            ; speed
r_n: .res NR            ; next point of the route
r_l: .res NR            ; laps
r_g: .res NR            ; where the next point is
r_on: .res NR
r_z: .res 2             ; height of the player, 64 = 1 dot
r_vz: .res 2
r_mat: .res 2           ; what is under it
bst: .res 2             ; frames of turbo left
tur: .res 2             ; turbos kept
sink: .res 2
lean: .res 2            ; -8 to 8
hits: .res 2
place: .res 2
coins: .res 2
over: .res 2            ; frames since it ended
won: .res 2
lives: .res 2
tf: .res 2              ; time: frames, seconds, minutes
ts: .res 2
tm: .res 2
left: .res 2            ; seconds left
go: .res 2              ; count at the start
msgt: .res 2
demot: .res 2
demon: .res 2
.ifdef ROAD
otaken: .res 512
.else
otaken: .res 128        ; things already taken
.endif
vn: .res 2
v_nx: .res MV           ; what is seen: next one of its distance, drawing, frame, mirrored, place
v_id: .res MV
v_f: .res MV
v_fl: .res MV
v_x: .res MV
v_y: .res MV
.ifndef ROAD
ox: .res 128            ; the things of the track: place, drawing, kind, height, frames until it is looked at again
oy: .res 128
os: .res 128
okd: .res 128
oz: .res 128
osk: .res 128
.endif
bk: .res 256             ; things seen, by distance
why: .res 2
hudc: .res 16           ; what the scoreboard shows
.ifdef ROAD
.include "roadram.inc"
.endif
.export r_x,r_y,r_a,r_s,r_l,r_n,r_m,r_mat,sink,go,coins,tur,bst,left,won,place,over,track,r_z,camh,lives

.segment "CODE"
.ifndef ROAD
.include "m7tab.inc"
.endif
save_ok: lda #0
  rts
game_init:
game_name:
game_back:
  rts
game_sub:               ; the bonus: the pinball comes here with the track in BN_TR. The variables of core.s are where they were
  AXY16
  ldx #$1FFF
  txs
  A8
  lda #^EBK
  pha
  plb
  A16
  ldx #254
: lda f:HDR,x
  sta cfg,x
  dex
  dex
  bpl :-
  ldx #hudc-m7ab+14
: stz m7ab,x
  dex
  dex
  bpl :-
  stz demo
  stz BN_G
  stz BN_G+2
  lda #1
  sta lives
  lda BN_E
  sta BN_ON
  lda BN_TR
  jsr load_track
  jmp again
bn_end:                 ; back to the table, with the screen dark
  stz BN_ON
  jml BACK
bn_add:                 ; A = tens of points. Outside a bonus they are nothing. Keeps X
  ldy BN_ON
  beq @x
  ldy over
  bne @x
  phx
  pha
  ldx #0
  jsr @a
  pla
  ldx #BN_G-BN_S
  jsr @a
  plx
@x: rts
@a: clc
  adc BN_S,x
@c: cmp #10000
  bcc :+
  sbc #10000
  inc BN_S+2,x
  bra @c
: sta BN_S,x
  rts
bn_hit:                 ; a crash
  lda BN_ON
  beq @x
  lda frame             ; the same crash counts once
  sec
  sbc lasth
  cmp #75
  bcc @x
  lda frame
  sta lasth
  inc nhit
  lda tk+TK::pthit*2    ; it takes away what was won here at most
  ldy BN_G+2
  bne :+
  cmp BN_G
  bcc :+
  lda BN_G
: pha
  ldx #0
  jsr @s
  pla
  ldx #BN_G-BN_S
  jsr @s
  lda tk+TK::maxhit*2
  beq @x
  cmp nhit
  bne @x
  lda #26
  jmp finish0
@s: sta t0
  lda BN_S,x
  sec
  sbc t0
  bcs :+
  adc #10000
  dec BN_S+2,x
: sta BN_S,x
@x: rts
bn_hud:                 ; the points of the game, when they change
  lda BN_ON
  beq @x
  lda BN_S
  cmp hudc+10
  bne @w
  lda over              ; and at the end, what was won
  beq @x
  lda hudc+12
  beq @x
  stz hudc+12
  lda #$2C00
  sta t0
  ldx #9*64
  ldy #27
  jsr txt_center
  lda #$2400
  sta t0
  ldx #11*64+20*2
  ldy #BN_G-BN_S
  bra @n
@w: sta hudc+10
  lda #$2000
  sta t0
  ldx #64+18*2
  ldy #0
@n: phy
  lda #0
  ldy #1
  jsr txt_num
  ply
  phy
  lda BN_S,y
  ldy #4
  jsr txt_num
  ply
  lda BN_S+2,y
  ldy #4
  jmp txt_num
@x: rts

.ifndef ROAD
game_nmi:               ; in the blank, with the frame ready
  lda m7r
  bne :+
  rts
: dec                   ; list + 1
  pha
  clc
  adc #m7ab
  sta $4312
  pla
  clc
  adc #m7cd
  sta $4322
  A8
  lda m7x
  sta $211F
  lda m7x+1
  sta $211F
  lda m7y
  sta $2120
  lda m7y+1
  sta $2120
  A16
  stz m7r
  rts

; ---------- numbers ----------
trig:                   ; A = angle: lco, lsi, sco, ssi
  sta u5
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$01FE
  tax
  eor #$FFFF
  sec
  adc #512
  tay
  stz sco
  stz ssi
  bit u5
  bpl :+
  inc ssi
: lda u5
  clc
  adc #$4000
  bpl :+
  inc sco
: bit u5
  bvs :+
  lda lqtab,x
  sta lco
  lda lqtab,y
  sta lsi
  rts
: lda lqtab,y
  sta lco
  lda lqtab,x
  sta lsi
  rts

; signed A * cosine or sine of the last angle
mulcos:
  cmp #0
  beq mz
  bmi :+
  asl
  tax
  lda f:LOGT,x
  clc
  adc lco
  sec
  sbc #LBIAS-EXPZ
  bcc mzz
  tax
  lda exptab,x
  ldx sco
  bne mneg
  rts
: eor #$FFFF
  inc
  asl
  tax
  lda f:LOGT,x
  clc
  adc lco
  sec
  sbc #LBIAS-EXPZ
  bcc mzz
  tax
  lda exptab,x
  ldx sco
  beq mneg
mz: rts
mzz: lda #0
  rts
mneg: eor #$FFFF
  inc
  rts
mulsin:
  cmp #0
  beq mz
  bmi :+
  asl
  tax
  lda f:LOGT,x
  clc
  adc lsi
  sec
  sbc #LBIAS-EXPZ
  bcc mzz
  tax
  lda exptab,x
  ldx ssi
  bne mneg
  rts
: eor #$FFFF
  inc
  asl
  tax
  lda f:LOGT,x
  clc
  adc lsi
  sec
  sbc #LBIAS-EXPZ
  bcc mzz
  tax
  lda exptab,x
  ldx ssi
  beq mneg
  rts

; ---------- the floor ----------
floor:                  ; the matrices for the angle and the height of the camera
  lda camh
  cmp #1024
  bcc :+
  lda #1023
: asl
  tax
  lda f:LOGT,x
  sta lh
  lda r_a
  jsr trig
  lda lco
  sta cco
  lda lsi
  sta csi
  lda sco
  sta cs1
  lda ssi
  sta cs2
  lda m7o
  eor #BUFSZ
  sta m7o
  tay
  lda lh
  clc
  adc cco
  sec
  sbc #2112
  sta lk
  lda cs1
  bne :+
  jsr m7_cosp
  bra :++
: jsr m7_cosn
: lda lh
  clc
  adc csi
  sec
  sbc #2112
  sta lk
  lda cs2
  bne :+
  jsr m7_sinp
  bra :++
: jsr m7_sinn
: lda r_x
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7x
  sec
  sbc #128
  sta bg1x
  lda r_y
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sta m7y
  sec
  sbc #YC
  sta bg1y
  lda r_a               ; the horizon goes round twice
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sta bg2x
  lda m7o
  inc
  sta m7r
  rts

; what is under the point u0,u1 (64 = 1 dot): A = its material
under:
  lda tk+TK::matbk*2
  sta p1+2
  lda tk+TK::mats*2
  sta p1
  lda u1                ; row of 8 dots * 128
  lsr
  lsr
  and #$3F80
  sta u2
  lda u0
  xba
  lsr
  and #$007F
  ora u2
  tay
  lda [p1],y
  and #$00FF
  rts

; moves racer X at its speed towards r_m: u0,u1 = the new place
ahead:
  phx
  lda r_m,x
  jsr trig
  plx
  phx
  lda r_s,x
  xba
  and #$00FF
  asl
  sta u3                ; (its 9 upper bits)
  lda r_s,x
  and #$0080
  beq :+
  inc u3
: lda u3
  jsr mulsin
  plx
  clc
  adc r_x,x
  sta u0
  phx
  lda u3
  jsr mulcos
  plx
  eor #$FFFF
  sec
  adc r_y,x
  sta u1
  rts

; from angle A to the angle u0, no more than u1 at a time: A = the new one
turnto:
  sta u2
  lda u0
  sec
  sbc u2
  bmi @n
  cmp u1
  bcc :+
  lda u1
: clc
  adc u2
  rts
@n: eor #$FFFF
  inc
  cmp u1
  bcc :+
  lda u1
: eor #$FFFF
  sec
  adc u2
  rts

; direction and distance from racer X to its next point: u0 = angle, u1 = how far (across + down)
aim:
  lda r_n,x
  asl
  asl
  asl
  adc tk+TK::nodes*2
  tay
  lda [p0],y
  sec
  sbc r_x,x
  cmp #$8000            ; round the map
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  clc
  adc lanes,x           ; each one by its own side
  sta t0
  bpl :+
  eor #$FFFF
  inc
: sta u1
  iny
  iny
  lda [p0],y
  sec
  sbc r_y,x
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  clc
  adc lanes+2,x
  sta t1
  bpl :+
  eor #$FFFF
  inc
: clc
  adc u1
  sta u1                ; 4 = 1 dot
  phx
  jsr atan
  plx
  clc
  adc #64
  and #$00FF
  xba
  sta u0
  rts
lanes: .word 0,40,65496,65476,56,16,0
next_node:              ; racer X goes on to the next point
  lda r_n,x
  bne :+
  inc r_l,x             ; the finish line
: inc
  cmp tk+TK::nnode*2
  bcc :+
  lda #0
: sta r_n,x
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
  cpx #TK::gridend*2
  bne :-
  ldx #0                ; the things, at hand
  ldy tk+TK::objs*2
@ob: txa
  lsr
  cmp tk+TK::nobj*2
  bcs @oe
  and #7
  sta osk,x
  lda [p0],y
  sta ox,x
  iny
  iny
  lda [p0],y
  sta oy,x
  iny
  iny
  lda [p0],y
  sta os,x
  iny
  iny
  lda [p0],y
  sta okd,x
  iny
  iny
  lda [p0],y
  sta oz,x
  iny
  iny
  inx
  inx
  bra @ob
@oe:
  A8                    ; first the map and the squares of the floor, that share the same half of the memory
  stz $2115
  A16
  stz $2116
  lda tk+TK::map*2
  sta $4302
  lda #$1800
  sta $4300
  lda #16384
  sta $4305
  A8
  lda tk+TK::mapbk*2
  sta $4304
  lda #1
  sta $420B
  lda #$80
  sta $2115
  A16
  stz $2116
  lda tk+TK::tiles*2
  sta $4302
  lda #$1900
  sta $4300
  lda tk+TK::tilesz*2
  sta $4305
  A8
  lda tk+TK::tilebk*2
  sta $4304
  lda #1
  sta $420B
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
  lda p0+2              ; (the data of the track, for later)
  pha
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
  pla
  sta p0+2
  stz p0
  stz spr
  lda lv+LV::sprbk*2
  sta spr+2
  lda #$4000
  sta dynv
  A8
  lda #$09
  sta $2105
  lda #$02              ; sprites from $4000
  sta $2101
  lda #(V_MAP1>>8)|1
  sta $2107
  sta $2108
  lda #(V_MAP3>>8)
  sta $2109
  lda #$66
  sta $210B
  sta $210C
  stz $212D
  stz $2106
  stz $2130
  stz $2131
  stz $211A             ; past the edge the map begins again
  stz $4310             ; matrices, two lists that change; mode and layers, two fixed ones
  lda #$03
  sta $4310
  sta $4320
  lda #$1B
  sta $4311
  lda #$1D
  sta $4321
  stz $4314
  stz $4324
  stz $4330
  stz $4350
  lda #$05
  sta $4331
  lda #$2C
  sta $4351
  lda #^EBK
  sta $4334
  sta $4354
  A16
  lda #modes
  sta $4332
  lda #layers
  sta $4352
  lda #$0016
  sta tmain
  stz skp
  stz skp+2
  stz pic_mode
  stz an_n
  stz hdn
  lda cfg+G+RC::skyy*2
  sta bg2y
  ldx #0
  ldy #0
@h: A8
  lda cfg+G+RC::top*2
  cpy #0
  beq :+
  lda lncnt-1,y
: sta m7ab,x
  sta m7cd,x
  sta m7ab+BUFSZ,x
  sta m7cd+BUFSZ,x
  A16
  inx
  inx
  inx
  inx
  inx
  iny
  cpy #M7N+1
  bne @h
  A8
  stz m7ab,x
  stz m7cd,x
  stz m7ab+BUFSZ,x
  stz m7cd+BUFSZ,x
  A16
  stz m7o
  lda lv+LV::pic*2
  jsr fx_load
  lda lv+LV::music*2
  jmp music
viewtab: .addr modes,layers,lncnt,m7_cosp,m7_cosn,m7_sinp,m7_sinn ; the horizon of all this can be moved
modes: .byte 64,$09,1,$07,0
layers: .byte 64,$16,1,$11,0

begin:                  ; everybody to the line
  ldx #0
: stz otaken,x
  inx
  inx
  cpx #128
  bne :-
  ldx #0
  txy
@p: lda tk+TK::grid*2,y ; where the editor put each one, along the road
  sta r_x,x
  lda tk+TK::grid*2+2,y
  sta r_y,x
  lda tk+TK::grid*2+4,y
  sta r_a,x
  sta r_m,x
  sta r_g,x
  stz r_s,x
  stz r_l,x
  stz r_n,x
  stz r_on,x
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
  lda tk+TK::mode*2
  beq :+
  lda tk+TK::zfloor*2
  jsr x64
: sta r_z
  stz r_vz
  stz bst
  stz sink
  stz lean
  stz over
  stz won
  stz nhit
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
  lda tk+TK::camh*2
  sta camh
  lda #$FFFF
  ldx #14
: sta hudc,x
  dex
  dex
  bpl :-
  rts
x64: asl
  asl
  asl
  asl
  asl
  asl
  rts

.else
.include "road.inc"
.endif
game_start:
  AXY16
  ldx #$1FFF
  txs
  lda cfg+G+RC::lives*2
  sta lives
  lda cfg+G+RC::start*2
  ldy cfg+CFG::boot*2
  beq :+
  tya
  dec
: ldy demo
  beq :+
  lda cfg+G+RC::demolen*2
  sta demot
  lda demon
  inc
  cmp cfg+CFG::nlev*2
  bcc @dn
  lda #0
@dn: sta demon
: jsr load_track
again:
  jsr begin
  jsr camera
  jsr things
  jsr hud
  lda #0
  sta go
  lda #200
  ldy demo
  bne :+
  sta go
.ifdef ROAD
: lda #$000E
.else
: lda #$002E            ; the lists of the lines: matrices, mode and layers
.endif
  A8
  sta hdman
  A16
  lda bright
  pha
  jsr fade_in
  pla
  stz lag
main:
  jsr do_pause
  jsr turn1
.ifdef ROAD
  ldy lag               ; it was late: as many turns without drawing (at most three)
  stz lag
  cpy #4
  bcc @lt
  ldy #3
@lt: tya
  beq @nl
  phy
  stz padn
  lda pad
  sta prevpad
  jsr turn1
  ply
  dey
  bra @lt
@nl:
.else
  lda lag               ; it was late: another turn without drawing, so that time does not slow down
  beq :+
  stz lag
  stz padn
  lda pad
  sta prevpad
  lda demo
  bne :+
  jsr turn1
:
.endif
  jsr camera
  jsr things
  jsr hud
  lda demo
  beq :+
  jsr demo_chk
: jsr wait
  lda over
  beq main
  cmp #260
  bcs raced
  cmp #60
  bcc main
  jsr pressed
  beq main
  bra raced
turn1:                  ; one turn of the game
  lda over
  beq :+
  inc over
: lda go
  beq :+
  jsr count
: lda demo
  beq :+
  lda msgt
  bne :+
  lda #29
  ldy #100
  jsr message
: jsr driver
  jsr rivals
  jsr clock
  lda msgt
  beq :+
  dec msgt
  bne :+
  jsr msg_off
: rts
raced:
  lda BN_ON
  beq :+
  jsr fade_out
  jmp bn_end
: lda demo
  bne to_title
  jsr fade_out
  lda won
  beq @lost
  lda tm                ; the best times: they are kept upside down, so that more is better
  asl
  asl
  sta t0
  asl
  asl
  asl
  asl
  sec
  sbc t0                ; *60
  clc
  adc ts
  eor #$FFFF
  sta rvh
  lda tf
  eor #$FFFF
  sta rvl
  lda track
  jsr rec_new
  lda track             ; the next one
  inc
  cmp cfg+CFG::nlev*2
  bcc :+
  jmp ending
: jsr load_track
  jmp again
@lost:
  dec lives
  bne :+
  jmp gameover
: lda track
  jsr load_track
  jmp again
to_title:
  jsr fade_out
  jmp title
to_recs:
  jsr fade_out
  jmp rec_loop
rec_fmt:                ; minutes, seconds and hundredths
  lda rvl
  eor #$FFFF
  sta t4
  asl
  asl
  adc t4
  sta $4204
  A8
  lda #3
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4214
  ldy #2
  jsr txt_num
  lda #'.'
  jsr @p
  lda rvh
  eor #$FFFF
  sta $4204
  A8
  lda #60
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4214
  pha
  lda $4216
  ldy #2
  jsr txt_num
  lda #':'
  jsr @p
  pla
  ldy #2
  jmp txt_num
@p: clc                 ; a letter, to the left
  adc t0
  jsr txt_put
  dex
  dex
  dex
  dex
  rts
demo_chk:
  lda padn
  ora mbt
  bne @o
  dec demot
  beq @r
  rts
@r: pla
  bra to_recs
@o: pla
  jmp to_title

count:                  ; three, two, one
  dec go
  lda go
  cmp #180
  beq @3
  cmp #120
  beq @2
  cmp #60
  beq @1
  cmp #0
  beq @go
  rts
@3: lda #$0033
  bra @n
@2: lda #$0032
  bra @n
@1: lda #$0031
@n: pha
  jsr msg_off
  pla
  ora #$2400
  ldx #5*64+31
  dex
  jsr txt_put
  lda #1
  jmp sfx
@go: lda cfg+G+RC::sboost*2
  jsr sfx
  lda #18
  ldy #60
message:                ; text A for Y frames
  sty msgt
  pha
  jsr msg_off
  ply
  ldx #5*64
  lda #$2400
  sta t0
  jmp txt_center
msg_off:
  ldx #5*64
  jmp row_clear

clock:
  lda go
  ora over
  ora demo
  bne @x
  inc tf
  lda tf
  cmp #60
  bcc @x
  stz tf
  inc ts
  lda ts
  cmp #60
  bcc :+
  stz ts
  inc tm
: lda tk+TK::limit*2
  beq @x
  dec left
  bne :+
  lda #22               ; out of time
  jmp finish0
: lda left
  cmp #10
  bcs @x
  lda #1
  jsr sfx
@x: rts
finish0:                ; it ends without winning. A = what it says
  stz won
  bra fin
finish1: ldy #1
  sty won
fin: ldy #1
  ldx won
  beq :+
  pha
  phy
  lda tk+TK::ptwin*2
  jsr bn_add
  ply
  pla
: sty over
  ldy #400
  jmp message

; ---------- the player ----------
.ifndef ROAD
driver:
  ldx #0
  lda sink
  beq :+
  jmp sinking
: jsr buttons
  lda go
  beq :+
  stz u4
: jsr steer
  jsr speed
  jsr grip
  jsr advance
  jsr route
  rts

buttons:                ; u4 = what is pressed. In the demonstration and after the end it goes by itself
  lda pad
  ldy tk+TK::auto*2
  beq :+
  ora #$8000
: sta u4
  lda demo
  ora over
  beq @x
  ldx #0
  jsr aim
  lda #$8000
  sta u4
  lda u0
  sec
  sbc r_a
  ldy #$0100
  cmp #$8000
  bcc :+
  eor #$FFFF
  ldy #$0200
: cmp #$0280
  bcc @x
  sty u3
  cmp #$1000            ; a tight one: without the gas
  bcs :+
  lda #$8000
  tsb u3
: lda u3
  sta u4
@x: rts

steer:                  ; lean goes little by little from -8 to 8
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
  beq @o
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
@t: lda r_s             ; standing still it does not turn
  beq @o
  lda lean
  beq @o
  bpl :+
  eor #$FFFF
  inc
: tay
  lda #0
: clc
  adc cfg+G+RC::turn*2
  dey
  bne :-
  sta u0
  lda u4                ; with L or R, tighter
  and #$0030
  beq :+
  lda u0
  lsr
  clc
  adc u0
  sta u0
: lda r_s               ; slow, less
  cmp #64*128
  bcs :+
  lsr u0
: lda lean
  bmi :+
  lda r_a
  clc
  adc u0
  sta r_a
  rts
: lda r_a
  sec
  sbc u0
  sta r_a
@o: rts

.endif
speed:
  lda cfg+G+RC::vmax*2
  sta u3
  lda tk+TK::mode*2
  bne @lim
  lda r_z
  bne @lim
  lda r_mat
  beq @off
  cmp #MAT::sand
  bne @lim
  lda u3
  lsr
  lsr
  sta u3
  bra @lim
@off: lda cfg+G+RC::offroad*2 ; of 256
  tay
  lda u3
  jsr mulu              ; * Y / 128
  lsr
  eor #$FFFF
  sec
  adc u3
  sta u3
@lim:
  lda u4                ; a turbo of the ones that are kept
  and padn
  and #$0080
  beq :+
  lda tur
  beq :+
  lda bst
  bne :+
  dec tur
  jsr boost
: lda bst
  beq @nb
  dec bst
  lda u3
  lsr
  lsr
  clc
  adc u3
  cmp #$FE00
  bcc :+
  lda #$FE00
: sta u3
  lda r_s
  clc
  adc cfg+G+RC::boost*2
  bcs @mx
  cmp u3
  bcs @mx
  sta r_s
  rts
@mx: lda u3
  sta r_s
  rts
@nb:
  lda u4
  bit #$4000            ; Y: brake
  bne @br
  bit #$8000            ; B: go
  beq @free
  lda r_s
  cmp u3
  bcs @slow
  adc cfg+G+RC::accel*2
  cmp u3
  bcc :+
  lda u3
: sta r_s
  rts
@slow: lda r_s          ; faster than it can: it comes down little by little
  sec
  sbc #160
  cmp u3
  bcs :+
  lda u3
: sta r_s
  rts
@br: lda r_s
  sec
  sbc cfg+G+RC::brake*2
  bcs :+
  lda #0
: sta r_s
  rts
@free: lda r_s
  sec
  sbc #100
  bcs :+
  lda #0
: sta r_s
  cmp u3
  bcs @slow
  rts
boost:
  lda #45
  sta bst
  lda cfg+G+RC::sboost*2
  jmp sfx

.ifndef ROAD
grip:                   ; where it goes follows where it looks
  lda r_a
  sta u0
  lda cfg+G+RC::grip*2
  ldy r_mat
  cpy #MAT::ice
  bne :+
  lda #0
: asl
  tay
  lda grips,y
  sta u1
  lda r_m
  jsr turnto
  sta r_m
  rts
grips: .word $0060,$00C0,$0180,$0300,$2000

advance:
  lda tk+TK::mode*2
  bne @fly
  lda r_z
  beq @road
  lda r_vz              ; in the air
  sec
  sbc #10
  sta r_vz
  clc
  adc r_z
  sta r_z
  bpl @go
  stz r_z
  stz r_vz
  lda cfg+G+RC::sbump*2
  jsr sfx
  bra @road
@fly: lda u4            ; up and down
  and #$0C00
  beq @go
  and #$0400
  bne :+
  lda r_z
  clc
  adc cfg+G+RC::climb*2
  bra @z
: lda r_z
  sec
  sbc cfg+G+RC::climb*2
  bcs @z
  lda #0
@z: cmp cfg+G+RC::zmax*2
  bcc :+
  lda cfg+G+RC::zmax*2
: sta u0
  lda tk+TK::zfloor*2
  jsr x64
  cmp u0
  bcs :+
  lda u0
: sta r_z
@go: lda hits
  beq :+
  dec hits
: ldx #0
  jsr ahead
  lda u0
  sta r_x
  lda u1
  sta r_y
  stz r_mat
  inc r_mat
  rts
@road:
  ldx #0
  jsr ahead
  jsr under
  cmp #MAT::wall
  bne @ok
  lda r_y               ; against a wall: along it if one can
  ldy u1
  sta u1
  phy
  jsr under
  ply
  cmp #MAT::wall
  bne @side
  sty u1
  lda r_x
  sta u0
  jsr under
  cmp #MAT::wall
  bne @side
  lda r_y               ; fell from the air on the other side: back to the road
  sta u1
  jsr under
  cmp #MAT::wall
  bne :+
  lda #30
  sta sink
  rts
: lda r_s
  lsr
  lsr
  sta r_s
  lda r_m               ; head on: back
  eor #$8000
  sta r_m
  bra @hit
@side: lda u0
  sta r_x
  lda u1
  sta r_y
  lda r_s
  lsr
  lsr
  lsr
  sta u0
  lda r_s
  sec
  sbc u0
  sta r_s
@hit: lda hits
  bne :+
  lda #12
  sta hits
  lda cfg+G+RC::sbump*2
  jsr sfx
  lda #4
  sta shake
: rts
@ok: ldy u0
  sty r_x
  ldy u1
  sty r_y
  ldy hits
  beq :+
  dec hits
: cmp r_mat
  beq @x
  sta r_mat
  cmp #MAT::water
  bne :+
  lda #50
  sta sink
  lda cfg+G+RC::swater*2
  jmp sfx
: cmp #MAT::turbo
  bne :+
  jmp boost
: cmp #MAT::jump
  bne @x
  lda r_s               ; faster, higher
  xba
  and #$00FF
  clc
  adc #60
  sta r_vz
  sta r_z
@x: rts

sinking:                ; in the water: back to the road
  dec sink
  bne @x
  lda r_n
  beq :+
  dec
: asl
  asl
  asl
  adc tk+TK::nodes*2
  tay
  lda [p0],y
  sta r_x
  iny
  iny
  lda [p0],y
  sta r_y
  stz r_s
  ldx #0
  jsr aim
  lda u0
  sta r_a
  sta r_m
  stz r_mat
@x: rts

route:                  ; laps, rings and the place
  lda tk+TK::noring*2
  beq :+
  rts
:   lda tk+TK::mode*2     ; in a race, every four frames is enough
  bne :+
  lda frame
  and #3
  beq :+
  rts
: lda r_n
  pha
  lda #4
  ldy tk+TK::mode*2
  beq :+
  lda #1                ; the rings, one by one
: sta u4
@l: ldx #0
  jsr aim
  lda #104*4
  ldy tk+TK::mode*2
  beq :+
  lda #44*4
: cmp u1
  bcs @got
  lda r_n               ; perhaps it went a little further on
  inc
  cmp tk+TK::nnode*2
  bcc :+
  lda #0
: sta r_n
  dec u4
  bne @l
  pla
  sta r_n
  lda tk+TK::mode*2     ; flying: a ring that stays behind is lost
  beq @o
  lda u1
  cmp #130*4
  bcs @o
@miss: lda u0
  sec
  sbc r_a
  clc
  adc #$4000
  bpl @o
  jsr next_node
  jmp @lap
@o: rts
@got: lda tk+TK::mode*2
  beq @adv
  jsr ringz             ; at its height?
  bcc @adv
  pla
  bra @miss
@adv: ply               ; did it go over the line? (looking further on)
  lda r_n
  beq :+
  sty u3
  cmp u3
  bcs :+
  inc r_l
: ldx #0
  jsr next_node
  lda tk+TK::mode*2
  beq @lap
  lda cfg+G+RC::sring*2
  jsr sfx
  inc coins
  lda tk+TK::ptring*2
  jsr bn_add
  lda tk+TK::limit*2    ; each ring gives time
  beq @lap
  lda left
  clc
  adc tk+TK::rtime*2
  cmp #999
  bcs @lap
  sta left
@lap:
  lda over
  bne @x
  lda r_l
  cmp hudc
  beq @x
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
  lda over
  bne @x
  lda tk+TK::need*2
  beq @w
  ldy tk+TK::mode*2
  beq :+
  cmp coins
  beq @w
  bcc @w
  bra @lose
:   cmp place
  bcs @w
@lose: lda #25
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
ringz:                  ; carry clear: the ring is at the height of the player
  lda r_n
  asl
  asl
  asl
  adc tk+TK::nodes*2
  adc #4
  tay
  lda [p0],y
  sec
  sbc r_z
  bpl :+
  eor #$FFFF
  inc
: cmp #22*64
  rts

; ---------- the others ----------
rivals:
  lda #1
  sta u4                ; place of the player
  ldx #2
@l: lda r_on,x
  bne :+
  jmp @n
: lda go
  beq :+
  jmp @n
: txa                   ; each one looks at the route every four frames
  lsr
  eor frame
  and #3
  bne @mv
  jsr aim
  lda u0
  sta r_g,x
  lda u1
  cmp #52*4
  bcc @got
  cmp #150*4            ; one that stays behind is not worth turning round for
  bcs @mv
  lda u0
  sec
  sbc r_a,x
  clc
  adc #$4000
  bpl @mv
@got: jsr next_node
@mv:
  lda r_g,x
  sta u0
  sec                   ; the more it has to turn, the tighter and the slower
  sbc r_a,x
  bpl :+
  eor #$FFFF
  inc
: sta u5
  lsr
  lsr
  lsr
  lsr
  adc #$0140
  sta u1
  lda r_a,x
  jsr turnto
  sta r_a,x
  sta r_m,x
  lda tk+TK::rspeed*2   ; the ones behind try harder, the ones ahead wait a little
  sta u3
  txa
  asl
  asl
  asl
  asl
  asl
  asl
  asl
  sta u2
  lda u3
  sec
  sbc u2
  sta u3
  jsr isahead
  bcc @beh
  lda u3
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
@beh: lda u3
  lsr
  lsr
  lsr
  clc
  adc u3
  sta u3
@sp: lda u5
  cmp #$0800
  bcc @s1
  cmp #$1800
  lda u3
  bcs :+
  lsr
: lsr
  sta u2
  lda u3
  sec
  sbc u2
  sta u3
@s1: lda r_s,x
  cmp u3
  bcs @dn
  adc #300
  bra @st
@dn: sbc #400
  bcc :+
  cmp u3                ; (not below what it wants)
  bcs @st
  lda u3
  bra @st
:
  bcs @st
  lda #0
@st: sta r_s,x
  jsr ahead
  lda u0
  sta r_x,x
  lda u1
  sta r_y,x
  jsr touch
@n: inx
  inx
  cpx #NR
  beq :+
  jmp @l
: lda go
  ora over
  bne :+
  lda u4
  sta place
: rts

isahead:                ; carry set: racer X goes before the player
  lda r_l,x
  cmp r_l
  bne @r
  lda r_n,x
  bne :+
  lda tk+TK::nnode*2
: sta u2
  lda r_n
  bne :+
  lda tk+TK::nnode*2
: cmp u2
  beq @no
  lda u2
  cmp r_n
  rts
@no: clc
@r: rts

touch:                  ; the player and racer X push each other
  lda r_z
  ora sink
  bne @x
  lda r_x,x
  sec
  sbc r_x
  sta u0
  bpl :+
  eor #$FFFF
  inc
: cmp #18*64
  bcs @x
  sta u2
  lda r_y,x
  sec
  sbc r_y
  sta u1
  bpl :+
  eor #$FFFF
  inc
: cmp #18*64
  bcs @x
  adc u2
  cmp #24*64
  bcs @x
  lda u0                ; an eighth of the way, each one to its side
  jsr asr3
  sta u2
  clc
  adc r_x,x
  sta r_x,x
  lda r_x
  sec
  sbc u2
  sta r_x
  lda u1
  jsr asr3
  sta u2
  clc
  adc r_y,x
  sta r_y,x
  lda r_y
  sec
  sbc u2
  sta r_y
  lda hits
  bne @x
  lda #16
  sta hits
  lda cfg+G+RC::sbump*2
  jsr sfx
@x: rts
asr3: cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts

; ---------- what is seen ----------
camera:
  lda tk+TK::mode*2
  beq :+
  lda r_z               ; flying, the higher the further
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  clc
  adc tk+TK::camh*2
  sta camh
: jsr floor
  lda cco               ; the angle of the camera stays for the drawings
  sta lco
  lda csi
  sta lsi
  lda cs1
  sta sco
  lda cs2
  sta ssi
  rts

sorted:                 ; the thing in X, at the distance with logarithm A, into its list
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$00FE
  tay
  lda bk,y
  sta v_nx,x
  txa
  inc                   ; (0 = nothing)
  sta bk,y
  inx
  inx
  stx vn
  rts

things:                 ; everything standing on the floor, from near to far
  stz vn
  ldx #BKN
: stz bk+BK0,x
  dex
  dex
  bpl :-
  ldx #2
@r: lda r_on,x
  beq @rn
  phx
  lda r_y,x
  jsr d64
  sta u1
  lda r_x,x
  jsr d64
  sta u0
  stz u2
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
  lda r_a,x             ; the side that is seen: 8 directions
  sec
  sbc r_a
  clc
  adc #$1000
  xba
  lsr
  lsr
  lsr
  lsr
  lsr
  and #7
  jsr side
  jsr place3
  plx
@rn: inx
  inx
  cpx #NR
  bne @r
  lda tk+TK::mode*2
  beq :+
  lda tk+TK::noring*2
  bne :+
  jsr rings
: ldx #0
  lda tk+TK::nobj*2
  beq @oe
  asl
  sta t9
@o: dec osk,x           ; out of sight: it can wait
  bmi @do
@on: inx
  inx
  cpx t9
  bcc @o
  bra @oe
@do: lda otaken,x
  bne @on
  phx
  lda ox,x
  sta u0
  lda oy,x
  sta u1
  lda os,x
  sta u3
  lda oz,x
  sta u2
  stz u4
  stz t8
  lda okd,x             ; the ones that move
  xba
  and #$00FF
  beq :+
  jsr sway
: jsr place3
  plx
  bcc :+
  lda okd,x
  sta t8
  phx
  jsr take
  plx
  lda tk+TK::nobj*2
  asl
  sta t9
: lda why
  sta osk,x
  bra @on
@oe:
  ldx vn                ; the player, always there
  lda #$FFFF
  sta v_id,x
  lda lh
  jsr sorted
  jmp paint
sway:                   ; thing X: 1 from side to side, 2 up and down, 3 round
  sta t7
  txa                   ; each one at its own time
  asl
  asl
  asl
  clc
  adc frame
  and #$00FF
  tay
  phy
  lda #36
  jsr smul
  ply
  sta t6
  lda t7
  cmp #2
  beq @v
  cmp #3
  bne @s
  tya
  clc
  adc #64
  and #$00FF
  tay
  lda #36
  jsr smul
  clc
  adc u1
  and #1023
  sta u1
@s: lda u0
  clc
  adc t6
  and #1023
  sta u0
  rts
@v: lda t6
  clc
  adc #36
  adc u2
  sta u2
  rts
d64: lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  rts
side:                   ; direction A: u4 = first frame, t8 = mirrored
  stz t8
  cmp #5
  bcc :+
  eor #7
  inc
  inc t8
: sta u4
  asl
  asl
  adc u4
  sta u4
  rts

rings:                  ; the next three
  lda r_n
  ldy #3
@l: pha
  phy
  asl
  asl
  asl
  adc tk+TK::nodes*2
  tay
  lda [p0],y
  jsr d64
  sta u0
  iny
  iny
  lda [p0],y
  jsr d64
  sta u1
  iny
  iny
  lda [p0],y
  jsr d64
  sec
  sbc #9
  bpl :+
  lda #0
: sta u2
  lda #S_RING
  sta u3
  stz u4
  stz t8
  jsr place3
  ply
  pla
  inc
  cmp tk+TK::nnode*2
  bcc :+
  lda #0
: dey
  bne @l
  rts

; the thing u3 (frame u4, mirrored t8) at u0,u1 and height u2: into the list if it is seen. Carry set if it is on the player
place3:
  stz why
  lda u1                ; from the player, the short way round
  sec
  sbc m7y
  clc
  adc #512
  and #1023
  sec
  sbc #512
  sta t1
  lda u0
  sec
  sbc m7x
  clc
  adc #512
  and #1023
  sec
  sbc #512
  sta t0
              ; how far ahead
  jsr mulsin
  sta t2
  lda t1
  jsr mulcos
  eor #$FFFF
  sec
  adc t2
  sta t2
  bmi :+
  cmp #1000
  bcc :++
@far: lda #12           ; it takes a while to be seen from there
  sta why
  clc
  rts
: cmp #$FFFF-160
  bcc @far
: lda t0                ; and to the right
  jsr mulcos
  sta t3
  lda t1
  jsr mulsin
  clc
  adc t3
  sta t3
  lda t2
  clc
  adc camh
  cmp #12
  bmi @nn
  cmp #1024
  bcs @nn
  asl
  tax
  lda lh
  clc
  adc cfg+G+RC::lfoc*2 ; (+EXPZ)
  sec
  sbc f:LOGT,x
  tax
  lda exptab,x
  sta t4                ; lines under the horizon
  cmp #14
  bcc @far
  cmp #230
  bcc @in
@nn: clc
  rts
@in:
  asl
  tax
  lda f:LOGT,x
  sta t5
  lda t3
  jsr scaled
  clc
  adc #128
  sta t3
  adc #48
  cmp #256+96
  bcc :+
  lda #3                ; at the sides
  sta why
@no: clc
  rts
:
  lda u2
  beq :+
  jsr scaled
: eor #$FFFF
  sec
  adc t4
  clc
  adc cfg+G+RC::yh*2
  sta t6
  lda t5                ; its size
  sec
  sbc lh
  clc
  adc #LH0+EXPZ
  tax
  lda exptab,x
  ldy #0
  cmp #116
  bcs @z
  iny
  cmp #82
  bcs @z
  iny
  cmp #56
  bcs @z
  iny
  cmp #36
  bcs @z
  iny
@z: tya
  clc
  adc u4
  ldx vn
  cpx #MV-2
  bcs @no
  sta v_f,x
  lda t8
  sta v_fl,x
  lda t3
  sta v_x,x
  lda t6
  sta v_y,x
  lda u3
  sta v_id,x
  lda t5
  jsr sorted
  lda t2
  clc                   ; near the player?
  adc #14
  cmp #28
  bcs @no
  lda t3
  sec
  sbc #128-26
  cmp #52
  bcs @no
  sec
  rts
scaled:                 ; signed A as it is seen at that distance
  cmp #0
  beq @x
  bmi @m
  cmp #1024
  bcc :+
  lda #1023
: asl
  tax
  lda f:LOGT,x
  clc
  adc t5
  sec
  sbc lh
  clc
  adc #EXPZ
  tax
  lda exptab,x
@x: rts
@m: eor #$FFFF
  inc
  jsr scaled
  eor #$FFFF
  inc
  rts

take:                   ; the player is on thing X (in the stack): kind t8, at the height u2
  lda t8
  and #$00FF
  sta t8
  jeq @x
  lda sink
  ora over
  jne @x
  lda tk+TK::mode*2     ; flying, only at its height
  beq :+
  lda r_z
  jsr d64
  sec
  sbc u2
  clc
  adc #14
  cmp #52
  jcs @x
: lda t8
  cmp #1
  beq @solid
  lda 3,s               ; (its place in the list)
  tax
  inc otaken,x
  lda t8
  cmp #3
  beq @tur
  bcc @coin
  cmp #4
  beq @big
  lda left              ; time
  clc
  adc #5
  sta left
  lda cfg+G+RC::sring*2
  jmp sfx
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
@solid:
  lda tk+TK::mode*2
  bne :+
  lda r_z
  bne @x
: lda hits
  bne @x
  lda r_s
  lsr
  sta r_s
  lda t3                ; away from it
  cmp #128
  lda #$1800
  bcs :+
  lda #$E800
: eor #$FFFF
  inc
  clc
  adc r_a
  sta r_m
  lda #20
  sta hits
  lda #5
  sta shake
  lda cfg+G+RC::sbump*2
  jsr sfx
  jmp bn_hit
@x: rts

paint:                  ; near ones first
  jsr oam_begin
  stz s_pr
  ldy #0
@l: ldx bk+BK0,y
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
  cpy #BKN+2
  bne @l
  jmp oam_end
one:
  lda v_id,x
  bmi me
  cmp #S_RING
  bne :+
: sta t7
  lda v_f,x
  sta s_fr
  lda v_fl,x
  sta s_fl
  lda v_x,x
  sta t0
  lda v_y,x
  sta t1
  lda t7
sprite:                 ; drawing A with its feet at t0,t1
  asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  iny
  iny
  iny
  iny
  iny
  iny
  iny
  iny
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
me:                     ; the player: always at the same place, higher if it flies
  lda sink
  beq :+
  and #4
  beq @x
: lda lean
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
  lda r_z
  beq @d
  jsr d64
  sta u2
  lda cfg+G+RC::foc*2   ; at that height
  asl
  tax
  lda f:LOGT,x
  sta t5
  lda u2
  jsr scaled
  eor #$FFFF
  sec
  adc #YC+4
  sta t1
  jsr @d
  lda #128
  sta t0
  lda #YC+6
  sta t1
  stz s_fl
  ldx #0                ; the higher, the smaller
  lda u2
  cmp #36
  bcc :+
  inx
  cmp #72
  bcc :+
  inx
: stx s_fr
  lda #S_SHADOW
  jmp sprite
@d: lda #S_PLAYER
  jmp sprite
@x: rts

.endif
; ---------- the scoreboard ----------
hud:
  jsr bn_hud
  lda #$2000
  sta t0
  lda tk+TK::lend*2
  bne @p
  lda r_l
  bne :+
  lda #1
: cmp tk+TK::laps*2
  bcc :+
  lda tk+TK::laps*2
: cmp hudc
  beq @p
  sta hudc
  pha
  ldy #16
  ldx #66
  lda #$2C00
  sta t0
  jsr txt_str
  stx u0
  lda #$2000
  sta t0
  ldx #80
  pla
  ldy #1
  jsr txt_num
  ldx #82
  lda #$202F
  jsr txt_put
  ldx #84
  lda tk+TK::laps*2
  ldy #1
  jsr txt_num
@p: lda #$2000
  sta t0
  lda tk+TK::mode*2
  bne @rg
  lda tk+TK::nriv*2
  beq @t
  lda place
  cmp hudc+2
  beq @t
  sta hudc+2
  clc
  adc #$2430
  ldx #64+30*2-2
  jsr txt_put
  lda #$2400+'.'
  jsr txt_put
  bra @t
@rg: lda tk+TK::noring*2
  bne @t
  lda r_n               ; rings of this lap
  cmp hudc+2
  beq @t
  sta hudc+2
  ldy #21
  ldx #64+21*2
  lda #$2C00
  sta t0
  jsr txt_str
  lda #$2000
  sta t0
  ldx #64+30*2
  lda coins
  ldy #3
  jsr txt_num
@t: lda tk+TK::limit*2
  beq @clk
  lda left
  cmp hudc+4
  bne :+
  jmp @sp
: sta hudc+4
  ldy #20
  ldx #192+2
  lda #$2C00
  sta t0
  jsr txt_str
  lda #$2000
  sta t0
  ldx #192+11*2
  lda left
  ldy #3
  jsr txt_num
  bra @sp
@clk: lda ts
  cmp hudc+4
  beq @sp
  sta hudc+4
  lda #$2000
  sta t0
  ldx #192+2
  lda tm
  ldy #1
  jsr txt_num
  ldx #192+4
  lda #$203A
  jsr txt_put
  ldx #192+8
  lda ts
  ldy #2
  jsr txt_num
@sp: lda frame          ; the speed, now and then
  and #7
  bne @tu
  lda r_s
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr                   ; 0-511
  cmp hudc+6
  beq @tu
  sta hudc+6
  ldx #192+30*2
  ldy #3
  jsr txt_num
@tu: lda tur
  cmp #6
  bcc :+
  lda #5
: cmp hudc+8
  beq @x
  sta hudc+8
  sta u0
  ldx #192+20*2
  ldy #5
@tl: lda #0
  cpy u0
  beq :+
  bcs :++
: lda #$2809
: phy
  jsr txt_put
  ply
  dey
  bne @tl
@x: rts
