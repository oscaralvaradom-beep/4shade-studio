; SFCreator engine: point and click. A cursor, places that can be looked at, used or talked to, a hero that finds
; the way by itself, things that are carried, and small programs (rules) that say what happens.
.include "defs.inc"
.export viewtab : absolute
viewtab = 0
.export save_ok
.import inj

.enum AG                ; words of the header, from G on
  room0
  nitems
  items                 ; bank $81: name, description of each thing
  hidini                ; bank $81: places hidden at the start, 256 bytes
  grules
  grulesb
  herocol
  speed                 ; 4 words: one per size
  speed1
  speed2
  speed3
  height                ; of the hero, one per size
  height1
  height2
  height3
  hidle                 ; how long each frame of the hero lasts: standing, walking, talking
  hwalk
  htalk
  pnm                   ; drawn panel (0: none): its map, its drawings in two pieces, its colours
  pnmb
  pna
  pnab
  pnal
  pnb
  pnbb
  pnbl
  pnbd
  pnc
  pncb
  lnal                  ; the words of the panel: 0 left, 1 middle, 2 right, and how many pixels lower
  lnv
.endenum
MASK   = BIG            ; where one can walk: a byte per square of 8, 64 per row
PAR    = BIG+$800       ; how each square was reached
QUE    = BIG+$1000
PATH   = BIG+$2000
S_CUR  = 0
S_HERO = 1              ; 4 sizes
S_ITEM = 5
MAXSP  = 32
.enum SP                ; a place, 32 bytes
  flags = 0             ; 2 has a drawing, 4 way out
  xx = 2
  yy = 4
  ww = 6
  hh = 8
  wx = 10
  wy = 12
  face = 14
  name = 16
  spr = 18
  col = 20
  tspr = 22             ; drawing when it talks
  base = 24
  sx = 26
  sy = 28
.endenum

.segment "BSS"
st_b:                   ; what is saved
room: .res 2
sv_x: .res 2
sv_y: .res 2
face: .res 2            ; 0 right, 1 left, 2 front, 3 back
flags: .res 64
ninv: .res 2
inv: .res 48
hid: .res 256            ; a bit per place, 32 in each of the 64 rooms
st_e:
STN = st_e-st_b
r_w: .res 2             ; copy of the room's record
r_h: .res 2
r_x: .res 2
r_y: .res 2
r_ns: .res 2            ; places * 32
r_sp: .res 2
r_ru: .res 2
r_mk: .res 2
r_sc: .res 2
r_fm: .res 2
r_ft: .res 2
r_fb: .res 2
r_fs: .res 2
r_bl: .res 2
r_fw: .res 2
r_fv: .res 2            ; how fast the front layer goes, 32 = as the room
r_be: .res 8            ; strips of the background: row where each one ends (the last, 20) and how fast it goes
r_bv: .res 8
r_xf: .res 2            ; where the hero looks at the start
hxf: .res 2             ; hero, 1/64 of pixel
hyf: .res 2
hx: .res 2
hy: .res 2
hk: .res 2              ; size
wtx: .res 2
wty: .res 2
wpx: .res 2
wpy: .res 2
wn: .res 2              ; frames to the next point, 0 = still
wvx: .res 2
wvy: .res 2
pn: .res 2              ; points left
pfill: .res 2            ; behind the letters of the panel, and how they are written
pattr: .res 2
hmode: .res 2            ; what the hero does, time in this frame, frame 0-3
hcnt: .res 2
hph: .res 2
talk: .res 2            ; 0 nobody, 1 hero, 2 + place
curx: .res 2            ; cursor on the screen
cury: .res 2
curxf: .res 2
curv: .res 2
click: .res 2           ; 1 use, 2 look
hot: .res 2             ; what is under the cursor: 0 nothing, 1 + place, $80 + thing
hotl: .res 2
held: .res 2            ; thing in the hand + 1
heldl: .res 2
pend: .res 2            ; verb to do on arrival
pspot: .res 2
pitem: .res 2
ev_v: .res 2
ev_s: .res 2
ev_i: .res 2
pc: .res 2
busy: .res 2
cl: .res 8              ; first column loaded, for each strip of the background
invd: .res 2
nxr: .res 2             ; next room + 1
nxx: .res 2
nxy: .res 2
nxf: .res 2
askn: .res 2
asks: .res 2
askp: .res 16
drl: .res 40            ; actors to draw, and their height
dry: .res 40
drn: .res 2
los_n: .res 2
los_x: .res 2
los_y: .res 2
los_dx: .res 2
los_dy: .res 2
bst: .res 2
bsd: .res 2
qh: .res 2
qt: .res 2
sayt: .res 2
sayx: .res 2
sayy: .res 2
sayc: .res 2
nar: .res 2
tcx: .res 2
tcy: .res 2
.export pend,nxr,click,pn,room,hx,hy,curx,cury,hot,held,flags,inv,ninv,busy,wn,hid,talk,asks,askn

.segment "CODE"
bitw: .word 1,2,4,8,16,32,64,128,256,512,1024,2048,4096,8192,16384,32768

; ---------- numbers ----------
udiv:                   ; A / Y, both without sign. Rest in t1
  sty t0
  sta t2
  stz t1
  ldy #16
@l: asl t2
  rol t1
  lda t1
  cmp t0
  bcc :+
  sbc t0
  sta t1
  inc t2
: dey
  bne @l
  lda t2
  rts
sdiv:                   ; A with sign / Y
  cmp #0
  bpl udiv
  eor #$FFFF
  inc
  jsr udiv
  eor #$FFFF
  inc
  rts
abs:
  cmp #0
  bpl :+
  eor #$FFFF
  inc
: rts

; bit A of the table that starts at X: Z clear if it is on
tst_bit:
  jsr bitpos
  and a:$0000,x
  rts
set_bit:
  jsr bitpos
  ora a:$0000,x
  sta a:$0000,x
  rts
clr_bit:
  jsr bitpos
  eor #$FFFF
  and a:$0000,x
  sta a:$0000,x
  rts
bitpos:                 ; X = word, A = mask
  pha
  lsr
  lsr
  lsr
  and #$FFFE
  stx t0
  clc
  adc t0
  tax
  pla
  and #15
  asl
  tay
  lda bitw,y
  rts
spot_hid:               ; is place A (number) of this room hidden? Z clear = yes
  sta t0
  lda room
  asl
  asl
  asl
  asl
  asl
  ora t0
  ldx #.loword(hid)
  jmp tst_bit
has_item:               ; A = thing: Z clear = it is carried; X = where
  ldx #0
: cpx ninv
  bcs :+
  cmp inv,x
  beq :++
  inx
  inx
  bra :-
: lda #0
  rts
: lda #1
  rts

; ---------- the way ----------
cell:                   ; t0,t1 = point: X = its square. Z set = it is not walkable
  lda t1
  cmp #160
  bcs @no
  and #$00F8
  asl
  asl
  asl
  sta t2
  lda t0
  cmp #512
  bcs @no
  lsr
  lsr
  lsr
  ora t2
  tax
  lda f:MASK,x
  and #$00FF
  rts
@no: ldx #0
  lda #0
  rts
; can one go straight from the hero to wpx,wpy? Z clear = yes
sight:
  lda wpx
  sec
  sbc hx
  sta los_dx
  jsr abs
  sta t3
  lda wpy
  sec
  sbc hy
  sta los_dy
  jsr abs
  cmp t3
  bcs :+
  lda t3
: lsr
  lsr
  inc
  sta los_n
  tay
  lda los_dx
  xba
  and #$FF00
  lsr
  lsr
  sta t4
  lda los_dx
  bpl :+
  lda t4
  ora #$C000
  sta t4
: lda t4
  jsr sdiv
  sta los_dx
  ldy los_n
  lda los_dy
  xba
  and #$FF00
  lsr
  lsr
  sta t4
  lda los_dy
  bpl :+
  lda t4
  ora #$C000
  sta t4
: lda t4
  jsr sdiv
  sta los_dy
  lda hxf
  sta los_x
  lda hyf
  sta los_y
@l: lda los_x
  clc
  adc los_dx
  sta los_x
  jsr sh6
  sta t0
  lda los_y
  clc
  adc los_dy
  sta los_y
  jsr sh6
  sta t1
  jsr cell
  beq @no
  dec los_n
  bne @l
  lda #1
@no: rts
sh6: lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  rts

; hero to wtx,wty, or as near as possible
walk_to:
  stz pn
  stz wn
  lda wtx
  sta wpx
  sta t0
  lda wty
  sta wpy
  sta t1
  jsr cell
  beq @far
  stx t5
  jsr sight
  beq @far
  jmp go_wp
@far:
  ldx #1278             ; flood from the hero
  lda #$FFFF
: sta f:PAR,x
  dex
  dex
  bpl :-
  lda wtx
  lsr
  lsr
  lsr
  sta tcx
  lda wty
  lsr
  lsr
  lsr
  sta tcy
  lda hx
  sta t0
  lda hy
  sta t1
  jsr cell
  txa
  sta f:QUE
  sta bst
  sta t9
  A8
  lda #16
  sta f:PAR,x
  A16
  jsr cdist
  sta bsd
  stz qh
  lda #2
  sta qt
@pop: ldx qh
  cpx qt
  jcs @done
  lda f:QUE,x
  inx
  inx
  stx qh
  sta t9                ; this square
  ldy #0
@d: lda t9
  clc
  adc off8,y
  tax
  cpx #1280
  bcs @nd
  lda f:PAR,x
  and #$00FF
  cmp #$00FF
  bne @nd
  lda f:MASK,x
  and #$00FF
  beq @nd
  cpy #8                ; a diagonal needs both sides free
  bcc @ok
  phx
  lda t9
  clc
  adc sid1-8,y
  tax
  lda f:MASK,x
  and #$00FF
  beq @nx
  lda t9
  clc
  adc sid2-8,y
  tax
  lda f:MASK,x
  and #$00FF
  beq @nx
  plx
@ok:
  tya
  A8
  sta f:PAR,x
  A16
  txa
  ldx qt
  sta f:QUE,x
  inx
  inx
  stx qt
  phy
  jsr cdist
  ply
  cmp bsd
  bcs @nd
  sta bsd
  lda t8
  sta bst
  lda bsd
  beq @done
  bra @nd
@nx: plx
@nd: iny
  iny
  cpy #16
  bne @d
  jmp @pop
@done:                  ; back from the best one
  lda bsd
  beq :+
  lda bst               ; not the very place: the centre of the nearest square
  jsr centre
  sta wty
  stx wtx
: ldy #0
  lda bst
@t: cpy #400
  bcs @te
  tyx
  sta f:PATH,x
  iny
  iny
  tax
  sta t9
  lda f:PAR,x
  and #$00FF
  cmp #16
  bcs @te
  tax
  lda t9
  sec
  sbc off8,x
  bra @t
@te: sty pn
  cpy #4
  bcc @none
  jmp next_wp
@none: stz pn
  lda bst               ; it is in this same square
  bne :+
  rts
: lda wtx
  sta wpx
  lda wty
  sta wpy
  jmp go_wp
off8: .word 1,.loword(-1),64,.loword(-64),65,63,.loword(-63),.loword(-65)
sid1: .word 1,.loword(-1),1,.loword(-1)
sid2: .word 64,64,.loword(-64),.loword(-64)
cdist:                  ; how far square A is from the target
  sta t8
  and #63
  sec
  sbc tcx
  jsr abs
  sta t7
  lda t8
  lsr
  lsr
  lsr
  lsr
  lsr
  lsr
  sec
  sbc tcy
  jsr abs
  clc
  adc t7
  rts
centre:                 ; square A: X, A = its centre
  pha
  and #63
  asl
  asl
  asl
  ora #4
  tax
  pla
  lsr
  lsr
  lsr
  and #$00F8
  ora #4
  rts
next_wp:                ; the farthest point of the way that can be seen
  ldy #0
@l: cpy pn
  bcs @blind
  phy
  jsr point
  jsr sight
  bne @ok
  ply
  iny
  iny
  bra @l
@ok: ply
  sty pn
  jmp go_wp
@blind:
  lda pn
  beq @x
  dec
  dec
  sta pn
  tay
  jsr point
  jmp go_wp
@x: rts
point:                  ; point Y of the way to wpx,wpy
  cpy #0
  bne :+
  lda wtx
  sta wpx
  lda wty
  sta wpy
  rts
: tyx
  lda f:PATH,x
  jsr centre
  stx wpx
  sta wpy
  rts
go_wp:                  ; sets off to wpx,wpy
  lda wpx
  sec
  sbc hx
  sta t5
  jsr abs
  sta t3
  lda wpy
  sec
  sbc hy
  sta t6
  jsr abs
  asl
  cmp t3
  bcs :+
  lda t3
: asl
  asl
  asl
  asl
  asl
  asl
  sta t4
  lda hk
  asl
  tax
  lda cfg+G+AG::speed*2,x
  tay
  lda t4
  jsr udiv
  inc
  sta wn
  tay
  lda t5
  xba
  and #$FF00
  lsr
  lsr
  bit t5
  bpl :+
  ora #$C000
: jsr sdiv
  sta wvx
  ldy wn
  lda t6
  xba
  and #$FF00
  lsr
  lsr
  bit t6
  bpl :+
  ora #$C000
: jsr sdiv
  sta wvy
  jsr abs               ; which way it looks
  sta t3
  lda wvx
  jsr abs
  cmp t3
  bcc @v
  lda t5
  beq @x
  asl
  lda #0
  rol
  sta face
  rts
@v: lda t6
  asl
  lda #2
  adc #0
  sta face
@x: rts
walk_step:              ; one frame
  lda wn
  bne :+
  rts
: lda hxf
  clc
  adc wvx
  sta hxf
  jsr sh6
  sta hx
  lda hyf
  clc
  adc wvy
  sta hyf
  jsr sh6
  sta hy
  dec wn
  bne size
  lda wpx
  ldy wpy
  jsr put_hero
  lda pn
  beq size
  jmp next_wp
put_hero:               ; hero to A,Y
  sta hx
  jsr sl6
  sta hxf
  tya
  sta hy
  jsr sl6
  sta hyf
size:                   ; its size, from its height on the screen
  lda hy
  cmp #160
  bcc :+
  lda #159
: clc
  adc r_sc
  tay
  jsr data
  lda [p0],y
  and #$0003
  sta hk
  rts
sl6: asl
  asl
  asl
  asl
  asl
  asl
  rts
data:                   ; p0 = bank of the room
  lda lv+LV::datbk*2
  sta p0+2
  stz p0
  rts

; ---------- drawing ----------
sprite:                 ; A = number of the sprite, t0,t1 = where
  asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  jmp emit_frame
draw:
  lda hx                ; circles close on the hero
  sec
  sbc camx
  sta irx
  lda hy
  sec
  sbc #30
  bpl :+
  lda #0
: sta iry
  jsr oam_begin
  stz s_fl
  lda #$1000
  sta s_pr
  lda busy              ; the cursor, only when it is of use
  beq :+
  cmp #2
  bne @nocur
: lda curx
  sec
  sbc #7
  sta t0
  lda cury
  sec
  sbc #7
  sta t1
  ldx #0
  lda hot
  beq :+
  inx
: stx s_fr
  lda held
  beq :+
  dec
  clc
  adc #S_ITEM
  stz s_fr
  bra :++
: lda #S_CUR
: jsr sprite
@nocur:
  lda busy
  cmp #2
  beq @noinv
  ldx #0                ; what is carried
@i: cpx ninv
  bcs @noinv
  phx
  txa
  lsr
  tay
  lda inv,x
  pha
  jsr slotpos
  stz s_fr
  pla
  inc
  cmp held
  beq :+
  dec
  clc
  adc #S_ITEM
  jsr sprite
: plx
  inx
  inx
  bra @i
@noinv:
  jsr data
  stz drn               ; actors from front to back
  lda hy
  sta t4
  lda #$FFFF
  jsr @ins
  ldy r_sp
  ldx #0
@a: cpx r_ns
  bcs @ae
  lda [p0],y
  and #2
  beq @an
  phx
  phy
  txa
  lsr
  lsr
  lsr
  lsr
  lsr
  jsr spot_hid
  bne @ah
  ply
  phy
  tya
  clc
  adc #SP::base
  tay
  lda [p0],y
  sta t4
  ply
  phy
  tya
  jsr @ins
@ah: ply
  plx
@an: tya
  clc
  adc #32
  tay
  txa
  adc #32
  tax
  bra @a
@ae:
  ldx #0
@d: cpx drn
  bcs @de
  phx
  stz s_pr
  lda dry,x
  cmp r_bl
  bcc :+
  lda #$1000            ; in front of the front layer
  sta s_pr
: lda drl,x
  bpl @hero
  cmp #$FFFF
  beq @hero
  jsr actor
  bra @dn
@hero: jsr hero
@dn: plx
  inx
  inx
  bra @d
@de: jmp oam_end
@ins:                   ; actor A with its feet at t4
  sta t5
  ldx drn
  cpx #38
  bcs @ix
@il: cpx #0
  beq @ip
  lda dry-2,x
  cmp t4
  bcs @ip
  sta dry,x
  lda drl-2,x
  sta drl,x
  dex
  dex
  bra @il
@ip: lda t4
  sta dry,x
  lda t5
  sta drl,x
  inc drn
  inc drn
@ix: rts
actor:                  ; place at A (address): its drawing
  tax
  jsr data
  txa
  clc
  adc #SP::sx
  tay
  lda [p0],y
  sec
  sbc camx
  sta t0
  iny
  iny
  lda [p0],y
  sta t1
  txa
  clc
  adc #SP::spr
  tay
  txa                   ; does it talk?
  sec
  sbc r_sp
  lsr
  lsr
  lsr
  lsr
  lsr
  inc
  inc
  cmp talk
  bne :+
  iny
  iny
  iny
  iny
  lda [p0],y
  cmp #$FFFF
  bne @k
  dey
  dey
  dey
  dey
: lda [p0],y
@k: asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  stz s_fl
; Y = record: the frame of the moment
loopfr:
  phy
  iny
  iny
  lda [spr],y
  sta t6                ; frames
  cmp #2
  bcc @one
  tya
  clc
  adc #10
  tay
  lda [spr],y
  tay
  lda frame
  jsr udiv2
  ldy t6
  jsr udiv2
  lda t1x
  bra :+
@one: lda #0
: sta s_fr
  ply
  jmp emit_frame
udiv2:                  ; like udiv, but t0 and t1 are not touched
  ldx t0
  phx
  ldx t1
  phx
  jsr udiv
  pha
  lda t1
  sta t1x
  pla
  plx
  stx t1
  plx
  stx t0
  rts
hero:
  jsr herofr
  sta s_fr
  lda hk
  asl
  tax
  lda hy
  sec
  sbc cfg+G+AG::height*2,x
  sta t1
  lda hk
  clc
  adc #S_HERO
  asl
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  lda [spr],y           ; half its width
  clc
  adc #16
  lsr
  sta t2
  lda hx
  sec
  sbc camx
  sbc t2
  sta t0
  jmp emit_frame
; 36 frames: 12 standing, 12 walking, 12 talking; each 4 from the side, 4 from the front, 4 from behind
herofr:
  stz s_fl
  lda face
  cmp #1
  bne :+
  inc s_fl
: ldy #0                ; what it does: 0 stands, 2 walks, 4 talks
  lda talk
  cmp #1
  bne :+
  ldy #4
  bra @m
: lda wn
  beq @m
  ldy #2
@m: cpy hmode
  beq :+
  sty hmode             ; something else: from its first frame
  stz hcnt
  stz hph
  bra @f
: inc hcnt
  lda hcnt
  cmp cfg+G+AG::hidle*2,y
  bcc @f
  stz hcnt
  lda hph
  inc
  and #3
  sta hph
@f: lda hmode
  asl
  adc hmode             ; *6
  asl
  adc hph
  ldy face
  cpy #2
  bcc :+
  adc #3                ; carry is set: 4
  cpy #3
  bcc :+
  adc #3
: rts
.segment "BSS"
t1x: .res 2
.segment "CODE"
slotpos:                ; square Y of the bag: t0,t1
  tya
  ldx #180
  cmp #10
  bcc :+
  sbc #10
  ldx #204
: stx t1
  sta t2
  asl
  adc t2
  asl
  asl
  asl                   ; *24
  adc #12
  sta t0
  rts

; ---------- camera ----------
camera:                 ; follows the hero; brings the new columns
  lda hx
  sec
  sbc #128
  bpl :+
  lda #0
: sta t0
  lda r_w
  sec
  sbc #256
  cmp t0
  bcs :+
  sta t0
: lda t0
  sec
  sbc camx
  beq cam_x
  bmi @l
  cmp #32
  bcc :+
  lda #32
: lsr
  lsr
  lsr
  inc
  clc
  adc camx
  sta camx
  bra cam_x
@l: cmp #.loword(-32)
  bcs :+
  lda #.loword(-32)
: sec
  ror
  sec
  ror
  sec
  ror
  clc
  adc camx
  sta camx
cam_x:
  jsr depth
  ldx #0
@b: phx
  lda bandx,x
  jsr colof
  cmp cl,x
  beq @n
  bcc @u
  sbc cl,x
  cmp #5
  bcc @n
  lda cl,x              ; one more on the right
  clc
  adc #40
  inc cl,x
  bra @go
@u: dec cl,x
  lda cl,x
@go: cmp pic_w
  bcs @n
  jsr band_col
@n: plx
  lda r_be,x
  inx
  inx
  cmp #20
  bcc @b
  rts
colof:                  ; first column that must be there with the layer at A
  lsr
  lsr
  lsr
  sec
  sbc #2
  bpl :+
  lda #0
: rts
depth:                  ; where each strip and the front layer are for this place of the camera
  lda camx
  sta bg1x
  ldx #6
: lda r_bv,x
  jsr mulv
  sta bandx,x
  dex
  dex
  bpl :-
  ldx #6                ; (for the waves too)
: lda bandx,x
  sta fxbx,x
  dex
  dex
  bpl :-
  lda r_fv
  jsr mulv
  sta bg2x
  rts
fx_room:                ; what the effects of the screen need to know of this room
  ldx #6
: lda r_be,x
  asl
  asl
  asl
  sta fxbe,x
  dex
  dex
  bpl :-
  lda #160
  sta wve
  lda r_w
  sec
  sbc #257
  bcs :+                ; one of just a screen comes in on the other side: its columns -1 and 32
  ldx #V_MAP1
  ldy #V_MAP1+$41F
  jsr @col
  ldx #V_MAP1+31
  ldy #V_MAP1+$400
  jmp @col
: inc
  sta wvm
  rts
@col: A8
  lda #$81
  sta $2115
  A16
  lda #20
  sta t7
@c: stx $2116
  lda $2139             ; (the first reading only prepares it)
  lda $2139
  sty $2116
  sta $2118
  txa
  clc
  adc #32
  tax
  tya
  clc
  adc #32
  tay
  dec t7
  bne @c
  A8
  lda #$80
  sta $2115
  A16
  rts
a_tint: jsr getw        ; the screen takes a colour, little by little
  pha
  jsr getb
  pha
  jsr getb
  tay
  plx
  pla
  jmp fx_tint
a_wave: jsr getb        ; the background waves, or no longer
  pha
  jsr getb
  xba
  ora 1,s
  sta wvt
  jsr getw
  sta wvf
  jsr getb
  A8
  sta trk+1
  A16
  pla
  bne :+
  stz wvn
  jmp hdt_make
: lda #$A000
  sta wvz
  jmp fx_wave0
mulv:                   ; camx * A / 32. Keeps X
  cmp #32
  bne :+
  lda camx
  rts
: xba
  asl
  sta t0
  lda #0
  ldy #7
@l: asl
  asl t0
  bcc :+
  adc camx
  dec                   ; (the carry was set)
: dey
  bne @l
  lsr
  lsr
  lsr
  lsr
  lsr
  rts
; column A of the picture, only the rows of strip X
band_col:
  sta t8
  lda r_be,x
  cpx #0
  bne :+
  stz t7
  bra :++
: ldy r_be-2,x
  sty t7
: sec
  sbc t7
  sta t6                ; rows
  lda t8
  asl
  asl
  clc
  adc pic_tab
  tax
  lda f:HBK+$0000,x
  pha
  sta p0
  lda f:HBK+$0002,x
  sta p0+2
  lda t7
  asl
  asl
  asl
  asl
  asl
  pha
  clc
  adc p0
  sta p0
  lda t8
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
  sta t9
  asl
  asl
  adc t9                ; *320 words
  adc #V_BG
  sta t9
  lda t7
  asl
  asl
  asl
  asl
  adc t9
  tax
  lda t6
  asl
  asl
  asl
  asl
  asl
  ldy #$80
  jsr pic_send
  pla
  sta t9                ; row * 32
  lda t7
  asl
  adc #640
  sta p0
  pla
  clc
  adc p0
  sta p0
  lda t8
  and #31
  clc
  adc #V_MAP1
  adc t9
  tax
  lda t8
  and #32
  beq :+
  txa
  clc
  adc #$400
  tax
: lda t6
  asl
  ldy #$81
  jmp pic_send
hdt_make:               ; the list of the first layer: the strips, and from line 160 on the panel
  stz t0                ; line where it is
  ldx #0
  ldy #0                ; strip
@b: lda r_be,y
  asl
  asl
  asl
  sec
  sbc t0
  sta t1                ; its lines, 127 at most each time
@s: lda t1
  cmp #128
  bcc :+
  lda #127
: sta hdt,x             ; (the bytes after it are written in each blank)
  tya
  sta hdv,x
  lda hdt,x
  and #$00FF
  eor #$FFFF
  sec
  adc t1
  sta t1
  txa
  clc
  adc #5
  tax
  lda t1
  bne @s
  lda r_be,y
  asl
  asl
  asl
  sta t0
  iny
  iny
  cmp #160
  bcc @b
  lda #1
  sta hdt,x
  stz hdt+5,x           ; (and the end)
  lda #$FFFF
  sta hdt+3,x
  stx hdn
  A8
  lda #$03
  sta $4310
  lda #$0D
  sta $4311
  lda #$7E
  sta $4314
  A16
  lda #.loword(hdt)
  sta $4312
  rts

; ---------- cursor ----------
cursor:
  stz click
  lda pad
  and #$0F00
  bne :+
  stz curv
  bra @mv
: lda curv              ; faster the longer it is held
  cmp #96
  bcs :+
  adc #4
  sta curv
: lda pad
  and #$0100
  beq :+
  jsr @sp
  adc curx
  sta curx
: lda pad
  and #$0200
  beq :+
  jsr @sp
  eor #$FFFF
  sec
  adc curx
  sta curx
: lda pad
  and #$0400
  beq :+
  jsr @sp
  adc cury
  sta cury
: lda pad
  and #$0800
  beq :+
  jsr @sp
  eor #$FFFF
  sec
  adc cury
  sta cury
:
@mv: lda curx
  clc
  adc mdx
  bpl :+
  lda #0
: cmp #255
  bcc :+
  lda #255
: sta curx
  lda cury
  clc
  adc mdy
  bpl :+
  lda #0
: cmp #219
  bcc :+
  lda #219
: sta cury
  lda mbt
  xba
  and #3
  sta click
  lda padn
  bit #$0080            ; A: use
  beq :+
  ldy #1
  sty click
: bit #$8000            ; B: look
  beq :+
  ldy #2
  sty click
: bit #$4040            ; X, Y: look too
  beq :+
  ldy #2
  sty click
: lda inj
  beq :+
  sta click
  stz inj
: lda padn              ; L and R go from one place to the next
  and #$0030
  beq @x
  jmp hop
@x: rts
@sp: lda curv
  lsr
  lsr
  lsr
  lsr
  lsr
  inc
  clc
  rts
hop:                    ; cursor to the next place that is on the screen
  and #$0010
  sta t9
  jsr data
  ldx #MAXSP
  lda hot
  beq :+
  dec
  cmp #MAXSP
  bcc @g
: lda #$FFFF
@g: sta t8
@l: lda t9
  bne :+
  dec t8                ; L: backwards
  bpl @t
  lda r_ns
  jsr sh5
  dec
  sta t8
  bra @t
: inc t8
  lda r_ns
  jsr sh5
  cmp t8
  beq :+
  bcs @t
: stz t8
@t: phx
  lda t8
  jsr spot_hid
  bne @n
  lda t8
  jsr spotad
  jsr spotmid
  sec
  sbc camx
  cmp #252
  bcs @n
  sta curx
  lda t1
  sta cury
  plx
  rts
@n: plx
  dex
  bne @l
  rts
sh5: lsr
  lsr
  lsr
  lsr
  lsr
  rts
spotad:                 ; place A: Y = its address
  asl
  asl
  asl
  asl
  asl
  clc
  adc r_sp
  tay
  rts
spotmid:                ; place at Y: A = middle, t1 = height of its middle
  jsr data
  phy
  iny
  iny
  iny
  iny
  lda [p0],y
  sta t1
  iny
  iny
  lda [p0],y
  sta t0
  iny
  iny
  lda [p0],y
  lsr
  clc
  adc t1
  sta t1
  ply
  iny
  iny
  lda t0
  lsr
  clc
  adc [p0],y
  rts

; what is under the cursor
under:
  stz hot
  lda cury
  cmp #168
  bcc @room
  sec                   ; the bag
  sbc #176
  bcc @x
  ldy #0
  cmp #24
  bcc :+
  ldy #10
: sty t8
  lda curx
  sec
  sbc #8
  bcc @x
  ldy #24
  jsr udiv
  cmp #10
  bcs @x
  adc t8
  asl
  cmp ninv
  bcs @x
  tax
  lda inv,x
  ora #$0080
  sta hot
@x: rts
@room:
  jsr data
  lda curx
  clc
  adc camx
  sta t8
  ldx #0
  ldy r_sp
@l: cpx r_ns
  bcs @x
  phy
  iny
  iny
  lda t8
  sec
  sbc [p0],y
  bcc @n
  iny
  iny
  iny
  iny
  cmp [p0],y
  bcs @n
  dey
  dey
  lda cury
  sec
  sbc [p0],y
  bcc @n
  iny
  iny
  iny
  iny
  cmp [p0],y
  bcs @n
  phx
  txa
  jsr sh5
  jsr spot_hid
  bne :+
  pla
  ply
  jsr sh5
  inc
  sta hot
  rts
: plx
@n: pla
  clc
  adc #32
  tay
  txa
  clc
  adc #32
  tax
  bra @l

; ---------- panel ----------
PATTR = $0070           ; letters over the solid colour, behind the sprites
panel:                  ; draws it whole
  lda cfg+G+AG::pnm*2   ; over a drawn one the letters go in front. The answers to choose hide it
  beq @pl
  lda busy
  cmp #2
  beq @pl
  stz pnh
  stz pfill
  lda #$2000
  bra :+
@pl: lda #256
  sta pnh
  lda #$0003
  sta pfill
  lda #PATTR
: sta pattr
  ldx #20*64
: lda pfill
  phx
  jsr txt_put
  plx
  inx
  inx
  cpx #28*64
  bne :-
  stz invd
  lda busy
  cmp #2
  bne :+
  rts
: lda pfill
  beq @e
  ldy #0                ; squares
@s: cpy #20
  bcs @e
  phy
  tya
  ldx #22*64+2
  cmp #10
  bcc :+
  sbc #10
  ldx #25*64+2
: stx t2
  sta t3
  asl
  adc t3
  asl                   ; 3 tiles
  adc t2
  tax
  lda #16
  sta t4
  ldy #3
@r: phy
  ldy #3
: lda t4
  ora #$0C00
  jsr txt_put
  inc t4
  dey
  bne :-
  txa
  clc
  adc #64-6
  tax
  ply
  dey
  bne @r
  ply
  iny
  bra @s
@e: lda #$FFFF
  sta hotl
  rts
sentence:               ; the line that says what will be done
  lda hot
  cmp hotl
  bne :+
  lda held
  cmp heldl
  bne :+
  rts
: lda hot
  sta hotl
  lda held
  sta heldl
line:                   ; writes it and says where the letters layer moves in those 16 lines
  jsr line0
  cpx #21*64+2
  bcc :+
  jsr wrap
: lda #$FFFF
  sta lnv0
  sta lnv1
  stz lnh
  lda #8
  sta lnn
  lda busy
  cmp #2
  beq @x
  cpx #21*64+2          ; two rows of words fill the place
  bcs @x
  txa
  sec
  sbc #20*64+2
  beq @x
  asl
  asl                   ; its width
  sta t0
  lda #240
  sec
  sbc t0
  ldx cfg+G+AG::lnal*2
  beq @l
  dex
  bne :+
  lsr
: eor #$FFFF
  inc
  sta lnh
@l: lda cfg+G+AG::lnv*2
  beq @x
  sta lnn
  eor #$FFFF
  sta lnv1
  lda #7                ; above them, the empty row that comes after
  sta lnv0
@x: rts
wrap:                   ; the word that does not fit goes whole to the row below. X = where the letters end
  stx t9
  ldx #20*64+62
@l: lda f:TXTB,x
  cmp pfill
  beq @f
  and #$00FF
  cmp #$0020
  beq @f
  dex
  dex
  cpx #20*64+2
  bne @l
@x: ldx t9
  rts
@f: stx t8
  txa
  eor #$FFFF
  clc
  adc t9                ; bytes after the space
  dec
  cmp #63
  bcs @x
  sta t7
  adc #21*64+2
  sta t9                ; where they will end
  ldy t7
  beq @x
@c: tya
  clc
  adc t8
  tax
  lda f:TXTB,x
  pha
  tya
  clc
  adc #21*64
  tax
  pla
  sta f:TXTB,x
  dey
  dey
  bne @c
  ldx t8
: lda pfill
  sta f:TXTB,x
  inx
  inx
  cpx #21*64+2
  bne :-
  ldx #20*64
  jsr mark
  ldx #21*64
  jsr mark
  bra @x
line0:
  ldx #20*64
: lda pfill
  phx
  jsr txt_put
  plx
  inx
  inx
  cpx #22*64            ; (a long one goes on below)
  bne :-
  ldx #20*64+2
  lda pattr
  sta t0
  lda held
  beq @name
  lda pattr
  ora #$0400
  sta t0
  ldy #16
  jsr txt_str
  inx
  inx
  lda held
  dec
  jsr itemtx
  jsr txt_str
  inx
  inx
  ldy #17
  jsr txt_str
  inx
  inx
@name:
  lda hot
  beq @x
  cmp #$0080
  bcs @it
  dec
  phx
  jsr spotad
  jsr data
  plx
  tya
  clc
  adc #SP::name
  tay
  lda [p0],y
  tay
  jmp txt_str
@it: and #$007F
  inc
  cmp held
  beq @x
  dec
  jsr itemtx
  jmp txt_str
@x: lda held
  bne :+
  ldx #20*64+2
: rts
itemtx:                 ; name of thing A: number of the text in Y. Keeps X
  phx
  asl
  asl
  clc
  adc cfg+G+AG::items*2
  tax
  lda f:HBK+$0000,x
  tay
  plx
  rts

; ---------- one frame of the world ----------
tick:
  jsr walk_step
  jsr camera
  jsr draw
  jsr wait
  rts

; ---------- rules ----------
; next (word), verb, place, thing, conditions, [type, number]..., actions
; verbs: 1 look, 2 use, 3 use a thing with a place, 4 come in, 5 a thing with another one, 6 look at a thing
event:                  ; ev_v, ev_s, ev_i. Carry set: nothing was written for it
  jsr data
  lda p0+2
  sta p1+2
  stz p1
  lda r_ru
  jsr @try
  bcc @x
  lda cfg+G+AG::grulesb*2
  sta p1+2
  lda cfg+G+AG::grules*2
  jsr @try
@x: rts
@try: sta t9            ; list at A
@l: ldy t9
  lda [p1],y
  bne :+
  sec
  rts
: pha
  iny
  iny
  lda [p1],y
  and #$00FF
  cmp ev_v
  bne @n
  iny
  lda [p1],y
  and #$00FF
  cmp #$00FF
  beq :+
  cmp ev_s
  bne @n
: iny
  lda [p1],y
  and #$00FF
  cmp #$00FF
  beq :+
  cmp ev_i
  bne @n
: iny
  lda [p1],y
  and #$00FF
  sta t8
  iny
@c: lda t8
  beq @run
  jsr cond
  beq @n
  dec t8
  bra @c
@n: pla
  sta t9
  bra @l
@run: pla
  sty pc
  jsr script
  clc
  rts
cond:                   ; condition at [p1],y: Z clear = it holds. Y goes on
  lda [p1],y
  iny
  and #$00FF
  pha
  lda [p1],y
  iny
  and #$00FF
  phy
  tay
  lda 3,s
  beq @yes
  dec
  beq @has
  dec
  beq @hasnt
  dec
  beq @on
  tya
  ldx #.loword(flags)
  jsr tst_bit
  bne @no
@yes: ply
  pla
  lda #1
  rts
@on: tya
  ldx #.loword(flags)
  jsr tst_bit
  bne @yes
@no: ply
  pla
  lda #0
  rts
@has: tya
  jsr has_item
  bne @yes
  bra @no
@hasnt: tya
  jsr has_item
  beq @yes
  bra @no

getb: ldy pc              ; (Z says if it is 0)
  inc pc
  lda [p1],y
  and #$00FF
  rts
getw: ldy pc
  lda [p1],y
  inc pc
  inc pc
  rts
script:                 ; runs the actions at pc
  lda #1
  sta busy
@l: jsr getb
  beq @e
  asl
  tax
  jsr (acts,x)
  lda nxr
  beq @l
@e: stz busy
  lda #$FFFF
  sta hotl
  rts
acts: .word 0,a_text,a_say,a_give,a_take,a_on,a_off,a_goto,a_show,a_hide,a_sfx,a_mus,a_wait,a_win,a_lose,a_ask,a_jump,a_walk,a_face,a_pose,a_narr,a_shake,a_flash,a_scene,a_tint,a_wave
a_text: jsr getw        ; the hero talks
  sta sayt
  lda #1
  sta talk
  jmp say
a_say: jsr getb
  inc
  inc
  sta talk
  jsr getw
  sta sayt
  jmp say
a_narr: jsr getw        ; nobody talks: in the middle
  sta sayt
  stz talk
  jmp say
a_give: jsr getb
  pha
  jsr has_item
  bne :+
  ldx ninv
  cpx #40
  bcs :+
  pla
  sta inv,x
  inx
  inx
  stx ninv
  asl                   ; every thing has its own sound
  asl
  clc
  adc cfg+G+AG::items*2
  tax
  lda f:HBK+$0002,x
  xba
  and #$00FF
  jmp sfx
: pla
  rts
a_take: jsr getb
  inc
  cmp held
  bne :+
  stz held
: dec
  jsr has_item
  beq @x
: cpx ninv
  bcs :+
  lda inv+2,x
  sta inv,x
  inx
  inx
  bra :-
: dec ninv
  dec ninv
@x: rts
a_on: jsr getb
  ldx #.loword(flags)
  jmp set_bit
a_off: jsr getb
  ldx #.loword(flags)
  jmp clr_bit
a_goto: jsr getb
  inc
  sta nxr
  jsr getw
  sta nxx
  jsr getw
  sta nxy
  jsr getb
  sta nxf
  rts
a_scene: jsr getb        ; a scene in the middle of the story, and back to the room
  pha
  jsr fade_out
  pla
  ldx p1
  phx
  ldx p1+2
  phx
  ldx curmus
  phx
  jsr show_scene
  pla
  sta t9
  pla
  sta p1+2
  pla
  sta p1
  ldy pc                ; if another scene, another room or the end comes next, straight to it
  lda [p1],y
  and #$00FF
  cmp #23
  beq @x
  cmp #7
  beq @x
  cmp #13
  beq @x
  cmp #14
  beq @x
  lda p1
  pha
  lda p1+2
  pha
  lda t9
  pha
  lda hx
  sta nxx
  lda hy
  sta nxy
  lda face
  sta nxf
  jsr room_on
  pla
  jsr music
  jsr draw
  jsr fade_in
  pla
  sta p1+2
  pla
  sta p1
@x: rts
a_show: jsr hidn
  jmp clr_bit
a_hide: jsr hidn
  jmp set_bit
hidn: jsr getb          ; room, place
  asl
  asl
  asl
  asl
  asl
  sta t9
  jsr getb
  ora t9
  ldx #.loword(hid)
  rts
a_sfx: jsr getb
  jmp sfx
a_mus: jsr getb
  jmp music
a_wait: jsr getb
  pha
: jsr tick
  pla
  dec
  pha
  bne :-
  pla
  rts
a_win: jsr fade_out
  jsr wipe
  jmp ending
a_lose: jsr fade_out
  jmp gameover
a_jump: jsr getw
  sta pc
  rts
a_walk: jsr getw
  sta wtx
  jsr getw
  sta wty
  jsr walk_to
walk_all:
: lda wn
  beq :+
  jsr tick
  bra :-
: rts
a_face: jsr getb
  sta face
  rts
a_pose: jsr getb
  rts
a_shake: jsr getb
  sta shake
  rts
a_flash: lda #24
  sta flash
  rts

; text sayt over the head of talk, until a button or its time
say:
  jsr txt_wipe
  lda #$2000
  sta sayc
  lda talk
  beq @mid
  cmp #1
  beq @hero
  dec
  dec
  jsr spotad
  jsr data
  phy
  tya
  clc
  adc #SP::col
  tay
  lda [p0],y
  xba
  asl
  asl
  ora #$2000
  sta sayc
  ply
  phy
  jsr spotmid
  sec
  sbc camx
  sta sayx
  ply
  iny
  iny
  iny
  iny
  lda [p0],y
  sta sayy
  jsr turnto
  bra @go
@hero:
  lda cfg+G+AG::herocol*2
  xba
  asl
  asl
  ora #$2000
  sta sayc
  lda hx
  sec
  sbc camx
  sta sayx
  lda hk
  asl
  tax
  lda hy
  sec
  sbc cfg+G+AG::height*2,x
  sta sayy
  bra @go
@mid: lda #128
  sta sayx
  lda #72
  sta sayy
@go:
  ldy sayt              ; its address
  jsr txt_adr
  sty sayt              ; how many lines, how many letters
  stz t3
  ldx #1
: lda [p2],y
  iny
  inc t3
  and #$00FF
  beq :+
  cmp #10
  bne :-
  inx
  bra :-
: stx t4
  lda t3
  sta t5
  asl
  adc t5                ; 3 frames per letter, and one second and a half
  adc #90
  sta nar
  lda sayy
  bpl :+
  lda #0
: lsr
  lsr
  lsr
  dec
  sec
  sbc t4
  bmi :+
  bne :++
: lda #1
: cmp #16
  bcc :+
  lda #16
: asl
  asl
  asl
  asl
  asl
  asl
  sta t6                ; row
  lda sayc
  sta t0
  ldy sayt
@ln: phy                ; a line: how long it is
  ldx #0
: lda [p2],y
  iny
  and #$00FF
  beq :+
  cmp #10
  beq :+
  inx
  bra :-
: stx t7
  lda sayx
  bpl :+
  lda #0
: lsr
  lsr
  asl
  sec
  sbc t7                ; (2 bytes per letter: half of it is its number of letters)
  and #$FFFE
  asl
  lsr
  sta t8
  lda sayx
  lsr
  lsr
  lsr
  asl
  sec
  sbc t7
  bpl :+
  lda #0
: and #$FFFE
  cmp #2
  bcs :+
  lda #2
: sta t8                ; byte in the row
  lda t7
  asl
  adc t8
  cmp #63
  bcc :+
  lda t7
  asl
  eor #$FFFF
  sec
  adc #62
  sta t8
: lda t8
  clc
  adc t6
  tax
  ply
@ch: lda [p2],y
  iny
  and #$00FF
  beq @end
  cmp #10
  beq @nl
  clc
  adc t0
  jsr txt_put
  bra @ch
@nl: lda t6
  clc
  adc #64
  sta t6
  jmp @ln
@end:
  lda #1
  jsr sfx
: jsr tick              ; the button that started it does not count
  jsr skip
  bne :+
  dec nar
  bne :-
: stz talk
  jsr txt_wipe
  jmp tick
skip:                   ; Z clear: a button to go on
  lda inj
  beq :+
  stz inj
  rts
: lda padn
  and #$D0C0
  bne :+
  lda mbt
  and #$0300
: rts
txt_wipe:               ; rows 0-19
  ldx #20*64-2
  lda #0
: sta f:TXTB,x
  dex
  dex
  bpl :-
  lda txtd
  ora #7
  sta txtd
  rts
.import txtd
turnto:                 ; the hero looks at who talks
  lda sayx
  clc
  adc camx
  sec
  sbc hx
  sta t0
  jsr abs
  cmp #12
  bcc :+
  lda t0
  asl
  lda #0
  rol
  sta face
: rts

; choices: number, then for each: condition (2), text, where to go on
a_ask:
  jsr getb
  sta t9
  stz askn
  lda #2
  sta busy
  jsr panel
  ldx #21*64+2
  stx t8
@l: ldy pc
  jsr cond
  sty pc
  php
  jsr getw
  sta t7
  jsr getw
  plp
  beq @n
  ldx askn
  sta askp,x
  inx
  inx
  stx askn
  lda #PATTR
  sta t0
  ldx t8
  ldy t7
  jsr txt_str
  lda t8
  clc
  adc #64
  sta t8
@n: dec t9
  bne @l
  lda askn
  jeq @out
  stz asks
  lda #172
  sta cury
  jsr @hi
@w: jsr tick
  lda asks
  sta t9
  lda padn
  and #$0800
  beq :+
  lda asks
  beq :+
  dec asks
: lda padn
  and #$0400
  beq :+
  lda asks
  inc
  asl
  cmp askn
  bcs :+
  inc asks
: lda pad
  and #$0C00
  bne @pd
  stz padx
  lda pad
  and #$0300
  jsr cursor2
  lda cury              ; pointed at with the mouse
  sec
  sbc #168
  bcc @pd
  lsr
  lsr
  lsr
  pha
  asl
  cmp askn
  pla
  bcs @pd
  sta asks
  bra @cm
@pd: lda asks
  asl
  asl
  asl
  adc #172
  sta cury
@cm: lda asks
  cmp t9
  beq :+
  jsr @hi
: lda click
  cmp #1
  bne @w
  lda asks
  asl
  tax
  lda askp,x
  sta pc
@out:
  lda #1
  sta busy
  jsr panel
  jmp line
@hi:                    ; the chosen line in another colour
  ldx #21*64
  ldy #0
@h1: phy
  tya
  cmp asks
  beq :+
  lda #0
  bra :++
: lda #$0400
: sta t7
  ldy #32
: lda f:TXTB,x
  and #$E3FF
  ora t7
  phy
  jsr txt_put
  ply
  dey
  bne :-
  ply
  iny
  cpy #7
  bne @h1
  rts
cursor2:                ; the cursor with the mouse only
  lda padn
  and #$0080
  beq :+
  lda #1
: sta click
  lda padn
  and #$8000
  beq :+
  lda #1
  sta click
: lda mbt
  and #$0100
  beq :+
  lda #1
  sta click
: lda inj
  beq :+
  sta click
  stz inj
: lda curx
  clc
  adc mdx
  bpl :+
  lda #0
: cmp #255
  bcc :+
  lda #255
: sta curx
  lda cury
  clc
  adc mdy
  bpl :+
  lda #0
: cmp #219
  bcc :+
  lda #219
: sta cury
  rts
.segment "BSS"
padx: .res 2
.segment "CODE"

; ---------- a drawn panel ----------
; It is in the first layer, under the room, with its own drawings: from line 160 on, that layer looks at another part of
; the memory and does not scroll. The last colours of the background are its own.
pan_load:
  lda #$FFFF
  sta lnv0
  sta lnv1
  stz lnh
  lda #8
  sta lnn
  A8
  ldx #25
: lda pan_l3,x
  sta hdt3,x
  dex
  bpl :-
  lda #$03
  sta $4330
  lda #$11
  sta $4331
  lda #$7E
  sta $4334
  A16
  lda #.loword(hdt3)
  sta $4332
  jsr hdt_make
  lda #$000A
  sta hdman
  lda cfg+G+AG::pnm*2
  bne :+
  rts
: sta p0
  lda cfg+G+AG::pnmb*2
  sta p0+2
  lda #512
  ldy #V_MAP1+20*32
  jsr dma_vram
  ldy #V_MAP1+$400+20*32 ; at its right, nothing: that is what is seen behind the answers
  sty $2116
  ldx #256
  lda #511
: sta $2118
  dex
  bne :-
  lda cfg+G+AG::pna*2
  sta p0
  lda cfg+G+AG::pnab*2
  sta p0+2
  lda cfg+G+AG::pnal*2
  ldy #$7400
  jsr dma_vram
  lda cfg+G+AG::pnb*2
  sta p0
  lda cfg+G+AG::pnbb*2
  sta p0+2
  lda cfg+G+AG::pnbl*2
  ldy cfg+G+AG::pnbd*2
  jsr dma_vram
  lda cfg+G+AG::pnc*2
  sta $4302
  lda #32
  sta $4305
  lda #$2200
  sta $4300
  A8
  lda #112
  sta $2121
  lda cfg+G+AG::pncb*2
  sta $4304
  lda #1
  sta $420B
  ldx #6                ; where the drawings are: 160 lines as always, then the panel
: lda pan_l2,x
  sta hdt2,x
  dex
  bpl :-
  stz $4320
  lda #$0B
  sta $4321
  lda #$7E
  sta $4324
  A16
  lda #.loword(hdt2)
  sta $4322
  lda #$000E
  sta hdman
  rts
pan_l3: .byte 127,0,0,$FF,$FF, 33,0,0,$FF,$FF, 8,0,0,$FF,$FF, 8,0,0,$FF,$FF, 1,0,0,$FF,$FF, 0
pan_l2: .byte 127,$22, 33,$22, 1,$24, 0

; ---------- rooms ----------
enter:                  ; room, hero at nxx,nxy looking at nxf
  jsr room_on
  jmp entered
room_on:                ; puts the room on the screen, still dark
  lda room
  jsr load_level
  jsr data
  ldy lv+LV::datpt*2
  ldx #0
: lda [p0],y
  sta r_w,x
  iny
  iny
  inx
  inx
  cpx #50
  bne :-
  ldx #0                ; the mask of where one can walk, 1 bit per square
  ldy r_mk
@m: lda [p0],y
  iny
  sta t0
  lda #8
  sta t1
: lsr t0
  lda #0
  rol
  A8
  sta f:MASK,x
  A16
  inx
  dec t1
  bne :-
  cpx #1280
  bne @m
  lda #0
: sta f:MASK,x
  inx
  inx
  cpx #1408
  bne :-
  lda r_fs              ; front layer
  beq @nof
  lda r_ft
  sta p0
  lda r_fb
  sta p0+2
  lda r_fs
  ldy #V_BG+800*16
  jsr dma_vram
  jsr data
  lda r_fm
  sta p0
  lda r_fw              ; columns: one or two maps of 32
  sta t7
  lda #0
@fr: sta t8
  asl
  asl
  asl
  asl
  asl
  clc
  adc #V_MAP2
  tay
  lda #64
  jsr dma_vram
  lda p0
  clc
  adc #64
  sta p0
  lda t7
  cmp #33
  bcc :+
  lda t8
  asl
  asl
  asl
  asl
  asl
  clc
  adc #V_MAP2+$400
  tay
  lda #64
  jsr dma_vram
  lda p0
  clc
  adc #64
  sta p0
: lda t8
  inc
  cmp #20
  bne @fr
@nof:
  jsr pan_load
  lda nxx
  ldy nxy
  jsr put_hero
  lda nxf
  sta face
  stz wn
  stz pn
  stz pend
  stz talk
  stz nxr
  lda hx
  sec
  sbc #128
  bpl :+
  lda #0
: sta t0
  lda r_w
  sec
  sbc #256
  cmp t0
  bcs :+
  sta t0
: lda t0
  sta camx
  lda #$FFFF
  sta bg2y
  jsr depth
  ldx #0
@b: lda bandx,x
  jsr colof
  sta cl,x
  sta t4
  lda #40
  sta t5
@c: lda t4
  cmp pic_w
  bcs :+
  phx
  jsr band_col
  plx
: inc t4
  dec t5
  bne @c
  lda r_be,x
  inx
  inx
  cmp #20
  bcc @b
  jsr fx_room
  jmp panel
entered:
  lda nxx
  sta sv_x
  lda nxy
  sta sv_y
  jsr save
  lda lv+LV::music*2
  jsr music
  jsr draw
  jsr fade_in
  lda #4
  sta ev_v
  lda #$00FE
  sta ev_s
  sta ev_i
  jsr event
  rts

; ---------- game ----------
rec_loop:
game_sub:
game_back:
game_nmi: rts
game_init: rts
game_name: rts
save_ok:
  lda cfg+CFG::saveon*2
  beq @no
  lda f:SRAM
  cmp cfg+CFG::saveid*2
  bne @no
  jsr save_sum
  cmp f:SRAM+2
  bne @no
  lda #1
  rts
@no: lda #0
  rts
save:
  lda cfg+CFG::saveon*2
  beq @x
  lda #0
  sta f:SRAM
  ldx #0
: lda st_b,x
  sta f:SRAM+8,x
  inx
  inx
  cpx #STN
  bne :-
  jsr save_sum
  sta f:SRAM+2
  lda cfg+CFG::saveid*2
  sta f:SRAM
@x: rts
wipe:                   ; the story ended: nothing to go on with
  lda #0
  sta f:SRAM
  rts
game_start:             ; A = 1: goes on with the saved one
  AXY16
  ldx #$1FFF
  txs
  pha
  stz held
  stz hot
  stz busy
  stz inj
  lda #128
  sta curx
  lda #100
  sta cury
  pla
  cmp #1
  bne @new
  ldx #0
: lda f:SRAM+8,x
  sta st_b,x
  inx
  inx
  cpx #STN
  bne :-
  lda sv_x
  sta nxx
  lda sv_y
  sta nxy
  lda face
  sta nxf
  jsr enter
  jmp main
@new:
  ldx #STN-2
: stz st_b,x
  dex
  dex
  bpl :-
  lda cfg+G+AG::hidini*2
  tax
  ldy #0
: lda f:HBK+$0000,x
  sta hid,y
  inx
  inx
  iny
  iny
  cpy #256
  bne :-
  lda cfg+G+AG::room0*2
  ldy cfg+CFG::boot*2
  beq :+
  tya
  dec
: sta room
  jsr start_xy
  jsr enter
main:
  lda nxr
  beq :+
  jsr change
  bra main
: jsr do_pause
  jsr cursor
  jsr under
  jsr sentence
  jsr act
  lda pend              ; arrived with something to do?
  beq :+
  lda wn
  bne :+
  jsr arrive
: jsr tick
  bra main
start_xy:               ; the place where the hero starts in a room
  lda room
  asl
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::levpt*2
  tax
  lda f:HBK+$0000+LV::datpt*2,x
  tay
  lda f:HBK+$0000+LV::datbk*2,x
  sta p0+2
  stz p0
  iny
  iny
  iny
  iny
  lda [p0],y
  sta nxx
  iny
  iny
  lda [p0],y
  sta nxy
  tya
  clc
  adc #r_xf-r_y
  tay
  lda [p0],y
  sta nxf
  rts
change:
  jsr fade_out
  lda nxr
  dec
  sta room
  lda nxx
  cmp #$FFFF
  bne :+
  jsr start_xy
: stz nxr
  jmp enter

act:                    ; a button on what is under the cursor
  lda click
  bne :+
  rts
: cmp #2
  jeq act_look
  lda hot
  jeq act_walk
  cmp #$0080
  jcs act_bag
  dec
  sta ev_s
  ldy held
  bne @use
  ldy #2
  bra @go
@use: dey
  sty ev_i
  ldy #3
@go: lda pend           ; again on the same one: at once
  beq :+
  lda pspot
  cmp ev_s
  bne :+
  jmp hurry
: sty pend
  lda ev_s
  sta pspot
  lda ev_i
  sta pitem
gospot:                 ; walks to place pspot
  lda pspot
  jsr spotad
  jsr data
  tya
  clc
  adc #SP::wx
  tay
  lda [p0],y
  sta wtx
  iny
  iny
  lda [p0],y
  sta wty
  jmp walk_to
act_walk:
  lda cury
  cmp #160
  bcs act_drop
  sta wty
  lda curx
  clc
  adc camx
  sta wtx
  stz pend
  jmp walk_to
act_drop: stz held
  rts
act_bag: and #$007F
  ldy held
  beq act_hold
  inc
  cmp held
  beq act_drop
  dec
  sta ev_s              ; one with another, in any order
  dey
  sty ev_i
  stz held
  lda #5
  sta ev_v
  jsr event
  bcc act_x
  lda ev_s
  ldy ev_i
  sty ev_s
  sta ev_i
  jsr event
  bcc act_x
  jmp nothing
act_hold: inc
  sta held
  lda #1
  jmp sfx
act_x: rts
act_look:
  lda held
  beq :+
  stz held
  rts
: lda hot
  beq act_x
  cmp #$0080
  bcs act_lbag
  dec
  sta pspot
  stz wn                ; looks from where it is
  stz pend
  sta ev_s
  jsr spotad
  jsr spotmid
  sec
  sbc camx
  sta sayx
  jsr turnto
  lda #1
  sta ev_v
  lda #$00FE
  sta ev_i
  jsr event
  bcc act_x
  lda #18
  bra tell
act_lbag: and #$007F
  sta ev_i
  lda #$00FE
  sta ev_s
  lda #6
  sta ev_v
  jsr event
  bcc act_x
  lda ev_i              ; its description
  asl
  asl
  clc
  adc cfg+G+AG::items*2
  tax
  lda f:HBK+$0002,x
  and #$00FF
  bra tell
nothing: lda #19
tell:                   ; the hero says text A
  sta sayt
  lda #1
  sta talk
  sta busy
  jsr say
  stz busy
  rts
hurry:
  lda wn
  beq arrive
  lda pn                ; to the end of the way
  beq :+
  lda wtx
  sta wpx
  lda wty
  sta wpy
: lda wpx
  ldy wpy
  jsr put_hero
  stz wn
  stz pn
arrive:
  lda pend
  sta ev_v
  stz pend
  lda pspot
  sta ev_s
  lda pitem
  sta ev_i
  lda pspot
  jsr spotad
  jsr data
  phy
  tya
  clc
  adc #SP::face
  tay
  lda [p0],y
  beq @auto
  dec
  sta face
  ply
  bra @run
@auto: ply
  jsr spotmid
  sec
  sbc camx
  sta sayx
  lda sayx
  clc
  adc camx
  sec
  sbc hx
  jsr abs
  cmp #14
  bcs :+
  lda #3
  sta face
  bra @run
: jsr turnto
@run:
  jsr event
  stz held
  bcc @x
  jmp nothing
@x: rts
