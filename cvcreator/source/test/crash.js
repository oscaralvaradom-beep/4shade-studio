const { C, CV, TPL, sym, run } = require('./util.js'), S = require('../web/samples.js');
const g=+process.argv[2]||0, k=['plat','plat','adv','pin'][g], p=S.make(g), rom=C.build(TPL,p), s=sym(k), names=Object.entries(s).filter(x=>x[1]>=0x7000).sort((a,b)=>a[1]-b[1]);
const who=a=>{let r='?';for(const [n,v] of names){if(v>a)break;r=n+'+'+(a-v)}return r};
const e=new CV(rom);let prev=[],n=0,minsp=0xffff,fl={};const st=e.step;
e.step=function(){prev.push(e.pc);if(prev.length>3000)prev.shift();if(e.frames>2&&e.sp<minsp&&e.sp>0x7000)minsp=e.sp;
 if(e.pc===0x8199&&!e.vbl){const l=e.t/228|0;fl[l>>3]=(fl[l>>3]||0)+1;}
 if((e.pc<0x8000&&e.frames>1&&![0x66].includes(e.pc)||(e.pc>=0x8006&&e.pc<=0x8020))&&!n){n=1;let o=[];for(const a of prev){const w=who(a).split('+')[0];if(o[o.length-1]!==w)o.push(w)}console.log('CRASH frame',e.frames,o.slice(-40).join(' '));console.log(prev.slice(-14).map(x=>x.toString(16)+' '+who(x)+' b'+e.rb(x).toString(16)).join('\n'));}return st.call(e)};
run(e,110);run(e,5,{4:1});for(let i=0;i<400&&!n;i++){run(e,1,{1:i>250});}
console.log('minsp',minsp.toString(16),'fast',e.fast,'vfast lines/8',fl);
