const L=require('./lib'),C=require('./cands'),W=require('./win');const fs=require('fs');
const U=Date.UTC;
const PICK={ // rule id -> display
 'F1L|N55|ma200|k2.5|adx20':{nm:'55-Day Trend Breakout',kind:'trend',fam:'Trend'},
 'F1L|N100|ma200|k2.5|adx0':{nm:'100-Day Trend Breakout',kind:'trend',fam:'Trend'},
 'F1L|N20|ma200|k2.5|adx20':{nm:'20-Day Trend Breakout',kind:'trend',fam:'Trend'},
 'F4L|20/50|k2.5':{nm:'EMA 20/50 Trend Rider',kind:'trend',fam:'Trend'},
 'F4L|10/30|k2.5':{nm:'EMA 10/30 Trend Rider',kind:'trend',fam:'Trend'},
 'F2L|ma200|rsi40|sl2.5|r1':{nm:'Uptrend Dip Buy (RSI 40)',kind:'dip',fam:'Mean reversion'},
 'F2L|ma200|rsi45|sl2.5|r2':{nm:'Uptrend Dip Buy (RSI 45)',kind:'dip',fam:'Mean reversion'},
 'F3L|ma100|sl2.5|r1':{nm:'Uptrend Bollinger Dip',kind:'dip',fam:'Mean reversion'}};
const SEL={'US500':['F4L|20/50|k2.5','F1L|N55|ma200|k2.5|adx20','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'],
 'NAS100':['F4L|20/50|k2.5','F1L|N100|ma200|k2.5|adx0','F2L|ma200|rsi40|sl2.5|r1'],
 'XAU/USD':['F1L|N20|ma200|k2.5|adx20','F1L|N55|ma200|k2.5|adx20'],
 'BTC/USD':['F1L|N55|ma200|k2.5|adx20','F1L|N20|ma200|k2.5|adx20','F4L|10/30|k2.5'],
 'EUR/USD':['F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1'],
 'GBP/USD':['F2L|ma200|rsi40|sl2.5|r1']};
const STK=['AAPL','MSFT','NVDA','GOOGL','AMZN','HD','PG','KO','PEP','COST','WMT','MCD','CSCO','ORCL'];
const trend={indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'};
(async()=>{const {b,p}=await L.open();const out=[];const rep=[];
async function evalSpec(sym,spec,w,x){await p.evaluate(x=>{window.COSTX=x},x||1);return L.stats((await p.evaluate(({s,a,b,spec})=>EV(s,'1d',a,b,spec),{s:sym,a:w[0],b:w[1],spec})).R);}
const day=(sym)=>sym;
for(const [sym,ids] of Object.entries(SEL)){await L.load(p,sym,'1d');const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:sym+'|1d'});const w=W.win[sym];
 for(const id of ids){const c=C.list.find(x=>x.id===id);const spec=C.spec(c,sym,'1D',u);spec.takeProfit=Math.min(100,spec.takeProfit);spec.positionSizePct=1.5;
  const S=await evalSpec(sym,spec,[w[0],w[1]]),T=await evalSpec(sym,spec,[w[2],w[3]]),A=await evalSpec(sym,spec,[w[0],w[3]]),A2=await evalSpec(sym,spec,[w[0],w[3]],2);
  const bs=C.spec({...c,conds:[trend]},sym,'1D',u);bs.takeProfit=Math.min(100,bs.takeProfit);const B=await evalSpec(sym,bs,[w[0],w[3]]);
  out.push({sym,id,spec,S,T,A,A2,B,win:w});}}
// stocks
const stkRes=[];
for(const sym of STK){const data=JSON.parse(fs.readFileSync('/home/claude/data/app/stk_'+sym+'__1d.json'));await p.evaluate(({k,data})=>{DATA[k]=data;DATA[k+'#u']=ATRU(data);},{k:sym+'|1d',data});const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:sym+'|1d'});
 const id='F2L|ma200|rsi45|sl2.5|r2';const c=C.list.find(x=>x.id===id);const spec=C.spec(c,sym,'1D',u);spec.positionSizePct=1.5;
 const S=await evalSpec(sym,spec,[U(2013,1,1),U(2015,11,31)]),T=await evalSpec(sym,spec,[U(2016,0,1),U(2018,1,10)]),A=await evalSpec(sym,spec,[U(2013,1,1),U(2018,1,10)]);
 out.push({sym,id,spec,S,T,A,stock:true});}
fs.writeFileSync('gen.json',JSON.stringify({PICK,out}));
const f=x=>`${x.n}/${x.exp.toFixed(2)}`;
for(const o of out)console.log(o.sym.padEnd(8),o.id.padEnd(28),'S',f(o.S).padEnd(9),'T',f(o.T).padEnd(9),'all',f(o.A).padEnd(9),o.A2?'2x '+o.A2.exp.toFixed(2)+' base '+o.B.exp.toFixed(2):'','sl',o.spec.stopLoss,'tp',o.spec.takeProfit);
await b.close();})();
