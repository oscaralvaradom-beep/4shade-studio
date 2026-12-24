const { C, CV, TPL, sym, run } = require('./util.js'), S = require('../web/samples.js'), fs=require('fs');
const g=+process.argv[2]||0, k=['plat','plat','adv','pin'][g], p=S.make(g), rom=C.build(TPL,p), s=sym(k);
// static functions: take labels from the listing
const base={}; const map=fs.readFileSync(`engine/obj/${k}.map`,'utf8');
const L=[]; for(const f of ['lib','sound',k]){const lst=fs.readFileSync(`engine/obj/${f}.lst`,'utf8').split('\n');let area='',off=null;const syms=[];for(const l of lst){const m=l.match(/^\s+([0-9A-F]{8})\s+\d+ _(\w+)::?\s*$/)||l.match(/^\s+([0-9A-F]{6,8})\s+(?:\[[^\]]*\]\s+)?\d+ _(\w+)::?/);if(m)syms.push([m[2],parseInt(m[1],16)]);}
 const ref=syms.find(x=>s[x[0]]>=0x8000);if(!ref)continue;const d=s[ref[0]]-ref[1];syms.forEach(x=>{if(!(s[x[0]]&&s[x[0]]<0x8000))L.push([x[0],x[1]+d])});}
for(const [n,v] of Object.entries(s))if(v>=0x8100&&n[0]!='$')L.push([n,v]);L.sort((a,b)=>a[1]-b[1]);const M=new Int32Array(65536).fill(-1);L.forEach((x,i)=>{for(let a=x[1];a<(L[i+1]?L[i+1][1]:65536);a++)M[a]=i});
const e=new CV(rom);run(e,110);run(e,5,{4:1});run(e,250);const st=e.step,cnt={};e.step=function(){const a=M[this.pc],t=this.t;st.call(this);cnt[a]=(cnt[a]||0)+Math.max(0,this.t-t)};
run(e,200,{1:1});const T=200*59736;console.log(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,16).map(([i,c])=>(L[i]||['?'])[0]+' '+(100*c/T).toFixed(1)).join(' | '));
