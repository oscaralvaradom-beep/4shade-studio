// pinball: an automatic player that flips when the ball is near; reports what it hits
const play=require('./play.js'),S=require('../web/samples.js');const n=+process.argv[2]||1;
const g=play(S.make(3),3);g.run(110);g.run(5,'a');g.run(150+n*3);
const seen={},pos=[];let last=0,rooms={},maxv=0,stuck=0,px=0,py=0;const t0=Date.now();
g.run(60,'a');g.run(1);
for(let i=0;i<9000&&Date.now()-t0<15000;i++){const st=g.b('state'),by=g.b('by'),bx=g.b('bx'),rm=g.b('room');rooms[rm]=(rooms[rm]||0)+1;let k='';
 if(st===0){k=(i%120<55)?'a':''}else if(rm===1&&by>140&&by<166&&g.w('vy')>0)k=bx<122?'a':'b';
 g.run(1,k);maxv=Math.max(maxv,Math.abs(g.w('vy')),Math.abs(g.w('vx')));
 if(st===1&&Math.abs(bx-px)<2&&Math.abs(by-py)<2){stuck++;if(stuck===200)pos.push('STUCK '+rm+':'+bx+','+by)}else{stuck=0;px=bx;py=by}
 if(process.argv[3]&&i%+process.argv[3]===0)console.log(rm,bx,by,g.w('vx'),g.w('vy'),st);
 if(i%900===0)g.snap()}
const hx=(a)=>[0,1,2].map(o=>g.e.rb(a+o).toString(16).padStart(2,'0')).join('');
console.log('score',hx(g.s.score),'hi',hx(g.s.hiscore),'balls',g.b('balls'),'rooms',rooms,'maxv',maxv,pos.join(' '),'fast',g.e.fast);g.png('/tmp/pin.png',4);
