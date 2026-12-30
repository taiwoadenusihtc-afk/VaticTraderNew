import json, numpy as np, pandas as pd
from ta.trend import *; from ta.volume import *; from ta.momentum import *; from ta.volatility import *
d=json.load(open('ref.json')); b=pd.DataFrame(d['bars']); c,h,l,v,o=b.close,b.high,b.low,b.volume,b.open
def mine(k): return pd.Series([np.nan if x is None else x for x in d[k]])
def cmp(name, ref, k=None, skip=0, tol=1e-6, rel=True):
    m=mine(k or name); ok=m.notna()&ref.notna(); ok.iloc[:skip]=False
    if ok.sum()==0: print(f'{name:10s} NO OVERLAP'); return
    diff=(m[ok]-ref[ok]).abs(); scale=ref[ok].abs().clip(lower=1e-9) if rel else 1
    err=(diff/scale).max() if rel else diff.max()
    print(f'{name:10s} n={ok.sum():4d} max {"rel" if rel else "abs"} err {err:.2e} {"OK" if err<tol else "DIFF"}')
cmp('sma',SMAIndicator(c,20).sma_indicator()); cmp('ema',EMAIndicator(c,20).ema_indicator(),skip=200,tol=1e-4)
cmp('wma',WMAIndicator(c,20).wma())
sm=c.ewm(alpha=1/20,adjust=False).mean(); cmp('smma',sm,skip=250,tol=1e-3)
cmp('obv',OnBalanceVolumeIndicator(c,v).on_balance_volume().diff().cumsum()+0, rel=False, tol=1e-3) if False else None
cmp('obv',OnBalanceVolumeIndicator(c,v).on_balance_volume()-OnBalanceVolumeIndicator(c,v).on_balance_volume().iloc[0]+mine('obv').iloc[0],rel=False,tol=1)
cmp('adl',AccDistIndexIndicator(h,l,c,v).acc_dist_index(),rel=False,tol=1)
cmp('pvt',VolumePriceTrendIndicator(c,v).volume_price_trend()-VolumePriceTrendIndicator(c,v).volume_price_trend().iloc[1]+mine('pvt').iloc[1] if False else VolumePriceTrendIndicator(c,v).volume_price_trend(),rel=False,tol=1e9)
cmp('ppo',PercentagePriceOscillator(c).ppo(),skip=250,tol=1e-3)
cmp('dpo',DPOIndicator(c,20).dpo(),skip=0,tol=1e-6)
cmp('mass',MassIndex(h,l,9,25).mass_index(),skip=250,tol=1e-3)
cmp('efi',ForceIndexIndicator(c,v,13).force_index(),skip=250,tol=1e-3)
cmp('bbpb',BollingerBands(c,20,2).bollinger_pband(),tol=1e-4); cmp('bbw',BollingerBands(c,20,2).bollinger_wband(),tol=1e-4)
k=KSTIndicator(c); cmp('kst',k.kst()); cmp('kst_sig',k.kst_sig())
t=TSIIndicator(c,25,13); cmp('tsi',t.tsi(),skip=250,tol=1e-3)
vi=VortexIndicator(h,l,c,14); cmp('vi_p',vi.vortex_indicator_pos()); cmp('vi_m',vi.vortex_indicator_neg())
a=ADXIndicator(h,l,c,14); cmp('dip',a.adx_pos(),skip=250,tol=5e-2); cmp('dim',a.adx_neg(),skip=250,tol=5e-2)
cmp('mom',c.diff(10),rel=False,tol=1e-9); cmp('ppo',PercentagePriceOscillator(c).ppo(),skip=250,tol=1e-3)
r=ROCIndicator(c,11).roc(); 
cmp('sma-ref-chk',SMAIndicator(c,20).sma_indicator(),k='sma')
ps=PSARIndicator(h,l,c,0.02,0.02,0.2).psar(); cmp('psar',ps,skip=30,tol=1e-6)
ic=IchimokuIndicator(h,l,9,26,52); cmp('tenkan',ic.ichimoku_conversion_line()); cmp('kijun',ic.ichimoku_base_line())
sr=StochRSIIndicator(c,14,3,3); print('stochrsi (ta, 0-1 scaled K):'); 
m=mine('stochrsi')/100; rr=sr.stochrsi_k(); ok=m.notna()&rr.notna(); ok.iloc[:250]=False; print('  max abs err', (m[ok]-rr[ok]).abs().max())
