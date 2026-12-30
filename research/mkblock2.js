const fs=require('fs');const {PICK,out}=JSON.parse(fs.readFileSync('gen2.json'));const R2=JSON.parse(fs.readFileSync('search2.json'));const ST=JSON.parse(fs.readFileSync('stocks4.json'));
const R=x=>(x>=0?'+':'')+x.toFixed(2)+'R';
const per=(sym)=>sym==='BTC/USD'?['2013–2019','2020–Jan 2025']:sym==='XAU/USD'?['Mar 2006–2012','2013–May 2020']:['2005–2012','2013–May 2020'];
const stkKey={'rvolx35|sl2.5|r2':'rvolx35|sl2.5|r2','fractal-rsi|sl1.5|r2':'fractal-rsi|sl1.5|r2','cmo-50|sl1.5|r1':'cmo-50|sl1.5|r1','bbpb0.1|sl2.5|r2':'bbpb0.1|sl2.5|r2','supertrend|ma200|k4':'supertrend|ma200|k4','dmi-adx|ma200|k2.5':'dmi-adx|ma200|k2.5','kst|ma200|k4':'kst|ma200|k4','tsi|ma200|k4':'tsi|ma200|k4','alligator|ma200|k2.5':'alligator|ma200|k2.5'};
const baseKey=id=>id.includes('|k')?'BASE|trend|k'+id.match(/k([\d.]+)/)[1]:'BASE|rev|sl'+id.match(/sl([\d.]+)\|r(\d)/).slice(1).join('|r');
const blurbs={
 'rvolx35|sl2.5|r2':s=>`Buys a dip while ${s} is above its 200-day average and the Relative Volatility Index (a volatility version of RSI) drops below 35, aiming for a rebound worth 2x the risk. Daily chart, long only.`,
 'fractal-rsi|sl1.5|r2':s=>`Buys when a Williams down-fractal (a confirmed 5-bar swing low) appears while RSI is below 45 and ${s} is above its 200-day average, aiming for a rebound worth 2x the risk. Daily chart, long only.`,
 'cmo-50|sl1.5|r1':s=>`Buys when the Chande Momentum Oscillator falls below -50 while ${s} is above its 200-day average, aiming for a rebound worth 1x the risk. Daily chart, long only.`,
 'bbpb0.1|sl2.5|r2':s=>`Buys when Bollinger %B drops below 0.1 (price near or under the lower band) while ${s} is above its 200-day average, aiming for a rebound worth 2x the risk. Daily chart, long only.`,
 'supertrend|ma200|k4':s=>`Buys when SuperTrend (10, 3) flips bullish while ${s} is above its 200-day average, then trails a stop 4 times its typical daily range behind the best price. Daily chart, long only.`,
 'dmi-adx|ma200|k2.5':s=>`Buys when +DI crosses above -DI with ADX above 20 while ${s} is above its 200-day average, then trails a stop 2.5 times its typical daily range behind the best price. Daily chart, long only.`,
 'kst|ma200|k4':s=>`Buys when Know Sure Thing crosses above its signal line while ${s} is above its 200-day average, then trails a stop 4 times its typical daily range behind the best price. Daily chart, long only.`,
 'tsi|ma200|k4':s=>`Buys when the True Strength Index crosses above its signal line while ${s} is above its 200-day average, then trails a stop 4 times its typical daily range behind the best price. Daily chart, long only.`,
 'alligator|ma200|k2.5':s=>`Buys when Williams' Alligator turns bullish (lips over teeth over jaw) while ${s} is above its 200-day average, then trails a stop 2.5 times its typical daily range behind the best price. Daily chart, long only.`};
const pooled=(id,k)=>{const b=R2[baseKey(id)],a=R2[id];const f=(o)=>{const x=Object.values(o).filter(v=>v[k].n>=5);const n=x.reduce((s,v)=>s+v[k].n,0);return {n,e:x.reduce((s,v)=>s+v[k].exp*v[k].n,0)/n}};return [f(a),f(b)];};
const T=[];let kept=0;
for(const o of out){
  if(o.stock)continue;
  const n=o.A.n,pk=PICK[o.id];
  if(n<25||o.S.exp<=0||o.T.exp<=0||o.A2.exp<=0||o.A.exp-o.B.exp<0.05||o.T.n<8||o.S.n<8)continue;
  if(pk.kind==='trend'&&o.T.exp<0.1)continue;
  const sym=o.sym,sp=o.spec,[pa,pb]=per(sym);
  const [pS,bS]=pooled(o.id,'S'),[pT,bT]=pooled(o.id,'T');
  const sk=ST[o.id+'|S'],tk=ST[o.id+'|T'];
  const bk=baseKey(o.id);const bsk=ST[bk+'|S'],btk=ST[bk+'|T'];
  let basis=`Tested on real ${sym} daily prices, after costs. Design period ${pa}: ${o.S.n} trades, ${R(o.S.exp)} average. Unseen period ${pb}: ${o.T.n} trades, ${R(o.T.exp)}. With costs doubled the whole history averaged ${R(o.A2.exp)}. Simply buying every time price is above its 200-day average, with the same exits, averaged ${R(o.B.exp)}. 1R = the amount risked per trade. `;
  basis+=`Rule-level check: this rule was first screened on the early years of six markets (average ${R(pS.e)} over ${pS.n} trades against ${R(bS.e)} for the baseline). Its later years were ${R(pT.e)} against ${R(bT.e)}, but the shortlist was then narrowed using those later years and the stocks, so they are not fully unseen any more. `;
  basis+=`Third dataset, about 490 US stocks, 2013 to Feb 2018: ${R(sk.exp)} (${sk.n} trades) in 2013–2015 and ${R(tk.exp)} (${tk.n} trades) in 2016–Feb 2018, against ${R(bsk.exp)} and ${R(btk.exp)} for the baseline. `;
  if(pk.beats)basis+=`Verdict: it beat the baseline in every window checked, by a modest margin. `;
  else basis+=`Verdict: on stocks it did NOT beat the baseline, only matched it, so treat it as a different way to enter the same trend, not an improvement. `;
  basis+=`This ${sym} version was kept because it was profitable in both periods on its own, so the ${sym}-level figures are chosen after the fact and look better than they deserve; trade counts are modest (${o.A.n} in total). Long trades on the daily chart only; other timeframes and short versions were not validated. The distant profit target is deliberately out of reach on trend rules: the trailing stop does the exiting. Past results do not promise future ones.`;
  if(sym==='BTC/USD')basis+=` Bitcoin's 2013–2019 run was unusually strong; expect less.`;
  const trail=pk.kind==='trend';
  T.push({name:sym+' '+pk.nm,symbol:sym,timeframe:'1D',direction:'long',entryConditions:sp.entryConditions.map(x=>({indicator:x.indicator,...(x.language?{language:x.language}:{}),operator:x.operator,value:x.value})),takeProfit:sp.takeProfit,stopLoss:sp.stopLoss,positionSizePct:2,trailingStop:trail,trailingStopPct:trail?sp.stopLoss:0,blurb:blurbs[o.id](sym),basis,family:'Real-data tested'});kept++;
}
const src=`/* ---- Real-data tested set, part 2 (indicator variety) ----
   Added alongside (never replacing) the library and the first tested set above. Same method: rules chosen on early
   years, reported on later unseen years, then a third dataset of US stocks, with the app's own costs and a plain
   "above the 200-day average" baseline for comparison. Each card says whether it beat or only matched that baseline. */
const TESTED_TEMPLATES_2 = ${JSON.stringify(T,null,1).replace(/\n\s*/g,' ').replace(/\},\s*\{ "name"/g,'},\n  { "name"')};
(function addTestedTemplates2() {
  const seen = new Set(TEMPLATES.map(t => t.name));
  const add = TESTED_TEMPLATES_2.filter(t => SYMBOLS.includes(t.symbol) && !seen.has(t.name));
  TEMPLATES.unshift(...add);
})();
`;
fs.writeFileSync('tested_block2.js',src);console.log(kept,'templates');console.log(T.map(t=>t.name+'  sl'+t.stopLoss+' tp'+t.takeProfit).join('\n'));
