const L=require('./lib'),C2=require('./cands2'),C1=require('./cands');const fs=require('fs');
const ids=['rvolx35|sl2.5|r2','supertrend|ma200|k2.5','supertrend|ma200|k4','fractal-rsi|sl1.5|r2','fractal-rsi|sl2.5|r1','dmi-adx|ma200|k2.5','dmi-adx|ma200|k4','tsi|ma200|k4','kst|ma200|k2.5','kst|ma200|k4','alligator|ma200|k2.5','zigzag5|sl1.5|r2','cmo-50|sl1.5|r1','bbpb0.1|sl2.5|r2','bbpb0|sl2.5|r1'];
const all=C2.list.concat(C2.base);
const cl=ids.map(i=>all.find(x=>x.id===i)).concat(C2.base);
(async()=>{const {b,p}=await L.open();
const files=fs.readdirSync('/home/claude/data/app').filter(f=>f.startsWith('stk_'));
const U=Date.UTC;const S=[U(2013,1,1),U(2015,11,31)],T=[U(2016,0,1),U(2018,1,10)];
const res={};
for(const f of files){const sym=f.slice(4).split('__')[0];const data=JSON.parse(fs.readFileSync('/home/claude/data/app/'+f));if(data.length<700)continue;
 await p.evaluate(({k,data})=>{DATA[k]=data;DATA[k+'#u']=ATRU(data);},{k:sym+'|1d',data});
 const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:sym+'|1d'});
 for(const c of cl){const spec=C2.spec(c,sym,'1D',u);
  for(const [nm,w] of [['S',S],['T',T]]){const r=await p.evaluate(({sym,a,b,spec})=>EV(sym,'1d',a,b,spec),{sym,a:w[0],b:w[1],spec});
   const k=c.id+'|'+nm;(res[k]=res[k]||[]).push(r.R);}}
 await p.evaluate(({k})=>{delete DATA[k];delete DATA[k+'#u'];},{k:sym+'|1d'});}
const out={};for(const [k,arr] of Object.entries(res)){const all=[].concat(...arr);const st=L.stats(all);const per=arr.filter(a=>a.length>=3).map(a=>L.stats(a).exp);out[k]={stocks:arr.length,n:st.n,exp:+st.exp.toFixed(3),pf:+st.pf.toFixed(2),win:+st.win.toFixed(2),pctPos:+(per.filter(x=>x>0).length/per.length).toFixed(2)};}
fs.writeFileSync('stocks4.json',JSON.stringify(out,null,1));await b.close();})();
