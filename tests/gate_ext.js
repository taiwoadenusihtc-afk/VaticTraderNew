const { spawn } = require('child_process');
const { Pool } = require('pg');
const B = 'http://127.0.0.1:3303', M = 'http://127.0.0.1:9101';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  PASS', m); } else { fail++; console.log('  FAIL', m); } };
async function api(path, o = {}, tok) { const r = await fetch(B + path, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined }); let j = null; try { j = await r.json(); } catch (e) {} return { s: r.status, j }; }
const mock = (p, b) => fetch(M + p, { method: b ? 'POST' : 'GET', body: b ? JSON.stringify(b) : undefined }).then(r => r.json());
const tick = (price) => mock('/ctl/price', { sym: 'TEST', price });
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });
  await pool.query("UPDATE live_deployments SET status='stopped' WHERE status NOT IN ('stopped','closed','error')").catch(() => {}); // other suites leave deployments running; a fresh server would trade them on the shared mock broker
  await pool.query('DELETE FROM live_trade_log').catch(() => {});
  const procs = [];
  const m = spawn('node', ['test/mock_alpaca.js'], { stdio: 'inherit' }); procs.push(m);
  const env = { ...process.env, PORT: '3303', ALPACA_BASE_URL: M, ALPACA_DATA_BASE_URL: M, ALPACA_STREAM_URL: 'ws://127.0.0.1:9102/v2', FAST_REFRESH_MS: '1000', LIVE_TICK_INTERVAL_MS: '3600000', PGSSLMODE: 'disable', ENCRYPTION_KEY: 'test-key-123' };
  const sv = spawn('node', ['server.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(sv);
  let log = ''; sv.stdout.on('data', d => log += d); sv.stderr.on('data', d => log += d);
  const done = async (code) => { procs.forEach(p => p.kill()); await pool.end().catch(() => {}); console.log(`\n${pass} passed, ${fail} failed`); if (fail) console.log('--- server log tail ---\n' + log.slice(-2500)); process.exit(code || (fail ? 1 : 0)); };
  try {
    for (let i = 0; i < 40; i++) { try { const r = await fetch(B + '/api/health'); if (r) break; } catch (e) {} await sleep(500); }
    await sleep(1500);
    const uname = 'fast' + Date.now().toString(36);
    const reg = await api('/api/auth/register', { method: 'POST', body: { username: uname, password: 'secret123' } });
    ok(reg.s === 200 && reg.j.token, 'register user'); const tok = reg.j.token;
    const con = await api('/api/broker/alpaca/connect', { method: 'POST', body: { apiKeyId: 'KEY1', apiSecretKey: 'SECRET1' } }, tok);
    ok(con.s === 200 && con.j.connected, 'connect own Alpaca keys (mock)');
    const raw = await pool.query('SELECT api_secret_enc FROM broker_credentials WHERE username=$1', [uname]);
    ok(raw.rows[0] && !String(raw.rows[0].api_secret_enc).includes('SECRET1'), 'secret is encrypted at rest');
    await pool.query(`INSERT INTO user_settings (username, disclosure_ack_at, disclosure_version) VALUES ($1, now(), '2026-10') ON CONFLICT (username) DO UPDATE SET disclosure_ack_at=now(), disclosure_version='2026-10'`, [uname]);
    const dep = (extra) => api('/api/live/deploy', { method: 'POST', body: { strategyId: 's1', strategyName: 'Fast RSI', symbol: 'TEST', timeframe: '1m', direction: 'long', entryConditions: [{ indicator: 'rsi', operator: 'is above', value: '70', logic: 'AND' }], takeProfit: 5, stopLoss: 5, positionSizePct: 10, trailingStopPct: 1, fastMode: true, ...extra } }, tok);
    const d1 = await dep(); ok(d1.s === 200, 'deploy with fastMode');
    await sleep(3500);
    // Gate: filter that cannot be true while RSI is high -> signal fires but entry is skipped
    let g = await api('/api/gate/s1', { method: 'PUT', body: { filterConditions: [{ indicator: 'mom', operator: 'is below', value: '-100000' }] } }, tok); ok(g.s === 200, 'gate saved');
    await tick(100); await sleep(1300);
    await tick(110); await sleep(1200); await tick(110.2); await sleep(1500); await tick(110.4); await sleep(1500);
    let ms = await mock('/ctl/state'); ok(ms.orders.length === 0, 'blocked by Only-trade-if filter (extra indicator: Momentum): no order (got ' + ms.orders.length + ')');
    const ev = await pool.query(`SELECT kind, detail FROM guard_events WHERE username=$1 AND kind='entry_skipped'`, [uname]); ok(ev.rows.length === 1, 'skip logged once (' + ev.rows.length + ')'); if (ev.rows[0]) console.log('   ', ev.rows[0].detail);
    // Event pause: a rate-decision day for a US symbol. TEST matches /^[A-Z]{1,5}$/ so FOMC applies. Use MACRO_EVENTS_JSON-less path: no FOMC today, so expect allow.
    g = await api('/api/gate/s1', { method: 'PUT', body: { filterConditions: [{ indicator: 'mom', operator: 'is above', value: '-100000' }], eventPause: { enabled: true, rates: true, earnings: true, beforeHours: 0, afterHours: 0 } } }, tok); ok(g.s === 200, 'gate replaced with passing filter + event pause (no event today)');
    await tick(110.6); await sleep(1500); await tick(110.8); await sleep(2000);
    ms = await mock('/ctl/state'); ok(ms.orders.length === 1, 'passing filter lets the entry through (orders ' + ms.orders.length + ')');
    await done(0);
  } catch (e) { console.log('TEST ERROR', e); fail++; await done(1); }
})();
