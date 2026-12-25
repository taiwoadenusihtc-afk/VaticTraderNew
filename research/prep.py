import pandas as pd, glob, os, json
out='/home/claude/data/app/'
def save(sym,tf,o):
    o=o.dropna(subset=['close'])
    arr=[{'t':int(t.value//10**6),'open':float(r.open),'high':float(r.high),'low':float(r.low),'close':float(r.close),'volume':float(r.volume)} for t,r in o.iterrows()]
    json.dump(arr,open(out+sym.replace('/','_')+'__'+tf+'.json','w')); print(sym,tf,len(arr),o.index[0].date(),o.index[-1].date(),flush=True)
agg={'open':'first','high':'max','low':'min','close':'last','volume':'sum'}
m={'EURUSD':'EUR/USD','GBPUSD':'GBP/USD','XAUUSD':'XAU/USD','SPX500':'US500','NAS100':'NAS100'}
for k,s in m.items():
    for tf in ['1h','4h','1d']:
        a=json.load(open(f'/home/claude/data/bars/{k}_{tf}.json'))
        a=[{**x,'t':x['t']*1000} for x in a]
        json.dump(a,open(out+s.replace('/','_')+'__'+tf+'.json','w')); print(s,tf,len(a))
# BTC
df=pd.read_csv('/home/claude/data/btc1m.csv.gz'); print(df.columns.tolist())
tc=[c for c in df.columns if c.lower() in('timestamp','time','date')][0]
df[tc]=pd.to_datetime(df[tc],unit='s') if df[tc].dtype!='O' else pd.to_datetime(df[tc])
df=df.set_index(tc).rename(columns=str.lower)
df=df[['open','high','low','close','volume']]
for tf,rule in [('1h','1h'),('4h','4h'),('1d','1D')]:
    o=df.resample(rule).agg(agg).dropna(subset=['close']); o=o[o.volume>0]; save('BTC/USD',tf,o)
# SP500 stocks 
import zipfile
for f in sorted(glob.glob('/home/claude/data/sp5/individual_stocks_5yr/*.csv')):
    d=pd.read_csv(f,parse_dates=['date']).set_index('date'); sym=os.path.basename(f).split('_')[0]
    d=d[['open','high','low','close','volume']].dropna()
    arr=[{'t':int(t.value//10**6),'open':float(r.open),'high':float(r.high),'low':float(r.low),'close':float(r.close),'volume':float(r.volume)} for t,r in d.iterrows()]
    json.dump(arr,open(out+'stk_'+sym+'__1d.json','w'))
print('done')
