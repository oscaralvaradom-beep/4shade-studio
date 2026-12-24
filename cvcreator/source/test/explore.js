// go-explore: random play from remembered states, to see that every room and object can be reached
const play=require('./play.js'),S=require('../web/samples.js'),U=require('./util.js');const g=+process.argv[2],room=+process.argv[3]||0,secs=+process.argv[4]||50;
const p=S.make(g);p.settings.energy=8;p.settings.lives=9;const G=play(p,g,{boot:2,arg:room}),e=G.e;G.run(170);
const F=['r','r2','ram','vram','vr'],P=['f','f2','ix','iy','sp','pc','i','rr','iff','iff2','halt','t','pg','va','vl','vb','vf','st','nmi','nl','pad','lastV','vbl','frames','keys'];
const save=()=>{const o={joy:e.joy.slice(),btn:e.btn2.slice()};F.forEach(k=>o[k]=e[k].slice());P.forEach(k=>o[k]=e[k]);return o},load=(o)=>{F.forEach(k=>e[k].set?e[k].set(o[k]):e[k]=o[k].slice());P.forEach(k=>e[k]=o[k]);e.joy=o.joy.slice();e.btn2=o.btn.slice()};
e.render=()=>{};const A=new Map(),rooms=new Set(),best={gems:99,abil:0,key:0,done:0};const t0=Date.now();let n=0;
const key=()=>[G.b('room'),G.b('px')>>4,G.b('py')>>4,G.b('abil')+G.b('abil',1)*256,G.b('nkey'),G.b('gems'),G.b('foes')].join();
const add=()=>{if(G.b('dead')||G.b('py')>176)return;const k=key();const o=A.get(k);if(!o){A.set(k,{s:save(),n:0});}if(!rooms.has(G.b('room')))rooms.add(G.b('room'))};add();
const mv=['r','l','ra','la','a','rb','lb','b','u','d','rau','lau','bl','br',''];
while(Date.now()-t0<secs*1000){const L=[...A.values()];let c=L[Math.random()*L.length|0];for(let i=0;i<6;i++){const q=L[Math.random()*L.length|0];if(q.n<c.n)c=q}c.n++;load(c.s);for(let j=0;j<5;j++){const k=mv[Math.random()*mv.length|0];G.run(6+Math.random()*18|0,k);n++;if(G.b('dead'))break;best.gems=Math.min(best.gems,G.b('gems'));best.abil|=G.b('abil')|G.b('abil',1)<<8;best.key=Math.max(best.key,G.b('nkey'));if(G.b('done')){best.done=1;break}if(G.b('nextroom')!==255)G.run(60);add()}if(best.done&&g===0)break}
console.log(g,room,'states',A.size,'moves',n,'rooms',[...rooms].join(),JSON.stringify(best));
