// out-of-sample: only candidates that passed the search-window gate are run on the unseen test window
const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
const tf=process.argv[2];const S=JSON.parse(fs.readFileSync('search_'+tf+'.json'));
const keep=[];for(const [id,a] of Object.entries(S)){const k=Object.values(a).filter(x=>x.n>=8);const pos=k.filter(x=>x.exp>0).length;const me=k.reduce((s,x)=>s+x.exp,0)/(k.length||1);if(k.length>=5&&pos>=k.length-1&&me>0.2)keep.push(id.split('|').slice(1).join('|'));}
console.error('shortlist',keep.length,'of',Object.keys(S).length);
(async()=>{const {b,p}=await L.open();const res={};
for(const s of W.assets)await L.load(p,s,tf);
for(const s of W.assets){const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|'+tf});
 for(const id of keep){const c=C.list.find(x=>x.id===id);const spec=C.spec(c,s,tf==='1d'?'1D':tf.toUpperCase(),u);const w=W.win[s];
  const r=await p.evaluate(({s,tf,a,b,spec})=>EV(s,tf,a,b,spec),{s,tf,a:w[2],b:w[3],spec});
  (res[tf+'|'+id]=res[tf+'|'+id]||{})[s]=L.stats(r.R);}}
fs.writeFileSync('test_'+tf+'.json',JSON.stringify(res));await b.close();})();
