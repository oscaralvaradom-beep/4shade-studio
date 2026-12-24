const { C, CV, TPL, sym, run } = require('./util.js'), S = require('../web/samples.js');
const g=+process.argv[2]||0, k=['plat','plat','adv','pin'][g], p=S.make(g), rom=C.build(TPL,p), s=sym(k);
const e=new CV(rom);const st=e.step;let t0=0,h={},fr=0,busy={},w0;const R=()=>e.frames*59736+e.t;
let spAt=0,late=[];
e.step=function(){const pc=e.pc;if(pc===0x66){t0=R();spAt=e.sp;}
 if(t0&&e.sp===spAt+2){const d=(R()-t0)/1000|0;h[d]=(h[d]||0)+1;t0=0;}
 if(pc===-1&&!e.vbl)late.push([e.frames,e.t/228|0]);
 return st.call(e)};
run(e,110);run(e,5,{4:1});let last=e.rb(s.frame),c={};run(e,150);for(let i=0;i<400;i++){run(e,1,{1:i>150,4:g==3&&i%60<30});const f=e.rb(s.frame),d=(f-last)&255;c[d]=(c[d]||0)+1;last=f}
console.log(g,'nmi kcycles',JSON.stringify(h),'loops per frame',JSON.stringify(c),'late',late.length,JSON.stringify(late.slice(0,12)));
