const X=require('../../server/indicators_ext'); let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const bars=[];let p=100;for(let i=0;i<700;i++){const o=p;const ch=(rnd()-0.5)*3+Math.sin(i/40)*0.4;p=Math.max(5,p+ch);const hi=Math.max(o,p)+rnd()*1.2,lo=Math.min(o,p)-rnd()*1.2;bars.push({open:o,high:hi,low:lo,close:p,volume:Math.round(1e5*(0.6+rnd()))});}
const out={bars};
const get=(id,val,key)=>{const c={indicator:id,value:val||'',operator:X.def(id).ops[0]};const S=X.build(c,bars);return S[key||'v'];};
for(const [n,id,v] of [['sma','ma_sma','20'],['ema','ma_ema','20'],['wma','ma_wma','20'],['smma','ma_smma','20'],['hull','ma_hull','20'],['dema','ma_dema','20'],['tema','ma_tema','20'],['alma','ma_alma','9'],['lsma','ma_lsma','25'],['vwma','ma_vwma','20'],['obv','obv'],['adl','adl'],['pvt','pvt'],['ppo','ppo'],['dpo','dpo'],['mass','mass'],['efi','efi'],['stochrsi','stochrsi'],['bbpb','bbpb'],['bbw','bbw'],['mom','mom'],['cmo','cmo'],['coppock','coppock'],['chop','chop'],['rvolx','rvolx']]) out[n]=get(id,v);
for(const [n,id,k] of [['kst','kst','a'],['kst_sig','kst','b'],['tsi','tsi','a'],['tsi_sig','tsi','b'],['vi_p','vortex','a'],['vi_m','vortex','b'],['dip','dmi','a'],['dim','dmi','b']]) out[n]=get(id,'',k);
out.psar=get('psar'); const ic=X.build({indicator:'ichimoku',value:'',operator:''},bars); out.tenkan=ic.ten; out.kijun=ic.kij;
const st=X.build({indicator:'supertrend',value:'',operator:''},bars);out.st=st.v;out.stdir=st.dir;
require('fs').writeFileSync('ref.json',JSON.stringify(out));
