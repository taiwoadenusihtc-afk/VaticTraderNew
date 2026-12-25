const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
(async()=>{const {b,p}=await L.open();const res={};
for(const tf of process.argv.slice(2)){
 for(const s of W.assets){await L.load(p,s,tf);}
 for(const s of W.assets){const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|'+tf});
  for(const c of C.list){const spec=C.spec(c,s,tf==='1d'?'1D':tf.toUpperCase(),u);
   const w=W.win[s];const r=await p.evaluate(({s,tf,a,b,spec})=>EV(s,tf,a,b,spec),{s,tf,a:w[0],b:w[1],spec});
   (res[tf+'|'+c.id]=res[tf+'|'+c.id]||{})[s]=L.stats(r.R);}
  console.error(tf,s,'u=',u.toFixed(3));}
}
fs.writeFileSync('search_'+process.argv.slice(2).join('_')+'.json',JSON.stringify(res));await b.close();})();
