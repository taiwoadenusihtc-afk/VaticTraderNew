const E=require('../../server/indicators_ext');const fs=require('fs');
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const bars=[];let pr=100;for(let i=0;i<900;i++){const o=pr;pr=Math.max(5,pr*(1+(rnd()-0.5)*0.03+Math.sin(i/45)*0.003));const hi=Math.max(o,pr)*(1+rnd()*0.01),lo=Math.min(o,pr)*(1-rnd()*0.01);bars.push({open:o,high:hi,low:lo,close:pr,volume:Math.round(1e6*(0.4+rnd()))});}
bars[300].volume=0; // zero-volume bar
fs.writeFileSync('bars.txt',bars.length+'\n'+bars.map(b=>[b.open,b.high,b.low,b.close,b.volume].map(x=>x.toPrecision(17)).join(' ')).join('\n'));
const cuts=[];for(let k=130;k<=900;k+=(process.env.DENSE?1:7))cuts.push(k);
const vals={level:[null,'0','1','25','60'],slope:[null,'3'],overlay:[null,'12'],other:[null]};
const cases=[];
for(const id of E.ids){const d=E.def(id);for(const op of d.ops){
  let vs; if(d.type==='level')vs=vals.level;else if(d.type==='slope')vs=vals.slope;else if(d.type==='overlay')vs=vals.overlay;else if(id==='zigzag')vs=[null,'2','5'];else if(id==='envelope')vs=[null,'1'];else if(id==='maema_cross')vs=['9/21','5/12',''];else vs=[null];
  for(const v of vs)cases.push({indicator:id,operator:op,value:v===null?'':v});}}
const lines=[cuts.length,cuts.join(' ')];
const keep=process.env.DENSE?cases.filter(c=>['cross','custom','channel'].includes(E.def(c.indicator).type)):cases.slice();cases.length=0;keep.forEach(x=>cases.push(x));
for(const c of cases){const a=E.mqlArgs(c);lines.push([a.id,a.op,a.val,a.vs||'-'].join(' '));}
fs.writeFileSync('req.txt',lines.join('\n'));
fs.writeFileSync('cases.json',JSON.stringify({cases,cuts}));
console.log(cases.length,'cases');
