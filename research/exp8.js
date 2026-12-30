const L=require('./lib'),C=require('./cands2'),W=require('./win');const fs=require('fs');
(async()=>{const {b,p}=await L.open();const res={};
for(const s of W.assets)await L.load(p,s,'1d');
const all=C.list.concat(C.base);
for(const s of W.assets){const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|1d'});const w=W.win[s];
 for(const c of all){const spec=C.spec(c,s,'1D',u);
  const run=async(a,bb,costx)=>{await p.evaluate((x)=>{window.COSTX=x},costx);const r=await p.evaluate(({s,a,b,spec})=>EV(s,'1d',a,b,spec),{s,a,b:bb,spec});return L.stats(r.R);};
  const S=await run(w[0],w[1],1),T=await run(w[2],w[3],1),A2=await run(w[0],w[3],2);
  (res[c.id]=res[c.id]||{})[s]={S,T,A2};}
 console.error(s,'u=',u.toFixed(3),'done');}
fs.writeFileSync('search2.json',JSON.stringify(res));await b.close();})();
