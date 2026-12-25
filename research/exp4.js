// long-history check on 10 US stocks 1990-2018 (adjusted close only: stops are tested on closes, so treat as indicative)
const L=require('./lib'),C=require('./cands');const fs=require('fs');
const ids=['F1L|N55|ma200|k2.5|adx20','F1L|N100|ma200|k2.5|adx0','F4L|20/50|k2.5','F2L|ma200|rsi35|sl2.5|r1','F2L|ma200|rsi45|sl2.5|r2','F2L|ma200|rsi40|sl2.5|r1','F3L|ma100|sl2.5|r1'];
const base=[{id:'BASE|trend|sl2.5|r1',conds:[{indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'}],dir:'long',slMult:2.5,tpMult:2.5,trailMult:0},{id:'BASE|trend|sl2.5|r2',conds:[{indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'}],dir:'long',slMult:2.5,tpMult:5,trailMult:0},{id:'BASE|trend|trail2.5',conds:[{indicator:'custom_equation',language:'native',operator:'',value:'CLOSE > SMA(200)',logic:'AND'}],dir:'long',slMult:2.5,tpMult:40,trailMult:2.5}];
const cl=ids.map(i=>C.list.find(x=>x.id===i)).concat(base);
const lines=fs.readFileSync('/home/claude/data/pypfopt.csv','utf8').trim().split('\n');const hdr=lines[0].split(',');
const names=['AAPL','GE','AMD','WMT','BAC','BBY','XOM','PFE','JPM','T'];
(async()=>{const {b,p}=await L.open();const U=Date.UTC;
const W=[['1992-2000',U(1992,0,1),U(2000,11,31)],['2001-2007',U(2001,0,1),U(2007,11,31)],['2008-2012',U(2008,0,1),U(2012,11,31)],['2013-2018',U(2013,0,1),U(2018,3,11)]];
const res={};
for(const nm of names){const ci=hdr.indexOf(nm);const bars=[];for(let i=1;i<lines.length;i++){const f=lines[i].split(',');const v=parseFloat(f[ci]);if(!(v>0))continue;const t=Date.parse(f[0]);bars.push({t,open:v,high:v,low:v,close:v,volume:1});}
 const key=nm+'|1d';await p.evaluate(({k,data})=>{DATA[k]=data;DATA[k+'#u']=ATRU(data);},{k:key,data:bars});const u=await p.evaluate(({k})=>DATA[k+'#u'],{k:key});
 for(const c of cl){const spec=C.spec(c,nm,'1D',u);for(const [wn,a,bb] of W){const r=await p.evaluate(({nm,a,b,spec})=>EV(nm,'1d',a,b,spec),{nm,a,b:bb,spec});const k=c.id+'|'+wn;(res[k]=res[k]||[]).push(r.R);}}}
const rows={};for(const [k,arr] of Object.entries(res)){const [id,wn]=[k.slice(0,k.lastIndexOf('|')),k.slice(k.lastIndexOf('|')+1)];const all=[].concat(...arr);const s=L.stats(all);(rows[id]=rows[id]||{})[wn]=`${s.n}/${s.exp.toFixed(2)}/pf${s.pf.toFixed(2)}`;}
for(const [id,v] of Object.entries(rows))console.log(id.padEnd(30),W.map(w=>w[0]+' '+v[w[0]]).join('  '));await b.close();})();
