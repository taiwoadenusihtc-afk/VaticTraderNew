const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/claude/w/stage/public/index.html');await p.waitForTimeout(1500);
const names=await p.evaluate(()=>TEMPLATES.filter(t=>t.family==='Real-data tested').map(t=>[t.name,t.symbol]));console.log('tested templates present:',names.length,'total templates',await p.evaluate(()=>TEMPLATES.length));
const dir='/home/claude/data/app/';const rows=[];
for(const [nm,sym] of names){const f=dir+(sym.startsWith('A')||/^[A-Z]{2,5}$/.test(sym)&&!['US500','NAS100'].includes(sym)?'stk_'+sym:sym.replace('/','_'))+'__1d.json';
 const fp=fs.existsSync(dir+'stk_'+sym+'__1d.json')?dir+'stk_'+sym+'__1d.json':dir+sym.replace('/','_')+'__1d.json';
 const data=JSON.parse(fs.readFileSync(fp));
 const r=await p.evaluate(({nm,sym,data})=>{const t=TEMPLATES.find(x=>x.name===nm);State.realBars[realBarsKey(sym,'1D')]={bars:data,source:'test',at:Date.now(),from:data[0].t,to:data[data.length-1].t};
  const s={name:t.name,symbol:t.symbol,timeframe:t.timeframe,direction:t.direction,entryConditions:t.entryConditions.map(c=>({...c})),takeProfit:t.takeProfit,stopLoss:t.stopLoss,positionSizePct:t.positionSizePct,trailingStop:t.trailingStop,trailingStopPct:t.trailingStopPct};
  const bt=runBacktest(s);return {noData:bt.noData,trades:bt.trades,win:bt.winRate,ret:bt.totalReturn,dd:bt.maxDrawdown,from:new Date(data[0].t).getUTCFullYear(),to:new Date(data[data.length-1].t).getUTCFullYear(),warn:(bt.warnings||[]).map(w=>w.level).join(',')};},{nm,sym,data});
 rows.push({nm,...r});console.log(nm.padEnd(34),r.noData?'NODATA':`trades ${r.trades} win ${r.win}% return ${r.ret}% maxDD ${r.dd}% (${r.from}-${r.to}) ${r.warn}`);}
console.log('page errors:',errs.length,errs.slice(0,3));fs.writeFileSync('/home/claude/w/research/verify.json',JSON.stringify(rows));await b.close();})();
