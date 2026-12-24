const play=require('./play.js'),S=require('../web/samples.js');const p=S.make(2),g=play(p,2);g.run(110);g.run(5,'a');g.run(260);
const go=(x,y)=>{for(let i=0;i<500;i++){const cx=g.b('cx'),cy=g.b('cy');let k='';if(cx<x-1)k+='r';else if(cx>x+1)k+='l';if(cy<y-1)k+='d';else if(cy>y+1)k+='u';if(!k)break;g.run(1,k)}g.run(2)};
const st=(n)=>{console.log(n.padEnd(14),'room',g.b('room'),'ninv',g.b('ninv'),'flags',g.b('flags').toString(2),'over',g.b('over'));g.snap()};
const click=(name)=>{const s=p.rooms[g.b('room')].spots.find(q=>q.name===name);if(!s)return console.log('no spot',name);go(s.x*8+4,s.y*8+6);g.run(2,'a');for(let i=0;i<12;i++){g.run(40);g.run(2,i>7?'':'')}st(name)};
const useI=(slot,name)=>{go(18+slot*32,166);g.run(2,'a');g.run(10);console.log('sel',g.b('sel'));click(name)};
g.run(2,'a');g.run(20);click('COFRE');click('ESLABÓN');useI(0,'COFRE');useI(0,'PORTÓN');g.run(2,'a');g.run(150);st('salon');click('CHISPA');click('LLAMA ANCIANA');g.run(60);g.run(2,'a');g.run(60);click('CHISPA');g.run(100);click('CADENA');g.run(150);click('HOGUERA');useI(0,'HOGUERA');for(let i=0;i<10;i++){g.run(60);g.run(2,'a')}st('fin');g.png('/tmp/adv.png',4);
