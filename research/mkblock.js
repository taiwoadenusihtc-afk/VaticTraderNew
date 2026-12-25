const fs=require('fs');const {PICK,out}=JSON.parse(fs.readFileSync('gen.json'));const C=require('./cands');
const R=x=>(x>=0?'+':'')+x.toFixed(2)+'R';
const per=(sym)=>sym==='BTC/USD'?['2013–2019','2020–Jan 2025']:sym==='XAU/USD'?['Mar 2006–2012','2013–May 2020']:['2005–2012','2013–May 2020'];
const T=[];
const DROP=new Set(['EUR/USD|F2L|ma200|rsi45|sl2.5|r2','BTC/USD|F4L|10/30|k2.5','HD|F2L|ma200|rsi45|sl2.5|r2','PG|F2L|ma200|rsi45|sl2.5|r2','PEP|F2L|ma200|rsi45|sl2.5|r2','COST|F2L|ma200|rsi45|sl2.5|r2','WMT|F2L|ma200|rsi45|sl2.5|r2','ORCL|F2L|ma200|rsi45|sl2.5|r2']);
const kword=(id)=>{const c=C.list.find(x=>x.id===id);return c;};
for(const o of out){
  if(o.stock&&o.A.n<12)continue;
  if(DROP.has(o.sym+'|'+o.id))continue;
  const pk=PICK[o.id],c=kword(o.id),sym=o.sym,sp=o.spec;
  const name=sym+' '+pk.nm;
  let blurb,basis;
  const trailk='2.5 times its typical daily range';
  if(o.id.startsWith('F1L')){const N=o.id.match(/N(\d+)/)[1];blurb=`Buys when ${sym} closes at a new ${N}-day high while above its 200-day average${o.id.includes('adx20')?' and trending (ADX above 20)':''}, then trails a stop ${trailk} behind the best price so winners can run. Daily chart, long only.`;}
  else if(o.id.startsWith('F4L')){const [f,s]=o.id.match(/(\d+)\/(\d+)/).slice(1);blurb=`Buys when the ${f}-day EMA crosses above the ${s}-day EMA while ${sym} is above its 200-day average, then trails a stop ${trailk} behind the best price. Daily chart, long only.`;}
  else if(o.id.startsWith('F2L')){const th=o.id.match(/rsi(\d+)/)[1],r=o.id.match(/\|r(\d)/)[1];blurb=`Buys a short-term dip (RSI below ${th}) while ${sym} is in an established uptrend (above its 200-day average), aiming for a quick rebound worth ${r}x the risk. Daily chart, long only.`;}
  else blurb=`Buys when ${sym} closes below its lower Bollinger Band while still above its 100-day average, aiming for a rebound worth 1x the risk. Daily chart, long only.`;
  if(o.stock){
    basis=`Tested on real daily prices of about 490 US stocks (2013 to Feb 2018, after costs). Rule picked before looking at any single name. 2013–2015: +0.24R average over about 3,500 trades, 65% of stocks profitable. 2016–Feb 2018: +0.30R over about 3,000 trades, 63% of stocks profitable. A separate 1992–2012 check on 10 large stocks (closing prices only, so indicative) was positive in each of three periods, including 2008–2012. This stock alone: ${o.A.n} trades, ${R(o.A.exp)} average (${R(o.S.exp)} in 2013–2015, ${R(o.T.exp)} in 2016–2018), too few to rely on by itself. Large names whose own 2013–2018 record was weak (HD, PG, PEP, COST, WMT, ORCL) were left out, so this stock's own record is a flattering test, not a fair one. 1R = the amount risked per trade. Those years were one long bull market, so expect weaker results in a falling market. Long only. Past results do not guarantee future ones.`;
  } else {
    const [pa,pb]=per(sym);
    basis=`Tested on real ${sym} daily prices, after costs. Design period ${pa}: ${o.S.n} trades, ${R(o.S.exp)} average. Unseen period ${pb}: ${o.T.n} trades, ${R(o.T.exp)}. With costs doubled the whole history still averaged ${R(o.A2.exp)}. Taking every trade where price is merely above its 200-day average, with the same exits, averaged ${R(o.B.exp)}, so the entry rule added about ${R(o.A.exp-o.B.exp)}. 1R = the amount risked per trade. Trade counts are modest (${o.A.n} in total), so read this as a tendency, not a promise.`;
    if(sym==='BTC/USD')basis+=` Bitcoin's 2013–2019 run was unusually strong, and the unseen period was weaker (${R(o.T.exp)} against ${R(o.S.exp)}), so expect less than the headline.`;
    if(sym==='EUR/USD'||sym==='GBP/USD')basis+=` Trend rules lost money on this pair in the same tests, so only the dip-buy version is offered.`;
    basis+=` The distant profit target on the trend strategies is deliberately out of reach: the trailing stop does the exiting. Only long trades on daily charts are offered. Short versions failed testing, and other timeframes were not validated (the same rules lost money on 4-hour S&P 500 and Nasdaq charts). Past results do not guarantee future ones.`;
  }
  const trail=pk.kind==='trend';
  T.push({name,symbol:sym,timeframe:'1D',direction:'long',entryConditions:sp.entryConditions.map(x=>({indicator:x.indicator,...(x.language?{language:x.language}:{}),operator:x.operator,value:x.value})),takeProfit:sp.takeProfit,stopLoss:sp.stopLoss,positionSizePct:2,trailingStop:trail,trailingStopPct:trail?sp.stopLoss:0,blurb,basis,family:'Real-data tested'});
}
const src=`/* ---- Real-data tested set ----
   Added alongside (never replacing) the library above. Each rule was designed on an early slice of real history, then
   checked once on later unseen years, with the app's own costs. The numbers in each card come from that research. */
const TESTED_TEMPLATES = ${JSON.stringify(T,null,1).replace(/\n\s*/g,' ').replace(/\},\s*\{ "name"/g,'},\n  { "name"')};
(function addTestedTemplates() {
  const seen = new Set(TEMPLATES.map(t => t.name));
  const add = TESTED_TEMPLATES.filter(t => SYMBOLS.includes(t.symbol) && !seen.has(t.name));
  TEMPLATES.unshift(...add);
})();
`;
fs.writeFileSync('tested_block.js',src);console.log(T.length,'templates;',src.length,'chars');console.log(T.map(t=>t.name).join('\n'));
