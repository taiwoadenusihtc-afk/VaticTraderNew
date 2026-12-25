// third dataset: 505 US stocks, daily 2013-2018. Not used for selecting anything.
const L=require('./lib'),C=require('./cands');const fs=require('fs');
const ids=['F1L|N55|ma200|k2.5|adx20','F1L|N100|ma200|k2.5|adx0','F1L|N20|ma200|k2.5|adx20','F4L|20/50|k2.5','F4L|10/30|k2.5','F2L|ma200|rsi35|sl2.5|r1','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'];
const base=[{id:'BASE|trend|sl2.5|r1',conds:[{indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'}],dir:'long',slMult:2.5,tpMult:2.5,trailMult:0},{id:'BASE|trend|trail2.5',conds:[{indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'}],dir:'long',slMult:2.5,tpMult:40,trailMult:2.5}];
const cl=ids.map(i=>C.list.find(x=>x.id===i)).concat(base);
(async()=>{const {b,p}=await L.open();
const files=fs.readdirSync('/home/claude/data/app').filter(f=>f.startsWith('stk_'));
const U=Date.UTC;const S=[U(2013,1,1),U(2015,11,31)],T=[U(2016,0,1),U(2018,1,10)];
const res={};
for(const f of files){const sym=f.slice(4).split('__')[0];const data=JSON.parse(fs.readFileSync('/home/claude/data/app/'+f));if(data.length<700)continue;
 await p.evaluate(({k,data})=>{DATA[k]=data;DATA[k+'#u']=ATRU(data);},{k:sym+'|1d',data});
 const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:sym+'|1d'});
 for(const c of cl){const spec=C.spec(c,sym,'1D',u);
  for(const [nm,w] of [['S',S],['T',T]]){const r=await p.evaluate(({sym,a,b,spec})=>EV(sym,'1d',a,b,spec),{sym,a:w[0],b:w[1],spec});
   const k=c.id+'|'+nm;(res[k]=res[k]||[]).push(r.R);}}
 await p.evaluate(({k})=>{delete DATA[k];delete DATA[k+'#u'];},{k:sym+'|1d'});}
const out={};for(const [k,arr] of Object.entries(res)){const all=[].concat(...arr);const st=L.stats(all);const per=arr.filter(a=>a.length>=3).map(a=>L.stats(a).exp);out[k]={stocks:arr.length,n:st.n,exp:+st.exp.toFixed(3),pf:+st.pf.toFixed(2),win:+st.win.toFixed(2),pctPos:+(per.filter(x=>x>0).length/per.length).toFixed(2)};}
fs.writeFileSync('stocks3.json',JSON.stringify(out,null,1));
for(const [k,v] of Object.entries(out))console.log(k.padEnd(36),JSON.stringify(v));await b.close();})();
