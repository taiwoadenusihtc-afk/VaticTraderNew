// candidate families. u = median ATR% per bar for that instrument/timeframe.
const eq = (v) => ({ indicator: 'custom_equation', language: 'native', operator: '', value: v, logic: 'AND' });
const st = (ind, op, val) => ({ indicator: ind, operator: op, value: String(val), logic: 'AND' });
const r2 = (x) => Math.round(x * 100) / 100;
const out = [];
function add(id, fam, dir, conds, slMult, tpMult, trailMult) { out.push({ id, fam, dir, conds, slMult, tpMult, trailMult }); }
// F1 trend breakout with trailing stop
for (const N of [20, 55, 100]) for (const ma of [100, 200]) for (const k of [2.5, 4]) for (const adx of [0, 20]) {
  const L = [st('breakout', 'breaks above N-bar high', N), eq(`CLOSE > SMA(${ma})`)]; if (adx) L.push(st('adx', 'is above', adx));
  add(`F1L|N${N}|ma${ma}|k${k}|adx${adx}`, 'F1', 'long', L, k, 40, k);
  const S = [st('breakout', 'breaks below N-bar low', N), eq(`CLOSE < SMA(${ma})`)]; if (adx) S.push(st('adx', 'is above', adx));
  add(`F1S|N${N}|ma${ma}|k${k}|adx${adx}`, 'F1S', 'short', S, k, 40, k);
}
// F2 pullback in trend (RSI)
for (const ma of [100, 200]) for (const th of [30, 35, 40, 45]) for (const a of [1.5, 2.5]) for (const r of [1, 2]) {
  add(`F2L|ma${ma}|rsi${th}|sl${a}|r${r}`, 'F2', 'long', [eq(`CLOSE > SMA(${ma}) AND RSI(14) < ${th}`)], a, a * r, 0);
  add(`F2S|ma${ma}|rsi${100 - th}|sl${a}|r${r}`, 'F2S', 'short', [eq(`CLOSE < SMA(${ma}) AND RSI(14) > ${100 - th}`)], a, a * r, 0);
}
// F3 Bollinger reversion with trend
for (const ma of [100, 200]) for (const a of [1.5, 2.5]) for (const r of [1, 2]) {
  add(`F3L|ma${ma}|sl${a}|r${r}`, 'F3', 'long', [eq(`CLOSE > SMA(${ma}) AND CLOSE < BB_LOWER(20)`)], a, a * r, 0);
  add(`F3S|ma${ma}|sl${a}|r${r}`, 'F3S', 'short', [eq(`CLOSE < SMA(${ma}) AND CLOSE > BB_UPPER(20)`)], a, a * r, 0);
}
// F4 EMA cross in trend with trailing stop
for (const [f, s] of [[10, 30], [20, 50], [50, 100]]) for (const k of [2.5, 4]) {
  add(`F4L|${f}/${s}|k${k}`, 'F4', 'long', [st('ema_cross', 'fast crosses above slow', f + '/' + s), eq('CLOSE > SMA(200)')], k, 40, k);
  add(`F4S|${f}/${s}|k${k}`, 'F4S', 'short', [st('ema_cross', 'fast crosses below slow', f + '/' + s), eq('CLOSE < SMA(200)')], k, 40, k);
}
// F5 pullback to the 20 EMA in an up-trend (price dips under EMA20 while above EMA50 > SMA200)
for (const a of [1.5, 2.5]) for (const r of [1, 2]) {
  add(`F5L|sl${a}|r${r}`, 'F5', 'long', [eq('CLOSE < EMA(20) AND CLOSE > EMA(50) AND EMA(50) > SMA(200) AND RSI(14) < 50')], a, a * r, 0);
  add(`F5S|sl${a}|r${r}`, 'F5S', 'short', [eq('CLOSE > EMA(20) AND CLOSE < EMA(50) AND EMA(50) < SMA(200) AND RSI(14) > 50')], a, a * r, 0);
}
exports.list = out;
exports.spec = function (c, sym, tf, u) {
  const sl = r2(Math.max(0.05, c.slMult * u)), tp = r2(Math.max(0.05, c.tpMult * u));
  return { symbol: sym, timeframe: tf, direction: c.dir, entryConditions: c.conds.map(x => ({ ...x })), takeProfit: tp, stopLoss: sl, positionSizePct: 1, trailingStop: c.trailMult > 0, trailingStopPct: c.trailMult > 0 ? sl : 0 };
};
