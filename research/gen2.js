const L=require('./lib'),C=require('./cands2'),W=require('./win');const fs=require('fs');const U=Date.UTC;
const all=C.list.concat(C.base);
const PICK={
 'rvolx35|sl2.5|r2':{nm:'Uptrend Volatility Dip (RVI 35)',kind:'dip',beats:true},
 'fractal-rsi|sl1.5|r2':{nm:'Uptrend Swing-Low Buy (Fractal + RSI)',kind:'dip',beats:true},
 'cmo-50|sl1.5|r1':{nm:'Uptrend Momentum Dip (CMO -50)',kind:'dip',beats:true},
 'bbpb0.1|sl2.5|r2':{nm:'Uptrend Bollinger %B Dip',kind:'dip',beats:true},
 'supertrend|ma200|k4':{nm:'SuperTrend Flip Rider',kind:'trend',beats:false},
 'dmi-adx|ma200|k2.5':{nm:'DMI + ADX Trend Rider',kind:'trend',beats:false},
 'kst|ma200|k4':{nm:'KST Momentum Rider',kind:'trend',beats:false},
 'tsi|ma200|k4':{nm:'TSI Momentum Rider',kind:'trend',beats:false},
 'alligator|ma200|k2.5':{nm:'Alligator Awakening Rider',kind:'trend',beats:false}};
const STK=['AAPL','MSFT','NVDA','GOOGL','AMZN','HD','PG','KO','PEP','COST','WMT','MCD','CSCO','ORCL','JNJ','XOM','JPM','V'];
const trend={indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'};
(async()=>{const {b,p}=await L.open();const out=[];
async function ev(sym,spec,w,x){await p.evaluate(x=>{window.COSTX=x},x||1);return L.stats((await p.evaluate(({s,a,b,spec})=>EV(s,'1d',a,b,spec),{s:sym,a:w[0],b:w[1],spec})).R);}
async function run(sym,wins,isStock){const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:sym+'|1d'});
 for(const [id,pk] of Object.entries(PICK)){if(isStock&&pk.kind==='trend')continue;
  const c=all.find(x=>x.id===id);const spec=C.spec(c,sym,'1D',u);spec.takeProfit=Math.min(100,spec.takeProfit);spec.positionSizePct=1.5;
  const S=await ev(sym,spec,[wins[0],wins[1]]),T=await ev(sym,spec,[wins[2],wins[3]]),A=await ev(sym,spec,[wins[0],wins[3]]),A2=await ev(sym,spec,[wins[0],wins[3]],2);
  const bc={...c,conds:[trend]};const bs=C.spec(bc,sym,'1D',u);bs.takeProfit=Math.min(100,bs.takeProfit);const B=await ev(sym,bs,[wins[0],wins[3]]);
  out.push({sym,id,spec,S,T,A,A2,B,stock:!!isStock});}}
for(const sym of W.assets){await L.load(p,sym,'1d');const w=W.win[sym];await run(sym,w,false);console.error(sym);}
for(const sym of STK){const fp='/home/claude/data/app/stk_'+sym+'__1d.json';if(!fs.existsSync(fp))continue;const data=JSON.parse(fs.readFileSync(fp));
 await p.evaluate(({k,data})=>{DATA[k]=data;DATA[k+'#u']=ATRU(data);},{k:sym+'|1d',data});
 await run(sym,[U(2013,1,1),U(2015,11,31),U(2016,0,1),U(2018,1,10)],true);console.error(sym);}
fs.writeFileSync('gen2.json',JSON.stringify({PICK,out}));
const f=x=>`${x.n}/${x.exp.toFixed(2)}`;
for(const o of out)console.log(o.sym.padEnd(8),o.id.padEnd(24),'S',f(o.S).padEnd(9),'T',f(o.T).padEnd(9),'all',f(o.A).padEnd(9),'2x',o.A2.exp.toFixed(2),'base',o.B.exp.toFixed(2));
await b.close();})();
