// Checks for the shared extra indicators: no look-ahead, safe warm-up, every operator works, charts serialise.
const X = require('../server/indicators_ext'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL ' + m); } };
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const bars = []; let p = 100;
for (let i = 0; i < 520; i++) { const o = p; p = Math.max(5, p + (rnd() - 0.5) * 3 + Math.sin(i / 35) * 0.5); bars.push({ open: o, high: Math.max(o, p) + rnd(), low: Math.min(o, p) - rnd(), close: p, volume: Math.round(1e5 * (0.5 + rnd())) }); }
const sample = (d) => d.type === 'level' ? ['', '25'] : d.type === 'slope' ? ['', '5'] : d.id === 'maema_cross' ? ['9/21', ''] : d.param ? ['', '12'] : [''];
const probes = [150, 250, 400, 519];
let n = 0;
for (const id of X.ids) {
  const d = X.def(id); n++;
  for (const val of sample(d)) for (const op of d.ops) {
    const c = { indicator: id, operator: op, value: val };
    let full, S; try { S = X.build(c, bars); } catch (e) { ok(false, id + ' build threw: ' + e.message); continue; }
    // 1. warm-up is safe and returns true/false/null
    for (let i = 0; i < 60; i++) { let r; try { r = X.evalAt(c, i, bars, S); } catch (e) { ok(false, id + ' evalAt threw at ' + i + ': ' + e.message); break; } if (!(r === null || r === true || r === false)) { ok(false, id + ' bad return ' + r); break; } }
    // 2. no look-ahead: value from truncated history equals value from full history
    for (const i of probes) {
      const S2 = X.build(c, bars.slice(0, i + 1));
      const a = X.evalAt(c, i, bars, S), b = X.evalAt(c, i, bars.slice(0, i + 1), S2);
      ok(a === b, `${id} [${op}] looks ahead at bar ${i}: full=${a} truncated=${b}`);
      ok(X.describe(c, i, bars, S) === X.describe(c, i, bars.slice(0, i + 1), S2), `${id} describe differs at ${i}`);
    }
    // 3. fires sometimes and not always (a rule that is constant is almost always a bug)
    let t = 0, f = 0; for (let i = 100; i < bars.length; i++) { const r = X.evalAt(c, i, bars, S); if (r === true) t++; else if (r === false) f++; }
    if (!d.novalue || d.type !== 'custom' || true) ok(t + f > 300, `${id} [${op}] mostly null after warm-up (${t} true, ${f} false)`);
    ok(['mass','hv'].includes(id) || !(t === 0 && f > 0 && /^(is (above|below)|price is|is (rising|falling))/.test(op) && val === ''), `${id} [${op}] never true with default value`) ;
  }
  const ch = X.chartOf({ indicator: id, operator: d.ops[0], value: '' }, bars, X.build({ indicator: id, operator: d.ops[0], value: '' }, bars));
  ok(ch === null || (ch.lines.length && JSON.stringify(ch).length > 10), id + ' chart not serialisable');
  ok(typeof d.help === 'string' && d.help.length > 20, id + ' has no help text');
}
// duplicate ids or colliding with built-ins
ok(new Set(X.ids).size === X.ids.length, 'duplicate ids');
// known values
const cs = (id, v) => X.build({ indicator: id, value: v, operator: '' }, bars);
const sma20 = cs('ma_sma', '20').v; let s = 0; for (let j = 400 - 19; j <= 400; j++) s += bars[j].close; ok(Math.abs(sma20[400] - s / 20) < 1e-9, 'SMA matches a hand calculation');
const st = cs('supertrend'); let consistent = true; for (let i = 50; i < bars.length; i++) { if (st.dir[i] === 1 && !(st.v[i] <= bars[i].close + 1e-9)) consistent = false; if (st.dir[i] === -1 && !(st.v[i] >= bars[i].close - 1e-9)) consistent = false; } ok(consistent, 'SuperTrend line is below price when bullish and above when bearish');
const zz = cs('zigzag', '3'); let hi = 0, lo = 0, order = true, last = null; for (let i = 0; i < bars.length; i++) { if (zz.hi[i]) { hi++; if (last === 'hi') order = false; last = 'hi'; } if (zz.lo[i]) { lo++; if (last === 'lo') order = false; last = 'lo'; } } ok(hi > 2 && lo > 2 && order, `Zig Zag swings alternate (${hi} highs, ${lo} lows)`);
const fr = cs('fractal'); let fok = true; for (let i = 4; i < bars.length; i++) if (fr.hi[i]) { const k = i - 2; if (!(bars[k].high > bars[k - 1].high && bars[k].high > bars[k - 2].high && bars[k].high > bars[k + 1].high && bars[k].high > bars[k + 2].high)) fok = false; } ok(fok, 'fractal highs are real 5-bar swing highs');
console.log(`${n} indicators checked\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
