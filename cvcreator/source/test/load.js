// frames spent with the screen off or frozen while a bitmap background is unpacked
const play=require('./play.js'),S=require('../web/samples.js'),U=require('./util.js');
let g=play(S.make(3),3);g.run(110);g.run(5,'a');g.run(150);g.run(60,'a');let r=1,n=0,off=0,log=[];for(let i=0;i<1500;i++){const f=g.b('frame');g.run(1);if(f===g.b('frame'))n++;else{if(n>1)log.push(n+'@'+g.b('room'));n=0}}console.log('pin freezes',log.join(' '),U.C.last.size,U.C.last.used,U.C.last.warn);
g=play(S.make(2),2,{boot:2,arg:0});n=0;while(!(g.e.vr[1]&64)&&n<300){g.run(1);n++}console.log('adventure room ready after',n,U.C.last.used);
