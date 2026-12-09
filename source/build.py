import base64,sys
src=open('index.src.html').read()
rom=base64.b64encode(open('../engine/shmup/shmup.gb','rb').read()).decode()
def js(p): return open(p).read().replace('</script','<\\/script')
import re
mp=open('../engine/shmup/shmup.map').read()
sy={k:int(re.search(r'([0-9A-F]{8})\s+_'+k+r'\b',mp).group(1),16)&0xFFFF for k in ['m_row','m_ord','m_cur']}
out=src.replace('/*CORE*/',js('music.js')+'\n'+js('core.js')).replace('/*EMU*/',js('gbemu.js')).replace('/*ROM*/','window.BUILD_ID="'+__import__('datetime').datetime.now(__import__('datetime').timezone(__import__('datetime').timedelta(hours=-6))).strftime('%d/%m %H:%M')+'";window.SHMUP_ROM_B64="'+rom+'";window.SND_SYMS='+str(sy).replace("'",'"')+';').replace('/*APP*/',js('app.js'))
open('dist/index.html','w').write(out); print(len(out))
