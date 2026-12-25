const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
const ids=['F1L|N55|ma200|k2.5|adx20','F1L|N100|ma200|k2.5|adx0','F1L|N20|ma200|k2.5|adx20','F4L|20/50|k2.5','F4L|10/30|k2.5','F2L|ma200|rsi35|sl2.5|r1','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'];
(async()=>{const {b,p}=await L.open();const out={};
for(const s of W.assets){await L.load(p,s,'1d');const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|1d'});const w=W.win[s];
 for(const id of ids){const c=C.list.find(x=>x.id===id);const spec=C.spec(c,s,'1D',u);
  const run=async(a,bb,x)=>{await p.evaluate(x=>{window.COSTX=x},x);return L.stats((await p.evaluate(({s,a,b,spec})=>EV(s,'1d',a,b,spec),{s,a,b:bb,spec})).R);};
  const S=await run(w[0],w[1],1),T=await run(w[2],w[3],1);const A2=await run(w[0],w[3],2),A1=await run(w[0],w[3],1);
  out[s+'|'+id]={S,T,A1,A2,spec};}}
fs.writeFileSync('inst1d.json',JSON.stringify(out));
const f=x=>`${x.n}/${x.exp.toFixed(2)}/${x.pf.toFixed(1)}`;
for(const [k,v] of Object.entries(out))console.log(k.padEnd(36),'S',f(v.S).padEnd(14),'T',f(v.T).padEnd(14),'all',f(v.A1).padEnd(14),'2xcost',v.A2.exp.toFixed(2),'dd',v.A1.dd.toFixed(1));await b.close();})();
