; SFCreator engine: shared definitions. Everything runs with 16-bit A/X/Y unless a routine says otherwise.
.p816
.macpack longbranch
.a16
.i16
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
HDR     = $818000       ; project header: words, see CFG
TXTB    = $7E2800       ; copy of the text layer (32x32)
BIG     = $7E3000       ; big buffers of each kind of game
SRAM    = $700000
V_OBJ   = $0000         ; video memory, in words
V_BG    = $2000
V_FONT  = $6000
V_MAP2  = $6800
V_MAP3  = $7000
V_MAP1  = $7800

.enum CFG               ; words of the project header
  genre
  nlev
  boot
  cheat
  levpt                 ; level records (bank $81)
  picpt                 ; picture records (bank $81)
  textpt
  textbk
  fontpt
  fontbk
  sndpt
  sndbk
  sndsz
  saveid
  saveon
  titlepic
  endpic
  overpic
  mustitle
  musover
  musend
  txtpal                ; attributes of plain text
  titlerow
  scnpt                 ; scenes (bank $81): address of the list of the logos, of the opening, and a record of 8 words for each scene
  nending
  animpt                ; for each picture, its other frames or 0 (bank $81)
  attract               ; frames on the title before the demonstration, 0 = never
  overrow               ; rows of the text of the two last screens. The texts bring their own spaces at the left
  endrow
  digpt                 ; recorded songs (bank $81): for each song its record, or 0. Record: volume and speed, if it goes round, and pieces: address, bank, blocks of 9 bytes; 0
  fxpt                  ; effects of each picture (bank $81), 8 words each
  g0                    ; from here on, of each kind of game
.endenum
G = CFG::g0*2

.enum LV                ; level record, in words
  pic
  music
  objpt
  objbk
  objsz
  sprpt
  sprbk
  datpt
  datbk
  colpt
  colbk
.endenum

.globalzp t0,t1,t2,t3,t4,t5,t6,t7,t8,t9,ta,tb,p0,p1,p2,spr,camx,camy,frame,pad,padn,rnd,oamx,s_fr,s_fl,s_pr
.global cfg,lv,bright,hdman,pnh,hdt,hdt2,hdt3,lnn,lnh,lnv0,lnv1,hdn,hdv,bandx,pic_send,pic_tab,bg1x,bg1y,bg2x,bg2y,shake,flash,curmus,mouse,mdx,mdy,mbt,pic_w,pic_h,fixcol,tmain
.global wait,sfx,music,rand,smul,mulu,atan,sintab,dq_add,dma_vram,txt_put,txt_clear,txt_num,txt_str,txt_center,txt_find,txt_adr,show_scene,row_clear,mark
.global fade_in,fade_out,oam_begin,oam_end,emit_frame,load_level,pic_load,pic_strip,screen_off,save_sum,do_pause,title,gameover,ending,obj_reset
.global fx_load,fx_step,fx_nmi,fx_m7,fx_tint,trh,irx,iry,wvt,wvn,wve,wvm,wbs,fxbe,fxbx,skp,shofs,fx_wave0,pic_mode,palup,trk,wvf,wvz
.global game_nmi,dynv,an_n,hdn
.global game_start,game_init,game_name,demo,an_top,pressed
.global lag,prevpad
