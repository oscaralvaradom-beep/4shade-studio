; SFCreator engine: shared definitions. Everything runs with 16-bit A/X/Y unless a routine says otherwise.
.p816
.macro A8
  sep #$20
  .a8
.endmacro
.macro A16
  rep #$20
  .a16
.endmacro
.macro AXY16
  rep #$30
  .a16
  .i16
.endmacro

NA      = 40            ; actors
PB0     = 1*2           ; first player shot
PB1     = 7*2
EN0     = 7*2           ; enemies, items, platforms, characters
EN1     = 25*2
EB0     = 25*2          ; enemy shots
EB1     = 37*2
FX0     = 37*2
FX1     = 40*2

K_PLAYER = 1
K_ENEMY  = 2
K_ITEM   = 3
K_PSHOT  = 4
K_ESHOT  = 5
K_FX     = 6
K_PLAT   = 7
K_NPC    = 8
K_KART   = 9

; sprites with a fixed number
S_PLAYER = 0
S_SHOT   = 1
S_ESHOT  = 2
S_BOOM   = 3
S_ITEM0  = 4            ; heart, life, weapon, checkpoint, goal, platform, key, chest, save, coin
S_ENEMY0 = 16

HDR     = $818000       ; project header
LEVT    = $818100       ; level records, 160 bytes each
EDEFS   = $819800       ; enemy definitions, 32 bytes each
MAP     = $7F0000       ; the level map, one byte per block
BLKT    = $7E2000       ; four tiles per block
TXTB    = $7E2800       ; copy of the text layer (32x28)

GFX_OBJ = $0000
GFX_BG  = $2000
GFX_TXT = $6000
MAP_TXT = $6800
MAP_BG1 = $7000
MAP_BG2 = $7800

.enum CFG               ; words of the project header
  genre
  nlev
  lives
  energy
  walk
  run
  acc
  jump
  grav
  maxfall
  jcut
  djump
  wjump
  atk
  shotspd
  firerate
  shotdmg
  stomp
  boot
  cheat
  coinlife
  titlerec
  endrec
  mustitle
  musover
  musend
  shotlife
  weapmax
  maxspd
  raccel
  rturn
  rgrip
  nitros
  qualify
  rivspd
  xpbase
  saveon
  saveid
  textpt
  textbk
  sndpt
  sndbk
  sndsz
  startwp
  inv
  bounce
  water
  bosslife
  hudoff
  trigpt
  trigbk
  m7bank
.endenum

.enum SFXN
  jump
  shot
  hit
  die
  coin
  key
  power
  door
  sword
  hurt
  clear
  start
  letter
  boom
  spring
  brk
  count
  go
  boost
  crash
  lap
  save
.endenum

; block behaviours
B_AIR = 0
B_SOLID = 1
B_ONEWAY = 2
B_SPIKE = 3
B_DEATH = 4
B_LADDER = 5
B_WATER = 6
B_COIN = 7
B_BREAK = 8
B_SPRING = 9
B_BELTL = 10
B_BELTR = 11
B_ICE = 12
B_LOCK = 13
B_WARPN = 14
B_SLOPE = 16            ; 16.. 21

.globalzp t0,t1,t2,t3,t4,t5,t6,t7,t8,t9,ta,tb,p0,p1,p2,spr,camx,camy,frame,pad,padn,rnd,genre,state,vready,me
.global a_kind,a_type,a_x,a_xf,a_y,a_yf,a_vx,a_vy,a_sp,a_fr,a_an,a_flip,a_hp,a_t,a_st,a_obj,a_inv,a_sh,a_x0,a_y0,a_x1,a_y1,a_gnd,a_slp,a_arg,a_scr
.global cfg,lv,blkbeh,lives,score,scoreh,coins,keys,energy,emax,weap,level,hudd
.global wait,mul16,mul8s,sfx,music,txt_put,txt_clear,txt_num,txt_str,dma_vram,fade_in,fade_out,spr_set,free_actor,draw_actor,find_actor,rand,oam_begin,oam_end,emit_frame,sintab
.global race_main,race_nmi,race_irq,load_level,boot_level_done,nmi_tail,bright,oamx,s_fr,s_fl,do_pause,upload_common
.global LV_w,LV_h
