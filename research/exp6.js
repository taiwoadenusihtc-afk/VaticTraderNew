// does the entry rule add anything over simply "price above the 200-day average" with the same exits?
const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
const trend={indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'};
const pairs={'US500':['F1L|N55|ma200|k2.5|adx20','F4L|20/50|k2.5','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'],'NAS100':['F1L|N100|ma200|k2.5|adx0','F1L|N55|ma200|k2.5|adx20','F4L|20/50|k2.5','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1'],'XAU/USD':['F1L|N55|ma200|k2.5|adx20','F1L|N20|ma200|k2.5|adx20'],'BTC/USD':['F1L|N55|ma200|k2.5|adx20','F1L|N20|ma200|k2.5|adx20','F4L|10/30|k2.5','F4L|20/50|k2.5'],'EUR/USD':['F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1'],'GBP/USD':['F2L|ma200|rsi40|sl2.5|r1','F2L|ma200|rsi35|sl2.5|r1']};
(async()=>{const {b,p}=await L.open();
for(const [s,ids] of Object.entries(pairs)){await L.load(p,s,'1d');const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:s+'|1d'});const w=W.win[s];
 for(const id of ids){const c=C.list.find(x=>x.id===id);const spec=C.spec(c,s,'1D',u);const bs={...c,id:'base',conds:[trend]};const bspec=C.spec(bs,s,'1D',u);
  const run=async(sp)=>L.stats((await p.evaluate(({s,a,b,sp})=>EV(s,'1d',a,b,sp),{s,a:w[0],b:w[3],sp})).R);
  const r=await run(spec),bb=await run(bspec);
  console.log(s.padEnd(8),id.padEnd(30),'rule n',r.n,'exp',r.exp.toFixed(2),'pf',r.pf.toFixed(2),'| same exits, trend-only n',bb.n,'exp',bb.exp.toFixed(2),'pf',bb.pf.toFixed(2),'| edge',(r.exp-bb.exp).toFixed(2));}}
await b.close();})();
