// 4H and 1H check of the same finalist rules (not re-searched): u is recomputed per timeframe
const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
const tf=process.argv[2];
const ids=['F1L|N55|ma200|k2.5|adx20','F1L|N100|ma200|k2.5|adx0','F1L|N20|ma200|k2.5|adx20','F4L|20/50|k2.5','F4L|10/30|k2.5','F2L|ma200|rsi35|sl2.5|r1','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'];
(async()=>{const {b,p}=await L.open();const out={};
for(const s of W.assets){await L.load(p,s,tf);const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|'+tf});const w=W.win[s];
 for(const id of ids){const c=C.list.find(x=>x.id===id);const spec=C.spec(c,s,tf.toUpperCase(),u);
  const run=async(a,bb,x)=>{await p.evaluate(x=>{window.COSTX=x},x);return L.stats((await p.evaluate(({s,a,b,spec,tf})=>EV(s,tf,a,b,spec),{s,a,b:bb,spec,tf})).R);};
  const S=await run(w[0],w[1],1),T=await run(w[2],w[3],1),A2=await run(w[0],w[3],2);
  out[s+'|'+id]={S,T,A2,spec};
  const f=x=>`${x.n}/${x.exp.toFixed(2)}/${x.pf.toFixed(1)}`;console.log(tf,s.padEnd(8),id.padEnd(30),'S',f(S).padEnd(13),'T',f(T).padEnd(13),'2xcost',A2.exp.toFixed(2),'u',u.toFixed(2));}}
fs.writeFileSync('inst_'+tf+'.json',JSON.stringify(out));await b.close();})();
