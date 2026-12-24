#!/bin/sh
# Builds the three engine templates (plat.bin, adv.bin, pin.bin). Needs SDCC 4.2+.
set -e
cd "$(dirname "$0")"; mkdir -p obj
node -e "const d=require('../web/cfgdef.js');require('fs').writeFileSync('cfg.h',d.header())"
C="sdcc -mz80 --opt-code-size --max-allocs-per-node 6000 --std-sdcc99 --no-std-crt0 --disable-warning 85"
sdasz80 -o obj/crt0.rel crt0.s
for f in lib sound ${GAMES:-plat adv pin}; do case $f in lib|sound) S=;; *) S='--codeseg GAME';; esac; $C $S -c -o obj/$f.rel $f.c & done; wait
for g in ${GAMES:-plat adv pin}; do
  sdcc -mz80 --no-std-crt0 --code-loc 0x8100 --data-loc 0x7000 -o obj/$g.ihx obj/crt0.rel obj/lib.rel obj/sound.rel obj/$g.rel
  python3 - $g <<'PY'
import sys,re
g=sys.argv[1]; mem={}
for l in open(f'obj/{g}.ihx'):
    n=int(l[1:3],16);a=int(l[3:7],16);t=l[7:9]
    if t=='00':
        for i in range(n): mem[a+i]=int(l[9+i*2:11+i*2],16)
end=max(mem)+1; b=bytearray(end-0x8000)
for a,v in mem.items(): b[a-0x8000]=v
open(f'{g}.bin','wb').write(b)
m=open(f'obj/{g}.map').read()
def area(n):
    r=re.search(r'^_?'+n+r'\s+([0-9A-F]+)\s+([0-9A-F]+)',m,re.M); return (int(r.group(1),16),int(r.group(2),16)) if r else (0,0)
d=area('DATA'); bs=area('BSS'); i=area('INITIALIZED')
top=max(x+y for x,y in (d,bs,i))
sy={k:int(re.search(r'([0-9A-F]{8})\s+_'+k+r'\b',m).group(1),16) for k in ['m_cur','m_ord','m_row']}
lo=max(int(x,16) for x in re.findall(r'^\s+([0-9A-F]{8})\s+\S+\s+(?:lib|sound|_?\w*(?:div|mul|mod|enter)\w*)\s*$',m,re.M) if int(x,16)>=0x8100); print(f'  shared code tops at {lo:04x}'); assert lo<0xC000,'helpers above C000'
import json; json.dump(sy,open(f'{g}.sym.json','w'))
print(f'{g}: code ends {end:04x} ({end-0x8000} bytes, home area is 32 KB) · RAM ends {top:04x}, stack has {0x73f0-top} bytes'); assert end<=(0x10000-64 if g=='plat' else 0xC000), 'code too big'; assert i[1]==0,'initialised data is not copied: %d'%i[1]
PY
done
