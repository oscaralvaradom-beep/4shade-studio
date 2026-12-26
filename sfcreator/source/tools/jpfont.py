"""8x8 letters for web/jpfont.js. Use: python3 jpfont.py misaki_gothic.ttf (needs Pillow)"""
from PIL import Image,ImageDraw,ImageFont
import base64,json,sys
F=ImageFont.truetype(sys.argv[1],8)
ch=[chr(c) for c in range(0x3041,0x3094)]+[chr(c) for c in range(0x30a1,0x30f7)]+list('ー、。・「」『』〜々…♪★☆○×→←↑↓♥●■◆【】')
for a in range(0x30,0x50):      # JIS level 1
    for b in range(0x21,0x7f):
        try: c=bytes([a+0x80,b+0x80]).decode('euc_jp')
        except UnicodeDecodeError: continue
        ch.append(c)
def g(c):
    im=Image.new('1',(12,12));ImageDraw.Draw(im).text((0,0),c,1,font=F);return im
miss=g('\U000F0000').tobytes();out=b'';keep=[];mx=my=0;h={}
for c in dict.fromkeys(ch):
    im=g(c)
    if im.getbbox() is None or im.tobytes()==miss: print('no',c,end=' ');continue
    x0,y0,x1,y1=im.getbbox();mx=max(mx,x1);my=max(my,y1)
    if x1>8 or y1>8: print('big',c,im.getbbox())
    keep.append(c);out+=bytes(sum(bool(im.getpixel((x,y)))<<(7-x) for x in range(8)) for y in range(8))
print(len(keep),mx,my)
open(__file__.rsplit('/',1)[0]+'/../web/jpfont.js','w').write("// Japanese letters of 8x8 dots: kana, signs and the 2965 kanji of JIS level 1. From Misaki Gothic 2021-05-05, (C) 2002-2021 Num Kadoma, free software. Made by tools/jpfont.py\n(function(r){r.SFJP="+json.dumps({'c':''.join(keep),'b':base64.b64encode(out).decode()},ensure_ascii=False)+";if(typeof module!=='undefined')module.exports=r.SFJP})(typeof window!=='undefined'?window:globalThis);\n")
