; SFCreator: sound program for the SPC700. Music on voices 0-5, effects on 6 and 7. 60 ticks per second.
; Commands: port 1 = number, port 2 = kind (1 song, 3 effect, 4 pause, 5 go on), port 0 = counter, that is answered back.
; A recorded song comes from the cartridge while it plays: kind 6-8 starts it (8, 12 or 16 thousand points per second; the number is its
; volume). Its blocks of 9 bytes come some at a time, always a multiple of 4: with kind 9 three bytes for each number of port 0, and with
; kind 10 by themselves, four bytes in each line of the screen (65 cycles) after a line that writes 255 to port 0. That takes no time
; from the game. The numbers of port 0 go from 0 to 127. The blocks go round in the memory of the echo, that is off
; meanwhile, and voice 0 plays them for ever. Port 3 answers how many blocks may come now. Timer 1 counts exactly what the voice has used.
last = $00
mon = $01        ; song playing
mtick = $02
mspd = $03
mrow = $04
mord = $05
song = $06       ; pointer (2)
p = $08          ; pointer (2)
q = $0A          ; pointer (2)
kon = $0C
ch = $0D
bit = $0E
paus = $0F
tmp = $10
tm2 = $11
pit = $12        ; (2)
non = $14
sfxn = $15
mlen = $16
mloop = $17
jump = $18
vol = $19
stm = $1a        ; recorded song: 0 none, 1 filling before it starts, 2 playing, 3 paused
stg = $1b        ; blocks used in each count of timer 1
flg = $1c        ; echo off: $20
svol = $1d
tac = $1e
scnt = $1f
rd = $a0         ; (2) block that is playing
wr = $a2         ; (2) block that comes next
wp = $a4         ; (2) and where it goes
fcnt = $a6
fln = $a7
b0 = $a8
b1 = $a9
RING = 908       ; blocks
RINGA = $e000
c_pl = $20       ; every voice: 8 of each
c_ph = $28
c_wt = $30
c_in = $38
c_vo = $40
c_ll = $48       ; pitch
c_lh = $50
c_fx = $58
c_pr = $60
c_pa = $68
c_cn = $70
c_nt = $78
c_du = $80       ; must send its volume and pitch
s_l = $88        ; frames left of the step of an effect
s_sw = $90
c_iv = $98
  clrp
  mov x,#$ef
  mov sp,x
  mov a,#0
  mov x,#0
clr:
  mov 0+x,a
  inc x
  cmp x,#$e0
  bne clr
  mov x,#0
ini:
  mov a,!dspi+x
  bmi inid
  mov $f2,a
  inc x
  mov a,!dspi+x
  mov $f3,a
  inc x
  bra ini
inid:
  mov $fa,#133
  mov $fb,#32
  mov $f1,#1
  mov x,#18        ; the echo keeps its old length up to a quarter of a second: until then it must not write
echw:
  mov a,$fd
  beq echw
  dec x
  bne echw
  call !ecl
  mov $f7,#0
  mov $f4,#0
loop:
  mov a,$f4
  cmp a,$f4        ; read while it was changing
  bne loop
  cmp a,last
  beq nocmd
  cmp a,#$ff
  beq nocmd
  call !command
nocmd:
  mov a,stm
  beq loop1
  call !stpoll
loop1:
  mov a,$fd
  clrc
  adc a,tac
  mov tac,a
  beq loop
  mov a,stm        ; with a recorded song the work goes right after its blocks, so that the console finds this program waiting
  cmp a,#2
  bne loop2
  mov a,scnt
  bne loop2
  mov a,tac
  cmp a,#2
  bcc loop
loop2:
  call !tick
  jmp !loop
tick:
  mov tac,#0
  mov scnt,#0
  mov kon,#0
  mov a,paus
  beq tick1
  ret
tick1:
  call !music
  call !effects
  call !voices
  mov a,stm
  cmp a,#1
  bne loop3
  mov a,wr+1       ; enough of the song is here: it starts
  bne stgo
  mov a,wr
  cmp a,#64
  bcc loop3
stgo:
  mov a,kon
  or a,#1
  mov kon,a
  call !stvol
loop3:
  mov a,kon
  bne loop5
  ret
loop5:
  mov $f2,#$5c
  mov $f3,#0
  mov $f2,#$3d
  mov $f3,non
  mov $f2,#$4c
  mov $f3,kon
  mov a,stm
  cmp a,#1
  bne loop4
  mov $f1,#3
  mov stm,#2
loop4:
  ret
ecl:               ; what was in the memory of the echo would be heard
  mov p,#0
  mov p+1,#$e0
  mov a,#0
  mov y,#0
ecl1:
  mov [p]+y,a
  inc y
  bne ecl1
  inc p+1
  bne ecl1
  mov flg,#0
  mov $f2,#$6c
  mov $f3,#0
  mov $f2,#$2c
  mov $f3,#$1c
  mov $f2,#$3c
  mov $f3,#$1c
  ret
dspi:
  db $6c,$20, $2c,0, $3c,0, $0c,$60, $1c,$60, $0d,$30, $2d,0, $3d,0, $4d,$3f, $5d,>dir, $6d,$e0, $7d,4
  db $0f,$7f, $1f,0, $2f,0, $3f,0, $4f,0, $5f,0, $6f,0, $7f,0, $5c,$ff, $5c,0, $ff

command:
  mov last,a
  mov y,$f5
  mov tmp,y
  mov x,$f6
  mov $f4,a
  cmp x,#9
  bne nostr
  jmp !stream
nostr:
  cmp x,#10
  bne nofst
  jmp !fast
nofst:
  cmp x,#1
  bne nosong
  jmp !playsong
nosong:
  cmp x,#6
  bcc nodig
  jmp !digital
nodig:
  cmp x,#3
  bne nosfx
  jmp !playsfx
nosfx:
  cmp x,#4
  bne nopau
  mov paus,#1
  mov y,#$ff
  mov a,stm
  cmp a,#2
  bne paun
  dec y            ; the voice of the recorded song stays where it is
paun:
  mov $f2,#$5c
  mov $f3,y
  cmp a,#2
  bne cmdx
  mov $f1,#1
  mov $f7,#0
  mov stm,#3
  mov a,#0
  jmp !stset
nopau:
  cmp x,#5
  bne cmdx
  mov paus,#0
  mov a,stm
  cmp a,#3
  bne cmdx
  mov stm,#2
  mov $f1,#3
  jmp !stvol
cmdx:
  ret

digital:           ; x = 6-8, tmp = volume
  mov mon,#0
  mov $f2,#$5c
  mov $f3,#$3f
  mov a,x
  setc
  sbc a,#4
  mov stg,a
  mov $f1,#1
  mov flg,#$20
  mov $f2,#$6c
  mov $f3,#$20
  mov $f2,#$2c
  mov $f3,#0
  mov $f2,#$3c
  mov $f3,#0
  mov a,tmp
  mov y,!data+8
  cmp y,#255
  beq dig1
  mul ya
  mov a,y
dig1:
  mov svol,a
  mov a,#0
  mov rd,a
  mov rd+1,a
  mov wr,a
  mov wr+1,a
  mov wp,a
  mov wp+1,#$e0
  mov c_fx,a
  mov c_du,a
  mov stm,#1
  call !stset
  mov $f2,#4
  mov $f3,#31      ; the last of the table of samples is the ring
  mov $f2,#5
  mov $f3,#0
  mov $f2,#7
  mov $f3,#$7f
  ret
stvol:             ; voice 0 at its volume and speed
  mov a,svol
stset:             ; a = volume; with 0 it stands still
  mov $f2,#0
  mov $f3,a
  mov $f2,#1
  mov $f3,a
  mov $f2,#2
  mov $f3,#0
  mov $f2,#3
  cmp a,#0
  beq sts1
  mov a,stg
  asl a
sts1:
  mov $f3,a
  ret

stpoll:            ; where the voice goes, and how many blocks fit
  mov a,stm
  cmp a,#2
  bne stp3
  mov a,$fe
  beq stp1
  mov y,a
  mov a,stg
  mul ya
  addw ya,rd
  movw rd,ya
  mov a,rd
  setc
  sbc a,#<RING
  mov p,a
  mov a,rd+1
  sbc a,#>RING
  bcc stp1
  mov rd+1,a
  mov a,p
  mov rd,a
stp1:
  mov $f2,#$7c     ; the chip tells each time it comes to the end of the ring: that sets the count right
  mov a,$f3
  and a,#1
  beq stp2
  mov $f3,a
  mov a,rd+1       ; not when the count is already past it
  beq stp2
  mov a,#0
  mov rd,a
  mov rd+1,a
stp2:
  mov a,stm
stp3:
  cmp a,#3
  beq stp9
  movw ya,rd       ; from the next one to the one that plays, with 13 between them
  subw ya,wr
  beq stp4
  bpl stp5
stp4:
  movw p,ya
  mov a,#<RING
  mov y,#>RING
  addw ya,p
stp5:
  movw p,ya
  mov a,p
  setc
  sbc a,#13
  mov p,a
  mov a,p+1
  sbc a,#0
  bcc stp9
  bne stp6
  mov a,p
  cmp a,#24
  bcc stp7
stp6:
  mov p,#24
stp7:
  mov a,#<RING     ; and not beyond the end of the ring
  mov y,#>RING
  subw ya,wr
  cmp y,#0
  bne stp8
  cmp a,p
  bcs stp8
  mov p,a
stp8:
  mov a,p
  and a,#$fc
  mov $f7,a
  ret
stp9:
  mov $f7,#0
  ret

fast:              ; tmp blocks come by themselves
  mov fcnt,tmp
  mov a,$fd        ; there is time for the rest of the work until the screen begins
  clrc
  adc a,tac
  mov tac,a
  beq fas1
  call !tick
fas1:
  movw ya,wp
  movw p,ya
  mov a,p
  mov !fs0+1,a
  mov a,p+1
  mov !fs0+2,a
  incw p
  mov a,p
  mov !fs1+1,a
  mov a,p+1
  mov !fs1+2,a
  incw p
  mov a,p
  mov !fs2+1,a
  mov a,p+1
  mov !fs2+2,a
  incw p
  mov a,p
  mov !fs3+1,a
  mov a,p+1
  mov !fs3+2,a
  mov a,fcnt
  mov y,#9
  mul ya
  lsr a
  lsr a
  mov fln,a
  mov x,#3
  mov y,#0
  mov a,#$ff
fas2:
  cmp a,$f4
  beq fas3
  cmp a,$f4
  beq fas3
  dbnz y,fas2
  dec x
  bne fas2
  mov last,$f4     ; it did not come
  ret
fas3:
  mov y,#11        ; to the first quarter of the next line
fas4:
  dbnz y,fas4
  mov y,#0
  nop
  nop
fas5:              ; 65 cycles each time
  mov a,$f4
  mov x,$f5
  mov b0,$f6
  mov b1,$f7
fs0:
  mov !RINGA+y,a
  mov a,x
fs1:
  mov !RINGA+y,a
  mov a,b0
fs2:
  mov !RINGA+y,a
  mov a,b1
fs3:
  mov !RINGA+y,a
  inc y
  inc y
  inc y
  inc y
  nop
  dbnz fln,fas5
  mov last,#$ff
  mov a,#$ff
  mov x,#0
fas6:              ; the last line writes 255 again
  cmp a,$f4
  beq fas7
  dec x
  bne fas6
fas7:
  mov a,fcnt
  mov y,#0
  addw ya,wr
  movw wr,ya
  mov a,fcnt
  mov y,#9
  mul ya
  mov y,a
  bra str4

stream:            ; tmp blocks come
  mov a,tmp
  mov y,#0
  addw ya,wr
  movw wr,ya
  mov a,tmp
  mov y,#3
  mul ya
  mov tmp,a
  mov scnt,a
  mov x,last
  mov y,#0
str1:
  mov a,x
  inc a
  and a,#$7f
  mov x,a
str2:
  cmp x,$f4
  bne str2
  mov a,$f5
  mov [wp]+y,a
  inc y
  mov a,$f6
  mov [wp]+y,a
  inc y
  mov a,$f7
  mov $f4,x
  mov [wp]+y,a
  inc y
  dbnz tmp,str1
  mov last,x
str4:
  mov a,y
  mov y,#0
  addw ya,wp
  movw wp,ya
  mov a,wr
  cmp a,#<RING
  bne str3
  mov a,wr+1
  cmp a,#>RING
  bne str3
  mov a,!RINGA+RING*9-9 ; round again
  or a,#3
  mov !RINGA+RING*9-9,a
  mov a,#0
  mov wr,a
  mov wr+1,a
  mov wp,a
  mov wp+1,#$e0
str3:
  ret

playsong:
  mov mon,#0
  mov $f2,#$5c
  mov $f3,#$3f
  mov a,stm
  beq psn
  mov stm,#0       ; the echo comes back
  mov $f1,#1
  mov $f7,#0
  mov a,#0
  call !stset
  call !ecl
psn:
  mov a,tmp
  bne psn1
  ret
psn1:
  dec a
  asl a
  mov y,a
  mov a,!data
  mov p,a
  mov a,!data+1
  mov p+1,a
  mov a,[p]+y
  mov song,a
  inc y
  mov a,[p]+y
  mov song+1,a
  mov y,#0
  mov a,[song]+y
  mov mspd,a
  inc y
  mov a,[song]+y
  mov mlen,a
  inc y
  mov a,[song]+y
  mov mloop,a
  mov mord,#0
  mov x,#5
psc:
  mov a,#0
  mov c_fx+x,a
  mov c_in+x,a
  mov c_du+x,a
  mov a,#10
  mov c_pa+x,a
  dec x
  bpl psc
  call !pattern
  mov mtick,#1
  mov mon,#1
  ret

pattern:           ; the six voices to the pattern of the list
  mov a,mord
  clrc
  adc a,#3
  mov y,a
  mov a,[song]+y
  mov y,#12
  mul ya
  movw p,ya
  mov a,!data+4
  mov y,!data+5
  addw ya,p
  movw p,ya
  mov x,#0
  mov y,#0
patl:
  mov a,[p]+y
  mov c_pl+x,a
  inc y
  mov a,[p]+y
  mov c_ph+x,a
  inc y
  mov a,#0
  mov c_wt+x,a
  inc x
  cmp x,#6
  bne patl
  mov mrow,#32
  ret

music:
  mov a,mon
  bne musg
  ret
musg:
  dec mtick
  beq row
  mov x,#5         ; between rows: effects of the notes
mfx:
  call !notefx
  dec x
  bpl mfx
  ret
row:
  mov mtick,mspd
  mov jump,#0
  mov ch,#0
  mov bit,#1
rowl:
  mov x,ch
  mov a,c_wt+x
  beq rowr
  dec c_wt+x
  call !notefx
  jmp !rown
rowr:
  mov a,c_pl+x
  mov p,a
  mov a,c_ph+x
  mov p+1,a
  mov y,#0
  mov a,[p]+y
  bpl rowo
  and a,#$7f       ; empty rows
  dec a
  mov c_wt+x,a
  inc y
  bra rowe
rowo:
  mov tmp,a        ; note
  inc y
  mov a,[p]+y
  mov tm2,a        ; instrument, effect
  inc y
  and a,#15
  mov c_fx+x,a
  beq rowp
  mov a,[p]+y
  inc y
  mov c_pr+x,a
rowp:
  push y
  mov a,tmp
  beq rowq
  cmp a,#$7f
  bne rowk
  mov $f2,#$5c     ; silence
  mov $f3,bit
  mov a,#0
  mov c_vo+x,a
  mov c_du+x,a
  bra rowq
rowk:
  mov a,tm2
  xcn a
  and a,#15
  beq rowi
  mov c_in+x,a
rowi:
  call !note
rowq:
  mov x,ch
  mov a,c_fx+x     ; effects that act at once
  cmp a,#$0c
  bne fxf
  mov a,c_pr+x
  asl a
  asl a
  asl a
  mov c_vo+x,a
  mov a,#1
  mov c_du+x,a
  bra fxe
fxf:
  cmp a,#$0f
  bne fx8
  mov a,c_pr+x
  mov mspd,a
  mov mtick,a
  bra fxe
fx8:
  cmp a,#8
  bne fxd
  mov a,c_pr+x
  mov c_pa+x,a
  mov a,#1
  mov c_du+x,a
  bra fxe
fxd:
  cmp a,#$0d
  bne fxe
  mov jump,#1
fxe:
  pop y
rowe:
  mov a,y
  clrc
  adc a,p
  mov c_pl+x,a
  mov a,p+1
  adc a,#0
  mov c_ph+x,a
rown:
  asl bit
  inc ch
  mov a,ch
  cmp a,#6
  beq far306
  jmp !rowl
far306:
  mov a,jump
  bne nextp
  dec mrow
  bne rowx
nextp:
  inc mord
  mov a,mord
  cmp a,mlen
  bcc nextq
  mov a,mloop
  cmp a,#$ff
  bne nextl
  mov mon,#0
  mov $f2,#$5c
  mov $f3,#$3f
  ret
nextl:
  mov mord,a
nextq:
  call !pattern
rowx:
  ret

; address of the instrument of voice x in q
instr:
  mov a,c_in+x
  bne ins1
  inc a
ins1:
  dec a
  asl a
  asl a
  asl a
  clrc
  adc a,!data+2
  mov q,a
  mov a,!data+3
  adc a,#0
  mov q+1,a
  ret

; starts note tmp on voice x (ch), whose bit is in bit
note:
  call !instr
  mov y,#3
  mov a,tmp
  dec a
  clrc
  adc a,[q]+y
  bpl nt1
  mov a,#0
nt1:
  mov c_nt+x,a
  call !setpit
  mov a,x
  xcn a
  or a,#4
  mov $f2,a
  mov y,#0
  mov a,[q]+y
  mov $f3,a
  inc $f2
  inc y
  mov a,[q]+y
  mov $f3,a
  inc $f2
  inc y
  mov a,[q]+y
  mov $f3,a
  mov y,#4
  mov a,[q]+y
  mov c_vo+x,a
  inc y
  mov a,c_fx+x     ; the instrument brings its own effect
  bne nt2
  mov a,[q]+y
  mov c_fx+x,a
  inc y
  mov a,[q]+y
  mov c_pr+x,a
nt2:
  mov a,#0
  mov c_cn+x,a
  mov a,#1
  mov c_du+x,a
  mov a,kon
  or a,bit
  mov kon,a
  ret
setpit:            ; a = note 0-95: its pitch to voice x
  push x
  mov y,#0
  mov x,#12
  div ya,x
  mov tmp,a        ; octave
  mov a,y
  asl a
  mov y,a
  mov a,!ptab+y
  mov pit,a
  mov a,!ptab+1+y
  mov pit+1,a
  pop x
spl:
  mov a,tmp
  cmp a,#7
  bcs spx
  lsr pit+1
  ror pit
  inc tmp
  bra spl
spx:
  mov a,pit
  mov c_ll+x,a
  mov a,pit+1
  mov c_lh+x,a
  ret
ptab:
  dw 8573,9083,9623,10195,10802,11444,12124,12845,13609,14418,15276,16184

notefx:            ; effect of voice x, every tick
  mov a,c_fx+x
  beq nfx
  cmp a,#1
  beq arp
  cmp a,#2
  beq sup
  cmp a,#3
  beq sdn
  cmp a,#4
  beq vib
nfx:
  ret
arp:
  inc c_cn+x
  mov a,c_cn+x
  cmp a,#6
  bcc arq
  mov a,#0
  mov c_cn+x,a
arq:
  lsr a
  beq ar0
  dec a
  beq ar1
  mov a,c_pr+x
  and a,#15
  bra ar0
ar1:
  mov a,c_pr+x
  xcn a
  and a,#15
ar0:
  clrc
  adc a,c_nt+x
  call !setpit
  bra dirt
sup:
  mov a,c_pr+x
  mov y,#0
  movw pit,ya
  mov a,c_ll+x
  mov y,c_lh+x
  addw ya,pit
  bra store
sdn:
  mov a,c_pr+x
  mov y,#0
  movw pit,ya
  mov a,c_ll+x
  mov y,c_lh+x
  subw ya,pit
  bpl store
  mov a,#0
  mov y,#0
store:
  mov c_ll+x,a
  mov a,y
  mov c_lh+x,a
dirt:
  mov a,#1
  mov c_du+x,a
  ret
vib:
  mov a,c_pr+x     ; speed to the counter, depth to the pitch in voices
  xcn a
  and a,#15
  clrc
  adc a,c_cn+x
  mov c_cn+x,a
  bra dirt

effects:
  mov x,#6
  mov bit,#$40
ef1:
  mov ch,x
  mov a,s_l+x
  beq efn
  dec a
  mov s_l+x,a
  bne efs
  call !sstep
  bra efn
efs:
  mov a,s_sw+x     ; slide of the pitch, with sign, *8
  mov y,#0
  cmp a,#0
  bpl efp
  eor a,#$ff
  inc a
  mov y,#8
  mul ya
  movw pit,ya
  mov a,c_ll+x
  mov y,c_lh+x
  subw ya,pit
  bpl efw
  mov a,#20
  mov y,#0
  bra efw
efp:
  mov y,#8
  mul ya
  movw pit,ya
  mov a,c_ll+x
  mov y,c_lh+x
  addw ya,pit
efw:
  mov c_ll+x,a
  mov a,y
  mov c_lh+x,a
  mov a,#1
  mov c_du+x,a
efn:
  mov x,ch
  inc x
  mov bit,#$80
  cmp x,#8
  bne ef1
  ret

playsfx:
  mov a,!data+6
  mov p,a
  mov a,!data+7
  mov p+1,a
  mov a,tmp
  asl a
  mov y,a
  mov a,[p]+y
  mov q,a
  inc y
  mov a,[p]+y
  beq psx
  mov q+1,a
  mov a,s_l+6      ; the free voice, or the other one in turns
  beq psf6
  mov a,s_l+7
  beq psf7
  mov a,sfxn
  eor a,#1
  mov sfxn,a
  beq psf6
psf7:
  mov x,#7
  bra psgo
psf6:
  mov x,#6
psgo:
  mov a,q
  mov c_pl+x,a
  mov a,q+1
  mov c_ph+x,a
  mov a,#1
  mov s_l+x,a
psx:
  ret
sstep:             ; next step of the effect of voice x: length, instrument, note, volume, slide
  mov a,c_pl+x
  mov p,a
  mov a,c_ph+x
  mov p+1,a
  mov y,#0
  mov a,[p]+y
  mov s_l+x,a
  bne ss1
  mov $f2,#$5c
  mov $f3,bit
  ret
ss1:
  inc y
  mov a,[p]+y
  mov c_in+x,a
  inc y
  mov a,[p]+y
  mov tmp,a
  inc y
  mov a,[p]+y
  mov c_iv+x,a
  inc y
  mov a,[p]+y
  mov s_sw+x,a
  mov a,#10
  mov c_pa+x,a
  mov a,p
  clrc
  adc a,#5
  mov c_pl+x,a
  mov a,p+1
  adc a,#0
  mov c_ph+x,a
  mov a,bit
  eor a,#$ff
  and a,non
  mov non,a
  mov a,c_in+x
  bpl ss2
  and a,#$7f       ; with noise: the note is its colour
  mov c_in+x,a
  mov a,non
  or a,bit
  mov non,a
  mov $f2,#$6c
  mov a,tmp
  and a,#31
  or a,flg
  mov $f3,a
  mov tmp,#49
ss2:
  mov a,#$ff
  mov c_fx+x,a
  call !note
  mov a,c_iv+x
  mov c_vo+x,a
  ret

voices:            ; volume and pitch of the voices that changed
  mov x,#7
vo1:
  mov a,c_du+x
  bne vo2
  jmp !von
vo2:
  mov a,#0
  mov c_du+x,a
  mov a,!data+8    ; general volume: music, effects. 255 leaves it as it is
  cmp x,#6
  bcc vog
  mov a,!data+9
vog:
  mov y,a
  mov a,c_vo+x
  cmp y,#255
  beq vof
  mul ya
  mov a,y
vof:
  mov vol,a
  mov a,x
  xcn a
  mov $f2,a
  mov a,#20
  setc
  sbc a,c_pa+x
  mov y,a
  mov a,!pant+y
  mov y,a
  mov a,vol
  mul ya
  mov $f3,y
  inc $f2
  mov a,c_pa+x
  mov y,a
  mov a,!pant+y
  mov y,a
  mov a,vol
  mul ya
  mov $f3,y
  inc $f2
  mov a,c_ll+x
  mov pit,a
  mov a,c_lh+x
  mov pit+1,a
  mov a,c_fx+x
  cmp a,#4
  bne vo4
  mov a,c_cn+x     ; vibrato: a triangle
  and a,#63
  cmp a,#32
  bcc vo3
  eor a,#63
vo3:
  mov tmp,a
  mov a,c_pr+x
  and a,#15
  mov y,a
  mov a,tmp
  mul ya
  mov tmp,a        ; 0-465
  mov tm2,y
  lsr tm2
  ror tmp
  mov a,tmp
  mov y,c_lh+x
  mul ya           ; deeper for high notes
  mov a,y
  asl a
  asl a
  asl a
  mov y,#0
  addw ya,pit
  movw pit,ya
vo4:
  mov $f3,pit
  inc $f2
  mov a,pit+1
  and a,#$3f
  mov $f3,a
von:
  dec x
  bmi vox
  jmp !vo1
vox:
  ret
pant: db 0,12,25,38,51,64,77,89,102,115,128,140,153,166,179,192,204,217,230,243,255
  align
dir:               ; table of samples, 32 at most; then four pointers: songs, instruments, patterns, effects; and two volumes: music, effects
data = dir+128
