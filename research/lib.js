const { chromium } = require('playwright');
const fs = require('fs');
const D = '/home/claude/data/app/';
exports.open = async function () {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage();
  await p.goto('file:///home/claude/w/stage/public/index.html');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.DATA = {};
    window.ATRU = function (bars) { const a = []; for (let i = 15; i < bars.length; i++) { let s = 0; for (let k = i - 13; k <= i; k++) { const b = bars[k], pc = bars[k - 1].close; s += Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc)); } a.push(s / 14 / bars[i].close * 100); } a.sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
    // run one spec on a time window; returns per-trade R multiples (after the engine's own costs)
    window.EV = function (sym, tf, tFrom, tTo, spec) {
      const all = DATA[sym + '|' + tf]; if (!all) return null;
      let a = 0, b = all.length; // binary-free linear scan is fine
      let i0 = all.findIndex(x => x.t >= tFrom); if (i0 < 0) return { n: 0, R: [] };
      let i1 = all.findIndex(x => x.t > tTo); if (i1 < 0) i1 = all.length;
      const start = Math.max(0, i0 - 320), bars = all.slice(start, i1);
      if (bars.length < 400) return { n: 0, R: [] };
      const s = JSON.parse(JSON.stringify(spec)); s.entryConditions.forEach(c => delete c._exprCache);
      const cache = buildIndicatorCache(bars, s.entryConditions);
      const cc = backtestCosts(sym), cost = 2 * (cc.feePct + cc.slipPct) / 100 * (window.COSTX || 1);
      const r = simulateStrategyTrades(s, bars, cache, seededRandom('x'), cost);
      const sl = (s.stopLoss || 1) / 100, off = i0 - start, R = [], T = [];
      for (const t of r.trades) { if (t.entryBar < off) continue; const mv = (t.side === 'long' ? (t.exitPrice - t.entryPrice) / t.entryPrice : (t.entryPrice - t.exitPrice) / t.entryPrice) - cost; R.push(Math.max(-1, mv / sl)); T.push(bars[t.entryBar].t); }
      return { n: R.length, R, T, bars: bars.length - off };
    };
  });
  return { b, p };
};
exports.load = async function (p, sym, tf) {
  const f = D + sym.replace('/', '_') + '__' + tf + '.json';
  if (!fs.existsSync(f)) return false;
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  await p.evaluate(({ k, data }) => { DATA[k] = data; DATA[k + '#u'] = ATRU(data); }, { k: sym + '|' + tf, data });
  return true;
};
exports.stats = function (Rs) {
  const n = Rs.length; if (!n) return { n: 0, exp: 0, pf: 0, win: 0, sum: 0, dd: 0 };
  let g = 0, l = 0, w = 0, cum = 0, pk = 0, dd = 0;
  for (const r of Rs) { if (r > 0) { g += r; w++; } else l -= r; cum += r; pk = Math.max(pk, cum); dd = Math.max(dd, pk - cum); }
  return { n, exp: cum / n, pf: l ? g / l : 99, win: w / n, sum: cum, dd };
};
