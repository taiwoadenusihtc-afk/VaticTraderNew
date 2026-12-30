// batch 2: candidate rules built from the extra indicators. Long only, daily. Same exit logic as cands.js (ATR-multiple stops).
const C1 = require('./cands');
const eq = (v) => ({ indicator: 'custom_equation', language: 'native', operator: '', value: v, logic: 'AND' });
const st = (ind, op, val) => ({ indicator: ind, operator: op, value: String(val === undefined ? '' : val), logic: 'AND' });
const out = []; const add = (id, fam, conds, sl, tp, trail) => out.push({ id, fam, dir: 'long', conds, slMult: sl, tpMult: tp, trailMult: trail });
const MA = eq('CLOSE > SMA(200)');
// ---- trend entries with a trailing stop ----
const trend = (id, fam, base, filt) => { for (const k of [2.5, 4]) add(`${id}|${filt ? 'ma200' : 'any'}|k${k}`, fam, filt ? [...base, MA] : base, k, 40, k); };
for (const f of [0, 1]) {
  trend('supertrend', 'T-supertrend', [st('supertrend', 'flips bullish')], f);
  trend('psar', 'T-psar', [st('psar', 'flips bullish')], f);
  trend('ichi-tk', 'T-ichimoku', [st('ichimoku', 'Tenkan crosses above Kijun'), st('ichimoku', 'price is above the cloud')], f);
  trend('cks', 'T-cks', [st('cks', 'price crosses above the short stop')], f);
  trend('alligator', 'T-alligator', [st('alligator', 'turns bullish')], f);
  trend('vortex', 'T-vortex', [st('vortex', 'VI+ crosses above VI-')], f);
  trend('dmi-adx', 'T-dmi', [st('dmi', '+DI crosses above -DI'), st('adx', 'is above', 20)], f);
  trend('kst', 'T-kst', [st('kst', 'crosses above signal')], f);
  trend('tsi', 'T-tsi', [st('tsi', 'crosses above signal')], f);
  trend('smi', 'T-smi', [st('smi', 'crosses above signal')], f);
  trend('rvgi', 'T-rvgi', [st('rvgi', 'crosses above signal')], f);
  for (const n of [20, 50, 100]) trend(`hull${n}`, 'T-hull', [st('ma_hull', 'price crosses above', n)], f);
  for (const n of [21, 50]) trend(`alma${n}`, 'T-alma', [st('ma_alma', 'price crosses above', n)], f);
  for (const n of [25, 50]) trend(`lsma${n}`, 'T-lsma', [st('ma_lsma', 'price crosses above', n)], f);
  for (const n of [30, 60]) trend(`tema${n}`, 'T-tema', [st('ma_tema', 'price crosses above', n)], f);
  for (const n of [20, 40]) trend(`mcg${n}`, 'T-mcginley', [st('ma_mcginley', 'price crosses above', n)], f);
  trend('machan', 'T-machannel', [st('machannel', 'price breaks upper channel')], f);
  trend('env5', 'T-envelope', [st('envelope', 'price breaks upper band', 5)], f);
  trend('squeeze', 'T-squeeze', [st('bbw', 'is below', 6), st('breakout', 'breaks above N-bar high', 20)], f);
  trend('chop-st', 'T-chop', [st('supertrend', 'is bullish'), st('chop', 'is below', 45), st('ma_ema', 'price crosses above', 20)], f);
}
// ---- dip / reversion entries (trend filter always on), fixed stop and target ----
const rev = (id, fam, base) => { for (const a of [1.5, 2.5]) for (const r of [1, 2]) add(`${id}|sl${a}|r${r}`, fam, [...base, MA], a, a * r, 0); };
for (const v of [10, 20]) rev(`stochrsi${v}`, 'R-stochrsi', [st('stochrsi', 'is below', v)]);
for (const v of [10, 20]) rev(`crsi${v}`, 'R-crsi', [st('crsi', 'is below', v)]);
for (const v of [-50, -70]) rev(`cmo${v}`, 'R-cmo', [st('cmo', 'is below', v)]);
for (const v of [0, 0.1]) rev(`bbpb${v}`, 'R-bbpb', [st('bbpb', 'is below', v)]);
rev('fisher', 'R-fisher', [st('fisher_x', 'crosses above trigger'), st('fisher', 'is below', -1)]);
for (const v of [3, 5]) rev(`zigzag${v}`, 'R-zigzag', [st('zigzag', 'swing low confirmed', v)]);
rev('fractal-rsi', 'R-fractal', [st('fractal', 'swing low confirmed (down fractal)'), eq('RSI(14) < 45')]);
for (const v of [-1.5, -3]) rev(`ppo${v}`, 'R-ppo', [st('ppo', 'is below', v)]);
for (const v of [25, 35]) rev(`rvolx${v}`, 'R-rvolx', [st('rvolx', 'is below', v)]);
rev('corr', 'R-corr', [st('corr', 'is below', -0.8)]);
for (const v of [5, 8]) rev(`env-lo${v}`, 'R-envelope', [st('envelope', 'price breaks lower band', v)]);
rev('machan-lo', 'R-machannel', [st('machannel', 'price breaks lower channel')]);
rev('bop', 'R-bop', [st('bop', 'is below', -0.3)]);
// baselines for each exit configuration
const base = [];
for (const k of [2.5, 4]) base.push({ id: `BASE|trend|k${k}`, fam: 'BASE', dir: 'long', conds: [MA], slMult: k, tpMult: 40, trailMult: k });
for (const a of [1.5, 2.5]) for (const r of [1, 2]) base.push({ id: `BASE|rev|sl${a}|r${r}`, fam: 'BASE', dir: 'long', conds: [MA], slMult: a, tpMult: a * r, trailMult: 0 });
exports.list = out; exports.base = base; exports.spec = C1.spec;
