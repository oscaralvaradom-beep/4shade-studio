; the variables of the road (races seen as in the arcades: see road.inc)
NV = 72                 ; pieces of road that are seen
r_f: .res NR            ; part of the piece of road, 65536 = 1
r_t: .res NR            ; where in the road each rival wants to be
wX: .res NV*2+4         ; of each piece ahead: where it is, how high, its curve and width, and the line that hides what is behind
wH: .res NV*2+4
wR: .res NV*2+4
clp: .res NV*2+4
v_c: .res MV
rbo: .res 2             ; list that is being made: 0 or 896
rbt: .res 4             ; first line with road of each list
cs: .res 2              ; the camera: piece and part of it (256 = 1)
cf: .res 2
cxx: .res 2
cyy: .res 2
rn: .res 2
rpn: .res 2
vnn: .res 2             ; pieces that are seen now, *2
skyf: .res 2            ; the sky goes round with the curves
obw: .res 2
obt: .res 2
skyd: .res 2            ; and goes up and down with the hills
obc: .res 2             ; first thing ahead of the camera
obr: .res 2
tns: .res 2             ; tunnel in sight: 0 none, 1 its mouth, 2 inside, with the way out in sight, 3 inside
tne: .res 2             ; the other end of a tunnel seen from outside
tnn: .res 2             ; its piece, from the camera
cul: .res 2
cur_: .res 2
w12: .res 2
wtb: .res 64            ; windows and sky of each list
btb: .res 64
wtp: .res 2
btp: .res 2
off: .res 2
segz: .res 2
zlast: .res 2           ; last distance whose size was worked out
.segment "ZP": zeropage
ry0: .res 2
ry1: .res 2
rx0: .res 2
rx1: .res 2
rw0: .res 2
rw1: .res 2
rsx: .res 2
rsw: .res 2
rva: .res 2
rvy: .res 2
rtop: .res 2
sc: .res 2
px: .res 2
ph: .res 2
pw: .res 2
po: .res 2
pcx: .res 2
.segment "BSS"
