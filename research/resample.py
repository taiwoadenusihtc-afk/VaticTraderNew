import sys,glob,pandas as pd
root='/home/claude/data/fsd/pyfinancialdata/data/currencies/oanda/'
for inst,name in [('EUR_USD','EURUSD'),('GBP_USD','GBPUSD'),('XAU_USD','XAUUSD'),('SPX500_USD','SPX500'),('NAS100_USD','NAS100')]:
    fs=sorted(glob.glob(root+inst+'/*/*.csv'))
    df=pd.concat([pd.read_csv(f,usecols=['time','open','high','low','close','volume'],parse_dates=['time']) for f in fs]).set_index('time').sort_index()
    df=df[~df.index.duplicated()]
    for tf,rule in [('1h','1h'),('4h','4h'),('1d','1D')]:
        o=df.resample(rule).agg({'open':'first','high':'max','low':'min','close':'last','volume':'sum'}).dropna(subset=['close'])
        o=o[o.volume>0] if tf!='1d' else o
        o['t']=(o.index.astype('int64')//10**6) if o.index.dtype!='O' else 0
        o.reset_index(drop=True)[['t','open','high','low','close','volume']].to_json(f'/home/claude/data/bars/{name}_{tf}.json',orient='records')
        print(name,tf,len(o),o.index[0],o.index[-1],flush=True)
