const fs=require('fs');const f=process.argv[2];const R=JSON.parse(fs.readFileSync(f));
const rows=Object.entries(R).map(([id,a])=>{const k=Object.values(a);const pos=k.filter(x=>x.n>=8&&x.exp>0).length;const act=k.filter(x=>x.n>=8).length;const me=k.filter(x=>x.n>=8).reduce((s,x)=>s+x.exp,0)/(act||1);const n=k.reduce((s,x)=>s+x.n,0);const pf=k.filter(x=>x.n>=8).reduce((s,x)=>s+Math.min(x.pf,5),0)/(act||1);return {id,pos,act,me,n,pf,per:Object.entries(a).map(([s,x])=>s.slice(0,3)+':'+x.n+'/'+x.exp.toFixed(2)).join(' ')}});
rows.sort((a,b)=>b.me-a.me);
console.log('total cands',rows.length);
for(const r of rows.slice(0,+process.argv[3]||25))console.log(r.id.padEnd(34),'pos',r.pos+'/'+r.act,'meanR',r.me.toFixed(3),'pf',r.pf.toFixed(2),'n',r.n,r.per);
