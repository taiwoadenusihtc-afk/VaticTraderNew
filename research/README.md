# How the "Real-data tested" strategies were found

Scripts here reproduce the research behind the 21 templates in the "Real-data tested" group (v12.5). They drive the app's own backtest code (`simulateStrategyTrades`, `buildIndicatorCache`, `backtestCosts`) in headless Chromium through Playwright, so a rule is judged by exactly the engine and cost model users get.

Data (not included; all public):
- Oanda 1-minute history 2005 to May 2020 for EUR/USD, GBP/USD, XAU/USD, SPX500 and NAS100, from github.com/FutureSharks/financial-data (resampled to daily by `resample.py`, `prep.py`).
- Bitstamp BTC/USD 1-minute history 2012 to Jan 2025 (resampled to daily).
- Daily prices of about 490 US stocks, 2013 to Feb 2018 (the "all five years" S&P 500 set on GitHub), and adjusted closes of 10 large US stocks 1990 to 2018 (PyPortfolioOpt `stock_prices.csv`).

Method:
1. 148 candidate rules in 5 families (`cands.js`) with stops sized in multiples of each market's typical daily range. Searched only on the early window (`win.js`): 2005-2012 for Oanda markets, 2013-2019 for BTC. `exp1.js` then `rank.js`.
2. Only rules that were positive on at least all-but-one market in the search window went forward (`exp2.js`) to the later, unseen window: 2013-May 2020, and 2020-Jan 2025 for BTC.
3. Third dataset, never used to choose anything: ~490 US stocks (`exp3.js`) and a 1992-2012 check (`exp4.js`).
4. Per-market table with costs doubled (`exp5.js`) and a comparison against "price above the 200-day average, same exits" (`exp6.js`).
5. 4-hour versions (`exp7.js`): did not hold up, not shipped. Short versions failed the search window, not shipped.
6. `gen.js` and `mkblock.js` write the template block that was pasted into `public/index.html`; `verify.js` runs each shipped template through the app's `runBacktest`.

Limits worth remembering: the later window also helped decide which market and rule pairs shipped, so it is "screened", not untouched; the stock results come from one bull market; trade counts per market are 30 to 70 over 15 years; the 1990s stock check uses closing prices only. Past results do not guarantee future ones.
