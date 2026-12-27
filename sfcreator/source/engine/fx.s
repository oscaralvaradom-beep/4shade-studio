; SFCreator engine: effects of the whole screen. Ways of closing and opening it, waves, tints, and a drawing that turns (mode 7).
; Each picture has a record of 8 words in the list of cfg.fxpt, see C.fxRec. HDMA: 4 windows, 1 waves, 1 and 2 mode 7; the lists are in bank $7F.
.include "defs.inc"
PSRC = $7F0000          ; the 256 colours as they came, and as they are shown
POUT = $7F0200
WINL = $7F0400          ; limits of what is seen in each line: two pieces of 112. It is made here and copied to WINS in the blank
WINS = $7F1000
WAVL = $7F0600          ; two lists for the waves, that take turns
WAV2 = $7F0A00
SKYL = $7F0E00          ; the sky with other colours
.segment "ZP": zeropage
f0: .res 2
f1: .res 2
f2: .res 2
f3: .res 2
f4: .res 2
f5: .res 2
fp: .res 4
.segment "BSS"
fxr:                    ; the record of the picture
trk: .res 2             ; (high byte: speed of the waves) way of closing: 0 dark, 1 circle, 2 sideways, 3 curtain, 4 downwards, 5 blinds, 6 diagonal, 7 squares, 8 through a colour, 9 at once
trc: .res 2             ; that colour
wvt: .res 2             ; waves: 1 sideways, 2 up and down, 3 crossed lines, 4 both; high byte: size
wvf: .res 2             ; how close they are: part of a turn in each line
wvz: .res 2             ; first and last line, in units of 1
tnc: .res 2             ; tint (with $8000, a filter: it only takes light away), and how much of 32
tnk: .res 2
m7p: .res 2             ; the drawing that turns
trh: .res 2             ; HDMA channel of the windows while they are used
wnu: .res 2             ; ready to be copied
trs: .res 2             ; how closed it is, 0-32
trd: .res 2             ; 1 opening
irx: .res 2             ; centre of the circle
iry: .res 2
tk: .res 2              ; tint now, where it goes, and the frames of each step
tkg: .res 2
tkn: .res 2
tki: .res 2
tkp: .res 2             ; next colour to do, $FFFF = none
palup: .res 2
tbr: .res 64            ; each level of red, green and blue with the tint
tbg: .res 64
tbb: .res 64
wvw: .res 256           ; a wave of 128 steps with its size
wvn: .res 2             ; list being shown, 0 = none
wvph: .res 2
wve: .res 2             ; lines that wave: 224, or 160 in rooms
wvm: .res 2             ; furthest scroll in a wide room, or $FFFF
wbs: .res 2             ; lines of each step
fxbe: .res 8            ; strips with their own scroll: last line and scroll
fxbx: .res 8
skp: .res 4             ; sky
m7f: .res 2             ; frame of its movement, bank, frames, where it goes back to
m7b: .res 2
m7n: .res 2
m7l: .res 2
m7i: .res 2
m7m: .res 8             ; matrix
m7h1: .res 24           ; its lists
m7h2: .res 8
.segment "CODE"

fx_load:                ; A = picture; the screen is off
  asl
  asl
  asl
  asl
  clc
  adc cfg+CFG::fxpt*2
  tax
  ldy #0
: lda f:HBK+$0000,x
  sta fxr,y
  inx
  inx
  iny
  iny
  cpy #16
  bne :-
  stz wvn
  stz m7n
  stz palup
  lda #$FFFF
  sta tkp
  sta wvm
  lda tnk
  sta tk
  sta tkg
  lda #128
  sta irx
  lda #112
  sta iry
  lda #224
  sta wve
  sta fxbe
  lda #2
  sta wbs
  lda pic_mode          ; a picture as wide as the screen: what goes out on one side comes in on the other
  bne :+
  lda wvt
  beq :+
  A8
  lda #>V_MAP1
  sta $2107
  A16
:
fx_wave0:               ; the wave with its size
  stz wvph
  ldx #0
: phx
  txy
  lda wvt+1
  and #$00FF
  jsr smul
  plx
  sta wvw,x
  inx
  inx
  cpx #256
  bne :-
  rts

; ---------- colours ----------
grab:                   ; the colours that were loaded. Only with the screen off
  A8
  stz $2121
  A16
  lda #$3B80            ; from the console to memory
  sta $4300
  lda #.loword(PSRC)
  bra pdma
pal_send:               ; the ones to show
  A8
  stz $2121
  A16
  lda #$2200
  sta $4300
  lda #.loword(POUT)
pdma:
  sta $4302
  lda #512
  sta $4305
  A8
  lda #$7F
  sta $4304
  lda #1
  sta $420B
  A16
  rts
levels:                 ; the tables, for tk of 32 parts of tnc
  lda tnc
  and #31
  jsr @t                ; f1 = colour * k
  ldx #0
: jsr @n
  sta tbr,x
  inx
  inx
  cpx #64
  bne :-
  lda tnc
  lsr
  lsr
  lsr
  lsr
  lsr
  and #31
  jsr @t
  ldx #0
: jsr @n
  asl
  asl
  asl
  asl
  asl
  sta tbg,x
  inx
  inx
  cpx #64
  bne :-
  lda tnc+1
  lsr
  lsr
  and #31
  jsr @t
  ldx #0
: jsr @n
  xba
  asl
  asl
  sta tbb,x
  inx
  inx
  cpx #64
  bne :-
  rts
@t: sta f1
  lda #16
  ldx tk
  beq :++
: clc
  adc f1
  dex
  bne :-
: sta f1
  lda #32
  sec
  sbc tk
  sta f2
  lda tnc
  bpl :+
  lda f1
  lsr
  lsr
  lsr
  lsr
  lsr
  clc
  adc f2
  sta f2
  stz f1
: rts
@n: lda f1
  pha
  clc
  adc f2
  sta f1
  pla
  lsr
  lsr
  lsr
  lsr
  lsr
  rts
colours:                ; from colour X (in bytes) to f3
  lda f:PSRC,x
  and #31
  asl
  tay
  lda tbr,y
  sta f0
  lda f:PSRC,x
  lsr
  lsr
  lsr
  lsr
  and #$003E
  tay
  lda tbg,y
  tsb f0
  lda f:PSRC,x
  xba
  lsr
  and #$003E
  tay
  lda tbb,y
  ora f0
  sta f:POUT,x
  inx
  inx
  cpx f3
  bne colours
  rts
allcol:
  jsr levels
  lda #512
  sta f3
  ldx #0
  jsr colours
sky:                    ; and those of the sky
  lda skp+2
  bne :+
  rts
: sta fp+2
  lda skp
  sta fp
  ldx #0
  ldy #0
@l: phy
  lda [fp],y
  and #$00FF
  A8
  sta f:SKYL,x          ; its lines
  A16
  iny
  lda [fp],y
  pha
  and #31
  asl
  tay
  A8
  lda tbr,y
  ora #$20
  sta f:SKYL+1,x
  A16
  pla
  xba
  and #31
  asl
  tay
  lda tbg,y
  lsr
  lsr
  lsr
  lsr
  lsr
  A8
  ora #$40
  sta f:SKYL+2,x
  A16
  ply
  iny
  iny
  iny
  inx
  inx
  inx
  cpx #168
  bne @l
  lda #0
  sta f:SKYL,x
  ldy #170
  ldx #0
@b: lda [fp],y
  A8
  sta f:SKYL+170,x
  A16
  iny
  lda [fp],y
  and #31
  phy
  asl
  tay
  lda tbb,y
  xba
  lsr
  lsr
  ply
  A8
  ora #$80
  sta f:SKYL+171,x
  A16
  iny
  inx
  inx
  cpx #112
  bne @b
  lda #0
  sta f:SKYL+170,x
  lda #.loword(SKYL)
  sta $4352
  lda #.loword(SKYL)+170
  sta $4362
  A8
  lda #$7F
  sta $4354
  sta $4364
  A16
  rts
fx_tint:                ; from now on: A = colour, X = how much of 32, Y = frames of each of its steps
  stx tkg
  sty tkn
  cpx #0
  beq :+                ; to go back, the same colour it had
  sta tnc
: lda #1
  sta tki
  rts

; ---------- every frame, before showing it ----------
fx_step:
  lda m7n
  beq :+
  jsr m7_step
: lda wvt
  and #$00FF
  beq :++
  lda wve               ; without strips, all of it moves with the picture
  cmp #224
  bne :+
  lda bg1x
  sta fxbx
: jsr waves
: lda tkp
  bmi @k
  tax                   ; a quarter of the colours each time
  clc
  adc #128
  sta f3
  jsr colours
  lda f3
  cmp #512
  bcc :+
  lda #1
  sta palup
  jsr sky
  lda #$FFFF
: sta tkp
@x: rts
@k: lda tk
  cmp tkg
  beq @x
  dec tki
  bne @x
  lda tkn
  sta tki
  lda tk
  cmp tkg
  bcc :+
  dec tk
  bra :++
: inc tk
: jsr levels
  stz tkp
  rts

; ---------- in the blank ----------
fx_nmi:
  .a16
  lda palup
  beq :+
  stz palup
  jsr pal_send
: lda wvn
  beq :+
  sta $4312
  A8
  lda #$03
  sta $4310
  lda #$0D
  sta $4311
  lda #$7F
  sta $4314
  lda #$02
  tsb hdman
  A16
: lda wnu
  beq :+
  stz wnu
  ldx #.loword(WINL)
  ldy #.loword(WINS)
  lda #450
  phb
  mvn #$7F,#$7F
  plb
: lda m7n
  beq :+
  A8
  ldx #0
@m: lda m7m,x
  sta $211B
  lda m7m+1,x
  sta $211B
  lda m7m+2,x
  sta $211C
  lda m7m+3,x
  sta $211C
  lda m7m+4,x
  sta $211D
  lda m7m+5,x
  sta $211D
  lda m7m+6,x
  sta $211E
  lda m7m+7,x
  sta $211E
  A16
: rts

; ---------- closing and opening ----------
fade_in:
  jsr grab
  lda tk
  beq :+
  jsr allcol
  jsr pal_send
: lda #1
  sta trd
  lda trk
  and #$00FF
  beq dark_in
  cmp #7
  beq sq_in
  cmp #8
  jeq col_in
  cmp #9
  beq cut_in
  lda #32
  sta trs
  jsr shape
  jsr win_on
  lda #15
  sta bright
: jsr wait
  jsr shape
  dec trs
  bpl :-
  jsr wait
  jsr win_off
  jmp wait
cut_in: lda #15
  sta bright
  jmp wait
dark_in:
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
sq_in: stz bright
: jsr squares
  jsr wait
  lda frame
  and #1
  bne :-
  lda bright
  cmp #15
  bcs :+
  inc bright
  bra :-
: jmp wait
squares:                ; as big as the screen is dark
  lda #15
  sec
  sbc bright
  bpl :+
  lda #0
: asl
  asl
  asl
  asl
  ora #3
  A8
  sta $2106
  A16
  rts
win_on:
  A8
  lda #$01
  sta $4340
  lda #$26
  sta $4341
  lda #$7F
  sta $4344
  lda #$20
  sta $2125
  lda #$50              ; outside them, black
  sta $2130
  A16
  lda #.loword(WINS)
  sta $4342
  lda #$0010
  sta trh
  rts
win_off:
  stz trh
  A8
  stz $2130
  stz $2125
  A16
  rts
fade_out:
  lda bright
  cmp #$0080            ; it is dark already
  bcc :+
  rts
: stz trd
  lda trk
  and #$00FF
  beq dark_out
  cmp #7
  beq sq_out
  cmp #8
  beq col_out
  cmp #9
  beq gone
  stz trs
  jsr shape
  jsr win_on
: jsr wait
  jsr shape
  inc trs
  lda trs
  cmp #33
  bne :-
  jsr wait
  jsr gone
  jmp win_off
sq_out:
: jsr squares
  jsr wait
  lda frame
  and #1
  bne :-
  lda bright
  beq gone
  dec bright
  bra :-
dark_out:
: jsr wait
  lda frame
  and #1
  bne :-
  lda bright
  beq gone
  dec bright
  bra :-
gone: lda #$0080
  sta bright
  stz hdman
  stz wvn
  jsr wait
  jmp wait
col_out:                ; everything goes to one colour, and that one goes dark
  lda #$FFFF            ; (a tint that was on its way stays where it is)
  sta tkp
  lda tk
  beq :+
  jsr psrc_out
: stz tk
  lda trc
  sta tnc
: inc tk
  inc tk
  lda tk                ; fx_step has nothing to do meanwhile
  sta tkg
  jsr allcol
  lda #1
  sta palup
  jsr wait
  lda tk
  cmp #32
  bne :-
  sta tkg
: jsr wait
  lda bright
  sec
  sbc #3
  sta bright
  bne :-
  bra gone
psrc_out:               ; the colours it has now are the starting ones
  ldx #510
: lda f:POUT,x
  sta f:PSRC,x
  dex
  dex
  bpl :-
  rts
col_in: lda #$FFFF
  sta tkp
  lda tnk
  beq :+                ; with a tint too: first the tint, and that is where it comes from
  jsr psrc_out
: lda tnc
  pha
  lda trc
  sta tnc
  lda #32
  sta tk
  sta tkg
  jsr allcol
  jsr pal_send
  stz bright
: jsr wait
  lda bright
  clc
  adc #3
  sta bright
  cmp #15
  bne :-
: dec tk
  dec tk
  lda tk
  sta tkg
  jsr allcol
  lda #1
  sta palup
  jsr wait
  lda tk
  bne :-
  sta tkg
  pla
  sta tnc
  lda tnk
  beq :+
  sta tk
  jsr levels
  jsr sky
  stz tk
: jmp wait

; the limits in each line for trs, 0 all is seen - 32 nothing
shape: jsr shape0
  lda #1
  sta wnu
  rts
shape0:
  A8
  lda #$F0              ; 112 lines, each with its own
  sta f:WINL
  sta f:WINL+225
  lda #0
  sta f:WINL+450
  A16
  lda trk
  and #$00FF
  asl
  tax
  lda trs
  cmp #32
  bcc :+
  ldy #$0001            ; nothing
  bra all
: jmp (@t-2,x)
@t: .addr circle,side,curtain,down,blinds,diag
side: lda trs           ; A = trs * 8
  asl
  asl
  asl
  ldx trd
  bne :+
  ora #$FF00            ; from here to the right edge
  tay
  bra all
: eor #$00FF            ; or from the left edge to here
  xba
  and #$FF00
  tay
  bra all
curtain: lda trs
  asl
  asl
  pha
  eor #$00FF
  xba
  and #$FF00
  ora 1,s
  tay
  pla
all: tya                ; every line the same
  ldx #222
: sta f:WINL+1,x
  sta f:WINL+226,x
  dex
  dex
  bpl :-
  rts
down: lda trs           ; lines 0 to trs*7 dark, or the ones after them
  asl
  asl
  asl
  sec
  sbc trs
  ldx trd
  beq :+
  eor #$FFFF
  sec
  adc #224
: sta f0
  stz f1
  ldx #0
@l: lda f1
  cmp f0
  lda #0
  rol
  eor trd
  bne :+
  lda #$0001
  bra :++
: lda #$FF00
: jsr put
  bne @l
  rts
put:                    ; line f1, X = its place. Z when they are over
  sta f:WINL+1,x
  inx
  inx
  inc f1
  lda f1
  cmp #112
  bne :+
  inx
: cmp #224
  rts
blinds: lda trs
  lsr
  sta f0
  stz f1
  ldx #0
@l: lda f1
  and #15
  cmp f0
  bcs :+
  lda #$0001
  bra :++
: lda #$FF00
: jsr put
  bne @l
  rts
diag: lda trs           ; an edge that leans
  xba
  lsr
  lsr
  lsr
  lsr                   ; *16
  sec
  sbc trs
  ldx trd
  beq :+
  eor #$FFFF
  sec
  adc #480
: sta f0
  stz f1
  ldx #0
@l: lda f0
  bpl :+
  lda #0
: cmp #256
  bcc :+
  lda #255
: ldy trd
  bne :+
  ora #$FF00
  bra :++
: xba
: jsr put
  php
  dec f0
  plp
  bne @l
  rts
circle:                 ; radius f0, line by line from the centre outwards
  lda #32
  sec
  sbc trs
  sta f0
  asl
  asl
  asl
  adc f0
  sta f0                ; *9
  ldy #$0001
  jsr all
  lda f0
  bne :+
  rts
: sta f1                ; the long side, and the short one
  stz f2
  eor #$FFFF
  sec
  adc #1
  sta f3
@l: lda f2
  ldy f1
  jsr @two
  lda f1
  ldy f2
  jsr @two
  inc f2
  lda f3
  bpl :+
  lda f2
  asl
  sec                   ; + 2x + 1
  adc f3
  sta f3
  bra :++
: dec f1
  lda f2
  sec
  sbc f1
  asl
  sec
  adc f3
  sta f3
: lda f1
  cmp f2
  bcs @l
  rts
@two:                   ; lines iry -+ A: from irx - Y to irx + Y
  sta f4
  sty f5
  lda irx
  sec
  sbc f5
  bpl :+
  lda #0
: pha
  lda irx
  clc
  adc f5
  cmp #256
  bcc :+
  lda #255
: xba
  ora 1,s
  sta f5
  pla
  lda iry
  sec
  sbc f4
  jsr @one
  lda iry
  clc
  adc f4
@one: cmp #224
  bcs :+
  cmp #112
  rol
  tax
  lda f5
  sta f:WINL+1,x
: rts

; ---------- waves ----------
waves:
  lda trk+1             ; it moves on
  and #$00FF
  xba
  lsr
  lsr
  clc
  adc wvph
  sta wvph
  sta f1                ; where in the wave the first line is
  lda wvn               ; the list that is not being shown
  ldx #WAVL-$7F0000
  cmp #.loword(WAVL)
  bne :+
  ldx #WAV2-$7F0000
: phx
  stz f0                ; line
  ldy #0                ; strip
  sty f5
@l: lda f0
  ldy f5
: cmp fxbe,y
  bcc :+
  iny
  iny
  sty f5
  bra :-
: lda fxbx,y
  clc
  adc shofs
  sta f2
  lda bg1y
  sta f3
  lda f0                ; only between its two lines
  A8
  cmp wvz
  bcc @flat
  cmp wvz+1
  bcs @flat
  A16
  lda f1
  xba
  and #$00FE
  tay
  lda wvw,y
  sta f4
  A8
  lda wvt
  cmp #2
  beq @v
  cmp #3
  bne :+
  lda f0
  and #2
  beq :+
  A16
  lda #0
  sec
  sbc f4
  sta f4
: A16
  lda f2
  clc
  adc f4
  bpl :+
  ldy wvm
  bmi :+
  lda #0
: cmp wvm
  bcc :+
  ldy wvm
  bmi :+
  tya
: sta f2
  lda wvt
  and #$00FF
  cmp #4
  bne @put
@v: A16
  lda f0                ; it does not go out at the top or at the bottom
  clc
  adc f4
  bpl :+
  lda #0
: cmp wve
  bcc :+
  lda wve
  dec
: sec
  sbc f0
  clc
  adc f3
  sta f3
@put: A8
  lda wbs
  bra :+
@flat:
  .a8
  lda #8
: sta f:$7F0000,x
  A16
  and #$00FF
  sta f4
  lda f2
  sta f:$7F0001,x
  lda f3
  sta f:$7F0003,x
  inx
  inx
  inx
  inx
  inx
  lda wvf               ; 2, 4 or 8 lines further on
  asl
  ldy f4
  cpy #4
  bcc :+
  asl
  cpy #8
  bcc :+
  asl
: clc
  adc f1
  sta f1
  lda f0
  clc
  adc f4
  sta f0
  cmp wve
  jcc @l
  lda wve
  cmp #224
  bcs :+
  lda #1                ; the panel under the rooms
  sta f:$7F0000,x
  lda pnh
  sta f:$7F0001,x
  lda #$FFFF
  sta f:$7F0003,x
  inx
  inx
  inx
  inx
  inx
: lda #0
  sta f:$7F0000,x
  pla
  sta wvn
  rts

; ---------- a drawing that turns, in the upper lines ----------
fx_m7:                  ; the screen is off, and the picture is there. Its 16 first rows are not seen
  lda m7p
  bne :+
  rts
: tax
  lda f:HBK+$0000,x       ; 256 squares
  sta fp
  lda f:HBK+$0002,x
  sta fp+2
  phx
  ldx #0
  A8
  lda #$80
  sta $2115
  A16
  stz $2116
  lda #0
  ldx #$2000
  A8                    ; the map, empty (square 0), and the squares
: stz $2118
  lda #0
  sta $2119
  stz $2118
  sta $2119
  dex
  bne :-
  A16
  stz $2116
  lda #$1900
  sta $4300
  lda fp
  sta $4302
  lda #$4000
  sta $4305
  A8
  lda fp+2
  sta $4304
  lda #1
  sta $420B
  stz $2115
  A16
  lda 1,s
  tax
  lda f:HBK+$0004,x       ; the map: 16 rows of 16
  sta fp
  lda f:HBK+$0006,x
  sta fp+2
  ldy #0
  tya
: sta f0
  sta $2116
  A8
: lda [fp],y
  sta $2118
  iny
  tya
  and #15
  bne :-
  A16
  lda f0
  clc
  adc #128
  cpy #256
  bne :--
  plx
  lda f:HBK+$0008,x       ; colours 128-255
  sta $4302
  lda #$2200
  sta $4300
  lda #256
  sta $4305
  A8
  lda f:HBK+$000A,x
  sta $4304
  lda #128
  sta $2121
  lda #1
  sta $420B
  lda #$80
  sta $2115
  sta $211A             ; nothing around it
  lda #64
  sta $211F
  stz $211F
  sta $2120
  stz $2120
  A16
  lda f:HBK+$000C,x
  sta m7f
  lda f:HBK+$000E,x
  sta m7b
  lda f:HBK+$0012,x
  sta m7l
  stz m7i
  lda f:HBK+$0014,x       ; lines
  pha
  lda f:HBK+$0010,x
  sta m7n
  pla
  sta f0
  ldx #0
  ldy #0
@h: lda f0
  cmp #113
  bcc :+
  lda #112
: A8
  sta m7h1,x
  sta m7h2,y
  sta f1
  lda #7
  sta m7h2+1,y
  A16
  jsr @nx
  lda f1
  and #$00FF
  sta f1
  lda f0
  sec
  sbc f1
  sta f0
  bne @h
  A8
  lda #1                ; from there on, the picture
  sta m7h1,x
  sta m7h2,y
  lda #9
  sta m7h2+1,y
  A16
  stz m7h1+1,x
  lda #$FFFF
  sta m7h1+3,x
  jsr @nx
  A8
  lda #0
  sta m7h1,x
  sta m7h2,y
  lda #$03
  sta $4310
  lda #$0D
  sta $4311
  stz $4314
  stz $4320
  lda #$05
  sta $4321
  stz $4324
  A16
  lda #m7h1
  sta $4312
  lda #m7h2
  sta $4322
  stz wvt
  lda #$0006
  tsb hdman
  rts
@nx: iny
  iny
  inx
  inx
  inx
  inx
  inx
  rts
m7_step:                ; next frame: four numbers of the matrix and two of its place
  lda m7b
  sta fp+2
  lda m7f
  sta fp
  lda m7i
  asl
  adc m7i
  asl
  asl
  tay
  ldx #0
: lda [fp],y
  sta m7m,x
  iny
  iny
  inx
  inx
  cpx #8
  bne :-
  lda [fp],y
  sta m7h1+1
  sta f0
  iny
  iny
  lda [fp],y
  sta m7h1+3
  sta f1
  ldx #5                ; the other pieces of the same
: lda m7h1,x
  and #$00FF
  cmp #1
  beq :+
  cmp #0
  beq :+
  lda f0
  sta m7h1+1,x
  lda f1
  sta m7h1+3,x
  inx
  inx
  inx
  inx
  inx
  bra :-
: inc m7i
  lda m7i
  cmp m7n
  bcc :+
  lda m7l
  sta m7i
: rts
