const E=require('../../server/indicators_ext');const fs=require('fs');
const {cases,cuts}=JSON.parse(fs.readFileSync('cases.json'));const L=fs.readFileSync('bars.txt','utf8').trim().split('\n');const nb=+L[0];
const bars=L.slice(1).map(l=>{const [o,h,lo,c,v]=l.split(' ').map(Number);return {open:o,high:h,low:lo,close:c,volume:v}});
const out=fs.readFileSync('out.txt','utf8').trim().split('\n');
let tot=0,bad=0,trues=0;const perId={};
cases.forEach((c,ci)=>{const row=out[ci].split(' ').slice(3).map(Number);
 cuts.forEach((k,j)=>{const bs=bars.slice(0,k);const S=E.build(c,bs);const r=E.evalAt(c,k-1,bs,S);const js=r===null?-1:(r?1:0);tot++;if(js===1)trues++;
  if(js!==row[j]){bad++;perId[c.indicator+'|'+c.operator]=(perId[c.indicator+'|'+c.operator]||0)+1;if(bad<=8)console.log('MISMATCH',c.indicator,c.operator,c.value,'k',k,'js',js,'mql',row[j]);}});});
console.log('compared',tot,'mismatches',bad,'true results',trues);console.log(perId);
