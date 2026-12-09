#!/bin/sh
set -e
L=/opt/gbdkx/gbdk/bin/lcc
cd "$(dirname "$0")"
$L -Wf--opt-code-size -c -o main.o main.c
$L -Wf--opt-code-size -c -o screens.o screens.c
$L -Wf--opt-code-size -c -o sound.o sound.c
$L -Wm-yn"4SHADE" -Wm-yt0x03 -Wm-ya1 -Wm-yo4 -Wl-yo4 -Wl-m -Wl-b_CODE_1=0x15080 -Wl-b_CODE_2=0x24000 -o shmup.gb main.o screens.o sound.o
python3 - <<'PY'
import re
m=open('shmup.map').read()
def sz(a):
    r=re.search(r'^_'+a+r'\s+([0-9A-F]+)\s+([0-9A-F]+)',m,re.M); return (int(r.group(1),16),int(r.group(2),16)) if r else (0,0)
c=sz('CODE'); h=sz('HOME'); g=sz('GSINIT'); c1=sz('CODE_1'); c2=sz('CODE_2')
end0=max(c[0]+c[1],h[0]+h[1],g[0]+g[1])
assert end0<=0x4000, 'bank 0 full: %x'%end0
assert c1[1]<=0x1E00, 'bank 1 code full: %x'%c1[1]
assert c2[1]<=0x1000, 'sound code too big: %x'%c2[1]
print('bank0 end %04x  bank1 code %04x/1e00  sound %04x/1000'%(end0,c1[1],c2[1]))
PY
