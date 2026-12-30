; SFCreator engine: fights. Two kinds of stage: the guard, where the fighter stays in its place and things come out of the sides,
; and the fight of one against another, with the rules of the SMASH ENGINE of Oscar Alvarado: six buttons, rounds, chains, special moves, super and grabs.
; Across, 1/16 of dot; heights, upwards and in 1/64. Everything of a fighter is indexed with X = 0 or 2.
; The drawings of a fighter are not in video memory: the one that is seen is copied in the blank, one fighter each time.
.include "defs.inc"
.export viewtab : absolute
viewtab = 0
.export save_ok
.import oam,hit9,inj
.enum FG                ; words of the project header, from cfg+G
  fighters              ; records of the fighters (bank $81), 16 words each
  nf
  modes                 ; list of the ways of playing (bank $81), and how many
  nmodes
  menurow
  menupic
  gst                   ; list of the stages of the guard, and how many
  ngst
  vst                   ; and the ones of the fights
  nvst
  tries
  rounds
  secs                  ; of a round, 0 = without end
  level                 ; of the machine: 0 to 2
  chains
  gauge
  hudp                  ; attributes: words, full bar, empty bar, super
  hudf
  hude
  hudl
  hudrow                ; row of the scoreboard of the guard, and of its life
  liferow
  gbar                  ; first letter of its bar
  shit                  ; sounds
  shard
  sswing
  sblock
  slevel
  sjump
  sfall
  ssuper
  sround
  demolen
  demoat
  story                 ; list (bank $81): rival, stage, text; and how many
  nstory
  boots                 ; to try and for the demonstration: the two fighters
  size
.endenum
.enum FR                ; record of a fighter
  data                  ; address and bank of its movements
  bank
  life
  walk
  jump
  grav
  body                  ; half its width
  name
  namel
  reach
  pal                   ; its colours and the other ones, one after the other
  palb
  endt                  ; text of its end
  voice
  size = 16
.endenum
.enum AN                ; record of a movement
  n
  loop
  dmg
  push
  stun
  down
  high                  ; 0 the middle, 1 low, 2 from above, 3 a grab
  move
  lvl
  rise
  cmd
  fam                   ; 0 punch, 1 kick
  proj                  ; drawing + 1
  pspd
  phw
  phh
  snd                   ; sound + 1 and the drawing where it is heard
  sndf
  hsnd
  rel                   ; drawing that hits
  size
.endenum
FS = 26                 ; bytes of each drawing: frames it lasts, list, how many squares, where, bank, 3 boxes of the body, the one of the hit
.enum SL
  idle
  walk
  back
  crouch
  jump
  lp
  mp
  hp
  lk
  mk
  hk
  clp
  cmp_
  chp
  clk
  cmk
  chk
  alp
  amp
  ahp
  alk
  amk
  ahk
  s1
  s2
  as1
  as2
  super
  throw
  athrow
  thrown
  block
  cblock
  ablock
  hit
  ko
  win
.endenum
.enum FT                ; what a fighter is doing
  free
  air
  atk
  stun
  fall
  down
  grab
  held
.endenum
.enum MD                ; ways of playing
  story
  cpu
  p2
  tour
  streak
  guard
  train
.endenum
.enum ST                ; record of a stage
  mode                  ; 0 guard, 1 fight
  pos                   ; 0 at the left, 1 at the right, 2 in the middle
  px
  floor
  secs
  goal                  ; hits for each level
  maxl                  ; levels to win, 0 = only the time counts
  rate                  ; frames between one thing and the next one, the fewest, and how many less in each level
  ratem
  rates
  fast                  ; 1/128 of speed more in each level
  who
  nit                   ; things: how many, and where
  itp
  npc                   ; drawing + 1, and its place
  npcx
  npcy
  sign                  ; drawing of the name + 1, its place
  signx
  signy
  name                  ; text
  dodge                 ; points for letting one go by
  width
  size
.endenum
.enum IT                ; record of a thing
  spr
  frames
  spd
  move                  ; 0 rolls, 1 flies, 2 thrown, 3 bounces, 4 crawls and jumps, 5 up and down
  hy                    ; height of its centre
  v
  hp
  dmg
  pts
  brk                   ; 0 cannot be broken, 1 breaks into pieces, 2 goes flying
  hw                    ; half its width and half its height, for the hits
  hh
  snd
  lvl
  wei
  vy0                   ; first speed upwards of what is thrown
  ctr                   ; what hits it better: 4 to 7 and 9 are the hits, 3 a jump, 2 to crouch
  ofx                   ; from its centre to the corner of the drawing
  ofy
  reach                 ; distance at which that hit gets to it
  size
.endenum
NO = 8                  ; things at once
NP = 10                 ; pieces and sparks
P_SPARK = 0             ; the first drawings of every stage
P_GUARD = 1
P_PIECE = 2
P_SHADE = 3
BARC = 16               ; letters of the bar: from empty to full
.macro FW name          ; a word for each fighter
name: .res 4
.endmacro
.segment "BSS"
st: .res ST::size*2
stage: .res 2           ; its number
gd: .res 2              ; the guard
mode: .res 2
firstf:
  FW f_rec
  FW f_bk
  FW f_base
  FW f_an               ; movement
  FW f_slot
  FW f_fi               ; drawing of the movement, and what is left of it
  FW f_ft
  FW f_done
  FW f_x
  FW f_y
  FW f_vx
  FW f_vy
  FW f_dir              ; 1 = looks to the left
  FW f_st
  FW f_life
  FW f_stun
  FW f_combo
  FW f_comt
  FW f_land
  FW f_used
  FW f_hb               ; holds back
  FW f_low
  FW f_inv
  FW f_air              ; has already hit in this jump
  FW f_buf
  FW f_buft
  FW f_inp
  FW f_prv
  FW f_lvl
  FW f_gau
  FW f_gt
  FW f_shot
  FW f_wins
  FW f_cur              ; drawing in video memory
  FW f_dl               ; and its record
  FW f_hid
  FW f_mv               ; the movement of each half of the machine: what it presses and how long
  FW f_mt
  FW f_dive
  FW f_pal              ; 1 = its other colours
  FW r_x                ; what it has thrown
  FW r_y
  FW r_vx
  FW r_vy
  FW r_an               ; 0 = nothing
lastf:
h_d: .res 32            ; last directions, and when: eight for each
h_t: .res 32
oi: .res 2              ; the other one
palq: .res 2
turn: .res 2            ; whose drawing goes first
tm: .res 2
stop: .res 2            ; frames that everything stands still after a hit
dark: .res 2
clockf: .res 2
round: .res 2
phase: .res 2           ; 0 begins, 1 fight, 2 over
pt: .res 2
winner: .res 2
tries: .res 2
nfight: .res 2
tour: .res 8
lvlc: .res 2            ; how good the machine is
ch1: .res 2             ; fighters and stage that were chosen
ch2: .res 2
chs: .res 2
gix: .res 2
lvl: .res 2
prog: .res 2
secs: .res 2
subs: .res 2
gap: .res 2
goon: .res 2            ; 1 won, 2 lost
scl: .res 2
sch: .res 2
msgt: .res 2
hudd: .res 2
demot: .res 2
demos: .res 2
showin: .res 2
t7y: .res 2
bx0: .res 2             ; boxes
bx1: .res 2
by0: .res 2
by1: .res 2
ax0: .res 2
ax1: .res 2
ay0: .res 2
ay1: .res 2
sumw: .res 2
st16: .res 2
d_dmg: .res 2           ; the hit that lands
d_push: .res 2
d_stun: .res 2
d_down: .res 2
d_high: .res 2
d_dir: .res 2
d_sp: .res 2
d_f: .res 2
d_x: .res 2
d_y: .res 2
q_l: .res 2
m1: .res 2
m2: .res 2
m3: .res 2
m4: .res 2
o_k: .res NO*2          ; thing + 1, 0 = free
o_x: .res NO*2
o_y: .res NO*2
o_vx: .res NO*2
o_vy: .res NO*2
o_t: .res NO*2
o_hp: .res NO*2
o_s: .res NO*2          ; 0 comes, 1 waits before jumping, 2 jumps, 3 flies away, 4 already got the fighter
o_h: .res NO*2          ; frames until it can be hit again
o_d: .res NO*2          ; 1 = goes to the left
p_t: .res NP*2
p_x: .res NP*2
p_y: .res NP*2
p_vx: .res NP*2
p_vy: .res NP*2
p_k: .res NP*2          ; drawing
.export stage,mode,f_life,lvl,secs,o_k,f_slot,f_x,f_st,phase,f_gau,f_y
.segment "CODE"
save_ok: lda #0
game_sub:
game_back:
game_init:
game_name: rts
game_nmi:               ; colours of the fighters
  lda palq
  bne :+
  rts
: stz palq
  ldx #2
@l: lda f_rec,x
  beq @n
  txa
  asl
  asl
  asl
  clc
  adc #128+6*16
  A8
  sta $2121
  A16
  ldy f_rec,x
  phx
  tyx
  lda f:HBK+FR::palb*2,x
  sta $4304
  lda f:HBK+FR::pal*2,x
  plx
  ldy f_pal,x
  beq :+
  clc
  adc #32
: sta $4302
  lda #32
  sta $4305
  lda #$2200
  sta $4300
  A8
  lda #1
  sta $420B
  A16
@n: dex
  dex
  bpl @l
  rts

; field of the record of thing X (address in the bank of the stage)
.macro ITEM fld
  lda o_k,x
  clc
  adc #.loword(IT::fld*2-1)
  tay
  lda [p1],y
.endmacro
; field of the movement of fighter X. Its bank must be in p2
.macro ANF fld
  lda f_an,x
  clc
  adc #AN::fld*2
  tay
  lda [p2],y
.endmacro
.macro REC fld          ; of its record
  ldy f_rec,x
  phx
  tyx
  lda f:HBK+FR::fld*2,x
  plx
.endmacro
.macro CF fld
  lda cfg+G+FG::fld*2
.endmacro
abs: bpl :+
  eor #$FFFF
  inc
: rts
sr4:                    ; signed / 16
.repeat 4
  cmp #$8000
  ror
.endrepeat
  rts
sr6: jsr sr4
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts
times:                  ; A * Y, both small
  sty t1
  A8
  sta $4202
  lda t1
  sta $4203
  nop
  nop
  A16
  nop
  nop
  lda $4216
  rts
divu:                   ; A / Y (small): $4216 = what is left
  sta $4204
  A8
  tya
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4214
  rts
rnd8: jsr rand
  xba
  eor rnd
  and #$00FF
  rts
fbank: stz p2
  lda f_bk,x
  sta p2+2
  rts

; ---------- the ways of playing ----------
game_start:
  AXY16
  ldx #$1FFF
  txs
  stz scl
  stz sch
  stz nfight
  stz gix
  stz mode
  stz dark
  CF tries
  sta tries
  CF level
  sta lvlc
  lda demo
  jne demo_go
  lda cfg+CFG::boot*2
  bne @boot
  lda cfg+G+FG::nmodes*2
  dec
  jne menu
  ldx cfg+G+FG::modes*2 ; only one: straight to it
  lda f:HBK,x
  jmp go_mode
@boot:                  ; from the editor: this stage
  dec
  sta stage
  jsr st_read
  lda st+ST::mode*2
  bne :+
  lda #MD::guard
  sta mode
  ldx #0
@f: lda stage
  jsr gst_at
  cmp stage
  beq @g
  inc gix
  lda gix
  cmp cfg+G+FG::ngst*2
  bcc @f
  stz gix
@g: jmp guard_go
: lda #MD::cpu
  sta mode
  ldx cfg+G+FG::boots*2
  lda f:HBK,x
  sta ch1
  lda f:HBK+2,x
  sta ch2
  stz chs
@v: ldx chs
  jsr vst_at
  cmp stage
  beq @vg
  inc chs
  lda chs
  cmp cfg+G+FG::nvst*2
  bcc @v
  stz chs
@vg: jmp vs_go
gst_at:                 ; stage of the guard number gix
  lda gix
  asl
  adc cfg+G+FG::gst*2
  tax
  lda f:HBK,x
  rts
vst_at: lda chs
  asl
  adc cfg+G+FG::vst*2
  tax
  lda f:HBK,x
  rts

menu:
  CF menupic
  jsr whole_pic
  stz m1
  jsr mdraw
  jsr fade_in
@l: jsr wait
  lda padn
  bit #$0800
  beq :+
  dec m1
  bpl @mv
  CF nmodes
  dec
  sta m1
  bra @mv
: bit #$2400
  beq :+
  inc m1
  lda m1
  cmp cfg+G+FG::nmodes*2
  bcc @mv
  stz m1
@mv: lda #1
  jsr sfx
  jsr mdraw
  bra @l
: bit #$5000|$80
  bne @go
  bit #$8000            ; B: back
  beq @l
  jsr fade_out
  jmp title
@go: lda #0
  jsr sfx
  jsr fade_out
  lda m1
  asl
  adc cfg+G+FG::modes*2
  tax
  lda f:HBK,x
go_mode:
  sta mode
  cmp #MD::guard
  jeq guard_go
  jmp select
mdraw:
  stz m2
  CF menurow
  sta m3
@l: lda m2
  asl
  adc cfg+G+FG::modes*2
  tax
  lda f:HBK,x
  clc
  adc #40
  tay
  lda #$2000
  ldx m2
  cpx m1
  bne :+
  lda #$2400
: sta t0
  ldx m3
  jsr txt_center
  lda m3
  clc
  adc #128
  sta m3
  inc m2
  lda m2
  cmp cfg+G+FG::nmodes*2
  bcc @l
  rts

demo_go:
  CF demolen
  sta demot
  lda demos             ; another one each time: guard and fight in turns
  inc demos
  lsr
  sta gix
  sta chs
  bcs @vs
  CF ngst
  beq @vs
@g: lda gix
  cmp cfg+G+FG::ngst*2
  bcc :+
  sbc cfg+G+FG::ngst*2
  sta gix
  bra @g
: lda #MD::guard
  sta mode
  jmp guard_go
@vs: CF nvst
  bne :+
  stz gix
  CF ngst
  bne @g
  stz demo
  jmp title
: lda chs
  cmp cfg+G+FG::nvst*2
  bcc :+
  sbc cfg+G+FG::nvst*2
  sta chs
  bra :-
: lda #MD::cpu
  sta mode
  ldx cfg+G+FG::boots*2
  lda f:HBK,x
  sta ch1
  lda f:HBK+2,x
  sta ch2
  lda #2
  sta lvlc
  jmp vs_go
anyf: jsr rnd8          ; any fighter
  ldy cfg+G+FG::nf*2
  jsr divu
  lda $4216
  rts
other:                  ; one that is not ch1, if there is
  CF nf
  dec
  bne :+
  lda ch1
  rts
: jsr anyf
  cmp ch1
  beq :-
  rts

demo_chk:
  lda demo
  beq @x
  lda padn
  and #$90C0
  ora mbt
  bne @go
  lda inj
  bne @go
  dec demot
  beq @end
  CF demoat
  sta t0
  ldx #64
  lda gd
  bne :+
  ldx #25*64
: lda frame
  and #63
  bne :+
  ldy #0
  jmp txt_str
: cmp #44
  bne @x
  jmp row_clear
@x: rts
@go: stz demo
  stz inj
  lda #0
  jsr sfx
  jsr fade_out
  jmp title
@end:
  jsr fade_out
  jmp rec_loop
exit_chk:               ; SELECT held and START: back to the title
  lda pad
  and #$2000
  beq @x
  lda padn
  and #$1000
  beq @x
  jsr fade_out
  jmp title
@x: rts

save_rec:
  lda sch
  sta rvh
  lda scl
  sta rvl
  ora sch
  beq @x
  lda #0
  jmp rec_new
@x: rts
rec_fmt:
  lda rvl
  ldy #4
  jsr txt_num
  lda rvh
  ldy #4
  jmp txt_num

; ---------- choosing ----------
select:
  stz m4                ; 0 the first one, 1 the rival, 2 the stage
sel_load:
  jsr vst_at
  jsr stage_in
  stz gd
  ldx #0
  lda ch1
  jsr setf
  ldx #2
  lda ch2
  jsr setf
  lda #64*16
  sta f_x
  lda #192*16
  sta f_x+2
  lda #1
  sta f_dir+2
  jsr sel_draw
  jsr draw
  jsr fade_in
@l: jsr sel_anim
  jsr draw
  jsr wait
  lda padn
  ldy m4
  cpy #1
  bne :+
  ldy mode
  cpy #MD::p2
  bne :+
  ora pad2n             ; the second one chooses with either pad
: bit #$0200
  bne @le
  bit #$0100
  bne @ri
  bit #$5000|$80
  bne @ok
  bit #$8000
  beq @l
  lda m4                ; B: back
  bne :+
  jsr fade_out
  jmp title
: dec m4
@redraw: lda #1
  jsr sfx
  jsr sel_draw
  bra @l
@le: ldy #$FFFF
  bra @ch
@ri: ldy #1
@ch: jsr sel_step
  bcc @redraw
  lda #1                ; another stage: it is seen
  jsr sfx
  jsr fade_out
  jmp sel_load
@ok: lda #0
  jsr sfx
  inc m4
  lda m4
  cmp #2
  bcs @st
  lda mode
  cmp #MD::cpu
  beq @redraw
  cmp #MD::p2
  beq @redraw
  cmp #MD::train
  beq @redraw
  bra @go
@st: bne @go
  CF nvst
  cmp #2
  bcs @redraw
@go: jsr fade_out
  jmp vs_go
sel_step:               ; Y = +1 or -1. Carry set if the stage changes
  sty m3
  lda m4
  cmp #2
  beq @stg
  asl
  tax
  lda ch1,x
  clc
  adc m3
  bpl :+
  CF nf
  dec
: cmp cfg+G+FG::nf*2
  bcc :+
  lda #0
: sta ch1,x
  jsr setf
  clc
  rts
@stg: lda chs
  clc
  adc m3
  bpl :+
  CF nvst
  dec
: cmp cfg+G+FG::nvst*2
  bcc :+
  lda #0
: sta chs
  sec
  rts
sel_anim:
  ldx #2
: phx
  jsr fbank
  lda #SL::idle
  jsr playif
  jsr tick
  plx
  dex
  dex
  bpl :-
  rts
sel_draw:
  ldx #2*64
  jsr row_clear
  ldx #5*64
  jsr row_clear
  ldx #7*64
  jsr row_clear
  lda #$2400
  sta t0
  lda m4
  clc
  adc #50
  tay
  ldx #2*64
  jsr txt_center
  lda #1                ; the rival is not seen until it is its turn
  sta f_hid+2
  lda m4
  beq :+
  lda mode
  cmp #MD::cpu
  beq @two
  cmp #MD::p2
  beq @two
  cmp #MD::train
  bne :+
@two: stz f_hid+2
  ldx #5*64+48
  ldy #2
  jsr nameat
: ldx #5*64+16
  ldy #0
  jsr nameat
  lda m4
  cmp #2
  bne :+
  lda #$2000
  sta t0
  ldy st+ST::name*2
  ldx #7*64
  jsr txt_center
: rts
nameat:                 ; the name of fighter Y with its middle at X
  lda #$2000
  sta t0
  cpy #0
  beq :+
  lda #$2C00
  sta t0
: phx
  tyx
  REC namel
  and #$FFFE
  sta t1
  REC name
  tay
  pla
  sec
  sbc t1
  tax
  jmp txt_str

setf:                   ; fighter X is number A, just as new
  phx
  pha
  ldy #lastf-firstf-4
: lda firstf,x          ; all that is its own
  stz firstf,x
  inx
  inx
  inx
  inx
  dey
  dey
  dey
  dey
  bpl :-
  pla
  plx
  asl
  asl
  asl
  asl
  asl
  clc
  adc cfg+G+FG::fighters*2
  sta f_rec,x
  phx
  tax
  lda f:HBK+FR::data*2,x
  pha
  lda f:HBK+FR::bank*2,x
  tay
  lda f:HBK+FR::life*2,x
  sta t1
  pla
  plx
  sta f_base,x
  tya
  sta f_bk,x
  lda t1
  sta f_life,x
  lda #$FFFF
  sta f_cur,x
  cpx #0
  beq :+
  lda f_rec             ; the same one twice: with its other colours
  cmp f_rec+2
  bne :+
  lda #1
  sta f_pal+2
: inc palq
  jsr fbank
  lda #SL::idle
  jmp play0

; ---------- start of a stage ----------
st_read:                ; A = stage: its record
  asl
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::levpt*2
  tax
  lda f:HBK+LV::datpt*2,x
  tay
  lda f:HBK+LV::datbk*2,x
  sta p1+2
  stz p1                ; from here on p1 = the bank of the stage
  ldx #0
: lda [p1],y
  sta st,x
  iny
  iny
  inx
  inx
  cpx #ST::size*2
  bne :-
  rts
stage_in:
  sta stage
  pha
  jsr load_level
  pla
  jsr st_read
  ldx #p_k-o_k+NP*2-2
: stz o_k,x
  dex
  dex
  bpl :-
  stz bg2x
  stz bg2y
  stz bg1x
  stz camx
  stz stop
  stz msgt
  stz showin
  stz goon
  stz phase
  stz t7y
  stz f_rec
  stz f_rec+2
  stz r_an
  stz r_an+2
  inc hudd
  stz t7
: lda t7
  jsr pic_strip
  inc t7
  lda t7
  cmp #28
  bne :-
  jsr fx_m7
  lda lv+LV::music*2
  jmp music

; ---------- the guard ----------
guard_go:
  jsr gst_at
  jsr stage_in
  lda #1
  sta gd
  ldx #0
  lda st+ST::who*2
  jsr setf
  ldx #2
  stz f_rec+2
  inc f_hid+2
  lda st+ST::px*2
  asl
  asl
  asl
  asl
  sta f_x
  lda st+ST::pos*2
  cmp #1
  bne :+
  sta f_dir
: lda st+ST::secs*2
  sta secs
  lda #60
  sta subs
  sta gap
  stz lvl
  stz prog
  jsr ghud
  jsr draw
  jsr fade_in
  lda demo
  bne gmain
  jsr ready
gmain:
  jsr exit_chk
  jsr demo_chk
  jsr do_pause
  ldx #0
  ldy #2
  sty oi
  lda pad
  sta f_inp
  lda demo
  beq :+
  jsr think
: ldx #0
  jsr buffer
  lda stop
  beq :+
  dec stop
  bra @dr
: inc tm
  ldx #0
  jsr control
  jsr spawn
  jsr things
  jsr shots
  jsr clock
@dr: jsr parts
  jsr draw
  jsr ghud
  jsr wait
  lda goon
  beq gmain
  cmp #2
  beq @lost
  jsr won
  inc gix
  lda gix
  cmp cfg+G+FG::ngst*2
  bcc @again
  jsr save_rec
  jmp ending
@lost:
  jsr fallen
  lda tries
  beq :+
@again: jmp guard_go
: jsr save_rec
  jmp gameover

; the name of the stage, the master, and a button
ready:
  lda #1
  sta showin
  lda #$2400
  sta t0
  ldy st+ST::name*2
  lda st+ST::sign*2
  bne :+
  ldx #8*64
  jsr txt_center
: lda #30
  sta t7y
@l: lda cfg+CFG::txtpal*2
  sta t0
  ldx #5*64
  lda frame
  and #32
  bne :+
  ldy #17
  jsr txt_center
  bra :++
: jsr row_clear
: jsr sel_anim1
  jsr draw
  jsr ghud
  jsr wait
  lda t7y
  beq :+
  dec t7y
  bra @l
: jsr pressed
  beq @l
  stz showin
  ldx #5*64
  jsr row_clear
  ldx #8*64
  jsr row_clear
  lda #0
  jsr sfx
  stz padn
  lda #18
message:                ; A = text: in the middle, for a second and a half
  pha
  ldx #6*64
  jsr row_clear
  lda #$2400
  sta t0
  ply
  ldx #6*64
  jsr txt_center
  lda #90
  sta msgt
  rts
sel_anim1:
  ldx #0
  jsr fbank
  jmp tick

won:
  ldx #0
  jsr fbank
  lda #SL::win
  jsr play
  lda #20
  jsr message
  CF slevel
  jsr sfx
  ldx #0                ; what was coming goes away
: lda o_k,x
  beq :+
  jsr shoot
: inx
  inx
  cpx #NO*2
  bne :--
  lda f_life            ; the life left is worth something
  lsr
  jsr award
  bra show
fallen:
  lda #21
  jsr message
  dec tries
show:                   ; the game goes on by itself
  lda #170
  sta t7y
@l: jsr demo_chk
  inc tm
  ldx #0
  stz f_inp
  lda f_st
  beq :+
  jsr control
  bra :++
: jsr sel_anim1
: jsr things
  jsr parts
  jsr draw
  jsr ghud
  jsr wait
  dec t7y
  bne @l
  jmp fade_out

; it plays by itself: looks for the nearest thing and does what suits it
think:
  stz f_inp
  lda f_life            ; it holds out as long as the demonstration
  cmp #200
  bcs :+
  lda #200
  sta f_life
: lda #$7FFF
  sta t4
  ldy #$FFFF
  sty t5
  ldx #0
@l: lda o_k,x
  beq @n
  lda o_s,x
  cmp #3
  bcs @n
  jsr odist
  cmp t4
  bcs @n
  sta t4
  stx t5
@n: inx
  inx
  cpx #NO*2
  bne @l
  ldx t5
  bmi @x
  lda o_x,x             ; towards it
  cmp f_x
  lda #$0100
  bcs :+
  lda #$0200
: ldy st+ST::pos*2
  cpy #2
  beq :+
  lda #0
: sta f_inp
  ITEM reach
  cmp t4
  bcc @x
  ITEM ctr
  sta t6
  lda f_st
  bne @x
  lda t6
  ora f_inp
  sta f_inp
  stz f_prv
@x: rts
odist:                  ; distance from thing X to the fighter, in dots
  lda f_x
  sec
  sbc o_x,x
  jsr abs
  lsr
  lsr
  lsr
  lsr
  rts

; ---------- what comes out ----------
spawn:
  lda goon
  bne @x
  dec gap
  beq :+
@x: rts
: lda lvl               ; the next one: sooner in each level
  ldy st+ST::rates*2
  jsr times
  sta t0
  lda st+ST::rate*2
  sec
  sbc t0
  bmi :+
  cmp st+ST::ratem*2
  bcs :++
: lda st+ST::ratem*2
: sta t6
  jsr rand              ; from 3/4 to 5/4
  and #63
  clc
  adc #96
  tay
  lda t6
  jsr mulu
  bne :+
  inc
: sta gap
  stz sumw              ; which one: the ones of this level, by their weight
  ldy st+ST::itp*2
  ldx st+ST::nit*2
  beq @x
@s: jsr itw
  clc
  adc sumw
  sta sumw
  tya
  clc
  adc #IT::size*2
  tay
  dex
  bne @s
  lda sumw
  beq @x
  jsr rand
  sta $4204
  A8
  lda sumw
  sta $4206
  A16
  phx
  plx
  phx
  plx
  lda $4216
  sta t6
  ldy st+ST::itp*2
@f: jsr itw
  sta t5
  lda t6
  sec
  sbc t5
  bcc @got
  sta t6
  tya
  clc
  adc #IT::size*2
  tay
  bra @f
@got:
  ldx #0                ; a free place
: lda o_k,x
  beq :+
  inx
  inx
  cpx #NO*2
  bne :-
  rts
: tya
  inc                   ; (+1 so that it is never 0)
  sta o_k,x
  lda st+ST::pos*2
  beq @right
  cmp #1
  beq @left
  jsr rand
  and #$0100
  bne @left
@right:
  lda #1
  sta o_d,x
  lda #272*16
  bra :+
@left:
  stz o_d,x
  lda #.loword(-16*16)
: sta o_x,x
  stz o_s,x
  stz o_h,x
  stz o_t,x
  ITEM hp
  sta o_hp,x
  ITEM hy
  asl
  asl
  asl
  asl
  sta o_y,x
  ITEM vy0
  sta o_vy,x
  ITEM move
  cmp #2
  beq :+                ; what is thrown keeps its speed, so that it lands where it should
  lda lvl
  ldy st+ST::fast*2
  jsr times
  clc
  adc #128
  tay
  phy
  ITEM v
  ply
  jsr mulu
  bra :++
: ITEM v
: ldy o_d,x
  beq :+
  eor #$FFFF
  inc
: sta o_vx,x
  ITEM snd
  beq :+
  dec
  phx
  jsr sfx
  plx
: rts
itw:                    ; weight of the thing in Y, 0 if it is for later. Keeps X, Y
  phy
  tya
  clc
  adc #IT::lvl*2
  tay
  lda lvl
  cmp [p1],y
  bcc @no
  iny
  iny
  lda [p1],y
  ply
  rts
@no: lda #0
  ply
  rts
things:
  ldx #0
@l: lda o_k,x
  bne :+
@n: inx
  inx
  cpx #NO*2
  bne @l
  rts
: inc o_t,x
  lda o_h,x
  beq :+
  dec o_h,x
: lda o_x,x
  clc
  adc o_vx,x
  sta o_x,x
  clc
  adc #40*16            ; gone
  cmp #340*16
  bcc :+
  lda o_s,x             ; it went by without touching
  cmp #3
  bcs @off
  lda st+ST::dodge*2
  jsr award
  ITEM brk
  bne @off
  jsr advance
@off: stz o_k,x
  bra @n
: lda o_y,x
  bpl :+
  cmp #.loword(-60*16)
  bcc @off
: lda o_s,x
  cmp #3
  beq @fly
  ITEM move
  asl
  tay
  lda @tab,y
  sta t9
  phx
  jsr @go
  plx
  lda o_s,x
  cmp #3
  bcs @n
  jsr touch
  bra @n
@fly: lda o_vy,x
  sec
  sbc #5
  sta o_vy,x
  clc
  adc o_y,x
  sta o_y,x
  jmp @n
@go: jmp (t9)
@tab: .word @none,@none,@arc,@bounce,@snake,@wave
@none: rts
@arc: lda o_vy,x
  sec
  sbc #3
  sta o_vy,x
  clc
  adc o_y,x
  sta o_y,x
  ITEM hh
  asl
  asl
  asl
  asl
  cmp o_y,x
  bcc @none
  sta o_y,x             ; on the floor it goes on rolling
  stz o_vy,x
  rts
@bounce:
  lda o_vy,x
  sec
  sbc #4
  sta o_vy,x
  clc
  adc o_y,x
  sta o_y,x
  ITEM hh
  asl
  asl
  asl
  asl
  cmp o_y,x
  bcc @none
  sta o_y,x
  ITEM vy0
  sta o_vy,x
  rts
@snake:
  lda o_s,x
  beq @crawl
  cmp #1
  beq @wait
  lda o_vy,x
  sec
  sbc #4
  sta o_vy,x
  clc
  adc o_y,x
  sta o_y,x
  ITEM hy
  asl
  asl
  asl
  asl
  cmp o_y,x
  jcc @none
  sta o_y,x
  stz o_vy,x
  lda #4                ; if it missed, it goes away
  sta o_s,x
  rts
@crawl:
  jsr odist
  cmp #60
  bcs @r
  inc o_s,x
  stz o_t,x
  stz o_vx,x
@r: rts
@wait:
  lda o_t,x
  cmp #26
  bcc @r
  inc o_s,x
  lda #44
  sta o_vy,x
  lda #40
  ldy o_d,x
  beq :+
  lda #.loword(-40)
: sta o_vx,x
  rts
@wave:
  lda o_t,x
  asl
  asl
  and #$00FF
  tay
  lda #12*16
  jsr smul
  sta t5
  ITEM hy
  asl
  asl
  asl
  asl
  clc
  adc t5
  sta o_y,x
  rts


touch:                  ; thing X with the hit, and with the body
  lda f_st
  cmp #FT::fall
  jcs @x
  lda o_h,x
  bne @body
  ldy #22
  jsr gbox
  bcs @body
  jsr overlap
  bcc @body
  phx
  ldx #0
  jsr fbank
  ANF snd               ; (only a blow hits)
  lda f_slot
  plx
  cmp #SL::lp
  bcc @body
  cmp #SL::thrown
  bcs @body
  jsr strike
@body:
  lda o_k,x
  beq @x
  lda o_s,x
  cmp #3
  bcs @x
  lda f_inv
  bne @x
  ldy #10
@b: jsr gbox
  bcs :+
  jsr overlap
  bcs @got
: tya
  clc
  adc #4
  tay
  cpy #22
  bcc @b
@x: rts
@got:
  lda f_slot
  cmp #SL::block
  beq :+
  cmp #SL::cblock
  bne @hurt
: lda o_x,x             ; blocking only what comes from the front
  cmp f_x
  lda #0
  bcs :+
  inc
: cmp f_dir
  bne @hurt
  CF sblock
  jsr sfx
  lda #P_GUARD
  jsr spark
  jmp shoot
@hurt:
  ITEM dmg
  sta t5
  lda f_life
  sec
  sbc t5
  beq :+
  bpl @liv
: lda #2
  sta goon
  lda #0
@liv: sta f_life
  phx
  ldx #0
  jsr fbank
  lda #0
  sta f_buf
  lda f_life
  beq @dead
  lda #FT::stun
  sta f_st
  lda #22
  sta f_stun
  lda #SL::hit
  jsr play
  bra :+
@dead: lda #FT::fall
  sta f_st
  lda #166
  sta f_vy
  lda #64
  sta f_y
  lda #SL::ko
  jsr play
  CF sfall
  jsr sfx
: plx
  lda #70
  sta f_inv
  lda #6
  sta shake
  sta stop
  CF shard
  jsr sfx
  lda #P_SPARK
  jsr spark
  ITEM brk
  cmp #1
  jeq pieces
  cmp #2
  jeq shoot
  lda #4
  sta o_s,x
  rts
strike:                 ; thing X is hit
  ITEM brk
  bne @hit
  CF sblock             ; it cannot be broken
  jsr sfx
  lda #12
  sta o_h,x
  lda #P_GUARD
  jmp spark
@hit:
  lda #14
  sta o_h,x
  lda #4
  sta stop
  CF shit
  jsr sfx
  lda #P_SPARK
  jsr spark
  lda f_gau
  clc
  adc #60
  cmp #1000
  bcc :+
  lda #1000
: sta f_gau
  lda f_lvl             ; the strong ones count double, and the special ones three times
  ldy #1
  cmp #6
  bcc :+
  iny
  cmp #7
  bcc :+
  iny
: sty t5
  lda o_hp,x
  sec
  sbc t5
  sta o_hp,x
  beq @brk
  bmi @brk
  lda o_vx,x            ; it holds: pushed back a little
  asl
  asl
  eor #$FFFF
  inc
  clc
  adc o_x,x
  sta o_x,x
  rts
@brk:
  ITEM pts
  jsr award
  jsr advance
  ITEM brk
  cmp #1
  beq pieces
shoot:                  ; thing X goes flying
  lda #3
  sta o_s,x
  lda #56
  sta o_vy,x
  lda #48
  ldy o_x,x
  bmi @l
  cpy f_x
  bcs :+
@l: lda #.loword(-48)
: sta o_vx,x
  rts
pieces:
  lda #4
  sta t8
: lda #P_PIECE
  jsr spark
  dec t8
  bne :-
  lda #4
  sta shake
  stz o_k,x
  rts
gbox:                   ; box Y of the fighter of the guard. Keeps X, Y
  phx
  phy
  sty ybox
  ldx #0
  jsr fbox
  ply
  plx
  rts
; does the box touch thing X? Carry set if it does. Keeps X, Y
overlap:
  phy
  lda o_k,x
  clc
  adc #IT::hw*2-1
  tay
  lda [p1],y
  sta t2
  iny
  iny
  lda [p1],y
  sta t3
  lda o_x,x
  jsr sr4
  sta t4
  sec
  sbc t2
  sta ax0
  lda t4
  clc
  adc t2
  sta ax1
  lda o_y,x
  jsr sr4
  sta t4
  sec
  sbc t3
  sta ay0
  lda t4
  clc
  adc t3
  sta ay1
  ply
boxes:                  ; do both boxes touch? Carry set if they do
  lda ax1
  sec
  sbc bx0
  bmi @no
  lda bx1
  sec
  sbc ax0
  bmi @no
  lda ay1
  sec
  sbc by0
  bmi @no
  lda by1
  sec
  sbc ay0
  bmi @no
  sec
  rts
@no: clc
  rts
fbox:                   ; box ybox (10, 14, 18 the body, 22 the hit) of fighter X, in dots of the stage. Carry set if there is none
  jsr fbank
  jsr fraddr
  clc
  adc ybox
  tay
  lda [p2],y
  sta t2
  iny
  iny
  lda [p2],y
  sta t3
  ora t2
  beq @no
  lda f_x,x
  jsr sr4
  sta t4
  lda t2
  jsr sx8
  sta bx0
  lda t2+1
  jsr sx8
  sta bx1
  lda f_dir,x
  beq :+
  lda bx0
  eor #$FFFF
  inc
  pha
  lda bx1
  eor #$FFFF
  inc
  sta bx0
  pla
  sta bx1
: lda bx0
  clc
  adc t4
  sta bx0
  lda bx1
  clc
  adc t4
  sta bx1
  lda f_y,x
  jsr sr6
  sta t4
  lda t3
  jsr sx8
  clc
  adc t4
  sta by0
  lda t3+1
  jsr sx8
  clc
  adc t4
  sta by1
  clc
  rts
@no: sec
  rts
sx8: and #$00FF
  cmp #$0080
  bcc :+
  ora #$FF00
: rts

; ---------- pieces and sparks ----------
spark:                  ; A = kind, where thing X is
  sta t6
  phx
  lda o_x,x
  sta t4
  lda o_y,x
  sta t5
  ldx #0
: lda p_t,x
  beq :+
  inx
  inx
  cpx #NP*2
  bne :-
  plx
  rts
: lda t4
  sta p_x,x
  lda t5
  sta p_y,x
  lda t6
  sta p_k,x
  cmp #P_PIECE
  beq @pc
  stz p_vx,x
  stz p_vy,x
  lda #12
  sta p_t,x
  plx
  rts
@pc: jsr rand
  and #63
  sec
  sbc #32
  sta p_vx,x
  jsr rand
  and #31
  clc
  adc #36
  sta p_vy,x
  lda #44
  sta p_t,x
  plx
  rts
parts:
  ldx #0
@l: lda p_t,x
  beq @n
  dec p_t,x
  lda p_k,x
  cmp #P_PIECE
  bne @n
  lda p_vy,x
  sec
  sbc #4
  sta p_vy,x
  clc
  adc p_y,x
  sta p_y,x
  lda p_x,x
  clc
  adc p_vx,x
  sta p_x,x
@n: inx
  inx
  cpx #NP*2
  bne @l
  rts


; ---------- points, level and time ----------
award:                  ; keeps X
  clc
  adc scl
: cmp #10000
  bcc :+
  sbc #10000
  inc sch
  bra :-
: sta scl
  lda #1
  sta hudd
  rts
advance:                ; one more for the bar. Keeps X
  phx
  lda #1
  sta hudd
  lda goon
  bne @x
  inc prog
  lda prog
  cmp st+ST::goal*2
  bcc @x
  stz prog
  inc lvl
  lda st+ST::maxl*2
  beq :+
  lda lvl
  cmp st+ST::maxl*2
  bcc :+
  lda #1
  sta goon
  bra @x
: CF slevel
  jsr sfx
  lda #19
  jsr message
@x: plx
  rts
clock:
  lda st+ST::secs*2
  beq @x
  dec subs
  bne @x
  lda #60
  sta subs
  lda #1
  sta hudd
  dec secs
  bne @x
  lda goon
  bne @x
  lda #1                ; it held out all the time
  ldy st+ST::maxl*2
  beq :+
  lda #2                ; but there were levels to reach
: sta goon
@x: rts
msgs:                   ; the message goes away by itself
  lda msgt
  beq :+
  dec msgt
  bne :+
  ldx #6*64
  jmp row_clear
: rts
ghud:
  jsr msgs
  lda frame             ; every other frame, or when something changes
  and #7
  beq :+
  lda hudd
  bne :+
  rts
: stz hudd
  CF hudp
  sta t0
  ldy #16               ; NV
  CF hudrow
  tax
  jsr txt_str
  CF hudrow
  clc
  adc #3*2
  tax
  lda lvl
  ldy #1
  jsr txt_num
  lda prog              ; the bar: 23 squares
  ldy #184
  jsr times
  ldy st+ST::goal*2
  jsr divu
  sta m1
  CF hudrow
  clc
  adc #8*2
  tax
  CF gbar
  sta barc
  CF hudf
  ldy #23
  jsr bar
  lda st+ST::secs*2
  beq :+
  CF hudp
  sta t0
  CF hudrow
  clc
  adc #30*2
  tax
  lda secs
  ldy #2
  cmp #100
  bcc @s2
  iny
@s2: jsr txt_num
: CF hudrow             ; life
  clc
  adc #64+2
  tax
  ldy #13
  phx
  ldx #0
  jsr lifepx
  plx
  CF hudl
  ldy #13
  jsr bar
  CF hudp
  sta t0
  CF liferow
  clc
  adc #29*2
  tax
  lda scl
  ldy #4
  jsr txt_num
  lda sch
  ldy #4
  jsr txt_num
  lda tries             ; how many times are left
  cmp #2
  bcc :+
  CF liferow
  clc
  adc #17*2
  tax
  lda #'x'
  clc
  adc t0
  jsr txt_put
  lda tries
  ldy #1
  cmp #10
  bcc @t1
  iny
  inx
  inx
@t1: jmp txt_num
: rts
lifepx:                 ; m1 = dots of life of fighter X, out of 104
  REC life
  lsr
  lsr
  lsr
  pha
  lda f_life,x
  ldy #13
  sta t2                ; * 13
  asl
  adc t2
  asl
  asl
  adc t2
  ply
  jsr divu
  sta m1
  bne :+
  lda f_life,x
  beq :+
  inc m1
: rts
bar:                    ; X = place, A = attributes, Y = squares, m1 = dots. With the mirror bit it grows to the left
  sta m2
  sty m3
@l: lda m1
  bpl :+
  lda #0
: cmp #8
  bcc :+
  lda #8
: clc
  adc barc
  ora m2
  jsr txt_put
  bit m2
  bvc :+
  dex
  dex
  dex
  dex
: lda m1
  sec
  sbc #8
  sta m1
  dec m3
  bne @l
  rts

; ---------- the fighters ----------
fraddr:                 ; A = address of the drawing that fighter X shows
  lda f_fi,x
  asl
  sta t0
  asl
  asl
  adc t0
  sta t0                ; 10
  lda f_fi,x
  asl
  asl
  asl
  asl
  adc t0                ; 26
  adc f_an,x
  adc #AN::size*2
  rts
playif: cmp f_slot,x
  bne play
  rts
play:                   ; fighter X begins movement A
  cmp #SL::idle
  bne :+
play0: lda #0
: sta f_slot,x
  asl
  clc
  adc f_base,x
  tay
  lda [p2],y
  sta f_an,x
  stz f_fi,x
  stz f_done,x
newfr: jsr fraddr
  tay
  lda [p2],y
  sta f_ft,x
  ANF sndf
  cmp f_fi,x
  bne @x
  ANF snd
  beq @x
  dec
  phx
  jsr sfx
  plx
@x: rts
tick:                   ; one frame more of its movement
  dec f_ft,x
  bne @x
  ANF n
  dec
  cmp f_fi,x
  beq @end
  inc f_fi,x
  bra newfr
@end: ANF loop
  beq :+
  ANF n
  dec
  beq :+                ; only one drawing
  stz f_fi,x
  bra newfr
: inc f_ft,x
  lda #1
  sta f_done,x
@x: rts

; what is pressed, kept for some frames, and the last directions
.macro BTN mask,slot
  .word mask,slot
.endmacro
btn_v: .word $4000,SL::lp,$0040,SL::mp,$0020,SL::hp,$8000,SL::lk,$0080,SL::mk,$0010,SL::hk
btn_g: .word $4000,SL::mp,$0040,SL::hp,0,0,$8000,SL::mk,$0080,SL::hk,0,0
buffer:                 ; X = fighter
  lda f_prv,x
  eor #$FFFF
  and f_inp,x
  sta t4                ; new ones
  lda phase
  dec
  ora gd                ; only while they fight
  beq :+
  lda gd
  bne :+
  stz t4
: ldy #0
@l: lda gd
  bne @g
  lda btn_v,y
  and t4
  beq @n
  lda btn_v+2,y
  bra @b
@g: lda btn_g,y
  and t4
  beq @n
  lda btn_g+2,y
@b: sta f_buf,x
  lda #9
  sta f_buft,x
@n: iny
  iny
  iny
  iny
  cpy #24
  bne @l
  jsr dirs
  lda f_buft,x
  cmp #9
  bne :+
  jsr command
: lda gd
  bne @sel
  lda f_inp,x           ; two buttons at once: the two weak ones grab, the two strong ones are the super
  and #$C000
  cmp #$C000
  bne :+
  lda t4
  and #$C000
  beq :+
  lda #SL::throw
  sta f_buf,x
  lda #7
  sta f_buft,x
: lda f_inp,x
  and #$0030
  cmp #$0030
  bne @sel
  lda t4
  and #$0030
  bne @su
@sel: lda t4
  and #$2000
  beq :+
@su: lda #SL::super
  sta f_buf,x
  lda #9
  sta f_buft,x
: lda f_inp,x
  sta f_prv,x
  rts
dirs:                   ; the direction as on a number pad, looking to the right
  lda #5
  sta t5
  lda f_inp,x
  bit #$0800
  beq :+
  lda #8
  bra :++
: bit #$0400
  beq :++
  lda #2
: sta t5
: lda f_inp,x
  and #$0300
  beq @z
  cmp #$0100
  beq :+
  lda #$FFFF
  bra :++
: lda #1
: ldy f_dir,x
  beq :+
  eor #$FFFF
  inc
: clc
  adc t5
  sta t5
@z: txa                 ; eight for each
  asl
  asl
  asl
  tay
  lda t5
  cmp h_d,y
  bne :+
  rts
: phx
  tyx
  ldy #7
@s: lda h_d+12,x        ; the oldest one goes
  sta h_d+14,x
  lda h_t+12,x
  sta h_t+14,x
  dex
  dex
  dey
  bne @s
  plx
  txa
  asl
  asl
  asl
  tay
  lda t5
  sta h_d,y
  lda tm
  sta h_t,y
  rts
cmds: .byte 0,0,0,0, 6,3,2,0, 4,1,2,0, 3,2,6,0, 6,5,6,0, 6,4,0,0   ; from the last one back
command:                ; do the last directions ask for a special move?
  jsr fbank
  lda #0
  sta q_l
  stz t8
  lda f_buf,x
  cmp #SL::lk
  lda #0
  rol
  sta t9                ; punch or kick
  lda #SL::s1
  ldy f_y,x
  beq :+
  lda #SL::as1
: sta t7
  jsr @try
  inc t7
  jsr @try
  lda t8
  beq :+
  sta f_buf,x
: rts
@try:
  lda t7
  asl
  clc
  adc f_base,x
  tay
  lda [p2],y
  beq @no
  sta t6
  clc
  adc #AN::fam*2
  tay
  lda [p2],y
  cmp t9
  bne @no
  lda t6
  clc
  adc #AN::cmd*2
  tay
  lda [p2],y
  beq @no
  asl
  asl
  phx
  sta t5
  txa
  asl
  asl
  asl
  tay                   ; last directions
  lda tm
  sec
  sbc h_t,y
  cmp #13
  bcs @nx
  ldx t5
  lda #8
  sta t4
@c: lda cmds,x
  and #$00FF
  beq @yes
  cmp h_d,y
  bne :+
  inx
  lda cmds,x
  and #$00FF
  beq @yes
: iny
  iny
  dec t4
  bne @c
@nx: plx
@no: rts
@yes: lda tm            ; quick enough? (since the first one ended)
  sec
  sbc h_t-2,y
  cpx t5
  beq @nx
  cmp #27
  bcs @nx
  txa
  sec
  sbc t5
  cmp q_l
  bcc @nx
  sta q_l
  lda t7
  sta t8
  bra @nx

attack:                 ; fighter X begins hit A. Carry set if it can
  sta t7
  asl
  clc
  adc f_base,x
  tay
  lda [p2],y
  jeq @no
  lda t7
  cmp #SL::super
  bne @go
  CF gauge
  beq @no
  lda f_gau,x
  cmp #1000
  bcc @no
  stz f_gau,x
  lda #24
  sta stop
  sta dark
  CF ssuper
  phx
  jsr sfx
  plx
@go: lda #FT::atk
  sta f_st,x
  stz f_used,x
  stz f_land,x
  stz f_buf,x
  stz f_shot,x
  lda t7
  jsr play
  ANF lvl
  sta f_lvl,x
  ANF snd
  bne :+
  CF sswing
  phx
  jsr sfx
  plx
: ANF rise
  beq @ok
  sta f_vy,x
  lda f_y,x
  bne :+
  inc f_y,x
: lda #FT::air
  sta f_st,x
  sta f_air,x
  lda #5
  sta f_inv,x
@ok: sec
  rts
@no: stz f_buf,x
  clc
  rts

control:                ; one frame of fighter X
  jsr fbank
  lda f_buft,x
  beq :+
  dec f_buft,x
  bne :+
  stz f_buf,x
: lda f_inv,x
  beq :+
  dec f_inv,x
: lda f_comt,x
  beq :+
  dec f_comt,x
: lda f_st,x
  asl
  tay
  lda @tab,y
  sta t9
  jmp (t9)
@tab: .word c_free,c_air,c_atk,c_stun,c_fall,c_down,c_grab,c_held

fwd:                    ; t5 = 1 forward, 2 back, 0 neither
  stz t5
  lda f_inp,x
  and #$0300
  beq @x
  cmp #$0300
  beq @x
  xba
  dec                   ; 0 right, 1 left
  eor f_dir,x
  inc
  sta t5
@x: rts
c_free:
  stz f_vx,x
  lda gd
  beq @face
  lda st+ST::pos*2      ; in the middle it looks where it is told
  cmp #2
  bne @w
  lda f_inp,x
  and #$0300
  beq @w
  cmp #$0300
  beq @w
  xba
  dec
  sta f_dir,x
  bra @w
@face: ldy oi
  lda f_x,y
  cmp f_x,x
  beq @w
  lda #0
  bcs :+
  inc
: sta f_dir,x
@w: jsr fwd
  stz f_hb,x
  lda t5
  cmp #2
  bne :+
  inc f_hb,x
: lda f_inp,x
  and #$0400
  sta f_low,x
  lda f_buf,x
  beq @mv
  cmp #SL::throw
  bne :+
  jsr trythrow
  jcs physics
  bra @mv
: cmp #SL::lp           ; crouching
  bcc @a
  cmp #SL::hk+1
  bcs @a
  ldy f_low,x
  beq @a
  clc
  adc #6
@a: jsr attack
  jcs physics
@mv:
  lda f_inp,x
  bit #$0800
  beq @nj
  lda #FT::air
  sta f_st,x
  stz f_air,x
  REC jump
  sta f_vy,x
  lda gd
  bne :+
  lda t5
  beq :+
  REC walk              ; a third more than walking
  sta t6
  lsr
  lsr
  clc
  adc t6
  jsr signed
  sta f_vx,x
: CF sjump
  phx
  jsr sfx
  plx
  lda #SL::jump
  jsr play
  jmp physics
@nj: lda gd
  beq @nb
  lda f_inp,x           ; the guard blocks with L or R
  and #$0030
  beq @nb
  lda #SL::block
  ldy f_low,x
  beq @p
  inc
  bra @p
@nb: lda f_low,x
  beq :+
  lda #SL::crouch
  bra @p
: lda t5
  beq @idle
  ldy gd
  bne @idle
  REC walk
  ldy t5
  cpy #1
  beq :+
  sta t6                ; back, three quarters
  lsr
  lsr
  eor #$FFFF
  sec
  adc t6
: jsr signed
  sta f_vx,x
  lda t5                ; 1 walk, 2 back: the same numbers
  bra @p
@idle: lda f_slot,x
  cmp #SL::win
  bne :+
  lda phase
  cmp #2
  jeq physics
: lda #SL::idle
@p: jsr playif
  jmp physics
signed:                 ; speed A towards where t5 says: 1 forward, 2 back
  pha
  lda t5
  dec
  eor f_dir,x
  bne :+
  pla
  rts
: pla
  eor #$FFFF
  inc
  rts
c_air:
  jsr fwd
  stz f_hb,x
  lda f_air,x
  bne @used
  lda t5
  cmp #2
  bne :+
  inc f_hb,x
: lda f_buf,x
  beq @go
  cmp #SL::super
  beq @go
  cmp #SL::throw
  bne :+
  jsr trythrow
  bra @go
: cmp #SL::lp
  bcc :+
  cmp #SL::hk+1
  bcs :+
  adc #12
: jsr attack
  bcc @go
  lda #FT::air
  sta f_st,x
  sta f_air,x
  bra @go
@used: jsr advmove
  ANF proj
  beq @go
  jsr throwit
@go: jmp physics
advmove:                ; a movement that goes forward
  lda gd
  bne @x
  ANF move
  beq @x
  ldy f_dir,x
  beq :+
  eor #$FFFF
  inc
: clc
  adc f_x,x
  sta f_x,x
@x: rts
friction:               ; X keeps 7/8 of its speed... and the last bit goes
  lda f_vx,x
  beq @x
  jsr abs
  lsr
  lsr
  lsr
  inc
  sta t0
  lda f_vx,x
  bmi :+
  sec
  sbc t0
  sta f_vx,x
  rts
: clc
  adc t0
  sta f_vx,x
@x: rts
c_atk:
  jsr friction
  jsr advmove
  ANF proj
  beq :+
  jsr throwit
: lda f_fi,x            ; the second button came a little late
  bne @ch
  lda f_land,x
  bne @ch
  lda f_lvl,x
  cmp #10
  bcs @ch
  lda f_buf,x
  cmp #SL::throw
  bne @ch
  jsr trythrow
  jmp physics
@ch: CF chains          ; a hit that lands goes on with a stronger one, or with the super
  beq @nc
  lda f_land,x
  beq @nc
  lda f_buf,x
  beq @nc
  cmp #SL::throw
  beq @nc
  cmp #SL::lp
  bcc @nc
  cmp #SL::hk+1
  bcs :+
  tay
  lda f_inp,x
  and #$0400
  beq @st
  tya
  clc
  adc #6
  bra :+
@st: tya
: sta t7
  asl
  clc
  adc f_base,x
  tay
  lda [p2],y
  beq @nc
  clc
  adc #AN::lvl*2
  tay
  lda f_lvl,x
  cmp [p2],y
  bcs @nc
  lda t7
  jsr attack
@nc: lda f_done,x
  beq :+
  lda f_st,x
  cmp #FT::atk
  bne :+
  stz f_st,x
  lda #SL::idle
  jsr play
: jmp physics
c_stun:
  jsr friction
  dec f_stun,x
  beq :+
  jpl physics
:
  lda f_y,x
  bne :+
  stz f_st,x
  lda #SL::idle
  jsr play
  bra physics
: lda #FT::air
  sta f_st,x
  sta f_air,x
  lda #SL::jump
  jsr play
  bra physics
c_fall: bra physics
c_down:
  jsr friction
  lda f_life,x
  beq physics
  dec f_stun,x
  bne physics
  stz f_st,x
  lda #24
  sta f_inv,x
  lda #SL::idle
  jsr play
physics:
  jsr tick
  lda gd
  bne :+
  lda f_x,x
  clc
  adc f_vx,x
  sta f_x,x
: lda f_y,x
  ora f_vy,x
  beq @x
  lda f_y,x
  clc
  adc f_vy,x
  sta f_y,x
  beq @land
  bmi @land
  REC grav
  sta t0
  lda f_vy,x
  sec
  sbc t0
  sta f_vy,x
@x: rts
@land:
  stz f_y,x
  stz f_vy,x
  lda f_st,x
  cmp #FT::fall
  bne :+
  lda #FT::down
  sta f_st,x
  lda #38
  sta f_stun,x
  CF sfall
  phx
  jsr sfx
  plx
  rts
: cmp #FT::air
  bne @x
  stz f_st,x
  stz f_vx,x
  lda #SL::idle
  jmp play

; ---------- grabs ----------
trythrow:               ; carry set if it does something
  stz f_buf,x
  lda gd
  bne @no
  lda #SL::throw
  ldy f_y,x
  beq :+
  inc
: jsr attack
  bcs :+
@no: clc
  rts
: lda f_y,x
  beq :+
  lda #FT::air
  sta f_st,x
  sta f_air,x
: lda #1
  sta f_used,x
  ldy oi                ; is it near enough, and in the same place?
  lda f_y,y
  sec
  sbc f_y,x
  jsr abs
  cmp #26*64
  bcs @miss
  lda f_y,y
  beq :+
  lda #1
: sta t4
  lda f_y,x
  beq :+
  lda #1
: cmp t4
  bne @miss
  lda f_inv,y
  bne @miss
  lda f_st,y
  cmp #FT::stun
  bcs @miss
  lda f_life,y
  beq @miss
  jsr bodies
  clc
  adc #11*16
  sta t4
  lda f_x,y
  sec
  sbc f_x,x
  jsr abs
  cmp t4
  bcs @miss
  lda #FT::held
  sta f_st,y
  lda #FT::grab
  sta f_st,x
  lda #0
  sta f_stun,y
  sta f_vx,y
  sta f_vy,y
  sta f_vx,x
  sta f_vy,x
  sta f_gt,x
  lda f_dir,x
  eor #1
  sta f_dir,y
  jsr swapf
  lda #SL::thrown
  jsr play
  jsr swapf
  CF sblock
  phx
  jsr sfx
  plx
@miss: sec
  rts
swapf:                  ; the other fighter
  phx
  ldx oi
  pla
  sta oi
  jmp fbank
bodies:                 ; half the width of both, in 1/16. Keeps Y
  phy
  REC body
  sta t0
  jsr swapf
  REC body
  clc
  adc t0
  sta t0
  jsr swapf
  ply
  lda t0
  asl
  asl
  asl
  asl
  rts
c_grab:
  inc f_gt,x
  ldy oi
  lda f_y,x
  sta f_y,y
  jsr bodies
  ldy f_dir,x
  beq :+
  eor #$FFFF
  inc
: clc
  adc f_x,x
  ldy oi
  sta f_x,y
  lda f_buf,y           ; it gets free if it grabs too
  cmp #SL::throw
  bne :+
  lda f_gt,x
  cmp #10
  bcs :+
  jmp free2
: jsr tick
  jsr swapf
  jsr tick
  jsr swapf
  lda f_gt,x
  cmp #10
  bcc @x
  ANF rel
  sta t0
  lda f_fi,x
  cmp t0
  bcc @x
  lda #FT::atk          ; and lets go
  ldy f_y,x
  beq :+
  lda #FT::air
: sta f_st,x
  sta f_air,x
  jsr loadhit
  lda #1
  sta d_down
  lda #3
  sta d_high
  ldy oi
  lda #FT::free
  sta f_st,y
  lda f_x,y
  jsr sr4
  sta d_x
  lda f_y,y
  jsr sr6
  clc
  adc #24
  sta d_y
  jmp landhit
@x: rts
free2:
  jsr @one
  jsr swapf
  jsr @one
  jsr swapf
  CF sblock
  phx
  jsr sfx
  plx
  rts
@one: lda #14
  sta f_inv,x
  stz f_buf,x
  lda #.loword(-9*16)
  ldy f_dir,x
  beq :+
  lda #9*16
: clc
  adc f_x,x
  sta f_x,x
  lda #SL::idle
  stz f_st,x
  ldy f_y,x
  beq :+
  inc f_st,x
  inc f_air,x
  lda #SL::jump
: jmp play
c_held: ldy oi          ; if the other one was hit meanwhile
  lda f_st,y
  cmp #FT::grab
  beq :+
  stz f_st,x
  lda #SL::idle
  jmp play
: rts

; ---------- what is thrown ----------
throwit:                ; the drawing of the hit lets it go
  lda f_shot,x
  jne @x
  ANF rel
  sta t0
  lda f_fi,x
  cmp t0
  bcc @x
  inc f_shot,x
  lda #1
  sta f_used,x
  lda r_an,x
  bne @x                ; one at once
  ldy #22               ; from the middle of its hit
  sty ybox
  jsr fbox
  bcc :+
  lda f_x,x
  jsr sr4
  sta bx0
  sta bx1
  lda f_y,x
  jsr sr6
  clc
  adc #26
  sta by0
  sta by1
: lda bx0
  clc
  adc bx1
  asl
  asl
  asl
  sta r_x,x
  lda by0
  clc
  adc by1
  asl
  asl
  asl
  sta r_y,x
  lda f_an,x
  sta r_an,x
  stz r_vy,x
  ANF pspd
  pha
  lda f_y,x
  beq :+
  pla                   ; from the air, it goes down
  pha
  lsr
  eor #$FFFF
  inc
  sta r_vy,x
: pla
  ldy f_dir,x
  beq :+
  eor #$FFFF
  inc
: sta r_vx,x
@x: rts
shots:
  ldx #2
@l: lda r_an,x
  beq @n
  jsr fbank
  lda r_x,x
  clc
  adc r_vx,x
  sta r_x,x
  lda r_y,x
  clc
  adc r_vy,x
  sta r_y,x
  cmp #2*16
  bmi @gone
  lda r_x,x
  jsr sr4
  sec
  sbc camx
  clc
  adc #30
  cmp #316
  bcs @gone
  jsr shotbox
  lda gd
  beq @vs
  jsr shotthings
  bra @n
@vs: txa
  eor #2
  sta oi
  tay
  lda f_inv,y
  bne @n
  lda f_st,y
  cmp #FT::fall
  bcs @n
  jsr onbody
  bcc @n
  lda r_an,x            ; it lands
  jsr loadhit2
  lda #1
  sta d_sp
  stz r_an,x
  lda #0
  ldy r_vx,x
  bpl :+
  inc
: sta d_dir
  jsr landhit
  bra @n
@gone: stz r_an,x
@n: dex
  dex
  jpl @l
  lda gd                ; both at once: they break
  bne @x
  lda r_an
  beq @x
  lda r_an+2
  beq @x
  ldx #2
  jsr fbank
  jsr shotbox
  ldx #0
  jsr fbank
  jsr cpab
  jsr shotbox
  jsr boxes
  bcc @x
  stz r_an
  stz r_an+2
  lda r_x
  sta m1
  lda r_y
  sta m2
  lda #P_SPARK
  jsr sparkat
  CF shard
  jmp sfx
@x: rts
shotbox:                ; its box: in a
  lda r_an,x
  clc
  adc #AN::phw*2
  tay
  lda [p2],y
  sta t2
  iny
  iny
  lda [p2],y
  sta t3
  lda r_x,x
  jsr sr4
  sta t4
  sec
  sbc t2
  sta ax0
  lda t4
  clc
  adc t2
  sta ax1
  lda r_y,x
  jsr sr4
  sta t4
  sec
  sbc t3
  sta ay0
  lda t4
  clc
  adc t3
  sta ay1
  rts
cpab: ldy #6
: lda ax0,y
  sta bx0,y
  dey
  dey
  bpl :-
  rts
shotthings:             ; against the things of the guard
  jsr cpab
  phx
  ldx #0
@l: lda o_k,x
  beq @n
  lda o_s,x
  cmp #3
  bcs @n
  jsr overlap
  bcc @n
  lda f_lvl
  pha
  lda #7
  sta f_lvl
  jsr strike
  pla
  sta f_lvl
  plx
  stz r_an,x
  rts
@n: inx
  inx
  cpx #NO*2
  bne @l
  plx
  rts
onbody:                 ; does box a touch the body of the other one? Carry set, and the middle in d_x, d_y. Keeps X
  phx
  ldx oi
  lda #10
  sta ybox
@b: jsr fbox
  bcs :+
  jsr boxes
  bcs @yes
: lda ybox
  clc
  adc #4
  sta ybox
  cmp #22
  bcc @b
  plx
  jsr fbank
  clc
  rts
@yes:
  lda ax0               ; the middle of what both share
  cmp bx0
  bpl :+
  lda bx0
: sta t0
  lda ax1
  cmp bx1
  bmi :+
  lda bx1
: clc
  adc t0
  cmp #$8000
  ror
  sta d_x
  lda ay0
  cmp by0
  bpl :+
  lda by0
: sta t0
  lda ay1
  cmp by1
  bmi :+
  lda by1
: clc
  adc t0
  cmp #$8000
  ror
  sta d_y
  plx
  jsr fbank
  sec
  rts

; ---------- hits ----------
loadhit:                ; what the movement of X does
  lda f_dir,x
  sta d_dir
  stz d_sp
  lda f_slot,x
  cmp #SL::s1
  bcc :+
  cmp #SL::super
  bcs :+
  inc d_sp
: lda f_an,x
loadhit2:
  clc
  adc #AN::dmg*2
  tay
  phx
  ldx #0
: lda [p2],y
  sta d_dmg,x
  iny
  iny
  inx
  inx
  cpx #10
  bne :-
  plx
  rts
hits:                   ; first both are looked at, then both land
  stz m3
  ldx #2
@l: txa
  eor #2
  sta oi
  tay
  lda f_used,x
  bne @n
  lda f_st,x
  cmp #FT::atk
  beq :+
  cmp #FT::air
  bne @n
  lda f_air,x
  beq @n
: lda f_inv,y
  bne @n
  lda f_st,y
  cmp #FT::fall
  bcc :+
  cmp #FT::grab
  bne @n
: lda f_life,y
  beq @n
  jsr fbank
  ANF proj
  bne @n
  lda #22
  sta ybox
  jsr fbox
  bcs @n
  jsr cpba
  jsr onbody
  bcc @n
  txa
  inc
  tsb m3
  jsr loadhit           ; (before the other one's hit changes what it does)
  phx
  txa
  asl
  asl
  asl
  tay
  ldx #0
: lda d_dmg,x
  sta hsav,y
  iny
  iny
  inx
  inx
  cpx #20
  bne :-
  plx
@n: dex
  dex
  bpl @l
  lda m3
  bit #1
  beq :+
  pha
  ldx #0
  ldy #2
  jsr @two
  pla
: bit #2
  beq :+
  ldx #2
  ldy #0
@two:
  sty oi
  phx
  txa
  asl
  asl
  asl
  tay
  ldx #0
@c: lda hsav,y
  sta d_dmg,x
  iny
  iny
  inx
  inx
  cpx #20
  bne @c
  plx
  jsr fbank
  jmp landhit
: rts
cpba: ldy #6
: lda bx0,y
  sta ax0,y
  dey
  dey
  bpl :-
  rts
gain:                   ; A more for the super of X
  ldy cfg+G+FG::gauge*2
  beq @x
  clc
  adc f_gau,x
  cmp #1000
  bcc :+
  lda #1000
: sta f_gau,x
@x: rts
landhit:                ; X hits the other one with what is in d_
  lda #1
  sta f_used,x
  sta hudd
  lda f_slot,x
  cmp #SL::super
  beq :+
  lda d_dmg
  lsr
  clc
  adc d_dmg
  jsr gain
: lda #1
  sta f_land,x
  jsr swapf             ; X = the one who gets it
  lda d_dmg
  lsr
  jsr gain
  stz t6                ; does it block?
  lda phase
  dec
  bne @open
  lda d_high
  cmp #3
  beq @open
  lda f_st,x
  cmp #FT::stun
  bne :+
  lda f_slot,x
  cmp #SL::block
  bcc @open
  cmp #SL::ablock+1
  bcs @open
  bra @hi
: lda f_hb,x
  beq @open
  lda f_st,x
  beq @hi
  cmp #FT::air
  bne @open
  lda f_air,x
  bne @open
@hi: lda f_y,x
  bne @blk
  lda d_high
  beq @blk
  cmp #1
  bne :+
  lda f_low,x           ; a low one is blocked crouching
  bne @blk
  bra @open
: lda f_low,x           ; and one from above, standing
  beq @blk
@open: jmp @take
@blk:
  lda #FT::stun
  sta f_st,x
  lda d_stun
  lsr
  sta t0
  lsr
  clc
  adc t0
  inc
  sta f_stun,x
  lda d_push
  jsr away
  sta f_vx,x
  lda #SL::block
  ldy f_low,x
  beq :+
  inc
: ldy f_y,x
  beq :+
  lda #SL::ablock
: jsr play
  lda d_sp
  beq :+
  lda d_dmg             ; the special ones always hurt a little
  lsr
  lsr
  lsr
  sta t0
  lda f_life,x
  sec
  sbc t0
  beq :+
  bmi :+
  sta f_life,x
: lda #5
  sta stop
  lda #P_GUARD
  ldy cfg+G+FG::sblock*2
  jmp @fin
@take:
  ldy oi                ; one after the other: each one takes less
  lda f_combo,y
  beq @c0
  lda f_st,x
  cmp #FT::stun
  beq :+
  cmp #FT::fall
  bne @c0
: lda f_slot,x
  cmp #SL::block
  bcc :+
  cmp #SL::ablock+1
  bcc @c0
: lda f_combo,y
  inc
  bra :+
@c0: lda #1
: sta f_combo,y
  lda #75
  sta f_comt,y
  lda f_combo,y
  dec
  cmp #5
  bcc :+
  lda #5
: sta t0
  asl
  asl
  asl
  asl
  sec
  sbc t0                ; *15
  eor #$FFFF
  sec
  adc #128
  tay
  lda d_dmg
  jsr mulu
  sta t5
  lda f_st,x            ; it had grabbed
  cmp #FT::grab
  bne :+
  jsr swapf
  stz f_st,x
  lda #SL::idle
  jsr play
  jsr swapf
: ldy #6
  lda d_dmg
  cmp #85
  bcc :+
  ldy #10
: sty stop
  cpx #0                ; points of the first one
  beq :+
  lda t5
  jsr award
: lda phase
  cmp #1
  bne @nl
  lda f_life,x
  sec
  sbc t5
  beq :+
  bpl :++
: lda #0
: sta f_life,x
@nl:
  lda f_life,x
  beq @ko
  lda d_down
  bne @dn
  lda f_y,x
  bne @dn
  lda #FT::stun
  sta f_st,x
  lda d_stun
  sta f_stun,x
  lda d_push
  jsr away
  sta f_vx,x
  lda #SL::hit
  bra @pl
@ko: lda #22
  sta stop
  lda #8
  sta shake
  lda #166
  ldy #22
  bra :+
@dn: lda #102
  ldy #14
: sta f_vy,x
  tya
  jsr away
  sta f_vx,x
  lda f_y,x
  bne :+
  inc f_y,x
: lda #FT::fall
  sta f_st,x
  lda #SL::ko
@pl: jsr play
  jsr swapf
  ANF hsnd
  jsr swapf
  tay
  dey
  bpl :+
  ldy cfg+G+FG::shit*2
  lda d_dmg
  cmp #85
  bcc :+
  ldy cfg+G+FG::shard*2
: lda #P_SPARK
@fin:
  phy
  pha
  lda d_x
  asl
  asl
  asl
  asl
  sta m1
  lda d_y
  asl
  asl
  asl
  asl
  sta m2
  pla
  jsr sparkat
  pla
  phx
  jsr sfx
  plx
  lda f_x,x             ; against the side, the one who hits goes back
  jsr sr4
  cmp #24
  bmi @wall
  cmp wmax
  bmi @x
@wall:
  ldy oi
  lda f_y,y
  bne @x
  lda d_push
  jsr away
  eor #$FFFF
  inc
  sta f_vx,y
@x: jmp swapf
away: ldy d_dir
  beq :+
  eor #$FFFF
  inc
: rts
sparkat:                ; drawing A at m1, m2. Keeps X
  phx
  ldx #0
  tay
: lda p_t,x
  beq :+
  inx
  inx
  cpx #NP*2
  bne :-
  plx
  rts
: tya
  sta p_k,x
  lda m1
  sta p_x,x
  lda m2
  sta p_y,x
  stz p_vx,x
  stz p_vy,x
  lda #12
  sta p_t,x
  plx
  rts

; ---------- one against another ----------
vs_go:
  jsr rival
  jsr vst_at
  jsr stage_in
  stz gd
  stz f_wins
  stz f_wins+2
  stz m4
  stz round
  jsr put2
  ldx #6                ; the wins are of the fight, not of the round
: stz winsk,x
  dex
  dex
  bpl :-
  jsr chapter
newround:
  jsr put2
  inc round
  stz phase
  stz pt
  CF secs
  sta secs
  lda #60
  sta subs
  ldx #2*64
  jsr row_clear
  lda round
  cmp #3
  bcc :+
  lda #3
: clc
  adc #21
  jsr message
  lda #75
  sta msgt
  CF sround
  jsr sfx
  lda #1
  sta hudd
  jsr vhud
  jsr draw
  lda bright
  cmp #15
  beq fmain0
  jsr fade_in
fmain0: stz padn
fmain:
  jsr exit_chk
  jsr demo_chk
  jsr do_pause
  jsr pads
  ldx #0
  ldy #2
  sty oi
  jsr buffer
  ldx #2
  stz oi
  jsr buffer
  inc pt
  lda stop
  beq :+
  dec stop
  jmp @dr
: stz dark
  inc tm
  jsr phases
  ldx #0
  ldy #2
  sty oi
  jsr control
  ldx #2
  stz oi
  jsr control
  jsr collide
  lda phase
  beq @dr
  jsr hits
  jsr shots
@dr: jsr parts
  jsr draw
  jsr vhud
  jsr wait
  lda goon
  beq fmain
  stz goon
  cmp #1
  jeq newround
  jmp fightend
put2:                   ; both in their places
  lda winsk
  pha
  lda winsk+2
  pha
  lda f_gau             ; the gauge goes on to the next round
  pha
  lda f_gau+2
  pha
  ldx #0
  lda ch1
  jsr setf
  ldx #2
  lda ch2
  jsr setf
  pla
  sta f_gau+2
  pla
  sta f_gau
  pla
  sta winsk+2
  sta f_wins+2
  pla
  sta winsk
  sta f_wins
  lda round
  bne :+
  stz f_gau
  stz f_gau+2
: lda #86*16
  sta f_x
  lda #170*16
  sta f_x+2
  lda #1
  sta f_dir+2
  stz stop
  lda st+ST::width*2
  sec
  sbc #23
  sta wmax
  rts
.segment "BSS"
winsk: .res 8
wmax: .res 2
pad2: .res 2
pad2n: .res 2
ybox: .res 2
hsav: .res 40
barc: .res 2
.segment "CODE"
rival:                  ; who, and where, when nobody chooses
  lda mode
  cmp #MD::story
  bne @t
  lda nfight
  asl
  adc nfight
  asl
  adc cfg+G+FG::story*2
  tax
  lda f:HBK,x
  sta ch2
  lda f:HBK+2,x
  sta chs
  rts
@t: cmp #MD::tour
  beq :+
  cmp #MD::streak
  bne @x
: lda m4                ; (again after losing: the same one)
  bmi @x
  jsr other
  sta ch2
  jsr rnd8
  ldy cfg+G+FG::nvst*2
  jsr divu
  lda $4216
  sta chs
@x: rts
chapter:                ; story and tournament: a card before the fight
  lda demo
  bne @x
  lda mode
  bne @t
  lda nfight
  asl
  adc nfight
  asl
  adc cfg+G+FG::story*2
  tax
  lda f:HBK+4,x
  tay
  bra @show
@t: cmp #MD::tour
  bne @x
  lda nfight
  clc
  adc #55
  tay
@show:
  lda #$2400
  sta t0
  ldx #4*64
  jsr txt_center
  jsr draw
  jsr fade_in
@l: jsr sel_anim
  jsr draw
  jsr wait
  jsr pressed
  beq @l
  lda #0
  jsr sfx
  ldx #4*64
  lda #6
  sta m1
: jsr row_clear
  dec m1
  bne :-
@x: rts

pads:                   ; what each one presses
  lda $421A
  tay
  and #$000F
  beq :+
  ldy #0
: tya
  tax
  eor pad2
  sta t0
  txa
  and t0
  sta pad2n
  stx pad2
  lda pad
  sta f_inp
  lda mode
  cmp #MD::train
  bne :+
  stz f_inp+2           ; it only takes hits, and never falls for good
  lda f_life+2
  cmp #200
  bcs @x
  lda #1000
  sta f_life+2
  inc hudd
  rts
: cmp #MD::p2
  bne :+
  lda pad2
  sta f_inp+2
  rts
: ldx #2
  stz oi
  jsr cpu
  lda demo
  beq @x
  ldx #0
  ldy #2
  sty oi
  jsr cpu
@x: rts

lifep: jsr lifepx
  lda m1
  pha
  lda #26
  sta m1
  pla
  rts

phases:
  lda phase
  bne @p1
  lda pt                ; it begins
  cmp #60
  bne :+
  lda #18
  jsr message
  lda #45
  sta msgt
  CF slevel
  jsr sfx
: lda pt
  cmp #95
  bcc @x
  inc phase
@x: rts
@p1: cmp #1
  jne @over
  CF secs               ; the clock
  beq :+
  lda mode
  cmp #MD::train
  beq :+
  dec subs
  bne :+
  lda #60
  sta subs
  inc hudd
  dec secs
: lda f_life
  beq @ko
  lda f_life+2
  beq @ko
  CF secs
  beq @x
  lda secs
  bne @x
  lda #26               ; out of time: who has more left
  sta m1
  ldx #0
  jsr lifep
  sta t8
  ldx #2
  jsr lifep
  cmp t8
  beq @draw
  ldx #0
  bcc @w
  ldx #2
  bra @w
@ko: lda #25
  sta m1
  ldx #2
  lda f_life
  beq :+
  ldx #0
  bra @w
: lda f_life+2
  bne @w
@draw: ldx #$FFFF
@w: stx winner
  lda #2
  sta phase
  stz pt
  cpx #0
  bmi :+
  inc winsk,x
  lda winsk,x
  sta f_wins,x
: lda m1
  jsr message
  inc hudd
  rts
@over:
  lda pt
  cmp #80
  bne @o2
  ldx winner
  bpl :+
  lda #27
  jmp message
: lda f_st,x
  bne :+
  jsr fbank
  lda #SL::win
  jsr play
: ldx #6*64
  jsr row_clear
  ldx winner            ; GANA and the name
  REC namel
  clc
  adc #5
  lsr
  asl
  sta t1
  lda #6*64+32
  sec
  sbc t1
  tax
  lda #$2400
  sta t0
  ldy #28
  jsr txt_str
  inx
  inx
  phx
  ldx winner
  REC name
  tay
  plx
  jsr txt_str
  lda #130
  sta msgt
  rts
@o2: cmp #230
  bcc @x2
  lda #1                ; another round, or the end
  sta goon
  lda winsk
  cmp cfg+G+FG::rounds*2
  bcs :+
  lda winsk+2
  cmp cfg+G+FG::rounds*2
  bcs :+
  CF rounds
  asl
  inc
  cmp round
  beq :+
  bcs @x2
: inc goon
@x2: rts

fightend:
  jsr fade_out
  lda demo
  beq :+
  jmp rec_loop
: lda cfg+CFG::boot*2
  beq :+
  jmp vs_go
: stz m4
  lda mode
  cmp #MD::cpu
  beq @sel
  cmp #MD::p2
  beq @sel
  cmp #MD::train
  beq @sel
  lda winsk
  cmp winsk+2
  beq @again            ; nobody won: once more
  bcc @lost
  lda f_life            ; the life left and the time
  jsr award
  lda secs
  asl
  asl
  jsr award
  inc nfight
  lda mode
  cmp #MD::streak
  bne :+
  lda nfight            ; better rivals each time
  ldy #3
  jsr divu
  clc
  adc cfg+G+FG::level*2
  cmp #3
  bcc @lv
  lda #2
@lv: sta lvlc
  jmp vs_go
: ldy cfg+G+FG::nstory*2
  cmp #MD::tour
  bne :+
  ldy #3
: sty t0
  lda nfight
  cmp t0
  bcs @champ
  inc                   ; the last one is harder
  cmp t0
  bne :+
  lda lvlc
  cmp #2
  bcs :+
  inc lvlc
: jmp vs_go
@sel: jmp select
@lost: dec tries
  beq @over
  lda mode
  cmp #MD::streak
  beq @over
@again: lda #$FFFF
  sta m4
  jmp vs_go
@over: jsr save_rec
  jmp gameover
@champ:                 ; the end of that fighter
  ldx #0
  REC endt
  beq :+
  pha
  jsr vst_at
  jsr stage_in
  ldx #0
  lda ch1
  jsr setf
  ldx #2
  stz f_rec+2
  inc f_hid+2
  lda #128*16
  sta f_x
  ldx #0
  jsr fbank
  lda #SL::win
  jsr play
  lda #$2000
  sta t0
  ply
  ldx #3*64
  jsr txt_center
  jsr draw
  jsr fade_in
@l: jsr sel_anim1
  jsr draw
  jsr wait
  jsr pressed
  beq @l
  jsr fade_out
: jsr save_rec
  jmp ending

collide:                ; they do not go through each other, nor out of the screen
  jsr fixx
  lda f_st
  cmp #FT::fall
  jcs @x
  lda f_st+2
  cmp #FT::fall
  jcs @x
  lda f_y
  sec
  sbc f_y+2
  jsr abs
  cmp #34*64
  bcs @x
  ldx #0
  ldy #2
  sty oi
  jsr bodies
  sta t4
  lda f_x+2
  sec
  sbc f_x
  sta t5
  jsr abs
  sta t6
  cmp t4
  bcs @x
  lda t4
  sbc t6
  inc
  lsr
  ldy t5
  bmi :+
  bne :++
  ldy f_dir
  beq :++
: eor #$FFFF
  inc
: sta t6                ; the second one goes that way
  clc
  adc f_x+2
  sta f_x+2
  lda f_x
  sec
  sbc t6
  sta f_x
  lda f_x
  pha
  lda f_x+2
  pha
  jsr fixx
  pla                   ; what one could not move, the other one does
  sec
  sbc f_x+2
  sta t5
  pla
  sec
  sbc f_x
  sta t6
  lda f_x
  sec
  sbc t5
  sta f_x
  lda f_x+2
  sec
  sbc t6
  sta f_x+2
  bra fixx
@x: rts
fixx:
  ldx #2
: lda f_x,x
  sec
  sbc #16*16
  bpl :+
  lda #16*16
  sta f_x,x
: lda st+ST::width*2
  sec
  sbc #16
  asl
  asl
  asl
  asl
  cmp f_x,x
  bcs :+
  sta f_x,x
: dex
  dex
  bpl :---
@x: rts

; ---------- the machine ----------
ai_h: .word 20,50,80    ; how often, of 100 (in 256): blocks
ai_w: .word 22,13,7     ; and how much it thinks
ai_a: .word 90,154,205  ; hits when it is near
ai_c: .word 8,23,51     ; goes on with a chain
cpu:                    ; X plays by itself against oi
  lda phase
  dec
  beq :+
  stz f_inp,x
  rts
: lda lvlc
  asl
  sta t6
  lda f_mv,x
  and #$0F00            ; the buttons only once
  sta f_mv,x
  CF chains
  beq @nc
  lda f_st,x
  cmp #FT::atk
  bne @nc
  lda f_land,x
  beq @nc
  jsr rnd8
  ldy t6
  cmp ai_c,y
  bcs @nc
  jsr anybtn
  ora f_mv,x
  sta f_mv,x
@nc:
  lda f_mt,x
  beq :+
  dec f_mt,x
  beq :+
  lda f_st,x
  cmp #FT::air
  bne @out
  lda f_mv,x            ; one only jumps once
  and #$0700
  sta f_mv,x
  lda f_dive,x
  beq @out
  lda f_vy,x
  cmp #40
  bpl @out
  stz f_dive,x
  lda #$0010
  ora f_mv,x
  sta f_mv,x
@out: lda f_mv,x
  sta f_inp,x
  stz f_prv,x
  rts
:
  stz f_mv,x
  jsr rnd8
  and #15
  ldy t6
  clc
  adc ai_w,y
  sta f_mt,x
  ldy oi
  lda f_x,y             ; towards it, and away
  cmp f_x,x
  lda #$0100
  bcs :+
  lda #$0200
: sta t7
  eor #$0300
  sta t8
  lda f_x,y
  sec
  sbc f_x,x
  jsr abs
  lsr
  lsr
  lsr
  lsr
  sta t4                ; how far
  REC reach
  sta t5
  lda t4                ; from afar, something thrown
  sec
  sbc t5
  bmi @near
  cmp #14
  bcc @thr
  jsr rnd8
  cmp #56
  bcs @thr
  lda f_st,x
  bne @thr
  jsr fbank
  ldy f_base,x
  phy
  tya
  clc
  adc #SL::s1*2
  tay
  lda [p2],y
  ply
  cmp #0
  beq @thr
  lda #SL::s1
  bra @sp
@near: jsr rnd8
  cmp #30
  bcs @thr
  lda f_st,x
  bne @thr
  jsr rnd8
  cmp #154
  lda #SL::throw
  bcc @sp
  lda #SL::s2
@sp: sta f_buf,x
  lda #8
  sta f_buft,x
  jmp @out
@thr:                   ; is the other one hitting?
  ldy oi
  lda f_st,y
  cmp #FT::atk
  beq :+
  cmp #FT::air
  bne @dist
  lda f_air,y
  beq @dist
: lda t5
  lsr
  clc
  adc t5
  cmp t4
  bcc @dist
  jsr rnd100
  ldy t6
  cmp ai_h,y
  bcs @dist
  lda t8
  sta f_mv,x
  lda #16
  sta f_mt,x
  ldy oi
  lda f_slot,y
  cmp #SL::clp
  bcc @o
  cmp #SL::chk+1
  bcs @o
  lda #$0400
  ora f_mv,x
  sta f_mv,x
@o: jmp @out
@dist:
  jsr rnd8
  sta t9
  lda t5                ; 1.6 times its reach: comes closer
  lsr
  clc
  adc t5
  adc #6
  cmp t4
  bcs :+
  lda t7
  sta f_mv,x
  lda t9
  cmp #30
  bcs @o
  lda #$0800
  bra @or
: lda t4
  cmp t5
  bcc @hit
  lda t9
  cmp #128
  bcs :+
  lda t7
  bra @or
: cmp #158
  bcs :+
  lda #1
  sta f_dive,x
  lda t7
  ora #$0800
  bra @or
: cmp #205
  bcs :+
  lda #$0010
  bra @or
: lda t8
@or: ora f_mv,x
  sta f_mv,x
  jmp @out
@hit: ldy t6
  lda t9
  cmp ai_a,y
  bcs @bk
  jsr rnd8
  cmp #76
  bcs :+
  lda #$0400
  sta f_mv,x
: lda f_gau,x
  cmp #1000
  bcc :+
  jsr rnd8
  cmp #102
  bcs :+
  lda #$2000
  bra @or
: jsr anybtn
  bra @or
@bk: cmp #230
  jcs @out
  lda t8
  bra @or
rnd100: jsr rnd8
  sta t0
  lsr
  lsr
  sta t1
  lda t0
  lsr
  clc
  adc t1
  lsr                   ; 0 to 95
  rts
anybtn: jsr rnd8
  ldy #6
  jsr divu
  lda $4216
  asl
  asl
  tay
  lda btn_v,y
  rts

; ---------- their scoreboard ----------
vhud:
  jsr msgs
  jsr combos
  lda frame
  and #7
  beq :+
  lda hudd
  bne :+
  rts
: stz hudd
  lda #BARC
  sta barc
  ldx #0
  jsr lifepx
  CF hudf               ; towards the middle
  ora #$4000
  ldx #64+13*2
  ldy #13
  jsr bar
  ldx #2
  jsr lifepx
  CF hudf
  ldx #64+18*2
  ldy #13
  jsr bar
  CF hudp
  sta t0
  CF secs
  beq :+
  lda secs
  ldx #64+16*2
  ldy #2
  jsr txt_num
: ldx #0
  REC name
  tay
  ldx #2*64+2
  jsr txt_str
  ldx #2
  REC namel
  asl
  sta t1
  lda #2*64+31*2
  sec
  sbc t1
  pha
  REC name
  tay
  plx
  jsr txt_str
  lda mode              ; rounds won
  cmp #MD::train
  beq @g
  ldx #2*64+13*2
  lda f_wins
  ldy #.loword(-4)
  jsr dots
  ldx #2*64+18*2
  lda f_wins+2
  ldy #0
  jsr dots
@g: CF gauge
  beq @x
  ldx #0
  jsr gaupx
  CF hudl
  ldx #26*64+2
  ldy #10
  jsr bar
  ldx #2
  jsr gaupx
  CF hudl
  ora #$4000
  ldx #26*64+30*2
  ldy #10
  jsr bar
@x: rts
gaupx:                  ; 1000 = 80 dots
  lda f_gau,x
  asl
  asl
  asl
  ldy #100
  jsr divu
  sta m1
  rts
dots:                   ; A won: X = the first one, Y = how much more to the next one
  sta m1
  sty m2
  CF rounds
  sta m3
@l: lda #BARC+8
  dec m1
  bpl :+
  lda #BARC
: ora cfg+G+FG::hudf*2
  jsr txt_put
  txa
  clc
  adc m2
  tax
  dec m3
  bne @l
  rts
combos:                 ; n hits in a row
  ldx #2
@l: lda f_comt,x
  beq @n
  cmp #75
  beq @w
  cmp #1
  bne @n
  lda #9*64
  phx
  tax
  jsr row_clear
  plx
  bra @n
@w: lda f_combo,x
  cmp #2
  bcc @n
  phx
  cpx #0
  beq :+
  ldx #9*64+21*2
  bra :++
: ldx #9*64+4
: ldy #$2400
  sty t0
  ldy #1
  cmp #10
  bcc :+
  iny
  inx
  inx
: phx
  jsr txt_num
  plx
  inx
  inx
  inx
  inx
  ldy #35
  jsr txt_str
  plx
@n: dex
  dex
  bpl @l
  rts

; ---------- what is seen ----------
draw:
  jsr oam_begin
  stz s_pr
  lda showin
  beq @np
  lda st+ST::sign*2     ; the name of the stage, in front of everything
  beq @np
  dec
  pha
  lda st+ST::signx*2
  sta t0
  lda st+ST::signy*2
  sta t1
  stz s_fr
  stz s_fl
  pla
  jsr emit
@np:
  ldx #0                ; sparks and pieces
@p: lda p_t,x
  beq @pn
  phx
  lda p_x,x
  jsr sr4
  sec
  sbc camx
  sec
  sbc #8
  sta t0
  lda p_y,x
  jsr sr4
  eor #$FFFF
  sec
  adc st+ST::floor*2
  sec
  sbc #8
  sta t1
  stz s_fl
  lda p_t,x
  lsr
  lsr
  ldy p_k,x
  cpy #P_PIECE
  beq :++
  cmp #3
  bcc :+
  lda #2
: eor #$FFFF            ; from the first to the last
  sec
  adc #2
: and #3
  sta s_fr
  tya
  jsr emit
  plx
@pn: inx
  inx
  cpx #NP*2
  bne @p
  ldx #2                ; what they have thrown
@r: lda r_an,x
  beq @rn
  jsr fbank
  lda r_an,x
  clc
  adc #AN::proj*2
  tay
  lda [p2],y
  dec
  sta t7
  phx
  lda r_y,x
  jsr sr4
  eor #$FFFF
  sec
  adc st+ST::floor*2
  sta t1
  stz s_fl
  lda r_vx,x
  bpl :+
  inc s_fl
: lda r_x,x
  jsr sr4
  sec
  sbc camx
  sta t0
  lda t7                ; its middle is the middle of the drawing
  asl
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  iny
  iny
  lda [spr],y           ; drawings
  sta t2
  phy
  tya
  clc
  adc #6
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
  lsr
  eor #$FFFF
  sec
  adc t1
  sta t1
  lda frame
  lsr
  lsr
  ldy t2
  jsr divu
  lda $4216
  sta s_fr
  ply
  dey
  dey
  jsr emit_frame
  plx
@rn: dex
  dex
  jpl @r
  ldx #0                ; the one who hits, in front
  lda f_st+2
  cmp #FT::atk
  bne :+
  ldx #2
: phx
  jsr sends
  plx
  phx
  jsr fighter
  pla
  eor #2
  tax
  jsr fighter
  ldx #0
@o: lda o_k,x
  jeq @on
  lda o_s,x             ; the one that is hit blinks as it goes
  cmp #3
  bne :+
  lda frame
  and #2
  bne @on
: phx
  stz s_fl
  lda o_d,x
  bne :+
  inc s_fl
: lda o_k,x
  clc
  adc #IT::ofx*2-1
  tay
  lda o_x,x
  jsr sr4
  sec
  sbc [p1],y
  sta t0
  iny
  iny
  lda o_y,x
  jsr sr4
  eor #$FFFF
  sec
  adc st+ST::floor*2
  sec
  sbc [p1],y
  sta t1
  ITEM frames
  sta t5
  ITEM spd
  sta t6
  ITEM spr
  sta t7
  lda o_s,x
  cmp #1
  bne :+
  lda t5                ; about to jump: its last drawing
  dec
  bra @fr
: lda o_t,x             ; t / spd mod frames
  ldy t6
  jsr divu
  ldy t5
  jsr divu
  lda $4216
@fr: sta s_fr
  lda t7
  jsr emit
  plx
@on: inx
  inx
  cpx #NO*2
  jne @o
  lda st+ST::npc*2      ; the master
  beq :+
  dec
  pha
  lda st+ST::npcx*2
  sta t0
  lda st+ST::npcy*2
  sta t1
  stz s_fl
  lda frame
  lsr
  lsr
  lsr
  lsr
  and #1
  sta s_fr
  pla
  jsr emit
: ldx #2                ; shadows
@s: lda f_rec,x
  beq @sn
  lda f_hid,x
  bne @sn
  phx
  lda f_x,x
  jsr sr4
  sec
  sbc camx
  sec
  sbc #16
  sta t0
  lda st+ST::floor*2
  sec
  sbc #5
  sta t1
  stz s_fl
  stz s_fr
  lda #P_SHADE
  jsr emit
  plx
@sn: dex
  dex
  bpl @s
  jmp oam_end
emit:                   ; drawing A at t0,t1
  asl
  clc
  adc lv+LV::sprpt*2
  tay
  lda [spr],y
  tay
  jmp emit_frame

sends:                  ; the new drawing of one of them each frame
  lda turn
  eor #2
  sta turn
  tax
  jsr send1
  bcs @x
  lda turn
  eor #2
  tax
  jsr send1
@x: rts
send1:                  ; carry set if something was sent
  lda f_rec,x
  beq @no
  lda f_hid,x
  bne @no
  jsr fbank
  jsr fraddr
  tay
  cmp f_dl,x
  beq @no
  sta f_dl,x
  clc
  adc #6
  tay
  lda [p2],y
  sta p0
  iny
  iny
  lda [p2],y
  sta p0+2
  eor p0                ; the same drawing in another movement?
  cmp f_cur,x
  beq @no
  sta f_cur,x
  dey
  dey
  dey
  dey
  lda [p2],y
  clc
  adc #7
  and #$00F8
  xba
  lsr                   ; 128 bytes for each square
  phx
  cpx #0
  bne :+
  ldx #12*$200
  bra :++
: ldx #8*$200
: ldy #$80
  jsr dq_add
  plx
  sec
  rts
@no: clc
  rts
fighter:
  lda f_rec,x
  beq @x
  lda f_hid,x
  bne @x
  lda f_dl,x
  beq @x
  lda f_inv,x           ; it blinks after a hit
  beq :+
  lda f_st,x
  cmp #FT::stun
  bcs :+
  lda frame
  and #2
  beq :+
@x: rts
: jsr fbank
  lda f_y,x
  jsr sr6
  eor #$FFFF
  sec
  adc st+ST::floor*2
  sta t1
  lda f_x,x
  jsr sr4
  sec
  sbc camx
  sta t4
  lda stop              ; it trembles when it is hit
  beq :+
  lda f_st,x
  cmp #FT::stun
  bcc :+
  lda frame
  and #1
  asl
  dec
  clc
  adc t4
  sta t4
: lda #$2C00|(12*32)    ; colours 6 and its squares
  cpx #0
  beq :+
  lda #$2E00|(8*32)
: sta t7
  lda f_dir,x
  sta t8
  beq :+
  lda #$4000
  tsb t7
: lda f_dl,x
  clc
  adc #2
  tay
  lda [p2],y
  sta t9
  iny
  iny
  lda [p2],y
  beq @x
  sta t5
  ldy t9
  ldx oamx
  stz t6                ; which square
@l: lda [p2],y
  jsr sx8
  sta t2
  lda t8
  beq :+
  lda #.loword(-16)
  sec
  sbc t2
  sta t2
: lda t2
  clc
  adc t4
  sta t2
  iny
  lda [p2],y
  jsr sx8
  iny
  clc
  adc t1
  dec
  sta t3
  lda t2                ; outside?
  clc
  adc #16
  cmp #272
  bcs @n
  lda t6                ; its number: rows of 8, each of two rows of tiles
  and #$00F8
  asl
  asl
  sta t0
  lda t6
  and #7
  asl
  adc t0
  adc t7
  sta oam+2,x
  A8
  lda t3
  sta oam+1,x
  lda t2
  sta oam,x
  A16
  phx
  txa
  lsr
  lsr
  tax
  A8
  lda t2+1
  and #1
  ora #2
  sta hit9,x
  A16
  plx
  inx
  inx
  inx
  inx
@n: inc t6
  dec t5
  bne @l
  stx oamx
@z: rts
