/* VaticTrader extra indicators, shared by the app (backtest, Pine export, builder) and the server (live engine, charts).
   ONE source of truth: this file is inlined into public/index.html by tools/inline_ext.js. Edit it here, then re-run that script.
   Every indicator is computed only from bars up to and including the bar being tested (no look-ahead), and returns null while warming up.
   A rule is: build(bars, p) -> series object S, then test(op, value, i, bars, S) -> true | false | null (null = not enough data yet). */
(function (root) {
  'use strict';
  const N = null;
  const nul = (n) => new Array(n).fill(N);
  const num = (x) => (typeof x === 'number' && isFinite(x));

  // ---------- series helpers (all accept leading nulls) ----------
  function firstIdx(a) { for (let i = 0; i < a.length; i++) if (num(a[i])) return i; return -1; }
  function sma(a, n) {
    const o = nul(a.length); let s = 0, c = 0;
    for (let i = 0; i < a.length; i++) {
      if (!num(a[i])) { s = 0; c = 0; continue; }
      s += a[i]; c++;
      if (c > n) { s -= a[i - n]; c = n; }
      if (c === n) o[i] = s / n;
    }
    return o;
  }
  function ema(a, n) {
    const o = nul(a.length), k = 2 / (n + 1); let prev = N, run = 0, s = 0;
    for (let i = 0; i < a.length; i++) {
      if (!num(a[i])) { prev = N; run = 0; s = 0; continue; }
      if (prev === N) { run++; s += a[i]; if (run === n) { prev = s / n; o[i] = prev; } }
      else { prev = a[i] * k + prev * (1 - k); o[i] = prev; }
    }
    return o;
  }
  function rma(a, n) { // Wilder smoothing
    const o = nul(a.length); let prev = N, run = 0, s = 0;
    for (let i = 0; i < a.length; i++) {
      if (!num(a[i])) { prev = N; run = 0; s = 0; continue; }
      if (prev === N) { run++; s += a[i]; if (run === n) { prev = s / n; o[i] = prev; } }
      else { prev = (prev * (n - 1) + a[i]) / n; o[i] = prev; }
    }
    return o;
  }
  function wma(a, n) {
    const o = nul(a.length), den = n * (n + 1) / 2;
    for (let i = n - 1; i < a.length; i++) {
      let s = 0, ok = true;
      for (let j = 0; j < n; j++) { const v = a[i - n + 1 + j]; if (!num(v)) { ok = false; break; } s += v * (j + 1); }
      if (ok) o[i] = s / den;
    }
    return o;
  }
  function sumN(a, n) {
    const o = nul(a.length); let s = 0, c = 0;
    for (let i = 0; i < a.length; i++) {
      if (!num(a[i])) { s = 0; c = 0; continue; }
      s += a[i]; c++; if (c > n) { s -= a[i - n]; c = n; }
      if (c === n) o[i] = s;
    }
    return o;
  }
  function highest(a, n) { const o = nul(a.length); for (let i = n - 1; i < a.length; i++) { let m = -Infinity, ok = true; for (let j = i - n + 1; j <= i; j++) { if (!num(a[j])) { ok = false; break; } if (a[j] > m) m = a[j]; } if (ok) o[i] = m; } return o; }
  function lowest(a, n) { const o = nul(a.length); for (let i = n - 1; i < a.length; i++) { let m = Infinity, ok = true; for (let j = i - n + 1; j <= i; j++) { if (!num(a[j])) { ok = false; break; } if (a[j] < m) m = a[j]; } if (ok) o[i] = m; } return o; }
  function stdev(a, n) { // population stdev, like Pine's ta.stdev
    const o = nul(a.length);
    for (let i = n - 1; i < a.length; i++) {
      let s = 0, ok = true;
      for (let j = i - n + 1; j <= i; j++) { if (!num(a[j])) { ok = false; break; } s += a[j]; }
      if (!ok) continue;
      const m = s / n; let v = 0;
      for (let j = i - n + 1; j <= i; j++) v += (a[j] - m) * (a[j] - m);
      o[i] = Math.sqrt(v / n);
    }
    return o;
  }
  const map2 = (a, b, f) => a.map((x, i) => (num(x) && num(b[i])) ? f(x, b[i], i) : N);
  const closes = (bars) => bars.map(b => b.close);
  const hl2 = (bars) => bars.map(b => (b.high + b.low) / 2);
  function trueRange(bars) { return bars.map((b, i) => i === 0 ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - bars[i - 1].close), Math.abs(b.low - bars[i - 1].close))); }
  function rsiOf(a, n) {
    const up = nul(a.length), dn = nul(a.length);
    for (let i = 1; i < a.length; i++) { if (num(a[i]) && num(a[i - 1])) { const d = a[i] - a[i - 1]; up[i] = Math.max(d, 0); dn[i] = Math.max(-d, 0); } }
    const ru = rma(up, n), rd = rma(dn, n);
    return ru.map((u, i) => (u === N || rd[i] === N) ? N : (rd[i] === 0 ? 100 : (u === 0 ? 0 : 100 - 100 / (1 + u / rd[i]))));
  }
  function adlOf(bars) {
    let acc = 0;
    return bars.map(b => { const r = b.high - b.low; acc += r === 0 ? 0 : ((b.close - b.low) - (b.high - b.close)) / r * (b.volume || 0); return acc; });
  }

  // ---------- moving averages used as overlay lines ----------
  function almaOf(a, n, offset, sigma) {
    const o = nul(a.length), m = Math.floor(offset * (n - 1)), s = n / sigma, w = [];
    let norm = 0; for (let j = 0; j < n; j++) { const x = Math.exp(-((j - m) * (j - m)) / (2 * s * s)); w.push(x); norm += x; }
    for (let i = n - 1; i < a.length; i++) { let t = 0, ok = true; for (let j = 0; j < n; j++) { const v = a[i - n + 1 + j]; if (!num(v)) { ok = false; break; } t += v * w[j]; } if (ok) o[i] = t / norm; }
    return o;
  }
  function lsmaOf(a, n) {
    const o = nul(a.length); let sx = 0, sxx = 0; for (let x = 0; x < n; x++) { sx += x; sxx += x * x; }
    const den = n * sxx - sx * sx;
    for (let i = n - 1; i < a.length; i++) {
      let sy = 0, sxy = 0, ok = true;
      for (let x = 0; x < n; x++) { const v = a[i - n + 1 + x]; if (!num(v)) { ok = false; break; } sy += v; sxy += x * v; }
      if (!ok) continue;
      const slope = (n * sxy - sx * sy) / den, icpt = (sy - slope * sx) / n;
      o[i] = icpt + slope * (n - 1);
    }
    return o;
  }
  function hullOf(a, n) { const h = Math.max(1, Math.floor(n / 2)), r = Math.max(1, Math.round(Math.sqrt(n))); return wma(map2(wma(a, h), wma(a, n), (x, y) => 2 * x - y), r); }
  function demaOf(a, n) { const e1 = ema(a, n), e2 = ema(e1, n); return map2(e1, e2, (x, y) => 2 * x - y); }
  function temaOf(a, n) { const e1 = ema(a, n), e2 = ema(e1, n), e3 = ema(e2, n); return e1.map((x, i) => (num(x) && num(e2[i]) && num(e3[i])) ? 3 * x - 3 * e2[i] + e3[i] : N); }
  function mcginleyOf(a, n) {
    const o = nul(a.length), seed = ema(a, n); let prev = N;
    for (let i = 0; i < a.length; i++) {
      if (prev === N) { if (num(seed[i])) { prev = seed[i]; o[i] = prev; } continue; }
      prev = prev + (a[i] - prev) / (n * Math.pow(a[i] / prev, 4)); o[i] = prev;
    }
    return o;
  }
  function vwmaOf(bars, n) { const pv = bars.map(b => b.close * (b.volume || 0)), v = bars.map(b => b.volume || 0), a = sumN(pv, n), b = sumN(v, n); return map2(a, b, (x, y) => y === 0 ? N : x / y); }

  // ---------- registry ----------
  const DEFS = {};
  const ORDER = [];
  function add(def) { DEFS[def.id] = def; ORDER.push(def.id); }
  const parseVal = (v) => { const x = parseFloat(v); return isFinite(x) ? x : N; };
  const ABOVE = ['is above', 'is below'];

  // rule helpers
  function levelRule(op, v, i, S, def) { const x = S.v[i]; if (!num(x)) return null; const t = num(v) ? v : def; return op === 'is above' ? x > t : x < t; }
  function crossRule(ops, i, S) {
    const a = S.a, b = S.b; if (i < 1 || !num(a[i]) || !num(b[i]) || !num(a[i - 1]) || !num(b[i - 1])) return null;
    return null; // replaced per-call (see crossTest)
  }
  function crossTest(op, upOp, i, a, b) {
    if (i < 1 || !num(a[i]) || !num(b[i]) || !num(a[i - 1]) || !num(b[i - 1])) return null;
    return op === upOp ? (a[i - 1] <= b[i - 1] && a[i] > b[i]) : (a[i - 1] >= b[i - 1] && a[i] < b[i]);
  }
  function slopeTest(op, v, i, a) { const n = Math.max(1, Math.round(num(v) ? v : 10)); if (i < n || !num(a[i]) || !num(a[i - n])) return null; return op === 'is rising' ? a[i] > a[i - n] : a[i] < a[i - n]; }
  function overlayTest(op, i, bars, line) {
    const x = line[i]; if (!num(x)) return null; const c = bars[i].close;
    if (op === 'price is above') return c > x;
    if (op === 'price is below') return c < x;
    if (i < 1 || !num(line[i - 1])) return null;
    const pc = bars[i - 1].close;
    return op === 'price crosses above' ? (pc <= line[i - 1] && c > x) : (pc >= line[i - 1] && c < x);
  }
  const OVERLAY_OPS = ['price is above', 'price is below', 'price crosses above', 'price crosses below'];

  // level-type: one series, "is above / is below" a number
  function level(id, label, ph, unit, def, build, help, extra) {
    add(Object.assign({ id, label, ops: ABOVE, ph, unit, def, type: 'level', build, help, pane: label }, extra || {}));
  }
  // cross-type: two series
  function cross(id, label, upOp, dnOp, build, help, names, extra) {
    add(Object.assign({ id, label, ops: [upOp, dnOp], ph: '(no value needed)', unit: '', novalue: true, type: 'cross', build, help, names: names || ['Line', 'Signal'], pane: label }, extra || {}));
  }
  // slope-type: cumulative volume/price lines, "is rising / falling over N bars"
  function slope(id, label, build, help) {
    add({ id, label, ops: ['is rising', 'is falling'], ph: 'bars to compare, e.g. 10', unit: 'bars', def: 10, type: 'slope', build, help, pane: label });
  }
  // overlay moving average with a period
  function movavg(id, label, defP, calc, help) {
    add({ id, label, ops: OVERLAY_OPS, ph: 'period, e.g. ' + defP, unit: 'bars', def: defP, type: 'overlay', param: true, build: (bars, p) => ({ v: calc(bars, Math.max(2, Math.round(num(p) ? p : defP))) }), help, pane: label });
  }

  // ===== moving averages (price vs the line) =====
  movavg('ma_sma', 'Moving Average (SMA)', 20, (b, n) => sma(closes(b), n), 'A simple moving average is the plain average of the last N closes. Price above it suggests an uptrend; crossing it marks a possible turn.');
  movavg('ma_ema', 'Moving Average Exponential (EMA)', 20, (b, n) => ema(closes(b), n), 'An exponential moving average weights recent closes more, so it follows price more closely than the simple average.');
  movavg('ma_wma', 'Moving Average Weighted (WMA)', 20, (b, n) => wma(closes(b), n), 'A weighted moving average gives the latest close the largest weight and the oldest the smallest.');
  movavg('ma_smma', 'Smoothed Moving Average (SMMA)', 20, (b, n) => rma(closes(b), n), 'The smoothed moving average (Wilder\'s) reacts slowly and is steady, so it gives fewer false crosses.');
  movavg('ma_hull', 'Hull Moving Average (HMA)', 20, (b, n) => hullOf(closes(b), n), 'The Hull average is built to cut lag while staying smooth, so it turns sooner than most averages.');
  movavg('ma_dema', 'Double EMA (DEMA)', 20, (b, n) => demaOf(closes(b), n), 'Double EMA subtracts some of the lag of an ordinary EMA, so it hugs price more tightly.');
  movavg('ma_tema', 'Triple EMA (TEMA)', 20, (b, n) => temaOf(closes(b), n), 'Triple EMA removes even more lag than the double EMA, at the cost of more noise.');
  movavg('ma_alma', 'Arnaud Legoux MA (ALMA)', 9, (b, n) => almaOf(closes(b), n, 0.85, 6), 'ALMA uses a bell-shaped weighting shifted toward recent bars to be both smooth and responsive.');
  movavg('ma_lsma', 'Least Squares MA / Linear Regression Curve', 25, (b, n) => lsmaOf(closes(b), n), 'The least-squares average is the end point of a straight line fitted to the last N closes, a trend-following line with little lag.');
  movavg('ma_mcginley', 'McGinley Dynamic', 14, (b, n) => mcginleyOf(closes(b), n), 'The McGinley Dynamic adjusts its speed to the market: faster in sharp moves, slower in quiet ones.');
  movavg('ma_vwma', 'Volume Weighted MA (VWMA)', 20, (b, n) => vwmaOf(b, n), 'The volume-weighted average gives more weight to bars with heavy volume. Needs volume data.');

  // MA with EMA cross (SMA vs EMA)
  add({ id: 'maema_cross', label: 'MA with EMA Cross (SMA/EMA)', ops: ['SMA crosses above EMA', 'SMA crosses below EMA'], ph: 'e.g. 9/21', unit: '', type: 'cross', param: true, def: '9/21',
    build: (bars, p) => { const [a, b] = String(p || '9/21').split('/').map(x => parseInt(x, 10)); const c = closes(bars); return { a: sma(c, a > 1 ? a : 9), b: ema(c, b > 1 ? b : 21) }; },
    names: ['SMA', 'EMA'], pane: 'SMA vs EMA', overlay: true, help: 'Compares a simple and an exponential average. The two differ mainly in how much weight they put on recent prices, so crosses between them show short-term momentum.' });

  // ===== channels / bands (price breaks) =====
  add({ id: 'machannel', label: 'Moving Average Channel (20)', ops: ['price breaks upper channel', 'price breaks lower channel'], ph: '(no value needed)', unit: '', novalue: true, type: 'channel', overlay: true,
    build: (bars) => ({ upper: sma(bars.map(b => b.high), 20), lower: sma(bars.map(b => b.low), 20) }),
    test: (op, v, i, bars, S) => { const u = S.upper[i], l = S.lower[i]; if (!num(u)) return null; return op === 'price breaks upper channel' ? bars[i].close > u : bars[i].close < l; },
    lines: (S) => [['Upper', S.upper], ['Lower', S.lower]], help: 'A channel made from the 20-bar average of highs and of lows. A close outside it is a move beyond the usual range.' });
  add({ id: 'envelope', label: 'Envelope (SMA 20, % band)', ops: ['price breaks upper band', 'price breaks lower band'], ph: 'band %, e.g. 2.5', unit: '%', def: 2.5, type: 'channel', param: true, overlay: true,
    build: (bars, p) => { const k = (num(p) && p > 0 ? p : 2.5) / 100, m = sma(closes(bars), 20); return { mid: m, upper: m.map(x => num(x) ? x * (1 + k) : N), lower: m.map(x => num(x) ? x * (1 - k) : N) }; },
    test: (op, v, i, bars, S) => { const u = S.upper[i], l = S.lower[i]; if (!num(u)) return null; return op === 'price breaks upper band' ? bars[i].close > u : bars[i].close < l; },
    lines: (S) => [['Upper', S.upper], ['Mid', S.mid], ['Lower', S.lower]], help: 'An envelope is a fixed-percentage band around a 20-bar average. Price outside it is stretched compared with its average.' });

  // ===== Bollinger derivatives =====
  function bbSeries(bars) { const c = closes(bars), m = sma(c, 20), sd = stdev(c, 20); return { m, sd, c }; }
  level('bbpb', 'Bollinger Bands %B (20, 2)', 'e.g. 0.2', '', 0.5, (bars) => { const { m, sd, c } = bbSeries(bars); return { v: c.map((x, i) => (num(m[i]) && sd[i] > 0) ? (x - (m[i] - 2 * sd[i])) / (4 * sd[i]) : N) }; },
    '%B shows where price sits inside the Bollinger Bands: 0 is the lower band, 1 the upper band, above 1 is outside the top.');
  level('bbw', 'Bollinger Bands Width (20, 2)', 'e.g. 5', '%', 5, (bars) => { const { m, sd } = bbSeries(bars); return { v: m.map((x, i) => (num(x) && x !== 0) ? 100 * 4 * sd[i] / x : N) }; },
    'Band width measures how wide the Bollinger Bands are as a percent of the average. Low width means a squeeze, often followed by a big move.');

  // ===== volume based =====
  slope('adl', 'Accumulation/Distribution', (bars) => ({ v: adlOf(bars) }), 'Accumulation/Distribution adds up volume weighted by where each bar closed in its range. Rising means buying pressure is building.');
  slope('obv', 'On Balance Volume', (bars) => { let acc = 0; return { v: bars.map((b, i) => { if (i > 0) acc += b.close > bars[i - 1].close ? (b.volume || 0) : b.close < bars[i - 1].close ? -(b.volume || 0) : 0; return acc; }) }; }, 'On Balance Volume adds the volume of up bars and subtracts the volume of down bars. A rising line shows volume backing the advance.');
  slope('pvt', 'Price Volume Trend', (bars) => { let acc = 0; return { v: bars.map((b, i) => { if (i > 0 && bars[i - 1].close) acc += (b.volume || 0) * (b.close - bars[i - 1].close) / bars[i - 1].close; return acc; }) }; }, 'Price Volume Trend adds volume scaled by the percent price change. It is like On Balance Volume but weights big moves more.');
  slope('asi', 'Accumulative Swing Index', (bars) => {
    let acc = 0; const T = 0.5;
    return { v: bars.map((b, i) => {
      if (i === 0) return 0;
      const p = bars[i - 1], A = Math.abs(b.high - p.close), B = Math.abs(b.low - p.close), C = Math.abs(b.high - b.low), D = Math.abs(p.close - p.open), K = Math.max(A, B);
      let R; if (A >= B && A >= C) R = A - 0.5 * B + 0.25 * D; else if (B >= A && B >= C) R = B - 0.5 * A + 0.25 * D; else R = C + 0.25 * D;
      if (R !== 0) acc += 50 * (((b.close - p.close) + 0.5 * (b.close - b.open) + 0.25 * (p.close - p.open)) / R) * (K / T);
      return acc;
    }) };
  }, 'Wilder\'s Accumulative Swing Index builds a running total of real price swings. Its direction is used to confirm trends and breakouts.');
  add({ id: 'netvol', label: 'Net Volume', ops: ['is positive', 'is negative'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', pane: 'Net Volume',
    build: (bars) => ({ v: bars.map((b, i) => i === 0 ? N : (b.close > bars[i - 1].close ? 1 : b.close < bars[i - 1].close ? -1 : 0) * (b.volume || 0)) }),
    test: (op, v, i, bars, S) => { const x = S.v[i]; if (!num(x)) return null; return op === 'is positive' ? x > 0 : x < 0; },
    lines: (S) => [['Net volume', S.v]], help: 'Net volume is the bar\'s volume counted as positive if price closed up and negative if it closed down.' });
  level('chaikinosc', 'Chaikin Oscillator (3, 10)', 'e.g. 0', '', 0, (bars) => { const a = adlOf(bars); return { v: map2(ema(a, 3), ema(a, 10), (x, y) => x - y) }; },
    'The Chaikin Oscillator is the 3-bar minus the 10-bar average of Accumulation/Distribution. Above zero means buying pressure is increasing.');
  level('vosc', 'Volume Oscillator (5, 10)', 'e.g. 0', '%', 0, (bars) => { const v = bars.map(b => b.volume || 0), f = ema(v, 5), s = ema(v, 10); return { v: map2(f, s, (x, y) => y === 0 ? N : 100 * (x - y) / y) }; },
    'The Volume Oscillator compares a fast and a slow average of volume. Positive means volume is rising versus its recent norm.');
  level('efi', 'Elder\'s Force Index (13)', 'e.g. 0', '', 0, (bars) => { const f = bars.map((b, i) => i === 0 ? N : (b.close - bars[i - 1].close) * (b.volume || 0)); return { v: ema(f, 13) }; },
    'Force Index multiplies the price change by volume, then smooths it. Above zero means buyers are moving price with force.');
  level('eom', 'Ease of Movement (14)', 'e.g. 0', '', 0, (bars) => { const raw = bars.map((b, i) => { if (i === 0) return N; const r = b.high - b.low; if (!(b.volume > 0) || r === 0) return 0; return 10000 * (((b.high + b.low) / 2) - ((bars[i - 1].high + bars[i - 1].low) / 2)) * r / b.volume; }); return { v: sma(raw, 14) }; },
    'Ease of Movement relates price change to volume. Positive means price is rising on light volume, so it moves easily.');
  cross('klinger', 'Klinger Oscillator (34, 55, 13)', 'crosses above signal', 'crosses below signal', (bars) => {
    let trend = 0, cm = 0, pdm = 0; const vf = bars.map((b, i) => {
      if (i === 0) { pdm = b.high - b.low; return N; }
      const t = (b.high + b.low + b.close) > (bars[i - 1].high + bars[i - 1].low + bars[i - 1].close) ? 1 : -1, dm = b.high - b.low;
      cm = (t === trend) ? cm + dm : pdm + dm; trend = t; pdm = dm;
      return cm === 0 ? 0 : (b.volume || 0) * Math.abs(2 * dm / cm - 1) * t * 100;
    });
    const k = map2(ema(vf, 34), ema(vf, 55), (x, y) => x - y); return { a: k, b: ema(k, 13) };
  }, 'The Klinger Oscillator tracks long-term money flow with short-term sensitivity. A cross over its signal line flags a shift in volume pressure.', ['Klinger', 'Signal']);

  // ===== momentum oscillators =====
  level('mom', 'Momentum (10)', 'e.g. 0', '', 0, (bars) => ({ v: bars.map((b, i) => i >= 10 ? b.close - bars[i - 10].close : N) }), 'Momentum is today\'s close minus the close 10 bars ago. Above zero means price is higher than it was.');
  level('cmo', 'Chande Momentum Oscillator (9)', 'e.g. -50', '', 0, (bars) => {
    const c = closes(bars), up = c.map((x, i) => i ? Math.max(x - c[i - 1], 0) : N), dn = c.map((x, i) => i ? Math.max(c[i - 1] - x, 0) : N), su = sumN(up, 9), sd = sumN(dn, 9);
    return { v: map2(su, sd, (a, b) => (a + b) === 0 ? 0 : 100 * (a - b) / (a + b)) };
  }, 'The Chande Momentum Oscillator ranges from -100 to 100. Near -50 is oversold, near +50 is overbought.');
  level('ppo', 'Price Oscillator (12, 26, %)', 'e.g. 0', '%', 0, (bars) => { const c = closes(bars), f = ema(c, 12), s = ema(c, 26); return { v: map2(f, s, (x, y) => y === 0 ? N : 100 * (x - y) / y) }; },
    'The Price Oscillator is the percent gap between a fast and a slow average. Above zero means the short trend is above the long trend.');
  level('dpo', 'Detrended Price Oscillator (20)', 'e.g. 0', '', 0, (bars) => { const c = closes(bars), m = sma(c, 20), sh = Math.floor(20 / 2) + 1; return { v: c.map((x, i) => (num(m[i]) && i >= sh) ? c[i - sh] - m[i] : N) }; },
    'The Detrended Price Oscillator removes the trend so you can see the short cycles. Above zero means price is above its cycle midpoint.');
  level('coppock', 'Coppock Curve (10, 11, 14)', 'e.g. 0', '', 0, (bars) => { const c = closes(bars), r = (n) => c.map((x, i) => i >= n && c[i - n] ? 100 * (x - c[i - n]) / c[i - n] : N); return { v: wma(map2(r(14), r(11), (a, b) => a + b), 10) }; },
    'The Coppock Curve is a long-term momentum gauge built to spot bottoms. Turning up from below zero is the classic buy signal.');
  level('crsi', 'Connors RSI (3, 2, 100)', 'e.g. 10', '', 50, (bars) => {
    const c = closes(bars), r3 = rsiOf(c, 3); let st = 0;
    const streak = c.map((x, i) => { if (i === 0) return 0; st = x > c[i - 1] ? (st > 0 ? st + 1 : 1) : x < c[i - 1] ? (st < 0 ? st - 1 : -1) : 0; return st; });
    const rs = rsiOf(streak, 2), roc1 = c.map((x, i) => i && c[i - 1] ? 100 * (x - c[i - 1]) / c[i - 1] : N);
    const pr = roc1.map((x, i) => { if (!num(x) || i < 100) return N; let lt = 0; for (let j = i - 100; j < i; j++) if (roc1[j] < x) lt++; return lt; });
    return { v: c.map((_, i) => (num(r3[i]) && num(rs[i]) && num(pr[i])) ? (r3[i] + rs[i] + pr[i]) / 3 : N) };
  }, 'Connors RSI blends a very short RSI, the length of the current up or down streak, and how big today\'s move is versus the last 100. Under 10 is a deep short-term oversold reading.');
  level('stochrsi', 'Stochastic RSI (14, 14, 3)', 'e.g. 20', '', 50, (bars) => { const r = rsiOf(closes(bars), 14), hh = highest(r, 14), ll = lowest(r, 14); const raw = r.map((x, i) => (num(hh[i]) && hh[i] !== ll[i]) ? 100 * (x - ll[i]) / (hh[i] - ll[i]) : (num(hh[i]) ? 0 : N)); return { v: sma(raw, 3) }; },
    'Stochastic RSI applies the stochastic formula to RSI, so it swings faster between oversold (under 20) and overbought (over 80).');
  level('bop', 'Balance of Power (14)', 'e.g. 0', '', 0, (bars) => ({ v: sma(bars.map(b => b.high === b.low ? 0 : (b.close - b.open) / (b.high - b.low)), 14) }), 'Balance of Power measures whether buyers or sellers pushed the close away from the open. Above zero means buyers are winning.');
  level('fisher', 'Fisher Transform (9)', 'e.g. 1.5', '', 0, (bars) => {
    const h2 = hl2(bars), hh = highest(h2, 9), ll = lowest(h2, 9); let v = 0, f = 0; const o = nul(bars.length);
    for (let i = 0; i < bars.length; i++) { if (!num(hh[i])) continue; const r = hh[i] === ll[i] ? 0 : (h2[i] - ll[i]) / (hh[i] - ll[i]) - 0.5; v = Math.max(-0.999, Math.min(0.999, 0.66 * r + 0.67 * v)); f = 0.5 * Math.log((1 + v) / (1 - v)) + 0.5 * f; o[i] = f; }
    return { v: o };
  }, 'The Fisher Transform reshapes prices so turning points show as sharp peaks. Readings beyond about +1.5 or -1.5 are extreme.');
  level('mass', 'Mass Index (9, 25)', 'e.g. 27', '', 27, (bars) => { const r = bars.map(b => b.high - b.low), e1 = ema(r, 9), e2 = ema(e1, 9); return { v: sumN(map2(e1, e2, (a, b) => b === 0 ? N : a / b), 25) }; },
    'The Mass Index watches the range widen and narrow. A rise above 27 followed by a drop under 26.5 is the "reversal bulge" signal.');
  level('chop', 'Choppiness Index (14)', 'e.g. 61.8', '', 61.8, (bars) => { const tr = sumN(trueRange(bars), 14), hh = highest(bars.map(b => b.high), 14), ll = lowest(bars.map(b => b.low), 14); return { v: tr.map((t, i) => (num(t) && num(hh[i]) && hh[i] > ll[i] && t > 0) ? 100 * Math.log10(t / (hh[i] - ll[i])) / Math.log10(14) : N) }; },
    'The Choppiness Index runs 0 to 100. Above about 61.8 the market is choppy and sideways, below about 38.2 it is trending.');
  level('chopzone', 'Chop Zone (EMA 34 angle, degrees)', 'e.g. 5', '', 0, (bars) => {
    const c = closes(bars), e = ema(c, 34), hh = highest(bars.map(b => b.high), 30), ll = lowest(bars.map(b => b.low), 30);
    return { v: e.map((x, i) => { if (!num(x) || !num(e[i - 1]) || !num(hh[i]) || hh[i] === ll[i]) return N; const avg = (bars[i].high + bars[i].low + bars[i].close) / 3, rng = 25 / (hh[i] - ll[i]) * ll[i], y = (e[i - 1] - x) / avg * rng; return -Math.atan(y) * 180 / Math.PI; }) };
  }, 'Chop Zone measures the slope angle of the 34 EMA. Above about +5 degrees is a strong up-trend, below -5 a strong down-trend, and near zero is choppy.');
  level('hv', 'Historical Volatility (10)', 'e.g. 30', '%', 30, (bars) => { const c = closes(bars), r = c.map((x, i) => i && c[i - 1] > 0 && x > 0 ? Math.log(x / c[i - 1]) : N); return { v: stdev(r, 10).map(x => num(x) ? x * Math.sqrt(252) * 100 : N) }; },
    'Historical Volatility is the standard deviation of the last 10 bar returns, scaled as if each bar were a trading day (252 a year). High means large swings.');
  level('corr', 'Correlation of price with time (20)', 'e.g. 0.8', '', 0, (bars) => {
    const c = closes(bars), n = 20, o = nul(c.length);
    for (let i = n - 1; i < c.length; i++) { let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; for (let j = 0; j < n; j++) { const x = j, y = c[i - n + 1 + j]; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; } const d = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy)); o[i] = d === 0 ? 0 : (n * sxy - sx * sy) / d; }
    return { v: o };
  }, 'This correlates the last 20 closes with time. Near +1 is a clean up-trend, near -1 a clean down-trend, near 0 is no trend. (It does not compare two symbols.)');
  level('rvolx', 'Relative Volatility Index (10, 14)', 'e.g. 50', '', 50, (bars) => {
    const c = closes(bars), sd = stdev(c, 10), up = sd.map((s, i) => num(s) && i ? (c[i] > c[i - 1] ? s : 0) : N), dn = sd.map((s, i) => num(s) && i ? (c[i] <= c[i - 1] ? s : 0) : N), u = rma(up, 14), d = rma(dn, 14);
    return { v: map2(u, d, (a, b) => (a + b) === 0 ? N : 100 * a / (a + b)) };
  }, 'The Relative Volatility Index is like RSI, but it measures the direction of volatility instead of price. Above 50 means volatility is mostly rising with price.');

  // ===== signal-line crosses =====
  cross('kst', 'Know Sure Thing (KST)', 'crosses above signal', 'crosses below signal', (bars) => {
    const c = closes(bars), roc = (n) => c.map((x, i) => i >= n && c[i - n] ? 100 * (x - c[i - n]) / c[i - n] : N);
    const k = [sma(roc(10), 10), sma(roc(15), 10), sma(roc(20), 10), sma(roc(30), 15)];
    const kst = c.map((_, i) => k.every(a => num(a[i])) ? k[0][i] + 2 * k[1][i] + 3 * k[2][i] + 4 * k[3][i] : N); return { a: kst, b: sma(kst, 9) };
  }, 'Know Sure Thing sums four smoothed rates of change into one momentum line. A cross over its signal line marks a momentum shift.', ['KST', 'Signal']);
  function tsiBuild(first, second, sig) { return (bars) => { const c = closes(bars), m = c.map((x, i) => i ? x - c[i - 1] : N), am = m.map(x => num(x) ? Math.abs(x) : N), a = ema(ema(m, first), second), b = ema(ema(am, first), second); const t = map2(a, b, (x, y) => y === 0 ? 0 : 100 * x / y); return { a: t, b: ema(t, sig) }; }; }
  cross('tsi', 'True Strength Indicator (25, 13, 13)', 'crosses above signal', 'crosses below signal', tsiBuild(25, 13, 13), 'The True Strength Index is a double-smoothed momentum line. A cross over its signal line flags a change in momentum.', ['TSI', 'Signal']);
  cross('smi', 'SMI Ergodic Indicator (5, 20, 5)', 'crosses above signal', 'crosses below signal', tsiBuild(20, 5, 5), 'The SMI Ergodic Indicator is a fast version of the True Strength Index. Crossing its signal line marks short-term momentum turns.', ['SMI', 'Signal']);
  cross('rvgi', 'Relative Vigor Index (10)', 'crosses above signal', 'crosses below signal', (bars) => {
    const sw = (f) => { const a = bars.map(f); return a.map((_, i) => i >= 3 ? (a[i] + 2 * a[i - 1] + 2 * a[i - 2] + a[i - 3]) / 6 : N); };
    const num_ = sw(b => b.close - b.open), den = sw(b => b.high - b.low), rv = map2(sma(num_, 10), sma(den, 10), (x, y) => y === 0 ? N : x / y);
    return { a: rv, b: rv.map((_, i) => i >= 3 && [0, 1, 2, 3].every(k => num(rv[i - k])) ? (rv[i] + 2 * rv[i - 1] + 2 * rv[i - 2] + rv[i - 3]) / 6 : N) };
  }, 'The Relative Vigor Index compares where bars close versus where they open, scaled by range. Crossing its signal line marks a momentum turn.', ['RVGI', 'Signal']);
  cross('vortex', 'Vortex Indicator (14)', 'VI+ crosses above VI-', 'VI- crosses above VI+', (bars) => {
    const vp = bars.map((b, i) => i ? Math.abs(b.high - bars[i - 1].low) : N), vm = bars.map((b, i) => i ? Math.abs(b.low - bars[i - 1].high) : N), tr = sumN(trueRange(bars).map((x, i) => i ? x : N), 14), sp = sumN(vp, 14), sm = sumN(vm, 14);
    return { a: map2(sp, tr, (x, t) => t === 0 ? N : x / t), b: map2(sm, tr, (x, t) => t === 0 ? N : x / t) };
  }, 'The Vortex Indicator has an up line (VI+) and a down line (VI-). VI+ crossing above VI- signals an up-trend starting.', ['VI+', 'VI-']);
  cross('dmi', 'Directional Movement (+DI / -DI, 14)', '+DI crosses above -DI', '-DI crosses above +DI', (bars) => {
    const up = bars.map((b, i) => i ? b.high - bars[i - 1].high : N), dn = bars.map((b, i) => i ? bars[i - 1].low - b.low : N);
    const pdm = up.map((u, i) => i ? (u > dn[i] && u > 0 ? u : 0) : N), mdm = dn.map((d, i) => i ? (d > up[i] && d > 0 ? d : 0) : N), tr = rma(trueRange(bars).map((x, i) => i ? x : N), 14);
    return { a: map2(rma(pdm, 14), tr, (x, t) => t === 0 ? N : 100 * x / t), b: map2(rma(mdm, 14), tr, (x, t) => t === 0 ? N : 100 * x / t) };
  }, 'The Directional Movement lines show whether up moves (+DI) or down moves (-DI) dominate. +DI crossing above -DI signals buyers taking control.', ['+DI', '-DI']);
  cross('fisher_x', 'Fisher Transform cross (9)', 'crosses above trigger', 'crosses below trigger', (bars) => {
    const h2 = hl2(bars), hh = highest(h2, 9), ll = lowest(h2, 9); let v = 0, f = 0; const o = nul(bars.length);
    for (let i = 0; i < bars.length; i++) { if (!num(hh[i])) continue; const r = hh[i] === ll[i] ? 0 : (h2[i] - ll[i]) / (hh[i] - ll[i]) - 0.5; v = Math.max(-0.999, Math.min(0.999, 0.66 * r + 0.67 * v)); f = 0.5 * Math.log((1 + v) / (1 - v)) + 0.5 * f; o[i] = f; }
    return { a: o, b: o.map((_, i) => i ? o[i - 1] : N) };
  }, 'The Fisher Transform crossing above its own previous value (the trigger line) marks a turn up in the reshaped price series.', ['Fisher', 'Trigger']);

  // ===== trend systems with state =====
  function supertrend(bars, period, mult) {
    const atr = rma(trueRange(bars).map((x, i) => x), period), h2 = hl2(bars), st = nul(bars.length), dir = nul(bars.length);
    let fu = N, fl = N, d = 1;
    for (let i = 0; i < bars.length; i++) {
      if (!num(atr[i])) continue;
      const bu = h2[i] + mult * atr[i], bl = h2[i] - mult * atr[i], pc = i ? bars[i - 1].close : bars[i].close;
      fu = (fu === N || bu < fu || pc > fu) ? bu : fu;
      fl = (fl === N || bl > fl || pc < fl) ? bl : fl;
      if (d === 1 && bars[i].close < fl) d = -1; else if (d === -1 && bars[i].close > fu) d = 1;
      dir[i] = d; st[i] = d === 1 ? fl : fu;
    }
    return { v: st, dir };
  }
  add({ id: 'supertrend', label: 'SuperTrend (10, 3)', ops: ['flips bullish', 'flips bearish', 'is bullish', 'is bearish'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', overlay: true,
    build: (bars) => supertrend(bars, 10, 3),
    test: (op, v, i, bars, S) => { const d = S.dir[i]; if (!num(d)) return null; if (op === 'is bullish') return d === 1; if (op === 'is bearish') return d === -1; if (i < 1 || !num(S.dir[i - 1])) return null; return op === 'flips bullish' ? (d === 1 && S.dir[i - 1] === -1) : (d === -1 && S.dir[i - 1] === 1); },
    lines: (S) => [['SuperTrend', S.v]], help: 'SuperTrend draws a stop line that sits under price in an up-trend and over price in a down-trend, using ATR. A flip means the trend has changed.' });
  function psar(bars, step, maxStep) {
    const n = bars.length, o = nul(n), dir = nul(n); if (n < 2) return { v: o, dir };
    let bull = bars[1].close >= bars[0].close, af = step, ep = bull ? bars[0].high : bars[0].low, sar = bull ? bars[0].low : bars[0].high;
    for (let i = 1; i < n; i++) {
      sar = sar + af * (ep - sar);
      if (bull) { sar = Math.min(sar, bars[i - 1].low, i > 1 ? bars[i - 2].low : bars[i - 1].low); if (bars[i].low < sar) { bull = false; sar = Math.max(ep, bars[i].high); ep = bars[i].low; af = step; } else if (bars[i].high > ep) { ep = bars[i].high; af = Math.min(af + step, maxStep); } }
      else { sar = Math.max(sar, bars[i - 1].high, i > 1 ? bars[i - 2].high : bars[i - 1].high); if (bars[i].high > sar) { bull = true; sar = Math.min(ep, bars[i].low); ep = bars[i].high; af = step; } else if (bars[i].low < ep) { ep = bars[i].low; af = Math.min(af + step, maxStep); } }
      o[i] = sar; dir[i] = bull ? 1 : -1;
    }
    return { v: o, dir };
  }
  add({ id: 'psar', label: 'Parabolic SAR (0.02, 0.2)', ops: ['flips bullish', 'flips bearish', 'is bullish', 'is bearish'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', overlay: true,
    build: (bars) => psar(bars, 0.02, 0.2),
    test: (op, v, i, bars, S) => { const d = S.dir[i]; if (!num(d)) return null; if (op === 'is bullish') return d === 1; if (op === 'is bearish') return d === -1; if (i < 2 || !num(S.dir[i - 1])) return null; return op === 'flips bullish' ? (d === 1 && S.dir[i - 1] === -1) : (d === -1 && S.dir[i - 1] === 1); },
    lines: (S) => [['SAR', S.v]], help: 'Parabolic SAR is a trailing stop that accelerates as a trend runs. When price touches it, the trend flips and the dots jump to the other side.' });
  add({ id: 'cks', label: 'Chande Kroll Stop (10, 1, 9)', ops: ['price crosses above the short stop', 'price crosses below the long stop'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', overlay: true,
    build: (bars) => { const atr = rma(trueRange(bars), 10), fh = map2(highest(bars.map(b => b.high), 10), atr, (h, a) => h - 1 * a), fl = map2(lowest(bars.map(b => b.low), 10), atr, (l, a) => l + 1 * a); return { short: highest(fh, 9), long: lowest(fl, 9) }; },
    test: (op, v, i, bars, S) => { if (op === 'price crosses above the short stop') { if (i < 1 || !num(S.short[i]) || !num(S.short[i - 1])) return null; return bars[i - 1].close <= S.short[i - 1] && bars[i].close > S.short[i]; } if (i < 1 || !num(S.long[i]) || !num(S.long[i - 1])) return null; return bars[i - 1].close >= S.long[i - 1] && bars[i].close < S.long[i]; },
    lines: (S) => [['Short stop', S.short], ['Long stop', S.long]], help: 'The Chande Kroll Stop makes two ATR-based stop lines from recent highs and lows. Price breaking above the short stop line suggests an up-move, breaking below the long stop line a down-move.' });
  add({ id: 'ichimoku', label: 'Ichimoku Cloud (9, 26, 52)', ops: ['price is above the cloud', 'price is below the cloud', 'Tenkan crosses above Kijun', 'Tenkan crosses below Kijun'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', overlay: true,
    build: (bars) => {
      const H = bars.map(b => b.high), L = bars.map(b => b.low), mid = (n) => map2(highest(H, n), lowest(L, n), (a, b) => (a + b) / 2);
      const ten = mid(9), kij = mid(26), spB = mid(52), spA = map2(ten, kij, (a, b) => (a + b) / 2), sh = 26;
      return { ten, kij, cloudA: bars.map((_, i) => i >= sh ? spA[i - sh] : N), cloudB: bars.map((_, i) => i >= sh ? spB[i - sh] : N) };
    },
    test: (op, v, i, bars, S) => {
      if (op === 'Tenkan crosses above Kijun' || op === 'Tenkan crosses below Kijun') return crossTest(op, 'Tenkan crosses above Kijun', i, S.ten, S.kij);
      const a = S.cloudA[i], b = S.cloudB[i]; if (!num(a) || !num(b)) return null; const c = bars[i].close;
      return op === 'price is above the cloud' ? c > Math.max(a, b) : c < Math.min(a, b);
    },
    lines: (S) => [['Tenkan', S.ten], ['Kijun', S.kij], ['Cloud A', S.cloudA], ['Cloud B', S.cloudB]], help: 'Ichimoku draws a cloud from two projected lines. Price above the cloud is bullish, below is bearish, and the Tenkan/Kijun cross is its fast signal. The cloud used here is the one drawn 26 bars ago, so no future data is used.' });
  add({ id: 'alligator', label: 'Williams Alligator (13, 8, 5)', ops: ['is bullish (lips > teeth > jaw)', 'is bearish (lips < teeth < jaw)', 'turns bullish', 'turns bearish'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom', overlay: true,
    build: (bars) => { const m = hl2(bars), sh = (a, k) => a.map((_, i) => i >= k ? a[i - k] : N); const jaw = sh(rma(m, 13), 8), teeth = sh(rma(m, 8), 5), lips = sh(rma(m, 5), 3); return { jaw, teeth, lips, st: bars.map((_, i) => (num(jaw[i]) && num(teeth[i]) && num(lips[i])) ? (lips[i] > teeth[i] && teeth[i] > jaw[i] ? 1 : lips[i] < teeth[i] && teeth[i] < jaw[i] ? -1 : 0) : N) }; },
    test: (op, v, i, bars, S) => { const s = S.st[i]; if (!num(s)) return null; if (op.startsWith('is bullish')) return s === 1; if (op.startsWith('is bearish')) return s === -1; if (i < 1 || !num(S.st[i - 1])) return null; return op === 'turns bullish' ? (s === 1 && S.st[i - 1] !== 1) : (s === -1 && S.st[i - 1] !== -1); },
    lines: (S) => [['Jaw', S.jaw], ['Teeth', S.teeth], ['Lips', S.lips]], help: 'Williams\' Alligator uses three shifted smoothed averages (jaw, teeth, lips). When they fan out in order the Alligator is "awake" and a trend is under way; tangled lines mean it is asleep.' });
  add({ id: 'fractal', label: 'Williams Fractal (5 bars)', ops: ['swing low confirmed (down fractal)', 'swing high confirmed (up fractal)'], ph: '(no value needed)', unit: '', novalue: true, type: 'custom',
    build: (bars) => ({ lo: bars.map((b, i) => i >= 4 ? (bars[i - 2].low < bars[i - 4].low && bars[i - 2].low < bars[i - 3].low && bars[i - 2].low < bars[i - 1].low && bars[i - 2].low < b.low) : N), hi: bars.map((b, i) => i >= 4 ? (bars[i - 2].high > bars[i - 4].high && bars[i - 2].high > bars[i - 3].high && bars[i - 2].high > bars[i - 1].high && bars[i - 2].high > b.high) : N) }),
    test: (op, v, i, bars, S) => { const x = op.startsWith('swing low') ? S.lo[i] : S.hi[i]; return x === N ? null : x === true; },
    help: 'A Williams fractal is a 5-bar swing point: a low with two higher lows on each side (down fractal), or a high with two lower highs on each side (up fractal). It is confirmed two bars after the swing, so the signal is never early.' });
  add({ id: 'zigzag', label: 'Zig Zag (reversal %)', ops: ['swing low confirmed', 'swing high confirmed'], ph: 'reversal %, e.g. 5', unit: '%', def: 5, type: 'custom', param: true,
    build: (bars, p) => {
      const d = (num(p) && p > 0 ? p : 5) / 100, lo = nul(bars.length), hi = nul(bars.length); let dir = 0, extH = bars[0] ? bars[0].high : 0, extL = bars[0] ? bars[0].low : 0;
      for (let i = 1; i < bars.length; i++) {
        const b = bars[i]; lo[i] = false; hi[i] = false;
        if (dir === 0) { extH = Math.max(extH, b.high); extL = Math.min(extL, b.low); if (b.low <= extH * (1 - d)) { dir = -1; hi[i] = true; extL = b.low; } else if (b.high >= extL * (1 + d)) { dir = 1; lo[i] = true; extH = b.high; } }
        else if (dir === 1) { if (b.high > extH) extH = b.high; if (b.low <= extH * (1 - d)) { hi[i] = true; dir = -1; extL = b.low; } }
        else { if (b.low < extL) extL = b.low; if (b.high >= extL * (1 + d)) { lo[i] = true; dir = 1; extH = b.high; } }
      }
      return { lo, hi };
    },
    test: (op, v, i, bars, S) => { const x = op === 'swing low confirmed' ? S.lo[i] : S.hi[i]; return x === N ? null : x === true; },
    help: 'Zig Zag ignores moves smaller than the reversal percent. This version only signals once a reversal of that size has actually happened (a confirmed swing), so it never repaints like the chart version.' });

  // ---------- public API ----------
  function build(c, bars) {
    const d = DEFS[c.indicator]; if (!d) return null;
    const p = d.param ? (d.id === 'maema_cross' ? String(c.value || '') : parseVal(c.value)) : undefined;
    return d.build(bars, p);
  }
  function cacheKey(c) { const d = DEFS[c.indicator]; return 'ext:' + c.indicator + (d && d.param ? ':' + String(c.value || '') : ''); }
  function evalAt(c, i, bars, S) {
    const d = DEFS[c.indicator]; if (!d || !S) return null;
    const v = parseVal(c.value), op = c.operator;
    switch (d.type) {
      case 'level': return levelRule(op, v, i, S, d.def);
      case 'cross': return crossTest(op, d.ops[0], i, S.a, S.b);
      case 'slope': return slopeTest(op, v, i, S.v);
      case 'overlay': return overlayTest(op, i, bars, S.v);
      default: return d.test(op, v, i, bars, S);
    }
  }
  function describe(c, i, bars, S) {
    const d = DEFS[c.indicator]; if (!d || !S) return 'Unknown indicator';
    const f = (x) => num(x) ? (Math.abs(x) >= 1000 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(2) : x.toFixed(3)) : null;
    const name = d.label.replace(/\s*\(.*\)\s*$/, '');
    switch (d.type) {
      case 'level': { const x = f(S.v[i]); return x === null ? 'Warming up' : `${name} is ${x}`; }
      case 'cross': { const a = f(S.a[i]), b = f(S.b[i]); return a === null || b === null ? 'Warming up' : `${d.names[0]} ${a} vs ${d.names[1]} ${b}`; }
      case 'slope': { const n = Math.max(1, Math.round(num(parseVal(c.value)) ? parseVal(c.value) : 10)); const x = f(S.v[i]), y = i >= n ? f(S.v[i - n]) : null; return x === null || y === null ? 'Warming up' : `${name} ${x} now vs ${y} ${n} bars ago`; }
      case 'overlay': { const x = f(S.v[i]); return x === null ? 'Warming up' : `Price ${bars[i].close.toFixed(2)} vs ${name} ${x}`; }
      default: {
        if (d.id === 'supertrend' || d.id === 'psar') { const x = S.dir[i]; return !num(x) ? 'Warming up' : `${name} is ${x === 1 ? 'bullish' : 'bearish'} (line ${f(S.v[i])})`; }
        if (d.id === 'alligator') { const x = S.st[i]; return !num(x) ? 'Warming up' : `Alligator is ${x === 1 ? 'bullish' : x === -1 ? 'bearish' : 'tangled (asleep)'}`; }
        if (d.id === 'ichimoku') { const a = S.cloudA[i], b = S.cloudB[i]; return !num(a) ? 'Warming up' : `Price ${bars[i].close.toFixed(2)} vs cloud ${f(Math.min(a, b))} to ${f(Math.max(a, b))}`; }
        if (d.id === 'cks') return !num(S.short[i]) ? 'Warming up' : `Price ${bars[i].close.toFixed(2)}, short stop ${f(S.short[i])}, long stop ${f(S.long[i])}`;
        if (d.id === 'machannel' || d.id === 'envelope') return !num(S.upper[i]) ? 'Warming up' : `Price ${bars[i].close.toFixed(2)}, channel ${f(S.lower[i])} to ${f(S.upper[i])}`;
        if (d.id === 'netvol') { const x = S.v[i]; return !num(x) ? 'Warming up' : `Net volume is ${x > 0 ? 'positive' : x < 0 ? 'negative' : 'zero'}`; }
        if (d.id === 'fractal' || d.id === 'zigzag') return (S.lo[i] === true ? 'Swing low confirmed on this bar' : S.hi[i] === true ? 'Swing high confirmed on this bar' : 'No new swing on this bar');
        return name;
      }
    }
  }
  // chart description for the server's chart panes: { kind: 'pane' | 'overlay', title, lines: [[name, series]], range? }
  function chartOf(c, bars, S) {
    const d = DEFS[c.indicator]; if (!d || !S) return null;
    let lines;
    if (d.type === 'level' || d.type === 'slope' || d.type === 'overlay') lines = [[d.label.replace(/\s*\(.*\)\s*$/, ''), S.v]];
    else if (d.type === 'cross') lines = [[d.names[0], S.a], [d.names[1], S.b]];
    else if (d.lines) lines = d.lines(S);
    else return null;
    const overlay = d.type === 'overlay' || (d.overlay === true);
    return { kind: overlay ? 'overlay' : 'pane', title: d.label, lines, threshold: (d.type === 'level' && num(parseVal(c.value))) ? parseVal(c.value) : null };
  }

  // ---------- Pine Script v5 (best effort; anything not listed exports as a never-true condition with a visible comment) ----------
  const PINE = {
    ma_sma: (i, p) => `ma${i} = ta.sma(close, ${p || 20})`, ma_ema: (i, p) => `ma${i} = ta.ema(close, ${p || 20})`, ma_wma: (i, p) => `ma${i} = ta.wma(close, ${p || 20})`, ma_smma: (i, p) => `ma${i} = ta.rma(close, ${p || 20})`,
    ma_hull: (i, p) => `ma${i} = ta.hma(close, ${p || 20})`, ma_dema: (i, p) => `e1_${i} = ta.ema(close, ${p || 20})\nma${i} = 2 * e1_${i} - ta.ema(e1_${i}, ${p || 20})`,
    ma_tema: (i, p) => `e1_${i} = ta.ema(close, ${p || 20})\ne2_${i} = ta.ema(e1_${i}, ${p || 20})\nma${i} = 3 * e1_${i} - 3 * e2_${i} + ta.ema(e2_${i}, ${p || 20})`,
    ma_alma: (i, p) => `ma${i} = ta.alma(close, ${p || 9}, 0.85, 6)`, ma_lsma: (i, p) => `ma${i} = ta.linreg(close, ${p || 25}, 0)`, ma_vwma: (i, p) => `ma${i} = ta.vwma(close, ${p || 20})`,
    ma_mcginley: (i, p) => `var float ma${i} = na\nma${i} := na(ma${i}[1]) ? ta.ema(close, ${p || 14}) : ma${i}[1] + (close - ma${i}[1]) / (${p || 14} * math.pow(close / ma${i}[1], 4))`
  };
  const PINE_LEVEL = {
    bbpb: (i) => `[bbM${i}, bbU${i}, bbL${i}] = ta.bb(close, 20, 2)\nv${i} = (close - bbL${i}) / (bbU${i} - bbL${i})`,
    bbw: (i) => `[bbM${i}, bbU${i}, bbL${i}] = ta.bb(close, 20, 2)\nv${i} = 100 * (bbU${i} - bbL${i}) / bbM${i}`,
    chaikinosc: (i) => `v${i} = ta.ema(ta.accdist, 3) - ta.ema(ta.accdist, 10)`,
    mom: (i) => `v${i} = ta.mom(close, 10)`, cmo: (i) => `v${i} = ta.cmo(close, 9)`,
    ppo: (i) => `v${i} = 100 * (ta.ema(close, 12) - ta.ema(close, 26)) / ta.ema(close, 26)`,
    dpo: (i) => `v${i} = close[11] - ta.sma(close, 20)`,
    stochrsi: (i) => `rsi${i} = ta.rsi(close, 14)\nv${i} = ta.sma(100 * (rsi${i} - ta.lowest(rsi${i}, 14)) / (ta.highest(rsi${i}, 14) - ta.lowest(rsi${i}, 14)), 3)`,
    bop: (i) => `v${i} = ta.sma(high == low ? 0.0 : (close - open) / (high - low), 14)`,
    chop: (i) => `v${i} = 100 * math.log10(math.sum(ta.atr(1), 14) / (ta.highest(high, 14) - ta.lowest(low, 14))) / math.log10(14)`,
    hv: (i) => `v${i} = ta.stdev(math.log(close / close[1]), 10) * math.sqrt(252) * 100`,
    corr: (i) => `v${i} = ta.correlation(close, bar_index, 20)`,
    vosc: (i) => `v${i} = 100 * (ta.ema(volume, 5) - ta.ema(volume, 10)) / ta.ema(volume, 10)`,
    efi: (i) => `v${i} = ta.ema(ta.change(close) * volume, 13)`,
    eom: (i) => `v${i} = ta.sma(10000 * ta.change(hl2) * (high - low) / volume, 14)`,
    coppock: (i) => `v${i} = ta.wma(ta.roc(close, 14) + ta.roc(close, 11), 10)`,
    mass: (i) => `v${i} = math.sum(ta.ema(high - low, 9) / ta.ema(ta.ema(high - low, 9), 9), 25)`,
    rvolx: (i) => `sd${i} = ta.stdev(close, 10)\nup${i} = ta.rma(close > close[1] ? sd${i} : 0.0, 14)\ndn${i} = ta.rma(close <= close[1] ? sd${i} : 0.0, 14)\nv${i} = 100 * up${i} / (up${i} + dn${i})`,
    chopzone: (i) => `ce${i} = ta.ema(close, 34)\ncr${i} = 25 / (ta.highest(high, 30) - ta.lowest(low, 30)) * ta.lowest(low, 30)\ncy${i} = (ce${i}[1] - ce${i}) / math.avg(high, low, close) * cr${i}\nv${i} = -math.atan(cy${i}) * 180 / math.pi`,
    fisher: (i) => FISHER_PINE(i) + `\nv${i} = fish${i}`
  };
  const FISHER_PINE = (i) => `fhh${i} = ta.highest(hl2, 9)\nfll${i} = ta.lowest(hl2, 9)\nfr${i} = fhh${i} == fll${i} ? 0.0 : (hl2 - fll${i}) / (fhh${i} - fll${i}) - 0.5\nvar float fv${i} = 0.0\nfv${i} := math.max(-0.999, math.min(0.999, 0.66 * fr${i} + 0.67 * nz(fv${i}[1])))\nvar float fish${i} = 0.0\nfish${i} := 0.5 * math.log((1 + fv${i}) / (1 - fv${i})) + 0.5 * nz(fish${i}[1])`;
  const PINE_SLOPE = { obv: (i) => `v${i} = ta.obv`, pvt: (i) => `v${i} = ta.pvt`, adl: (i) => `v${i} = ta.accdist` };
  const PINE_CROSS = {
    tsi: (i) => `a${i} = ta.tsi(close, 13, 25)\nb${i} = ta.ema(a${i}, 13)`,
    dmi: (i) => `[a${i}, b${i}, _adx${i}] = ta.dmi(14, 14)`,
    fisher_x: (i) => FISHER_PINE(i) + `\na${i} = fish${i}\nb${i} = nz(fish${i}[1])`,
    kst: (i) => `a${i} = ta.sma(ta.roc(close, 10), 10) + 2 * ta.sma(ta.roc(close, 15), 10) + 3 * ta.sma(ta.roc(close, 20), 10) + 4 * ta.sma(ta.roc(close, 30), 15)\nb${i} = ta.sma(a${i}, 9)`,
    smi: (i) => `a${i} = ta.tsi(close, 5, 20)\nb${i} = ta.ema(a${i}, 5)`,
    rvgi: (i) => `rvn${i} = ta.swma(close - open)\nrvd${i} = ta.swma(high - low)\na${i} = ta.sma(rvn${i}, 10) / ta.sma(rvd${i}, 10)\nb${i} = ta.swma(a${i})`,
    vortex: (i) => `vmp${i} = math.sum(math.abs(high - low[1]), 14)\nvmm${i} = math.sum(math.abs(low - high[1]), 14)\nvtr${i} = math.sum(ta.atr(1), 14)\na${i} = vmp${i} / vtr${i}\nb${i} = vmm${i} / vtr${i}`,
    klinger: (i) => `kt${i} = (high + low + close) > (high[1] + low[1] + close[1]) ? 1 : -1\nkdm${i} = high - low\nvar float kcm${i} = 0.0\nkcm${i} := kt${i} == nz(kt${i}[1]) ? nz(kcm${i}[1]) + kdm${i} : nz(kdm${i}[1]) + kdm${i}\nkvf${i} = volume * math.abs(2 * kdm${i} / kcm${i} - 1) * kt${i} * 100\na${i} = ta.ema(kvf${i}, 34) - ta.ema(kvf${i}, 55)\nb${i} = ta.ema(a${i}, 13)`,
    maema_cross: (i, p) => { const [a, b] = String(p || '9/21').split('/'); return `a${i} = ta.sma(close, ${parseInt(a, 10) || 9})\nb${i} = ta.ema(close, ${parseInt(b, 10) || 21})`; }
  };
  function pine(c, i) {
    const d = DEFS[c.indicator]; if (!d) return null;
    const v = (c.value !== undefined && c.value !== '' && isFinite(parseFloat(c.value))) ? parseFloat(c.value) : null, op = c.operator;
    if (PINE[d.id]) { const decl = PINE[d.id](i, v); const ln = `ma${i}`; const expr = op === 'price is above' ? `close > ${ln}` : op === 'price is below' ? `close < ${ln}` : op === 'price crosses above' ? `ta.crossover(close, ${ln})` : `ta.crossunder(close, ${ln})`; return { decl, expr }; }
    if (PINE_LEVEL[d.id]) return { decl: PINE_LEVEL[d.id](i), expr: `v${i} ${op === 'is above' ? '>' : '<'} ${v === null ? d.def : v}` };
    if (PINE_SLOPE[d.id]) { const n = Math.max(1, Math.round(v === null ? 10 : v)); return { decl: PINE_SLOPE[d.id](i), expr: `v${i} ${op === 'is rising' ? '>' : '<'} v${i}[${n}]` }; }
    if (PINE_CROSS[d.id]) return { decl: PINE_CROSS[d.id](i, c.value), expr: op === d.ops[0] ? `ta.crossover(a${i}, b${i})` : `ta.crossunder(a${i}, b${i})` };
    if (d.id === 'supertrend') return { decl: `[stv${i}, std${i}] = ta.supertrend(3, 10)`, expr: op === 'is bullish' ? `std${i} < 0` : op === 'is bearish' ? `std${i} > 0` : op === 'flips bullish' ? `std${i} < 0 and std${i}[1] > 0` : `std${i} > 0 and std${i}[1] < 0` };
    if (d.id === 'psar') return { decl: `sar${i} = ta.sar(0.02, 0.02, 0.2)`, expr: op === 'is bullish' ? `close > sar${i}` : op === 'is bearish' ? `close < sar${i}` : op === 'flips bullish' ? `close > sar${i} and close[1] <= sar${i}[1]` : `close < sar${i} and close[1] >= sar${i}[1]` };
    if (d.id === 'cks') return { decl: `cka${i} = ta.atr(10)\ncks_s${i} = ta.highest(ta.highest(high, 10) - cka${i}, 9)\ncks_l${i} = ta.lowest(ta.lowest(low, 10) + cka${i}, 9)`, expr: op === 'price crosses above the short stop' ? `ta.crossover(close, cks_s${i})` : `ta.crossunder(close, cks_l${i})` };
    if (d.id === 'ichimoku') { const m = (n) => `math.avg(ta.lowest(low, ${n}), ta.highest(high, ${n}))`; const decl = `ichT${i} = ${m(9)}\nichK${i} = ${m(26)}\nichA${i} = math.avg(ichT${i}, ichK${i})[26]\nichB${i} = ${m(52)}[26]`; const expr = op === 'price is above the cloud' ? `close > math.max(ichA${i}, ichB${i})` : op === 'price is below the cloud' ? `close < math.min(ichA${i}, ichB${i})` : op === 'Tenkan crosses above Kijun' ? `ta.crossover(ichT${i}, ichK${i})` : `ta.crossunder(ichT${i}, ichK${i})`; return { decl, expr }; }
    if (d.id === 'alligator') { const decl = `alJ${i} = ta.rma(hl2, 13)[8]\nalT${i} = ta.rma(hl2, 8)[5]\nalL${i} = ta.rma(hl2, 5)[3]\nalBull${i} = alL${i} > alT${i} and alT${i} > alJ${i}\nalBear${i} = alL${i} < alT${i} and alT${i} < alJ${i}`; const expr = op.startsWith('is bullish') ? `alBull${i}` : op.startsWith('is bearish') ? `alBear${i}` : op === 'turns bullish' ? `alBull${i} and not alBull${i}[1]` : `alBear${i} and not alBear${i}[1]`; return { decl, expr }; }
    if (d.id === 'netvol') return { decl: `nv${i} = close > close[1] ? volume : close < close[1] ? -volume : 0.0`, expr: op === 'is positive' ? `nv${i} > 0` : `nv${i} < 0` };
    if (d.id === 'envelope') { const k = v === null ? 2.5 : v; return { decl: `envM${i} = ta.sma(close, 20)`, expr: op === 'price breaks upper band' ? `close > envM${i} * ${(1 + k / 100).toFixed(4)}` : `close < envM${i} * ${(1 - k / 100).toFixed(4)}` }; }
    if (d.id === 'machannel') return { decl: `mcU${i} = ta.sma(high, 20)\nmcL${i} = ta.sma(low, 20)`, expr: op === 'price breaks upper channel' ? `close > mcU${i}` : `close < mcL${i}` };
    if (d.id === 'fractal') return { decl: `frL${i} = low[2] < low[4] and low[2] < low[3] and low[2] < low[1] and low[2] < low`, expr: op.startsWith('swing low') ? `frL${i}` : `(high[2] > high[4] and high[2] > high[3] and high[2] > high[1] and high[2] > high)` };
    return null;
  }

  const api = {
    ids: ORDER.slice(),
    has: (id) => Object.prototype.hasOwnProperty.call(DEFS, id),
    def: (id) => DEFS[id],
    // entries for the builder's INDICATORS list
    list: () => ORDER.map(id => { const d = DEFS[id]; return { id, label: d.label, ops: d.ops.slice(), placeholder: d.ph, unit: d.unit || '', novalue: !!d.novalue, ext: true }; }),
    help: () => ORDER.reduce((o, id) => { o[id] = DEFS[id].help; return o; }, {}),
    build, cacheKey, evalAt, describe, chartOf, pine,
    _h: { sma, ema, rma, wma, stdev, highest, lowest, rsiOf, almaOf, lsmaOf, hullOf, supertrend, psar }
  };
  root.VT_EXT = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
